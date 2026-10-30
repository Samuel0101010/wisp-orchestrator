import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { LIGHT, LIGHT_SHADOW_LG } from '../../light/theme';
import { SPRING, ramp } from '../../lib/anim';
import { KineticText } from '../../components/KineticText';
import { Stage } from '../../components/Stage';

// Beat 5 — the payoff: the MERGED stamp slams down and the run clock (overlay)
// freezes green at 12:46. Confetti motes celebrate without going full party.
export const SpeedMerged: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const STAMP_AT = 20;
  const gateP = spring({ frame: frame - 4, fps, config: { damping: 200 } });
  const stampP = spring({ frame: frame - STAMP_AT, fps, config: SPRING.pop });
  const ringP = ramp(frame, STAMP_AT, STAMP_AT + 28);
  const flash = interpolate(frame, [STAMP_AT, STAMP_AT + 14], [0.22, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const subP = spring({ frame: frame - (STAMP_AT + 16), fps, config: { damping: 200 } });
  const noteP = spring({ frame: frame - (STAMP_AT + 34), fps, config: { damping: 200 } });

  // git merge graphic: main line, feature branch curving in, commits, merge dot
  const mainDraw = ramp(frame, STAMP_AT + 24, STAMP_AT + 42);
  const branchDraw = ramp(frame, STAMP_AT + 34, STAMP_AT + 58);
  const mergeP = spring({ frame: frame - (STAMP_AT + 58), fps, config: SPRING.pop });
  const mergeRing = ramp(frame, STAMP_AT + 58, STAMP_AT + 84);
  const BRANCH_DOTS = [
    { x: 222, y: 100, at: 38 },
    { x: 315, y: 175, at: 46 },
    { x: 419, y: 250, at: 54 },
  ];

  // light confetti burst from the stamp
  const confetti = Array.from({ length: 18 }).map((_, i) => {
    const ang = (i / 18) * Math.PI * 2;
    const dist = ramp(frame, STAMP_AT + 2, STAMP_AT + 34) * (140 + (i % 5) * 46);
    const op = Math.max(0, 1 - ramp(frame, STAMP_AT + 16, STAMP_AT + 44));
    const colors = [LIGHT.coral, LIGHT.amber, LIGHT.green, LIGHT.blue];
    return { x: Math.cos(ang) * dist, y: Math.sin(ang) * dist * 0.7, op, c: colors[i % 4], r: 5 + (i % 3) * 3 };
  });

  return (
    <AbsoluteFill>
      <Stage dur={dur} push={0.06} drift={-10}>
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: 340 }}>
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
              background: 'rgba(62,157,99,0.08)',
              border: `1.5px solid ${LIGHT.green}66`,
              fontSize: 27,
              fontWeight: 600,
            }}
          >
            <span style={{ color: LIGHT.amber, fontWeight: 700 }}>Release gate</span>
            <span style={{ color: LIGHT.greenDeep }}>Boot ✓</span>
            <span style={{ color: LIGHT.greenDeep }}>Tests ✓</span>
            <span style={{ color: LIGHT.greenDeep }}>E2E ✓</span>
          </div>

          {/* MERGED stamp */}
          <div style={{ position: 'relative', marginTop: 86 }}>
            {confetti.map((cf, i) => (
              <span
                key={i}
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  transform: `translate(${cf.x}px, ${cf.y}px)`,
                  width: cf.r,
                  height: cf.r,
                  borderRadius: 2,
                  background: cf.c,
                  opacity: cf.op,
                }}
              />
            ))}
            <span
              style={{
                position: 'absolute',
                inset: -26,
                borderRadius: 36,
                border: `4px solid ${LIGHT.green}`,
                opacity: (1 - ringP) * 0.7,
                transform: `scale(${1 + ringP * 0.55}) rotate(-6deg)`,
              }}
            />
            <div
              style={{
                opacity: stampP,
                transform: `rotate(-6deg) scale(${interpolate(stampP, [0, 1], [1.7, 1])})`,
                padding: '20px 58px',
                borderRadius: 30,
                border: `7px solid ${LIGHT.green}`,
                color: LIGHT.greenDeep,
                fontSize: 122,
                fontWeight: 800,
                letterSpacing: '0.04em',
                background: LIGHT.cardSolid,
                boxShadow: LIGHT_SHADOW_LG,
              }}
            >
              MERGED ✓
            </div>
          </div>

          <span
            style={{
              opacity: subP,
              transform: `translateY(${interpolate(subP, [0, 1], [14, 0])}px)`,
              marginTop: 84,
              fontSize: 46,
              fontWeight: 700,
              color: LIGHT.fg,
            }}
          >
            Reviewed. Gated. <span style={{ color: LIGHT.greenDeep }}>Merged.</span>
          </span>
          <span
            style={{
              opacity: noteP,
              marginTop: 26,
              fontSize: 32,
              fontWeight: 600,
              color: LIGHT.muted,
            }}
          >
            12 minutes of real work — no babysitting.
          </span>

          {/* the branch landing on main */}
          <svg width={760} height={340} viewBox="0 0 760 340" style={{ marginTop: 44, overflow: 'visible' }}>
            <path
              d="M 40 270 H 720"
              fill="none"
              stroke={LIGHT.cardBorderBright}
              strokeWidth={7}
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - mainDraw}
            />
            <path
              d="M 140 80 C 300 80, 320 270, 520 270"
              fill="none"
              stroke={LIGHT.coral}
              strokeWidth={7}
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - branchDraw}
            />
            {BRANCH_DOTS.map((d, i) => {
              const dp = spring({ frame: frame - (STAMP_AT + d.at), fps, config: SPRING.pop });
              return (
                <circle key={i} cx={d.x} cy={d.y} r={13 * Math.min(1, dp)} fill={LIGHT.cardSolid} stroke={LIGHT.coral} strokeWidth={5} />
              );
            })}
            <circle cx={100} cy={270} r={13 * Math.min(1, ramp(frame, STAMP_AT + 28, STAMP_AT + 34))} fill={LIGHT.cardSolid} stroke={LIGHT.cardBorderBright} strokeWidth={5} />
            <circle
              cx={520}
              cy={270}
              r={34 * (1 + mergeRing * 0.9)}
              fill="none"
              stroke={LIGHT.green}
              strokeWidth={4}
              opacity={frame >= STAMP_AT + 58 ? (1 - mergeRing) * 0.7 : 0}
            />
            <circle cx={520} cy={270} r={20 * Math.min(1, mergeP)} fill={LIGHT.green} />
            <text
              x={150}
              y={46}
              fontSize={26}
              fontWeight={700}
              fill={LIGHT.coralText}
              fontFamily="JetBrains Mono, monospace"
              opacity={branchDraw}
            >
              wt-auth-flow
            </text>
            <text
              x={40}
              y={322}
              fontSize={26}
              fontWeight={700}
              fill={LIGHT.muted}
              fontFamily="JetBrains Mono, monospace"
              opacity={mainDraw}
            >
              main
            </text>
          </svg>
        </AbsoluteFill>
      </Stage>

      {/* warm impact flash on the stamp */}
      <AbsoluteFill style={{ background: '#FFF6E4', opacity: flash, pointerEvents: 'none' }} />
    </AbsoluteFill>
  );
};
