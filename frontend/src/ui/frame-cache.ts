type Loader = () => Promise<Blob>;

interface Waiting { key: string; load: Loader; done: (b: ImageBitmap | null) => void }

export class FrameCache {
  private readonly kept = new Map<string, ImageBitmap>();
  private readonly asked = new Map<string, Promise<ImageBitmap | null>>();
  private readonly queue: Waiting[] = [];
  private busy = 0;
  private readonly listeners = new Set<(key: string) => void>();

  constructor(private readonly limit = 320, private readonly parallel = 4) {}

  peek(key: string): ImageBitmap | undefined {
    const b = this.kept.get(key);
    if (b) { this.kept.delete(key); this.kept.set(key, b); }
    return b;
  }

  has(key: string): boolean { return this.kept.has(key); }

  keys(): IterableIterator<string> { return this.kept.keys(); }

  onLoaded(fn: (key: string) => void): void { this.listeners.add(fn); }

  get(key: string, load: Loader, urgent = false): Promise<ImageBitmap | null> {
    const b = this.peek(key);
    if (b) return Promise.resolve(b);
    const known = this.asked.get(key);
    if (known) {
      if (urgent) this.promote(key);
      return known;
    }
    const p = new Promise<ImageBitmap | null>((done) => {
      const w = { key, load, done };
      if (urgent) this.queue.unshift(w); else this.queue.push(w);
    });
    this.asked.set(key, p);
    this.pump();
    return p;
  }

  forget(prefix: string): void {
    for (const k of Array.from(this.kept.keys())) if (k.startsWith(prefix)) { this.kept.get(k)?.close(); this.kept.delete(k); }
    for (let i = this.queue.length - 1; i >= 0; i--) if (this.queue[i].key.startsWith(prefix)) { const [w] = this.queue.splice(i, 1); this.asked.delete(w.key); w.done(null); }
  }

  drop(keep: (key: string) => boolean): void {
    for (let i = this.queue.length - 1; i >= 0; i--) if (!keep(this.queue[i].key)) { const [w] = this.queue.splice(i, 1); this.asked.delete(w.key); w.done(null); }
  }

  private promote(key: string): void {
    const i = this.queue.findIndex((w) => w.key === key);
    if (i > 0) this.queue.unshift(...this.queue.splice(i, 1));
  }

  private pump(): void {
    while (this.busy < this.parallel && this.queue.length) {
      const w = this.queue.shift() as Waiting;
      this.busy++;
      void w.load()
        .then((blob) => createImageBitmap(blob))
        .then((bmp) => {
          this.kept.set(w.key, bmp);
          while (this.kept.size > this.limit) {
            const oldest = this.kept.keys().next().value as string;
            this.kept.get(oldest)?.close();
            this.kept.delete(oldest);
          }
          w.done(bmp);
          for (const fn of this.listeners) fn(w.key);
        })
        .catch(() => w.done(null))
        .finally(() => { this.asked.delete(w.key); this.busy--; this.pump(); });
    }
  }
}
