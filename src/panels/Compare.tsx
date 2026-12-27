import { DESIGN, DISEASES, NATURE, type Evidence } from '../data/evidence';
import { byId, modalityText, pointFor, statusText, targets } from '../lib/database';
import { distance, formatPoint } from '../lib/space';
import type { Modality } from '../lib/types';
import { useLang } from '../lib/useLang';
import { useAtlas } from '../store/atlas';
import { Cite, Glyph } from '../components/ui';
import { DiseaseBar } from './Explore';

function Study({ e }: { e: Evidence }) {
  const { t } = useLang();
  return (
    <article className="py-3 border-t border-line first:border-0 text-[13.5px]">
      <p className="flex flex-wrap items-baseline gap-x-2"><b className="font-semibold">{e.target}</b><span>{t(DESIGN[e.design])}, <span className="num">n = {e.n}</span></span><span className="ml-auto"><Cite id={e.ref} /></span></p>
      <p className="mt-1">{t(e.result)}</p>
      <p className="mt-1 text-soft"><span className="font-medium text-ink">{t('Efectos adversos. ', 'Adverse effects. ')}</span>{t(e.harms)}</p>
    </article>
  );
}

function Lane({ tech, studies, group }: { tech: Modality; studies: Evidence[]; group: string }) {
  const s = useAtlas();
  const { t, d } = useLang();
  const list = targets.filter((x) => x.group === group && x.modality === tech);
  const from = byId.get(s.selectedId)!, origin = pointFor(from, s.side)?.point;
  return (
    <section className="card overflow-hidden" aria-label={t(modalityText[tech])}>
      <h2 className={`flex items-center gap-2 px-4 py-2.5 font-semibold text-[15px] wash-${tech} tech-${tech}`}><Glyph tech={tech} size={14} />{t(modalityText[tech])}</h2>
      <div className="p-2 grid gap-0.5">
        {!list.length && <p className="px-2 py-2 text-[13.5px] text-soft">{t('Este atlas no tiene un punto MNI publicado de ultrasonido para esta enfermedad. Los estudios de abajo describen la diana con palabras.', 'This atlas has no published MNI ultrasound point for this disease. The studies below describe the target in words.')}</p>}
        {list.map((x) => {
          const p = pointFor(x, s.side)?.point, on = x.id === s.selectedId;
          return (
            <button key={x.id} data-testid={`compare-${x.id}`} aria-pressed={on} onClick={() => s.select(x.id, s.side)} className={`grid grid-cols-[1fr_auto] gap-x-3 text-left rounded-lg px-2.5 py-1.5 ${on ? 'bg-ink text-white' : 'hover:bg-raised'}`}>
              <span className="font-semibold text-[13.5px]">{x.abbr}</span>
              <span className="num text-[13px] text-right">{p ? formatPoint(p) : t('sin MNI', 'no MNI')}</span>
              <span className={`text-[12.5px] ${on ? 'text-white/85' : 'text-soft'}`}>{d(x.name)}{x.condition !== group && `. ${d(x.condition)}`}. {t(statusText[x.status])}</span>
              <span className={`num text-[12.5px] text-right ${on ? 'text-white/85' : 'text-soft'}`}>{!on && p && origin ? t(`a ${distance(p, origin).toFixed(1)} mm`, `${distance(p, origin).toFixed(1)} mm away`) : ''}</span>
            </button>
          );
        })}
      </div>
      <div className="px-4 pb-2 border-t border-line">{studies.map((e) => <Study key={e.ref} e={e} />)}</div>
    </section>
  );
}

export function Compare() {
  const s = useAtlas();
  const { t } = useLang();
  const x = DISEASES.find((q) => q.group === s.group) ?? DISEASES[0];
  return (
    <div className="side grid gap-2.5 content-start" data-testid="compare">
      <div className="card p-4 grid gap-3">
        <div><h1 className="text-[22px] font-semibold leading-tight">{t(`${x.short.es}: dos técnicas, frente a frente`, `${x.short.en}: two techniques, face to face`)}</h1></div>
        <DiseaseBar />
        <p className="text-[14.5px] max-w-[72ch]" data-testid="reading">{t(x.reading)}</p>
      </div>
      {x.headToHead && <div className="card px-4 py-1"><h2 className="font-semibold pt-3">{t('Comparación directa', 'Direct comparison')}</h2><Study e={x.headToHead} /></div>}
      <div className="grid md:grid-cols-2 gap-2.5 items-start"><Lane tech="DBS" studies={x.DBS} group={x.group} /><Lane tech="FUS" studies={x.FUS} group={x.group} /></div>
      <p className="text-soft text-[12.5px] px-1 max-w-[80ch]">{t('Las distancias parten de la diana elegida. Un electrodo y una lesión térmica son medidas distintas: no ordenes las dianas por esos milímetros. Se muestran estudios seleccionados, no una revisión sistemática.', 'Distances start from the chosen target. An electrode and a thermal lesion are different measurements: do not rank targets by those millimetres. These are selected studies, not a systematic review.')}</p>
      <div className="card p-4 overflow-x-auto">
        <h2 className="font-semibold mb-1">{t('Lo que cambia en cualquier enfermedad', 'What differs in any disease')}</h2>
        <table className="w-full text-left text-[13.5px] min-w-[460px]"><thead><tr><th className="w-[30%]" /><th className="tech-DBS font-semibold py-1.5">DBS</th><th className="tech-FUS font-semibold">{t('Ultrasonido', 'Ultrasound')}</th></tr></thead>
          <tbody>{NATURE.map((n) => <tr key={n.topic.en} className="border-t border-line align-top"><th className="font-normal text-soft py-1.5 pr-3">{t(n.topic)}</th><td className="py-1.5 pr-3">{t(n.DBS)}</td><td className="py-1.5">{t(n.FUS)}</td></tr>)}</tbody></table>
      </div>
    </div>
  );
}
