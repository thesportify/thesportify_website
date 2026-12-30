import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { StationConfig, Vec3 } from '../types/journey';
import { useJourneyStore, type QualityTier } from '../state/useJourneyStore';
import { useDirector } from '../engine/Director';
import { createCurve } from '../engine/SplineRail';
import { VandeBharatTrain } from '../engine/VandeBharatTrain';

const { clamp, smoothstep, lerp } = THREE.MathUtils;

const TRAIN_POINTS: readonly Vec3[] = [
  [-240, 0, 0], [-175, 0, 3], [-112, 0, 31], [-45, 0, 0], [18, 0, -29],
  [85, 0, 0], [145, 0, 28], [205, 0, 5], [265, 0, 0],
];
const TRACK = createCurve(TRAIN_POINTS);

/** Drone keys relative to the train: [progress, metres ahead in x, height, offset in z]. */
const SHOTS: readonly (readonly [number, number, number, number])[] = [
  [0, 42, 74, -46], [0.13, 36, 40, -6], [0.25, 22, 4, 14], [0.38, -4, 4.5, 17],
  [0.52, -20, 11, 27], [0.66, -12, 20, 44], [0.82, -40, 36, 40], [1, -66, 54, 24],
];
const CAMERA_POINTS: readonly Vec3[] = SHOTS.map(([p, dx, y, dz]) => {
  const at = TRACK.getPointAt(p);
  return [at.x + dx, y, at.z + dz];
});

export const GHAT_STATION: StationConfig = {
  id: 11,
  month: 'NOV',
  biome: 'sahyadri-dusk',
  title: 'The last climb',
  location: 'Bhor Ghat, Khandala, Maharashtra',
  durationSec: 28,
  slowMoAt: 0.52,
  highlight: 'One month from the terminal',
  audioStem: 'nov-bhorghat',
  cameraFov: [50, 52],
  trainPoints: TRAIN_POINTS,
  cameraPoints: CAMERA_POINTS,
  prompts: [
    { id: 'nov-rating', key: 'rating', question: 'Rate your year out of 100', input: 'range', min: 1, max: 100 },
    { id: 'nov-board', key: 'board2027', question: 'Ready to board 2027?', input: 'boolean' },
  ],
};
const DEFAULT_STATIONS: readonly StationConfig[] = [GHAT_STATION];

const SUN = new THREE.Vector3(0.86, 0.24, 0.45).normalize();
const HAZE = new THREE.Color('#b9795e');
const FLOOR = -74;
const DENSITY: Record<QualityTier, { lights: number; trees: number; dust: number; grid: number; shadow: number }> = {
  high: { lights: 2400, trees: 4500, dust: 1600, grid: 260, shadow: 2048 },
  medium: { lights: 1300, trees: 2400, dust: 800, grid: 180, shadow: 1024 },
  low: { lights: 500, trees: 900, dust: 250, grid: 110, shadow: 0 },
};

/** Assigns shared uniform objects; R3F's `uniforms` prop would copy them and freeze animation. */
const share = (uniforms: THREE.ShaderMaterial['uniforms']) => (m: THREE.ShaderMaterial | null) => {
  if (m && !m.userData.shared) {
    m.uniforms = uniforms;
    m.userData.shared = true;
  }
};
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const rand = (i: number, k: number): number => {
  const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
function noise(x: number, y: number): number {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = smoothstep(x - ix, 0, 1), fy = smoothstep(y - iy, 0, 1);
  return lerp(lerp(rand(ix, iy), rand(ix + 1, iy), fx), lerp(rand(ix, iy + 1), rand(ix + 1, iy + 1), fx), fy);
}

const SAMPLES = TRACK.getSpacedPoints(600);
function trackZ(x: number): number {
  const next = SAMPLES.findIndex((p) => p.x >= x);
  if (next <= 0) return next === 0 ? SAMPLES[0]!.z : SAMPLES[SAMPLES.length - 1]!.z;
  const a = SAMPLES[next - 1]!, b = SAMPLES[next]!;
  return lerp(a.z, b.z, (x - a.x) / Math.max(b.x - a.x, 1e-4));
}

/** Mountain on the -Z side, the carved bench under the track, open valley on +Z. */
export function terrainHeight(x: number, z: number): number {
  const rel = z - trackZ(x);
  const rough = noise(x * 0.035, z * 0.035) * 0.7 + noise(x * 0.11, z * 0.11) * 0.3;
  if (rel < 0) {
    const climb = smoothstep(-rel, 8, 85) * (30 + rough * 62);
    // Flat-topped basalt steps.
    const step = climb / 10;
    return -2.6 + (Math.floor(step) + smoothstep(step % 1, 0.65, 1)) * 10;
  }
  const drop = smoothstep(rel, 7, 36);
  const far = smoothstep(rel, 190, 320) * (50 + rough * 80);
  return lerp(-2.6, FLOOR + rough * 9, drop) + far;
}

function Terrain({ grid }: { grid: number }) {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(960, 640, grid, grid).rotateX(-Math.PI / 2);
    const p = g.getAttribute('position');
    const colours: number[] = [];
    const c = new THREE.Color(), basalt = new THREE.Color('#3a2a35'), copper = new THREE.Color('#a85a35');
    const scrub = new THREE.Color('#4c4423'), floor = new THREE.Color('#1d1726');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = terrainHeight(x, z);
      p.setY(i, y);
      c.copy(basalt).lerp(copper, smoothstep(noise(y * 0.19, x * 0.008), 0.3, 0.75));
      c.lerp(scrub, smoothstep(noise(x * 0.06, z * 0.06), 0.52, 0.75));
      c.lerp(floor, smoothstep(-y, 45, 68));
      colours.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    g.computeVertexNormals();
    return g;
  }, [grid]);
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial vertexColors flatShading roughness={0.92} />
    </mesh>
  );
}

function Foliage({ count }: { count: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const o = new THREE.Object3D();
    const colour = new THREE.Color();
    let n = 0;
    for (let i = 0; n < count && i < count * 4; i++) {
      const x = (rand(i, 1) - 0.5) * 640;
      const rel = (rand(i, 2) - 0.6) * 200;
      const z = trackZ(x) + rel;
      if (Math.abs(rel) < 12 || noise(x * 0.05, z * 0.05) < 0.45) continue;
      const s = 0.8 + rand(i, 3) * 1.8;
      o.position.set(x, terrainHeight(x, z) + s * 0.4, z);
      o.scale.set(s, s * 0.8, s);
      o.rotation.y = rand(i, 4) * 6;
      o.updateMatrix();
      m.setMatrixAt(n, o.matrix);
      m.setColorAt(n, colour.setHSL(0.1 + rand(i, 5) * 0.16, 0.45, 0.09 + rand(i, 6) * 0.11));
      n++;
    }
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [count]);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} castShadow>
      <icosahedronGeometry args={[1, 0]} />
      <meshStandardMaterial flatShading roughness={1} />
    </instancedMesh>
  );
}

/** [from, to, width, height] */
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
      <meshStandardMaterial color={color} metalness={metalness} roughness={0.7} />
    </instancedMesh>
  );
}

function Line() {
  const { ballast, walls, coping, timber, masts, rails } = useMemo(() => {
    const ballast: Beam[] = [], walls: Beam[] = [], coping: Beam[] = [], timber: Beam[] = [], masts: Beam[] = [];
    const length = TRACK.getLength();
    const at = (d: number, offset: number, y: number) => {
      const u = clamp(d / length, 0, 1);
      const t = TRACK.getTangentAt(u);
      return TRACK.getPointAt(u).add(v(-t.z * offset, y, t.x * offset));
    };
    for (let d = 0; d < length; d += 3) {
      ballast.push([at(d, 0, -0.75), at(d + 3.1, 0, -0.75), 7.6, 0.6]);
      // Deep retaining wall on the valley side, low crash wall against the cliff.
      walls.push([at(d, 4.3, -8), at(d + 3.2, 4.3, -8), 1.3, 15]);
      walls.push([at(d, -4.4, 0), at(d + 3.2, -4.4, 0), 0.8, 2]);
      coping.push([at(d, 4.3, 0.1), at(d + 2.5, 4.3, 0.1), 1.5, 0.8]);
    }
    for (let d = 0; d < length; d += 0.9) timber.push([at(d, -1.3, -0.33), at(d, 1.3, -0.33), 0.28, 0.18]);
    for (let d = 4; d < length; d += 14) {
      masts.push([at(d, -3.3, -0.5), at(d, -3.3, 6.8), 0.26, 0.26]);
      masts.push([at(d, -3.3, 6.3), at(d, 0.3, 6.3), 0.12, 0.12]);
      masts.push([at(d, -3.3, 5.1), at(d, 0, 5.62), 0.08, 0.08]);
    }
    const rails = ([[-0.83, -0.12, 0.11], [0.83, -0.12, 0.11], [0, 5.6, 0.035]] as const).map(
      ([offset, y, radius]) =>
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(Array.from({ length: 220 }, (_, i) => at((i / 219) * length, offset, y))),
          880, radius, 6,
        ),
    );
    return { ballast, walls, coping, timber, masts, rails };
  }, []);
  return (
    <group>
      <Beams list={ballast} color="#4b3f3a" />
      <Beams list={walls} color="#76584a" />
      <Beams list={coping} color="#d8b48c" />
      <Beams list={timber} color="#2a1d17" />
      <Beams list={masts} color="#6b6670" metalness={0.7} />
      {rails.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color="#ffd9b0" metalness={1} roughness={0.2} />
        </mesh>
      ))}
    </group>
  );
}

function useDilatedTime(uniform: { value: number }) {
  useFrame((_, delta) => {
    uniform.value += Math.min(delta, 0.05) * useJourneyStore.getState().timeScale.current;
  });
}

/** Twinkling town windows and two streams of highway traffic on the valley floor. */
function ValleyLights({ count }: { count: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  useDilatedTime(uniforms.uTime);
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const o = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const road = i % 3 === 0;
      const town = i % 6;
      const x = road ? (rand(i, 1) - 0.5) * 800 : -260 + town * 105 + (rand(i, 1) - 0.5) * 70 * rand(i, 2);
      // z is stored relative: the shader bends the highway, so lane is encoded in its sign.
      const z = road ? (i % 2 ? 2.2 : -2.2) : 75 + (town % 3) * 45 + (rand(i, 3) - 0.5) * 55 * rand(i, 4);
      o.position.set(x, FLOOR + 11, z);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, [count]);
  return (
    <instancedMesh key={count} ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
      <boxGeometry args={[1.1, 0.6, 1.1]} />
      <shaderMaterial
        ref={share(uniforms)}
        vertexShader={/* glsl */ `
          uniform float uTime; varying vec3 vColour;
          void main(){
            vec3 c = instanceMatrix[3].xyz;
            float seed = fract(sin(dot(c.xz, vec2(12.99,78.23)))*43758.55);
            bool road = abs(c.z) < 3.;
            if (road) {
              float dir = sign(c.z);
              c.x = mod(c.x + dir*uTime*22. + 400., 800.) - 400.;
              c.z += 112. + sin(c.x*.018)*26.;
              vColour = dir > 0. ? vec3(4.,3.4,2.4) : vec3(3.5,.35,.12);
            } else {
              vColour = mix(vec3(3.2,1.6,.45), vec3(1.6,2.,3.), step(.85,seed)) * (.75 + .25*sin(uTime*(1.+seed*3.) + seed*40.));
            }
            gl_Position = projectionMatrix * viewMatrix * vec4(c + position, 1.);
          }`}
        fragmentShader={/* glsl */ `
          varying vec3 vColour;
          void main(){
            gl_FragColor = vec4(vColour,1.);
            #include <colorspace_fragment>
          }`}
      />
    </instancedMesh>
  );
}

function Dust({ count }: { count: number }) {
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
            vec3 box = vec3(60., 30., 60.);
            vec3 p = mod(position*box + vec3(-2.5,.4,1.)*uTime - cameraPosition, box) - box*.5 + cameraPosition;
            vec4 mv = viewMatrix*vec4(p,1.);
            vAlpha = smoothstep(2.,8.,-mv.z) * (1.-smoothstep(18.,30.,-mv.z)) * .55;
            gl_PointSize = clamp(40./-mv.z, 1., 6.);
            gl_Position = projectionMatrix*mv;
          }`}
        fragmentShader={/* glsl */ `
          varying float vAlpha;
          void main(){ gl_FragColor = vec4(1.,.68,.34, smoothstep(.5,0.,length(gl_PointCoord-.5))*vAlpha); }`}
      />
    </points>
  );
}

/** Layered ridges on the horizon the train is racing toward. */
function Horizon() {
  const layers = useMemo(
    () =>
      [{ x: 560, h: 34, seed: 3, color: '#6d3f63' }, { x: 505, h: 20, seed: 11, color: '#4a2b4c' }].map((l) => {
        const s = new THREE.Shape();
        s.moveTo(-600, FLOOR);
        for (let i = 0; i <= 100; i++) {
          const z = -600 + i * 12;
          s.lineTo(z, -30 + noise(i * 0.22, l.seed) * l.h * 2 + noise(i * 0.9, l.seed) * 8);
        }
        s.lineTo(600, FLOOR);
        return { ...l, geometry: new THREE.ShapeGeometry(s).rotateY(-Math.PI / 2) };
      }),
    [],
  );
  return (
    <group>
      {layers.map((l) => (
        <mesh key={l.x} geometry={l.geometry} position-x={l.x}>
          <meshBasicMaterial color={l.color} fog={false} />
        </mesh>
      ))}
    </group>
  );
}

function Sky() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const dome = useRef<THREE.Mesh>(null);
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
            vec3 d = normalize(vDir); float h = max(d.y,0.); float s = max(dot(d,uSun),0.);
            vec3 col = mix(uHaze, vec3(.55,.2,.3), smoothstep(0.,.18,h));
            col = mix(col, vec3(.07,.05,.22), smoothstep(.14,.65,h));
            float bands = smoothstep(.55,.95, sin(d.y*46. + sin(d.x*5. + d.z*3.)*2.5)) * smoothstep(.04,.14,h) * (1.-smoothstep(.2,.36,h));
            col = mix(col, vec3(1.,.42,.28), bands*.45);
            col += vec3(1.,.45,.12)*pow(s,7.)*.75 + vec3(1.,.82,.5)*pow(s,700.)*5.;
            gl_FragColor = vec4(col,1.);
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
  useFrame(({ camera }) => dome.current?.position.copy(camera.position));
  return (
    <mesh ref={dome} material={material} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[900, 32, 16]} />
    </mesh>
  );
}

function SunLight({ train, size }: { train: RefObject<THREE.Group | null>; size: number }) {
  const light = useRef<THREE.DirectionalLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  useFrame(() => {
    if (!light.current || !train.current) return;
    target.position.set(train.current.position.x - 15, 0, train.current.position.z);
    light.current.position.copy(target.position).addScaledVector(SUN, 190);
  });
  return (
    <>
      <primitive object={target} />
      <directionalLight
        ref={light}
        target={target}
        color="#ff9a4a"
        intensity={3.2}
        castShadow={size > 0}
        shadow-mapSize={[size || 512, size || 512]}
        shadow-bias={-0.0005}
        shadow-normalBias={0.7}
      >
        <orthographicCamera attach="shadow-camera" args={[-110, 110, 70, -70, 20, 420]} />
      </directionalLight>
    </>
  );
}

/** Widens the lens through the two whips. Runs after the Director, which resets the base FOV. */
function FovSurge() {
  useFrame(({ camera }) => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    const p = useJourneyStore.getState().stationProgress;
    const pulse = (from: number, peak: number, to: number) => smoothstep(p, from, peak) * (1 - smoothstep(p, peak, to));
    const boost = 9 * pulse(0.1, 0.25, 0.42) + 6 * pulse(0.58, 0.7, 0.86);
    const fov = Math.min(camera.fov + boost, Math.max(60, camera.fov));
    if (fov - camera.fov < 0.02) return;
    camera.fov = fov;
    camera.updateProjectionMatrix();
  });
  return null;
}

function DirectorRig({ stations, train }: { stations: readonly StationConfig[]; train: RefObject<THREE.Group | null> }) {
  useDirector(stations, train);
  return null;
}

/** Mount inside <Canvas shadows>. `stations` must be a stable reference. */
export function MumbaiPuneGhat({ stations = DEFAULT_STATIONS }: { stations?: readonly StationConfig[] }) {
  const tier = useJourneyStore((s) => s.qualityTier);
  const { lights, trees, dust, grid, shadow } = DENSITY[tier];
  const train = useRef<THREE.Group>(null);

  return (
    <>
      {/* Keep these two first and in this order. */}
      <DirectorRig stations={stations} train={train} />
      <FovSurge />
      <fogExp2 attach="fog" args={[HAZE, 0.0032]} />
      <Sky />
      <hemisphereLight args={['#6f6cd8', '#4a2418', 1]} />
      <SunLight key={tier} train={train} size={shadow} />
      <Terrain grid={grid} />
      <Foliage key={trees} count={trees} />
      <Line />
      <ValleyLights count={lights} />
      <Horizon />
      <Dust key={dust} count={dust} />
      <VandeBharatTrain ref={train} curve={TRACK} />
    </>
  );
}
