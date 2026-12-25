import { onShellMounted } from '../app';
import { depthApi } from '../io/depth-api';
import { adjustSettings, onAdjust } from './adjust-panel';
import { noView } from './android';
import { q, setAttr, setHidden, setText, store, stored } from './dom';
import { icon } from './icons';
import { greyOf, maskChoice, onMasks } from './mask-state';
import { onModule, registerModule } from './modules';
import { projectStore } from './project-store';
import { A } from './suite-strings';
import type { ReliefOptions, ReliefScene, Shape, Tint, View } from './relief-scene';
import { toneTable } from './tone';
import { hasDepth, onVideo, video } from './video-state';
import { GREY } from './viewer';
import { onResult, onSelect, selectedItem, shownResult, viewer } from './workspace';

const VIEW_KEY = 'formdepth.3dOptions';
const MAX_SIDE = 1600;

export interface ShapeOptions { shape: Shape; step: number; scale: number; edge: number; tint: Tint; lit: boolean; pointSize: number; spin: boolean; grid: boolean }

export const DEFAULTS: ShapeOptions = { shape: 'mesh', step: 2, scale: 0.3, edge: 0.08, tint: 'picture', lit: false, pointSize: 2, spin: false, grid: true };

function read(): ShapeOptions {
  try { return { ...DEFAULTS, ...(JSON.parse(stored(VIEW_KEY) ?? '{}') as Partial<ShapeOptions>) }; } catch { return { ...DEFAULTS }; }
}

export const shapeOptions: ShapeOptions = read();
const optionListeners = new Set<() => void>();
export const onShapeOptions = (fn: () => void): void => { optionListeners.add(fn); };

export function setShapeOptions(next: Partial<ShapeOptions>): void {
  Object.assign(shapeOptions, next);
  store(VIEW_KEY, JSON.stringify(shapeOptions));
  for (const fn of optionListeners) fn();
}

export interface Source { item: string; result: string; frame: number; video: boolean; metres: boolean }

export function currentSource(): Source | null {
  const id = selectedItem();
  const item = projectStore.item(id);
  if (!item) return null;
  if (item.kind === 'video') {
    if (video.item?.id !== id || !hasDepth(video.frame)) return null;
    return { item: id, result: video.result, frame: video.frame, video: true, metres: false };
  }
  const result = shownResult();
  if (!result) return null;
  const entry = projectStore.results(id).find((r) => r.id === result);
  return { item: id, result, frame: -1, video: false, metres: entry?.unit === 'metres' };
}

const VIEW = `<div class="st-3d">
<div class="st-3d-stage"><div class="st-3d-empty">${icon('cube')}<span class="ui-ws-empty-title">Nothing to raise yet</span><span class="ui-ws-empty-text">Choose a picture with a depth map in Depth, or a video frame with depth in Video. It becomes a relief or a point cloud here.</span></div></div>
<div class="st-3d-tools">
<div class="st-seg st-3d-views" role="group" aria-label="View from"><button type="button" data-view="front" aria-pressed="false">Front</button><button type="button" data-view="angle" aria-pressed="true">Angle</button><button type="button" data-view="top" aria-pressed="false">Top</button><button type="button" data-view="side" aria-pressed="false">Side</button></div>
<button class="ui-btn ui-btn-sm st-3d-spin" type="button" aria-pressed="false" title="Turn the relief slowly">${icon('reset')}<span>Spin</span></button>
<button class="ui-btn ui-btn-sm st-3d-grid" type="button" aria-pressed="true" title="Show the ground grid">${icon('sliders')}<span>Grid</span></button>
<span class="st-grow"></span>
<span class="st-note st-3d-stats"></span>
<span class="st-note st-3d-source"></span>
</div>
<aside class="st-3d-side st-column" data-column="3d-right"></aside>
</div>`;

const mounted: Array<(side: HTMLElement) => void> = [];
let sideHost: HTMLElement | null = null;
export function on3dMounted(fn: (side: HTMLElement) => void): void { if (sideHost) fn(sideHost); else mounted.push(fn); }

async function pixels(blob: Blob, w: number, h: number): Promise<Uint8ClampedArray> {
  const bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  const c = new OffscreenCanvas(w, h);
  const g = c.getContext('2d', { willReadFrequently: true }) as OffscreenCanvasRenderingContext2D;
  g.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  return g.getImageData(0, 0, w, h).data;
}

onShellMounted(() => {
  const root = registerModule({ id: '3d', title: '3D', icon: 'cube', summary: 'Raise a depth map into a relief mesh or a point cloud, turn it about, and export PLY, OBJ or GLB.' });
  root.innerHTML = VIEW;
  const stage = q(root, '.st-3d-stage');
  const empty = q(root, '.st-3d-empty');
  const views = q(root, '.st-3d-views');
  const spin = q<HTMLButtonElement>(root, '.st-3d-spin');
  const grid = q<HTMLButtonElement>(root, '.st-3d-grid');
  const stats = q(root, '.st-3d-stats');
  const sourceNote = q(root, '.st-3d-source');
  let scene: ReliefScene | null = null;
  let loading: Promise<ReliefScene> | null = null;
  let loadedKey = '';
  let wanted = '';
  let queued = false;

  const ensure = (): Promise<ReliefScene> => {
    loading ??= import('./relief-scene').then(({ ReliefScene: Scene }) => {
      scene = new Scene(stage);
      scene.setBackground(getComputedStyle(stage).getPropertyValue('--bg-tertiary').trim() || '#121114');
      scene.view('angle');
      return scene;
    });
    return loading;
  };

  const sourceKey = (s: Source | null): string => {
    if (!s) return '';
    const cut = maskChoice(s.item);
    const m = cut ? projectStore.masks(s.item).find((r) => r.id === cut.mask) : undefined;
    return `${s.item}|${s.result}|${s.frame}|${adjustSettings().smooth}|${cut ? `${cut.mask}:${cut.mask_mode}:${m?.at}:${m?.grow}:${m?.feather}:${m?.invert}:${m?.track?.seconds ?? ''}` : ''}`;
  };

  const options = (): ReliefOptions => ({
    shape: shapeOptions.shape, step: shapeOptions.step, scale: shapeOptions.scale, edge: shapeOptions.edge,
    tint: shapeOptions.tint, lit: shapeOptions.lit, pointSize: shapeOptions.pointSize,
    tone: toneTable(adjustSettings()), ramp: viewer()?.currentRamp ?? GREY,
  });

  const rebuild = (): void => {
    queued = false;
    if (!scene) return;
    scene.spin = shapeOptions.spin;
    scene.showGrid(shapeOptions.grid);
    const made = scene.build(options());
    setText(stats, made.vertices ? `${made.vertices.toLocaleString()} points${made.triangles ? ` · ${made.triangles.toLocaleString()} triangles` : ''}` : '');
  };
  const queueBuild = (): void => { if (!queued) { queued = true; requestAnimationFrame(rebuild); } };

  const load = async (): Promise<void> => {
    const s = currentSource();
    const key = sourceKey(s);
    if (s && noView()) {
      setHidden(empty, false);
      setText(q(empty, '.ui-ws-empty-text'), A.android.noView);
      return;
    }
    setHidden(empty, !!s);
    if (!s) { setText(sourceNote, ''); setText(stats, ''); if (scene) { scene.setInput(null); rebuild(); } return; }
    if (key === loadedKey) { queueBuild(); return; }
    wanted = key;
    const sc = await ensure();
    const item = projectStore.item(s.item);
    if (!item) return;
    const [depthBlob, picBlob] = await Promise.all([
      s.video ? depthApi.depthFrame(s.item, s.result, s.frame) : depthApi.preview(s.item, s.result, adjustSettings().smooth),
      s.video ? depthApi.frame(s.item, s.frame) : depthApi.source(s.item),
    ]).catch(() => [null, null] as const);
    if (wanted !== key || !depthBlob) return;
    const shrink = Math.min(1, MAX_SIDE / Math.max(item.width, item.height));
    const w = Math.max(2, Math.round(item.width * shrink));
    const h = Math.max(2, Math.round(item.height * shrink));
    const [d, p] = await Promise.all([pixels(depthBlob, w, h), picBlob ? pixels(picBlob, w, h) : Promise.resolve(null)]);
    if (wanted !== key) return;
    const grey = new Uint8Array(w * h);
    for (let i = 0, j = 0; i < grey.length; i++, j += 4) grey[i] = d[j];
    const cut = maskChoice(s.item);
    let keep: Uint8Array | null = null;
    if (cut) {
      const alphaBlob = await (s.video ? depthApi.maskFrame(s.item, cut.mask, s.frame) : depthApi.maskFile(s.item, cut.mask, 'alpha')).catch(() => null);
      if (wanted !== key) return;
      if (alphaBlob) {
        const { alpha } = await greyOf(alphaBlob, w, h);
        keep = new Uint8Array(alpha.length);
        for (let i = 0; i < alpha.length; i++) keep[i] = cut.mask_mode === 'background' ? 255 - alpha[i] : alpha[i];
      }
    }
    sc.setInput({ grey, rgb: p, width: w, height: h, keep });
    loadedKey = key;
    const maskName = cut ? projectStore.masks(s.item).find((m) => m.id === cut.mask)?.name ?? cut.mask : '';
    setText(sourceNote, `${item.name}${s.video ? ` · frame ${s.frame}` : ''} · ${s.result}${cut ? ` · ${keep ? '' : 'no frame of '}${maskName} (${cut.mask_mode})` : ''}`);
    rebuild();
  };

  const paintTools = (): void => {
    setAttr(spin, 'aria-pressed', String(shapeOptions.spin));
    setAttr(grid, 'aria-pressed', String(shapeOptions.grid));
  };

  views.addEventListener('click', (e) => {
    const v = (e.target as HTMLElement).closest<HTMLElement>('[data-view]')?.dataset.view as View | undefined;
    if (!v) return;
    scene?.view(v);
    for (const b of Array.from(views.querySelectorAll<HTMLButtonElement>('[data-view]'))) setAttr(b, 'aria-pressed', String(b.dataset.view === v));
  });
  spin.addEventListener('click', () => setShapeOptions({ spin: !shapeOptions.spin }));
  grid.addEventListener('click', () => setShapeOptions({ grid: !shapeOptions.grid }));

  const shown = (): boolean => !root.hidden;
  onModule((id) => { if (id === '3d') void load(); else if (scene) scene.spin = false; });
  onShapeOptions(() => { paintTools(); if (shown()) queueBuild(); });
  onAdjust(() => { if (shown()) void load(); });
  onMasks(() => { if (shown()) void load(); });
  viewer()?.onChange(() => { if (shown()) queueBuild(); });
  onSelect(() => { if (shown()) void load(); });
  onResult(() => { if (shown()) void load(); });
  onVideo((_s, changed) => { if (shown() && !video.playing && (changed.has('frame') || changed.has('stamp') || changed.has('result'))) void load(); });
  projectStore.onChange(() => { if (shown()) void load(); });
  paintTools();
  if (shown()) void load();

  sideHost = q(root, '.st-3d-side');
  for (const fn of mounted.splice(0)) fn(sideHost);
});
