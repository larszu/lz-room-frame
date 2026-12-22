import { Camera, EyeOff, Pause, Play, Settings2, Users } from 'lucide-react';
import { useEngine } from './useEngine';
import { InputPreview, OutputPreview } from './InputPreview';
import { LayoutThumbArt } from './Layouts';
import { outputSummary, scenePreview } from './logic';
import { SinkState } from './controls';
import type { Mode, Scene } from '../engine/types';

export const MODE_LABEL: Record<Mode, string> = { overview: 'Übersicht', group: 'Gruppe', people: 'Kacheln', speaker: 'Sprecher', presenter: 'Präsentator' };
export const MODE_HINT: Record<Mode, string> = {
  overview: 'Ganzes Kamerabild',
  group: 'Alle im Bild',
  people: 'Jede Person eine Kachel',
  speaker: 'Wer spricht',
  presenter: 'Folgt einer Person',
};

/** One scene button – the same in Live and in Profi → Szenen. */
export function SceneButton({ sc, index, active, onClick }: { sc: Scene; index: number; active: boolean; onClick: () => void }) {
  const e = useEngine();
  return (
    <button className="scene" aria-pressed={active} onClick={onClick} title={`${MODE_HINT[sc.framing.mode]}${index < 9 ? ` · Taste ${index + 1}` : ''}`}>
      <LayoutThumbArt l={scenePreview(sc.framing, e.settings.layouts)} />
      <span className="scene-txt"><span className="scene-name">{sc.name}</span>{sc.name !== MODE_LABEL[sc.framing.mode] && <small>{MODE_LABEL[sc.framing.mode]}</small>}</span>
      {index < 9 && <kbd aria-hidden>{index + 1}</kbd>}
    </button>
  );
}

/** The one view for running a meeting: the picture, the scenes, privacy. */
export function Live({ go }: { go: (v: string) => void }) {
  const e = useEngine();
  const st = e.status();
  const s = e.settings;
  const outs = outputSummary(s.output);
  const hasCam = !!st.source.width;
  const o = s.output;

  return (
    <div className="view">
      <div className="live">
        <div className="stack live-main">
          <div className={`screen${e.privacy ? ' privacy' : ''}`}>
            <OutputPreview />
            {!hasCam && (
              <div className="empty">
                <Camera size={32} strokeWidth={1.5} />
                <p className="empty-title">{st.source.error ? 'Kamera nicht erreichbar' : 'Noch keine Kamera verbunden'}</p>
                {st.source.error && <p className="empty-detail">{st.source.error}</p>}
                <div className="row center">
                  <button className="btn primary" onClick={async () => { await e.openInput(); if (!e.source.width) go('setup'); }}>Kamera verbinden</button>
                  <button className="btn on-dark" onClick={() => go('setup')}>Andere Kamera wählen</button>
                </div>
              </div>
            )}
            {hasCam && (
              <div className="badge row">
                <span className="pill"><Users size={14} />{st.persons}</span>
                {e.director.frozen && <span className="pill">Bild gehalten</span>}
              </div>
            )}
          </div>

          <section aria-labelledby="scenes-h" className="stack tight">
            <h2 id="scenes-h" className="section-title">Szene</h2>
            <div className="scenes">
              {s.scenes.map((sc, i) => <SceneButton key={sc.id} sc={sc} index={i} active={s.activeScene === sc.id} onClick={() => e.recallScene(sc.id)} />)}
            </div>
          </section>

          <div className="actions">
            <button className="btn danger" aria-pressed={e.privacy} onClick={() => e.exec(`privacy ${e.privacy ? 'off' : 'on'}`)} title="Taste K">
              {e.privacy ? <><Play size={18} />Kamera wieder an</> : <><EyeOff size={18} />Kamera aus</>}<kbd aria-hidden>K</kbd>
            </button>
            <button className="btn" aria-pressed={e.director.frozen} disabled={!hasCam} onClick={() => e.exec(`freeze ${e.director.frozen ? 'off' : 'on'}`)} title="Taste H">
              {e.director.frozen ? <><Play size={18} />Weiter folgen</> : <><Pause size={18} />Bild anhalten</>}<kbd aria-hidden>H</kbd>
            </button>
          </div>
        </div>

        <aside className="stack">
          <section className="card">
            <h2><span className="grow">Kamera</span><span className="muted">{hasCam ? (st.persons === 1 ? '1 Person' : `${st.persons} Personen`) : ''}</span></h2>
            {hasCam ? <InputPreview /> : <p className="muted" style={{ margin: 0 }}>Hier erscheint das Kamerabild mit den erkannten Personen.</p>}
            <div className="meta-row">
              <span className={`status ${hasCam ? 'ok' : st.source.error ? 'err' : ''}`}>{hasCam ? st.source.label || 'Verbunden' : st.source.error ? 'Fehler' : 'Nicht verbunden'}</span>
              {hasCam && <span className="muted num">{st.source.width} × {st.source.height}{st.source.fps ? ` · ${st.source.fps} fps` : ''}</span>}
            </div>
          </section>

          <section className="card">
            <h2><span className="grow">Ausgabe</span><button className="btn ghost small" onClick={() => go('setup')}><Settings2 size={16} />Einrichten</button></h2>
            {outs.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>Das Bild geht noch nirgends hin. Bildschirm, NDI, Stream oder virtuelle Kamera unter Einrichten wählen.</p>
            ) : (
              <ul className="outlist">
                {o.window.enabled && <li><span>Bildschirm</span><span className="status ok">an</span></li>}
                {o.ndi.enabled && <li><span>NDI · {o.ndi.name}</span><SinkState s={e.sinks.ndi} /></li>}
                {o.stream.enabled && <li><span>Stream</span><SinkState s={e.sinks.stream} /></li>}
                {o.v4l2.enabled && <li><span>Virtuelle Kamera</span><SinkState s={e.sinks.v4l2} /></li>}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
