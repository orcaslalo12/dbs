import { lazy, Suspense, useEffect, useState } from 'react';
import { MriPane } from '../mri/MriPane';
import { MAX, MIN, PLANES, inBounds, mm, plainPoint, voxelIndex, type PlaneId } from '../lib/space';
import { STRUCTURES, labelName } from '../lib/structures';
import type { Vec3 } from '../lib/types';
import { MODE_AXIS, useAtlas, type Mode, type ViewName } from '../store/atlas';
import { T1_BYTES, useImaging } from '../store/imaging';
import { CopyButton, Tip } from './ui';

const BrainViewer = lazy(() => import('../viewer3d/BrainViewer'));
const MODES: [Mode, string][] = [['whole', 'Whole'], ['axial', 'Axial cut'], ['coronal', 'Coronal cut'], ['sagittal', 'Sagittal cut'], ['crop', 'Crop']];
const VIEWS: [ViewName, string][] = [['home', 'Oblique'], ['superior', 'Superior'], ['inferior', 'Inferior'], ['anterior', 'Anterior'], ['posterior', 'Posterior'], ['left', 'Left'], ['right', 'Right']];
const REMOVED = [['Left', 'Right'], ['Posterior', 'Anterior'], ['Inferior', 'Superior']];

function Check({ k, children }: { k: 'allMarkers' | 'bothSides' | 'labels' | 'grid' | 'autoCentre' | 'overlay' | 'linked' | 'radiological'; children: React.ReactNode }) {
  const s = useAtlas();
  return <label className="toggle"><input id={`opt-${k}`} type="checkbox" checked={s[k]} onChange={(e) => s.set({ [k]: e.target.checked, ...(k === 'linked' && e.target.checked ? { slices: s.cursor } : {}) })} />{children}</label>;
}

function CutControls() {
  const s = useAtlas();
  const axis = MODE_AXIS[s.mode];
  if (axis !== undefined) return (
    <div className="float-panel bottom-3 left-3 right-3 max-w-[460px] flex items-center gap-3 flex-wrap">
      <input type="range" className="flex-1 min-w-32" min={MIN[axis]} max={MAX[axis]} value={Math.round(s.slices[axis])} aria-label="Cut depth" onChange={(e) => s.setSlice(axis, +e.target.value)} />
      <output className="num text-teal" data-testid="cut-depth">{'XYZ'[axis]} {mm(Math.round(s.slices[axis]))} mm</output>
      <button className="btn" onClick={() => s.set({ flipped: !s.flipped })}>Flip side</button>
      <span className="text-soft text-[12.5px]">{REMOVED[axis][s.flipped ? 0 : 1]} part removed</span>
    </div>
  );
  if (s.mode !== 'crop') return null;
  return (
    <div className="float-panel bottom-3 left-3 w-[330px] max-w-[calc(100%-24px)] grid gap-1">
      {[0, 1, 2].map((a) => (
        <div key={a} className="grid grid-cols-[auto_1fr_1fr_auto] items-center gap-2 num text-[12px]">
          <span className="w-12">{'LPI'[a]} {mm(s.box.lo[a])}</span>
          <input type="range" min={MIN[a]} max={MAX[a]} value={s.box.lo[a]} aria-label={`${['Left', 'Posterior', 'Inferior'][a]} crop limit`} onChange={(e) => s.setBox(a as 0, 'lo', +e.target.value)} />
          <input type="range" min={MIN[a]} max={MAX[a]} value={s.box.hi[a]} aria-label={`${['Right', 'Anterior', 'Superior'][a]} crop limit`} onChange={(e) => s.setBox(a as 0, 'hi', +e.target.value)} />
          <span className="w-12 text-right">{'RAS'[a]} {mm(s.box.hi[a])}</span>
        </div>
      ))}
      <div className="flex gap-1.5 mt-1"><button className="btn" onClick={s.exposeTarget}>Expose target</button><button className="btn" onClick={() => s.setMode('whole')}>Restore tissue</button></div>
    </div>
  );
}

function ViewerPanel() {
  const s = useAtlas();
  const [open, setOpen] = useState(false);
  return (
    <div className="viewer relative min-h-0 min-w-0 bg-[#070b12]" data-testid="viewer">
      <Suspense fallback={<div className="notice" role="status"><p>Loading the 3D viewer…</p></div>}><BrainViewer /></Suspense>
      <div className="absolute top-3 left-3 right-3 flex flex-wrap items-start gap-2 pointer-events-none [&>*]:pointer-events-auto">
        <div className="flex flex-wrap gap-1" role="group" aria-label="Display mode">
          {MODES.map(([k, l]) => <button key={k} className="btn" data-testid={`mode-${k}`} aria-pressed={s.mode === k} onClick={() => (k === 'crop' && s.mode !== 'crop' ? s.exposeTarget() : s.setMode(k))}>{l}</button>)}
        </div>
        <div className="ml-auto flex gap-1">
          <select className="field" id="view" aria-label="Camera view" value="" onChange={(e) => s.look(e.target.value as ViewName)}>
            <option value="" disabled>View from…</option>{VIEWS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <button className="btn hide-sm" onClick={() => s.look('close')}>Close-up</button>
          <button className="btn" aria-expanded={open} aria-pressed={open} onClick={() => setOpen(!open)}>Display</button>
        </div>
      </div>
      {open && (
        <div className="float-panel top-14 right-3 w-[270px] max-h-[calc(100%-68px)] overflow-y-auto grid gap-3">
          <label className="grid gap-1 text-[13px]"><span className="flex justify-between"><span>Brain surface opacity</span><span className="num" data-testid="opacity">{Math.round(s.opacity * 100)}%</span></span>
            <input id="opacity" type="range" min={0} max={100} value={Math.round(s.opacity * 100)} onChange={(e) => s.set({ opacity: +e.target.value / 100 })} /></label>
          <div className="grid gap-1"><span className="text-[13px]">Hemisphere shown</span>
            <div className="grid grid-cols-3 gap-1">{([['L', 'Left'], ['both', 'Both'], ['R', 'Right']] as const).map(([k, l]) => <button key={k} className="btn !px-1" data-testid={`hemi-${k}`} aria-pressed={s.hemisphere === k} onClick={() => s.set({ hemisphere: k })}>{l}</button>)}</div></div>
          <div className="grid gap-1.5"><Check k="allMarkers">Show other landmarks</Check><Check k="bothSides">Show left and right together</Check><Check k="labels">Label every landmark</Check><Check k="autoCentre">Centre on the selected target</Check><Check k="grid">Coordinate grid</Check></div>
          <fieldset className="grid gap-1.5"><legend className="text-[13px] mb-1">Deep structures <Tip>Harvard-Oxford atlas at 50% probability. The atlas comes from a different MNI template version, so borders are approximate.</Tip></legend>
            {STRUCTURES.map((x) => <label key={x.key} className="toggle"><input type="checkbox" checked={s.structures.includes(x.key)} onChange={(e) => s.set({ structures: e.target.checked ? [...s.structures, x.key] : s.structures.filter((k) => k !== x.key) })} /><i aria-hidden className="w-3 h-3 rounded-sm" style={{ background: x.color }} />{x.name}</label>)}
          </fieldset>
        </div>
      )}
      <CutControls />
    </div>
  );
}

function Navigator() {
  const s = useAtlas();
  const { t1, labels } = useImaging();
  const [text, setText] = useState<string[]>(['', '', '']);
  const [error, setError] = useState('');
  const key = s.cursor.join();
  useEffect(() => { setText(s.cursor.map((v) => String(Number(v.toFixed(2)) + 0))); setError(''); }, [key]); // eslint-disable-line
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const p = text.map((x) => (x.trim() ? Number(x.replace('−', '-').replace(',', '.')) : NaN)) as Vec3;
    if (p.some(Number.isNaN)) return setError('Enter a number for X, Y and Z.');
    if (!inBounds(p)) return setError(`Outside the template. Limits: X ${MIN[0]} to ${MAX[0]}, Y ${MIN[1]} to ${MAX[1]}, Z ${MIN[2]} to ${MAX[2]}.`);
    setError(''); s.goTo(p);
  };
  const i = voxelIndex(s.cursor);
  const where = labels ? labelName(labels[i]) ?? (t1 && t1[i] === 0 ? 'Outside the brain mask' : 'No deep structure label') : '';
  return (
    <div className="border-y border-line bg-panel px-3 py-2 flex flex-wrap items-center gap-x-4 gap-y-2">
      <form onSubmit={submit} className="flex items-center gap-1.5" aria-label="Go to MNI coordinate">
        {'XYZ'.split('').map((l, a) => <label key={l} className="flex items-center gap-1 text-soft text-[13px]">{l}<input id={`coord-${l}`} className="field num w-[70px]" inputMode="text" autoComplete="off" value={text[a]} onChange={(e) => setText(text.map((v, j) => (j === a ? e.target.value : v)))} /></label>)}
        <button className="btn">Go</button>
      </form>
      <CopyButton text={plainPoint(s.cursor)} />
      <span className="text-[13px]" data-testid="structure">{where}</span>
      <div className="slice-tools flex flex-wrap items-center gap-x-3 gap-y-1.5 ml-auto">
        <label className="flex items-center gap-1.5 text-[13px] text-soft">Zoom<input id="zoom" type="range" className="w-20" min={1} max={8} step={0.5} value={s.zoom} onChange={(e) => s.set({ zoom: +e.target.value })} /></label>
        <label className="flex items-center gap-1.5 text-[13px] text-soft">Brightness<input id="brightness" type="range" className="w-20" min={-90} max={60} value={s.brightness} onChange={(e) => s.set({ brightness: +e.target.value })} /></label>
        <Check k="linked">Linked planes</Check><Check k="radiological">Radiological</Check><Check k="overlay">Structure overlay</Check>
      </div>
      {error && <p role="alert" className="basis-full text-amber text-[13px]">{error}</p>}
    </div>
  );
}

export function Stage() {
  const [big, setBig] = useState<PlaneId | null>(null);
  const im = useImaging();
  useEffect(() => { if (!big) return; const f = (e: KeyboardEvent) => e.key === 'Escape' && setBig(null); addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [big]);
  return (
    <main className="stage">
      <ViewerPanel />
      <Navigator />
      <div className="planes relative">
        {im.error ? <div className="notice" role="alert"><p>The MRI volume could not be loaded. {im.error}</p><button className="btn" onClick={im.load}>Try again</button></div>
          : PLANES.map((p) => <MriPane key={p.id} plane={p} expanded={big === p.id} onExpand={() => setBig(big === p.id ? null : p.id)} />)}
        {!im.t1 && !im.error && <div className="notice bg-base/90" role="status"><p>Loading the MNI152 volume</p><progress className="w-48" max={T1_BYTES} value={im.received} /></div>}
      </div>
    </main>
  );
}
