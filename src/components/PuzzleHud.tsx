import {EasyBoardState} from '../types/puzzle';

interface PuzzleHudProps {
  board: EasyBoardState;
  highScore: number;
  feedbackText: string | null;
}

export function PuzzleHud({board, highScore, feedbackText}: PuzzleHudProps) {
  const selectedPiece =
    board.selectedIndex !== null ? board.pieces[board.selectedIndex] : null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-10 flex flex-col items-center gap-3 px-4 pt-4 sm:px-6">
      <div className="flex w-full max-w-5xl flex-wrap items-center justify-between gap-3">
        {/* Left status bar */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-[#DFDDD4] bg-white/95 px-4 py-2.5 shadow-xs">
          <span className="font-display text-base font-bold tracking-tight text-[#18181B] whitespace-nowrap">
            ChromaMatch 3D
          </span>
          <span className="text-[#D4D4D8]" aria-hidden="true">
            /
          </span>
          <span className="text-xs font-semibold text-[#52525B] whitespace-nowrap">
            Level {board.level.id} · {board.level.title}
          </span>
          <span className="hidden text-[#D4D4D8] sm:inline" aria-hidden="true">
            ·
          </span>
          <div className="flex items-center gap-3 text-xs text-[#52525B]">
            <span className="whitespace-nowrap">
              Matched{' '}
              <strong className="font-mono font-semibold tabular-nums text-[#18181B]">
                {board.matchesFound}/{board.totalMatches}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">
              Score{' '}
              <strong className="font-mono font-semibold tabular-nums text-[#18181B]">
                {board.score}
              </strong>
            </span>
            {highScore > 0 && (
              <>
                <span className="hidden sm:inline" aria-hidden="true">
                  ·
                </span>
                <span className="hidden whitespace-nowrap sm:inline">
                  Best{' '}
                  <strong className="font-mono font-semibold tabular-nums text-[#18181B]">
                    {highScore}
                  </strong>
                </span>
              </>
            )}
          </div>
        </div>

        {/* Right clear instruction prompt */}
        <div className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-[#DFDDD4] bg-white/95 px-4 py-2.5 shadow-xs">
          {board.mode === 'TARGET_COLOR' && board.targetColor ? (
            <>
              <span
                className="h-4 w-4 shrink-0 rounded-sm border border-black/10"
                style={{backgroundColor: board.targetColor.hex}}
                aria-hidden="true"
              />
              <span className="text-xs font-semibold text-[#18181B] sm:text-sm">
                Tap a <strong>{board.targetColor.name}</strong> 3D object
              </span>
            </>
          ) : selectedPiece ? (
            <>
              <span
                className="h-4 w-4 shrink-0 rounded-sm border border-black/10"
                style={{backgroundColor: selectedPiece.color.hex}}
                aria-hidden="true"
              />
              <span className="text-xs font-semibold text-[#18181B] sm:text-sm">
                Tap another <strong>{selectedPiece.color.name}</strong> object
              </span>
            </>
          ) : (
            <span className="text-xs font-semibold text-[#18181B] sm:text-sm">
              {feedbackText ?? 'Tap two 3D objects of the same color to clear them'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
