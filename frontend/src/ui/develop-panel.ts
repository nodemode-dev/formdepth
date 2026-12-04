import { onShellMounted } from '../app';
import { depthApi } from '../io/depth-api';
import { live } from '../io/live';
import { adjustSettings } from './adjust-panel';
import { q, setAttr, setClass, setDisabled, setText, store, stored } from './dom';
import { icon } from './icons';
import { notice, noticeError } from './notice';
import { maskChoice, onMasks, selectedMask } from './mask-state';
import { arrange, Panel } from './panel';
import { projectStore } from './project-store';
import { onSelect, selectedItem, shownResult } from './workspace';

const FORMATS_KEY = 'formdepth.developFormats';
const MAPS_KEY = 'formdepth.developMaps';
const FORMATS: ReadonlyArray<readonly [string, string]> = [['png16', '16-bit PNG'], ['tiff32', 'Float TIFF'], ['png8', '8-bit PNG'], ['exr', 'EXR'], ['colour', 'Colour PNG']];

const BODY = `<p class="st-label">Files</p>
<div class="st-row st-develop-formats">${FORMATS.map(([v, l]) => `<label class="ui-run-chip"><input type="checkbox" value="${v}"><span>${l}</span></label>`).join('')}</div>
<p class="st-label">Every colour map too</p>
<div class="st-seg st-develop-maps" role="group" aria-label="Every colour map"><button type="button" data-maps="" aria-pressed="true">None</button><button type="button" data-maps="default" aria-pressed="false">Default 19</button><button type="button" data-maps="full" aria-pressed="false">All</button></div>
<div class="st-row"><span class="st-note st-develop-note st-grow">Writes the shown map with the adjustments and colour map above.</span><button class="ui-btn ui-btn-sm ui-btn-primary" type="button" data-develop>${icon('depth')}<span>Develop</span></button></div>
<p class="st-label">FormVFX</p>
<div class="st-row"><span class="st-link-dot" aria-hidden="true"></span><span class="st-note st-link-note st-grow">Looking for FormVFX</span></div>
<div class="st-row"><button class="ui-btn ui-btn-sm" type="button" data-send="depth">${icon('upload')}<span>Send depth</span></button><button class="ui-btn ui-btn-sm" type="button" data-send="colour">Send colour</button><button class="ui-btn ui-btn-sm ui-btn-ghost" type="button" data-send="picture">Send picture</button><button class="ui-btn ui-btn-sm ui-btn-ghost" type="button" data-send="mask" title="Send the selected mask as a grey matte">Send mask</button></div>`;

onShellMounted(({ hosts }) => {
  const column = hosts.main.querySelector<HTMLElement>('.ui-ws-side');
  if (!column) return;
  const panel = new Panel('depth-develop', 'Develop and send');
  panel.body.innerHTML = BODY;
  const adjustPanel = column.querySelector('[data-panel="depth-adjust"]');
  if (adjustPanel) adjustPanel.after(panel.root); else column.prepend(panel.root);
  arrange(column);
  const chips = Array.from(panel.body.querySelectorAll<HTMLInputElement>('.st-develop-formats input'));
  const kept = (stored(FORMATS_KEY) ?? 'png16,tiff32').split(',');
  for (const c of chips) c.checked = kept.includes(c.value);
  for (const c of chips) c.addEventListener('change', () => store(FORMATS_KEY, chips.filter((x) => x.checked).map((x) => x.value).join(',')));
  const mapsSeg = q(panel.body, '.st-develop-maps');
  let maps = stored(MAPS_KEY) ?? '';
  const paintMaps = (): void => { for (const b of Array.from(mapsSeg.querySelectorAll<HTMLButtonElement>('[data-maps]'))) setAttr(b, 'aria-pressed', String(b.dataset.maps === maps)); };
  mapsSeg.addEventListener('click', (e) => {
    const v = (e.target as HTMLElement).closest<HTMLElement>('[data-maps]')?.dataset.maps;
    if (v === undefined) return;
    maps = v;
    store(MAPS_KEY, maps);
    paintMaps();
  });
  paintMaps();
  const develop = q<HTMLButtonElement>(panel.body, '[data-develop]');
  const note = q(panel.body, '.st-develop-note');
  const sends = Array.from(panel.body.querySelectorAll<HTMLButtonElement>('[data-send]'));
  const dot = q(panel.body, '.st-link-dot');
  const linkNote = q(panel.body, '.st-link-note');
  let linked = false;

  const paint = (): void => {
    const ready = Boolean(selectedItem() && shownResult());
    setDisabled(develop, !ready);
    const hasMask = !!selectedMask(selectedItem());
    for (const b of sends) setDisabled(b, !linked || !selectedItem() || (b.dataset.send === 'mask' ? !hasMask : b.dataset.send !== 'picture' && !ready));
  };

  develop.addEventListener('click', () => {
    const item = selectedItem();
    const result = shownResult();
    const formats = chips.filter((c) => c.checked).map((c) => c.value);
    if (!item || !result || !formats.length) { if (!formats.length) notice('Tick at least one file to write.'); return; }
    const colourMap = stored('formdepth.colourMap') ?? '';
    const params: Record<string, unknown> = { item, result, formats: formats.join(','), maps, ...adjustSettings() };
    if (colourMap && colourMap !== 'gray') params.colour_map = colourMap;
    const cut = maskChoice(item);
    if (cut) Object.assign(params, cut);
    const through = cut ? ` through ${projectStore.masks(item).find((m) => m.id === cut.mask)?.name ?? cut.mask} (${cut.mask_mode})` : '';
    setDisabled(develop, true);
    setText(note, `Developing${through}`);
    void depthApi.develop(params)
      .then((r) => { const n = Object.keys(r.developed.files).length; setText(note, `${n} ${n === 1 ? 'file' : 'files'}${through} in ${r.developed.seconds.toFixed(1)} s, in the result's developed folder`); })
      .catch((err: unknown) => { setText(note, 'Not developed'); noticeError(err); })
      .finally(paint);
  });

  for (const b of sends) {
    b.addEventListener('click', () => {
      const what = b.dataset.send ?? 'depth';
      setDisabled(b, true);
      void depthApi.sendFormvfx(selectedItem(), shownResult(), what, what === 'mask' ? selectedMask(selectedItem()) : '').then(() => setText(linkNote, 'FormVFX is asking you to allow it')).catch(noticeError).finally(paint);
    });
  }

  const look = (): void => {
    void depthApi.formvfxStatus().then((s) => {
      linked = s.running;
      setClass(dot, 'is-on', linked);
      setText(linkNote, linked ? `FormVFX ${s.version} is running` : 'FormVFX is not running; open it to send');
      paint();
    }).catch(() => undefined);
  };
  live.on('bridge', (msg) => {
    if (msg.app !== undefined && msg.app !== 'formvfx') return;
    const status = String(msg.status ?? '');
    if (status === 'sent') notice(`Sent ${String(msg.label ?? '')} to FormVFX.`);
    if (status === 'failed') noticeError(new Error(String(msg.error ?? 'FormVFX did not take it.')));
    if (status !== 'asking') look();
  });
  window.setInterval(look, 15000);
  look();
  onSelect(paint);
  onMasks(paint);
  projectStore.onChange(paint);
  paint();
});
