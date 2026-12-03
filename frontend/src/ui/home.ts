import { onShellMounted } from '../app';
import { el, q, setAttr, setClass, setHidden, stored } from './dom';
import { icon } from './icons';

type Page = 'start' | 'recent' | 'models';

export const START_HOME_KEY = 'formdepth.startOnHome';

const nav = (page: Page, ic: string, label: string, count = false): string =>
  `<button class="ui-home-nav-item" type="button" data-page="${page}">${icon(ic)}<span class="ui-home-nav-label">${label}</span>${count ? '<span class="ui-home-count">0</span>' : ''}</button>`;

const VIEW = `<section class="ui-home" aria-label="Home">
<nav class="ui-home-nav" aria-label="Home sections">
<div class="ui-home-brand"><img class="ui-home-mark" src="/formdepth-mark.svg" alt="" width="28" height="28"><span>FormDepth</span><span class="ui-home-by">by nodemode.ai</span></div>
${nav('start', 'home', 'Start')}${nav('recent', 'folder', 'Recent projects', true)}${nav('models', 'depth', 'Models')}
<div class="ui-home-nav-sep"></div>
<button class="ui-home-nav-item" type="button" data-go="workspace">${icon('command')}<span class="ui-home-nav-label">Workspace</span></button>
<div class="ui-home-nav-title">Agents</div>
<button class="ui-home-nav-item" type="button" data-cmd="dock.toggle">${icon('agent')}<span class="ui-home-nav-label">Claude Code, Codex, Cursor, Antigravity</span></button>
<div class="ui-home-nav-foot">
<div class="ui-home-nav-item is-static" title="Your pictures, video and results stay on this computer">${icon('cloudOff')}<span class="ui-home-nav-label">Local only</span></div>
</div>
</nav>
<div class="ui-home-main">
<div class="ui-home-page" data-view="start">
<div class="ui-home-head"><div><h1 class="ui-home-title">Welcome to FormDepth</h1><p class="ui-home-sub">Depth maps, masks and 3D from your pictures and video, made on this computer.</p></div>
<div class="ui-home-head-actions"><button class="ui-btn" type="button" data-go="workspace">${icon('command')}<span>Open the workspace</span></button></div></div>
</div>
<div class="ui-home-page" data-view="recent" hidden>
<div class="ui-home-head"><div><h1 class="ui-home-title">Recent projects</h1><p class="ui-home-sub">Every project on this computer, newest first.</p></div></div>
</div>
<div class="ui-home-page" data-view="models" hidden>
<div class="ui-home-head"><div><h1 class="ui-home-title">Models</h1><p class="ui-home-sub">No model comes with FormDepth. You download each one from its publisher on Hugging Face when you want it.</p></div></div>
</div>
</div>
</section>`;

let shown = true;
const listeners = new Set<(home: boolean) => void>();
export const onHome = (fn: (home: boolean) => void): void => { listeners.add(fn); };
export const homeShown = (): boolean => shown;

onShellMounted(({ hosts }) => {
  const root = el(VIEW);
  hosts.root.insertBefore(root, hosts.status);
  const pages = Array.from(root.querySelectorAll<HTMLElement>('.ui-home-page'));
  const main = q(root, '.ui-home-main');

  const show = (on: boolean): void => {
    shown = on;
    setHidden(root, !on);
    hosts.panel.inert = on;
    hosts.main.inert = on;
    for (const fn of listeners) fn(on);
  };

  const page = (p: Page): void => {
    for (const node of pages) setHidden(node, node.dataset.view !== p);
    for (const b of Array.from(root.querySelectorAll<HTMLElement>('.ui-home-nav-item[data-page]'))) {
      const on = b.dataset.page === p;
      setClass(b, 'is-active', on);
      setAttr(b, 'aria-current', on ? 'page' : 'false');
    }
    if (main.scrollTop) main.scrollTop = 0;
  };

  root.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const p = t.closest<HTMLElement>('[data-page]')?.dataset.page as Page | undefined;
    if (p) { page(p); return; }
    if (t.closest('[data-go="workspace"]')) { show(false); return; }
  });

  page('start');
  show(stored(START_HOME_KEY) !== '0');
});
