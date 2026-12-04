import { ApiError, call, keyHeaders } from './api';

export interface ModelFile { path: string; size: number; sha256: string }
export interface ModelEntry {
  id: string; title: string; family: string; runner: string; repo: string; revision: string;
  group: 'free' | 'choice'; licence: string; licenceUrl: string; card: string; size: number;
  files: ModelFile[]; summary: string; inputSize: number; metric: boolean; note: string;
  installed: boolean; have: number; folder: string; accepted: boolean; downloading: boolean;
}
export interface ProjectItem {
  id: string; name: string; file: string; width: number; height: number; added: string;
  kind?: 'picture' | 'video'; fps?: number; frames?: number; duration?: number; codec?: string;
}
export interface DepthResultEntry {
  id: string; model: string; files: Record<string, string>; kind: string; unit: string; low: number; high: number;
  filled: number; seconds: number; inputSize: number; size: number[]; preview: string; nearWhite: boolean; at: string;
  video?: boolean; first?: number; last?: number; fps?: number; temporal?: number;
}
export interface ProjectSnapshot { revision: number; items: ProjectItem[]; results: Record<string, DepthResultEntry[]>; folder: string }
export interface ColourMap { name: string; group: 'default' | 'full'; stops: string[] }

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
  colourMaps: async (): Promise<ColourMap[]> => (await run<{ maps: ColourMap[] }>('depth.colour_maps')).maps,
  depthRun: (params: Record<string, unknown>): Promise<{ job: string }> => run('depth.run', params),
  depthStop: (): Promise<unknown> => run('depth.stop'),
  develop: (params: Record<string, unknown>): Promise<{ developed: { files: Record<string, string>; seconds: number } }> => run('depth.develop', params),
  formvfxStatus: (): Promise<{ running: boolean; url: string | null; version: string }> => run('bridge.formvfx_status'),
  sendFormvfx: (item: string, result: string, what: string): Promise<{ status: string }> => run('bridge.send_formvfx', { item, result, what }),
  formvfxRenders: (): Promise<{ running: boolean; renders: Array<{ path: string; name: string; kind: 'video' | 'picture'; size: number; modified: number }> }> => run('bridge.formvfx_renders'),
  addPath: async (path: string): Promise<ProjectItem> => (await run<{ item: ProjectItem }>('project.add', { path })).item,
  videoExport: (params: Record<string, unknown>): Promise<{ folder: string; files: string[]; count?: number }> => run('video.export', params),
  geometryExport: (params: Record<string, unknown>): Promise<{ file: string; vertices: number; triangles: number }> => run('geometry.export', params),
  exportResult: (item: string, folder: string, result: string): Promise<{ folder: string; files: string[] }> => run('export.result', { item, folder, result }),
};
