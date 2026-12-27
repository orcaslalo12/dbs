import { useState } from 'react';
import { byId, modalityText, originText, pointFor, statusText, targets, techText } from '../lib/database';
import { distance, mm, plainPoint } from '../lib/space';
import { useLang } from '../lib/useLang';
import { useAtlas } from '../store/atlas';
import { Citation, CopyButton, Glyph, RegLink, Tip } from '../components/ui';

type Page = 'evidence' | 'anatomy' | 'source' | 'near';
/** Record of the chosen target. The coordinate stays in view while the text pages change. */
export function Detail() {
  const s = useAtlas();
  const { t, d } = useLang();
  const [page, setPage] = useState<Page>('evidence');
  const x = byId.get(s.selectedId)!;
  const at = pointFor(x, s.side);
  const fav = s.favourites.includes(x.id);
  const near = at ? targets.filter((o) => o.id !== x.id && o.coordinates).map((o) => ({ o, d: distance(at.point, pointFor(o, s.side)!.point) })).sort((a, b) => a.d - b.d).slice(0, 8) : [];
  const pages: [Page, string][] = [['evidence', t('Qué se midió', 'What was measured')], ['anatomy', t('Anatomía', 'Anatomy')], ['source', t('Fuente', 'Source')], ...(at ? [['near', t('Puntos cercanos', 'Nearby points')] as [Page, string]] : [])];
  const now = pages.some(([k]) => k === page) ? page : 'evidence';
  return (
    <section className="detail card" aria-label={t('Ficha de la diana', 'Target record')}>
      <div className="grid md:grid-cols-[minmax(230px,280px)_minmax(0,1fr)] min-h-full">
        <div className={`p-4 rounded-l-xl wash-${x.modality}`}>
          <p className={`flex items-center gap-1.5 text-[13px] font-medium tech-${x.modality}`}><Glyph tech={x.modality} />{t(modalityText[x.modality])}</p>
          <h2 className="text-[19px] leading-tight font-semibold mt-1" data-testid="target-name">{d(x.name)}</h2>
          <p className="text-[13px] mt-0.5">{d(x.condition)}</p>
          {at ? <>
            <div className="flex gap-4 mt-2.5 num" data-testid="target-coords">{at.point.map((v, a) => <div key={a}><span className="text-[12px] text-soft">{'XYZ'[a]}</span><div className="text-[21px] font-semibold leading-tight">{mm(v)}</div>{x.coordinates!.sd && <span className="text-[12px] text-soft">±{x.coordinates!.sd[a].toFixed(2)}</span>}</div>)}</div>
            <p className="text-[12.5px] mt-1.5"><span data-testid="origin">{t(originText[at.origin])}</span> <Tip>{t('Milímetros en MNI: X crece hacia la derecha del paciente, Y hacia delante y Z hacia arriba. El valor se muestra como lo publicó la fuente.', 'Millimetres in MNI: X grows towards patient right, Y forwards and Z upwards. The value is shown as the source published it.')} {d(x.coordinates!.sideBasis)}.</Tip></p>
            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {(['L', 'R'] as const).map((k) => <button key={k} className="btn" data-testid={`side-${k}`} aria-pressed={s.side === k} onClick={() => s.setSide(k)}>{k === 'L' ? t('Izquierda', 'Left') : t('Derecha', 'Right')}</button>)}
              <CopyButton text={plainPoint(at.point)} />
            </div>
          </> : <div className="mt-2.5">
            <p className="font-semibold" data-testid="unavailable">{t('Coordenada MNI no disponible', 'MNI coordinate unavailable')}</p>
            <p className="text-[13px] mt-1">{x.acpc ? `${t('La fuente solo da valores AC-PC.', 'The source gives AC-PC values only.')} ${d(x.acpc)}` : t('Ningún valor se pudo rastrear hasta una fuente revisada, así que no se dibuja ningún punto.', 'No value could be traced to a checked source, so no point is drawn.')}</p>
          </div>}
        </div>
        <div className="p-4 text-[13.5px]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mb-3" role="group" aria-label={t('Contenido de la ficha', 'Record content')}>
            {pages.map(([k, l]) => <button key={k} data-testid={`page-${k}`} aria-pressed={now === k} onClick={() => setPage(k)} className={`py-1 font-medium border-b-2 ${now === k ? 'border-ink' : 'border-transparent text-soft hover:text-ink'}`}>{l}</button>)}
            <button className="btn ml-auto" aria-pressed={fav} onClick={() => s.toggleFavourite(x.id)}>{fav ? t('★ Favorita', '★ Favourite') : t('☆ Guardar', '☆ Save')}</button>
          </div>
          <div className="max-w-[72ch] grid gap-2">
            {now === 'evidence' && <>
              <p>{d(x.measurement.description)}.{x.study.type && <> {d(x.study.type)}.</>}{x.study.population && <> {d(x.study.population)}{x.study.n ? <span className="num"> (n = {x.study.n})</span> : ''}.</>}</p>
              <p>{d(x.notes)}</p>
              <p><span className={`badge badge-${x.status} mr-1.5`}>{t(statusText[x.status])}</span>{d(x.statusNote)}{x.statusSource && <> <RegLink id={x.statusSource}>{t('Ver fuente regulatoria', 'See regulatory source')}</RegLink></>}</p>
            </>}
            {now === 'anatomy' && <><p>{d(x.anatomy)}</p><p>{d(x.rationale)}</p></>}
            {now === 'source' && <>
              {x.reference ? <p><Citation id={x.reference} /></p> : <p>{t('No hay una fuente ligada a una coordenada.', 'No source is linked to a coordinate.')}</p>}
              {x.original && <p><span className="text-soft">{t('Trabajo original: ', 'Original work: ')}</span><Citation id={x.original} /></p>}
              {x.coordinates && <p className="text-soft">{t('Plantilla', 'Template')}: {d(x.coordinates.template)}. {d(x.coordinates.sideBasis)}.</p>}
            </>}
            {now === 'near' && <>
              <ul className="grid sm:grid-cols-2 gap-x-6">{near.map(({ o, d: mmAway }) => <li key={o.id}><button className="w-full flex items-center gap-2 text-left py-1 hover:underline" onClick={() => s.select(o.id, s.side)}><Glyph tech={o.modality} /><span className="flex-1">{o.abbr}, {d(o.condition)} <span className="sr-only">{t(techText[o.modality])}</span></span><span className="num">{mmAway.toFixed(1)} mm</span></button></li>)}</ul>
              <p className="text-soft text-[12.5px]">{t('Distancia en línea recta. Los estudios usan plantillas y medidas distintas, así que unos pocos milímetros pueden no significar nada.', 'Straight-line distance. Studies use different templates and measurements, so a few millimetres may mean nothing.')}</p>
            </>}
          </div>
        </div>
      </div>
    </section>
  );
}
