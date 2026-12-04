import { onShellMounted } from '../app';
import { applyAdjust } from './adjust-panel';
import { el, patchList, q, setText, store } from './dom';
import { arrange, Panel } from './panel';
import type { DepthSettings } from './tone';
import { viewer } from './workspace';

interface Preset { id: string; title: string; kind: string; settings: Partial<DepthSettings>; map: string }

const PRESETS: Preset[] = [
  { id: 'plain', title: 'Plain', kind: 'As made', settings: {}, map: 'gray' },
  { id: 'relief', title: 'Clean relief', kind: '3D', settings: { smooth: 6, gamma: 1.2 }, map: 'gray' },
  { id: 'stencil', title: 'Stencil layers', kind: '3D', settings: { smooth: 4, levels: 8 }, map: 'gray' },
  { id: 'fog', title: 'Fog pass', kind: 'Compositing', settings: { invert: true, gamma: 0.7 }, map: 'gray' },
  { id: 'focus-near', title: 'Near subject', kind: 'Compositing', settings: { near: 0.45, contrast: 25 }, map: 'gray' },
  { id: 'background', title: 'Background only', kind: 'Compositing', settings: { far: 0.4, invert: true }, map: 'gray' },
  { id: 'punch', title: 'High contrast', kind: 'Look', settings: { contrast: 45, gamma: 1.1 }, map: 'gray' },
  { id: 'spectral', title: 'Spectral', kind: 'Colour', settings: {}, map: 'Spectral_r' },
  { id: 'turbo', title: 'Turbo', kind: 'Colour', settings: { gamma: 1.2 }, map: 'turbo' },
  { id: 'thermal', title: 'Thermal', kind: 'Colour', settings: { contrast: 15 }, map: 'inferno' },
  { id: 'terrain', title: 'Terrain', kind: 'Colour', settings: { smooth: 3 }, map: 'terrain' },
  { id: 'contours', title: 'Contours', kind: 'Colour', settings: { levels: 16 }, map: 'viridis' },
];

const NAV = `<canvas class="st-nav" width="256" height="150" aria-label="The whole picture; click to look there"></canvas>
<div class="st-row"><span class="st-note st-nav-zoom st-grow"></span></div>`;

onShellMounted(({ hosts }) => {
  const module = hosts.main.querySelector<HTMLElement>('.ui-ws');
  const view = viewer();
  if (!module || !view) return;
  const left = el<HTMLElement>('<aside class="ui-ws-left st-column" data-column="depth-left" aria-label="Navigator, presets and depth maps"></aside>');
  module.appendChild(left);

  const nav = new Panel('depth-navigator', 'Navigator');
  nav.body.innerHTML = NAV;
  const canvas = q<HTMLCanvasElement>(nav.body, '.st-nav');
  const zoomText = q(nav.body, '.st-nav-zoom');
  const drawNav = (): void => {
    const ratio = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 256;
    const h = canvas.clientHeight || 150;
    if (canvas.width !== Math.round(w * ratio)) canvas.width = Math.round(w * ratio);
    if (canvas.height !== Math.round(h * ratio)) canvas.height = Math.round(h * ratio);
    const c = canvas.getContext('2d');
    if (!c) return;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.clearRect(0, 0, w, h);
    const image = view.frameImage();
    const rect = view.viewRect();
    if (!image || !rect) { setText(zoomText, ''); return; }
    const s = Math.min(w / image.width, h / image.height);
    const dw = image.width * s;
    const dh = image.height * s;
    const ox = (w - dw) / 2;
    const oy = (h - dh) / 2;
    c.drawImage(image, ox, oy, dw, dh);
    c.strokeStyle = getComputedStyle(canvas).getPropertyValue('--accent-color').trim() || 'white';
    c.lineWidth = 1.5;
    c.strokeRect(ox + Math.max(0, rect.x) * dw, oy + Math.max(0, rect.y) * dh, Math.min(1, rect.w) * dw, Math.min(1, rect.h) * dh);
    setText(zoomText, `Zoom ${Math.round(view.zoomLevel * 100)}%`);
  };
  canvas.addEventListener('click', (e) => {
    const image = view.frameImage();
    if (!image) return;
    const r = canvas.getBoundingClientRect();
    const s = Math.min(r.width / image.width, r.height / image.height);
    const ox = (r.width - image.width * s) / 2;
    const oy = (r.height - image.height * s) / 2;
    view.centreOn((e.clientX - r.left - ox) / (image.width * s), (e.clientY - r.top - oy) / (image.height * s));
  });
  let frame = 0;
  view.onChange(() => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; drawNav(); }); });

  const presets = new Panel('depth-presets', 'Presets');
  const list = el('<div class="st-presets" role="list"></div>');
  presets.body.appendChild(list);
  patchList(list, PRESETS, {
    key: (p) => p.id,
    create: () => el(`<button class="st-preset" type="button" role="listitem"><span class="st-preset-title"></span><span class="st-preset-kind"></span></button>`),
    update: (node, p) => { setText(q(node, '.st-preset-title'), p.title); setText(q(node, '.st-preset-kind'), p.kind); },
  });
  list.addEventListener('click', (e) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>('.st-preset')?.dataset.key;
    const preset = PRESETS.find((p) => p.id === id);
    if (!preset) return;
    applyAdjust(preset.settings);
    store('formdepth.colourMap', preset.map);
    const row = hosts.main.querySelector<HTMLElement>(`.ui-side-map[data-key="${CSS.escape(preset.map)}"]`) ?? hosts.main.querySelector<HTMLElement>('[data-map="gray"]');
    row?.click();
  });

  left.append(nav.root, presets.root);
  const results = hosts.main.querySelector<HTMLElement>('[data-panel="depth-results"]');
  if (results) left.appendChild(results);
  arrange(left);
  drawNav();
});
