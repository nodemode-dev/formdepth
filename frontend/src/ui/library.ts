import { onShellMounted } from '../app';
import { depthApi, type ProjectItem, type ProjectSnapshot } from '../io/depth-api';
import { el, patchList, q, setAttr, setClass, setHidden, setText, store, stored } from './dom';
import { icon } from './icons';
import { registerModule, showModule } from './modules';
import { noticeError } from './notice';
import { projectStore } from './project-store';
import { Slider } from './slider';
import { select, selectedItem, thumbnail } from './workspace';

const SIZE_KEY = 'formdepth.librarySize';
const SORT_KEY = 'formdepth.librarySort';

const VIEW = `<div class="st-lib">
<div class="st-lib-bar">
<div class="st-seg st-lib-kind" role="group" aria-label="Show"><button type="button" data-kind="all" aria-pressed="true">All</button><button type="button" data-kind="picture" aria-pressed="false">Pictures</button><button type="button" data-kind="video" aria-pressed="false">Videos</button></div>
<label class="st-lib-field">${icon('search')}<input class="ui-input st-lib-filter" type="search" placeholder="Filter by name" aria-label="Filter by name"></label>
<select class="ui-input st-lib-sort" aria-label="Sort"><option value="added">Added order</option><option value="name">Name</option><option value="size">Size</option><option value="maps">Depth maps</option><option value="masks">Masks</option></select>
<span class="st-grow"></span>
<span class="st-note st-lib-count"></span>
<button class="ui-btn ui-btn-sm" type="button" data-cmd="project.choose">${icon('upload')}<span>Add</span></button>
<div class="st-lib-size"></div>
</div>
<div class="st-lib-grid" role="listbox" aria-label="The project's pictures and videos"></div>
<div class="st-lib-empty">${icon('image')}<span class="ui-ws-empty-title">The library is empty</span><span class="ui-ws-empty-text">Drop pictures or videos anywhere on the window, or press Add. Each one keeps its depth maps beside it.</span></div>
</div>`;

const CARD = `<div class="st-card" role="option" aria-selected="false" tabindex="-1">
<span class="st-card-thumb"><img alt="" decoding="async"><span class="st-card-badge"></span></span>
<span class="st-card-name"></span><span class="st-card-meta"></span>
<button class="ui-icon-btn st-card-remove" type="button" title="Remove from the project" aria-label="Remove from the project">${icon('delete')}</button>
</div>`;

function open(item: ProjectItem): void {
  select(item.id);
  showModule(item.kind === 'video' ? 'video' : 'depth');
}

onShellMounted(() => {
  const root = registerModule({ id: 'library', title: 'Library', icon: 'image', summary: 'Browse the project\'s pictures and videos, filter and sort them, and open one.' });
  root.innerHTML = VIEW;
  const grid = q(root, '.st-lib-grid');
  const empty = q(root, '.st-lib-empty');
  const filter = q<HTMLInputElement>(root, '.st-lib-filter');
  const sort = q<HTMLSelectElement>(root, '.st-lib-sort');
  const kindSeg = q(root, '.st-lib-kind');
  const count = q(root, '.st-lib-count');
  let kind = 'all';
  sort.value = stored(SORT_KEY) ?? 'added';
  const size = new Slider({ id: 'size', label: 'Size', min: 120, max: 360, default: 200, step: 10, decimals: 0 }, {
    input: (_id, value, phase) => {
      grid.style.setProperty('--card-w', `${value}px`);
      if (phase === 'end') store(SIZE_KEY, String(value));
    },
  });
  const savedSize = Number(stored(SIZE_KEY) ?? 200);
  size.set(savedSize);
  grid.style.setProperty('--card-w', `${savedSize}px`);
  q(root, '.st-lib-size').appendChild(size.root);

  const paint = (p: ProjectSnapshot = projectStore.snapshot): void => {
    const word = filter.value.trim().toLowerCase();
    const maps = (i: ProjectItem): number => (p.results[i.id] ?? []).length;
    let items = p.items.filter((i) => (kind === 'all' || (i.kind ?? 'picture') === kind) && (!word || i.name.toLowerCase().includes(word)));
    if (sort.value === 'name') items = items.slice().sort((a, b) => a.name.localeCompare(b.name));
    if (sort.value === 'size') items = items.slice().sort((a, b) => b.width * b.height - a.width * a.height);
    if (sort.value === 'maps') items = items.slice().sort((a, b) => maps(b) - maps(a));
    if (sort.value === 'masks') items = items.slice().sort((a, b) => projectStore.masks(b.id).length - projectStore.masks(a.id).length);
    patchList(grid, items, {
      key: (i) => i.id,
      create: () => el(CARD),
      update: (node, i) => {
        setText(q(node, '.st-card-name'), i.name);
        setAttr(node, 'title', i.name);
        const m = maps(i);
        const what = i.kind === 'video' ? `${(i.duration ?? 0).toFixed(1)} s · ${i.frames} frames` : `${i.width} x ${i.height}`;
        const k = projectStore.masks(i.id).length;
        setText(q(node, '.st-card-meta'), `${what} · ${m ? `${m} depth ${m === 1 ? 'map' : 'maps'}` : 'no depth yet'}${k ? ` · ${k} ${k === 1 ? 'mask' : 'masks'}` : ''}`);
        setText(q(node, '.st-card-badge'), i.kind === 'video' ? 'Video' : '');
        setHidden(q(node, '.st-card-badge'), i.kind !== 'video');
        const on = i.id === selectedItem();
        setClass(node, 'is-selected', on);
        setAttr(node, 'aria-selected', String(on));
        const img = q<HTMLImageElement>(node, 'img');
        if (img.dataset.item !== i.id) {
          img.dataset.item = i.id;
          void thumbnail(i).then((url) => { if (img.dataset.item === i.id) img.src = url; }).catch(() => undefined);
        }
      },
    });
    setText(count, `${items.length} of ${p.items.length}`);
    setHidden(empty, p.items.length > 0);
    for (const b of Array.from(kindSeg.querySelectorAll<HTMLButtonElement>('[data-kind]'))) setAttr(b, 'aria-pressed', String(b.dataset.kind === kind));
  };

  grid.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const id = t.closest<HTMLElement>('.st-card')?.dataset.key;
    const item = id ? projectStore.item(id) : undefined;
    if (!item) return;
    if (t.closest('.st-card-remove')) { void depthApi.removeItem(item.id).catch(noticeError); return; }
    select(item.id);
    paint();
  });
  grid.addEventListener('dblclick', (e) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>('.st-card')?.dataset.key;
    const item = id ? projectStore.item(id) : undefined;
    if (item) open(item);
  });
  grid.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const item = projectStore.item(selectedItem());
    if (item) open(item);
  });
  kindSeg.addEventListener('click', (e) => {
    const next = (e.target as HTMLElement).closest<HTMLElement>('[data-kind]')?.dataset.kind;
    if (next) { kind = next; paint(); }
  });
  filter.addEventListener('input', () => paint());
  sort.addEventListener('change', () => { store(SORT_KEY, sort.value); paint(); });
  projectStore.onChange(paint);
  paint();
});
