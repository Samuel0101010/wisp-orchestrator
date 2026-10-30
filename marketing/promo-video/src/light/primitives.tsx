import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { LIGHT } from './theme';

// Soft drifting motes — the light-mode counterpart of the dark embers: small
// warm dots floating upward, low opacity, no neon glow.
const Motes: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const N = 26;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {Array.from({ length: N }).map((_, i) => {
        const seed = (i * 37) % 100;
        const speed = 2.4 + (seed % 5);
        const size = 3 + (seed % 5);
        const x = ((i * 73) % 100) + Math.sin(t * 0.1 + i) * 1.4;
        const y = 105 - ((t * speed + ((i * 17) % 100)) % 115);
        const op = 0.05 + 0.1 * Math.abs(Math.sin(t * 0.4 + i));
        const color = i % 3 === 0 ? LIGHT.amber : LIGHT.coral;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: `${x}%`,
              top: `${y}%`,
              width: size,
              height: size,
              borderRadius: '50%',
              background: color,
              opacity: op,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

// Animated cream ground: drifting coral/amber washes over warm paper, soft
// top light, motes, and a faint masked grid. Bright, airy, alive.
export const LightBackdrop: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const g1x = 28 + Math.sin(t * 0.16) * 11;
  const g1y = 22 + Math.cos(t * 0.12) * 8;
  const g2x = 76 + Math.cos(t * 0.09) * 9;
  const g2y = 70 + Math.sin(t * 0.14) * 7;
  return (
    <AbsoluteFill style={{ backgroundColor: LIGHT.bg }}>
      <AbsoluteFill
        style={{ background: `radial-gradient(62% 62% at ${g1x}% ${g1y}%, rgba(217,121,89,0.16), transparent 68%)` }}
      />
      <AbsoluteFill
        style={{ background: `radial-gradient(60% 60% at ${g2x}% ${g2y}%, rgba(192,138,54,0.13), transparent 70%)` }}
      />
      <AbsoluteFill
        style={{ background: 'radial-gradient(95% 60% at 50% 110%, rgba(217,121,89,0.10), transparent 60%)' }}
      />
      <AbsoluteFill
        style={{ background: 'radial-gradient(120% 70% at 50% -10%, rgba(255,255,255,0.65), transparent 52%)' }}
      />
      <Motes />
      <AbsoluteFill
        style={{
          backgroundImage:
            'linear-gradient(rgba(96,66,38,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(96,66,38,0.05) 1px, transparent 1px)',
          backgroundSize: '76px 76px',
          WebkitMaskImage: 'radial-gradient(88% 88% at 50% 45%, black, transparent)',
          maskImage: 'radial-gradient(88% 88% at 50% 45%, black, transparent)',
        }}
      />
    </AbsoluteFill>
  );
};

// Gentle warm edge falloff — keeps focus centred without dimming the page.
export const LightVignette: React.FC = () => (
  <AbsoluteFill
    style={{
      pointerEvents: 'none',
      background: 'radial-gradient(130% 130% at 50% 50%, transparent 66%, rgba(96,66,38,0.16))',
    }}
  />
);

// Thin coral playback bar growing 0→100% across the whole video.
export const LightProgressBar: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const pct = interpolate(frame, [0, durationInFrames - 1], [0, 100], { extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ justifyContent: 'flex-end', pointerEvents: 'none' }}>
      <div style={{ height: 4, width: '100%', background: 'rgba(96,66,38,0.10)' }}>
        <div
          style={{
            height: '100%',
            width: `${pct}%`,
            background: `linear-gradient(90deg, ${LIGHT.coralDeep}, ${LIGHT.coral} 60%, ${LIGHT.coralBright})`,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
