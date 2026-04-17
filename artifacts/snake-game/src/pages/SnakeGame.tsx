import { useCallback, useEffect, useRef, useState } from "react";
import {
  GameState,
  GRID_SIZE,
  Direction,
  createInitialState,
  isOpposite,
  tick,
} from "@/lib/gameEngine";

const CELL_SIZE = 20; // px per cell
const CANVAS_SIZE = GRID_SIZE * CELL_SIZE; // 400px

export default function SnakeGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<GameState>(() => createInitialState(0));
  const stateRef = useRef(state);
  const highScoreRef = useRef(0);
  const tickTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep ref in sync so the timer callback always sees latest state
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  /** Draw everything on the canvas */
  const draw = useCallback((s: GameState) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background
    ctx.fillStyle = "#1a3a1a";
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Grid lines
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= GRID_SIZE; i++) {
      ctx.beginPath();
      ctx.moveTo(i * CELL_SIZE, 0);
      ctx.lineTo(i * CELL_SIZE, CANVAS_SIZE);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * CELL_SIZE);
      ctx.lineTo(CANVAS_SIZE, i * CELL_SIZE);
      ctx.stroke();
    }

    // Food (red apple)
    const fx = s.food.x * CELL_SIZE;
    const fy = s.food.y * CELL_SIZE;
    // Apple body
    ctx.fillStyle = "#e53935";
    ctx.beginPath();
    ctx.roundRect(fx + 2, fy + 4, CELL_SIZE - 4, CELL_SIZE - 6, 4);
    ctx.fill();
    // Apple highlight
    ctx.fillStyle = "rgba(255,255,255,0.3)";
    ctx.beginPath();
    ctx.ellipse(fx + 7, fy + 7, 2.5, 3.5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // Apple stem
    ctx.strokeStyle = "#4caf50";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(fx + CELL_SIZE / 2, fy + 3);
    ctx.quadraticCurveTo(fx + CELL_SIZE / 2 + 3, fy, fx + CELL_SIZE / 2 + 4, fy + 1);
    ctx.stroke();

    // Snake segments
    s.snake.forEach((seg, i) => {
      const sx = seg.x * CELL_SIZE;
      const sy = seg.y * CELL_SIZE;
      const isHead = i === 0;

      if (isHead) {
        // Head gradient (slightly brighter blue)
        const grad = ctx.createLinearGradient(sx, sy, sx + CELL_SIZE, sy + CELL_SIZE);
        grad.addColorStop(0, "#42a5f5");
        grad.addColorStop(1, "#1565c0");
        ctx.fillStyle = grad;
      } else {
        // Body gradient: blue shades
        const ratio = i / s.snake.length;
        const lightness = Math.round(40 - ratio * 15);
        ctx.fillStyle = `hsl(210, 70%, ${lightness}%)`;
      }

      // Rounded segment
      ctx.beginPath();
      ctx.roundRect(sx + 1, sy + 1, CELL_SIZE - 2, CELL_SIZE - 2, isHead ? 5 : 3);
      ctx.fill();

      // Head: eyes
      if (isHead) {
        const dir = s.direction;
        let eye1: [number, number], eye2: [number, number];
        const o = 4; // offset from edge
        const eo = 5; // eye side offset
        if (dir === "RIGHT") {
          eye1 = [sx + CELL_SIZE - o, sy + eo];
          eye2 = [sx + CELL_SIZE - o, sy + CELL_SIZE - eo];
        } else if (dir === "LEFT") {
          eye1 = [sx + o, sy + eo];
          eye2 = [sx + o, sy + CELL_SIZE - eo];
        } else if (dir === "UP") {
          eye1 = [sx + eo, sy + o];
          eye2 = [sx + CELL_SIZE - eo, sy + o];
        } else {
          eye1 = [sx + eo, sy + CELL_SIZE - o];
          eye2 = [sx + CELL_SIZE - eo, sy + CELL_SIZE - o];
        }
        ctx.fillStyle = "white";
        ctx.beginPath();
        ctx.arc(eye1[0], eye1[1], 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(eye2[0], eye2[1], 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#111";
        ctx.beginPath();
        ctx.arc(eye1[0], eye1[1], 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(eye2[0], eye2[1], 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Overlay text for idle / gameover
    if (s.status === "idle" || s.status === "gameover") {
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

      ctx.textAlign = "center";
      if (s.status === "gameover") {
        ctx.fillStyle = "#ef5350";
        ctx.font = "bold 32px Inter, sans-serif";
        ctx.fillText("GAME OVER", CANVAS_SIZE / 2, CANVAS_SIZE / 2 - 30);
        ctx.fillStyle = "#fff";
        ctx.font = "18px Inter, sans-serif";
        ctx.fillText(`Score: ${s.score}`, CANVAS_SIZE / 2, CANVAS_SIZE / 2 + 5);
      } else {
        ctx.fillStyle = "#81c784";
        ctx.font = "bold 28px Inter, sans-serif";
        ctx.fillText("🐍 SNAKE", CANVAS_SIZE / 2, CANVAS_SIZE / 2 - 30);
      }
      ctx.fillStyle = "#c8e6c9";
      ctx.font = "16px Inter, sans-serif";
      ctx.fillText("Press SPACE or tap to start", CANVAS_SIZE / 2, CANVAS_SIZE / 2 + 38);
      ctx.font = "13px Inter, sans-serif";
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.fillText("Arrow keys or WASD to move", CANVAS_SIZE / 2, CANVAS_SIZE / 2 + 62);
    }
  }, []);

  // Redraw whenever state changes
  useEffect(() => {
    draw(state);
  }, [state, draw]);

  /** Game loop tick */
  const scheduleTick = useCallback(() => {
    tickTimerRef.current = setTimeout(() => {
      setState((prev) => {
        if (prev.status !== "playing") return prev;
        const next = tick(prev);
        return next;
      });
      scheduleTick();
    }, stateRef.current.speed);
  }, []);

  const stopTick = useCallback(() => {
    if (tickTimerRef.current) {
      clearTimeout(tickTimerRef.current);
      tickTimerRef.current = null;
    }
  }, []);

  /** Start or restart game */
  const startGame = useCallback(() => {
    stopTick();
    highScoreRef.current = stateRef.current.highScore;
    setState(createInitialState(highScoreRef.current));
    // Use a tiny delay so state is applied before scheduling
    setTimeout(() => {
      setState((prev) => ({ ...prev, status: "playing" }));
      scheduleTick();
    }, 50);
  }, [scheduleTick, stopTick]);

  // Handle status changes: stop timer on gameover
  useEffect(() => {
    if (state.status === "gameover") {
      stopTick();
    }
  }, [state.status, stopTick]);

  // Keyboard controls
  useEffect(() => {
    const dirMap: Record<string, Direction> = {
      ArrowUp: "UP",    w: "UP",    W: "UP",
      ArrowDown: "DOWN", s: "DOWN",  S: "DOWN",
      ArrowLeft: "LEFT", a: "LEFT",  A: "LEFT",
      ArrowRight: "RIGHT", d: "RIGHT", D: "RIGHT",
    };

    const handleKey = (e: KeyboardEvent) => {
      const dir = dirMap[e.key];
      if (dir) {
        e.preventDefault();
        setState((prev) => {
          if (isOpposite(prev.direction, dir)) return prev;
          return { ...prev, nextDirection: dir };
        });
      }
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (stateRef.current.status !== "playing") {
          startGame();
        }
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [startGame]);

  // Touch / swipe controls for mobile
  useEffect(() => {
    let touchStartX = 0;
    let touchStartY = 0;

    const onTouchStart = (e: TouchEvent) => {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    };

    const onTouchEnd = (e: TouchEvent) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;

      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) {
        // Tap — start game
        if (stateRef.current.status !== "playing") startGame();
        return;
      }

      let dir: Direction;
      if (Math.abs(dx) > Math.abs(dy)) {
        dir = dx > 0 ? "RIGHT" : "LEFT";
      } else {
        dir = dy > 0 ? "DOWN" : "UP";
      }

      setState((prev) => {
        if (isOpposite(prev.direction, dir)) return prev;
        return { ...prev, nextDirection: dir };
      });
    };

    const canvas = canvasRef.current;
    canvas?.addEventListener("touchstart", onTouchStart, { passive: true });
    canvas?.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      canvas?.removeEventListener("touchstart", onTouchStart);
      canvas?.removeEventListener("touchend", onTouchEnd);
    };
  }, [startGame]);

  // Cleanup on unmount
  useEffect(() => () => stopTick(), [stopTick]);

  return (
    <div
      style={{
        minHeight: "100dvh",
        background: "linear-gradient(135deg, #0d1f0d 0%, #1a2e1a 100%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "'Inter', system-ui, sans-serif",
        padding: "16px",
      }}
    >
      {/* Score bar */}
      <div
        style={{
          width: CANVAS_SIZE,
          maxWidth: "100%",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          background: "rgba(255,255,255,0.06)",
          border: "1px solid rgba(255,255,255,0.1)",
          borderRadius: "10px 10px 0 0",
          padding: "10px 18px",
          color: "#fff",
        }}
      >
        {/* Current score */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
          <span style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", letterSpacing: "0.08em", textTransform: "uppercase" }}>Score</span>
          <span style={{ fontSize: 24, fontWeight: 700, color: "#81c784", lineHeight: 1.1 }}>
            {state.score}
          </span>
        </div>

        {/* Title */}
        <div style={{ textAlign: "center" }}>
          <span style={{ fontSize: 20, letterSpacing: "0.1em", fontWeight: 800, color: "#a5d6a7" }}>🐍 SNAKE</span>
        </div>

        {/* High score with trophy */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
          <span style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", letterSpacing: "0.08em", textTransform: "uppercase" }}>
            🏆 Best
          </span>
          <span style={{ fontSize: 24, fontWeight: 700, color: "#ffd54f", lineHeight: 1.1 }}>
            {state.highScore}
          </span>
        </div>
      </div>

      {/* Canvas */}
      <canvas
        ref={canvasRef}
        width={CANVAS_SIZE}
        height={CANVAS_SIZE}
        style={{
          display: "block",
          maxWidth: "100%",
          cursor: state.status !== "playing" ? "pointer" : "default",
          border: "1px solid rgba(255,255,255,0.08)",
          borderTop: "none",
        }}
        onClick={() => {
          if (state.status !== "playing") startGame();
        }}
      />

      {/* Bottom bar */}
      <div
        style={{
          width: CANVAS_SIZE,
          maxWidth: "100%",
          background: "rgba(255,255,255,0.04)",
          border: "1px solid rgba(255,255,255,0.08)",
          borderTop: "none",
          borderRadius: "0 0 10px 10px",
          padding: "8px 16px",
          display: "flex",
          justifyContent: "center",
          gap: "20px",
        }}
      >
        {state.status === "playing" ? (
          <button
            onClick={startGame}
            style={{
              background: "rgba(239,83,80,0.2)",
              border: "1px solid rgba(239,83,80,0.4)",
              color: "#ef5350",
              borderRadius: 6,
              padding: "4px 14px",
              fontSize: 13,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            Restart
          </button>
        ) : (
          <button
            onClick={startGame}
            style={{
              background: "rgba(129,199,132,0.2)",
              border: "1px solid rgba(129,199,132,0.4)",
              color: "#81c784",
              borderRadius: 6,
              padding: "4px 20px",
              fontSize: 13,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            {state.status === "gameover" ? "Play Again" : "Start Game"}
          </button>
        )}
      </div>

      {/* Speed indicator */}
      {state.status === "playing" && (
        <div style={{ marginTop: 10, color: "rgba(255,255,255,0.3)", fontSize: 12 }}>
          Length: {state.snake.length} &nbsp;|&nbsp; Speed: {Math.round((150 - state.speed) / 70 * 100)}%
        </div>
      )}
    </div>
  );
}
