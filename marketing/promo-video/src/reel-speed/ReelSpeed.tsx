import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile } from 'remotion';
import { TransitionSeries, linearTiming, springTiming } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { slide } from '@remotion/transitions/slide';
import { LIGHT } from '../light/theme';
import { SANS } from '../fonts';
import { LightBackdrop, LightProgressBar, LightVignette } from '../light/primitives';
import { makeMusicVolume } from '../light/vo';
import { SPEED_BEATS, SPEED_TRANSITION, SPEED_VO } from './speed.config';
import { RunClock } from './RunClock';
import { SpeedHook } from './scenes/SpeedHook';
import { SpeedDispatch } from './scenes/SpeedDispatch';
import { SpeedBuild } from './scenes/SpeedBuild';
import { SpeedRetry } from './scenes/SpeedRetry';
import { SpeedMerged } from './scenes/SpeedMerged';
import { SpeedCTA } from './scenes/SpeedCTA';

const up = () => slide({ direction: 'from-bottom' });
const upTiming = () => springTiming({ config: { damping: 200 }, durationInFrames: SPEED_TRANSITION });
const fadeTiming = () => linearTiming({ durationInFrames: SPEED_TRANSITION });

const musicVolume = makeMusicVolume(SPEED_VO);

// The 25s light-mode time-lapse reel: one real run, compressed, narrated, with
// the RunClock racing above every scene and freezing on MERGED.
export const ReelSpeed: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: LIGHT.bg, fontFamily: SANS }}>
      <LightBackdrop />

      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={SPEED_BEATS.hook}>
          <SpeedHook dur={SPEED_BEATS.hook} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={up()} timing={upTiming()} />

        <TransitionSeries.Sequence durationInFrames={SPEED_BEATS.dispatch}>
          <SpeedDispatch dur={SPEED_BEATS.dispatch} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={up()} timing={upTiming()} />

        <TransitionSeries.Sequence durationInFrames={SPEED_BEATS.build}>
          <SpeedBuild dur={SPEED_BEATS.build} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={up()} timing={upTiming()} />

        <TransitionSeries.Sequence durationInFrames={SPEED_BEATS.retry}>
          <SpeedRetry dur={SPEED_BEATS.retry} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={fadeTiming()} />

        <TransitionSeries.Sequence durationInFrames={SPEED_BEATS.merged}>
          <SpeedMerged dur={SPEED_BEATS.merged} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={up()} timing={upTiming()} />

        <TransitionSeries.Sequence durationInFrames={SPEED_BEATS.cta}>
          <SpeedCTA dur={SPEED_BEATS.cta} />
        </TransitionSeries.Sequence>
      </TransitionSeries>

      {/* the run clock rides above all scenes, outside the transitions */}
      <RunClock />

      <LightVignette />
      <LightProgressBar />

      {/* Synthesised license-free score (scripts/make-light-reels-music.mjs). */}
      <Audio src={staticFile('audio/reel-speed-theme.wav')} volume={musicVolume} />

      {/* Voice-over: one clip per beat, in front of the music. */}
      {SPEED_VO.map((v) => (
        <Sequence key={v.src} from={v.from} durationInFrames={v.dur}>
          <Audio src={staticFile(v.src)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
