import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { groups, pointFor, publicationById, regulatoryById, searchTargets, targets } from '../src/lib/database';
import { toCsv, toRis, toRows } from '../src/lib/exporters';
import { assertTemplateGrid, gunzip, parseNifti } from '../src/lib/nifti';
import { DIMS, ORIGIN, PLANES, distance, edgeLetters, faceExtent, inBounds, isRemoved, mm, plainPoint, voxelIndex } from '../src/lib/space';
import type { Vec3 } from '../src/lib/types';
import { useAtlas } from '../src/store/atlas';
import { DISEASES } from '../src/data/evidence';
import { CASES, LOCATE } from '../src/data/learning';
import { FAMILIES } from '../src/data/observations';
import { APPROVALS } from '../src/data/ultrasound';
import { dispersion } from '../src/lib/dispersion';
import { observationsCsv } from '../src/lib/exporters';
import { hasSpanish } from '../src/lib/i18n';

const file = (n: string) => { const b = readFileSync(new URL(`../src/assets/${n}`, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const volume = async (n: string) => { const v = parseNifti(await gunzip(file(n))); assertTemplateGrid(v); return v.data; };
function glb(n: string) {
  const buf = file(n), d = new DataView(buf), len = d.getUint32(12, true);
  const j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, len)));
  return new Map<string, Float32Array>(j.meshes.map((m: any) => {
    const a = j.accessors[m.primitives[0].attributes.POSITION], v = j.bufferViews[a.bufferView];
    const at = 28 + len + (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
    return [m.name, new Float32Array(buf.slice(at, at + a.count * 12))];
  }));
}

describe('database', () => {
  it('has unique ids and valid links', () => {
    expect(new Set(targets.map((t) => t.id)).size).toBe(targets.length);
    for (const t of targets) {
      expect(groups, t.id).toContain(t.group);
      for (const r of [t.reference, t.original]) if (r) expect(publicationById.has(r), t.id).toBe(true);
      if (t.statusSource) expect(regulatoryById.has(t.statusSource), t.id).toBe(true);
      if (t.status !== 'research') expect(t.statusSource, t.id).toBeTruthy();
      if (t.coordinates) expect(t.reference, `${t.id} has a coordinate but no source`).toBeTruthy();
      else expect(t.notes, t.id).toMatch(/unavailable|Not plotted/);
    }
    for (const p of publicationById.values()) expect(p.doi).toMatch(/^10\.\d{4,}\//);
  });
  it('keeps signs, hemispheres and bounds consistent', () => {
    for (const t of targets) for (const s of ['L', 'R'] as const) {
      const p = pointFor(t, s)?.point;
      if (!p) continue;
      expect(inBounds(p), t.id).toBe(true);
      expect(Math.sign(p[0]), `${t.id} ${s}`).toBe(s === 'L' ? -1 : 1);
    }
  });
  it('matches the values read from the sources', () => {
    const want: Record<string, [('L' | 'R'), Vec3]> = {
      'dbs-stn-pd-early': ['R', [11.25, -13.56, -7.44]], 'dbs-stn-pd-adv': ['L', [-10, -13, -7]], 'dbs-gpi-pd': ['L', [-18.4, -7.3, -7]], 'dbs-psa-et': ['L', [-11.8, -17.9, -6.5]], 'dbs-gpi-dyt': ['L', [-21.3, -8.1, -4.6]],
      'dbs-cm-lgs': ['L', [-12.87, -17.2, 0.91]], 'dbs-ppn-fog': ['R', [7.1, -32, -22]], 'dbs-alic-ocd': ['R', [13.84, 5.17, -5.04]],
      'dbs-scc-trd': ['R', [7.35, 23.75, -11.6]], 'fus-vim-et': ['L', [-12.4, -17.5, -1.7]], 'fus-vim-tdpd': ['L', [-13.4, -19.8, -3]],
      'fus-vimvop-tdpd': ['L', [-13.5, -15, 1.5]], 'fus-stn-tremor': ['L', [-14.2, -17.3, -6.6]],
    };
    for (const [id, [s, p]] of Object.entries(want)) expect(pointFor(targets.find((t) => t.id === id)!, s)).toEqual({ point: p, origin: 'published' });
  });
  it('labels mirrored and calculated points', () => {
    const t = (id: string) => targets.find((x) => x.id === id)!;
    expect(pointFor(t('fus-vim-et'), 'R')).toEqual({ point: [12.4, -17.5, -1.7], origin: 'mirrored' });
    expect(pointFor(t('dbs-ant-epi'), 'L')!.origin).toBe('range-centre');
    expect(pointFor(t('fus-ptt-pd'), 'L')).toBeNull();
  });
  it('searches by nucleus, condition and author', () => {
    expect(searchTargets(targets, 'krauss').map((t) => t.id)).toEqual(['fus-vim-et', 'fus-vim-tdpd']);
    expect(searchTargets(targets, 'ultrasound essential tremor')).toHaveLength(1);
    expect(searchTargets(targets, 'ultrasonido temblor esencial')).toHaveLength(1);
    expect(searchTargets(targets, 'zzz')).toHaveLength(0);
  });
  it('exports every row with its origin', () => {
    expect(toRows(targets).filter((r) => r.x === null)).toHaveLength(targets.filter((t) => !t.coordinates).length);
    expect(toCsv(targets).split('\n')[0]).toContain('coordinate_origin');
    expect(toRis(targets.slice(0, 1))).toContain('DO  - 10.1002/ana.26674');
  });
});

describe('own content', () => {
  const items = FAMILIES.flatMap((f) => f.items);
  it('translates every database text', () => {
    const missing = targets.flatMap((t) => [t.name, t.structure, t.condition, t.group, t.statusNote, t.acpc, t.anatomy, t.rationale, t.notes, t.measurement.type, t.measurement.description, t.study.type, t.study.population, t.coordinates?.template, t.coordinates?.sideBasis])
      .filter((x): x is string => !!x && !hasSpanish(x));
    expect(missing).toEqual([]);
  });
  it('keeps published points on one side, sourced and assigned to a set', () => {
    expect(new Set(items.map((o) => o.id)).size).toBe(items.length);
    for (const f of FAMILIES) for (const o of f.items) {
      expect(f.sets.some((s) => s.id === o.set), o.id).toBe(true);
      expect(o.point[0], o.id).toBeLessThan(0); expect(inBounds(o.point)).toBe(true);
      expect(publicationById.has(o.ref), o.ref).toBe(true); if (o.via) expect(publicationById.has(o.via), o.via).toBe(true);
    }
    expect(observationsCsv().split('\n')).toHaveLength(items.length + 1);
  });
  it('agrees with the target database where both hold the same source', () => {
    for (const t of targets) for (const o of items.filter((x) => x.ref === (t.original ?? t.reference))) {
      if (!t.coordinates?.left || t.reference === 'li2020') continue;
      const same = items.filter((x) => x.ref === o.ref).some((x) => distance(x.point, t.coordinates!.left!) < 0.02);
      expect(same, `${t.id} / ${o.id}`).toBe(true);
    }
  });
  it('describes spread, and only with three studies or more', () => {
    const at = (x: number) => ({ id: String(x), set: 's', point: [x, 0, 0] as Vec3, kind: 'peak' as const, n: null, ref: 'x' });
    expect(dispersion([at(-1), at(-3)])).toBeNull();
    expect(dispersion([at(-1), at(-3), { ...at(-90), secondary: true }])).toBeNull();
    const d = dispersion([at(-1), at(-3), at(-5)])!; expect(d.mean[0]).toBe(-3); expect(d.sd[0]).toBe(2); expect(d.maxDistance).toBe(2);
  });
  it('links evidence, cases and exercises to real records', () => {
    for (const x of DISEASES) { expect(groups).toContain(x.group); for (const e of [...x.DBS, ...x.FUS, ...(x.headToHead ? [x.headToHead] : [])]) expect(publicationById.has(e.ref), e.ref).toBe(true); }
    for (const c of CASES) { expect(c.options[c.answer]).toBeDefined(); for (const r of c.refs) expect(publicationById.has(r), r).toBe(true); if (c.reg) expect(regulatoryById.has(c.reg)).toBe(true); if (c.show) expect(targets.some((t) => t.id === c.show)).toBe(true); }
    for (const q of LOCATE) { expect(pointFor(targets.find((t) => t.id === q.target)!, 'L'), q.target).not.toBeNull(); if (q.family) expect(FAMILIES.find((f) => f.id === q.family)!.sets.map((s) => s.id)).toEqual(expect.arrayContaining(q.sets!)); }
    for (const a of APPROVALS) expect(targets.some((t) => t.id === a.target)).toBe(true);
  });
});

describe('space', () => {
  it('uses RAS and radiological letters', () => {
    expect(edgeLetters(PLANES[0], true)).toEqual({ left: 'R', right: 'L', top: 'A', bottom: 'P' });
    expect(edgeLetters(PLANES[0], false).left).toBe('L');
    expect(edgeLetters(PLANES[2], true)).toEqual({ left: 'P', right: 'A', top: 'S', bottom: 'I' });
    expect(mm(-0.001)).toBe('0'); expect(plainPoint([-1.5, 0, 2])).toBe('-1.5, 0, 2');
  });
  it('removes one side, a wedge or a corner, and the faces match', () => {
    const at: Vec3 = [10, 20, 30];
    const one = { on: [false, false, true], side: [1, 1, 1] } as const;
    expect(isRemoved([0, 0, 31], one as never, at)).toBe(true); expect(isRemoved([0, 0, 29], one as never, at)).toBe(false);
    const two = { on: [true, false, true], side: [-1, 1, 1] } as const;
    expect(isRemoved([0, 0, 40], two as never, at)).toBe(true); expect(isRemoved([20, 0, 40], two as never, at)).toBe(false);
    expect(isRemoved(at, { on: [false, false, false], side: [1, 1, 1] }, at)).toBe(false);
    const face = faceExtent(2, two as never, at);
    expect([face.lo[2], face.hi[2], face.lo[0], face.hi[0]]).toEqual([30, 30, ORIGIN[0], 10]);
    useAtlas.getState().openWindow(); expect(useAtlas.getState().cuts.on).toEqual([true, true, true]);
    useAtlas.getState().closeCuts(); expect(useAtlas.getState().cuts.on).toEqual([false, false, false]);
  });
});

describe('imaging', () => {
  it('MRI, labels and surfaces share one space', async () => {
    const t1 = await volume('mni152_t1.nii.gz'), lab = await volume('subcortex_labels.nii.gz');
    expect(t1[voxelIndex([0, 100 - 5, 90])]).toBe(0);
    const deep = glb('subcortex.glb');
    const labelOf: Record<string, number> = { Thalamus_L: 1, Thalamus_R: 2, Pallidum_L: 7, Pallidum_R: 8, Brainstem: 15 };
    for (const [name, l] of Object.entries(labelOf)) {
      const sum = [0, 0, 0]; let n = 0;
      for (let i = 0; i < lab.length; i++) if (lab[i] === l) { sum[0] += i % DIMS[0]; sum[1] += Math.floor(i / DIMS[0]) % DIMS[1]; sum[2] += Math.floor(i / DIMS[0] / DIMS[1]); n++; }
      const c = sum.map((v, a) => v / n + ORIGIN[a]);
      if (name.endsWith('_L')) expect(c[0]).toBeLessThan(-5);
      if (name.endsWith('_R')) expect(c[0]).toBeGreaterThan(5);
      const v = deep.get(name)!;
      for (let a = 0; a < 3; a++) {
        let lo = 1e9, hi = -1e9;
        for (let i = a; i < v.length; i += 3) { lo = Math.min(lo, v[i]); hi = Math.max(hi, v[i]); }
        expect(Math.abs((lo + hi) / 2 - c[a]), `${name} axis ${a}`).toBeLessThan(8);
      }
    }
    // Brain surface vertices must sit on the edge of the same MRI: tissue just inside, mostly none 6 mm out.
    const b = [...glb('brain.glb').values()][0];
    let near = 0, total = 0;
    for (let i = 0; i < b.length; i += 300) { total++; if (t1[voxelIndex([b[i], b[i + 1], b[i + 2]])] > 40) near++; }
    expect(near / total).toBeGreaterThan(0.95);
  });
  it('rejects volumes on another grid', async () => {
    const v = parseNifti(await gunzip(file('mni152_t1.nii.gz')));
    expect(() => assertTemplateGrid({ ...v, affine: v.affine.map((r, i) => (i ? r : [-1, 0, 0, 98])) })).toThrow(/grid/);
    expect(() => parseNifti(new ArrayBuffer(10))).toThrow(/short/);
  });
});
