import { onShellMounted } from '../app';
import { depthApi, type ProjectItem, type ProjectSnapshot } from '../io/depth-api';
import { el, patchList, q, setAttr, setClass, setHidden, setText, store, stored } from './dom';
import { icon } from './icons';
import { registerModule } from './modules';
import { noticeError } from './notice';
import { projectStore } from './project-store';
import { Viewer } from './viewer';

const SELECTED_KEY = 'formdepth.selectedItem';

const VIEW = `<div class="ui-ws">
<div class="ui-ws-bar"></div>
<section class="ui-ws-stage" aria-label="Viewer">
<div class="ui-ws-empty">${icon('depth')}<span class="ui-ws-empty-title">No picture yet</span><span class="ui-ws-empty-text">Drop PNG, JPEG, WebP, BMP or TIFF pictures on the window to start a project. Each gets its depth map from the model you pick above.</span></div>
</section>
<div class="ui-ws-tools" role="toolbar" aria-label="View"></div>
<aside class="ui-ws-side" aria-label="Results"></aside>
<aside class="ui-ws-strip" aria-label="Filmstrip">
<div class="ui-ws-strip-head"><span class="ui-ws-strip-title">Filmstrip</span><span class="ui-ws-strip-count">0</span></div>
<div class="ui-ws-items" role="listbox" aria-orientation="horizontal" aria-label="Pictures and videos in the project"></div>
<p class="ui-ws-strip-empty">Drop pictures or videos anywhere on the window, or press Ctrl+O.</p>
</aside>
</div>`;

const ITEM = `<div class="ui-ws-item" role="option" aria-selected="false" tabindex="-1">
<span class="ui-ws-thumb"><img alt="" decoding="async"></span>
<span class="ui-ws-item-text"><span class="ui-ws-item-name"></span><span class="ui-ws-item-meta"></span></span>
<button class="ui-icon-btn ui-ws-item-remove" type="button" title="Remove from the project" aria-label="Remove from the project">${icon('delete')}</button>
</div>`;

const thumbs = new Map<string, string>();
let selected = stored(SELECTED_KEY) ?? '';
const selectListeners = new Set<(id: string) => void>();

let chosenResult = '';
let viewerRef: Viewer | null = null;
const resultListeners = new Set<() => void>();

export const selectedItem = (): string => selected;
export const onSelect = (fn: (id: string) => void): void => { selectListeners.add(fn); };
export const viewer = (): Viewer | null => viewerRef;
export const onResult = (fn: () => void): void => { resultListeners.add(fn); };
export const shownResult = (): string => {
  const made = projectStore.results(selected);
  return (made.find((r) => r.id === chosenResult) ?? made[made.length - 1])?.id ?? '';
};
export function chooseResult(id: string): void {
  chosenResult = id;
  for (const fn of resultListeners) fn();
}

const pending = new Map<string, Promise<string>>();

export function thumbnail(item: ProjectItem): Promise<string> {
  const known = thumbs.get(item.id);
  if (known) return Promise.resolve(known);
  let asked = pending.get(item.id);
  if (!asked) {
    asked = (item.kind === 'video' ? depthApi.frame(item.id, 0) : depthApi.source(item.id)).then(async (b) => {
      const url = URL.createObjectURL(b);
      const probe = new Image();
      probe.src = url;
      await probe.decode().catch(() => undefined);
      thumbs.set(item.id, url);
      pending.delete(item.id);
      return url;
    });
    pending.set(item.id, asked);
  }
  return asked;
}

function loadThumb(node: HTMLElement, item: ProjectItem): void {
  const img = q<HTMLImageElement>(node, 'img');
  if (img.dataset.item === item.id) return;
  img.dataset.item = item.id;
  void thumbnail(item).then((url) => { if (img.dataset.item === item.id) img.src = url; }).catch(() => undefined);
}

function fill(node: HTMLElement, item: ProjectItem, results: number): void {
  setText(q(node, '.ui-ws-item-name'), item.name);
  setAttr(node, 'title', item.name);
  setText(q(node, '.ui-ws-item-meta'), `${item.width} x ${item.height}${results ? ` · ${results} ${results === 1 ? 'map' : 'maps'}` : ''}`);
  const on = item.id === selected;
  setClass(node, 'is-selected', on);
  setAttr(node, 'aria-selected', String(on));
  loadThumb(node, item);
}

export function select(id: string): void {
  if (id === selected) return;
  selected = id;
  store(SELECTED_KEY, id);
  for (const node of Array.from(document.querySelectorAll<HTMLElement>('.ui-ws-item'))) {
    const on = node.dataset.key === id;
    setClass(node, 'is-selected', on);
    setAttr(node, 'aria-selected', String(on));
  }
  for (const fn of selectListeners) fn(id);
}

onShellMounted(() => {
  const main = registerModule({ id: 'depth', title: 'Depth', icon: 'depth', summary: 'Make, develop and compare depth maps of a picture.' });
  main.innerHTML = VIEW;
  const list = q(main, '.ui-ws-items');
  const empty = q(main, '.ui-ws-strip-empty');
  const count = q(main, '.ui-ws-strip-count');
  const stageEmpty = q(main, '.ui-ws-empty');
  const stage = q(main, '.ui-ws-stage');
  viewerRef = new Viewer(stage);
  const viewer = viewerRef;
  let shownKey = '';

  const refresh = (): void => {
    const made = projectStore.results(selected);
    const chosen = made.find((r) => r.id === chosenResult) ?? made[made.length - 1];
    const key = `${selected}|${chosen?.id ?? ''}|${chosen?.at ?? ''}`;
    if (key === shownKey) return;
    shownKey = key;
    void viewer.show(selected, chosen?.id ?? '');
  };
  onSelect(refresh);
  resultListeners.add(refresh);

  const paint = (p: ProjectSnapshot): void => {
    if (!p.items.some((i) => i.id === selected)) select(p.items[0]?.id ?? '');
    patchList<ProjectItem>(list, p.items, { key: (i) => i.id, create: () => el(ITEM), update: (node, i) => fill(node, i, (p.results[i.id] ?? []).length) });
    for (const id of Array.from(thumbs.keys())) if (!p.items.some((i) => i.id === id)) { URL.revokeObjectURL(thumbs.get(id) ?? ''); thumbs.delete(id); }
    setText(count, String(p.items.length));
    setHidden(empty, p.items.length > 0);
    setHidden(stageEmpty, p.items.length > 0);
    refresh();
  };

  list.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const row = t.closest<HTMLElement>('.ui-ws-item');
    const id = row?.dataset.key;
    if (!id) return;
    if (t.closest('.ui-ws-item-remove')) {
      void depthApi.removeItem(id).catch(noticeError);
      return;
    }
    select(id);
  });

  list.addEventListener('keydown', (e) => {
    const forward = e.key === 'ArrowDown' || e.key === 'ArrowRight';
    if (!forward && e.key !== 'ArrowUp' && e.key !== 'ArrowLeft') return;
    const items = projectStore.snapshot.items;
    const at = items.findIndex((i) => i.id === selected);
    const next = items[Math.max(0, Math.min(items.length - 1, at + (forward ? 1 : -1)))];
    if (!next) return;
    e.preventDefault();
    select(next.id);
    list.querySelector<HTMLElement>(`[data-key="${CSS.escape(next.id)}"]`)?.focus({ preventScroll: false });
  });

  projectStore.onChange(paint);
  projectStore.start();
});
