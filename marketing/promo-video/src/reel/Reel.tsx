import React from 'react';
import { AbsoluteFill, Audio, staticFile } from 'remotion';
import { TransitionSeries, linearTiming, springTiming } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { slide } from '@remotion/transitions/slide';
import { COLORS } from '../theme';
import { SANS } from '../fonts';
import { Backdrop, ProgressBar, Vignette } from '../components/primitives';
import { REEL_BEATS, REEL_TRANSITION } from './reel.config';
import { ReelHook } from './scenes/ReelHook';
import { ReelCrew } from './scenes/ReelCrew';
import { ReelPlan } from './scenes/ReelPlan';
import { ReelRun } from './scenes/ReelRun';
import { ReelShipped } from './scenes/ReelShipped';
import { ReelBrand } from './scenes/ReelBrand';
import { ReelCTA } from './scenes/ReelCTA';

const up = () => slide({ direction: 'from-bottom' });
const upTiming = () => springTiming({ config: { damping: 200 }, durationInFrames: REEL_TRANSITION });
const fadeTiming = () => linearTiming({ durationInFrames: REEL_TRANSITION });

// The 25s 9:16 Instagram reel. Content slides upward between beats (native
// reel feel); only the payoff → brand cut is a fade so the MERGED moment
// doesn't get shoved off-screen.
export const Reel: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, fontFamily: SANS }}>
      <Backdrop />

      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={REEL_BEATS.hook}>
          <ReelHook dur={REEL_BEATS.hook} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={up()} timing={upTiming()} />

        <TransitionSeries.Sequence durationInFrames={REEL_BEATS.crew}>
          <ReelCrew dur={REEL_BEATS.crew} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={up()} timing={upTiming()} />

        <TransitionSeries.Sequence durationInFrames={REEL_BEATS.plan}>
          <ReelPlan dur={REEL_BEATS.plan} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={up()} timing={upTiming()} />

        <TransitionSeries.Sequence durationInFrames={REEL_BEATS.run}>
          <ReelRun dur={REEL_BEATS.run} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={up()} timing={upTiming()} />

        <TransitionSeries.Sequence durationInFrames={REEL_BEATS.shipped}>
          <ReelShipped dur={REEL_BEATS.shipped} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={fadeTiming()} />

        <TransitionSeries.Sequence durationInFrames={REEL_BEATS.brand}>
          <ReelBrand dur={REEL_BEATS.brand} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={up()} timing={upTiming()} />

        <TransitionSeries.Sequence durationInFrames={REEL_BEATS.cta}>
          <ReelCTA dur={REEL_BEATS.cta} />
        </TransitionSeries.Sequence>
      </TransitionSeries>

      <Vignette />
      <ProgressBar />

      {/* Synthesised license-free beat (scripts/make-reel-music.mjs). */}
      <Audio src={staticFile('audio/reel-theme.wav')} volume={0.95} />
    </AbsoluteFill>
  );
};
