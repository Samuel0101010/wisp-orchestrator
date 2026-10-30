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
import { SPRING, ramp } from '../../lib/anim';
import { Stage } from '../../components/Stage';

// Beat 5 — the payoff that closes the hook's open loop: gates pass, the
// MERGED stamp slams down, and the real finished app slides up.
export const ReelShipped: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const gateP = spring({ frame: frame - 4, fps, config: { damping: 200 } });
  const stampP = spring({ frame: frame - 16, fps, config: SPRING.pop });
  const ringP = ramp(frame, 16, 44);
  const flash = interpolate(frame, [16, 30], [0.16, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const subP = spring({ frame: frame - 30, fps, config: { damping: 200 } });
  const phoneP = spring({ frame: frame - 42, fps, config: SPRING.gentle });
  const labelP = spring({ frame: frame - 58, fps, config: { damping: 200 } });

  return (
    <AbsoluteFill>
      <Stage dur={dur} push={0.06} drift={-10}>
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: 320 }}>
          {/* release gate row */}
          <div
            style={{
              opacity: gateP,
              transform: `translateY(${interpolate(gateP, [0, 1], [20, 0])}px)`,
              display: 'flex',
              alignItems: 'center',
              gap: 22,
              padding: '14px 30px',
              borderRadius: 999,
              background: 'rgba(108,192,138,0.1)',
              border: `1px solid ${COLORS.green}44`,
              fontSize: 27,
              fontWeight: 600,
            }}
          >
            <span style={{ color: COLORS.amber, fontWeight: 700 }}>Release gate</span>
            <span style={{ color: COLORS.green }}>Boot ✓</span>
            <span style={{ color: COLORS.green }}>Tests ✓</span>
            <span style={{ color: COLORS.green }}>E2E ✓</span>
          </div>

          {/* MERGED stamp */}
          <div style={{ position: 'relative', marginTop: 64 }}>
            <span
              style={{
                position: 'absolute',
                inset: -26,
                borderRadius: 36,
                border: `4px solid ${COLORS.green}`,
                opacity: (1 - ringP) * 0.7,
                transform: `scale(${1 + ringP * 0.55}) rotate(-6deg)`,
              }}
            />
            <div
              style={{
                opacity: stampP,
                transform: `rotate(-6deg) scale(${interpolate(stampP, [0, 1], [1.7, 1])})`,
                padding: '18px 54px',
                borderRadius: 28,
                border: `7px solid ${COLORS.green}`,
                color: COLORS.green,
                fontSize: 110,
                fontWeight: 800,
                letterSpacing: '0.04em',
                textShadow: `0 0 44px ${COLORS.green}66`,
                background: 'rgba(108,192,138,0.08)',
              }}
            >
              MERGED ✓
            </div>
          </div>

          <span
            style={{
              opacity: subP,
              transform: `translateY(${interpolate(subP, [0, 1], [14, 0])}px)`,
              marginTop: 58,
              fontSize: 34,
              fontWeight: 600,
              color: COLORS.fg,
            }}
          >
            And this is the app. <span style={{ color: COLORS.coral }}>Real & running.</span>
          </span>

          {/* the finished app, phone-framed */}
          <div
            style={{
              marginTop: 44,
              opacity: phoneP,
              transform: `translateY(${interpolate(phoneP, [0, 1], [420, 0])}px) rotate(${interpolate(phoneP, [0, 1], [6, 2])}deg)`,
              position: 'relative',
            }}
          >
            <div
              style={{
                width: 560,
                borderRadius: 40,
                overflow: 'hidden',
                border: `2px solid ${COLORS.cardBorderBright}`,
                background: COLORS.bgElevated,
                boxShadow: `0 60px 140px rgba(0,0,0,0.65), 0 0 60px ${COLORS.coral}22`,
                padding: 10,
              }}
            >
              <Img
                src={staticFile('screenshots/preview-box.png')}
                style={{ width: '100%', display: 'block', borderRadius: 30 }}
              />
            </div>
            <span
              style={{
                position: 'absolute',
                top: -24,
                right: -34,
                opacity: labelP,
                transform: `scale(${interpolate(labelP, [0, 1], [0.8, 1])}) rotate(4deg)`,
                padding: '10px 22px',
                borderRadius: 999,
                fontSize: 25,
                fontWeight: 700,
                color: '#1b120b',
                background: `linear-gradient(90deg, ${COLORS.coralDeep}, ${COLORS.coral})`,
                boxShadow: `0 16px 40px ${COLORS.coral}55`,
                whiteSpace: 'nowrap',
              }}
            >
              built by the crew
            </span>
          </div>
        </AbsoluteFill>
      </Stage>

      {/* impact flash on the stamp */}
      <AbsoluteFill style={{ background: '#fff', opacity: flash, pointerEvents: 'none' }} />
    </AbsoluteFill>
  );
};
