import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { StationConfig } from '../types/journey';
import { useJourneyStore, type QualityTier } from '../state/useJourneyStore';
import { useDirector } from '../engine/Director';
import { createCurve } from '../engine/SplineRail';
import { VandeBharatTrain } from '../engine/VandeBharatTrain';

export const DUDHSAGAR_STATION: StationConfig = {
  id: 5,
  month: 'MAY',
  biome: 'western-ghats',
  title: 'Through the sea of milk',
  location: 'Dudhsagar Falls, Braganza Ghat, Goa',
  durationSec: 32,
  slowMoAt: 0.48,
  highlight: 'Face to face with the falls',
  audioStem: 'may-dudhsagar',
  cameraFov: [54, 48],
  trainPoints: [[-195, 0, 30], [-125, 0, 34], [-58, 0, 6], [0, 0, 7], [58, 0, 32], [125, 0, 24], [195, 0, -8]],
  // Out of the mist, low under the arches, then a rising sweep to the far side.
  cameraPoints: [[-138, -6, 74], [-78, -25, 72], [-14, -22, 94], [48, -2, 98], [105, 24, 80], [138, 25, 52]],
  prompts: [
    { id: 'may-time', key: 'dailyPlayTime', question: 'Hours you play each day?', input: 'number', min: 0, max: 24 },
    { id: 'may-exp', key: 'experience', question: 'Your best moment in sport?', input: 'text' },
  ],
};
const DEFAULT_STATIONS: readonly StationConfig[] = [DUDHSAGAR_STATION];

const SUN = new THREE.Vector3(0.45, 0.65, 0.62).normalize();
const HAZE = new THREE.Color('#9dbca6');
const FLOOR = -72;
const TOP = 135;
const DENSITY: Record<QualityTier, { trees: number; mist: number; spray: number; shadow: number }> = {
  high: { trees: 7000, mist: 18, spray: 3000, shadow: 2048 },
  medium: { trees: 3800, mist: 11, spray: 1400, shadow: 1024 },
  low: { trees: 1600, mist: 5, spray: 500, shadow: 0 },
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

const fallsCentre = (y: number): number => Math.sin(y * 0.035) * 7;
const fallsWidth = (y: number): number => lerp(46, 11, smoothstep(y, -55, 105));
/** Depth of the basalt face: tiered ledges, crags, and side walls that wrap forward. */
function cliffZ(x: number, y: number): number {
  const ledges = 9 * (smoothstep(y, 66, 74) + smoothstep(y, 21, 29)) - 8 * (1 - smoothstep(y, -29, -21));
  const wet = smoothstep(Math.abs(x - fallsCentre(y)), fallsWidth(y) * 0.5, fallsWidth(y));
  // Columnar joints: stretched vertically.
  const crags = (noise(x * 0.11, y * 0.025) - 0.5) * 12 + (noise(x * 0.3, y * 0.12) - 0.5) * 3;
  return -28 - ledges + crags * (0.2 + 0.8 * wet) + smoothstep(Math.abs(x), 125, 230) * 100;
}

const NOISE = /* glsl */ `
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<4;i++){ v+=a*noise(p); p*=2.03; a*=0.5; } return v; }
`;
const UV_VERT = /* glsl */ `
varying vec2 vUv; varying vec3 vWorld;
void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }
`;

function useDilatedTime(uniform: { value: number }) {
  useFrame((_, delta) => {
    uniform.value += Math.min(delta, 0.05) * useJourneyStore.getState().timeScale.current;
  });
}

function Cliff() {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(540, TOP - FLOOR + 10, 270, 130);
    g.translate(0, (TOP + FLOOR) / 2 - 5, 0);
    const p = g.getAttribute('position');
    const colours: number[] = [];
    const c = new THREE.Color(), basalt = new THREE.Color('#34363a'), wet = new THREE.Color('#0f1416');
    const moss = new THREE.Color('#1f4a22');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      p.setZ(i, cliffZ(x, y));
      const dry = smoothstep(Math.abs(x - fallsCentre(y)), fallsWidth(y) * 0.5, fallsWidth(y) * 1.3);
      c.copy(wet).lerp(basalt, dry * (0.4 + noise(x * 0.2, y * 0.04)));
      c.lerp(moss, dry * smoothstep(noise(x * 0.04, y * 0.07), 0.36, 0.62));
      colours.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <group>
      <mesh geometry={geometry} receiveShadow>
        <meshStandardMaterial vertexColors flatShading roughness={0.85} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, FLOOR - 1, 60]} receiveShadow>
        <planeGeometry args={[540, 320]} />
        <meshStandardMaterial color="#14301a" roughness={1} />
      </mesh>
    </group>
  );
}

function Canopy({ count }: { count: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const o = new THREE.Object3D();
    const colour = new THREE.Color();
    let n = 0;
    for (let i = 0; n < count && i < count * 3; i++) {
      const floor = i % 4 === 0;
      const x = (rand(i, 1) - 0.5) * 520;
      const y = floor ? FLOOR + rand(i, 2) * 4 : FLOOR + rand(i, 2) * (TOP - FLOOR);
      const z = floor ? -20 + rand(i, 3) * 120 : cliffZ(x, y) + 0.8;
      const inFalls = Math.abs(x - fallsCentre(y)) < fallsWidth(y) * 0.75 && z < 0;
      const onTrack = Math.abs(x) > 140 && y > -12 && y < 14;
      const bare = !floor && noise(x * 0.04, y * 0.07) < 0.4;
      if (inFalls || onTrack || bare) continue;
      const s = 1.4 + rand(i, 4) * 2.6;
      o.position.set(x, y, z);
      o.scale.set(s, s * 0.75, s * 0.8);
      o.rotation.set(rand(i, 5) * 3, rand(i, 6) * 6, 0);
      o.updateMatrix();
      m.setMatrixAt(n, o.matrix);
      m.setColorAt(n, colour.setHSL(0.27 + rand(i, 7) * 0.12, 0.55, 0.1 + rand(i, 8) * 0.14));
      n++;
    }
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [count]);
  return (
    <instancedMesh key={count} ref={mesh} args={[undefined, undefined, count]} receiveShadow>
      <icosahedronGeometry args={[1, 1]} />
      <meshStandardMaterial flatShading roughness={0.9} />
    </instancedMesh>
  );
}

/** Falls ribbon draped over the ledges, plus the churning pool at its foot. */
function Water() {
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uFog: { value: HAZE } }), []);
  useDilatedTime(uniforms.uTime);
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1, 48, 200);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const y = lerp(FLOOR, 112, p.getY(i) + 0.5);
      const x = fallsCentre(y) + p.getX(i) * fallsWidth(y);
      p.setXYZ(i, x, y, cliffZ(x, y) + 2.2 + Math.cos(p.getX(i) * Math.PI) * 2);
    }
    return g;
  }, []);
  return (
    <group>
      <mesh geometry={geometry} frustumCulled={false}>
        <shaderMaterial
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
          ref={share(uniforms)}
          vertexShader={UV_VERT}
          fragmentShader={/* glsl */ `
            uniform float uTime; uniform vec3 uFog; varying vec2 vUv; varying vec3 vWorld;
            ${NOISE}
            void main(){
              float warp = fbm(vec2(vUv.x*6., vUv.y*9. + uTime*1.4));
              float streak = fbm(vec2(vUv.x*34. + warp*2., vUv.y*11. + uTime*3.2));
              float threads = fbm(vec2(vUv.x*9. + warp, vUv.y*2.5 + uTime*.45));
              float y = vWorld.y;
              float ledge = exp(-abs(y-69.)*.16) + exp(-abs(y-22.)*.16) + exp(-abs(y+28.)*.12);
              float base = smoothstep(-42., -70., y);
              float foam = clamp(smoothstep(.3,.72,streak) + ledge*warp + base, 0., 1.);
              float edge = smoothstep(0., .2, vUv.x + (warp-.5)*.25) * smoothstep(0., .2, 1.-vUv.x + (streak-.5)*.25);
              float alpha = edge * clamp(smoothstep(.28,.55,threads)*.75 + foam*.7 + base, 0., 1.);
              vec3 col = mix(vec3(.16,.38,.36), vec3(1.,.98,.93), foam);
              col += vec3(1.,.85,.55) * step(.82, noise(vWorld.xy*1.7 + vec2(0., uTime*14.))) * foam * .5;
              float d = distance(cameraPosition, vWorld)*.0025;
              gl_FragColor = vec4(mix(col, uFog, 1.-exp(-d*d)), alpha);
              #include <tonemapping_fragment>
              #include <colorspace_fragment>
            }`}
        />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, FLOOR, -6]}>
        <circleGeometry args={[46, 64]} />
        <shaderMaterial
          ref={share(uniforms)}
          vertexShader={UV_VERT}
          fragmentShader={/* glsl */ `
            uniform float uTime; varying vec2 vUv;
            ${NOISE}
            void main(){
              vec2 c = vUv - .5; float r = length(c)*2.;
              float churn = fbm(c*26. - normalize(c+.0001)*uTime*2.2);
              float foam = smoothstep(.95,.1, r + (churn-.5)*.9);
              gl_FragColor = vec4(mix(vec3(.01,.11,.09), vec3(.85,.93,.9), foam), 1.);
              #include <colorspace_fragment>
            }`}
        />
      </mesh>
    </group>
  );
}

function Spray({ count }: { count: number }) {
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
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        ref={share(uniforms)}
        vertexShader={/* glsl */ `
          uniform float uTime; varying float vAlpha;
          void main(){
            float life = fract(position.y + uTime*(.18+position.z*.16));
            float angle = position.x*6.2831;
            float reach = 8. + life*34.*position.z;
            vec3 p = vec3(cos(angle)*reach, ${FLOOR}.0 + sin(life*3.14159)*(10.+position.z*30.), -14. + sin(angle)*reach*.5);
            vec4 mv = modelViewMatrix*vec4(p,1.);
            vAlpha = (1.-life)*.4;
            gl_PointSize = clamp((160.+position.y*260.)/-mv.z, 1., 22.);
            gl_Position = projectionMatrix*mv;
          }`}
        fragmentShader={/* glsl */ `
          varying float vAlpha;
          void main(){ gl_FragColor = vec4(1.,.95,.82, smoothstep(.5,0.,length(gl_PointCoord-.5))*vAlpha); }`}
      />
    </points>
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
      <meshStandardMaterial color={color} metalness={metalness} roughness={0.75} />
    </instancedMesh>
  );
}

const BAY = 15;
/** One masonry bay: a slab with a semicircular arch opening, running along +Z. */
function archBay(): THREE.BufferGeometry {
  const half = BAY / 2 + 0.15, r = 5.8, spring = -8.4, foot = -26;
  const s = new THREE.Shape();
  s.moveTo(-half, foot);
  s.lineTo(-half, -0.9);
  s.lineTo(half, -0.9);
  s.lineTo(half, foot);
  s.lineTo(r, foot);
  s.lineTo(r, spring);
  s.absarc(0, spring, r, 0, Math.PI, false);
  s.lineTo(-r, foot);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 7.6, bevelEnabled: false, curveSegments: 20 })
    .translate(0, 0, -3.8)
    .rotateY(Math.PI / 2);
}

function masonry(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#4d4438';
  g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    for (let col = -1; col < 4; col++) {
      g.fillStyle = `hsl(${28 + rand(row, col) * 16} 22% ${38 + rand(col, row) * 20}%)`;
      g.fillRect(col * 64 + (row % 2) * 32 + 2, row * 32 + 2, 60, 28);
    }
  }
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 9, 1 / 9);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Viaduct({ track }: { track: THREE.CatmullRomCurve3 }) {
  const bays = useRef<THREE.InstancedMesh>(null);
  const bay = useMemo(archBay, []);
  const stone = useMemo(masonry, []);
  useLayoutEffect(() => () => { bay.dispose(); stone.dispose(); }, [bay, stone]);
  const count = Math.floor(track.getLength() / BAY);

  const { piers, parapet, ballast, timber, masts, lines } = useMemo(() => {
    const piers: Beam[] = [], parapet: Beam[] = [], ballast: Beam[] = [], timber: Beam[] = [], masts: Beam[] = [];
    const length = track.getLength();
    const at = (d: number, offset: number, y: number) => {
      const u = clamp(d / length, 0, 1);
      const t = track.getTangentAt(u);
      return track.getPointAt(u).add(v(-t.z * offset, y, t.x * offset));
    };
    for (let d = 0; d < length; d += BAY) {
      piers.push([at(d, 0, FLOOR), at(d, 0, -25.5), 8.6, 5]);
    }
    for (let d = 0; d < length; d += 3) {
      ballast.push([at(d, 0, -0.7), at(d + 3.1, 0, -0.7), 7.4, 0.5]);
      for (const s of [-3.5, 3.5]) parapet.push([at(d, s, 0), at(d + 2.6, s, 0), 0.6, 1]);
    }
    for (let d = 0; d < length; d += 0.9) timber.push([at(d, -1.3, -0.33), at(d, 1.3, -0.33), 0.28, 0.18]);
    for (let d = 3; d < length; d += 18) {
      masts.push([at(d, -3.1, -0.5), at(d, -3.1, 6.8), 0.26, 0.26]);
      masts.push([at(d, -3.1, 6.3), at(d, 0.3, 6.3), 0.12, 0.12]);
      masts.push([at(d, -3.1, 5.1), at(d, 0, 5.62), 0.08, 0.08]);
    }
    const lines = ([[-0.83, -0.12, 0.11], [0.83, -0.12, 0.11], [0, 5.6, 0.035]] as const).map(
      ([offset, y, radius]) =>
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(Array.from({ length: 160 }, (_, i) => at((i / 159) * length, offset, y))),
          640, radius, 6,
        ),
    );
    return { piers, parapet, ballast, timber, masts, lines };
  }, [track]);

  useLayoutEffect(() => {
    const m = bays.current;
    if (!m) return;
    const o = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const u = ((i + 0.5) * BAY) / track.getLength();
      o.position.copy(track.getPointAt(u));
      o.rotation.y = Math.atan2(track.getTangentAt(u).x, track.getTangentAt(u).z);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [track, count]);

  return (
    <group>
      <instancedMesh ref={bays} args={[bay, undefined, count]} castShadow receiveShadow>
        <meshStandardMaterial map={stone} roughness={0.9} />
      </instancedMesh>
      <Beams list={piers} color="#6f6454" />
      <Beams list={parapet} color="#9a8c74" />
      <Beams list={ballast} color="#4a443d" />
      <Beams list={timber} color="#2b211a" />
      <Beams list={masts} color="#77838c" metalness={0.6} />
      {lines.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color="#cfd3d6" metalness={0.9} roughness={0.25} />
        </mesh>
      ))}
    </group>
  );
}

function Mist({ count }: { count: number }) {
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  useDilatedTime(uniforms.uTime);
  return (
    <group>
      {Array.from({ length: count }, (_, i) => {
        // The first bank hides the opening shot; the rest rise from the falls and cross the deck.
        const position: [number, number, number] =
          i === 0 ? [-124, -6, 60] : [(rand(i, 1) - 0.5) * 190, -52 + rand(i, 2) * 58, -16 + rand(i, 3) * 66];
        return (
          <mesh key={i} position={position}>
            <planeGeometry args={[70, 34]} />
            <shaderMaterial
              transparent
              depthWrite={false}
              side={THREE.DoubleSide}
              ref={share({ uTime: uniforms.uTime, uSeed: { value: i * 5.17 }, uAlpha: { value: i === 0 ? 0.75 : position[2] > 24 ? 0.16 : 0.32 } })}
              vertexShader={UV_VERT}
              fragmentShader={/* glsl */ `
                uniform float uTime, uSeed, uAlpha; varying vec2 vUv;
                ${NOISE}
                void main(){
                  float edge = smoothstep(.5,.08,length(vUv-.5));
                  float a = smoothstep(.32,.75, fbm(vUv*vec2(4.,3.) + vec2(uTime*.09+uSeed, -uTime*.16)));
                  gl_FragColor = vec4(.86,.93,.85, a*edge*uAlpha);
                  #include <colorspace_fragment>
                }`}
            />
          </mesh>
        );
      })}
    </group>
  );
}

/** Humid sky dome, also baked into the environment for the train's glass. */
function Sky() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: { uHaze: { value: HAZE }, uSun: { value: SUN } },
        vertexShader: `varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uHaze, uSun; varying vec3 vDir;
          void main(){
            vec3 d = normalize(vDir);
            vec3 col = mix(uHaze, vec3(.2,.42,.52), pow(max(d.y,0.), .6));
            col += vec3(1.,.72,.34)*pow(max(dot(d,uSun),0.), 8.)*.7;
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

function DirectorRig({ stations, train }: { stations: readonly StationConfig[]; train: RefObject<THREE.Group | null> }) {
  useDirector(stations, train);
  return null;
}

/** Mount inside <Canvas shadows>. `stations` must be a stable reference. */
export function DudhsagarFalls({ stations = DEFAULT_STATIONS }: { stations?: readonly StationConfig[] }) {
  const tier = useJourneyStore((s) => s.qualityTier);
  const { trees, mist, spray, shadow } = DENSITY[tier];
  const train = useRef<THREE.Group>(null);
  const track = useMemo(() => createCurve(DUDHSAGAR_STATION.trainPoints), []);

  return (
    <>
      {/* Keep first: the train articulates from the pose set here. */}
      <DirectorRig stations={stations} train={train} />
      <fogExp2 attach="fog" args={[HAZE, 0.0025]} />
      <Sky />
      <hemisphereLight args={['#d4f0e0', '#1c3a1e', 1]} />
      <directionalLight
        key={tier}
        position={SUN.clone().multiplyScalar(230)}
        color="#ffdc96"
        intensity={2.7}
        castShadow={shadow > 0}
        shadow-mapSize={[shadow || 512, shadow || 512]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.7}
      >
        <orthographicCamera attach="shadow-camera" args={[-160, 160, 100, -100, 20, 520]} />
      </directionalLight>
      <Cliff />
      <Canopy count={trees} />
      <Water />
      <Viaduct track={track} />
      <Mist key={mist} count={mist} />
      <Spray key={spray} count={spray} />
      <VandeBharatTrain ref={train} curve={track} />
    </>
  );
}
