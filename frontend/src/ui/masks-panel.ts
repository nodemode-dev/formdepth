import { onShellMounted } from '../app';
import { depthApi, type MaskRecord } from '../io/depth-api';
import { commands } from './commands';
import { el, patchList, q, setAttr, setClass, setDisabled, setHidden, setText } from './dom';
import { icon } from './icons';
import { greyOf, maskFit, maskView, onMasks, selectMask, selectedMask, setMaskFit, setMaskView, tinted, type MaskView } from './mask-state';
import { currentModule, onModule } from './modules';
import { noticeError } from './notice';
import { arrange, Panel } from './panel';
import { projectStore } from './project-store';
import { Slider } from './slider';
import type { MaskMarks, StageTool } from './viewer';
import { onResult, onSelect, selectedItem, viewer } from './workspace';

type Tool = 'off' | 'click' | 'box';

const VIEW = `<div class="st-stack">
<div class="st-row"><div class="st-seg st-mask-tool" role="group" aria-label="Mask tool"><button type="button" data-tool="off" aria-pressed="true">Off</button><button type="button" data-tool="click" aria-pressed="false">Click</button><button type="button" data-tool="box" aria-pressed="false">Box</button></div><span class="st-grow"></span><span class="st-note st-mask-score"></span></div>
<p class="st-note st-mask-help">Pick Click, then click what to keep; Shift-click what to leave out. Box: drag round it. Esc clears.</p>
<div class="st-row"><button class="ui-btn ui-btn-sm ui-btn-primary st-mask-keep" type="button">${icon('add')}<span>Keep as mask</span></button><button class="ui-btn ui-btn-sm st-mask-replace" type="button">${icon('reset')}<span>Replace</span></button><button class="ui-btn ui-btn-sm st-mask-clear" type="button">${icon('clear')}<span>Clear</span></button></div>
<div class="st-masks" role="listbox" aria-label="Masks of this picture"></div>
<p class="st-note st-masks-empty">No masks yet.</p>
<div class="st-mask-shape"></div>
<label class="st-check"><input type="checkbox" class="st-mask-invert"><span>Invert</span></label>
<p class="st-label">Show depth</p>
<div class="st-seg st-mask-view" role="group" aria-label="Show depth"><button type="button" data-view="whole" aria-pressed="true">Whole</button><button type="button" data-view="subject" aria-pressed="false">Subject</button><button type="button" data-view="background" aria-pressed="false">Background</button></div>
<label class="st-check"><input type="checkbox" class="st-mask-fit"><span>Fit the depth range to the mask when writing</span></label>
</div>`;

const ROW = `<div class="st-mask-row" role="option" aria-selected="false"><span class="st-mask-dot"></span><input class="st-mask-name" type="text" spellcheck="false" aria-label="Mask name"><span class="st-note st-mask-area"></span><button class="ui-icon-btn st-mask-del" type="button" title="Remove this mask" aria-label="Remove this mask">${icon('delete')}</button></div>`;

onShellMounted(({ hosts }) => {
  const column = hosts.main.querySelector<HTMLElement>('.ui-ws-side');
  const view = viewer();
  if (!column || !view) return;
  const panel = new Panel('depth-masks', 'Masks');
  panel.body.appendChild(el(VIEW));
  const adjust = column.querySelector('[data-panel="depth-adjust"]');
  if (adjust) adjust.after(panel.root); else column.prepend(panel.root);
  arrange(column);

  const toolSeg = q(panel.body, '.st-mask-tool');
  const score = q(panel.body, '.st-mask-score');
  const keep = q<HTMLButtonElement>(panel.body, '.st-mask-keep');
  const replace = q<HTMLButtonElement>(panel.body, '.st-mask-replace');
  const clear = q<HTMLButtonElement>(panel.body, '.st-mask-clear');
  const list = q(panel.body, '.st-masks');
  const empty = q(panel.body, '.st-masks-empty');
  const invert = q<HTMLInputElement>(panel.body, '.st-mask-invert');
  const viewSeg = q(panel.body, '.st-mask-view');
  const fit = q<HTMLInputElement>(panel.body, '.st-mask-fit');
  let tool: Tool = 'off';
  let marks: MaskMarks = { points: [], box: null };
  let preview: ImageBitmap | null = null;
  let asking = 0;
  let busy = false;
  let dragFrom: [number, number] | null = null;
  let shownMask = '';
  let cutSize = '';

  const record = (): MaskRecord | undefined => projectStore.masks(selectedItem()).find((m) => m.id === selectedMask(selectedItem()));

  const shapeSlider = (id: 'grow' | 'feather', label: string, min: number, max: number, title: string): Slider => new Slider({ id, label, min, max, default: 0, step: 1, decimals: 0, title }, {
    input: (_id, value, phase) => { if (phase === 'end') shape({ [id]: value }); },
  });
  const grow = shapeSlider('grow', 'Grow', -64, 64, 'Grow or shrink the mask by this many pixels');
  const feather = shapeSlider('feather', 'Feather', 0, 64, 'Soften the edge over this many pixels');
  q(panel.body, '.st-mask-shape').append(grow.root, feather.root);

  const shape = (change: Record<string, unknown>): void => {
    const m = record();
    if (!m) return;
    void depthApi.maskShape({ item: selectedItem(), mask: m.id, ...change }).then(() => { shownMask = ''; void showSaved(); }).catch(noticeError);
  };

  const paint = (): void => {
    const item = selectedItem();
    const masks = projectStore.masks(item);
    const chosen = selectedMask(item);
    patchList(list, masks, {
      key: (m) => m.id,
      create: () => el(ROW),
      update: (node, m) => {
        const name = q<HTMLInputElement>(node, '.st-mask-name');
        if (document.activeElement !== name && name.value !== m.name) name.value = m.name;
        setText(q(node, '.st-mask-area'), `${Math.round(m.area * 100)}%`);
        setAttr(node, 'title', `${m.model} · score ${m.score.toFixed(2)}${m.invert ? ' · inverted' : ''}`);
        setClass(node, 'is-selected', m.id === chosen);
        setAttr(node, 'aria-selected', String(m.id === chosen));
      },
    });
    setHidden(empty, masks.length > 0);
    const m = record();
    grow.set(m?.grow ?? 0);
    feather.set(m?.feather ?? 0);
    grow.setDisabled(!m);
    feather.setDisabled(!m);
    invert.checked = !!m?.invert;
    setDisabled(invert, !m);
    const has = marks.points.length > 0 || !!marks.box;
    setDisabled(keep, !has || busy || !item);
    setDisabled(replace, !has || busy || !m);
    setDisabled(clear, !has);
    for (const b of Array.from(toolSeg.querySelectorAll<HTMLButtonElement>('[data-tool]'))) setAttr(b, 'aria-pressed', String(b.dataset.tool === tool));
    for (const b of Array.from(viewSeg.querySelectorAll<HTMLButtonElement>('[data-view]'))) setAttr(b, 'aria-pressed', String(b.dataset.view === maskView()));
    fit.checked = maskFit();
  };

  const showSaved = async (): Promise<void> => {
    const item = selectedItem();
    const m = record();
    if (marks.points.length || marks.box) return;
    const key = m ? `${item}:${m.id}:${m.at}:${m.grow}:${m.feather}:${m.invert}:${maskView()}` : '';
    if (key === shownMask) return;
    shownMask = key;
    if (!m) { view.setOverlay(null); view.setCut(null); return; }
    const blob = await depthApi.maskFile(item, m.id, 'alpha').catch(() => null);
    if (!blob || shownMask !== key) return;
    const v = maskView();
    if (v === 'whole') {
      view.setCut(null);
      view.setOverlay(tool === 'off' ? null : await tinted(blob, 0.35));
    } else {
      const { w, h } = view.greySize;
      view.setOverlay(null);
      cutSize = `${w}x${h}`;
      if (w && h) view.setCut({ ...(await greyOf(blob, w, h)), keep: v });
    }
  };

  const ask = async (): Promise<void> => {
    const item = selectedItem();
    if (!item || (!marks.points.length && !marks.box)) { preview?.close(); preview = null; view.setOverlay(null, marks); return; }
    const ticket = ++asking;
    try {
      const got = await depthApi.maskPreview(item, { points: marks.points, box: marks.box, frame: -1 });
      if (ticket !== asking) return;
      const bmp = await tinted(got.blob);
      if (ticket !== asking) { bmp.close(); return; }
      preview = bmp;
      view.setOverlay(bmp, marks);
      setText(score, `score ${got.score.toFixed(2)} · ${Math.round(got.seconds * 1000)} ms`);
    } catch (err) {
      if (ticket === asking) noticeError(err);
    }
  };

  const reset = (): void => {
    marks = { points: [], box: null };
    preview = null;
    asking++;
    setText(score, '');
    view.setOverlay(null, marks);
    shownMask = '';
    void showSaved();
    paint();
  };

  const stageTool: StageTool = {
    down: (x, y) => { if (tool === 'box') dragFrom = [x, y]; },
    move: (x, y) => {
      if (tool !== 'box' || !dragFrom) return;
      marks = { ...marks, box: [Math.min(dragFrom[0], x), Math.min(dragFrom[1], y), Math.max(dragFrom[0], x), Math.max(dragFrom[1], y)] };
      view.setMarks(marks);
    },
    up: (x, y, e) => {
      const size = view.pictureSize;
      if (!size) return;
      const inside = (px: number, py: number): boolean => px >= 0 && py >= 0 && px < size.w && py < size.h;
      if (tool === 'box' && dragFrom) {
        const from = dragFrom;
        dragFrom = null;
        if (Math.abs(x - from[0]) < 4 && Math.abs(y - from[1]) < 4) {
          if (inside(x, y)) marks = { ...marks, points: [...marks.points, [Math.round(x), Math.round(y), !(e.shiftKey || e.altKey)]] };
        } else {
          const clamp = (v: number, hi: number): number => Math.round(Math.max(0, Math.min(hi - 1, v)));
          marks = { ...marks, box: [clamp(Math.min(from[0], x), size.w), clamp(Math.min(from[1], y), size.h), clamp(Math.max(from[0], x), size.w), clamp(Math.max(from[1], y), size.h)] };
        }
      } else if (tool === 'click' && inside(x, y)) {
        marks = { ...marks, points: [...marks.points, [Math.round(x), Math.round(y), !(e.shiftKey || e.altKey)]] };
      } else return;
      view.setMarks(marks);
      paint();
      void ask();
    },
  };

  const setTool = (next: Tool): void => {
    tool = next;
    view.setTool(next === 'off' ? null : stageTool);
    if (next !== 'off' && selectedItem()) {
      setText(score, 'Reading the picture');
      void depthApi.maskPrepare(selectedItem()).then((r) => { if (!marks.points.length && !marks.box) setText(score, `ready · ${r.model}`); }).catch((err: unknown) => { setText(score, ''); noticeError(err); });
    }
    shownMask = '';
    void showSaved();
    paint();
  };

  const save = (asNew: boolean): void => {
    const item = selectedItem();
    const m = record();
    if (!item || (!asNew && !m)) return;
    busy = true;
    paint();
    const prompt = { item, points: marks.points, box: marks.box ?? undefined };
    const call = asNew ? depthApi.maskMake(prompt) : depthApi.maskRedo({ ...prompt, mask: m?.id });
    void call.then((made) => { selectMask(item, made.id); reset(); }).catch(noticeError).finally(() => { busy = false; paint(); });
  };

  toolSeg.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest<HTMLElement>('[data-tool]')?.dataset.tool as Tool | undefined;
    if (t) setTool(t);
  });
  keep.addEventListener('click', () => save(true));
  replace.addEventListener('click', () => save(false));
  clear.addEventListener('click', reset);
  invert.addEventListener('change', () => shape({ invert: invert.checked }));
  viewSeg.addEventListener('click', (e) => {
    const v = (e.target as HTMLElement).closest<HTMLElement>('[data-view]')?.dataset.view as MaskView | undefined;
    if (v) setMaskView(v);
  });
  fit.addEventListener('change', () => setMaskFit(fit.checked));
  list.addEventListener('click', (e) => {
    const row = (e.target as HTMLElement).closest<HTMLElement>('.st-mask-row');
    const id = row?.dataset.key;
    if (!id) return;
    if ((e.target as HTMLElement).closest('.st-mask-del')) {
      void depthApi.maskRemove(selectedItem(), id).catch(noticeError);
      return;
    }
    selectMask(selectedItem(), id);
  });
  list.addEventListener('change', (e) => {
    const input = e.target as HTMLInputElement;
    const id = input.closest<HTMLElement>('.st-mask-row')?.dataset.key;
    if (id && input.classList.contains('st-mask-name')) void depthApi.maskShape({ item: selectedItem(), mask: id, name: input.value }).catch(noticeError);
  });
  list.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.target as HTMLElement).classList.contains('st-mask-name')) (e.target as HTMLInputElement).blur(); });
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || currentModule() !== 'depth' || tool === 'off') return;
    if ((e.target as HTMLElement).closest('input, textarea, select')) return;
    reset();
  });

  commands.add({ id: 'mask.tool', title: 'Mask Tool', summary: 'Turn the Depth module\'s click-to-mask tool on or off.', icon: 'image', group: 'Masks', run: () => setTool(tool === 'off' ? 'click' : 'off') });

  onSelect(() => { reset(); if (tool !== 'off') setTool(tool); });
  onResult(() => { shownMask = ''; void showSaved(); });
  onMasks(() => { shownMask = ''; void showSaved(); paint(); });
  view.onChange(() => {
    const { w, h } = view.greySize;
    const size = `${w}x${h}`;
    if (maskView() !== 'whole' && w && size !== cutSize) { cutSize = size; shownMask = ''; void showSaved(); }
  });
  projectStore.onChange(() => { paint(); void showSaved(); });
  onModule((id) => { if (id !== 'depth' && tool !== 'off') setTool('off'); });
  paint();
});
