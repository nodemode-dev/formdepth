import { depthApi, type MaskRecord } from '../io/depth-api';
import { live } from '../io/live';
import { el, patchList, q, setAttr, setDisabled, setHidden, setText } from './dom';
import { icon } from './icons';
import { maskView, onMasks, selectMask, selectedMask, setMaskView, tinted, type MaskView } from './mask-state';
import { onModule } from './modules';
import { noticeError } from './notice';
import { arrange, Panel } from './panel';
import { projectStore } from './project-store';
import type { MaskMarks, StageTool } from './viewer';
import { onVideoMounted } from './video-module';
import { bumpLayer, onVideo, setVideoLayer, setVideoTool, video } from './video-state';

type Tool = 'off' | 'click' | 'box';
const KEEP = 96;

const VIEW = `<div class="st-stack">
<div class="st-row"><div class="st-seg st-vmask-tool" role="group" aria-label="Mask tool"><button type="button" data-tool="off" aria-pressed="true">Off</button><button type="button" data-tool="click" aria-pressed="false">Click</button><button type="button" data-tool="box" aria-pressed="false">Box</button></div><span class="st-grow"></span><span class="st-note st-vmask-score"></span></div>
<p class="st-note">Pause on a frame, then click what to keep (Shift-click to leave out) or drag a box. Follow carries the mask through In to Out.</p>
<div class="st-row"><button class="ui-btn ui-btn-sm ui-btn-primary st-vmask-keep" type="button">${icon('add')}<span>Keep on this frame</span></button><button class="ui-btn ui-btn-sm st-vmask-clear" type="button">${icon('clear')}<span>Clear</span></button></div>
<div class="st-masks st-vmask-list" role="listbox" aria-label="Masks of this video"></div>
<p class="st-note st-vmask-empty">No masks yet.</p>
<div class="st-row"><button class="ui-btn ui-btn-sm st-vmask-follow" type="button">${icon('play')}<span>Follow In to Out</span></button><button class="ui-btn ui-btn-sm ui-btn-danger st-vmask-stop" type="button">${icon('close')}<span>Stop</span></button></div>
<div class="st-meter" aria-hidden="true"><span class="st-meter-fill st-vmask-meter"></span></div>
<p class="st-note st-vmask-status" aria-live="polite"></p>
<p class="st-label">Write through the mask</p>
<div class="st-seg st-vmask-view" role="group" aria-label="Write through the mask"><button type="button" data-view="whole" aria-pressed="true">Whole</button><button type="button" data-view="subject" aria-pressed="false">Subject</button><button type="button" data-view="background" aria-pressed="false">Background</button></div>
</div>`;

const ROW = `<div class="st-mask-row" role="option" aria-selected="false"><span class="st-mask-dot"></span><input class="st-mask-name" type="text" spellcheck="false" aria-label="Mask name"><span class="st-note st-vmask-span"></span><button class="ui-icon-btn st-mask-del" type="button" title="Remove this mask" aria-label="Remove this mask">${icon('delete')}</button></div>`;

export function covers(m: MaskRecord | undefined, n: number): boolean {
  if (!m) return false;
  return m.track ? n >= m.track.first && n <= m.track.last : m.frame === n;
}

onVideoMounted(({ side }) => {
  const panel = new Panel('video-masks', 'Masks');
  panel.body.appendChild(el(VIEW));
  const run = side.querySelector('[data-panel="video-run"]');
  if (run) run.after(panel.root); else side.appendChild(panel.root);
  arrange(side);

  const toolSeg = q(panel.body, '.st-vmask-tool');
  const score = q(panel.body, '.st-vmask-score');
  const keep = q<HTMLButtonElement>(panel.body, '.st-vmask-keep');
  const clear = q<HTMLButtonElement>(panel.body, '.st-vmask-clear');
  const list = q(panel.body, '.st-vmask-list');
  const empty = q(panel.body, '.st-vmask-empty');
  const follow = q<HTMLButtonElement>(panel.body, '.st-vmask-follow');
  const stop = q<HTMLButtonElement>(panel.body, '.st-vmask-stop');
  const meter = q(panel.body, '.st-vmask-meter');
  const status = q(panel.body, '.st-vmask-status');
  const viewSeg = q(panel.body, '.st-vmask-view');
  let tool: Tool = 'off';
  let marks: MaskMarks = { points: [], box: null };
  let marksFrame = -1;
  let preview: ImageBitmap | null = null;
  let asking = 0;
  let busy = false;
  let following = '';
  let dragFrom: [number, number] | null = null;
  const cache = new Map<string, ImageBitmap>();

  const itemId = (): string => video.item?.id ?? '';
  const masks = (): MaskRecord[] => projectStore.masks(itemId());
  const chosen = (): MaskRecord | undefined => masks().find((m) => m.id === selectedMask(itemId()));

  const span = (m: MaskRecord): string => (m.track ? `${m.track.first} to ${m.track.last}` : `frame ${m.frame}`);

  const paint = (): void => {
    const list_ = masks();
    const sel = selectedMask(itemId());
    patchList(list, list_, {
      key: (m) => m.id,
      create: () => el(ROW),
      update: (node, m) => {
        const name = q<HTMLInputElement>(node, '.st-mask-name');
        if (document.activeElement !== name && name.value !== m.name) name.value = m.name;
        setText(q(node, '.st-vmask-span'), span(m));
        setAttr(node, 'aria-selected', String(m.id === sel));
        node.classList.toggle('is-selected', m.id === sel);
      },
    });
    setHidden(empty, list_.length > 0);
    const has = (marks.points.length > 0 || !!marks.box) && marksFrame === video.frame;
    setDisabled(keep, !has || busy || !video.item);
    setDisabled(clear, !has);
    const m = chosen();
    setDisabled(follow, !m || !!following || m.frame < video.inPoint || m.frame > video.outPoint);
    setAttr(follow, 'title', m && (m.frame < video.inPoint || m.frame > video.outPoint) ? `The range must hold frame ${m.frame}, where ${m.name} was drawn` : 'Follow the selected mask from its frame through In to Out');
    setDisabled(stop, !following);
    for (const b of Array.from(toolSeg.querySelectorAll<HTMLButtonElement>('[data-tool]'))) setAttr(b, 'aria-pressed', String(b.dataset.tool === tool));
    for (const b of Array.from(viewSeg.querySelectorAll<HTMLButtonElement>('[data-view]'))) setAttr(b, 'aria-pressed', String(b.dataset.view === maskView()));
  };

  const saved = async (n: number): Promise<ImageBitmap | null> => {
    const m = chosen();
    if (!m || !covers(m, n)) return null;
    const key = `${itemId()}:${m.id}:${m.at}:${m.track?.seconds ?? 0}:${m.grow}:${m.feather}:${m.invert}:${n}`;
    const known = cache.get(key);
    if (known) return known;
    const blob = await depthApi.maskFrame(itemId(), m.id, n).catch(() => null);
    if (!blob) return null;
    const bmp = await tinted(blob, 0.4);
    cache.set(key, bmp);
    while (cache.size > KEEP) {
      const oldest = cache.keys().next().value as string;
      cache.get(oldest)?.close();
      cache.delete(oldest);
    }
    return bmp;
  };

  setVideoLayer({
    frame: async (n) => (preview && marksFrame === n ? preview : saved(n)),
    marks: () => (marksFrame === video.frame ? marks : { points: [], box: null }),
  });

  const ask = async (): Promise<void> => {
    const item = itemId();
    if (!item || (!marks.points.length && !marks.box)) { preview = null; bumpLayer(); return; }
    const ticket = ++asking;
    const frame = marksFrame;
    try {
      const got = await depthApi.maskPreview(item, { points: marks.points, box: marks.box, frame });
      if (ticket !== asking) return;
      preview = await tinted(got.blob);
      setText(score, `score ${got.score.toFixed(2)} · ${Math.round(got.seconds * 1000)} ms`);
      bumpLayer();
    } catch (err) {
      if (ticket === asking) noticeError(err);
    }
  };

  const reset = (): void => {
    marks = { points: [], box: null };
    preview = null;
    asking++;
    setText(score, '');
    bumpLayer();
    paint();
  };

  const add = (x: number, y: number, keepIt: boolean): void => {
    const item = video.item;
    if (!item || x < 0 || y < 0 || x >= item.width || y >= item.height) return;
    if (marksFrame !== video.frame) { marks = { points: [], box: null }; marksFrame = video.frame; }
    marks = { ...marks, points: [...marks.points, [Math.round(x), Math.round(y), keepIt]] };
  };

  const stageTool: StageTool = {
    down: (x, y) => { if (tool === 'box') dragFrom = [x, y]; },
    move: (x, y) => {
      if (tool !== 'box' || !dragFrom) return;
      if (marksFrame !== video.frame) { marks = { points: [], box: null }; marksFrame = video.frame; }
      marks = { ...marks, box: [Math.min(dragFrom[0], x), Math.min(dragFrom[1], y), Math.max(dragFrom[0], x), Math.max(dragFrom[1], y)] };
      bumpLayer();
    },
    up: (x, y, e) => {
      const item = video.item;
      if (!item) return;
      if (tool === 'box' && dragFrom) {
        const from = dragFrom;
        dragFrom = null;
        if (Math.abs(x - from[0]) < 4 && Math.abs(y - from[1]) < 4) add(x, y, !(e.shiftKey || e.altKey));
        else {
          const cx = (v: number): number => Math.round(Math.max(0, Math.min(item.width - 1, v)));
          const cy = (v: number): number => Math.round(Math.max(0, Math.min(item.height - 1, v)));
          marksFrame = video.frame;
          marks = { ...marks, box: [cx(Math.min(from[0], x)), cy(Math.min(from[1], y)), cx(Math.max(from[0], x)), cy(Math.max(from[1], y))] };
        }
      } else if (tool === 'click') add(x, y, !(e.shiftKey || e.altKey));
      else return;
      paint();
      void ask();
    },
  };

  const prepare = (): void => {
    if (tool === 'off' || !video.item || video.playing) return;
    setText(score, 'Reading the frame');
    const frame = video.frame;
    void depthApi.maskPrepare(video.item.id, frame).then((r) => { if (video.frame === frame && !marks.points.length && !marks.box) setText(score, `ready · ${r.model}`); }).catch(() => setText(score, ''));
  };

  const setTool = (next: Tool): void => {
    tool = next;
    setVideoTool(next === 'off' ? null : stageTool);
    prepare();
    paint();
  };

  toolSeg.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest<HTMLElement>('[data-tool]')?.dataset.tool as Tool | undefined;
    if (t) setTool(t);
  });
  keep.addEventListener('click', () => {
    const item = itemId();
    if (!item) return;
    busy = true;
    paint();
    void depthApi.maskMake({ item, frame: marksFrame, points: marks.points, box: marks.box ?? undefined })
      .then((made) => { selectMask(item, made.id); reset(); })
      .catch(noticeError)
      .finally(() => { busy = false; paint(); });
  });
  clear.addEventListener('click', reset);
  follow.addEventListener('click', () => {
    const m = chosen();
    if (!m || !video.item) return;
    following = m.id;
    meter.style.width = '0%';
    setText(status, 'Starting');
    paint();
    void depthApi.maskTrack({ item: video.item.id, mask: m.id, first: video.inPoint, last: video.outPoint })
      .then((r) => setText(status, r.how === 'sam2.1-memory' ? `Following with ${r.model}'s memory` : `Following by masking each frame again with ${r.model} (install the torch runtime and a SAM 2.1 video model for steadier masks)`))
      .catch((err: unknown) => { following = ''; setText(status, ''); paint(); noticeError(err); });
  });
  stop.addEventListener('click', () => { void depthApi.maskStop().catch(noticeError); });
  viewSeg.addEventListener('click', (e) => {
    const v = (e.target as HTMLElement).closest<HTMLElement>('[data-view]')?.dataset.view as MaskView | undefined;
    if (v) setMaskView(v);
  });
  list.addEventListener('click', (e) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>('.st-mask-row')?.dataset.key;
    if (!id) return;
    if ((e.target as HTMLElement).closest('.st-mask-del')) { void depthApi.maskRemove(itemId(), id).catch(noticeError); return; }
    selectMask(itemId(), id);
  });
  list.addEventListener('change', (e) => {
    const input = e.target as HTMLInputElement;
    const id = input.closest<HTMLElement>('.st-mask-row')?.dataset.key;
    if (id && input.classList.contains('st-mask-name')) void depthApi.maskShape({ item: itemId(), mask: id, name: input.value }).catch(noticeError);
  });

  live.on('mask', (msg) => {
    if (String(msg.item) !== itemId()) return;
    const s = String(msg.status ?? '');
    if (s === 'frame' || s === 'running') {
      following = String(msg.mask);
      const done = Number(msg.frame ?? 0);
      const total = Math.max(1, Number(msg.frames ?? 1));
      meter.style.width = `${Math.round((done / total) * 100)}%`;
      if (s === 'frame') setText(status, `Frame ${done} of ${total}`);
    } else if (s === 'done' || s === 'stopped' || s === 'failed') {
      following = '';
      meter.style.width = s === 'done' ? '100%' : meter.style.width;
      setText(status, s === 'done' ? `Followed in ${Number(msg.seconds ?? 0).toFixed(0)} s` : s === 'stopped' ? 'Stopped' : 'Failed');
      if (s === 'failed') noticeError(new Error(String(msg.error ?? 'The mask could not be followed.')));
      bumpLayer();
    }
    paint();
  });

  onVideo((_s, changed) => {
    if (changed.has('item')) { reset(); for (const b of cache.values()) b.close(); cache.clear(); }
    if (changed.has('frame') && marksFrame !== video.frame && (marks.points.length || marks.box)) { preview = null; asking++; setText(score, ''); }
    if (changed.has('playing') && !video.playing) prepare();
    if (changed.has('item') || changed.has('inPoint') || changed.has('outPoint') || changed.has('frame')) paint();
  });
  onMasks(() => { bumpLayer(); paint(); });
  projectStore.onChange(() => { paint(); bumpLayer(); });
  onModule((id) => { if (id !== 'video' && tool !== 'off') setTool('off'); });
  paint();
});
