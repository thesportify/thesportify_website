import { useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { JourneyPhase, StationConfig } from '../types/journey';
import { useJourneyStore } from '../state/useJourneyStore';
import {
  createCameraRig,
  createCurve,
  dampCameraRig,
  getCameraTransform,
  getTrainTransform,
} from './SplineRail';

const MAX_DELTA = 1 / 20;
const SLOWMO_SCALE = 0.25;
const SLOWMO_HOLD = 0.92;
const TUNNEL_AT = 0.94;
const CLIMAX_SEC = 12;
const { clamp, damp, lerp, smoothstep } = THREE.MathUtils;

/** The master clock. Read it inside useFrame; only the Director writes to it. */
export const timeline = {
  /** Time-dilated seconds since the journey started */
  elapsed: 0,
  climaxElapsed: 0,
  /** Depth-of-field focus target (the train) */
  focus: new THREE.Vector3(),
};

/** Opacity for a full-screen black overlay that hides each station cut. */
export function getTunnelOpacity(progress: number, phase: JourneyPhase, index: number): number {
  if (phase === 'tunnel') return smoothstep(progress, TUNNEL_AT, 0.99);
  if (phase === 'transit' && index > 0) return 1 - smoothstep(progress, 0, 0.05);
  return 0;
}

function stepClock(stations: readonly StationConfig[], rawDelta: number): number {
  const s = useJourneyStore.getState();
  const station = stations[s.currentStationIndex];
  if (!station) return 0;

  const delta = Math.min(rawDelta, MAX_DELTA);
  const target = s.phase === 'slowmo' ? SLOWMO_SCALE : 1;
  let scale = damp(s.timeScale.current, target, 4, delta);
  if (Math.abs(scale - target) < 0.001) scale = target;
  const dt = delta * scale;

  if (s.phase === 'landing') {
    timeline.elapsed = 0;
    timeline.climaxElapsed = 0;
    return delta;
  }
  timeline.elapsed += dt;

  let phase: JourneyPhase = s.phase;
  let progress = s.stationProgress;

  if (phase === 'transit' || phase === 'slowmo' || phase === 'tunnel') {
    let step = dt / Math.max(station.durationSec, 1);
    // While waiting for answers, ease toward the hold point and never enter the tunnel.
    if (phase === 'slowmo') step *= clamp((SLOWMO_HOLD - progress) / 0.08, 0, 1);
    progress = Math.min(1, progress + step);

    const slowAt = clamp(station.slowMoAt, 0, 0.85);
    if (phase === 'transit' && !s.slowMoDone && station.prompts.length > 0 && progress >= slowAt) {
      phase = 'slowmo';
    } else if (phase === 'transit' && progress >= TUNNEL_AT) {
      phase = 'tunnel';
    } else if (phase === 'tunnel' && progress >= 1) {
      s.advanceStation();
      return dt;
    }
  } else if (phase === 'climax') {
    timeline.climaxElapsed += dt;
    if (timeline.climaxElapsed >= CLIMAX_SEC) phase = 'credits';
  }

  s.syncFrame({
    phase,
    stationProgress: progress,
    timeScale: { current: scale, target: phase === 'slowmo' ? SLOWMO_SCALE : 1 },
  });
  return dt;
}

/**
 * Mount once, inside <Canvas>. `stations` must be a stable reference.
 * The store's stationProgress changes every frame, so select it sparingly in React.
 */
export function useDirector(
  stations: readonly StationConfig[],
  trainRef: RefObject<THREE.Object3D | null>,
): typeof timeline {
  const curves = useMemo(
    () =>
      stations.map((s) => ({
        train: createCurve(s.trainPoints),
        camera: createCurve(s.cameraPoints),
      })),
    [stations],
  );
  const rig = useRef(createCameraRig());
  const shownIndex = useRef(-1);

  useFrame(({ camera, size }, delta) => {
    const dt = stepClock(stations, delta);

    const { currentStationIndex: index, stationProgress: p, phase } = useJourneyStore.getState();
    const station = stations[index];
    const curve = curves[index];
    if (!station || !curve) return;

    if (shownIndex.current !== index || phase === 'landing') {
      shownIndex.current = index;
      rig.current.initialised = false;
    }

    const train = getTrainTransform(curve.train, p);
    trainRef.current?.position.copy(train.position);
    trainRef.current?.quaternion.copy(train.quaternion);
    timeline.focus.copy(train.position);

    if (!(camera instanceof THREE.PerspectiveCamera)) return;

    const [fovStart, fovEnd] = station.cameraFov;
    const shot = getCameraTransform(
      curve.camera,
      train.position,
      train.lookAtPoint,
      p,
      timeline.elapsed,
      lerp(fovStart, fovEnd, smoothstep(p, 0, 1)),
      size.width / Math.max(size.height, 1),
    );
    dampCameraRig(rig.current, shot, dt);

    camera.position.copy(rig.current.position);
    camera.up.set(0, 1, 0);
    camera.lookAt(rig.current.lookAt);
    camera.rotateZ(rig.current.roll);
    if (Math.abs(camera.fov - rig.current.fov) > 0.01) {
      camera.fov = rig.current.fov;
      camera.updateProjectionMatrix();
    }
  });

  return timeline;
}
