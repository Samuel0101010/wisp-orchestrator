import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile } from 'remotion';
import { TransitionSeries, linearTiming, springTiming } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { slide } from '@remotion/transitions/slide';
import { LIGHT } from '../light/theme';
import { SANS } from '../fonts';
import { LightBackdrop, LightProgressBar, LightVignette } from '../light/primitives';
import { makeMusicVolume } from '../light/vo';
import { IDEA_BEATS, IDEA_TRANSITION, IDEA_VO } from './idea.config';
import { IdeaHook } from './scenes/IdeaHook';
import { IdeaBrief } from './scenes/IdeaBrief';
import { IdeaCrew } from './scenes/IdeaCrew';
import { IdeaPlan } from './scenes/IdeaPlan';
import { IdeaBuild } from './scenes/IdeaBuild';
import { IdeaPayoff } from './scenes/IdeaPayoff';
import { IdeaCTA } from './scenes/IdeaCTA';

const up = () => slide({ direction: 'from-bottom' });
const upTiming = () => springTiming({ config: { damping: 200 }, durationInFrames: IDEA_TRANSITION });
const fadeTiming = () => linearTiming({ durationInFrames: IDEA_TRANSITION });

const musicVolume = makeMusicVolume(IDEA_VO);

// The 25s light-mode "idea → app" reel for non-developers, narrated.
export const ReelIdea: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: LIGHT.bg, fontFamily: SANS }}>
      <LightBackdrop />

      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={IDEA_BEATS.hook}>
          <IdeaHook dur={IDEA_BEATS.hook} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={up()} timing={upTiming()} />

        <TransitionSeries.Sequence durationInFrames={IDEA_BEATS.brief}>
          <IdeaBrief dur={IDEA_BEATS.brief} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={up()} timing={upTiming()} />

        <TransitionSeries.Sequence durationInFrames={IDEA_BEATS.crew}>
          <IdeaCrew dur={IDEA_BEATS.crew} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={up()} timing={upTiming()} />

        <TransitionSeries.Sequence durationInFrames={IDEA_BEATS.plan}>
          <IdeaPlan dur={IDEA_BEATS.plan} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={up()} timing={upTiming()} />

        <TransitionSeries.Sequence durationInFrames={IDEA_BEATS.build}>
          <IdeaBuild dur={IDEA_BEATS.build} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={fadeTiming()} />

        <TransitionSeries.Sequence durationInFrames={IDEA_BEATS.payoff}>
          <IdeaPayoff dur={IDEA_BEATS.payoff} />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={up()} timing={upTiming()} />

        <TransitionSeries.Sequence durationInFrames={IDEA_BEATS.cta}>
          <IdeaCTA dur={IDEA_BEATS.cta} />
        </TransitionSeries.Sequence>
      </TransitionSeries>

      <LightVignette />
      <LightProgressBar />

      {/* Synthesised license-free score (scripts/make-light-reels-music.mjs). */}
      <Audio src={staticFile('audio/reel-idea-theme.wav')} volume={musicVolume} />

      {/* Voice-over: one clip per beat, in front of the music. */}
      {IDEA_VO.map((v) => (
        <Sequence key={v.src} from={v.from} durationInFrames={v.dur}>
          <Audio src={staticFile(v.src)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
