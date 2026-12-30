import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { StationConfig } from '../types/journey';
import { useJourneyStore, type QualityTier } from '../state/useJourneyStore';
import { useDirector } from '../engine/Director';
import { createCurve } from '../engine/SplineRail';
import { VandeBharatTrain } from '../engine/VandeBharatTrain';

export const KALKA_STATION: StationConfig = {
  id: 2,
  month: 'FEB',
  biome: 'kalka_shimla',
  title: 'Through the pine mist',
  location: 'Kalka–Shimla Heritage Line, Himachal Pradesh',
  durationSec: 22,
  slowMoAt: 0.5,
  highlight: 'Winter tournaments & indoor clashes',
  audioStem: 'feb-kalka',
  cameraFov: [44, 50],
  trainPoints: [[-180, 0, 26], [-115, 0, 18], [-45, 0, -4], [25, 0, -14], [95, 0, 0], [165, 0, 20], [215, 0, 30]],
  cameraPoints: [[-130, 34, 62], [-72, 24, 50], [-18, 12, 34], [42, 7, 26], [105, 16, 42], [168, 28, 56]],
  prompts: [
    { id: 'feb-gender', key: 'gender', question: 'How do you identify?', input: 'choice', options: ['female', 'male', 'non-binary', 'prefer-not-to-say'] },
    { id: 'feb-year', key: 'boardingYear', question: 'Which year did you join Sportify?', input: 'number', min: 2019, max: 2026 },
  ],
};
const DEFAULT_STATIONS: readonly StationConfig[] = [KALKA_STATION];

const SUN = new THREE.Vector3(-0.65, 0.42, -0.55).normalize();
const MIST_COLOR = new THREE.Color('#c3d4e3');
const DENSITY: Record<QualityTier, { pines: number; snow: number; mist: number; grid: number; shadow: number }> = {
  high: { pines: 2000, snow: 2200, mist: 14, grid: 180, shadow: 2048 },
  medium: { pines: 1000, snow: 1100, mist: 8, grid: 130, shadow: 1024 },
  low: { pines: 420, snow: 400, mist: 4, grid: 90, shadow: 0 },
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

function createTrackSamples(curve: THREE.CatmullRomCurve3) {
  return curve.getSpacedPoints(320);
}
function sampleTrackZ(samples: THREE.Vector3[], x: number): number {
  const idx = samples.findIndex((p) => p.x >= x);
  if (idx <= 0) return idx === 0 ? samples[0].z : samples[samples.length - 1].z;
  const a = samples[idx - 1], b = samples[idx];
  return lerp(a.z, b.z, (x - a.x) / Math.max(b.x - a.x, 1e-4));
}

function hillHeight(samples: THREE.Vector3[], x: number, z: number): number {
  const rel = z - sampleTrackZ(samples, x);
  const n = noise(x * 0.018, z * 0.018) * 0.7 + noise(x * 0.055, z * 0.055) * 0.3;
  const valleyDrop = smoothstep(rel, 6, 48) * 44;
  const backClimb = smoothstep(-rel, 8, 95) * (66 + n * 48);
  const farPeaks = smoothstep(-rel, 120, 260) * (60 + n * 85);
  return -2.4 - valleyDrop + backClimb + farPeaks + (n - 0.5) * 9 * smoothstep(Math.abs(rel), 8, 30);
}

function Terrain({ samples, grid }: { samples: THREE.Vector3[]; grid: number }) {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(780, 560, grid, Math.round(grid * 0.75)).rotateX(-Math.PI / 2);
    g.translate(0, 0, -40);
    const p = g.getAttribute('position');
    const colours: number[] = [];
    const c = new THREE.Color();
    const rock = new THREE.Color('#4a505c');
    const pine = new THREE.Color('#203b31');
    const frost = new THREE.Color('#dce8f4');
    const snow = new THREE.Color('#f4f8fc');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const y = hillHeight(samples, x, z);
      p.setY(i, y);
      const patch = noise(x * 0.045, z * 0.045);
      c.copy(rock).lerp(pine, smoothstep(patch, 0.3, 0.65));
      c.lerp(frost, smoothstep(y + patch * 16, 10, 26));
      c.lerp(snow, smoothstep(y + patch * 14, 34, 58));
      colours.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    g.computeVertexNormals();
    return g;
  }, [samples, grid]);
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial vertexColors flatShading roughness={0.94} />
    </mesh>
  );
}

function PineForest({ samples, count }: { samples: THREE.Vector3[]; count: number }) {
  const lowerRef = useRef<THREE.InstancedMesh>(null);
  const upperRef = useRef<THREE.InstancedMesh>(null);
  const snowRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const l = lowerRef.current, u = upperRef.current, s = snowRef.current;
    if (!l || !u || !s) return;
    const o = new THREE.Object3D();
    const tint = new THREE.Color();
    let n = 0;
    for (let i = 0; n < count && i < count * 3.5; i++) {
      const x = (rand(i, 1) - 0.5) * 520;
      const rel = (rand(i, 2) - 0.62) * 230;
      const z = sampleTrackZ(samples, x) + rel;
      if (Math.abs(rel) < 9.5) continue;
      const y = hillHeight(samples, x, z);
      if (y > 54) continue;
      const sc = 0.75 + rand(i, 3) * 1.4;
      const rot = rand(i, 4) * Math.PI * 2;
      o.rotation.set(0, rot, 0);
      o.scale.set(sc * 2.1, sc * 5.2, sc * 2.1);
      o.position.set(x, y + sc * 2.4, z);
      o.updateMatrix();
      l.setMatrixAt(n, o.matrix);
      o.scale.set(sc * 1.55, sc * 4.4, sc * 1.55);
      o.position.set(x, y + sc * 4.9, z);
      o.updateMatrix();
      u.setMatrixAt(n, o.matrix);
      o.scale.set(sc * 0.95, sc * 2.4, sc * 0.95);
      o.position.set(x, y + sc * 6.9, z);
      o.updateMatrix();
      s.setMatrixAt(n, o.matrix);
      tint.setHSL(0.41 + rand(i, 5) * 0.05, 0.36, 0.14 + rand(i, 6) * 0.08);
      l.setColorAt(n, tint);
      u.setColorAt(n, tint.clone().offsetHSL(0, 0, 0.03));
      n++;
    }
    [l, u, s].forEach((m) => {
      m.count = n;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
    });
  }, [samples, count]);

  return (
    <group>
      <instancedMesh key={`l-${count}`} ref={lowerRef} args={[undefined, undefined, count]} castShadow receiveShadow>
        <coneGeometry args={[1, 1, 7]} />
        <meshStandardMaterial flatShading roughness={0.92} />
      </instancedMesh>
      <instancedMesh key={`u-${count}`} ref={upperRef} args={[undefined, undefined, count]} castShadow receiveShadow>
        <coneGeometry args={[1, 1, 7]} />
        <meshStandardMaterial flatShading roughness={0.9} />
      </instancedMesh>
      <instancedMesh key={`s-${count}`} ref={snowRef} args={[undefined, undefined, count]} receiveShadow>
        <coneGeometry args={[1, 1, 7]} />
        <meshStandardMaterial color="#e8f1fa" flatShading roughness={0.85} />
      </instancedMesh>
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
      <meshStandardMaterial color={color} metalness={metalness} roughness={0.8} />
    </instancedMesh>
  );
}

function HeritageViaduct({ track }: { track: THREE.CatmullRomCurve3 }) {
  const { stone, cap, piers, ballast, timber, masts, rails } = useMemo(() => {
    const stone: Beam[] = [], cap: Beam[] = [], piers: Beam[] = [], ballast: Beam[] = [], timber: Beam[] = [], masts: Beam[] = [];
    const length = track.getLength();
    const at = (d: number, offset: number, y: number) => {
      const u = clamp(d / length, 0, 1);
      const t = track.getTangentAt(u);
      return track.getPointAt(u).add(v(-t.z * offset, y, t.x * offset));
    };
    for (let d = 0; d < length; d += 3.2) {
      ballast.push([at(d, 0, -0.75), at(d + 3.4, 0, -0.75), 7.2, 0.6]);
      stone.push([at(d, 0, -2.5), at(d + 3.4, 0, -2.5), 6.2, 3.0]);
      for (const s of [-3.3, 3.3]) {
        stone.push([at(d, s, 0.0), at(d + 3.2, s, 0.0), 0.55, 0.9]);
        cap.push([at(d, s, 0.52), at(d + 3.2, s, 0.52), 0.72, 0.2]);
      }
    }
    for (let d = 6; d < length; d += 14) {
      piers.push([at(d, 0, -28), at(d, 0, -3.5), 3.4, 5.2]);
    }
    for (let d = 0; d < length; d += 0.9) timber.push([at(d, -1.3, -0.33), at(d, 1.3, -0.33), 0.28, 0.18]);
    for (let d = 4; d < length; d += 16) {
      masts.push([at(d, -3.1, -0.5), at(d, -3.1, 6.8), 0.24, 0.24]);
      masts.push([at(d, -3.1, 6.3), at(d, 0.3, 6.3), 0.11, 0.11]);
    }
    const rails = ([[-0.83, -0.12, 0.11], [0.83, -0.12, 0.11], [0, 5.6, 0.032]] as const).map(
      ([offset, y, radius]) =>
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(Array.from({ length: 160 }, (_, i) => at((i / 159) * length, offset, y))),
          480, radius, 6,
        ),
    );
    return { stone, cap, piers, ballast, timber, masts, rails };
  }, [track]);

  return (
    <group>
      <Beams list={stone} color="#7d776f" />
      <Beams list={cap} color="#e7eff7" />
      <Beams list={piers} color="#6b655e" />
      <Beams list={ballast} color="#3a3d42" />
      <Beams list={timber} color="#2f251e" />
      <Beams list={masts} color="#586470" metalness={0.65} />
      {rails.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color="#d2d8e0" metalness={0.9} roughness={0.22} />
        </mesh>
      ))}
    </group>
  );
}

function Snowfall({ count }: { count: number }) {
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
        vertexShader={/* glsl */ `
          uniform float uTime; varying float vAlpha;
          void main(){
            vec3 box = vec3(80., 38., 80.);
            vec3 drift = vec3(sin(uTime * .4 + position.y * 12.) * 2. + 1.5, -4.5 - position.z * 2.5, cos(uTime * .3 + position.x * 9.) * 1.5);
            vec3 p = mod(position * box + drift * uTime - cameraPosition, box) - box * .5 + cameraPosition;
            vec4 mv = viewMatrix * vec4(p, 1.);
            vAlpha = smoothstep(2., 9., -mv.z) * (1. - smoothstep(28., 44., -mv.z)) * .75;
            gl_PointSize = clamp((75. + position.x * 55.) / -mv.z, 1., 7.);
            gl_Position = projectionMatrix * mv;
          }`}
        fragmentShader={/* glsl */ `
          varying float vAlpha;
          void main(){
            float d = length(gl_PointCoord - .5);
            gl_FragColor = vec4(.93, .97, 1., smoothstep(.5, .05, d) * vAlpha);
          }`}
      />
    </points>
  );
}

function Mist({ count }: { count: number }) {
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  useDilatedTime(uniforms.uTime);
  return (
    <group>
      {Array.from({ length: count }, (_, i) => (
        <mesh
          key={i}
          rotation-x={-Math.PI / 2}
          position={[(rand(i, 1) - 0.5) * 280, -24 + rand(i, 2) * 22, 10 + (rand(i, 3) - 0.4) * 140]}
        >
          <planeGeometry args={[120, 72]} />
          <shaderMaterial
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
            ref={share({ uTime: uniforms.uTime, uSeed: { value: i * 3.91 } })}
            vertexShader={`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`}
            fragmentShader={/* glsl */ `
              uniform float uTime, uSeed; varying vec2 vUv;
              float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
              float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
                return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
              void main(){
                vec2 p = vUv * vec2(4., 3.) + vec2(uTime * .05 + uSeed, uSeed);
                float n = noise(p) * .65 + noise(p * 2.2) * .35;
                float edge = smoothstep(.5, .08, length(vUv - .5));
                gl_FragColor = vec4(vec3(.82, .89, .95), smoothstep(.35, .78, n) * edge * .36);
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
        uniforms: { uSun: { value: SUN }, uFog: { value: MIST_COLOR } },
        vertexShader: `varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uSun, uFog; varying vec3 vDir;
          void main(){
            vec3 d = normalize(vDir);
            float s = max(dot(d, uSun), 0.);
            vec3 col = mix(uFog, vec3(.22, .38, .62), pow(max(d.y, 0.), .55));
            col += vec3(1., .84, .68) * pow(s, 10.) * .45 + vec3(1., .95, .86) * pow(s, 600.) * 3.;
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
      <sphereGeometry args={[750, 32, 16]} />
    </mesh>
  );
}

function DirectorRig({ stations, train }: { stations: readonly StationConfig[]; train: RefObject<THREE.Group | null> }) {
  useDirector(stations, train);
  return null;
}

export function KalkaShimla({ stations = DEFAULT_STATIONS }: { stations?: readonly StationConfig[] }) {
  const tier = useJourneyStore((s) => s.qualityTier);
  const { pines, snow, mist, grid, shadow } = DENSITY[tier];
  const train = useRef<THREE.Group>(null);
  const track = useMemo(() => createCurve(KALKA_STATION.trainPoints), []);
  const samples = useMemo(() => createTrackSamples(track), [track]);

  return (
    <>
      <DirectorRig stations={stations} train={train} />
      <fogExp2 attach="fog" args={[MIST_COLOR, 0.0042]} />
      <Sky />
      <hemisphereLight args={['#c8dff5', '#32404d', 1.05]} />
      <directionalLight
        key={tier}
        position={SUN.clone().multiplyScalar(200)}
        color="#e6f0ff"
        intensity={2.4}
        castShadow={shadow > 0}
        shadow-mapSize={[shadow || 512, shadow || 512]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.6}
      >
        <orthographicCamera attach="shadow-camera" args={[-140, 140, 90, -90, 20, 460]} />
      </directionalLight>
      <Terrain samples={samples} grid={grid} />
      <PineForest samples={samples} count={pines} />
      <HeritageViaduct track={track} />
      <Mist key={mist} count={mist} />
      <Snowfall key={snow} count={snow} />
      <VandeBharatTrain ref={train} curve={track} />
    </>
  );
}
