import React from 'react';
import { Composition } from 'remotion';
import './fonts';
import { Promo } from './Promo';
import { FPS } from './theme';
import { TOTAL_FRAMES } from './scenes.config';
import { Reel } from './reel/Reel';
import { REEL_FRAMES } from './reel/reel.config';
import { ReelIdea } from './reel-idea/ReelIdea';
import { IDEA_FRAMES } from './reel-idea/idea.config';
import { ReelSpeed } from './reel-speed/ReelSpeed';
import { SPEED_FRAMES } from './reel-speed/speed.config';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="promo-landscape"
        component={Promo}
        durationInFrames={TOTAL_FRAMES}
        fps={FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="promo-vertical"
        component={Promo}
        durationInFrames={TOTAL_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="reel-ig"
        component={Reel}
        durationInFrames={REEL_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="reel-idea"
        component={ReelIdea}
        durationInFrames={IDEA_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="reel-speed"
        component={ReelSpeed}
        durationInFrames={SPEED_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
    </>
  );
};
