export function frameOf(t: number, fps: number): number {
  return Math.round(t * fps + 1e-6);
}

const pad = (n: number, w = 2): string => String(Math.max(0, Math.floor(n))).padStart(w, '0');

export function timecode(frame: number, fps: number): string {
  const rate = Math.max(1, Math.round(fps));
  const f = Math.max(0, Math.round(frame));
  const secs = Math.floor(f / rate);
  return `${Math.floor(secs / 3600)}:${pad((secs / 60) % 60)}:${pad(secs % 60)}:${pad(f % rate)}`;
}

export function parseTimecode(text: string, fps: number): number | null {
  const s = text.trim();
  if (!s) return null;
  if (/^\d+$/.test(s)) return Number(s);
  if (/^\d*\.\d+s?$/.test(s) || /^\d+s$/.test(s)) return frameOf(parseFloat(s), fps);
  const parts = s.split(/[:;.]/).map((x) => Number(x));
  if (parts.some((x) => Number.isNaN(x))) return null;
  const rate = Math.max(1, Math.round(fps));
  while (parts.length < 4) parts.unshift(0);
  const [h, m, sec, fr] = parts.slice(-4);
  return (h * 3600 + m * 60 + sec) * rate + fr;
}
