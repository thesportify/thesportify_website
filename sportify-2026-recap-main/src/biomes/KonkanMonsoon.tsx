import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { StationConfig } from '../types/journey';
import { useJourneyStore, type QualityTier } from '../state/useJourneyStore';
import { useDirector } from '../engine/Director';
import { createCurve } from '../engine/SplineRail';
import { VandeBharatTrain } from '../engine/VandeBharatTrain';

export const KONKAN_STATION: StationConfig = {
  id: 6,
  month: 'JUN',
  biome: 'konkan-monsoon',
  title: 'Into the storm',
  location: 'Konkan Railway, Maharashtra',
  durationSec: 32,
  slowMoAt: 0.5,
  highlight: 'Out of the dark, into the rain',
  audioStem: 'jun-konkan',
  cameraFov: [42, 52],
  trainPoints: [[-160, 0, 0], [-105, 0, 0], [-40, 0, 0], [25, 0, 10], [95, 0, 14], [165, 0, -4], [235, 0, -14]],
  // Push in toward the mouth, pull back as the train bursts out, then run alongside.
  cameraPoints: [[-55, 2, 8], [-74, 2.2, 8.5], [-66, 3, 15], [-40, 4, 23], [0, 7, 34], [60, 9, 41], [125, 15, 38], [190, 21, 30]],
  prompts: [
    { id: 'jun-events', key: 'eventsCount', question: 'Events you have played?', input: 'number', min: 0, max: 200 },
    { id: 'jun-goals', key: 'goalsPct', question: 'Goals you reached this year?', input: 'range', min: 0, max: 100 },
  ],
};
const DEFAULT_STATIONS: readonly StationConfig[] = [KONKAN_STATION];

const PORTAL_X = -95;
const SPRING = 3.2;
const STORM = new THREE.Color('#546576');
const DENSITY: Record<QualityTier, { rain: number; clouds: number; shadow: number }> = {
  high: { rain: 11000, clouds: 18, shadow: 2048 },
  medium: { rain: 5500, clouds: 11, shadow: 1024 },
  low: { rain: 2000, clouds: 5, shadow: 0 },
};
const { clamp, smoothstep, lerp } = THREE.MathUtils;

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const rand = (i: number, k: number): number => {
  const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
/** Assigns shared uniform objects; R3F's `uniforms` prop would copy them and freeze animation. */
const share = (uniforms: THREE.ShaderMaterial['uniforms']) => (m: THREE.ShaderMaterial | null) => {
  if (m && !m.userData.shared) {
    m.uniforms = uniforms;
    m.userData.shared = true;
  }
};

function noise(x: number, y: number): number {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = smoothstep(x - ix, 0, 1), fy = smoothstep(y - iy, 0, 1);
  return lerp(lerp(rand(ix, iy), rand(ix + 1, iy), fx), lerp(rand(ix, iy + 1), rand(ix + 1, iy + 1), fx), fy);
}

/** Scene time and a single soft lightning pulse, both slowed by time dilation. */
const weather = { time: { value: 0 }, flash: { value: 0 } };

function WeatherClock() {
  const still = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  useLayoutEffect(() => { weather.time.value = 0; }, []);
  useFrame((_, delta) => {
    weather.time.value += Math.min(delta, 0.05) * useJourneyStore.getState().timeScale.current;
    // One gaussian swell every 13 s: no flicker, no repeats.
    const since = (weather.time.value % 13) - 7;
    weather.flash.value = still ? 0 : Math.exp(-((since / 0.16) ** 2));
  });
  return null;
}

/** Horseshoe outline in (x = across, y = up). */
function horseshoe(radius: number, foot = -0.8): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-radius, foot);
  s.lineTo(radius, foot);
  s.lineTo(radius, SPRING);
  s.absarc(0, SPRING, radius, 0, Math.PI, false);
  s.closePath();
  return s;
}

function Tunnel() {
  const { ring, lining, veil } = useMemo(() => {
    const outer = horseshoe(6.5);
    outer.holes.push(horseshoe(4.6, -0.6));
    return {
      ring: new THREE.ExtrudeGeometry(outer, { depth: 4, bevelSize: 0.2, bevelThickness: 0.2, curveSegments: 32 }).rotateY(Math.PI / 2),
      lining: new THREE.ExtrudeGeometry(horseshoe(4.65), { depth: 185, bevelEnabled: false, curveSegments: 32 }).rotateY(Math.PI / 2),
      veil: new THREE.ShapeGeometry(horseshoe(4.65), 32).rotateY(Math.PI / 2),
    };
  }, []);
  useLayoutEffect(() => () => { ring.dispose(); lining.dispose(); veil.dispose(); }, [ring, lining, veil]);
  const stones = Array.from({ length: 19 }, (_, i) => (i / 18) * Math.PI);
  return (
    <group>
      <mesh geometry={ring} position-x={PORTAL_X - 2} castShadow receiveShadow>
        <meshStandardMaterial color="#6d726f" roughness={0.28} metalness={0.2} />
      </mesh>
      {stones.map((a, i) => (
        <mesh key={i} position={[PORTAL_X + 2.4, SPRING + Math.sin(a) * 5.6, Math.cos(a) * 5.6]} rotation-x={Math.PI / 2 - a}>
          <boxGeometry args={[0.7, i === 9 ? 2.3 : 1.7, 0.86]} />
          <meshStandardMaterial color={i % 2 ? '#7a807c' : '#5c625f'} roughness={0.22} metalness={0.2} />
        </mesh>
      ))}
      <mesh position={[PORTAL_X + 0.8, 11.3, 0]} castShadow>
        <boxGeometry args={[4, 1.6, 17]} />
        <meshStandardMaterial color="#565c59" roughness={0.25} metalness={0.2} />
      </mesh>
      {[-7.4, 7.4].map((z) => (
        <mesh key={z} position={[PORTAL_X + 0.6, 4.6, z]} castShadow>
          <boxGeometry args={[3.6, 12, 1.9]} />
          <meshStandardMaterial color="#565c59" roughness={0.25} metalness={0.2} />
        </mesh>
      ))}
      <mesh geometry={lining} position-x={PORTAL_X - 187}>
        <meshBasicMaterial color="#010203" side={THREE.BackSide} fog={false} />
      </mesh>
      {/* Layered shadow: the train brightens as it passes through each veil. */}
      {[1.5, 4, 7.5, 12, 18].map((depth) => (
        <mesh key={depth} geometry={veil} position-x={PORTAL_X - depth}>
          <meshBasicMaterial color="#000000" transparent opacity={0.45} depthWrite={false} side={THREE.DoubleSide} fog={false} />
        </mesh>
      ))}
    </group>
  );
}

/** Wet basalt wall holding the portal, wrapping round behind the viaduct. */
function Cliff() {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(320, 180, 256, 144).rotateY(Math.PI / 2);
    g.translate(0, 25, -30);
    const p = g.getAttribute('position');
    const colours: number[] = [];
    const c = new THREE.Color(), slate = new THREE.Color('#222d31');
    const black = new THREE.Color('#0b1012'), moss = new THREE.Color('#0f4232');
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), z = p.getZ(i);
      const clear = smoothstep(Math.hypot(z, y - 3), 8, 22);
      const crags = (noise(z * 0.09, y * 0.04) - 0.5) * 15 + (noise(z * 0.28, y * 0.2) - 0.5) * 4;
      const wrap = smoothstep(-z, 45, 170) * 150 - smoothstep(z, 40, 120) * 35;
      p.setX(i, PORTAL_X - 0.6 + crags * clear + wrap - smoothstep(y, 16, 100) * 42);
      c.copy(black).lerp(slate, noise(z * 0.2, y * 0.05));
      c.lerp(moss, smoothstep(noise(z * 0.05, y * 0.09), 0.4, 0.68));
      colours.push(c.r, c.g, c.b);
    }
    // Cut the mouth out of the wall; the portal ring hides the stepped edge.
    const index = g.getIndex()!;
    const kept: number[] = [];
    for (let i = 0; i < index.count; i += 3) {
      const tri = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
      const y = tri.reduce((sum, k) => sum + p.getY(k), 0) / 3;
      const z = tri.reduce((sum, k) => sum + p.getZ(k), 0) / 3;
      const inside = y > -1 && (y < SPRING ? Math.abs(z) < 5.4 : Math.hypot(z, y - SPRING) < 5.4);
      if (!inside) kept.push(...tri);
    }
    g.setIndex(kept);
    g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial vertexColors flatShading roughness={0.26} metalness={0.3} side={THREE.DoubleSide} />
    </mesh>
  );
}

function Valley() {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(800, 640, 160, 128).rotateX(-Math.PI / 2);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const n = noise(x * 0.025, z * 0.025) * 0.7 + noise(x * 0.09, z * 0.09) * 0.3;
      const ridge = smoothstep(-z, 80, 240) * 100 + smoothstep(z, 140, 280) * 60;
      p.setY(i, -68 + n * 20 + ridge * n);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial color="#10382a" flatShading roughness={0.55} />
    </mesh>
  );
}

/** [from, to, width, height] */
type Beam = readonly [THREE.Vector3, THREE.Vector3, number, number];

function Beams({ list, color, metalness = 0.25, roughness = 0.25, taper = false }: { list: readonly Beam[]; color: string; metalness?: number; roughness?: number; taper?: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(
    // Rotated so local +Z runs from "from" to "to"; tapered piers are wide at the foot.
    () => (taper ? new THREE.CylinderGeometry(0.34, 0.55, 1, 24).rotateX(Math.PI / 2) : new THREE.BoxGeometry()),
    [taper],
  );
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
    <instancedMesh ref={mesh} args={[geometry, undefined, list.length]} castShadow receiveShadow>
      <meshStandardMaterial color={color} metalness={metalness} roughness={roughness} />
    </instancedMesh>
  );
}

function Viaduct({ track }: { track: THREE.CatmullRomCurve3 }) {
  const { piers, concrete, ballast, timber, steel, lines } = useMemo(() => {
    const piers: Beam[] = [], concrete: Beam[] = [], ballast: Beam[] = [], timber: Beam[] = [], steel: Beam[] = [];
    const length = track.getLength();
    const at = (d: number, offset: number, y: number) => {
      const u = clamp(d / length, 0, 1);
      const t = track.getTangentAt(u);
      return track.getPointAt(u).add(v(-t.z * offset, y, t.x * offset));
    };
    for (let d = 0; d < length; d += 3) {
      ballast.push([at(d, 0, -0.7), at(d + 3.1, 0, -0.7), 7.2, 0.5]);
      concrete.push([at(d, 0, -2), at(d + 3.1, 0, -2), 5, 2.2]);
      if (at(d, 0, 0).x < PORTAL_X + 3) continue;
      for (const s of [-3.4, 3.4]) {
        steel.push([at(d, s, -0.5), at(d, s, 0.85), 0.11, 0.11]);
        for (const y of [0.3, 0.85]) steel.push([at(d, s, y), at(d + 3, s, y), 0.08, 0.08]);
      }
    }
    for (let d = 0; d < length; d += 0.9) timber.push([at(d, -1.3, -0.33), at(d, 1.3, -0.33), 0.28, 0.18]);
    for (let d = 8; d < length; d += 19) {
      if (at(d, 0, 0).x < PORTAL_X + 8) continue;
      piers.push([at(d, 0, -70), at(d, 0, -4.2), 8, 8]);
      concrete.push([at(d - 2.6, 0, -3.6), at(d + 2.6, 0, -3.6), 7.4, 1.3]);
      steel.push([at(d, -3.1, -0.5), at(d, -3.1, 6.8), 0.26, 0.26]);
      steel.push([at(d, -3.1, 6.3), at(d, 0.3, 6.3), 0.12, 0.12]);
      steel.push([at(d, -3.1, 5.1), at(d, 0, 5.62), 0.08, 0.08]);
    }
    const lines = ([[-0.83, -0.12, 0.11], [0.83, -0.12, 0.11], [0, 5.6, 0.035]] as const).map(
      ([offset, y, radius]) =>
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(Array.from({ length: 160 }, (_, i) => at((i / 159) * length, offset, y))),
          640, radius, 6,
        ),
    );
    return { piers, concrete, ballast, timber, steel, lines };
  }, [track]);

  return (
    <group>
      <Beams list={piers} color="#68716f" taper />
      <Beams list={concrete} color="#767e7c" />
      <Beams list={ballast} color="#1d2224" roughness={0.45} />
      <Beams list={timber} color="#17120f" />
      <Beams list={steel} color="#7d8b94" metalness={0.8} />
      {lines.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color="#c8d2da" metalness={1} roughness={0.12} />
        </mesh>
      ))}
    </group>
  );
}

/** Streaks wrapped in a box that travels with the camera. */
function Rain({ count }: { count: number }) {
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
  const uniforms = useMemo(() => ({ uTime: weather.time, uFlash: weather.flash }), []);
  return (
    <lineSegments geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        transparent
        depthWrite={false}
        ref={share(uniforms)}
        vertexShader={/* glsl */ `
          attribute float aEnd; uniform float uTime; varying float vAlpha;
          void main(){
            vec3 box = vec3(70., 44., 70.);
            vec3 vel = vec3(-11., -46. - position.x*14., 4.);
            vec3 p = mod(position*box + vel*uTime - cameraPosition, box) - box*.5 + cameraPosition;
            p -= normalize(vel) * aEnd * (1.1 + position.z);
            float near = smoothstep(2., 9., distance(p, cameraPosition));
            vAlpha = (1. - aEnd*.85) * near * step(${PORTAL_X}.0, p.x) * .5;
            gl_Position = projectionMatrix * viewMatrix * vec4(p,1.);
          }`}
        fragmentShader={/* glsl */ `
          uniform float uFlash; varying float vAlpha;
          void main(){ gl_FragColor = vec4(vec3(.7,.8,.9) + uFlash*.3, vAlpha); }`}
      />
    </lineSegments>
  );
}

function Clouds({ count }: { count: number }) {
  const group = useRef<THREE.Group>(null);
  useFrame(() => {
    group.current?.children.forEach((c, i) => {
      c.position.x = -20 + rand(i, 1) * 230 + Math.sin(weather.time.value * 0.06 + i) * 18;
    });
  });
  return (
    <group ref={group}>
      {Array.from({ length: count }, (_, i) => {
        const low = i % 3 !== 0;
        return (
          <mesh key={i} rotation-x={-Math.PI / 2} position={[0, low ? -48 + rand(i, 2) * 30 : 44 + rand(i, 2) * 25, 70 - rand(i, 3) * 200]}>
            <planeGeometry args={[150, 100]} />
            <shaderMaterial
              transparent
              depthWrite={false}
              side={THREE.DoubleSide}
              ref={share({ uTime: weather.time, uFlash: weather.flash, uSeed: { value: i * 4.7 } })}
              vertexShader={`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`}
              fragmentShader={/* glsl */ `
                uniform float uTime, uFlash, uSeed; varying vec2 vUv;
                float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
                float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
                  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
                void main(){
                  vec2 p = vUv*vec2(5.,4.) + vec2(uTime*.07 + uSeed, uSeed);
                  float n = noise(p)*.6 + noise(p*2.3)*.28 + noise(p*5.1)*.12;
                  float a = smoothstep(.34,.72,n) * smoothstep(.5,.1,length(vUv-.5));
                  gl_FragColor = vec4(vec3(.23,.29,.36) + uFlash*.25, a*.6);
                  #include <colorspace_fragment>
                }`}
            />
          </mesh>
        );
      })}
    </group>
  );
}

/** Beams, lens glow and livery-coloured spill that ride with the train and flare at the exit. */
function TrainGlow({ train }: { train: RefObject<THREE.Group | null> }) {
  const group = useRef<THREE.Group>(null);
  const glow = useRef<THREE.Sprite>(null);
  const lamp = useRef<THREE.PointLight>(null);
  const uniforms = useMemo(() => ({ uPower: { value: 0.2 } }), []);
  const cone = useMemo(() => new THREE.ConeGeometry(5.5, 38, 32, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 19), []);
  const halo = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const g = canvas.getContext('2d')!;
    const fade = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    fade.addColorStop(0, 'rgba(255,244,214,1)');
    fade.addColorStop(0.25, 'rgba(255,200,120,0.45)');
    fade.addColorStop(1, 'rgba(255,170,80,0)');
    g.fillStyle = fade;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(canvas);
  }, []);
  useLayoutEffect(() => () => { cone.dispose(); halo.dispose(); }, [cone, halo]);
  useFrame(() => {
    if (!group.current || !train.current) return;
    group.current.position.copy(train.current.position);
    group.current.quaternion.copy(train.current.quaternion);
    const p = useJourneyStore.getState().stationProgress;
    const flare = smoothstep(p, 0.07, 0.15) * (1 - smoothstep(p, 0.2, 0.32));
    uniforms.uPower.value = 0.16 + flare * 0.2;
    glow.current?.scale.setScalar(4 + flare * 9);
    if (lamp.current) lamp.current.intensity = 60 + flare * 240;
  });
  return (
    <group ref={group}>
      {[-0.55, 0.55].map((x) => (
        <mesh key={x} geometry={cone} position={[x, 1.25, 7]} frustumCulled={false}>
          <shaderMaterial
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            ref={share(uniforms)}
            vertexShader={/* glsl */ `
              varying float vAlong, vFace;
              void main(){
                vAlong = position.z/38.;
                vec4 mv = modelViewMatrix*vec4(position,1.);
                vFace = abs(dot(normalize(normalMatrix*normal), normalize(-mv.xyz)));
                gl_Position = projectionMatrix*mv;
              }`}
            fragmentShader={/* glsl */ `
              uniform float uPower; varying float vAlong, vFace;
              void main(){ gl_FragColor = vec4(1.,.82,.55, uPower*pow(1.-vAlong,1.6)*vFace*vFace); }`}
          />
        </mesh>
      ))}
      <sprite ref={glow} position={[0, 1.3, 7.3]}>
        <spriteMaterial map={halo} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <pointLight ref={lamp} position={[0, 2.4, 11]} color="#ffcf8a" distance={45} />
      <pointLight position={[4, 1.8, -4]} color="#ff7a14" intensity={35} distance={16} />
      <pointLight position={[-4, 1.8, -16]} color="#2f5cff" intensity={45} distance={18} />
    </group>
  );
}

/** Storm dome, also baked into the environment so wet surfaces have something to mirror. */
function Sky() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: { uHaze: { value: STORM }, uFlash: weather.flash },
        vertexShader: `varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uHaze; uniform float uFlash; varying vec3 vDir;
          void main(){
            vec3 d = normalize(vDir);
            vec3 col = mix(uHaze, vec3(.035,.055,.09), pow(max(d.y,0.), .45));
            col += sin(d.x*7. + sin(d.z*5.)*2.) * sin(d.z*9. + d.y*11.) * .025;
            col += uFlash * vec3(.35,.4,.55) * pow(max(dot(d, normalize(vec3(.5,.25,-1.))),0.), 6.);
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
  return (
    <mesh material={material} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[700, 32, 16]} />
    </mesh>
  );
}

function Lightning() {
  const light = useRef<THREE.DirectionalLight>(null);
  useFrame(() => {
    if (light.current) light.current.intensity = weather.flash.value * 2.2;
  });
  return <directionalLight ref={light} position={[60, 80, -140]} color="#cdd9ff" intensity={0} />;
}

function DirectorRig({ stations, train }: { stations: readonly StationConfig[]; train: RefObject<THREE.Group | null> }) {
  useDirector(stations, train);
  return null;
}

/** Mount inside <Canvas shadows>. `stations` must be a stable reference. */
export function KonkanMonsoon({ stations = DEFAULT_STATIONS }: { stations?: readonly StationConfig[] }) {
  const tier = useJourneyStore((s) => s.qualityTier);
  const { rain, clouds, shadow } = DENSITY[tier];
  const train = useRef<THREE.Group>(null);
  const track = useMemo(() => createCurve(KONKAN_STATION.trainPoints), []);

  return (
    <>
      {/* Keep first: the train and its glow read the pose set here. */}
      <DirectorRig stations={stations} train={train} />
      <WeatherClock />
      <fogExp2 attach="fog" args={[STORM, 0.0065]} />
      <Sky />
      <hemisphereLight args={['#8ea6c4', '#0c1c18', 0.9]} />
      <directionalLight
        key={tier}
        position={[60, 110, 70]}
        color="#a9bdd6"
        intensity={1.1}
        castShadow={shadow > 0}
        shadow-mapSize={[shadow || 512, shadow || 512]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.6}
      >
        <orthographicCamera attach="shadow-camera" args={[-160, 160, 90, -90, 20, 400]} />
      </directionalLight>
      <Lightning />
      <Cliff />
      <Tunnel />
      <Valley />
      <Viaduct track={track} />
      <Clouds key={clouds} count={clouds} />
      <Rain key={rain} count={rain} />
      <VandeBharatTrain ref={train} curve={track} />
      <TrainGlow train={train} />
    </>
  );
}
