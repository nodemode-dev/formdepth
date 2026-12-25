import { depthApi, type DepthResultEntry, type MaskRecord, type ProjectItem, type ProjectSnapshot } from '../io/depth-api';
import { live } from '../io/live';
import { noticeError } from './notice';

class ProjectStore {
  private current: ProjectSnapshot = { revision: -1, items: [], results: {}, folder: '' };
  private loading = false;
  private again = false;
  private told = false;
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
        if (next.damaged && !this.told && live.state === 'open') {
          this.told = true;
          noticeError(new Error(next.damaged === 'project.json'
            ? 'FormDepth could not read project.json and could not set it aside, so nothing will be saved over it.'
            : `FormDepth could not read this project. The old file was kept as ${next.damaged} in the project folder.`));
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
