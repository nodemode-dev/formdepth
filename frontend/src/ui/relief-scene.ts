import {
  AmbientLight, BufferAttribute, BufferGeometry, Color, DirectionalLight, DoubleSide, GridHelper, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PerspectiveCamera, Points, PointsMaterial, Scene, SRGBColorSpace, Vector3, WebGLRenderer, type Material,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export type Shape = 'mesh' | 'points' | 'wire';
export type Tint = 'picture' | 'depth' | 'grey';
export type View = 'front' | 'angle' | 'top' | 'side';

export interface ReliefInput { grey: Uint8Array; rgb: Uint8ClampedArray | null; width: number; height: number; keep?: Uint8Array | null }

export interface ReliefOptions {
  shape: Shape;
  step: number;
  scale: number;
  edge: number;
  tint: Tint;
  lit: boolean;
  pointSize: number;
  tone: Uint8Array;
  ramp: Uint8ClampedArray;
}

export interface ReliefStats { vertices: number; triangles: number }

const LINEAR = new Float32Array(256);
for (let i = 0; i < 256; i++) { const c = i / 255; LINEAR[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }

export class ReliefScene {
  readonly canvas: HTMLCanvasElement;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(35, 1, 0.01, 100);
  private readonly controls: OrbitControls;
  private readonly grid = new GridHelper(4, 16);
  private object: Mesh | Points | null = null;
  private material: Material | null = null;
  private input: ReliefInput | null = null;
  private queued = false;
  spin = false;

  constructor(host: HTMLElement) {
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.setPixelRatio(window.devicePixelRatio || 1);
    this.canvas = this.renderer.domElement;
    this.canvas.className = 'st-3d-canvas';
    host.appendChild(this.canvas);
    this.scene.add(new AmbientLight(0xffffff, 0.55));
    const key = new DirectionalLight(0xffffff, 1.6);
    key.position.set(1.5, 2, 3);
    this.scene.add(key);
    this.grid.position.y = -0.62;
    (this.grid.material as Material).transparent = true;
    (this.grid.material as Material).opacity = 0.25;
    this.scene.add(this.grid);
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.12;
    this.controls.addEventListener('change', () => this.queue());
    this.view('angle');
    new ResizeObserver(() => this.size(host)).observe(host);
    this.size(host);
  }

  setBackground(css: string): void {
    this.renderer.setClearColor(new Color(css), 1);
    this.queue();
  }

  showGrid(on: boolean): void { this.grid.visible = on; this.queue(); }

  setInput(input: ReliefInput | null): void { this.input = input; }

  hasInput(): boolean { return !!this.input; }

  build(o: ReliefOptions): ReliefStats {
    this.clear();
    const src = this.input;
    if (!src) { this.queue(); return { vertices: 0, triangles: 0 }; }
    const { width: w, height: h, grey, rgb } = src;
    const step = Math.max(1, Math.round(o.step));
    const cols = Math.floor((w - 1) / step) + 1;
    const rows = Math.floor((h - 1) / step) + 1;
    const n = rows * cols;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const unit = new Float32Array(n);
    const keep = src.keep && src.keep.length === w * h ? src.keep : null;
    const inside = new Uint8Array(keep ? n : 0);
    const aspect = w / h;
    let k = 0;
    for (let r = 0; r < rows; r++) {
      const y = Math.min(h - 1, r * step);
      for (let c = 0; c < cols; c++, k++) {
        const x = Math.min(w - 1, c * step);
        const i = y * w + x;
        const v = o.tone[grey[i]];
        const u = v / 255;
        unit[k] = u;
        if (keep) inside[k] = keep[i] >= 128 ? 1 : 0;
        pos[k * 3] = (x / (w - 1) - 0.5) * aspect;
        pos[k * 3 + 1] = 0.5 - y / (h - 1);
        pos[k * 3 + 2] = u * o.scale;
        if (o.tint === 'picture' && rgb) {
          col[k * 3] = LINEAR[rgb[i * 4]]; col[k * 3 + 1] = LINEAR[rgb[i * 4 + 1]]; col[k * 3 + 2] = LINEAR[rgb[i * 4 + 2]];
        } else if (o.tint === 'depth') {
          col[k * 3] = LINEAR[o.ramp[v * 3]]; col[k * 3 + 1] = LINEAR[o.ramp[v * 3 + 1]]; col[k * 3 + 2] = LINEAR[o.ramp[v * 3 + 2]];
        } else {
          col[k * 3] = col[k * 3 + 1] = col[k * 3 + 2] = LINEAR[v];
        }
      }
    }
    const geo = new BufferGeometry();
    let shownPos = pos;
    let shownCol = col;
    let vertices = n;
    if (keep) {
      vertices = inside.reduce((s, b) => s + b, 0);
      if (o.shape === 'points') {
        shownPos = new Float32Array(vertices * 3);
        shownCol = new Float32Array(vertices * 3);
        for (let j = 0, m = 0; j < n; j++) {
          if (!inside[j]) continue;
          shownPos.set(pos.subarray(j * 3, j * 3 + 3), m * 3);
          shownCol.set(col.subarray(j * 3, j * 3 + 3), m * 3);
          m++;
        }
      }
    }
    geo.setAttribute('position', new BufferAttribute(shownPos, 3));
    geo.setAttribute('color', new BufferAttribute(shownCol, 3));
    let triangles = 0;
    const kept = (a: number, b: number, c: number): boolean => !keep || (inside[a] === 1 && inside[b] === 1 && inside[c] === 1);
    if (o.shape === 'points') {
      this.material = new PointsMaterial({ size: o.pointSize * 0.0025, vertexColors: true, sizeAttenuation: true });
      this.object = new Points(geo, this.material);
    } else {
      const idx = new Uint32Array((rows - 1) * (cols - 1) * 6);
      let t = 0;
      const cut = o.edge > 0 ? o.edge : Infinity;
      for (let r = 0; r < rows - 1; r++) {
        for (let c = 0; c < cols - 1; c++) {
          const a = r * cols + c;
          const b = a + 1;
          const d = a + cols;
          const e = d + 1;
          if (kept(a, d, b) && Math.max(unit[a], unit[d], unit[b]) - Math.min(unit[a], unit[d], unit[b]) <= cut) { idx[t++] = a; idx[t++] = d; idx[t++] = b; }
          if (kept(b, d, e) && Math.max(unit[b], unit[d], unit[e]) - Math.min(unit[b], unit[d], unit[e]) <= cut) { idx[t++] = b; idx[t++] = d; idx[t++] = e; }
        }
      }
      geo.setIndex(new BufferAttribute(idx.subarray(0, t), 1));
      triangles = t / 3;
      if (o.lit) geo.computeVertexNormals();
      const wire = o.shape === 'wire';
      this.material = o.lit
        ? new MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: DoubleSide, wireframe: wire })
        : new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, wireframe: wire });
      this.object = new Mesh(geo, this.material);
    }
    this.scene.add(this.object);
    this.grid.position.y = -0.5 - 0.02;
    this.queue();
    return { vertices, triangles };
  }

  view(name: View): void {
    const d = 2.1;
    const to = new Vector3(0, 0, 0.1);
    const at: Record<View, Vector3> = {
      front: new Vector3(0, 0, d),
      angle: new Vector3(d * 0.55, d * 0.3, d * 0.8),
      top: new Vector3(0, d, 0.2),
      side: new Vector3(d, 0, 0.1),
    };
    this.camera.position.copy(at[name]);
    this.controls.target.copy(to);
    this.camera.lookAt(to);
    this.controls.update();
    this.queue();
  }

  snapshot(): string { this.render(); return this.canvas.toDataURL('image/png'); }

  dispose(): void { this.clear(); this.controls.dispose(); this.renderer.dispose(); }

  private clear(): void {
    if (this.object) { this.scene.remove(this.object); this.object.geometry.dispose(); }
    this.material?.dispose();
    this.object = null;
    this.material = null;
  }

  private size(host: HTMLElement): void {
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.render();
  }

  queue(): void {
    if (this.queued) return;
    this.queued = true;
    requestAnimationFrame(() => this.loop());
  }

  private loop(): void {
    this.queued = false;
    if (this.spin && this.object) this.object.rotation.y += 0.004;
    const moving = this.controls.update();
    this.render();
    if (moving || this.spin) this.queue();
  }

  private render(): void { this.renderer.render(this.scene, this.camera); }
}
