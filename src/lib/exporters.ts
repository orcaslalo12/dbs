import { originText, pointFor, publicationById, statusText } from './database';
import type { Side, Target } from './types';

const SIDES: Side[] = ['L', 'R'];

export function toRows(list: Target[]): Record<string, string | number | null>[] {
  return list.flatMap((t): Record<string, string | number | null>[] => {
    const ref = t.reference ? publicationById.get(t.reference) : undefined;
    const base = {
      id: t.id, technique: t.modality, abbreviation: t.abbr, name: t.name, condition: t.condition, status: statusText[t.status],
      measurement: t.measurement.description, population: t.study.population, n: t.study.n, reference: ref ? `${ref.authors} ${ref.journal} ${ref.year}` : '',
      doi: ref?.doi ?? '', template: t.coordinates?.template ?? '', notes: t.notes,
    };
    if (!t.coordinates) return [{ ...base, hemisphere: '', x: null, y: null, z: null, coordinate_origin: t.acpc ? 'Not available in MNI space (AC-PC only)' : 'Unavailable' }];
    return SIDES.map((s) => {
      const p = pointFor(t, s)!;
      const [x, y, z] = p.point.map((v) => Number(v.toFixed(3)) + 0);
      return { ...base, hemisphere: s === 'L' ? 'Left' : 'Right', x, y, z, coordinate_origin: originText[p.origin] };
    });
  });
}

const COLUMNS = ['id', 'technique', 'abbreviation', 'name', 'condition', 'status', 'hemisphere', 'x', 'y', 'z', 'coordinate_origin', 'template', 'measurement', 'population', 'n', 'reference', 'doi', 'notes'] as const;

export function toCsv(list: Target[]) {
  const cell = (v: unknown) => {
    const s = v == null ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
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
