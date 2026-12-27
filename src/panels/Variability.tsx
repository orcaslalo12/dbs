import { FAMILIES, KIND, type Family } from '../data/observations';
import { dispersion } from '../lib/dispersion';
import { formatPoint, mm } from '../lib/space';
import { useLang } from '../lib/useLang';
import { useAtlas } from '../store/atlas';
import { Cite, Glyph } from '../components/ui';

const FILL = { DBS: 'var(--color-dbs)', FUS: 'var(--color-fus)', RF: 'var(--color-rf)' };

/** Two projections with the same scale on both axes, so that distances on screen are comparable. */
function Projection({ f, v, title }: { f: Family; v: 1 | 2; title: string }) {
  const s = useAtlas();
  const { t } = useLang();
  const sets = f.sets.filter((x) => !s.hiddenSets.includes(x.id));
  const all = f.items.map((o) => o.point);
  const range = (a: number) => [Math.min(...all.map((p) => p[a])), Math.max(...all.map((p) => p[a]))];
  const [x0, x1] = range(0), [v0, v1] = range(v);
  const half = Math.max(x1 - x0, v1 - v0) / 2 + 1.5, cx = (x0 + x1) / 2, cv = (v0 + v1) / 2;
  const S = 200, pad = 20, k = (S - pad - 6) / (2 * half);
  const X = (q: number) => pad + (q - cx + half) * k, V = (q: number) => S - pad - (q - cv + half) * k;
  const ticks = (c: number) => { const out = []; for (let q = Math.ceil((c - half) / 5) * 5; q <= c + half; q += 5) out.push(q); return out; };
  return (
    <figure>
      <figcaption className="text-[12.5px] text-soft mb-1">{title}</figcaption>
      <svg viewBox={`0 0 ${S} ${S}`} className="w-full" role="img" aria-label={t(`${title}. Un símbolo por punto publicado.`, `${title}. One symbol per published point.`)}>
        {ticks(cx).map((q) => <g key={q}><line x1={X(q)} x2={X(q)} y1={6} y2={S - pad} stroke="var(--color-line)" strokeWidth=".7" /><text x={X(q)} y={S - 7} textAnchor="middle" fontSize="9" fill="var(--color-soft)">{mm(q)}</text></g>)}
        {ticks(cv).map((q) => <g key={q}><line x1={pad} x2={S - 6} y1={V(q)} y2={V(q)} stroke="var(--color-line)" strokeWidth=".7" /><text x={pad - 3} y={V(q) + 3} textAnchor="end" fontSize="9" fill="var(--color-soft)">{mm(q)}</text></g>)}
        {sets.map((set) => { const d = dispersion(f.items.filter((o) => o.set === set.id)); return d && <ellipse key={set.id} cx={X(d.mean[0])} cy={V(d.mean[v])} rx={d.sd[0] * k} ry={d.sd[v] * k} fill={FILL[set.tech]} fillOpacity=".1" stroke={FILL[set.tech]} strokeWidth="1" strokeDasharray="3 2" />; })}
        {sets.flatMap((set) => f.items.filter((o) => o.set === set.id).map((o) => {
          const x = X(o.point[0]), y = V(o.point[v]), on = s.observation === o.id, r = on ? 5 : 3.4;
          const p = { fill: o.secondary ? '#fff' : FILL[set.tech], stroke: on ? 'var(--color-ink)' : FILL[set.tech], strokeWidth: on ? 2 : 1.2, className: 'cursor-pointer', onClick: () => s.showObservation(o.id) };
          return set.tech === 'DBS' ? <circle key={o.id} cx={x} cy={y} r={r} {...p} /> : set.tech === 'FUS' ? <path key={o.id} d={`M${x} ${y - r * 1.3}l${r * 1.3} ${r * 1.3}l${-r * 1.3} ${r * 1.3}l${-r * 1.3} ${-r * 1.3}z`} {...p} /> : <rect key={o.id} x={x - r} y={y - r} width={2 * r} height={2 * r} {...p} />;
        }))}
      </svg>
    </figure>
  );
}

export function Variability() {
  const s = useAtlas();
  const { t } = useLang();
  const f = FAMILIES.find((x) => x.id === s.family)!;
  const toggle = (id: string) => s.set({ hiddenSets: s.hiddenSets.includes(id) ? s.hiddenSets.filter((x) => x !== id) : [...s.hiddenSets, id] });
  return (
    <div className="side card p-4 grid gap-4 content-start" data-testid="variability">
      <div>
        <h1 className="text-[22px] font-semibold leading-tight">{t('Una diana, muchos puntos publicados', 'One target, many published points')}</h1>
        <select id="family" className="field w-full mt-3" aria-label={t('Diana', 'Target')} value={f.id} onChange={(e) => s.setFamily(e.target.value)}>{FAMILIES.map((x) => <option key={x.id} value={x.id}>{t(x.name)}</option>)}</select>
        <p className="mt-3 text-[14.5px]">{t(f.summary)}</p>
      </div>
      <div className="grid grid-cols-2 gap-3"><Projection f={f} v={1} title={t('Desde arriba (X, Y)', 'From above (X, Y)')} /><Projection f={f} v={2} title={t('De frente (X, Z)', 'From the front (X, Z)')} /></div>
      <div className="grid gap-2">
        {f.sets.map((set) => {
          const items = f.items.filter((o) => o.set === set.id), d = dispersion(items), hidden = s.hiddenSets.includes(set.id);
          return (
            <section key={set.id} className="border-t border-line pt-2">
              <label className="toggle font-semibold text-[14px]"><input type="checkbox" data-testid={`set-${set.id}`} checked={!hidden} onChange={() => toggle(set.id)} /><Glyph tech={set.tech} />{t(set.name)}</label>
              {!hidden && <>
                <p className="text-[13px] text-soft mt-0.5 num" data-testid={`spread-${set.id}`}>{d
                  ? t(`${d.n} puntos. Media ${formatPoint(d.mean.map((v) => +v.toFixed(1)) as typeof d.mean)}; DE ${d.sd.map((v) => v.toFixed(1)).join(', ')} mm. Se alejan de la media ${d.meanDistance.toFixed(1)} mm en promedio y hasta ${d.maxDistance.toFixed(1)}.`,
                    `${d.n} points. Mean ${formatPoint(d.mean.map((v) => +v.toFixed(1)) as typeof d.mean)}; SD ${d.sd.map((v) => v.toFixed(1)).join(', ')} mm. They lie ${d.meanDistance.toFixed(1)} mm from the mean on average, and up to ${d.maxDistance.toFixed(1)}.`)
                  : t('Menos de tres estudios independientes: no se calcula dispersión.', 'Fewer than three independent studies: no spread is calculated.')}</p>
                <ul className="mt-1">{items.map((o) => (
                  <li key={o.id} className={`rounded-lg px-2 py-1 text-[13px] ${s.observation === o.id ? 'bg-raised outline outline-1 outline-ink' : ''}`}>
                    <div className="flex gap-2 items-baseline"><button className="num font-medium hover:underline text-left" data-testid={`obs-${o.id}`} onClick={() => s.showObservation(o.id)}>{formatPoint(o.point)}</button><span className="ml-auto text-right"><Cite id={o.ref} />{o.n && <span className="text-soft num">, n = {o.n}</span>}</span></div>
                    <p className="text-soft text-[12.5px]">{t(KIND[o.kind])}{o.converted && t(', convertido desde AC-PC por la fuente', ', converted from AC-PC by the source')}{o.flipped && t(', reflejado al lado izquierdo', ', flipped to the left side')}{o.via && <>{t(', leído en ', ', read in ')}<Cite id={o.via} /></>}{o.secondary && t(', fuera del cálculo', ', left out of the calculation')}. {o.note && t(o.note)}</p>
                  </li>
                ))}</ul>
              </>}
            </section>
          );
        })}
      </div>
      <div className="rounded-xl bg-raised p-3.5 text-[13.5px]">
        <h2 className="font-semibold">{t('Cómo leer la dispersión', 'How to read the spread')}</h2>
        <p className="mt-1">{t('La elipse abarca una desviación estándar por eje y la calcula este atlas. Cada estudio cuenta igual, tenga 7 pacientes o 351. Describe cuánto difieren las publicaciones, no dónde conviene tratar, y no es un metaanálisis: mezcla picos, centros y contactos, y algunos centros comparten pacientes entre estudios.',
          'The ellipse covers one standard deviation per axis and is calculated by this atlas. Each study counts the same, whether it has 7 patients or 351. It describes how much publications differ, not where to treat, and it is not a meta-analysis: it mixes peaks, centres and contacts, and some centres share patients between studies.')}</p>
      </div>
    </div>
  );
}
