import type { DepthResultEntry, ProjectItem } from '../io/depth-api';
import { depthApi } from '../io/depth-api';
import { FrameCache } from './frame-cache';
import { projectStore } from './project-store';
import type { MaskMarks, StageTool, ViewMode } from './viewer';

export interface VideoState {
  item: ProjectItem | null;
  result: string;
  frame: number;
  inPoint: number;
  outPoint: number;
  playing: boolean;
  loop: boolean;
  mode: ViewMode;
  wipe: number;
  stamp: string;
  layer: number;
}

export interface VideoLayer {
  frame(n: number): Promise<ImageBitmap | null>;
  marks(): MaskMarks;
}

let layer: VideoLayer | null = null;
let tool: StageTool | null = null;

export const videoLayer = (): VideoLayer | null => layer;
export const videoTool = (): StageTool | null => tool;
export function setVideoLayer(next: VideoLayer | null): void { layer = next; setVideo({ layer: video.layer + 1 }); }
export function setVideoTool(next: StageTool | null): void { tool = next; }
export function bumpLayer(): void { setVideo({ layer: video.layer + 1 }); }

type Listener = (s: VideoState, changed: Set<keyof VideoState>) => void;

const listeners = new Set<Listener>();

export const video: VideoState = { item: null, result: '', frame: 0, inPoint: 0, outPoint: 0, playing: false, loop: true, mode: 'side', wipe: 0.5, stamp: '', layer: 0 };

export const frames = new FrameCache();

export const lastFrame = (): number => Math.max(0, (video.item?.frames ?? 1) - 1);

export const fps = (): number => video.item?.fps || 25;

export function videoResults(item = video.item): DepthResultEntry[] {
  return item ? (projectStore.snapshot.results[item.id] ?? []).filter((r) => r.video) : [];
}

export const shownVideoResult = (): DepthResultEntry | undefined => videoResults().find((r) => r.id === video.result);

export function hasDepth(frame: number, r = shownVideoResult()): boolean {
  return !!r && frame >= (r.first ?? 0) && frame <= (r.last ?? -1);
}

export const pictureKey = (item: string, n: number): string => `p:${item}:${n}`;
export const depthKey = (item: string, result: string, n: number): string => `d:${item}:${result}:${n}`;

export function wantPicture(n: number, urgent = false): Promise<ImageBitmap | null> {
  const item = video.item;
  if (!item) return Promise.resolve(null);
  return frames.get(pictureKey(item.id, n), () => depthApi.frame(item.id, n), urgent);
}

export function wantDepth(n: number, urgent = false): Promise<ImageBitmap | null> {
  const item = video.item;
  const r = shownVideoResult();
  if (!item || !r || !hasDepth(n, r)) return Promise.resolve(null);
  return frames.get(depthKey(item.id, r.id, n), () => depthApi.depthFrame(item.id, r.id, n), urgent);
}

export function setVideo(next: Partial<VideoState>): void {
  const changed = new Set<keyof VideoState>();
  for (const k of Object.keys(next) as Array<keyof VideoState>) {
    if (video[k] !== next[k]) { (video as unknown as Record<string, unknown>)[k] = next[k]; changed.add(k); }
  }
  if (!changed.size) return;
  const last = lastFrame();
  if (video.frame > last) video.frame = last;
  if (video.frame < 0) video.frame = 0;
  for (const fn of listeners) fn(video, changed);
}

export const onVideo = (fn: Listener): void => { listeners.add(fn); };
