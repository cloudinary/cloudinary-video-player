import { ads } from './ads.ts';
import { basics } from './basics.ts';
import { captions } from './captions.ts';
import { controls } from './controls.ts';
import { features } from './features.ts';
import { loading } from './loading.ts';
import { playlist } from './playlist.ts';
import { poster } from './poster.ts';
import { profiles } from './profiles.ts';
import { skin } from './skin.ts';
import { streaming } from './streaming.ts';
import type { Preset } from './types.ts';

export type { Preset, PresetPlayer } from './types.ts';

export const presets: Preset[] = [
  ...basics,
  ...skin,
  ...controls,
  ...poster,
  ...streaming,
  ...captions,
  ...playlist,
  ...ads,
  ...features,
  ...profiles,
  ...loading,
];

export const findPreset = (id: string | null): Preset | undefined => presets.find((preset) => preset.id === id);
