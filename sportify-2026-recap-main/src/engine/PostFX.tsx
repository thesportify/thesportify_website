import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  Bloom,
  ChromaticAberration,
  DepthOfField,
  EffectComposer,
  Vignette,
} from '@react-three/postprocessing';
import type { DepthOfFieldEffect } from 'postprocessing';
import { Vector2 } from 'three';
import { useJourneyStore } from '../state/useJourneyStore';
import { timeline } from './Director';

const ABERRATION = new Vector2(0.0006, 0.0004);

function CinematicFX() {
  const dof = useRef<DepthOfFieldEffect>(null);

  useFrame(() => {
    // Share the vector so autofocus follows the train without re-rendering.
    if (dof.current) dof.current.target = timeline.focus;
  });

  return (
    <EffectComposer multisampling={4}>
      <DepthOfField ref={dof} worldFocusRange={24} bokehScale={2.5} />
      <Bloom mipmapBlur intensity={0.85} luminanceThreshold={0.85} luminanceSmoothing={0.2} />
      <ChromaticAberration offset={ABERRATION} radialModulation modulationOffset={0.35} />
      <Vignette offset={0.25} darkness={0.7} />
    </EffectComposer>
  );
}

export function PostFX() {
  const tier = useJourneyStore((s) => s.qualityTier);

  if (tier === 'high') return <CinematicFX key="high" />;

  const low = tier === 'low';
  return (
    <EffectComposer key={tier} multisampling={0}>
      <Bloom
        mipmapBlur
        intensity={low ? 0.35 : 0.55}
        levels={low ? 4 : 6}
        resolutionScale={low ? 0.35 : 0.5}
        luminanceThreshold={0.9}
      />
      <Vignette offset={0.3} darkness={0.6} />
    </EffectComposer>
  );
}
