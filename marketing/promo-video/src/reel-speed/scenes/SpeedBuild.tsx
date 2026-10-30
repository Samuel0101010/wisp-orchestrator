import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig, Easing } from 'remotion';
import { LIGHT, LIGHT_SHADOW } from '../../light/theme';
import { MONO } from '../../fonts';
import { SPRING, ramp } from '../../lib/anim';
import { KineticText } from '../../components/KineticText';
import { Stage } from '../../components/Stage';

const LANES = [
  { path: 'worktrees/wt-auth-flow', c: LIGHT.coralText, commits: [0.3, 0.62, 0.88] },
  { path: 'worktrees/wt-ui-polish', c: LIGHT.blue, commits: [0.4, 0.78] },
  { path: 'worktrees/wt-api-tests', c: LIGHT.amber, commits: [0.34, 0.7, 0.94] },
];

// Beat 3 — the build: three isolated worktree lanes race, commit dots land on
// the bars, and the lines-of-code counter sprints. Real work, made kinetic.
export const SpeedBuild: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();

  const lines = Math.round(ramp(frame, 10, dur - 8, Easing.out(Easing.quad)) * 1204);
  const counterP = spring({ frame: frame - 12, fps, config: SPRING.pop });

  return (
    <AbsoluteFill>
      <Stage dur={dur} push={0.06} drift={-12}>
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: 320 }}>
          <KineticText
            tokens={[{ t: 'Real code.' }, { t: 'Isolated.', c: LIGHT.coralText }]}
            delay={2}
            stagger={2}
            fontSize={92}
            color={LIGHT.fg}
            maxWidth={760}
          />

          {/* racing line counter */}
          <div
            style={{
              opacity: counterP,
              transform: `scale(${interpolate(counterP, [0, 1], [0.85, 1])})`,
              display: 'flex',
              alignItems: 'baseline',
              gap: 16,
              marginTop: 64,
              padding: '20px 40px',
              borderRadius: 24,
              background: LIGHT.card,
              border: `1.5px solid ${LIGHT.cardBorder}`,
              boxShadow: LIGHT_SHADOW,
            }}
          >
            <span
              style={{
                fontFamily: MONO,
                fontSize: 64,
                fontWeight: 700,
                color: LIGHT.greenDeep,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              +{lines.toLocaleString('en-US')}
            </span>
            <span style={{ fontSize: 30, fontWeight: 600, color: LIGHT.muted }}>lines of code</span>
          </div>

          {/* worktree lanes */}
          <div style={{ marginTop: 60, width: Math.min(920, width - 120), display: 'flex', flexDirection: 'column', gap: 40 }}>
            {LANES.map((lane, i) => {
              const at = 16 + i * 9;
              const p = spring({ frame: frame - at, fps, config: { damping: 200 } });
              const rampStart = at + 4;
              const rampEnd = dur - 8 - i * 7;
              const pct = ramp(frame, rampStart, rampEnd, Easing.out(Easing.cubic));
              return (
                <div
                  key={lane.path}
                  style={{
                    opacity: p,
                    transform: `translateY(${interpolate(p, [0, 1], [40, 0])}px)`,
                    padding: '24px 30px',
                    borderRadius: 26,
                    background: LIGHT.card,
                    border: `1.5px solid ${LIGHT.cardBorder}`,
                    boxShadow: LIGHT_SHADOW,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 18,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <span style={{ width: 13, height: 13, borderRadius: 4, background: lane.c, flexShrink: 0 }} />
                    <span style={{ fontFamily: MONO, fontSize: 28, fontWeight: 500, color: LIGHT.fg }}>{lane.path}</span>
                    <span style={{ marginLeft: 'auto', fontFamily: MONO, fontSize: 24, color: LIGHT.muted }}>
                      {Math.round(pct * 100)}%
                    </span>
                  </div>
                  <div style={{ position: 'relative', height: 18, borderRadius: 9, background: LIGHT.bgSoft, overflow: 'visible' }}>
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: `${pct * 100}%`,
                        borderRadius: 9,
                        background: `linear-gradient(90deg, ${lane.c}99, ${lane.c})`,
                      }}
                    />
                    {lane.commits.map((cAt, k) => {
                      // invert the out-cubic ramp so the pop fires exactly when
                      // the bar's leading edge crosses the dot
                      const tNorm = 1 - Math.pow(1 - cAt, 1 / 3);
                      const hitFrame = rampStart + tNorm * (rampEnd - rampStart);
                      const hit = frame >= hitFrame;
                      const hitP = spring({ frame: frame - hitFrame, fps, config: SPRING.pop });
                      return (
                        <span
                          key={k}
                          style={{
                            position: 'absolute',
                            left: `${cAt * 100}%`,
                            top: '50%',
                            transform: `translate(-50%, -50%) scale(${hit ? interpolate(hitP, [0, 1], [0.4, 1]) : 0})`,
                            width: 30,
                            height: 30,
                            borderRadius: '50%',
                            background: LIGHT.cardSolid,
                            border: `3px solid ${lane.c}`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 16,
                            fontWeight: 800,
                            color: lane.c,
                          }}
                        >
                          ✓
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </AbsoluteFill>
      </Stage>
    </AbsoluteFill>
  );
};
