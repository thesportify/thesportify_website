import type { StationConfig } from './journey';

export type WeatherKind =
  | 'spray'
  | 'mist'
  | 'sunset_dust'
  | 'gold_haze'
  | 'desert_dust'
  | 'alpine_snow'
  | 'monsoon_rain'
  | 'twilight_sparkles'
  | 'lanterns'
  | 'river_mist'
  | 'golden_dust'
  | 'evening_glow';

export type AmbientKind = 'coastal' | 'monsoon' | 'mountain' | 'night' | 'city';

export type LandmarkId =
  | 'pamban'
  | 'dudhsagar'
  | 'mumbai'
  | 'gujarat'
  | 'rajasthan'
  | 'chenab'
  | 'delhi'
  | 'agra'
  | 'varanasi'
  | 'bogibeel'
  | 'kolkata'
  | 'chennai_return';

export interface SkyTheme {
  top: string;
  mid: string;
  bottom: string;
  sunColor: string;
  sunPos: readonly [xPct: number, yPct: number];
  celestial: 'sun' | 'moon' | 'none';
  cloudColor: string;
  cloudOpacity: number;
  hazeColor: string;
  horizonFill: string;
  horizonBackFill: string;
  groundFill: string;
  birds?: boolean;
}

export interface Station2DConfig extends StationConfig {
  biome: LandmarkId;
  /** Full month name shown on authentic platform signboards, e.g. JANUARY */
  fullMonth: string;
  /** Authentic Indian Railways platform name, e.g. PAMBAN JN */
  platformName: string;
  stationCode: string;
  /** Authentic Indian Railways signboard scheme */
  signStyle: 'yellow' | 'blue';
  /** Large headline stat/label for the trackside 2026 Recap Billboard */
  recapStat: string;
  sky: SkyTheme;
  weather: WeatherKind;
  ambient: AmbientKind;
  tunnelAfter?: boolean;
  achievements: readonly string[];
}
