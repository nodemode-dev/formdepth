export interface DepthSettings {
  smooth: number;
  near: number;
  far: number;
  gamma: number;
  contrast: number;
  brightness: number;
  levels: number;
  invert: boolean;
}

export const PLAIN: DepthSettings = { smooth: 0, near: 0, far: 1, gamma: 1, contrast: 0, brightness: 0, levels: 0, invert: false };

export const isPlain = (s: DepthSettings): boolean => (Object.keys(PLAIN) as Array<keyof DepthSettings>).every((k) => s[k] === PLAIN[k]);

const clamp = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

export function toneValue(input: number, s: DepthSettings): number {
  let v = clamp((input - s.near) / (s.far - s.near));
  if (s.gamma !== 1) v = Math.pow(v, 1 / s.gamma);
  if (s.contrast) {
    const k = s.contrast / 100;
    v = clamp((v - 0.5) * ((1 + k) / (1 - k)) + 0.5);
  }
  if (s.brightness) v = clamp(v + s.brightness / 200);
  if (s.levels >= 2) {
    const n = Math.round(s.levels) - 1;
    v = Math.round(v * n) / n;
  }
  if (s.invert) v = 1 - v;
  return v;
}

export function toneTable(s: DepthSettings): Uint8Array {
  const out = new Uint8Array(256);
  for (let i = 0; i < 256; i++) out[i] = Math.round(toneValue(i / 255, s) * 255);
  return out;
}
