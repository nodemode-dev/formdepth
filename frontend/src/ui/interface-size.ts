import { commands } from './commands';
import { noticeError } from './notice';
import { scaleChord, syncScale, zoomIn, zoomOut, zoomReset } from './ui-scale';

const quietly = (step: () => Promise<number>): void => { step().catch(noticeError); };

commands.add(
  { id: 'view.ui_zoom_in', title: 'Zoom In', summary: 'Make the whole interface larger by 10%, up to 200%. Preferences, Appearance has the sizes. The picture keeps its own zoom on the wheel.', icon: 'zoomIn', group: 'Window', keys: 'Mod+=', run: () => quietly(zoomIn) },
  { id: 'view.ui_zoom_out', title: 'Zoom Out', summary: 'Make the whole interface smaller by 10%, down to 50%. Preferences, Appearance has the sizes.', icon: 'zoomOut', group: 'Window', keys: 'Mod+-', run: () => quietly(zoomOut) },
  { id: 'view.ui_actual', title: 'Actual Size', summary: 'Put the interface back to 100%.', icon: 'actualSize', group: 'Window', keys: 'Mod+0', run: () => quietly(zoomReset) },
);

window.addEventListener('keydown', (e) => {
  if (!e.defaultPrevented && scaleChord(e)) e.preventDefault();
});

void syncScale();
