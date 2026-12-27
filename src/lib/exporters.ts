import { originText, pointFor, publicationById, statusText } from './database';
import { FAMILIES } from '../data/observations';
import type { Side, Target } from './types';

const SIDES: Side[] = ['L', 'R'];

export function toRows(list: Target[]): Record<string, string | number | null>[] {
  return list.flatMap((t): Record<string, string | number | null>[] => {
    const ref = t.reference ? publicationById.get(t.reference) : undefined;
    const base = {
      id: t.id, technique: t.modality, abbreviation: t.abbr, name: t.name, condition: t.condition, status: statusText[t.status].en,
      measurement: t.measurement.description, population: t.study.population, n: t.study.n, reference: ref ? `${ref.authors} ${ref.journal} ${ref.year}` : '',
      doi: ref?.doi ?? '', template: t.coordinates?.template ?? '', notes: t.notes,
    };
    if (!t.coordinates) return [{ ...base, hemisphere: '', x: null, y: null, z: null, coordinate_origin: t.acpc ? 'Not available in MNI space (AC-PC only)' : 'Unavailable' }];
    return SIDES.map((s) => {
      const p = pointFor(t, s)!;
      const [x, y, z] = p.point.map((v) => Number(v.toFixed(3)) + 0);
      return { ...base, hemisphere: s === 'L' ? 'Left' : 'Right', x, y, z, coordinate_origin: originText[p.origin].en };
    });
  });
}

const COLUMNS = ['id', 'technique', 'abbreviation', 'name', 'condition', 'status', 'hemisphere', 'x', 'y', 'z', 'coordinate_origin', 'template', 'measurement', 'population', 'n', 'reference', 'doi', 'notes'] as const;

const cell = (v: unknown) => {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Every point of the variability map, left hemisphere. */
export function observationsCsv() {
  const head = ['id', 'family', 'set', 'technique', 'x', 'y', 'z', 'kind', 'n', 'counted_in_dispersion', 'converted_from_acpc', 'flipped_to_left', 'study', 'doi', 'read_in', 'note'];
  const rows = FAMILIES.flatMap((f) => f.items.map((o) => {
    const set = f.sets.find((s) => s.id === o.set)!, ref = publicationById.get(o.ref)!, via = o.via ? publicationById.get(o.via) : undefined;
    return [o.id, f.name.en, set.name.en, set.tech, ...o.point, o.kind, o.n, o.secondary ? 'no' : 'yes', o.converted ? 'yes' : 'no', o.flipped ? 'yes' : 'no', `${ref.authors} ${ref.year}`, ref.doi, via ? `${via.authors} ${via.year}` : '', o.note?.en];
  }));
  return [head, ...rows].map((r) => r.map(cell).join(',')).join('\n');
}

export function toCsv(list: Target[]) {
  return [COLUMNS.join(','), ...toRows(list).map((r) => COLUMNS.map((c) => cell(r[c])).join(','))].join('\n');
}

export const toJson = (list: Target[]) => JSON.stringify({
  coordinateSystem: 'MNI152 RAS, millimetres', use: 'Education and research only. Not for surgical planning.', landmarks: toRows(list),
}, null, 2);

export function toRis(list: Target[]) {
  const ids = new Set(list.flatMap((t) => [t.reference, t.original]).filter((x): x is string => !!x));
  return [...ids].map((id) => {
    const p = publicationById.get(id)!;
    const authors = p.authors.replace(/,? et al\.$/, '').split(', ').map((a) => `AU  - ${a.replace(/ (?=[^ ]+$)/, ', ')}`);
    return ['TY  - JOUR', ...authors, `TI  - ${p.title}`, `JO  - ${p.journal}`, `PY  - ${p.year}`, `DO  - ${p.doi}`,
      ...(p.pmid ? [`AN  - ${p.pmid}`] : []), 'ER  - '].join('\n');
  }).join('\n\n');
}
