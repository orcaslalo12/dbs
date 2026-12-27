import type { Observation } from '../data/observations';
import { distance } from './space';
import type { Vec3 } from './types';

export interface Dispersion { n: number; mean: Vec3; sd: Vec3; meanDistance: number; maxDistance: number }

/** Plain description of a set of published points. Each study counts once, whatever its size. */
export function dispersion(items: Observation[]): Dispersion | null {
  const p = items.filter((o) => !o.secondary).map((o) => o.point);
  if (p.length < 3) return null;
  const mean = [0, 1, 2].map((a) => p.reduce((s, q) => s + q[a], 0) / p.length) as Vec3;
  const sd = [0, 1, 2].map((a) => Math.sqrt(p.reduce((s, q) => s + (q[a] - mean[a]) ** 2, 0) / (p.length - 1))) as Vec3;
  const d = p.map((q) => distance(q, mean));
  return { n: p.length, mean, sd, meanDistance: d.reduce((a, b) => a + b, 0) / d.length, maxDistance: Math.max(...d) };
}
