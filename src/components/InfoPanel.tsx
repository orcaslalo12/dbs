import { useState } from 'react';
import { byId, modalityText, originText, pointFor, publicationById, regulatoryById, statusText, targets } from '../lib/database';
import { distance, formatPoint, mm, plainPoint } from '../lib/space';
import type { Publication } from '../lib/types';
import { useAtlas } from '../store/atlas';
import { CopyButton, Tip } from './ui';

export function Citation({ p }: { p: Publication }) {
  return (
    <span>{p.authors} {p.title}. <i>{p.journal}</i>. {p.year}.{' '}
      <a href={`https://doi.org/${p.doi}`} target="_blank" rel="noopener">DOI {p.doi}</a>
      {p.pmid && <>{', '}<a href={`https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/`} target="_blank" rel="noopener">PubMed {p.pmid}</a></>}</span>
  );
}
const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="grid grid-cols-[96px_1fr] gap-2 py-1"><dt className="text-soft">{label}</dt><dd>{children}</dd></div>
);

export function InfoPanel() {
  const s = useAtlas();
  const t = byId.get(s.selectedId)!;
  const [all, setAll] = useState(false);
  const at = pointFor(t, s.side);
  const ref = t.reference ? publicationById.get(t.reference) : undefined;
  const orig = t.original ? publicationById.get(t.original) : undefined;
  const reg = t.statusSource ? regulatoryById.get(t.statusSource) : undefined;
  const fav = s.favourites.includes(t.id), cmp = s.compare.includes(t.id);
  const near = at ? targets.filter((o) => o.id !== t.id && o.coordinates).map((o) => ({ o, d: distance(at.point, pointFor(o, s.side)!.point) })).sort((a, b) => a.d - b.d) : [];
  return (
    <aside className="info bg-panel border-l border-line overflow-y-auto min-h-0 text-[13.5px]" aria-label="Target information">
      <div className="p-4 border-b border-line">
        <p className={`text-[13px] ${t.modality === 'FUS' ? 'text-fus' : 'text-teal'}`}>{modalityText[t.modality]}</p>
        <h2 className="text-[21px] leading-tight font-semibold mt-0.5" data-testid="target-name">{t.name}</h2>
        <p className="text-soft mt-1">{t.abbr} for {t.condition}</p>
        <div className="flex gap-1.5 mt-3">
          <button className="btn" aria-pressed={fav} onClick={() => s.toggleFavourite(t.id)}>{fav ? '★ Favourite' : '☆ Favourite'}</button>
          <button className="btn" aria-pressed={cmp} onClick={() => s.toggleCompare(t.id)}>{cmp ? 'In comparison' : 'Compare'}</button>
        </div>
      </div>
      <div className="p-4 border-b border-line">
        {at ? <>
          <div className="flex items-center justify-between mb-2">
            <div className="flex gap-1" role="group" aria-label="Hemisphere">
              {(['L', 'R'] as const).map((x) => <button key={x} className="btn" data-testid={`side-${x}`} aria-pressed={s.side === x} onClick={() => s.setSide(x)}>{x === 'L' ? 'Left' : 'Right'}</button>)}
            </div>
            <span className="text-soft">MNI RAS, mm <Tip>Positive X is patient right, positive Y is anterior and positive Z is superior. Values are shown as published, with no conversion.</Tip></span>
          </div>
          <div className="grid grid-cols-3 gap-1.5" data-testid="target-coords">
            {at.point.map((v, a) => <div key={a} className="bg-base rounded-md px-2.5 py-1.5"><span className="text-soft text-[12px]">{'XYZ'[a]}</span><div className="num text-[19px] text-amber leading-tight">{mm(v)}</div>{t.coordinates!.sd && <span className="num text-[12px] text-soft">SD {t.coordinates!.sd[a].toFixed(2)}</span>}</div>)}
          </div>
          <p className="mt-2" data-testid="origin">{originText[at.origin]}. <span className="text-soft">{t.coordinates!.sideBasis}.</span></p>
          <div className="flex gap-1.5 mt-2.5"><button className="btn" onClick={() => s.select(t.id, s.side)}>Go to target</button><CopyButton text={plainPoint(at.point)} label="Copy X, Y, Z" /></div>
        </> : <>
          <p className="font-semibold text-amber" data-testid="unavailable">MNI coordinate unavailable</p>
          <p className="mt-1">{t.acpc ? `The source reports AC-PC values only. ${t.acpc}` : 'No value could be traced to a checked source, so no point is plotted.'}</p>
        </>}
      </div>
      <div className="p-4 border-b border-line">
        <span className={`badge badge-${t.status}`}>{statusText[t.status]}</span>
        <p className="mt-2">{t.statusNote}{reg && <> <a href={reg.url} target="_blank" rel="noopener">Regulatory source</a></>}</p>
      </div>
      <dl className="p-4 border-b border-line">
        <Row label="Measures">{t.measurement.description}</Row>
        <Row label="Type">{t.measurement.type}</Row>
        {t.study.type && <Row label="Study">{t.study.type}</Row>}
        {t.study.population && <Row label="Population">{t.study.population}{t.study.n ? ` (n = ${t.study.n})` : ''}</Row>}
        {t.coordinates && <Row label="Template">{t.coordinates.template}</Row>}
      </dl>
      <div className="p-4 border-b border-line grid gap-3">
        <div><h3 className="font-semibold">Anatomy</h3><p>{t.anatomy}</p></div>
        <div><h3 className="font-semibold">Rationale</h3><p>{t.rationale}</p></div>
        <div><h3 className="font-semibold">Reading this landmark</h3><p>{t.notes}</p></div>
      </div>
      <div className="p-4 border-b border-line">
        <h3 className="font-semibold mb-1">{t.coordinates ? 'Coordinate source' : 'Related source'}</h3>
        {ref ? <p className="[overflow-wrap:anywhere]"><Citation p={ref} /></p> : <p className="text-soft">No source linked to a coordinate.</p>}
        {orig && <p className="mt-2 [overflow-wrap:anywhere]"><span className="text-soft">Original method: </span><Citation p={orig} /></p>}
      </div>
      {near.length > 0 && <div className="p-4">
        <h3 className="font-semibold mb-1">Nearest landmarks</h3>
        <ul>{near.slice(0, all ? 12 : 5).map(({ o, d }) => (
          <li key={o.id}><button className="w-full flex justify-between gap-2 text-left py-1 hover:text-teal" onClick={() => s.select(o.id, s.side)}><span>{o.abbr} <span className="text-soft">{o.modality === 'FUS' ? 'Ultrasound' : 'DBS'}, {o.condition}</span></span><span className="num shrink-0">{d.toFixed(1)} mm</span></button></li>
        ))}</ul>
        <button className="text-teal text-[13px] mt-1" onClick={() => setAll(!all)}>{all ? 'Show fewer' : 'Show more'}</button>
        <p className="text-soft text-[12.5px] mt-2">Straight-line distance from {formatPoint(at!.point)}. Studies use different templates and measurements, so a few millimetres may not be meaningful.</p>
      </div>}
    </aside>
  );
}
