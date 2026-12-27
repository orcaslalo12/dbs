import { useMemo } from 'react';
import { FAMILIES, type Tech } from '../data/observations';
import { useAtlas, visibleTargets } from '../store/atlas';
import { byId, pointFor, publicationById } from './database';
import { dispersion } from './dispersion';
import { local } from './i18n';
import type { Side, Vec3 } from './types';

/** A landmark as both viewers draw it. */
export interface ScenePoint { key: string; point: Vec3; tech: Tech; label: string; detail: string; selected?: boolean; small?: boolean; faint?: boolean; pick?: () => void }
export interface Spread { key: string; tech: Tech; mean: Vec3; sd: Vec3 }
export interface Range { lo: Vec3; hi: Vec3; tech: Tech }
export interface SceneData { points: ScenePoint[]; spreads: Spread[]; ranges: Range[]; focus: Vec3 | null; guess: Vec3 | null }

/** What the 3D brain and the MRI show in the current workspace. One source, so they always agree. */
export function useScene(): SceneData {
  const s = useAtlas();
  const { workspace, lang, group, query, onlyFavourites, favourites, selectedId, side, others, bothSides, family, hiddenSets, observation, practice } = s;
  return useMemo(() => {
    const empty: SceneData = { points: [], spreads: [], ranges: [], focus: null, guess: null };
    if (workspace === 'variability') {
      const f = FAMILIES.find((x) => x.id === family)!;
      const sets = f.sets.filter((x) => !hiddenSets.includes(x.id));
      const points = sets.flatMap((set) => f.items.filter((o) => o.set === set.id).map((o): ScenePoint => ({
        key: o.id, point: o.point, tech: set.tech, label: publicationById.get(o.ref)!.authors.split(' ')[0], detail: String(publicationById.get(o.ref)!.year),
        selected: o.id === observation, small: true, faint: o.secondary, pick: () => useAtlas.getState().showObservation(o.id),
      })));
      const spreads = sets.flatMap((set) => { const d = dispersion(f.items.filter((o) => o.set === set.id)); return d ? [{ key: set.id, tech: set.tech, mean: d.mean, sd: d.sd }] : []; });
      return { ...empty, points, spreads, focus: f.items[0].point };
    }
    if (workspace === 'learn') {
      if (!practice?.guess) return empty;
      const t = byId.get(practice.target)!, at: Side = practice.guess[0] < 0 ? 'L' : 'R', p = pointFor(t, at)!.point;
      return { ...empty, points: [{ key: t.id, point: p, tech: t.modality, label: t.abbr, detail: '', selected: true }], focus: null, guess: practice.guess };
    }
    const sides: Side[] = bothSides ? ['L', 'R'] : [side];
    const current = byId.get(selectedId)!;
    const list = [...(others ? visibleTargets({ query: workspace === 'compare' ? '' : query, group, onlyFavourites: workspace === 'explore' && onlyFavourites, favourites }).filter((t) => t.id !== selectedId) : []), current];
    const points = list.flatMap((t) => sides.flatMap((x): ScenePoint[] => {
      const p = pointFor(t, x)?.point;
      return p ? [{ key: t.id + x, point: p, tech: t.modality, label: t.abbr, detail: local(t.condition, lang), selected: t.id === selectedId, pick: () => useAtlas.getState().select(t.id, x) }] : [];
    }));
    const r = current.coordinates?.range;
    const ranges = r ? sides.map((x): Range => ({ tech: current.modality, lo: [x === 'L' ? -r.x[1] : r.x[0], r.y[0], r.z[0]], hi: [x === 'L' ? -r.x[0] : r.x[1], r.y[1], r.z[1]] })) : [];
    return { ...empty, points, ranges, focus: pointFor(current, side)?.point ?? null };
  }, [workspace, lang, group, query, onlyFavourites, favourites, selectedId, side, others, bothSides, family, hiddenSets, observation, practice]);
}
