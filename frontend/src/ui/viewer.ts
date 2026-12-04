import { depthApi } from '../io/depth-api';
import { PLAIN, toneTable, type DepthSettings } from './tone';

export type ViewMode = 'depth' | 'picture' | 'wipe' | 'side';

const MIN_ZOOM = 0.05;
const MAX_ZOOM = 32;
const STOPS = 256;

export function rampFrom(stops: string[]): Uint8ClampedArray {
  const rgb = stops.map((h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
  const out = new Uint8ClampedArray(STOPS * 3);
  for (let i = 0; i < STOPS; i++) {
    const at = (i / (STOPS - 1)) * (rgb.length - 1);
    const lo = Math.floor(at);
    const hi = Math.min(rgb.length - 1, lo + 1);
    const t = at - lo;
    for (let c = 0; c < 3; c++) out[i * 3 + c] = rgb[lo][c] + (rgb[hi][c] - rgb[lo][c]) * t;
  }
  return out;
}

export const GREY = rampFrom(['#000000', '#ffffff']);

export class Viewer {
  readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private picture: ImageBitmap | null = null;
  private grey: Uint8ClampedArray | null = null;
  private greyW = 0;
  private greyH = 0;
  private depth: ImageBitmap | null = null;
  private ramp = GREY;
  private tone = toneTable(PLAIN);
  private smooth = 0;
  private shown = { item: '', result: '' };
  private mode: ViewMode = 'depth';
  private zoom = 1;
  private panX = 0;
  private panY = 0;
  private fitted = true;
  private wipe = 0.5;
  private ticket = 0;
  private raf = 0;
  private readonly changeListeners = new Set<() => void>();

  constructor(host: HTMLElement) {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'ui-viewer';
    this.canvas.tabIndex = 0;
    this.canvas.setAttribute('aria-label', 'Picture and depth map; scroll to zoom, drag to move, double-click to fit');
    host.appendChild(this.canvas);
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('no 2d canvas');
    this.ctx = ctx;
    new ResizeObserver(() => this.queue()).observe(host);
    this.bindPointer();
  }

  onChange(fn: () => void): void { this.changeListeners.add(fn); }

  get greyPixels(): Uint8ClampedArray | null { return this.grey; }
  get currentRamp(): Uint8ClampedArray { return this.ramp; }
  get currentTone(): Uint8Array { return this.tone; }
  get viewMode(): ViewMode { return this.mode; }
  get hasDepth(): boolean { return this.depth !== null; }
  get zoomLevel(): number { return this.zoom; }

  setTone(settings: DepthSettings): void {
    const smoothChanged = settings.smooth !== this.smooth;
    this.tone = toneTable(settings);
    this.smooth = settings.smooth;
    if (smoothChanged && this.shown.item && this.shown.result) void this.show(this.shown.item, this.shown.result);
    else void this.paintDepth().then(() => { this.queue(); for (const fn of this.changeListeners) fn(); });
  }

  async show(item: string, result: string): Promise<void> {
    const ticket = ++this.ticket;
    this.shown = { item, result };
    if (!item) { this.swap(null, null, 0, 0); return; }
    const [pic, grey] = await Promise.all([
      depthApi.source(item).then((b) => createImageBitmap(b, { imageOrientation: 'from-image' })).catch(() => null),
      result ? depthApi.preview(item, result, this.smooth).then((b) => this.readGrey(b)).catch(() => null) : Promise.resolve(null),
    ]);
    if (ticket !== this.ticket) { pic?.close(); return; }
    const keepView = this.picture !== null && pic !== null && this.picture.width === pic.width && this.picture.height === pic.height;
    if (!keepView) this.fitted = true;
    this.swap(pic, grey?.pixels ?? null, grey?.w ?? 0, grey?.h ?? 0);
  }

  setRamp(ramp: Uint8ClampedArray): void {
    this.ramp = ramp;
    void this.paintDepth().then(() => { this.queue(); for (const fn of this.changeListeners) fn(); });
  }

  setMode(mode: ViewMode): void {
    if (this.mode === mode) return;
    this.mode = mode;
    this.fitted = true;
    this.queue();
    for (const fn of this.changeListeners) fn();
  }

  fit(): void { this.fitted = true; this.queue(); for (const fn of this.changeListeners) fn(); }

  frameImage(): ImageBitmap | null {
    return this.mode === 'picture' || !this.depth ? this.picture : this.depth;
  }

  viewRect(): { x: number; y: number; w: number; h: number } | null {
    const host = this.canvas.parentElement;
    const p = this.picture;
    if (!host || !p) return null;
    return { x: -this.panX / this.zoom / p.width, y: -this.panY / this.zoom / p.height, w: host.clientWidth / this.zoom / p.width, h: host.clientHeight / this.zoom / p.height };
  }

  centreOn(fx: number, fy: number): void {
    const host = this.canvas.parentElement;
    const p = this.picture;
    if (!host || !p) return;
    this.panX = host.clientWidth / 2 - fx * p.width * this.zoom;
    this.panY = host.clientHeight / 2 - fy * p.height * this.zoom;
    this.fitted = false;
    this.queue();
    for (const fn of this.changeListeners) fn();
  }

  actualSize(): void {
    const host = this.canvas.parentElement;
    const p = this.picture;
    if (!host || !p) return;
    const ratio = window.devicePixelRatio || 1;
    const cx = host.clientWidth / 2;
    const cy = host.clientHeight / 2;
    const next = 1 / ratio;
    this.panX = cx - (cx - this.panX) * (next / this.zoom);
    this.panY = cy - (cy - this.panY) * (next / this.zoom);
    this.zoom = next;
    this.fitted = false;
    this.queue();
    for (const fn of this.changeListeners) fn();
  }

  private async readGrey(b: Blob): Promise<{ pixels: Uint8ClampedArray; w: number; h: number }> {
    const bmp = await createImageBitmap(b);
    const off = new OffscreenCanvas(bmp.width, bmp.height);
    const c = off.getContext('2d', { willReadFrequently: true });
    if (!c) throw new Error('no canvas');
    c.drawImage(bmp, 0, 0);
    const data = c.getImageData(0, 0, bmp.width, bmp.height).data;
    const out = new Uint8ClampedArray(bmp.width * bmp.height);
    for (let i = 0, j = 0; j < out.length; i += 4, j++) out[j] = data[i];
    bmp.close();
    return { pixels: out, w: off.width, h: off.height };
  }

  private swap(pic: ImageBitmap | null, grey: Uint8ClampedArray | null, w: number, h: number): void {
    this.picture?.close();
    this.picture = pic;
    this.grey = grey;
    this.greyW = w;
    this.greyH = h;
    void this.paintDepth().then(() => { this.queue(); for (const fn of this.changeListeners) fn(); });
  }

  private async paintDepth(): Promise<void> {
    const grey = this.grey;
    if (!grey) { this.depth?.close(); this.depth = null; return; }
    const img = new ImageData(this.greyW, this.greyH);
    const px = img.data;
    const ramp = this.ramp;
    const tone = this.tone;
    for (let j = 0, i = 0; j < grey.length; j++, i += 4) {
      const v = tone[grey[j]] * 3;
      px[i] = ramp[v];
      px[i + 1] = ramp[v + 1];
      px[i + 2] = ramp[v + 2];
      px[i + 3] = 255;
    }
    const next = await createImageBitmap(img);
    if (grey !== this.grey) { next.close(); return; }
    this.depth?.close();
    this.depth = next;
  }

  private size(): { w: number; h: number } {
    const p = this.picture;
    if (!p) return { w: this.greyW, h: this.greyH };
    return this.mode === 'side' ? { w: p.width * 2 + Math.round(p.width * 0.02), h: p.height } : { w: p.width, h: p.height };
  }

  private fitNow(cw: number, ch: number): void {
    const { w, h } = this.size();
    if (!w || !h) return;
    this.zoom = Math.min(cw / w, ch / h) * 0.94;
    this.panX = (cw - w * this.zoom) / 2;
    this.panY = (ch - h * this.zoom) / 2;
  }

  private queue(): void {
    if (this.raf) return;
    this.raf = requestAnimationFrame(() => { this.raf = 0; this.draw(); });
  }

  private draw(): void {
    const ratio = window.devicePixelRatio || 1;
    const host = this.canvas.parentElement;
    if (!host) return;
    const cw = host.clientWidth;
    const ch = host.clientHeight;
    const bw = Math.max(1, Math.round(cw * ratio));
    const bh = Math.max(1, Math.round(ch * ratio));
    if (this.canvas.width !== bw || this.canvas.height !== bh) { this.canvas.width = bw; this.canvas.height = bh; }
    if (this.fitted) {
      const before = this.zoom;
      this.fitNow(cw, ch);
      if (this.zoom !== before) for (const fn of this.changeListeners) fn();
    }
    const c = this.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, bw, bh);
    const p = this.picture;
    if (!p) return;
    c.setTransform(ratio * this.zoom, 0, 0, ratio * this.zoom, ratio * this.panX, ratio * this.panY);
    c.imageSmoothingEnabled = this.zoom < 2;
    c.imageSmoothingQuality = 'high';
    const d = this.depth;
    if (this.mode === 'picture' || !d) c.drawImage(p, 0, 0);
    else if (this.mode === 'depth') c.drawImage(d, 0, 0, p.width, p.height);
    else if (this.mode === 'side') {
      c.drawImage(p, 0, 0);
      c.drawImage(d, p.width + Math.round(p.width * 0.02), 0, p.width, p.height);
    } else {
      const cut = p.width * this.wipe;
      c.drawImage(p, 0, 0);
      c.save();
      c.beginPath();
      c.rect(cut, 0, p.width - cut, p.height);
      c.clip();
      c.drawImage(d, 0, 0, p.width, p.height);
      c.restore();
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      const x = Math.round(this.panX + cut * this.zoom) + 0.5;
      c.strokeStyle = getComputedStyle(this.canvas).getPropertyValue('--accent-color').trim() || 'white';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x, this.panY);
      c.lineTo(x, this.panY + p.height * this.zoom);
      c.stroke();
    }
  }

  private bindPointer(): void {
    const cv = this.canvas;
    cv.addEventListener('wheel', (e) => {
      if (!this.picture) return;
      e.preventDefault();
      const r = cv.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, this.zoom * Math.exp(-e.deltaY * 0.0015)));
      this.panX = x - (x - this.panX) * (next / this.zoom);
      this.panY = y - (y - this.panY) * (next / this.zoom);
      this.zoom = next;
      this.fitted = false;
      this.queue();
      for (const fn of this.changeListeners) fn();
    }, { passive: false });
    cv.addEventListener('dblclick', () => this.fit());
    cv.addEventListener('pointerdown', (e) => {
      if (!this.picture || e.button !== 0) return;
      cv.setPointerCapture(e.pointerId);
      const wiping = this.mode === 'wipe' && this.nearWipe(e);
      let lastX = e.clientX;
      let lastY = e.clientY;
      const move = (ev: PointerEvent): void => {
        if (wiping) {
          this.wipeAt(ev);
        } else {
          this.panX += ev.clientX - lastX;
          this.panY += ev.clientY - lastY;
          this.fitted = false;
        }
        lastX = ev.clientX;
        lastY = ev.clientY;
        this.queue();
      };
      const up = (): void => {
        cv.removeEventListener('pointermove', move);
        cv.removeEventListener('pointerup', up);
        cv.removeEventListener('pointercancel', up);
        for (const fn of this.changeListeners) fn();
      };
      cv.addEventListener('pointermove', move);
      cv.addEventListener('pointerup', up);
      cv.addEventListener('pointercancel', up);
    });
  }

  private nearWipe(e: PointerEvent): boolean {
    const p = this.picture;
    if (!p) return false;
    const r = this.canvas.getBoundingClientRect();
    const x = this.panX + p.width * this.wipe * this.zoom;
    return Math.abs(e.clientX - r.left - x) < 12;
  }

  private wipeAt(e: PointerEvent): void {
    const p = this.picture;
    if (!p) return;
    const r = this.canvas.getBoundingClientRect();
    this.wipe = Math.max(0, Math.min(1, (e.clientX - r.left - this.panX) / (p.width * this.zoom)));
  }
}
