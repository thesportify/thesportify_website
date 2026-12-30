import * as THREE from 'three';
import type { Vec3 } from '../types/journey';

const UP = new THREE.Vector3(0, 1, 0);
const FORWARD = new THREE.Vector3(0, 0, 1);
const REF_ASPECT = 16 / 9;
const { clamp, lerp, degToRad, radToDeg } = THREE.MathUtils;

export interface TrainTransform {
  position: THREE.Vector3;
  /** Model convention: nose faces +Z, roof faces +Y */
  quaternion: THREE.Quaternion;
  lookAtPoint: THREE.Vector3;
}

export interface CameraTransform {
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
  fov: number;
  roll: number;
}

export interface CameraRig extends CameraTransform {
  initialised: boolean;
}

export function createCurve(points: readonly Vec3[]): THREE.CatmullRomCurve3 {
  if (points.length < 2) throw new Error('createCurve requires at least 2 points');
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    false,
    'centripetal',
  );
  curve.arcLengthDivisions = 400;
  curve.updateArcLengths();
  return curve;
}

/** Signed horizontal curvature (rad per world unit). Positive is a left turn. */
function curvatureAt(curve: THREE.CatmullRomCurve3, t: number): number {
  const a = clamp(t - 0.01, 0, 1);
  const b = clamp(t + 0.01, 0, 1);
  const t0 = curve.getTangentAt(a);
  const t1 = curve.getTangentAt(b);
  const yaw = Math.atan2(t0.z * t1.x - t0.x * t1.z, t0.x * t1.x + t0.z * t1.z);
  return yaw / Math.max((b - a) * curve.getLength(), 1e-4);
}

export function getTrainTransform(curve: THREE.CatmullRomCurve3, t: number): TrainTransform {
  const u = clamp(t, 0, 1);
  const position = curve.getPointAt(u);
  const tangent = curve.getTangentAt(u);

  const basis = new THREE.Matrix4().lookAt(tangent, new THREE.Vector3(), UP);
  const quaternion = new THREE.Quaternion().setFromRotationMatrix(basis);
  const bank = clamp(-curvatureAt(curve, u) * 3, -0.09, 0.09);
  quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(FORWARD, bank));

  const ahead = 12;
  const aheadU = u + ahead / Math.max(curve.getLength(), 1e-4);
  const lookAtPoint =
    aheadU <= 1 ? curve.getPointAt(aheadU) : position.clone().addScaledVector(tangent, ahead);

  return { position, quaternion, lookAtPoint };
}

/** Widens the vertical FOV on portrait screens and tightens it on ultrawide ones. */
function aspectSafeFov(baseFov: number, aspect: number): number {
  const safe = Math.max(aspect, 0.3);
  const power = safe < REF_ASPECT ? 0.5 : 0.3;
  const half = Math.tan(degToRad(baseFov) / 2) * Math.pow(REF_ASPECT / safe, power);
  return clamp(radToDeg(2 * Math.atan(half)), 20, 78);
}

export function getCameraTransform(
  camCurve: THREE.CatmullRomCurve3,
  trainPos: THREE.Vector3,
  trainAhead: THREE.Vector3,
  t: number,
  elapsedTime: number,
  baseFov: number,
  aspectRatio: number,
): CameraTransform {
  const u = clamp(t, 0, 1);
  const position = camCurve.getPointAt(u);
  const right = new THREE.Vector3().crossVectors(camCurve.getTangentAt(u), UP);
  if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
  right.normalize();

  const swayX = Math.sin(elapsedTime * 0.73) * 0.12 + Math.sin(elapsedTime * 1.91) * 0.04;
  const swayY = Math.sin(elapsedTime * 1.13 + 1.7) * 0.08 + Math.sin(elapsedTime * 2.47) * 0.025;
  position.addScaledVector(right, swayX);
  position.y += swayY;

  // Portrait frames stay closer to the train so it is not cropped out.
  const lead = lerp(0.12, 0.45, clamp((aspectRatio - 0.5) / 1.28, 0, 1));
  const lookAt = trainPos.clone().lerp(trainAhead, lead);
  lookAt.y += 1.2;

  return {
    position,
    lookAt,
    fov: aspectSafeFov(baseFov, aspectRatio),
    roll: clamp(curvatureAt(camCurve, u) * 4, -0.12, 0.12),
  };
}

export function createCameraRig(): CameraRig {
  return {
    position: new THREE.Vector3(),
    lookAt: new THREE.Vector3(),
    fov: 45,
    roll: 0,
    initialised: false,
  };
}

/** Frame-rate independent damping. An uninitialised rig snaps to the target (hard cut). */
export function dampCameraRig(rig: CameraRig, target: CameraTransform, delta: number): void {
  const k = (lambda: number): number => (rig.initialised ? 1 - Math.exp(-lambda * delta) : 1);
  rig.position.lerp(target.position, k(4));
  rig.lookAt.lerp(target.lookAt, k(7));
  rig.fov = lerp(rig.fov, target.fov, k(3));
  rig.roll = lerp(rig.roll, target.roll, k(2.5));
  rig.initialised = true;
}
