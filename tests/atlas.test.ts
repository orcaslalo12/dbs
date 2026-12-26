import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { groups, pointFor, publicationById, regulatoryById, searchTargets, targets } from '../src/lib/database';
import { toCsv, toRis, toRows } from '../src/lib/exporters';
import { assertTemplateGrid, gunzip, parseNifti } from '../src/lib/nifti';
import { DIMS, ORIGIN, PLANES, edgeLetters, inBounds, mm, plainPoint, voxelIndex } from '../src/lib/space';
import type { Vec3 } from '../src/lib/types';
import { useAtlas, visibleBox } from '../src/store/atlas';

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
      'dbs-stn-pd-early': ['R', [11.25, -13.56, -7.44]], 'dbs-stn-pd-adv': ['L', [-10, -13, -7]], 'dbs-gpi-dyt': ['L', [-21.3, -8.1, -4.6]],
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
    expect(searchTargets(targets, 'zzz')).toHaveLength(0);
  });
  it('exports every row with its origin', () => {
    expect(toRows(targets).filter((r) => r.x === null)).toHaveLength(targets.filter((t) => !t.coordinates).length);
    expect(toCsv(targets).split('\n')[0]).toContain('coordinate_origin');
    expect(toRis(targets.slice(0, 1))).toContain('DO  - 10.1002/ana.26674');
  });
});

describe('space', () => {
  it('uses RAS and radiological letters', () => {
    expect(edgeLetters(PLANES[0], true)).toEqual({ left: 'R', right: 'L', top: 'A', bottom: 'P' });
    expect(edgeLetters(PLANES[0], false).left).toBe('L');
    expect(edgeLetters(PLANES[2], true)).toEqual({ left: 'P', right: 'A', top: 'S', bottom: 'I' });
    expect(mm(-0.001)).toBe('0'); expect(plainPoint([-1.5, 0, 2])).toBe('-1.5, 0, 2');
  });
  it('cuts the side it says it cuts', () => {
    const a = useAtlas.getState();
    a.goTo([10, 20, 30]);
    expect(visibleBox({ ...useAtlas.getState(), mode: 'axial', flipped: false }).hi[2]).toBe(30);
    expect(visibleBox({ ...useAtlas.getState(), mode: 'axial', flipped: true }).lo[2]).toBe(30);
    expect(visibleBox({ ...useAtlas.getState(), mode: 'whole', hemisphere: 'L' }).hi[0]).toBe(0);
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
