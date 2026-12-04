import { onShellMounted } from '../app';
import { commands } from './commands';
import { el, setAttr, setClass, setHidden, store, stored } from './dom';
import { icon } from './icons';

const KEY = 'formdepth.module';

export interface ModuleDef { id: string; title: string; icon: string; summary: string }

let host: HTMLElement | null = null;
let switcher: HTMLElement | null = null;
const sections = new Map<string, HTMLElement>();
const buttons = new Map<string, HTMLButtonElement>();
const listeners = new Set<(id: string) => void>();
let current = '';

export const currentModule = (): string => current;
export const onModule = (fn: (id: string) => void): void => { listeners.add(fn); };

export function showModule(id: string): void {
  if (!sections.has(id)) return;
  current = id;
  store(KEY, id);
  for (const [key, section] of sections) setHidden(section, key !== id);
  for (const [key, b] of buttons) {
    setClass(b, 'is-on', key === id);
    setAttr(b, 'aria-pressed', String(key === id));
  }
  for (const fn of listeners) fn(id);
}

export function registerModule(def: ModuleDef): HTMLElement {
  if (!host || !switcher) throw new Error('modules are registered after the shell mounts');
  const section = el(`<section class="st-module" data-module="${def.id}" aria-label="${def.title}" hidden></section>`);
  host.appendChild(section);
  sections.set(def.id, section);
  const b = el<HTMLButtonElement>(`<button class="st-switch-btn" type="button" aria-pressed="false">${icon(def.icon)}<span>${def.title}</span></button>`);
  b.title = `${def.title} · Ctrl+${sections.size}`;
  b.addEventListener('click', () => showModule(def.id));
  switcher.appendChild(b);
  buttons.set(def.id, b);
  const n = sections.size;
  commands.add({ id: `module.${def.id}`, title: def.title, summary: def.summary, icon: def.icon, group: 'Window', keys: `Mod+${n}`, run: () => showModule(def.id) });
  const want = stored(KEY);
  if (!current || want === def.id) showModule(def.id);
  return section;
}

onShellMounted(({ hosts }) => {
  host = el('<div class="st-modules"></div>');
  hosts.main.replaceChildren(host);
  switcher = el('<div class="st-switch" role="group" aria-label="Modules"></div>');
  hosts.tools.prepend(switcher);
});
