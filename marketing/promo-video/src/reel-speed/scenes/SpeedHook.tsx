import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { LIGHT } from '../../light/theme';
import { KineticText } from '../../components/KineticText';
import { Stage } from '../../components/Stage';

// Beat 1 — the time-lapse framing. The huge RunClock (overlay) sits mid-frame;
// this scene supplies the claim above it and the brand anchor on top.
export const SpeedHook: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const subP = spring({ frame: frame - 34, fps, config: { damping: 200 } });

  return (
    <AbsoluteFill>
      <Stage dur={dur} push={0.06} drift={-12}>
        {/* Brand anchor, visible from frame 0 (scroll-stop / cover frame). */}
        <AbsoluteFill style={{ alignItems: 'center' }}>
          <Img src={staticFile('wisp-wordmark.png')} style={{ width: 210, height: 'auto', marginTop: 200 }} />
        </AbsoluteFill>

        <AbsoluteFill style={{ alignItems: 'center', paddingTop: 380 }}>
          <KineticText
            tokens={[{ t: 'One' }, { t: 'real run.', c: LIGHT.coralText }]}
            delay={2}
            stagger={1.8}
            fontSize={110}
            color={LIGHT.fg}
            maxWidth={900}
          />
          <span
            style={{
              opacity: subP,
              transform: `translateY(${interpolate(subP, [0, 1], [16, 0])}px)`,
              marginTop: 30,
              fontSize: 40,
              fontWeight: 600,
              color: LIGHT.muted,
            }}
          >
            compressed into 25 seconds
          </span>
          {/* the big RunClock overlay occupies the band below (~y 820–1040) */}
        </AbsoluteFill>
      </Stage>
    </AbsoluteFill>
  );
};
