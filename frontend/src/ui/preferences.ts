import { commands } from './commands';
import { Dialog } from './dialogs';
import { el, q, setAttr, setClass, setText, store, stored } from './dom';
import { START_HOME_KEY } from './home';
import { icon } from './icons';
import { ACCENTS, readAppearance, THEMES, type Density } from './theme-profiles';
import { onAppearance, setAccent, setDensity, setProfile } from './themes';

const ORDER = ['General', 'Appearance', 'Agents'] as const;
type Section = typeof ORDER[number];
const ICONS: Record<Section, string> = { General: 'sliders', Appearance: 'palette', Agents: 'agent' };
const DENSITIES: ReadonlyArray<readonly [Density, string]> = [['compact', 'Compact'], ['standard', 'Standard'], ['comfortable', 'Comfortable']];

const group = (label: string, rows: string): string => `<section class="ui-prefs-group"><h3 class="ui-prefs-label">${label}</h3>${rows}</section>`;
const note = (text: string): string => `<p class="ui-prefs-note">${text}</p>`;

const BODY: Record<Section, string> = {
  General: group('Start', `<label class="ui-prefs-field ui-prefs-check"><span>Open on Home when FormDepth starts</span><input type="checkbox" data-f="startOnHome"></label>`)
    + group('Reset', `<div class="ui-prefs-field ui-prefs-run"><span>Every preference kept in this window goes back to how FormDepth comes: theme, accent, density, the Home side panel and these panels. Your projects are kept.</span><button class="ui-btn ui-btn-danger" type="button" data-reset>Reset All Preferences</button></div>`),
  Appearance: group('Theme', `<div class="ui-prefs-field is-top"><span>Theme</span><div><div class="ui-prefs-themes" role="group" aria-label="Themes"></div><div class="ui-prefs-note ui-prefs-theme-name"></div></div></div>`)
    + group('Accent', `<div class="ui-prefs-field"><span>Accent</span><div class="ui-prefs-accents" role="group" aria-label="Accent colours"></div></div>`
    + note('The theme and accent use the same setting as the other Form apps.'))
    + group('Density', `<div class="ui-prefs-field"><span>Density</span><div class="ui-seg" data-seg="density">${DENSITIES.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="false">${l}</button>`).join('')}</div></div>`
    + note('Compact fits more on a small screen; Comfortable gives every control more room.')),
  Agents: group('Agent dock', `<div class="ui-prefs-field ui-prefs-run"><span>A terminal, Claude Code, Codex, Cursor and Antigravity in the window, each connected to FormDepth.</span><button class="ui-btn" type="button" data-run="dock.toggle">Show or Hide</button></div>`)
    + group('Outside agents', note('An agent program outside the window reaches FormDepth through its MCP server: <code>./formdepth mcp</code>, or <code>./formdepth agents install</code> to register it with Claude Code, Codex, Cursor and Antigravity. Anything that changes your files asks you here first.')),
};

class PreferencesDialog extends Dialog {
  private readonly nav = el('<div class="ui-prefs-nav" role="tablist" aria-label="Preference sections"></div>');
  private readonly pages: HTMLElement;
  private readonly sections = new Map<Section, HTMLElement>();
  private readonly rail: HTMLElement;
  private readonly themes: HTMLElement;
  private readonly themeName: HTMLElement;
  private readonly accents: HTMLElement;
  private readonly custom: HTMLInputElement;
  private readonly density: HTMLElement;
  private readonly startOnHome: HTMLInputElement;
  private readonly reset: HTMLButtonElement;
  private current: Section | '' = '';
  private resetArmed = false;

  constructor() {
    super('Preferences', 'prefs');
    this.scrim.classList.add('ui-scrim-center');
    const box = el('<div class="ui-prefs-pages"></div>');
    for (const name of ORDER) {
      const tab = el<HTMLButtonElement>(`<button class="ui-prefs-tab" type="button" role="tab" aria-selected="false" title="${name}"><span class="ui-prefs-tabicon">${icon(ICONS[name])}</span><span class="ui-prefs-tablabel">${name}</span></button>`);
      tab.dataset.section = name;
      tab.addEventListener('click', () => this.go(name, 'smooth'));
      this.nav.appendChild(tab);
      const page = el(`<section class="ui-prefs-sec" role="tabpanel" aria-label="${name}"><button class="ui-prefs-sechead" type="button" aria-expanded="true"><span class="ui-prefs-secicon">${icon(ICONS[name])}</span><span class="ui-prefs-seclabel">${name}</span><span class="ui-prefs-chev">${icon('chevronDown')}</span></button><div class="ui-prefs-secbody">${BODY[name]}</div></section>`);
      box.appendChild(page);
      this.sections.set(name, page);
    }
    this.pages = box;
    this.body.classList.add('ui-prefs-body');
    this.body.appendChild(box);
    q(this.frame, '.ui-dialog-head').prepend(el(`<span class="ui-prefs-headicon">${icon('settings')}</span>`));
    this.rail = el('<div class="ui-prefs-rail"></div>');
    this.rail.append(this.nav);
    this.frame.append(this.rail);

    this.themes = q(box, '.ui-prefs-themes');
    this.themeName = q(box, '.ui-prefs-theme-name');
    for (const [id, th] of Object.entries(THEMES)) {
      const b = el<HTMLButtonElement>(`<button class="ui-prefs-swatch" type="button" aria-pressed="false"></button>`);
      b.dataset.theme = id;
      b.title = th.label;
      b.setAttribute('aria-label', th.label);
      b.style.setProperty('--sw-bg', th.vars['--bg-secondary'] ?? '');
      b.style.setProperty('--sw-line', th.vars['--border-light'] ?? '');
      b.style.setProperty('--sw-ink', th.vars['--text-primary'] ?? '');
      this.themes.appendChild(b);
    }
    this.accents = q(box, '.ui-prefs-accents');
    for (const a of ACCENTS) {
      const b = el<HTMLButtonElement>(`<button class="ui-prefs-accent" type="button" aria-pressed="false"></button>`);
      b.dataset.accent = a;
      b.title = a;
      b.setAttribute('aria-label', `Accent ${a}`);
      b.style.setProperty('--sw', a);
      this.accents.appendChild(b);
    }
    const customLabel = el(`<label class="ui-prefs-custom" title="Your own accent colour">${icon('palette')}<input type="color" aria-label="Your own accent colour"></label>`);
    this.accents.appendChild(customLabel);
    this.custom = q<HTMLInputElement>(customLabel, 'input');
    this.density = q(box, '[data-seg="density"]');
    this.startOnHome = q<HTMLInputElement>(box, '[data-f="startOnHome"]');
    this.reset = q<HTMLButtonElement>(box, '[data-reset]');
    this.themes.addEventListener('click', (e) => {
      const id = (e.target as HTMLElement).closest<HTMLElement>('[data-theme]')?.dataset.theme;
      if (id) setProfile(id);
    });
    this.accents.addEventListener('click', (e) => {
      const a = (e.target as HTMLElement).closest<HTMLElement>('[data-accent]')?.dataset.accent;
      if (a) setAccent(a);
    });
    this.custom.addEventListener('input', () => setAccent(this.custom.value));
    this.density.addEventListener('click', (e) => {
      const v = (e.target as HTMLElement).closest<HTMLElement>('[data-v]')?.dataset.v;
      if (v === 'compact' || v === 'standard' || v === 'comfortable') setDensity(v);
    });
    this.startOnHome.addEventListener('change', () => store(START_HOME_KEY, this.startOnHome.checked ? '1' : '0'));

    box.addEventListener('click', (e) => {
      const id = (e.target as HTMLElement).closest<HTMLElement>('[data-run]')?.dataset.run;
      if (id) { this.close(); commands.run(id); }
    });
    this.reset.addEventListener('click', () => {
      if (!this.resetArmed) { this.armReset(true); return; }
      try { for (const k of Object.keys(localStorage)) if (k.startsWith('formdepth.') || k === 'nodemode_ui_settings') localStorage.removeItem(k); } catch { return; }
      location.reload();
    });
    this.reset.addEventListener('blur', () => this.armReset(false));
    const done = el<HTMLButtonElement>('<button class="ui-btn ui-btn-primary" type="button">Done</button>');
    done.addEventListener('click', () => this.close());
    this.foot.appendChild(done);
    onAppearance(() => this.sync());
  }

  private armReset(on: boolean): void {
    this.resetArmed = on;
    setText(this.reset, on ? 'Click Again to Reset' : 'Reset All Preferences');
  }

  private sync(): void {
    const a = readAppearance();
    for (const b of Array.from(this.themes.children) as HTMLElement[]) {
      const on = b.dataset.theme === a.theme;
      setClass(b, 'is-active', on);
      setAttr(b, 'aria-pressed', String(on));
    }
    setText(this.themeName, THEMES[a.theme]?.label ?? '');
    let known = false;
    for (const b of Array.from(this.accents.querySelectorAll<HTMLElement>('[data-accent]'))) {
      const on = b.dataset.accent?.toLowerCase() === a.accentColor.toLowerCase();
      known ||= on;
      setClass(b, 'is-active', on);
      setAttr(b, 'aria-pressed', String(on));
    }
    setClass(this.custom.parentElement, 'is-active', !known);
    if (this.custom.value.toLowerCase() !== a.accentColor.toLowerCase()) this.custom.value = a.accentColor;
    for (const b of Array.from(this.density.children) as HTMLElement[]) {
      const on = b.dataset.v === a.density;
      setClass(b, 'is-active', on);
      setAttr(b, 'aria-pressed', String(on));
    }
  }

  show(section?: Section): void {
    this.sync();
    this.armReset(false);
    if (this.startOnHome.checked !== (stored(START_HOME_KEY) !== '0')) this.startOnHome.checked = stored(START_HOME_KEY) !== '0';
    this.mark(section ?? (this.current || ORDER[0]));
    this.open(this.themes.querySelector<HTMLElement>('.is-active') ?? undefined);
    if (section) this.scrollTo(section, 'auto');
  }

  private go(name: Section, behavior: ScrollBehavior): void {
    this.mark(name);
    this.scrollTo(name, behavior);
  }

  private mark(name: Section): void {
    if (this.current === name) return;
    this.current = name;
    for (const [n, page] of this.sections) setClass(page, 'is-current', n === name);
    for (const tab of Array.from(this.nav.children) as HTMLElement[]) {
      const on = tab.dataset.section === name;
      setClass(tab, 'is-active', on);
      setAttr(tab, 'aria-selected', String(on));
    }
  }

  private scrollTo(name: Section, behavior: ScrollBehavior): void {
    const sec = this.sections.get(name);
    if (!sec) return;
    const top = sec.getBoundingClientRect().top - this.pages.getBoundingClientRect().top + this.pages.scrollTop - 12;
    this.pages.scrollTo({ top, behavior });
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
