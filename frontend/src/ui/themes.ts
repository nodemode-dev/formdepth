import { commands } from './commands';
import { applyAppearance, DEFAULT_THEME, readAppearance, saveAppearance, THEMES, type Appearance, type Density } from './theme-profiles';

export type Theme = 'dark' | 'light';

const listeners = new Set<(theme: Theme) => void>();
const changes = new Set<(a: Appearance) => void>();

export function onAppearance(fn: (a: Appearance) => void): () => void {
  changes.add(fn);
  return () => { changes.delete(fn); };
}

function change(patch: Partial<Appearance>): void {
  const before = currentTheme();
  const next = { ...readAppearance(), ...patch };
  if (!THEMES[next.theme]?.light) next.lastDark = next.theme;
  saveAppearance(next);
  applyAppearance(next);
  for (const fn of changes) fn(next);
  const after = currentTheme();
  if (after !== before) for (const fn of listeners) fn(after);
}

export const setProfile = (theme: string): void => { if (THEMES[theme]) change({ theme }); };
export const setAccent = (accentColor: string): void => { if (/^#[0-9a-f]{6}$/i.test(accentColor)) change({ accentColor }); };
export const setDensity = (density: Density): void => change({ density });

applyAppearance(readAppearance());

export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

export function onTheme(fn: (theme: Theme) => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

export function setTheme(theme: Theme): void {
  if (currentTheme() === theme) return;
  const a = readAppearance();
  setProfile(theme === 'light' ? 'light' : (THEMES[a.lastDark] ? a.lastDark : DEFAULT_THEME));
}

commands.add({
  id: 'theme.toggle',
  title: 'Switch Light and Dark',
  summary: 'Switch between the Light theme and the dark theme you used last. Every theme, the accent and the density are in Preferences.',
  icon: 'sun',
  group: 'Window',
  run: () => setTheme(currentTheme() === 'dark' ? 'light' : 'dark'),
});
