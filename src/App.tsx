/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Timer, AlertCircle, Play, ChevronRight, Trophy, RefreshCw } from 'lucide-react';
import confetti from 'canvas-confetti';

// --- Types ---

interface Piece {
  id: number;
  correctIndex: number;
  imageUrl: string;
}

interface Level {
  id: number;
  gridSize: number;
  imageUrl: string;
}

// --- Constants ---

const LEVELS: Level[] = [
  { id: 1, gridSize: 3, imageUrl: 'https://picsum.photos/seed/puzzle1/600/600' },
  { id: 2, gridSize: 4, imageUrl: 'https://picsum.photos/seed/puzzle2/600/600' },
  { id: 3, gridSize: 5, imageUrl: 'https://picsum.photos/seed/puzzle3/600/600' },
  { id: 4, gridSize: 6, imageUrl: 'https://picsum.photos/seed/puzzle4/600/600' },
];

// --- Components ---

export default function App() {
  const [currentLevelIndex, setCurrentLevelIndex] = useState(0);
  const [gameState, setGameState] = useState<'preview' | 'playing' | 'completed'>('preview');
  const [timer, setTimer] = useState(0);
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [trayPieces, setTrayPieces] = useState<Piece[]>([]);
  const [boardPieces, setBoardPieces] = useState<(Piece | null)[]>([]);
  const [isAuthReady, setIsAuthReady] = useState(true); // Placeholder for consistency with system instructions

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const currentLevel = LEVELS[currentLevelIndex] || LEVELS[LEVELS.length - 1];

  // --- Logic ---

  const startTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setTimer(0);
    timerRef.current = setInterval(() => {
      setTimer((prev) => prev + 1);
    }, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const initGame = useCallback(() => {
    const size = currentLevel.gridSize;
    const totalPieces = size * size;
    const pieces: Piece[] = [];

    for (let i = 0; i < totalPieces; i++) {
      pieces.push({
        id: i,
        correctIndex: i,
        imageUrl: currentLevel.imageUrl,
      });
    }

    // Shuffle pieces for the tray
    const shuffled = [...pieces].sort(() => Math.random() - 0.5);
    setTrayPieces(shuffled);
    setBoardPieces(new Array(totalPieces).fill(null));
    setWrongAttempts(0);
  }, [currentLevel]);

  const handleStartGame = () => {
    initGame();
    setGameState('playing');
    startTimer();
  };

  const handleNextLevel = () => {
    if (currentLevelIndex < LEVELS.length - 1) {
      setCurrentLevelIndex((prev) => prev + 1);
      setGameState('preview');
    } else {
      // Loop back or show final win
      setCurrentLevelIndex(0);
      setGameState('preview');
    }
  };

  const checkWin = (currentBoard: (Piece | null)[]) => {
    const isWin = currentBoard.every((p, index) => p !== null && p.correctIndex === index);
    if (isWin) {
      stopTimer();
      setGameState('completed');
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#22c55e', '#3b82f6', '#f59e0b']
      });
    }
  };

  // --- Drag & Drop Handlers ---

  const onDragStart = (e: React.DragEvent, piece: Piece) => {
    e.dataTransfer.setData('pieceId', piece.id.toString());
    e.dataTransfer.effectAllowed = 'move';
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const onDrop = (e: React.DragEvent, slotIndex: number) => {
    e.preventDefault();
    const pieceId = parseInt(e.dataTransfer.getData('pieceId'));
    const piece = trayPieces.find((p) => p.id === pieceId);

    if (!piece) return;

    if (piece.correctIndex === slotIndex) {
      // Correct drop
      const newBoard = [...boardPieces];
      newBoard[slotIndex] = piece;
      setBoardPieces(newBoard);
      setTrayPieces((prev) => prev.filter((p) => p.id !== pieceId));
      checkWin(newBoard);
    } else {
      // Wrong drop
      setWrongAttempts((prev) => prev + 1);
      // Trigger a small shake or flash on the slot
      const slot = e.currentTarget as HTMLElement;
      slot.classList.add('bg-red-100');
      setTimeout(() => slot.classList.remove('bg-red-100'), 300);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleRestart = () => {
    initGame();
    startTimer();
  };

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 font-sans selection:bg-blue-100">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 h-16 bg-white/80 backdrop-blur-md border-b border-neutral-200 z-50 flex items-center justify-between px-6">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold">P</div>
          <h1 className="font-semibold text-lg tracking-tight">Pixel Perfect</h1>
        </div>

        {gameState === 'playing' && (
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 text-neutral-600">
              <Timer className="w-4 h-4" />
              <span className="font-mono text-sm">{formatTime(timer)}</span>
            </div>
            <div className="flex items-center gap-2 text-neutral-600">
              <AlertCircle className="w-4 h-4" />
              <span className="text-sm font-medium">Errors: {wrongAttempts}</span>
            </div>
            <button 
              onClick={handleRestart}
              className="p-2 hover:bg-neutral-100 rounded-full transition-colors text-neutral-400 hover:text-neutral-600"
              title="Restart Level"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="text-sm font-medium text-neutral-400">
          Level {currentLevel.id} • {currentLevel.gridSize}x{currentLevel.gridSize}
        </div>
      </header>

      <main className="pt-24 pb-40 px-4 max-w-4xl mx-auto min-h-screen flex flex-col items-center justify-center">
        <AnimatePresence mode="wait">
          {gameState === 'preview' && (
            <motion.div
              key="preview"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex flex-col items-center gap-8 w-full max-w-md"
            >
              <div className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
                <div className="relative bg-white p-2 rounded-2xl shadow-xl">
                  <img
                    src={currentLevel.imageUrl}
                    alt="Preview"
                    className="w-full aspect-square object-cover rounded-xl"
                    referrerPolicy="no-referrer"
                  />
                </div>
              </div>
              <div className="text-center space-y-2">
                <h2 className="text-2xl font-bold text-neutral-800">Ready for Level {currentLevel.id}?</h2>
                <p className="text-neutral-500">Solve the {currentLevel.gridSize}x{currentLevel.gridSize} grid to advance.</p>
              </div>
              <button
                onClick={handleStartGame}
                className="group relative px-8 py-4 bg-neutral-900 text-white rounded-full font-semibold overflow-hidden transition-all hover:pr-12 active:scale-95"
              >
                <span className="relative z-10 flex items-center gap-2">
                  <Play className="w-4 h-4 fill-current" />
                  Start Game
                </span>
                <ChevronRight className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 opacity-0 group-hover:opacity-100 transition-all" />
              </button>
            </motion.div>
          )}

          {gameState === 'playing' && (
            <motion.div
              key="playing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full flex flex-col items-center gap-8"
            >
              {/* Board */}
              <div
                className="grid gap-1 bg-neutral-200 p-1 rounded-xl shadow-inner overflow-hidden"
                style={{
                  gridTemplateColumns: `repeat(${currentLevel.gridSize}, 1fr)`,
                  width: 'min(90vw, 500px)',
                  aspectRatio: '1/1'
                }}
              >
                {boardPieces.map((piece, index) => (
                  <div
                    key={index}
                    onDragOver={onDragOver}
                    onDrop={(e) => onDrop(e, index)}
                    className={`relative aspect-square rounded-sm transition-colors ${
                      piece ? 'bg-transparent' : 'bg-white/50 border-2 border-dashed border-neutral-300'
                    }`}
                  >
                    {piece && (
                      <div
                        className="w-full h-full rounded-sm border-2 border-green-500 shadow-sm"
                        style={{
                          backgroundImage: `url(${piece.imageUrl})`,
                          backgroundSize: `${currentLevel.gridSize * 100}%`,
                          backgroundPosition: `${(piece.correctIndex % currentLevel.gridSize) * (100 / (currentLevel.gridSize - 1))}% ${Math.floor(piece.correctIndex / currentLevel.gridSize) * (100 / (currentLevel.gridSize - 1))}%`
                        }}
                      />
                    )}
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {gameState === 'completed' && (
            <motion.div
              key="completed"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center text-center gap-8 py-12"
            >
              <div className="w-24 h-24 bg-yellow-100 rounded-full flex items-center justify-center mb-4">
                <Trophy className="w-12 h-12 text-yellow-600" />
              </div>
              <div className="space-y-2">
                <h2 className="text-4xl font-black text-neutral-900">Level Complete!</h2>
                <p className="text-neutral-500 text-lg">You've mastered the {currentLevel.gridSize}x{currentLevel.gridSize} grid.</p>
              </div>

              <div className="grid grid-cols-2 gap-4 w-full max-w-sm">
                <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-sm">
                  <div className="text-xs font-bold text-neutral-400 uppercase tracking-widest mb-1">Time</div>
                  <div className="text-2xl font-mono font-bold text-blue-600">{formatTime(timer)}</div>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-sm">
                  <div className="text-xs font-bold text-neutral-400 uppercase tracking-widest mb-1">Errors</div>
                  <div className="text-2xl font-mono font-bold text-red-500">{wrongAttempts}</div>
                </div>
              </div>

              <button
                onClick={handleNextLevel}
                className="mt-4 px-10 py-4 bg-blue-600 text-white rounded-full font-bold shadow-lg shadow-blue-200 hover:bg-blue-700 hover:shadow-blue-300 transition-all active:scale-95 flex items-center gap-2"
              >
                Next Level
                <ChevronRight className="w-5 h-5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Tray - Fixed at bottom */}
      <AnimatePresence>
        {gameState === 'playing' && (
          <motion.footer
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            exit={{ y: 100 }}
            className="fixed bottom-0 left-0 right-0 h-32 bg-white border-t border-neutral-200 shadow-2xl z-50 px-4 py-4"
          >
            <div className="max-w-4xl mx-auto h-full">
              <div className="flex items-center justify-between mb-2 px-2">
                <span className="text-xs font-bold text-neutral-400 uppercase tracking-widest">Piece Tray</span>
                <span className="text-xs text-neutral-400">{trayPieces.length} pieces left</span>
              </div>
              <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar snap-x">
                {trayPieces.map((piece) => (
                  <div
                    key={piece.id}
                    draggable
                    onDragStart={(e) => onDragStart(e, piece)}
                    className="flex-shrink-0 w-20 h-20 bg-neutral-100 rounded-lg cursor-grab active:cursor-grabbing hover:ring-2 hover:ring-blue-400 transition-all snap-center shadow-sm overflow-hidden"
                    style={{
                      backgroundImage: `url(${piece.imageUrl})`,
                      backgroundSize: `${currentLevel.gridSize * 100}%`,
                      backgroundPosition: `${(piece.correctIndex % currentLevel.gridSize) * (100 / (currentLevel.gridSize - 1))}% ${Math.floor(piece.correctIndex / currentLevel.gridSize) * (100 / (currentLevel.gridSize - 1))}%`
                    }}
                  />
                ))}
                {trayPieces.length === 0 && (
                  <div className="w-full flex items-center justify-center text-neutral-300 italic text-sm">
                    All pieces placed!
                  </div>
                )}
              </div>
            </div>
          </motion.footer>
        )}
      </AnimatePresence>

      <style>{`
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
}
