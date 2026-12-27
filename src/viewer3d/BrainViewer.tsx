import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { OrbitControls as OrbitImpl } from 'three-stdlib';
import brainUrl from '../assets/brain.glb?url';
import subcortexUrl from '../assets/subcortex.glb?url';
import { loadBytes } from '../lib/nifti';
import { useScene, type Range, type ScenePoint, type Spread } from '../lib/scene';
import { DIMS, ORIGIN, faceExtent, type Cuts } from '../lib/space';
import { STRUCTURES } from '../lib/structures';
import type { Vec3 } from '../lib/types';
import { useLang } from '../lib/useLang';
import { cameraDirection, useAtlas, type ViewName } from '../store/atlas';
import { useImaging } from '../store/imaging';
import { CURSOR, TECH_COLOR } from '../components/theme';

const CENTRE = new THREE.Vector3(0, -17, 5);

async function loadGlb(url: string) {
  const gltf = await new GLTFLoader().parseAsync(await loadBytes(url), '');
  const out = new Map<string, THREE.BufferGeometry>();
  gltf.scene.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      // Vertices are stored in MNI RAS millimetres. No transform is applied.
      o.geometry.computeVertexNormals();
      out.set(o.name, o.geometry);
    }
  });
  return out;
}

/** One plane per cut. With `clipIntersection` only the tissue on the open side of all of them disappears. */
function useClipping(cuts: Cuts, at: Vec3) {
  const key = cuts.on.join();
  const planes = useMemo(() => [0, 1, 2].filter((a) => cuts.on[a]).map((a) => ({ a, plane: new THREE.Plane(new THREE.Vector3(), 0) })), [key]); // eslint-disable-line
  for (const { a, plane } of planes) {
    plane.normal.set(0, 0, 0).setComponent(a, -cuts.side[a]);
    plane.constant = cuts.side[a] * at[a];
  }
  return useMemo(() => planes.map((p) => p.plane), [planes]);
}

function Surface({ geometry, planes, opacity }: { geometry: THREE.BufferGeometry; planes: THREE.Plane[]; opacity: number }) {
  const solid = opacity >= 0.995;
  if (opacity <= 0.005) return null;
  return (
    <>
      {/* Depth first, so that a see-through surface never blends with its own folds. */}
      {!solid && <mesh geometry={geometry} renderOrder={4} raycast={() => null}><meshBasicMaterial key={planes.length} transparent colorWrite={false} clippingPlanes={planes} clipIntersection /></mesh>}
      <mesh geometry={geometry} renderOrder={5} raycast={() => null}>
        <meshStandardMaterial key={`${solid}${planes.length}`} color="#dfe1ea" roughness={0.62} metalness={0} transparent={!solid} opacity={opacity} clippingPlanes={planes} clipIntersection side={solid ? THREE.DoubleSide : THREE.FrontSide} />
      </mesh>
    </>
  );
}

const faceVertex = /* glsl */ `
out vec3 vMm;
void main() { vMm = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const faceFragment = /* glsl */ `
precision highp float; precision highp sampler3D;
uniform sampler3D volume; uniform vec3 origin; uniform vec3 dims; uniform float brightness; uniform float shade;
in vec3 vMm; out vec4 outColor;
void main() {
  float v = texture(volume, (vMm - origin + 0.5) / dims).r * 255.0;
  if (v < 45.0) discard;
  outColor = vec4(vec3(clamp(((v - 55.0) * 1.32 + brightness) / 255.0, 0.0, 1.0) * shade), 1.0);
}`;

/** Cut faces painted with the same MRI voxels as the slice panes. */
function CutFaces({ cuts, at, t1, brightness }: { cuts: Cuts; at: Vec3; t1: Uint8Array; brightness: number }) {
  const texture = useMemo(() => {
    const t = new THREE.Data3DTexture(t1 as Uint8Array<ArrayBuffer>, ...DIMS);
    t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.unpackAlignment = 1;
    t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    return t;
  }, [t1]);
  useEffect(() => () => texture.dispose(), [texture]);
  const { goTo } = useAtlas.getState();
  return <>{[0, 1, 2].filter((a) => cuts.on[a]).map((a) => {
    const { lo, hi } = faceExtent(a, cuts, at);
    const [u, v] = [0, 1, 2].filter((x) => x !== a);
    const pts = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].flatMap(([i, j]) => {
      const p = [0, 0, 0]; p[a] = at[a]; p[u] = i ? hi[u] : lo[u]; p[v] = j ? hi[v] : lo[v]; return p;
    });
    return (
      <mesh key={`${a}${pts.join()}`} renderOrder={1} onClick={(ev: ThreeEvent<MouseEvent>) => { if (ev.delta < 4) { ev.stopPropagation(); goTo(ev.point.toArray().map(Math.round) as Vec3); } }}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[new Float32Array(pts), 3]} /></bufferGeometry>
        <shaderMaterial glslVersion={THREE.GLSL3} vertexShader={faceVertex} fragmentShader={faceFragment} side={THREE.DoubleSide}
          uniforms={{ volume: { value: texture }, origin: { value: new THREE.Vector3(...ORIGIN) }, dims: { value: new THREE.Vector3(...DIMS) }, brightness: { value: brightness }, shade: { value: [0.86, 0.93, 1][a] } }} />
      </mesh>
    );
  })}</>;
}

/** Text drawn as a sprite of constant screen size, always readable through tissue. */
function Label({ text, color, position, offset = false }: { text: string; color: string; position?: Vec3; offset?: boolean }) {
  const height = useThree((s) => s.size.height);
  const { map, aspect } = useMemo(() => {
    const c = document.createElement('canvas');
    let x = c.getContext('2d')!;
    const font = '600 40px "Schibsted Grotesk", system-ui, sans-serif';
    x.font = font; c.width = Math.ceil(x.measureText(text).width) + 24; c.height = 60;
    x = c.getContext('2d')!; x.font = font; x.textBaseline = 'middle'; x.lineJoin = 'round';
    x.lineWidth = 10; x.strokeStyle = '#05060c'; x.strokeText(text, 12, 31); x.fillStyle = color; x.fillText(text, 12, 31);
    const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace;
    return { map: m, aspect: c.width / c.height };
  }, [text, color]);
  useEffect(() => () => map.dispose(), [map]);
  const h = (21 / height) * 2 * Math.tan(THREE.MathUtils.degToRad(13));
  return (
    <sprite position={position} scale={[h * aspect, h, 1]} center={offset ? new THREE.Vector2(-0.12, -0.35) : new THREE.Vector2(0.5, 0.5)} renderOrder={30} raycast={() => null}>
      <spriteMaterial map={map} sizeAttenuation={false} depthTest={false} transparent />
    </sprite>
  );
}

const lensGeometry = new THREE.RingGeometry(3.0, 3.35, 56);
/** The shape says the technique without relying on colour: bead for DBS, diamond for ultrasound, cube for radiofrequency. */
const SHAPE = { DBS: new THREE.SphereGeometry(1, 24, 16), FUS: new THREE.OctahedronGeometry(1.35), RF: new THREE.BoxGeometry(1.6, 1.6, 1.6) };

function Marker({ p, label }: { p: ScenePoint; label: boolean }) {
  const lens = useRef<THREE.Group>(null);
  const [hover, setHover] = useState(false);
  const { invalidate } = useThree();
  useFrame(({ camera }) => lens.current?.quaternion.copy(camera.quaternion));
  const color = TECH_COLOR[p.tech];
  const size = (p.selected ? 1.5 : p.small ? 0.75 : 1.2) * (p.faint ? 0.75 : 1);
  return (
    <group position={p.point}>
      <mesh geometry={SHAPE[p.tech]} scale={size} renderOrder={2}
        onClick={(e) => { if (e.delta < 4 && p.pick) { e.stopPropagation(); p.pick(); } }}
        onPointerOver={(e) => { e.stopPropagation(); setHover(true); invalidate(); }} onPointerOut={() => { setHover(false); invalidate(); }}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.4} roughness={0.45} transparent={p.faint} opacity={p.faint ? 0.5 : 1} />
      </mesh>
      {p.selected && (
        <group ref={lens}>
          {[-1.1, 1.1].map((x) => <mesh key={x} geometry={lensGeometry} position={[x, 0, 0]} renderOrder={20} raycast={() => null}><meshBasicMaterial color={x < 0 ? color : CURSOR} depthTest={false} transparent toneMapped={false} /></mesh>)}
        </group>
      )}
      {(p.selected || label || hover) && <Label text={hover || p.selected ? [p.label, p.detail].filter(Boolean).join(', ') : p.label} color={p.selected ? CURSOR : color} offset />}
    </group>
  );
}

const ballGeometry = new THREE.SphereGeometry(1, 28, 18);
/** One standard deviation per axis around the mean. A description of the points, not an anatomical border. */
function SpreadShape({ s }: { s: Spread }) {
  return (
    <group position={s.mean} scale={s.sd.map((v) => Math.max(v, 0.2)) as Vec3}>
      <mesh geometry={ballGeometry} renderOrder={6} raycast={() => null}><meshBasicMaterial color={TECH_COLOR[s.tech]} transparent opacity={0.16} depthWrite={false} depthTest={false} /></mesh>
      <mesh geometry={ballGeometry} renderOrder={7} raycast={() => null}><meshBasicMaterial color={TECH_COLOR[s.tech]} wireframe transparent opacity={0.16} depthWrite={false} depthTest={false} /></mesh>
    </group>
  );
}

function RangeBox({ r }: { r: Range }) {
  const size = [0, 1, 2].map((a) => r.hi[a] - r.lo[a]) as Vec3;
  return (
    <lineSegments position={[0, 1, 2].map((a) => (r.hi[a] + r.lo[a]) / 2) as Vec3} renderOrder={19}>
      <edgesGeometry args={[new THREE.BoxGeometry(...size)]} /><lineBasicMaterial color={TECH_COLOR[r.tech]} depthTest={false} transparent />
    </lineSegments>
  );
}

/** The cursor leaves its centre open, so that it never hides the point under it. */
function CursorCross({ p }: { p: Vec3 }) {
  const pts = useMemo(() => new Float32Array([0, 1, 2].flatMap((a) => [-1, 1].flatMap((s) => [5, 10].flatMap((r) => { const q = [0, 0, 0]; q[a] = s * r; return q; })))), []);
  return (
    <lineSegments position={p} renderOrder={18} raycast={() => null}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[pts, 3]} /></bufferGeometry>
      <lineBasicMaterial color={CURSOR} depthTest={false} transparent opacity={0.75} />
    </lineSegments>
  );
}

function GuessMark({ p }: { p: Vec3 }) {
  return <mesh position={p} geometry={ballGeometry} scale={1.2} renderOrder={8} raycast={() => null}><meshBasicMaterial color={CURSOR} depthTest={false} transparent opacity={0.9} /></mesh>;
}

function Grid3D() {
  return (
    <group>
      <gridHelper args={[200, 10, '#4d5380', '#2a2f52']} rotation-x={Math.PI / 2} position={[0, -20, -72]} />
      {([['R', 88, -17, 5], ['L', -88, -17, 5], ['A', 0, 88, 5], ['P', 0, -122, 5], ['S', 0, -17, 95], ['I', 0, -17, -84]] as const).map(([l, x, y, z]) => (
        <Label key={l} text={l} color="#c9cee6" position={[x, y, z]} />
      ))}
    </group>
  );
}

const DIRECTIONS: Record<Exclude<ViewName, 'close'>, Vec3> = {
  home: [-0.7, 0.62, 0.45], superior: [0, -0.001, 1], inferior: [0, -0.001, -1], anterior: [0, 1, 0], posterior: [0, -1, 0], left: [-1, 0, 0], right: [1, 0, 0],
};

function CameraRig({ point }: { point: Vec3 | null }) {
  const controls = useRef<OrbitImpl>(null);
  const { camera, invalidate, size } = useThree();
  const goal = useRef<{ target: THREE.Vector3; position: THREE.Vector3 } | null>(null);
  const request = useAtlas((s) => s.camera);
  const autoCentre = useAtlas((s) => s.autoCentre);
  const key = point?.join();
  const fit = 490 * Math.max(1, 1.05 / (size.width / size.height));

  const go = useCallback((target: THREE.Vector3, position: THREE.Vector3) => { goal.current = { target, position }; invalidate(); }, [invalidate]);
  const focus = () => (autoCentre && point ? new THREE.Vector3(...point) : CENTRE.clone());

  useEffect(() => {
    const c = controls.current!;
    const t = focus();
    if (request.view === 'close') {
      const dir = camera.position.clone().sub(c.target).normalize();
      go(t, t.clone().addScaledVector(dir, 130));
    } else {
      const dir = new THREE.Vector3(...DIRECTIONS[request.view]);
      if (request.view === 'home' && point && point[0] > 0) dir.x *= -1;
      go(t, t.clone().addScaledVector(dir.normalize(), fit));
    }
  }, [request]); // eslint-disable-line

  useEffect(() => {
    const c = controls.current!;
    const now = goal.current ?? { target: c.target, position: camera.position };
    const t = focus();
    go(t, t.clone().add(now.position.clone().sub(now.target)));
  }, [key, autoCentre]); // eslint-disable-line

  useFrame(() => {
    const c = controls.current!;
    const g = goal.current;
    if (g) {
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const k = still ? 1 : 0.16;
      c.target.lerp(g.target, k); camera.position.lerp(g.position, k);
      if (camera.position.distanceTo(g.position) < 0.3) { camera.position.copy(g.position); c.target.copy(g.target); goal.current = null; }
      c.update(); invalidate();
    }
    const d = camera.position.clone().sub(c.target).normalize();
    cameraDirection[0] = d.x; cameraDirection[1] = d.y; cameraDirection[2] = d.z;
  });
  return <OrbitControls ref={controls} makeDefault enableDamping={false} minDistance={40} maxDistance={900} onStart={() => { goal.current = null; }} />;
}

function HeadLight() {
  const light = useRef<THREE.DirectionalLight>(null);
  useFrame(({ camera }) => light.current?.position.copy(camera.position).add(new THREE.Vector3(60, 0, 140)));
  return <directionalLight ref={light} intensity={2.1} />;
}

function Scene({ meshes }: { meshes: { brain: Map<string, THREE.BufferGeometry>; deep: Map<string, THREE.BufferGeometry> } }) {
  const s = useAtlas();
  const scene = useScene();
  const t1 = useImaging((x) => x.t1);
  const at = s.slices.map(Math.round) as Vec3;
  const planes = useClipping(s.cuts, at);
  const brain = [...meshes.brain.values()][0];
  return (
    <>
      <ambientLight intensity={0.55} /><HeadLight /><CameraRig point={scene.focus} />
      <Surface geometry={brain} planes={planes} opacity={s.opacity} />
      {t1 && <CutFaces cuts={s.cuts} at={at} t1={t1} brightness={s.brightness} />}
      {[...meshes.deep].map(([name, g]) => {
        const st = STRUCTURES.find((x) => name.startsWith(x.key))!;
        if (!s.structures.includes(st.key)) return null;
        return <mesh key={name} geometry={g} renderOrder={3} raycast={() => null}><meshStandardMaterial color={st.color} transparent opacity={0.36} depthWrite={false} roughness={0.6} /></mesh>;
      })}
      {scene.spreads.map((x) => <SpreadShape key={x.key} s={x} />)}
      {scene.ranges.map((r) => <RangeBox key={r.lo.join()} r={r} />)}
      {scene.points.map((p) => <Marker key={p.key} p={p} label={s.labels} />)}
      {scene.guess ? <GuessMark p={scene.guess} /> : <CursorCross p={s.cursor} />}
      {s.grid && <Grid3D />}
    </>
  );
}

const hasWebGL2 = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };

export default function BrainViewer() {
  const { t } = useLang();
  const [meshes, setMeshes] = useState<Parameters<typeof Scene>[0]['meshes'] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [supported] = useState(hasWebGL2);
  const load = useCallback(() => {
    setError(null);
    Promise.all([loadGlb(brainUrl), loadGlb(subcortexUrl)]).then(([brain, deep]) => setMeshes({ brain, deep }), (e: Error) => setError(e.message));
  }, []);
  useEffect(() => { if (supported) load(); }, [supported, load]);
  if (!supported) return <div className="notice" role="alert"><p>{t('La vista 3D necesita WebGL 2, que este navegador no ofrece. La resonancia y el resto del atlas siguen funcionando.', 'The 3D view needs WebGL 2, which this browser does not offer. The MRI and the rest of the atlas still work.')}</p></div>;
  if (error) return <div className="notice" role="alert"><p>{t('No se pudieron cargar las superficies 3D.', 'The 3D surfaces could not be loaded.')} {error}</p><button className="btn" onClick={load}>{t('Reintentar', 'Try again')}</button></div>;
  if (!meshes) return <div className="notice" role="status"><p>{t('Preparando el cerebro…', 'Preparing the brain…')}</p></div>;
  return (
    <Canvas frameloop="demand" dpr={[1, 2]} camera={{ fov: 26, near: 5, far: 2500, up: [0, 0, 1], position: [330, 290, 215] }}
      gl={{ antialias: true, localClippingEnabled: true, toneMapping: THREE.NoToneMapping } as never} onCreated={({ gl }) => { gl.localClippingEnabled = true; }}
      aria-label={t('Cerebro 3D interactivo. Arrastra para girar, rueda para acercar, botón derecho para mover.', 'Interactive 3D brain. Drag to rotate, scroll to zoom, right-drag to pan.')}>
      <Suspense fallback={null}><Scene meshes={meshes} /></Suspense>
    </Canvas>
  );
}
