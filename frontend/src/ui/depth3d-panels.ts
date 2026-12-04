import { depthApi } from '../io/depth-api';
import { adjustSettings } from './adjust-panel';
import { el, q, setAttr, setClass, setDisabled, setText, store, stored } from './dom';
import { icon } from './icons';
import { noticeError } from './notice';
import { arrange, Panel } from './panel';
import { Slider, type SliderSpec } from './slider';
import { isPlain } from './tone';
import { currentSource, DEFAULTS, on3dMounted, onShapeOptions, setShapeOptions, shapeOptions, type ShapeOptions } from './depth3d';
import { maskChoice } from './mask-state';
import { onModule } from './modules';
import { onVideo } from './video-state';
import { onResult, onSelect } from './workspace';

const FORMAT_KEY = 'formdepth.geometryFormat';
const FOLDER_KEY = 'formdepth.geometryFolder';
const METRIC_KEY = 'formdepth.geometryMetric';
const TEXTURE_KEY = 'formdepth.geometryTexture';
const CAMERA_KEY = 'formdepth.geometryCamera';
const NORMALS_KEY = 'formdepth.geometryNormals';
const DECIMATE_KEY = 'formdepth.geometryDecimate';
const DEFAULT_FOLDER = '~/Documents/FormDepth';

type NumberKey = 'step' | 'scale' | 'edge' | 'pointSize';

const SLIDERS: Array<SliderSpec & { id: NumberKey }> = [
  { id: 'step', label: 'Step', min: 1, max: 16, default: DEFAULTS.step, step: 1, decimals: 0, title: 'Take every n-th pixel. 1 is the finest and heaviest' },
  { id: 'scale', label: 'Depth', min: 0, max: 2, default: DEFAULTS.scale, step: 0.01, decimals: 2, title: 'How far the nearest point stands out, in picture heights' },
  { id: 'edge', label: 'Edge cut', min: 0, max: 0.5, default: DEFAULTS.edge, step: 0.01, decimals: 2, title: 'Leave out triangles whose corners differ in depth by more than this, so a near subject does not stretch onto the background. 0 keeps all' },
  { id: 'pointSize', label: 'Point size', min: 0.5, max: 8, default: DEFAULTS.pointSize, step: 0.1, decimals: 1, title: 'The size of each point when Shape is Points' },
];

const SEG = (name: string, label: string, items: Array<[string, string]>): string =>
  `<div class="st-seg" role="group" aria-label="${label}" data-seg="${name}">${items.map(([v, t]) => `<button type="button" data-value="${v}" aria-pressed="false">${t}</button>`).join('')}</div>`;

const EXPORT = `<div class="st-stack">
${SEG('format', 'File', [['glb', 'GLB'], ['ply', 'PLY'], ['obj', 'OBJ']])}
<label class="st-check st-3dx-metric-row"><input type="checkbox" class="st-3dx-metric"><span>Place in metres</span><span class="st-note st-3dx-metric-note"></span></label>
<label class="st-check"><input type="checkbox" class="st-3dx-texture"><span>Picture as a texture (GLB mesh)</span></label>
<label class="st-check"><input type="checkbox" class="st-3dx-camera"><span>Camera in the file</span></label>
<label class="st-field"><span>Normals</span><select class="ui-input st-3dx-normals" aria-label="Normals in the file"><option value="auto">The model's, else from depth</option><option value="depth">From the depth map</option><option value="none">None</option></select></label>
<label class="st-field"><span>Triangles</span><select class="ui-input st-3dx-decimate" aria-label="Decimate the mesh"><option value="0">Every triangle</option><option value="500000">500,000</option><option value="200000">200,000</option><option value="50000">50,000</option><option value="10000">10,000</option></select></label>
<label class="st-field"><span>Folder</span><input class="ui-input st-3dx-folder" type="text" spellcheck="false" autocomplete="off" aria-label="Folder to export to"></label>
<div class="st-row"><button class="ui-btn ui-btn-sm ui-btn-primary st-3dx-go" type="button">${icon('upload')}<span>Export</span></button></div>
<p class="st-note st-3dx-note" aria-live="polite"></p>
</div>`;

on3dMounted((side) => {
  const shape = new Panel('3d-shape', 'Shape');
  shape.body.appendChild(el(`<div class="st-stack">${SEG('shape', 'Shape', [['mesh', 'Mesh'], ['wire', 'Wire'], ['points', 'Points']])}<div class="st-3d-sliders"></div></div>`));
  const reset = el<HTMLButtonElement>(`<span class="ui-icon-btn" role="button" tabindex="0" title="Back to the starting shape" aria-label="Back to the starting shape">${icon('reset')}</span>`);
  shape.tools.appendChild(reset);
  const look = new Panel('3d-look', 'Look');
  look.body.appendChild(el(`<div class="st-stack"><p class="st-label">Colour</p>${SEG('tint', 'Colour', [['picture', 'Picture'], ['depth', 'Colour map'], ['grey', 'Grey']])}<p class="st-label">Shading</p>${SEG('lit', 'Shading', [['flat', 'Flat'], ['lit', 'Lit']])}<p class="st-note">Depth, colour map and tone follow the Depth module's Adjust and Colour map sections.</p></div>`));
  const exp = new Panel('3d-export', 'Export');
  exp.body.appendChild(el(EXPORT));
  side.append(shape.root, look.root, exp.root);
  arrange(side);

  const sliders = new Map<NumberKey, Slider>();
  const host = q(shape.body, '.st-3d-sliders');
  for (const spec of SLIDERS) {
    const s = new Slider(spec, { input: (_id, value) => setShapeOptions({ [spec.id]: value } as Partial<ShapeOptions>) });
    sliders.set(spec.id, s);
    host.appendChild(s.root);
  }

  const metric = q<HTMLInputElement>(exp.body, '.st-3dx-metric');
  const metricNote = q(exp.body, '.st-3dx-metric-note');
  const folder = q<HTMLInputElement>(exp.body, '.st-3dx-folder');
  const go = q<HTMLButtonElement>(exp.body, '.st-3dx-go');
  const note = q(exp.body, '.st-3dx-note');
  const texture = q<HTMLInputElement>(exp.body, '.st-3dx-texture');
  const camera = q<HTMLInputElement>(exp.body, '.st-3dx-camera');
  const normals = q<HTMLSelectElement>(exp.body, '.st-3dx-normals');
  const decimate = q<HTMLSelectElement>(exp.body, '.st-3dx-decimate');
  let fmt = stored(FORMAT_KEY) ?? 'glb';
  metric.checked = stored(METRIC_KEY) === '1';
  texture.checked = stored(TEXTURE_KEY) !== '0';
  camera.checked = stored(CAMERA_KEY) !== '0';
  normals.value = stored(NORMALS_KEY) ?? 'auto';
  decimate.value = stored(DECIMATE_KEY) ?? '0';
  if (!normals.value) normals.value = 'auto';
  if (!decimate.value) decimate.value = '0';
  texture.addEventListener('change', () => store(TEXTURE_KEY, texture.checked ? '1' : '0'));
  camera.addEventListener('change', () => store(CAMERA_KEY, camera.checked ? '1' : '0'));
  normals.addEventListener('change', () => store(NORMALS_KEY, normals.value));
  decimate.addEventListener('change', () => store(DECIMATE_KEY, decimate.value));
  folder.value = stored(FOLDER_KEY) ?? DEFAULT_FOLDER;
  let busy = false;

  const press = (root: HTMLElement, name: string, value: string): void => {
    for (const b of Array.from(root.querySelectorAll<HTMLButtonElement>(`[data-seg="${name}"] [data-value]`))) setAttr(b, 'aria-pressed', String(b.dataset.value === value));
  };

  const paint = (): void => {
    press(shape.body, 'shape', shapeOptions.shape);
    press(look.body, 'tint', shapeOptions.tint);
    press(look.body, 'lit', shapeOptions.lit ? 'lit' : 'flat');
    press(exp.body, 'format', fmt);
    for (const [k, s] of sliders) s.set(shapeOptions[k]);
    sliders.get('pointSize')?.setDisabled(shapeOptions.shape !== 'points');
    sliders.get('edge')?.setDisabled(shapeOptions.shape === 'points');
    const src = currentSource();
    setDisabled(metric, !src?.metres);
    setClass(metric.parentElement, 'is-off', !src?.metres);
    setText(metricNote, src?.metres ? '' : 'metric models only');
    setDisabled(go, busy || !src || src.video);
    const mesh = shapeOptions.shape !== 'points';
    setDisabled(decimate, !mesh);
    setDisabled(texture, !mesh || fmt !== 'glb');
    if (src?.video) setText(note, 'Files come from picture depth maps; for a video frame, export the frame\'s depth from Video and add it as a picture.');
  };

  const pick = (root: HTMLElement, name: string, fn: (v: string) => void): void => {
    q(root, `[data-seg="${name}"]`).addEventListener('click', (e) => {
      const v = (e.target as HTMLElement).closest<HTMLElement>('[data-value]')?.dataset.value;
      if (v) fn(v);
    });
  };
  pick(shape.body, 'shape', (v) => setShapeOptions({ shape: v as ShapeOptions['shape'] }));
  pick(look.body, 'tint', (v) => setShapeOptions({ tint: v as ShapeOptions['tint'] }));
  pick(look.body, 'lit', (v) => setShapeOptions({ lit: v === 'lit' }));
  pick(exp.body, 'format', (v) => { fmt = v; store(FORMAT_KEY, v); paint(); });
  reset.addEventListener('click', (e) => { e.stopPropagation(); setShapeOptions({ shape: DEFAULTS.shape, step: DEFAULTS.step, scale: DEFAULTS.scale, edge: DEFAULTS.edge, pointSize: DEFAULTS.pointSize }); });
  metric.addEventListener('change', () => store(METRIC_KEY, metric.checked ? '1' : '0'));
  folder.addEventListener('change', () => store(FOLDER_KEY, folder.value.trim() || DEFAULT_FOLDER));

  go.addEventListener('click', () => {
    const src = currentSource();
    if (!src || src.video) return;
    const o = shapeOptions;
    const params: Record<string, unknown> = {
      item: src.item, result: src.result, folder: folder.value.trim() || DEFAULT_FOLDER, format: fmt,
      kind: o.shape === 'points' ? 'points' : 'mesh', step: Math.round(o.step), scale: o.scale, edge: o.edge,
      colour: o.tint === 'picture' ? 'picture' : o.tint === 'depth' ? 'map' : 'depth',
      metric: metric.checked && src.metres,
      normals: normals.value, texture: texture.checked, camera: camera.checked,
      decimate: o.shape === 'points' ? 0 : Number(decimate.value),
    };
    if (o.tint === 'depth') params.colour_map = stored('formdepth.colourMap') ?? 'Spectral_r';
    const s = adjustSettings();
    if (!isPlain(s)) Object.assign(params, s);
    const cut = maskChoice(src.item);
    if (cut) Object.assign(params, cut);
    busy = true;
    setText(note, 'Writing');
    paint();
    void depthApi.geometryExport(params)
      .then((r) => { setText(note, `${r.vertices.toLocaleString()} points${r.triangles ? `, ${r.triangles.toLocaleString()} triangles` : ''} to ${r.file}`); setAttr(note, 'title', r.file); })
      .catch((err: unknown) => { setText(note, 'Not exported'); noticeError(err); })
      .finally(() => { busy = false; paint(); });
  });

  onShapeOptions(paint);
  onSelect(paint);
  onResult(paint);
  onModule((id) => { if (id === '3d') paint(); });
  onVideo((_s, changed) => { if (changed.has('frame') || changed.has('item')) paint(); });
  paint();
});
