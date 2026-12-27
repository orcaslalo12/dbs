import { lazy, Suspense, useEffect, useState } from 'react';
import { voxelIndex, MAX, MIN, PLANES, inBounds, mm, plainPoint, type PlaneId } from '../lib/space';
import { STRUCTURES, labelName } from '../lib/structures';
import type { Vec3 } from '../lib/types';
import { useLang } from '../lib/useLang';
import { MriPane } from '../mri/MriPane';
import { useAtlas, type Toggle, type ViewName } from '../store/atlas';
import { T1_BYTES, useImaging } from '../store/imaging';
import { CopyButton, Tip } from './ui';

const BrainViewer = lazy(() => import('../viewer3d/BrainViewer'));

function Check({ k, children }: { k: Toggle; children: React.ReactNode }) {
  const s = useAtlas();
  return <label className="toggle"><input id={`opt-${k}`} type="checkbox" checked={s[k]} onChange={(e) => s.set({ [k]: e.target.checked, ...(k === 'linked' && e.target.checked ? { slices: s.cursor } : {}) })} />{children}</label>;
}

function CutControls() {
  const s = useAtlas();
  const { t } = useLang();
  const open = s.cuts.on.some(Boolean);
  return (
    <div className="bay-panel bottom-3 left-3 max-w-[calc(100%-24px)] flex flex-wrap items-start gap-1.5 !p-2.5" role="group" aria-label={t('Cortes del cerebro', 'Brain cuts')}>
      {PLANES.map((p) => {
        const on = s.cuts.on[p.n], name = t(p.label);
        return (
          <div key={p.id} className="grid gap-1">
            <div className="flex gap-0.5"><button className="bay-btn flex-1" data-testid={`toggle-${p.id}`} aria-pressed={on} onClick={() => s.toggleCut(p.n)}>{name}</button>
              {on && <button className="bay-btn !px-2" title={t('Quitar el otro lado', 'Remove the other side')} aria-label={t(`Quitar el otro lado del corte ${name.toLowerCase()}`, `Remove the other side of the ${name.toLowerCase()} cut`)} onClick={() => s.flipCut(p.n)}>⇄</button>}</div>
            {on && <label className="grid text-[12px] num"><span className="sr-only">{t(`Posición del corte ${name.toLowerCase()} en 3D`, `${name} cut position in 3D`)}</span>
              <input type="range" className="w-[106px]" min={MIN[p.n]} max={MAX[p.n]} value={Math.round(s.slices[p.n])} onChange={(e) => s.setSlice(p.n, +e.target.value)} /><output className="text-center" data-testid={`cut-${p.id}`}>{'XYZ'[p.n]} {mm(Math.round(s.slices[p.n]))}</output></label>}
          </div>
        );
      })}
      <button className="bay-btn" data-testid="window" onClick={s.openWindow}>{t('Ventana al cursor', 'Window to the cursor')}</button>
      {open && <button className="bay-btn" data-testid="close-cuts" onClick={s.closeCuts}>{t('Cerrar', 'Close')}</button>}
      <span className="h-8 grid place-items-center"><Tip>{t('Enciende un plano para cortar el cerebro. Con dos se abre una cuña y con tres, una ventana que llega al cursor. Las caras muestran la misma resonancia de los cortes 2D.', 'Turn on a plane to cut the brain. Two open a wedge, and three open a window that reaches the cursor. The faces show the same MRI as the 2D slices.')}</Tip></span>
    </div>
  );
}

const VIEWS: [ViewName, string, string][] = [['home', 'Oblicua', 'Oblique'], ['superior', 'Superior', 'Superior'], ['inferior', 'Inferior', 'Inferior'], ['anterior', 'Anterior', 'Anterior'], ['posterior', 'Posterior', 'Posterior'], ['left', 'Izquierda', 'Left'], ['right', 'Derecha', 'Right'], ['close', 'Acercar al punto', 'Close-up of the point']];

export function Brain() {
  const s = useAtlas();
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  return (
    <div className="brain bay" data-testid="viewer">
      <Suspense fallback={<div className="notice" role="status"><p>{t('Cargando el visor 3D…', 'Loading the 3D viewer…')}</p></div>}><BrainViewer /></Suspense>
      <div className="absolute top-3 right-3 flex gap-1.5">
        <select className="bay-btn appearance-none w-[116px]" id="view" aria-label={t('Vista de la cámara', 'Camera view')} value="" onChange={(e) => s.look(e.target.value as ViewName)}>
          <option value="" disabled>{t('Ver desde…', 'View from…')}</option>{VIEWS.map(([k, es, en]) => <option key={k} value={k}>{t(es, en)}</option>)}
        </select>
        <button className="bay-btn" data-testid="display" aria-expanded={open} aria-pressed={open} onClick={() => setOpen(!open)}>{t('Capas', 'Layers')}</button>
      </div>
      {open && (
        <div className="bay-panel top-14 right-3 w-[264px] max-h-[calc(100%-68px)] overflow-y-auto grid gap-3">
          <label className="grid gap-1 text-[13px]"><span className="flex justify-between"><span>{t('Opacidad de la corteza', 'Cortex opacity')}</span><span className="num" data-testid="opacity">{Math.round(s.opacity * 100)}%</span></span>
            <input id="opacity" type="range" min={0} max={100} value={Math.round(s.opacity * 100)} onChange={(e) => s.set({ opacity: +e.target.value / 100 })} /></label>
          <div className="grid gap-1.5">
            <Check k="others">{t('Mostrar las demás dianas', 'Show the other targets')}</Check><Check k="bothSides">{t('Mostrar ambos lados', 'Show both sides')}</Check><Check k="labels">{t('Poner nombre a todos los puntos', 'Name every point')}</Check>
            <Check k="autoCentre">{t('Centrar en la diana elegida', 'Centre on the chosen target')}</Check><Check k="grid">{t('Cuadrícula de coordenadas', 'Coordinate grid')}</Check>
          </div>
          <fieldset className="grid gap-1.5"><legend className="text-[13px] mb-1">{t('Estructuras profundas', 'Deep structures')} <Tip right>{t('Atlas Harvard-Oxford al 50% de probabilidad. Se hizo sobre otra versión de la plantilla MNI, así que los bordes son aproximados.', 'Harvard-Oxford atlas at 50% probability. It was made on another MNI template version, so borders are approximate.')}</Tip></legend>
            {STRUCTURES.map((x) => <label key={x.key} className="toggle"><input type="checkbox" checked={s.structures.includes(x.key)} onChange={(e) => s.set({ structures: e.target.checked ? [...s.structures, x.key] : s.structures.filter((k) => k !== x.key) })} /><i aria-hidden className="w-3 h-3 rounded-full" style={{ background: x.color }} />{t(x.name)}</label>)}
          </fieldset>
        </div>
      )}
      <CutControls />
    </div>
  );
}

export function Tools() {
  const s = useAtlas();
  const { t, lang } = useLang();
  const { t1, labels } = useImaging();
  const [text, setText] = useState<string[]>(['', '', '']);
  const [error, setError] = useState('');
  const [more, setMore] = useState(false);
  const key = s.cursor.join();
  useEffect(() => { setText(s.cursor.map((v) => String(Number(v.toFixed(2)) + 0))); setError(''); }, [key]); // eslint-disable-line
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const p = text.map((x) => (x.trim() ? Number(x.replace('−', '-').replace(',', '.')) : NaN)) as Vec3;
    if (p.some(Number.isNaN)) return setError(t('Escribe un número en X, Y y Z.', 'Enter a number for X, Y and Z.'));
    if (!inBounds(p)) return setError(t(`Fuera de la plantilla. Límites: X ${MIN[0]} a ${MAX[0]}, Y ${MIN[1]} a ${MAX[1]}, Z ${MIN[2]} a ${MAX[2]}.`, `Outside the template. Limits: X ${MIN[0]} to ${MAX[0]}, Y ${MIN[1]} to ${MAX[1]}, Z ${MIN[2]} to ${MAX[2]}.`));
    setError(''); s.goTo(p);
  };
  const i = voxelIndex(s.cursor);
  const where = labels ? labelName(labels[i], lang) ?? (t1 && t1[i] === 0 ? t('Fuera del cerebro', 'Outside the brain') : t('Sin estructura profunda marcada', 'No deep structure labelled')) : '';
  return (
    <div className="tools card px-3 py-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <form onSubmit={submit} className="flex items-center gap-1.5" aria-label={t('Ir a una coordenada MNI', 'Go to an MNI coordinate')}>
          {'XYZ'.split('').map((l, a) => <label key={l} className="flex items-center gap-1 text-soft text-[13px]">{l}<input id={`coord-${l}`} className="field num w-[62px]" autoComplete="off" value={text[a]} onChange={(e) => setText(text.map((v, j) => (j === a ? e.target.value : v)))} /></label>)}
          <button className="btn">{t('Ir', 'Go')}</button>
        </form>
        <span className="hide-sm"><CopyButton text={plainPoint(s.cursor)} /></span>
        <span className="text-[13px]" data-testid="structure">{where}</span>
        <button className="btn ml-auto" data-testid="mri-options" title={t('Ajustes de la resonancia', 'MRI settings')} aria-expanded={more} aria-pressed={more} onClick={() => setMore(!more)}>{t('Ajustes', 'Settings')}</button>
      </div>
      {error && <p role="alert" className="text-fus text-[13px] mt-1">{error}</p>}
      {more && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2">
          <label className="flex items-center gap-1.5 text-[13px]">Zoom<input id="zoom" type="range" className="w-24" min={1} max={8} step={0.5} value={s.zoom} onChange={(e) => s.set({ zoom: +e.target.value })} /></label>
          <label className="flex items-center gap-1.5 text-[13px]">{t('Brillo', 'Brightness')}<input id="brightness" type="range" className="w-24" min={-90} max={60} value={s.brightness} onChange={(e) => s.set({ brightness: +e.target.value })} /></label>
          <Check k="linked">{t('Mover los tres planos juntos', 'Move the three planes together')}</Check>
          <Check k="radiological">{t('Vista radiológica', 'Radiological view')} <Tip right>{t('La derecha del paciente aparece a la izquierda de la pantalla en los cortes axial y coronal. Sin marcar, se usa la convención neurológica.', 'Patient right appears on the left of the screen in the axial and coronal slices. Unticked, the neurological convention is used.')}</Tip></Check>
          <Check k="overlay">{t('Colorear estructuras', 'Colour structures')}</Check>
        </div>
      )}
    </div>
  );
}

export function Planes() {
  const [big, setBig] = useState<PlaneId | null>(null);
  const { t } = useLang();
  const im = useImaging();
  useEffect(() => { if (!big) return; const f = (e: KeyboardEvent) => e.key === 'Escape' && setBig(null); addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [big]);
  return (
    <div className="planes">
      {im.error ? <div className="notice" role="alert"><p>{t('No se pudo cargar la resonancia.', 'The MRI volume could not be loaded.')} {im.error}</p><button className="btn" onClick={im.load}>{t('Reintentar', 'Try again')}</button></div>
        : PLANES.map((p) => <MriPane key={p.id} plane={p} expanded={big === p.id} onExpand={() => setBig(big === p.id ? null : p.id)} />)}
      {!im.t1 && !im.error && <div className="notice bay rounded-xl" role="status"><p>{t('Cargando la resonancia MNI152', 'Loading the MNI152 MRI')}</p><progress className="w-40" max={T1_BYTES} value={im.received} /></div>}
    </div>
  );
}
