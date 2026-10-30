import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { LIGHT, LIGHT_SHADOW, LIGHT_SHADOW_LG } from '../../light/theme';
import { SPRING } from '../../lib/anim';
import { KineticText } from '../../components/KineticText';
import { Stage } from '../../components/Stage';

const BRIEF = 'An app that splits the bill with friends.';
const TYPE_START = 14;
const CHARS_PER_FRAME = 1.2;

// Beat 2 — the entire "spec": one plain-English sentence typing itself into a
// chat composer. No jargon, no code — that's the whole point.
export const IdeaBrief: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();

  const typed = Math.max(0, Math.min(BRIEF.length, Math.floor((frame - TYPE_START) * CHARS_PER_FRAME)));
  const typingDone = typed >= BRIEF.length;
  const cursorOn = Math.floor(frame / 7) % 2 === 0;

  const pillP = spring({ frame: frame - 4, fps, config: { damping: 200 } });
  const sendP = spring({ frame: frame - (TYPE_START + Math.ceil(BRIEF.length / CHARS_PER_FRAME) + 3), fps, config: SPRING.pop });
  const ringP = interpolate(frame, [TYPE_START + Math.ceil(BRIEF.length / CHARS_PER_FRAME) + 5, dur - 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const subP = spring({ frame: frame - 58, fps, config: { damping: 200 } });

  return (
    <AbsoluteFill>
      <Stage dur={dur} push={0.06} drift={-12}>
        <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', padding: '0 60px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 60 }}>
            <KineticText
              tokens={[{ t: 'Just' }, { t: 'describe it.', c: LIGHT.coralText }]}
              delay={2}
              stagger={2}
              fontSize={96}
              color={LIGHT.fg}
              maxWidth={760}
            />

            {/* The idea, typing itself into a chat composer. */}
            <div
              style={{
                opacity: pillP,
                transform: `translateY(${interpolate(pillP, [0, 1], [40, 0])}px)`,
                width: Math.min(940, width - 100),
                display: 'flex',
                alignItems: 'center',
                gap: 18,
                padding: '26px 24px 26px 36px',
                borderRadius: 999,
                background: LIGHT.cardSolid,
                border: `1.5px solid ${LIGHT.cardBorderBright}`,
                boxShadow: LIGHT_SHADOW_LG,
              }}
            >
              <span
                style={{
                  flex: 1,
                  fontSize: 34,
                  fontWeight: 500,
                  color: LIGHT.fg,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                }}
              >
                {BRIEF.slice(0, typed)}
                {!typingDone && cursorOn && (
                  <span
                    style={{
                      display: 'inline-block',
                      width: 16,
                      height: 34,
                      transform: 'translateY(4px)',
                      background: LIGHT.coral,
                      marginLeft: 3,
                    }}
                  />
                )}
              </span>
              <span style={{ position: 'relative', width: 74, height: 74, flexShrink: 0 }}>
                <span
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: '50%',
                    border: `3px solid ${LIGHT.coral}`,
                    opacity: (1 - ringP) * 0.8,
                    transform: `scale(${1 + ringP * 0.9})`,
                  }}
                />
                <span
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: `linear-gradient(135deg, ${LIGHT.coralDeep}, ${LIGHT.coral})`,
                    color: '#FFF8EC',
                    fontSize: 38,
                    fontWeight: 800,
                    transform: `scale(${interpolate(sendP, [0, 1], [0.85, 1])})`,
                    boxShadow: LIGHT_SHADOW,
                  }}
                >
                  ↑
                </span>
              </span>
            </div>

            <span
              style={{
                opacity: subP,
                transform: `translateY(${interpolate(subP, [0, 1], [14, 0])}px)`,
                fontSize: 34,
                fontWeight: 600,
                color: LIGHT.muted,
              }}
            >
              No specs. No jargon. No code.
            </span>
          </div>
        </AbsoluteFill>
      </Stage>
    </AbsoluteFill>
  );
};
