import { depthApi, type ModelEntry } from '../io/depth-api';
import { live } from '../io/live';

export interface ModelProgress { status: string; have: number; size: number; error?: string }

class ModelStore {
  private list: ModelEntry[] = [];
  private loaded = false;
  private loading = false;
  private again = false;
  private readonly listeners = new Set<(models: ModelEntry[]) => void>();
  private readonly progressListeners = new Set<(id: string, p: ModelProgress) => void>();

  get models(): ModelEntry[] { return this.list; }
  get ready(): boolean { return this.loaded; }

  find(id: string): ModelEntry | undefined { return this.list.find((m) => m.id === id); }

  onChange(fn: (models: ModelEntry[]) => void): void { this.listeners.add(fn); }

  onProgress(fn: (id: string, p: ModelProgress) => void): void { this.progressListeners.add(fn); }

  start(): void {
    live.on('model', (msg) => {
      const id = String(msg.id ?? '');
      const p: ModelProgress = { status: String(msg.status ?? ''), have: Number(msg.have ?? 0), size: Number(msg.size ?? 0) };
      if (typeof msg.error === 'string') p.error = msg.error;
      for (const fn of this.progressListeners) fn(id, p);
      if (p.status !== 'downloading') void this.load();
    });
    live.on('runtime', (msg) => { if (msg.status !== 'installing') void this.load(); });
    live.onState((s) => { if (s === 'open') void this.load(); });
    void this.load();
  }

  async load(): Promise<void> {
    if (this.loading) { this.again = true; return; }
    this.loading = true;
    try {
      do {
        this.again = false;
        try {
          this.list = await depthApi.models();
          this.loaded = true;
        } catch {
          return;
        }
        for (const fn of this.listeners) fn(this.list);
      } while (this.again);
    } finally {
      this.loading = false;
    }
  }
}

export const modelStore = new ModelStore();
