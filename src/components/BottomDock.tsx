import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Lightbulb,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {CameraPreset, EasyGameMode} from '../types/puzzle';
import {PWAInstallButton} from './PWAInstallButton';

interface BottomDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  levelNumber: number;
  mode: EasyGameMode;
  cameraPreset: CameraPreset;
  soundEnabled: boolean;
  onModeChange: (mode: EasyGameMode) => void;
  onPrevLevel: () => void;
  onNextLevel: () => void;
  onHint: () => void;
  onCameraPreset: (preset: CameraPreset) => void;
  onToggleSound: () => void;
  onRestart: () => void;
}

export function BottomDock({
  collapsed,
  onToggleCollapse,
  levelNumber,
  mode,
  cameraPreset,
  soundEnabled,
  onModeChange,
  onPrevLevel,
  onNextLevel,
  onHint,
  onCameraPreset,
  onToggleSound,
  onRestart,
}: BottomDockProps) {
  return (
    <div
      className="fixed bottom-5 left-1/2 z-20 flex w-max max-w-[min(900px,94vw)] -translate-x-1/2 flex-col items-center transition-transform duration-200"
      style={{
        transform: collapsed
          ? 'translate(-50%, calc(100% - 34px))'
          : 'translate(-50%, 0)',
      }}
    >
      <button
        type="button"
        onClick={onToggleCollapse}
        className="mb-[-1px] inline-flex items-center gap-1.5 rounded-t-xl border border-b-0 border-[#DFDDD4] bg-white/95 px-4 py-1.5 text-xs font-semibold text-[#52525B] transition-colors hover:text-[#18181B] whitespace-nowrap cursor-pointer"
      >
        {collapsed ? (
          <>
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Show Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Hide Controls</span>
          </>
        )}
      </button>

      <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-[#DFDDD4] bg-white/95 px-3 py-2.5 shadow-sm sm:gap-3 sm:px-4">
        {/* Easy Mode Toggle */}
        <div className="flex items-center gap-1 rounded-lg bg-[#F2F0EA] p-1">
          <button
            type="button"
            onClick={() => onModeChange('PAIRS')}
            className={`h-7 rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'PAIRS'
                ? 'bg-white text-[#18181B] shadow-2xs'
                : 'text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            Color Pairs
          </button>
          <button
            type="button"
            onClick={() => onModeChange('TARGET_COLOR')}
            className={`h-7 rounded-md px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'TARGET_COLOR'
                ? 'bg-white text-[#18181B] shadow-2xs'
                : 'text-[#52525B] hover:text-[#18181B]'
            }`}
          >
            Color Words
          </button>
        </div>

        <div className="hidden h-6 w-px bg-[#E4E2DC] sm:block" aria-hidden="true" />

        {/* Level Prev / Next */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onPrevLevel}
            disabled={levelNumber <= 1}
            aria-label="Previous level"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E2DC] bg-[#FAFAF8] text-[#18181B] transition-colors hover:border-[#18181B] disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <span className="px-2 font-mono text-xs font-semibold tabular-nums text-[#18181B] whitespace-nowrap">
            Lv {levelNumber}
          </span>

          <button
            type="button"
            onClick={onNextLevel}
            aria-label="Next level"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E2DC] bg-[#FAFAF8] text-[#18181B] transition-colors hover:border-[#18181B] cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="hidden h-6 w-px bg-[#E4E2DC] sm:block" aria-hidden="true" />

        {/* Camera Angle */}
        <div className="flex items-center gap-1 rounded-lg bg-[#F2F0EA] p-1">
          {(['iso', 'top'] as CameraPreset[]).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => onCameraPreset(preset)}
              className={`h-7 rounded-md px-2.5 text-xs font-semibold capitalize transition-colors whitespace-nowrap cursor-pointer ${
                cameraPreset === preset
                  ? 'bg-white text-[#18181B] shadow-2xs'
                  : 'text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              {preset === 'iso' ? '3D View' : 'Top View'}
            </button>
          ))}
        </div>

        <div className="hidden h-6 w-px bg-[#E4E2DC] sm:block" aria-hidden="true" />

        {/* Hint, Sound, Restart */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onHint}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E4E2DC] bg-[#FAFAF8] px-3 text-xs font-semibold text-[#18181B] transition-colors hover:border-[#18181B] whitespace-nowrap cursor-pointer"
          >
            <Lightbulb className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
            <span>Hint</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute audio' : 'Unmute audio'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E2DC] bg-[#FAFAF8] text-[#18181B] transition-colors hover:border-[#18181B] cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4 text-[#71717A]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onRestart}
            aria-label="Restart level"
            title="Restart level"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E2DC] bg-[#FAFAF8] text-[#18181B] transition-colors hover:border-[#18181B] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>

          <PWAInstallButton />
        </div>
      </div>
    </div>
  );
}
