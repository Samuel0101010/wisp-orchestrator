import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS } from '../../theme';
import { SPRING } from '../../lib/anim';
import { Wordmark } from '../../components/Wordmark';
import { KineticText } from '../../components/KineticText';
import { Stage } from '../../components/Stage';

const CHIPS = ['Free', 'Open source', 'Claude Code plugin'];

// Beat 6 — identity slam: who made that happen.
export const ReelBrand: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const mascotP = spring({ frame: frame - 30, fps, config: SPRING.pop });
  const bob = Math.sin(frame / 9) * 6;

  return (
    <AbsoluteFill>
      <Stage dur={dur} push={0.07} drift={-12}>
        <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', padding: '0 80px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 52 }}>
            <Wordmark delay={2} width={width * 0.74} />
            <KineticText
              tokens={[{ t: 'Your' }, { t: 'AI dev team.', c: COLORS.coral }, { t: 'On your machine.' }]}
              delay={10}
              stagger={2}
              fontSize={56}
              maxWidth={840}
            />
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
              {CHIPS.map((c, i) => {
                const cp = spring({ frame: frame - (26 + i * 7), fps, config: { damping: 200 } });
                return (
                  <span
                    key={c}
                    style={{
                      opacity: cp,
                      transform: `translateY(${interpolate(cp, [0, 1], [12, 0])}px)`,
                      padding: '12px 26px',
                      borderRadius: 999,
                      fontSize: 27,
                      fontWeight: 600,
                      color: COLORS.fg,
                      background: 'rgba(255,255,255,0.06)',
                      border: `1px solid ${COLORS.cardBorderBright}`,
                    }}
                  >
                    {c}
                  </span>
                );
              })}
            </div>
            <Img
              src={staticFile('wisp-mascot.png')}
              style={{
                width: 150,
                height: 'auto',
                opacity: mascotP,
                transform: `translateY(${bob}px) scale(${mascotP})`,
                filter: 'drop-shadow(0 16px 30px rgba(0,0,0,0.5))',
              }}
            />
          </div>
        </AbsoluteFill>
      </Stage>
    </AbsoluteFill>
  );
};
