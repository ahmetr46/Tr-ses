import React from 'react';
import { Composition } from 'remotion';
import { Film, FPS, WIDTH, HEIGHT, DURATION } from './video/Film.tsx';

// Tek kompozisyon: o anki iş (src/video/). Her yeni senaryoda video/Film.tsx ve video/kelimeler.ts yeniden yazılır.
export const Root: React.FC = () => (
  <Composition id="Video" component={Film} durationInFrames={Math.round(DURATION * FPS)} fps={FPS} width={WIDTH} height={HEIGHT} />
);
