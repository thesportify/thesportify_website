import type { StationConfig } from './journey';

export interface StationMedia {
  transitVideo: string;
  stationVideo: string;
  poster: string;
  colorGrade: string;
  achievements: readonly string[];
}

export interface VideoStationConfig extends StationConfig {
  media: StationMedia;
}
