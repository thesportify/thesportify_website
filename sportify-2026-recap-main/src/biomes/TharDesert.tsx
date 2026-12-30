import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { StationConfig } from '../types/journey';
import { useJourneyStore, type QualityTier } from '../state/useJourneyStore';
import { useDirector } from '../engine/Director';
import { createCurve } from '../engine/SplineRail';
import { VandeBharatTrain } from '../engine/VandeBharatTrain';

export const THAR_STATION: StationConfig = {
  id: 4,
  month: 'APR',
  biome: 'thar_desert',
  title: 'Golden hour crossing',
  location: 'Thar Desert Viaduct, Jaisalmer, Rajasthan',
  durationSec: 22,
  slowMoAt: 0.48,
  highlight: 'Summer league qualifiers & trials',
  audioStem: 'apr-thar',
  cameraFov: [38, 42],
  trainPoints: [[-220, 0, 10], [-115, 0, -4], [0, 0, 0], [115, 0, 10], [220, 0, 4]],
  cameraPoints: [[-180, 6, 48], [-90, 4.5, 42], [0, 7, 46], [95, 11, 52], [185, 14, 48]],
  prompts: [
    { id: 'apr-sports', key: 'sportsCount', question: 'How many sports did you play in 2026?', input: 'number', min: 0, max: 25 },
  ],
};
const DEFAULT_STATIONS: readonly StationConfig[] = [THAR_STATION];

const SUN = new THREE.Vector3(-0.32, 0.16, -0.93).normalize();
const HAZE = new THREE.Color('#e3a264');
const DENSITY: Record<QualityTier, { dust: number; grid: number; shadow: number }> = {
  high: { dust: 2400, grid: 200, shadow: 2048 },
  medium: { dust: 1200, grid: 140, shadow: 1024 },
  low: { dust: 450, grid: 90, shadow: 0 },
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
const share = (uniforms: THREE.ShaderMaterial['uniforms']) => (m: THREE.ShaderMaterial | null) => {
  if (m && !m.userData.shared) {
    m.uniforms = uniforms;
    m.userData.shared = true;
  }
};
function useDilatedTime(uniform: { value: number }) {
  useFrame((_, delta) => {
    uniform.value += Math.min(delta, 0.05) * useJourneyStore.getState().timeScale.current;
  });
}

function duneHeight(x: number, z: number): number {
  const ridge = Math.abs(Math.sin(x * 0.022 + z * 0.03 + noise(x * 0.015, z * 0.015) * 2.2));
  const swell = Math.sin(z * 0.018 + x * 0.008) * 6.5;
  const ripples = Math.sin((x * 0.16 + z * 0.11)) * 0.45;
  const clearance = smoothstep(Math.abs(z), 8, 28);
  const base = -14 + (ridge * 15 + swell + ripples) * (0.28 + 0.72 * clearance);
  const backMesa = smoothstep(-z, 130, 220) * (18 + noise(x * 0.012, z * 0.012) * 34);
  return base + backMesa;
}

function Dunes({ grid }: { grid: number }) {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(920, 680, grid, Math.round(grid * 0.75)).rotateX(-Math.PI / 2);
    g.translate(0, 0, -60);
    const p = g.getAttribute('position');
    const colours: number[] = [];
    const c = new THREE.Color();
    const trough = new THREE.Color('#8a4b2a');
    const sand = new THREE.Color('#d99043');
    const crest = new THREE.Color('#f4c47a');
    const mesa = new THREE.Color('#703824');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const y = duneHeight(x, z);
      p.setY(i, y);
      c.copy(trough).lerp(sand, smoothstep(y, -15, -2));
      c.lerp(crest, smoothstep(y, -1, 10));
      c.lerp(mesa, smoothstep(-z, 145, 220) * smoothstep(y, 12, 26));
      colours.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    g.computeVertexNormals();
    return g;
  }, [grid]);
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.93} metalness={0.04} />
    </mesh>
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

function SandstoneViaduct({ track }: { track: THREE.CatmullRomCurve3 }) {
  const { stone, trim, piers, ballast, timber, masts, rails } = useMemo(() => {
    const stone: Beam[] = [], trim: Beam[] = [], piers: Beam[] = [], ballast: Beam[] = [], timber: Beam[] = [], masts: Beam[] = [];
    const length = track.getLength();
    const at = (d: number, offset: number, y: number) => {
      const u = clamp(d / length, 0, 1);
      const t = track.getTangentAt(u);
      return track.getPointAt(u).add(v(-t.z * offset, y, t.x * offset));
    };
    for (let d = 0; d < length; d += 3.5) {
      ballast.push([at(d, 0, -0.75), at(d + 3.7, 0, -0.75), 7.2, 0.6]);
      stone.push([at(d, 0, -1.9), at(d + 3.7, 0, -1.9), 6.4, 2.0]);
      for (const s of [-3.35, 3.35]) {
        stone.push([at(d, s, 0.0), at(d + 3.5, s, 0.0), 0.5, 0.85]);
        trim.push([at(d, s, 0.52), at(d + 3.5, s, 0.52), 0.68, 0.2]);
      }
    }
    for (let d = 8; d < length; d += 18) {
      piers.push([at(d, 0, -24), at(d, 0, -2.5), 3.2, 5.4]);
      for (const s of [-3.35, 3.35]) {
        // Subtle Jaisalmer-inspired sandstone finials
        trim.push([at(d, s, 0.5), at(d, s, 1.55), 0.72, 0.72]);
      }
    }
    for (let d = 0; d < length; d += 0.9) timber.push([at(d, -1.3, -0.33), at(d, 1.3, -0.33), 0.28, 0.18]);
    for (let d = 5; d < length; d += 18) {
      masts.push([at(d, -3.1, -0.5), at(d, -3.1, 6.8), 0.24, 0.24]);
      masts.push([at(d, -3.1, 6.3), at(d, 0.3, 6.3), 0.1, 0.1]);
    }
    const rails = ([[-0.83, -0.12, 0.11], [0.83, -0.12, 0.11], [0, 5.6, 0.032]] as const).map(
      ([offset, y, radius]) =>
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(Array.from({ length: 160 }, (_, i) => at((i / 159) * length, offset, y))),
          480, radius, 6,
        ),
    );
    return { stone, trim, piers, ballast, timber, masts, rails };
  }, [track]);

  return (
    <group>
      <Beams list={stone} color="#c48a58" />
      <Beams list={trim} color="#e8be8c" />
      <Beams list={piers} color="#a46c42" />
      <Beams list={ballast} color="#584334" />
      <Beams list={timber} color="#3a281d" />
      <Beams list={masts} color="#6b5c52" metalness={0.6} />
      {rails.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color="#f5cfa0" metalness={0.92} roughness={0.18} />
        </mesh>
      ))}
    </group>
  );
}

function DustMotes({ count }: { count: number }) {
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  useDilatedTime(uniforms.uTime);
  const geometry = useMemo(() => {
    const data = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) data.set([rand(i, 1), rand(i, 2), rand(i, 3)], i * 3);
    return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(data, 3));
  }, [count]);
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={share(uniforms)}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        vertexShader={/* glsl */ `
          uniform float uTime; varying float vAlpha;
          void main(){
            vec3 box = vec3(90., 28., 80.);
            vec3 vel = vec3(-5. - position.x * 3., sin(uTime * .6 + position.y * 8.) * .8 + .3, 1.5);
            vec3 p = mod(position * box + vel * uTime - cameraPosition, box) - box * .5 + cameraPosition;
            vec4 mv = viewMatrix * vec4(p, 1.);
            vAlpha = smoothstep(2., 8., -mv.z) * (1. - smoothstep(24., 42., -mv.z)) * .5;
            gl_PointSize = clamp((55. + position.z * 50.) / -mv.z, 1., 6.);
            gl_Position = projectionMatrix * mv;
          }`}
        fragmentShader={/* glsl */ `
          varying float vAlpha;
          void main(){
            gl_FragColor = vec4(1., .76, .42, smoothstep(.5, .04, length(gl_PointCoord - .5)) * vAlpha);
          }`}
      />
    </points>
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
            float h = max(d.y, 0.);
            float s = max(dot(d, uSun), 0.);
            vec3 col = mix(uHaze, vec3(.86, .42, .2), smoothstep(0., .16, h));
            col = mix(col, vec3(.14, .2, .48), smoothstep(.14, .65, h));
            col += vec3(1., .55, .2) * pow(s, 6.) * .8 + vec3(1., .9, .65) * pow(s, 360.) * 5.5;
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
      <sphereGeometry args={[800, 32, 16]} />
    </mesh>
  );
}

function DirectorRig({ stations, train }: { stations: readonly StationConfig[]; train: RefObject<THREE.Group | null> }) {
  useDirector(stations, train);
  return null;
}

export function TharDesert({ stations = DEFAULT_STATIONS }: { stations?: readonly StationConfig[] }) {
  const tier = useJourneyStore((s) => s.qualityTier);
  const { dust, grid, shadow } = DENSITY[tier];
  const train = useRef<THREE.Group>(null);
  const track = useMemo(() => createCurve(THAR_STATION.trainPoints), []);

  return (
    <>
      <DirectorRig stations={stations} train={train} />
      <fogExp2 attach="fog" args={[HAZE, 0.0026]} />
      <Sky />
      <hemisphereLight args={['#ffd294', '#5c2f18', 1.1]} />
      <directionalLight
        key={tier}
        position={SUN.clone().multiplyScalar(220)}
        color="#ffb562"
        intensity={3.4}
        castShadow={shadow > 0}
        shadow-mapSize={[shadow || 512, shadow || 512]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.6}
      >
        <orthographicCamera attach="shadow-camera" args={[-160, 160, 90, -90, 20, 480]} />
      </directionalLight>
      <Dunes grid={grid} />
      <SandstoneViaduct track={track} />
      <DustMotes key={dust} count={dust} />
      <VandeBharatTrain ref={train} curve={track} />
    </>
  );
}
