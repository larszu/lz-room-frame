import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../src/engine/settings';
import { fileName, keyAction, nextTab, outputSummary, scenePreview, SHORTCUTS } from '../src/ui/logic';

const state = { scenes: 8, privacy: false, frozen: false };

describe('Tastenkürzel', () => {
  it('ruft Szenen 1–9 ab, aber nur vorhandene', () => {
    expect(keyAction({ key: '1' }, state)).toEqual({ command: 'scene 1' });
    expect(keyAction({ key: '8' }, state)).toEqual({ command: 'scene 8' });
    expect(keyAction({ key: '9' }, state)).toBeNull();
    expect(keyAction({ key: '0' }, state)).toBeNull();
  });
  it('schaltet Kamera aus und wieder an', () => {
    expect(keyAction({ key: 'k' }, state)).toEqual({ command: 'privacy on' });
    expect(keyAction({ key: 'K' }, { ...state, privacy: true })).toEqual({ command: 'privacy off' });
  });
  it('hält das Bild und folgt wieder', () => {
    expect(keyAction({ key: 'h' }, state)).toEqual({ command: 'freeze on' });
    expect(keyAction({ key: 'h' }, { ...state, frozen: true })).toEqual({ command: 'freeze off' });
  });
  it('öffnet die Übersicht mit ?', () => {
    expect(keyAction({ key: '?' }, state)).toEqual({ ui: 'help' });
  });
  it('greift nicht beim Tippen und nicht mit Modifikatortasten', () => {
    expect(keyAction({ key: '1', target: { tagName: 'INPUT', type: 'text' } }, state)).toBeNull();
    expect(keyAction({ key: 'k', target: { tagName: 'TEXTAREA' } }, state)).toBeNull();
    expect(keyAction({ key: 'k', target: { tagName: 'SELECT' } }, state)).toBeNull();
    expect(keyAction({ key: 'k', target: { tagName: 'DIV', isContentEditable: true } }, state)).toBeNull();
    expect(keyAction({ key: '1', metaKey: true }, state)).toBeNull();
    expect(keyAction({ key: 'h', ctrlKey: true }, state)).toBeNull();
    // a focused switch or slider is not typing
    expect(keyAction({ key: '2', target: { tagName: 'INPUT', type: 'checkbox' } }, state)).toEqual({ command: 'scene 2' });
    expect(keyAction({ key: '2', target: { tagName: 'BUTTON' } }, state)).toEqual({ command: 'scene 2' });
  });
  it('jedes Kürzel der Übersicht gibt es wirklich', () => {
    expect(SHORTCUTS.map((s) => s.keys)).toEqual(['1 … 9', 'K', 'H', '?']);
  });
  it('die Befehle versteht die Steuerung', async () => {
    const { parseCommand } = await import('../src/engine/commands');
    for (const c of ['scene 1', 'privacy on', 'privacy off', 'freeze on', 'freeze off']) expect(parseCommand(c)).not.toHaveProperty('error');
  });
});

describe('Reiter mit Pfeiltasten', () => {
  it('läuft rundum, Pos1 und Ende springen', () => {
    expect(nextTab('ArrowRight', 0, 4)).toBe(1);
    expect(nextTab('ArrowRight', 3, 4)).toBe(0);
    expect(nextTab('ArrowLeft', 0, 4)).toBe(3);
    expect(nextTab('Home', 2, 4)).toBe(0);
    expect(nextTab('End', 0, 4)).toBe(3);
    expect(nextTab('Enter', 0, 4)).toBeNull();
  });
});

describe('Szenenbild', () => {
  const scenes = DEFAULT_SETTINGS.scenes;
  it('jede eingebaute Szene hat ein Bild mit Kacheln im Rahmen', () => {
    for (const sc of scenes) {
      const l = scenePreview(sc.framing);
      expect(l.tiles.length).toBeGreaterThan(0);
      for (const t of l.tiles) {
        expect(t.x + t.w).toBeLessThanOrEqual(1.0001);
        expect(t.y + t.h).toBeLessThanOrEqual(1.0001);
      }
    }
  });
  it('unterscheidet die Modi', () => {
    const base = scenes[0].framing;
    expect(scenePreview({ ...base, mode: 'overview', layout: null }).tiles[0].role).toBe('overview');
    expect(scenePreview({ ...base, mode: 'group', layout: null }).tiles[0].role).toBe('group');
    expect(scenePreview({ ...base, mode: 'speaker', layout: null }).tiles[0].role).toBe('speaker');
    expect(scenePreview({ ...base, mode: 'presenter', layout: null }).tiles[0].role).toBe('main');
    expect(scenePreview({ ...base, mode: 'people', style: 'grid', layout: null }).tiles.length).toBe(4);
  });
  it('ein festes Layout zeigt dieses Layout, eigene vor Vorlagen', () => {
    const base = { ...scenes[0].framing, mode: 'people' as const };
    expect(scenePreview({ ...base, layout: 'tpl-group-pip' }).id).toBe('tpl-group-pip');
    const own = [{ id: 'l1', name: 'Eigenes', tiles: [{ x: 0, y: 0, w: 0.5, h: 1, role: 'person' as const }] }];
    expect(scenePreview({ ...base, layout: 'l1' }, own).id).toBe('l1');
    // unknown id: falls back to the mode
    expect(scenePreview({ ...base, layout: 'weg' }).tiles.length).toBeGreaterThan(0);
  });
});

describe('Anzeige', () => {
  it('zeigt vom Videopfad nur den Dateinamen', () => {
    expect(fileName(`lzrf-media://file/${encodeURIComponent('/Users/x/Desktop/Raum Test.mp4')}`)).toBe('Raum Test.mp4');
    expect(fileName('C:\\Videos\\a.mov')).toBe('a.mov');
    expect(fileName('')).toBe('');
  });
  it('fasst die Ausgänge zusammen', () => {
    const off = { enabled: false };
    expect(outputSummary({ window: off, ndi: off, stream: off, v4l2: off })).toEqual([]);
    expect(outputSummary({ window: { enabled: true }, ndi: { enabled: true }, stream: off, v4l2: { enabled: true } })).toEqual(['Bildschirm', 'NDI', 'Virtuelle Kamera']);
  });
});
