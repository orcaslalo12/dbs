import { useEffect, useRef, useState } from 'react';
import { useScene } from '../lib/scene';
import { DIMS, MAX, MIN, ORIGIN, edgeLetters, horizontalSign, mm, type Plane } from '../lib/space';
import { STRUCTURES } from '../lib/structures';
import type { Vec3 } from '../lib/types';
import { useLang } from '../lib/useLang';
import { useAtlas } from '../store/atlas';
import { useImaging } from '../store/imaging';
import { BAY, CURSOR, TECH_COLOR } from '../components/theme';

const STRIDE = [1, DIMS[0], DIMS[0] * DIMS[1]];
const PALETTE = new Map(STRUCTURES.flatMap((s) => s.labels.map((l) => [l, [1, 3, 5].map((i) => parseInt(s.color.slice(i, i + 2), 16))] as const)));

/** Paints one slice at native 1 mm resolution. Row 0 of the image is the top (max v). */
function paint(buffer: HTMLCanvasElement, plane: Plane, slice: number, t1: Uint8Array, labels: Uint8Array | null, brightness: number) {
  const W = DIMS[plane.u], H = DIMS[plane.v];
  buffer.width = W; buffer.height = H;
  const ctx = buffer.getContext('2d')!;
  const img = ctx.createImageData(W, H);
  const base = (Math.round(slice) - ORIGIN[plane.n]) * STRIDE[plane.n];
  let o = 0;
  for (let y = H - 1; y >= 0; y--) for (let x = 0; x < W; x++) {
    const i = base + x * STRIDE[plane.u] + y * STRIDE[plane.v];
    const g = (t1[i] - 55) * 1.32 + brightness;
    const c = labels ? PALETTE.get(labels[i]) : undefined;
    for (let k = 0; k < 3; k++) img.data[o++] = c ? g * 0.62 + c[k] * 0.38 : g;
    img.data[o++] = t1[i] ? 255 : 0;
  }
  ctx.putImageData(img, 0, 0);
}

/** Points fade over this many millimetres from the slice, so near ones stay visible while scrolling. */
const FADE = 4;
interface Frame { cx: number; cy: number; s: number; h: number }

export function MriPane({ plane, expanded, onExpand }: { plane: Plane; expanded: boolean; onExpand: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const buffer = useRef<HTMLCanvasElement | null>(null);
  const frame = useRef<Frame | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const s = useAtlas();
  const scene = useScene();
  const { t } = useLang();
  const { t1, labels } = useImaging();
  const slice = Math.round(s.slices[plane.n]);

  useEffect(() => {
    const el = canvas.current!;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const a = useAtlas.getState();
      if (e.ctrlKey) a.set({ zoom: Math.min(8, Math.max(1, a.zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15))) });
      else a.setSlice(plane.n, Math.round(a.slices[plane.n]) - Math.sign(e.deltaY));
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => { ro.disconnect(); el.removeEventListener('wheel', wheel); };
  }, [plane]);

  useEffect(() => {
    if (!t1) return;
    buffer.current ??= document.createElement('canvas');
    paint(buffer.current, plane, slice, t1, s.overlay ? labels : null, s.brightness);
  }, [t1, labels, plane, slice, s.overlay, s.brightness]);

  useEffect(() => {
    const el = canvas.current!;
    const { w, h } = size;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    el.width = w * dpr; el.height = h * dpr;
    const ctx = el.getContext('2d')!;
    ctx.scale(dpr, dpr);
    if (!t1 || !buffer.current) return;
    const { u, v, n } = plane;
    const dir = horizontalSign(plane, s.radiological);
    const scale = Math.min((w - 34) / (DIMS[u] - 44), (h - 30) / (DIMS[v] - 44)) * s.zoom;
    const focus = s.zoom > 1.01 ? s.slices : ([0, -17, 5] as Vec3);
    const X = (p: Vec3) => w / 2 + dir * (p[u] - focus[u]) * scale;
    const Y = (p: Vec3) => h / 2 - (p[v] - focus[v]) * scale;
    frame.current = { cx: focus[u], cy: focus[v], s: scale, h: dir };

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(dir * scale, scale);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(buffer.current, MIN[u] - 0.5 - focus[u], focus[v] - MAX[v] - 0.5);
    ctx.restore();

    if (s.grid) {
      ctx.strokeStyle = 'rgba(160,170,220,.22)'; ctx.fillStyle = '#98a0c4'; ctx.lineWidth = 1; ctx.font = '10px "Schibsted Grotesk", sans-serif';
      ctx.beginPath();
      const at = (a: number, b: number) => { const p: Vec3 = [0, 0, 0]; p[u] = a; p[v] = b; return p; };
      for (let g = -120; g <= 100; g += 20) {
        if (g >= MIN[u] && g <= MAX[u]) { const x = X(at(g, 0)); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.fillText(mm(g), x + 2, h - 16); }
        if (g >= MIN[v] && g <= MAX[v]) { const y = Y(at(0, g)); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.fillText(mm(g), 16, y - 2); }
      }
      ctx.stroke();
    }

    // Cursor: marks on the frame of the pane and an open cross at the point.
    const cur = s.cursor, x = X(cur), y = Y(cur);
    ctx.strokeStyle = ctx.fillStyle = CURSOR; ctx.globalAlpha = Math.round(cur[n]) === slice ? 0.8 : 0.3; ctx.lineWidth = 1;
    ctx.beginPath();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(x + dx * 12, y + dy * 12); ctx.lineTo(x + dx * 24, y + dy * 24); }
    ctx.stroke();
    for (const [px, py, dx, dy] of [[x, 0, 5, 7], [x, h, 5, -7], [0, y, 7, 5], [w, y, -7, 5]]) {
      ctx.beginPath(); ctx.moveTo(px, py);
      if (py === 0 || py === h) { ctx.moveTo(px - dx, py); ctx.lineTo(px + dx, py); ctx.lineTo(px, py + dy); } else { ctx.moveTo(px, py - dy); ctx.lineTo(px, py + dy); ctx.lineTo(px + dx, py); }
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (const q of scene.spreads) {
      const k = (slice - q.mean[n]) / Math.max(q.sd[n], 0.3);
      if (Math.abs(k) >= 1) continue;
      const f = Math.sqrt(1 - k * k);
      ctx.beginPath(); ctx.ellipse(X(q.mean), Y(q.mean), q.sd[u] * f * scale, q.sd[v] * f * scale, 0, 0, 7);
      ctx.fillStyle = ctx.strokeStyle = TECH_COLOR[q.tech]; ctx.globalAlpha = 0.2; ctx.fill(); ctx.globalAlpha = 0.8; ctx.lineWidth = 1; ctx.stroke(); ctx.globalAlpha = 1;
    }
    for (const r of scene.ranges) {
      if (slice < r.lo[n] - 0.5 || slice > r.hi[n] + 0.5) continue;
      ctx.strokeStyle = TECH_COLOR[r.tech]; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]);
      ctx.strokeRect(Math.min(X(r.lo), X(r.hi)), Y(r.hi), Math.abs(X(r.lo) - X(r.hi)), Y(r.lo) - Y(r.hi)); ctx.setLineDash([]);
    }
    const shape = (px: number, py: number, r: number, tech: string) => {
      ctx.beginPath();
      if (tech === 'DBS') ctx.arc(px, py, r, 0, 7);
      else if (tech === 'FUS') { const d = r * 1.3; ctx.moveTo(px, py - d); ctx.lineTo(px + d, py); ctx.lineTo(px, py + d); ctx.lineTo(px - d, py); ctx.closePath(); } else ctx.rect(px - r, py - r, 2 * r, 2 * r);
    };
    for (const q of [...scene.points].sort((a, b) => Number(!!a.selected) - Number(!!b.selected))) {
      const off = Math.abs(Math.round(q.point[n]) - slice);
      if (off > FADE) continue;
      const px = X(q.point), py = Y(q.point), color = TECH_COLOR[q.tech], here = off === 0;
      const r = (q.selected ? 5 : q.small ? 3.2 : 4.2) * (1 - off * 0.09);
      ctx.globalAlpha = (1 - off / (FADE + 1)) * (q.faint ? 0.6 : 1);
      shape(px, py, r, q.tech); ctx.lineWidth = 3.5; ctx.strokeStyle = BAY; ctx.stroke();
      // Filled on its own slice, outlined on the neighbours.
      ctx.lineWidth = 1.6; ctx.strokeStyle = color; ctx.stroke(); if (here) { ctx.fillStyle = color; ctx.fill(); }
      if (q.selected) for (const [dx, c] of [[-3.5, color], [3.5, CURSOR]] as const) { ctx.beginPath(); ctx.arc(px + dx, py, 11, 0, 7); ctx.lineWidth = 1.6; ctx.strokeStyle = c; ctx.stroke(); }
      if (q.selected || (s.labels && here)) {
        ctx.font = '600 12px "Schibsted Grotesk", sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = BAY; const lx = px + (q.selected ? 18 : 8), ly = py - (q.selected ? 10 : 5);
        ctx.strokeText(q.label, lx, ly); ctx.fillStyle = q.selected ? CURSOR : color; ctx.fillText(q.label, lx, ly);
      }
      ctx.globalAlpha = 1;
    }
    if (scene.guess) {
      const gx = X(scene.guess), gy = Y(scene.guess);
      ctx.strokeStyle = CURSOR; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(gx - 6, gy - 6); ctx.lineTo(gx + 6, gy + 6); ctx.moveTo(gx + 6, gy - 6); ctx.lineTo(gx - 6, gy + 6); ctx.stroke();
      const a = scene.points[0];
      if (a) { ctx.setLineDash([3, 3]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(X(a.point), Y(a.point)); ctx.stroke(); ctx.setLineDash([]); }
    }

    const e = edgeLetters(plane, s.radiological);
    ctx.font = '600 13px "Schibsted Grotesk", sans-serif'; ctx.fillStyle = '#c9cee6'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(e.left, 14, h / 2); ctx.fillText(e.right, w - 14, h / 2); ctx.fillText(e.top, w / 2, 14); ctx.fillText(e.bottom, w / 2, h - 13);
  }, [size, t1, labels, plane, slice, s, scene]);

  const pick = (e: React.PointerEvent) => {
    const f = frame.current;
    if (!f) return;
    const r = canvas.current!.getBoundingClientRect();
    const p = [...s.slices] as Vec3;
    p[plane.u] = Math.round(f.cx + ((e.clientX - r.left - r.width / 2) / f.s) * f.h);
    p[plane.v] = Math.round(f.cy - (e.clientY - r.top - r.height / 2) / f.s);
    if (s.linked) s.goTo(p);
    else s.set({ cursor: p.map((x, a) => Math.min(MAX[a], Math.max(MIN[a], x))) as Vec3 });
  };
  const key = (e: React.KeyboardEvent) => {
    const dir = horizontalSign(plane, s.radiological);
    const move: Record<string, [number, number]> = { ArrowLeft: [plane.u, -dir], ArrowRight: [plane.u, dir], ArrowUp: [plane.v, 1], ArrowDown: [plane.v, -1], PageUp: [plane.n, 1], PageDown: [plane.n, -1] };
    const m = move[e.key];
    if (!m) return;
    e.preventDefault();
    if (m[0] === plane.n) return s.setSlice(plane.n, slice + m[1]);
    const p = s.cursor.map(Math.round) as Vec3;
    p[m[0]] += m[1];
    s.goTo(p);
  };

  const name = t(plane.label), axis = 'XYZ'[plane.n];
  return (
    <section className={`pane ${expanded ? 'pane-expanded' : ''}`} aria-label={`${name} MRI`}>
      <canvas ref={canvas} tabIndex={0} role="img" data-testid={`mri-${plane.id}`} className="flex-1 min-h-0 w-full cursor-crosshair touch-none"
        aria-label={t(`Corte ${name.toLowerCase()} en ${axis} ${slice} milímetros. Las flechas mueven el cursor; Re Pág y Av Pág cambian de corte.`, `${name} slice at ${axis} ${slice} millimetres. Arrow keys move the cursor, Page Up and Page Down change slice.`)}
        onKeyDown={key}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); pick(e); }}
        onPointerMove={(e) => { if (e.buttons & 1) pick(e); }} />
      <footer className="flex items-center gap-2 px-2.5 h-9 shrink-0">
        <h3 className="font-semibold text-[13px]">{name}</h3>
        <input type="range" className="flex-1" min={MIN[plane.n]} max={MAX[plane.n]} step={1} value={slice}
          aria-label={t(`Posición del corte ${name.toLowerCase()}`, `${name} slice position`)} onChange={(e) => s.setSlice(plane.n, +e.target.value)} />
        <output className="num text-[13px] w-[58px] text-right" data-testid={`slice-${plane.id}`}>{axis} {mm(slice)}</output>
        <button className="bay-btn" onClick={onExpand} aria-label={expanded ? t(`Cerrar vista grande ${name.toLowerCase()}`, `Close large ${name} view`) : t(`Ampliar ${name.toLowerCase()}`, `Enlarge ${name} view`)}>{expanded ? '✕' : '⤢'}</button>
      </footer>
    </section>
  );
}
