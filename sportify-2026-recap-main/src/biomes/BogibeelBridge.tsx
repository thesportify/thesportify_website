import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { StationConfig } from '../types/journey';
import { useJourneyStore, type QualityTier } from '../state/useJourneyStore';
import { useDirector } from '../engine/Director';
import { createCurve } from '../engine/SplineRail';
import { VandeBharatTrain } from '../engine/VandeBharatTrain';

export const BOGIBEEL_STATION: StationConfig = {
  id: 8,
  month: 'AUG',
  biome: 'bogibeel_bridge',
  title: 'Steel over the Brahmaputra',
  location: 'Bogibeel Double-Deck Bridge, Assam',
  durationSec: 22,
  slowMoAt: 0.48,
  highlight: 'Independence Day run & flagship cup',
  audioStem: 'aug-bogibeel',
  cameraFov: [46, 54],
  trainPoints: [[-240, 0, 0], [-120, 0, 0], [0, 0, 0], [120, 0, 0], [240, 0, 0]],
  cameraPoints: [[-205, 18, 44], [-115, 7, 24], [-25, 3.2, 16], [58, 12, 30], [160, 26, 52]],
  prompts: [
    { id: 'aug-time', key: 'dailyPlayTime', question: 'Daily sports play time (mins/hrs)?', input: 'number', min: 0, max: 360 },
  ],
};
const DEFAULT_STATIONS: readonly StationConfig[] = [BOGIBEEL_STATION];

const SUN = new THREE.Vector3(0.42, 0.14, -0.89).normalize();
const HAZE = new THREE.Color('#7a5368');
const RIVER_Y = -12;
const SPAN = 42;
const DENSITY: Record<QualityTier, { river: [number, number]; shadow: number }> = {
  high: { river: [240, 140], shadow: 2048 },
  medium: { river: [150, 90], shadow: 1024 },
  low: { river: [80, 50], shadow: 0 },
};
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const NOISE = /* glsl */ `
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
`;
const share = (uniforms: THREE.ShaderMaterial['uniforms']) => (m: THREE.ShaderMaterial | null) => {
  if (m && !m.userData.shared) {
    m.uniforms = uniforms;
    m.userData.shared = true;
  }
};

type Beam = readonly [THREE.Vector3, THREE.Vector3, number, number];
function Beams({ list, color, metalness = 0.65, roughness = 0.45 }: { list: readonly Beam[]; color: string; metalness?: number; roughness?: number }) {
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
      <meshStandardMaterial color={color} metalness={metalness} roughness={roughness} />
    </instancedMesh>
  );
}

function TrussBridge() {
  const { steel, accent, piers, deck, road, timber, rails, lamps } = useMemo(() => {
    const steel: Beam[] = [], accent: Beam[] = [], piers: Beam[] = [], deck: Beam[] = [], road: Beam[] = [], timber: Beam[] = [], rails: Beam[] = [];
    const lamps: THREE.Vector3[] = [];
    const add = (list: Beam[], a: THREE.Vector3, b: THREE.Vector3, w: number, h = w) => list.push([a, b, w, h]);

    const HALF_W = 5.4;
    const Y_BOT = -0.85;
    const Y_TOP = 10.6;
    const PANELS = 6;

    for (let x = -294; x <= 294; x += SPAN) {
      add(piers, v(x, RIVER_Y - 6, 0), v(x, Y_BOT - 0.6, 0), 3.6, 12.2);
      if (x >= 294) continue;
      // Deck plates
      add(deck, v(x, Y_BOT, 0), v(x + SPAN, Y_BOT, 0), 11.2, 0.7);
      add(road, v(x, Y_TOP, 0), v(x + SPAN, Y_TOP, 0), 12.0, 0.75);
      // Warren double-deck steel trusses
      const pw = SPAN / PANELS;
      for (const z of [-HALF_W, HALF_W]) {
        add(steel, v(x, Y_BOT, z), v(x + SPAN, Y_BOT, z), 0.75);
        add(steel, v(x, Y_TOP, z), v(x + SPAN, Y_TOP, z), 0.85);
        for (let i = 0; i <= PANELS; i++) {
          const px = x + i * pw;
          add(steel, v(px, Y_BOT, z), v(px, Y_TOP, z), 0.45);
          if (i < PANELS) {
            const nx = px + pw;
            if (i % 2 === 0) {
              add(accent, v(px, Y_BOT, z), v(nx, Y_TOP, z), 0.48);
            } else {
              add(accent, v(px, Y_TOP, z), v(nx, Y_BOT, z), 0.48);
            }
          }
        }
      }
      // Cross portals
      for (let i = 0; i <= PANELS; i += 2) {
        const px = x + i * pw;
        add(steel, v(px, Y_TOP - 0.4, -HALF_W), v(px, Y_TOP - 0.4, HALF_W), 0.45);
      }
      // Upper highway streetlamps
      for (const z of [-5.8, 5.8]) {
        const lx = x + SPAN * 0.5;
        add(steel, v(lx, Y_TOP + 0.4, z), v(lx, Y_TOP + 4.4, z), 0.16);
        lamps.push(v(lx, Y_TOP + 4.5, z));
      }
    }
    for (let x = -290; x <= 290; x += 0.9) add(timber, v(x, -0.33, -1.3), v(x, -0.33, 1.3), 0.28, 0.18);
    for (const z of [-0.83, 0.83]) add(rails, v(-295, -0.1, z), v(295, -0.1, z), 0.16, 0.2);
    add(rails, v(-295, 5.62, 0), v(295, 5.62, 0), 0.05, 0.05);

    return { steel, accent, piers, deck, road, timber, rails, lamps };
  }, []);

  return (
    <group>
      <Beams list={steel} color="#6b7586" metalness={0.75} roughness={0.42} />
      <Beams list={accent} color="#8f9bad" metalness={0.78} roughness={0.38} />
      <Beams list={piers} color="#58545e" metalness={0.05} roughness={0.85} />
      <Beams list={deck} color="#2c303a" metalness={0.25} roughness={0.7} />
      <Beams list={road} color="#343844" metalness={0.2} roughness={0.72} />
      <Beams list={timber} color="#231c18" metalness={0} roughness={0.9} />
      <Beams list={rails} color="#cfd6e2" metalness={0.95} roughness={0.2} />
      {lamps.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.38, 8, 8]} />
          <meshBasicMaterial color={[4.5, 2.8, 1.2]} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function Brahmaputra({ segments: [sx, sz] }: { segments: [number, number] }) {
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uSun: { value: SUN }, uHaze: { value: HAZE } }), []);
  useFrame((_, delta) => {
    uniforms.uTime.value += Math.min(delta, 0.05) * useJourneyStore.getState().timeScale.current;
  });
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, RIVER_Y, 0]}>
      <planeGeometry args={[1400, 1200, sx, sz]} />
      <shaderMaterial
        ref={share(uniforms)}
        vertexShader={`varying vec3 vWorld; void main(){ vec4 w=modelMatrix*vec4(position,1.); vWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`}
        fragmentShader={/* glsl */ `
          uniform float uTime; uniform vec3 uSun, uHaze; varying vec3 vWorld;
          ${NOISE}
          void main(){
            vec2 p = vWorld.xz;
            float n1 = noise(p * vec2(.08, .04) + vec2(uTime * .25, uTime * .55));
            float n2 = noise(p * vec2(.24, .18) - vec2(uTime * .18, uTime * .8));
            float h = n1 * .65 + n2 * .35;
            vec3 n = normalize(vec3((h - .5) * .25, 1., (n2 - .5) * .25));
            vec3 view = normalize(cameraPosition - vWorld);
            float fres = .08 + .92 * pow(1. - max(dot(n, view), 0.), 4.);
            vec3 deep = vec3(.06, .08, .16);
            vec3 dusk = mix(vec3(.55, .28, .36), vec3(.95, .48, .25), smoothstep(.3, .9, fres));
            vec3 col = mix(deep, dusk, fres * .85);
            float spec = max(dot(reflect(-uSun, n), view), 0.);
            col += vec3(1., .65, .36) * (pow(spec, 160.) * 4. + pow(spec, 18.) * .28);
            float d = distance(cameraPosition, vWorld) * .0018;
            gl_FragColor = vec4(mix(col, uHaze, 1. - exp(-d * d)), 1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`}
      />
    </mesh>
  );
}

function Banks() {
  return (
    <group>
      {[-340, 340].map((x) => (
        <mesh key={x} position={[x, RIVER_Y + 4, 0]}>
          <boxGeometry args={[120, 12, 900]} />
          <meshStandardMaterial color="#2b2630" roughness={0.95} />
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
            float h = max(d.y, 0.);
            float s = max(dot(d, uSun), 0.);
            vec3 col = mix(uHaze, vec3(.22, .16, .34), smoothstep(0., .24, h));
            col = mix(col, vec3(.06, .08, .22), smoothstep(.22, .75, h));
            col += vec3(1., .46, .24) * pow(s, 6.) * .75 + vec3(1., .86, .58) * pow(s, 450.) * 4.5;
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
      <sphereGeometry args={[860, 32, 16]} />
    </mesh>
  );
}

function DirectorRig({ stations, train }: { stations: readonly StationConfig[]; train: RefObject<THREE.Group | null> }) {
  useDirector(stations, train);
  return null;
}

export function BogibeelBridge({ stations = DEFAULT_STATIONS }: { stations?: readonly StationConfig[] }) {
  const tier = useJourneyStore((s) => s.qualityTier);
  const { river, shadow } = DENSITY[tier];
  const train = useRef<THREE.Group>(null);
  const track = useMemo(() => createCurve(BOGIBEEL_STATION.trainPoints), []);

  return (
    <>
      <DirectorRig stations={stations} train={train} />
      <fogExp2 attach="fog" args={[HAZE, 0.002]} />
      <Sky />
      <hemisphereLight args={['#a97fa8', '#222638', 0.95]} />
      <directionalLight
        key={tier}
        position={SUN.clone().multiplyScalar(220)}
        color="#ffac78"
        intensity={2.9}
        castShadow={shadow > 0}
        shadow-mapSize={[shadow || 512, shadow || 512]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.6}
      >
        <orthographicCamera attach="shadow-camera" args={[-160, 160, 90, -90, 20, 480]} />
      </directionalLight>
      <Brahmaputra segments={river} />
      <Banks />
      <TrussBridge />
      <VandeBharatTrain ref={train} curve={track} />
    </>
  );
}
