import { depthApi } from '../io/depth-api';
import { live } from '../io/live';
import { adjustSettings } from './adjust-panel';
import { el, patchList, q, setAttr, setClass, setDisabled, setHidden, setHtml, setText, store, stored } from './dom';
import { icon } from './icons';
import { maskChoice, onMasks, selectedMask } from './mask-state';
import { onModule } from './modules';
import { projectStore } from './project-store';
import { noticeError } from './notice';
import { arrange, Panel } from './panel';
import { isPlain } from './tone';
import { onVideoMounted } from './video-module';
import { onVideo, shownVideoResult, video } from './video-state';
import { select } from './workspace';

const KIND_KEY = 'formdepth.videoExportKind';
const FOLDER_KEY = 'formdepth.videoFolder';
const MAP_ON_KEY = 'formdepth.videoExportMap';
const LOOK_KEY = 'formdepth.videoExportLook';
const DEFAULT_FOLDER = '~/Movies/FormDepth';

const KINDS: Array<[string, string, string]> = [
  ['mp4', 'MP4', 'A depth video through FFmpeg, grey or through the colour map'],
  ['png16', 'PNG 16', 'One 16-bit picture per frame, 0 to 65535'],
  ['png8', 'PNG 8', 'One 8-bit picture per frame'],
  ['exr', 'EXR', 'Float frames rebuilt from the 16-bit sequence, cut to the run\'s range; metres for metric models'],
];

const EXPORT = `<div class="st-stack">
<div class="st-seg st-vexp-kind" role="group" aria-label="Export as">${KINDS.map(([k, label, title]) => `<button type="button" data-kind="${k}" title="${title}" aria-pressed="false">${label}</button>`).join('')}</div>
<label class="st-check"><input type="checkbox" class="st-vexp-look"><span>Use the Adjust settings</span></label>
<label class="st-check"><input type="checkbox" class="st-vexp-map"><span>Through the colour map</span><span class="st-note st-vexp-mapname"></span></label>
<label class="st-field"><span>Folder</span><input class="ui-input st-vexp-folder" type="text" spellcheck="false" autocomplete="off" aria-label="Folder to export to"></label>
<div class="st-row"><button class="ui-btn ui-btn-sm ui-btn-primary st-vexp-go" type="button">${icon('upload')}<span>Export the run</span></button></div>
<p class="st-note st-vexp-note" aria-live="polite"></p>
</div>`;

const LINK = `<div class="st-stack">
<div class="st-row"><span class="st-link-dot"></span><span class="st-note st-vlink-status"></span></div>
<div class="st-row"><button class="ui-btn ui-btn-sm st-vlink-depth" type="button">${icon('send')}<span>Send depth</span></button><button class="ui-btn ui-btn-sm st-vlink-clip" type="button">${icon('send')}<span>Send the clip</span></button><button class="ui-btn ui-btn-sm st-vlink-mask" type="button" title="Send the selected mask as a matte; a followed mask goes as a sequence">${icon('send')}<span>Send mask</span></button></div>
<p class="st-label">From FormVFX</p>
<div class="st-renders" role="list" aria-label="FormVFX renders"></div>
<p class="st-note st-renders-empty"></p>
</div>`;

const RENDER_ROW = `<div class="st-render" role="listitem"><span class="st-render-icon"></span><span class="st-render-name"></span><button class="ui-btn ui-btn-sm st-render-add" type="button">${icon('add')}<span>Add</span></button></div>`;

onVideoMounted(({ side }) => {
  const exp = new Panel('video-export', 'Export');
  exp.body.appendChild(el(EXPORT));
  const link = new Panel('video-formvfx', 'FormVFX');
  link.body.appendChild(el(LINK));
  const refresh = el<HTMLButtonElement>(`<span class="ui-icon-btn" role="button" tabindex="0" title="Look again" aria-label="Look again">${icon('reset')}</span>`);
  link.tools.appendChild(refresh);
  side.append(exp.root, link.root);
  arrange(side);

  const kindSeg = q(exp.body, '.st-vexp-kind');
  const look = q<HTMLInputElement>(exp.body, '.st-vexp-look');
  const mapOn = q<HTMLInputElement>(exp.body, '.st-vexp-map');
  const mapName = q(exp.body, '.st-vexp-mapname');
  const folder = q<HTMLInputElement>(exp.body, '.st-vexp-folder');
  const go = q<HTMLButtonElement>(exp.body, '.st-vexp-go');
  const note = q(exp.body, '.st-vexp-note');
  let kind = stored(KIND_KEY) ?? 'mp4';
  look.checked = stored(LOOK_KEY) !== '0';
  mapOn.checked = stored(MAP_ON_KEY) === '1';
  folder.value = stored(FOLDER_KEY) ?? DEFAULT_FOLDER;
  let exporting = false;

  const dot = q(link.body, '.st-link-dot');
  const linkStatus = q(link.body, '.st-vlink-status');
  const sendDepth = q<HTMLButtonElement>(link.body, '.st-vlink-depth');
  const sendClip = q<HTMLButtonElement>(link.body, '.st-vlink-clip');
  const sendMask = q<HTMLButtonElement>(link.body, '.st-vlink-mask');
  const list = q(link.body, '.st-renders');
  const empty = q(link.body, '.st-renders-empty');
  let linked = false;
  let adding = '';

  const paint = (): void => {
    for (const b of Array.from(kindSeg.querySelectorAll<HTMLButtonElement>('[data-kind]'))) setAttr(b, 'aria-pressed', String(b.dataset.kind === kind));
    const map = stored('formdepth.colourMap') ?? 'Spectral_r';
    setText(mapName, map);
    setDisabled(mapOn, kind !== 'mp4');
    setClass(mapOn.parentElement, 'is-off', kind !== 'mp4');
    setDisabled(look, kind === 'exr');
    setClass(look.parentElement, 'is-off', kind === 'exr');
    const r = shownVideoResult();
    setDisabled(go, exporting || !r);
    setDisabled(sendDepth, !linked || !r);
    setDisabled(sendClip, !linked || !video.item);
    setDisabled(sendMask, !linked || !video.item || !selectedMask(video.item.id));
  };

  kindSeg.addEventListener('click', (e) => {
    const k = (e.target as HTMLElement).closest<HTMLElement>('[data-kind]')?.dataset.kind;
    if (k) { kind = k; store(KIND_KEY, k); paint(); }
  });
  look.addEventListener('change', () => store(LOOK_KEY, look.checked ? '1' : '0'));
  mapOn.addEventListener('change', () => store(MAP_ON_KEY, mapOn.checked ? '1' : '0'));
  folder.addEventListener('change', () => store(FOLDER_KEY, folder.value.trim() || DEFAULT_FOLDER));
  go.addEventListener('click', () => {
    const item = video.item;
    const r = shownVideoResult();
    if (!item || !r) return;
    const params: Record<string, unknown> = { item: item.id, result: r.id, folder: folder.value.trim() || DEFAULT_FOLDER, kind };
    const s = adjustSettings();
    if (look.checked && kind !== 'exr' && !isPlain(s)) Object.assign(params, s);
    if (kind === 'mp4' && mapOn.checked) params.colour_map = stored('formdepth.colourMap') ?? 'Spectral_r';
    const cut = maskChoice(item.id);
    if (cut) Object.assign(params, cut);
    const through = cut ? ` through ${projectStore.masks(item.id).find((m) => m.id === cut.mask)?.name ?? cut.mask} (${cut.mask_mode})` : '';
    exporting = true;
    const started = performance.now();
    setText(note, `Writing frames ${r.first} to ${r.last}${through}`);
    paint();
    void depthApi.videoExport(params)
      .then((out) => {
        const n = out.count ?? out.files.length;
        setText(note, `${n} ${n === 1 ? 'file' : 'files'}${through} in ${((performance.now() - started) / 1000).toFixed(1)} s to ${out.folder}`);
        setAttr(note, 'title', out.files.join('\n'));
      })
      .catch((err: unknown) => { setText(note, 'Not exported'); noticeError(err); })
      .finally(() => { exporting = false; paint(); });
  });

  const lookRenders = (): void => {
    void depthApi.formvfxStatus().then((s) => {
      linked = s.running;
      setClass(dot, 'is-on', linked);
      setText(linkStatus, linked ? `FormVFX ${s.version} is running` : 'FormVFX is not running; open it to send or take renders');
      paint();
      if (!linked) { patchList(list, [], { key: () => '', create: () => el(RENDER_ROW), update: () => undefined }); setText(empty, ''); return; }
      return depthApi.formvfxRenders().then((got) => {
        patchList(list, got.renders, {
          key: (r) => r.path,
          create: () => el(RENDER_ROW),
          update: (node, r) => {
            setHtml(q(node, '.st-render-icon'), icon(r.kind === 'video' ? 'video' : 'image'), r.kind);
            setText(q(node, '.st-render-name'), r.name);
            setAttr(node, 'title', r.path);
            setDisabled(q<HTMLButtonElement>(node, '.st-render-add'), adding === r.path);
          },
        });
        setText(empty, got.renders.length ? '' : 'No finished renders yet. Render a movie or a still in FormVFX and it appears here.');
        setHidden(empty, got.renders.length > 0);
      });
    }).catch(() => undefined);
  };

  list.addEventListener('click', (e) => {
    const row = (e.target as HTMLElement).closest<HTMLElement>('.st-render');
    if (!row || !(e.target as HTMLElement).closest('.st-render-add')) return;
    const path = row.dataset.key ?? '';
    adding = path;
    lookRenders();
    void depthApi.addPath(path)
      .then((item) => { select(item.id); })
      .catch(noticeError)
      .finally(() => { adding = ''; lookRenders(); });
  });
  sendDepth.addEventListener('click', () => {
    const r = shownVideoResult();
    if (!video.item || !r) return;
    setDisabled(sendDepth, true);
    void depthApi.sendFormvfx(video.item.id, r.id, 'depth').then(() => setText(linkStatus, 'FormVFX is asking you to allow it')).catch(noticeError).finally(paint);
  });
  sendMask.addEventListener('click', () => {
    const item = video.item;
    const mask = item ? selectedMask(item.id) : '';
    if (!item || !mask) return;
    setDisabled(sendMask, true);
    void depthApi.sendFormvfx(item.id, '', 'mask', mask).then(() => setText(linkStatus, 'FormVFX is asking you to allow it')).catch(noticeError).finally(paint);
  });
  sendClip.addEventListener('click', () => {
    if (!video.item) return;
    setDisabled(sendClip, true);
    void depthApi.sendFormvfx(video.item.id, '', 'picture').then(() => setText(linkStatus, 'FormVFX is asking you to allow it')).catch(noticeError).finally(paint);
  });
  refresh.addEventListener('click', (e) => { e.stopPropagation(); lookRenders(); });
  live.on('bridge', (msg) => { if (String(msg.status ?? '') !== 'asking') lookRenders(); });
  onModule((id) => { if (id === 'video') lookRenders(); });
  onVideo((_s, changed) => { if (changed.has('item') || changed.has('result') || changed.has('stamp')) paint(); });
  onMasks(paint);
  window.setInterval(() => { if (side.offsetParent) lookRenders(); }, 15000);
  paint();
  lookRenders();
});
