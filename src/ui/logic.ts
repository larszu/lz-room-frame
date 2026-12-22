// Pure UI logic, kept apart from React so it is tested in node (test/ui.test.ts).
import { autoLayout, LAYOUT_TEMPLATES } from '../engine/layouts';
import type { Framing, Layout } from '../engine/types';

/** What the picture of a scene looks like, as a small layout for the scene button. */
export function scenePreview(f: Framing, own: Layout[] = []): Layout {
  if (f.layout) {
    const l = own.find((x) => x.id === f.layout) ?? LAYOUT_TEMPLATES.find((x) => x.id === f.layout);
    if (l) return l;
  }
  const one = (role: Layout['tiles'][number]['role']): Layout => ({ id: `pv-${role}`, name: role, tiles: [{ x: 0, y: 0, w: 1, h: 1, role }] });
  switch (f.mode) {
    case 'overview': return one('overview');
    case 'group': return one('group');
    case 'speaker': return one('speaker');
    case 'presenter': return one('main');
    default: return autoLayout(f.style === 'speaker' || f.style === 'strip' ? 5 : 4, f.style);
  }
}

/** Keyboard shortcuts of the Live view. Returns a control command or a UI action. */
export type KeyAction = { command: string } | { ui: 'help' } | null;

export const SHORTCUTS: { keys: string; label: string }[] = [
  { keys: '1 … 9', label: 'Szene abrufen' },
  { keys: 'K', label: 'Kamera aus / wieder an' },
  { keys: 'H', label: 'Bild anhalten / weiter folgen' },
  { keys: '?', label: 'Diese Übersicht' },
];

export function keyAction(
  ev: { key: string; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean; target?: unknown },
  state: { scenes: number; privacy: boolean; frozen: boolean },
): KeyAction {
  if (ev.ctrlKey || ev.metaKey || ev.altKey) return null;
  if (isTyping(ev.target)) return null;
  const k = ev.key;
  if (/^[1-9]$/.test(k)) return Number(k) <= state.scenes ? { command: `scene ${k}` } : null;
  if (k === 'k' || k === 'K') return { command: `privacy ${state.privacy ? 'off' : 'on'}` };
  if (k === 'h' || k === 'H') return { command: `freeze ${state.frozen ? 'off' : 'on'}` };
  if (k === '?') return { ui: 'help' };
  return null;
}

function isTyping(t: unknown): boolean {
  const el = t as { tagName?: string; isContentEditable?: boolean; type?: string } | null;
  if (!el || !el.tagName) return false;
  if (el.isContentEditable) return true;
  if (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return true;
  return el.tagName === 'INPUT' && !['checkbox', 'radio', 'range', 'button', 'color'].includes(el.type ?? 'text');
}

/** Roving focus in a tab list: which tab an arrow, Home or End key moves to. */
export function nextTab(key: string, index: number, count: number): number | null {
  if (key === 'ArrowRight' || key === 'ArrowDown') return (index + 1) % count;
  if (key === 'ArrowLeft' || key === 'ArrowUp') return (index - 1 + count) % count;
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  return null;
}

/** File name from a lzrf-media URL or path – the whole path says nothing in a narrow card. */
export function fileName(urlOrPath: string): string {
  if (!urlOrPath) return '';
  let s = urlOrPath.replace(/^lzrf-media:\/\/file\//, '');
  try { s = decodeURIComponent(s); } catch { /* keep as is */ }
  return s.split(/[\\/]/).pop() ?? s;
}

/** Where the picture goes, for the status line in the header and the Live view. */
export function outputSummary(o: { window: { enabled: boolean }; ndi: { enabled: boolean }; stream: { enabled: boolean }; v4l2: { enabled: boolean } }): string[] {
  const on: string[] = [];
  if (o.window.enabled) on.push('Bildschirm');
  if (o.ndi.enabled) on.push('NDI');
  if (o.stream.enabled) on.push('Stream');
  if (o.v4l2.enabled) on.push('Virtuelle Kamera');
  return on;
}
