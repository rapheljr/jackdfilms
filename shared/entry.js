import { initStage } from '@shared/engine.js';
import { createWorld, sceneConfig } from '@episode/src/world.js';
import { applyTimeline } from '@episode/src/timeline.js';
import cueMap from '@episode/src/cue_map.json';
import subtitles from '@episode/subtitles.json';
import brand from '../brand.json';

initStage({
  createWorld,
  applyTimeline,
  cueMap,
  subtitles,
  options: { brand, ...(sceneConfig || {}) },
}).catch((err) => {
  console.error('Stage initialization failed:', err);
});
