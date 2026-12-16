export type FormFactor = 'desktop' | 'tablet' | 'phone';

interface Platform { os?: string; form?: string; keyboard?: boolean }
export interface AndroidBridge {
  termuxProbe(token: string): void;
  termuxAllow(token: string): void;
  termuxStart(token: string, id: string): void;
}

type Holder = Window & {
  __FORM_PLATFORM__?: Platform;
  FormdepthAndroid?: AndroidBridge;
  __formdepthAndroidDone?: (token: string, text: string) => void;
  __formdepthOpen?: (paths: string[]) => void;
};

const holder = window as Holder;
const waiting = new Map<string, (text: string) => void>();
let serial = 0;

export const onAndroid = (): boolean => holder.__FORM_PLATFORM__?.os === 'android';

/** desktop with a mouse on a wide window (DeX, Chromebooks), tablet from 600dp, phone below. */
export function formFactor(): FormFactor {
  const form = holder.__FORM_PLATFORM__?.form;
  return form === 'desktop' || form === 'tablet' ? form : 'phone';
}

export const bridge = (): AndroidBridge | null => (onAndroid() ? holder.FormdepthAndroid ?? null : null);

/** One call to the app's bridge; the answer comes back through __formdepthAndroidDone with the same token. */
export function ask(send: (token: string) => void, limit = 600000): Promise<string> {
  const token = `t${++serial}`;
  return new Promise<string>((resolve) => {
    const timer = window.setTimeout(() => {
      waiting.delete(token);
      resolve('');
    }, limit);
    waiting.set(token, (text) => {
      window.clearTimeout(timer);
      resolve(text);
    });
    send(token);
  });
}

/** The 3D view needs WebGL2; on a device whose WebView has none it says so instead of failing. */
export const noView = (): boolean => document.documentElement.dataset.render === 'none';

/** Sets up what the Android app calls into: pictures handed over by other apps, the bridge's answers, the form factor
 * (set before the first paint by index.html, followed here when the window or its devices change) and the renderer. */
export function startAndroid(add: (path: string) => void): void {
  if (!onAndroid()) return;
  const root = document.documentElement;
  holder.__formdepthAndroidDone = (token, text) => {
    const done = waiting.get(token);
    waiting.delete(token);
    done?.(text);
  };
  holder.__formdepthOpen = (paths) => {
    if (Array.isArray(paths)) for (const p of paths) if (typeof p === 'string') add(p);
  };
  window.addEventListener('form-platform', () => {
    const form = formFactor();
    if (root.getAttribute('data-form') !== form) root.setAttribute('data-form', form);
  });
  void import('./infer').then((m) => m.startInfer());
  const gl = document.createElement('canvas').getContext('webgl2');
  root.setAttribute('data-render', gl ? 'webgl2' : 'none');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
}
