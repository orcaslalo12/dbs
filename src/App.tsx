import { useEffect } from 'react';
import { Dialogs } from './components/Dialogs';
import { InfoPanel } from './components/InfoPanel';
import { Library } from './components/Library';
import { Stage } from './components/Stage';
import { useAtlas, type DialogName, type Mode } from './store/atlas';
import { useImaging } from './store/imaging';

const LINKS: [DialogName, string][] = [['compare', 'Compare'], ['export', 'Export'], ['references', 'References'], ['guide', 'Guide'], ['about', 'About']];
const MODES: Mode[] = ['whole', 'axial', 'coronal', 'sagittal', 'crop'];

export default function App() {
  const s = useAtlas();
  const load = useImaging((x) => x.load);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const seen = 'dbs-atlas:guide';
    try { if (!localStorage.getItem(seen)) { localStorage.setItem(seen, '1'); useAtlas.getState().set({ dialog: 'guide' }); } } catch { /* storage unavailable */ }
    const key = (e: KeyboardEvent) => {
      const a = useAtlas.getState();
      if (a.dialog || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input:not([type=range]):not([type=checkbox]), select, textarea')) return;
      const run: Record<string, () => void> = {
        '/': () => { a.set({ tab: 'targets' }); requestAnimationFrame(() => document.getElementById('search')?.focus()); },
        n: () => a.step(1), p: () => a.step(-1), s: () => a.setSide(a.side === 'L' ? 'R' : 'L'), h: () => a.look('home'), '?': () => a.set({ dialog: 'shortcuts' }),
      };
      const f = run[e.key.toLowerCase()] ?? (/^[1-5]$/.test(e.key) ? () => (e.key === '5' ? a.exposeTarget() : a.setMode(MODES[+e.key - 1])) : undefined);
      if (f) { e.preventDefault(); f(); }
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);
  return (
    <div className="app" data-tab={s.tab}>
      <header className="flex items-center gap-x-4 gap-y-1 px-4 py-2 border-b border-line bg-panel flex-wrap">
        <div className="mr-auto"><h1 className="text-[19px] font-semibold leading-tight">DBS Atlas</h1><p className="text-[12.5px] text-soft leading-tight">Functional Neurosurgery &amp; Stereotactic Neuroanatomy</p></div>
        <nav className="flex flex-wrap gap-1" aria-label="Main">
          {LINKS.map(([k, l]) => <button key={k} className={`btn !border-transparent !bg-transparent !px-2.5 ${k === 'guide' || k === 'compare' || k === 'references' ? 'hide-sm' : ''}`} onClick={() => s.set({ dialog: k })}>{l}{k === 'compare' && s.compare.length > 0 && <span className="num text-amber">{s.compare.length}</span>}</button>)}
          <button className="btn" onClick={() => s.set({ dialog: 'sources' })}>Sources &amp; limits</button>
          <button className="btn" onClick={s.reset}>Reset</button>
        </nav>
      </header>
      <div className="work"><Library /><Stage /><InfoPanel /></div>
      <footer className="border-t border-line bg-panel">
        <div className="tabs" role="group" aria-label="Section">{([['targets', 'Targets'], ['brain', '3D brain'], ['mri', 'MRI'], ['info', 'Details']] as const).map(([k, l]) => <button key={k} className={`h-12 ${s.tab === k ? 'text-teal font-semibold' : 'text-soft'}`} aria-pressed={s.tab === k} onClick={() => s.set({ tab: k })}>{l}</button>)}</div>
        <p className="px-4 py-1 text-[12.5px] text-soft">Education and research only. Not for surgical planning or treatment decisions.</p>
      </footer>
      <Dialogs />
    </div>
  );
}
