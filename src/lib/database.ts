import targetsJson from '../data/targets.json';
import refsJson from '../data/references.json';
import { local, tx, type Txt } from './i18n';
import type { Modality, Publication, Side, Target, Vec3 } from './types';

export const targets = targetsJson as unknown as Target[];
export const publications = refsJson.publications as Publication[];
export const regulatory = refsJson.regulatory;

export const byId = new Map(targets.map((t) => [t.id, t]));
export const publicationById = new Map(publications.map((p) => [p.id, p]));
export const regulatoryById = new Map(regulatory.map((r) => [r.id, r]));

export type PointOrigin = 'published' | 'mirrored' | 'range-centre';

/**
 * The point shown for one side. A side the source did not publish is the x-mirror
 * of the other one and is always reported as such.
 */
export function pointFor(t: Target, side: Side): { point: Vec3; origin: PointOrigin } | null {
  const c = t.coordinates;
  if (!c) return null;
  if (c.range) {
    const mid = ([a, b]: [number, number]) => (a + b) / 2;
    const x = mid(c.range.x);
    return { point: [side === 'L' ? -x : x, mid(c.range.y), mid(c.range.z)], origin: 'range-centre' };
  }
  const own = side === 'L' ? c.left : c.right;
  if (own) return { point: own, origin: 'published' };
  const other = side === 'L' ? c.right : c.left;
  return other ? { point: [-other[0], other[1], other[2]], origin: 'mirrored' } : null;
}

/** The side the source published, preferring the right when both exist. */
export function defaultSide(t: Target): Side {
  const c = t.coordinates;
  return c && !c.right && c.left ? 'L' : 'R';
}

export const originText: Record<PointOrigin, Txt> = {
  published: tx('Valor publicado', 'Published value'),
  mirrored: tx('Reflejado desde el lado publicado', 'Mirrored from the published side'),
  'range-centre': tx('Centro de un rango publicado, calculado aquí', 'Centre of a published range, calculated here'),
};

export const statusText: Record<Target['status'], Txt> = {
  labelled: tx('Indicación aprobada en EE. UU.', 'US-labelled indication'),
  humanitarian: tx('Exención humanitaria en EE. UU.', 'US humanitarian exemption'),
  research: tx('En investigación', 'Investigational'),
};

export const modalityText: Record<Modality, Txt> = {
  DBS: tx('Estimulación cerebral profunda', 'Deep brain stimulation'),
  FUS: tx('Ultrasonido focalizado', 'Focused ultrasound'),
};
export const techText: Record<'DBS' | 'FUS' | 'RF', Txt> = { DBS: tx('DBS', 'DBS'), FUS: tx('Ultrasonido', 'Ultrasound'), RF: tx('Radiofrecuencia', 'Radiofrequency') };

export const groups = [
  "Parkinson's disease", 'Essential tremor', 'Dystonia', 'Epilepsy',
  'Obsessive-compulsive disorder', 'Other investigational',
];

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function searchTargets(list: Target[], query: string) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return list;
  return list.filter((t) => {
    const ref = t.reference ? publicationById.get(t.reference) : undefined;
    const names = [t.name, t.structure, t.condition, t.group];
    const text = fold([t.abbr, ...names, ...names.map((n) => local(n, 'es')), ...Object.values(modalityText[t.modality]),
      ...Object.values(statusText[t.status]), ref?.authors, ref?.year].join(' '));
    return words.every((w) => text.includes(w));
  });
}
