import { onShellMounted } from '../app';
import { commands } from './commands';
import { q, setAttr, setDisabled, setHidden, setText, store, stored } from './dom';
import { icon } from './icons';
import { adjustSettings, onAdjust } from './adjust-panel';
import { currentModule, onModule, registerModule, showModule } from './modules';
import { projectStore } from './project-store';
import { parseTimecode, timecode } from './timecode';
import { toneTable } from './tone';
import { GREY, type MaskMarks, type ViewMode } from './viewer';
import {
  depthKey, fps, frames, hasDepth, lastFrame, onVideo, pictureKey, setVideo, shownVideoResult, video, videoLayer, videoResults, videoTool, wantDepth, wantPicture,
} from './video-state';
import { onSelect, selectedItem, viewer } from './workspace';

const MODE_KEY = 'formdepth.videoMode';
const LOOP_KEY = 'formdepth.videoLoop';
const AHEAD = 24;

const VIEW = `<div class="st-vid">
<div class="st-vid-stage"><canvas class="st-vid-canvas"></canvas><span class="st-vid-note" hidden></span>
<div class="st-vid-empty">${icon('video')}<span class="ui-ws-empty-title">No video chosen</span><span class="ui-ws-empty-text">Drop a video on the window, or choose one in the Library. Its frames play here beside their depth.</span></div></div>
<div class="st-vid-transport">
<div class="st-seg st-vid-modes" role="group" aria-label="Show"><button type="button" data-mode="picture" aria-pressed="false">Picture</button><button type="button" data-mode="depth" aria-pressed="false">Depth</button><button type="button" data-mode="wipe" aria-pressed="false">Wipe</button><button type="button" data-mode="side" aria-pressed="false">Side</button></div>
<span class="st-grow"></span>
<button class="ui-icon-btn" type="button" data-go="start" title="First frame of the range (Home)" aria-label="First frame of the range">${icon('toStart')}</button>
<button class="ui-icon-btn" type="button" data-go="back" title="Previous frame (Left; Shift for ten)" aria-label="Previous frame">${icon('stepBack')}</button>
<button class="ui-icon-btn st-vid-play" type="button" data-go="play" title="Play or pause (Space)" aria-label="Play">${icon('play')}${icon('pause')}</button>
<button class="ui-icon-btn" type="button" data-go="forward" title="Next frame (Right; Shift for ten)" aria-label="Next frame">${icon('stepForward')}</button>
<button class="ui-icon-btn" type="button" data-go="end" title="Last frame of the range (End)" aria-label="Last frame of the range">${icon('toEnd')}</button>
<button class="ui-icon-btn st-vid-loop" type="button" data-go="loop" title="Loop the range" aria-label="Loop the range" aria-pressed="true">${icon('loop')}</button>
<input class="st-vid-tc" type="text" spellcheck="false" autocomplete="off" value="0:00:00:00" title="The current time as hours:minutes:seconds:frames. Type a time, a frame number or seconds (2.5s) and press Enter" aria-label="Current time">
<span class="st-note st-vid-count"></span>
<span class="st-grow"></span>
<select class="ui-input st-vid-result" aria-label="Depth result"></select>
</div>
<div class="st-vid-timeline"></div>
<aside class="st-vid-side st-column" data-column="video-right"></aside>
</div>`;

const mounted: Array<(hosts: { timeline: HTMLElement; side: HTMLElement; stage: HTMLElement }) => void> = [];
let hostsReady: { timeline: HTMLElement; side: HTMLElement; stage: HTMLElement } | null = null;

export function onVideoMounted(fn: (hosts: { timeline: HTMLElement; side: HTMLElement; stage: HTMLElement }) => void): void {
  if (hostsReady) fn(hostsReady); else mounted.push(fn);
}

function fit(w: number, h: number, boxW: number, boxH: number): { x: number; y: number; w: number; h: number } {
  const s = Math.min(boxW / w, boxH / h);
  return { x: (boxW - w * s) / 2, y: (boxH - h * s) / 2, w: w * s, h: h * s };
}

onShellMounted(() => {
  const root = registerModule({ id: 'video', title: 'Video', icon: 'video', summary: 'Play a video beside its depth, run depth over a range of frames, export the sequence and send it to FormVFX.' });
  root.innerHTML = VIEW;
  const stage = q(root, '.st-vid-stage');
  const canvas = q<HTMLCanvasElement>(root, '.st-vid-canvas');
  const note = q(root, '.st-vid-note');
  const empty = q(root, '.st-vid-empty');
  const modes = q(root, '.st-vid-modes');
  const play = q<HTMLButtonElement>(root, '.st-vid-play');
  const loop = q<HTMLButtonElement>(root, '.st-vid-loop');
  const tc = q<HTMLInputElement>(root, '.st-vid-tc');
  const count = q(root, '.st-vid-count');
  const resultSel = q<HTMLSelectElement>(root, '.st-vid-result');
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  const work = document.createElement('canvas');
  const wg = work.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
  let lut = new Uint8ClampedArray(256 * 3);
  let lutRamp: Uint8ClampedArray | null = null;
  let lutTone = '';
  let lutVersion = 0;
  let coloured: { key: string; sig: string; bmp: ImageBitmap } | null = null;
  let drawn = '';
  let dpr = window.devicePixelRatio || 1;

  const savedMode = stored(MODE_KEY) as ViewMode | null;
  setVideo({ mode: savedMode ?? 'side', loop: stored(LOOP_KEY) !== '0' });

  const makeLut = (): string => {
    const ramp = viewer()?.currentRamp ?? GREY;
    const s = adjustSettings();
    const sig = JSON.stringify(s);
    if (ramp !== lutRamp || sig !== lutTone) {
      const tone = toneTable(s);
      lut = new Uint8ClampedArray(256 * 3);
      for (let i = 0; i < 256; i++) { const v = tone[i] * 3; lut[i * 3] = ramp[v]; lut[i * 3 + 1] = ramp[v + 1]; lut[i * 3 + 2] = ramp[v + 2]; }
      lutRamp = ramp;
      lutTone = sig;
      lutVersion++;
    }
    return String(lutVersion);
  };

  const colour = async (key: string, bmp: ImageBitmap): Promise<ImageBitmap> => {
    const sig = makeLut();
    if (coloured && coloured.key === key && coloured.sig === sig) return coloured.bmp;
    if (work.width !== bmp.width || work.height !== bmp.height) { work.width = bmp.width; work.height = bmp.height; }
    wg.drawImage(bmp, 0, 0);
    const img = wg.getImageData(0, 0, bmp.width, bmp.height);
    const px = img.data;
    for (let i = 0; i < px.length; i += 4) { const v = px[i] * 3; px[i] = lut[v]; px[i + 1] = lut[v + 1]; px[i + 2] = lut[v + 2]; }
    const out = await createImageBitmap(img);
    if (coloured && coloured.bmp !== out) coloured.bmp.close();
    coloured = { key, sig, bmp: out };
    return out;
  };

  const needsDepth = (m: ViewMode): boolean => m !== 'picture';
  const needsPicture = (m: ViewMode): boolean => m !== 'depth';

  const ready = (n: number): boolean => {
    const item = video.item;
    if (!item) return false;
    const r = shownVideoResult();
    const p = !needsPicture(video.mode) || frames.has(pictureKey(item.id, n));
    const d = !needsDepth(video.mode) || !hasDepth(n, r) || (r ? frames.has(depthKey(item.id, r.id, n)) : true);
    return p && d;
  };

  const areas = (iw: number, ih: number): Array<{ x: number; y: number; w: number; h: number }> => {
    const W = canvas.width;
    const H = canvas.height;
    if (video.mode !== 'side') return [fit(iw, ih, W, H)];
    const gap = Math.round(8 * dpr);
    const half = (W - gap) / 2;
    const a = fit(iw, ih, half, H);
    return [a, { ...a, x: a.x + half + gap }];
  };

  const drawLayer = (over: ImageBitmap | null, marks: MaskMarks, iw: number, ih: number): void => {
    const accent = getComputedStyle(stage).getPropertyValue('--accent-color').trim() || '#f97316';
    const off = getComputedStyle(stage).getPropertyValue('--danger').trim() || '#e5484d';
    for (const a of areas(iw, ih)) {
      if (over) g.drawImage(over, a.x, a.y, a.w, a.h);
      const s = a.w / iw;
      if (marks.box) {
        g.strokeStyle = accent;
        g.lineWidth = 1.5 * dpr;
        g.setLineDash([5 * dpr, 4 * dpr]);
        g.strokeRect(a.x + marks.box[0] * s, a.y + marks.box[1] * s, (marks.box[2] - marks.box[0]) * s, (marks.box[3] - marks.box[1]) * s);
        g.setLineDash([]);
      }
      for (const [x, y, keep] of marks.points) {
        g.beginPath();
        g.arc(a.x + x * s, a.y + y * s, 5 * dpr, 0, Math.PI * 2);
        g.fillStyle = keep ? accent : off;
        g.fill();
        g.lineWidth = 1.5 * dpr;
        g.strokeStyle = '#fff';
        g.stroke();
      }
    }
  };

  const toImage = (e: PointerEvent): [number, number] | null => {
    const item = video.item;
    if (!item) return null;
    const r = canvas.getBoundingClientRect();
    const px = (e.clientX - r.left) * dpr;
    const py = (e.clientY - r.top) * dpr;
    const all = areas(item.width, item.height);
    const a = all.find((b) => px >= b.x && px <= b.x + b.w) ?? all[0];
    return [((px - a.x) / a.w) * item.width, ((py - a.y) / a.h) * item.height];
  };

  let painting = 0;
  const paint = async (): Promise<void> => {
    const item = video.item;
    setHidden(empty, !!item);
    if (!item) { g.clearRect(0, 0, canvas.width, canvas.height); drawn = ''; return; }
    const n = video.frame;
    const ticket = ++painting;
    const r = shownVideoResult();
    const depthHere = hasDepth(n, r);
    const [pic, dep] = await Promise.all([
      needsPicture(video.mode) || !depthHere ? wantPicture(n, true) : Promise.resolve(null),
      needsDepth(video.mode) && depthHere ? wantDepth(n, true) : Promise.resolve(null),
    ]);
    if (ticket !== painting) return;
    const depthImg = dep && r ? await colour(depthKey(item.id, r.id, n), dep) : null;
    const layer = videoLayer();
    const over = layer ? await layer.frame(n).catch(() => null) : null;
    if (ticket !== painting) return;
    const W = canvas.width;
    const H = canvas.height;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, H);
    g.imageSmoothingQuality = 'high';
    const mode = video.mode;
    const iw = item.width;
    const ih = item.height;
    if (mode === 'side') {
      const gap = Math.round(8 * dpr);
      const half = (W - gap) / 2;
      const a = fit(iw, ih, half, H);
      if (pic) g.drawImage(pic, a.x, a.y, a.w, a.h);
      if (depthImg) g.drawImage(depthImg, half + gap + a.x, a.y, a.w, a.h);
    } else {
      const a = fit(iw, ih, W, H);
      const under = mode === 'depth' ? (depthImg ?? pic) : pic;
      if (under) g.drawImage(under, a.x, a.y, a.w, a.h);
      if (mode === 'wipe' && depthImg) {
        const cut = a.x + a.w * video.wipe;
        g.save();
        g.beginPath();
        g.rect(cut, a.y, a.x + a.w - cut, a.h);
        g.clip();
        g.drawImage(depthImg, a.x, a.y, a.w, a.h);
        g.restore();
        g.fillStyle = getComputedStyle(stage).getPropertyValue('--accent-color') || '#f97316';
        g.fillRect(Math.round(cut) - dpr, a.y, 2 * dpr, a.h);
      }
    }
    if (layer) drawLayer(over, layer.marks(), iw, ih);
    drawn = `${item.id}:${n}`;
    const missing = needsDepth(mode) && !depthHere;
    setText(note, !r ? 'No depth yet: run depth over a range in the Depth run section' : 'No depth for this frame: it is outside the range that was run');
    setHidden(note, !missing);
  };

  const fitCanvas = (): void => {
    dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.round(stage.clientWidth * dpr));
    const h = Math.max(1, Math.round(stage.clientHeight * dpr));
    if (canvas.width === w && canvas.height === h) return;
    canvas.width = w;
    canvas.height = h;
    drawn = '';
    void paint();
  };
  new ResizeObserver(fitCanvas).observe(stage);

  const prefetch = (from: number): void => {
    const end = Math.min(video.outPoint, from + AHEAD);
    for (let i = from + 1; i <= end; i++) {
      if (needsPicture(video.mode) || !hasDepth(i)) void wantPicture(i);
      if (needsDepth(video.mode)) void wantDepth(i);
    }
    const item = video.item;
    if (item) frames.drop((key) => { const n = Number(key.slice(key.lastIndexOf(':') + 1)); return n >= from && n <= end + AHEAD; });
  };

  let nextAt = 0;
  const tick = (now: number): void => {
    if (!video.playing) return;
    if (now >= nextAt) {
      let n = video.frame + 1;
      if (n > video.outPoint) n = video.loop ? video.inPoint : -1;
      if (n < 0) { setVideo({ playing: false }); return; }
      if (ready(n)) {
        setVideo({ frame: n });
        nextAt = now - nextAt > 250 ? now + 1000 / fps() : nextAt + 1000 / fps();
      }
      prefetch(video.frame);
    }
    requestAnimationFrame(tick);
  };

  const paintTransport = (): void => {
    const item = video.item;
    tc.value = document.activeElement === tc ? tc.value : timecode(video.frame, fps());
    setText(count, item ? `${video.frame} / ${lastFrame()}` : '');
    setAttr(play, 'aria-pressed', String(video.playing));
    setAttr(play, 'aria-label', video.playing ? 'Pause' : 'Play');
    setAttr(loop, 'aria-pressed', String(video.loop));
    for (const b of Array.from(modes.querySelectorAll<HTMLButtonElement>('[data-mode]'))) setAttr(b, 'aria-pressed', String(b.dataset.mode === video.mode));
    for (const b of Array.from(root.querySelectorAll<HTMLButtonElement>('.st-vid-transport .ui-icon-btn'))) setDisabled(b, !item);
    setDisabled(tc, !item);
  };

  let awaitedResult = '';
  const paintResults = (): void => {
    const list = videoResults();
    const key = list.map((r) => `${r.id}:${r.first}-${r.last}`).join(',');
    if (resultSel.dataset.key !== key) {
      resultSel.dataset.key = key;
      resultSel.replaceChildren(...list.map((r) => { const o = document.createElement('option'); o.value = r.id; o.textContent = `${r.model} · frames ${r.first} to ${r.last}`; return o; }));
    }
    if (awaitedResult && list.some((r) => r.id === awaitedResult)) { setVideo({ result: awaitedResult }); awaitedResult = ''; }
    if (!list.some((r) => r.id === video.result)) {
      if (video.result) awaitedResult = video.result;
      setVideo({ result: list[list.length - 1]?.id ?? '' });
    }
    const r = shownVideoResult();
    const stamp = r ? `${r.id}:${r.first}-${r.last}:${r.at}` : '';
    if (stamp !== video.stamp) {
      if (video.item && video.stamp) frames.forget(`d:${video.item.id}:${video.stamp.slice(0, video.stamp.indexOf(':'))}:`);
      coloured = null;
      setVideo({ stamp });
    }
    resultSel.value = video.result;
    setHidden(resultSel, list.length === 0);
  };

  const adopt = (id: string): void => {
    const item = projectStore.item(id);
    if (!item || item.kind !== 'video') return;
    if (video.item?.id === item.id) { setVideo({ item }); return; }
    frames.drop(() => false);
    setVideo({ item, frame: 0, inPoint: 0, outPoint: Math.max(0, (item.frames ?? 1) - 1), playing: false, result: '' });
    paintResults();
  };

  const go = (n: number): void => { if (video.item) setVideo({ frame: Math.max(0, Math.min(lastFrame(), n)) }); };
  const toggle = (): void => {
    if (!video.item) return;
    if (!video.playing && video.frame >= video.outPoint) setVideo({ frame: video.inPoint });
    setVideo({ playing: !video.playing });
  };

  onVideo((_s, changed) => {
    if (changed.has('playing') && video.playing) { nextAt = performance.now() + 1000 / fps(); requestAnimationFrame(tick); }
    if (changed.has('mode')) store(MODE_KEY, video.mode);
    if (changed.has('loop')) store(LOOP_KEY, video.loop ? '1' : '0');
    if (changed.has('item') || changed.has('result')) paintResults();
    paintTransport();
    if (changed.has('frame') || changed.has('mode') || changed.has('result') || changed.has('item') || changed.has('wipe') || changed.has('stamp') || changed.has('layer')) {
      if (!video.playing || drawn !== `${video.item?.id}:${video.frame}`) void paint();
      if (!video.playing) prefetch(video.frame);
    }
  });

  modes.addEventListener('click', (e) => {
    const m = (e.target as HTMLElement).closest<HTMLElement>('[data-mode]')?.dataset.mode as ViewMode | undefined;
    if (m) setVideo({ mode: m });
  });
  root.querySelector('.st-vid-transport')?.addEventListener('click', (e) => {
    const what = (e.target as HTMLElement).closest<HTMLElement>('[data-go]')?.dataset.go;
    if (what === 'start') go(video.inPoint);
    else if (what === 'end') go(video.outPoint);
    else if (what === 'back') go(video.frame - 1);
    else if (what === 'forward') go(video.frame + 1);
    else if (what === 'play') toggle();
    else if (what === 'loop') setVideo({ loop: !video.loop });
  });
  tc.addEventListener('focus', () => tc.select());
  tc.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const n = parseTimecode(tc.value, fps());
      tc.blur();
      if (n !== null) go(n);
      paintTransport();
    } else if (e.key === 'Escape') { tc.blur(); paintTransport(); }
  });
  tc.addEventListener('blur', () => { tc.value = timecode(video.frame, fps()); });
  resultSel.addEventListener('change', () => setVideo({ result: resultSel.value }));

  let wiping = false;
  const wipeAt = (e: PointerEvent): void => {
    const item = video.item;
    if (!item) return;
    const rect = stage.getBoundingClientRect();
    const a = fit(item.width, item.height, rect.width, rect.height);
    setVideo({ wipe: Math.max(0, Math.min(1, (e.clientX - rect.left - a.x) / a.w)) });
  };
  let tooling = false;
  stage.addEventListener('pointerdown', (e) => {
    const tool = videoTool();
    const at = toImage(e);
    if (tool && at && e.button === 0) {
      tooling = true;
      stage.setPointerCapture(e.pointerId);
      if (video.playing) setVideo({ playing: false });
      tool.down(at[0], at[1], e);
      return;
    }
    if (video.mode !== 'wipe') return;
    wiping = true;
    stage.setPointerCapture(e.pointerId);
    wipeAt(e);
  });
  stage.addEventListener('pointermove', (e) => {
    const at = toImage(e);
    if (tooling && at) { videoTool()?.move(at[0], at[1], e); return; }
    if (wiping) wipeAt(e);
  });
  stage.addEventListener('pointerup', (e) => {
    const at = toImage(e);
    if (tooling) { tooling = false; if (at) videoTool()?.up(at[0], at[1], e); return; }
    wiping = false;
  });

  const typing = (t: EventTarget | null): boolean => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName));
  window.addEventListener('keydown', (e) => {
    if (currentModule() !== 'video' || typing(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
    const step = e.shiftKey ? 10 : 1;
    if (e.key === ' ') toggle();
    else if (e.key === 'ArrowLeft') go(video.frame - step);
    else if (e.key === 'ArrowRight') go(video.frame + step);
    else if (e.key === 'Home') go(video.inPoint);
    else if (e.key === 'End') go(video.outPoint);
    else if (e.key === 'i' || e.key === 'I') setVideo({ inPoint: Math.min(video.frame, video.outPoint) });
    else if (e.key === 'o' || e.key === 'O') setVideo({ outPoint: Math.max(video.frame, video.inPoint) });
    else return;
    e.preventDefault();
  });

  commands.add({ id: 'video.play', title: 'Play or Pause Video', summary: 'Play the video module\'s range from the playhead, or pause it.', icon: 'play', group: 'Video', run: toggle });
  commands.add({ id: 'video.mark_in', title: 'Set In Point', summary: 'Start the range at the playhead (I).', icon: 'markIn', group: 'Video', run: () => setVideo({ inPoint: Math.min(video.frame, video.outPoint) }) });
  commands.add({ id: 'video.mark_out', title: 'Set Out Point', summary: 'End the range at the playhead (O).', icon: 'markOut', group: 'Video', run: () => setVideo({ outPoint: Math.max(video.frame, video.inPoint) }) });

  let awaited = '';
  onSelect((id) => {
    const item = projectStore.item(id);
    awaited = item ? '' : id;
    if (item?.kind !== 'video') return;
    adopt(id);
    if (currentModule() === 'depth') showModule('video');
  });
  onModule((id) => { if (id !== 'video' && video.playing) setVideo({ playing: false }); if (id === 'video') fitCanvas(); });
  onAdjust(() => { if (video.mode !== 'picture') void paint(); });
  viewer()?.onChange(() => { if (video.mode !== 'picture') void paint(); });
  projectStore.onChange(() => {
    if (video.item && !projectStore.item(video.item.id)) { setVideo({ item: null, playing: false, result: '' }); void paint(); }
    if (awaited && projectStore.item(awaited)) { const id = awaited; awaited = ''; if (projectStore.item(id)?.kind === 'video') { adopt(id); if (currentModule() === 'depth') showModule('video'); } }
    if (!video.item) adoptAny();
    paintResults();
  });
  const adoptAny = (): void => {
    adopt(selectedItem());
    const first = projectStore.snapshot.items.find((i) => i.kind === 'video');
    if (!video.item && first) adopt(first.id);
  };
  adoptAny();
  paintResults();
  paintTransport();
  void paint();

  hostsReady = { timeline: q(root, '.st-vid-timeline'), side: q(root, '.st-vid-side'), stage };
  for (const fn of mounted.splice(0)) fn(hostsReady);
});
