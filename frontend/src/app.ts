import { catalogue } from './io/catalogue';
import { live } from './io/live';
import { comboOf, commands } from './ui/commands';
import { announceEntry } from './ui/desktop-entry';
import { anyDialogOpen } from './ui/dialogs';
import { docStore } from './ui/doc-store';
import { q, revealApp } from './ui/dom';

const SHELL = `<div class="ui-app">
<header class="ui-topbar">
<img class="ui-mark" src="/formdepth-icon.png" alt="" width="18" height="18" draggable="false">
<div class="ui-menu-wrap"><nav class="ui-menubar" role="menubar" aria-label="Menus"></nav><div class="ui-menu" role="menu" hidden></div></div>
<span class="ui-brand">FormDepth</span>
<div class="ui-topbar-tools"></div>
<div class="ui-topbar-end"></div>
</header>
<aside class="ui-panel" aria-label="Commands"></aside>
<main class="ui-main" aria-label="Notes"></main>
<footer class="ui-status"></footer>
</div>`;

export interface ShellHosts {
  root: HTMLElement;
  topbar: HTMLElement;
  menubar: HTMLElement;
  menu: HTMLElement;
  tools: HTMLElement;
  end: HTMLElement;
  panel: HTMLElement;
  main: HTMLElement;
  status: HTMLElement;
}

export interface AppContext { hosts: ShellHosts }

let context: AppContext | null = null;
const mountHooks: Array<(ctx: AppContext) => void> = [];

export const appContext = (): AppContext | null => context;

export function onShellMounted(fn: (ctx: AppContext) => void): void {
  if (context) fn(context);
  else mountHooks.push(fn);
}

function mountShell(appHost: HTMLElement): ShellHosts {
  if (appHost.childElementCount > 0) throw new Error('the shell is already mounted');
  appHost.innerHTML = SHELL;
  const root = q(appHost, '.ui-app');
  if (document.documentElement.dataset.shell) for (const part of ['.ui-topbar', '.ui-brand', '.ui-mark']) q(root, part).setAttribute('data-tauri-drag-region', '');
  return {
    root,
    topbar: q(root, '.ui-topbar'),
    menubar: q(root, '.ui-menubar'),
    menu: q(root, '.ui-menu'),
    tools: q(root, '.ui-topbar-tools'),
    end: q(root, '.ui-topbar-end'),
    panel: q(root, '.ui-panel'),
    main: q(root, '.ui-main'),
    status: q(root, '.ui-status'),
  };
}

function bindCommandButtons(root: HTMLElement): void {
  root.addEventListener('click', (e) => {
    const target = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-cmd]') : null;
    if (target?.dataset.cmd) commands.run(target.dataset.cmd);
  });
}

function bindShortcuts(): void {
  window.addEventListener('keydown', (e) => {
    if (anyDialogOpen() || e.defaultPrevented) return;
    const t = e.target;
    const typing = t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    const combo = comboOf(e);
    const cmd = commands.forCombo(combo);
    if (!cmd || (typing && !combo.startsWith('Mod+'))) return;
    if (typing && /^Mod\+(Shift\+)?Z$/.test(combo)) return;
    if (commands.run(cmd.id)) e.preventDefault();
  });
}

function reveal(): void {
  const fonts = (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts;
  const settled = fonts ? Promise.race([fonts.ready, new Promise((r) => setTimeout(r, 2500))]) : Promise.resolve();
  void settled.then(revealApp);
}

export function startApp(): void {
  const appHost = document.getElementById('app');
  if (!appHost) return;
  const hosts = mountShell(appHost);
  context = { hosts };
  bindCommandButtons(hosts.root);
  bindShortcuts();
  for (const fn of mountHooks.splice(0)) fn(context);
  void catalogue.refresh();
  live.onState((s) => { if (s === 'open') void catalogue.refresh(); });
  docStore.start();
  live.connect();
  reveal();
  void announceEntry();
}
