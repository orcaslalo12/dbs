import { DISEASES } from '../data/evidence';
import { groups, techText } from '../lib/database';
import type { Target } from '../lib/types';
import { useLang } from '../lib/useLang';
import { tx, type Txt } from '../lib/i18n';
import { useAtlas, visibleTargets } from '../store/atlas';
import { Glyph } from '../components/ui';

const REGIONS: { name: Txt; structures: string[] }[] = [
  { name: tx('Tálamo', 'Thalamus'), structures: ['Ventral thalamus', 'Anterior thalamus', 'Intralaminar thalamus', 'Thalamic white matter'] },
  { name: tx('Región subtalámica', 'Subthalamic region'), structures: ['Subthalamic nucleus', 'Subthalamic region'] },
  { name: tx('Globo pálido', 'Globus pallidus'), structures: ['Globus pallidus'] },
  { name: tx('Cápsula y estriado ventral', 'Capsule and ventral striatum'), structures: ['Internal capsule', 'Ventral striatum', 'Basal forebrain'] },
  { name: tx('Vías límbicas', 'Limbic pathways'), structures: ['Cingulate white matter', 'Limbic white matter'] },
  { name: tx('Tronco encefálico', 'Brainstem'), structures: ['Brainstem', 'Midbrain tegmentum'] },
];

function Chip({ x }: { x: Target }) {
  const s = useAtlas();
  const { t, d } = useLang();
  const on = x.id === s.selectedId;
  return (
    <button data-testid={`target-${x.id}`} aria-pressed={on} onClick={() => { s.select(x.id); if (innerWidth <= 820) s.set({ tab: x.coordinates ? 'brain' : 'detail' }); }}
      className={`w-full text-left rounded-lg px-2 py-1.5 leading-tight ${on ? 'bg-ink text-white' : `wash-${x.modality} hover:outline hover:outline-1 hover:outline-ink`}`}>
      <span className="flex items-center gap-1.5 font-semibold text-[13.5px]"><span className={on ? 'contents [&>svg]:text-white' : 'contents'}><Glyph tech={x.modality} hollow={!x.coordinates} size={10} /></span>{x.abbr}{s.favourites.includes(x.id) && <span aria-label={t('favorita', 'favourite')}>★</span>}</span>
      <span className={`block text-[12px] ${on ? 'text-white/85' : 'text-soft'}`}>{d(x.condition)}</span>
      {!x.coordinates && <span className={`block text-[12px] ${on ? 'text-white/85' : 'text-soft'}`}>{t('Sin coordenada MNI', 'No MNI coordinate')}</span>}
    </button>
  );
}

export function DiseaseBar({ all = false }: { all?: boolean }) {
  const s = useAtlas();
  const { t, d } = useLang();
  const pick = (group: string) => {
    s.set({ group });
    const list = visibleTargets({ ...useAtlas.getState(), query: '', onlyFavourites: false });
    if (!list.some((x) => x.id === s.selectedId)) s.select((list.find((x) => x.coordinates) ?? list[0]).id);
  };
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('Enfermedad', 'Disease')}>
      {all && <button className="btn" aria-pressed={!s.group} onClick={() => s.set({ group: '' })}>{t('Todas', 'All')}</button>}
      {DISEASES.map((x) => <button key={x.id} className="btn" data-testid={`disease-${x.id}`} aria-pressed={s.group === x.group} onClick={() => pick(x.group)}>{t(x.short)}</button>)}
      {all && <button className="btn" aria-pressed={s.group === groups[5]} onClick={() => pick(groups[5])}>{d(groups[5])}</button>}
    </div>
  );
}

/** Targets by region (rows) and technique (columns). */
export function Explore() {
  const s = useAtlas();
  const { t } = useLang();
  const list = visibleTargets(s);
  return (
    <aside className="side card" aria-label={t('Dianas', 'Targets')}>
      <div className="p-3 grid gap-2.5 sticky top-0 bg-panel z-10 rounded-t-xl">
        <input id="search" type="search" className="field w-full" placeholder={t('Núcleo, enfermedad o autor', 'Nucleus, disease or author')} aria-label={t('Buscar dianas', 'Search targets')} value={s.query} onChange={(e) => s.set({ query: e.target.value })} />
        <DiseaseBar all />
        <div className="flex justify-between text-[13px]">
          <label className="toggle"><input id="only-fav" type="checkbox" checked={s.onlyFavourites} onChange={(e) => s.set({ onlyFavourites: e.target.checked })} />{t('Solo favoritas', 'Favourites only')}</label>
          <span className="text-soft num" data-testid="count">{list.length} {list.length === 1 ? t('diana', 'target') : t('dianas', 'targets')}</span>
        </div>
        <div className="grid grid-cols-2 gap-2 text-[13px] font-semibold">{(['DBS', 'FUS'] as const).map((k) => <span key={k} className={`flex items-center gap-1.5 tech-${k}`}><Glyph tech={k} />{t(techText[k])}</span>)}</div>
      </div>
      <div className="px-3 pb-3 grid gap-3">
        {!list.length && <p className="text-soft py-6">{t('Nada coincide. Prueba con otra palabra o elige «Todas».', 'Nothing matches. Try another word or choose “All”.')}</p>}
        {REGIONS.map((r) => {
          const here = list.filter((x) => r.structures.includes(x.structure));
          if (!here.length) return null;
          return (
            <section key={r.name.en}>
              <h2 className="text-[13px] text-soft mb-1">{t(r.name)}</h2>
              <div className="grid grid-cols-2 gap-2 items-start">{(['DBS', 'FUS'] as const).map((k) => <div key={k} className="grid gap-1.5">{here.filter((x) => x.modality === k).map((x) => <Chip key={x.id} x={x} />)}</div>)}</div>
            </section>
          );
        })}
      </div>
    </aside>
  );
}
