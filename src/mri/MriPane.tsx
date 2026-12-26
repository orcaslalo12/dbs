import { useEffect, useRef, useState } from 'react';
import { pointFor, byId } from '../lib/database';
import { DIMS, MAX, MIN, ORIGIN, edgeLetters, horizontalSign, mm, type Plane } from '../lib/space';
import { STRUCTURES } from '../lib/structures';
import type { Side, Vec3 } from '../lib/types';
import { useAtlas, visibleTargets } from '../store/atlas';
import { useImaging } from '../store/imaging';
import { COLORS } from '../components/theme';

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

interface Frame { cx: number; cy: number; s: number; h: number }

export function MriPane({ plane, expanded, onExpand }: { plane: Plane; expanded: boolean; onExpand: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const buffer = useRef<HTMLCanvasElement | null>(null);
  const frame = useRef<Frame | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const s = useAtlas();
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
      ctx.strokeStyle = 'rgba(150,175,205,.22)'; ctx.fillStyle = '#8fa3ba'; ctx.lineWidth = 1; ctx.font = '10px "IBM Plex Mono", monospace';
      ctx.beginPath();
      const at = (a: number, b: number) => { const p: Vec3 = [0, 0, 0]; p[u] = a; p[v] = b; return p; };
      for (let g = -120; g <= 100; g += 20) {
        if (g >= MIN[u] && g <= MAX[u]) { const x = X(at(g, 0)); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.fillText(mm(g), x + 2, h - 16); }
        if (g >= MIN[v] && g <= MAX[v]) { const y = Y(at(0, g)); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.fillText(mm(g), 16, y - 2); }
      }
      ctx.stroke();
    }

    const cur = s.cursor, x = X(cur), y = Y(cur);
    ctx.strokeStyle = COLORS.teal; ctx.globalAlpha = Math.round(cur[n]) === slice ? 0.75 : 0.3; ctx.lineWidth = 1;
    ctx.beginPath();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(x + dx * 11, y + dy * 11); ctx.lineTo(x + dx * 3000, y + dy * 3000); }
    ctx.stroke(); ctx.globalAlpha = 1;

    const ring = (p: Vec3, color: string, r: number, label?: string) => {
      if (Math.round(p[n]) !== slice) return;
      const px = X(p), py = Y(p);
      ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.lineWidth = 4; ctx.strokeStyle = '#070b12'; ctx.stroke();
      ctx.lineWidth = 2; ctx.strokeStyle = color; ctx.stroke();
      if (label) {
        ctx.font = '600 12px "IBM Plex Sans", sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = '#070b12';
        ctx.strokeText(label, px + r + 4, py - r); ctx.fillStyle = color; ctx.fillText(label, px + r + 4, py - r);
      }
    };
    const sides: Side[] = s.bothSides ? ['L', 'R'] : [s.side];
    const drawTarget = (id: string, selected: boolean) => {
      const t = byId.get(id)!;
      for (const side of sides) {
        const p = pointFor(t, side)?.point;
        if (!p) continue;
        const color = selected ? COLORS.amber : COLORS[t.modality];
        const range = t.coordinates!.range;
        if (selected && range) {
          const lim = [side === 'L' ? [-range.x[1], -range.x[0]] : range.x, range.y, range.z];
          if (slice >= lim[n][0] - 0.5 && slice <= lim[n][1] + 0.5) {
            const a: Vec3 = [lim[0][0], lim[1][0], lim[2][0]], b: Vec3 = [lim[0][1], lim[1][1], lim[2][1]];
            ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]);
            ctx.strokeRect(Math.min(X(a), X(b)), Y(b), Math.abs(X(a) - X(b)), Y(a) - Y(b)); ctx.setLineDash([]);
          }
        }
        ring(p, color, selected ? 8 : 5, selected || s.labels ? t.abbr : undefined);
      }
    };
    if (s.allMarkers) for (const t of visibleTargets(s)) if (t.id !== s.selectedId) drawTarget(t.id, false);
    drawTarget(s.selectedId, true);

    const e = edgeLetters(plane, s.radiological);
    ctx.font = '600 13px "IBM Plex Sans", sans-serif'; ctx.fillStyle = '#c6d3e2'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(e.left, 9, h / 2); ctx.fillText(e.right, w - 9, h / 2); ctx.fillText(e.top, w / 2, 9); ctx.fillText(e.bottom, w / 2, h - 8);
  }, [size, t1, labels, plane, slice, s]);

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

  return (
    <section className={`pane ${expanded ? 'pane-expanded' : ''}`} aria-label={`${plane.label} MRI`}>
      <header className="flex items-center justify-between px-2 h-8 shrink-0">
        <h3 className="font-semibold text-[13px]">{plane.label}</h3>
        <output className="num text-teal text-[13px]" data-testid={`slice-${plane.id}`}>{'XYZ'[plane.n]} {mm(slice)} mm</output>
        <button className="icon-btn" onClick={onExpand} aria-label={expanded ? `Close large ${plane.label} view` : `Enlarge ${plane.label} view`}>{expanded ? '✕' : '⤢'}</button>
      </header>
      <canvas ref={canvas} tabIndex={0} role="img" data-testid={`mri-${plane.id}`} className="flex-1 min-h-0 w-full cursor-crosshair touch-none"
        aria-label={`${plane.label} slice at ${'XYZ'[plane.n]} ${slice} millimetres. Arrow keys move the cursor, Page Up and Page Down change slice.`}
        onKeyDown={key}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); pick(e); }}
        onPointerMove={(e) => { if (e.buttons & 1) pick(e); }} />
      <input type="range" className="mx-2 my-1 shrink-0" min={MIN[plane.n]} max={MAX[plane.n]} step={1} value={slice}
        aria-label={`${plane.label} slice position`} onChange={(e) => s.setSlice(plane.n, +e.target.value)} />
    </section>
  );
}
