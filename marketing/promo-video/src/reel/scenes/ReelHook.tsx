import React from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { COLORS } from '../../theme';
import { SPRING } from '../../lib/anim';
import { KineticText } from '../../components/KineticText';
import { Stage } from '../../components/Stage';

const BRIEF = 'Build me a focus timer app.';
const TYPE_START = 26;
const CHARS_PER_FRAME = 1.0;

// Beat 1 — the open loop. A huge claim plus the actual one-sentence brief
// typing itself out. The send button firing is the question the rest of the
// reel answers.
export const ReelHook: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();

  const typed = Math.max(0, Math.min(BRIEF.length, Math.floor((frame - TYPE_START) * CHARS_PER_FRAME)));
  const typingDone = typed >= BRIEF.length;
  const cursorOn = Math.floor(frame / 7) % 2 === 0;

  const pillP = spring({ frame: frame - 16, fps, config: { damping: 200 } });
  const sendP = spring({ frame: frame - (TYPE_START + BRIEF.length + 2), fps, config: SPRING.pop });
  const ringP = interpolate(frame, [TYPE_START + BRIEF.length + 4, TYPE_START + BRIEF.length + 26], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill>
      <Stage dur={dur} push={0.07} drift={-14}>
        {/* Brand anchor, visible from frame 0 (scroll-stop / cover frame). */}
        <AbsoluteFill style={{ alignItems: 'center' }}>
          <Img
            src={staticFile('wisp-wordmark.png')}
            style={{ width: 210, height: 'auto', marginTop: 220, opacity: 0.95 }}
          />
        </AbsoluteFill>

        <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', padding: '0 70px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 64 }}>
            <KineticText
              tokens={[{ t: 'I typed' }, { t: 'one sentence.', c: COLORS.coral }]}
              delay={2}
              stagger={1.6}
              fontSize={104}
              maxWidth={880}
            />

            {/* The brief, typing itself into a chat composer. */}
            <div
              style={{
                opacity: pillP,
                transform: `translateY(${interpolate(pillP, [0, 1], [40, 0])}px) scale(${interpolate(pillP, [0, 1], [0.95, 1])})`,
                width: Math.min(880, width - 120),
                display: 'flex',
                alignItems: 'center',
                gap: 18,
                padding: '24px 22px 24px 34px',
                borderRadius: 999,
                background: 'rgba(33,25,17,0.92)',
                border: `1.5px solid ${COLORS.cardBorderBright}`,
                boxShadow: '0 30px 80px rgba(0,0,0,0.55), 0 0 0 1px rgba(217,121,89,0.08)',
              }}
            >
              <span style={{ flex: 1, fontSize: 36, fontWeight: 500, color: COLORS.fg, whiteSpace: 'nowrap', overflow: 'hidden' }}>
                {BRIEF.slice(0, typed)}
                {!typingDone && cursorOn && (
                  <span
                    style={{
                      display: 'inline-block',
                      width: 18,
                      height: 36,
                      transform: 'translateY(4px)',
                      background: COLORS.coral,
                      marginLeft: 3,
                    }}
                  />
                )}
              </span>
              <span style={{ position: 'relative', width: 74, height: 74, flexShrink: 0 }}>
                {/* pulse ring when the brief fires */}
                <span
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: '50%',
                    border: `3px solid ${COLORS.coral}`,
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
                    background: `linear-gradient(135deg, ${COLORS.coralDeep}, ${COLORS.coral})`,
                    color: '#1b120b',
                    fontSize: 38,
                    fontWeight: 800,
                    transform: `scale(${interpolate(sendP, [0, 1], [0.85, 1])})`,
                    boxShadow: `0 14px 36px ${COLORS.coral}55`,
                  }}
                >
                  ↑
                </span>
              </span>
            </div>
          </div>
        </AbsoluteFill>
      </Stage>
    </AbsoluteFill>
  );
};
