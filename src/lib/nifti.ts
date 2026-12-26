import { DIMS, ORIGIN } from './space';

/** Reads bytes from a URL, or from the data: URI used by the single-file build. */
export async function loadBytes(url: string, onProgress?: (received: number) => void): Promise<ArrayBuffer> {
  if (url.startsWith('data:')) {
    const bin = atob(url.slice(url.indexOf(',') + 1));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    onProgress?.(out.length);
    return out.buffer;
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Server answered ${res.status} for ${url.split('/').pop()}`);
  if (!res.body) return res.arrayBuffer();
  const reader = res.body.getReader();
  const parts: Uint8Array[] = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    n += value.length;
    onProgress?.(n);
  }
  const out = new Uint8Array(n);
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out.buffer;
}

/** Some servers already undo gzip, so look at the magic bytes and not the file name. */
export async function gunzip(buf: ArrayBuffer): Promise<ArrayBuffer> {
  const b = new Uint8Array(buf);
  if (b[0] !== 0x1f || b[1] !== 0x8b) return buf;
  if (typeof DecompressionStream === 'undefined') throw new Error('This browser cannot read compressed NIfTI files. Please update it.');
  return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

export interface Volume { dims: number[]; affine: number[][]; data: Uint8Array }

/** NIfTI-1 reader for 3-D uint8 volumes with an sform. */
export function parseNifti(buf: ArrayBuffer): Volume {
  if (buf.byteLength < 352) throw new Error('File is too short to be a NIfTI volume.');
  const h = new DataView(buf);
  const le = h.getInt32(0, true) === 348;
  if (!le && h.getInt32(0, false) !== 348) throw new Error('Not a NIfTI-1 file.');
  const magic = String.fromCharCode(...new Uint8Array(buf, 344, 3));
  if (magic !== 'n+1') throw new Error('Only single-file NIfTI-1 volumes are supported.');
  const dims = [1, 2, 3].map((i) => h.getInt16(40 + 2 * i, le));
  const type = h.getInt16(70, le);
  if (type !== 2) throw new Error(`Unsupported NIfTI data type ${type}; expected uint8.`);
  if (h.getInt16(254, le) <= 0) throw new Error('The volume has no sform, so its position in MNI space is unknown.');
  const affine = [280, 296, 312].map((o) => [0, 4, 8, 12].map((i) => h.getFloat32(o + i, le)));
  const offset = h.getFloat32(108, le);
  const size = dims[0] * dims[1] * dims[2];
  if (buf.byteLength < offset + size) throw new Error('The volume is truncated.');
  return { dims, affine, data: new Uint8Array(buf, offset, size) };
}

export function assertTemplateGrid(v: Volume) {
  const ok = v.dims.every((d, a) => d === DIMS[a]) &&
    v.affine.every((row, r) => row.every((x, c) => Math.abs(x - (c === 3 ? ORIGIN[r] : r === c ? 1 : 0)) < 1e-4));
  if (!ok) throw new Error('The volume is not on the expected MNI152 1 mm grid.');
}

export async function loadVolume(url: string, onProgress?: (n: number) => void): Promise<Uint8Array> {
  const v = parseNifti(await gunzip(await loadBytes(url, onProgress)));
  assertTemplateGrid(v);
  return v.data;
}
