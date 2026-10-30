import React from 'react';
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { COLORS } from '../../theme';
import { KineticText } from '../../components/KineticText';
import { Stage } from '../../components/Stage';

// Beat 4 — the centrepiece: a live kanban. Cards hop Pending → Running → Done
// in overlapping (parallel) windows while token/turn counters race upward.
// Condensed from BuildStory for the vertical frame.

type T = { id: string; role: string; c: string; lane: number; run: [number, number] };
const TASKS: T[] = [
  { id: 'design the UI', role: 'designer', c: COLORS.blue, lane: 0, run: [0.06, 0.34] },
  { id: 'build the app', role: 'developer', c: COLORS.coral, lane: 1, run: [0.18, 0.58] },
  { id: 'write the tests', role: 'qa', c: COLORS.amber, lane: 2, run: [0.4, 0.72] },
  { id: 'verify & ship', role: 'verifier', c: COLORS.green, lane: 3, run: [0.64, 0.88] },
];

const COLS = [
  { label: 'Pending', c: COLORS.muted },
  { label: 'Running', c: COLORS.coral },
  { label: 'Done', c: COLORS.green },
] as const;

const CHIPS: { t: number; label: string }[] = [
  { t: 0.18, label: 'isolated git worktrees' },
  { t: 0.48, label: 'automatic retries' },
  { t: 0.74, label: 'release gates' },
];

const HOP = 0.025;
const fmtK = (v: number) => `${(v / 1000).toFixed(0)}k`;

function colIndex(p: number, [r0, r1]: [number, number]): number {
  return interpolate(p, [r0 - HOP, r0 + HOP, r1 - HOP, r1 + HOP], [0, 1, 1, 2], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
}

export const ReelRun: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const p = frame / dur;

  const countRamp = interpolate(p, [0.06, 0.9], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.quad),
  });
  const tokens = 284000 * countRamp;
  const turns = Math.round(96 * countRamp);

  const counts = [0, 0, 0];
  TASKS.forEach((t) => {
    const ci = p < t.run[0] ? 0 : p >= t.run[1] ? 2 : 1;
    counts[ci] += 1;
  });
  const liveAgents = counts[1];

  const W = width - 80;
  const BH = 790;
  const colW = W / 3;
  const HEAD = 56;
  const laneTop = HEAD + 12;
  const laneH = (BH - laneTop - 10) / TASKS.length;
  const cardW = colW - 22;
  const cardH = laneH - 14;

  return (
    <AbsoluteFill>
      <Stage dur={dur} push={0.05} drift={-10}>
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: 280 }}>
          <KineticText
            tokens={[{ t: 'Then they' }, { t: 'built it. Live.', c: COLORS.green }]}
            delay={2}
            stagger={2}
            fontSize={76}
            maxWidth={920}
          />

          {/* racing counters */}
          <div style={{ display: 'flex', gap: 44, marginTop: 36, fontVariantNumeric: 'tabular-nums' }}>
            {[
              ['Tokens', fmtK(tokens), COLORS.coralBright],
              ['Turns', String(turns), COLORS.fg],
              ['Live', counts[2] === TASKS.length ? 'done ✓' : `${liveAgents} agents`, counts[2] === TASKS.length ? COLORS.green : COLORS.coral],
            ].map(([l, v, c]) => (
              <div key={l} style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
                <span style={{ fontSize: 22, fontWeight: 600, color: COLORS.muted, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  {l}
                </span>
                <span style={{ fontSize: 38, fontWeight: 700, color: c }}>{v}</span>
              </div>
            ))}
          </div>

          {/* kanban */}
          <div
            style={{
              position: 'relative',
              width: W,
              height: BH,
              marginTop: 40,
              borderRadius: 26,
              background: 'rgba(20,14,9,0.8)',
              border: `1px solid ${COLORS.cardBorderBright}`,
              boxShadow: '0 40px 110px rgba(0,0,0,0.55)',
              overflow: 'hidden',
            }}
          >
            {COLS.map((col, ci) => (
              <div
                key={col.label}
                style={{
                  position: 'absolute',
                  left: colW * ci,
                  top: 0,
                  width: colW,
                  height: BH,
                  borderRight: ci < 2 ? `1px solid ${COLORS.cardBorder}` : undefined,
                  background: `${col.c}0a`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, height: HEAD }}>
                  <span style={{ fontSize: 22, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: col.c }}>
                    {col.label}
                  </span>
                  <span
                    style={{
                      fontSize: 19,
                      fontWeight: 700,
                      color: col.c,
                      background: `${col.c}22`,
                      borderRadius: 999,
                      padding: '1px 11px',
                      minWidth: 26,
                      textAlign: 'center',
                    }}
                  >
                    {counts[ci]}
                  </span>
                </div>
              </div>
            ))}

            {TASKS.map((t, i) => {
              const reveal = spring({ frame: frame - (6 + i * 4), fps, config: { damping: 200 } });
              const ci = colIndex(p, t.run);
              const done = p >= t.run[1];
              const running = p >= t.run[0] && !done;
              const statusC = done ? COLORS.green : running ? COLORS.coral : COLORS.muted;
              const left = colW * (0.5 + ci) - cardW / 2;
              const top = laneTop + t.lane * laneH;
              return (
                <div
                  key={t.id}
                  style={{
                    position: 'absolute',
                    left,
                    top,
                    width: cardW,
                    height: cardH,
                    opacity: reveal,
                    transform: `scale(${interpolate(reveal, [0, 1], [0.9, 1])})`,
                    borderRadius: 16,
                    background: COLORS.card,
                    border: `1.5px solid ${running ? `${t.c}99` : done ? `${COLORS.green}66` : COLORS.cardBorder}`,
                    boxShadow: running ? `0 0 26px ${t.c}44` : '0 8px 22px rgba(0,0,0,0.35)',
                    padding: '12px 16px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <span
                      style={{
                        fontSize: 19,
                        fontWeight: 700,
                        color: t.c,
                        background: `${t.c}1c`,
                        border: `1px solid ${t.c}44`,
                        padding: '2px 12px',
                        borderRadius: 999,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {t.role}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 20, fontWeight: 600, color: statusC }}>
                      <span
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: '50%',
                          background: statusC,
                          opacity: running ? 0.5 + 0.5 * Math.sin(frame / 4) : 1,
                        }}
                      />
                      {done ? 'Done' : running ? 'Running' : 'Queued'}
                    </span>
                  </div>
                  <span style={{ fontSize: 27, fontWeight: 600, color: COLORS.fg, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {t.id}
                  </span>
                </div>
              );
            })}
          </div>

          {/* capability chips */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, justifyContent: 'center', marginTop: 38, maxWidth: 880 }}>
            {CHIPS.map((cap) => {
              const cp = spring({ frame: frame - dur * cap.t, fps, config: { damping: 200 } });
              return (
                <span
                  key={cap.label}
                  style={{
                    opacity: cp,
                    transform: `translateY(${interpolate(cp, [0, 1], [14, 0])}px) scale(${interpolate(cp, [0, 1], [0.9, 1])})`,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '11px 22px',
                    borderRadius: 999,
                    fontSize: 25,
                    fontWeight: 600,
                    color: COLORS.amber,
                    background: 'rgba(235,178,112,0.12)',
                    border: `1px solid ${COLORS.amber}33`,
                  }}
                >
                  <span>✓</span>
                  {cap.label}
                </span>
              );
            })}
          </div>
        </AbsoluteFill>
      </Stage>
    </AbsoluteFill>
  );
};
