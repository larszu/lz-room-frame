import { Info, Keyboard, Monitor, Moon, SlidersHorizontal, Sun, SunMoon, Wrench } from 'lucide-react';
import { useEffect, useState } from 'react';
import signetNavy from '../brand/lzm_signet_navy_1c.svg?raw';
import { desktop } from '../desktop';
import { engine } from '../engine/engine';
import { Dialog, Seg, Toaster } from './controls';
import { About } from './About';
import { Live } from './Live';
import { keyAction, outputSummary, SHORTCUTS } from './logic';
import { Pro } from './Pro';
import { Setup } from './Setup';
import { useEngine } from './useEngine';

type View = 'live' | 'setup' | 'pro' | 'about';
type Theme = 'auto' | 'light' | 'dark';

const NAV: { id: View; label: string; icon: typeof Monitor; hint: string }[] = [
  { id: 'live', label: 'Live', icon: Monitor, hint: 'Bild und Szenen im Meeting' },
  { id: 'setup', label: 'Einrichten', icon: Wrench, hint: 'Kamera, Bild und Ausgabe – einmal pro Raum' },
  { id: 'pro', label: 'Profi', icon: SlidersHorizontal, hint: 'Szenen, Layouts, alle Ausgänge, Steuerung' },
];

// signet in kit colours only: navy on light, off-white on dark, dot always tally red
const signet = signetNavy
  .replace(/fill="#1D324F"/, 'fill="var(--logo)"')
  .replace(/fill="#1D324F"/, 'fill="#D6402E"');

let started = false;

/** Where the picture is right now – one glance from every view. */
function OnAir() {
  const e = useEngine();
  const st = e.status();
  const outs = outputSummary(e.settings.output);
  let cls = 'idle', text = 'Keine Kamera';
  if (e.privacy) { cls = 'off'; text = 'Kamera aus'; }
  else if (st.source.width && outs.length) { cls = 'live'; text = `Sendet · ${outs.join(', ')}`; }
  else if (st.source.width) { cls = 'preview'; text = 'Nur Vorschau'; }
  return <span className={`onair ${cls}`} role="status" title={text}><i aria-hidden />{text}</span>;
}

export function App() {
  const [view, setView] = useState<View>(() => {
    // first start without a camera: begin with setting up
    try { const v = localStorage.getItem('lzrf.view') as View; return [...NAV.map((n) => n.id), 'about'].includes(v) ? v : engine.settings.input.deviceId || engine.settings.input.file ? 'live' : 'setup'; } catch { return 'live'; }
  });
  const [theme, setTheme] = useState<Theme>(() => { try { return (localStorage.getItem('lzrf.theme') as Theme) || 'auto'; } catch { return 'auto'; } });
  const [help, setHelp] = useState(false);

  useEffect(() => {
    if (theme === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('lzrf.theme', theme); } catch { /* ignore */ }
  }, [theme]);
  useEffect(() => { try { localStorage.setItem('lzrf.view', view); } catch { /* ignore */ } }, [view]);

  // a room PC comes back the way it was left: control server, input, outputs
  useEffect(() => {
    if (started) return;
    started = true;
    const s = engine.settings;
    desktop?.setControl(s.control);
    const i = s.input;
    if (i.kind === 'device' || (i.kind === 'network' && i.url) || (i.kind === 'file' && i.file)) engine.openInput();
    engine.syncSinks();
  }, []);

  // shortcuts: scenes 1–9, camera off, hold, help – never while typing or in a dialog
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return;
      const a = keyAction(ev, { scenes: engine.settings.scenes.length, privacy: engine.privacy, frozen: engine.director.frozen });
      if (!a) return;
      ev.preventDefault();
      if ('ui' in a) setHelp(true); else engine.exec(a.command);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const go = (v: string) => setView((v || 'live') as View);
  return (
    <div className="app">
      <header className="top">
        <div className="brand"><span className="logo" aria-hidden dangerouslySetInnerHTML={{ __html: signet }} /><span className="name">Room Frame</span></div>
        <OnAir />
        <span className="spacer" />
        <button className="btn ghost icon hide-touch" title="Tastenkürzel (?)" aria-label="Tastenkürzel" onClick={() => setHelp(true)}><Keyboard size={18} /></button>
        <Seg label="Darstellung" icons value={theme} onChange={setTheme} options={[
          { value: 'auto', label: <SunMoon size={16} />, title: 'Automatisch' },
          { value: 'light', label: <Sun size={16} />, title: 'Hell' },
          { value: 'dark', label: <Moon size={16} />, title: 'Dunkel' },
        ]} />
      </header>
      <nav className="nav" aria-label="Bereiche">
        {NAV.map((n) => (
          <button key={n.id} aria-current={view === n.id ? 'page' : undefined} onClick={() => setView(n.id)} title={n.hint} aria-label={n.label}>
            <n.icon size={20} strokeWidth={1.75} /><span>{n.label}</span>
          </button>
        ))}
        <span className="nav-spacer" />
        <button aria-current={view === 'about' ? 'page' : undefined} onClick={() => setView('about')} title="Version, Lizenz, Komponenten" aria-label="Info">
          <Info size={20} strokeWidth={1.75} /><span>Info</span>
        </button>
      </nav>
      <main className="main">
        {view === 'live' && <Live go={go} />}
        {view === 'setup' && <Setup go={go} />}
        {view === 'pro' && <Pro />}
        {view === 'about' && <About />}
      </main>
      <Dialog open={help} title="Tastenkürzel" onClose={() => setHelp(false)}>
        <ul className="keys">
          {SHORTCUTS.map((s) => <li key={s.keys}><span>{s.label}</span><kbd>{s.keys}</kbd></li>)}
        </ul>
        <p className="muted" style={{ margin: 0 }}>Gilt überall, außer beim Tippen in einem Feld. Dieselben Befehle gehen auch über die Steuerung (Profi → Steuerung).</p>
      </Dialog>
      <Toaster />
    </div>
  );
}
