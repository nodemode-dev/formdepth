import { loadProviders, onProviders, providerModels, saveProviders, setProviderKey, type Provider, type ProviderState } from '../io/providers';
import { el, patchList, q, setDisabled, setHidden, setText } from './dom';
import { A, fill } from './suite-strings';

const P = A.providers;

const setValue = (input: HTMLInputElement | HTMLSelectElement, value: string): void => {
  if (input.value !== value && document.activeElement !== input) input.value = value;
};

const option = (): HTMLElement => document.createElement('option');

const row = (label: string, note: string, control: HTMLElement): HTMLElement => {
  const node = el(`<div class="ui-prefs-row"><div class="ui-prefs-field"><span></span></div><p class="ui-prefs-note"></p></div>`);
  setText(q(node, '.ui-prefs-field > span'), label);
  q(node, '.ui-prefs-field').append(control);
  setText(q(node, '.ui-prefs-note'), note);
  return node;
};

const inline = (...parts: HTMLElement[]): HTMLElement => {
  const box = el('<div class="ui-prefs-inline"></div>');
  box.append(...parts);
  return box;
};

/** Preferences, Providers: the language model the Assistant uses (the C2 presets or your own), its address, model and key. */
export function mountProviders(host: HTMLElement): void {
  const toggle = el(`<label class="ui-prefs-field ui-prefs-check"><span></span><input type="checkbox"></label>`);
  setText(q(toggle, 'span'), P.on.label);
  const on = q<HTMLInputElement>(toggle, 'input');
  const pick = el<HTMLSelectElement>('<select class="ui-input"></select>');
  const name = el<HTMLInputElement>('<input class="ui-input" type="text" spellcheck="false" autocomplete="off" maxlength="80">');
  const address = el<HTMLInputElement>('<input class="ui-input" type="url" spellcheck="false" autocomplete="off">');
  const model = el<HTMLInputElement>('<input class="ui-input" type="text" spellcheck="false" autocomplete="off" list="ui-provider-models">');
  const listed = el<HTMLDataListElement>('<datalist id="ui-provider-models"></datalist>');
  const load = el<HTMLButtonElement>('<button class="ui-btn" type="button"></button>');
  const key = el<HTMLInputElement>('<input class="ui-input" type="password" spellcheck="false" autocomplete="off">');
  const saveKey = el<HTMLButtonElement>('<button class="ui-btn" type="button"></button>');
  const clearKey = el<HTMLButtonElement>('<button class="ui-btn" type="button"></button>');
  const add = el<HTMLButtonElement>('<button class="ui-btn" type="button"></button>');
  const remove = el<HTMLButtonElement>('<button class="ui-btn" type="button"></button>');
  const keySaid = el('<p class="ui-prefs-note" role="status"></p>');
  const said = el('<p class="ui-prefs-note" role="status"></p>');
  for (const [node, words] of [[pick, P.pick.label], [name, P.name.label], [address, P.address.label], [model, P.model.label], [key, P.key.label]] as const) node.setAttribute('aria-label', words);
  for (const [node, words] of [[load, P.load], [saveKey, P.saveKey], [clearKey, P.clearKey], [add, P.add], [remove, P.remove]] as const) setText(node, words);
  const nameRow = row(P.name.label, P.name.note, name);
  const lead = el('<p class="ui-prefs-note"></p>');
  setText(lead, P.lead);
  host.append(
    lead,
    toggle,
    el(`<p class="ui-prefs-note">${P.on.note}</p>`),
    row(P.pick.label, P.pick.note, pick),
    nameRow,
    row(P.address.label, P.address.note, address),
    row(P.model.label, P.model.note, inline(model, load, listed)),
    row(P.key.label, P.key.note, inline(key, saveKey, clearKey)),
    keySaid,
    inline(add, remove),
    said,
  );
  let state: ProviderState | null = null;
  const fail = (err: unknown): void => setText(said, err instanceof Error ? err.message : String(err));
  const current = (): Provider | undefined => state?.providers.list.find((p) => p.id === pick.value);

  const paint = (s: ProviderState): void => {
    state = s;
    if (on.checked !== s.assistant.enabled) on.checked = s.assistant.enabled;
    patchList(pick, s.providers.list, {
      key: (p) => p.id,
      create: option,
      update: (node, p) => {
        const o = node as HTMLOptionElement;
        if (o.value !== p.id) o.value = p.id;
        setText(o, p.name || p.id);
      },
    });
    if (pick.value !== s.providers.active) pick.value = s.providers.active;
    const p = current();
    if (!p) return;
    const local = p.kind === 'custom' || !!s.presets.find((x) => x.id === p.id)?.local;
    setHidden(nameRow, p.kind !== 'custom');
    setHidden(remove, p.kind !== 'custom');
    setValue(name, p.name);
    setValue(address, p.base_url);
    if (address.readOnly === local) address.readOnly = !local;
    setValue(model, p.model);
    const k = s.keys.find((x) => x.id === p.id);
    const where = k?.kept === 'keychain' ? P.inKeychain : P.inFile;
    setText(keySaid, k?.error ? k.error : !k?.present ? P.noKey : k.last4 ? fill(P.ending, { said: where, last4: k.last4 }) : where);
    setDisabled(clearKey, !k?.present);
  };

  const store = async (change: (p: Provider) => void): Promise<void> => {
    if (!state) return;
    const list = state.providers.list.map((p) => ({ ...p }));
    const p = list.find((x) => x.id === pick.value);
    if (p) change(p);
    try {
      await saveProviders({ providers: { active: pick.value, list } });
      setText(said, '');
    } catch (err) {
      fail(err);
    }
  };

  on.addEventListener('change', () => { void saveProviders({ assistant: { enabled: on.checked } }).catch(fail); });
  pick.addEventListener('change', () => {
    listed.replaceChildren();
    void store(() => undefined);
  });
  name.addEventListener('change', () => void store((p) => { p.name = name.value.trim(); }));
  address.addEventListener('change', () => { if (!address.readOnly) void store((p) => { p.base_url = address.value.trim(); }); });
  model.addEventListener('change', () => void store((p) => { p.model = model.value.trim(); }));
  load.addEventListener('click', () => {
    const p = current();
    if (!p) return;
    setText(said, P.asking);
    void providerModels(p.id).then((got) => {
      patchList(listed, got, {
        key: (m) => m,
        create: option,
        update: (node, m) => {
          const o = node as HTMLOptionElement;
          if (o.value !== m) o.value = m;
        },
      });
      setText(said, got.length ? fill(P.loaded, { n: got.length }) : P.none);
    }, fail);
  });
  saveKey.addEventListener('click', () => {
    const p = current();
    if (!p || !key.value.trim()) return;
    void setProviderKey(p.id, key.value).then(() => {
      key.value = '';
      setText(said, '');
    }, fail);
  });
  key.addEventListener('keydown', (e) => { if (e.key === 'Enter') saveKey.click(); });
  clearKey.addEventListener('click', () => {
    const p = current();
    if (p) void setProviderKey(p.id, '').catch(fail);
  });
  add.addEventListener('click', () => {
    if (!state) return;
    const used = new Set(state.providers.list.map((p) => p.id));
    let n = 1;
    while (used.has(`custom-${n}`)) n++;
    const id = `custom-${n}`;
    const list = [...state.providers.list, { id, kind: 'custom' as const, name: fill(P.own, { n }), base_url: '', model: '', key_ref: `provider:${id}` }];
    void saveProviders({ providers: { active: id, list } }).catch(fail);
  });
  remove.addEventListener('click', () => {
    const p = current();
    if (!state || p?.kind !== 'custom') return;
    const list = state.providers.list.filter((x) => x.id !== p.id);
    void setProviderKey(p.id, '')
      .catch(() => undefined)
      .then(() => saveProviders({ providers: { active: list[0]?.id ?? '', list } }))
      .catch(fail);
  });
  onProviders(paint);
  void loadProviders().catch(fail);
}
