import {ArrowRight, RotateCcw, Sparkles} from 'lucide-react';
import {EasyBoardState} from '../types/puzzle';

interface LevelCompleteModalProps {
  board: EasyBoardState;
  onNextLevel: () => void;
  onReplay: () => void;
}

export function LevelCompleteModal({
  board,
  onNextLevel,
  onReplay,
}: LevelCompleteModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/25 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-[#DFDDD4] bg-white p-7 text-center shadow-lg">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FEF3C7] text-[#D97706]">
          <Sparkles className="h-6 w-6" aria-hidden="true" />
        </div>

        <p className="mt-3 text-xs font-medium text-[#71717A]">
          Level {board.level.id} · {board.level.title}
        </p>
        <h2 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#18181B]">
          Board Cleared!
        </h2>

        <div className="mt-5 grid grid-cols-2 gap-4 border-y border-[#ECEAE4] py-4">
          <div>
            <div className="text-xs text-[#71717A]">Score</div>
            <div className="mt-0.5 font-mono text-2xl font-bold tabular-nums text-[#18181B]">
              {board.score}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#71717A]">Moves</div>
            <div className="mt-0.5 font-mono text-2xl font-bold tabular-nums text-[#18181B]">
              {board.moves}
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onNextLevel}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#18181B] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#27272A] whitespace-nowrap cursor-pointer"
          >
            <span>Next Level</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onReplay}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E4E2DC] bg-white px-4 py-2.5 text-sm font-semibold text-[#18181B] transition-colors hover:border-[#18181B] whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Replay</span>
          </button>
        </div>
      </div>
    </div>
  );
}
