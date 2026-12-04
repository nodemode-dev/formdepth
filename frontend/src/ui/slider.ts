import { el, q, setClass, setText } from './dom';

export interface SliderSpec {
  id: string;
  label: string;
  min: number;
  max: number;
  default: number;
  step: number;
  decimals: number;
  track?: { from: string; to: string };
  title?: string;
}

export interface SliderEvents {
  input: (id: string, value: number, phase: 'drag' | 'end') => void;
}

function setVar(node: HTMLElement, name: string, value: string): void {
  if (node.style.getPropertyValue(name) !== value) node.style.setProperty(name, value);
}

export class Slider {
  readonly root: HTMLElement;
  private readonly track: HTMLElement;
  private readonly num: HTMLInputElement;
  private value: number;
  private dragging = false;

  constructor(readonly spec: SliderSpec, private readonly on: SliderEvents) {
    this.value = spec.default;
    const centred = spec.min < 0 && spec.max > 0;
    this.root = el(`<div class="st-sl${centred ? ' is-centred' : ''}" data-id="${spec.id}"><span class="st-sl-label"></span><input class="st-sl-num" type="text" inputmode="decimal" spellcheck="false"><div class="st-sl-track" role="slider" tabindex="0" aria-valuemin="${spec.min}" aria-valuemax="${spec.max}"><div class="st-sl-rail"></div><div class="st-sl-fill"></div><div class="st-sl-thumb"></div></div></div>`);
    setText(q(this.root, '.st-sl-label'), spec.label);
    if (spec.title) this.root.title = spec.title;
    this.track = q(this.root, '.st-sl-track');
    this.num = q<HTMLInputElement>(this.root, '.st-sl-num');
    this.num.setAttribute('aria-label', spec.label);
    this.track.setAttribute('aria-label', spec.label);
    if (spec.track) {
      setVar(this.root, '--st-sl-bg', `linear-gradient(90deg, ${spec.track.from}, ${spec.track.to})`);
      setClass(this.root, 'is-tinted', true);
    }
    this.wire();
    this.paint();
  }

  get(): number { return this.value; }

  set(v: number): void {
    if (this.dragging || v === this.value) return;
    this.value = v;
    this.paint();
  }

  setDisabled(off: boolean): void {
    setClass(this.root, 'is-inert', off);
    this.num.disabled = off;
    this.track.tabIndex = off ? -1 : 0;
  }

  private frac(v: number): number { return (v - this.spec.min) / (this.spec.max - this.spec.min); }

  private fmt(v: number): string {
    const t = v.toFixed(this.spec.decimals);
    return this.spec.min < 0 && v > 0 ? `+${t}` : t;
  }

  private paint(): void {
    setVar(this.root, '--f', Math.max(0, Math.min(1, this.frac(this.value))).toFixed(4));
    setVar(this.root, '--z', (this.spec.min < 0 && this.spec.max > 0 ? this.frac(0) : 0).toFixed(4));
    setClass(this.root, 'is-changed', Math.abs(this.value - this.spec.default) > 1e-9);
    if (document.activeElement !== this.num && this.num.value !== this.fmt(this.value)) this.num.value = this.fmt(this.value);
    this.track.setAttribute('aria-valuenow', String(this.value));
  }

  private snap(v: number): number {
    const s = this.spec;
    return Number(Math.max(s.min, Math.min(s.max, Math.round(v / s.step) * s.step)).toFixed(s.decimals));
  }

  private emit(v: number, phase: 'drag' | 'end'): void {
    const next = this.snap(v);
    const changed = next !== this.value;
    this.value = next;
    this.paint();
    if (changed || phase === 'end') this.on.input(this.spec.id, next, phase);
  }

  private wire(): void {
    let startX = 0;
    let startV = 0;
    let width = 1;
    let moved = false;
    this.track.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || this.root.classList.contains('is-inert')) return;
      e.preventDefault();
      this.track.focus({ preventScroll: true });
      const r = this.track.getBoundingClientRect();
      width = Math.max(1, r.width);
      startX = e.clientX;
      moved = false;
      const onThumb = (e.target as HTMLElement).closest('.st-sl-thumb');
      startV = onThumb ? this.value : this.spec.min + ((e.clientX - r.left) / width) * (this.spec.max - this.spec.min);
      this.dragging = true;
      setClass(this.root, 'is-dragging', true);
      this.track.setPointerCapture(e.pointerId);
      if (!onThumb) { moved = true; this.emit(startV, 'drag'); }
    });
    this.track.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      const fine = e.shiftKey ? 0.2 : 1;
      moved = true;
      this.emit(startV + ((e.clientX - startX) / width) * (this.spec.max - this.spec.min) * fine, 'drag');
    });
    const end = (): void => {
      if (!this.dragging) return;
      this.dragging = false;
      setClass(this.root, 'is-dragging', false);
      if (moved) this.emit(this.value, 'end');
    };
    this.track.addEventListener('pointerup', end);
    this.track.addEventListener('pointercancel', end);
    this.track.addEventListener('dblclick', () => this.reset());
    q(this.root, '.st-sl-label').addEventListener('dblclick', () => this.reset());
    this.track.addEventListener('keydown', (e) => {
      const big = e.shiftKey ? 10 : 1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); this.emit(this.value + this.spec.step * big, 'end'); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); this.emit(this.value - this.spec.step * big, 'end'); }
    });
    this.num.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') this.num.blur();
      if (e.key === 'Escape') { this.num.value = this.fmt(this.value); this.num.blur(); }
    });
    this.num.addEventListener('focus', () => this.num.select());
    this.num.addEventListener('change', () => {
      const v = Number(this.num.value.replace(',', '.'));
      if (Number.isFinite(v)) this.emit(v, 'end'); else this.num.value = this.fmt(this.value);
    });
    this.num.addEventListener('blur', () => { this.num.value = this.fmt(this.value); });
  }

  reset(): void { this.emit(this.spec.default, 'end'); }
}
