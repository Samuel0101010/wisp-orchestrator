import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { LIGHT, LIGHT_SHADOW, LIGHT_SHADOW_LG } from '../../light/theme';
import { MONO } from '../../fonts';
import { SPRING } from '../../lib/anim';
import { Eyebrow } from '../../components/primitives';
import { KineticText } from '../../components/KineticText';
import { Stage } from '../../components/Stage';

const QUERY = 'wisp-orchestrator';
const TYPE_START = 34;
const CHARS_PER_FRAME = 0.55;

// Beat 6 — the ask, held long enough to act on: "imagine an hour", then a
// GitHub search bar typing the exact term, a star button, the URL.
export const SpeedCTA: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();

  const typed = Math.max(0, Math.min(QUERY.length, Math.floor((frame - TYPE_START) * CHARS_PER_FRAME)));
  const cursorOn = Math.floor(frame / 8) % 2 === 0;
  const barP = spring({ frame: frame - 22, fps, config: { damping: 200 } });
  const starP = spring({ frame: frame - 84, fps, config: SPRING.pop });
  const urlP = spring({ frame: frame - 98, fps, config: { damping: 200 } });
  const mascotP = spring({ frame: frame - 80, fps, config: SPRING.pop });
  const bob = Math.sin(frame / 9) * 6;
  const starPulse = 1 + 0.04 * Math.sin(frame / 11);

  return (
    <AbsoluteFill>
      <Stage dur={dur} push={0.04} drift={-8}>
        <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', padding: '0 70px', paddingBottom: 110 }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 48 }}>
            <Eyebrow delay={4} fontSize={26} color={LIGHT.coralText}>
              That was 25 seconds
            </Eyebrow>
            <KineticText
              tokens={[{ t: 'Imagine' }, { t: 'an hour.', c: LIGHT.coralText }]}
              delay={8}
              stagger={2}
              fontSize={100}
              color={LIGHT.fg}
              maxWidth={880}
            />

            {/* GitHub-style search bar typing the exact query */}
            <div
              style={{
                opacity: barP,
                transform: `translateY(${interpolate(barP, [0, 1], [30, 0])}px)`,
                width: Math.min(900, width - 120),
                display: 'flex',
                alignItems: 'center',
                gap: 22,
                padding: '26px 36px',
                borderRadius: 999,
                background: LIGHT.cardSolid,
                border: `1.5px solid ${LIGHT.cardBorderBright}`,
                boxShadow: LIGHT_SHADOW_LG,
              }}
            >
              <svg width="38" height="38" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
                <circle cx="10.5" cy="10.5" r="6.5" stroke={LIGHT.muted} strokeWidth="2.4" />
                <path d="M15.5 15.5 L21 21" stroke={LIGHT.muted} strokeWidth="2.4" strokeLinecap="round" />
              </svg>
              <span style={{ fontFamily: MONO, fontSize: 42, fontWeight: 500, color: LIGHT.fg, whiteSpace: 'nowrap' }}>
                {QUERY.slice(0, typed)}
                {cursorOn && (
                  <span
                    style={{
                      display: 'inline-block',
                      width: 20,
                      height: 42,
                      transform: 'translateY(5px)',
                      background: LIGHT.coral,
                      marginLeft: 3,
                    }}
                  />
                )}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
              <Img
                src={staticFile('wisp-mascot.png')}
                style={{
                  width: 120,
                  height: 'auto',
                  opacity: mascotP,
                  transform: `translateY(${bob}px) scale(${mascotP})`,
                  filter: 'drop-shadow(0 16px 30px rgba(96,66,38,0.30))',
                }}
              />
              <div
                style={{
                  opacity: starP,
                  transform: `scale(${interpolate(starP, [0, 1], [0.85, 1]) * starPulse})`,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  padding: '20px 38px',
                  borderRadius: 999,
                  background: `linear-gradient(90deg, ${LIGHT.coralDeep}, ${LIGHT.coral})`,
                  color: '#FFF8EC',
                  fontWeight: 700,
                  fontSize: 32,
                  boxShadow: LIGHT_SHADOW,
                }}
              >
                <span style={{ fontSize: 36 }}>★</span> Star it on GitHub
              </div>
            </div>

            <span style={{ opacity: urlP, fontFamily: MONO, fontSize: 26, color: LIGHT.muted }}>
              github.com/Samuel0101010/wisp-orchestrator
            </span>
          </div>
        </AbsoluteFill>
      </Stage>
    </AbsoluteFill>
  );
};
