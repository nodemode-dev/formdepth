import { el, q, setClass, setHidden, store, stored } from './dom';
import { icon } from './icons';

const OPEN_KEY = 'formdepth.panels';
const ORDER_KEY = 'formdepth.panelOrder';

function read<T>(key: string, fallback: T): T {
  try { return (JSON.parse(stored(key) ?? 'null') as T | null) ?? fallback; } catch { return fallback; }
}

function sections(column: Element): HTMLElement[] {
  return Array.from(column.children).filter((n): n is HTMLElement => n instanceof HTMLElement && n.classList.contains('st-panel'));
}

export function arrange(column: HTMLElement): void {
  const want = read<Record<string, string[]>>(ORDER_KEY, {})[column.dataset.column ?? ''];
  if (!want?.length) return;
  const now = sections(column);
  const rank = (p: HTMLElement): number => { const i = want.indexOf(p.dataset.panel ?? ''); return i < 0 ? want.length + now.indexOf(p) : i; };
  const sorted = [...now].sort((a, b) => rank(a) - rank(b));
  if (sorted.every((p, i) => p === now[i])) return;
  const anchor = now[now.length - 1].nextSibling;
  for (const p of sorted) column.insertBefore(p, anchor);
}

function saveOrder(column: HTMLElement): void {
  const all = read<Record<string, string[]>>(ORDER_KEY, {});
  all[column.dataset.column ?? ''] = sections(column).map((p) => p.dataset.panel ?? '');
  store(ORDER_KEY, JSON.stringify(all));
}

export class Panel {
  readonly root: HTMLElement;
  readonly body: HTMLElement;
  readonly head: HTMLButtonElement;
  readonly tools: HTMLElement;
  private dragged = false;

  constructor(readonly id: string, title: string, open = true) {
    this.root = el(`<section class="st-panel" data-panel="${id}"><button class="st-panel-head" type="button" aria-expanded="true"><span class="st-panel-chev">${icon('chevronDown')}</span><span class="st-panel-title"></span><span class="st-panel-tools"></span></button><div class="st-panel-body"></div></section>`);
    this.head = q<HTMLButtonElement>(this.root, '.st-panel-head');
    this.body = q(this.root, '.st-panel-body');
    this.tools = q(this.root, '.st-panel-tools');
    q(this.root, '.st-panel-title').textContent = title;
    this.head.title = 'Click to fold; Alt-click to keep only this section open; drag to reorder';
    const saved = read<Record<string, boolean>>(OPEN_KEY, {})[id];
    this.setOpen(saved ?? open, false);
    this.head.addEventListener('click', (e) => {
      if (this.dragged) { this.dragged = false; return; }
      if ((e.target as HTMLElement).closest('.st-panel-tools > *')) return;
      if (e.altKey) { this.solo(); return; }
      this.setOpen(!this.isOpen, true);
    });
    this.reorder();
  }

  get isOpen(): boolean { return this.head.getAttribute('aria-expanded') === 'true'; }

  setOpen(open: boolean, persist = true): void {
    if (this.isOpen !== open) this.head.setAttribute('aria-expanded', String(open));
    setHidden(this.body, !open);
    if (persist) {
      const all = read<Record<string, boolean>>(OPEN_KEY, {});
      all[this.id] = open;
      store(OPEN_KEY, JSON.stringify(all));
    }
  }

  private solo(): void {
    const column = this.root.parentElement;
    if (!column) return;
    for (const p of sections(column)) {
      const head = q<HTMLButtonElement>(p, '.st-panel-head');
      const open = p === this.root;
      if ((head.getAttribute('aria-expanded') === 'true') !== open) head.click();
    }
  }

  private reorder(): void {
    this.head.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || (e.target as HTMLElement).closest('.st-panel-tools > *')) return;
      const column = this.root.parentElement;
      if (!column) return;
      const startY = e.clientY;
      let active = false;
      const move = (ev: PointerEvent): void => {
        if (!active) {
          if (Math.abs(ev.clientY - startY) < 6) return;
          active = true;
          setClass(this.root, 'is-dragging', true);
        }
        const others = sections(column).filter((p) => p !== this.root && !p.hidden);
        const before = others.find((p) => { const r = p.getBoundingClientRect(); return ev.clientY < r.top + r.height / 2; }) ?? null;
        const anchor = before ?? (others.length ? others[others.length - 1].nextSibling : null);
        if (this.root.nextSibling !== anchor && this.root !== anchor) column.insertBefore(this.root, anchor);
      };
      const up = (): void => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        if (!active) return;
        setClass(this.root, 'is-dragging', false);
        this.dragged = true;
        window.setTimeout(() => { this.dragged = false; }, 0);
        saveOrder(column);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    });
  }
}
