import { useMemo, useState } from 'react';
import { DISEASES } from '../data/evidence';
import { FAMILIES } from '../data/observations';
import { BRAND } from '../lib/brand';
import { byId, publications, regulatory, targets, techText } from '../lib/database';
import { observationsCsv, toCsv, toJson, toRis } from '../lib/exporters';
import { useLang } from '../lib/useLang';
import { useAtlas, visibleTargets, type DialogName } from '../store/atlas';
import { Citation, CopyButton, Modal } from './ui';

const Out = ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href} target="_blank" rel="noopener">{children}</a>;

function Sources() {
  const { t } = useLang();
  return (
    <div className="prose">
      <p className="rounded-xl bg-raised p-4"><strong>{t('Para educación e investigación.', 'For education and research.')}</strong> {t(`${BRAND.name} no es un sistema de navegación quirúrgica, ni planea casos individuales, ni apoya decisiones clínicas, ni es un método validado para colocar un electrodo o una lesión. No reemplaza el juicio neuroanatómico y neuroquirúrgico profesional.`, `${BRAND.name} is not a surgical navigation system, does not plan individual cases, is not clinical decision support and is not a validated way to place an electrode or a lesion. It does not replace professional neuroanatomical and neurosurgical judgement.`)}</p>
      <h3>{t('Qué significa un punto', 'What a point means')}</h3>
      <p>{t('Los puntos vienen de medidas distintas y no son intercambiables:', 'Points come from different kinds of measurement and are not interchangeable:')}</p>
      <ul>
        <li><b>{t('Punta del electrodo.', 'Electrode tip.')}</b> {t('El extremo del cable. La estimulación pudo aplicarse varios milímetros por encima.', 'The end of the lead. Stimulation may have been delivered several millimetres above it.')}</li>
        <li><b>{t('Contacto activo.', 'Active contact.')}</b> {t('El contacto usado como terapia, promediado entre pacientes.', 'The contact used for therapy, averaged across patients.')}</li>
        <li><b>{t('Mapa de resultados.', 'Outcome map.')}</b> {t('El pico o el centro de un mapa estadístico que relaciona estimulación y beneficio.', 'The peak or centre of a statistical map relating stimulation to benefit.')}</li>
        <li><b>{t('Mapa de lesiones.', 'Lesion map.')}</b> {t('Lo mismo para ultrasonido, a partir de la lesión térmica.', 'The same for ultrasound, based on the thermal lesion.')}</li>
        <li><b>{t('Tractografía.', 'Tractography.')}</b> {t('Una posición inferida de imágenes de difusión.', 'A position inferred from diffusion imaging.')}</li>
      </ul>
      <p>{t('Ninguno delimita un núcleo, un campo de estimulación ni el volumen de una lesión. Los símbolos están agrandados para que se vean.', 'None of them outlines a nucleus, a stimulation field or a lesion volume. The symbols are enlarged so they can be seen.')}</p>
      <h3>{t('Incertidumbre', 'Uncertainty')}</h3>
      <p>{t('Los estudios usaron varias versiones de la plantilla MNI. Los valores se colocan sobre la 2009a simétrica sin registro, lo que puede mover un punto unos milímetros. Los puntos no se han validado contra los bordes anatómicos de esta resonancia. Cuando la fuente da un solo lado, el otro se refleja y se dice.', 'Studies used several MNI template versions. Values are placed on the 2009a symmetric template without registration, which can shift a point by a few millimetres. The points have not been validated against anatomical borders on this MRI. When the source gives one side, the other is mirrored and labelled as such.')}</p>
      <p>{t('El estado de cada diana se refiere al etiquetado de Estados Unidos leído en diciembre de 2026, para la diana y la enfermedad, no para el punto exacto. Consulta el etiquetado vigente y la regulación local.', 'The status of each target refers to United States labelling as read in December 2026, for the target and disease, not the exact point. Check the current label and local regulation.')}</p>
      <p>{t('La comparación entre técnicas reúne estudios seleccionados. No es una revisión sistemática y no establece que una técnica sea superior a la otra.', 'The comparison between techniques gathers selected studies. It is not a systematic review and does not establish that one technique is superior to the other.')}</p>
      <h3>{t('Imágenes de terceros', 'Third-party imaging')}</h3>
      <ul>
        <li><b>{t('Resonancia.', 'MRI.')}</b> <Out href="https://www.mcgill.ca/bic/icbm152-152-nonlinear-atlases-version-2009">{t('ICBM 152 no lineal simétrica 2009a', 'ICBM 152 nonlinear symmetric 2009a')}</Out>, T1, 1 mm. {t('Es el promedio de muchas personas, no la imagen de un individuo.', 'It is an average of many people, not an individual scan.')} Copyright (C) 1993–2004 Louis Collins, McConnell Brain Imaging Centre, Montreal Neurological Institute, McGill University. {t('Copia convertida distribuida con Nilearn, usada sin cambios.', 'Converted copy distributed with Nilearn, used unchanged.')}</li>
        <li><b>{t('Superficie del cerebro.', 'Brain surface.')}</b> {t('Calculada para este atlas con los mapas de sustancia gris y blanca de la misma plantilla. Ilustra la plantilla; no es la segmentación de una persona.', 'Computed for this atlas from the grey and white matter maps of the same template. It illustrates the template; it is not a segmentation of a person.')}</li>
        <li><b>{t('Estructuras profundas.', 'Deep structures.')}</b> <Out href="https://fsl.fmrib.ox.ac.uk/fsl/docs/license.html">Harvard-Oxford</Out>, CC BY-SA 4.0. {t('Mallas y volumen adaptados de ese atlas, con la misma licencia. No separa GPe de GPi, ni los núcleos talámicos, ni el STN.', 'Meshes and label volume adapted from that atlas, under the same licence. It does not separate GPe from GPi, the thalamic nuclei or the STN.')}</li>
      </ul>
      <h3>{t('Fuentes regulatorias', 'Regulatory sources')}</h3>
      <ul>{regulatory.map((r) => <li key={r.id}><Out href={r.url}>{r.title}</Out></li>)}</ul>
    </div>
  );
}

function About() {
  const { t } = useLang();
  return (
    <div className="prose">
      <p>{t(`${BRAND.name} pone dos técnicas de neurocirugía funcional sobre el mismo cerebro: la estimulación cerebral profunda y el ultrasonido focalizado. El nombre viene de ahí: dos lentes que miran el mismo punto. En lugar de dar una coordenada por diana, muestra cuánto difieren los estudios y qué evidencia hay detrás.`, `${BRAND.name} places two functional neurosurgery techniques on the same brain: deep brain stimulation and focused ultrasound. The name comes from there: two lenses looking at the same point. Instead of giving one coordinate per target, it shows how much studies differ and what evidence lies behind them.`)}</p>
      <h3>{t('Coordenadas', 'Coordinates')}</h3>
      <p>{t('Todas las posiciones son MNI152 en milímetros: X crece hacia la derecha del paciente, Y hacia delante y Z hacia arriba. El origen queda cerca de la comisura anterior. Los cortes usan el vóxel de 1 mm más cercano y las etiquetas conservan los decimales publicados.', 'All positions are MNI152 in millimetres: X grows towards patient right, Y forwards and Z upwards. The origin sits near the anterior commissure. Slices use the nearest 1 mm voxel and labels keep the published decimals.')}</p>
      <p>{t('Las coordenadas quirúrgicas AC-PC son otro sistema. Este atlas nunca convierte entre sistemas. Si una fuente solo publicó AC-PC, el valor aparece como texto y sin punto. Si un artículo hizo su propia conversión a MNI, la ficha lo dice.', 'Surgical AC-PC coordinates are a different system. This atlas never converts between systems. If a source published AC-PC only, the value appears as text with no point. If a paper made its own conversion to MNI, the record says so.')}</p>
      <h3>{t('Hecho con', 'Built with')}</h3>
      <p>React, Three.js, React Three Fiber, Drei, Zustand, Tailwind CSS, Vite. {t('Tipografía Schibsted Grotesk (OFL).', 'Schibsted Grotesk typeface (OFL).')} {t('El código tiene licencia MIT; las imágenes conservan sus propios términos.', 'The code is MIT licensed; the imaging keeps its own terms.')}</p>
      <p className="text-soft">{BRAND.name} {BRAND.version}</p>
    </div>
  );
}

function References() {
  const { t, d } = useLang();
  const uses = useMemo(() => {
    const m = new Map<string, Set<string>>();
    const add = (id: string | null | undefined, text: string) => { if (id) m.set(id, (m.get(id) ?? new Set()).add(text)); };
    for (const x of targets) for (const r of [x.reference, x.original]) add(r, `${x.abbr} (${t(techText[x.modality])}, ${d(x.condition)})`);
    for (const f of FAMILIES) for (const o of f.items) for (const r of [o.ref, o.via]) add(r, t('mapa de variabilidad', 'variability map'));
    for (const x of DISEASES) for (const e of [...x.DBS, ...x.FUS, x.headToHead]) add(e?.ref, t(`comparación en ${x.short.es}`, `comparison in ${x.short.en}`));
    return m;
  }, [t, d]);
  return <ol className="grid gap-3 list-decimal pl-6 text-[14px]">{[...publications].sort((a, b) => a.authors.localeCompare(b.authors)).map((p) => <li key={p.id}><Citation id={p.id} />{uses.has(p.id) && <div className="text-soft text-[13px]">{t('Se usa en', 'Used in')}: {[...uses.get(p.id)!].join('; ')}</div>}</li>)}</ol>;
}

const FORMATS = { csv: ['CSV', 'CSV', 'text/csv'], json: ['JSON', 'JSON', 'application/json'], ris: ['Referencias (RIS)', 'References (RIS)', 'application/x-research-info-systems'] } as const;
function Export() {
  const s = useAtlas();
  const { t } = useLang();
  const [f, setF] = useState<keyof typeof FORMATS>('csv');
  const [scope, setScope] = useState<'visible' | 'all' | 'selected' | 'favourites' | 'points'>('all');
  const list = scope === 'selected' ? [byId.get(s.selectedId)!] : scope === 'favourites' ? targets.filter((x) => s.favourites.includes(x.id)) : scope === 'all' ? targets : visibleTargets(s);
  const kind = scope === 'points' ? 'csv' : f;
  const text = useMemo(() => (scope === 'points' ? observationsCsv() : { csv: toCsv, json: toJson, ris: toRis }[f](list)), [f, scope, list.map((x) => x.id).join()]); // eslint-disable-line
  const count = scope === 'points' ? FAMILIES.reduce((n, x) => n + x.items.length, 0) : list.length;
  const save = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([kind === 'csv' ? '\ufeff' + text : text], { type: FORMATS[kind][2] }));
    a.download = `${BRAND.storage}-${scope === 'points' ? 'variability' : 'targets'}.${kind}`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2 items-center">
        <select className="field" id="export-scope" aria-label={t('Qué exportar', 'What to export')} value={scope} onChange={(e) => setScope(e.target.value as typeof scope)}>
          <option value="all">{t('Todas las dianas', 'All targets')}</option><option value="visible">{t('Dianas de la lista actual', 'Targets in the current list')}</option><option value="selected">{t('Diana elegida', 'Chosen target')}</option><option value="favourites">{t('Favoritas', 'Favourites')}</option><option value="points">{t('Puntos del mapa de variabilidad', 'Variability map points')}</option></select>
        {scope !== 'points' && (Object.keys(FORMATS) as (keyof typeof FORMATS)[]).map((k) => <button key={k} className="btn" aria-pressed={f === k} onClick={() => setF(k)}>{t(FORMATS[k][0], FORMATS[k][1])}</button>)}
        <span className="text-soft num">{count} {t(count === 1 ? 'registro' : 'registros', count === 1 ? 'record' : 'records')}</span>
      </div>
      <textarea readOnly className="num text-[12px] bg-raised border border-line rounded-xl p-3 h-72 whitespace-pre" value={text} aria-label={t('Vista previa', 'Preview')} data-testid="export-text" />
      <p className="text-soft text-[13px]">{t('Los datos se exportan en inglés para que sirvan en cualquier análisis. Las coordenadas reflejadas, calculadas o no disponibles van marcadas. RIS incluye los primeros autores; completa la lista desde el DOI.', 'Data are exported in English. Mirrored, calculated and unavailable coordinates are marked. RIS lists the first authors; complete them from the DOI.')}</p>
      <div className="flex gap-2"><CopyButton text={text} />{!import.meta.env.VITE_NO_DOWNLOAD && <button className="btn btn-main" onClick={save} disabled={!count}>{t('Descargar', 'Download')}</button>}</div>
    </div>
  );
}

function Guide() {
  const { t } = useLang();
  const s = useAtlas();
  const items: [Parameters<typeof s.open>[0], string, string][] = [
    ['explore', t('Explorar', 'Explore'), t('Elige una diana por región y técnica. El cerebro y la resonancia van a ese punto, y la ficha dice qué se midió y dónde se publicó.', 'Choose a target by region and technique. The brain and the MRI go to that point, and the record says what was measured and where it was published.')],
    ['compare', t('DBS o ultrasonido', 'DBS or ultrasound'), t('Elige una enfermedad y lee ambas técnicas lado a lado, con sus resultados y efectos adversos.', 'Choose a disease and read both techniques side by side, with their results and adverse effects.')],
    ['variability', t('Variabilidad', 'Variability'), t('Mira cuánto difieren los puntos que distintos estudios publican para la misma diana.', 'See how much the points published by different studies differ for the same target.')],
    ['ultrasound', t('Cómo funciona el ultrasonido', 'How ultrasound works'), t('El papel del cráneo, qué se revisa antes de tratar y los pasos del procedimiento.', 'The role of the skull, what is checked before treatment and the steps of the procedure.')],
    ['learn', t('Practicar', 'Practise'), t('Coloca dianas en la resonancia y resuelve casos.', 'Place targets on the MRI and work through cases.')],
  ];
  return (
    <div className="grid gap-4">
      <p className="text-[15px]">{t('Dianas publicadas de neurocirugía funcional sobre un cerebro MNI152. ¿Por dónde quieres empezar?', 'Published functional neurosurgery targets on an MNI152 brain. Where would you like to start?')}</p>
      <ul className="grid gap-1 -mx-3">{items.map(([w, l, d]) => <li key={w}><button className="w-full text-left rounded-xl px-3 py-2 hover:bg-raised" onClick={() => { s.set({ dialog: null }); s.open(w); }}><b className="font-semibold underline underline-offset-3 decoration-1">{l}</b><span className="block text-[14px] text-soft">{d}</span></button></li>)}</ul>
      <p className="text-[14px]">{t('Arrastra el cerebro para girarlo y usa la rueda para acercarlo. En la resonancia, haz clic para mover el cursor y usa la rueda para cambiar de corte. Un símbolo relleno está en ese corte; uno hueco, a pocos milímetros.', 'Drag the brain to turn it and scroll to zoom. On the MRI, click to move the cursor and scroll to change slice. A filled symbol lies on that slice; a hollow one, a few millimetres away.')}</p>
    </div>
  );
}

function Shortcuts() {
  const { t } = useLang();
  const keys = [['/', t('Buscar', 'Search')], ['N, P', t('Diana siguiente o anterior', 'Next or previous target')], ['S', t('Cambiar de lado', 'Switch side')], ['1, 2, 3', t('Corte axial, coronal o sagital', 'Axial, coronal or sagittal cut')], ['V', t('Abrir ventana al cursor', 'Open a window to the cursor')], ['0', t('Cerrar cortes', 'Close cuts')], ['H', t('Volver a la vista inicial', 'Return to the first view')], [t('Flechas', 'Arrows'), t('Mover el cursor 1 mm en el corte activo', 'Move the cursor 1 mm on the focused slice')], [t('Re Pág, Av Pág', 'Page Up, Page Down'), t('Cambiar de corte', 'Change slice')], [t('Ctrl + rueda', 'Ctrl + scroll'), t('Acercar la resonancia', 'Zoom the MRI')], ['?', t('Esta lista', 'This list')]];
  return <dl className="grid gap-2">{keys.map(([k, d]) => <div key={k} className="grid grid-cols-[150px_1fr]"><dt className="font-semibold">{k}</dt><dd>{d}</dd></div>)}</dl>;
}

const ALL: Record<DialogName, [string, string, () => React.ReactNode]> = {
  sources: ['Fuentes y límites', 'Sources and limits', Sources], about: [`Acerca de ${BRAND.name}`, `About ${BRAND.name}`, About], references: ['Referencias', 'References', References],
  export: ['Exportar datos', 'Export data', Export], guide: [`Bienvenido a ${BRAND.name}`, `Welcome to ${BRAND.name}`, Guide], shortcuts: ['Atajos de teclado', 'Keyboard shortcuts', Shortcuts],
};
export function Dialogs() {
  const d = useAtlas((s) => s.dialog);
  const set = useAtlas((s) => s.set);
  const { t } = useLang();
  if (!d) return null;
  const [es, en, Body] = ALL[d];
  return <Modal key={d} title={t(es, en)} onClose={() => { if (useAtlas.getState().dialog === d) set({ dialog: null }); }}><Body /></Modal>;
}
