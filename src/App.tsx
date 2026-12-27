import { useEffect } from 'react';
import { Dialogs } from './components/Dialogs';
import { Brain, Planes, Tools } from './components/Stage';
import { Logo } from './components/ui';
import { BRAND } from './lib/brand';
import { useLang } from './lib/useLang';
import { Compare } from './panels/Compare';
import { Detail } from './panels/Detail';
import { Explore } from './panels/Explore';
import { Learn } from './panels/Learn';
import { Ultrasound } from './panels/Ultrasound';
import { Variability } from './panels/Variability';
import { WORKSPACES, useAtlas, type DialogName, type Tab, type Workspace } from './store/atlas';
import { useImaging } from './store/imaging';

const NAMES: Record<Workspace, [string, string]> = { explore: ['Explorar', 'Explore'], compare: ['DBS o ultrasonido', 'DBS or ultrasound'], variability: ['Variabilidad', 'Variability'], ultrasound: ['Cómo funciona el ultrasonido', 'How ultrasound works'], learn: ['Practicar', 'Practise'] };
const PANELS: Record<Workspace, () => React.ReactNode> = { explore: Explore, compare: Compare, variability: Variability, ultrasound: Ultrasound, learn: Learn };
const MENU: [DialogName, string, string][] = [['sources', 'Fuentes y límites', 'Sources and limits'], ['references', 'Referencias', 'References'], ['export', 'Exportar datos', 'Export data'], ['guide', 'Guía rápida', 'Quick guide'], ['shortcuts', 'Teclado', 'Keyboard'], ['about', 'Acerca de', 'About']];

const linked = typeof location === 'undefined' ? '' : location.hash.slice(1);

export default function App() {
  const s = useAtlas();
  const { t, lang } = useLang();
  const load = useImaging((x) => x.load);
  const Panel = PANELS[s.workspace];
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  // The address keeps the section, so a link can open it directly.
  useEffect(() => { try { history.replaceState(null, '', `#${s.workspace}`); } catch { /* embedded page */ } }, [s.workspace]);
  useEffect(() => {
    const seen = `${BRAND.storage}:guide`;
    try { if (!localStorage.getItem(seen)) { localStorage.setItem(seen, '1'); useAtlas.getState().set({ dialog: 'guide' }); } } catch { /* storage unavailable */ }
    const go = () => { const w = location.hash.slice(1) as Workspace; if (WORKSPACES.includes(w) && w !== useAtlas.getState().workspace) useAtlas.getState().open(w); };
    const key = (e: KeyboardEvent) => {
      const a = useAtlas.getState();
      if (a.dialog || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input:not([type=range]):not([type=checkbox]), select, textarea')) return;
      const inAtlas = a.workspace === 'explore';
      const run: Record<string, (() => void) | false> = {
        '/': () => { if (!inAtlas) a.open('explore'); a.set({ tab: 'panel' }); requestAnimationFrame(() => document.getElementById('search')?.focus()); },
        n: inAtlas && (() => a.step(1)), p: inAtlas && (() => a.step(-1)), s: inAtlas && (() => a.setSide(a.side === 'L' ? 'R' : 'L')), h: () => a.look('home'), '?': () => a.set({ dialog: 'shortcuts' }),
        1: () => a.toggleCut(2), 2: () => a.toggleCut(1), 3: () => a.toggleCut(0), v: a.openWindow, 0: a.closeCuts,
      };
      const f = run[e.key.toLowerCase()];
      if (f) { e.preventDefault(); f(); }
    };
    if (WORKSPACES.includes(linked as Workspace) && linked !== 'explore') useAtlas.getState().open(linked as Workspace);
    addEventListener('keydown', key); addEventListener('hashchange', go);
    return () => { removeEventListener('keydown', key); removeEventListener('hashchange', go); };
  }, []);
  const tabs: [Tab, string][] = s.workspace === 'ultrasound' ? [] : [['panel', s.workspace === 'explore' ? t('Dianas', 'Targets') : t('Contenido', 'Content')], ['brain', '3D'], ['mri', t('Resonancia', 'MRI')], ...(s.workspace === 'explore' ? [['detail', t('Ficha', 'Record')] as [Tab, string]] : [])];
  return (
    <div className="app" data-tab={s.workspace === 'ultrasound' ? 'panel' : s.tab}>
      <header className="flex items-center gap-x-5 gap-y-1.5 px-3 py-2 flex-wrap">
        <div className="flex items-center gap-2"><Logo /><span className="text-[20px] font-semibold tracking-[-.01em]">{BRAND.name}</span></div>
        <nav className="nav max-md:order-3 max-md:w-full" aria-label={t('Secciones', 'Sections')}>
          {WORKSPACES.map((w) => <button key={w} data-testid={`ws-${w}`} aria-current={s.workspace === w ? 'page' : undefined} onClick={() => s.open(w)}>{t(...NAMES[w])}</button>)}
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          <div className="flex rounded-full border border-line bg-panel p-0.5" role="group" aria-label="Idioma / Language">{(['es', 'en'] as const).map((l) => <button key={l} data-testid={`lang-${l}`} aria-pressed={lang === l} aria-label={l === 'es' ? 'Español' : 'English'} onClick={() => s.setLang(l)} className={`px-2.5 h-7 rounded-full text-[13px] font-medium ${lang === l ? 'bg-ink text-white' : 'text-soft'}`}>{l.toUpperCase()}</button>)}</div>
          <select className="btn appearance-none w-[84px]" id="menu" aria-label={t('Más opciones', 'More options')} value="" onChange={(e) => { if (e.target.value === 'reset') s.reset(); else s.set({ dialog: e.target.value as DialogName }); }}>
            <option value="" disabled>{t('Más…', 'More…')}</option>{MENU.map(([k, es, en]) => <option key={k} value={k}>{t(es, en)}</option>)}<option value="reset">{t('Restablecer vista', 'Reset view')}</option>
          </select>
        </div>
      </header>
      <main className="work" data-ws={s.workspace}><Panel key={s.workspace} /><Brain /><Tools /><Planes />{s.workspace === 'explore' && <Detail />}</main>
      <footer>
        {tabs.length > 0 && <div className="tabs bg-panel border-t border-line" role="group" aria-label={t('Vista', 'View')}>{tabs.map(([k, l]) => <button key={k} data-testid={`tab-${k}`} className={`h-12 ${s.tab === k ? 'font-semibold shadow-[inset_0_2px_0_var(--color-ink)]' : 'text-soft'}`} aria-pressed={s.tab === k} onClick={() => s.set({ tab: k })}>{l}</button>)}</div>}
        <p className="px-4 pb-1.5 max-md:pt-1 text-[12.5px] text-soft">{t('Para educación e investigación. No sirve para planear cirugías ni decidir tratamientos.', 'For education and research. Not for surgical planning or treatment decisions.')}</p>
      </footer>
      <Dialogs />
    </div>
  );
}
