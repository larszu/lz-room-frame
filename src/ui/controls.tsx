// Shared UI building blocks – every view uses these instead of its own fields.
import { Undo2, X } from 'lucide-react';
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from 'react';
import { nextTab } from './logic';

export function Seg<T extends string>({ value, options, onChange, label, icons }: {
  value: T; options: { value: T; label: ReactNode; title?: string }[]; onChange: (v: T) => void; label: string; icons?: boolean;
}) {
  return (
    <div className={`seg${icons ? ' icons' : ''}`} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} title={o.title} aria-label={o.title} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

export function Slider({ label, value, min, max, step, onChange, format, hint }: {
  label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; format?: (v: number) => string; hint?: string;
}) {
  const id = `s-${label.replace(/\W+/g, '-')}`;
  return (
    <div className="field">
      <label htmlFor={id}>{label}<output>{format ? format(value) : value}</output></label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

export function Toggle({ label, hint, checked, onChange, disabled }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className="switch">
      <span className="txt">{label}{hint && <small>{hint}</small>}</span>
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="field">
      <span className="label">{label}</span>
      {children}
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

export function Card({ title, children, action }: { title?: ReactNode; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="card">
      {title && <h2><span className="grow">{title}</span>{action}</h2>}
      {children}
    </section>
  );
}

export function SinkState({ s }: { s?: { on: boolean; ok: boolean; message: string } }) {
  if (!s || !s.on) return <span className="status">aus</span>;
  return <span className={`status ${s.ok ? 'ok' : 'err'}`}>{s.message || (s.ok ? 'läuft' : 'Fehler')}</span>;
}

export const pct = (v: number) => `${Math.round(v * 100)} %`;

/** Rarely needed options, closed by default. */
export function More({ label = 'Mehr Optionen', children, open }: { label?: string; children: ReactNode; open?: boolean }) {
  return (
    <details className="more" open={open}>
      <summary>{label}</summary>
      <div className="more-body">{children}</div>
    </details>
  );
}

/** Tabs with roving focus (arrow keys, Home, End). Panels are rendered by the caller. */
export function Tabs<T extends string>({ value, options, onChange, label }: {
  value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void; label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const idx = options.findIndex((o) => o.value === value);
  const onKey = (ev: React.KeyboardEvent) => {
    const n = nextTab(ev.key, idx, options.length);
    if (n === null) return;
    ev.preventDefault();
    onChange(options[n].value);
    ref.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[n]?.focus();
  };
  return (
    <div className="tabs" role="tablist" aria-label={label} ref={ref} onKeyDown={onKey}>
      {options.map((o) => (
        <button key={o.value} type="button" role="tab" id={`tab-${o.value}`} aria-controls={`panel-${o.value}`} aria-selected={o.value === value} tabIndex={o.value === value ? 0 : -1} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

/** Dialog after the house rule: title top left, X top right, actions bottom right, Esc closes. */
export function Dialog({ open, title, onClose, children, actions }: { open: boolean; title: string; onClose: () => void; children: ReactNode; actions?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="dialog" onClose={onClose} onClick={(ev) => { if (ev.target === ref.current) onClose(); }} aria-labelledby="dialog-title">
      <header><h2 id="dialog-title">{title}</h2><button type="button" className="btn ghost icon" aria-label="Schließen" title="Schließen (Esc)" onClick={onClose}><X size={18} /></button></header>
      <div className="dialog-body">{children}</div>
      {actions && <footer>{actions}</footer>}
    </dialog>
  );
}

// One toast at a time, for "done" and "undo" (local data only, 8 s).
type ToastMsg = { id: number; text: string; undo?: () => void };
let toastMsg: ToastMsg | null = null;
let toastSeq = 0;
const toastSubs = new Set<() => void>();
const toastEmit = () => toastSubs.forEach((f) => f());
let toastTimer: ReturnType<typeof setTimeout> | undefined;
export function toast(text: string, undo?: () => void) {
  toastMsg = { id: ++toastSeq, text, undo };
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastMsg = null; toastEmit(); }, 8000);
  toastEmit();
}
export function Toaster() {
  const msg = useSyncExternalStore((f) => { toastSubs.add(f); return () => toastSubs.delete(f); }, () => toastMsg);
  if (!msg) return <div className="toast-host" aria-live="polite" />;
  return (
    <div className="toast-host" aria-live="polite">
      <div className="toast" key={msg.id}>
        <span>{msg.text}</span>
        {msg.undo && <button type="button" className="btn ghost" onClick={() => { msg.undo!(); toastMsg = null; toastEmit(); }}><Undo2 size={16} />Rückgängig</button>}
        <button type="button" className="btn ghost icon" aria-label="Meldung schließen" onClick={() => { toastMsg = null; toastEmit(); }}><X size={16} /></button>
      </div>
    </div>
  );
}

/** Page head of a view: title, one line of explanation, optional actions on the right. */
export function ViewHead({ title, lead, children }: { title: string; lead?: ReactNode; children?: ReactNode }) {
  return (
    <header className="view-head">
      <div><h1>{title}</h1>{lead && <p className="lead">{lead}</p>}</div>
      {children && <div className="row">{children}</div>}
    </header>
  );
}
