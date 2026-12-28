import { depthApi, type DepthResultEntry, type MaskRecord, type ProjectItem, type ProjectSnapshot } from '../io/depth-api';
import { live } from '../io/live';
import { notice, noticeError } from './notice';

const UNREAD = 'project.json';
const RETRY_MS = 5000;

class ProjectStore {
  private current: ProjectSnapshot = { revision: -1, items: [], results: {}, folder: '' };
  private loading = false;
  private again = false;
  private told = '';
  private timer = 0;
  private readonly listeners = new Set<(p: ProjectSnapshot) => void>();

  get snapshot(): ProjectSnapshot { return this.current; }

  item(id: string): ProjectItem | undefined { return this.current.items.find((i) => i.id === id); }

  results(id: string): DepthResultEntry[] { return this.current.results[id] ?? []; }
  masks(id: string): MaskRecord[] { return this.current.masks?.[id] ?? []; }

  onChange(fn: (p: ProjectSnapshot) => void): void { this.listeners.add(fn); }

  start(): void {
    live.on('project', (msg) => { if (msg.revision !== this.current.revision) void this.load(); });
    live.onState((s) => { if (s === 'open') void this.load(); });
    void this.load();
  }

  async load(): Promise<void> {
    if (this.loading) { this.again = true; return; }
    this.loading = true;
    try {
      do {
        this.again = false;
        let next: ProjectSnapshot;
        try { next = await depthApi.project(); } catch { return; }
        const damaged = next.damaged ?? '';
        window.clearTimeout(this.timer);
        if (damaged === UNREAD) this.timer = window.setTimeout(() => { void this.load(); }, RETRY_MS);
        if (damaged !== this.told && live.state === 'open') {
          if (damaged === UNREAD) noticeError(new Error('FormDepth could not read project.json, so it saves nothing over it and keeps trying. If this stays, close whatever holds the file.'));
          else if (damaged) noticeError(new Error(`FormDepth could not read this project. The old file was kept as ${damaged} in the project folder.`));
          else if (this.told === UNREAD) notice('FormDepth can read the project again.', 'ok');
          this.told = damaged;
        }
        if (next.revision === this.current.revision) continue;
        this.current = next;
        for (const fn of this.listeners) fn(next);
      } while (this.again);
    } finally {
      this.loading = false;
    }
  }
}

export const projectStore = new ProjectStore();
