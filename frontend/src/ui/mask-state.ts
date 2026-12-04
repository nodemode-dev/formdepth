import { store, stored } from './dom';
import { projectStore } from './project-store';

export type MaskView = 'whole' | 'subject' | 'background';

const SELECTED_KEY = 'formdepth.maskSelected';
const VIEW_KEY = 'formdepth.maskView';
const FIT_KEY = 'formdepth.maskFit';

function readSelected(): Record<string, string> {
  try { return (JSON.parse(stored(SELECTED_KEY) ?? '{}') as Record<string, string>) ?? {}; } catch { return {}; }
}

const selected = readSelected();
let view = (stored(VIEW_KEY) as MaskView | null) ?? 'whole';
let fit = stored(FIT_KEY) === '1';
const listeners = new Set<() => void>();

const tell = (): void => { for (const fn of listeners) fn(); };

export const onMasks = (fn: () => void): void => { listeners.add(fn); };

export function selectedMask(item: string): string {
  const want = selected[item] ?? '';
  const masks = projectStore.masks(item);
  return masks.some((m) => m.id === want) ? want : masks[0]?.id ?? '';
}

export function selectMask(item: string, mask: string): void {
  if (selected[item] === mask) return;
  selected[item] = mask;
  store(SELECTED_KEY, JSON.stringify(selected));
  tell();
}

export const maskView = (): MaskView => view;
export const maskFit = (): boolean => fit;

export function setMaskView(next: MaskView): void {
  if (view === next) return;
  view = next;
  store(VIEW_KEY, next);
  tell();
}

export function setMaskFit(next: boolean): void {
  if (fit === next) return;
  fit = next;
  store(FIT_KEY, next ? '1' : '0');
  tell();
}

export function maskChoice(item: string): { mask: string; mask_mode: string; fit: boolean } | null {
  const mask = selectedMask(item);
  if (!mask || view === 'whole') return null;
  return { mask, mask_mode: view, fit };
}

function accentRgb(): [number, number, number] {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--accent-color').trim();
  const m = /^#([0-9a-f]{6})$/i.exec(raw);
  if (!m) return [249, 115, 22];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export async function greyOf(blob: Blob, w?: number, h?: number): Promise<{ alpha: Uint8ClampedArray; w: number; h: number }> {
  const bmp = await createImageBitmap(blob);
  const width = w ?? bmp.width;
  const height = h ?? bmp.height;
  const c = new OffscreenCanvas(width, height);
  const g = c.getContext('2d', { willReadFrequently: true }) as OffscreenCanvasRenderingContext2D;
  g.drawImage(bmp, 0, 0, width, height);
  bmp.close();
  const data = g.getImageData(0, 0, width, height).data;
  const alpha = new Uint8ClampedArray(width * height);
  for (let i = 0, j = 0; j < alpha.length; i += 4, j++) alpha[j] = data[i];
  return { alpha, w: width, h: height };
}

export async function tinted(blob: Blob, strength = 0.45): Promise<ImageBitmap> {
  const { alpha, w, h } = await greyOf(blob);
  const [r, g, b] = accentRgb();
  const img = new ImageData(w, h);
  const px = img.data;
  for (let j = 0, i = 0; j < alpha.length; j++, i += 4) {
    px[i] = r;
    px[i + 1] = g;
    px[i + 2] = b;
    px[i + 3] = Math.round(alpha[j] * strength);
  }
  return createImageBitmap(img);
}
