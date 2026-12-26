import { create } from 'zustand';
import { byId, defaultSide, pointFor, targets, searchTargets } from '../lib/database';
import { MAX, MIN, clampPoint, fullBox, type Box } from '../lib/space';
import type { Modality, Side, Target, Vec3 } from '../lib/types';

export type Mode = 'whole' | 'axial' | 'coronal' | 'sagittal' | 'crop';
export type Hemisphere = 'both' | Side;
export type ViewName = 'home' | 'superior' | 'inferior' | 'anterior' | 'posterior' | 'left' | 'right' | 'close';
export type DialogName = 'sources' | 'about' | 'references' | 'export' | 'compare' | 'guide' | 'shortcuts';
export const MODE_AXIS: Partial<Record<Mode, 0 | 1 | 2>> = { sagittal: 0, coronal: 1, axial: 2 };

const FAV_KEY = 'dbs-atlas:favourites';
const read = (): string[] => {
  try { return (JSON.parse(localStorage.getItem(FAV_KEY) ?? '[]') as string[]).filter((id) => byId.has(id)); } catch { return []; }
};
const FIRST = targets[0];
const firstPoint = pointFor(FIRST, defaultSide(FIRST))!.point;

/** Written by the 3D camera so that "Expose target" knows which faces are near. */
export const cameraDirection: Vec3 = [0.6, -0.7, 0.35];

const initial = {
  selectedId: FIRST.id,
  side: defaultSide(FIRST) as Side,
  cursor: firstPoint as Vec3,
  slices: firstPoint as Vec3,
  mode: 'whole' as Mode,
  flipped: false,
  box: fullBox() as Box,
  hemisphere: 'both' as Hemisphere,
  opacity: 0.3,
  structures: ['Thalamus', 'Pallidum'] as string[],
  zoom: 1,
  radiological: true,
  linked: true,
  overlay: false,
  grid: false,
  labels: false,
  allMarkers: true,
  bothSides: false,
  autoCentre: true,
  brightness: 0,
};

interface State extends Record<string, unknown> {
  modality: Modality | 'ALL'; query: string; group: string; onlyFavourites: boolean;
  selectedId: string; side: Side; cursor: Vec3; slices: Vec3;
  mode: Mode; flipped: boolean; box: Box; hemisphere: Hemisphere; opacity: number; structures: string[];
  zoom: number; radiological: boolean; linked: boolean; overlay: boolean; grid: boolean; labels: boolean;
  allMarkers: boolean; bothSides: boolean; autoCentre: boolean; brightness: number;
  favourites: string[]; compare: string[]; dialog: DialogName | null; tab: 'targets' | 'brain' | 'mri' | 'info';
  camera: { view: ViewName; nonce: number };
  set: (p: Partial<State>) => void;
  select: (id: string, side?: Side) => void;
  setSide: (side: Side) => void;
  goTo: (p: Vec3) => void;
  setSlice: (axis: 0 | 1 | 2, v: number) => void;
  setMode: (m: Mode) => void;
  setBox: (axis: 0 | 1 | 2, end: 'lo' | 'hi', v: number) => void;
  exposeTarget: () => void;
  look: (view: ViewName) => void;
  toggleFavourite: (id: string) => void;
  toggleCompare: (id: string) => void;
  step: (delta: number) => void;
  reset: () => void;
}

export const useAtlas = create<State>((set, get) => ({
  ...initial,
  modality: 'ALL', query: '', group: '', onlyFavourites: false,
  favourites: read(), compare: [], dialog: null, tab: 'brain',
  camera: { view: 'home', nonce: 0 },
  set: (p) => set(p),
  select: (id, side) => {
    const t = byId.get(id);
    if (!t) return;
    const s = side ?? defaultSide(t);
    const p = pointFor(t, s)?.point;
    set({ selectedId: id, side: s, ...(p ? { cursor: p, slices: p } : {}) });
  },
  setSide: (side) => get().select(get().selectedId, side),
  goTo: (p) => { const c = clampPoint(p); set({ cursor: c, slices: c }); },
  setSlice: (axis, v) => {
    const { linked, cursor, slices } = get();
    const put = (q: Vec3) => clampPoint(q.map((x, a) => (a === axis ? v : x)) as Vec3);
    set(linked ? { cursor: put(cursor), slices: put(slices) } : { slices: put(slices) });
  },
  setMode: (mode) => set({ mode, ...(mode === 'crop' ? {} : { box: fullBox() }) }),
  setBox: (axis, end, v) => {
    const box = { lo: [...get().box.lo] as Vec3, hi: [...get().box.hi] as Vec3 };
    box[end][axis] = end === 'lo' ? Math.min(v, box.hi[axis] - 1) : Math.max(v, box.lo[axis] + 1);
    set({ box });
  },
  exposeTarget: () => {
    const { selectedId, side, cursor } = get();
    const p = pointFor(byId.get(selectedId)!, side)?.point ?? cursor;
    const box = fullBox();
    p.forEach((v, a) => { (cameraDirection[a] >= 0 ? box.hi : box.lo)[a] = Math.round(v); });
    set({ mode: 'crop', box, hemisphere: 'both' });
  },
  look: (view) => set({ camera: { view, nonce: get().camera.nonce + 1 } }),
  toggleFavourite: (id) => {
    const f = get().favourites;
    const favourites = f.includes(id) ? f.filter((x) => x !== id) : [...f, id];
    try { localStorage.setItem(FAV_KEY, JSON.stringify(favourites)); } catch { /* private mode: keep in memory */ }
    set({ favourites });
  },
  toggleCompare: (id) => {
    const c = get().compare;
    set({ compare: c.includes(id) ? c.filter((x) => x !== id) : [...c, id].slice(-4) });
  },
  step: (delta) => {
    const list = visibleTargets(get());
    if (!list.length) return;
    const i = list.findIndex((t) => t.id === get().selectedId);
    get().select(list[(i + delta + list.length) % list.length].id);
  },
  reset: () => set({ ...initial, modality: 'ALL', query: '', group: '', onlyFavourites: false, camera: { view: 'home', nonce: get().camera.nonce + 1 } }),
}));

type Filters = Pick<State, 'modality' | 'query' | 'group' | 'onlyFavourites' | 'favourites'>;
export function visibleTargets(s: Filters): Target[] {
  return searchTargets(targets, s.query).filter((t) =>
    (s.modality === 'ALL' || t.modality === s.modality) && (!s.group || t.group === s.group) &&
    (!s.onlyFavourites || s.favourites.includes(t.id)));
}

/** The box of tissue that stays visible, from the cut mode, crop sliders and hemisphere. */
export function visibleBox(s: Pick<State, 'mode' | 'flipped' | 'box' | 'hemisphere' | 'slices'>): Box {
  const b = s.mode === 'crop' ? { lo: [...s.box.lo] as Vec3, hi: [...s.box.hi] as Vec3 } : fullBox();
  const axis = MODE_AXIS[s.mode];
  if (axis !== undefined) (s.flipped ? b.lo : b.hi)[axis] = Math.round(s.slices[axis]);
  if (s.hemisphere === 'L') b.hi[0] = Math.min(b.hi[0], 0);
  if (s.hemisphere === 'R') b.lo[0] = Math.max(b.lo[0], 0);
  for (const a of [0, 1, 2]) if (b.lo[a] >= b.hi[a]) b.hi[a] = Math.min(MAX[a], Math.max(MIN[a] + 1, b.lo[a] + 1));
  return b;
}
