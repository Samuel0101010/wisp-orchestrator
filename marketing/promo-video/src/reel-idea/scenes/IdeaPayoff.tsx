import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { LIGHT, LIGHT_SHADOW_LG } from '../../light/theme';
import { SPRING } from '../../lib/anim';
import { KineticText } from '../../components/KineticText';
import { Stage } from '../../components/Stage';

// Beat 6 — the payoff that closes the hook's loop: the actual finished app
// (the real TipJar build from a real run), phone-framed, sliding up.
//
// preview-box-light.png is a dashboard screenshot (1223×1572) whose light app
// area sits inside dark chrome; the inner crop window below isolates the app.
const IMG_W = 1223;
const CROP = { x: 180, y: 300, w: 860, h: 1180 };
const FRAME_W = 560;
const SCALE = FRAME_W / CROP.w;
const FRAME_H = Math.round(CROP.h * SCALE); // ≈ 768

export const IdeaPayoff: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const phoneP = spring({ frame: frame - 26, fps, config: SPRING.gentle });
  const labelP = spring({ frame: frame - 48, fps, config: SPRING.pop });

  return (
    <AbsoluteFill>
      <Stage dur={dur} push={0.06} drift={-10}>
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: 250 }}>
          <KineticText
            tokens={[{ t: 'One sentence in.' }]}
            delay={2}
            stagger={2}
            fontSize={76}
            color={LIGHT.fg}
            maxWidth={800}
          />
          <div style={{ height: 10 }} />
          <KineticText
            tokens={[{ t: 'One app out.', c: LIGHT.coralText }]}
            delay={12}
            stagger={2}
            fontSize={76}
            color={LIGHT.fg}
            maxWidth={800}
          />

          {/* the finished app, phone-framed */}
          <div
            style={{
              marginTop: 56,
              opacity: phoneP,
              transform: `translateY(${interpolate(phoneP, [0, 1], [420, 0])}px) rotate(${interpolate(phoneP, [0, 1], [6, 2])}deg)`,
              position: 'relative',
            }}
          >
            <div
              style={{
                width: FRAME_W + 20,
                height: FRAME_H + 20,
                borderRadius: 44,
                overflow: 'hidden',
                border: `2px solid ${LIGHT.cardBorderBright}`,
                background: LIGHT.cardSolid,
                boxShadow: LIGHT_SHADOW_LG,
                padding: 10,
              }}
            >
              <div style={{ width: FRAME_W, height: FRAME_H, borderRadius: 34, overflow: 'hidden', position: 'relative' }}>
                <Img
                  src={staticFile('screenshots/preview-box-light.png')}
                  style={{
                    position: 'absolute',
                    width: IMG_W * SCALE,
                    left: -CROP.x * SCALE,
                    top: -CROP.y * SCALE,
                  }}
                />
              </div>
            </div>
            <span
              style={{
                position: 'absolute',
                top: -24,
                right: -34,
                opacity: labelP,
                transform: `scale(${interpolate(labelP, [0, 1], [0.8, 1])}) rotate(4deg)`,
                padding: '12px 24px',
                borderRadius: 999,
                fontSize: 26,
                fontWeight: 700,
                color: '#FFF8EC',
                background: `linear-gradient(90deg, ${LIGHT.coralDeep}, ${LIGHT.coral})`,
                boxShadow: LIGHT_SHADOW_LG,
                whiteSpace: 'nowrap',
              }}
            >
              built by your crew
            </span>
          </div>
        </AbsoluteFill>
      </Stage>
    </AbsoluteFill>
  );
};
