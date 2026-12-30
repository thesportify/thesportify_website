import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { StationConfig } from '../types/journey';
import { useJourneyStore, type QualityTier } from '../state/useJourneyStore';
import { useDirector } from '../engine/Director';
import { createCurve } from '../engine/SplineRail';
import { VandeBharatTrain } from '../engine/VandeBharatTrain';
import type { TTEBeatId } from '../engine/TTESequence';

export const TERMINAL_STATION: StationConfig = {
  id: 12,
  month: 'DEC',
  biome: 'terminal_2026',
  title: '2026 Terminal Junction',
  location: 'Platform 2026 • Next stop: 2027 Express',
  durationSec: 20,
  slowMoAt: 0.54,
  highlight: 'Full 2026 recap & boarding gate',
  audioStem: 'dec-terminal',
  cameraFov: [44, 42],
  trainPoints: [[-190, 0, 0], [-115, 0, 0], [-52, 0, 0], [-14, 0, 0], [6, 0, 0]],
  cameraPoints: [[-110, 16, 36], [-62, 10, 28], [-22, 6, 20], [10, 4.4, 15.5], [16, 3.8, 12.5]],
  prompts: [
    { id: 'dec-board', key: 'board2027', question: 'Board the 2027 Express?', input: 'boolean' },
  ],
};
const DEFAULT_STATIONS: readonly StationConfig[] = [TERMINAL_STATION];

const SUN = new THREE.Vector3(0.92, 0.2, -0.32).normalize();
const HAZE = new THREE.Color('#e8c8a2');
const DENSITY: Record<QualityTier, { shadow: number }> = {
  high: { shadow: 2048 },
  medium: { shadow: 1024 },
  low: { shadow: 0 },
};

/** Stylized 3D TTE (Travelling Ticket Examiner) in navy coat, brass badge, peaked cap, and clipboard. */
function TTECharacter({ beatId }: { beatId: TTEBeatId }) {
  const ref = useRef<THREE.Group>(null);
  const armRef = useRef<THREE.Mesh>(null);
  const stampGlow = useRef<THREE.MeshStandardMaterial>(null);

  useFrame((state, delta) => {
    const g = ref.current;
    if (!g) return;
    const isApproaching = beatId === 'tte_approach' || beatId === 'dialogue_1' || beatId === 'dialogue_2' || beatId === 'kiosk_print' || beatId === 'show_ticket' || beatId === 'stamp_approved' || beatId === 'board_2027';
    const targetZ = isApproaching ? 4.3 : 6.6;
    const targetX = isApproaching ? 6.5 : 10.5;
    g.position.z = THREE.MathUtils.damp(g.position.z, targetZ, 2.2, delta);
    g.position.x = THREE.MathUtils.damp(g.position.x, targetX, 2.2, delta);
    // Subtle breathing sway
    g.position.y = 1.05 + Math.sin(state.clock.elapsedTime * 1.9) * 0.025;
    if (armRef.current) {
      const targetRotX = beatId === 'stamp_approved' ? -1.15 : beatId === 'show_ticket' ? -0.65 : -0.25;
      armRef.current.rotation.x = THREE.MathUtils.damp(armRef.current.rotation.x, targetRotX, 5, delta);
    }
    if (stampGlow.current) {
      stampGlow.current.emissiveIntensity = beatId === 'stamp_approved' ? 2.4 : 0.35;
    }
  });

  return (
    <group ref={ref} position={[10.5, 1.05, 6.6]} rotation-y={-0.35}>
      {/* Legs */}
      <mesh position={[-0.17, 0.52, 0]} castShadow>
        <boxGeometry args={[0.24, 1.04, 0.24]} />
        <meshStandardMaterial color="#0b152c" roughness={0.7} />
      </mesh>
      <mesh position={[0.17, 0.52, 0]} castShadow>
        <boxGeometry args={[0.24, 1.04, 0.24]} />
        <meshStandardMaterial color="#0b152c" roughness={0.7} />
      </mesh>
      {/* Navy TTE coat torso */}
      <mesh position={[0, 1.48, 0]} castShadow>
        <boxGeometry args={[0.68, 0.96, 0.36]} />
        <meshStandardMaterial color="#102552" roughness={0.55} metalness={0.18} />
      </mesh>
      {/* Brass name badge & buttons */}
      <mesh position={[0.17, 1.66, 0.19]}>
        <boxGeometry args={[0.16, 0.06, 0.03]} />
        <meshStandardMaterial color="#f5b82e" emissive="#f5b82e" emissiveIntensity={0.6} metalness={0.9} roughness={0.2} />
      </mesh>
      {[1.58, 1.42, 1.26].map((y) => (
        <mesh key={y} position={[0, y, 0.19]}>
          <sphereGeometry args={[0.025, 8, 8]} />
          <meshStandardMaterial color="#f5b82e" metalness={0.95} roughness={0.2} />
        </mesh>
      ))}
      {/* Right arm holding clipboard / stamp */}
      <mesh ref={armRef} position={[0.45, 1.56, 0.1]} castShadow>
        <boxGeometry args={[0.17, 0.62, 0.17]} />
        <meshStandardMaterial color="#102552" roughness={0.6} />
        <mesh position={[0, -0.32, 0.18]}>
          <boxGeometry args={[0.24, 0.05, 0.34]} />
          <meshStandardMaterial ref={stampGlow} color="#ff5c8a" emissive="#ff5c8a" emissiveIntensity={0.35} />
        </mesh>
      </mesh>
      {/* Left arm */}
      <mesh position={[-0.45, 1.45, 0]} castShadow>
        <boxGeometry args={[0.17, 0.62, 0.17]} />
        <meshStandardMaterial color="#102552" roughness={0.6} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 2.18, 0]} castShadow>
        <sphereGeometry args={[0.22, 18, 18]} />
        <meshStandardMaterial color="#c9956b" roughness={0.7} />
      </mesh>
      {/* Indian Railways peaked cap */}
      <mesh position={[0, 2.38, 0]}>
        <cylinderGeometry args={[0.26, 0.22, 0.14, 16]} />
        <meshStandardMaterial color="#0a193a" roughness={0.5} />
      </mesh>
      <mesh position={[0, 2.32, 0.21]} rotation-x={0.18}>
        <boxGeometry args={[0.3, 0.04, 0.2]} />
        <meshStandardMaterial color="#11151e" roughness={0.3} metalness={0.4} />
      </mesh>
      <mesh position={[0, 2.4, 0.22]}>
        <sphereGeometry args={[0.04, 8, 8]} />
        <meshBasicMaterial color={[4.5, 3.2, 0.8]} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Sportify Kiosk on Platform 2026 glowing during ticket printing. */
function SportifyKiosk({ beatId }: { beatId: TTEBeatId }) {
  const isPrinting = beatId === 'kiosk_print' || beatId === 'dialogue_2';
  const screenTexture = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 384;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#07122b';
    ctx.fillRect(0, 0, 512, 384);
    ctx.fillStyle = '#ff7a14';
    ctx.fillRect(0, 0, 512, 64);
    ctx.fillStyle = '#07122b';
    ctx.font = 'bold 34px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SPORTIFY KIOSK', 256, 44);
    ctx.fillStyle = '#f7efdc';
    ctx.font = 'bold 42px monospace';
    ctx.fillText('2027 PASS', 256, 170);
    ctx.fillStyle = '#2fbf9b';
    ctx.font = '28px Arial, sans-serif';
    ctx.fillText('READY TO PRINT', 256, 240);
    ctx.fillStyle = '#ffb46b';
    ctx.fillRect(96, 286, 320, 14);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
  useLayoutEffect(() => () => screenTexture.dispose(), [screenTexture]);

  return (
    <group position={[1.4, 1.05, 7.6]}>
      <mesh position={[0, 1.35, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.1, 2.7, 0.9]} />
        <meshStandardMaterial color="#0b1c48" metalness={0.55} roughness={0.32} />
      </mesh>
      <mesh position={[0, 2.75, 0]}>
        <boxGeometry args={[2.3, 0.16, 1.05]} />
        <meshStandardMaterial color="#ff7a14" metalness={0.3} roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.75, 0.47]}>
        <planeGeometry args={[1.65, 1.24]} />
        <meshBasicMaterial map={screenTexture} color={isPrinting ? [1.8, 1.8, 1.8] : [1.0, 1.0, 1.0]} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 1.7, 1.8]} color={isPrinting ? '#ff9f43' : '#70b7ff'} intensity={isPrinting ? 18 : 6} distance={9} />
    </group>
  );
}

/** Sunlit station departure canopy, Platform 2026 & Platform 1. */
function StationArchitecture() {
  const arches = useMemo(() => Array.from({ length: 11 }, (_, i) => -60 + i * 13), []);
  const boardTexture = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 192;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#070b18';
    ctx.fillRect(0, 0, 1024, 192);
    ctx.strokeStyle = '#ff7a14';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 1008, 176);
    ctx.fillStyle = '#f5b82e';
    ctx.font = 'bold 54px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('2026 TERMINAL JUNCTION', 512, 82);
    ctx.fillStyle = '#2fbf9b';
    ctx.font = 'bold 38px monospace';
    ctx.fillText('PF 1 • 2027 EXPRESS • BOARDING', 512, 146);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
  useLayoutEffect(() => () => boardTexture.dispose(), [boardTexture]);

  return (
    <group>
      {/* Main platform deck between track 0 (z=0) and track 1 (z=16) */}
      <mesh position={[-5, 0.5, 8]} receiveShadow>
        <boxGeometry args={[190, 1.1, 11.4]} />
        <meshStandardMaterial color="#dfd4c0" roughness={0.62} metalness={0.08} />
      </mesh>
      {/* Yellow tactile strips along both platform edges */}
      {[2.6, 13.4].map((z) => (
        <mesh key={z} position={[-5, 1.06, z]}>
          <boxGeometry args={[190, 0.04, 0.42]} />
          <meshStandardMaterial color="#f5b82e" roughness={0.55} />
        </mesh>
      ))}
      {/* Track ballast beds */}
      {[0, 16].map((z) => (
        <group key={z} position={[0, 0, z]}>
          <mesh position={[-20, -0.5, 0]} receiveShadow>
            <boxGeometry args={[320, 0.9, 6.2]} />
            <meshStandardMaterial color="#3c3a37" roughness={0.92} />
          </mesh>
          {[-0.83, 0.83].map((dz) => (
            <mesh key={dz} position={[-20, -0.05, dz]}>
              <boxGeometry args={[320, 0.16, 0.14]} />
              <meshStandardMaterial color="#d2d9e4" metalness={0.92} roughness={0.2} />
            </mesh>
          ))}
        </group>
      ))}
      {/* Far station wall */}
      <mesh position={[-5, 5.5, -14]}>
        <boxGeometry args={[190, 13, 1.5]} />
        <meshStandardMaterial color="#cfc3ad" roughness={0.85} />
      </mesh>
      {/* Overhead departure display board */}
      <mesh position={[5, 6.9, 8]}>
        <boxGeometry args={[10.5, 2.2, 0.4]} />
        <meshStandardMaterial color="#121826" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[5, 6.9, 8.22]}>
        <planeGeometry args={[10.0, 1.9]} />
        <meshBasicMaterial map={boardTexture} toneMapped={false} />
      </mesh>
      {/* Vaulted steel-and-glass canopy arches */}
      {arches.map((x) => (
        <group key={x} position={[x, 1.0, 8]}>
          <mesh position={[0, 6.8, -5.2]} castShadow>
            <boxGeometry args={[0.48, 13.6, 0.48]} />
            <meshStandardMaterial color="#1e2a42" metalness={0.75} roughness={0.32} />
          </mesh>
          <mesh position={[0, 6.8, 5.2]} castShadow>
            <boxGeometry args={[0.48, 13.6, 0.48]} />
            <meshStandardMaterial color="#1e2a42" metalness={0.75} roughness={0.32} />
          </mesh>
          <mesh position={[0, 12.8, 0]} rotation-y={Math.PI / 2}>
            <torusGeometry args={[10.6, 0.34, 8, 28, Math.PI]} />
            <meshStandardMaterial color="#1e2a42" metalness={0.78} roughness={0.3} />
          </mesh>
          {/* Warm overhead pendant lamp */}
          <mesh position={[0, 11.4, 0]}>
            <boxGeometry args={[0.9, 0.14, 3.6]} />
            <meshBasicMaterial color={[2.8, 2.2, 1.4]} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {/* Sunlit translucent glass roof vault */}
      <mesh position={[5, 1.0, 8]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[10.8, 10.8, 136, 28, 1, true, 0, Math.PI]} />
        <meshStandardMaterial
          color="#ffe6c8"
          transparent
          opacity={0.2}
          roughness={0.1}
          metalness={0.3}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {/* Distant horizon ground */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.95, 0]}>
        <planeGeometry args={[900, 900]} />
        <meshStandardMaterial color="#6e5c4a" roughness={0.95} />
      </mesh>
    </group>
  );
}

/** Glowing golden 2027 Trophy sculpture above the horizon track during post-credits. */
function TrophyTeaser({ visible }: { visible: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state, delta) => {
    if (!ref.current) return;
    const s = visible ? 1 : 0.001;
    ref.current.scale.setScalar(THREE.MathUtils.damp(ref.current.scale.x, s, 2.8, delta));
    ref.current.rotation.y += delta * 0.7;
    ref.current.position.y = 5.4 + Math.sin(state.clock.elapsedTime * 1.4) * 0.3;
  });
  return (
    <group ref={ref} position={[44, 5.4, 16]} scale={0.001}>
      <mesh position={[0, 1.1, 0]}>
        <cylinderGeometry args={[1.4, 0.7, 2.2, 20]} />
        <meshStandardMaterial color="#f5b82e" emissive="#ff9f2e" emissiveIntensity={1.6} metalness={0.92} roughness={0.14} toneMapped={false} />
      </mesh>
      <mesh position={[0, -0.5, 0]}>
        <cylinderGeometry args={[0.25, 0.45, 1.3, 14]} />
        <meshStandardMaterial color="#f5b82e" emissive="#ff7a14" emissiveIntensity={1.2} metalness={0.9} roughness={0.18} />
      </mesh>
      <mesh position={[0, -1.35, 0]}>
        <cylinderGeometry args={[1.1, 1.25, 0.45, 18]} />
        <meshStandardMaterial color="#0b1c48" metalness={0.75} roughness={0.25} />
      </mesh>
      <pointLight color="#ffbe55" intensity={38} distance={24} />
    </group>
  );
}

/** Sunlit dawn/sunset sky dome for the Terminal & 2027 Express departure. */
function Sky({ beatId }: { beatId: TTEBeatId }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: { uSun: { value: SUN }, uHaze: { value: HAZE }, uSunset: { value: 0 } },
        vertexShader: `varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uSun, uHaze; uniform float uSunset; varying vec3 vDir;
          void main(){
            vec3 d = normalize(vDir);
            float h = max(d.y, 0.);
            float s = max(dot(d, uSun), 0.);
            vec3 dayLow = uHaze;
            vec3 dayHigh = vec3(.22, .42, .72);
            vec3 sunLow = vec3(1., .48, .22);
            vec3 sunHigh = vec3(.09, .08, .28);
            vec3 col = mix(mix(dayLow, sunLow, uSunset), mix(dayHigh, sunHigh, uSunset), pow(h, .5));
            col += vec3(1., .65, .28) * pow(s, 7.) * (.65 + uSunset * .6) + vec3(1., .92, .68) * pow(s, 420.) * 5.;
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
  useFrame((_, delta) => {
    const target = beatId === 'board_2027' || beatId === 'credits' || beatId === 'post_credit' ? 1 : 0.15;
    material.uniforms.uSunset.value = THREE.MathUtils.damp(material.uniforms.uSunset.value, target, 1.4, delta);
  });
  return (
    <mesh material={material} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[840, 32, 16]} />
    </mesh>
  );
}

/** Smoothly takes over the camera during the climax / credits while keeping the Director active for transit. */
function ClimaxCamera({ beatId, train2027 }: { beatId: TTEBeatId; train2027: RefObject<THREE.Group | null> }) {
  const lookTarget = useRef(new THREE.Vector3(4, 2.2, 6));
  const goalPos = useMemo(() => new THREE.Vector3(), []);
  const goalLook = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ camera, clock }, delta) => {
    const phase = useJourneyStore.getState().phase;
    if (phase !== 'climax' && phase !== 'credits') return;

    const departing = beatId === 'board_2027' || beatId === 'credits' || beatId === 'post_credit';
    const t27 = train2027.current;

    if (beatId === 'kiosk_print' || beatId === 'show_ticket' || beatId === 'stamp_approved') {
      goalPos.set(5.4, 3.3, 12.2);
      goalLook.set(4.1, 2.5, 5.4);
    } else if (departing && t27) {
      goalPos.set(22, 6.2, 26);
      goalLook.set(Math.max(24, t27.position.x + 12), 3.6, 16);
    } else {
      const sway = Math.sin(clock.elapsedTime * 0.4) * 1.4;
      goalPos.set(16.5 + sway, 4.1, 13.4);
      goalLook.set(5.5, 2.3, 4.0);
    }

    camera.position.lerp(goalPos, 1 - Math.exp(-2.2 * Math.min(delta, 0.05)));
    lookTarget.current.lerp(goalLook, 1 - Math.exp(-2.8 * Math.min(delta, 0.05)));
    camera.up.set(0, 1, 0);
    camera.lookAt(lookTarget.current);
  });
  return null;
}

/** Handles the gleaming 2027 Express accelerating out of Platform 1 during credits. */
function Express2027({ refObj, beatId }: { refObj: RefObject<THREE.Group | null>; beatId: TTEBeatId }) {
  const speed = useRef(0);
  useFrame((_, delta) => {
    const g = refObj.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    const go = beatId === 'board_2027' || beatId === 'credits' || beatId === 'post_credit';
    if (go) {
      speed.current = Math.min(48, speed.current + dt * 6.5);
      g.position.x += speed.current * dt;
      if (g.position.x > 160 && beatId === 'post_credit') {
        g.position.x = -24;
        speed.current = 0;
      }
    } else {
      g.position.x = -14;
      speed.current = 0;
    }
  });
  return (
    <group ref={refObj} position={[-14, 0, 16]} rotation-y={Math.PI / 2}>
      <VandeBharatTrain coaches={4} />
    </group>
  );
}

function DirectorRig({ stations, train }: { stations: readonly StationConfig[]; train: RefObject<THREE.Group | null> }) {
  useDirector(stations, train);
  return null;
}

export function Terminal2026({
  stations = DEFAULT_STATIONS,
  tteBeatId = 'disembark',
}: {
  stations?: readonly StationConfig[];
  tteBeatId?: TTEBeatId;
}) {
  const tier = useJourneyStore((s) => s.qualityTier);
  const { shadow } = DENSITY[tier];
  const train = useRef<THREE.Group>(null);
  const train2027 = useRef<THREE.Group>(null);
  const track = useMemo(() => createCurve(TERMINAL_STATION.trainPoints), []);

  return (
    <>
      <DirectorRig stations={stations} train={train} />
      <ClimaxCamera beatId={tteBeatId} train2027={train2027} />
      <fogExp2 attach="fog" args={[HAZE, 0.0024]} />
      <Sky beatId={tteBeatId} />
      <hemisphereLight args={['#ffdcb2', '#4c3e32', 1.15]} />
      <directionalLight
        key={tier}
        position={SUN.clone().multiplyScalar(190)}
        color="#ffd29a"
        intensity={2.8}
        castShadow={shadow > 0}
        shadow-mapSize={[shadow || 512, shadow || 512]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.5}
      >
        <orthographicCamera attach="shadow-camera" args={[-110, 110, 60, -60, 10, 380]} />
      </directionalLight>
      <StationArchitecture />
      <SportifyKiosk beatId={tteBeatId} />
      <TTECharacter beatId={tteBeatId} />
      <TrophyTeaser visible={tteBeatId === 'post_credit'} />
      <VandeBharatTrain ref={train} curve={track} coaches={5} />
      <Express2027 refObj={train2027} beatId={tteBeatId} />
    </>
  );
}
