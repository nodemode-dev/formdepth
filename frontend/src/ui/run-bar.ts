import { onShellMounted } from '../app';
import { depthApi, type ModelEntry } from '../io/depth-api';
import { live } from '../io/live';
import { commands } from './commands';
import { el, q, setAttr, setClass, setDisabled, setHidden, setText, store, stored } from './dom';
import { icon } from './icons';
import { modelStore } from './model-store';
import { noticeError } from './notice';
import { projectStore } from './project-store';
import { selectedItem } from './workspace';

const MODEL_KEY = 'formdepth.runModel';
const FORMATS_KEY = 'formdepth.runFormats';
const SIZE_KEY = 'formdepth.runSize';
const FORMATS: ReadonlyArray<readonly [string, string, string]> = [
  ['png16', '16-bit PNG', '0 to 65535, near white'],
  ['tiff32', 'Float TIFF', '32-bit floats from 0 to 1'],
  ['png8', '8-bit PNG', '0 to 255'],
  ['exr', 'EXR', 'the model\'s own values, metres for metric models'],
  ['colour', 'Colour PNG', 'through the colour map chosen on the right'],
];

const VIEW = `<div class="ui-run">
<label class="ui-run-field"><span class="ui-run-label">Model</span><select class="ui-input ui-run-model" aria-label="Model"></select></label>
<button class="ui-btn ui-btn-sm ui-run-get" type="button" data-cmd="models.open" title="Get models">${icon('depth')}<span>Get models</span></button>
<label class="ui-run-field"><span class="ui-run-label">Size</span><input class="ui-input ui-run-size" type="number" min="140" max="2016" step="14" inputmode="numeric" aria-label="Input size"></label>
<div class="ui-run-files-box"><button class="ui-btn ui-btn-sm ui-run-files" type="button" aria-expanded="false" aria-controls="ui-run-formats" title="Files to write"><span>Files</span><span class="ui-run-files-n"></span>${icon('chevronDown')}</button>
<div class="ui-run-formats" id="ui-run-formats" role="group" aria-label="Files to write">${FORMATS.map(([v, l, t]) => `<label class="ui-run-chip" title="${l}: ${t}"><input type="checkbox" value="${v}"><span>${l}</span></label>`).join('')}</div></div>
<span class="ui-run-gap"></span>
<span class="ui-run-status" aria-live="polite"></span>
<button class="ui-btn ui-btn-sm" type="button" data-run="all" title="Make depth for all pictures">${icon('depth')}<span>All pictures</span></button>
<button class="ui-btn ui-btn-sm ui-btn-primary" type="button" data-run="one" title="Make depth for the selected picture">${icon('depth')}<span>Make depth</span></button>
<button class="ui-btn ui-btn-sm ui-btn-danger" type="button" data-stop title="Stop the run">${icon('close')}<span>Stop</span></button>
</div>`;

onShellMounted(({ hosts }) => {
  const bar = hosts.main.querySelector<HTMLElement>('.ui-ws-bar');
  if (!bar) return;
  bar.appendChild(el(VIEW));
  const select = q<HTMLSelectElement>(bar, '.ui-run-model');
  const get = q<HTMLButtonElement>(bar, '.ui-run-get');
  const size = q<HTMLInputElement>(bar, '.ui-run-size');
  const status = q(bar, '.ui-run-status');
  const one = q<HTMLButtonElement>(bar, '[data-run="one"]');
  const all = q<HTMLButtonElement>(bar, '[data-run="all"]');
  const stop = q<HTMLButtonElement>(bar, '[data-stop]');
  const chips = Array.from(bar.querySelectorAll<HTMLInputElement>('.ui-run-formats input'));
  const filesBox = q(bar, '.ui-run-files-box');
  const files = q<HTMLButtonElement>(bar, '.ui-run-files');
  const filesCount = q(bar, '.ui-run-files-n');
  const kept = (stored(FORMATS_KEY) ?? 'png16,tiff32').split(',');
  for (const c of chips) c.checked = kept.includes(c.value);
  setText(filesCount, String(chips.filter((c) => c.checked).length));
  size.value = stored(SIZE_KEY) ?? '';
  let running = false;

  const usable = (): ModelEntry[] => modelStore.models.filter((m) => m.installed && (m.group === 'free' || m.accepted) && (m.task ?? 'depth') === 'depth' && !m.videoOnly);

  const paintModels = (): void => {
    const list = usable();
    const want = stored(MODEL_KEY) ?? select.value;
    const key = list.map((m) => `${m.id}${m.runtimeReady === false ? '!' : ''}`).join(',');
    if (select.dataset.key !== key) {
      select.dataset.key = key;
      select.replaceChildren(...list.map((m) => { const o = document.createElement('option'); o.value = m.id; o.textContent = `${m.title}${m.metric ? ' (metres)' : ''}${m.runtimeReady === false ? ' (needs PyTorch)' : ''}`; return o; }));
    }
    if (list.some((m) => m.id === want)) select.value = want;
    const model = modelStore.find(select.value);
    setAttr(size, 'placeholder', model ? String(model.inputSize) : '518');
    setHidden(get, list.length > 0);
    setHidden(select.parentElement as HTMLElement, list.length === 0);
    paintButtons();
  };

  const paintButtons = (): void => {
    const ready = usable().length > 0 && !running;
    const pictures = projectStore.snapshot.items.length;
    setDisabled(one, !ready || !selectedItem());
    setDisabled(all, !ready || pictures < 2);
    setDisabled(stop, !running);
  };

  const formats = (): string[] => chips.filter((c) => c.checked).map((c) => c.value);

  const start = (items: string): void => {
    const model = select.value;
    if (!model) return;
    if (modelStore.find(model)?.runtimeReady === false) {
      noticeError(new Error(`${modelStore.find(model)?.title ?? model} needs PyTorch. Install it under Model runtime on the Models page.`));
      commands.run('models.open');
      return;
    }
    const chosen = formats();
    if (!chosen.length) { noticeError(new Error('Tick at least one file to write.')); return; }
    const params: Record<string, unknown> = { model, items, formats: chosen.join(',') };
    const n = Number(size.value);
    if (size.value && Number.isFinite(n)) params.input_size = Math.round(n);
    if (chosen.includes('colour')) params.colour_map = stored('formdepth.colourMap') ?? 'Spectral_r';
    running = true;
    setText(status, 'Queued');
    paintButtons();
    void depthApi.depthRun(params).catch((err: unknown) => { running = false; setText(status, ''); paintButtons(); noticeError(err); });
  };

  select.addEventListener('change', () => { store(MODEL_KEY, select.value); paintModels(); });
  size.addEventListener('change', () => store(SIZE_KEY, size.value));
  for (const c of chips) c.addEventListener('change', () => { store(FORMATS_KEY, formats().join(',')); setText(filesCount, String(formats().length)); });
  const showFiles = (open: boolean, refocus = false): void => {
    setClass(filesBox, 'is-open', open);
    setAttr(files, 'aria-expanded', String(open));
    if (open) chips[0]?.focus();
    else if (refocus) files.focus();
  };
  files.addEventListener('click', () => showFiles(!filesBox.classList.contains('is-open')));
  filesBox.addEventListener('keydown', (e) => { if (e.key === 'Escape' && filesBox.classList.contains('is-open')) { e.stopPropagation(); showFiles(false, true); } });
  filesBox.addEventListener('focusout', (e) => { if (!filesBox.contains(e.relatedTarget as Node | null) && e.relatedTarget) showFiles(false); });
  document.addEventListener('pointerdown', (e) => { if (filesBox.classList.contains('is-open') && !filesBox.contains(e.target as Node)) showFiles(false); });
  window.addEventListener('resize', () => { if (filesBox.classList.contains('is-open')) showFiles(false); });
  one.addEventListener('click', () => start(selectedItem()));
  all.addEventListener('click', () => start('all'));
  stop.addEventListener('click', () => { void depthApi.depthStop().catch(noticeError); });

  live.on('depth', (msg) => {
    const s = String(msg.status ?? '');
    const done = Number(msg.done ?? 0);
    const total = Number(msg.total ?? 0);
    if (s === 'queued' || s === 'running' || s === 'item' || s === 'item_failed' || s === 'frame') {
      running = true;
      if (s === 'frame') setText(status, `Frame ${Number(msg.frame ?? 0)} of ${Number(msg.frames ?? 1)}`);
      else setText(status, total > 1 ? `Picture ${Math.min(done + 1, total)} of ${total}` : 'Working');
      if (s === 'item_failed') noticeError(new Error(String(msg.error ?? 'That picture was not done.')));
    } else {
      running = false;
      const missed = Array.isArray(msg.failed) ? msg.failed.length : 0;
      if (s === 'failed') { setText(status, 'Failed'); noticeError(new Error(String(msg.error ?? 'The run failed.'))); }
      else setText(status, s === 'stopped' ? `Stopped after ${done}` : missed ? `${missed} of ${total} failed` : `Done: ${done} of ${total}`);
    }
    paintButtons();
  });

  commands.add({ id: 'depth.make', title: 'Make Depth Map', summary: 'Make a depth map of the selected picture with the model chosen in the bar.', icon: 'depth', group: 'Depth', keys: 'Mod+Enter', run: () => { if (!one.disabled) start(selectedItem()); } });
  modelStore.onChange(paintModels);
  projectStore.onChange(paintButtons);
  paintModels();
});
