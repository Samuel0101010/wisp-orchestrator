import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { LIGHT, LIGHT_SHADOW } from '../../light/theme';
import { SPRING } from '../../lib/anim';
import { KineticText } from '../../components/KineticText';
import { Stage } from '../../components/Stage';

const CREW = [
  { a: 'seed-maya.jpg', name: 'Maya', role: 'Architect', c: LIGHT.blue },
  { a: 'seed-diego.jpg', name: 'Diego', role: 'Developer', c: LIGHT.coralText },
  { a: 'seed-aiko.jpg', name: 'Aiko', role: 'Frontend', c: LIGHT.coral },
  { a: 'seed-priya.jpg', name: 'Priya', role: 'QA', c: LIGHT.amber },
  { a: 'seed-elena.jpg', name: 'Elena', role: 'Designer', c: LIGHT.gold },
  { a: 'seed-marcus.jpg', name: 'Marcus', role: 'Manager', c: LIGHT.green },
];

// Beat 3 — the answer: a full crew of specialist agents pops in, one by one,
// each flipping to "ready". Light cards on warm paper.
export const IdeaCrew: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill>
      <Stage dur={dur} push={0.06} drift={-12}>
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: 290 }}>
          <KineticText
            tokens={[{ t: 'A full' }, { t: 'AI dev team.', c: LIGHT.coralText }]}
            delay={4}
            stagger={2}
            fontSize={84}
            color={LIGHT.fg}
            maxWidth={760}
          />

          <div
            style={{
              marginTop: 80,
              width: 920,
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '56px 56px',
            }}
          >
            {CREW.map((m, i) => {
              const at = 14 + i * 8;
              const p = spring({ frame: frame - at, fps, config: SPRING.pop });
              const readyP = spring({ frame: frame - (at + 13), fps, config: { damping: 200 } });
              const bob = Math.sin(frame / 34 + i * 1.7) * 5;
              return (
                <div
                  key={m.name}
                  style={{
                    opacity: p,
                    transform: `translateY(${interpolate(p, [0, 1], [40, 0]) + bob}px) scale(${interpolate(p, [0, 1], [0.7, 1])})`,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 26,
                    padding: '26px 30px',
                    borderRadius: 28,
                    background: LIGHT.card,
                    border: `1.5px solid ${m.c}55`,
                    boxShadow: LIGHT_SHADOW,
                  }}
                >
                  <Img
                    src={staticFile(`avatars/${m.a}`)}
                    style={{
                      width: 144,
                      height: 144,
                      borderRadius: '50%',
                      objectFit: 'cover',
                      border: `3px solid ${m.c}`,
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7, minWidth: 0 }}>
                    <span style={{ fontSize: 37, fontWeight: 700, color: LIGHT.fg }}>{m.name}</span>
                    <span style={{ fontSize: 28, fontWeight: 600, color: m.c }}>{m.role}</span>
                    <span
                      style={{
                        opacity: readyP,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        fontSize: 23,
                        fontWeight: 600,
                        color: LIGHT.greenDeep,
                      }}
                    >
                      <span
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: '50%',
                          background: LIGHT.green,
                          opacity: 0.6 + 0.4 * Math.sin(frame / 5 + i),
                        }}
                      />
                      ready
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
