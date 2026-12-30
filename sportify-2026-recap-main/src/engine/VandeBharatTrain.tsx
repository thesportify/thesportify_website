import { useImperativeHandle, useMemo, useRef, type Ref } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getTrainTransform } from './SplineRail';
import { useJourneyStore } from '../state/useJourneyStore';

const SPACING = 12.5;
/** Right half of the body section, bottom to roof: [x, y, material of the strip ending here]. */
const HALF: readonly (readonly [number, number, number])[] = [
  [0, 0.75, 2], [1.35, 0.75, 2], [1.55, 1.15, 2], [1.6, 1.45, 1], [1.6, 2.1, 0],
  [1.57, 2.95, 3], [1.5, 3.15, 1], [1.05, 3.72, 0], [0, 3.85, 0],
];
/** [z, width scale, height scale] */
type Section = readonly [number, number, number];
const BODY: readonly Section[] = [[-6, 1, 1], [6, 1, 1]];
const NOSED: readonly Section[] = [
  [-6, 1, 1], [1, 1, 1], [2.5, 0.98, 0.94], [4, 0.92, 0.8], [5.3, 0.79, 0.59],
  [6.3, 0.6, 0.39], [6.8, 0.38, 0.24], [7, 0.1, 0.11],
];

function loft(sections: readonly Section[]): THREE.BufferGeometry {
  const ring = [
    ...HALF,
    ...HALF.slice(0, -1).map(([x, y], i) => [-x, y, HALF[i + 1]![2]] as const).reverse(),
  ];
  const pos: number[] = [];
  const index: number[] = [];
  const groups: [start: number, count: number, material: number][] = [];
  const push = (x: number, y: number, [z, sx, sy]: Section): number =>
    pos.push(x * sx, 0.75 + (y - 0.75) * sy, z) / 3 - 1;

  for (let i = 0; i < ring.length - 1; i++) {
    const [ax, ay] = ring[i]!;
    const [bx, by, material] = ring[i + 1]!;
    const start = index.length;
    const first = pos.length / 3;
    sections.forEach((s) => { push(ax, ay, s); push(bx, by, s); });
    for (let j = 0; j < sections.length - 1; j++) {
      const a = first + j * 2;
      index.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
    groups.push([start, index.length - start, material]);
  }
  // End caps
  [sections[0]!, sections[sections.length - 1]!].forEach((s, end) => {
    const start = index.length;
    const centre = push(0, 2.2, s);
    const first = pos.length / 3;
    ring.forEach(([x, y]) => push(x, y, s));
    for (let i = 0; i < ring.length - 1; i++) {
      index.push(centre, first + i + (end ? 0 : 1), first + i + (end ? 1 : 0));
    }
    groups.push([start, index.length - start, 2]);
  });

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  groups.forEach((group) => g.addGroup(...group));
  g.computeVertexNormals();
  return g;
}

function useAssets() {
  return useMemo(() => {
    const paint = (color: string, metalness: number, roughness: number) =>
      new THREE.MeshStandardMaterial({ color, metalness, roughness, side: THREE.DoubleSide });
    const livery = [
      paint('#e6e9ef', 0.35, 0.28), // white
      paint('#ff7a14', 0.3, 0.32), // saffron
      paint('#0b1c48', 0.5, 0.3), // navy
      paint('#06101c', 0.95, 0.06), // tinted glass
    ];
    return {
      livery,
      dark: paint('#15171c', 0.7, 0.45),
      body: loft(BODY),
      nose: loft(NOSED),
      box: new THREE.BoxGeometry(1, 1, 1),
      wheel: new THREE.CylinderGeometry(0.42, 0.42, 0.18, 18).rotateZ(Math.PI / 2),
      beam: new THREE.ConeGeometry(2.2, 16, 24, 1, true).rotateX(-Math.PI / 2),
    };
  }, []);
}
type Assets = ReturnType<typeof useAssets>;

function Lamps({ a, tail }: { a: Assets; tail: boolean }) {
  const target = useMemo(() => new THREE.Object3D(), []);
  const colour: [number, number, number] = tail ? [4, 0.15, 0.1] : [6, 5.2, 3.8];
  return (
    <>
      {[-0.55, 0.55].map((x) => (
        <mesh key={x} geometry={a.box} position={[x, 1.25, 6.62]} scale={[0.34, 0.13, 0.12]}>
          <meshBasicMaterial color={colour} toneMapped={false} />
        </mesh>
      ))}
      {!tail && (
        <>
          <primitive object={target} position={[0, -1, 34]} />
          <spotLight position={[0, 1.4, 7]} target={target} color="#ffd9a0" intensity={220} distance={60} angle={0.36} penumbra={0.8} />
          {[-0.55, 0.55].map((x) => (
            <mesh key={x} geometry={a.beam} position={[x, 1.25, 14.7]}>
              <meshBasicMaterial color="#ffd9a0" transparent opacity={0.05} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
            </mesh>
          ))}
        </>
      )}
    </>
  );
}

function Car({ a, end, pantograph }: { a: Assets; end: 'front' | 'rear' | 'none'; pantograph: boolean }) {
  return (
    <group rotation-y={end === 'rear' ? Math.PI : 0}>
      <mesh geometry={end === 'none' ? a.body : a.nose} material={a.livery} castShadow receiveShadow />
      {end !== 'none' && <Lamps a={a} tail={end === 'rear'} />}
      {/* Window pillars and doors */}
      {[-1.585, 1.585].flatMap((x) =>
        [-4.6, -2.7, -0.8, 1.1].map((z) => (
          <mesh key={`${x}${z}`} geometry={a.box} material={a.livery[0]} position={[x, 2.52, z]} scale={[0.04, 0.88, 0.16]} />
        )),
      )}
      {[-1.61, 1.61].map((x) => (
        <mesh key={x} geometry={a.box} material={a.livery[2]} position={[x, 1.95, -5.2]} scale={[0.04, 2, 0.95]} />
      ))}
      {/* Gangway, roof equipment, underframe */}
      {end === 'none' && <mesh geometry={a.box} material={a.dark} position={[0, 2.2, -6.25]} scale={[2.6, 2.6, 0.5]} />}
      <mesh geometry={a.box} material={a.dark} position={[0, 3.95, -2]} scale={[1.7, 0.22, 3.2]} castShadow />
      <mesh geometry={a.box} material={a.dark} position={[0, 0.65, -0.8]} scale={[2.5, 0.35, 5]} />
      {[-4.2, 2.6].map((z) => (
        <group key={z} position-z={z}>
          <mesh geometry={a.box} material={a.dark} position-y={0.6} scale={[2.1, 0.34, 2.7]} castShadow />
          {[-0.83, 0.83].flatMap((x) =>
            [-0.85, 0.85].map((dz) => <mesh key={`${x}${dz}`} geometry={a.wheel} material={a.dark} position={[x, 0.42, dz]} />),
          )}
        </group>
      ))}
      {pantograph && (
        <group position={[0, 4.05, 1]}>
          <mesh geometry={a.box} material={a.dark} position={[0, 0.35, -0.35]} rotation-x={0.75} scale={[0.1, 0.1, 1.15]} />
          <mesh geometry={a.box} material={a.dark} position={[0, 1.05, -0.35]} rotation-x={-0.75} scale={[0.1, 0.1, 1.15]} />
          <mesh geometry={a.box} material={a.dark} position-y={1.45} scale={[2, 0.08, 0.22]} />
        </group>
      )}
    </group>
  );
}

export interface VandeBharatTrainProps {
  /** Root group, nose toward +Z, rail head at y = 0. Its parent must be untransformed. */
  ref?: Ref<THREE.Group>;
  /** When given, trailing coaches articulate along it. */
  curve?: THREE.CatmullRomCurve3;
  coaches?: number;
}

export function VandeBharatTrain({ ref, curve, coaches = 5 }: VandeBharatTrainProps) {
  const a = useAssets();
  const root = useRef<THREE.Group>(null);
  const cars = useRef<(THREE.Group | null)[]>([]);
  useImperativeHandle(ref, () => root.current as THREE.Group, []);

  // Must subscribe after whatever moves the root, so mount the Director first.
  useFrame(() => {
    const lead = root.current;
    if (!lead || !curve) return;
    const length = curve.getLength();
    const s = useJourneyStore.getState().stationProgress * length;
    const inverse = lead.quaternion.clone().invert();
    cars.current.forEach((car, i) => {
      if (!car || i === 0) return;
      const distance = s - i * SPACING;
      const t = getTrainTransform(curve, distance / length);
      // Extend the start of the line straight back for coaches not yet on it.
      if (distance < 0) t.position.addScaledVector(curve.getTangentAt(0), distance);
      car.position.copy(t.position).sub(lead.position).applyQuaternion(inverse);
      car.quaternion.copy(inverse).multiply(t.quaternion);
    });
  });

  return (
    <group ref={root}>
      {Array.from({ length: coaches }, (_, i) => (
        <group key={i} position-z={-i * SPACING} ref={(g) => { cars.current[i] = g; }}>
          <Car a={a} end={i === 0 ? 'front' : i === coaches - 1 ? 'rear' : 'none'} pantograph={i === 1} />
        </group>
      ))}
    </group>
  );
}
