import { useEffect, useRef, useState, type ReactNode } from 'react';

export function Tip({ children }: { children: ReactNode }) {
  return <button type="button" className="tip" aria-label="Help">?<span role="tooltip">{children}</span></button>;
}

export function CopyButton({ text, label = 'Copy', className = 'btn' }: { text: string; label?: string; className?: string }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');
  useEffect(() => { if (state === 'idle') return; const t = setTimeout(() => setState('idle'), 1800); return () => clearTimeout(t); }, [state]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setState('done'); } catch {
      const a = document.createElement('textarea');
      a.value = text; (document.querySelector('dialog[open]') ?? document.body).append(a); a.select();
      const ok = document.execCommand('copy'); a.remove(); setState(ok ? 'done' : 'failed');
    }
  };
  return <button className={className} onClick={copy} aria-live="polite">{state === 'done' ? 'Copied' : state === 'failed' ? 'Copy blocked' : label}</button>;
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} className="modal" aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
      <div className="flex flex-col max-h-[calc(100dvh-34px)]">
        <header className="flex items-center justify-between px-5 py-3 border-b border-line"><h2 className="text-lg font-semibold">{title}</h2>
          <button className="icon-btn" aria-label="Close" onClick={() => ref.current?.close()}>✕</button></header>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </dialog>
  );
}
