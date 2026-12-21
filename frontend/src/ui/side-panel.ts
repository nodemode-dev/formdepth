import { setAttr, setClass } from './dom';

export const NAV_MIN = 180;
export const NAV_MAX = 420;
export const NAV_DEFAULT = 232;
const NAV_COLLAPSE = 120;

export interface SidePanelParts {
  root: HTMLElement;
  bar: HTMLElement;
  hide: HTMLElement;
  show: HTMLElement;
  variable: string;
  hiddenClass: string;
  widthKey: string;
  hiddenKey: string;
}

/** The family's side panel: drag its seam from 180 to 420 px, below 120 it hides; the arrow tab hides it and brings it back;
 * a double click or Enter puts the width back, the arrows, Home and End change it. Both choices are kept when a change ends. */
export function sidePanel(p: SidePanelParts): void {
  const { root, bar } = p;
  let width = NAV_DEFAULT;
  const paint = (w: number): void => {
    width = Math.round(Math.max(NAV_MIN, Math.min(NAV_MAX, w)));
    const px = `${width}px`;
    if (root.style.getPropertyValue(p.variable) !== px) root.style.setProperty(p.variable, px);
    setAttr(bar, 'aria-valuenow', String(width));
  };
  const hidden = (): boolean => root.classList.contains(p.hiddenClass);
  const save = (): void => {
    try {
      localStorage.setItem(p.widthKey, `${width}px`);
      localStorage.setItem(p.hiddenKey, hidden() ? '1' : '0');
    } catch { return; }
  };
  const fold = (on: boolean): void => {
    const inside = document.activeElement;
    setClass(root, p.hiddenClass, on);
    save();
    if (inside === p.hide || inside === p.show || inside === bar || document.activeElement === document.body) (on ? p.show : p.hide).focus({ preventScroll: true });
  };
  try {
    const kept = parseFloat(localStorage.getItem(p.widthKey) ?? '');
    paint(Number.isFinite(kept) ? kept : NAV_DEFAULT);
    setClass(root, p.hiddenClass, localStorage.getItem(p.hiddenKey) === '1');
  } catch { paint(NAV_DEFAULT); }
  p.hide.addEventListener('click', () => fold(true));
  p.show.addEventListener('click', () => fold(false));
  bar.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const x0 = e.clientX;
    const start = width;
    let last = width;
    setClass(bar, 'is-dragging', true);
    const move = (ev: PointerEvent): void => {
      const raw = start + ev.clientX - x0;
      setClass(root, p.hiddenClass, raw < NAV_COLLAPSE);
      if (raw >= NAV_COLLAPSE) { paint(raw); last = width; } else paint(start);
    };
    const end = (): void => {
      setClass(bar, 'is-dragging', false);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      if (!hidden()) paint(last);
      save();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  });
  bar.addEventListener('dblclick', () => { paint(NAV_DEFAULT); save(); });
  bar.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 32 : 8;
    const to = e.key === 'ArrowRight' ? width + step : e.key === 'ArrowLeft' ? width - step : e.key === 'Home' ? NAV_MIN : e.key === 'End' ? NAV_MAX : e.key === 'Enter' ? NAV_DEFAULT : NaN;
    if (Number.isNaN(to)) return;
    e.preventDefault();
    paint(to);
    save();
  });
}
