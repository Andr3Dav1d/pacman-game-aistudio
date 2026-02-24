'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { DIRECTIONS, Direction, MAP_DATA, MAP_HEIGHT, MAP_WIDTH, TILE_SIZE } from './constants';
import { soundManager } from './SoundManager';
import { Entity, GameState, Ghost } from './types';
import confetti from 'canvas-confetti';
import { Trophy, Heart, Play, RotateCcw, Pause } from 'lucide-react';

const GHOST_COLORS = ['#FF0000', '#FFB8FF', '#00FFFF', '#FFB852'];

export default function PacmanGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<GameState>({
    score: 0,
    lives: 3,
    gameOver: false,
    gameWon: false,
    isPaused: true,
    dotsRemaining: 0,
    powerMode: false,
    powerTimer: 0,
  });
  const [playerName, setPlayerName] = useState('');
  const [highScores, setHighScores] = useState<any[]>([]);
  const [showNameInput, setShowNameInput] = useState(false);

  // Engine State Refs (Source of truth for the game loop)
  const isPausedRef = useRef(true);
  const livesRef = useRef(3);
  const scoreRef = useRef(0);
  const gameOverRef = useRef(false);
  const isResettingRef = useRef(false);

  // Game Engine Refs (to avoid re-renders)
  const pacmanRef = useRef<Entity>({ x: 9, y: 15, direction: 'NONE', nextDirection: 'NONE', speed: 0.15 });
  const ghostsRef = useRef<Ghost[]>([]);
  const mapRef = useRef<number[][]>([]);
  const requestRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);

  // Initialize Game
  const initGame = useCallback(() => {
    mapRef.current = MAP_DATA.map(row => [...row]);
    let dots = 0;
    mapRef.current.forEach(row => row.forEach(cell => {
      if (cell === 0 || cell === 3) dots++;
    }));

    pacmanRef.current = { x: 9, y: 15, direction: 'NONE', nextDirection: 'NONE', speed: 0.15 };
    
    isPausedRef.current = true;
    livesRef.current = 3;
    scoreRef.current = 0;
    gameOverRef.current = false;
    isResettingRef.current = false;

    ghostsRef.current = GHOST_COLORS.map((color, i) => ({
      x: 8 + (i % 2),
      y: 9,
      spawnX: 8 + (i % 2),
      spawnY: 9,
      direction: 'UP',
      nextDirection: 'UP',
      speed: 0.08,
      color,
      isScared: false,
      isEaten: false,
      isExiting: true,
    }));

    setGameState({
      score: 0,
      lives: 3,
      gameOver: false,
      gameWon: false,
      isPaused: true,
      dotsRemaining: dots,
      powerMode: false,
      powerTimer: 0,
    });
  }, []);

  useEffect(() => {
    initGame();
    fetchScores();
  }, [initGame]);

  const fetchScores = async () => {
    try {
      const res = await fetch('/api/scores');
      const data = await res.json();
      setHighScores(data);
    } catch (e) {
      console.error(e);
    }
  };

  const saveScore = async () => {
    if (!playerName) return;
    try {
      await fetch('/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerName, score: gameState.score }),
      });
      setShowNameInput(false);
      fetchScores();
    } catch (e) {
      console.error(e);
    }
  };

  // Input Handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState.gameOver || gameState.gameWon) return;
      
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      switch (e.key) {
        case 'ArrowUp': pacmanRef.current.nextDirection = 'UP'; break;
        case 'ArrowDown': pacmanRef.current.nextDirection = 'DOWN'; break;
        case 'ArrowLeft': pacmanRef.current.nextDirection = 'LEFT'; break;
        case 'ArrowRight': pacmanRef.current.nextDirection = 'RIGHT'; break;
        case ' ': 
          isPausedRef.current = !isPausedRef.current;
          setGameState(prev => ({ ...prev, isPaused: isPausedRef.current })); 
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState.gameOver, gameState.gameWon]);

  // Game Logic
  const update = useCallback((time: number) => {
    if (isPausedRef.current || gameOverRef.current || isResettingRef.current) return;

    const deltaTime = time - lastTimeRef.current;
    lastTimeRef.current = time;

    // Update Pacman
    const pacman = pacmanRef.current;
    
    // Try to change direction
    if (pacman.nextDirection !== 'NONE') {
      const nextDir = DIRECTIONS[pacman.nextDirection];
      const nextX = Math.round(pacman.x + nextDir.x);
      const nextY = Math.round(pacman.y + nextDir.y);
      
      // Check if we can turn (if we are close to center of tile)
      const isAtCenter = Math.abs(pacman.x - Math.round(pacman.x)) < 0.2 && 
                         Math.abs(pacman.y - Math.round(pacman.y)) < 0.2;

      if (isAtCenter && mapRef.current[nextY]?.[nextX] !== 1) {
        pacman.direction = pacman.nextDirection;
        pacman.x = Math.round(pacman.x);
        pacman.y = Math.round(pacman.y);
        pacman.nextDirection = 'NONE';
      }
    }

    // Move Pacman
    const dir = DIRECTIONS[pacman.direction];
    const nextX = pacman.x + dir.x * pacman.speed;
    const nextY = pacman.y + dir.y * pacman.speed;

    if (mapRef.current[Math.round(nextY)]?.[Math.round(nextX)] !== 1) {
      pacman.x = nextX;
      pacman.y = nextY;
    } else {
      pacman.direction = 'NONE';
      pacman.x = Math.round(pacman.x);
      pacman.y = Math.round(pacman.y);
    }

    // Wrap around
    if (pacman.x < 0) pacman.x = MAP_WIDTH - 1;
    if (pacman.x >= MAP_WIDTH) pacman.x = 0;

    // Eat dots
    const gridX = Math.round(pacman.x);
    const gridY = Math.round(pacman.y);
    const cell = mapRef.current[gridY][gridX];

    if (cell === 0 || cell === 3) {
      mapRef.current[gridY][gridX] = 2;
      if (cell === 0) soundManager.playDot();
      if (cell === 3) soundManager.playPowerPellet();
      
      scoreRef.current += (cell === 3 ? 50 : 10);
      
      setGameState(prev => {
        const newScore = scoreRef.current;
        const newDots = prev.dotsRemaining - 1;
        const powerMode = cell === 3 ? true : prev.powerMode;
        const powerTimer = cell === 3 ? 600 : prev.powerTimer;

        if (cell === 3) {
          ghostsRef.current.forEach(g => { if (!g.isEaten) g.isScared = true; });
        }

        if (newDots === 0) {
          confetti();
          soundManager.playWin();
          gameOverRef.current = true;
          return { ...prev, score: newScore, dotsRemaining: 0, gameWon: true, gameOver: true };
        }
        return { ...prev, score: newScore, dotsRemaining: newDots, powerMode, powerTimer };
      });
    }

    // Update Ghosts
    ghostsRef.current.forEach(ghost => {
      // Ghost House Exit Logic
      if (ghost.isExiting) {
        const targetX = 9;
        const targetY = 7; // Exit completely to row 7
        
        // Move towards center X first
        if (Math.abs(ghost.x - targetX) > 0.05) {
          ghost.x += (targetX > ghost.x ? 1 : -1) * ghost.speed;
        } else {
          ghost.x = targetX; // Snap to center
          // Then move towards exit Y
          if (Math.abs(ghost.y - targetY) > 0.05) {
            ghost.y += (targetY > ghost.y ? 1 : -1) * ghost.speed;
          } else {
            ghost.y = targetY; // Snap to exit
            ghost.isExiting = false;
            ghost.direction = Math.random() > 0.5 ? 'LEFT' : 'RIGHT';
          }
        }
        return; // Skip normal AI while exiting
      }

      // Simple AI: Random movement at intersections
      const isAtCenter = Math.abs(ghost.x - Math.round(ghost.x)) < 0.1 && 
                         Math.abs(ghost.y - Math.round(ghost.y)) < 0.1;

      if (isAtCenter) {
        ghost.x = Math.round(ghost.x);
        ghost.y = Math.round(ghost.y);
        
        const possibleDirs: Direction[] = ['UP', 'DOWN', 'LEFT', 'RIGHT'];
        const validDirs = possibleDirs.filter(d => {
          const move = DIRECTIONS[d];
          // Don't go back unless necessary
          const opposite: Record<Direction, Direction> = { UP: 'DOWN', DOWN: 'UP', LEFT: 'RIGHT', RIGHT: 'LEFT', NONE: 'NONE' };
          if (d === opposite[ghost.direction]) return false;
          
          const nx = ghost.x + move.x;
          const ny = ghost.y + move.y;
          const cell = mapRef.current[ny]?.[nx];
          return cell !== 1 && cell !== 4;
        });

        if (validDirs.length > 0) {
          ghost.direction = validDirs[Math.floor(Math.random() * validDirs.length)];
        } else {
          // If stuck, allow going back
          const opposite: Record<Direction, Direction> = { UP: 'DOWN', DOWN: 'UP', LEFT: 'RIGHT', RIGHT: 'LEFT', NONE: 'NONE' };
          ghost.direction = opposite[ghost.direction];
        }
      }

      const gDir = DIRECTIONS[ghost.direction];
      ghost.x += gDir.x * ghost.speed * (ghost.isScared ? 0.5 : 1);
      ghost.y += gDir.y * ghost.speed * (ghost.isScared ? 0.5 : 1);

      // Wrap around
      if (ghost.x < 0) ghost.x = MAP_WIDTH - 1;
      if (ghost.x >= MAP_WIDTH) ghost.x = 0;

      // Collision with Pacman
      const dist = Math.sqrt(Math.pow(pacman.x - ghost.x, 2) + Math.pow(pacman.y - ghost.y, 2));
      if (dist < 0.8) {
        if (ghost.isScared) {
          soundManager.playGhostEat();
          ghost.isScared = false;
          ghost.isEaten = true;
          ghost.isExiting = true;
          ghost.x = ghost.spawnX;
          ghost.y = ghost.spawnY;
          scoreRef.current += 200;
          setGameState(prev => ({ ...prev, score: scoreRef.current }));
          setTimeout(() => { ghost.isEaten = false; }, 5000);
        } else if (!ghost.isEaten) {
          soundManager.playDeath();
          isResettingRef.current = true;
          livesRef.current -= 1;
          
          setGameState(prev => {
            if (livesRef.current <= 0) {
              setShowNameInput(true);
              gameOverRef.current = true;
              return { ...prev, lives: 0, gameOver: true };
            }
            // Reset positions
            pacmanRef.current = { x: 9, y: 15, direction: 'NONE', nextDirection: 'NONE', speed: 0.15 };
            ghostsRef.current.forEach(g => {
              g.x = g.spawnX;
              g.y = g.spawnY;
              g.direction = 'UP';
              g.isExiting = true;
            });
            isPausedRef.current = true;
            isResettingRef.current = false;
            return { ...prev, lives: livesRef.current, isPaused: true };
          });
        }
      }
    });

    // Power Timer
    if (gameState.powerMode) {
      setGameState(prev => {
        if (prev.powerTimer <= 0) {
          ghostsRef.current.forEach(g => g.isScared = false);
          return { ...prev, powerMode: false, powerTimer: 0 };
        }
        return { ...prev, powerTimer: prev.powerTimer - 1 };
      });
    }

  }, [gameState.powerMode]);

  // Rendering
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Map
    mapRef.current.forEach((row, y) => {
      row.forEach((cell, x) => {
        if (cell === 1) {
          ctx.fillStyle = '#2121DE';
          ctx.fillRect(x * TILE_SIZE + 2, y * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        } else if (cell === 0) {
          ctx.fillStyle = '#FFB8AE';
          ctx.beginPath();
          ctx.arc(x * TILE_SIZE + TILE_SIZE / 2, y * TILE_SIZE + TILE_SIZE / 2, 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (cell === 3) {
          ctx.fillStyle = '#FFB8AE';
          ctx.beginPath();
          ctx.arc(x * TILE_SIZE + TILE_SIZE / 2, y * TILE_SIZE + TILE_SIZE / 2, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    });

    // Draw Pacman
    const pacman = pacmanRef.current;
    ctx.fillStyle = '#FFFF00';
    ctx.beginPath();
    const centerX = pacman.x * TILE_SIZE + TILE_SIZE / 2;
    const centerY = pacman.y * TILE_SIZE + TILE_SIZE / 2;
    
    // Mouth animation based on position
    const mouthOpen = (Math.sin(Date.now() / 100) + 1) / 2 * 0.2;
    let startAngle = 0.2;
    let endAngle = 1.8;

    if (pacman.direction === 'RIGHT') { startAngle = 0.2; endAngle = 1.8; }
    else if (pacman.direction === 'LEFT') { startAngle = 1.2; endAngle = 0.8; }
    else if (pacman.direction === 'UP') { startAngle = 1.7; endAngle = 1.3; }
    else if (pacman.direction === 'DOWN') { startAngle = 0.7; endAngle = 0.3; }

    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, TILE_SIZE / 2 - 2, (startAngle - mouthOpen) * Math.PI, (endAngle + mouthOpen) * Math.PI);
    ctx.fill();

    // Draw Ghosts
    ghostsRef.current.forEach(ghost => {
      ctx.fillStyle = ghost.isScared ? (gameState.powerTimer < 100 && Math.floor(Date.now() / 200) % 2 === 0 ? '#FFF' : '#2121DE') : ghost.color;
      const gx = ghost.x * TILE_SIZE + TILE_SIZE / 2;
      const gy = ghost.y * TILE_SIZE + TILE_SIZE / 2;
      
      // Ghost body
      ctx.beginPath();
      ctx.arc(gx, gy - 2, TILE_SIZE / 2 - 2, Math.PI, 0);
      ctx.lineTo(gx + TILE_SIZE / 2 - 2, gy + TILE_SIZE / 2 - 2);
      ctx.lineTo(gx - TILE_SIZE / 2 + 2, gy + TILE_SIZE / 2 - 2);
      ctx.fill();

      // Eyes
      ctx.fillStyle = '#FFF';
      ctx.beginPath();
      ctx.arc(gx - 4, gy - 4, 3, 0, Math.PI * 2);
      ctx.arc(gx + 4, gy - 4, 3, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc(gx - 4, gy - 4, 1.5, 0, Math.PI * 2);
      ctx.arc(gx + 4, gy - 4, 1.5, 0, Math.PI * 2);
      ctx.fill();
    });

    if (isPausedRef.current && !gameOverRef.current) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#FFF';
      ctx.font = '20px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', canvas.width / 2, canvas.height / 2);
      ctx.font = '10px "Press Start 2P", monospace';
      ctx.fillText('Press SPACE to Start', canvas.width / 2, canvas.height / 2 + 30);
    }

  }, [gameState.powerTimer]);

  const loop = useCallback((time: number) => {
    update(time);
    draw();
    requestRef.current = requestAnimationFrame(loop);
  }, [update, draw]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(requestRef.current);
  }, [loop]);

  return (
    <div className="flex flex-col lg:flex-row gap-8 items-start justify-center p-4 min-h-screen bg-[#0a0a0a] text-white font-mono">
      {/* Game Area */}
      <div className="relative group">
        <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg blur opacity-25 group-hover:opacity-50 transition duration-1000"></div>
        <div className="relative bg-black p-4 rounded-lg border border-white/10 shadow-2xl">
          <div className="flex justify-between items-center mb-4 px-2">
            <div className="flex flex-col">
              <span className="text-[10px] text-gray-500 uppercase tracking-widest">Score</span>
              <span className="text-2xl font-bold text-yellow-400 tabular-nums">{gameState.score.toString().padStart(6, '0')}</span>
            </div>
            <div className="flex gap-2">
              {[...Array(gameState.lives)].map((_, i) => (
                <Heart key={i} className="w-6 h-6 text-red-500 fill-red-500 animate-pulse" />
              ))}
            </div>
          </div>

          <canvas
            ref={canvasRef}
            width={MAP_WIDTH * TILE_SIZE}
            height={MAP_HEIGHT * TILE_SIZE}
            className="rounded border border-blue-900/50 cursor-none"
          />

          <div className="mt-4 flex justify-between items-center text-[10px] text-gray-400 uppercase tracking-tighter">
            <span>Arrow Keys to Move</span>
            <span>Space to Pause</span>
          </div>
        </div>

        {/* Game Over Overlay */}
        {gameState.gameOver && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/80 rounded-lg backdrop-blur-sm animate-in fade-in duration-500">
            <h2 className={`text-4xl font-black mb-4 ${gameState.gameWon ? 'text-green-500' : 'text-red-500'} tracking-tighter italic`}>
              {gameState.gameWon ? 'VICTORY!' : 'GAME OVER'}
            </h2>
            
            {showNameInput ? (
              <div className="flex flex-col items-center gap-4 p-6 bg-white/5 rounded-xl border border-white/10">
                <p className="text-sm text-gray-300">New High Score! Enter your name:</p>
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value.toUpperCase().slice(0, 10))}
                  placeholder="PLAYER"
                  className="bg-black border-2 border-blue-500 p-2 text-center text-xl focus:outline-none focus:ring-2 ring-blue-400 rounded"
                  autoFocus
                />
                <button
                  onClick={saveScore}
                  className="w-full py-2 bg-blue-600 hover:bg-blue-500 transition-colors font-bold rounded"
                >
                  SAVE SCORE
                </button>
              </div>
            ) : (
              <button
                onClick={initGame}
                className="flex items-center gap-2 px-8 py-3 bg-yellow-500 hover:bg-yellow-400 text-black font-black rounded-full transition-transform hover:scale-105 active:scale-95"
              >
                <RotateCcw className="w-5 h-5" />
                PLAY AGAIN
              </button>
            )}
          </div>
        )}
      </div>

      {/* Sidebar / Leaderboard */}
      <div className="w-full lg:w-80 flex flex-col gap-6">
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-md">
          <div className="flex items-center gap-2 mb-6">
            <Trophy className="w-5 h-5 text-yellow-500" />
            <h3 className="text-lg font-bold tracking-tight italic">HALL OF FAME</h3>
          </div>
          
          <div className="space-y-3">
            {highScores.length > 0 ? highScores.map((s, i) => (
              <div key={s.id} className="flex items-center justify-between p-3 rounded-lg bg-black/40 border border-white/5 hover:border-white/20 transition-colors">
                <div className="flex items-center gap-3">
                  <span className={`text-xs font-bold w-4 ${i < 3 ? 'text-yellow-500' : 'text-gray-500'}`}>{i + 1}</span>
                  <span className="font-bold tracking-wider">{s.player_name}</span>
                </div>
                <span className="text-yellow-400 font-mono text-sm">{s.score.toLocaleString()}</span>
              </div>
            )) : (
              <p className="text-center text-gray-500 text-xs italic py-8">No scores yet. Be the first!</p>
            )}
          </div>
        </div>

        <div className="bg-blue-900/10 border border-blue-500/20 rounded-2xl p-6">
          <h4 className="text-xs font-bold text-blue-400 mb-4 uppercase tracking-widest">Controls</h4>
          <div className="grid grid-cols-2 gap-4 text-[10px]">
            <div className="flex flex-col gap-1">
              <span className="text-gray-500">Move</span>
              <span className="text-white font-bold">Arrow Keys</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-gray-500">Pause</span>
              <span className="text-white font-bold">Spacebar</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
