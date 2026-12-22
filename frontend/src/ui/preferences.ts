import { forgetDockTour, showDockTourAgain } from '../dock-tour';
import { commands } from './commands';
import { onEntry, setEntry } from './desktop-entry';
import { Dialog } from './dialogs';
import { el, q, setAttr, setClass, setHidden, setText, store, stored } from './dom';
import { START_HOME_KEY } from './home';
import { icon } from './icons';
import { noticeError } from './notice';
import { expandGears, markTab, movableFrame, railKeys } from './prefs-frame';
import { mountProviders } from './providers-page';
import { A } from './suite-strings';
import { canChooseTitlebar, useDesktopTitlebar } from './titlebar';
import { ACCENTS, readAppearance, THEMES, type Density } from './theme-profiles';
import { onAppearance, setAccent, setDensity, setProfile } from './themes';
import { readScale, setScale, UI_SCALE_EVENT, UI_SCALE_PRESETS } from './ui-scale';

const ORDER = ['General', 'Appearance', 'Agents', 'Providers'] as const;
type Section = typeof ORDER[number];
const ICONS: Record<Section, string> = { General: 'sliders', Appearance: 'palette', Agents: 'agent', Providers: 'assistant' };
const RAIL_KEY = 'formdepth.prefsRailCollapsed';
const SPOT_KEY = 'formdepth.dialogSpots';
const DENSITIES: ReadonlyArray<readonly [Density, string]> = [['compact', 'Compact'], ['standard', 'Standard'], ['comfortable', 'Comfortable']];

const group = (label: string, rows: string): string => `<section class="ui-prefs-group"><h3 class="ui-prefs-label">${label}</h3>${rows}</section>`;
const note = (text: string): string => `<p class="ui-prefs-note">${text}</p>`;

const BODY: Record<Section, string> = {
  General: group('Start', `<label class="ui-prefs-field ui-prefs-check"><span>Open on Home when FormDepth starts</span><input type="checkbox" data-f="startOnHome"></label>`)
    + `<section class="ui-prefs-group ui-prefs-frame-group" hidden><h3 class="ui-prefs-label">${A.titlebar.group}</h3><label class="ui-prefs-field ui-prefs-check"><span>${A.titlebar.pref}</span><input type="checkbox" data-f="desktopTitlebar"></label>${note(A.titlebar.note)}</section>`
    + `<section class="ui-prefs-group ui-prefs-entry-group" hidden><h3 class="ui-prefs-label">Applications menu</h3><label class="ui-prefs-field ui-prefs-check"><span>Add to the applications menu (AppImage)</span><input type="checkbox" data-f="desktopEntry"></label>${note('The AppImage puts FormDepth, with its icon, in your desktop\'s applications menu and keeps the entry pointing at the file when it moves. Off removes the entry.')}</section>`
    + group('Reset', `<div class="ui-prefs-field ui-prefs-run"><span>Every preference kept in this window goes back to how FormDepth comes: theme, accent, density, the Home side panel and these panels. Your projects are kept.</span><button class="ui-btn ui-btn-danger" type="button" data-reset>Reset All Preferences</button></div>`),
  Appearance: group('Theme', `<div class="ui-prefs-field is-top"><span>Theme</span><div><div class="ui-prefs-themes" role="group" aria-label="Themes"></div><div class="ui-prefs-note ui-prefs-theme-name"></div></div></div>`)
    + group('Accent', `<div class="ui-prefs-field"><span>Accent</span><div class="ui-prefs-accents" role="group" aria-label="Accent colours"></div></div>`
    + note('The theme and accent use the same setting as the other Form apps.'))
    + group('Density', `<div class="ui-prefs-field"><span>Density</span><div class="ui-seg" data-seg="density">${DENSITIES.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="false">${l}</button>`).join('')}</div></div>`
    + note('Compact fits more on a small screen; Comfortable gives every control more room.'))
    + group('Interface size', `<div class="ui-prefs-field"><span>Size</span><div class="ui-seg ui-prefs-scale" data-seg="scale">${UI_SCALE_PRESETS.map((v) => `<button type="button" data-scale="${v}" aria-pressed="false">${Math.round(v * 100)}%</button>`).join('')}</div></div>`
    + `<label class="ui-prefs-field"><span>Custom, 50 to 200%</span><input class="ui-input ui-prefs-scale-num" type="number" min="50" max="200" step="5" inputmode="numeric" aria-label="Custom interface size in percent"></label>`
    + note('The size of every panel, menu and word in the window, kept on this computer. Ctrl or Cmd with = and - make it larger or smaller, and with 0 put it back to 100%.')),
  Agents: group('Agent dock', `<div class="ui-prefs-field ui-prefs-run"><span>${A.dock.lead}</span><button class="ui-btn" type="button" data-run="dock.toggle">Show or Hide</button></div><div class="ui-prefs-field ui-prefs-run"><span>${A.dock.tour.label}</span><button class="ui-btn" type="button" data-tour>${A.dock.tour.again}</button></div><p class="ui-prefs-note ui-prefs-tour-note" role="status"></p>`)
    + group('Outside agents', note('An agent program outside the window reaches FormDepth through its MCP server: <code>./formdepth run mcp</code>, or <code>./formdepth agents install</code> to register it with Claude Code, Codex, Cursor and Antigravity. Anything that changes your files asks you here first.')),
  Providers: group(A.providers.section, '<div class="ui-prefs-providers"></div>'),
};

class PreferencesDialog extends Dialog {
  private readonly nav = el('<div class="ui-prefs-nav" role="tablist" aria-label="Preference sections"></div>');
  private readonly pages: HTMLElement;
  private readonly sections = new Map<Section, HTMLElement>();
  private readonly rail: HTMLElement;
  private readonly port: HTMLElement;
  private readonly shade: SVGPathElement;
  private readonly line: SVGPathElement;
  private readonly themes: HTMLElement;
  private readonly themeName: HTMLElement;
  private readonly accents: HTMLElement;
  private readonly custom: HTMLInputElement;
  private readonly density: HTMLElement;
  private readonly startOnHome: HTMLInputElement;
  private readonly reset: HTMLButtonElement;
  private current: Section | '' = '';
  private wireRaf = 0;
  private spyRaf = 0;
  private spyMuted = 0;
  private wireD = '';
  private portY = -1;
  private resetArmed = false;
  private readonly place: () => void;
  private readonly tourNote: HTMLElement;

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
      q(page, '.ui-prefs-sechead').addEventListener('click', () => this.fold(name));
      box.appendChild(page);
      this.sections.set(name, page);
    }
    this.pages = box;
    this.body.classList.add('ui-prefs-body');
    this.body.appendChild(box);
    q(this.frame, '.ui-dialog-head').prepend(el(`<span class="ui-prefs-headicon">${icon('settings')}</span>`));
    const fold = el<HTMLButtonElement>(`<button class="ui-prefs-fold" type="button">${icon('fold')}</button>`);
    let collapsed = stored(RAIL_KEY) === '1';
    const paintRail = (): void => {
      setClass(this.frame, 'is-rail-collapsed', collapsed);
      const words = collapsed ? 'Expand the section names' : 'Collapse the section names';
      setAttr(fold, 'title', words);
      setAttr(fold, 'aria-label', words);
      setAttr(fold, 'aria-expanded', String(!collapsed));
    };
    fold.addEventListener('click', () => { collapsed = !collapsed; store(RAIL_KEY, collapsed ? '1' : '0'); paintRail(); this.queueWire(); });
    paintRail();
    this.rail = el('<div class="ui-prefs-rail"></div>');
    this.rail.append(this.nav, fold);
    const wire = el('<svg class="ui-prefs-wire" aria-hidden="true"><path class="ui-prefs-wire-shade"></path><path class="ui-prefs-wire-line"></path></svg>');
    this.port = el('<span class="ui-prefs-port" aria-hidden="true"></span>');
    this.frame.append(this.rail, wire, this.port);
    this.shade = q<SVGPathElement>(wire, '.ui-prefs-wire-shade');
    this.line = q<SVGPathElement>(wire, '.ui-prefs-wire-line');
    railKeys(this.nav);
    this.place = movableFrame(this.frame, q(this.frame, '.ui-dialog-head'), SPOT_KEY);
    box.addEventListener('scroll', () => this.queueSpy(), { passive: true });
    new ResizeObserver(() => this.queueWire()).observe(this.frame);
    window.addEventListener('resize', () => this.queueWire());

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
    const scaleNum = q<HTMLInputElement>(box, '.ui-prefs-scale-num');
    const scaleButtons = Array.from(box.querySelectorAll<HTMLButtonElement>('.ui-prefs-scale > button'));
    const paintScale = (scale: number): void => {
      for (const b of scaleButtons) {
        const on = Number(b.dataset.scale) === scale;
        setClass(b, 'is-active', on);
        setAttr(b, 'aria-pressed', String(on));
      }
      const pct = String(Math.round(scale * 100));
      if (document.activeElement !== scaleNum && scaleNum.value !== pct) scaleNum.value = pct;
    };
    for (const b of scaleButtons) b.addEventListener('click', () => { setScale(Number(b.dataset.scale)).catch(noticeError); });
    scaleNum.addEventListener('change', () => {
      const n = Number(scaleNum.value);
      if (Number.isFinite(n) && scaleNum.value !== '') setScale(n / 100).catch(noticeError);
      else paintScale(readScale());
    });
    document.addEventListener(UI_SCALE_EVENT, () => paintScale(readScale()));
    paintScale(readScale());
    const entry = q<HTMLInputElement>(box, '[data-f="desktopEntry"]');
    entry.addEventListener('change', () => { void setEntry(entry.checked); });
    onEntry((s) => {
      setHidden(q(box, '.ui-prefs-entry-group'), !s.appimage);
      if (entry.checked !== s.enabled) entry.checked = s.enabled;
    });

    mountProviders(q(box, '.ui-prefs-providers'));
    const frameBox = q<HTMLInputElement>(box, '[data-f="desktopTitlebar"]');
    setHidden(q(box, '.ui-prefs-frame-group'), !canChooseTitlebar());
    frameBox.checked = document.documentElement.dataset.shell === 'row';
    frameBox.addEventListener('change', () => { void useDesktopTitlebar(frameBox.checked).then((on) => { if (frameBox.checked !== on) frameBox.checked = on; }); });
    box.addEventListener('click', (e) => {
      const id = (e.target as HTMLElement).closest<HTMLElement>('[data-run]')?.dataset.run;
      if (id) { this.close(); commands.run(id); }
    });
    this.tourNote = q(box, '.ui-prefs-tour-note');
    q(box, '[data-tour]').addEventListener('click', () => {
      showDockTourAgain().then((now) => { if (now) this.close(); else setText(this.tourNote, A.dock.tour.next); }, noticeError);
    });
    this.reset.addEventListener('click', () => {
      if (!this.resetArmed) { this.armReset(true); return; }
      try { for (const k of Object.keys(localStorage)) if (k.startsWith('formdepth.') || k === 'nodemode_ui_settings') localStorage.removeItem(k); } catch { return; }
      void forgetDockTour().catch(() => undefined).then(() => location.reload());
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
    setText(this.tourNote, A.dock.tour.note);
    this.open(this.nav.querySelector<HTMLElement>('.is-active') ?? undefined);
    this.place();
    expandGears(true);
    if (this.current) this.scrollTo(this.current, 'auto');
    this.queueWire();
  }

  override close(): void {
    super.close();
    expandGears(false);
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
      markTab(tab, on);
    }
    this.queueWire();
  }

  private scrollTo(name: Section, behavior: ScrollBehavior): void {
    const sec = this.sections.get(name);
    if (!sec) return;
    if (sec.classList.contains('is-folded')) this.fold(name);
    const top = sec.getBoundingClientRect().top - this.pages.getBoundingClientRect().top + this.pages.scrollTop - 12;
    this.spyMuted = performance.now() + 700;
    this.pages.scrollTo({ top, behavior });
  }

  private fold(name: Section): void {
    const sec = this.sections.get(name);
    if (!sec) return;
    const folded = !sec.classList.contains('is-folded');
    setClass(sec, 'is-folded', folded);
    setHidden(q(sec, '.ui-prefs-secbody'), folded);
    setAttr(q(sec, '.ui-prefs-sechead'), 'aria-expanded', String(!folded));
    this.queueWire();
    this.queueSpy();
  }

  private queueSpy(): void {
    if (this.spyRaf) return;
    this.spyRaf = requestAnimationFrame(() => {
      this.spyRaf = 0;
      const pages = this.pages;
      if (!pages.clientHeight || performance.now() < this.spyMuted) return;
      const edge = pages.getBoundingClientRect().top + 24;
      let best: Section | '' = '';
      let bestD = Infinity;
      if (pages.scrollHeight > pages.clientHeight + 4 && pages.scrollTop + pages.clientHeight >= pages.scrollHeight - 2) best = ORDER[ORDER.length - 1] ?? '';
      else for (const [n, sec] of this.sections) {
        const top = sec.getBoundingClientRect().top;
        const d = top <= edge ? edge - top : top - edge + 100000;
        if (d < bestD) { bestD = d; best = n; }
      }
      if (best) this.mark(best);
    });
  }

  private queueWire(): void {
    if (this.wireRaf) return;
    this.wireRaf = requestAnimationFrame(() => { this.wireRaf = 0; this.drawWire(); });
  }

  private drawWire(): void {
    if (!this.isOpen) return;
    const F = this.frame.getBoundingClientRect();
    const tab = this.nav.querySelector<HTMLElement>('.ui-prefs-tab.is-active');
    const head = this.frame.querySelector<HTMLElement>('.ui-dialog-head');
    if (!F.width || !tab || !head) return;
    const N = this.nav.getBoundingClientRect();
    let T = tab.getBoundingClientRect();
    if (T.top < N.top || T.bottom > N.bottom) {
      this.nav.scrollTop += T.top < N.top ? T.top - N.top - 6 : T.bottom - N.bottom + 6;
      T = tab.getBoundingClientRect();
    }
    const R = this.rail.getBoundingClientRect();
    const H = head.getBoundingClientRect();
    const portY = Math.round(H.bottom - F.top);
    const sx = Math.round(T.right - F.left);
    const ty = Math.round(T.top - F.top + T.height / 2);
    const rr = R.right - F.left;
    const trunk = Math.round(rr - rr * 0.45);
    const dy = portY - ty;
    const r = 10;
    const dir = dy > 0 ? 1 : -1;
    const d = Math.abs(dy) < 2 * r
      ? `M ${sx} ${ty} H ${trunk} V ${portY} H -7`
      : `M ${sx} ${ty} H ${trunk - r} a ${r} ${r} 0 0 ${dir > 0 ? 1 : 0} ${r} ${dir * r} V ${portY - dir * r} a ${r} ${r} 0 0 ${dir > 0 ? 0 : 1} ${r} ${dir * r} H -7`;
    if (d !== this.wireD) {
      this.wireD = d;
      this.shade.setAttribute('d', d);
      this.line.setAttribute('d', d);
    }
    if (portY !== this.portY) {
      this.portY = portY;
      this.port.style.transform = `translateY(${portY}px)`;
    }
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
}, {
  id: 'prefs.providers',
  title: A.providers.cmd.title,
  summary: A.providers.cmd.summary,
  icon: 'assistant',
  group: 'Window',
  run: () => { dialog ??= new PreferencesDialog(); dialog.show('Providers'); },
});
