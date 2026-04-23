/**
 * script.js — Lógica principal del juego Snake con pseudoaleatoriedad avanzada
 *
 * ✨ MEJORAS IMPLEMENTADAS:
 * 1. 🍎 Tipos de comida (Normal, Especial, Negativa) — randomLib.nextInt(1, 3)
 * 2. 🎨 Color dinámico de serpiente — randomLib.nextColor() al comer
 * 3. ⚡ Velocidad variable — randomLib.nextInt(-20, 20)
 * 4. 🎯 Power-ups aleatorios — randomLib.probability()
 * 5. 🎵 Sonido dinámico — Web Audio API con randomLib.nextInt()
 */

// ── Constantes ──────────────────────────────────────────────────────────────
const GRID_SIZE  = 20;       // celdas por fila/columna
const CELL_SIZE  = 20;       // px por celda
const CANVAS_SIZE = GRID_SIZE * CELL_SIZE; // 400px
const DEFAULT_BACKGROUND = "linear-gradient(135deg, #0d1f0d 0%, #1a2e1a 100%)";

// Tipos de comida (values de randomLib.nextInt(1, 3))
const FOOD_TYPES = {
  NORMAL: 1,    // +1 longitud/punto, color rojo
  SPECIAL: 2,   // +3 longitud/puntos, color dorado
  NEGATIVE: 3,  // -1 longitud/punto, color gris/oscuro
};

// Tipos de power-ups
const POWERUP_TYPES = {
  DOUBLE_SCORE: "double_score",   // Doble crecimiento durante 5 comidas
  IMMUNITY: "immunity",             // Inmunidad a colisiones durante 3 tics
};

// 🎨 Formas de serpiente con fondo asociado
const SNAKE_SHAPES = [
  {
    name: "SQUARE",
    label: "⬜ Cuadrada",
    bg: "linear-gradient(135deg, #0d1f0d 0%, #1a2e1a 100%)",
  },
  {
    name: "CIRCLE",
    label: "⭕ Redonda",
    bg: "linear-gradient(135deg, #1a0d2e 0%, #2e1a3a 100%)",
  },
  {
    name: "TRIANGLE",
    label: "🔺 Triángulo",
    bg: "linear-gradient(135deg, #2e0d0d 0%, #3a1a1a 100%)",
  },
  {
    name: "THICK_LINE",
    label: "━ Línea Gruesa",
    bg: "linear-gradient(135deg, #0d2e2e 0%, #1a3a3a 100%)",
  },
  {
    name: "DIAMOND",
    label: "💎 Diamante",
    bg: "linear-gradient(135deg, #2e2e0d 0%, #3a3a1a 100%)",
  },
  {
    name: "STAR",
    label: "⭐ Estrella",
    bg: "linear-gradient(135deg, #1a1a2e 0%, #2e2e3a 100%)",
  },
  {
    name: "HEXAGON",
    label: "⬡ Hexágono",
    bg: "linear-gradient(135deg, #0d2e1a 0%, #1a3a2e 100%)",
  },
  {
    name: "OVAL",
    label: "⬭ Óvalo",
    bg: "linear-gradient(135deg, #2e0d1a 0%, #3a1a2e 100%)",
  },
  {
    name: "ROUNDED_SQUARE",
    label: "◯ Super Redondeado",
    bg: "linear-gradient(135deg, #1a1a0d 0%, #2e2e1a 100%)",
  },
  {
    name: "CROSS",
    label: "✚ Cruz",
    bg: "linear-gradient(135deg, #0d1a2e 0%, #1a2e3a 100%)",
  },
  {
    name: "OCTAGON",
    label: "⬢ Octágono",
    bg: "linear-gradient(135deg, #2e1a0d 0%, #3a2e1a 100%)",
  },
];

// ── Estado del juego ─────────────────────────────────────────────────────────
function buildBaseState(overrides = {}) {
  return {
    snake: [],
    snakeColor: "#42a5f5",         // Color RGB actual de la serpiente
    snakeShape: "SQUARE",          // Forma de la serpiente: SQUARE, CIRCLE, TRIANGLE, THICK_LINE
    background: DEFAULT_BACKGROUND,
    food: { x: 0, y: 0, type: FOOD_TYPES.NORMAL },
    powerUps: [],                  // Array de power-ups activos en el mapa
    direction: "RIGHT",
    nextDirection: "RIGHT",
    score: 0,
    highScore: 0,
    status: "idle",                // "idle" | "playing" | "gameover"
    speed: 150,                    // ms por tick
    eatenCount: 0,                 // Contador de comidas comidas (para power-ups)
    musicEnabled: true,            // Control de música
    musicSource: "off",            // "game" | "phone" | "off"
    currentPhoneTrack: null,       // Nombre de la canción del celular activa
    activeEffects: {
      doubleScore: false,
      doubleScoreCounter: 0,
      immunity: false,
      immunityCounter: 0,
    },
    ...overrides,
  };
}

let state = buildBaseState();

function createMultiplayerSession() {
  return {
    enabled: false,
    players: [],
    currentTurnIndex: 0,
    results: [],
    awaitingNextTurn: false,
    finished: false,
    winnerNames: [],
  };
}

let multiplayer = createMultiplayerSession();

let tickTimer = null;
let audioContext = null;         // Para sonidos dinámicos

// ── Elementos del DOM ─────────────────────────────────────────────────────────
const canvas       = document.getElementById("gameCanvas");
const ctx          = canvas.getContext("2d");
const currentScoreEl = document.getElementById("current-score");
const highScoreEl    = document.getElementById("high-score");
const infoBar        = document.getElementById("info-bar");
const bottomBar      = document.getElementById("bottom-bar");
const gameTitleEl    = document.querySelector(".game-title");
const scoreLabelEls  = document.querySelectorAll(".score-label");

canvas.width  = CANVAS_SIZE;
canvas.height = CANVAS_SIZE;

// Polyfill para roundRect (compatible con navegadores antiguos)
if (!ctx.roundRect) {
  ctx.roundRect = function (x, y, w, h, r) {
    if (w < 2 * r) r = w / 2;
    if (h < 2 * r) r = h / 2;
    this.beginPath();
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r);
    this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r);
    this.arcTo(x, y, x + w, y, r);
    this.closePath();
  };
}

// Polyfill para ellipse (si no existe)
if (!ctx.ellipse) {
  ctx.ellipse = function (x, y, radiusX, radiusY, rotation, startAngle, endAngle, counterclockwise) {
    this.save();
    this.translate(x, y);
    this.rotate(rotation);
    this.scale(radiusX, radiusY);
    this.arc(0, 0, 1, startAngle, endAngle, counterclockwise);
    this.restore();
  };
}

// Inicializar Audio Context (necesario para sonidos)
function initAudioContext() {
  if (!audioContext) {
    try {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      console.warn("Web Audio API no disponible");
    }
  }
}

// ── MEJORA 5: Sonido dinámico con Web Audio API ──────────────────────────────
/**
 * Reproduce un sonido con frecuencia aleatoria basada en randomLib
 * @param {number} duration - Duración en segundos
 * @param {boolean} isBonus - Si es true, usa rango de frecuencia mayor
 */
function playDynamicSound(duration = 0.1, isBonus = false) {
  if (!audioContext || audioContext.state === "closed") return;

  try {
    // Generar frecuencia aleatoria usando randomLib (sin Math.random())
    const minFreq = isBonus ? 600 : 200;
    const maxFreq = isBonus ? 1200 : 800;
    const frequency = randomLib.nextInt(minFreq, maxFreq);

    const now = audioContext.currentTime;
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();

    osc.connect(gain);
    gain.connect(audioContext.destination);

    osc.frequency.setValueAtTime(frequency, now);
    osc.type = isBonus ? "sine" : "square";

    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + duration);

    osc.start(now);
    osc.stop(now + duration);
  } catch (e) {
    console.warn("Error reproduciendo sonido:", e);
  }
}

// ── Utilidades de posición ────────────────────────────────────────────────────

/**
 * MEJORA 1: Genera comida con tipo aleatorio usando randomLib.nextInt(1, 3)
 * Tipos: NORMAL (1), SPECIAL (2), NEGATIVE (3)
 */
function generateFood(snake) {
  let pos;
  let intentos = 0;
  do {
    pos = {
      x: randomLib.nextInt(0, GRID_SIZE - 1),
      y: randomLib.nextInt(0, GRID_SIZE - 1),
      type: randomLib.nextInt(1, 3), // Selecciona tipo de comida aleatoriamente
    };
    intentos++;
    if (intentos > GRID_SIZE * GRID_SIZE) break;
  } while (snake.some(s => s.x === pos.x && s.y === pos.y));
  return pos;
}

/**
 * Genera power-ups en posiciones aleatorias
 * Probabilidad controlada por randomLib.probability()
 */
function generatePowerUp(snake) {
  // 15% de probabilidad de generar un power-up
  if (!randomLib.probability(15)) return null;

  let pos;
  let intentos = 0;
  do {
    pos = {
      x: randomLib.nextInt(0, GRID_SIZE - 1),
      y: randomLib.nextInt(0, GRID_SIZE - 1),
      type: randomLib.choice([POWERUP_TYPES.DOUBLE_SCORE, POWERUP_TYPES.IMMUNITY]),
    };
    intentos++;
    if (intentos > 50) return null;
  } while (
    snake.some(s => s.x === pos.x && s.y === pos.y) ||
    (state.food && pos.x === state.food.x && pos.y === state.food.y)
  );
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

function wrapPosition(pos) {
  return {
    x: (pos.x + GRID_SIZE) % GRID_SIZE,
    y: (pos.y + GRID_SIZE) % GRID_SIZE,
  };
}

function isMultiplayerMode() {
  return multiplayer.enabled;
}

function getCurrentPlayerName() {
  return isMultiplayerMode() ? multiplayer.players[multiplayer.currentTurnIndex] || null : null;
}

function getNextPlayerName() {
  return isMultiplayerMode() ? multiplayer.players[multiplayer.currentTurnIndex + 1] || null : null;
}

function getTurnLabel() {
  return isMultiplayerMode() ? `${multiplayer.currentTurnIndex + 1}/${multiplayer.players.length}` : "";
}

function getMultiplayerResultsText() {
  return multiplayer.results
    .filter(Boolean)
    .map((result) => `${result.name}: ${result.score}`)
    .join(" | ");
}

function getMultiplayerWinnerText() {
  if (!isMultiplayerMode() || !multiplayer.finished || multiplayer.winnerNames.length === 0) {
    return "";
  }

  if (multiplayer.winnerNames.length === 1) {
    return `Ganador: ${multiplayer.winnerNames[0]}`;
  }

  return `Empate: ${multiplayer.winnerNames.join(", ")}`;
}

function resetMultiplayerSession() {
  multiplayer = createMultiplayerSession();
}

function maybeConfirmGameReset(message) {
  if (state.status !== "playing") return true;
  return window.confirm(message);
}

function syncScoreWithSnake() {
  state.score = state.snake.length;
  state.highScore = Math.max(state.highScore, state.score);
}

function growSnake(extraSegments) {
  if (extraSegments <= 0 || state.snake.length === 0) return;

  const tail = state.snake[state.snake.length - 1];
  for (let i = 0; i < extraSegments; i++) {
    state.snake.push({ ...tail });
  }
}

function shrinkSnake(segmentsToRemove) {
  const removals = Math.max(0, segmentsToRemove);
  for (let i = 0; i < removals && state.snake.length > 0; i++) {
    state.snake.pop();
  }
}

function setIdleState() {
  const hs = state.highScore;
  const musicSource = state.musicSource;
  const currentPhoneTrack = state.currentPhoneTrack;

  state = buildBaseState({
    highScore: hs,
    musicSource,
    currentPhoneTrack,
  });
}

function finalizeMultiplayerMatch() {
  const validResults = multiplayer.results.filter(Boolean);
  const highestScore = validResults.reduce((maxScore, result) => Math.max(maxScore, result.score), 0);

  multiplayer.finished = true;
  multiplayer.awaitingNextTurn = false;
  multiplayer.winnerNames = validResults
    .filter((result) => result.score === highestScore)
    .map((result) => result.name);
}

function recordMultiplayerTurnResult() {
  if (!isMultiplayerMode()) return;

  multiplayer.results[multiplayer.currentTurnIndex] = {
    name: getCurrentPlayerName(),
    score: state.score,
  };

  if (multiplayer.currentTurnIndex < multiplayer.players.length - 1) {
    multiplayer.awaitingNextTurn = true;
    multiplayer.finished = false;
    multiplayer.winnerNames = [];
  } else {
    finalizeMultiplayerMatch();
  }
}

function endGame() {
  if (state.status === "gameover") return;

  syncScoreWithSnake();
  recordMultiplayerTurnResult();
  state.status = "gameover";
  stopTick();

  if (typeof musicPlayer !== "undefined") {
    musicPlayer.pause();
  }
  if (typeof musicStorage !== "undefined") {
    musicStorage.pause();
  }

  draw();
  updateUI();
}

// ── Gestión de efectos ───────────────────────────────────────────────────────

/**
 * Aplica el efecto de power-up comido
 */
function applyPowerUp(type) {
  switch (type) {
    case POWERUP_TYPES.DOUBLE_SCORE:
      state.activeEffects.doubleScore = true;
      state.activeEffects.doubleScoreCounter = 5; // 5 comidas normales
      playDynamicSound(0.3, true);
      break;
    case POWERUP_TYPES.IMMUNITY:
      state.activeEffects.immunity = true;
      state.activeEffects.immunityCounter = 3; // 3 tics de inmunidad
      playDynamicSound(0.2, true);
      break;
  }
}

/**
 * Actualiza contadores de efectos activos
 */
function updateEffects() {
  if (state.activeEffects.doubleScore) {
    if (state.activeEffects.doubleScoreCounter <= 0) {
      state.activeEffects.doubleScore = false;
    }
  }

  if (state.activeEffects.immunity) {
    state.activeEffects.immunityCounter--;
    if (state.activeEffects.immunityCounter <= 0) {
      state.activeEffects.immunity = false;
    }
  }
}

// ── Lógica de tick ────────────────────────────────────────────────────────────
function tick() {
  if (state.status !== "playing") return;

  const dir     = state.nextDirection;
  const head    = state.snake[0];
  let newHead = nextHead(head, dir);

  if (state.activeEffects.immunity) {
    newHead = wrapPosition(newHead);
  }

  // Colisión: borde o cuerpo (con efecto de inmunidad)
  const outOfBounds = newHead.x < 0 || newHead.x >= GRID_SIZE ||
                      newHead.y < 0 || newHead.y >= GRID_SIZE;
  const selfCollision = state.snake.slice(1).some(s => s.x === newHead.x && s.y === newHead.y);

  if (outOfBounds || selfCollision) {
    endGame();
    return;
  }

  state.snake = [newHead, ...state.snake];

  // Verificar si comió comida
  const ateFood = newHead.x === state.food.x && newHead.y === state.food.y;

  // Verificar si comió power-up
  let atePowerUp = null;
  const powerUpIndex = state.powerUps.findIndex(p => p.x === newHead.x && p.y === newHead.y);
  if (powerUpIndex !== -1) {
    atePowerUp = state.powerUps[powerUpIndex];
    state.powerUps.splice(powerUpIndex, 1);
  }

  // Procesar comida o power-up
  if (ateFood) {
    // La longitud y el puntaje siempre deben coincidir.
    const foodType = state.food.type;
    let lengthDelta = 0;

    switch (foodType) {
      case FOOD_TYPES.NORMAL:
        lengthDelta = 1;
        break;
      case FOOD_TYPES.SPECIAL:
        lengthDelta = 3;
        break;
      case FOOD_TYPES.NEGATIVE:
        lengthDelta = -1;
        break;
    }

    // MEJORA 2: Generar nuevo color para la serpiente
    state.snakeColor = randomLib.nextColor();

    // El 2x ahora duplica el crecimiento real de la serpiente.
    if (state.activeEffects.doubleScore && foodType !== FOOD_TYPES.NEGATIVE) {
      lengthDelta *= 2;
      state.activeEffects.doubleScoreCounter--;
    }

    const extraGrowth = Math.max(0, lengthDelta - 1);
    const extraShrink = Math.max(0, 1 - lengthDelta);

    growSnake(extraGrowth);
    shrinkSnake(extraShrink);
    syncScoreWithSnake();
    state.eatenCount++;

    if (state.score === 0) {
      endGame();
      return;
    }

    // MEJORA 3: Velocidad dinámica - modificar según comidas
    if (state.eatenCount % 3 === 0) {
      // Cada 3 comidas, variar velocidad entre -20 y +20 ms
      const speedVariation = randomLib.nextInt(-20, 20);
      state.speed = Math.max(80, Math.min(200, state.speed + speedVariation));
    }

    // Generar nueva comida y posible power-up
    state.food = generateFood(state.snake);
    const newPowerUp = generatePowerUp(state.snake);
    if (newPowerUp) {
      state.powerUps.push(newPowerUp);
    }

    // Reproducir sonido dinámico (frecuencia según tipo)
    if (foodType === FOOD_TYPES.SPECIAL) {
      playDynamicSound(0.15, true); // Sonido más agudo para comida especial
    } else {
      playDynamicSound(0.1, false);
    }
  } else {
    shrinkSnake(1); // No comió, mantener longitud
    syncScoreWithSnake();
  }

  // Procesar power-up
  if (atePowerUp) {
    applyPowerUp(atePowerUp.type);
  }

  state.direction = dir;
  updateEffects();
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
  const musicSource = state.musicSource; // Preservar selección de usuario
  const currentPhoneTrack = state.currentPhoneTrack;
  const snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
  const startingScore = snake.length;
  
  // Inicializar Audio Context necesario para sonidos
  initAudioContext();

  // 🎨 Re-inicializar semilla: Usar múltiples transformaciones para variedad
  // Estrategia: Combinar timestamp con middleSquares varias veces
  let seed1 = Date.now();
  let seed2 = randomLib.middleSquares(seed1 % 10000, 4);
  let seed3 = randomLib.middleSquares(parseInt(seed2) * 7 + 5, 4);
  const seedValue = (parseInt(seed3) || 1) % 32768 || 1;
  
  randomLib.setSeed(seedValue);
  
  // Mezclar más la secuencia generando valores aleatorios
  randomLib.next();
  randomLib.next();
  randomLib.next();
  randomLib.next();

  // Seleccionar forma usando nextInt (mejor que choice)
  const randomIndex = randomLib.nextInt(0, SNAKE_SHAPES.length - 1);
  const randomShape = SNAKE_SHAPES[randomIndex];
  
  console.log(`🐍 Forma ${randomIndex}: ${randomShape.label}`);

  // 🎵 Iniciar música según la fuente seleccionada
  if (musicSource === "game" && typeof musicPlayer !== "undefined") {
    console.log("🎵 Iniciando música del juego");
    musicPlayer.playRandom();
  } else if (musicSource === "phone" && typeof musicStorage !== "undefined") {
    console.log("📱 Iniciando música del celular");
    if (currentPhoneTrack) {
      musicStorage.play(currentPhoneTrack);
    } else {
      musicStorage.playRandom();
    }
  } else if (musicSource === "off") {
    console.log("🔇 Música desactivada");
  }

  state = {
    ...buildBaseState({
      snake,
      snakeShape: randomShape.name,
      background: randomShape.bg,
      food: generateFood(snake),
      score: startingScore,
      highScore: Math.max(hs, startingScore),
      status: "playing",
      musicSource,
      currentPhoneTrack,
    }),
  };

  draw();
  updateUI();
  scheduleTick();
}

// ── Funciones de dibujo para diferentes formas de serpiente ───────────────────
function drawSnakeSegment(seg, i, isHead) {
  const sx = seg.x * CELL_SIZE;
  const sy = seg.y * CELL_SIZE;

  // Colores para degradado
  const ratio = i / state.snake.length;
  const col = state.snakeColor.replace("#", "");
  const r = parseInt(col.substring(0, 2), 16);
  const g = parseInt(col.substring(2, 4), 16);
  const b = parseInt(col.substring(4, 6), 16);

  if (isHead) {
    const grad = ctx.createLinearGradient(sx, sy, sx + CELL_SIZE, sy + CELL_SIZE);
    grad.addColorStop(0, state.snakeColor);
    grad.addColorStop(1, `${state.snakeColor}dd`);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.3 + ratio * 0.7})`;
  }

  // Dibujar según forma seleccionada
  switch (state.snakeShape) {
    case "SQUARE":
      ctx.beginPath();
      ctx.roundRect(sx + 1, sy + 1, CELL_SIZE - 2, CELL_SIZE - 2, isHead ? 5 : 3);
      ctx.fill();
      break;

    case "CIRCLE":
      ctx.beginPath();
      ctx.arc(sx + CELL_SIZE / 2, sy + CELL_SIZE / 2, CELL_SIZE / 2 - 1, 0, Math.PI * 2);
      ctx.fill();
      break;

    case "TRIANGLE":
      ctx.beginPath();
      ctx.moveTo(sx + CELL_SIZE / 2, sy + 1);
      ctx.lineTo(sx + CELL_SIZE - 1, sy + CELL_SIZE - 1);
      ctx.lineTo(sx + 1, sy + CELL_SIZE - 1);
      ctx.closePath();
      ctx.fill();
      break;

    case "THICK_LINE":
      ctx.beginPath();
      ctx.roundRect(sx + 2, sy + 5, CELL_SIZE - 4, CELL_SIZE - 10, 3);
      ctx.fill();
      break;

    case "DIAMOND":
      ctx.beginPath();
      ctx.moveTo(sx + CELL_SIZE / 2, sy + 1);
      ctx.lineTo(sx + CELL_SIZE - 1, sy + CELL_SIZE / 2);
      ctx.lineTo(sx + CELL_SIZE / 2, sy + CELL_SIZE - 1);
      ctx.lineTo(sx + 1, sy + CELL_SIZE / 2);
      ctx.closePath();
      ctx.fill();
      break;

    case "STAR":
      // Estrella de 5 puntas
      ctx.beginPath();
      for (let p = 0; p < 5; p++) {
        const angle = (p * 4 * Math.PI) / 5 - Math.PI / 2;
        const x = sx + CELL_SIZE / 2 + Math.cos(angle) * 7;
        const y = sy + CELL_SIZE / 2 + Math.sin(angle) * 7;
        if (p === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      break;

    case "HEXAGON":
      // Hexágono
      ctx.beginPath();
      for (let h = 0; h < 6; h++) {
        const angle = (h * Math.PI) / 3;
        const x = sx + CELL_SIZE / 2 + Math.cos(angle) * 8;
        const y = sy + CELL_SIZE / 2 + Math.sin(angle) * 8;
        if (h === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      break;

    case "OVAL":
      // Óvalo/Elipse
      ctx.beginPath();
      ctx.ellipse(sx + CELL_SIZE / 2, sy + CELL_SIZE / 2, CELL_SIZE / 2 - 1, CELL_SIZE / 3 - 1, 0, 0, Math.PI * 2);
      ctx.fill();
      break;

    case "ROUNDED_SQUARE":
      // Cuadrado muy redondeado (casi círculo)
      ctx.beginPath();
      ctx.roundRect(sx + 1, sy + 1, CELL_SIZE - 2, CELL_SIZE - 2, CELL_SIZE / 2);
      ctx.fill();
      break;

    case "CROSS":
      // Cruz/Plus
      ctx.beginPath();
      // Barra horizontal
      ctx.rect(sx + 4, sy + 8, CELL_SIZE - 8, CELL_SIZE - 12);
      ctx.fill();
      ctx.beginPath();
      // Barra vertical
      ctx.rect(sx + 8, sy + 4, CELL_SIZE - 12, CELL_SIZE - 8);
      ctx.fill();
      break;

    case "OCTAGON":
      // Octágono
      ctx.beginPath();
      const octSize = 0.3 * CELL_SIZE;
      const octX = sx + CELL_SIZE / 2;
      const octY = sy + CELL_SIZE / 2;
      for (let o = 0; o < 8; o++) {
        const angle = (o * Math.PI) / 4;
        const x = octX + Math.cos(angle) * octSize;
        const y = octY + Math.sin(angle) * octSize;
        if (o === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      break;
  }

  // Dibujar ojos en la cabeza
  if (isHead) {
    ctx.fillStyle = "white";
    const dir = state.direction;
    let e1, e2;
    const o = 4, eo = 5;

    if      (dir === "RIGHT") { e1 = [sx + CELL_SIZE - o, sy + eo]; e2 = [sx + CELL_SIZE - o, sy + CELL_SIZE - eo]; }
    else if (dir === "LEFT")  { e1 = [sx + o, sy + eo]; e2 = [sx + o, sy + CELL_SIZE - eo]; }
    else if (dir === "UP")    { e1 = [sx + eo, sy + o]; e2 = [sx + CELL_SIZE - eo, sy + o]; }
    else                      { e1 = [sx + eo, sy + CELL_SIZE - o]; e2 = [sx + CELL_SIZE - eo, sy + CELL_SIZE - o]; }

    ctx.beginPath(); ctx.arc(e1[0], e1[1], 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(e2[0], e2[1], 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#111";
    ctx.beginPath(); ctx.arc(e1[0], e1[1], 1.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(e2[0], e2[1], 1.2, 0, Math.PI * 2); ctx.fill();
  }
}

// ── Dibujado ──────────────────────────────────────────────────────────────────
function draw() {
  // Fondo dinámico según la forma
  const bgGrad = ctx.createLinearGradient(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  const bgStyle = state.background;
  
  if (bgStyle.includes("gradient")) {
    // Parsear gradiente simple
    const colors = bgStyle.match(/#[0-9a-f]{6}/gi) || ["#1a3a1a", "#1a3a1a"];
    bgGrad.addColorStop(0, colors[0]);
    bgGrad.addColorStop(1, colors[1] || colors[0]);
    ctx.fillStyle = bgGrad;
  } else {
    ctx.fillStyle = bgStyle;
  }
  ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

  // Cuadrícula
  ctx.strokeStyle = "rgba(255,255,255,0.06)";
  ctx.lineWidth = 0.5;
  for (let i = 0; i <= GRID_SIZE; i++) {
    ctx.beginPath(); ctx.moveTo(i * CELL_SIZE, 0); ctx.lineTo(i * CELL_SIZE, CANVAS_SIZE); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * CELL_SIZE); ctx.lineTo(CANVAS_SIZE, i * CELL_SIZE); ctx.stroke();
  }

  // MEJORA 1: Dibujar comida según su tipo
  const fx = state.food.x * CELL_SIZE;
  const fy = state.food.y * CELL_SIZE;

  switch (state.food.type) {
    case FOOD_TYPES.NORMAL:
      // Manzana roja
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
      break;

    case FOOD_TYPES.SPECIAL:
      // Estrella dorada (comida especial +3 puntos)
      ctx.fillStyle = "#ffd54f";
      ctx.save();
      ctx.translate(fx + CELL_SIZE / 2, fy + CELL_SIZE / 2);
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const angle = (i * 4 * Math.PI) / 5 - Math.PI / 2;
        const x = Math.cos(angle) * 7;
        const y = Math.sin(angle) * 7;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      // Efecto de brillo
      ctx.strokeStyle = "rgba(255, 213, 79, 0.5)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(fx + CELL_SIZE / 2, fy + CELL_SIZE / 2, 8, 0, Math.PI * 2);
      ctx.stroke();
      break;

    case FOOD_TYPES.NEGATIVE:
      // Calavera gris (comida negativa -1 punto)
      ctx.fillStyle = "#757575";
      ctx.beginPath();
      ctx.arc(fx + CELL_SIZE / 2, fy + CELL_SIZE / 2, 6, 0, Math.PI * 2);
      ctx.fill();
      // Ojos
      ctx.fillStyle = "#000";
      ctx.beginPath();
      ctx.arc(fx + CELL_SIZE / 2 - 2, fy + CELL_SIZE / 2 - 1, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(fx + CELL_SIZE / 2 + 2, fy + CELL_SIZE / 2 - 1, 1.5, 0, Math.PI * 2);
      ctx.fill();
      break;
  }

  // MEJORA 4: Dibujar power-ups
  state.powerUps.forEach((pu) => {
    const px = pu.x * CELL_SIZE;
    const py = pu.y * CELL_SIZE;

    if (pu.type === POWERUP_TYPES.DOUBLE_SCORE) {
      // Cuadrado púrpura con "2x"
      ctx.fillStyle = "rgba(156, 39, 176, 0.9)";
      ctx.beginPath();
      ctx.roundRect(px + 2, py + 2, CELL_SIZE - 4, CELL_SIZE - 4, 3);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 10px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("2x", px + CELL_SIZE / 2, py + CELL_SIZE / 2);
    } else if (pu.type === POWERUP_TYPES.IMMUNITY) {
      // Escudo cian con "S"
      ctx.fillStyle = "rgba(0, 188, 212, 0.9)";
      ctx.beginPath();
      ctx.arc(px + CELL_SIZE / 2, py + CELL_SIZE / 2, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#000";
      ctx.font = "bold 10px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("S", px + CELL_SIZE / 2, py + CELL_SIZE / 2);
    }
  });

  // MEJORA 2: Serpiente con color dinámico y forma variable
  state.snake.forEach((seg, i) => {
    drawSnakeSegment(seg, i, i === 0);
  });

  // Efecto visual de inmunidad (parpadeo)
  if (state.activeEffects.immunity) {
    if (Math.floor(Date.now() / 200) % 2 === 0) {
      ctx.strokeStyle = "rgba(0, 188, 212, 0.5)";
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, CANVAS_SIZE - 4, CANVAS_SIZE - 4);
    }
  }

  // Efecto visual de doble puntaje
  if (state.activeEffects.doubleScore) {
    ctx.font = "bold 16px Arial";
    ctx.fillStyle = "rgba(156, 39, 176, 0.3)";
    ctx.textAlign = "right";
    ctx.fillText("2x CRECIMIENTO", CANVAS_SIZE - 5, 20);
  }

  // Overlay de estado (idle / gameover)
  if (state.status === "idle" || state.status === "gameover") {
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    ctx.textAlign = "center";

    let primaryText = "Presiona ESPACIO o toca para iniciar";
    let secondaryText = "Flechas o WASD para mover";

    if (state.status === "gameover") {
      if (isMultiplayerMode() && multiplayer.finished) {
        ctx.fillStyle = "#ffd54f";
        ctx.font = "bold 28px 'Segoe UI', sans-serif";
        ctx.fillText("PARTIDA FINALIZADA", CANVAS_SIZE / 2, CANVAS_SIZE / 2 - 46);
        ctx.fillStyle = "#fff";
        ctx.font = "18px 'Segoe UI', sans-serif";
        ctx.fillText(getMultiplayerWinnerText(), CANVAS_SIZE / 2, CANVAS_SIZE / 2 - 14);
        ctx.font = "13px 'Segoe UI', sans-serif";
        ctx.fillStyle = "rgba(255,255,255,0.8)";
        ctx.fillText(getMultiplayerResultsText(), CANVAS_SIZE / 2, CANVAS_SIZE / 2 + 16);
        primaryText = "Presiona ESPACIO o toca para revancha";
      } else if (isMultiplayerMode() && multiplayer.awaitingNextTurn) {
        ctx.fillStyle = "#64b5f6";
        ctx.font = "bold 28px 'Segoe UI', sans-serif";
        ctx.fillText("TURNO TERMINADO", CANVAS_SIZE / 2, CANVAS_SIZE / 2 - 46);
        ctx.fillStyle = "#fff";
        ctx.font = "18px 'Segoe UI', sans-serif";
        ctx.fillText(`${getCurrentPlayerName()} hizo ${state.score}`, CANVAS_SIZE / 2, CANVAS_SIZE / 2 - 14);
        ctx.font = "14px 'Segoe UI', sans-serif";
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.fillText(`Sigue: ${getNextPlayerName()}`, CANVAS_SIZE / 2, CANVAS_SIZE / 2 + 12);
        primaryText = "Presiona ESPACIO o toca para el siguiente turno";
      } else {
        ctx.fillStyle = "#ef5350";
        ctx.font = "bold 32px 'Segoe UI', sans-serif";
        ctx.fillText("GAME OVER", CANVAS_SIZE / 2, CANVAS_SIZE / 2 - 30);
        ctx.fillStyle = "#fff";
        ctx.font = "18px 'Segoe UI', sans-serif";
        ctx.fillText("Puntaje: " + state.score, CANVAS_SIZE / 2, CANVAS_SIZE / 2 + 5);
      }
    } else {
      if (isMultiplayerMode()) {
        ctx.fillStyle = "#64b5f6";
        ctx.font = "bold 28px 'Segoe UI', sans-serif";
        ctx.fillText("MODO MULTIJUGADOR", CANVAS_SIZE / 2, CANVAS_SIZE / 2 - 42);
        ctx.fillStyle = "#fff";
        ctx.font = "18px 'Segoe UI', sans-serif";
        ctx.fillText(`Turno ${getTurnLabel()}: ${getCurrentPlayerName()}`, CANVAS_SIZE / 2, CANVAS_SIZE / 2 - 8);
      } else {
        ctx.fillStyle = "#81c784";
        ctx.font = "bold 28px 'Segoe UI', sans-serif";
        ctx.fillText("SNAKE", CANVAS_SIZE / 2, CANVAS_SIZE / 2 - 30);
      }
    }
    ctx.fillStyle = "#c8e6c9";
    ctx.font = "16px 'Segoe UI', sans-serif";
    ctx.fillText(primaryText, CANVAS_SIZE / 2, CANVAS_SIZE / 2 + 38);
    ctx.font = "13px 'Segoe UI', sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.fillText(secondaryText, CANVAS_SIZE / 2, CANVAS_SIZE / 2 + 62);
  }
}

// ── Selector de música ────────────────────────────────────────────────────────
function showMusicSelector() {
  // Eliminar selector anterior si existe
  const existingModal = document.getElementById("music-selector-modal");
  if (existingModal) {
    existingModal.remove();
  }

  // Crear modal
  const modal = document.createElement("div");
  modal.id = "music-selector-modal";
  modal.style.cssText = `
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
    border: 3px solid #0f3460;
    border-radius: 12px;
    padding: 20px;
    max-width: 400px;
    max-height: 80vh;
    overflow-y: auto;
    z-index: 10000;
    box-shadow: 0 8px 32px rgba(0,0,0,0.3);
    color: white;
    font-family: 'Segoe UI', sans-serif;
  `;

  const title = document.createElement("h3");
  title.textContent = "🎵 Selecciona Música";
  title.style.cssText = `
    margin: 0 0 15px 0;
    text-align: center;
    color: #64b5f6;
  `;
  modal.appendChild(title);

  // Opción: Música del Juego
  const gameOption = document.createElement("button");
  gameOption.textContent = "🎵 Música del Juego (Sintetizada)";
  gameOption.style.cssText = `
    display: block;
    width: 100%;
    padding: 10px 15px;
    margin-bottom: 10px;
    background: ${state.musicSource === "game" ? "#42a5f5" : "#0f3460"};
    color: white;
    border: 2px solid #64b5f6;
    border-radius: 8px;
    cursor: pointer;
    font-size: 14px;
    transition: all 0.3s ease;
    font-weight: ${state.musicSource === "game" ? "bold" : "normal"};
  `;
  gameOption.addEventListener("mouseover", (e) => {
    e.target.style.background = "#42a5f5";
    e.target.style.transform = "scale(1.02)";
  });
  gameOption.addEventListener("mouseout", (e) => {
    e.target.style.background = state.musicSource === "game" ? "#42a5f5" : "#0f3460";
    e.target.style.transform = "scale(1)";
  });
  gameOption.addEventListener("click", () => {
    stopAllMusic();
    state.musicSource = "game";
    state.currentPhoneTrack = null;
    if (state.status === "playing") {
      if (typeof musicPlayer !== "undefined") {
        musicPlayer.playRandom();
      }
    }
    modal.remove();
    updateUI();
  });
  modal.appendChild(gameOption);

  // Opción: Música del Celular
  const phoneOption = document.createElement("button");
  phoneOption.textContent = "📱 Música del Celular";
  phoneOption.style.cssText = `
    display: block;
    width: 100%;
    padding: 10px 15px;
    margin-bottom: 10px;
    background: ${state.musicSource === "phone" ? "#42a5f5" : "#0f3460"};
    color: white;
    border: 2px solid #64b5f6;
    border-radius: 8px;
    cursor: pointer;
    font-size: 14px;
    transition: all 0.3s ease;
    font-weight: ${state.musicSource === "phone" ? "bold" : "normal"};
  `;
  phoneOption.addEventListener("mouseover", (e) => {
    e.target.style.background = "#42a5f5";
    e.target.style.transform = "scale(1.02)";
  });
  phoneOption.addEventListener("mouseout", (e) => {
    e.target.style.background = state.musicSource === "phone" ? "#42a5f5" : "#0f3460";
    e.target.style.transform = "scale(1)";
  });
  phoneOption.addEventListener("click", showPhoneMusicList);
  modal.appendChild(phoneOption);

  // Opción: Apagar
  const offOption = document.createElement("button");
  offOption.textContent = "🔇 Apagar";
  offOption.style.cssText = `
    display: block;
    width: 100%;
    padding: 10px 15px;
    margin-bottom: 10px;
    background: ${state.musicSource === "off" ? "#e53935" : "#0f3460"};
    color: white;
    border: 2px solid #ef5350;
    border-radius: 8px;
    cursor: pointer;
    font-size: 14px;
    transition: all 0.3s ease;
    font-weight: ${state.musicSource === "off" ? "bold" : "normal"};
  `;
  offOption.addEventListener("mouseover", (e) => {
    e.target.style.background = "#e53935";
    e.target.style.transform = "scale(1.02)";
  });
  offOption.addEventListener("mouseout", (e) => {
    e.target.style.background = state.musicSource === "off" ? "#e53935" : "#0f3460";
    e.target.style.transform = "scale(1)";
  });
  offOption.addEventListener("click", () => {
    stopAllMusic();
    state.musicSource = "off";
    state.currentPhoneTrack = null;
    modal.remove();
    updateUI();
  });
  modal.appendChild(offOption);

  // Botón cerrar
  const closeBtn = document.createElement("button");
  closeBtn.textContent = "✕ Cerrar";
  closeBtn.style.cssText = `
    display: block;
    width: 100%;
    padding: 10px 15px;
    background: #424242;
    color: white;
    border: 2px solid #616161;
    border-radius: 8px;
    cursor: pointer;
    font-size: 12px;
    margin-top: 15px;
  `;
  closeBtn.addEventListener("click", () => {
    modal.remove();
  });
  modal.appendChild(closeBtn);

  document.body.appendChild(modal);
}

// ── Mostrar lista de canciones del celular ────────────────────────────────────
function showPhoneMusicList() {
  if (typeof musicStorage === "undefined") {
    alert("❌ Música del celular no disponible en navegador");
    return;
  }

  const musicList = musicStorage.getList();
  
  if (musicList.length === 0) {
    alert("📭 No hay archivos de música encontrados en el celular");
    return;
  }

  // Eliminar selector anterior
  const oldModal = document.getElementById("music-selector-modal");
  if (oldModal) oldModal.remove();

  // Crear modal de lista de canciones
  const modal = document.createElement("div");
  modal.id = "music-selector-modal";
  modal.style.cssText = `
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
    border: 3px solid #0f3460;
    border-radius: 12px;
    padding: 20px;
    max-width: 450px;
    max-height: 80vh;
    overflow-y: auto;
    z-index: 10000;
    box-shadow: 0 8px 32px rgba(0,0,0,0.3);
    color: white;
    font-family: 'Segoe UI', sans-serif;
  `;

  const title = document.createElement("h3");
  title.textContent = "📱 Canciones del Celular";
  title.style.cssText = `
    margin: 0 0 15px 0;
    text-align: center;
    color: #64b5f6;
  `;
  modal.appendChild(title);

  const info = document.createElement("p");
  info.textContent = `📀 ${musicList.length} canción${musicList.length !== 1 ? "es" : ""}`;
  info.style.cssText = `
    text-align: center;
    color: #90caf9;
    font-size: 12px;
    margin: 0 0 10px 0;
  `;
  modal.appendChild(info);

  // Crear lista de canciones
  const listContainer = document.createElement("div");
  listContainer.style.cssText = `
    max-height: 50vh;
    overflow-y: auto;
    border: 1px solid #0f3460;
    border-radius: 8px;
    padding: 5px;
  `;

  musicList.forEach((track, idx) => {
    const trackBtn = document.createElement("button");
    trackBtn.style.cssText = `
      display: block;
      width: 100%;
      padding: 8px 10px;
      margin: 3px 0;
      background: ${state.currentPhoneTrack === track.name ? "#42a5f5" : "#0f3460"};
      color: white;
      border: 1px solid #64b5f6;
      border-radius: 6px;
      cursor: pointer;
      font-size: 13px;
      text-align: left;
      transition: all 0.2s ease;
      font-weight: ${state.currentPhoneTrack === track.name ? "bold" : "normal"};
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    `;

    // Mostrar solo el nombre del archivo sin la ruta completa
    const displayName = track.name.substring(0, 40);
    trackBtn.textContent = `${idx + 1}. 🎵 ${displayName}`;

    trackBtn.addEventListener("mouseover", (e) => {
      if (state.currentPhoneTrack !== track.name) {
        e.target.style.background = "#1976d2";
      }
    });
    trackBtn.addEventListener("mouseout", (e) => {
      if (state.currentPhoneTrack !== track.name) {
        e.target.style.background = "#0f3460";
      }
    });

    trackBtn.addEventListener("click", () => {
      stopAllMusic();
      state.musicSource = "phone";
      state.currentPhoneTrack = track.name;
      if (state.status === "playing") {
        musicStorage.play(track.name);
      }
      modal.remove();
      updateUI();
    });

    listContainer.appendChild(trackBtn);
  });

  modal.appendChild(listContainer);

  // Botón: Reproducir aleatoria
  const randomBtn = document.createElement("button");
  randomBtn.textContent = "🎲 Reproducir Aleatoria";
  randomBtn.style.cssText = `
    display: block;
    width: 100%;
    padding: 10px 15px;
    margin: 10px 0 5px 0;
    background: #2e7d32;
    color: white;
    border: 2px solid #66bb6a;
    border-radius: 8px;
    cursor: pointer;
    font-size: 13px;
    font-weight: bold;
  `;
  randomBtn.addEventListener("click", () => {
    stopAllMusic();
    state.musicSource = "phone";
    const randomTrack = randomLib.choice(musicList);
    state.currentPhoneTrack = randomTrack.name;
    if (state.status === "playing") {
      musicStorage.play(randomTrack.name);
    }
    modal.remove();
    updateUI();
  });
  modal.appendChild(randomBtn);

  // Botón volver
  const backBtn = document.createElement("button");
  backBtn.textContent = "← Volver";
  backBtn.style.cssText = `
    display: block;
    width: 100%;
    padding: 10px 15px;
    background: #424242;
    color: white;
    border: 2px solid #616161;
    border-radius: 8px;
    cursor: pointer;
    font-size: 12px;
  `;
  backBtn.addEventListener("click", showMusicSelector);
  modal.appendChild(backBtn);

  document.body.appendChild(modal);
}

// ── Función auxiliar: Detener toda la música ──────────────────────────────────
function stopAllMusic() {
  if (typeof musicPlayer !== "undefined") {
    musicPlayer.pause();
  }
  if (typeof musicStorage !== "undefined") {
    musicStorage.pause();
  }
}

function startMultiplayerMatch(players) {
  multiplayer = {
    enabled: true,
    players,
    currentTurnIndex: 0,
    results: [],
    awaitingNextTurn: false,
    finished: false,
    winnerNames: [],
  };

  startGame();
}

function startNextMultiplayerTurn() {
  if (!isMultiplayerMode() || !multiplayer.awaitingNextTurn) return;

  multiplayer.currentTurnIndex++;
  multiplayer.awaitingNextTurn = false;
  multiplayer.finished = false;
  multiplayer.winnerNames = [];
  startGame();
}

function restartMultiplayerMatch() {
  if (!isMultiplayerMode()) return;

  multiplayer.currentTurnIndex = 0;
  multiplayer.results = [];
  multiplayer.awaitingNextTurn = false;
  multiplayer.finished = false;
  multiplayer.winnerNames = [];
  startGame();
}

function switchToNormalMode() {
  stopTick();
  stopAllMusic();
  resetMultiplayerSession();
  setIdleState();
  draw();
  updateUI();
}

function handlePrimaryAction() {
  if (isMultiplayerMode()) {
    if (state.status === "playing") {
      startGame();
      return;
    }
    if (multiplayer.awaitingNextTurn) {
      startNextMultiplayerTurn();
      return;
    }
    if (multiplayer.finished) {
      restartMultiplayerMatch();
      return;
    }
  }

  startGame();
}

function showMultiplayerSetup() {
  if (!maybeConfirmGameReset("Se reiniciará la partida actual para configurar el modo multijugador. ¿Deseas continuar?")) {
    return;
  }

  const existingModal = document.getElementById("multiplayer-modal");
  if (existingModal) {
    existingModal.remove();
  }

  const previousPlayers = isMultiplayerMode() && multiplayer.players.length > 0
    ? multiplayer.players
    : ["Jugador 1", "Jugador 2"];
  let selectedCount = Math.min(3, Math.max(2, previousPlayers.length));

  const modal = document.createElement("div");
  modal.id = "multiplayer-modal";
  modal.style.cssText = `
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background: linear-gradient(135deg, #102321 0%, #173532 100%);
    border: 3px solid #2a7d74;
    border-radius: 12px;
    padding: 20px;
    width: min(92vw, 420px);
    z-index: 10000;
    box-shadow: 0 8px 32px rgba(0,0,0,0.35);
    color: white;
    font-family: 'Segoe UI', sans-serif;
  `;

  const title = document.createElement("h3");
  title.textContent = "Modo multijugador";
  title.style.cssText = `
    margin: 0 0 10px 0;
    text-align: center;
    color: #7ce0d5;
  `;
  modal.appendChild(title);

  const subtitle = document.createElement("p");
  subtitle.textContent = "Configura 2 o 3 jugadores para jugar por turnos.";
  subtitle.style.cssText = `
    margin: 0 0 16px 0;
    text-align: center;
    color: rgba(255,255,255,0.72);
    font-size: 13px;
  `;
  modal.appendChild(subtitle);

  const countRow = document.createElement("div");
  countRow.style.cssText = `
    display: flex;
    gap: 10px;
    margin-bottom: 16px;
  `;

  const playerInputs = [];

  function updateCountButtons() {
    twoPlayersBtn.style.background = selectedCount === 2 ? "#2a7d74" : "rgba(255,255,255,0.06)";
    threePlayersBtn.style.background = selectedCount === 3 ? "#2a7d74" : "rgba(255,255,255,0.06)";
    twoPlayersBtn.style.borderColor = selectedCount === 2 ? "#7ce0d5" : "rgba(255,255,255,0.12)";
    threePlayersBtn.style.borderColor = selectedCount === 3 ? "#7ce0d5" : "rgba(255,255,255,0.12)";

    playerInputs.forEach((input, index) => {
      const enabled = index < selectedCount;
      input.disabled = !enabled;
      input.style.opacity = enabled ? "1" : "0.45";
    });
  }

  function createCountButton(label, count) {
    const button = document.createElement("button");
    button.textContent = label;
    button.className = "btn";
    button.style.cssText = `
      flex: 1;
      padding: 8px 12px;
      color: white;
      border-color: rgba(255,255,255,0.12);
      background: rgba(255,255,255,0.06);
    `;
    button.addEventListener("click", () => {
      selectedCount = count;
      updateCountButtons();
    });
    return button;
  }

  const twoPlayersBtn = createCountButton("2 jugadores", 2);
  const threePlayersBtn = createCountButton("3 jugadores", 3);
  countRow.appendChild(twoPlayersBtn);
  countRow.appendChild(threePlayersBtn);
  modal.appendChild(countRow);

  const form = document.createElement("div");
  form.style.cssText = `
    display: flex;
    flex-direction: column;
    gap: 10px;
  `;

  for (let i = 0; i < 3; i++) {
    const input = document.createElement("input");
    input.type = "text";
    input.maxLength = 18;
    input.value = previousPlayers[i] || "";
    input.placeholder = `Nombre del jugador ${i + 1}`;
    input.style.cssText = `
      width: 100%;
      padding: 10px 12px;
      border-radius: 8px;
      border: 1px solid rgba(124, 224, 213, 0.35);
      background: rgba(255,255,255,0.08);
      color: white;
      outline: none;
    `;
    form.appendChild(input);
    playerInputs.push(input);
  }

  modal.appendChild(form);

  const actionRow = document.createElement("div");
  actionRow.style.cssText = `
    display: flex;
    gap: 10px;
    margin-top: 18px;
  `;

  const startBtn = document.createElement("button");
  startBtn.textContent = "Iniciar multijugador";
  startBtn.className = "btn";
  startBtn.style.cssText = `
    flex: 1;
    padding: 10px 14px;
    background: rgba(42, 125, 116, 0.35);
    color: white;
    border-color: rgba(124, 224, 213, 0.55);
  `;
  startBtn.addEventListener("click", () => {
    const players = playerInputs
      .slice(0, selectedCount)
      .map((input, index) => input.value.trim() || `Jugador ${index + 1}`);

    stopTick();
    stopAllMusic();
    modal.remove();
    startMultiplayerMatch(players);
  });

  const cancelBtn = document.createElement("button");
  cancelBtn.textContent = "Cancelar";
  cancelBtn.className = "btn";
  cancelBtn.style.cssText = `
    padding: 10px 14px;
    background: rgba(255,255,255,0.08);
    color: white;
    border-color: rgba(255,255,255,0.15);
  `;
  cancelBtn.addEventListener("click", () => {
    modal.remove();
  });

  actionRow.appendChild(startBtn);
  actionRow.appendChild(cancelBtn);
  modal.appendChild(actionRow);

  updateCountButtons();
  document.body.appendChild(modal);
}

// ── UI: puntajes y botones ────────────────────────────────────────────────────
function updateUI() {
  currentScoreEl.textContent = state.score;
  highScoreEl.textContent    = state.highScore;
  gameTitleEl.textContent    = isMultiplayerMode() ? `MULTI ${getTurnLabel()}` : "SNAKE";
  scoreLabelEls[0].textContent = "Longitud";
  scoreLabelEls[1].textContent = "Mejor";

  bottomBar.innerHTML = "";
  
  // Botón principal (Iniciar/Reiniciar)
  const btn = document.createElement("button");
  btn.className = "btn";
  if (isMultiplayerMode()) {
    if (state.status === "playing") {
      btn.textContent = "Reiniciar turno";
      btn.classList.add("btn-restart");
    } else if (multiplayer.awaitingNextTurn) {
      btn.textContent = `Turno de ${getNextPlayerName()}`;
      btn.classList.add("btn-start");
    } else if (multiplayer.finished) {
      btn.textContent = "Revancha";
      btn.classList.add("btn-start");
    } else {
      btn.textContent = `Iniciar turno`;
      btn.classList.add("btn-start");
    }
  } else if (state.status === "playing") {
    btn.textContent = "Reiniciar";
    btn.classList.add("btn-restart");
  } else {
    btn.textContent = state.status === "gameover" ? "Jugar de nuevo" : "Iniciar juego";
    btn.classList.add("btn-start");
  }
  btn.addEventListener("click", handlePrimaryAction);
  bottomBar.appendChild(btn);

  const multiBtn = document.createElement("button");
  multiBtn.className = "btn btn-mode";
  if (isMultiplayerMode()) {
    multiBtn.textContent = "Configurar multi";
    multiBtn.classList.add("btn-mode-active");
    multiBtn.addEventListener("click", showMultiplayerSetup);
  } else {
    multiBtn.textContent = "Multijugador";
    multiBtn.addEventListener("click", showMultiplayerSetup);
  }
  bottomBar.appendChild(multiBtn);

  if (isMultiplayerMode()) {
    const normalBtn = document.createElement("button");
    normalBtn.className = "btn btn-normal-mode";
    normalBtn.textContent = "Modo normal";
    normalBtn.addEventListener("click", () => {
      if (!maybeConfirmGameReset("Se cerrará la sesión multijugador actual y volverás al modo normal. ¿Deseas continuar?")) {
        return;
      }
      switchToNormalMode();
    });
    bottomBar.appendChild(normalBtn);
  }

  // 🎵 Selector de música mejorado
  const musicBtn = document.createElement("button");
  musicBtn.className = "btn btn-music";
  
  // Mostrar estado actual
  if (state.musicSource === "game") {
    musicBtn.textContent = "🎵 Juego";
    musicBtn.classList.add("music-on");
  } else if (state.musicSource === "phone") {
    musicBtn.textContent = "📱 Celular";
    musicBtn.classList.add("music-on");
  } else {
    musicBtn.textContent = "🔇 Apagar";
    musicBtn.classList.remove("music-on");
    musicBtn.classList.add("music-off");
  }
  
  musicBtn.addEventListener("click", () => {
    showMusicSelector();
  });
  bottomBar.appendChild(musicBtn);

  if (state.status === "playing") {
    // Encontrar el label de la forma actual
    const shapeLabel = SNAKE_SHAPES.find(s => s.name === state.snakeShape)?.label || "Forma";
    let infoText = `${shapeLabel}  |  Longitud: ${state.snake.length}  |  Velocidad: ${Math.round((150 - state.speed) / 70 * 100)}%`;

    if (isMultiplayerMode()) {
      infoText = `Jugador: ${getCurrentPlayerName()}  |  Turno ${getTurnLabel()}  |  ${infoText}`;
    }
    
    // Añadir info de efectos activos
    if (state.activeEffects.doubleScore) {
      infoText += ` | 2x CRECIMIENTO (${state.activeEffects.doubleScoreCounter})`;
    }
    if (state.activeEffects.immunity) {
      infoText += ` | 🛡️ INMUNE`;
    }

    infoBar.textContent = infoText;
  } else if (isMultiplayerMode()) {
    if (multiplayer.finished) {
      infoBar.textContent = `${getMultiplayerWinnerText()}  |  ${getMultiplayerResultsText()}`;
    } else if (multiplayer.awaitingNextTurn) {
      infoBar.textContent = `Turno ${getTurnLabel()} terminado  |  Sigue: ${getNextPlayerName()}`;
    } else {
      infoBar.textContent = `Modo multijugador  |  Turno ${getTurnLabel()}  |  Jugador: ${getCurrentPlayerName()}`;
    }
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

function isEditableTarget(target) {
  if (!target) return false;

  const tagName = target.tagName;
  return tagName === "INPUT" ||
    tagName === "TEXTAREA" ||
    tagName === "SELECT" ||
    target.isContentEditable;
}

document.addEventListener("keydown", (e) => {
  if (isEditableTarget(e.target)) {
    return;
  }

  const dir = dirMap[e.key];
  if (dir) {
    e.preventDefault();
    if (state.status === "playing" && !isOpposite(state.direction, dir)) {
      state.nextDirection = dir;
    }
  }
  if (e.key === " " || e.key === "Enter") {
    e.preventDefault();
    if (state.status !== "playing") handlePrimaryAction();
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
    if (state.status !== "playing") handlePrimaryAction();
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
  if (state.status !== "playing") handlePrimaryAction();
});

// ── Init ──────────────────────────────────────────────────────────────────────
draw();
updateUI();

