// The finished picture beside settings that change it (Einrichten, Profi → Szenen, Layouts).
// Sticky on wide windows, on top on narrow ones.
import { Users } from 'lucide-react';
import { OutputPreview } from './InputPreview';
import { useEngine } from './useEngine';

export function Monitor() {
  const e = useEngine();
  const st = e.status();
  const active = e.settings.scenes.find((x) => x.id === e.settings.activeScene);
  // without a camera a black box only pushes the settings down
  if (!st.source.width) return null;
  return (
    <aside className="monitor" aria-label="Vorschau">
      <div className="screen small">
        <OutputPreview />
        {!!st.source.width && <div className="badge row"><span className="pill"><Users size={14} />{st.persons}</span></div>}
      </div>
      <p className="muted" style={{ margin: 0 }}>
        <>Ausgabe · {e.settings.output.width} × {e.settings.output.height}{active ? ` · Szene „${active.name}“` : ''}{e.sceneDirty ? ' (geändert)' : ''}</>
      </p>
    </aside>
  );
}
