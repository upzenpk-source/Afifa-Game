export type ToyShape = 'cube' | 'planet' | 'pyramid' | 'donut' | 'totem' | 'crystal';

export type EasyGameMode = 'PAIRS' | 'TARGET_COLOR';

export type CameraPreset = 'iso' | 'top';

export interface ToyColor {
  id: string;
  name: string;
  hex: string;
}

export interface ToyPieceData {
  index: number;
  gridX: number;
  gridZ: number;
  shape: ToyShape;
  color: ToyColor;
  cleared: boolean;
}

export interface EasyLevelConfig {
  id: number;
  title: string;
  cols: number;
  rows: number;
  colorCount: number;
}

export interface EasyBoardState {
  level: EasyLevelConfig;
  mode: EasyGameMode;
  pieces: ToyPieceData[];
  selectedIndex: number | null;
  hintIndices: [number, number] | null;
  targetColor: ToyColor | null;
  score: number;
  moves: number;
  matchesFound: number;
  totalMatches: number;
  completed: boolean;
}
