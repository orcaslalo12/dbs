import { useEffect, useState } from 'react';
import { CASES, LOCATE } from '../data/learning';
import { FAMILIES } from '../data/observations';
import { byId, pointFor, techText } from '../lib/database';
import { dispersion } from '../lib/dispersion';
import { distance, formatPoint } from '../lib/space';
import type { Vec3 } from '../lib/types';
import { useLang } from '../lib/useLang';
import { useAtlas } from '../store/atlas';
import { Cite, Glyph, RegLink } from '../components/ui';

const START: Vec3 = [0, -20, 10];

function Locate() {
  const s = useAtlas();
  const { t, d } = useLang();
  const [i, setI] = useState(0);
  const [hint, setHint] = useState(false);
  const [results, setResults] = useState<(number | null)[]>(LOCATE.map(() => null));
  const q = LOCATE[i], x = byId.get(q.target)!;
  const go = (n: number) => { setI(n); setHint(false); s.set({ practice: { target: LOCATE[n].target, guess: null } }); s.goTo(START); };
  useEffect(() => { go(0); }, []); // eslint-disable-line
  const guess = s.practice?.guess ?? null;
  const answer = guess && pointFor(x, guess[0] < 0 ? 'L' : 'R')!.point;
  const away = guess && answer ? distance(guess, answer) : null;
  const spread = q.family ? dispersion(FAMILIES.find((f) => f.id === q.family)!.items.filter((o) => q.sets!.includes(o.set))) : null;
  const check = () => {
    const p = s.cursor, a = pointFor(x, p[0] < 0 ? 'L' : 'R')!.point;
    s.set({ practice: { target: x.id, guess: p } }); s.goTo(a);
    setResults(results.map((r, k) => (k === i ? distance(p, a) : r)));
  };
  const done = results.filter((r): r is number => r !== null);
  return (
    <div className="grid gap-3" data-testid="locate">
      <p className="text-soft text-[13px] num">{t(`Diana ${i + 1} de ${LOCATE.length}`, `Target ${i + 1} of ${LOCATE.length}`)}{done.length > 0 && t(`. Llevas ${done.filter((r) => r <= 6).length} de ${done.length} a 6 mm o menos`, `. ${done.filter((r) => r <= 6).length} of ${done.length} within 6 mm so far`)}</p>
      <div className={`rounded-xl p-4 wash-${x.modality}`}><p className={`flex items-center gap-1.5 text-[13px] font-medium tech-${x.modality}`}><Glyph tech={x.modality} />{t(techText[x.modality])}, {d(x.condition)}</p><h2 className="text-[20px] font-semibold leading-tight mt-1">{d(x.name)}</h2></div>
      {away === null ? <>
        <p>{t('Haz clic en la resonancia o arrastra el cursor hasta donde crees que está el punto publicado. Vale cualquier lado. Luego comprueba.', 'Click the MRI or drag the cursor to where you think the published point is. Either side counts. Then check.')}</p>
        {hint && <p className="rounded-xl bg-raised p-3">{t(q.clue)}</p>}
        <div className="flex flex-wrap gap-2"><button className="btn btn-main" data-testid="check" onClick={check}>{t('Comprobar', 'Check')}</button>{!hint && <button className="btn" onClick={() => setHint(true)}>{t('Dame una pista', 'Give me a hint')}</button>}<button className="btn" aria-pressed={s.overlay} onClick={() => s.set({ overlay: !s.overlay })}>{t('Colorear estructuras', 'Colour structures')}</button></div>
      </> : <div aria-live="polite" className="grid gap-3">
        <div><p className="text-[30px] font-semibold num leading-none" data-testid="away">{away.toFixed(1)} mm</p><p className="mt-1.5">{away <= 3 ? t('Muy cerca del punto publicado.', 'Very close to the published point.') : away <= 6 ? t('En la zona. Revisa en qué eje te desviaste.', 'In the area. Check which axis you drifted on.') : t('Lejos todavía. Compara la equis con el símbolo de la diana en los tres planos.', 'Still far. Compare the cross with the target symbol in the three planes.')}</p></div>
        <p className="num text-[13.5px]">{t('Tu punto', 'Your point')}: {formatPoint(guess!.map((v) => +v.toFixed(1)) as Vec3)}. {t('Publicado', 'Published')}: {formatPoint(answer!)}{x.reference && <> (<Cite id={x.reference} />)</>}.</p>
        {spread && <p className="text-[13.5px]">{t(`Como referencia, ${spread.n} puntos publicados para esta diana se alejan entre sí: están a ${spread.meanDistance.toFixed(1)} mm de su media en promedio y hasta a ${spread.maxDistance.toFixed(1)}.`, `For reference, ${spread.n} published points for this target also differ: they lie ${spread.meanDistance.toFixed(1)} mm from their mean on average, and up to ${spread.maxDistance.toFixed(1)}.`)}</p>}
        <div className="flex flex-wrap gap-2">{i < LOCATE.length - 1 ? <button className="btn btn-main" onClick={() => go(i + 1)}>{t('Siguiente diana', 'Next target')}</button> : <button className="btn btn-main" onClick={() => { setResults(LOCATE.map(() => null)); go(0); }}>{t('Empezar de nuevo', 'Start again')}</button>}<button className="btn" onClick={() => go(i)}>{t('Repetir esta', 'Try this one again')}</button></div>
      </div>}
      <p className="text-soft text-[12.5px]">{t('Es una plantilla promedio. Acertar aquí no equivale a localizar la diana en un paciente.', 'This is an average template. Being right here is not the same as locating the target in a patient.')}</p>
    </div>
  );
}

function Cases() {
  const s = useAtlas();
  const { t } = useLang();
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<Record<string, number>>({});
  const c = CASES[i], mine = picked[c.id];
  const right = CASES.filter((x) => picked[x.id] === x.answer).length, answered = Object.keys(picked).length;
  return (
    <div className="grid gap-3" data-testid="cases">
      <p className="text-soft text-[13px] num">{t(`Caso ${i + 1} de ${CASES.length}`, `Case ${i + 1} of ${CASES.length}`)}{answered > 0 && t(`. ${right} de ${answered} correctas`, `. ${right} of ${answered} correct`)}</p>
      <div><h2 className="text-[20px] font-semibold leading-tight">{t(c.title)}</h2><p className="mt-1.5 text-[14.5px]">{t(c.story)}</p></div>
      <fieldset className="grid gap-2"><legend className="font-semibold mb-2">{t(c.question)}</legend>
        {c.options.map((o, k) => {
          const shown = mine !== undefined, ok = k === c.answer;
          return <button key={o.en} data-testid={`option-${k}`} disabled={shown} onClick={() => setPicked({ ...picked, [c.id]: k })}
            className={`text-left rounded-xl border px-3.5 py-2.5 disabled:opacity-100 disabled:cursor-default ${!shown ? 'border-line hover:border-ink' : ok ? 'border-rf bg-rfwash' : k === mine ? 'border-fus bg-fuswash' : 'border-line text-soft'}`}>{t(o)}{shown && ok && <b className="text-rf"> {t('Correcta', 'Correct')}</b>}{shown && !ok && k === mine && <b className="text-fus"> {t('Tu respuesta', 'Your answer')}</b>}</button>;
        })}</fieldset>
      {mine !== undefined && <div className="rounded-xl bg-raised p-4 grid gap-2" aria-live="polite">
        <p>{t(c.why)}</p>
        <p className="text-[13.5px]">{t('Fuentes', 'Sources')}: {c.refs.map((r, k) => <span key={r}>{k > 0 && '; '}<Cite id={r} /></span>)}{c.reg && <>; <RegLink id={c.reg}>{t('documento regulatorio', 'regulatory document')}</RegLink></>}</p>
        {c.show && <button className="link text-[13.5px]" onClick={() => { s.open('explore'); s.select(c.show!); }}>{t('Ver la diana en el atlas', 'See the target in the atlas')}</button>}
      </div>}
      <div className="flex gap-2"><button className="btn" disabled={!i} onClick={() => setI(i - 1)}>{t('Anterior', 'Previous')}</button><button className={`btn ${mine !== undefined ? 'btn-main' : ''}`} disabled={i === CASES.length - 1} onClick={() => setI(i + 1)}>{t('Siguiente caso', 'Next case')}</button></div>
      <p className="text-soft text-[12.5px]">{t('Los casos son inventados con fines docentes. Los datos de cada explicación vienen de las fuentes enlazadas.', 'The cases are invented for teaching. The facts in each explanation come from the linked sources.')}</p>
    </div>
  );
}

export function Learn() {
  const s = useAtlas();
  const { t } = useLang();
  const [mode, setMode] = useState<'locate' | 'cases'>('locate');
  return (
    <div className="side card p-4" data-testid="learn">
      <h1 className="text-[22px] font-semibold leading-tight">{t('Practica con la resonancia y con casos', 'Practise with the MRI and with cases')}</h1>
      <div className="flex gap-1.5 my-3"><button className="btn" aria-pressed={mode === 'locate'} onClick={() => setMode('locate')}>{t('Localizar dianas', 'Locate targets')}</button><button className="btn" data-testid="mode-cases" aria-pressed={mode === 'cases'} onClick={() => { setMode('cases'); s.set({ practice: null }); }}>{t('Casos', 'Cases')}</button></div>
      {mode === 'locate' ? <Locate /> : <Cases />}
    </div>
  );
}
