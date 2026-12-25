import { depthApi, type ProjectItem } from '../io/depth-api';
import { Dialog } from './dialogs';
import { el, setText } from './dom';
import { noticeError } from './notice';
import { projectStore } from './project-store';

const remove = (id: string): void => { void depthApi.removeItem(id).catch(noticeError); };

class RemoveDialog extends Dialog {
  private readonly text = el<HTMLParagraphElement>('<p class="ui-note"></p>');
  private readonly cancel = el<HTMLButtonElement>('<button class="ui-btn" type="button">Cancel</button>');
  private item = '';

  constructor() {
    super('Remove from the project');
    const yes = el<HTMLButtonElement>('<button class="ui-btn ui-btn-danger" type="button">Remove</button>');
    this.cancel.addEventListener('click', () => this.close());
    yes.addEventListener('click', () => { this.close(); remove(this.item); });
    this.body.append(this.text);
    this.foot.append(this.cancel, yes);
  }

  ask(item: ProjectItem, maps: number, masks: number): void {
    this.item = item.id;
    const parts = [maps ? `${maps} depth ${maps === 1 ? 'map' : 'maps'}` : '', masks ? `${masks} ${masks === 1 ? 'mask' : 'masks'}` : ''].filter(Boolean);
    setText(this.text, `Remove ${item.name}? Its ${parts.join(' and ')}, with every file made from ${maps + masks === 1 ? 'it' : 'them'}, will be deleted. This cannot be undone. Your original file elsewhere is not touched.`);
    this.open(this.cancel);
  }
}

let dialog: RemoveDialog | null = null;

export function askRemoveItem(id: string): void {
  const item = projectStore.item(id);
  const maps = projectStore.results(id).length;
  const masks = projectStore.masks(id).length;
  if (!item || (!maps && !masks)) { remove(id); return; }
  dialog ??= new RemoveDialog();
  dialog.ask(item, maps, masks);
}
