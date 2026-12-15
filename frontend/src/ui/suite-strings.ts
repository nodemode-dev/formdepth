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
  outside: {
    lead: 'An agent outside this window is an AI program on this computer, such as Claude Code, Codex, OpenCode, Grok Build, Cursor or Antigravity started in a terminal, that reaches FormDepth through its MCP server. Reading your notes needs no answer; a change does.',
  },
};

/** Puts each {name} of a sentence in its place. */
export const fill = (text: string, values: Record<string, string | number>): string =>
  text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in values ? String(values[name]) : whole));
