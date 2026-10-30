import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig, Easing } from 'remotion';
import { LIGHT, LIGHT_SHADOW, LIGHT_SHADOW_LG } from '../light/theme';
import { MONO } from '../fonts';
import { SPRING } from '../lib/anim';
import { CLOCK_FREEZE_FRAME, RUN_SECONDS } from './speed.config';

// The reel's signature element: a run clock racing 0:00 → 12:46 across the
// whole video (time-lapse made explicit), freezing on the MERGED stamp. Lives
// OUTSIDE the TransitionSeries so it never slides with the scenes — it starts
// huge in the hook, then docks to a top pill for the rest of the reel.
export const RunClock: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const t = Math.min(1, frame / CLOCK_FREEZE_FRAME);
  const secs = Math.floor(RUN_SECONDS * Math.pow(t, 1.6));
  const mm = Math.floor(secs / 60);
  const ss = String(secs % 60).padStart(2, '0');
  const frozen = frame >= CLOCK_FREEZE_FRAME;

  // big center (hook) → docked top pill
  const dock = interpolate(frame, [96, 124], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const introP = spring({ frame: frame - 6, fps, config: SPRING.gentle });

  // freeze pulse on the MERGED stamp
  const pulseP = spring({ frame: frame - CLOCK_FREEZE_FRAME, fps, config: SPRING.pop });
  const pulse = 1 + 0.14 * Math.sin(Math.min(1, pulseP) * Math.PI);

  const top = interpolate(dock, [0, 1], [820, 196]);
  const fontSize = interpolate(dock, [0, 1], [150, 46]);
  const padV = interpolate(dock, [0, 1], [30, 12]);
  const padH = interpolate(dock, [0, 1], [70, 30]);
  const labelSize = interpolate(dock, [0, 1], [26, 19]);
  const border = frozen ? LIGHT.green : LIGHT.cardBorderBright;
  const color = frozen ? LIGHT.greenDeep : LIGHT.fg;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', alignItems: 'center' }}>
      <div
        style={{
          position: 'absolute',
          top,
          opacity: introP,
          transform: `scale(${interpolate(introP, [0, 1], [0.8, 1]) * pulse})`,
          display: 'flex',
          alignItems: 'center',
          gap: interpolate(dock, [0, 1], [26, 14]),
          padding: `${padV}px ${padH}px`,
          borderRadius: 999,
          background: LIGHT.cardSolid,
          border: `2.5px solid ${border}`,
          boxShadow: dock < 0.5 ? LIGHT_SHADOW_LG : LIGHT_SHADOW,
        }}
      >
        <span
          style={{
            width: interpolate(dock, [0, 1], [22, 13]),
            height: interpolate(dock, [0, 1], [22, 13]),
            borderRadius: '50%',
            background: frozen ? LIGHT.green : LIGHT.coral,
            opacity: frozen ? 1 : 0.55 + 0.45 * Math.sin(frame / 4),
            flexShrink: 0,
          }}
        />
        <span
          style={{
            fontFamily: MONO,
            fontSize,
            fontWeight: 700,
            color,
            fontVariantNumeric: 'tabular-nums',
            letterSpacing: '0.02em',
            lineHeight: 1,
          }}
        >
          {mm}:{ss}
        </span>
        <span
          style={{
            fontSize: labelSize,
            fontWeight: 700,
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            color: frozen ? LIGHT.greenDeep : LIGHT.muted,
            alignSelf: 'center',
            marginTop: interpolate(dock, [0, 1], [14, 4]),
          }}
        >
          {frozen ? 'merged' : 'run time'}
        </span>
      </div>
    </AbsoluteFill>
  );
};
