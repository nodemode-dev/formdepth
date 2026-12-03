import { onShellMounted } from '../app';
import { depthApi } from '../io/depth-api';
import { commands } from './commands';
import { anyDialogOpen } from './dialogs';
import { el, setClass } from './dom';
import { notice, noticeError } from './notice';
import { select } from './workspace';

const ACCEPT = '.png,.jpg,.jpeg,.webp,.bmp,.tif,.tiff';
const PICTURE = /\.(png|jpe?g|webp|bmp|tiff?)$/i;

let busy = false;

export async function addFiles(files: File[]): Promise<void> {
  const pictures = files.filter((f) => PICTURE.test(f.name));
  const skipped = files.length - pictures.length;
  if (!pictures.length) {
    if (files.length) notice(`None of the ${files.length} files is a picture FormDepth reads (PNG, JPEG, WebP, BMP, TIFF).`);
    return;
  }
  if (busy) { notice('Pictures are still being added; drop these again in a moment.'); return; }
  busy = true;
  commands.run('view.workspace');
  let added = 0;
  let first = '';
  try {
    for (const file of pictures) {
      try {
        const item = await depthApi.upload(file);
        added++;
        first ||= item.id;
      } catch (err) {
        noticeError(err);
      }
    }
  } finally {
    busy = false;
  }
  if (first) select(first);
  if (added > 1 || skipped) notice(`Added ${added} ${added === 1 ? 'picture' : 'pictures'}${skipped ? `; ${skipped} other ${skipped === 1 ? 'file was' : 'files were'} left out` : ''}.`);
}

function chooser(folder: boolean): HTMLInputElement {
  const input = el<HTMLInputElement>(`<input type="file" multiple hidden${folder ? ' webkitdirectory' : ` accept="${ACCEPT}"`}>`);
  input.addEventListener('change', () => {
    const files = Array.from(input.files ?? []);
    input.value = '';
    void addFiles(files);
  });
  document.body.appendChild(input);
  return input;
}

onShellMounted(({ hosts }) => {
  const files = chooser(false);
  const folder = chooser(true);
  commands.add(
    { id: 'project.choose', title: 'Add Pictures', summary: 'Choose pictures to add to the project.', icon: 'upload', group: 'Project', keys: 'Mod+O', run: () => files.click() },
    { id: 'project.chooseFolder', title: 'Add a Folder of Pictures', summary: 'Choose a folder; every picture in it is added to the project.', icon: 'folder', group: 'Project', run: () => folder.click() },
  );

  let depth = 0;
  const carriesFiles = (e: DragEvent): boolean => Array.from(e.dataTransfer?.types ?? []).includes('Files');
  window.addEventListener('dragenter', (e) => {
    if (!carriesFiles(e) || anyDialogOpen()) return;
    e.preventDefault();
    depth++;
    setClass(hosts.root, 'is-drop-target', true);
  });
  window.addEventListener('dragover', (e) => {
    if (!carriesFiles(e) || anyDialogOpen()) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
  });
  window.addEventListener('dragleave', (e) => {
    if (!carriesFiles(e)) return;
    depth = Math.max(0, depth - 1);
    if (!depth) setClass(hosts.root, 'is-drop-target', false);
  });
  window.addEventListener('drop', (e) => {
    if (!carriesFiles(e)) return;
    e.preventDefault();
    depth = 0;
    setClass(hosts.root, 'is-drop-target', false);
    if (anyDialogOpen()) return;
    void addFiles(Array.from(e.dataTransfer?.files ?? []));
  });
});
