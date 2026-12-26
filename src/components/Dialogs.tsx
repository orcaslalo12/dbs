import { useMemo, useState } from 'react';
import { byId, modalityText, originText, pointFor, publications, regulatory, statusText, targets } from '../lib/database';
import { toCsv, toJson, toRis } from '../lib/exporters';
import { distance, formatPoint } from '../lib/space';
import { useAtlas, visibleTargets, type DialogName } from '../store/atlas';
import { Citation } from './InfoPanel';
import { CopyButton, Modal } from './ui';

function Sources() {
  return (
    <div className="prose-sm">
      <p className="rounded-md bg-raised p-3"><strong>For education and research only.</strong> This atlas is not a surgical navigation system, a patient-specific planning tool, clinical decision support or a validated way to place an electrode or a lesion. It does not replace professional neuroanatomical or neurosurgical judgement.</p>
      <h3>What a point means</h3>
      <p>The landmarks come from different kinds of measurement, and they are not interchangeable:</p>
      <ul>
        <li><b>Electrode tip.</b> The end of the lead. Stimulation may have been delivered several millimetres above it.</li>
        <li><b>Active contact.</b> The contact used for therapy, averaged across patients.</li>
        <li><b>Outcome map.</b> The peak or centre of a statistical map relating stimulation to benefit.</li>
        <li><b>Lesion outcome map.</b> The same idea for focused ultrasound, based on the thermal lesion.</li>
        <li><b>Tractography estimate.</b> A position inferred from diffusion imaging.</li>
      </ul>
      <p>None of them outlines a nucleus, a stimulation field or a lesion volume. The spheres and rings are enlarged so they can be seen.</p>
      <h3>Uncertainty</h3>
      <p>Studies used several MNI template versions (6th generation, 2009a, 2009b; symmetric and asymmetric). Published values are placed on the 2009a symmetric template without registration, which can shift a point by a few millimetres. The points have not been validated against anatomical borders on this MRI. When a source gives one side, the other is an x-mirror and is labelled as mirrored.</p>
      <p>Status labels refer to United States labelling as read in December 2026. They cover the target and condition, not the exact point. Check the current label and local regulation.</p>
      <h3>Imaging data</h3>
      <ul>
        <li><b>MRI.</b> <a href="https://www.mcgill.ca/bic/icbm152-152-nonlinear-atlases-version-2009" target="_blank" rel="noopener">ICBM 152 nonlinear symmetric 2009a</a>, T1-weighted, 1 mm, brain-masked. It is an average of many people, not an individual scan. Copyright (C) 1993–2004 Louis Collins, McConnell Brain Imaging Centre, Montreal Neurological Institute, McGill University. Converted copy distributed with Nilearn, used unchanged.</li>
        <li><b>Brain surface.</b> Computed for this atlas from the grey and white matter maps of the same template, then smoothed and simplified. It is an illustration of the template surface, not a segmentation of a person.</li>
        <li><b>Deep structures.</b> <a href="https://fsl.fmrib.ox.ac.uk/fsl/docs/license.html" target="_blank" rel="noopener">Harvard-Oxford subcortical atlas</a>, probability of at least 50%, CC BY-SA 4.0. Meshes and the label volume are adapted from it and carry the same licence. It was built on another MNI template version and it does not separate GPe from GPi, thalamic nuclei or the STN.</li>
      </ul>
      <h3>Regulatory sources</h3>
      <ul>{regulatory.map((r) => <li key={r.id}><a href={r.url} target="_blank" rel="noopener">{r.title}</a></li>)}</ul>
    </div>
  );
}

function About() {
  return (
    <div className="prose-sm">
      <p>DBS Atlas shows published landmarks for deep brain stimulation and MR-guided focused ultrasound on one MNI152 brain. The two techniques are stored, coloured and filtered separately, and each landmark links to its own source.</p>
      <h3>Coordinate convention</h3>
      <p>All positions are MNI152 coordinates in millimetres, in RAS order: X grows towards patient right, Y towards the front and Z towards the top. The origin sits near the anterior commissure. MRI slices use the nearest 1 mm voxel, while labels keep the published decimals.</p>
      <p>In radiological view, patient right appears on the left of the axial and coronal slices. Turn it off for the neurological convention. The 3D view always shows the brain as it is in space, so check the letters when you compare the two.</p>
      <h3>AC-PC and Talairach</h3>
      <p>Surgical coordinates measured from the commissures are a different system. This atlas never converts between systems. If a source published AC-PC values only, they appear as text and no point is drawn. When a paper made its own conversion to MNI, the entry says so.</p>
      <h3>Linked and independent planes</h3>
      <p>With linked planes on, a click moves the shared cursor and all three slices follow. Turn linking off to scroll one plane without moving the cursor.</p>
      <h3>Acknowledgement</h3>
      <p>The idea and several interaction patterns follow the <a href="https://rasan17.github.io/dbs/" target="_blank" rel="noopener">DBS Atlas by rasan17</a>. This is a separate implementation with its own code and a database checked again from the sources.</p>
    </div>
  );
}

function References() {
  return (
    <div className="prose-sm"><ol className="grid gap-3 list-decimal pl-6">{[...publications].sort((a, b) => a.authors.localeCompare(b.authors)).map((p) => {
      const used = targets.filter((t) => t.reference === p.id || t.original === p.id);
      return <li key={p.id} className="[overflow-wrap:anywhere]"><Citation p={p} />{used.length > 0 && <div className="text-soft text-[13px]">Used for {[...new Set(used.map((t) => `${t.abbr} (${t.modality === 'FUS' ? 'ultrasound' : 'DBS'}, ${t.condition})`))].join('; ')}</div>}</li>;
    })}</ol></div>
  );
}

const FORMATS = { csv: ['CSV', toCsv, 'text/csv'], json: ['JSON', toJson, 'application/json'], ris: ['References (RIS)', toRis, 'application/x-research-info-systems'] } as const;
function Export() {
  const s = useAtlas();
  const [f, setF] = useState<keyof typeof FORMATS>('csv');
  const [scope, setScope] = useState<'visible' | 'selected' | 'favourites'>('visible');
  const list = scope === 'selected' ? [byId.get(s.selectedId)!] : scope === 'favourites' ? targets.filter((t) => s.favourites.includes(t.id)) : visibleTargets(s);
  const text = useMemo(() => FORMATS[f][1](list), [f, list.map((t) => t.id).join()]); // eslint-disable-line
  const save = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([f === 'csv' ? '\ufeff' + text : text], { type: FORMATS[f][2] }));
    a.download = `dbs-atlas-landmarks.${f}`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2">
        <select className="field" id="export-scope" aria-label="Entries to export" value={scope} onChange={(e) => setScope(e.target.value as typeof scope)}><option value="visible">Entries in the current list</option><option value="selected">Selected target</option><option value="favourites">Favourites</option></select>
        {(Object.keys(FORMATS) as (keyof typeof FORMATS)[]).map((k) => <button key={k} className="btn" aria-pressed={f === k} onClick={() => setF(k)}>{FORMATS[k][0]}</button>)}
        <span className="self-center text-soft">{list.length} {list.length === 1 ? 'entry' : 'entries'}</span>
      </div>
      <textarea readOnly className="num text-[12px] bg-base border border-line rounded-md p-3 h-72 whitespace-pre" value={text} aria-label="Export preview" data-testid="export-text" />
      <p className="text-soft text-[13px]">Mirrored, calculated and unavailable coordinates are marked in the export. RIS lists the first authors stored in the atlas; complete them from the DOI.</p>
      <div className="flex gap-2"><CopyButton text={text} />{!import.meta.env.VITE_NO_DOWNLOAD && <button className="btn" onClick={save} disabled={!list.length}>Download file</button>}</div>
    </div>
  );
}

const tag = (t: typeof targets[number]) => `${t.abbr} (${t.modality === 'FUS' ? 'ultrasound' : 'DBS'}, ${t.condition})`;
function Compare() {
  const s = useAtlas();
  const list = s.compare.map((id) => byId.get(id)!);
  if (list.length < 2) return (
    <div className="grid gap-3"><p>Choose two to four entries to compare. {list.length === 1 && <>You have picked <b>{list[0].abbr}</b> so far.</>}</p>
      <div className="grid sm:grid-cols-2 gap-1 max-h-80 overflow-y-auto">{targets.map((t) => <label key={t.id} className="toggle"><input type="checkbox" checked={s.compare.includes(t.id)} onChange={() => s.toggleCompare(t.id)} />{t.abbr}, {t.modality === 'FUS' ? 'ultrasound' : 'DBS'}, {t.condition}</label>)}</div></div>
  );
  const cells: [string, (t: typeof list[number]) => React.ReactNode][] = [
    ['Technique', (t) => modalityText[t.modality]], ['Condition', (t) => t.condition], ['Status', (t) => statusText[t.status]],
    ['Left', (t) => { const p = pointFor(t, 'L'); return p ? <><span className="num">{formatPoint(p.point)}</span><br /><span className="text-soft">{originText[p.origin]}</span></> : 'Unavailable'; }],
    ['Right', (t) => { const p = pointFor(t, 'R'); return p ? <><span className="num">{formatPoint(p.point)}</span><br /><span className="text-soft">{originText[p.origin]}</span></> : 'Unavailable'; }],
    ['Measures', (t) => t.measurement.description], ['Population', (t) => `${t.study.population || 'Not applicable'}${t.study.n ? ` (n = ${t.study.n})` : ''}`], ['Template', (t) => t.coordinates?.template ?? 'Not applicable'],
  ];
  return (
    <div className="grid gap-4">
      <div className="overflow-x-auto"><table className="w-full text-left text-[13px] border-collapse">
        <thead><tr><th className="w-24" />{list.map((t) => <th key={t.id} className="p-2 align-top min-w-40"><button className="text-amber font-semibold" onClick={() => { s.select(t.id, s.side); s.set({ dialog: null }); }}>{t.abbr}</button><button className="icon-btn ml-1" aria-label={`Remove ${t.abbr}`} onClick={() => s.toggleCompare(t.id)}>✕</button></th>)}</tr></thead>
        <tbody>{cells.map(([l, f]) => <tr key={l} className="border-t border-line"><th className="p-2 pl-0 align-top font-normal text-soft">{l}</th>{list.map((t) => <td key={t.id} className="p-2 align-top">{f(t)}</td>)}</tr>)}</tbody></table></div>
      <div><h3 className="font-semibold mb-1">Distance between landmarks, {s.side === 'L' ? 'left' : 'right'} side</h3>
        <ul>{list.flatMap((a, i) => list.slice(i + 1).map((b) => { const p = pointFor(a, s.side), q = pointFor(b, s.side); return <li key={a.id + b.id}>{tag(a)} to {tag(b)}: <span className="num text-amber">{p && q ? `${distance(p.point, q.point).toFixed(1)} mm` : 'unavailable'}</span></li>; }))}</ul>
        <p className="text-soft text-[13px] mt-1">An electrode site and a thermal lesion are different measurements, and templates differ between studies. Do not rank targets by these distances.</p></div>
      <button className="btn justify-self-start" onClick={() => s.set({ compare: [] })}>Clear comparison</button>
    </div>
  );
}

const STEPS: [string, string][] = [
  ['Pick a landmark', 'Use the library on the left. Filter by technique or condition, or search by nucleus, disease or author. The 3D brain and the three MRI slices move to it.'],
  ['Turn the brain', 'Drag to rotate, scroll to zoom and right-drag to pan. Change to a cut or to Crop to see the MRI inside. Display holds opacity, hemispheres and deep structures.'],
  ['Read the slices', 'Click a slice to move the cursor and scroll to change level. The ring marks the landmark only on its nearest slice. The letters show orientation.'],
  ['Check the evidence', 'The panel on the right says what was measured, in whom, on which template and where it was published. Look for “mirrored” and “unavailable”.'],
];
function Guide() {
  const [i, setI] = useState(0);
  const close = () => useAtlas.getState().set({ dialog: null });
  return (
    <div className="grid gap-3 min-h-44 content-between">
      <div><p className="text-soft text-[13px]">Step {i + 1} of {STEPS.length}</p><h3 className="text-xl font-semibold mt-1">{STEPS[i][0]}</h3><p className="mt-2 text-[15px] max-w-[62ch]">{STEPS[i][1]}</p></div>
      <div className="flex gap-2"><button className="btn" disabled={!i} onClick={() => setI(i - 1)}>Back</button>{i < STEPS.length - 1 ? <button className="btn" onClick={() => setI(i + 1)}>Next</button> : <button className="btn" onClick={close}>Start exploring</button>}<button className="btn ml-auto" onClick={() => useAtlas.getState().set({ dialog: 'sources' })}>Sources and limits</button></div>
    </div>
  );
}
const KEYS = [['/', 'Search'], ['N, P', 'Next or previous target in the list'], ['S', 'Switch side'], ['1 to 5', 'Whole, axial, coronal, sagittal, crop'], ['H', 'Reset the camera'], ['Arrows', 'Move the cursor 1 mm (slice focused)'], ['Page Up, Page Down', 'Change slice (slice focused)'], ['Ctrl + scroll', 'Zoom the slices'], ['?', 'This list']];
const Shortcuts = () => <dl className="grid gap-2">{KEYS.map(([k, d]) => <div key={k} className="grid grid-cols-[170px_1fr]"><dt className="num text-teal">{k}</dt><dd>{d}</dd></div>)}</dl>;

const ALL: Record<DialogName, [string, () => React.ReactNode]> = {
  sources: ['Sources and limitations', Sources], about: ['About this atlas', About], references: ['References', References], export: ['Export', Export], compare: ['Compare targets', Compare], guide: ['Quick guide', Guide], shortcuts: ['Keyboard shortcuts', Shortcuts],
};
export function Dialogs() {
  const d = useAtlas((s) => s.dialog);
  const set = useAtlas((s) => s.set);
  if (!d) return null;
  const [title, Body] = ALL[d];
  return <Modal key={d} title={title} onClose={() => { if (useAtlas.getState().dialog === d) set({ dialog: null }); }}><Body /></Modal>;
}
