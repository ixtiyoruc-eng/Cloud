import React from 'react';
import {Composition} from 'remotion';
import {Hook} from './Hook';
import {Reel, REEL_FRAMES} from './Reel';
import {HookTest} from './HookV2';
import {Reel2, REEL2_FRAMES} from './Reel2';
import {Cover} from './Cover';
export const RemotionRoot: React.FC = () => (<>
  <Composition id="Hook" component={Hook} durationInFrames={91} fps={30} width={1080} height={1920} />
  <Composition id="Reel" component={Reel} durationInFrames={REEL_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="HookTest" component={HookTest} durationInFrames={115} fps={30} width={1080} height={1920} />
  <Composition id="Reel2" component={Reel2} durationInFrames={REEL2_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Reel2Safe" component={Reel2} defaultProps={{safeGuide: true}} durationInFrames={REEL2_FRAMES} fps={30} width={1080} height={1920} />
  <Composition id="Cover" component={Cover} durationInFrames={1} fps={30} width={1080} height={1920} />
</>);
