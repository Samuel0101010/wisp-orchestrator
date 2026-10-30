import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { LIGHT, LIGHT_SHADOW } from '../../light/theme';
import { SPRING, ramp } from '../../lib/anim';
import { KineticText } from '../../components/KineticText';
import { Stage } from '../../components/Stage';

// Beat 4 — the plan DAG draws itself: white nodes pop in dependency order,
// coral edges stroke in behind them. Native vector — crisp on a phone.

type Node = { id: string; label: string; x: number; y: number; at: number; c: string };
type Edge = { from: string; to: string; at: number };

const W = 920;
const H = 950;
const NODE_W = 280;
const NODE_H = 94;

const NODES: Node[] = [
  { id: 'design', label: 'design the UI', x: 460, y: 100, at: 0.06, c: LIGHT.blue },
  { id: 'build', label: 'build the app', x: 235, y: 395, at: 0.24, c: LIGHT.coralText },
  { id: 'logic', label: 'wire the logic', x: 685, y: 395, at: 0.32, c: LIGHT.coralText },
  { id: 'tests', label: 'test everything', x: 460, y: 690, at: 0.5, c: LIGHT.amber },
  { id: 'ship', label: 'verify & ship', x: 460, y: 895, at: 0.68, c: LIGHT.green },
];

const EDGES: Edge[] = [
  { from: 'design', to: 'build', at: 0.14 },
  { from: 'design', to: 'logic', at: 0.2 },
  { from: 'build', to: 'tests', at: 0.4 },
  { from: 'logic', to: 'tests', at: 0.45 },
  { from: 'tests', to: 'ship', at: 0.6 },
];

const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));

export const IdeaPlan: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const chipP = spring({ frame: frame - dur * 0.78, fps, config: { damping: 200 } });

  return (
    <AbsoluteFill>
      <Stage dur={dur} push={0.06} drift={-12}>
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: 270 }}>
          <KineticText
            tokens={[{ t: 'They plan' }, { t: 'every step.', c: LIGHT.blue }]}
            delay={2}
            stagger={2}
            fontSize={80}
            color={LIGHT.fg}
            maxWidth={640}
          />

          <div style={{ position: 'relative', width: W, height: H, marginTop: 56 }}>
            <svg width={W} height={H} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
              {EDGES.map((e) => {
                const a = byId[e.from];
                const b = byId[e.to];
                const p = ramp(frame, dur * e.at, dur * e.at + 14);
                const x1 = a.x;
                const y1 = a.y + NODE_H / 2;
                const x2 = b.x;
                const y2 = b.y - NODE_H / 2;
                const my = (y1 + y2) / 2;
                return (
                  <path
                    key={`${e.from}-${e.to}`}
                    d={`M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`}
                    fill="none"
                    stroke={LIGHT.coralDeep}
                    strokeWidth={5}
                    strokeLinecap="round"
                    pathLength={1}
                    strokeDasharray={1}
                    strokeDashoffset={1 - p}
                    opacity={0.75}
                  />
                );
              })}
            </svg>

            {NODES.map((n) => {
              const p = spring({ frame: frame - dur * n.at, fps, config: SPRING.pop });
              return (
                <div
                  key={n.id}
                  style={{
                    position: 'absolute',
                    left: n.x - NODE_W / 2,
                    top: n.y - NODE_H / 2,
                    width: NODE_W,
                    height: NODE_H,
                    opacity: p,
                    transform: `scale(${interpolate(p, [0, 1], [0.6, 1])})`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 12,
                    borderRadius: NODE_H / 2,
                    background: LIGHT.cardSolid,
                    border: `2px solid ${n.c}`,
                    boxShadow: LIGHT_SHADOW,
                    fontSize: 32,
                    fontWeight: 700,
                    color: LIGHT.fg,
                    whiteSpace: 'nowrap',
                  }}
                >
                  <span style={{ width: 12, height: 12, borderRadius: '50%', background: n.c, flexShrink: 0 }} />
                  {n.label}
                </div>
              );
            })}
          </div>

          <span
            style={{
              opacity: chipP,
              transform: `translateY(${interpolate(chipP, [0, 1], [14, 0])}px)`,
              marginTop: 38,
              padding: '12px 26px',
              borderRadius: 999,
              fontSize: 27,
              fontWeight: 600,
              color: LIGHT.blue,
              background: 'rgba(78,127,166,0.10)',
              border: `1px solid ${LIGHT.blue}55`,
            }}
          >
            ✓ dependencies resolved — ready to run
          </span>
        </AbsoluteFill>
      </Stage>
    </AbsoluteFill>
  );
};
