import { create } from 'zustand';
import { FAMILIES } from '../data/observations';
import { byId, defaultSide, pointFor, searchTargets, targets } from '../lib/database';
import { BRAND } from '../lib/brand';
import type { Lang } from '../lib/i18n';
import { clampPoint, type Cuts } from '../lib/space';
import type { Side, Target, Vec3 } from '../lib/types';

export type Workspace = 'explore' | 'compare' | 'variability' | 'ultrasound' | 'learn';
export const WORKSPACES: Workspace[] = ['explore', 'compare', 'variability', 'ultrasound', 'learn'];
export type ViewName = 'home' | 'superior' | 'inferior' | 'anterior' | 'posterior' | 'left' | 'right' | 'close';
export type DialogName = 'sources' | 'about' | 'references' | 'export' | 'guide' | 'shortcuts';
export type Tab = 'panel' | 'brain' | 'mri' | 'detail';

const FAV_KEY = `${BRAND.storage}:favourites`, LANG_KEY = `${BRAND.storage}:lang`;
const readFavourites = (): string[] => {
  try { return (JSON.parse(localStorage.getItem(FAV_KEY) ?? '[]') as string[]).filter((id) => byId.has(id)); } catch { return []; }
};
const readLang = (): Lang => {
  try { const l = localStorage.getItem(LANG_KEY); if (l === 'es' || l === 'en') return l; } catch { /* storage unavailable */ }
  return typeof navigator !== 'undefined' && navigator.language && !/^es/i.test(navigator.language) ? 'en' : 'es';
};
const FIRST = targets[0];
const firstPoint = pointFor(FIRST, defaultSide(FIRST))!.point;

/** Direction from the brain to the 3D camera, written by the viewer. Cuts open towards it. */
export const cameraDirection: Vec3 = [0.6, 0.6, 0.4];
const facing = (a: number): 1 | -1 => (cameraDirection[a] >= 0 ? 1 : -1);

const initial = {
  selectedId: FIRST.id,
  side: defaultSide(FIRST) as Side,
  cursor: firstPoint as Vec3,
  slices: firstPoint as Vec3,
  cuts: { on: [false, false, false], side: [1, 1, 1] } as Cuts,
  opacity: 0.3,
  structures: ['Thalamus', 'Pallidum'] as string[],
  zoom: 1,
  radiological: true,
  linked: true,
  overlay: false,
  grid: false,
  labels: false,
  others: true,
  bothSides: false,
  autoCentre: true,
  brightness: 0,
  query: '', group: '', onlyFavourites: false,
};
export type Toggle = 'radiological' | 'linked' | 'overlay' | 'grid' | 'labels' | 'others' | 'bothSides' | 'autoCentre';

interface State {
  workspace: Workspace; lang: Lang; tab: Tab;
  query: string; group: string; onlyFavourites: boolean;
  selectedId: string; side: Side; cursor: Vec3; slices: Vec3;
  cuts: Cuts; opacity: number; structures: string[];
  zoom: number; radiological: boolean; linked: boolean; overlay: boolean; grid: boolean; labels: boolean;
  others: boolean; bothSides: boolean; autoCentre: boolean; brightness: number;
  favourites: string[]; dialog: DialogName | null;
  camera: { view: ViewName; nonce: number };
  family: string; hiddenSets: string[]; observation: string | null;
  /** Practice answer: hidden until it is checked. */
  practice: { target: string; guess: Vec3 | null } | null;
  set: (p: Partial<State>) => void;
  open: (w: Workspace) => void;
  setLang: (l: Lang) => void;
  select: (id: string, side?: Side) => void;
  setSide: (side: Side) => void;
  goTo: (p: Vec3) => void;
  setSlice: (axis: 0 | 1 | 2, v: number) => void;
  toggleCut: (axis: 0 | 1 | 2) => void;
  flipCut: (axis: 0 | 1 | 2) => void;
  openWindow: () => void;
  closeCuts: () => void;
  look: (view: ViewName) => void;
  toggleFavourite: (id: string) => void;
  setFamily: (id: string) => void;
  showObservation: (id: string) => void;
  step: (delta: number) => void;
  reset: () => void;
}

export const useAtlas = create<State>((set, get) => ({
  ...initial,
  workspace: 'explore', lang: readLang(), tab: 'brain',
  favourites: readFavourites(), dialog: null,
  camera: { view: 'home', nonce: 0 },
  family: FAMILIES[0].id, hiddenSets: [], observation: null, practice: null,
  set: (p) => set(p),
  open: (workspace) => {
    const s = get();
    set({ workspace, tab: workspace === 'explore' ? 'brain' : 'panel', practice: null, camera: { view: 'home', nonce: s.camera.nonce + 1 } });
    if (workspace === 'compare' && !s.group) set({ group: "Parkinson's disease" });
    if (workspace === 'variability') s.setFamily(s.family);
    if (workspace === 'explore' || workspace === 'compare') s.select(s.selectedId, s.side);
  },
  setLang: (lang) => { try { localStorage.setItem(LANG_KEY, lang); } catch { /* storage unavailable */ } set({ lang }); },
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
  toggleCut: (axis) => {
    const on = [...get().cuts.on] as Cuts['on'], side = [...get().cuts.side] as Cuts['side'];
    on[axis] = !on[axis];
    if (on[axis]) side[axis] = facing(axis);
    set({ cuts: { on, side } });
  },
  flipCut: (axis) => {
    const side = [...get().cuts.side] as Cuts['side'];
    side[axis] = side[axis] === 1 ? -1 : 1;
    set({ cuts: { ...get().cuts, side } });
  },
  openWindow: () => set({ cuts: { on: [true, true, true], side: [facing(0), facing(1), facing(2)] }, slices: get().cursor }),
  closeCuts: () => set({ cuts: { ...get().cuts, on: [false, false, false] } }),
  look: (view) => set({ camera: { view, nonce: get().camera.nonce + 1 } }),
  toggleFavourite: (id) => {
    const f = get().favourites;
    const favourites = f.includes(id) ? f.filter((x) => x !== id) : [...f, id];
    try { localStorage.setItem(FAV_KEY, JSON.stringify(favourites)); } catch { /* private mode: keep in memory */ }
    set({ favourites });
  },
  setFamily: (family) => {
    set({ family, hiddenSets: [], observation: null });
    const f = FAMILIES.find((x) => x.id === family)!;
    get().goTo(f.items[0].point);
  },
  showObservation: (id) => {
    const o = FAMILIES.flatMap((f) => f.items).find((x) => x.id === id);
    if (o) { set({ observation: id }); get().goTo(o.point); }
  },
  step: (delta) => {
    const list = visibleTargets(get());
    if (!list.length) return;
    const i = list.findIndex((t) => t.id === get().selectedId);
    get().select(list[(i + delta + list.length) % list.length].id);
  },
  reset: () => set({ ...initial, group: get().workspace === 'compare' ? "Parkinson's disease" : '', hiddenSets: [], observation: null, practice: null, camera: { view: 'home', nonce: get().camera.nonce + 1 } }),
}));

type Filters = Pick<State, 'query' | 'group' | 'onlyFavourites' | 'favourites'>;
export function visibleTargets(s: Filters): Target[] {
  return searchTargets(targets, s.query).filter((t) => (!s.group || t.group === s.group) && (!s.onlyFavourites || s.favourites.includes(t.id)));
}
