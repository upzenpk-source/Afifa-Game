import {useCallback, useEffect, useRef, useState} from 'react';
import {BottomDock} from './components/BottomDock';
import {OfflineIndicator} from './components/PWAInstallButton';
import {PuzzleHud} from './components/PuzzleHud';
import {LevelCompleteModal} from './components/PuzzleModals';
import {
  createEasyBoard,
  getLevelConfig,
  pickNextTargetColor,
} from './data/puzzleLevels';
import {PuzzleSceneController} from './three/PuzzleScene';
import {CameraPreset, EasyBoardState, EasyGameMode} from './types/puzzle';
import {
  EasyProgress,
  loadEasyProgress,
  saveEasyProgress,
} from './utils/progress';
import {soundEngine} from './utils/sound';

export default function App() {
  const [progress, setProgress] = useState<EasyProgress>(() => loadEasyProgress());
  const [board, setBoard] = useState<EasyBoardState>(() => {
    const saved = loadEasyProgress();
    return createEasyBoard(getLevelConfig(saved.levelNumber), saved.mode, 0);
  });
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('iso');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [feedbackText, setFeedbackText] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<PuzzleSceneController | null>(null);
  const boardRef = useRef<EasyBoardState>(board);
  const feedbackTimerRef = useRef<number | null>(null);

  boardRef.current = board;

  useEffect(() => {
    soundEngine.setEnabled(progress.soundEnabled);
    saveEasyProgress(progress);
  }, [progress]);

  const showQuickFeedback = useCallback((text: string) => {
    if (feedbackTimerRef.current) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    setFeedbackText(text);
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedbackText(null);
    }, 1800);
  }, []);

  const startBoard = useCallback((nextBoard: EasyBoardState) => {
    setBoard(nextBoard);
    setFeedbackText(null);
    setCameraPreset('iso');
    sceneRef.current?.loadBoard(nextBoard);
  }, []);

  const handlePieceClick = useCallback(
    (pieceIndex: number) => {
      const current = boardRef.current;
      if (current.completed) return;

      const clicked = current.pieces[pieceIndex];
      if (!clicked || clicked.cleared) return;

      // Mode 1: TARGET_COLOR — single click on any 3D object matching the target color name
      if (current.mode === 'TARGET_COLOR') {
        const target = current.targetColor;
        if (!target) return;

        if (clicked.color.id === target.id) {
          const updatedPieces = current.pieces.map((p) =>
            p.index === pieceIndex ? {...p, cleared: true} : p,
          );
          const nextMatches = current.matchesFound + 1;
          const isComplete = nextMatches >= current.totalMatches;
          const nextScore = current.score + 100;
          const nextTarget = isComplete ? null : pickNextTargetColor(updatedPieces);

          const nextBoard: EasyBoardState = {
            ...current,
            pieces: updatedPieces,
            hintIndices: null,
            targetColor: nextTarget,
            score: nextScore,
            moves: current.moves + 1,
            matchesFound: nextMatches,
            completed: isComplete,
          };

          setBoard(nextBoard);
          sceneRef.current?.syncBoardState(nextBoard);
          sceneRef.current?.triggerMatchPop([pieceIndex], clicked.color.hex);

          if (isComplete) {
            soundEngine.playGameOver(true);
            setProgress((prev) => ({
              ...prev,
              highScore: Math.max(prev.highScore, nextScore),
            }));
          } else {
            soundEngine.playCorrect(nextMatches);
          }
        } else {
          soundEngine.playWrong();
          sceneRef.current?.triggerPieceError(pieceIndex);
          setBoard((prev) => ({...prev, moves: prev.moves + 1}));
          showQuickFeedback(`That one is ${clicked.color.name} — find ${target.name}!`);
        }
        return;
      }

      // Mode 2: PAIRS — tap two 3D objects of the same color
      if (current.selectedIndex === null) {
        const nextBoard: EasyBoardState = {
          ...current,
          selectedIndex: pieceIndex,
          hintIndices: null,
        };
        setBoard(nextBoard);
        sceneRef.current?.syncBoardState(nextBoard);
        soundEngine.playCorrect(1);
        return;
      }

      // Clicking the same object again deselects it
      if (current.selectedIndex === pieceIndex) {
        const nextBoard: EasyBoardState = {
          ...current,
          selectedIndex: null,
        };
        setBoard(nextBoard);
        sceneRef.current?.syncBoardState(nextBoard);
        return;
      }

      const first = current.pieces[current.selectedIndex];
      if (!first) return;

      if (first.color.id === clicked.color.id) {
        const updatedPieces = current.pieces.map((p) =>
          p.index === first.index || p.index === clicked.index
            ? {...p, cleared: true}
            : p,
        );
        const nextMatches = current.matchesFound + 1;
        const isComplete = nextMatches >= current.totalMatches;
        const nextScore = current.score + 100;

        const nextBoard: EasyBoardState = {
          ...current,
          pieces: updatedPieces,
          selectedIndex: null,
          hintIndices: null,
          score: nextScore,
          moves: current.moves + 1,
          matchesFound: nextMatches,
          completed: isComplete,
        };

        setBoard(nextBoard);
        sceneRef.current?.syncBoardState(nextBoard);
        sceneRef.current?.triggerMatchPop(
          [first.index, clicked.index],
          clicked.color.hex,
        );

        if (isComplete) {
          soundEngine.playGameOver(true);
          setProgress((prev) => ({
            ...prev,
            highScore: Math.max(prev.highScore, nextScore),
          }));
        } else {
          soundEngine.playCorrect(nextMatches);
          showQuickFeedback(`Nice! Matched ${clicked.color.name}`);
        }
      } else {
        soundEngine.playWrong();
        sceneRef.current?.triggerPieceError(pieceIndex);
        const nextBoard: EasyBoardState = {
          ...current,
          selectedIndex: null,
          moves: current.moves + 1,
        };
        setBoard(nextBoard);
        sceneRef.current?.syncBoardState(nextBoard);
        showQuickFeedback(
          `Different colors (${first.color.name} & ${clicked.color.name}) — try another!`,
        );
      }
    },
    [showQuickFeedback],
  );

  const pieceClickRef = useRef(handlePieceClick);
  pieceClickRef.current = handlePieceClick;

  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const controller = new PuzzleSceneController(mountEl, {
      onPieceClick: (idx) => pieceClickRef.current(idx),
      onContextLostChange: (lost) => setContextLost(lost),
    });
    sceneRef.current = controller;
    controller.loadBoard(boardRef.current);

    return () => {
      controller.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === 'h') {
        setDockCollapsed((c) => !c);
      } else if (key === 'r') {
        startBoard(
          createEasyBoard(boardRef.current.level, boardRef.current.mode, 0),
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [startBoard]);

  const handleModeChange = (mode: EasyGameMode) => {
    setProgress((prev) => ({...prev, mode}));
    startBoard(createEasyBoard(board.level, mode, 0));
  };

  const handlePrevLevel = () => {
    if (board.level.id <= 1) return;
    const nextLv = board.level.id - 1;
    setProgress((prev) => ({...prev, levelNumber: nextLv}));
    startBoard(createEasyBoard(getLevelConfig(nextLv), board.mode, 0));
  };

  const handleNextLevel = () => {
    const nextLv = board.level.id + 1;
    setProgress((prev) => ({...prev, levelNumber: nextLv}));
    startBoard(
      createEasyBoard(
        getLevelConfig(nextLv),
        board.mode,
        board.completed ? board.score : 0,
      ),
    );
  };

  const handleHint = () => {
    if (board.completed) return;

    if (board.mode === 'TARGET_COLOR' && board.targetColor) {
      const match = board.pieces.find(
        (p) => !p.cleared && p.color.id === board.targetColor?.id,
      );
      if (match) {
        const nextBoard: EasyBoardState = {
          ...board,
          hintIndices: [match.index, match.index],
        };
        setBoard(nextBoard);
        sceneRef.current?.syncBoardState(nextBoard);
      }
      return;
    }

    const activePieces = board.pieces.filter((p) => !p.cleared);
    if (board.selectedIndex !== null) {
      const selected = board.pieces[board.selectedIndex];
      const partner = activePieces.find(
        (p) => p.index !== selected.index && p.color.id === selected.color.id,
      );
      if (partner) {
        const nextBoard: EasyBoardState = {
          ...board,
          hintIndices: [selected.index, partner.index],
        };
        setBoard(nextBoard);
        sceneRef.current?.syncBoardState(nextBoard);
        return;
      }
    }

    for (let i = 0; i < activePieces.length; i += 1) {
      for (let j = i + 1; j < activePieces.length; j += 1) {
        if (activePieces[i].color.id === activePieces[j].color.id) {
          const nextBoard: EasyBoardState = {
            ...board,
            hintIndices: [activePieces[i].index, activePieces[j].index],
          };
          setBoard(nextBoard);
          sceneRef.current?.syncBoardState(nextBoard);
          return;
        }
      }
    }
  };

  const handleCameraPreset = (preset: CameraPreset) => {
    setCameraPreset(preset);
    sceneRef.current?.setCameraPreset(preset, board.level.cols, board.level.rows);
  };

  const handleRestart = () => {
    startBoard(createEasyBoard(board.level, board.mode, 0));
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#EDEAE2] text-[#18181B]">
      <div
        ref={canvasMountRef}
        className="absolute inset-0 h-full w-full"
        aria-label="3D Color Puzzle Board"
      />

      {contextLost && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#EDEAE2] p-6 text-center">
          <div className="max-w-sm rounded-2xl border border-[#DFDDD4] bg-white p-6">
            <h2 className="font-display text-xl font-bold text-[#18181B]">
              3D View Paused
            </h2>
            <p className="mt-2 text-sm text-[#52525B]">
              WebGL rendering was interrupted. Refresh the page to continue.
            </p>
          </div>
        </div>
      )}

      <OfflineIndicator />

      <PuzzleHud
        board={board}
        highScore={progress.highScore}
        feedbackText={feedbackText}
      />

      <BottomDock
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((c) => !c)}
        levelNumber={board.level.id}
        mode={board.mode}
        cameraPreset={cameraPreset}
        soundEnabled={progress.soundEnabled}
        onModeChange={handleModeChange}
        onPrevLevel={handlePrevLevel}
        onNextLevel={handleNextLevel}
        onHint={handleHint}
        onCameraPreset={handleCameraPreset}
        onToggleSound={() =>
          setProgress((prev) => ({...prev, soundEnabled: !prev.soundEnabled}))
        }
        onRestart={handleRestart}
      />

      {board.completed && (
        <LevelCompleteModal
          board={board}
          onNextLevel={handleNextLevel}
          onReplay={handleRestart}
        />
      )}
    </div>
  );
}
