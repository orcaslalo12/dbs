import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { OrbitControls as OrbitImpl } from 'three-stdlib';
import brainUrl from '../assets/brain.glb?url';
import subcortexUrl from '../assets/subcortex.glb?url';
import { byId, pointFor } from '../lib/database';
import { loadBytes } from '../lib/nifti';
import { DIMS, MAX, MIN, ORIGIN, type Box } from '../lib/space';
import { STRUCTURES } from '../lib/structures';
import type { Side, Vec3 } from '../lib/types';
import { cameraDirection, useAtlas, visibleBox, visibleTargets, type ViewName } from '../store/atlas';
import { useImaging } from '../store/imaging';
import { COLORS } from '../components/theme';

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

/** Six inward planes that keep the tissue inside the box. Mutated in place so materials stay compiled. */
function useClipping(box: Box) {
  const planes = useMemo(() => [0, 1, 2].flatMap((a) => [1, -1].map((s) => {
    const n = new THREE.Vector3(); n.setComponent(a, s); return new THREE.Plane(n, 0);
  })), []);
  planes.forEach((p, i) => { const a = i >> 1; p.constant = i % 2 ? box.hi[a] + (box.hi[a] >= MAX[a] ? 5 : 0) : -box.lo[a] + (box.lo[a] <= MIN[a] ? 5 : 0); });
  return planes;
}

function Surface({ geometry, planes, opacity }: { geometry: THREE.BufferGeometry; planes: THREE.Plane[]; opacity: number }) {
  const solid = opacity >= 0.995;
  if (opacity <= 0.005) return null;
  return (
    <>
      {/* Depth first, so that a see-through surface never blends with its own folds. */}
      {!solid && <mesh geometry={geometry} renderOrder={4} raycast={() => null}><meshBasicMaterial transparent colorWrite={false} clippingPlanes={planes} /></mesh>}
      <mesh geometry={geometry} renderOrder={5} raycast={() => null}>
        <meshStandardMaterial key={String(solid)} color="#e6ded6" roughness={0.62} metalness={0} transparent={!solid} opacity={opacity} clippingPlanes={planes} side={solid ? THREE.DoubleSide : THREE.FrontSide} />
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
function CutFaces({ box, t1, brightness }: { box: Box; t1: Uint8Array; brightness: number }) {
  const texture = useMemo(() => {
    const t = new THREE.Data3DTexture(t1 as Uint8Array<ArrayBuffer>, ...DIMS);
    t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.unpackAlignment = 1;
    t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    return t;
  }, [t1]);
  useEffect(() => () => texture.dispose(), [texture]);
  const { goTo } = useAtlas.getState();
  const faces = [0, 1, 2].flatMap((a) => (['lo', 'hi'] as const).filter((e) => (e === 'lo' ? box.lo[a] > MIN[a] : box.hi[a] < MAX[a])).map((e) => ({ a, e })));
  return <>{faces.map(({ a, e }) => {
    const [u, v] = [0, 1, 2].filter((x) => x !== a);
    const pts = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].flatMap(([i, j]) => {
      const p = [0, 0, 0]; p[a] = box[e][a]; p[u] = i ? box.hi[u] : box.lo[u]; p[v] = j ? box.hi[v] : box.lo[v]; return p;
    });
    return (
      <mesh key={`${a}${e}${pts.join()}`} renderOrder={1} onClick={(ev: ThreeEvent<MouseEvent>) => { if (ev.delta < 4) { ev.stopPropagation(); goTo(ev.point.toArray().map(Math.round) as Vec3); } }}>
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
    const font = '600 40px "IBM Plex Sans", system-ui, sans-serif';
    x.font = font; c.width = Math.ceil(x.measureText(text).width) + 24; c.height = 60;
    x = c.getContext('2d')!; x.font = font; x.textBaseline = 'middle'; x.lineJoin = 'round';
    x.lineWidth = 10; x.strokeStyle = '#05080d'; x.strokeText(text, 12, 31); x.fillStyle = color; x.fillText(text, 12, 31);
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

const ringGeometry = new THREE.RingGeometry(3.1, 3.7, 48);
const ballGeometry = new THREE.SphereGeometry(1, 24, 16);

function Marker({ id, side, selected, label }: { id: string; side: Side; selected: boolean; label: boolean }) {
  const t = byId.get(id)!;
  const p = pointFor(t, side)?.point;
  const ring = useRef<THREE.Mesh>(null);
  const [hover, setHover] = useState(false);
  const select = useAtlas((s) => s.select);
  useFrame(({ camera }) => ring.current?.quaternion.copy(camera.quaternion));
  if (!p) return null;
  const color = selected ? COLORS.amber : COLORS[t.modality];
  const range = t.coordinates!.range;
  return (
    <group position={p}>
      <mesh geometry={ballGeometry} scale={selected ? 1.7 : 1.25} renderOrder={2}
        onClick={(e) => { if (e.delta < 4) { e.stopPropagation(); select(id, side); } }}
        onPointerOver={(e) => { e.stopPropagation(); setHover(true); }} onPointerOut={() => setHover(false)}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} roughness={0.4} />
      </mesh>
      {selected && <mesh ref={ring} geometry={ringGeometry} renderOrder={20} raycast={() => null}><meshBasicMaterial color={color} depthTest={false} transparent toneMapped={false} /></mesh>}
      {selected && range && (
        <lineSegments renderOrder={19}>
          <edgesGeometry args={[new THREE.BoxGeometry(range.x[1] - range.x[0], range.y[1] - range.y[0], range.z[1] - range.z[0])]} />
          <lineBasicMaterial color={color} depthTest={false} transparent />
        </lineSegments>
      )}
      {(selected || label || hover) && (
        <Label text={hover && !selected ? `${t.abbr}, ${t.condition}` : t.abbr} color={color} offset />
      )}
    </group>
  );
}

function CursorCross({ p }: { p: Vec3 }) {
  const pts = useMemo(() => new Float32Array([0, 1, 2].flatMap((a) => [-1, 1].flatMap((s) => { const q = [0, 0, 0]; q[a] = s * 7; return q; }))), []);
  return (
    <lineSegments position={p} renderOrder={18} raycast={() => null}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[pts, 3]} /></bufferGeometry>
      <lineBasicMaterial color={COLORS.teal} depthTest={false} transparent opacity={0.7} />
    </lineSegments>
  );
}

function Grid3D() {
  return (
    <group>
      <gridHelper args={[200, 10, '#4a6078', '#2a394a']} rotation-x={Math.PI / 2} position={[0, -20, -72]} />
      {([['R', 88, -17, 5], ['L', -88, -17, 5], ['A', 0, 88, 5], ['P', 0, -122, 5], ['S', 0, -17, 95], ['I', 0, -17, -84]] as const).map(([l, x, y, z]) => (
        <Label key={l} text={l} color="#c6d3e2" position={[x, y, z]} />
      ))}
    </group>
  );
}

const DIRECTIONS: Record<Exclude<ViewName, 'close'>, Vec3> = {
  home: [0.62, 0.66, 0.42], superior: [0, -0.001, 1], inferior: [0, -0.001, -1], anterior: [0, 1, 0], posterior: [0, -1, 0], left: [-1, 0, 0], right: [1, 0, 0],
};

function CameraRig() {
  const controls = useRef<OrbitImpl>(null);
  const { camera, invalidate, size } = useThree();
  const goal = useRef<{ target: THREE.Vector3; position: THREE.Vector3 } | null>(null);
  const request = useAtlas((s) => s.camera);
  const autoCentre = useAtlas((s) => s.autoCentre);
  const id = useAtlas((s) => s.selectedId);
  const side = useAtlas((s) => s.side);
  const point = pointFor(byId.get(id)!, side)?.point;
  const fit = 490 * Math.max(1, 1.05 / (size.width / size.height));

  const go = useCallback((target: THREE.Vector3, position: THREE.Vector3) => { goal.current = { target, position }; invalidate(); }, [invalidate]);
  const focus = () => (autoCentre && point ? new THREE.Vector3(...point) : CENTRE.clone());

  useEffect(() => {
    const c = controls.current!;
    const t = focus();
    if (request.view === 'close') {
      const dir = camera.position.clone().sub(c.target).normalize();
      go(t, t.clone().addScaledVector(dir, 130));
    } else go(t, t.clone().addScaledVector(new THREE.Vector3(...DIRECTIONS[request.view]).normalize(), fit));
  }, [request]); // eslint-disable-line

  useEffect(() => {
    const c = controls.current!;
    const now = goal.current ?? { target: c.target, position: camera.position };
    const t = focus();
    go(t, t.clone().add(now.position.clone().sub(now.target)));
  }, [id, side, autoCentre]); // eslint-disable-line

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
  const t1 = useImaging((x) => x.t1);
  const box = visibleBox(s);
  const planes = useClipping(box);
  const brain = [...meshes.brain.values()][0];
  const others = s.allMarkers ? visibleTargets(s).filter((t) => t.id !== s.selectedId) : [];
  const sides: Side[] = s.bothSides ? ['L', 'R'] : [s.side];
  return (
    <>
      <ambientLight intensity={0.55} /><HeadLight /><CameraRig />
      <Surface geometry={brain} planes={planes} opacity={s.opacity} />
      {t1 && <CutFaces box={box} t1={t1} brightness={s.brightness} />}
      {[...meshes.deep].map(([name, g]) => {
        const st = STRUCTURES.find((x) => name.startsWith(x.key))!;
        if (!s.structures.includes(st.key)) return null;
        if ((s.hemisphere === 'L' && name.endsWith('_R')) || (s.hemisphere === 'R' && name.endsWith('_L'))) return null;
        return <mesh key={name} geometry={g} renderOrder={3} raycast={() => null}><meshStandardMaterial color={st.color} transparent opacity={0.36} depthWrite={false} roughness={0.6} /></mesh>;
      })}
      {others.map((t) => sides.map((side) => <Marker key={t.id + side} id={t.id} side={side} selected={false} label={s.labels} />))}
      {sides.map((side) => <Marker key={`sel${s.selectedId}${side}`} id={s.selectedId} side={side} selected label />)}
      <CursorCross p={s.cursor} />
      {s.grid && <Grid3D />}
    </>
  );
}

const hasWebGL2 = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };

export default function BrainViewer() {
  const [meshes, setMeshes] = useState<Parameters<typeof Scene>[0]['meshes'] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [supported] = useState(hasWebGL2);
  const load = useCallback(() => {
    setError(null);
    Promise.all([loadGlb(brainUrl), loadGlb(subcortexUrl)]).then(([brain, deep]) => setMeshes({ brain, deep }), (e: Error) => setError(e.message));
  }, []);
  useEffect(() => { if (supported) load(); }, [supported, load]);
  if (!supported) return <div className="notice" role="alert"><p>The 3D view needs WebGL 2, which this browser or device does not offer. The MRI slices and the target library still work.</p></div>;
  if (error) return <div className="notice" role="alert"><p>The 3D surfaces could not be loaded. {error}</p><button className="btn" onClick={load}>Try again</button></div>;
  if (!meshes) return <div className="notice" role="status"><p>Preparing brain surfaces…</p></div>;
  return (
    <Canvas frameloop="demand" dpr={[1, 2]} camera={{ fov: 26, near: 5, far: 2500, up: [0, 0, 1], position: [315, 310, 215] }}
      gl={{ antialias: true, localClippingEnabled: true, toneMapping: THREE.NoToneMapping } as never} onCreated={({ gl }) => { gl.localClippingEnabled = true; }}
      aria-label="Interactive 3D brain. Drag to rotate, scroll to zoom, right-drag to pan.">
      <Suspense fallback={null}><Scene meshes={meshes} /></Suspense>
    </Canvas>
  );
}
