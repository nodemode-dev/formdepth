import { onShellMounted } from '../app';
import { api } from '../io/api';
import { live, type LinkState } from '../io/live';
import { VERSION } from '../version';
import { docStore } from './doc-store';
import { q, setAttr, setHidden, setText } from './dom';
import { onNotice, type NoticeAction, type Tone } from './notice';

const LINK: Record<LinkState, string> = { idle: 'Starting', connecting: 'Connecting to the engine', open: 'Engine connected', closed: 'Engine not reachable' };
const CLEAR_AFTER_MS = 6000;
const ACTION_MS = 15000;
const HEALTH_EVERY_MS = 15000;
const RESTART = 'The engine is running older code than is on disk: restart the app to use the new code.';

onShellMounted(({ hosts }) => {
  const bar = hosts.status;
  bar.innerHTML = '<span class="ui-status-link" data-state="idle"><span class="ui-status-dot"></span><span class="ui-status-link-text"></span></span><span class="ui-status-say"><span class="ui-status-message" role="status" aria-live="polite"></span><button class="ui-btn ui-status-act" type="button" hidden></button></span><span class="ui-status-rev"></span><span class="ui-status-version"></span>';
  const link = q(bar, '.ui-status-link');
  const linkText = q(bar, '.ui-status-link-text');
  const message = q(bar, '.ui-status-message');
  const act = q<HTMLButtonElement>(bar, '.ui-status-act');
  let acting: NoticeAction | null = null;
  let held: { text: string; tone: Tone; action: NoticeAction; until: number } | null = null;
  act.addEventListener('click', () => {
    const run = acting;
    held = null;
    rest();
    run?.run();
  });
  const rev = q(bar, '.ui-status-rev');
  setText(q(bar, '.ui-status-version'), `FormDepth ${VERSION}`);

  const paintLink = (s: LinkState): void => {
    setAttr(link, 'data-state', s);
    setText(linkText, LINK[s]);
  };
  paintLink(live.state);
  live.onState(paintLink);

  docStore.onChange(({ doc }) => setText(rev, `Revision ${doc.revision}`));

  let timer = 0;
  let stale = false;
  const offer = (action: NoticeAction | null): void => {
    acting = action;
    if (action) setText(act, action.label);
    setHidden(act, !action);
  };
  const show = (text: string, tone: Tone, action: NoticeAction | null, ms: number): void => {
    window.clearTimeout(timer);
    setAttr(message, 'data-tone', tone);
    setText(message, text);
    offer(action);
    if (ms > 0) timer = window.setTimeout(rest, ms);
  };
  function rest(): void {
    window.clearTimeout(timer);
    held = held && held.until > Date.now() ? held : null;
    if (held) { show(held.text, held.tone, held.action, held.until - Date.now()); return; }
    offer(null);
    setAttr(message, 'data-tone', stale ? 'warn' : 'info');
    setText(message, stale ? RESTART : '');
  }
  const say = (text: string, tone: Tone, action?: NoticeAction): void => {
    if (action) held = { text, tone, action, until: Date.now() + ACTION_MS };
    show(text, tone, action ?? null, action ? ACTION_MS : tone === 'error' ? 0 : CLEAR_AFTER_MS);
  };
  onNotice(({ text, tone, action }) => say(text, tone, action));
  docStore.onFailure(() => say('The notes could not be read from the engine.', 'error'));
  live.onState((s) => { if (s === 'open' && message.dataset.tone === 'error') rest(); });

  const look = (): void => {
    if (live.state !== 'open') return;
    void api.health().then((h) => {
      const now = h.restart === true;
      if (now === stale) return;
      stale = now;
      if (message.dataset.tone === 'warn' || message.textContent === '') rest();
    }, () => undefined);
  };
  live.onState((s) => { if (s === 'open') look(); });
  window.setInterval(look, HEALTH_EVERY_MS);
});
