import { tx, type Txt } from './i18n';
import type { Vec3 } from './types';

/**
 * Coordinate conventions
 * ----------------------
 * World space everywhere in this app is MNI RAS in millimetres:
 *   +x = patient right, +y = anterior, +z = superior.
 * Voxel (i, j, k) of the bundled ICBM 152 2009a symmetric template maps to
 *   mm = voxel + ORIGIN
 * (1 mm isotropic, identity rotation). The loader checks this against the affine in
 * the NIfTI header and refuses any volume that differs.
 *
 * There is deliberately no MNI <-> AC-PC or Talairach conversion here.
 */
export const DIMS: Vec3 = [197, 233, 189];
export const ORIGIN: Vec3 = [-98, -134, -72];
export const MIN: Vec3 = ORIGIN;
export const MAX: Vec3 = [ORIGIN[0] + DIMS[0] - 1, ORIGIN[1] + DIMS[1] - 1, ORIGIN[2] + DIMS[2] - 1];

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const clampPoint = (p: Vec3): Vec3 => p.map((v, a) => clamp(v, MIN[a], MAX[a])) as Vec3;
export const inBounds = (p: Vec3) => p.every((v, a) => v >= MIN[a] && v <= MAX[a]);

/** Linear index of the voxel nearest to a point in mm. */
export function voxelIndex(p: Vec3): number {
  const [i, j, k] = p.map((v, a) => clamp(Math.round(v) - ORIGIN[a], 0, DIMS[a] - 1));
  return i + DIMS[0] * (j + DIMS[1] * k);
}

export const distance = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Minimum two-digit-free formatting: 12, -13.56, never "-0". */
export const mm = (v: number, digits = 2) => {
  const r = Number(v.toFixed(digits));
  return String(Object.is(r, -0) ? 0 : r).replace('-', '−');
};
export const formatPoint = (p: Vec3) => p.map((v) => mm(v)).join(', ');
/** ASCII version for the clipboard and exports. */
export const plainPoint = (p: Vec3) => p.map((v) => Number(v.toFixed(2)) + 0).join(', ');

export type PlaneId = 'axial' | 'coronal' | 'sagittal';
export interface Plane { id: PlaneId; label: Txt; u: 0 | 1 | 2; v: 0 | 1 | 2; n: 0 | 1 | 2 }
export const PLANES: Plane[] = [
  { id: 'axial', label: tx('Axial', 'Axial'), u: 0, v: 1, n: 2 },
  { id: 'coronal', label: tx('Coronal', 'Coronal'), u: 0, v: 2, n: 1 },
  { id: 'sagittal', label: tx('Sagital', 'Sagittal'), u: 1, v: 2, n: 0 },
];

/** Horizontal screen direction of +u. Radiological view puts patient right on screen left. */
export const horizontalSign = (plane: Plane, radiological: boolean) => (plane.u === 0 && radiological ? -1 : 1);

/** Letters at the left, right, top and bottom of a pane. */
export function edgeLetters(plane: Plane, radiological: boolean) {
  const pos = ['R', 'A', 'S'], neg = ['L', 'P', 'I'];
  const s = horizontalSign(plane, radiological);
  return {
    left: s > 0 ? neg[plane.u] : pos[plane.u], right: s > 0 ? pos[plane.u] : neg[plane.u],
    top: pos[plane.v], bottom: neg[plane.v],
  };
}

/**
 * Cuts. Each enabled axis removes the tissue on one side of its plane; with several axes enabled only
 * their common region is removed, which opens a wedge (two axes) or a corner window (three).
 */
export interface Cuts { on: [boolean, boolean, boolean]; side: [1 | -1, 1 | -1, 1 | -1] }
export const isRemoved = (p: Vec3, cuts: Cuts, at: Vec3) =>
  cuts.on.some(Boolean) && cuts.on.every((on, a) => !on || cuts.side[a] * (p[a] - at[a]) > 0);
/** Extent of a cut face: full along free axes, the removed part along the other cut axes. */
export function faceExtent(axis: number, cuts: Cuts, at: Vec3): { lo: Vec3; hi: Vec3 } {
  const lo = [...MIN] as Vec3, hi = [...MAX] as Vec3;
  for (const a of [0, 1, 2]) {
    if (a === axis) lo[a] = hi[a] = at[a];
    else if (cuts.on[a]) (cuts.side[a] > 0 ? lo : hi)[a] = at[a];
  }
  return { lo, hi };
}
