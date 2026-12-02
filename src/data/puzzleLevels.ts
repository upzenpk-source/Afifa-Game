import {
  EasyBoardState,
  EasyGameMode,
  EasyLevelConfig,
  ToyColor,
  ToyPieceData,
  ToyShape,
} from '../types/puzzle';

export const TOY_COLORS: ToyColor[] = [
  {id: 'red', name: 'Red', hex: '#EF4444'},
  {id: 'blue', name: 'Blue', hex: '#3B82F6'},
  {id: 'green', name: 'Green', hex: '#22C55E'},
  {id: 'yellow', name: 'Yellow', hex: '#EAB308'},
  {id: 'purple', name: 'Purple', hex: '#A855F7'},
  {id: 'orange', name: 'Orange', hex: '#F97316'},
];

export const TOY_SHAPES: ToyShape[] = [
  'cube',
  'planet',
  'pyramid',
  'donut',
  'totem',
  'crystal',
];

export const EASY_LEVELS: EasyLevelConfig[] = [
  {id: 1, title: 'Warm Up', cols: 3, rows: 2, colorCount: 3},
  {id: 2, title: 'Four Colors', cols: 4, rows: 2, colorCount: 4},
  {id: 3, title: 'Five Colors', cols: 5, rows: 2, colorCount: 5},
  {id: 4, title: 'Color Tray', cols: 4, rows: 3, colorCount: 4},
  {id: 5, title: 'Full Spectrum', cols: 4, rows: 3, colorCount: 6},
  {id: 6, title: 'Big Board', cols: 4, rows: 4, colorCount: 6},
  {id: 7, title: 'Grand Tray', cols: 5, rows: 4, colorCount: 6},
];

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getLevelConfig(levelNumber: number): EasyLevelConfig {
  const found = EASY_LEVELS.find((l) => l.id === levelNumber);
  if (found) return found;
  return {
    id: levelNumber,
    title: `Level ${levelNumber}`,
    cols: 4,
    rows: 4,
    colorCount: 6,
  };
}

export function pickNextTargetColor(pieces: ToyPieceData[]): ToyColor | null {
  const remaining = pieces.filter((p) => !p.cleared);
  if (remaining.length === 0) return null;
  const pick = remaining[Math.floor(Math.random() * remaining.length)];
  return pick.color;
}

export function createEasyBoard(
  level: EasyLevelConfig,
  mode: EasyGameMode,
  existingScore = 0,
): EasyBoardState {
  const totalSlots = level.cols * level.rows;
  // Ensure even number of slots in PAIRS mode
  const usableSlots = mode === 'PAIRS' && totalSlots % 2 !== 0 ? totalSlots - 1 : totalSlots;
  const pairCount = usableSlots / 2;

  const palette = shuffle(TOY_COLORS).slice(0, level.colorCount);
  const colorsPool: ToyColor[] = [];

  if (mode === 'PAIRS') {
    for (let i = 0; i < pairCount; i += 1) {
      const color = palette[i % palette.length];
      colorsPool.push(color, color);
    }
  } else {
    for (let i = 0; i < usableSlots; i += 1) {
      colorsPool.push(palette[i % palette.length]);
    }
  }

  const shuffledColors = shuffle(colorsPool);
  const shapesPool = shuffle([...TOY_SHAPES, ...TOY_SHAPES, ...TOY_SHAPES, ...TOY_SHAPES]);

  const spacing = 2.1;
  const offsetX = ((level.cols - 1) * spacing) / 2;
  const offsetZ = ((level.rows - 1) * spacing) / 2;

  const pieces: ToyPieceData[] = shuffledColors.map((color, index) => {
    const col = index % level.cols;
    const row = Math.floor(index / level.cols);
    return {
      index,
      gridX: col * spacing - offsetX,
      gridZ: row * spacing - offsetZ,
      shape: shapesPool[index % shapesPool.length],
      color,
      cleared: false,
    };
  });

  return {
    level,
    mode,
    pieces,
    selectedIndex: null,
    hintIndices: null,
    targetColor: mode === 'TARGET_COLOR' ? pickNextTargetColor(pieces) : null,
    score: existingScore,
    moves: 0,
    matchesFound: 0,
    totalMatches: mode === 'PAIRS' ? pairCount : usableSlots,
    completed: false,
  };
}
