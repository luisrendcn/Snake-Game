/**
 * script.js — Lógica principal del juego Snake
 * Usa randomLib.js para generar posición de comida (sin Math.random())
 */

// ── Constantes ──────────────────────────────────────────────────────────────
const GRID_SIZE  = 20;       // celdas por fila/columna
const CELL_SIZE  = 20;       // px por celda
const CANVAS_SIZE = GRID_SIZE * CELL_SIZE; // 400px

// ── Estado del juego ─────────────────────────────────────────────────────────
let state = {
  snake: [],
  food: { x: 0, y: 0 },
  direction: "RIGHT",
  nextDirection: "RIGHT",
  score: 0,
  highScore: 0,
  status: "idle",   // "idle" | "playing" | "gameover"
  speed: 150,       // ms por tick
};

let tickTimer = null;

// ── Elementos del DOM ─────────────────────────────────────────────────────────
const canvas       = document.getElementById("gameCanvas");
const ctx          = canvas.getContext("2d");
const currentScoreEl = document.getElementById("current-score");
const highScoreEl    = document.getElementById("high-score");
const infoBar        = document.getElementById("info-bar");
const bottomBar      = document.getElementById("bottom-bar");

canvas.width  = CANVAS_SIZE;
canvas.height = CANVAS_SIZE;

// ── Utilidades de posición ────────────────────────────────────────────────────

/** Genera posición de comida usando randomLib (LCG, sin Math.random()) */
function generateFood(snake) {
  let pos;
  let intentos = 0;
  do {
    pos = {
      x: randomLib.nextInt(0, GRID_SIZE - 1), // ← usa LCG
      y: randomLib.nextInt(0, GRID_SIZE - 1),
    };
    intentos++;
    if (intentos > GRID_SIZE * GRID_SIZE) break;
  } while (snake.some(s => s.x === pos.x && s.y === pos.y));
  return pos;
}

function isOpposite(a, b) {
  return (a === "UP"    && b === "DOWN")  ||
         (a === "DOWN"  && b === "UP")    ||
         (a === "LEFT"  && b === "RIGHT") ||
         (a === "RIGHT" && b === "LEFT");
}

function nextHead(head, dir) {
  switch (dir) {
    case "UP":    return { x: head.x,     y: head.y - 1 };
    case "DOWN":  return { x: head.x,     y: head.y + 1 };
    case "LEFT":  return { x: head.x - 1, y: head.y     };
    case "RIGHT": return { x: head.x + 1, y: head.y     };
  }
}

// ── Lógica de tick ────────────────────────────────────────────────────────────
function tick() {
  if (state.status !== "playing") return;

  const dir     = state.nextDirection;
  const head    = state.snake[0];
  const newHead = nextHead(head, dir);

  // Colisión: borde o cuerpo
  const outOfBounds = newHead.x < 0 || newHead.x >= GRID_SIZE ||
                      newHead.y < 0 || newHead.y >= GRID_SIZE;
  const selfCollision = state.snake.slice(1).some(s => s.x === newHead.x && s.y === newHead.y);

  if (outOfBounds || selfCollision) {
    state.highScore = Math.max(state.score, state.highScore);
    state.status = "gameover";
    stopTick();
    draw();
    updateUI();
    return;
  }

  const ateFood = newHead.x === state.food.x && newHead.y === state.food.y;
  state.snake = [newHead, ...state.snake];
  if (!ateFood) state.snake.pop();

  if (ateFood) {
    state.score += 10;
    state.highScore = Math.max(state.score, state.highScore);
    state.food = generateFood(state.snake);
    // Aumentar velocidad cada 50 puntos
    if (state.score % 50 === 0) {
      state.speed = Math.max(80, state.speed - 10);
    }
  }

  state.direction = dir;
  draw();
  updateUI();
}

function stopTick() {
  if (tickTimer) { clearTimeout(tickTimer); tickTimer = null; }
}

function scheduleTick() {
  tickTimer = setTimeout(() => {
    tick();
    if (state.status === "playing") scheduleTick();
  }, state.speed);
}

// ── Inicio / reinicio ────────────────────────────────────────────────────────
function startGame() {
  stopTick();
  const hs = state.highScore;
  const snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
  state = {
    snake,
    food: generateFood(snake),
    direction: "RIGHT",
    nextDirection: "RIGHT",
    score: 0,
    highScore: hs,
    status: "playing",
    speed: 150,
  };
  draw();
  updateUI();
  scheduleTick();
}

// ── Dibujado ──────────────────────────────────────────────────────────────────
function draw() {
  // Fondo
  ctx.fillStyle = "#1a3a1a";
  ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

  // Cuadrícula
  ctx.strokeStyle = "rgba(255,255,255,0.06)";
  ctx.lineWidth = 0.5;
  for (let i = 0; i <= GRID_SIZE; i++) {
    ctx.beginPath(); ctx.moveTo(i * CELL_SIZE, 0); ctx.lineTo(i * CELL_SIZE, CANVAS_SIZE); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * CELL_SIZE); ctx.lineTo(CANVAS_SIZE, i * CELL_SIZE); ctx.stroke();
  }

  // Comida (manzana roja)
  const fx = state.food.x * CELL_SIZE;
  const fy = state.food.y * CELL_SIZE;
  ctx.fillStyle = "#e53935";
  ctx.beginPath();
  ctx.roundRect(fx + 2, fy + 4, CELL_SIZE - 4, CELL_SIZE - 6, 4);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.3)";
  ctx.beginPath();
  ctx.ellipse(fx + 7, fy + 7, 2.5, 3.5, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#4caf50";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(fx + CELL_SIZE / 2, fy + 3);
  ctx.quadraticCurveTo(fx + CELL_SIZE / 2 + 3, fy, fx + CELL_SIZE / 2 + 4, fy + 1);
  ctx.stroke();

  // Serpiente
  state.snake.forEach((seg, i) => {
    const sx = seg.x * CELL_SIZE;
    const sy = seg.y * CELL_SIZE;
    const isHead = i === 0;

    if (isHead) {
      const grad = ctx.createLinearGradient(sx, sy, sx + CELL_SIZE, sy + CELL_SIZE);
      grad.addColorStop(0, "#42a5f5");
      grad.addColorStop(1, "#1565c0");
      ctx.fillStyle = grad;
    } else {
      const ratio = i / state.snake.length;
      const l = Math.round(40 - ratio * 15);
      ctx.fillStyle = `hsl(210, 70%, ${l}%)`;
    }

    ctx.beginPath();
    ctx.roundRect(sx + 1, sy + 1, CELL_SIZE - 2, CELL_SIZE - 2, isHead ? 5 : 3);
    ctx.fill();

    // Ojos de la cabeza
    if (isHead) {
      const dir = state.direction;
      let e1, e2;
      const o = 4, eo = 5;
      if      (dir === "RIGHT") { e1 = [sx + CELL_SIZE - o, sy + eo]; e2 = [sx + CELL_SIZE - o, sy + CELL_SIZE - eo]; }
      else if (dir === "LEFT")  { e1 = [sx + o, sy + eo]; e2 = [sx + o, sy + CELL_SIZE - eo]; }
      else if (dir === "UP")    { e1 = [sx + eo, sy + o]; e2 = [sx + CELL_SIZE - eo, sy + o]; }
      else                      { e1 = [sx + eo, sy + CELL_SIZE - o]; e2 = [sx + CELL_SIZE - eo, sy + CELL_SIZE - o]; }

      ctx.fillStyle = "white";
      ctx.beginPath(); ctx.arc(e1[0], e1[1], 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(e2[0], e2[1], 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#111";
      ctx.beginPath(); ctx.arc(e1[0], e1[1], 1.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(e2[0], e2[1], 1.2, 0, Math.PI * 2); ctx.fill();
    }
  });

  // Overlay de estado (idle / gameover)
  if (state.status === "idle" || state.status === "gameover") {
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    ctx.textAlign = "center";
    if (state.status === "gameover") {
      ctx.fillStyle = "#ef5350";
      ctx.font = "bold 32px 'Segoe UI', sans-serif";
      ctx.fillText("GAME OVER", CANVAS_SIZE / 2, CANVAS_SIZE / 2 - 30);
      ctx.fillStyle = "#fff";
      ctx.font = "18px 'Segoe UI', sans-serif";
      ctx.fillText("Puntaje: " + state.score, CANVAS_SIZE / 2, CANVAS_SIZE / 2 + 5);
    } else {
      ctx.fillStyle = "#81c784";
      ctx.font = "bold 28px 'Segoe UI', sans-serif";
      ctx.fillText("🐍 SNAKE", CANVAS_SIZE / 2, CANVAS_SIZE / 2 - 30);
    }
    ctx.fillStyle = "#c8e6c9";
    ctx.font = "16px 'Segoe UI', sans-serif";
    ctx.fillText("Presiona ESPACIO o toca para iniciar", CANVAS_SIZE / 2, CANVAS_SIZE / 2 + 38);
    ctx.font = "13px 'Segoe UI', sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.fillText("Flechas o WASD para mover", CANVAS_SIZE / 2, CANVAS_SIZE / 2 + 62);
  }
}

// ── UI: puntajes y botones ────────────────────────────────────────────────────
function updateUI() {
  currentScoreEl.textContent = state.score;
  highScoreEl.textContent    = state.highScore;

  bottomBar.innerHTML = "";
  const btn = document.createElement("button");
  btn.className = "btn";
  if (state.status === "playing") {
    btn.textContent = "Reiniciar";
    btn.classList.add("btn-restart");
  } else {
    btn.textContent = state.status === "gameover" ? "Jugar de nuevo" : "Iniciar juego";
    btn.classList.add("btn-start");
  }
  btn.addEventListener("click", startGame);
  bottomBar.appendChild(btn);

  if (state.status === "playing") {
    infoBar.textContent = `Longitud: ${state.snake.length}  |  Velocidad: ${Math.round((150 - state.speed) / 70 * 100)}%`;
  } else {
    infoBar.textContent = "";
  }
}

// ── Controles de teclado ──────────────────────────────────────────────────────
const dirMap = {
  ArrowUp: "UP",    w: "UP",    W: "UP",
  ArrowDown: "DOWN", s: "DOWN",  S: "DOWN",
  ArrowLeft: "LEFT", a: "LEFT",  A: "LEFT",
  ArrowRight: "RIGHT", d: "RIGHT", D: "RIGHT",
};

document.addEventListener("keydown", (e) => {
  const dir = dirMap[e.key];
  if (dir) {
    e.preventDefault();
    if (state.status === "playing" && !isOpposite(state.direction, dir)) {
      state.nextDirection = dir;
    }
  }
  if (e.key === " " || e.key === "Enter") {
    e.preventDefault();
    if (state.status !== "playing") startGame();
  }
});

// ── Controles táctiles (swipe) ────────────────────────────────────────────────
let touchStartX = 0, touchStartY = 0;

canvas.addEventListener("touchstart", (e) => {
  touchStartX = e.touches[0].clientX;
  touchStartY = e.touches[0].clientY;
}, { passive: true });

canvas.addEventListener("touchend", (e) => {
  const dx = e.changedTouches[0].clientX - touchStartX;
  const dy = e.changedTouches[0].clientY - touchStartY;

  if (Math.abs(dx) < 10 && Math.abs(dy) < 10) {
    // Tap → iniciar
    if (state.status !== "playing") startGame();
    return;
  }

  let dir;
  if (Math.abs(dx) > Math.abs(dy)) dir = dx > 0 ? "RIGHT" : "LEFT";
  else dir = dy > 0 ? "DOWN" : "UP";

  if (state.status === "playing" && !isOpposite(state.direction, dir)) {
    state.nextDirection = dir;
  }
}, { passive: true });

canvas.addEventListener("click", () => {
  if (state.status !== "playing") startGame();
});

// ── Init ──────────────────────────────────────────────────────────────────────
draw();
updateUI();
