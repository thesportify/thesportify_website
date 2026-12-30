import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { StationConfig } from '../types/journey';
import { useJourneyStore, type QualityTier } from '../state/useJourneyStore';
import { useDirector } from '../engine/Director';
import { createCurve } from '../engine/SplineRail';
import { VandeBharatTrain } from '../engine/VandeBharatTrain';

export const WESTERN_GHATS_STATION: StationConfig = {
  id: 7,
  month: 'JUL',
  biome: 'western_ghats',
  title: 'Hairpins in the mist',
  location: 'Neral–Matheran Cliffs, Western Ghats',
  durationSec: 22,
  slowMoAt: 0.48,
  highlight: 'Team camps, strategy & workshops',
  audioStem: 'jul-ghats',
  cameraFov: [48, 52],
  trainPoints: [[-190, 0, -18], [-115, 0, 24], [-35, 0, 10], [45, 0, -24], [125, 0, 10], [195, 0, 26]],
  cameraPoints: [[-145, 4, 54], [-72, -4, 62], [6, 5, 44], [82, 14, 48], [156, 22, 60]],
  prompts: [
    { id: 'jul-goals', key: 'goalsPct', question: 'What % of your 2026 goals did you hit?', input: 'range', min: 0, max: 100 },
  ],
};
const DEFAULT_STATIONS: readonly StationConfig[] = [WESTERN_GHATS_STATION];

const HAZE = new THREE.Color('#86a39a');
const DENSITY: Record<QualityTier, { trees: number; rain: number; mist: number; grid: number; shadow: number }> = {
  high: { trees: 4200, rain: 4200, mist: 16, grid: 180, shadow: 2048 },
  medium: { trees: 2200, rain: 2000, mist: 9, grid: 130, shadow: 1024 },
  low: { trees: 900, rain: 800, mist: 5, grid: 85, shadow: 0 },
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

function trackZAt(samples: THREE.Vector3[], x: number): number {
  const idx = samples.findIndex((p) => p.x >= x);
  if (idx <= 0) return idx === 0 ? samples[0].z : samples[samples.length - 1].z;
  const a = samples[idx - 1], b = samples[idx];
  return lerp(a.z, b.z, (x - a.x) / Math.max(b.x - a.x, 1e-4));
}

function cliffHeight(samples: THREE.Vector3[], x: number, z: number): number {
  const rel = z - trackZAt(samples, x);
  const n = noise(x * 0.024, z * 0.024) * 0.65 + noise(x * 0.075, z * 0.075) * 0.35;
  if (rel < 0) {
    const climb = smoothstep(-rel, 8, 86) * (34 + n * 58);
    const shelf = Math.floor(climb / 9) * 9 + smoothstep((climb / 9) % 1, 0.72, 1) * 9;
    return -2.2 + shelf;
  }
  const drop = smoothstep(rel, 7, 40) * 58;
  const farHill = smoothstep(rel, 140, 260) * (36 + n * 62);
  return -2.2 - drop + farHill + n * 7;
}

function Cliffs({ samples, grid }: { samples: THREE.Vector3[]; grid: number }) {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(800, 560, grid, Math.round(grid * 0.75)).rotateX(-Math.PI / 2);
    g.translate(0, 0, -20);
    const p = g.getAttribute('position');
    const colours: number[] = [];
    const c = new THREE.Color();
    const darkRock = new THREE.Color('#27312e');
    const moss = new THREE.Color('#1d4b36');
    const lush = new THREE.Color('#27623d');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const y = cliffHeight(samples, x, z);
      p.setY(i, y);
      const patch = noise(x * 0.055, z * 0.055);
      c.copy(darkRock).lerp(moss, smoothstep(patch, 0.25, 0.6));
      c.lerp(lush, smoothstep(patch, 0.55, 0.85) * (1 - smoothstep(y, 24, 52)));
      colours.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    g.computeVertexNormals();
    return g;
  }, [samples, grid]);
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial vertexColors flatShading roughness={0.82} />
    </mesh>
  );
}

function Canopy({ samples, count }: { samples: THREE.Vector3[]; count: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const o = new THREE.Object3D();
    const colour = new THREE.Color();
    let n = 0;
    for (let i = 0; n < count && i < count * 3.5; i++) {
      const x = (rand(i, 1) - 0.5) * 520;
      const rel = (rand(i, 2) - 0.55) * 210;
      const z = trackZAt(samples, x) + rel;
      if (Math.abs(rel) < 9.5) continue;
      const y = cliffHeight(samples, x, z);
      const s = 1.2 + rand(i, 3) * 2.7;
      o.position.set(x, y + s * 0.38, z);
      o.scale.set(s, s * 0.72, s);
      o.rotation.set(rand(i, 4), rand(i, 5) * 6, 0);
      o.updateMatrix();
      m.setMatrixAt(n, o.matrix);
      m.setColorAt(n, colour.setHSL(0.32 + rand(i, 6) * 0.1, 0.48, 0.11 + rand(i, 7) * 0.12));
      n++;
    }
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [samples, count]);
  return (
    <instancedMesh key={count} ref={mesh} args={[undefined, undefined, count]} receiveShadow>
      <icosahedronGeometry args={[1, 1]} />
      <meshStandardMaterial flatShading roughness={0.92} />
    </instancedMesh>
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
      <meshStandardMaterial color={color} metalness={metalness} roughness={0.68} />
    </instancedMesh>
  );
}

function HairpinTrack({ track }: { track: THREE.CatmullRomCurve3 }) {
  const { concrete, ballast, piers, timber, masts, rails } = useMemo(() => {
    const concrete: Beam[] = [], ballast: Beam[] = [], piers: Beam[] = [], timber: Beam[] = [], masts: Beam[] = [];
    const length = track.getLength();
    const at = (d: number, offset: number, y: number) => {
      const u = clamp(d / length, 0, 1);
      const t = track.getTangentAt(u);
      return track.getPointAt(u).add(v(-t.z * offset, y, t.x * offset));
    };
    for (let d = 0; d < length; d += 3) {
      ballast.push([at(d, 0, -0.7), at(d + 3.2, 0, -0.7), 7.2, 0.5]);
      concrete.push([at(d, 0, -2.0), at(d + 3.2, 0, -2.0), 5.6, 2.2]);
      for (const s of [-3.3, 3.3]) concrete.push([at(d, s, 0.1), at(d + 2.8, s, 0.1), 0.45, 0.9]);
    }
    for (let d = 7; d < length; d += 17) {
      piers.push([at(d, 0, -56), at(d, 0, -3.0), 4.0, 4.4]);
    }
    for (let d = 0; d < length; d += 0.9) timber.push([at(d, -1.3, -0.33), at(d, 1.3, -0.33), 0.28, 0.18]);
    for (let d = 4; d < length; d += 15) {
      masts.push([at(d, -3.1, -0.5), at(d, -3.1, 6.8), 0.25, 0.25]);
      masts.push([at(d, -3.1, 6.3), at(d, 0.3, 6.3), 0.11, 0.11]);
    }
    const rails = ([[-0.83, -0.12, 0.11], [0.83, -0.12, 0.11], [0, 5.6, 0.032]] as const).map(
      ([offset, y, radius]) =>
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(Array.from({ length: 180 }, (_, i) => at((i / 179) * length, offset, y))),
          540, radius, 6,
        ),
    );
    return { concrete, ballast, piers, timber, masts, rails };
  }, [track]);

  return (
    <group>
      <Beams list={concrete} color="#53635c" />
      <Beams list={piers} color="#45524c" />
      <Beams list={ballast} color="#262c2b" />
      <Beams list={timber} color="#221c17" />
      <Beams list={masts} color="#687a77" metalness={0.7} />
      {rails.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color="#cfdcd9" metalness={0.95} roughness={0.18} />
        </mesh>
      ))}
    </group>
  );
}

function Drizzle({ count }: { count: number }) {
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  useDilatedTime(uniforms.uTime);
  const geometry = useMemo(() => {
    const seed = new Float32Array(count * 6);
    const end = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const p = [rand(i, 1), rand(i, 2), rand(i, 3)];
      seed.set([...p, ...p], i * 6);
      end[i * 2 + 1] = 1;
    }
    return new THREE.BufferGeometry()
      .setAttribute('position', new THREE.BufferAttribute(seed, 3))
      .setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
  }, [count]);
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <lineSegments geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        transparent
        depthWrite={false}
        ref={share(uniforms)}
        vertexShader={/* glsl */ `
          attribute float aEnd; uniform float uTime; varying float vAlpha;
          void main(){
            vec3 box = vec3(68., 40., 68.);
            vec3 vel = vec3(-5., -30. - position.x * 8., 2.);
            vec3 p = mod(position * box + vel * uTime - cameraPosition, box) - box * .5 + cameraPosition;
            p -= normalize(vel) * aEnd * .8;
            vAlpha = (1. - aEnd * .85) * smoothstep(2., 8., distance(p, cameraPosition)) * .34;
            gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
          }`}
        fragmentShader={/* glsl */ `
          varying float vAlpha;
          void main(){ gl_FragColor = vec4(.78, .88, .86, vAlpha); }`}
      />
    </lineSegments>
  );
}

function Mist({ count }: { count: number }) {
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  useDilatedTime(uniforms.uTime);
  return (
    <group>
      {Array.from({ length: count }, (_, i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[(rand(i, 1) - 0.5) * 280, -34 + rand(i, 2) * 32, (rand(i, 3) - 0.4) * 180]}>
          <planeGeometry args={[140, 84]} />
          <shaderMaterial
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
            ref={share({ uTime: uniforms.uTime, uSeed: { value: i * 4.3 } })}
            vertexShader={`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`}
            fragmentShader={/* glsl */ `
              uniform float uTime, uSeed; varying vec2 vUv;
              float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
              float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
                return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
              void main(){
                vec2 p = vUv * vec2(4., 3.) + vec2(uTime * .06 + uSeed, -uTime * .03);
                float n = noise(p) * .6 + noise(p * 2.4) * .4;
                gl_FragColor = vec4(.66, .78, .74, smoothstep(.34, .76, n) * smoothstep(.5, .08, length(vUv - .5)) * .42);
                #include <colorspace_fragment>
              }`}
          />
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
        uniforms: { uHaze: { value: HAZE } },
        vertexShader: `varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uHaze; varying vec3 vDir;
          void main(){
            vec3 d = normalize(vDir);
            vec3 col = mix(uHaze, vec3(.2, .32, .36), pow(max(d.y, 0.), .5));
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

export function WesternGhats({ stations = DEFAULT_STATIONS }: { stations?: readonly StationConfig[] }) {
  const tier = useJourneyStore((s) => s.qualityTier);
  const { trees, rain, mist, grid, shadow } = DENSITY[tier];
  const train = useRef<THREE.Group>(null);
  const track = useMemo(() => createCurve(WESTERN_GHATS_STATION.trainPoints), []);
  const samples = useMemo(() => track.getSpacedPoints(320), [track]);

  return (
    <>
      <DirectorRig stations={stations} train={train} />
      <fogExp2 attach="fog" args={[HAZE, 0.0052]} />
      <Sky />
      <hemisphereLight args={['#b2d2c7', '#13281e', 1.0]} />
      <directionalLight
        key={tier}
        position={[70, 120, 80]}
        color="#d5e9e2"
        intensity={1.7}
        castShadow={shadow > 0}
        shadow-mapSize={[shadow || 512, shadow || 512]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.6}
      >
        <orthographicCamera attach="shadow-camera" args={[-150, 150, 90, -90, 20, 420]} />
      </directionalLight>
      <Cliffs samples={samples} grid={grid} />
      <Canopy samples={samples} count={trees} />
      <HairpinTrack track={track} />
      <Mist key={mist} count={mist} />
      <Drizzle key={rain} count={rain} />
      <VandeBharatTrain ref={train} curve={track} />
    </>
  );
}
