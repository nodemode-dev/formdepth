import { onShellMounted } from '../app';
import { depthApi, type ModelEntry } from '../io/depth-api';
import { el, patchList, q, setAttr, setClass, setDisabled, setHidden, setText } from './dom';
import { icon } from './icons';
import { modelStore, type ModelProgress } from './model-store';
import { noticeError } from './notice';

const GROUPS: ReadonlyArray<readonly ['free' | 'choice', string, string]> = [
  ['free', 'Free to use', 'Licences that let you use the model for anything, commercial work included.'],
  ['choice', 'Your choice', 'Non-commercial or research licences. Read the licence; each downloads and runs only after you accept it here. An agent can never accept one for you.'],
];

const GROUP = (key: string, title: string, text: string): string => `<section class="ui-models-group" data-group="${key}">
<div class="ui-models-group-head"><h2 class="ui-home-section-title">${title}</h2><span class="ui-models-count"></span></div>
<p class="ui-models-group-text">${text}</p><div class="ui-models-list"></div></section>`;

const CARD = `<article class="ui-model">
<div class="ui-model-head"><span class="ui-model-icon">${icon('depth')}</span><div class="ui-model-names"><h3 class="ui-model-title"></h3><span class="ui-model-family"></span></div><span class="ui-model-badge"></span></div>
<p class="ui-model-summary"></p>
<div class="ui-model-meta"><a class="ui-model-licence" target="_blank" rel="noopener noreferrer"></a><span class="ui-model-size"></span><a class="ui-model-repo" target="_blank" rel="noopener noreferrer"></a></div>
<p class="ui-model-note"></p>
<label class="ui-model-accept"><input type="checkbox"><span></span></label>
<div class="ui-model-progress" aria-hidden="true"><span class="ui-model-bar"></span></div>
<div class="ui-model-foot"><span class="ui-model-state"></span><div class="ui-model-actions">
<button class="ui-btn ui-btn-sm ui-btn-ghost" type="button" data-act="remove">${icon('delete')}<span>Remove</span></button>
<button class="ui-btn ui-btn-sm ui-btn-primary" type="button" data-act="download">${icon('upload')}<span>Download</span></button>
<button class="ui-btn ui-btn-sm" type="button" data-act="cancel">${icon('close')}<span>Cancel</span></button>
</div></div></article>`;

const progress = new Map<string, ModelProgress>();

export function megabytes(bytes: number): string {
  return bytes >= 1e9 ? `${(bytes / 1e9).toFixed(2)} GB` : `${Math.max(1, Math.round(bytes / 1e6))} MB`;
}

function stateText(m: ModelEntry, p: ModelProgress | undefined): string {
  if (p?.status === 'failed') return p.error ? `Failed: ${p.error}` : 'Failed';
  if (m.downloading || p?.status === 'downloading') return `Downloading ${megabytes(p?.have ?? m.have)} of ${megabytes(m.size)}`;
  if (m.installed) return m.runtimeReady === false ? 'Installed; needs PyTorch (Model runtime above)' : 'Installed';
  if (m.have > 0) return `${megabytes(m.have)} of ${megabytes(m.size)} kept; Download continues`;
  return 'Not downloaded';
}

function paintProgress(card: HTMLElement, m: ModelEntry): void {
  const p = progress.get(m.id);
  const busy = m.downloading || p?.status === 'downloading';
  const have = busy ? (p?.have ?? m.have) : m.have;
  const share = m.installed ? 1 : Math.min(1, have / Math.max(1, m.size));
  const bar = q(card, '.ui-model-bar');
  const width = `${(share * 100).toFixed(1)}%`;
  if (bar.style.width !== width) bar.style.width = width;
  setClass(card, 'is-busy', busy);
  setText(q(card, '.ui-model-state'), stateText(m, p));
  setClass(q(card, '.ui-model-state'), 'is-error', p?.status === 'failed');
}

function fill(card: HTMLElement, m: ModelEntry): void {
  setText(q(card, '.ui-model-title'), m.title);
  setText(q(card, '.ui-model-family'), `${m.family}${m.task === 'mask' ? ' · masks' : ''}${m.videoOnly ? ' · video' : ''}${m.metric ? ' · metres' : ''}${m.geometry ? ' · normals and camera' : ''}`);
  const badge = q(card, '.ui-model-badge');
  setText(badge, m.group === 'free' ? 'Free to use' : 'Your choice');
  setClass(badge, 'is-choice', m.group === 'choice');
  setText(q(card, '.ui-model-summary'), m.summary);
  const licence = q<HTMLAnchorElement>(card, '.ui-model-licence');
  setText(licence, m.licence);
  setAttr(licence, 'href', m.licenceUrl);
  setAttr(licence, 'title', `Read the ${m.licence} licence`);
  setText(q(card, '.ui-model-size'), megabytes(m.size));
  const repo = q<HTMLAnchorElement>(card, '.ui-model-repo');
  setText(repo, `${m.repo} @ ${m.revision.slice(0, 7)}`);
  setAttr(repo, 'href', m.card);
  const note = q(card, '.ui-model-note');
  setText(note, m.note);
  setHidden(note, !m.note);
  const accept = q<HTMLLabelElement>(card, '.ui-model-accept');
  setHidden(accept, m.group !== 'choice');
  const box = q<HTMLInputElement>(accept, 'input');
  if (box.checked !== m.accepted) box.checked = m.accepted;
  setText(q(accept, 'span'), m.accepted ? `You accepted the ${m.licence} licence for this model. Untick to withdraw it.` : `I have read the ${m.licence} licence and accept it for this model.`);
  const busy = m.downloading || progress.get(m.id)?.status === 'downloading';
  const locked = m.group === 'choice' && !m.accepted;
  const download = q<HTMLButtonElement>(card, '[data-act="download"]');
  setHidden(download, m.installed || busy);
  setDisabled(download, locked);
  setAttr(download, 'title', locked ? 'Accept the licence first' : `Download ${megabytes(m.size - m.have)} from Hugging Face`);
  setHidden(q(card, '[data-act="cancel"]'), !busy);
  const remove = q<HTMLButtonElement>(card, '[data-act="remove"]');
  const gone = busy || (!m.installed && m.have === 0);
  setClass(remove, 'is-gone', gone);
  setDisabled(remove, gone);
  setAttr(remove, 'aria-hidden', String(gone));
  paintProgress(card, m);
}

onShellMounted(() => {
  const host = document.querySelector<HTMLElement>('.ui-home-page[data-view="models"] .ui-models');
  if (!host) return;
  for (const [key, title, text] of GROUPS) host.appendChild(el(GROUP(key, title, text)));

  const paint = (models: ModelEntry[]): void => {
    for (const [key] of GROUPS) {
      const section = q(host, `[data-group="${key}"]`);
      const mine = models.filter((m) => m.group === key);
      patchList(q(section, '.ui-models-list'), mine, { key: (m) => m.id, create: () => el(CARD), update: fill });
      const have = mine.filter((m) => m.installed).length;
      setText(q(section, '.ui-models-count'), `${have} of ${mine.length} installed`);
    }
  };

  host.addEventListener('click', (e) => {
    const button = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-act]');
    const id = button?.closest<HTMLElement>('.ui-model')?.dataset.key;
    if (!button || !id) return;
    const act = button.dataset.act;
    const work = act === 'download' ? depthApi.download(id) : act === 'cancel' ? depthApi.cancel(id) : act === 'remove' ? depthApi.remove(id) : null;
    if (!work) return;
    setDisabled(button, true);
    void work.catch(noticeError).finally(() => { setDisabled(button, false); void modelStore.load(); });
  });

  host.addEventListener('change', (e) => {
    const box = e.target as HTMLInputElement;
    const id = box.closest<HTMLElement>('.ui-model')?.dataset.key;
    const m = id ? modelStore.find(id) : undefined;
    if (!box.matches('.ui-model-accept input') || !m) return;
    setDisabled(box, true);
    const work = box.checked ? depthApi.accept(m.id, m.licence) : depthApi.withdraw(m.id);
    void work.catch((err: unknown) => { box.checked = m.accepted; noticeError(err); }).finally(() => { setDisabled(box, false); void modelStore.load(); });
  });

  modelStore.onChange(paint);
  modelStore.onProgress((id, p) => {
    progress.set(id, p);
    const card = host.querySelector<HTMLElement>(`.ui-model[data-key="${CSS.escape(id)}"]`);
    const m = modelStore.find(id);
    if (card && m) paintProgress(card, m);
  });
  modelStore.start();
});
