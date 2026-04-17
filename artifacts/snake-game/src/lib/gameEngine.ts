/**
 * gameEngine.ts
 * =============
 * Core Snake game logic.
 * Uses randomLib for food position generation (no Math.random()).
 */

import { randomLib } from "./randomLib";

export const GRID_SIZE = 20; // number of cells per row/column

export type Direction = "UP" | "DOWN" | "LEFT" | "RIGHT";
export type Point = { x: number; y: number };

export type GameState = {
  snake: Point[];
  food: Point;
  direction: Direction;
  nextDirection: Direction;
  score: number;
  highScore: number;
  status: "idle" | "playing" | "gameover";
  speed: number; // ms per tick
};

/** Generate a new food position that doesn't overlap the snake */
export function generateFood(snake: Point[]): Point {
  let pos: Point;
  let attempts = 0;
  do {
    pos = {
      x: randomLib.nextInt(0, GRID_SIZE - 1), // uses LCG algorithm
      y: randomLib.nextInt(0, GRID_SIZE - 1),
    };
    attempts++;
    if (attempts > GRID_SIZE * GRID_SIZE) break; // safety exit
  } while (snake.some((s) => s.x === pos.x && s.y === pos.y));
  return pos;
}

/** Create initial game state */
export function createInitialState(highScore: number = 0): GameState {
  const snake: Point[] = [
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ];
  return {
    snake,
    food: generateFood(snake),
    direction: "RIGHT",
    nextDirection: "RIGHT",
    score: 0,
    highScore,
    status: "idle",
    speed: 150,
  };
}

/** Check if a point collides with the snake body (excluding head) */
function collidesWithBody(point: Point, snake: Point[]): boolean {
  return snake.slice(1).some((s) => s.x === point.x && s.y === point.y);
}

/** Check if a point is out of bounds */
function outOfBounds(point: Point): boolean {
  return (
    point.x < 0 ||
    point.x >= GRID_SIZE ||
    point.y < 0 ||
    point.y >= GRID_SIZE
  );
}

/** Compute next head position based on direction */
function nextHead(head: Point, direction: Direction): Point {
  switch (direction) {
    case "UP":    return { x: head.x, y: head.y - 1 };
    case "DOWN":  return { x: head.x, y: head.y + 1 };
    case "LEFT":  return { x: head.x - 1, y: head.y };
    case "RIGHT": return { x: head.x + 1, y: head.y };
  }
}

/** Prevent reversing direction */
export function isOpposite(a: Direction, b: Direction): boolean {
  return (
    (a === "UP" && b === "DOWN") ||
    (a === "DOWN" && b === "UP") ||
    (a === "LEFT" && b === "RIGHT") ||
    (a === "RIGHT" && b === "LEFT")
  );
}

/** Advance game by one tick. Returns updated GameState. */
export function tick(state: GameState): GameState {
  if (state.status !== "playing") return state;

  const direction = state.nextDirection;
  const head = state.snake[0];
  const newHead = nextHead(head, direction);

  // Collision: wall or self
  if (outOfBounds(newHead) || collidesWithBody(newHead, state.snake)) {
    const newHighScore = Math.max(state.score, state.highScore);
    return { ...state, status: "gameover", highScore: newHighScore };
  }

  const ateFood = newHead.x === state.food.x && newHead.y === state.food.y;
  const newSnake = [newHead, ...state.snake];

  if (!ateFood) {
    newSnake.pop(); // remove tail if no food eaten
  }

  const newScore = ateFood ? state.score + 10 : state.score;
  const newFood = ateFood ? generateFood(newSnake) : state.food;
  // Increase speed slightly every 50 points
  const newSpeed = ateFood && newScore % 50 === 0
    ? Math.max(80, state.speed - 10)
    : state.speed;

  return {
    ...state,
    snake: newSnake,
    food: newFood,
    direction,
    score: newScore,
    highScore: Math.max(newScore, state.highScore),
    speed: newSpeed,
  };
}
