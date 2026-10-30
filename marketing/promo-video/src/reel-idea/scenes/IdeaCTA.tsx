import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { LIGHT, LIGHT_SHADOW, LIGHT_SHADOW_LG } from '../../light/theme';
import { MONO } from '../../fonts';
import { SPRING } from '../../lib/anim';
import { Eyebrow } from '../../components/primitives';
import { KineticText } from '../../components/KineticText';
import { Stage } from '../../components/Stage';

const COMMANDS = [
  'claude plugin marketplace add Samuel0101010/wisp-orchestrator',
  'claude plugin install wisp@wisp-local',
  'claude /wisp-dashboard',
];

// Beat 7 — the ask, made concrete: a dark terminal (pops on the cream page)
// with the real three install commands landing line by line, then the URL.
export const IdeaCTA: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();

  const termP = spring({ frame: frame - 16, fps, config: { damping: 200 } });
  const readyP = spring({ frame: frame - 96, fps, config: SPRING.pop });
  const urlP = spring({ frame: frame - 110, fps, config: { damping: 200 } });
  const mascotP = spring({ frame: frame - 92, fps, config: SPRING.pop });
  const bob = Math.sin(frame / 9) * 6;

  return (
    <AbsoluteFill>
      <Stage dur={dur} push={0.04} drift={-8}>
        <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', padding: '0 60px', paddingBottom: 110 }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 46 }}>
            <Eyebrow delay={4} fontSize={26} color={LIGHT.coralText}>
              Free &amp; open source
            </Eyebrow>
            <KineticText
              tokens={[{ t: 'Get your' }, { t: 'team.', c: LIGHT.coralText }]}
              delay={8}
              stagger={2}
              fontSize={92}
              color={LIGHT.fg}
              maxWidth={760}
            />

            {/* dark terminal card with the real three commands */}
            <div
              style={{
                opacity: termP,
                transform: `translateY(${interpolate(termP, [0, 1], [40, 0])}px)`,
                width: Math.min(980, width - 100),
                borderRadius: 26,
                background: '#241B12',
                border: '1.5px solid #3A2E22',
                boxShadow: LIGHT_SHADOW_LG,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '16px 24px',
                  borderBottom: '1px solid #3A2E22',
                }}
              >
                {['#E8694A', '#EBB270', '#6CC08A'].map((c) => (
                  <span key={c} style={{ width: 13, height: 13, borderRadius: '50%', background: c }} />
                ))}
                <span style={{ marginLeft: 10, fontFamily: MONO, fontSize: 21, color: '#B3A38C' }}>terminal</span>
              </div>
              <div style={{ padding: '26px 30px', display: 'flex', flexDirection: 'column', gap: 20 }}>
                {COMMANDS.map((cmd, i) => {
                  const at = 26 + i * 22;
                  const p = spring({ frame: frame - at, fps, config: { damping: 200 } });
                  const okP = spring({ frame: frame - (at + 14), fps, config: SPRING.pop });
                  return (
                    <div
                      key={cmd}
                      style={{
                        opacity: p,
                        transform: `translateX(${interpolate(p, [0, 1], [-18, 0])}px)`,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 14,
                        fontFamily: MONO,
                        fontSize: 22,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <span style={{ color: LIGHT.coral, fontWeight: 700 }}>$</span>
                      <span style={{ color: '#F6F0E4' }}>{cmd}</span>
                      <span style={{ opacity: okP, color: '#6CC08A', fontWeight: 700, marginLeft: 'auto' }}>✓</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 26 }}>
              <Img
                src={staticFile('wisp-mascot.png')}
                style={{
                  width: 116,
                  height: 'auto',
                  opacity: mascotP,
                  transform: `translateY(${bob}px) scale(${mascotP})`,
                  filter: 'drop-shadow(0 16px 30px rgba(96,66,38,0.30))',
                }}
              />
              <div
                style={{
                  opacity: readyP,
                  transform: `scale(${interpolate(readyP, [0, 1], [0.85, 1])})`,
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
                Your team is ready.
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
