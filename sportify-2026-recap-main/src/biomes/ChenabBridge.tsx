import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { StationConfig } from '../types/journey';
import { useJourneyStore, type QualityTier } from '../state/useJourneyStore';
import { useDirector } from '../engine/Director';
import { createCurve } from '../engine/SplineRail';
import { VandeBharatTrain } from '../engine/VandeBharatTrain';

export const CHENAB_STATION: StationConfig = {
  id: 1,
  month: 'JAN',
  biome: 'himalayan-gorge',
  title: 'Above the clouds',
  location: 'Chenab Rail Bridge, Jammu and Kashmir',
  durationSec: 34,
  slowMoAt: 0.49,
  highlight: 'The first crossing of 2027',
  audioStem: 'jan-chenab',
  cameraFov: [46, 52],
  trainPoints: [[-175, 0, 24], [-125, 0, 9], [-80, 0, 0], [0, 0, 0], [80, 0, 0], [125, 0, -9], [180, 0, -30]],
  // High left wide, drop below the arch at the apex, climb out to the right.
  cameraPoints: [[-145, 42, 105], [-95, 28, 80], [-42, 4, 58], [-6, -25, 42], [30, -19, 34], [72, 6, 36], [125, 17, 26]],
  prompts: [
    { id: 'jan-name', key: 'name', question: 'Who is boarding?', input: 'text', placeholder: 'Your name' },
    { id: 'jan-sport', key: 'favoriteSport', question: 'Which sport moves you?', input: 'text' },
  ],
};
const DEFAULT_STATIONS: readonly StationConfig[] = [CHENAB_STATION];

const SUN = new THREE.Vector3(-0.8, 0.38, 0.12).normalize();
const FOG = new THREE.Color('#9db1c9');
const RIVER_Y = -70;
const DENSITY: Record<QualityTier, { mist: number; grid: number; shadow: number }> = {
  high: { mist: 16, grid: 240, shadow: 2048 },
  medium: { mist: 9, grid: 170, shadow: 1024 },
  low: { mist: 4, grid: 100, shadow: 0 },
};
const { smoothstep, lerp } = THREE.MathUtils;

const NOISE = /* glsl */ `
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<4;i++){ v+=a*noise(p); p*=2.03; a*=0.5; } return v; }
`;
const WORLD_VERT = /* glsl */ `
varying vec3 vWorld;
void main(){ vec4 w = modelMatrix * vec4(position,1.0); vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w; }
`;

const hash = (x: number, z: number): number => {
  const v = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
function noise(x: number, z: number): number {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = smoothstep(x - ix, 0, 1), fz = smoothstep(z - iz, 0, 1);
  return lerp(
    lerp(hash(ix, iz), hash(ix + 1, iz), fx),
    lerp(hash(ix, iz + 1), hash(ix + 1, iz + 1), fx),
    fz,
  );
}
const ridged = (x: number, z: number): number =>
  [1, 2.1, 4.3].reduce((sum, f) => sum + (1 - Math.abs(noise(x * f, z * f) * 2 - 1)) ** 2 / f, 0) / 1.71;

/** Gorge runs along Z; the line crosses it along X. */
function terrainHeight(x: number, z: number): number {
  const meander = Math.sin(z * 0.018) * 22 * smoothstep(Math.abs(z), 20, 90);
  const d = Math.abs(x - meander);
  const wall = smoothstep(d, 26, 82);
  const trackZ = x < -80 ? (-80 - x) * 0.26 : x > 80 ? -(x - 80) * 0.3 : 0;
  // Peaks rise behind the line; the camera side stays open.
  const behind = smoothstep(trackZ - z, 24, 110);
  const front = smoothstep(z, 130, 240);
  const peaks = Math.max(behind, front) * smoothstep(d, 38, 120) * ridged(x * 0.017, z * 0.017) * 105;
  const crags = (ridged(x * 0.07, z * 0.07) - 0.65) * 16 * wall * (1 - wall * 0.8);
  return Math.min(-74 + 70 * wall + crags, -3) + peaks;
}

function Terrain({ grid }: { grid: number }) {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(820, 640, grid, Math.round(grid * 0.8)).rotateX(-Math.PI / 2);
    g.translate(0, 0, -90);
    const p = g.getAttribute('position');
    const colours: number[] = [];
    const rock = new THREE.Color(), dark = new THREE.Color('#2b2a30'), warm = new THREE.Color('#77604c');
    const pine = new THREE.Color('#1d3428'), snow = new THREE.Color('#e8eef8');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), y = terrainHeight(x, z);
      p.setY(i, y);
      rock.copy(dark).lerp(warm, noise(y * 0.22 + noise(x * 0.05, z * 0.05) * 3, 0.5));
      rock.lerp(pine, smoothstep(noise(x * 0.06, z * 0.06), 0.42, 0.68) * (1 - smoothstep(y, 8, 30)));
      rock.lerp(snow, smoothstep(y + noise(x * 0.1, z * 0.1) * 18, 36, 52));
      colours.push(rock.r, rock.g, rock.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    g.computeVertexNormals();
    return g;
  }, [grid]);
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial vertexColors flatShading roughness={0.95} />
    </mesh>
  );
}

/** [from, to, width, height] */
type Beam = readonly [THREE.Vector3, THREE.Vector3, number, number];

function Beams({ list, color, metalness = 0.6 }: { list: readonly Beam[]; color: string; metalness?: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const o = new THREE.Object3D();
    const forward = new THREE.Vector3(0, 0, 1);
    list.forEach(([a, b, w, h], i) => {
      const dir = b.clone().sub(a);
      o.position.copy(a).addScaledVector(dir, 0.5);
      o.scale.set(w, h, dir.length());
      o.quaternion.setFromUnitVectors(forward, dir.normalize());
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [list]);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, list.length]} castShadow receiveShadow>
      <boxGeometry />
      <meshStandardMaterial color={color} metalness={metalness} roughness={0.55} />
    </instancedMesh>
  );
}

function Bridge({ track }: { track: THREE.CatmullRomCurve3 }) {
  const { steel, concrete, deck, sleepers, masts, lines } = useMemo(() => {
    const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const steel: Beam[] = [], concrete: Beam[] = [], deck: Beam[] = [], sleepers: Beam[] = [], masts: Beam[] = [];
    const add = (list: Beam[], a: THREE.Vector3, b: THREE.Vector3, w: number, h = w) => list.push([a, b, w, h]);

    const SPAN = 62, PANELS = 28;
    const node = (i: number, side: number, upper: boolean) => {
      const n = (i / PANELS) * 2 - 1;
      const arch = 1 - n * n;
      return v(n * SPAN, upper ? -23 + 20 * arch : -31 + 24 * arch, side * (4 + 5 * n * n));
    };
    for (let i = 0; i <= PANELS; i++) {
      for (const s of [-1, 1]) {
        add(steel, node(i, s, false), node(i, s, true), 0.45);
        if (i < PANELS) {
          add(steel, node(i, s, false), node(i + 1, s, false), 1.1);
          add(steel, node(i, s, true), node(i + 1, s, true), 0.9);
          add(steel, node(i, s, i % 2 === 0), node(i + 1, s, i % 2 !== 0), 0.35);
        }
        // Spandrel columns
        const top = node(i, s, true);
        if (i % 3 === 2 && top.y < -4) add(steel, top, v(top.x, -1.6, s * 3), 0.8);
      }
      add(steel, node(i, -1, false), node(i, 1, false), 0.3);
      add(steel, node(i, -1, true), node(i, 1, true), 0.3);
      if (i < PANELS) add(steel, node(i, -1, false), node(i + 1, 1, false), 0.22);
    }
    for (const x of [-SPAN, SPAN]) {
      add(concrete, v(x, -52, 0), v(x, -30, 0), 14, 22);
      add(concrete, v(x * 1.22, -40, 0), v(x * 1.22, -1.6, 0), 6, 5);
      add(concrete, v(x * 1.45, -22, 0), v(x * 1.45, -1.6, 0), 5, 4);
    }

    const length = track.getLength();
    const at = (d: number, offset: number, y: number) => {
      const u = THREE.MathUtils.clamp(d / length, 0, 1);
      const t = track.getTangentAt(u);
      return track.getPointAt(u).add(v(-t.z * offset, y, t.x * offset));
    };
    for (let d = 0; d < length; d += 4) {
      add(deck, at(d, 0, -0.75), at(d + 4.1, 0, -0.75), 7, 0.5);
      for (const s of [-3, 3]) add(steel, at(d, s, -1.5), at(d + 4, s, -1.5), 0.5, 1.2);
      for (const s of [-3.4, 3.4]) {
        add(steel, at(d, s, -0.5), at(d, s, 0.7), 0.1);
        add(steel, at(d, s, 0.7), at(d + 4, s, 0.7), 0.08);
      }
    }
    for (let d = 0; d < length; d += 0.9) add(sleepers, at(d, -1.3, -0.33), at(d, 1.3, -0.33), 0.28, 0.18);
    for (let d = 2; d < length; d += 16) {
      add(masts, at(d, -3.2, -0.6), at(d, -3.2, 6.8), 0.24);
      add(masts, at(d, -3.2, 6.3), at(d, 0.3, 6.3), 0.1);
      add(masts, at(d, -3.2, 5.2), at(d, 0, 5.62), 0.07);
    }
    const line = (offset: number, y: number, radius: number) =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(Array.from({ length: 120 }, (_, i) => at((i / 119) * length, offset, y))),
        360, radius, 6,
      );
    const lines = [line(-0.83, -0.12, 0.11), line(0.83, -0.12, 0.11), line(0, 5.6, 0.03)];
    return { steel, concrete, deck, sleepers, masts, lines };
  }, [track]);

  return (
    <group>
      <Beams list={steel} color="#7f8b9c" />
      <Beams list={concrete} color="#8b857c" metalness={0} />
      <Beams list={deck} color="#3c4048" metalness={0.2} />
      <Beams list={sleepers} color="#2a231e" metalness={0} />
      <Beams list={masts} color="#525a66" />
      {lines.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color="#c3c8d0" metalness={0.9} roughness={0.25} />
        </mesh>
      ))}
    </group>
  );
}

function River() {
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uSun: { value: SUN }, uFog: { value: FOG } }), []);
  const material = useRef<THREE.ShaderMaterial>(null);
  useFrame((_, delta) => {
    const u = material.current?.uniforms.uTime;
    if (u) u.value += Math.min(delta, 0.05) * useJourneyStore.getState().timeScale.current;
  });
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, RIVER_Y, -90]}>
      <planeGeometry args={[220, 640]} />
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={WORLD_VERT}
        fragmentShader={/* glsl */ `
          uniform float uTime; uniform vec3 uSun, uFog; varying vec3 vWorld;
          ${NOISE}
          float waves(vec2 p){ return fbm(p*vec2(.22,.12)+vec2(0.,uTime*.7)) + .5*fbm(p*.6+vec2(uTime*.2,uTime*1.4)); }
          void main(){
            vec2 p = vWorld.xz; p.x += sin(p.y*.035)*7.;
            float h = waves(p);
            vec3 n = normalize(vec3(h-waves(p+vec2(.6,0.)), .45, h-waves(p+vec2(0.,.6))));
            vec3 view = normalize(cameraPosition - vWorld);
            float fresnel = .04 + .96*pow(1.-max(dot(n,view),0.), 5.);
            vec3 water = mix(vec3(.004,.09,.11), vec3(.02,.36,.34), smoothstep(.4,1.,h));
            vec3 col = mix(water, vec3(.35,.52,.75), fresnel);
            float spec = max(dot(reflect(-uSun,n), view), 0.);
            col += vec3(1.,.62,.3) * (pow(spec,180.)*5. + pow(spec,18.)*.25);
            float foam = smoothstep(.66,.82, fbm(vec2(p.x*.5, p.y*.07+uTime*.9)));
            col = mix(col, vec3(.75,.88,.9), foam*.6);
            float d = distance(cameraPosition, vWorld)*.0028;
            gl_FragColor = vec4(mix(col, uFog, 1.-exp(-d*d)), 1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`}
      />
    </mesh>
  );
}

function Mist({ count }: { count: number }) {
  const group = useRef<THREE.Group>(null);
  const materials = useMemo(
    () =>
      Array.from({ length: count }, (_, i) =>
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          uniforms: { uTime: { value: 0 }, uSeed: { value: i * 7.31 } },
          vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
          fragmentShader: /* glsl */ `
            uniform float uTime, uSeed; varying vec2 vUv;
            ${NOISE}
            void main(){
              float edge = smoothstep(.5,.1,length(vUv-.5));
              float a = smoothstep(.38,.75, fbm(vUv*vec2(5.,3.)+vec2(uTime*.04+uSeed, uSeed)));
              gl_FragColor = vec4(mix(vec3(.62,.72,.86), vec3(1.,.83,.68), 1.-vUv.x), a*edge*.42);
              #include <colorspace_fragment>
            }`,
        }),
      ),
    [count],
  );
  useLayoutEffect(() => () => materials.forEach((m) => m.dispose()), [materials]);
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05) * useJourneyStore.getState().timeScale.current;
    materials.forEach((m) => { m.uniforms.uTime!.value += dt; });
    group.current?.children.forEach((c, i) => {
      c.position.x = (hash(i, 1) - 0.5) * 80 + Math.sin(state.clock.elapsedTime * 0.05 + i) * 12;
    });
  });
  return (
    <group ref={group}>
      {materials.map((m, i) => (
        <mesh key={i} material={m} rotation-x={-Math.PI / 2} position={[0, -62 + hash(i, 2) * 24, 80 - hash(i, 3) * 280]}>
          <planeGeometry args={[130, 80]} />
        </mesh>
      ))}
    </group>
  );
}

/** Dawn sky dome, also baked into the environment map for glass and steel reflections. */
function Sky() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: { uSun: { value: SUN }, uFog: { value: FOG } },
        vertexShader: `varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uSun, uFog; varying vec3 vDir;
          void main(){
            vec3 d = normalize(vDir); float s = max(dot(d,uSun),0.);
            vec3 col = mix(uFog, vec3(.05,.13,.33), pow(max(d.y,0.), .55));
            col += vec3(1.,.45,.18)*pow(s,6.)*.6 + vec3(1.,.85,.6)*pow(s,500.)*4.;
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
    const dome = new THREE.SphereGeometry(50, 32, 16);
    bake.add(new THREE.Mesh(dome, material));
    const target = pmrem.fromScene(bake);
    const previous = scene.environment;
    scene.environment = target.texture;
    return () => {
      scene.environment = previous;
      target.dispose();
      pmrem.dispose();
      dome.dispose();
    };
  }, [gl, scene, material]);
  return (
    <mesh material={material} frustumCulled={false}>
      <sphereGeometry args={[700, 32, 16]} />
    </mesh>
  );
}

function DirectorRig({ stations, train }: { stations: readonly StationConfig[]; train: RefObject<THREE.Group | null> }) {
  useDirector(stations, train);
  return null;
}

/** Mount inside <Canvas shadows>. `stations` must be a stable reference. */
export function ChenabBridge({ stations = DEFAULT_STATIONS }: { stations?: readonly StationConfig[] }) {
  const tier = useJourneyStore((s) => s.qualityTier);
  const { mist, grid, shadow } = DENSITY[tier];
  const train = useRef<THREE.Group>(null);
  const track = useMemo(() => createCurve(CHENAB_STATION.trainPoints), []);

  return (
    <>
      {/* Keep first: the train articulates from the pose set here. */}
      <DirectorRig stations={stations} train={train} />
      <fogExp2 attach="fog" args={[FOG, 0.0028]} />
      <Sky />
      <hemisphereLight args={['#8fb4ff', '#3a2c24', 0.8]} />
      <directionalLight
        key={tier}
        position={SUN.clone().multiplyScalar(220)}
        color="#ffbd7a"
        intensity={2.8}
        castShadow={shadow > 0}
        shadow-mapSize={[shadow || 512, shadow || 512]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.6}
      >
        <orthographicCamera attach="shadow-camera" args={[-130, 130, 90, -90, 20, 480]} />
      </directionalLight>
      <Terrain grid={grid} />
      <River />
      <Bridge track={track} />
      <Mist count={mist} />
      <VandeBharatTrain ref={train} curve={track} />
    </>
  );
}
