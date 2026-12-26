import { useEffect, useRef } from 'react';
import { groups } from '../lib/database';
import { useAtlas, visibleTargets } from '../store/atlas';

export function Library() {
  const s = useAtlas();
  const list = visibleTargets(s);
  const active = useRef<HTMLLIElement>(null);
  useEffect(() => { active.current?.scrollIntoView({ block: 'nearest' }); }, [s.selectedId]);
  return (
    <aside className="library flex flex-col min-h-0 bg-panel border-r border-line" aria-label="Target library">
      <div className="p-3 grid gap-2 border-b border-line">
        <input id="search" type="search" className="field w-full" placeholder="Search target, condition, author" aria-label="Search targets" value={s.query} onChange={(e) => s.set({ query: e.target.value })} />
        <div className="grid grid-cols-3 gap-1" role="group" aria-label="Technique">
          {([['ALL', 'All'], ['DBS', 'DBS'], ['FUS', 'Ultrasound']] as const).map(([k, l]) => (
            <button key={k} className="btn !px-1" aria-pressed={s.modality === k} onClick={() => s.set({ modality: k })}>{l}</button>
          ))}
        </div>
        <select id="condition" className="field w-full" aria-label="Condition" value={s.group} onChange={(e) => s.set({ group: e.target.value })}>
          <option value="">All conditions</option>{groups.map((g) => <option key={g}>{g}</option>)}
        </select>
        <div className="flex justify-between text-[13px] text-soft">
          <label className="toggle"><input id="only-fav" type="checkbox" checked={s.onlyFavourites} onChange={(e) => s.set({ onlyFavourites: e.target.checked })} />Favourites only</label>
          <span data-testid="count">{list.length} {list.length === 1 ? 'entry' : 'entries'}</span>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto min-h-0 p-2">
        {!list.length && <p className="p-3 text-soft">No target matches. Clear the search or choose another condition.</p>}
        {groups.map((g) => {
          const items = list.filter((t) => t.group === g);
          return items.length > 0 && (
            <section key={g} className="mb-3">
              <h2 className="px-2 py-1 text-[12.5px] font-semibold text-soft">{g}</h2>
              <ul>{items.map((t) => {
                const on = t.id === s.selectedId;
                return (
                  <li key={t.id} ref={on ? active : undefined}>
                    <button data-testid={`target-${t.id}`} aria-current={on || undefined} onClick={() => { s.select(t.id); if (innerWidth <= 820) s.set({ tab: t.coordinates ? 'brain' : 'info' }); }}
                      className={`w-full text-left rounded-md px-2 py-1.5 grid grid-cols-[10px_1fr_auto] gap-x-2 items-baseline ${on ? 'bg-raised' : 'hover:bg-raised/60'}`}>
                      <i aria-hidden className="w-2.5 h-2.5 self-center" style={{ background: t.coordinates ? (on ? 'var(--color-amber)' : t.modality === 'DBS' ? 'var(--color-teal)' : 'var(--color-fus)') : 'transparent', border: t.coordinates ? 0 : '1.5px solid #7d8da0', borderRadius: t.modality === 'DBS' ? 9 : 2 }} />
                      <span className={`font-semibold ${on ? 'text-amber' : ''}`}>{t.abbr}</span>
                      <span className="text-[12px] text-soft">{t.modality === 'FUS' ? 'Ultrasound' : 'DBS'}{s.favourites.includes(t.id) && <b className="text-amber" aria-label=", favourite"> ★</b>}</span>
                      <span className="col-start-2 col-span-2 text-[12.5px] leading-snug text-soft">{t.name}{t.condition !== g && `, ${t.condition}`}{!t.coordinates && '. No MNI coordinate'}</span>
                    </button>
                  </li>
                );
              })}</ul>
            </section>
          );
        })}
      </div>
      <p className="px-3 py-2 border-t border-line text-[12px] text-soft">Round: DBS. Square: focused ultrasound. Hollow: no verified MNI coordinate.</p>
    </aside>
  );
}
