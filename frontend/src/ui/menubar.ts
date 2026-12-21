import { onShellMounted } from '../app';
import { commands } from './commands';
import { emptyRow, engineMenus, rowOf } from './menu-rows';
import { MenuBar, type MenuItem } from './popup';
import { A } from './suite-strings';

type Where = 'mac' | 'other';
interface Entry { cmd?: string; native?: string; sep?: true; engine?: true; sub?: string; items?: Entry[]; only?: Where }
interface MenuDef { id: string; label: string; only?: Where; items: Entry[] }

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
  { id: 'window', label: M.window, items: [{ cmd: 'dock.toggle' }, { cmd: 'dock.assistant' }, { cmd: 'dock.terminal' }, { cmd: 'dock.tourAgain' }, sep, { sub: M.install, items: [{ cmd: 'dock.install.claude' }, { cmd: 'dock.install.codex' }, { cmd: 'dock.install.opencode' }, { cmd: 'dock.install.grok' }, { cmd: 'dock.install.cursor' }, { cmd: 'dock.install.antigravity' }, { cmd: 'dock.install.ollama' }] }, { ...sep, only: 'mac' }, { native: 'minimize', only: 'mac' }, { native: 'zoom', only: 'mac' }, { native: 'close_window', only: 'mac' }] },
  { id: 'help', label: M.help, items: [{ cmd: 'manual.open' }, { cmd: 'app.about', only: 'other' }] },
];

const accel = (keys?: string): string | undefined => keys?.split('+').map((k) => (k === 'Mod' ? 'CmdOrCtrl' : k)).join('+');

function itemsOf(entries: Entry[]): MenuItem[] {
  const out: MenuItem[] = [];
  for (const entry of entries) {
    if (!here(entry.only) || entry.native) continue;
    if (entry.sep) {
      if (out.length && out[out.length - 1] !== '-') out.push('-');
    } else if (entry.engine) {
      const groups = engineMenus();
      out.push(...(groups.length ? groups : [emptyRow(M.noEngine)]));
    } else if (entry.sub) {
      out.push({ label: entry.sub, items: itemsOf(entry.items ?? []) });
    } else if (entry.cmd && commands.get(entry.cmd)) out.push(entry.cmd);
  }
  while (out.length && out[out.length - 1] === '-') out.pop();
  return out;
}

const flat = (entries: Entry[]): Entry[] => entries.flatMap((e) => (e.sub ? flat(e.items ?? []) : [e]));

/** The global menu bar of macOS, sent to the shell; a chosen item comes back through window.__formdepthMenu. */
async function sendNative(): Promise<void> {
  const menus = MENUS.filter((m) => here(m.only)).map((m) => ({
    id: m.id,
    label: m.label,
    items: flat(m.items).filter((e) => here(e.only)).flatMap((e): Array<{ native?: string; id?: string; label?: string; accel?: string; enabled?: boolean }> => {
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
  new MenuBar(hosts.menubar, MENUS.filter((m) => here(m.only)).map((m) => ({ label: m.label, items: () => itemsOf(m.items) })), rowOf);
});
