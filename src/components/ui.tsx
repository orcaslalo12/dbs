import { useEffect, useRef, useState, type ReactNode } from 'react';
import { publicationById, regulatoryById } from '../lib/database';
import type { Tech } from '../data/observations';
import { useLang } from '../lib/useLang';

/** Two lenses that overlap: one per technique, with the target where both meet. */
export function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg width={size * 1.45} height={size} viewBox="0 0 58 40" aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill="#7db0ff" /><circle cx="38" cy="20" r="18" fill="#ff9a62" />
      <path d="M29 4.4a18 18 0 0 1 0 31.2a18 18 0 0 1 0-31.2z" fill="#15183a" /><circle cx="29" cy="20" r="3.4" fill="#fff" />
    </svg>
  );
}

/** Same shapes as in the 3D view and the MRI. */
export function Glyph({ tech, hollow = false, size = 12 }: { tech: Tech; hollow?: boolean; size?: number }) {
  const p = { fill: hollow ? 'none' : 'currentColor', stroke: 'currentColor', strokeWidth: 1.6 };
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden="true" className={`shrink-0 tech-${tech}`}>
      {tech === 'DBS' ? <circle cx="6" cy="6" r="4.6" {...p} /> : tech === 'FUS' ? <path d="M6 .9 11.1 6 6 11.1.9 6z" {...p} /> : <rect x="1.8" y="1.8" width="8.4" height="8.4" {...p} />}
    </svg>
  );
}

export function Tip({ children, right = false }: { children: ReactNode; right?: boolean }) {
  const { t } = useLang();
  return <button type="button" className={`tip ${right ? 'right' : ''}`} aria-label={t('Ayuda', 'Help')}>?<span role="tooltip">{children}</span></button>;
}

export function CopyButton({ text, label, className = 'btn' }: { text: string; label?: string; className?: string }) {
  const { t } = useLang();
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');
  useEffect(() => { if (state === 'idle') return; const x = setTimeout(() => setState('idle'), 1800); return () => clearTimeout(x); }, [state]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setState('done'); } catch {
      const a = document.createElement('textarea');
      a.value = text; (document.querySelector('dialog[open]') ?? document.body).append(a); a.select();
      const ok = document.execCommand('copy'); a.remove(); setState(ok ? 'done' : 'failed');
    }
  };
  return <button className={className} onClick={copy} aria-live="polite">{state === 'done' ? t('Copiado', 'Copied') : state === 'failed' ? t('El navegador no lo permitió', 'Blocked by the browser') : label ?? t('Copiar', 'Copy')}</button>;
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const { t } = useLang();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} className="modal" aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
      <div className="flex flex-col max-h-[calc(100dvh-34px)]">
        <header className="flex items-center justify-between pl-6 pr-4 pt-4 pb-2"><h2 className="text-[21px] font-semibold">{title}</h2>
          <button className="btn" data-testid="close" onClick={() => ref.current?.close()}>{t('Cerrar', 'Close')}</button></header>
        <div className="overflow-y-auto px-6 pb-6 pt-2">{children}</div>
      </div>
    </dialog>
  );
}

export function Citation({ id }: { id: string }) {
  const p = publicationById.get(id)!;
  return (
    <span className="[overflow-wrap:anywhere]">{p.authors} {p.title}. <i>{p.journal}</i>. {p.year}. <a href={`https://doi.org/${p.doi}`} target="_blank" rel="noopener">DOI {p.doi}</a>
      {p.pmid && <>, <a href={`https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/`} target="_blank" rel="noopener">PubMed {p.pmid}</a></>}</span>
  );
}
/** Short link: first author and year. */
export function Cite({ id }: { id: string }) {
  const p = publicationById.get(id)!;
  return <a href={`https://doi.org/${p.doi}`} target="_blank" rel="noopener" title={`${p.title}. ${p.journal}`}>{p.authors.split(' ')[0].replace(/,$/, '')}, {p.year}</a>;
}
export const RegLink = ({ id, children }: { id: string; children: ReactNode }) => <a href={regulatoryById.get(id)!.url} target="_blank" rel="noopener">{children}</a>;
