// Everything for integrators: scenes in detail, layouts, all outputs, control. Scenes and
// layouts keep the finished picture in view while they are changed.
import { useState, type ReactNode } from 'react';
import { Control } from './Control';
import { Tabs } from './controls';
import { Framing } from './Framing';
import { Layouts } from './Layouts';
import { Monitor } from './Monitor';
import { Outputs } from './Outputs';

type Tab = 'framing' | 'layouts' | 'outputs' | 'control';
const TABS: { value: Tab; label: string }[] = [
  { value: 'framing', label: 'Szenen' }, { value: 'layouts', label: 'Layouts' }, { value: 'outputs', label: 'Ausgänge' }, { value: 'control', label: 'Steuerung' },
];

export function Pro() {
  const [tab, setTab] = useState<Tab>(() => { try { const t = localStorage.getItem('lzrf.pro') as Tab; return TABS.some((x) => x.value === t) ? t : 'framing'; } catch { return 'framing'; } });
  const pick = (t: Tab) => { setTab(t); try { localStorage.setItem('lzrf.pro', t); } catch { /* ignore */ } };
  const panel = (body: ReactNode, monitor: boolean) => (
    <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className={monitor ? 'with-monitor' : undefined}>
      {body}
      {monitor && <Monitor />}
    </div>
  );
  return (
    <div className="view">
      <div className="subnav"><Tabs label="Profi-Bereich" value={tab} onChange={pick} options={TABS} /></div>
      {tab === 'framing' && panel(<Framing />, true)}
      {tab === 'layouts' && panel(<Layouts />, true)}
      {tab === 'outputs' && panel(<Outputs />, false)}
      {tab === 'control' && panel(<Control />, false)}
    </div>
  );
}
