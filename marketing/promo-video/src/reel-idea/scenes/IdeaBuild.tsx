import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig, Easing } from 'remotion';
import { LIGHT, LIGHT_SHADOW } from '../../light/theme';
import { SPRING, ramp } from '../../lib/anim';
import { KineticText } from '../../components/KineticText';
import { Stage } from '../../components/Stage';

// Beat 5 — they build it: kanban cards hop Pending → Running → Done while the
// test counter ticks green. The viewer watches work actually happening.

type Task = { id: string; c: string; win: [number, number] };
const TASKS: Task[] = [
  { id: 'design-ui', c: LIGHT.blue, win: [0.06, 0.3] },
  { id: 'build-app', c: LIGHT.coralText, win: [0.16, 0.52] },
  { id: 'wire-logic', c: LIGHT.coral, win: [0.34, 0.68] },
  { id: 'test-verify', c: LIGHT.amber, win: [0.55, 0.84] },
];

const COLS = ['Pending', 'Running', 'Done'] as const;
const HOP = 0.03;

export const IdeaBuild: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const t = frame / dur;

  const BW = width - 140;
  const BH = 720;
  const colW = (BW - 2 * 28) / 3 - 18;

  const boardP = spring({ frame: frame - 8, fps, config: { damping: 200 } });
  const testsDone = Math.round(ramp(frame, dur * 0.2, dur * 0.9, Easing.out(Easing.cubic)) * 24);
  const commits = Math.round(ramp(frame, dur * 0.1, dur * 0.92, Easing.out(Easing.cubic)) * 9);

  return (
    <AbsoluteFill>
      <Stage dur={dur} push={0.06} drift={-12}>
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: 270 }}>
          <KineticText
            tokens={[{ t: 'Then they' }, { t: 'build it.', c: LIGHT.greenDeep }]}
            delay={2}
            stagger={2}
            fontSize={84}
            color={LIGHT.fg}
            maxWidth={640}
          />

          {/* live counters */}
          <div style={{ display: 'flex', gap: 26, marginTop: 52 }}>
            {[
              { label: 'tests passing', value: `${testsDone}/24`, c: LIGHT.greenDeep },
              { label: 'commits', value: String(commits), c: LIGHT.coralText },
            ].map((s, i) => {
              const p = spring({ frame: frame - (14 + i * 6), fps, config: SPRING.pop });
              return (
                <div
                  key={s.label}
                  style={{
                    opacity: p,
                    transform: `scale(${interpolate(p, [0, 1], [0.85, 1])})`,
                    display: 'flex',
                    alignItems: 'baseline',
                    gap: 14,
                    padding: '18px 32px',
                    borderRadius: 22,
                    background: LIGHT.card,
                    border: `1.5px solid ${LIGHT.cardBorder}`,
                    boxShadow: LIGHT_SHADOW,
                  }}
                >
                  <span style={{ fontSize: 46, fontWeight: 800, color: s.c, fontVariantNumeric: 'tabular-nums' }}>
                    {s.value}
                  </span>
                  <span style={{ fontSize: 26, fontWeight: 600, color: LIGHT.muted }}>{s.label}</span>
                </div>
              );
            })}
          </div>

          {/* kanban board */}
          <div
            style={{
              marginTop: 48,
              width: BW,
              height: BH,
              opacity: boardP,
              transform: `translateY(${interpolate(boardP, [0, 1], [60, 0])}px)`,
              display: 'flex',
              gap: 28,
              padding: 28,
              borderRadius: 32,
              background: LIGHT.card,
              border: `1.5px solid ${LIGHT.cardBorder}`,
              boxShadow: LIGHT_SHADOW,
            }}
          >
            {COLS.map((col, ci) => (
              <div
                key={col}
                style={{
                  flex: 1,
                  borderRadius: 22,
                  background: LIGHT.bgSoft,
                  border: `1px solid ${LIGHT.cardBorder}`,
                  padding: '20px 16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                }}
              >
                <span
                  style={{
                    fontSize: 25,
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    color: ci === 2 ? LIGHT.greenDeep : LIGHT.muted,
                    marginBottom: 6,
                    paddingLeft: 6,
                  }}
                >
                  {col}
                </span>
                {TASKS.map((task) => {
                  // continuous column position: 0 → 1 during win[0] hop, 1 → 2 during win[1] hop
                  const c0 = interpolate(t, [task.win[0] - HOP, task.win[0]], [0, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                    easing: Easing.inOut(Easing.cubic),
                  });
                  const c1 = interpolate(t, [task.win[1] - HOP, task.win[1]], [0, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                    easing: Easing.inOut(Easing.cubic),
                  });
                  const colPos = c0 + c1; // 0..2
                  const here = Math.round(colPos) === ci;
                  if (!here) return <div key={task.id} style={{ height: 96 }} />;
                  const hopLift = Math.sin(Math.PI * (colPos % 1)) * -16;
                  const running = ci === 1;
                  const done = ci === 2;
                  return (
                    <div
                      key={task.id}
                      style={{
                        height: 96,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        padding: '0 18px',
                        borderRadius: 18,
                        background: LIGHT.cardSolid,
                        border: `2px solid ${done ? LIGHT.green : running ? task.c : LIGHT.cardBorder}`,
                        boxShadow: LIGHT_SHADOW,
                        transform: `translateY(${hopLift}px)`,
                      }}
                    >
                      <span
                        style={{
                          width: 12,
                          height: 12,
                          borderRadius: '50%',
                          background: done ? LIGHT.green : running ? task.c : LIGHT.faint,
                          opacity: running ? 0.6 + 0.4 * Math.sin(frame / 4) : 1,
                          flexShrink: 0,
                        }}
                      />
                      <span
                        style={{
                          fontSize: 27,
                          fontWeight: 600,
                          color: LIGHT.fg,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {task.id}
                      </span>
                      {done && <span style={{ marginLeft: 'auto', fontSize: 26, color: LIGHT.greenDeep }}>✓</span>}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </AbsoluteFill>
      </Stage>
    </AbsoluteFill>
  );
};
