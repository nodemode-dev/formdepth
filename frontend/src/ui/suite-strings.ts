/** Interface text the suite sprint adds (agents, providers, the Assistant, menus, the titlebar and Android). FormDepth
 * ships in English only, so English is every language it ships; a later translation fills a copy of this table. */
export const A = {
  programs: { claude: 'Claude Code', codex: 'Codex', opencode: 'OpenCode', grok: 'Grok Build', cursor: 'Cursor', antigravity: 'Antigravity', ollama: 'Ollama' } as Record<string, string>,
  dock: {
    title: 'Agent Dock',
    summary: 'Show or hide the agent dock ({chord}): a terminal, Claude Code, Codex, OpenCode, Grok Build, Cursor, Antigravity, Ollama and the Assistant with FormDepth connected. Tabs keep running while it is hidden.',
    newTab: { title: 'New Terminal Tab', summary: 'Open a new shell tab in the agent dock.' },
    install: { title: 'Install {name}', summary: 'Run the maker\'s install command for {name} in a new terminal tab of the agent dock, the command shown, and open {name} when it is done.' },
    lead: 'A terminal, Claude Code, Codex, OpenCode, Grok Build, Cursor, Antigravity and Ollama in the window, each connected to FormDepth.',
  },
  home: {
    agents: 'Blender through the FormDepth Link add-on, FormSculpt through its GoF folder, FormVis as layers and FormVFX both ways, and Claude Code, Codex, OpenCode, Grok Build, Cursor or Antigravity doing all of it over MCP, asking you first.',
    nav: 'Claude Code, Codex, OpenCode, Grok Build, Ollama',
  },
  providers: {
    section: 'Providers',
    cmd: { title: 'Providers...', summary: 'Choose the language model the Assistant uses: OpenCode, OpenCode Go, Anthropic, OpenAI, xAI, Google, OpenRouter, Ollama, LM Studio or a provider of your own, with its address, model and key.' },
    lead: 'The Assistant asks the model you choose here to work through FormDepth\'s own commands. Keys stay in the system keychain, or encrypted in a file only you can read where there is none, and go only to the provider they belong to.',
    on: { label: 'Turn on the Assistant', note: 'Off at first. When on, the agent dock has an Assistant tab.' },
    pick: { label: 'Provider', note: 'The presets, and any provider of your own.' },
    name: { label: 'Name', note: 'What your own provider is called here.' },
    address: { label: 'Address', note: 'Its OpenAI-compatible address. Only Ollama, LM Studio and your own providers can change it.' },
    model: { label: 'Model', note: 'Type a model id, or load the provider\'s list and pick one.' },
    load: 'Load Models',
    key: { label: 'Key', note: 'Saved as you press Save Key; never shown again.' },
    saveKey: 'Save Key',
    clearKey: 'Clear Key',
    add: 'Add Your Own Provider',
    remove: 'Remove This Provider',
    own: 'Provider {n}',
    noKey: 'No key saved',
    inKeychain: 'Key saved in the system keychain',
    inFile: 'Key saved encrypted in a file only you can read',
    ending: '{said}, ending {last4}',
    asking: 'Asking the provider for its models',
    loaded: '{n} models loaded',
    none: 'The provider listed no models',
  },
  assistant: {
    tab: 'Assistant',
    cmd: { title: 'Assistant', summary: 'Open the Assistant tab of the agent dock, where the model chosen in Preferences, Providers works through FormDepth\'s own commands.' },
    off: 'The Assistant is off. Turn it on in Preferences, Providers.',
    open: 'Open Providers',
    ask: 'Ask',
    placeholder: 'Ask the Assistant about your pictures and depth maps',
    done: 'Done',
    failed: 'failed',
  },
  menus: {
    file: 'File',
    edit: 'Edit',
    view: 'View',
    depth: 'Depth',
    video: 'Video',
    commands: 'Commands',
    window: 'Window',
    help: 'Help',
    noEngine: 'The engine has not sent its commands yet.',
  },
  titlebar: {
    title: 'Use the Desktop\'s Titlebar',
    summary: 'Linux: frame the window with your desktop\'s own titlebar and buttons, with FormDepth\'s menus in a row of their own under it, instead of FormDepth\'s own titlebar. Kept for the next start too.',
    pref: 'Use the desktop\'s titlebar (Linux)',
    note: 'On, your desktop draws the window\'s titlebar and buttons and FormDepth\'s menus sit in a row of their own under it. Off, FormDepth draws its own titlebar with the menus inside it.',
    group: 'Window frame',
    window: 'Window',
    minimize: 'Minimize',
    maximize: 'Maximize or Restore',
    close: 'Close',
  },
  outside: {
    lead: 'An agent outside this window is an AI program on this computer, such as Claude Code, Codex, OpenCode, Grok Build, Cursor or Antigravity started in a terminal, that reaches FormDepth through its MCP server. Reading your notes needs no answer; a change does.',
  },
};

/** Puts each {name} of a sentence in its place. */
export const fill = (text: string, values: Record<string, string | number>): string =>
  text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in values ? String(values[name]) : whole));
