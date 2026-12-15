import { onShellMounted } from '../app';
import { catalogue, type CatalogueCommand } from '../io/catalogue';
import { commands, keyLabel, type WindowCommand } from './commands';
import { el, patchList, q, setAttr, setClass, setHidden, setHtml, setText, setTitle } from './dom';
import { icon } from './icons';
import { invoke } from './run';
import { A } from './suite-strings';

type Where = 'mac' | 'other';
interface Entry { cmd?: string; native?: string; sep?: true; engine?: true; only?: Where }
interface MenuDef { id: string; label: string; only?: Where; items: Entry[] }
interface Row { key: string; sep: boolean; label: string; meta: string; icon: string; why: string; enabled: boolean; run: () => void }

const MENU_SHARE = 0.75;
const MENU_PAD = 4;
const MENU_GAP = 4;
const menuCap = (top: number): number => Math.max(0, Math.min(Math.floor(window.innerHeight * MENU_SHARE), Math.floor(window.innerHeight - top - MENU_PAD)));
const mac = (): boolean => document.documentElement.dataset.shell === 'mac';
const here = (only?: Where): boolean => !only || only === (mac() ? 'mac' : 'other');
const sep: Entry = { sep: true };
const M = A.menus;

/** One menu list for the whole window: the in-window menu bar on Linux, Windows, Android and in a browser, and the
 * macOS global menu bar, both built from the command list. */
export const MENUS: MenuDef[] = [
  { id: 'app', label: 'FormDepth', only: 'mac', items: [{ cmd: 'app.about' }, sep, { cmd: 'prefs.open' }, { cmd: 'prefs.providers' }, sep, { native: 'services' }, sep, { native: 'hide' }, { native: 'hide_others' }, { native: 'show_all' }, sep, { native: 'quit' }] },
  { id: 'file', label: M.file, items: [{ cmd: 'project.choose' }, { cmd: 'project.chooseFolder' }, { ...sep, only: 'other' }, { cmd: 'prefs.open', only: 'other' }, { cmd: 'prefs.providers', only: 'other' }] },
  { id: 'edit', label: M.edit, items: [{ cmd: 'edit.undo', only: 'other' }, { cmd: 'edit.redo', only: 'other' }, { native: 'undo', only: 'mac' }, { native: 'redo', only: 'mac' }, { ...sep, only: 'mac' }, { native: 'cut', only: 'mac' }, { native: 'copy', only: 'mac' }, { native: 'paste', only: 'mac' }, { native: 'select_all', only: 'mac' }, sep, { cmd: 'palette.open' }] },
  { id: 'view', label: M.view, items: [{ cmd: 'view.home' }, { cmd: 'view.workspace' }, sep, { cmd: 'module.depth' }, { cmd: 'module.library' }, { cmd: 'module.video' }, { cmd: 'module.3d' }, sep, { cmd: 'view.ui_zoom_in' }, { cmd: 'view.ui_zoom_out' }, { cmd: 'view.ui_actual' }, sep, { cmd: 'theme.toggle' }, { cmd: 'view.desktopTitlebar' }, { native: 'fullscreen', only: 'mac' }] },
  { id: 'depth', label: M.depth, items: [{ cmd: 'depth.make' }, { cmd: 'mask.tool' }, sep, { cmd: 'models.open' }] },
  { id: 'video', label: M.video, items: [{ cmd: 'video.play' }, { cmd: 'video.mark_in' }, { cmd: 'video.mark_out' }] },
  { id: 'commands', label: M.commands, only: 'other', items: [{ engine: true }] },
  { id: 'window', label: M.window, items: [{ cmd: 'dock.toggle' }, { cmd: 'dock.assistant' }, { cmd: 'dock.terminal' }, sep, { cmd: 'dock.install.claude' }, { cmd: 'dock.install.codex' }, { cmd: 'dock.install.opencode' }, { cmd: 'dock.install.grok' }, { cmd: 'dock.install.cursor' }, { cmd: 'dock.install.antigravity' }, { cmd: 'dock.install.ollama' }, { ...sep, only: 'mac' }, { native: 'minimize', only: 'mac' }, { native: 'zoom', only: 'mac' }, { native: 'close_window', only: 'mac' }] },
  { id: 'help', label: M.help, items: [{ cmd: 'manual.open' }, { cmd: 'app.about', only: 'other' }] },
];

const accel = (keys?: string): string | undefined => keys?.split('+').map((k) => (k === 'Mod' ? 'CmdOrCtrl' : k)).join('+');

const ITEM = '<button class="ui-menu-item" type="button" role="menuitem"><span class="ui-menu-icon"></span><span class="ui-menu-label"></span><span class="ui-menu-meta"></span></button>';

const fromWindow = (c: WindowCommand): Row => ({ key: `w:${c.id}`, sep: false, label: c.title, meta: keyLabel(c.keys), icon: c.icon, why: c.summary, enabled: commands.enabled(c), run: () => { commands.run(c.id); } });
const fromEngine = (c: CatalogueCommand): Row => ({ key: `e:${c.name}`, sep: false, label: c.params.length ? `${c.title}...` : c.title, meta: '', icon: 'command', why: c.summary, enabled: true, run: () => invoke(c) });

function rows(menu: MenuDef): Row[] {
  const out: Row[] = [];
  let gap = 0;
  for (const entry of menu.items) {
    if (!here(entry.only) || entry.native) continue;
    if (entry.sep) {
      if (out.length && !out[out.length - 1]!.sep) out.push({ key: `s:${gap++}`, sep: true, label: '', meta: '', icon: '', why: '', enabled: false, run: () => undefined });
      continue;
    }
    if (entry.engine) {
      out.push(...catalogue.all().map(fromEngine));
      continue;
    }
    const c = entry.cmd ? commands.get(entry.cmd) : undefined;
    if (c) out.push(fromWindow(c));
  }
  while (out.length && out[out.length - 1]!.sep) out.pop();
  return out;
}

function paintRow(node: HTMLElement, row: Row): void {
  if (row.sep) return;
  setHtml(q(node, '.ui-menu-icon'), icon(row.icon), row.icon);
  setText(q(node, '.ui-menu-label'), row.label);
  setText(q(node, '.ui-menu-meta'), row.meta);
  setTitle(node, row.why);
  (node as HTMLButtonElement).disabled = !row.enabled;
}

/** The global menu bar of macOS, sent to the shell; a chosen item comes back through window.__formdepthMenu. */
async function sendNative(): Promise<void> {
  const menus = MENUS.filter((m) => here(m.only)).map((m) => ({
    id: m.id,
    label: m.label,
    items: m.items.filter((e) => here(e.only)).flatMap((e): Array<{ native?: string; id?: string; label?: string; accel?: string; enabled?: boolean }> => {
      if (e.sep) return [{ native: 'separator' }];
      if (e.native) return [{ native: e.native }];
      const c = e.cmd ? commands.get(e.cmd) : undefined;
      return c && commands.enabled(c) ? [{ id: c.id, label: c.title, accel: accel(c.keys), enabled: true }] : [];
    }),
  }));
  const core = await import('@tauri-apps/api/core');
  await core.invoke('menu_set', { menus });
}

onShellMounted(({ hosts }) => {
  (window as Window & { __formdepthMenu?: (id: string) => void }).__formdepthMenu = (id) => { commands.run(id); };
  if (mac()) {
    setTimeout(() => { void sendNative().catch(() => undefined); }, 0);
    return;
  }
  const { menubar, menu } = hosts;
  menu.innerHTML = '<div class="ui-menu-list" role="none"></div><p class="ui-menu-empty" hidden></p><div class="ui-menu-more" aria-hidden="true"><svg viewBox="0 0 12 8"><path d="M1.5 1.5 6 6l4.5-4.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>';
  const list = q(menu, '.ui-menu-list');
  const empty = q(menu, '.ui-menu-empty');
  setText(empty, M.noEngine);
  const shown = MENUS.filter((m) => here(m.only));
  const heads = new Map<string, HTMLButtonElement>();
  for (const m of shown) {
    const b = el<HTMLButtonElement>('<button class="ui-menubar-item" type="button" role="menuitem" aria-haspopup="menu" aria-expanded="false"></button>');
    b.dataset.menu = m.id;
    setText(b, m.label);
    menubar.append(b);
    heads.set(m.id, b);
  }
  const live = new Map<string, Row>();
  let openId = '';

  const showMore = (instant = false): void => {
    const more = !menu.hidden && list.scrollHeight - list.clientHeight - list.scrollTop > 1;
    if (instant) setClass(menu, 'no-fade', true);
    setClass(menu, 'has-more', more);
    if (instant) { void getComputedStyle(menu.lastElementChild ?? menu).opacity; setClass(menu, 'no-fade', false); }
  };
  list.addEventListener('scroll', () => showMore(), { passive: true });

  const paint = (): void => {
    const m = shown.find((x) => x.id === openId);
    if (!m) return;
    const got = rows(m);
    live.clear();
    for (const r of got) live.set(r.key, r);
    patchList(list, got, { key: (r) => r.key, create: (r) => (r.sep ? el('<div class="ui-menu-sep" role="separator"></div>') : el(ITEM)), update: paintRow });
    setHidden(empty, !(m.items.some((e) => e.engine) && !catalogue.all().length));
    setAttr(menu, 'aria-label', m.label);
  };

  const buttons = (): HTMLButtonElement[] => Array.from(list.querySelectorAll<HTMLButtonElement>('.ui-menu-item:not(:disabled)'));

  const close = (refocus: boolean): void => {
    if (menu.hidden) return;
    const head = heads.get(openId);
    setHidden(menu, true);
    openId = '';
    for (const b of heads.values()) setAttr(b, 'aria-expanded', 'false');
    if (refocus) head?.focus();
  };

  const open = (id: string, focusFirst: boolean): void => {
    const head = heads.get(id);
    if (!head) return;
    openId = id;
    paint();
    for (const [key, b] of heads) setAttr(b, 'aria-expanded', String(key === id));
    const bar = hosts.topbar.getBoundingClientRect();
    const wrap = menu.parentElement?.getBoundingClientRect();
    const at = head.getBoundingClientRect();
    menu.style.left = `${Math.max(0, Math.round(at.left - (wrap?.left ?? 0)))}px`;
    menu.style.maxHeight = `${menuCap(bar.bottom + MENU_GAP)}px`;
    list.scrollTop = 0;
    setHidden(menu, false);
    showMore(true);
    if (focusFirst) buttons()[0]?.focus({ preventScroll: true });
    if (shown.find((x) => x.id === id)?.items.some((e) => e.engine)) void catalogue.refresh();
  };
  const step = (by: number): void => {
    const at = shown.findIndex((x) => x.id === openId);
    const next = shown[(at + by + shown.length) % shown.length];
    if (next) {
      open(next.id, true);
      heads.get(next.id)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  };
  window.addEventListener('resize', () => close(false));

  menubar.addEventListener('click', (e) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>('[data-menu]')?.dataset.menu;
    if (!id) return;
    if (openId === id) close(true);
    else open(id, e.detail === 0);
  });
  menubar.addEventListener('mouseover', (e) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>('[data-menu]')?.dataset.menu;
    if (id && openId && id !== openId) open(id, false);
  });
  menubar.addEventListener('keydown', (e) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>('[data-menu]')?.dataset.menu;
    if (!id) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); open(id, true); return; }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const at = shown.findIndex((x) => x.id === id);
      heads.get(shown[(at + (e.key === 'ArrowRight' ? 1 : -1) + shown.length) % shown.length]!.id)?.focus();
    }
  });
  menu.addEventListener('click', (e) => {
    const node = (e.target as HTMLElement).closest<HTMLElement>('.ui-menu-item');
    const row = node?.dataset.key ? live.get(node.dataset.key) : undefined;
    if (!row?.enabled) return;
    close(false);
    row.run();
  });
  menu.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); return; }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1); return; }
    const all = buttons();
    if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      all[e.key === 'Home' ? 0 : all.length - 1]?.focus();
      list.scrollTop = e.key === 'Home' ? 0 : list.scrollHeight;
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const at = all.indexOf(document.activeElement as HTMLButtonElement);
    all[(at + (e.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length]?.focus();
  });
  document.addEventListener('pointerdown', (e) => {
    if (!menu.hidden && !menu.contains(e.target as Node) && !menubar.contains(e.target as Node)) close(false);
  });
  catalogue.onChange(() => { if (!menu.hidden) { paint(); showMore(); } });
});
