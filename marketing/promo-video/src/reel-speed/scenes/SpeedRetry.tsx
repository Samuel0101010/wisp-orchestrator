import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { LIGHT, LIGHT_SHADOW } from '../../light/theme';
import { MONO } from '../../fonts';
import { SPRING } from '../../lib/anim';
import { KineticText } from '../../components/KineticText';
import { Stage } from '../../components/Stage';

const RED = '#C44536';

// Beat 4 — the twist that builds trust: a gate FAILS on camera, retries
// automatically, and goes green. Drama in the middle, resolution before the
// payoff.
export const SpeedRetry: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();

  // timeline within the beat
  const FAIL_AT = 34;
  const RETRY_AT = 56;
  const PASS_AT = 86;
  const failed = frame >= FAIL_AT && frame < PASS_AT;
  const passed = frame >= PASS_AT;

  const cardP = spring({ frame: frame - 8, fps, config: { damping: 200 } });
  const failP = spring({ frame: frame - FAIL_AT, fps, config: SPRING.pop });
  const retryP = spring({ frame: frame - RETRY_AT, fps, config: SPRING.pop });
  const passP = spring({ frame: frame - PASS_AT, fps, config: SPRING.pop });
  const chipP = spring({ frame: frame - (PASS_AT + 18), fps, config: SPRING.pop });
  const shake = failed ? Math.sin((frame - FAIL_AT) * 2.6) * Math.max(0, 1 - (frame - FAIL_AT) / 10) * 7 : 0;

  const E2E_PASS = PASS_AT + 14;
  const rows = [
    { label: 'build', state: 'ok' as const, at: 10 },
    { label: 'lint', state: 'ok' as const, at: 18 },
    { label: 'unit tests', state: 'flip' as const, at: 26 },
    { label: 'e2e', state: 'late' as const, at: 34 },
  ];

  return (
    <AbsoluteFill>
      <Stage dur={dur} push={0.06} drift={-12}>
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: 330 }}>
          <KineticText
            tokens={
              passed
                ? [{ t: 'It fixes' }, { t: 'itself.', c: LIGHT.greenDeep }]
                : [{ t: 'A test' }, { t: 'fails.', c: RED }]
            }
            delay={2}
            stagger={2}
            fontSize={94}
            color={LIGHT.fg}
            maxWidth={760}
          />

          {/* the gate card */}
          <div
            style={{
              marginTop: 80,
              width: Math.min(920, width - 140),
              opacity: cardP,
              transform: `translateY(${interpolate(cardP, [0, 1], [50, 0])}px) translateX(${shake}px)`,
              borderRadius: 30,
              background: LIGHT.card,
              border: `1.5px solid ${failed ? `${RED}88` : LIGHT.cardBorder}`,
              boxShadow: LIGHT_SHADOW,
              padding: '38px 46px',
              display: 'flex',
              flexDirection: 'column',
              gap: 36,
            }}
          >
            <span
              style={{
                fontSize: 29,
                fontWeight: 700,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                color: LIGHT.muted,
              }}
            >
              Quality gates
            </span>
            {rows.map((row) => {
              const rowP = spring({ frame: frame - row.at, fps, config: { damping: 200 } });
              let icon: React.ReactNode;
              let color: string = LIGHT.greenDeep;
              if (row.state === 'ok') {
                icon = '✓';
              } else if (row.state === 'late') {
                icon = frame >= E2E_PASS ? '✓' : '·';
                color = frame >= E2E_PASS ? LIGHT.greenDeep : LIGHT.faint;
              } else {
                // the flip row: pending → ✗ → (retry) → ✓
                if (frame < FAIL_AT) {
                  icon = '·';
                  color = LIGHT.faint;
                } else if (frame < PASS_AT) {
                  icon = '✗';
                  color = RED;
                } else {
                  icon = '✓';
                  color = LIGHT.greenDeep;
                }
              }
              return (
                <div
                  key={row.label}
                  style={{
                    opacity: rowP,
                    transform: `translateX(${interpolate(rowP, [0, 1], [-16, 0])}px)`,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 24,
                    fontSize: 42,
                    fontWeight: 600,
                    color: LIGHT.fg,
                  }}
                >
                  <span
                    style={{
                      width: 70,
                      height: 70,
                      borderRadius: 18,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 40,
                      fontWeight: 800,
                      color,
                      background:
                        color === RED
                          ? 'rgba(196,69,54,0.10)'
                          : color === LIGHT.greenDeep
                            ? 'rgba(62,157,99,0.10)'
                            : LIGHT.bgSoft,
                      border: `2px solid ${color === LIGHT.faint ? LIGHT.cardBorder : color}`,
                      transform:
                        row.state === 'flip'
                          ? `scale(${interpolate(passed ? passP : failed ? failP : 1, [0, 1], [0.6, 1])})`
                          : undefined,
                    }}
                  >
                    {icon}
                  </span>
                  <span style={{ fontFamily: MONO, fontSize: 38 }}>{row.label}</span>
                  {row.state === 'flip' && failed && (
                    <span
                      style={{
                        opacity: retryP,
                        transform: `scale(${interpolate(retryP, [0, 1], [0.7, 1])})`,
                        marginLeft: 'auto',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '10px 26px',
                        borderRadius: 999,
                        fontSize: 28,
                        fontWeight: 700,
                        color: LIGHT.amber,
                        background: 'rgba(192,138,54,0.12)',
                        border: `1.5px solid ${LIGHT.amber}66`,
                      }}
                    >
                      <span style={{ display: 'inline-block', transform: `rotate(${frame * 14}deg)` }}>↻</span>
                      auto-retry
                    </span>
                  )}
                  {row.state === 'flip' && passed && (
                    <span
                      style={{
                        opacity: passP,
                        marginLeft: 'auto',
                        padding: '10px 26px',
                        borderRadius: 999,
                        fontSize: 28,
                        fontWeight: 700,
                        color: LIGHT.greenDeep,
                        background: 'rgba(62,157,99,0.10)',
                        border: `1.5px solid ${LIGHT.green}66`,
                      }}
                    >
                      passed on retry
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <span
            style={{
              opacity: chipP,
              transform: `translateY(${interpolate(chipP, [0, 1], [16, 0])}px)`,
              marginTop: 44,
              padding: '14px 30px',
              borderRadius: 999,
              fontSize: 28,
              fontWeight: 700,
              color: LIGHT.greenDeep,
              background: 'rgba(62,157,99,0.10)',
              border: `1.5px solid ${LIGHT.green}66`,
            }}
          >
            ✓ all gates green — no human needed
          </span>
        </AbsoluteFill>
      </Stage>
    </AbsoluteFill>
  );
};
