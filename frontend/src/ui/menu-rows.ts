import { catalogue, type CatalogueCommand } from '../io/catalogue';
import { commands, keyLabel } from './commands';
import type { MenuItem, Row } from './popup';
import { invoke } from './run';

const EMPTY = 'empty:';
const ENGINE = 'engine:';
const NAMES: Record<string, string> = { bridge: 'Send to Other Apps', depth: 'Depth', export: 'Export', geometry: 'Geometry', mask: 'Masks', model: 'Models', note: 'Notes', project: 'Project', runtime: 'Model Runtime', video: 'Video' };

export const emptyRow = (words: string): string => EMPTY + words;

const engineRow = (c: CatalogueCommand): Row => ({ label: c.params.length ? `${c.title}...` : c.title, keys: '', why: c.summary, enabled: true, checked: false, run: () => invoke(c) });

export function rowOf(item: string): Row | null {
  if (item.startsWith(EMPTY)) return { label: item.slice(EMPTY.length), keys: '', why: '', enabled: false, checked: false, run: () => undefined };
  if (item.startsWith(ENGINE)) {
    const c = catalogue.all().find((x) => x.name === item.slice(ENGINE.length));
    return c ? engineRow(c) : null;
  }
  const c = commands.get(item);
  return c ? { label: c.title, keys: keyLabel(c.keys), why: c.summary, enabled: commands.enabled(c), checked: !!c.checked?.(), run: () => { commands.run(c.id); } } : null;
}

export function engineMenus(): MenuItem[] {
  const groups = new Map<string, MenuItem[]>();
  for (const c of catalogue.all()) {
    const at = c.name.split('.')[0] ?? '';
    const label = NAMES[at] ?? at.charAt(0).toUpperCase() + at.slice(1);
    const items = groups.get(label) ?? [];
    items.push(ENGINE + c.name);
    groups.set(label, items);
  }
  return [...groups].map(([label, items]) => ({ label, items }));
}
