import { el, q, setText } from './dom';
import { icon } from './icons';
import { timecode } from './timecode';
import { onVideoMounted } from './video-module';
import {
  depthKey, fps, frames, hasDepth, lastFrame, onVideo, pictureKey, setVideo, shownVideoResult, video, wantDepth, wantPicture,
} from './video-state';

const RULER_H = 28;
const TRACK_H = 56;
const GAP = 4;

const VIEW = `<div class="st-tl">
<div class="st-tl-head">
<div class="st-tl-head-ruler"><button class="ui-icon-btn" type="button" data-tl="fit" title="Fit the whole clip (\\)" aria-label="Fit the whole clip">${icon('fold')}</button><span class="st-note st-tl-range"></span></div>
<div class="st-tl-label">${icon('image')}<span>Picture</span></div>
<div class="st-tl-label">${icon('depth')}<span>Depth</span></div>
</div>
<div class="st-tl-body"><canvas class="st-tl-canvas" title="Click or drag to move the playhead. Drag the orange ends on the ruler to set the range that plays, runs and exports. Wheel to scroll, Ctrl or Cmd and wheel to zoom"></canvas></div>
</div>`;

interface Progress { first: number; done: number; last: number }
let progress: Progress | null = null;
let redraw: () => void = () => undefined;

export function setRunProgress(p: Progress | null): void { progress = p; redraw(); }

onVideoMounted(({ timeline }) => {
  timeline.appendChild(el(VIEW));
  const body = q(timeline, '.st-tl-body');
  const canvas = q<HTMLCanvasElement>(timeline, '.st-tl-canvas');
  const rangeNote = q(timeline, '.st-tl-range');
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  let dpr = window.devicePixelRatio || 1;
  let W = 0;
  let H = 0;
  let start = 0;
  let pps = 0;
  let fitted = true;
  let queued = false;

  const css = (name: string, fallback: string): string => getComputedStyle(timeline).getPropertyValue(name).trim() || fallback;
  const count = (): number => lastFrame() + 1;
  const xOf = (f: number): number => (f - start) * pps;
  const frameAt = (x: number): number => Math.max(0, Math.min(lastFrame(), Math.floor(x / pps + start)));

  const fit = (): void => { start = 0; pps = W / Math.max(1, count()); fitted = true; };
  const clampView = (): void => {
    const minPps = W / Math.max(1, count());
    pps = Math.max(minPps, Math.min(48, pps));
    start = Math.max(0, Math.min(count() - W / pps, start));
    fitted = pps <= minPps + 1e-6;
  };

  const tiles = (y: number, depth: boolean): void => {
    const item = video.item;
    if (!item) return;
    const tw = Math.max(24, Math.round(TRACK_H * (item.width / item.height)));
    const r = shownVideoResult();
    for (let x = 0; x < W; x += tw) {
      const n = frameAt(x + tw / 2);
      if (depth && !hasDepth(n, r)) continue;
      const key = depth && r ? depthKey(item.id, r.id, n) : pictureKey(item.id, n);
      const bmp = frames.peek(key);
      if (bmp) g.drawImage(bmp, x, y, Math.min(tw, W - x), TRACK_H);
      else void (depth ? wantDepth(n) : wantPicture(n));
    }
  };

  const draw = (): void => {
    queued = false;
    if (!W || !H) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = css('--bg-secondary', '#17151b');
    g.fillRect(0, 0, W, H);
    const item = video.item;
    if (!item || !pps) return;
    const accent = css('--accent-color', '#f97316');
    const muted = css('--text-muted', '#717072');
    const line = css('--line-1', '#2a2930');
    const tY = RULER_H + GAP;
    const dY = tY + TRACK_H + GAP;
    g.fillStyle = css('--bg-tertiary', '#121114');
    g.fillRect(0, tY, W, TRACK_H);
    g.fillRect(0, dY, W, TRACK_H);
    tiles(tY, false);
    const r = shownVideoResult();
    if (r) {
      const a = Math.max(0, xOf(r.first ?? 0));
      const b = Math.min(W, xOf((r.last ?? -1) + 1));
      g.save();
      g.beginPath();
      g.rect(a, dY, Math.max(0, b - a), TRACK_H);
      g.clip();
      tiles(dY, true);
      g.restore();
      g.strokeStyle = accent;
      g.lineWidth = 1;
      if (b > a) g.strokeRect(a + 0.5, dY + 0.5, b - a - 1, TRACK_H - 1);
    }
    g.fillStyle = muted;
    g.font = `11px ${css('--font-ui', 'system-ui')}`;
    g.textBaseline = 'middle';
    if (!r) g.fillText('No depth yet: set a range and run depth from the side panel', 10, dY + TRACK_H / 2);
    if (progress) {
      const a = xOf(progress.first);
      const b = xOf(progress.first + progress.done);
      const c = xOf(progress.last + 1);
      g.fillStyle = css('--accent-soft', 'rgba(249,115,22,0.18)');
      g.fillRect(a, dY, Math.max(0, c - a), TRACK_H);
      g.fillStyle = accent;
      g.fillRect(a, dY + TRACK_H - 4, Math.max(0, b - a), 4);
    }
    const shade = css('--bg-scrim', 'rgba(0,0,0,0.5)');
    g.fillStyle = shade;
    const inX = xOf(video.inPoint);
    const outX = xOf(video.outPoint + 1);
    if (inX > 0) g.fillRect(0, tY, inX, TRACK_H * 2 + GAP);
    if (outX < W) g.fillRect(outX, tY, W - outX, TRACK_H * 2 + GAP);

    g.fillStyle = css('--bg-secondary', '#17151b');
    g.fillRect(0, 0, W, RULER_H);
    g.fillStyle = css('--accent-soft', 'rgba(249,115,22,0.22)');
    g.fillRect(inX, RULER_H - 9, outX - inX, 6);
    g.fillStyle = accent;
    g.fillRect(inX - 1, RULER_H - 11, 3, 10);
    g.fillRect(outX - 2, RULER_H - 11, 3, 10);
    const okColour = css('--ok', '#3fbf5f');
    g.fillStyle = okColour;
    const fw = Math.max(1, pps);
    for (const key of frames.keys()) {
      if (!key.startsWith(`p:${item.id}:`)) continue;
      const n = Number(key.slice(key.lastIndexOf(':') + 1));
      const x = xOf(n);
      if (x >= -fw && x <= W) g.fillRect(x, RULER_H - 3, fw, 3);
    }
    const rate = fps();
    const minPx = 72;
    const steps = [1, 2, 5, 10, rate / 2, rate, 2 * rate, 5 * rate, 10 * rate, 15 * rate, 30 * rate, 60 * rate, 120 * rate, 300 * rate];
    const step = Math.max(1, Math.round(steps.find((s) => s * pps >= minPx) ?? 600 * rate));
    g.strokeStyle = line;
    g.fillStyle = muted;
    g.textBaseline = 'top';
    g.beginPath();
    for (let f = Math.floor(start / step) * step; f <= start + W / pps + step; f += step) {
      const x = Math.round(xOf(f)) + 0.5;
      if (x < 0) continue;
      g.moveTo(x, RULER_H - 12);
      g.lineTo(x, RULER_H);
      g.fillText(step < rate ? `${f}` : timecode(f, rate).replace(/^0:/, ''), x + 3, 4);
      const sub = step / 5;
      if (sub * pps >= 4) for (let i = 1; i < 5; i++) { const sx = Math.round(xOf(f + i * sub)) + 0.5; g.moveTo(sx, RULER_H - 5); g.lineTo(sx, RULER_H); }
    }
    g.stroke();
    const cx = xOf(video.frame) + Math.max(0, pps / 2);
    g.fillStyle = accent;
    g.fillRect(Math.round(cx) - 0.5, RULER_H - 2, 1, H - RULER_H + 2);
    g.beginPath();
    g.moveTo(cx - 6, RULER_H - 12);
    g.lineTo(cx + 6, RULER_H - 12);
    g.lineTo(cx + 6, RULER_H - 5);
    g.lineTo(cx, RULER_H);
    g.lineTo(cx - 6, RULER_H - 5);
    g.fill();
    setText(rangeNote, `${video.inPoint} to ${video.outPoint}`);
  };

  redraw = (): void => { if (!queued) { queued = true; requestAnimationFrame(draw); } };

  const size = (): void => {
    dpr = window.devicePixelRatio || 1;
    const w = body.clientWidth;
    const h = body.clientHeight;
    if (w === W && h === H && canvas.width === Math.round(w * dpr)) return;
    W = w;
    H = h;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    if (fitted) fit(); else clampView();
    draw();
  };
  new ResizeObserver(size).observe(body);

  type Drag = { kind: 'scrub' | 'in' | 'out' } | null;
  let drag: Drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (!video.item) return;
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    const near = (px: number): boolean => Math.abs(x - px) <= 6;
    if (y <= RULER_H && near(xOf(video.inPoint))) drag = { kind: 'in' };
    else if (y <= RULER_H && near(xOf(video.outPoint + 1))) drag = { kind: 'out' };
    else { drag = { kind: 'scrub' }; setVideo({ playing: false, frame: frameAt(x) }); }
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (!drag) {
      const onEnd = y <= RULER_H && (Math.abs(x - xOf(video.inPoint)) <= 6 || Math.abs(x - xOf(video.outPoint + 1)) <= 6);
      canvas.style.cursor = onEnd ? 'ew-resize' : '';
      return;
    }
    const f = frameAt(x);
    if (drag.kind === 'scrub') setVideo({ frame: f });
    else if (drag.kind === 'in') setVideo({ inPoint: Math.min(f, video.outPoint) });
    else setVideo({ outPoint: Math.max(Math.max(0, Math.round(x / pps + start) - 1), video.inPoint) });
  });
  canvas.addEventListener('pointerup', () => { drag = null; });
  canvas.addEventListener('wheel', (e) => {
    if (!video.item) return;
    e.preventDefault();
    const r = canvas.getBoundingClientRect();
    if (e.ctrlKey || e.metaKey) {
      const at = (e.clientX - r.left) / pps + start;
      pps *= Math.exp(-e.deltaY * 0.0015);
      clampView();
      start = at - (e.clientX - r.left) / pps;
      clampView();
    } else {
      start += (e.deltaX || e.deltaY) / pps;
      clampView();
    }
    redraw();
  }, { passive: false });
  timeline.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('[data-tl="fit"]')) { fit(); redraw(); }
  });
  window.addEventListener('keydown', (e) => {
    if (e.key !== '\\' || !video.item || !timeline.offsetParent) return;
    const t = e.target as HTMLElement;
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) return;
    fit();
    redraw();
  });

  onVideo((_s, changed) => {
    if (changed.has('item')) { fit(); setRunProgress(null); }
    if (changed.has('frame') && video.playing && W && pps) {
      const x = xOf(video.frame);
      if (x > W - 24 || x < 0) { start = Math.max(0, video.frame - 4); clampView(); }
    }
    redraw();
  });
  frames.onLoaded(() => redraw());
  size();
});
