import { onShellMounted } from '../app';
import { depthApi } from '../io/depth-api';
import { el, q, setAttr, setClass, setHidden, setText, store, stored } from './dom';
import { render } from './markdown';

const DOC_KEY = 'formdepth.manualDoc';
const DOCS: ReadonlyArray<readonly [string, string]> = [['manual', 'Manual'], ['changelog', 'What changed'], ['release', 'Releasing']];

const VIEW = `<div class="ui-docs-layout">
<nav class="ui-docs-side" aria-label="Contents">
<div class="st-seg ui-docs-pick" role="group" aria-label="Document">${DOCS.map(([v, t]) => `<button type="button" data-doc="${v}" aria-pressed="false">${t}</button>`).join('')}</div>
<input class="ui-input ui-docs-filter" type="search" placeholder="Find a section" aria-label="Find a section in the contents">
<ol class="ui-docs-toc"></ol>
</nav>
<article class="ui-docs-body" aria-live="polite"><p class="ui-docs-wait">Reading the manual</p></article>
</div>`;

onShellMounted(() => {
  const host = document.querySelector<HTMLElement>('.ui-home-page[data-view="manual"] .ui-docs');
  if (!host) return;
  const root = el(VIEW);
  host.append(root);
  const toc = q(root, '.ui-docs-toc');
  const body = q(root, '.ui-docs-body');
  const wait = q(root, '.ui-docs-wait');
  const filter = q<HTMLInputElement>(root, '.ui-docs-filter');
  const sift = (): void => {
    const word = filter.value.trim().toLowerCase();
    for (const li of Array.from(toc.children) as HTMLElement[]) setHidden(li, Boolean(word) && !(li.textContent ?? '').toLowerCase().includes(word));
  };
  filter.addEventListener('input', sift);
  filter.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const first = Array.from(toc.querySelectorAll<HTMLAnchorElement>('a[data-target]')).find((a) => !a.closest('li')?.hidden);
    first?.click();
  });
  const kept = new Map<string, { body: DocumentFragment; toc: DocumentFragment }>();
  let current = stored(DOC_KEY) ?? 'manual';
  if (!DOCS.some(([v]) => v === current)) current = 'manual';

  const build = (md: string): { body: DocumentFragment; toc: DocumentFragment } => {
    const made = render(md);
    const items = document.createDocumentFragment();
    for (const h of made.headings.filter((x) => x.level === 2 || x.level === 3)) {
      const li = document.createElement('li');
      li.className = h.level === 3 ? 'is-sub' : '';
      const a = document.createElement('a');
      a.href = `#${h.id}`;
      a.dataset.target = h.id;
      a.textContent = h.text;
      li.append(a);
      items.append(li);
    }
    return { body: made.body, toc: items };
  };

  const show = (name: string): void => {
    current = name;
    store(DOC_KEY, name);
    for (const b of Array.from(root.querySelectorAll<HTMLButtonElement>('[data-doc]'))) setAttr(b, 'aria-pressed', String(b.dataset.doc === name));
    const ready = kept.get(name);
    if (!ready) return;
    body.replaceChildren(ready.body.cloneNode(true));
    toc.replaceChildren(ready.toc.cloneNode(true));
    sift();
    body.scrollTop = 0;
  };

  const load = (name: string): Promise<void> =>
    depthApi.docText(name).then((md) => {
      kept.set(name, build(md));
      if (name === current) show(name);
    });

  root.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const pick = t.closest<HTMLElement>('[data-doc]')?.dataset.doc;
    if (pick && pick !== current) { show(pick); return; }
    const target = t.closest<HTMLAnchorElement>('a[data-target]')?.dataset.target;
    if (target) {
      e.preventDefault();
      body.querySelector<HTMLElement>(`#${CSS.escape(target)}`)?.scrollIntoView({ block: 'start' });
      for (const a of Array.from(toc.querySelectorAll<HTMLElement>('a'))) setClass(a, 'is-active', a.dataset.target === target);
    }
  });

  show(current);
  Promise.all(DOCS.map(([v]) => load(v).catch(() => undefined))).then(() => {
    if (!kept.has(current)) { setHidden(wait, false); setText(wait, 'The manual could not be read from the engine.'); }
  });
});
