import {EasyGameMode} from '../types/puzzle';

const PROGRESS_KEY = 'chromamatch_easy3d_v1';

export interface EasyProgress {
  soundEnabled: boolean;
  mode: EasyGameMode;
  levelNumber: number;
  highScore: number;
}

const DEFAULT_PROGRESS: EasyProgress = {
  soundEnabled: true,
  mode: 'PAIRS',
  levelNumber: 1,
  highScore: 0,
};

export function loadEasyProgress(): EasyProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<EasyProgress>;
    return {
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean'
          ? parsed.soundEnabled
          : DEFAULT_PROGRESS.soundEnabled,
      mode: parsed.mode === 'TARGET_COLOR' ? 'TARGET_COLOR' : 'PAIRS',
      levelNumber:
        typeof parsed.levelNumber === 'number' && parsed.levelNumber >= 1
          ? parsed.levelNumber
          : 1,
      highScore:
        typeof parsed.highScore === 'number' && parsed.highScore >= 0
          ? parsed.highScore
          : 0,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveEasyProgress(progress: EasyProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}
