import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { StationConfig } from '../types/journey';
import { useJourneyStore, type QualityTier } from '../state/useJourneyStore';
import { useDirector } from '../engine/Director';
import { createCurve } from '../engine/SplineRail';
import { VandeBharatTrain } from '../engine/VandeBharatTrain';

export const ARAKU_STATION: StationConfig = {
  id: 9,
  month: 'SEP',
  biome: 'araku_valley',
  title: 'Into the canyon stone',
  location: 'Araku Valley & Borra Caves, Andhra Pradesh',
  durationSec: 22,
  slowMoAt: 0.46,
  highlight: "Freshers' welcome & rising talent",
  audioStem: 'sep-araku',
  cameraFov: [46, 52],
  trainPoints: [[-205, 0, 24], [-125, 0, 10], [-45, 0, 0], [35, 0, -4], [115, 0, 0], [205, 0, 0]],
  cameraPoints: [[-150, 38, 60], [-82, 18, 34], [-14, 6, 22], [52, 4.2, 18], [98, 5, 22], [148, 12, 34]],
  prompts: [
    { id: 'sep-exp', key: 'experience', question: 'Sum up your Sportify year in one line', input: 'text', placeholder: 'Unforgettable finals night…' },
  ],
};
const DEFAULT_STATIONS: readonly StationConfig[] = [ARAKU_STATION];

const PORTAL_X = 112;
const SPRING = 3.2;
const SUN = new THREE.Vector3(-0.35, 0.72, 0.6).normalize();
const HAZE = new THREE.Color('#9ec4ad');
const DENSITY: Record<QualityTier, { shrubs: number; grid: number; shadow: number }> = {
  high: { shrubs: 2400, grid: 180, shadow: 2048 },
  medium: { shrubs: 1200, grid: 130, shadow: 1024 },
  low: { shrubs: 500, grid: 90, shadow: 0 },
};
const { clamp, smoothstep, lerp } = THREE.MathUtils;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const rand = (i: number, k: number): number => {
  const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
function noise(x: number, z: number): number {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = smoothstep(x - ix, 0, 1), fz = smoothstep(z - iz, 0, 1);
  return lerp(lerp(rand(ix, iz), rand(ix + 1, iz), fx), lerp(rand(ix, iz + 1), rand(ix + 1, iz + 1), fx), fz);
}

function trackZAt(samples: THREE.Vector3[], x: number): number {
  const idx = samples.findIndex((p) => p.x >= x);
  if (idx <= 0) return idx === 0 ? samples[0].z : samples[samples.length - 1].z;
  const a = samples[idx - 1], b = samples[idx];
  return lerp(a.z, b.z, (x - a.x) / Math.max(b.x - a.x, 1e-4));
}

function horseshoe(radius: number, foot = -0.8): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-radius, foot);
  s.lineTo(radius, foot);
  s.lineTo(radius, SPRING);
  s.absarc(0, SPRING, radius, 0, Math.PI, false);
  s.closePath();
  return s;
}

function Canyon({ samples, grid }: { samples: THREE.Vector3[]; grid: number }) {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(760, 480, grid, Math.round(grid * 0.65)).rotateX(-Math.PI / 2);
    const p = g.getAttribute('position');
    const colours: number[] = [];
    const c = new THREE.Color();
    const slate = new THREE.Color('#4a3c35');
    const ochre = new THREE.Color('#9c5f3b');
    const green = new THREE.Color('#225230');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const rel = z - trackZAt(samples, x);
      const n = noise(x * 0.032, z * 0.032) * 0.7 + noise(x * 0.09, z * 0.09) * 0.3;
      const wallBack = smoothstep(-rel, 10, 56) * (62 + n * 48);
      // Camera sits on +Z side, keep it lower until past the tunnel mouth.
      const wallFront = smoothstep(rel, 38, 120) * (36 + n * 40) * (1 - smoothstep(x, -160, 90) * 0.3);
      const portalBlock = smoothstep(x, PORTAL_X - 4, PORTAL_X + 24) * smoothstep(Math.abs(rel), 6.2, 16) * 44;
      const y = -3.2 + wallBack + wallFront + portalBlock + (n - 0.5) * 4 * smoothstep(Math.abs(rel), 7, 18);
      p.setY(i, y);
      c.copy(slate).lerp(ochre, smoothstep(noise(y * 0.16, x * 0.02), 0.35, 0.75));
      c.lerp(green, smoothstep(noise(x * 0.055, z * 0.055), 0.42, 0.72) * smoothstep(y, 12, 40));
      colours.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    g.computeVertexNormals();
    return g;
  }, [samples, grid]);
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial vertexColors flatShading roughness={0.9} />
    </mesh>
  );
}

function Shrubs({ samples, count }: { samples: THREE.Vector3[]; count: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const o = new THREE.Object3D();
    const colour = new THREE.Color();
    let n = 0;
    for (let i = 0; n < count && i < count * 3; i++) {
      const x = (rand(i, 1) - 0.5) * 480;
      const rel = (rand(i, 2) - 0.72) * 140;
      const z = trackZAt(samples, x) + rel;
      if (Math.abs(rel) < 11) continue;
      const nv = noise(x * 0.032, z * 0.032) * 0.7 + noise(x * 0.09, z * 0.09) * 0.3;
      const wallBack = smoothstep(-rel, 10, 56) * (62 + nv * 48);
      const wallFront = smoothstep(rel, 38, 120) * (36 + nv * 40);
      const y = -3.0 + wallBack + wallFront;
      const s = 1.0 + rand(i, 3) * 2.2;
      o.position.set(x, y + s * 0.3, z);
      o.scale.set(s * 1.1, s * 0.75, s);
      o.rotation.y = rand(i, 4) * 6;
      o.updateMatrix();
      m.setMatrixAt(n, o.matrix);
      m.setColorAt(n, colour.setHSL(0.28 + rand(i, 5) * 0.1, 0.5, 0.13 + rand(i, 6) * 0.12));
      n++;
    }
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [samples, count]);
  return (
    <instancedMesh key={count} ref={mesh} args={[undefined, undefined, count]} receiveShadow>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial flatShading roughness={0.94} />
    </instancedMesh>
  );
}

function StonePortal() {
  const { ring, lining, cap } = useMemo(() => {
    const outer = horseshoe(7.2);
    outer.holes.push(horseshoe(4.8, -0.6));
    return {
      ring: new THREE.ExtrudeGeometry(outer, { depth: 5.5, bevelSize: 0.25, bevelThickness: 0.25, curveSegments: 28 }).rotateY(Math.PI / 2),
      lining: new THREE.ExtrudeGeometry(horseshoe(4.82), { depth: 150, bevelEnabled: false, curveSegments: 28 }).rotateY(Math.PI / 2),
      cap: new THREE.BoxGeometry(8, 52, 48),
    };
  }, []);
  useLayoutEffect(() => () => { ring.dispose(); lining.dispose(); cap.dispose(); }, [ring, lining, cap]);
  return (
    <group>
      <mesh geometry={ring} position={[PORTAL_X, 0, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#8d684f" roughness={0.86} />
      </mesh>
      <mesh geometry={lining} position={[PORTAL_X + 2, 0, 0]}>
        <meshBasicMaterial color="#020305" side={THREE.BackSide} fog={false} />
      </mesh>
      {/* Stone headwall framing the cave entrance */}
      <mesh position={[PORTAL_X + 2.8, 12.2, 0]} castShadow>
        <boxGeometry args={[5.5, 2.2, 18]} />
        <meshStandardMaterial color="#75533e" roughness={0.9} />
      </mesh>
      {[-8.8, 8.8].map((z) => (
        <mesh key={z} position={[PORTAL_X + 2.8, 4.8, z]} castShadow>
          <boxGeometry args={[5.5, 13.5, 3.8]} />
          <meshStandardMaterial color="#684835" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

type Beam = readonly [THREE.Vector3, THREE.Vector3, number, number];
function Beams({ list, color, metalness = 0 }: { list: readonly Beam[]; color: string; metalness?: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const o = new THREE.Object3D();
    list.forEach(([a, b, w, h], i) => {
      const dir = b.clone().sub(a);
      o.position.copy(a).addScaledVector(dir, 0.5);
      o.scale.set(w, h, dir.length());
      o.quaternion.setFromUnitVectors(v(0, 0, 1), dir.normalize());
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [list]);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, list.length]} castShadow receiveShadow>
      <boxGeometry />
      <meshStandardMaterial color={color} metalness={metalness} roughness={0.78} />
    </instancedMesh>
  );
}

function CanyonLine({ track }: { track: THREE.CatmullRomCurve3 }) {
  const { ballast, walls, timber, masts, rails } = useMemo(() => {
    const ballast: Beam[] = [], walls: Beam[] = [], timber: Beam[] = [], masts: Beam[] = [];
    const length = track.getLength();
    const at = (d: number, offset: number, y: number) => {
      const u = clamp(d / length, 0, 1);
      const t = track.getTangentAt(u);
      return track.getPointAt(u).add(v(-t.z * offset, y, t.x * offset));
    };
    for (let d = 0; d < length; d += 3) {
      ballast.push([at(d, 0, -0.75), at(d + 3.2, 0, -0.75), 7.6, 0.7]);
      walls.push([at(d, 0, -2.0), at(d + 3.2, 0, -2.0), 6.2, 2.0]);
    }
    for (let d = 0; d < length; d += 0.9) timber.push([at(d, -1.3, -0.33), at(d, 1.3, -0.33), 0.28, 0.18]);
    for (let d = 6; d < length; d += 18) {
      if (at(d, 0, 0).x > PORTAL_X - 4) continue;
      masts.push([at(d, -3.1, -0.5), at(d, -3.1, 6.8), 0.25, 0.25]);
      masts.push([at(d, -3.1, 6.3), at(d, 0.3, 6.3), 0.11, 0.11]);
    }
    const rails = ([[-0.83, -0.12, 0.11], [0.83, -0.12, 0.11], [0, 5.6, 0.032]] as const).map(
      ([offset, y, radius]) =>
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(Array.from({ length: 160 }, (_, i) => at((i / 159) * length, offset, y))),
          480, radius, 6,
        ),
    );
    return { ballast, walls, timber, masts, rails };
  }, [track]);

  return (
    <group>
      <Beams list={ballast} color="#4e4035" />
      <Beams list={walls} color="#765e4d" />
      <Beams list={timber} color="#2c2119" />
      <Beams list={masts} color="#6d6e66" metalness={0.65} />
      {rails.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color="#d9d2c5" metalness={0.92} roughness={0.2} />
        </mesh>
      ))}
    </group>
  );
}

function Sky() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: { uSun: { value: SUN }, uHaze: { value: HAZE } },
        vertexShader: `varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uSun, uHaze; varying vec3 vDir;
          void main(){
            vec3 d = normalize(vDir);
            float s = max(dot(d, uSun), 0.);
            vec3 col = mix(uHaze, vec3(.14, .34, .56), pow(max(d.y, 0.), .52));
            col += vec3(1., .84, .58) * pow(s, 8.) * .5 + vec3(1., .95, .82) * pow(s, 500.) * 3.5;
            gl_FragColor = vec4(col, 1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    [],
  );
  useLayoutEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const bake = new THREE.Scene();
    const sphere = new THREE.SphereGeometry(50, 32, 16);
    bake.add(new THREE.Mesh(sphere, material));
    const target = pmrem.fromScene(bake);
    const previous = scene.environment;
    scene.environment = target.texture;
    return () => {
      scene.environment = previous;
      target.dispose();
      pmrem.dispose();
      sphere.dispose();
    };
  }, [gl, scene, material]);
  return (
    <mesh material={material} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[760, 32, 16]} />
    </mesh>
  );
}

function DirectorRig({ stations, train }: { stations: readonly StationConfig[]; train: RefObject<THREE.Group | null> }) {
  useDirector(stations, train);
  return null;
}

export function ArakuValley({ stations = DEFAULT_STATIONS }: { stations?: readonly StationConfig[] }) {
  const tier = useJourneyStore((s) => s.qualityTier);
  const { shrubs, grid, shadow } = DENSITY[tier];
  const train = useRef<THREE.Group>(null);
  const track = useMemo(() => createCurve(ARAKU_STATION.trainPoints), []);
  const samples = useMemo(() => track.getSpacedPoints(320), [track]);

  return (
    <>
      <DirectorRig stations={stations} train={train} />
      <fogExp2 attach="fog" args={[HAZE, 0.0031]} />
      <Sky />
      <hemisphereLight args={['#d8f0dd', '#3c2e1f', 1.05]} />
      <directionalLight
        key={tier}
        position={SUN.clone().multiplyScalar(220)}
        color="#ffe2b3"
        intensity={2.7}
        castShadow={shadow > 0}
        shadow-mapSize={[shadow || 512, shadow || 512]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.6}
      >
        <orthographicCamera attach="shadow-camera" args={[-150, 150, 90, -90, 20, 440]} />
      </directionalLight>
      <Canyon samples={samples} grid={grid} />
      <Shrubs samples={samples} count={shrubs} />
      <StonePortal />
      <CanyonLine track={track} />
      <VandeBharatTrain ref={train} curve={track} />
    </>
  );
}
