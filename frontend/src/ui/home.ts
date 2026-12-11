import { onShellMounted } from '../app';
import { VERSION } from '../version';
import { commands } from './commands';
import { el, q, setAttr, setClass, setHidden, setText, store, stored } from './dom';
import { icon } from './icons';
import { projectStore } from './project-store';

type Page = 'start' | 'recent' | 'models' | 'manual';

const NAV_W_KEY = 'formdepth.homeNav';
const NAV_HIDDEN_KEY = 'formdepth.homeNavHidden';
export const START_HOME_KEY = 'formdepth.startOnHome';
const FORMATS = ['JPG', 'PNG', 'WEBP', 'BMP', 'TIFF', 'MP4', 'MOV', 'WEBM'];

const MAKES: ReadonlyArray<readonly [string, string, string, string]> = [
  ['depth', 'Depth of pictures and video', '8-bit, 16-bit, float TIFF and EXR depth from Depth Anything 3 and V2, and steady video depth from Video Depth Anything, toned and coloured through 170 colour maps.', ''],
  ['image', 'Masks', 'Click or drag on a picture and SAM 2.1 cuts out what you meant, follows it through a video, and writes the subject or the background alone.', ''],
  ['cube', '3D', 'Relief meshes and point clouds with the picture as their texture, normals and the camera, in metres from MoGe-2 and the metric models, and normal maps from any depth.', ''],
  ['agent', 'Your apps and agents', 'Blender through the FormDepth Link add-on, FormSculpt through its GoF folder, FormVis as layers and FormVFX both ways, and Claude Code, Codex, Cursor, Antigravity or Grok doing all of it over MCP, asking you first.', ''],
];

const nav = (page: Page, ic: string, label: string, count = false): string =>
  `<button class="ui-home-nav-item" type="button" data-page="${page}">${icon(ic)}<span class="ui-home-nav-label">${label}</span>${count ? '<span class="ui-home-count">0</span>' : ''}</button>`;

const VIEW = `<section class="ui-home" aria-label="Home">
<nav class="ui-home-nav" aria-label="Home sections">
<div class="ui-home-brand"><img class="ui-home-mark" src="/formdepth-icon.png" alt="" width="28" height="28"><span>FormDepth</span><span class="ui-home-by">by nodemode.ai</span></div>
${nav('start', 'home', 'Start')}${nav('recent', 'folder', 'Recent projects', true)}${nav('models', 'depth', 'Models')}${nav('manual', 'book', 'Manual')}
<div class="ui-home-nav-sep"></div>
<button class="ui-home-nav-item" type="button" data-go="workspace">${icon('command')}<span class="ui-home-nav-label">Workspace</span></button>
<div class="ui-home-nav-title">Agents</div>
<button class="ui-home-nav-item" type="button" data-cmd="dock.toggle">${icon('agent')}<span class="ui-home-nav-label">Claude Code, Codex, Cursor, Antigravity, Grok</span></button>
<div class="ui-home-nav-foot">
<div class="ui-home-nav-item is-static" title="Your pictures, video and results stay on this computer">${icon('cloudOff')}<span class="ui-home-nav-label">Local only</span></div>
<button class="ui-home-nav-item" type="button" data-cmd="prefs.open" data-prefs-open aria-haspopup="dialog" aria-expanded="false">${icon('settings')}<span class="ui-home-nav-label">Preferences</span></button>
</div>
</nav>
<div class="ui-home-resizer" role="separator" aria-orientation="vertical" aria-label="Resize the side panel"></div>
<button class="ui-home-nav-hide" type="button" title="Hide the side panel" aria-label="Hide the side panel">${icon('chevronLeft')}</button>
<button class="ui-home-nav-show" type="button" title="Show the side panel" aria-label="Show the side panel">${icon('chevronRight')}</button>
<div class="ui-home-main">
<div class="ui-home-narrow">${nav('start', 'home', 'Start')}${nav('recent', 'folder', 'Recent')}${nav('models', 'depth', 'Models')}${nav('manual', 'book', 'Manual')}</div>
<div class="ui-home-page" data-view="start">
<div class="ui-home-head"><div><h1 class="ui-home-title">Welcome to FormDepth</h1><p class="ui-home-sub">Depth maps, masks and 3D from your pictures and video, made on this computer.</p></div>
<div class="ui-home-head-actions"><button class="ui-btn" type="button" data-go="workspace">${icon('command')}<span>Open the workspace</span></button></div></div>
<div class="ui-home-hero">
<span class="ui-home-hero-icon">${icon('depth')}</span>
<div class="ui-home-hero-text"><div class="ui-home-hero-title">Start from your pictures or video</div>
<div class="ui-home-hero-sub">Drop pictures, videos or a folder anywhere on the window. FormDepth keeps them in its project and makes their depth on this computer, with the model you choose, cuts out what you click with SAM 2.1, then raises it into 3D and sends it to Blender, FormSculpt, FormVis or FormVFX. Your agent can take it from there.</div>
<div class="ui-home-formats">${FORMATS.map((f) => `<span class="ui-home-format">${f}</span>`).join('')}</div></div>
<div class="ui-home-hero-actions"><button class="ui-btn ui-btn-primary" type="button" data-cmd="project.choose">${icon('upload')}<span>Choose files</span></button><button class="ui-btn" type="button" data-cmd="project.chooseFolder">${icon('folder')}<span>Open a folder</span></button><button class="ui-btn" type="button" data-cmd="prefs.open">${icon('settings')}<span>Preferences</span></button></div>
</div>
<section class="ui-home-section"><div class="ui-home-section-head"><h2 class="ui-home-section-title">Recent projects</h2><button class="ui-btn ui-btn-ghost ui-btn-sm" type="button" data-page="recent">See all</button></div>
<div class="ui-home-empty" data-project-empty>${icon('folder')}<span>No pictures yet. A project starts when you drop pictures above.</span></div>
<button class="ui-home-project" type="button" data-go="workspace" data-project-card hidden><span class="ui-home-card-icon">${icon('folder')}</span><span class="ui-home-project-text"><span class="ui-home-card-title">This computer's project</span><span class="ui-home-project-meta"></span></span>${icon('chevronRight')}</button></section>
<section class="ui-home-section"><div class="ui-home-section-head"><h2 class="ui-home-section-title">What FormDepth makes</h2><span class="ui-home-meta">Version ${VERSION}</span></div>
<div class="ui-home-grid">${MAKES.map(([ic, title, text, when]) => `<article class="ui-home-card"><span class="ui-home-card-icon">${icon(ic)}</span><h3 class="ui-home-card-title">${title}</h3><p class="ui-home-card-text">${text}</p><span class="ui-home-card-when">${when ? `Arrives in ${when}` : 'In this version'}</span></article>`).join('')}</div></section>
</div>
<div class="ui-home-page" data-view="recent" hidden>
<div class="ui-home-head"><div><h1 class="ui-home-title">Recent projects</h1><p class="ui-home-sub">Every project on this computer, newest first.</p></div></div>
<div class="ui-home-empty">${icon('folder')}<span>FormDepth keeps one project on this computer in this version: every picture and video you drop and its depth. Several named projects come in a later version.</span></div>
</div>
<div class="ui-home-page" data-view="models" hidden>
<div class="ui-home-head"><div><h1 class="ui-home-title">Models</h1><p class="ui-home-sub">No model comes with FormDepth. You download each one from its publisher on Hugging Face when you want it.</p></div></div>
<div class="ui-models" aria-live="polite"></div>
</div>
<div class="ui-home-page" data-view="manual" hidden>
<div class="ui-home-head"><div><h1 class="ui-home-title">Manual</h1><p class="ui-home-sub">How to use FormDepth, what changed in each version, and how it is released.</p></div></div>
<div class="ui-docs"></div>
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
  const hero = q(root, '.ui-home-hero');
  const main = q(root, '.ui-home-main');

  const show = (on: boolean): void => {
    const away = on ? hosts.panel.contains(document.activeElement) || hosts.main.contains(document.activeElement) : root.contains(document.activeElement);
    shown = on;
    setHidden(root, !on);
    hosts.panel.inert = on;
    hosts.main.inert = on;
    if (away) (on ? root.querySelector<HTMLElement>('.ui-home-nav-item.is-active') : hosts.main.querySelector<HTMLElement>('input:not(:disabled), button:not(:disabled)'))?.focus({ preventScroll: true });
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

  const projectEmpty = q(root, '[data-project-empty]');
  const projectCard = q(root, '[data-project-card]');
  const projectMeta = q(root, '.ui-home-project-meta');
  const projectCount = q(root, '.ui-home-count');
  projectStore.onChange((p) => {
    const maps = Object.values(p.results).reduce((n, r) => n + r.length, 0);
    setHidden(projectEmpty, p.items.length > 0);
    setHidden(projectCard, p.items.length === 0);
    const videos = p.items.filter((i) => i.kind === 'video').length;
    const pictures = p.items.length - videos;
    setText(projectMeta, `${pictures} ${pictures === 1 ? 'picture' : 'pictures'}${videos ? ` · ${videos} ${videos === 1 ? 'video' : 'videos'}` : ''} · ${maps} depth ${maps === 1 ? 'map' : 'maps'}`);
    setText(projectCount, p.items.length ? '1' : '0');
  });

  root.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const p = t.closest<HTMLElement>('[data-page]')?.dataset.page as Page | undefined;
    if (p) { page(p); return; }
    if (t.closest('[data-go="workspace"]')) show(false);
  });

  let depth = 0;
  hero.addEventListener('dragenter', (e) => { e.preventDefault(); depth++; setClass(hero, 'is-drag-over', true); });
  hero.addEventListener('dragover', (e) => { e.preventDefault(); });
  hero.addEventListener('dragleave', () => { depth = Math.max(0, depth - 1); if (!depth) setClass(hero, 'is-drag-over', false); });
  hero.addEventListener('drop', () => { depth = 0; setClass(hero, 'is-drag-over', false); });

  const bar = q(root, '.ui-home-resizer');
  const saveNav = (): void => {
    store(NAV_W_KEY, root.style.getPropertyValue('--home-nav-w'));
    store(NAV_HIDDEN_KEY, root.classList.contains('is-nav-hidden') ? '1' : '0');
  };
  const width = stored(NAV_W_KEY);
  if (width) root.style.setProperty('--home-nav-w', width.trim());
  if (stored(NAV_HIDDEN_KEY) === '1') root.classList.add('is-nav-hidden');
  q(root, '.ui-home-nav-hide').addEventListener('click', () => { setClass(root, 'is-nav-hidden', true); saveNav(); });
  q(root, '.ui-home-nav-show').addEventListener('click', () => { setClass(root, 'is-nav-hidden', false); saveNav(); });
  bar.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const x0 = e.clientX;
    const start = q(root, '.ui-home-nav').getBoundingClientRect().width;
    setClass(bar, 'is-dragging', true);
    const move = (ev: PointerEvent): void => {
      const raw = start + ev.clientX - x0;
      setClass(root, 'is-nav-hidden', raw < 120);
      if (raw >= 120) root.style.setProperty('--home-nav-w', `${Math.round(Math.max(180, Math.min(420, raw)))}px`);
    };
    const up = (): void => {
      setClass(bar, 'is-dragging', false);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      saveNav();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  });

  commands.add(
    { id: 'view.home', title: 'Home', summary: 'Show or leave the Home page: start a project, recent projects and the models.', icon: 'home', group: 'Window', run: () => show(!shown) },
    { id: 'view.workspace', title: 'Workspace', summary: 'Leave Home for the workspace.', icon: 'command', group: 'Window', run: () => show(false) },
    { id: 'models.open', title: 'Models', summary: 'Open the Models page: download models and accept your-choice licences.', icon: 'depth', group: 'Window', run: () => { show(true); page('models'); } },
    { id: 'manual.open', title: 'Manual', summary: "Open FormDepth's manual on Home, with what changed in each version and how it is released.", icon: 'book', group: 'Window', keys: 'F1', run: () => { show(true); page('manual'); } },
  );

  page('start');
  show(stored(START_HOME_KEY) !== '0');
});
