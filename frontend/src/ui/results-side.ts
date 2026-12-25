import { onShellMounted } from '../app';
import { depthApi, type ColourMap, type DepthResultEntry } from '../io/depth-api';
import { el, patchList, q, setAttr, setClass, setDisabled, setHidden, setText, store, stored } from './dom';
import { icon } from './icons';
import { modelStore } from './model-store';
import { notice, noticeError } from './notice';
import { arrange, Panel } from './panel';
import { projectStore } from './project-store';
import { GREY, rampFrom, type ViewMode } from './viewer';
import { chooseResult, onResult, onSelect, selectedItem, shownResult, viewer } from './workspace';

const MODE_KEY = 'formdepth.viewMode';
const MAP_KEY = 'formdepth.colourMap';
const GROUP_KEY = 'formdepth.colourGroup';
const FOLDER_KEY = 'formdepth.exportFolder';
const DEFAULT_FOLDER = '~/Pictures/FormDepth';
const MODES: ReadonlyArray<readonly [ViewMode, string]> = [['depth', 'Depth'], ['picture', 'Picture'], ['wipe', 'Wipe'], ['side', 'Side by side'], ['normals', 'Normals']];

export const VIEW_TOOLS = `<div class="st-seg ui-side-modes" role="group" aria-label="What the stage shows">${MODES.map(([v, l]) => `<button type="button" data-mode="${v}" aria-pressed="false">${l}</button>`).join('')}</div>
<span class="st-grow"></span><span class="ui-side-zoom">Fit</span><button class="ui-btn ui-btn-sm ui-btn-ghost" type="button" data-zoom="1">1:1</button><button class="ui-btn ui-btn-sm ui-btn-ghost" type="button" data-fit>Fit</button>`;

const VIEW = `<section class="ui-side-sec" data-sec="colour"><h3 class="ui-side-title">Colour map</h3>
<div class="st-row"><div class="st-seg ui-side-groups" role="group" aria-label="Which maps"><button type="button" data-group="default" aria-pressed="true" title="The nineteen maps that suit depth best">Default</button><button type="button" data-group="full" aria-pressed="false" title="Every map, each also reversed">Full</button></div><span class="st-grow"></span><button class="ui-btn ui-btn-sm ui-btn-ghost" type="button" data-map="gray" title="Back to plain grey, what the files hold">Grey</button></div>
<input class="ui-input ui-side-filter" type="search" placeholder="Filter 170 maps" aria-label="Filter colour maps" autocomplete="off">
<div class="ui-side-maps" role="listbox" aria-label="Colour maps"></div>
</section>
<section class="ui-side-sec" data-sec="histogram"><h3 class="ui-side-title">Histogram</h3>
<canvas class="ui-side-histogram" width="248" height="64" aria-label="How the depth values spread, near on the right"></canvas>
<div class="ui-side-row ui-side-hist-ends"><span>far</span><span class="ui-side-hist-mid"></span><span>near</span></div>
</section>
<section class="ui-side-sec" data-sec="export"><h3 class="ui-side-title">Export</h3>
<input class="ui-input ui-side-folder" type="text" aria-label="Folder to export to" autocomplete="off" spellcheck="false">
<div class="ui-side-row"><span class="ui-side-note ui-side-export-note">Copies the shown map's files.</span><button class="ui-btn ui-btn-sm" type="button" data-export>${icon('upload')}<span>Export</span></button></div>
</section>
<section class="ui-side-sec" data-sec="results"><h3 class="ui-side-title">Depth maps</h3>
<div class="ui-side-results" role="listbox" aria-label="Depth maps of this picture"></div>
<p class="ui-side-note ui-side-results-empty">No depth map yet. Pick a model in the bar above and press Make depth.</p>
</section>`;

const ROW = `<button class="ui-side-result" type="button" role="option" aria-selected="false"><span class="ui-side-result-name"></span><span class="ui-side-result-meta"></span></button>`;

function fill(node: HTMLElement, r: DepthResultEntry, on: boolean): void {
  setText(q(node, '.ui-side-result-name'), modelStore.find(r.model)?.title ?? r.model);
  const guessed = r.extra?.focalGuessed && !r.extra.camera ? ' (focal length guessed)' : '';
  const unit = r.unit === 'metres' ? `${r.low.toFixed(2)} to ${r.high.toFixed(2)} m${guessed}` : 'relative';
  setText(q(node, '.ui-side-result-meta'), `${r.inputSize} px · ${r.seconds.toFixed(1)} s · ${unit} · ${Object.keys(r.files).length} files`);
  setClass(node, 'is-selected', on);
  setAttr(node, 'aria-selected', String(on));
}

onShellMounted(({ hosts }) => {
  const side = hosts.main.querySelector<HTMLElement>('.ui-ws-side');
  const view = viewer();
  if (!side || !view) return;
  side.innerHTML = VIEW;
  side.classList.add('st-column');
  side.dataset.column = 'depth-right';
  for (const sec of Array.from(side.querySelectorAll<HTMLElement>('.ui-side-sec'))) {
    const title = sec.querySelector('.ui-side-title');
    const panel = new Panel(`depth-${sec.dataset.sec}`, title?.textContent ?? '');
    title?.remove();
    panel.body.append(...Array.from(sec.childNodes));
    sec.replaceWith(panel.root);
  }
  arrange(side);
  const tools = q(hosts.main, '.ui-ws-tools');
  tools.innerHTML = VIEW_TOOLS;
  const modes = q(tools, '.ui-side-modes');
  const zoom = q(tools, '.ui-side-zoom');
  const list = q(side, '.ui-side-results');
  const empty = q(side, '.ui-side-results-empty');

  const paintModes = (): void => {
    for (const b of Array.from(modes.querySelectorAll<HTMLButtonElement>('[data-mode]'))) setAttr(b, 'aria-pressed', String(b.dataset.mode === view.viewMode));
    setText(zoom, `${Math.round(view.zoomLevel * 100)}%`);
  };

  const paintResults = (): void => {
    const made = projectStore.results(selectedItem());
    const shown = shownResult();
    patchList(list, made, { key: (r) => r.id, create: () => el(ROW), update: (node, r) => fill(node, r, r.id === shown) });
    setHidden(empty, made.length > 0);
  };

  let normalsFor = '';
  const loadNormals = (): void => {
    const found = projectStore.results(selectedItem()).find((r) => r.id === shownResult());
    const key = view.viewMode === 'normals' && found?.normalMap ? `${selectedItem()}|${found.id}|${found.normalMap.at}` : '';
    if (key === normalsFor) return;
    normalsFor = key;
    if (!key || !found) { view.setNormals(null); if (view.viewMode === 'normals' && found && !found.video) notice('This depth map has no normal map yet: Make one in Geometry and links.'); return; }
    void depthApi.normalsView(selectedItem(), found.id).then((b) => createImageBitmap(b)).then((bitmap) => {
      if (normalsFor === key) view.setNormals(bitmap); else bitmap.close();
    }).catch(noticeError);
  };

  modes.addEventListener('click', (e) => {
    const mode = (e.target as HTMLElement).closest<HTMLElement>('[data-mode]')?.dataset.mode as ViewMode | undefined;
    if (!mode) return;
    view.setMode(mode);
    store(MODE_KEY, mode);
    loadNormals();
  });
  onSelect(loadNormals);
  onResult(loadNormals);
  projectStore.onChange(loadNormals);
  q(tools, '[data-fit]').addEventListener('click', () => view.fit());
  q(tools, '[data-zoom]').addEventListener('click', () => view.actualSize());
  list.addEventListener('click', (e) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>('.ui-side-result')?.dataset.key;
    if (!id) return;
    chooseResult(id);
    paintResults();
  });

  const maps = q(side, '.ui-side-maps');
  const filter = q<HTMLInputElement>(side, '.ui-side-filter');
  let all: ColourMap[] = [];
  let chosenMap = stored(MAP_KEY) ?? 'gray';
  const groups = q(side, '.ui-side-groups');
  let group = stored(GROUP_KEY) === 'full' ? 'full' : 'default';
  const paintMaps = (): void => {
    const word = filter.value.trim().toLowerCase();
    const shown = all.filter((m) => (group === 'full' || m.group === 'default' || m.name === chosenMap) && (!word || m.name.toLowerCase().includes(word)));
    for (const b of Array.from(groups.querySelectorAll<HTMLButtonElement>('[data-group]'))) setAttr(b, 'aria-pressed', String(b.dataset.group === group));
    patchList(maps, shown, {
      key: (m) => m.name,
      create: (m) => el(`<button class="ui-side-map" type="button" role="option" aria-selected="false"><span class="ui-side-map-swatch" style="background: linear-gradient(90deg, ${m.stops.join(', ')})"></span><span class="ui-side-map-name"></span></button>`),
      update: (node, m) => {
        setText(q(node, '.ui-side-map-name'), m.name);
        setClass(node, 'is-selected', m.name === chosenMap);
        setAttr(node, 'aria-selected', String(m.name === chosenMap));
      },
    });
  };
  const applyMap = (): void => {
    const m = all.find((x) => x.name === chosenMap);
    view.setRamp(m ? rampFrom(m.stops) : GREY);
  };
  maps.addEventListener('click', (e) => {
    const name = (e.target as HTMLElement).closest<HTMLElement>('.ui-side-map')?.dataset.key;
    if (!name) return;
    chosenMap = name;
    store(MAP_KEY, name);
    applyMap();
    paintMaps();
  });
  filter.addEventListener('input', paintMaps);
  groups.addEventListener('click', (e) => {
    const next = (e.target as HTMLElement).closest<HTMLElement>('[data-group]')?.dataset.group;
    if (!next || next === group) return;
    group = next;
    store(GROUP_KEY, group);
    paintMaps();
  });
  q(side, '[data-map="gray"]').addEventListener('click', () => {
    chosenMap = 'gray';
    store(MAP_KEY, chosenMap);
    applyMap();
    paintMaps();
  });
  void depthApi.colourMaps().then((list) => {
    all = list;
    setAttr(filter, 'placeholder', `Filter ${list.length} maps`);
    paintMaps();
    applyMap();
    maps.querySelector<HTMLElement>('.is-selected')?.scrollIntoView({ block: 'nearest' });
  }).catch(() => { setAttr(filter, 'placeholder', 'Colour maps need the model runtime: see Models'); filter.disabled = true; });

  const hist = q<HTMLCanvasElement>(side, '.ui-side-histogram');
  const histMid = q(side, '.ui-side-hist-mid');
  let histOf: Uint8ClampedArray | null = null;
  let histRamp: Uint8ClampedArray | null = null;
  let histTone: Uint8Array | null = null;
  const paintHistogram = (): void => {
    const grey = view.greyPixels;
    if (grey === histOf && view.currentRamp === histRamp && view.currentTone === histTone) return;
    histOf = grey;
    histRamp = view.currentRamp;
    histTone = view.currentTone;
    const tone = histTone;
    const ratio = window.devicePixelRatio || 1;
    const w = hist.clientWidth || 248;
    const h = hist.clientHeight || 64;
    if (hist.width !== Math.round(w * ratio)) hist.width = Math.round(w * ratio);
    if (hist.height !== Math.round(h * ratio)) hist.height = Math.round(h * ratio);
    const c = hist.getContext('2d');
    if (!c) return;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.clearRect(0, 0, w, h);
    if (!grey) { setText(histMid, 'no depth map'); return; }
    const bins = new Uint32Array(64);
    for (let i = 0; i < grey.length; i++) bins[tone[grey[i]] >> 2]++;
    let peak = 1;
    for (const b of bins) peak = Math.max(peak, b);
    const bw = w / bins.length;
    const ramp = view.currentRamp;
    for (let i = 0; i < bins.length; i++) {
      const v = (i * 4 + 2) * 3;
      c.fillStyle = `rgb(${ramp[v]} ${ramp[v + 1]} ${ramp[v + 2]})`;
      const bh = Math.max(1, Math.round((Math.sqrt(bins[i] / peak)) * (h - 2)));
      c.fillRect(i * bw, h - bh, Math.max(1, bw - 1), bh);
    }
    let sum = 0;
    for (let i = 0; i < grey.length; i++) sum += tone[grey[i]];
    setText(histMid, `mean ${Math.round((sum / grey.length / 255) * 100)}%`);
  };
  view.onChange(paintHistogram);

  const folder = q<HTMLInputElement>(side, '.ui-side-folder');
  const exportButton = q<HTMLButtonElement>(side, '[data-export]');
  const exportNote = q(side, '.ui-side-export-note');
  folder.value = stored(FOLDER_KEY) ?? DEFAULT_FOLDER;
  folder.addEventListener('change', () => store(FOLDER_KEY, folder.value.trim() || DEFAULT_FOLDER));
  exportButton.addEventListener('click', () => {
    const item = selectedItem();
    const result = shownResult();
    if (!item || !result) return;
    setDisabled(exportButton, true);
    void depthApi.exportResult(item, folder.value.trim() || DEFAULT_FOLDER, result)
      .then((r) => { setText(exportNote, `${r.files.length} files to ${r.folder}`); setAttr(exportNote, 'title', r.files.join('\n')); })
      .catch(noticeError)
      .finally(() => setDisabled(exportButton, !shownResult()));
  });
  const paintExport = (): void => setDisabled(exportButton, !shownResult());
  onSelect(paintExport);
  projectStore.onChange(paintExport);
  paintExport();

  const kept = stored(MODE_KEY) as ViewMode | null;
  if (kept && MODES.some(([v]) => v === kept)) view.setMode(kept);
  view.onChange(paintModes);
  onSelect(paintResults);
  projectStore.onChange(paintResults);
  modelStore.onChange(paintResults);
  paintModes();
  paintResults();
});
