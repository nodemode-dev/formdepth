import { onShellMounted } from '../app';
import { depthApi, type RuntimeReport } from '../io/depth-api';
import { live } from '../io/live';
import { el, q, setAttr, setClass, setDisabled, setHidden, setText } from './dom';
import { icon } from './icons';
import { noticeError } from './notice';

const GROUP = `<section class="ui-models-group" data-group="runtime">
<div class="ui-models-group-head"><h2 class="ui-home-section-title">Model runtime</h2><span class="ui-models-count"></span></div>
<p class="ui-models-group-text">What runs the models. ONNX Runtime comes with FormDepth; PyTorch runs the larger models and is a separate install.</p>
<div class="ui-models-list">
<article class="ui-model ui-runtime" data-tier="onnx">
<div class="ui-model-head"><span class="ui-model-icon">${icon('cube')}</span><div class="ui-model-names"><h3 class="ui-model-title">ONNX Runtime</h3><span class="ui-model-family"></span></div><span class="ui-model-badge"></span></div>
<p class="ui-model-summary">Runs Depth Anything V2 Small and SAM 2.1's picture masks, with the imaging packages every model uses.</p>
<p class="ui-model-note"></p>
<div class="ui-model-foot"><span class="ui-model-state"></span></div>
</article>
<article class="ui-model ui-runtime" data-tier="torch">
<div class="ui-model-head"><span class="ui-model-icon">${icon('cube')}</span><div class="ui-model-names"><h3 class="ui-model-title">PyTorch</h3><span class="ui-model-family"></span></div><span class="ui-model-badge"></span></div>
<p class="ui-model-summary">Runs V2 Base and Large, Depth Anything 3, Video Depth Anything, MoGe-2 and SAM 2.1 through video. About 1 GB on CPU, more with CUDA.</p>
<p class="ui-model-note"></p>
<div class="ui-model-foot"><span class="ui-model-state"></span><div class="ui-model-actions">
<select class="ui-input ui-runtime-build" aria-label="PyTorch build"><option value="default">Standard build</option><option value="cpu">CPU only, smaller</option></select>
<button class="ui-btn ui-btn-sm ui-btn-primary" type="button" data-act="install">${icon('upload')}<span>Install</span></button>
<button class="ui-btn ui-btn-sm" type="button" data-act="cancel">${icon('close')}<span>Cancel</span></button>
</div></div>
</article>
</div></section>`;

interface Install { status: string; line: string; error: string }

let report: RuntimeReport | null = null;
const install: Install = { status: '', line: '', error: '' };

function paintOnnx(card: HTMLElement, r: RuntimeReport): void {
  const ready = r.onnx.present && Object.values(r.imaging).every(Boolean);
  setText(q(card, '.ui-model-family'), r.onnx.version ? `Version ${r.onnx.version}` : 'Comes with FormDepth');
  setText(q(card, '.ui-model-badge'), ready ? 'Ready' : 'Missing');
  setClass(q(card, '.ui-model-badge'), 'is-choice', !ready);
  const missing = Object.entries(r.imaging).filter(([, have]) => !have).map(([name]) => name);
  const note = q(card, '.ui-model-note');
  setText(note, ready ? '' : `${missing.length ? `Missing: ${missing.join(', ')}. ` : ''}${r.frozen ? 'Every release carries it; install FormDepth again from its release.' : `Run ${r.install}, then restart FormDepth.`}`);
  setHidden(note, ready);
  const state = q(card, '.ui-model-state');
  setText(state, ready ? `Runs on ${(r.onnx.providers ?? []).filter((p) => p !== 'AzureExecutionProvider').map((p) => p.replace('ExecutionProvider', '')).join(', ') || 'CPU'}` : 'Not installed');
  setClass(state, 'is-error', !ready);
}

function paintTorch(card: HTMLElement, r: RuntimeReport): void {
  const busy = install.status === 'installing' || Boolean(r.torch.installing);
  const ready = r.torch.present && !busy;
  setText(q(card, '.ui-model-family'), ready ? `Version ${r.torch.version ?? ''}` : busy ? 'Installing' : 'Not installed');
  setText(q(card, '.ui-model-badge'), ready ? 'Ready' : 'Separate install');
  setClass(q(card, '.ui-model-badge'), 'is-choice', !ready);
  setText(q(card, '.ui-model-note'), r.frozen
    ? `Goes in a runtime folder in FormDepth's data, made with Python ${r.python}, which must be on this computer (python.org has it). FormDepth uses it as soon as it is in.`
    : `Goes in this checkout's backend/venv, as ${r.install} --torch does.`);
  const state = q(card, '.ui-model-state');
  const failed = install.status === 'failed';
  setText(state, failed ? `Failed: ${install.error}` : busy ? (install.line || 'Starting') : ready ? `Runs on ${r.torch.gpu ?? (r.torch.device ?? 'cpu').toUpperCase()}` : r.torch.error ? `Does not load: ${r.torch.error}` : 'Not installed');
  setClass(state, 'is-error', failed || (!ready && !busy && Boolean(r.torch.error)));
  setClass(card, 'is-busy', busy);
  const build = q<HTMLSelectElement>(card, '.ui-runtime-build');
  setClass(build, 'is-gone', ready || busy);
  setDisabled(build, ready || busy);
  const go = q<HTMLButtonElement>(card, '[data-act="install"]');
  setHidden(go, ready || busy);
  setAttr(go, 'title', 'Install PyTorch and the packages its models need');
  setHidden(q(card, '[data-act="cancel"]'), !busy);
}

onShellMounted(() => {
  const host = document.querySelector<HTMLElement>('.ui-home-page[data-view="models"] .ui-models');
  if (!host) return;
  const group = el(GROUP);
  host.prepend(group);
  const onnx = q(group, '[data-tier="onnx"]');
  const torch = q(group, '[data-tier="torch"]');

  const paint = (): void => {
    if (!report) return;
    paintOnnx(onnx, report);
    paintTorch(torch, report);
    const ready = Number(report.onnx.present) + Number(report.torch.present && install.status !== 'installing');
    setText(q(group, '.ui-models-count'), `${ready} of 2 ready`);
  };

  const load = (fresh = false): void => {
    void depthApi.runtime(fresh).then((r) => { report = r; paint(); }).catch(() => undefined);
  };

  torch.addEventListener('click', (e) => {
    const button = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-act]');
    if (!button) return;
    setDisabled(button, true);
    const build = q<HTMLSelectElement>(torch, '.ui-runtime-build').value === 'cpu' ? 'cpu' : 'default';
    const work = button.dataset.act === 'install' ? depthApi.runtimeInstall(build) : depthApi.runtimeCancel();
    if (button.dataset.act === 'install') { install.status = ''; install.error = ''; install.line = ''; }
    void work.catch(noticeError).finally(() => { setDisabled(button, false); load(); });
  });

  live.on('runtime', (msg) => {
    install.status = String(msg.status ?? '');
    install.line = typeof msg.line === 'string' ? msg.line : install.line;
    install.error = typeof msg.error === 'string' ? msg.error : '';
    if (msg.runtime && typeof msg.runtime === 'object') report = msg.runtime as RuntimeReport;
    paint();
  });
  live.onState((s) => { if (s === 'open') load(true); });
  load();
});
