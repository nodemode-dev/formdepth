import { VERSION } from '../version';
import { commands } from './commands';
import { Dialog } from './dialogs';
import { el } from './dom';

let dialog: Dialog | null = null;

function about(): Dialog {
  if (dialog) return dialog;
  const d = new Dialog('About FormDepth', 'about');
  d.body.appendChild(el(`<div class="ui-about"><img class="ui-about-mark" src="/formdepth-icon.png" alt="" width="64" height="64"><div class="ui-about-text"><div class="ui-about-name">FormDepth</div><div class="ui-about-version">Version ${VERSION}</div><div class="ui-about-by">by nodemode.ai</div></div></div>`));
  d.body.appendChild(el('<p class="ui-about-note">Depth maps, masks and 3D from pictures and video, made on your own computer. Apache License 2.0; every model, library and font it uses is listed in NOTICE.md with its licence.</p>'));
  const done = el<HTMLButtonElement>('<button class="ui-btn ui-btn-primary" type="button">Done</button>');
  done.addEventListener('click', () => d.close());
  d.foot.appendChild(done);
  dialog = d;
  return d;
}

commands.add({ id: 'app.about', title: 'About FormDepth', summary: "FormDepth's version, maker and licence.", icon: 'info', group: 'Window', run: () => about().open() });
