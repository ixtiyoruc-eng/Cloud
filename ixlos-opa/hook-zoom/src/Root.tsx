import React from 'react';
import {Composition} from 'remotion';
import {Hook} from './Hook';
export const RemotionRoot: React.FC = () => (
  <Composition id="Hook" component={Hook} durationInFrames={91} fps={30} width={1080} height={1920} />
);
