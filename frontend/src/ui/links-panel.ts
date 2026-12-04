import { onShellMounted } from '../app';
import { depthApi, type LinkStatus } from '../io/depth-api';
import { live } from '../io/live';
import { VERSION } from '../version';
import { adjustSettings } from './adjust-panel';
import { q, setAttr, setClass, setDisabled, setText, store, stored } from './dom';
import { icon } from './icons';
import { notice, noticeError } from './notice';
import { maskChoice, onMasks, selectedMask } from './mask-state';
import { arrange, Panel } from './panel';
import { projectStore } from './project-store';
import { onResult, onSelect, selectedItem, shownResult } from './workspace';

const BLENDER_KEY = 'formdepth.blenderWhat';
const STYLE_KEY = 'formdepth.normalStyle';
const SCULPT_KEY = 'formdepth.formsculptTarget';
const VIS_KEY = 'formdepth.formvisWhat';
const LOOK_EVERY = 15000;

const SEG = (name: string, label: string, items: Array<[string, string]>): string =>
  `<div class="st-seg" role="group" aria-label="${label}" data-seg="${name}">${items.map(([v, t]) => `<button type="button" data-value="${v}" aria-pressed="false">${t}</button>`).join('')}</div>`;

const BODY = `<p class="st-label">Camera</p>
<p class="st-note st-cam-note">Choose a depth map to see its camera</p>
<p class="st-label">Normal map</p>
${SEG('style', 'Normal map style', [['opengl', 'OpenGL'], ['directx', 'DirectX']])}
<div class="st-row"><span class="st-note st-normal-note st-grow">From the model's normals, or worked out from the depth.</span><button class="ui-btn ui-btn-sm" type="button" data-normals>${icon('cube')}<span>Make</span></button></div>
<p class="st-label">Blender</p>
${SEG('blender', 'Send to Blender as', [['plane', 'Plane'], ['mesh', 'Mesh'], ['points', 'Points']])}
<div class="st-row"><span class="st-note st-blender-note st-grow">The FormDepth Link add-on brings it in.</span><button class="ui-btn ui-btn-sm ui-btn-ghost" type="button" data-addon title="Save the FormDepth Link add-on for Blender">Add-on</button><button class="ui-btn ui-btn-sm" type="button" data-blender>${icon('send')}<span>Send</span></button></div>
<p class="st-label">FormSculpt</p>
<div class="st-row"><span class="st-link-dot st-sculpt-dot" aria-hidden="true"></span><span class="st-note st-sculpt-note st-grow">Looking for FormSculpt's GoF folder</span></div>
<div class="st-row"><select class="ui-input st-grow" data-pick="sculpt" aria-label="GoF target"><option value="blender">For Blender</option><option value="unreal">For Unreal</option><option value="formsurface">For FormSurface</option><option value="any">For any app (OBJ)</option></select><button class="ui-btn ui-btn-sm" type="button" data-sculpt>${icon('send')}<span>Send with GoF</span></button></div>
<p class="st-label">FormVis</p>
<div class="st-row"><span class="st-link-dot st-vis-dot" aria-hidden="true"></span><span class="st-note st-vis-note st-grow">Looking for FormVis</span></div>
<div class="st-row"><select class="ui-input st-grow" data-pick="vis" aria-label="What to send to FormVis"><option value="depth">Depth map</option><option value="colour">Colour depth</option><option value="normals">Normal map</option><option value="mask">Mask matte</option><option value="picture">Picture</option></select><button class="ui-btn ui-btn-sm" type="button" data-vis>${icon('send')}<span>Send as a layer</span></button></div>`;

function seg(body: HTMLElement, name: string, key: string, fallback: string, changed: () => void): () => string {
  const host = q(body, `[data-seg="${name}"]`);
  let value = stored(key) ?? fallback;
  const paint = (): void => { for (const b of Array.from(host.querySelectorAll<HTMLButtonElement>('[data-value]'))) setAttr(b, 'aria-pressed', String(b.dataset.value === value)); };
  host.addEventListener('click', (e) => {
    const v = (e.target as HTMLElement).closest<HTMLElement>('[data-value]')?.dataset.value;
    if (!v || v === value) return;
    value = v;
    store(key, value);
    paint();
    changed();
  });
  paint();
  return () => value;
}

function pick(body: HTMLElement, name: string, key: string, fallback: string, changed: () => void): () => string {
  const select = q<HTMLSelectElement>(body, `[data-pick="${name}"]`);
  const kept = stored(key) ?? fallback;
  select.value = Array.from(select.options).some((o) => o.value === kept) ? kept : fallback;
  select.addEventListener('change', () => { store(key, select.value); changed(); });
  return () => select.value;
}

function say(node: HTMLElement, text: string): void {
  setText(node, text);
  setAttr(node, 'title', text);
}

onShellMounted(({ hosts }) => {
  const column = hosts.main.querySelector<HTMLElement>('.ui-ws-side');
  if (!column) return;
  const panel = new Panel('depth-links', 'Geometry and links');
  panel.body.innerHTML = BODY;
  panel.body.classList.add('st-links');
  const developPanel = column.querySelector('[data-panel="depth-develop"]');
  if (developPanel) developPanel.after(panel.root); else column.append(panel.root);
  arrange(column);
  const body = panel.body;
  const camNote = q(body, '.st-cam-note');
  const normalNote = q(body, '.st-normal-note');
  const blenderNote = q(body, '.st-blender-note');
  const sculptNote = q(body, '.st-sculpt-note');
  const visNote = q(body, '.st-vis-note');
  const normalsBtn = q<HTMLButtonElement>(body, '[data-normals]');
  const blenderBtn = q<HTMLButtonElement>(body, '[data-blender]');
  const sculptBtn = q<HTMLButtonElement>(body, '[data-sculpt]');
  const visBtn = q<HTMLButtonElement>(body, '[data-vis]');
  let sculpt: LinkStatus = { running: false };
  let busy = false;
  let cameraFor = '';

  const result = () => projectStore.results(selectedItem()).find((r) => r.id === shownResult() && !r.video);

  const paint = (): void => {
    const item = selectedItem();
    const found = result();
    setDisabled(normalsBtn, busy || !found);
    setDisabled(blenderBtn, busy || !found);
    setDisabled(sculptBtn, busy || !found || !sculpt.folder);
    const visWhat = visChoice();
    const needs = visWhat === 'picture' ? Boolean(item) : visWhat === 'mask' ? Boolean(selectedMask(item)) : visWhat === 'normals' ? Boolean(found?.normalMap) : Boolean(found);
    setDisabled(visBtn, busy || !needs);
  };

  const style = seg(body, 'style', STYLE_KEY, 'opengl', paint);
  const blenderWhat = seg(body, 'blender', BLENDER_KEY, 'plane', paint);
  const target = pick(body, 'sculpt', SCULPT_KEY, 'blender', paint);
  const visChoice = pick(body, 'vis', VIS_KEY, 'depth', paint);

  const showCamera = (): void => {
    const item = selectedItem();
    const found = result();
    const key = found ? `${item}|${found.id}|${found.at}` : '';
    if (key === cameraFor) return;
    cameraFor = key;
    if (!found) { say(camNote, 'Choose a depth map to see its camera'); return; }
    void depthApi.depthCamera(item, found.id).then((c) => {
      if (cameraFor !== key) return;
      const from = c.camera.source === 'moge' ? 'estimated by MoGe-2' : c.camera.source === 'exif' ? "from the picture's focal length" : 'a 26 mm guess';
      say(camNote, `${c.camera.fovX.toFixed(1)} deg across, ${c.lensMm.toFixed(1)} mm on 36 mm film, ${from}`);
    }).catch(() => { if (cameraFor === key) say(camNote, 'No camera for this map'); });
    say(normalNote, found.normalMap ? `Made ${found.normalMap.style === 'directx' ? 'DirectX' : 'OpenGL'} from the ${found.normalMap.source === 'model' ? "model's normals" : 'depth'}` : found.normals ? "This model gives its own normals." : 'Worked out from the depth map.');
  };

  const sending = (button: HTMLButtonElement, work: () => Promise<void>): void => {
    busy = true;
    paint();
    void work().catch(noticeError).finally(() => { busy = false; paint(); });
    button.blur();
  };

  normalsBtn.addEventListener('click', () => sending(normalsBtn, async () => {
    const found = result();
    if (!found) return;
    say(normalNote, 'Making the normal map');
    const r = await depthApi.depthNormals({ item: selectedItem(), result: found.id, style: style() });
    say(normalNote, `Made ${r.normalMap.style === 'directx' ? 'DirectX' : 'OpenGL'} from the ${r.normalMap.source === 'model' ? "model's normals" : 'depth'}, in the result's developed folder`);
  }));

  blenderBtn.addEventListener('click', () => sending(blenderBtn, async () => {
    const found = result();
    if (!found) return;
    const what = blenderWhat();
    const params: Record<string, unknown> = { item: selectedItem(), result: found.id, what, ...adjustSettings() };
    const cut = maskChoice(selectedItem());
    if (cut && what !== 'plane') Object.assign(params, { mask: cut.mask, mask_mode: cut.mask_mode });
    say(blenderNote, 'Getting it ready for Blender');
    await depthApi.sendBlender(params);
    say(blenderNote, `Sent as a ${what === 'points' ? 'point cloud' : what}: Import Latest, or Live, in Blender`);
  }));

  q(body, '[data-addon]').addEventListener('click', () => {
    void depthApi.blenderAddon().then((zip) => {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(zip);
      link.download = `formdepth_link-${VERSION}.zip`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 4000);
      notice('Saved the add-on: in Blender, Preferences, Extensions, Install from Disk.');
    }).catch(noticeError);
  });

  sculptBtn.addEventListener('click', () => sending(sculptBtn, async () => {
    const found = result();
    if (!found) return;
    const params: Record<string, unknown> = { item: selectedItem(), result: found.id, target: target(), ...adjustSettings() };
    const cut = maskChoice(selectedItem());
    if (cut) Object.assign(params, cut);
    say(sculptNote, 'Writing the mesh into GoF');
    const r = await depthApi.sendFormsculpt(params);
    const handed = r.formsurface ? (r.formsurface.loaded ? ' and loaded in FormSurface' : ', waiting for FormSurface') : '';
    say(sculptNote, `In GoF${handed}: ${r.path.split(/[\\/]/).pop() ?? ''}`);
  }));

  visBtn.addEventListener('click', () => sending(visBtn, async () => {
    const what = visChoice();
    const found = result();
    const params: Record<string, unknown> = { item: selectedItem(), what };
    if (found && what !== 'picture' && what !== 'mask') params.result = found.id;
    if (what === 'mask') params.mask = selectedMask(selectedItem());
    const r = await depthApi.sendFormvis(params);
    say(visNote, r.status === 'asking' ? 'FormVis is asking you to allow it' : r.note);
  }));

  const lookSculpt = (): void => {
    void depthApi.formsculptStatus().then((s) => {
      sculpt = s;
      setClass(q(body, '.st-sculpt-dot'), 'is-on', s.running);
      say(sculptNote, s.running ? 'FormSculpt is running; its GoF folder is ready' : `FormSculpt is not running; sends wait in ${s.folder ?? 'its GoF folder'}`);
      paint();
    }).catch(() => undefined);
  };
  const lookVis = (): void => {
    void depthApi.formvisStatus().then((s) => {
      setClass(q(body, '.st-vis-dot'), 'is-on', s.running && Boolean(s.allowed));
      say(visNote, !s.running ? 'FormVis is not running; files wait in the hand-off folder' : s.allowed ? 'FormVis is running and takes layers' : 'FormVis is running; allow outside agents there to send layers');
      paint();
    }).catch(() => undefined);
  };

  live.on('bridge', (msg) => {
    if (msg.app !== 'formvis') return;
    const status = String(msg.status ?? '');
    if (status === 'sent') { notice(`Sent ${String(msg.label ?? '')} to FormVis.`); say(visNote, 'FormVis took it'); }
    if (status === 'failed') { noticeError(new Error(String(msg.error ?? 'FormVis did not take it.'))); lookVis(); }
  });
  window.setInterval(() => { lookSculpt(); lookVis(); }, LOOK_EVERY);
  lookSculpt();
  lookVis();
  const changed = (): void => { showCamera(); paint(); };
  onSelect(changed);
  onResult(changed);
  onMasks(paint);
  projectStore.onChange(changed);
  changed();
});
