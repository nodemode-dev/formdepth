import { depthApi, type ModelEntry } from '../io/depth-api';
import { live } from '../io/live';
import { commands } from './commands';
import { el, q, setAttr, setDisabled, setText, store, stored } from './dom';
import { icon } from './icons';
import { modelStore } from './model-store';
import { noticeError } from './notice';
import { arrange, Panel } from './panel';
import { Slider } from './slider';
import { timecode } from './timecode';
import { onVideoMounted } from './video-module';
import { setRunProgress } from './video-timeline';
import { fps, onVideo, setVideo, video } from './video-state';

const MODEL_KEY = 'formdepth.videoModel';
const SIZE_KEY = 'formdepth.videoSize';
const TEMPORAL_KEY = 'formdepth.videoTemporal';

const CLIP = `<dl class="st-facts">
<dt>Name</dt><dd data-fact="name"></dd>
<dt>Size</dt><dd data-fact="size"></dd>
<dt>Rate</dt><dd data-fact="rate"></dd>
<dt>Length</dt><dd data-fact="length"></dd>
<dt>Codec</dt><dd data-fact="codec"></dd>
<dt>Range</dt><dd data-fact="range"></dd>
</dl>`;

const RUN = `<div class="st-stack">
<label class="st-field"><span>Model</span><select class="ui-input st-vrun-model" aria-label="Model"></select></label>
<label class="st-field"><span>Input size</span><input class="ui-input st-vrun-size" type="number" min="140" max="2016" step="14" inputmode="numeric" aria-label="Input size"></label>
<div class="st-vrun-temporal"></div>
<p class="st-note st-vrun-range"></p>
<div class="st-row"><button class="ui-btn ui-btn-sm ui-btn-primary st-vrun-go" type="button">${icon('depth')}<span>Run the range</span></button><button class="ui-btn ui-btn-sm ui-btn-danger st-vrun-stop" type="button">${icon('close')}<span>Stop</span></button></div>
<div class="st-meter" aria-hidden="true"><span class="st-meter-fill"></span></div>
<p class="st-note st-vrun-status" aria-live="polite"></p>
</div>`;

onVideoMounted(({ side }) => {
  const clip = new Panel('video-clip', 'Clip');
  clip.body.appendChild(el(CLIP));
  const run = new Panel('video-run', 'Depth run');
  run.body.appendChild(el(RUN));
  side.append(clip.root, run.root);
  arrange(side);

  const fact = (name: string): HTMLElement => q(clip.body, `[data-fact="${name}"]`);
  const model = q<HTMLSelectElement>(run.body, '.st-vrun-model');
  const size = q<HTMLInputElement>(run.body, '.st-vrun-size');
  const rangeNote = q(run.body, '.st-vrun-range');
  const go = q<HTMLButtonElement>(run.body, '.st-vrun-go');
  const stop = q<HTMLButtonElement>(run.body, '.st-vrun-stop');
  const meter = q(run.body, '.st-meter-fill');
  const status = q(run.body, '.st-vrun-status');
  size.value = stored(SIZE_KEY) ?? '';
  let temporal = Number(stored(TEMPORAL_KEY) ?? 0.3);
  const slider = new Slider({ id: 'temporal', label: 'Steadying', min: 0, max: 0.95, default: 0.3, step: 0.05, decimals: 2, title: 'How much each frame leans on the one before, after their scales are matched. 0 is none; 0.3 steadies flicker without smearing motion' }, {
    input: (_id, value, phase) => { temporal = value; if (phase === 'end') store(TEMPORAL_KEY, String(value)); },
  });
  slider.set(temporal);
  q(run.body, '.st-vrun-temporal').appendChild(slider.root);
  let running = false;
  let runFirst = 0;
  let runLast = 0;
  let runItem = '';

  const usable = (): ModelEntry[] => modelStore.models.filter((m) => m.installed && (m.group === 'free' || m.accepted) && (m.task ?? 'depth') === 'depth');

  const paintModels = (): void => {
    const list = usable();
    const key = list.map((m) => `${m.id}${m.runtimeReady === false ? '!' : ''}`).join(',');
    if (model.dataset.key !== key) {
      model.dataset.key = key;
      model.replaceChildren(...list.map((m) => { const o = document.createElement('option'); o.value = m.id; o.textContent = `${m.title}${m.metric ? ' (metres)' : ''}${m.videoOnly ? ' (steady)' : ''}${m.runtimeReady === false ? ' (needs PyTorch)' : ''}`; return o; }));
    }
    const want = stored(MODEL_KEY) ?? stored('formdepth.runModel') ?? '';
    if (list.some((m) => m.id === want)) model.value = want;
    setAttr(size, 'placeholder', String(modelStore.find(model.value)?.inputSize ?? 518));
    paintRun();
  };

  const paintRun = (): void => {
    const n = video.outPoint - video.inPoint + 1;
    setText(rangeNote, video.item ? `Frames ${video.inPoint} to ${video.outPoint}: ${n} ${n === 1 ? 'frame' : 'frames'}, ${(n / fps()).toFixed(1)} s. Set the range with I and O or the ruler's ends.` : 'Choose a video first.');
    setDisabled(go, running || !video.item || !usable().length);
    setDisabled(stop, !running);
    const whole = !!modelStore.find(model.value)?.videoOnly;
    slider.setDisabled(whole);
    setAttr(slider.root, 'title', whole ? 'Video Depth Anything steadies the frames itself, 32 at a time' : 'How much each frame leans on the one before, after their scales are matched. 0 is none; 0.3 steadies flicker without smearing motion');
  };

  const paintClip = (): void => {
    const item = video.item;
    setText(fact('name'), item?.name ?? '');
    setText(fact('size'), item ? `${item.width} x ${item.height}` : '');
    setText(fact('rate'), item ? `${(item.fps ?? 0).toFixed(3).replace(/\.?0+$/, '')} frames a second` : '');
    setText(fact('length'), item ? `${timecode(item.frames ?? 0, fps())} · ${item.frames} frames` : '');
    setText(fact('codec'), item?.codec ?? '');
    setText(fact('range'), item ? `${timecode(video.inPoint, fps())} to ${timecode(video.outPoint, fps())}` : '');
  };

  go.addEventListener('click', () => {
    const item = video.item;
    if (!item || !model.value) return;
    if (modelStore.find(model.value)?.runtimeReady === false) {
      noticeError(new Error(`${modelStore.find(model.value)?.title ?? model.value} needs PyTorch. Install it under Model runtime on the Models page.`));
      commands.run('models.open');
      return;
    }
    const params: Record<string, unknown> = { model: model.value, items: item.id, temporal, first: video.inPoint, last: video.outPoint };
    const n = Number(size.value);
    if (size.value && Number.isFinite(n)) params.input_size = Math.round(n);
    running = true;
    runItem = item.id;
    runFirst = video.inPoint;
    runLast = video.outPoint;
    setText(status, 'Queued');
    meter.style.width = '0%';
    setRunProgress({ first: runFirst, done: 0, last: runLast });
    paintRun();
    void depthApi.depthRun(params).catch((err: unknown) => { running = false; setRunProgress(null); setText(status, ''); paintRun(); noticeError(err); });
  });
  stop.addEventListener('click', () => { void depthApi.depthStop().catch(noticeError); });
  model.addEventListener('change', () => { store(MODEL_KEY, model.value); paintModels(); });
  size.addEventListener('change', () => store(SIZE_KEY, size.value));

  live.on('depth', (msg) => {
    const s = String(msg.status ?? '');
    if (s === 'frame' && String(msg.item) === runItem) {
      const done = Number(msg.frame ?? 0);
      const total = Math.max(1, Number(msg.frames ?? 1));
      running = true;
      meter.style.width = `${Math.round((done / total) * 100)}%`;
      setText(status, done === 0 && modelStore.find(model.value)?.videoOnly ? `Reading all ${total} frames, 32 at a time; the meter moves at the end` : `Frame ${done} of ${total}`);
      setRunProgress({ first: runFirst, done, last: runLast });
    } else if (s === 'item' && String(msg.item) === runItem) {
      setText(status, `Done in ${Number(msg.seconds ?? 0).toFixed(1)} s`);
      if (msg.result && video.item?.id === runItem) setVideo({ result: String(msg.result) });
    } else if (s === 'item_failed' && String(msg.item) === runItem) {
      setText(status, 'Failed');
      noticeError(new Error(String(msg.error ?? 'The run failed.')));
    } else if (s === 'stopped' || s === 'done' || s === 'failed') {
      if (s === 'stopped') setText(status, 'Stopped');
      if (s === 'failed') { setText(status, 'Failed'); noticeError(new Error(String(msg.error ?? 'The run failed.'))); }
      running = false;
      setRunProgress(null);
    } else return;
    paintRun();
  });

  onVideo((_s, changed) => {
    if (changed.has('item') || changed.has('inPoint') || changed.has('outPoint')) { paintClip(); paintRun(); }
  });
  modelStore.onChange(paintModels);
  paintModels();
  paintClip();
});
