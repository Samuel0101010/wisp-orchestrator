import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { LIGHT, LIGHT_SHADOW } from '../../light/theme';
import { SPRING } from '../../lib/anim';
import { KineticText } from '../../components/KineticText';
import { Stage } from '../../components/Stage';

// Beat 1 — the open loop, aimed at non-developers: you have the idea, you
// don't have the skills, and that stopped mattering. Bright, friendly, bold.
export const IdeaHook: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pillP = spring({ frame: frame - 64, fps, config: SPRING.pop });
  const arrowBob = Math.sin(frame / 8) * 6;

  return (
    <AbsoluteFill>
      <Stage dur={dur} push={0.07} drift={-14}>
        {/* Brand anchor, visible from frame 0 (scroll-stop / cover frame). */}
        <AbsoluteFill style={{ alignItems: 'center' }}>
          <Img src={staticFile('wisp-wordmark.png')} style={{ width: 210, height: 'auto', marginTop: 220 }} />
        </AbsoluteFill>

        <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', padding: '0 70px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 56 }}>
            <KineticText
              tokens={[{ t: 'Got an app idea —' }]}
              delay={2}
              stagger={1.6}
              fontSize={92}
              color={LIGHT.fg}
              maxWidth={900}
            />
            <KineticText
              tokens={[{ t: "but you can't", c: LIGHT.fg }, { t: 'code?', c: LIGHT.coralText }]}
              delay={18}
              stagger={1.6}
              fontSize={108}
              color={LIGHT.fg}
              maxWidth={900}
            />

            <div
              style={{
                opacity: pillP,
                transform: `translateY(${interpolate(pillP, [0, 1], [30, 0]) + arrowBob}px) scale(${interpolate(pillP, [0, 1], [0.85, 1])})`,
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                padding: '20px 44px',
                borderRadius: 999,
                background: `linear-gradient(90deg, ${LIGHT.coralDeep}, ${LIGHT.coral})`,
                color: '#FFF8EC',
                fontSize: 38,
                fontWeight: 700,
                boxShadow: LIGHT_SHADOW,
              }}
            >
              Watch this <span style={{ fontSize: 42 }}>↓</span>
            </div>
          </div>
        </AbsoluteFill>
      </Stage>
    </AbsoluteFill>
  );
};
