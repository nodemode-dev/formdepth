import { onShellMounted } from '../app';
import { el, store, stored } from './dom';
import { icon } from './icons';
import { arrange, Panel } from './panel';
import { Slider, type SliderSpec } from './slider';
import { PLAIN, type DepthSettings } from './tone';
import { viewer } from './workspace';

const KEY = 'formdepth.adjust';

const SPECS: SliderSpec[] = [
  { id: 'smooth', label: 'Smooth (keeps edges)', min: 0, max: 24, default: 0, step: 1, decimals: 0, title: 'Radius in pixels of the edge-keeping smoothing the engine applies first' },
  { id: 'near', label: 'Black point', min: 0, max: 0.99, default: 0, step: 0.01, decimals: 2, track: { from: '#000000', to: '#808080' }, title: 'Everything farther than this becomes black' },
  { id: 'far', label: 'White point', min: 0.01, max: 1, default: 1, step: 0.01, decimals: 2, track: { from: '#808080', to: '#ffffff' }, title: 'Everything nearer than this becomes white' },
  { id: 'gamma', label: 'Gamma', min: 0.2, max: 5, default: 1, step: 0.01, decimals: 2, title: 'Above 1 lifts the middle distances' },
  { id: 'contrast', label: 'Contrast', min: -99, max: 99, default: 0, step: 1, decimals: 0 },
  { id: 'brightness', label: 'Brightness', min: -100, max: 100, default: 0, step: 1, decimals: 0 },
  { id: 'levels', label: 'Levels (0 is smooth)', min: 0, max: 64, default: 0, step: 1, decimals: 0, title: 'Steps the map into this many flat layers, as for a relief or a stencil' },
];

const listeners = new Set<(s: DepthSettings) => void>();
let current: DepthSettings = { ...PLAIN };

let setAll: (next: DepthSettings) => void = (next) => { current = { ...PLAIN, ...next }; };

export const adjustSettings = (): DepthSettings => ({ ...current });
export const applyAdjust = (next: Partial<DepthSettings>): void => setAll({ ...PLAIN, ...next });
export const onAdjust = (fn: (s: DepthSettings) => void): void => { listeners.add(fn); };

function load(): DepthSettings {
  try { return { ...PLAIN, ...(JSON.parse(stored(KEY) ?? '{}') as Partial<DepthSettings>) }; } catch { return { ...PLAIN }; }
}

onShellMounted(({ hosts }) => {
  const column = hosts.main.querySelector<HTMLElement>('.ui-ws-side');
  const view = viewer();
  if (!column || !view) return;
  const reset = el<HTMLButtonElement>(`<button class="ui-icon-btn" type="button" title="Reset every adjustment" aria-label="Reset every adjustment">${icon('reset')}</button>`);
  const panel = new Panel('depth-adjust', 'Adjust');
  panel.tools.appendChild(reset);
  current = load();
  const sliders = new Map<string, Slider>();
  const invert = el<HTMLLabelElement>('<label class="st-check"><input type="checkbox"><span>Invert (far is white)</span></label>');
  const box = invert.querySelector('input') as HTMLInputElement;

  const narrow = el<HTMLParagraphElement>('<p class="st-note">Stepped here only: the stage is 8-bit, written files are not.</p>');

  const apply = (persist: boolean): void => {
    if (current.far - current.near < 0.01) current.far = Math.min(1, current.near + 0.01);
    narrow.style.visibility = current.far - current.near < 0.1 ? 'visible' : 'hidden';
    view.setTone(current);
    for (const fn of listeners) fn({ ...current });
    if (persist) store(KEY, JSON.stringify(current));
  };

  for (const spec of SPECS) {
    const slider = new Slider(spec, {
      input: (id, value, phase) => {
        if (id === 'smooth' && phase === 'drag') return;
        (current as unknown as Record<string, number>)[id] = value;
        apply(phase === 'end');
      },
    });
    slider.set((current as unknown as Record<string, number>)[spec.id]);
    sliders.set(spec.id, slider);
    panel.body.appendChild(slider.root);
  }
  box.checked = current.invert;
  box.addEventListener('change', () => { current.invert = box.checked; apply(true); });
  panel.body.appendChild(invert);
  panel.body.appendChild(narrow);
  setAll = (next: DepthSettings): void => {
    current = { ...PLAIN, ...next };
    for (const [id, slider] of sliders) slider.set((current as unknown as Record<string, number>)[id]);
    box.checked = current.invert;
    apply(true);
  };
  reset.addEventListener('click', () => setAll({ ...PLAIN }));
  column.prepend(panel.root);
  arrange(column);
  apply(false);
});
