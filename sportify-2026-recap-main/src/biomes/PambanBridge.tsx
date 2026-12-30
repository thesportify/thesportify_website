import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { StationConfig } from '../types/journey';
import { useJourneyStore, type QualityTier } from '../state/useJourneyStore';
import { useDirector } from '../engine/Director';
import { createCurve } from '../engine/SplineRail';
import { VandeBharatTrain } from '../engine/VandeBharatTrain';

export const PAMBAN_STATION: StationConfig = {
  id: 3,
  month: 'MAR',
  biome: 'coastal-sea',
  title: 'Across the open sea',
  location: 'Pamban Bridge, Rameswaram, Tamil Nadu',
  durationSec: 24,
  slowMoAt: 0.46,
  highlight: 'Full speed over the Palk Strait',
  audioStem: 'mar-pamban',
  cameraFov: [50, 46],
  trainPoints: [[-260, 0, 0], [-130, 0, 0], [0, 0, 0], [130, 0, 0], [260, 0, 0]],
  // Skim the water alongside, then rise past the lift span.
  cameraPoints: [[-232, -2, 27], [-150, -2.2, 23], [-70, -1.8, 22], [4, 3, 29], [78, 12, 35], [158, 16, 40], [245, 13, 44]],
  prompts: [
    { id: 'mar-count', key: 'sportsCount', question: 'How many sports do you play?', input: 'number', min: 0, max: 30 },
    { id: 'mar-won', key: 'everWon', question: 'Have you ever won?', input: 'boolean' },
  ],
};
const DEFAULT_STATIONS: readonly StationConfig[] = [PAMBAN_STATION];

const SUN = new THREE.Vector3(-0.45, 0.58, -0.45).normalize();
const HAZE = new THREE.Color('#bfe2ee');
const SEA_Y = -4.5;
const FOG_DENSITY = 0.0017;
const PIER_GAP = 12;
const TOWER_X = 24;
const DENSITY: Record<QualityTier, { spray: number; sea: [number, number]; shadow: number }> = {
  high: { spray: 2600, sea: [420, 220], shadow: 2048 },
  medium: { spray: 1200, sea: [280, 160], shadow: 1024 },
  low: { spray: 400, sea: [150, 90], shadow: 0 },
};

const rand = (i: number, k: number): number => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const NOISE = /* glsl */ `
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<4;i++){ v+=a*noise(p); p*=2.03; a*=0.5; } return v; }
`;
const SKY_GLSL = /* glsl */ `
vec3 skyColour(vec3 d, vec3 sun, vec3 haze){
  float s = max(dot(d,sun),0.);
  vec3 col = mix(haze, vec3(.04,.3,.72), pow(max(d.y,0.), .5));
  return col + vec3(1.,.82,.52)*pow(s,12.)*.35 + vec3(1.,.95,.82)*pow(s,900.)*5.;
}
`;

/** Assigns shared uniform objects; R3F's `uniforms` prop would copy them and freeze animation. */
const share = (uniforms: THREE.ShaderMaterial['uniforms']) => (m: THREE.ShaderMaterial | null) => {
  if (m && !m.userData.shared) {
    m.uniforms = uniforms;
    m.userData.shared = true;
  }
};

/** Scene time that slows with the Director's time dilation. */
function useDilatedTime(uniform: { value: number }) {
  useFrame((_, delta) => {
    uniform.value += Math.min(delta, 0.05) * useJourneyStore.getState().timeScale.current;
  });
}

/** [from, to, width, height] */
type Beam = readonly [THREE.Vector3, THREE.Vector3, number, number];
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function Beams({ list, color, metalness = 0.5, round = false }: { list: readonly Beam[]; color: string; metalness?: number; round?: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const o = new THREE.Object3D();
    const tint = new THREE.Color();
    const forward = v(0, 0, 1);
    list.forEach(([a, b, w, h], i) => {
      const dir = b.clone().sub(a);
      o.position.copy(a).addScaledVector(dir, 0.5);
      o.scale.set(w, h, dir.length());
      o.quaternion.setFromUnitVectors(forward, dir.normalize());
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      // Uneven brightness reads as salt weathering.
      m.setColorAt(i, tint.setScalar(0.8 + rand(i, 3) * 0.3));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [list]);
  const geometry = useMemo(
    () => (round ? new THREE.CylinderGeometry(0.5, 0.56, 1, 16).rotateX(Math.PI / 2) : new THREE.BoxGeometry()),
    [round],
  );
  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, list.length]} castShadow receiveShadow>
      <meshStandardMaterial color={color} metalness={metalness} roughness={0.6} />
    </instancedMesh>
  );
}

function Viaduct() {
  const parts = useMemo(() => {
    const piers: Beam[] = [], concrete: Beam[] = [], rails: Beam[] = [], timber: Beam[] = [];
    const rust: Beam[] = [], steel: Beam[] = [], span: Beam[] = [], dark: Beam[] = [];
    const add = (list: Beam[], a: THREE.Vector3, b: THREE.Vector3, w: number, h = w) => list.push([a, b, w, h]);

    for (let x = -396; x <= 396; x += PIER_GAP) {
      if (Math.abs(x) < 30) continue;
      add(piers, v(x, -14, 0), v(x, -2.1, 0), 2.6);
      add(concrete, v(x, -2.1, 0), v(x, -1.35, 0), 6.4, 3);
    }
    add(concrete, v(-400, -0.75, 0), v(400, -0.75, 0), 7, 0.5);
    for (const z of [-2.6, 2.6]) add(steel, v(-400, -1.35, z), v(400, -1.35, z), 0.6, 0.9);
    for (const z of [-0.83, 0.83]) add(rails, v(-400, -0.1, z), v(400, -0.1, z), 0.16, 0.2);
    for (let x = -340; x <= 340; x += 0.9) add(timber, v(x, -0.33, -1.35), v(x, -0.33, 1.35), 0.3, 0.18);
    for (const z of [-3.4, 3.4]) {
      for (const y of [0.1, 0.7]) add(rust, v(-400, y, z), v(400, y, z), 0.09, 0.09);
      for (let x = -396; x <= 396; x += 3) add(rust, v(x, -0.5, z), v(x, 0.75, z), 0.13);
    }
    add(dark, v(-400, 5.62, 0), v(400, 5.62, 0), 0.05, 0.05);
    for (let x = -392; x <= 392; x += 16) {
      if (Math.abs(x) < 30) continue;
      add(steel, v(x, -0.6, -3.2), v(x, 6.8, -3.2), 0.24);
      add(steel, v(x, 6.3, -3.2), v(x, 6.3, 0.3), 0.11);
      add(steel, v(x, 5.1, -3.2), v(x, 5.62, 0), 0.07);
    }

    // Vertical-lift span, lowered for the train.
    const HALF = 22, PANELS = 8, TOP = 8.6, Z = 4.2;
    const bottom = (i: number, z: number) => v(-HALF + (i * 2 * HALF) / PANELS, -0.9, z);
    const top = (i: number, z: number) => v(bottom(i, z).x, TOP, z);
    for (const z of [-Z, Z]) {
      add(span, bottom(0, z), bottom(PANELS, z), 0.8);
      add(span, top(1, z), top(PANELS - 1, z), 0.7);
      add(span, bottom(0, z), top(1, z), 0.7);
      add(span, bottom(PANELS, z), top(PANELS - 1, z), 0.7);
      for (let i = 1; i < PANELS; i++) {
        add(span, bottom(i, z), top(i, z), 0.35);
        if (i < PANELS - 1) add(span, i % 2 ? top(i, z) : bottom(i, z), i % 2 ? bottom(i + 1, z) : top(i + 1, z), 0.4);
      }
    }
    for (let i = 1; i < PANELS; i++) {
      add(span, top(i, -Z), top(i, Z), 0.3);
      if (i < PANELS - 1) add(span, top(i, -Z), top(i + 1, Z), 0.18);
    }
    // Towers, sheave beams, cables and counterweights
    for (const side of [-1, 1]) {
      const x = side * TOWER_X;
      add(piers, v(x, -14, -5.6), v(x, -1.6, -5.6), 5);
      add(piers, v(x, -14, 5.6), v(x, -1.6, 5.6), 5);
      add(concrete, v(x, -2, -8), v(x, -2, 8), 6, 1.4);
      for (const z of [-5.6, 5.6]) {
        for (const dx of [-1.8, 1.8]) add(steel, v(x + dx, -1.4, z), v(x + dx, 24, z), 0.65);
        for (let y = -1; y < 23; y += 4) {
          add(steel, v(x - 1.8, y, z), v(x + 1.8, y + 4, z), 0.22);
          add(steel, v(x - 1.8, y + 4, z), v(x + 1.8, y + 4, z), 0.22);
        }
      }
      add(span, v(x, 24.4, -6.4), v(x, 24.4, 6.4), 4.6, 1.1);
      for (const z of [-Z, Z]) add(dark, v(x, 24, z), v(side * 16.5, TOP, z), 0.14);
      for (const z of [-3, 3]) add(dark, v(x, 24, z), v(x, 18, z), 0.12);
      add(dark, v(x, 15, 0), v(x, 18, 0), 2.6, 8.4);
    }
    return { piers, concrete, rails, timber, rust, steel, span, dark };
  }, []);

  return (
    <group>
      <Beams list={parts.piers} color="#d6cfbf" metalness={0} round />
      <Beams list={parts.concrete} color="#c9c3b5" metalness={0} />
      <Beams list={parts.rails} color="#d5d9de" metalness={0.9} />
      <Beams list={parts.timber} color="#4a3c30" metalness={0} />
      <Beams list={parts.rust} color="#b56a45" />
      <Beams list={parts.steel} color="#aab8c2" />
      <Beams list={parts.span} color="#d4483a" />
      <Beams list={parts.dark} color="#333b46" />
    </group>
  );
}

function Ocean({ segments: [sx, sz] }: { segments: [number, number] }) {
  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uSun: { value: SUN }, uHaze: { value: HAZE } }),
    [],
  );
  useDilatedTime(uniforms.uTime);
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1, sx, sz).rotateX(-Math.PI / 2);
    const p = g.getAttribute('position');
    // Pack rows tightly around the bridge and spread them toward the horizon.
    for (let i = 0; i < p.count; i++) {
      const t = p.getZ(i) * 2;
      p.setXYZ(i, p.getX(i) * 1500, SEA_Y, t * Math.abs(t) * 750);
    }
    return g;
  }, [sx, sz]);
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={share(uniforms)}
        vertexShader={/* glsl */ `
          uniform float uTime; varying vec3 vWorld, vNormalW; varying float vCrest;
          void wave(vec2 dir, float len, float amp, vec2 p, float fade, inout vec3 pos, inout vec3 n){
            dir = normalize(dir); float k = 6.2831/len; float a = amp*fade;
            float f = k*(dot(dir,p) - sqrt(9.8/k)*uTime);
            pos.xz += dir*a*.7*cos(f); pos.y += a*sin(f);
            n.xz -= dir*k*a*cos(f); n.y -= .7*k*a*sin(f);
          }
          void main(){
            vec3 pos = position; vec3 n = vec3(0.,1.,0.);
            float fade = 1. - smoothstep(140., 420., distance(position.xz, cameraPosition.xz));
            vec2 p = position.xz;
            wave(vec2(1.,.6), 34., .34, p, fade, pos, n);
            wave(vec2(.3,1.), 21., .23, p, fade, pos, n);
            wave(vec2(-.7,.8), 13., .13, p, fade, pos, n);
            wave(vec2(.9,-.2), 9., .08, p, fade, pos, n);
            vCrest = pos.y - position.y; vWorld = pos; vNormalW = n;
            gl_Position = projectionMatrix * viewMatrix * vec4(pos,1.);
          }`}
        fragmentShader={/* glsl */ `
          uniform float uTime; uniform vec3 uSun, uHaze;
          varying vec3 vWorld, vNormalW; varying float vCrest;
          ${NOISE}
          ${SKY_GLSL}
          float ripple(vec2 p){ return noise(p*.55+uTime*vec2(.8,.5)) + .5*noise(p*1.4-uTime*vec2(.6,1.1)); }
          void main(){
            vec2 p = vWorld.xz; float dist = distance(cameraPosition, vWorld);
            float detail = 1. - smoothstep(60., 320., dist);
            float h = ripple(p);
            vec3 n = normalize(vNormalW + vec3(h-ripple(p+vec2(.4,0.)), 0., h-ripple(p+vec2(0.,.4))) * .55 * detail);
            vec3 view = normalize(cameraPosition - vWorld);
            vec3 r = reflect(-view, n); r.y = abs(r.y);
            float fresnel = .02 + .98*pow(1.-max(dot(n,view),0.), 5.);
            vec3 water = mix(vec3(.002,.055,.19), vec3(0.,.36,.38), clamp(vCrest*.8+.45, 0., 1.));
            vec3 col = mix(water, skyColour(r, uSun, uHaze), fresnel);
            float spec = max(dot(r,uSun),0.);
            col += vec3(1.,.9,.68) * (pow(spec,320.)*6. + pow(spec,40.)*.18);
            // Foam rings around the piers and tower footings, plus broken crests.
            float dx = mod(p.x + ${PIER_GAP / 2}.0, ${PIER_GAP}.0) - ${PIER_GAP / 2}.0;
            float pier = smoothstep(3.6, 1.4, length(vec2(dx, p.y))) * step(30., abs(p.x));
            float tower = smoothstep(6., 2.6, length(vec2(abs(p.x)-${TOWER_X}.0, abs(p.y)-5.6)));
            float churn = fbm(p*.9 + vec2(uTime*.9, -uTime*.4));
            float foam = max(pier, tower) * smoothstep(.3,.62,churn);
            foam = max(foam, smoothstep(.38,.72,vCrest) * smoothstep(.52,.75,churn));
            col = mix(col, vec3(.86,.95,.96), clamp(foam,0.,1.));
            float d = dist*${FOG_DENSITY};
            gl_FragColor = vec4(mix(col, uHaze, 1.-exp(-d*d)), 1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`}
      />
    </mesh>
  );
}

function Spray({ count }: { count: number }) {
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  useDilatedTime(uniforms.uTime);
  const geometry = useMemo(() => {
    const data = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      data.set([(rand(i, 1) - 0.5) * 600, rand(i, 2), (rand(i, 4) - 0.5) * 30], i * 3);
    }
    return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(data, 3));
  }, [count]);
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        transparent
        depthWrite={false}
        ref={share(uniforms)}
        vertexShader={/* glsl */ `
          uniform float uTime; varying float vAlpha;
          void main(){
            float life = fract(position.y + uTime*(.12+position.y*.12));
            vec3 p = vec3(mod(position.x + uTime*3. + 300., 600.) - 300., ${SEA_Y} + .3 + life*3.2, position.z + sin(uTime+position.x)*.8);
            vec4 mv = modelViewMatrix * vec4(p,1.);
            vAlpha = sin(life*3.14159) * .38;
            gl_PointSize = clamp((55. + position.y*90.) / -mv.z, 1., 14.);
            gl_Position = projectionMatrix * mv;
          }`}
        fragmentShader={/* glsl */ `
          varying float vAlpha;
          void main(){
            float a = smoothstep(.5,.05,length(gl_PointCoord-.5));
            gl_FragColor = vec4(.92,.98,1., a*vAlpha);
          }`}
      />
    </points>
  );
}

/** Two hazy island layers with palms and a temple gopuram. */
function Shoreline() {
  const layers = useMemo(
    () =>
      [{ z: -640, height: 17, seed: 2, color: '#8db9c9' }, { z: -560, height: 10, seed: 9, color: '#659aa3' }].map((layer) => {
        const shape = new THREE.Shape();
        shape.moveTo(-620, SEA_Y);
        for (let i = 0; i <= 310; i++) {
          const x = -620 + i * 4;
          const swell = Math.max(0, Math.sin(x * 0.011 + layer.seed) * 0.6 + Math.sin(x * 0.027) * 0.4);
          const palms = rand(i, layer.seed) > 0.88 ? 6 : rand(i, layer.seed + 1) * 2;
          shape.lineTo(x, SEA_Y + swell * layer.height + (swell > 0.05 ? palms : 0));
        }
        shape.lineTo(620, SEA_Y);
        return { ...layer, geometry: new THREE.ShapeGeometry(shape) };
      }),
    [],
  );
  return (
    <group>
      {layers.map((l) => (
        <mesh key={l.z} geometry={l.geometry} position-z={l.z}>
          <meshBasicMaterial color={l.color} fog={false} />
        </mesh>
      ))}
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={i} position={[-130, 6 + i * 4, -561]}>
          <boxGeometry args={[22 - i * 2, 3.6, 0.5]} />
          <meshBasicMaterial color="#71a1a8" fog={false} />
        </mesh>
      ))}
    </group>
  );
}

/** Sky dome that follows the camera, also baked into the environment for reflections. */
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
          ${NOISE}
          ${SKY_GLSL}
          void main(){
            vec3 d = normalize(vDir);
            vec3 col = skyColour(d, uSun, uHaze);
            float cloud = smoothstep(.52,.82, fbm(d.xz/(d.y+.16)*1.6)) * smoothstep(.02,.18,d.y);
            gl_FragColor = vec4(mix(col, vec3(1.,.98,.95), cloud*.8), 1.);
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

/** Keeps a tight shadow frustum centred on the train along the long crossing. */
function SunLight({ train, size }: { train: RefObject<THREE.Group | null>; size: number }) {
  const light = useRef<THREE.DirectionalLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  useFrame(() => {
    if (!light.current || !train.current) return;
    target.position.set(train.current.position.x - 20, 0, 0);
    light.current.position.copy(target.position).addScaledVector(SUN, 150);
  });
  return (
    <>
      <primitive object={target} />
      <directionalLight
        ref={light}
        target={target}
        color="#fff0d2"
        intensity={2.5}
        castShadow={size > 0}
        shadow-mapSize={[size || 512, size || 512]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.4}
      >
        <orthographicCamera attach="shadow-camera" args={[-70, 70, 50, -50, 20, 320]} />
      </directionalLight>
    </>
  );
}

function DirectorRig({ stations, train }: { stations: readonly StationConfig[]; train: RefObject<THREE.Group | null> }) {
  useDirector(stations, train);
  return null;
}

/** Mount inside <Canvas shadows>. `stations` must be a stable reference. */
export function PambanBridge({ stations = DEFAULT_STATIONS }: { stations?: readonly StationConfig[] }) {
  const tier = useJourneyStore((s) => s.qualityTier);
  const { spray, sea, shadow } = DENSITY[tier];
  const train = useRef<THREE.Group>(null);
  const track = useMemo(() => createCurve(PAMBAN_STATION.trainPoints), []);

  return (
    <>
      {/* Keep first: the train articulates from the pose set here. */}
      <DirectorRig stations={stations} train={train} />
      <fogExp2 attach="fog" args={[HAZE, FOG_DENSITY]} />
      <Sky />
      <hemisphereLight args={['#a8ecff', '#1d6f78', 1.15]} />
      <SunLight key={tier} train={train} size={shadow} />
      {/* Soft fill on the camera side, which faces away from the sun. */}
      <directionalLight position={[30, 25, 80]} color="#d8f1ff" intensity={0.7} />
      <Ocean segments={sea} />
      <Shoreline />
      <Viaduct />
      <Spray key={spray} count={spray} />
      <VandeBharatTrain ref={train} curve={track} />
    </>
  );
}
