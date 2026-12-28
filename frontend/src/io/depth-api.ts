import { ApiError, call, keyHeaders } from './api';

export interface ModelFile { path: string; size: number; sha256: string }
export interface ModelEntry {
  id: string; title: string; family: string; runner: string; repo: string; revision: string;
  group: 'free' | 'choice'; licence: string; licenceUrl: string; card: string; size: number;
  files: ModelFile[]; summary: string; inputSize: number; metric: boolean; note: string;
  installed: boolean; have: number; folder: string; accepted: boolean; downloading: boolean;
  task?: 'depth' | 'mask'; videoOnly?: boolean; geometry?: boolean;
  needs?: 'onnx' | 'torch'; runtimeReady?: boolean;
}
export interface Camera { fx: number; fy: number; cx: number; cy: number; focalPx: number; fovX: number; fovY: number; width: number; height: number; source: string }
export interface NormalMapRecord { file: string; style: string; bits: number; source: 'model' | 'depth'; at: string }
export interface LinkStatus { running: boolean; url?: string | null; version?: string; allowed?: boolean; live?: boolean; folder?: string; source?: string; objects?: number }
export interface MaskTrack { first: number; last: number; start: number; how: string; model: string; seconds: number }
export interface MaskRecord {
  id: string; name: string; model: string; frame: number; points: Array<[number, number, boolean]>; box: [number, number, number, number] | null;
  score: number; seconds: number; size: [number, number]; area: number; invert: boolean; grow: number; feather: number; at: string; track?: MaskTrack;
}
export interface MaskPrompt { points: Array<[number, number, boolean]>; box: [number, number, number, number] | null; frame: number; model?: string }
export interface ProjectItem {
  id: string; name: string; file: string; width: number; height: number; added: string;
  kind?: 'picture' | 'video'; fps?: number; frames?: number; duration?: number; codec?: string;
}
export interface DepthResultEntry {
  id: string; model: string; files: Record<string, string>; kind: string; unit: string; low: number; high: number;
  filled: number; seconds: number; inputSize: number; size: number[]; preview: string; nearWhite: boolean; at: string;
  video?: boolean; first?: number; last?: number; fps?: number; temporal?: number;
  normals?: string; normalMap?: NormalMapRecord; extra?: { camera?: Camera; focalGuessed?: boolean; valid?: number };
}
export interface ProjectSnapshot { revision: number; items: ProjectItem[]; results: Record<string, DepthResultEntry[]>; masks?: Record<string, MaskRecord[]>; folder: string; damaged?: string }
export interface ColourMap { name: string; group: 'default' | 'full'; stops: string[] }
export interface RuntimeReport {
  onnx: { present: boolean; version?: string; providers?: string[]; error?: string };
  torch: { present: boolean; version?: string; device?: string; gpu?: string; error?: string; installing?: boolean };
  imaging: Record<string, boolean>; video_masks: Record<string, boolean>; geometry: Record<string, boolean>;
  install: string; how: string; frozen: boolean; python: string;
}

interface RunReply<T> { ok: boolean; result: T }

async function run<T>(name: string, params: Record<string, unknown> = {}): Promise<T> {
  const reply = await call<RunReply<T>>('POST', '/api/commands/run', { name, params });
  return reply.result;
}

async function blob(path: string): Promise<Blob> {
  let res: Response;
  try {
    res = await fetch(path, { headers: keyHeaders(), cache: 'no-store' });
  } catch {
    throw new ApiError(0, 'The engine is not reachable');
  }
  if (!res.ok) throw new ApiError(res.status, `${res.status} ${res.statusText}`);
  return await res.blob();
}

async function post(path: string, body: unknown): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(path, { method: 'POST', headers: { ...keyHeaders(), 'Content-Type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store' });
  } catch {
    throw new ApiError(0, 'The engine is not reachable');
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({})) as { detail?: unknown };
    throw new ApiError(res.status, typeof data.detail === 'string' ? data.detail : `${res.status} ${res.statusText}`);
  }
  return res;
}

async function maskPreview(item: string, prompt: MaskPrompt): Promise<{ blob: Blob; score: number; seconds: number }> {
  const res = await post(`/api/project/items/${encodeURIComponent(item)}/segment`, prompt);
  return { blob: await res.blob(), score: Number(res.headers.get('X-Mask-Score') ?? 0), seconds: Number(res.headers.get('X-Mask-Seconds') ?? 0) };
}

async function upload(file: File): Promise<ProjectItem> {
  let res: Response;
  try {
    res = await fetch('/api/project/items', { method: 'POST', headers: { ...keyHeaders(), 'X-File-Name': encodeURIComponent(file.name) }, body: file });
  } catch {
    throw new ApiError(0, 'The engine is not reachable');
  }
  const data = await res.json().catch(() => ({})) as { item?: ProjectItem; detail?: unknown };
  if (!res.ok || !data.item) throw new ApiError(res.status, typeof data.detail === 'string' ? data.detail : `${file.name} was not added`);
  return data.item;
}

export const depthApi = {
  models: async (): Promise<ModelEntry[]> => (await run<{ models: ModelEntry[] }>('model.list')).models,
  download: (id: string): Promise<unknown> => run('model.download', { id }),
  cancel: (id: string): Promise<unknown> => run('model.cancel', { id }),
  remove: (id: string): Promise<unknown> => run('model.remove', { id }),
  accept: (id: string, licence: string): Promise<unknown> => run('model.accept_licence', { id, licence }),
  withdraw: (id: string): Promise<unknown> => run('model.withdraw_licence', { id }),
  project: (): Promise<ProjectSnapshot> => call('GET', '/api/project'),
  upload,
  removeItem: (item: string): Promise<unknown> => run('project.remove', { item }),
  source: (item: string): Promise<Blob> => blob(`/api/project/items/${encodeURIComponent(item)}/source`),
  preview: (item: string, result: string, smooth = 0): Promise<Blob> => blob(`/api/project/items/${encodeURIComponent(item)}/results/${encodeURIComponent(result)}/preview${smooth > 0 ? `?smooth=${smooth}` : ''}`),
  frame: (item: string, index: number): Promise<Blob> => blob(`/api/project/items/${encodeURIComponent(item)}/frames/${index}`),
  depthFrame: (item: string, result: string, index: number): Promise<Blob> => blob(`/api/project/items/${encodeURIComponent(item)}/results/${encodeURIComponent(result)}/frames/${index}`),
  runtime: (fresh = false): Promise<RuntimeReport> => run('depth.runtime', { fresh }),
  runtimeInstall: (build: 'default' | 'cpu'): Promise<{ status: string }> => run('runtime.install', { build }),
  runtimeCancel: (): Promise<unknown> => run('runtime.cancel'),
  ffmpeg: (): Promise<{ ffmpeg: { path: string | null; version: string }; ffprobe: { path: string | null; version: string }; install: string }> => run('video.ffmpeg'),
  colourMaps: async (): Promise<ColourMap[]> => (await run<{ maps: ColourMap[] }>('depth.colour_maps')).maps,
  depthRun: (params: Record<string, unknown>): Promise<{ job: string }> => run('depth.run', params),
  depthStop: (): Promise<unknown> => run('depth.stop'),
  develop: (params: Record<string, unknown>): Promise<{ developed: { files: Record<string, string>; seconds: number } }> => run('depth.develop', params),
  formvfxStatus: (): Promise<{ running: boolean; url: string | null; version: string }> => run('bridge.formvfx_status'),
  sendFormvfx: (item: string, result: string, what: string, mask = ''): Promise<{ status: string }> => run('bridge.send_formvfx', mask ? { item, result, what, mask } : { item, result, what }),
  depthCamera: async (item: string, result: string): Promise<{ camera: Camera; lensMm: number; metric: boolean }> => run('depth.camera', { item, result }),
  depthNormals: async (params: Record<string, unknown>): Promise<{ normalMap: NormalMapRecord }> => run('depth.normals', params),
  normalsView: (item: string, result: string): Promise<Blob> => blob(`/api/project/items/${encodeURIComponent(item)}/results/${encodeURIComponent(result)}/normals`),
  sendBlender: (params: Record<string, unknown>): Promise<{ what: string; key: string; stamp: string }> => run('bridge.send_blender', params),
  blenderAddon: (): Promise<Blob> => blob('/api/integrations/blender'),
  docText: (name: string): Promise<string> => blob(`/api/docs/${encodeURIComponent(name)}`).then((b) => b.text()),
  formsculptStatus: (): Promise<LinkStatus> => run('bridge.formsculpt_status'),
  sendFormsculpt: (params: Record<string, unknown>): Promise<{ folder: string; path: string; formsurface?: { loaded?: boolean; note?: string } }> => run('bridge.send_formsculpt', params),
  formvisStatus: (): Promise<LinkStatus> => run('bridge.formvis_status'),
  sendFormvis: (params: Record<string, unknown>): Promise<{ status: string; file: string; note: string }> => run('bridge.send_formvis', params),
  maskPrepare: async (item: string, frame = -1, model = ''): Promise<{ model: string; size: number[]; seconds: number }> => (await post(`/api/project/items/${encodeURIComponent(item)}/segment/prepare`, { frame, model })).json(),
  maskPreview,
  maskFile: (item: string, mask: string, which: 'mask' | 'alpha'): Promise<Blob> => blob(`/api/project/items/${encodeURIComponent(item)}/masks/${encodeURIComponent(mask)}/${which}`),
  maskFrame: (item: string, mask: string, index: number): Promise<Blob> => blob(`/api/project/items/${encodeURIComponent(item)}/masks/${encodeURIComponent(mask)}/frames/${index}`),
  maskMake: async (params: Record<string, unknown>): Promise<MaskRecord> => (await run<{ mask: MaskRecord }>('mask.make', params)).mask,
  maskRedo: async (params: Record<string, unknown>): Promise<MaskRecord> => (await run<{ mask: MaskRecord }>('mask.redo', params)).mask,
  maskShape: async (params: Record<string, unknown>): Promise<MaskRecord> => (await run<{ mask: MaskRecord }>('mask.shape', params)).mask,
  maskRemove: (item: string, mask: string): Promise<unknown> => run('mask.remove', { item, mask }),
  maskTrack: (params: Record<string, unknown>): Promise<{ job: string; how: string; model: string; frames: number }> => run('mask.track', params),
  maskStop: (): Promise<unknown> => run('mask.stop'),
  formvfxRenders: (): Promise<{ running: boolean; renders: Array<{ path: string; name: string; kind: 'video' | 'picture'; size: number; modified: number }> }> => run('bridge.formvfx_renders'),
  addPath: async (path: string): Promise<ProjectItem> => (await run<{ item: ProjectItem }>('project.add', { path })).item,
  videoExport: (params: Record<string, unknown>): Promise<{ folder: string; files: string[]; count?: number }> => run('video.export', params),
  geometryExport: (params: Record<string, unknown>): Promise<{ file: string; vertices: number; triangles: number }> => run('geometry.export', params),
  exportResult: (item: string, folder: string, result: string): Promise<{ folder: string; files: string[] }> => run('export.result', { item, folder, result }),
};
