import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { LIGHT, LIGHT_SHADOW } from '../../light/theme';
import { MONO } from '../../fonts';
import { SPRING } from '../../lib/anim';
import { KineticText } from '../../components/KineticText';
import { Stage } from '../../components/Stage';

const AGENTS = [
  { a: 'seed-diego.jpg', name: 'Diego', role: 'Developer', task: 'auth-flow', c: LIGHT.coralText },
  { a: 'seed-aiko.jpg', name: 'Aiko', role: 'Frontend', task: 'ui-polish', c: LIGHT.blue },
  { a: 'seed-priya.jpg', name: 'Priya', role: 'QA', task: 'api-tests', c: LIGHT.amber },
];

// Beat 2 — dispatch: three agents pop in and each grabs a task chip, status
// flipping to "running". Parallelism made visible.
export const SpeedDispatch: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();

  return (
    <AbsoluteFill>
      <Stage dur={dur} push={0.06} drift={-12}>
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: 330 }}>
          <KineticText
            tokens={[{ t: 'Three agents.', c: LIGHT.coralText }, { t: 'In parallel.' }]}
            delay={2}
            stagger={2}
            fontSize={88}
            color={LIGHT.fg}
            maxWidth={760}
          />

          <div style={{ marginTop: 90, width: Math.min(920, width - 120), display: 'flex', flexDirection: 'column', gap: 44 }}>
            {AGENTS.map((m, i) => {
              const at = 12 + i * 10;
              const p = spring({ frame: frame - at, fps, config: SPRING.pop });
              const taskP = spring({ frame: frame - (at + 16), fps, config: SPRING.pop });
              const runP = spring({ frame: frame - (at + 30), fps, config: { damping: 200 } });
              const bob = Math.sin(frame / 30 + i * 2.1) * 4;
              return (
                <div
                  key={m.name}
                  style={{
                    opacity: p,
                    transform: `translateY(${interpolate(p, [0, 1], [50, 0]) + bob}px)`,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 28,
                    padding: '26px 32px',
                    borderRadius: 30,
                    background: LIGHT.card,
                    border: `1.5px solid ${m.c}55`,
                    boxShadow: LIGHT_SHADOW,
                  }}
                >
                  <Img
                    src={staticFile(`avatars/${m.a}`)}
                    style={{
                      width: 130,
                      height: 130,
                      borderRadius: '50%',
                      objectFit: 'cover',
                      border: `3px solid ${m.c}`,
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
                    <span style={{ fontSize: 36, fontWeight: 700, color: LIGHT.fg }}>{m.name}</span>
                    <span style={{ fontSize: 27, fontWeight: 600, color: m.c }}>{m.role}</span>
                  </div>
                  <div style={{ marginLeft: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 12 }}>
                    <span
                      style={{
                        opacity: taskP,
                        transform: `translateX(${interpolate(taskP, [0, 1], [40, 0])}px)`,
                        fontFamily: MONO,
                        fontSize: 27,
                        fontWeight: 700,
                        color: LIGHT.fg,
                        padding: '10px 22px',
                        borderRadius: 14,
                        background: LIGHT.bgSoft,
                        border: `2px solid ${m.c}`,
                        borderLeftWidth: 8,
                      }}
                    >
                      {m.task}
                    </span>
                    <span
                      style={{
                        opacity: runP,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 9,
                        fontSize: 23,
                        fontWeight: 700,
                        color: LIGHT.coralText,
                      }}
                    >
                      <span
                        style={{
                          width: 11,
                          height: 11,
                          borderRadius: '50%',
                          background: LIGHT.coral,
                          opacity: 0.5 + 0.5 * Math.sin(frame / 4 + i),
                        }}
                      />
                      running
                    </span>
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
