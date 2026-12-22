import { onShellMounted } from '../app';
import { commands } from './commands';
import { el, setClass } from './dom';
import { icon } from './icons';
import { A } from './suite-strings';

type Win = ReturnType<typeof import('@tauri-apps/api/window').getCurrentWindow>;

const T = A.titlebar;
const root = document.documentElement;
const EDGES = ['North', 'South', 'East', 'West', 'NorthEast', 'NorthWest', 'SouthEast', 'SouthWest'] as const;
let win: Promise<Win> | null = null;

const frame = (): string => root.dataset.shell ?? '';
export const canChooseTitlebar = (): boolean => (frame() === 'own' || frame() === 'row') && /Linux/.test(navigator.platform) && !/Android/.test(navigator.userAgent);

async function use<T>(run: (w: Win) => Promise<T>): Promise<T | undefined> {
  try {
    win ??= import('@tauri-apps/api/window').then((m) => m.getCurrentWindow());
    return await run(await win);
  } catch {
    return undefined;
  }
}

async function maxed(): Promise<void> {
  setClass(root, 'is-maximized', !!(await use((w) => w.isMaximized())));
}

/** Linux: the desktop's own titlebar instead of FormDepth's. The shell keeps the choice and reads it when it builds the
 * window; it also changes the frame now, and the page follows without a reload. */
export async function useDesktopTitlebar(on: boolean): Promise<boolean> {
  if (!canChooseTitlebar()) return false;
  try {
    const core = await import('@tauri-apps/api/core');
    const got = await core.invoke<{ mode: string }>('titlebar_set', { desktop: on });
    if (got.mode === 'own' || got.mode === 'row') root.dataset.shell = got.mode;
  } catch {
    return false;
  }
  return frame() === 'row';
}

commands.add({
  id: 'view.desktopTitlebar',
  title: T.title,
  summary: T.summary,
  icon: 'maximize',
  group: 'Window',
  enabled: canChooseTitlebar,
  checked: () => frame() === 'row',
  run: () => { void useDesktopTitlebar(frame() !== 'row'); },
});

onShellMounted(({ hosts }) => {
  if (frame() !== 'own' && frame() !== 'row') return;
  const box = el(`<div class="ui-caption" role="group"><button class="ui-cap-btn" type="button" data-cap="min">${icon('minimize')}</button><button class="ui-cap-btn" type="button" data-cap="max"><span class="ui-cap-max">${icon('maximize')}</span><span class="ui-cap-restore">${icon('restore')}</span></button><button class="ui-cap-btn ui-cap-close" type="button" data-cap="close">${icon('close')}</button></div>`);
  box.setAttribute('aria-label', T.window);
  for (const [cap, words] of [['min', T.minimize], ['max', T.maximize], ['close', T.close]] as const) {
    const b = box.querySelector<HTMLElement>(`[data-cap="${cap}"]`);
    b?.setAttribute('title', words);
    b?.setAttribute('aria-label', words);
  }
  hosts.end.append(box);
  box.addEventListener('click', (e) => {
    const which = (e.target as HTMLElement).closest<HTMLElement>('[data-cap]')?.dataset.cap;
    if (which === 'min') void use((w) => w.minimize());
    else if (which === 'max') void use((w) => w.toggleMaximize()).then(maxed);
    else if (which === 'close') void use((w) => w.close());
  });
  void maxed();
  void use((w) => w.onResized(() => { void maxed(); }));
  const edges = el('<div class="ui-edges" aria-hidden="true"></div>');
  for (const edge of EDGES) {
    const grip = el(`<div class="ui-edge" data-edge="${edge}"></div>`);
    grip.addEventListener('mousedown', (e) => {
      if (e.button !== 0 || frame() !== 'own' || root.classList.contains('is-maximized')) return;
      e.preventDefault();
      void use((w) => w.startResizeDragging(edge));
    });
    edges.append(grip);
  }
  document.body.append(edges);
});
