import { Direction } from './constants';

export interface Point {
  x: number;
  y: number;
}

export interface Entity {
  x: number;
  y: number;
  direction: Direction;
  nextDirection: Direction;
  speed: number;
}

export interface Ghost extends Entity {
  color: string;
  isScared: boolean;
  isEaten: boolean;
  isExiting: boolean;
  spawnX: number;
  spawnY: number;
}

export interface GameState {
  score: number;
  lives: number;
  gameOver: boolean;
  gameWon: boolean;
  isPaused: boolean;
  dotsRemaining: number;
  powerMode: boolean;
  powerTimer: number;
}
