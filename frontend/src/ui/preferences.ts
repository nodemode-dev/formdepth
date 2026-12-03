import { commands } from './commands';
import { Dialog } from './dialogs';
import { el, q, setClass } from './dom';
import { icon } from './icons';

const ORDER = ['Agents'] as const;
type Section = typeof ORDER[number];
const ICONS: Record<Section, string> = { Agents: 'agent' };

const group = (label: string, rows: string): string => `<section class="ui-prefs-group"><h3 class="ui-prefs-label">${label}</h3>${rows}</section>`;
const note = (text: string): string => `<p class="ui-prefs-note">${text}</p>`;

const BODY: Record<Section, string> = {
  Agents: group('Agent dock', `<div class="ui-prefs-field ui-prefs-run"><span>A terminal, Claude Code, Codex, Cursor and Antigravity in the window, each connected to FormDepth.</span><button class="ui-btn" type="button" data-run="dock.toggle">Show or Hide</button></div>`)
    + group('Outside agents', note('An agent program outside the window reaches FormDepth through its MCP server: <code>./formdepth mcp</code>, or <code>./formdepth agents install</code> to register it with Claude Code, Codex, Cursor and Antigravity. Anything that changes your files asks you here first.')),
};

class PreferencesDialog extends Dialog {
  private readonly sections = new Map<Section, HTMLElement>();
  private current: Section | '' = '';

  constructor() {
    super('Preferences', 'prefs');
    this.scrim.classList.add('ui-scrim-center');
    const box = el('<div class="ui-prefs-pages"></div>');
    for (const name of ORDER) {
      const page = el(`<section class="ui-prefs-sec" role="tabpanel" aria-label="${name}"><button class="ui-prefs-sechead" type="button" aria-expanded="true"><span class="ui-prefs-secicon">${icon(ICONS[name])}</span><span class="ui-prefs-seclabel">${name}</span><span class="ui-prefs-chev">${icon('chevronDown')}</span></button><div class="ui-prefs-secbody">${BODY[name]}</div></section>`);
      box.appendChild(page);
      this.sections.set(name, page);
    }
    this.body.classList.add('ui-prefs-body');
    this.body.appendChild(box);
    q(this.frame, '.ui-dialog-head').prepend(el(`<span class="ui-prefs-headicon">${icon('settings')}</span>`));

    box.addEventListener('click', (e) => {
      const id = (e.target as HTMLElement).closest<HTMLElement>('[data-run]')?.dataset.run;
      if (id) { this.close(); commands.run(id); }
    });
    const done = el<HTMLButtonElement>('<button class="ui-btn ui-btn-primary" type="button">Done</button>');
    done.addEventListener('click', () => this.close());
    this.foot.appendChild(done);
  }

  show(section?: Section): void {
    this.mark(section ?? (this.current || ORDER[0]));
    this.open();
  }

  private mark(name: Section): void {
    if (this.current === name) return;
    this.current = name;
    for (const [n, page] of this.sections) setClass(page, 'is-current', n === name);
  }
}

let dialog: PreferencesDialog | null = null;

commands.add({
  id: 'prefs.open',
  title: 'Preferences',
  summary: 'Open Preferences: the theme, the accent colour, the density, what opens at start and the agent dock.',
  icon: 'settings',
  group: 'Window',
  keys: 'Mod+,',
  run: () => { dialog ??= new PreferencesDialog(); dialog.show(); },
});
