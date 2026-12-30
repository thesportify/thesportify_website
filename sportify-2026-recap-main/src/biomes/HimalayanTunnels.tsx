import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { StationConfig } from '../types/journey';
import { useJourneyStore, type QualityTier } from '../state/useJourneyStore';
import { useDirector } from '../engine/Director';
import { createCurve } from '../engine/SplineRail';
import { VandeBharatTrain } from '../engine/VandeBharatTrain';

export const HIMALAYAN_TUNNELS_STATION: StationConfig = {
  id: 10,
  month: 'OCT',
  biome: 'himalayan_tunnels',
  title: 'Night lights & clear signals',
  location: 'Himalayan Foothill Tunnels, Uttarakhand',
  durationSec: 15,
  slowMoAt: 0.5,
  highlight: 'Festive night tournaments',
  audioStem: 'oct-night',
  cameraFov: [38, 46],
  trainPoints: [[-230, 0, 14], [-115, 0, 6], [0, 0, 0], [115, 0, -8], [230, 0, -16]],
  cameraPoints: [[-190, 3.6, 26], [-95, 2.8, 22], [8, 3.8, 21], [105, 6.2, 24], [195, 9, 28]],
  // Pure cinema breather — no prompt
  prompts: [],
};
const DEFAULT_STATIONS: readonly StationConfig[] = [HIMALAYAN_TUNNELS_STATION];

const NIGHT = new THREE.Color('#091124');
const DENSITY: Record<QualityTier, { stars: number; shadow: number }> = {
  high: { stars: 1800, shadow: 1024 },
  medium: { stars: 900, shadow: 512 },
  low: { stars: 400, shadow: 0 },
};
const { clamp } = THREE.MathUtils;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const rand = (i: number, k: number): number => {
  const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

function Starfield({ count }: { count: number }) {
  const geometry = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = rand(i, 1) * Math.PI * 2;
      const phi = Math.acos(rand(i, 2) * 0.82);
      const r = 420 + rand(i, 3) * 180;
      pos.set([r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi) + 40, r * Math.sin(phi) * Math.sin(theta)], i * 3);
    }
    return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3));
  }, [count]);
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <points geometry={geometry} frustumCulled={false}>
      <pointsMaterial color="#e6eeff" size={1.6} sizeAttenuation={false} fog={false} />
    </points>
  );
}

function NightRidges() {
  const ridge = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-600, -40);
    for (let i = 0; i <= 120; i++) {
      const x = -600 + i * 10;
      s.lineTo(x, 18 + Math.abs(Math.sin(x * 0.011)) * 68 + Math.sin(x * 0.032) * 14);
    }
    s.lineTo(600, -40);
    return new THREE.ShapeGeometry(s);
  }, []);
  useLayoutEffect(() => () => ridge.dispose(), [ridge]);
  return (
    <group>
      <mesh geometry={ridge} position={[0, -14, -220]}>
        <meshBasicMaterial color="#0f1b38" fog={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, -2.5, 0]} receiveShadow>
        <planeGeometry args={[900, 600]} />
        <meshStandardMaterial color="#0c1220" roughness={0.62} metalness={0.2} />
      </mesh>
    </group>
  );
}

type Beam = readonly [THREE.Vector3, THREE.Vector3, number, number];
function Beams({ list, color, metalness = 0.6 }: { list: readonly Beam[]; color: string; metalness?: number }) {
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
    <instancedMesh ref={mesh} args={[undefined, undefined, list.length]}>
      <boxGeometry />
      <meshStandardMaterial color={color} metalness={metalness} roughness={0.45} />
    </instancedMesh>
  );
}

function NightTrackAndSignals({ track }: { track: THREE.CatmullRomCurve3 }) {
  const { ballast, timber, masts, rails, signals, lamps } = useMemo(() => {
    const ballast: Beam[] = [], timber: Beam[] = [], masts: Beam[] = [];
    const signals: { pos: THREE.Vector3; colour: [number, number, number] }[] = [];
    const lamps: THREE.Vector3[] = [];
    const length = track.getLength();
    const at = (d: number, offset: number, y: number) => {
      const u = clamp(d / length, 0, 1);
      const t = track.getTangentAt(u);
      return track.getPointAt(u).add(v(-t.z * offset, y, t.x * offset));
    };
    for (let d = 0; d < length; d += 3.5) {
      ballast.push([at(d, 0, -0.75), at(d + 3.8, 0, -0.75), 7.6, 0.8]);
    }
    for (let d = 0; d < length; d += 0.9) timber.push([at(d, -1.3, -0.33), at(d, 1.3, -0.33), 0.28, 0.18]);
    for (let d = 8; d < length; d += 22) {
      const side = (Math.floor(d / 22) % 2 === 0) ? -3.4 : 3.4;
      masts.push([at(d, side, -0.8), at(d, side, 6.2), 0.26, 0.26]);
      masts.push([at(d, side, 5.4), at(d, side * 0.4, 5.4), 0.18, 0.18]);
      const isGreen = Math.floor(d / 22) % 3 !== 1;
      signals.push({
        pos: at(d, side * 0.72, 4.9),
        colour: isGreen ? [0.6, 5.5, 2.2] : [6.0, 3.2, 0.5],
      });
      if (d % 44 < 22) lamps.push(at(d + 11, -3.5, 6.4));
    }
    const rails = ([[-0.83, -0.12, 0.11], [0.83, -0.12, 0.11], [0, 5.6, 0.032]] as const).map(
      ([offset, y, radius]) =>
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(Array.from({ length: 160 }, (_, i) => at((i / 159) * length, offset, y))),
          480, radius, 6,
        ),
    );
    return { ballast, timber, masts, rails, signals, lamps };
  }, [track]);

  return (
    <group>
      <Beams list={ballast} color="#181e2c" metalness={0.2} />
      <Beams list={timber} color="#181312" metalness={0} />
      <Beams list={masts} color="#343d52" metalness={0.7} />
      {rails.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color="#b4c4e2" metalness={0.95} roughness={0.16} />
        </mesh>
      ))}
      {signals.map((sig, i) => (
        <group key={i} position={sig.pos}>
          <mesh>
            <boxGeometry args={[0.55, 1.15, 0.36]} />
            <meshStandardMaterial color="#12161e" />
          </mesh>
          <mesh position={[0, 0.24, 0.2]}>
            <sphereGeometry args={[0.24, 10, 10]} />
            <meshBasicMaterial color={sig.colour} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {lamps.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.3, 8, 8]} />
          <meshBasicMaterial color={[5.2, 3.6, 1.8]} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/** Warm golden interior window light spilling outward from the Vande Bharat coaches. */
function WarmCabinGlow({ train }: { train: RefObject<THREE.Group | null> }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!ref.current || !train.current) return;
    ref.current.position.copy(train.current.position);
    ref.current.quaternion.copy(train.current.quaternion);
  });
  return (
    <group ref={ref}>
      {[0, -12.5, -25, -37.5, -50].map((z, i) => (
        <group key={z} position={[0, 2.5, z]}>
          {i % 2 === 0 && <pointLight position={[0, -0.4, 0]} color="#ffb966" intensity={42} distance={18} />}
          <mesh position={[1.63, 0, -0.6]}>
            <planeGeometry args={[0.02, 0.65]} />
            <meshBasicMaterial color={[3.4, 2.1, 0.9]} toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
          {[-3.6, -1.7, 0.2].map((wz) => (
            <mesh key={wz} position={[1.62, 0, wz]} rotation-y={Math.PI / 2}>
              <planeGeometry args={[1.4, 0.62]} />
              <meshBasicMaterial color={[2.8, 1.75, 0.72]} toneMapped={false} />
            </mesh>
          ))}
        </group>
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
        uniforms: { uNight: { value: NIGHT } },
        vertexShader: `varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uNight; varying vec3 vDir;
          void main(){
            vec3 d = normalize(vDir);
            vec3 col = mix(vec3(.08, .12, .28), uNight, pow(max(d.y, 0.), .55));
            col += vec3(.32, .16, .32) * exp(-abs(d.y - .04) * 9.) * .45;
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

export function HimalayanTunnels({ stations = DEFAULT_STATIONS }: { stations?: readonly StationConfig[] }) {
  const tier = useJourneyStore((s) => s.qualityTier);
  const { stars, shadow } = DENSITY[tier];
  const train = useRef<THREE.Group>(null);
  const track = useMemo(() => createCurve(HIMALAYAN_TUNNELS_STATION.trainPoints), []);

  return (
    <>
      <DirectorRig stations={stations} train={train} />
      <fogExp2 attach="fog" args={[NIGHT, 0.0046]} />
      <Sky />
      <Starfield count={stars} />
      <hemisphereLight args={['#384f96', '#0c101a', 0.85]} />
      <directionalLight
        key={tier}
        position={[-90, 110, 60]}
        color="#8aa8ff"
        intensity={1.15}
        castShadow={shadow > 0}
        shadow-mapSize={[shadow || 512, shadow || 512]}
      >
        <orthographicCamera attach="shadow-camera" args={[-120, 120, 80, -80, 20, 380]} />
      </directionalLight>
      <NightRidges />
      <NightTrackAndSignals track={track} />
      <VandeBharatTrain ref={train} curve={track} />
      <WarmCabinGlow train={train} />
    </>
  );
}
