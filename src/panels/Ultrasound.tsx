import { useState } from 'react';
import { APPROVALS, REVIEW, SDR_BANDS, STEPS } from '../data/ultrasound';
import { byId } from '../lib/database';
import { useLang } from '../lib/useLang';
import { useAtlas } from '../store/atlas';
import { Cite, RegLink } from '../components/ui';

/** Schematic density across the skull: outer table, marrow, inner table. The valley follows the ratio. */
function SkullProfile({ sdr }: { sdr: number }) {
  const { t } = useLang();
  const Y = (v: number) => 128 - v * 100, top = Y(1), low = Y(sdr);
  const path = `M20 128 C50 128 50 ${top} 78 ${top} C108 ${top} 108 ${low} 150 ${low} L190 ${low} C232 ${low} 232 ${top} 262 ${top} C290 ${top} 290 128 320 128`;
  return (
    <svg viewBox="0 0 340 162" className="w-full max-w-[460px]" role="img" aria-label={t(`Esquema: la densidad de la médula es ${sdr.toFixed(2)} veces la del hueso cortical`, `Diagram: marrow density is ${sdr.toFixed(2)} times that of cortical bone`)}>
      <line x1="20" x2="320" y1="128" y2="128" stroke="var(--color-line)" />
      <path d={`${path} Z`} fill="var(--color-fuswash)" /><path d={path} fill="none" stroke="var(--color-fus)" strokeWidth="2.5" />
      <line x1="150" x2="190" y1={low} y2={low} stroke="var(--color-ink)" strokeWidth="3" />
      <g fontSize="11.5" fill="var(--color-ink)" textAnchor="middle"><text x="78" y="20">{t('Tabla externa', 'Outer table')}</text><text x="262" y="20">{t('Tabla interna', 'Inner table')}</text><text x="170" y={low - 9} className="num" fontWeight="600">{sdr.toFixed(2)}</text><text x="170" y="146" fill="var(--color-soft)">{t('Médula ósea (diploe)', 'Marrow (diploe)')}</text></g>
    </svg>
  );
}

export function Ultrasound() {
  const s = useAtlas();
  const { t } = useLang();
  const [sdr, setSdr] = useState(0.52);
  const band = SDR_BANDS.findIndex((b) => sdr < b.max);
  const counts = [20, 33, 136];
  const visit = (id: string) => { s.open('explore'); s.select(id); if (innerWidth <= 820) s.set({ tab: 'detail' }); };
  return (
    <div className="side" data-testid="ultrasound">
      <div className="max-w-[1180px] mx-auto grid gap-2.5 pb-4">
        <header className="card p-5"><h1 className="text-[24px] font-semibold leading-tight">{t('Ultrasonido focalizado guiado por resonancia', 'MR-guided focused ultrasound')}</h1>
          <p className="mt-2 max-w-[72ch] text-[15px]">{t('Muchos haces de baja intensidad cruzan el cráneo y se suman en un punto, donde el calor forma una lesión pequeña. El cráneo es el principal obstáculo. Por eso casi todo empieza por medirlo.', 'Many low-intensity beams cross the skull and add up at one point, where heat forms a small lesion. The skull is the main obstacle, so almost everything starts by measuring it.')}</p></header>

        <section className="card p-5 grid md:grid-cols-2 gap-x-8 gap-y-4 items-start">
          <div>
            <h2 className="text-[18px] font-semibold">{t('Relación de densidad del cráneo', 'Skull density ratio')}</h2>
            <p className="mt-1.5 text-[14.5px]">{t('Compara la densidad de la médula ósea con la del hueso cortical en la tomografía. Un valor alto indica un cráneo más uniforme, que deja pasar mejor el ultrasonido. Mueve el control para ver cómo cambia.', 'It compares the density of the marrow with that of cortical bone on CT. A high value means a more uniform skull that lets ultrasound through more easily. Move the control to see how it changes.')}</p>
            <SkullProfile sdr={sdr} />
            <label className="grid gap-1 mt-1 text-[13px]"><span className="flex justify-between"><span>{t('Relación de densidad', 'Density ratio')}</span><output className="num font-semibold" data-testid="sdr">{sdr.toFixed(2)}</output></span>
              <input id="sdr" type="range" min={0.25} max={0.85} step={0.01} value={sdr} onChange={(e) => setSdr(+e.target.value)} /></label>
            <p className="text-soft text-[12.5px] mt-1">{t('Esquema, no una tomografía real.', 'A diagram, not a real CT.')}</p>
          </div>
          <div>
            <div className="rounded-xl wash-FUS p-4" aria-live="polite"><h3 className="font-semibold text-[16px]" data-testid="sdr-band">{t(SDR_BANDS[band].name)}</h3><p className="mt-1 text-[14.5px]">{t(SDR_BANDS[band].text)}</p></div>
            <h3 className="font-semibold mt-4 mb-1.5">{t('Dónde estaban los 189 pacientes de la serie', 'Where the 189 patients in the series were')}</h3>
            <div className="flex gap-0.5 h-9 text-[13px] num font-medium">{counts.map((c, i) => <div key={c} style={{ flex: c }} className={`grid place-items-center first:rounded-l-lg last:rounded-r-lg min-w-7 ${i === band ? 'bg-fus text-white' : 'bg-fuswash text-fus'}`}>{c}</div>)}</div>
            <p className="text-soft text-[12.5px] mt-1">{SDR_BANDS.map((b) => t(b.name)).join(' / ')}</p>
            <p className="mt-3 text-[13.5px]">{t('Fuentes', 'Sources')}: <Cite id="dsouza2020" />; <Cite id="monteiro2026" />; <RegLink id="fda-fus">FDA P150038/S037</RegLink>. {t('También se han descrito protocolos de alta energía para valores bajos', 'High-energy protocols for low values have also been described')}: <Cite id="nishida2024" />.</p>
          </div>
        </section>

        <section className="card p-5">
          <h2 className="text-[18px] font-semibold">{t('Qué se revisa antes de tratar', 'What is checked before treatment')}</h2>
          <p className="mt-1.5 text-[14.5px] max-w-[72ch]">{t('Son contraindicaciones y advertencias del etiquetado de EE. UU. Esta lista sirve para estudiar. No decide si una persona es candidata.', 'These are contraindications and warnings from US labelling. This list is for study. It does not decide whether a person is a candidate.')} <RegLink id="fda-fus">{t('Ver documento', 'See document')}</RegLink></p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-4 mt-4">{REVIEW.map((r) => <div key={r.title.en}><h3 className="font-semibold">{t(r.title)}</h3><ul className="mt-1 grid gap-1 text-[14px] list-disc pl-4">{r.items.map((i) => <li key={i.en}>{t(i)}</li>)}</ul></div>)}</div>
        </section>

        <section className="card p-5">
          <h2 className="text-[18px] font-semibold">{t('El día del procedimiento', 'The day of the procedure')}</h2>
          <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-5 mt-4">{STEPS.map((x, i) => <li key={x.title.en} className="border-t-2 border-fus pt-2"><h3 className="font-semibold"><span className="num text-fus mr-1.5">{i + 1}</span>{t(x.title)}</h3><p className="mt-0.5 text-[14px]">{t(x.text)}</p></li>)}</ol>
          <p className="text-[13.5px] mt-4">{t('Fuente', 'Source')}: <RegLink id="fda-guide">{t('guía para pacientes, FDA P150038/S037', 'patient guide, FDA P150038/S037')}</RegLink>. {t('Cada centro tiene su propio protocolo.', 'Each centre has its own protocol.')}</p>
        </section>

        <section className="card p-5">
          <h2 className="text-[18px] font-semibold">{t('Aprobaciones en Estados Unidos', 'Approvals in the United States')}</h2>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 mt-3">{APPROVALS.map((a) => <li key={a.date.en}><p className="text-soft text-[13px] num">{t(a.date)}</p><p className="font-medium leading-snug">{t(a.text)}</p><button className="link text-[13px] mt-1" onClick={() => visit(a.target)}>{t(`Ver ${byId.get(a.target)!.abbr} en el atlas`, `See ${byId.get(a.target)!.abbr} in the atlas`)}</button></li>)}</ul>
          <p className="text-[13.5px] mt-4 max-w-[72ch]">{t('La subtalamotomía con ultrasonido sigue en investigación en ese país. En otros lugares las indicaciones pueden ser distintas.', 'Ultrasound subthalamotomy remains investigational in that country. Indications may differ elsewhere.')}</p>
        </section>
      </div>
    </div>
  );
}
