import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const source = path.join(root, "snake-app", "www");
const output = path.join(root, "dist", "snake-demo");

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp(source, output, { recursive: true });

const randomPath = path.join(output, "randomLib.js");
let randomLib = await readFile(randomPath, "utf8");
randomLib = randomLib.replace(
  "const randomLib = (function () {",
  "const randomLib = (function () {\n  const a = 1103515245;\n  const c = 12345;\n  const m = 32768;",
);
randomLib = randomLib.replace("const seed = (seed % (m - 1)) + 1;", "seed = (seed % (m - 1)) + 1;");
randomLib = randomLib.replace(
  "      seed = this.middleSquares(workingSeed, 4);\n    seed = this.middleSquares(workingSeed, 4);",
  "      workingSeed = this.middleSquares(workingSeed, 4);\n    workingSeed = this.middleSquares(workingSeed, 4);\n    seed = workingSeed;",
);
randomLib = randomLib.replace(
  "  return {\n    /**\n     *Middle Squares + LCG",
  "  return {\n    setSeed: function (value) {\n      seed = Math.abs(Number(value)) % m || 1;\n    },\n    middleSquares: function (value, digits = 4) {\n      const squared = String(Math.abs(Number(value)) ** 2).padStart(digits * 2, \"0\");\n      const start = Math.floor((squared.length - digits) / 2);\n      return Number(squared.slice(start, start + digits)) || 1;\n    },\n    /**\n     *Middle Squares + LCG",
);
randomLib = randomLib.replace(
  "    seed = this.middleSquares(workingSeed, 4);\n    seed = this.middleSquares(workingSeed, 4);",
  "    workingSeed = this.middleSquares(workingSeed, 4);\n    workingSeed = this.middleSquares(workingSeed, 4);\n    seed = workingSeed;",
);
await writeFile(randomPath, randomLib);

for (const file of ["script.js", "musicStorage.js"]) {
  const filePath = path.join(output, file);
  let sourceText = await readFile(filePath, "utf8");
  sourceText = sourceText.replace(/\s*\/\/ #region agent log[\s\S]*?\/\/ #endregion/g, "");
  sourceText = sourceText.replace(/\s*fetch\('http:\/\/127\.0\.0\.1:7392\/ingest\/[\s\S]*?\.catch\(\(\)\s*=>\s*\{\}\);/g, "");
  await writeFile(filePath, sourceText);
}

const indexPath = path.join(output, "index.html");
let html = await readFile(indexPath, "utf8");
html = html.replace(/\s*<meta http-equiv="Content-Security-Policy"[\s\S]*?\/>/i, "");
html = html.replace('<script src="cordova.js"></script>', "<!-- Cordova se activa solo dentro del APK Android. -->");
html = html.replace(/\s*<script src="mediaStoreMusic\.js"><\/script>/, "");
html = html.replace(/\s*<script src="musicStorage\.js"><\/script>/, "");
html = html.replace(/\s*<script src="musicUI\.js"><\/script>/, "");
html = html.replace(/\s*<script src="musicPlayer\.js"><\/script>/, "");
html = html.replace(/\s*<script src="musicUI\.js"><\/script>/, "");
html = html.replace(/\s*<script src="renderer\.js"><\/script>/, "");
html = html.replace(/\s*<script src="uiUpdater\.js"><\/script>/, "");
html = html.replace("<title>Snake Game</title>", "<title>Snake Game | Aleatoriedad y simulación</title>");
html = html.replace(
  "<body>",
  `<body>
  <main class="demo-intro" aria-labelledby="demo-title">
    <p class="demo-kicker">Modelación y simulación de software</p>
    <h1 id="demo-title">Un Snake para experimentar con aleatoriedad</h1>
    <p>Explora cómo una secuencia pseudoaleatoria modifica la comida, los eventos y la dificultad de un juego conocido.</p>
    <div class="demo-algorithms">
      <article><strong>01 · Semilla</strong><span>Medios cuadrados transforma la semilla inicial.</span></article>
      <article><strong>02 · Secuencia</strong><span>El generador LCG produce valores pseudoaleatorios reproducibles.</span></article>
      <article><strong>03 · Simulación</strong><span>Los valores determinan posiciones, tipos de comida y power-ups con distintas probabilidades.</span></article>
    </div>
    <p class="demo-note">La versión actual explora aleatoriedad y probabilidad; no incluye un algoritmo de predicción de movimientos.</p>
  </main>`,
);
html = html.replace(
  '<link rel="stylesheet" href="styles.css" />',
  '<link rel="stylesheet" href="styles.css" />\n  <link rel="stylesheet" href="demo.css" />',
);
await writeFile(indexPath, html);

const scriptPath = path.join(output, "script.js");
let gameScript = await readFile(scriptPath, "utf8");
gameScript = gameScript.replace(/\s*if \(musicSource === "game"[\s\S]*?\n  }\n  \/\/ Si el usuario eligió apagar, respetamos\.[\s\S]*?\n  }\n/, "\n  // La demo web mantiene el juego independiente de música y permisos Android.\n");
gameScript = gameScript.replace(
  /  \/\/ Iniciar música al reiniciar juego \(por defecto on\)[\s\S]*?\n  }\n  \n  \/\/ Asegurar que el ciclo del juego se inicie correctamente después de la música/,
  "  // La demo web mantiene el juego independiente de música y permisos Android.\n\n  // Asegurar que el ciclo del juego se inicie correctamente después de la música",
);
gameScript = gameScript.replace(
  /function isMusicModalOpen\(\) \{[\s\S]*?\n\}/,
  "function isMusicModalOpen() { return false; }",
);
gameScript = gameScript.replace(
  /  stopAllMusic: function\(\) \{[\s\S]*?\n  \},/,
  "  stopAllMusic: function() {},",
);
gameScript = gameScript.replace(/MusicUI\./g, "DemoMusicUI.");
gameScript = gameScript.replace(/Renderer\./g, "DemoRenderer.");
gameScript = gameScript.replace(
  /  if \(typeof musicPlayer !== "undefined"\) \{[\s\S]*?\n  \}\n  if \(typeof musicStorage !== "undefined"\) \{[\s\S]*?\n  \}/,
  "  // La demo web no integra música del dispositivo.",
);
gameScript = gameScript.replace(
  /function drawSnakeSegment\([\s\S]*?\n\}/,
  `function drawSnakeSegment(segment, index, isHead) {
  const x = segment.x * CELL_SIZE;
  const y = segment.y * CELL_SIZE;
  const shade = Math.max(0.35, 1 - index / Math.max(1, state.snake.length));
  ctx.globalAlpha = shade;
  ctx.fillStyle = state.snakeColor;
  ctx.beginPath();
  ctx.roundRect(x + 1, y + 1, CELL_SIZE - 2, CELL_SIZE - 2, isHead ? 5 : 3);
  ctx.fill();
  ctx.globalAlpha = 1;
}`,
);
gameScript = gameScript.replace(
  /function draw\(\) \{[\s\S]*?\n\}/,
  `function draw() {
  ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  ctx.fillStyle = state.background || "#102017";
  ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  ctx.strokeStyle = "rgba(255,255,255,0.07)";
  for (let i = 0; i <= GRID_SIZE; i++) {
    ctx.beginPath(); ctx.moveTo(i * CELL_SIZE, 0); ctx.lineTo(i * CELL_SIZE, CANVAS_SIZE); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * CELL_SIZE); ctx.lineTo(CANVAS_SIZE, i * CELL_SIZE); ctx.stroke();
  }
  for (const food of state.foods || []) {
    ctx.fillStyle = food.type === FOOD_TYPES.SPECIAL ? "#ffd54f" : food.type === FOOD_TYPES.NEGATIVE ? "#757575" : "#e53935";
    ctx.beginPath(); ctx.arc(food.x * CELL_SIZE + CELL_SIZE / 2, food.y * CELL_SIZE + CELL_SIZE / 2, 7, 0, Math.PI * 2); ctx.fill();
  }
  for (const power of state.powerUps || []) {
    ctx.fillStyle = "#ab47bc"; ctx.fillRect(power.x * CELL_SIZE + 3, power.y * CELL_SIZE + 3, CELL_SIZE - 6, CELL_SIZE - 6);
  }
  (state.snake || []).forEach((segment, index) => drawSnakeSegment(segment, index, index === 0));
  if (state.status === "idle" || state.status === "gameover") {
    ctx.fillStyle = "rgba(0,0,0,.62)"; ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    ctx.fillStyle = "#a5d6a7"; ctx.textAlign = "center"; ctx.font = "bold 28px system-ui";
    ctx.fillText(state.status === "gameover" ? "GAME OVER" : "🐍 SNAKE", CANVAS_SIZE / 2, CANVAS_SIZE / 2 - 18);
    ctx.fillStyle = "#fff"; ctx.font = "15px system-ui";
    ctx.fillText(state.status === "gameover" ? "Toca o presiona ESPACIO para reiniciar" : "Toca o presiona ESPACIO para iniciar", CANVAS_SIZE / 2, CANVAS_SIZE / 2 + 20);
    ctx.fillText("Flechas o WASD para mover", CANVAS_SIZE / 2, CANVAS_SIZE / 2 + 48);
  }
}`,
);
gameScript = gameScript.replace(
  /document\.addEventListener\("DOMContentLoaded", \(\) => \{[\s\S]*?\n\}\);\s*$/,
  "",
);
gameScript = gameScript.replace(
  /function updateUI\(\) \{[\s\S]*?\n\}/,
  `function updateUI() {
  currentScoreEl.textContent = state.score;
  highScoreEl.textContent = state.highScore;
  bottomBar.innerHTML = "";
  const button = document.createElement("button");
  button.className = "btn " + (state.status === "playing" ? "btn-restart" : "btn-start");
  button.textContent = state.status === "playing" ? "Reiniciar" : state.status === "gameover" ? "Jugar de nuevo" : "Iniciar juego";
  button.addEventListener("click", startGame);
  bottomBar.appendChild(button);
  infoBar.textContent = state.status === "playing" ? "Longitud: " + state.snake.length + " · Velocidad: " + Math.round((150 - state.speed) / 70 * 100) + "%" : "";
}`,
);
gameScript = gameScript.replace(/document\.addEventListener\("DOMContentLoaded", \(\) => \{\s*updateCanvasViewportSize\(\);\s*draw\(\);\s*updateUI\(\);\s*\}\);\s*$/, "");
gameScript += `\nwindow.addEventListener("resize", updateCanvasViewportSize);\nupdateCanvasViewportSize();\ndraw();\nupdateUI();\n`;
gameScript = gameScript.replace(
  /function closeMusicModal\(\) \{[\s\S]*?\n\}/,
  "function closeMusicModal() {}",
);
gameScript = gameScript.replace(
  /function createMusicModal\([\s\S]*?\n\}/,
  "function createMusicModal() { return null; }",
);
gameScript = gameScript.replace(
  /function showPhoneMusicList\(\) \{[\s\S]*?\n\}/,
  "function showPhoneMusicList() {}",
);
gameScript = gameScript.replace(
  /function showMusicSelector\(\) \{[\s\S]*?\n\}/,
  `function showMusicSelector() {
  const choice = window.confirm("¿Quieres apagar la música? Aceptar: apagar · Cancelar: conservar música del juego.");
  state.musicSource = choice ? "off" : "game";
  state.userMusicChoice = true;
  updateUI();
}`,
);
gameScript = gameScript.replace(
  /function stopAllMusic\(\) \{[\s\S]*?\n\}/,
  "function stopAllMusic() {}",
);
await writeFile(scriptPath, gameScript);

const initPath = path.join(output, "script.js");
gameScript = await readFile(initPath, "utf8");
gameScript = gameScript.replace(
  /function isMusicModalOpen\(\) \{[\s\S]*?\n\}/,
  "function isMusicModalOpen() { return false; }",
);
gameScript = gameScript.replace(
  /function closeMusicModal\(\) \{[\s\S]*?\n\}/,
  "function closeMusicModal() {}",
);
gameScript = gameScript.replace(
  /function createMusicModal\([\s\S]*?\n\}/,
  "function createMusicModal() { return null; }",
);
gameScript = gameScript.replace(
  /function showPhoneMusicList\(\) \{[\s\S]*?\n\}/,
  "function showPhoneMusicList() {}",
);
gameScript = gameScript.replace(
  /function showMusicSelector\(\) \{[\s\S]*?\n\}/,
  `function showMusicSelector() {
  const choice = window.confirm("¿Quieres apagar la música? Aceptar: apagar · Cancelar: conservar música del juego.");
  state.musicSource = choice ? "off" : "game";
  state.userMusicChoice = true;
  updateUI();
}`,
);
gameScript = gameScript.replace(
  /function stopAllMusic\(\) \{[\s\S]*?\n\}/,
  "function stopAllMusic() {}",
);
await writeFile(initPath, gameScript);

for (const file of ["musicStorage.js", "musicUI.js", "mediaStoreMusic.js", "musicPlayer.js"]) {
  await rm(path.join(output, file), { force: true });
}

await writeFile(path.join(output, "randomLib.js"), `// Generador pseudoaleatorio LCG usado en esta demo educativa.
const randomLib = (() => {
  const a = 1103515245, c = 12345, m = 32768;
  let seed = Date.now() % m || 1;
  return {
    setSeed(value) { seed = Math.abs(Number(value)) % m || 1; },
    next() { seed = (a * seed + c) % m; return seed / m; },
    nextInt(min, max) { return Math.floor(this.next() * (max - min + 1)) + min; },
    probability(percent) { return this.next() < percent / 100; },
  };
})();
`);

await writeFile(path.join(output, "script.js"), `(() => {
  const SIZE = 20, CELL = 20, canvas = document.querySelector("#gameCanvas"), ctx = canvas.getContext("2d");
  const scoreEl = document.querySelector("#current-score"), bestEl = document.querySelector("#high-score");
  const bottom = document.querySelector("#bottom-bar"), info = document.querySelector("#info-bar");
  canvas.width = canvas.height = SIZE * CELL;
  let snake, direction, nextDirection, food, powerUp, score, best = Number(localStorage.getItem("snake-best") || 0), active = false, timer;
  bestEl.textContent = best;
  const cellKey = p => p.x + "," + p.y;
  function freeCell() {
    let p; do { p = { x: randomLib.nextInt(0, SIZE - 1), y: randomLib.nextInt(0, SIZE - 1) }; }
    while (snake.some(s => s.x === p.x && s.y === p.y));
    return p;
  }
  function newFood() {
    const p = freeCell();
    p.type = randomLib.probability(12) ? "special" : randomLib.probability(8) ? "negative" : "normal";
    return p;
  }
  function draw() {
    ctx.fillStyle = "#102017"; ctx.fillRect(0, 0, 400, 400);
    ctx.strokeStyle = "rgba(255,255,255,.07)";
    for (let i = 0; i <= SIZE; i++) { ctx.beginPath(); ctx.moveTo(i * CELL, 0); ctx.lineTo(i * CELL, 400); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i * CELL); ctx.lineTo(400, i * CELL); ctx.stroke(); }
    if (food) { ctx.fillStyle = food.type === "special" ? "#ffd54f" : food.type === "negative" ? "#9e9e9e" : "#ef5350"; ctx.beginPath(); ctx.arc(food.x * CELL + 10, food.y * CELL + 10, 7, 0, Math.PI * 2); ctx.fill(); }
    if (powerUp) { ctx.fillStyle = "#ab47bc"; ctx.fillRect(powerUp.x * CELL + 3, powerUp.y * CELL + 3, 14, 14); ctx.fillStyle = "white"; ctx.font = "bold 11px system-ui"; ctx.fillText("2x", powerUp.x * CELL + 3, powerUp.y * CELL + 14); }
    snake?.forEach((p, i) => { ctx.fillStyle = i === 0 ? "#a5d6a7" : "#4caf50"; ctx.beginPath(); ctx.roundRect(p.x * CELL + 1, p.y * CELL + 1, 18, 18, i === 0 ? 5 : 3); ctx.fill(); });
    if (!active) { ctx.fillStyle = "rgba(0,0,0,.65)"; ctx.fillRect(0, 0, 400, 400); ctx.textAlign = "center"; ctx.fillStyle = "#a5d6a7"; ctx.font = "bold 28px system-ui"; ctx.fillText("🐍 SNAKE", 200, 180); ctx.fillStyle = "white"; ctx.font = "15px system-ui"; ctx.fillText("Toca o presiona espacio para iniciar", 200, 215); ctx.fillText("Flechas o WASD para mover", 200, 245); }
  }
  function ui() { scoreEl.textContent = score || 0; bestEl.textContent = best; bottom.innerHTML = ""; const b = document.createElement("button"); b.className = "btn btn-start"; b.textContent = active ? "Reiniciar" : "Iniciar juego"; b.onclick = start; bottom.appendChild(b); info.textContent = active ? "Comida dorada: +3 · Gris: −1 · Power-up: puntos dobles" : "LCG · probabilidades · simulación"; }
  function end() { active = false; clearInterval(timer); draw(); ui(); }
  function tick() {
    direction = nextDirection; const h = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
    if (h.x < 0 || h.y < 0 || h.x >= SIZE || h.y >= SIZE || snake.some((p, i) => i > 0 && p.x === h.x && p.y === h.y)) return end();
    snake.unshift(h); let ate = h.x === food.x && h.y === food.y;
    if (ate) { score += food.type === "special" ? 3 : food.type === "negative" ? -1 : 1; score = Math.max(0, score); food = newFood(); if (!powerUp && randomLib.probability(15)) powerUp = freeCell(); }
    if (powerUp && h.x === powerUp.x && h.y === powerUp.y) { score += 5; powerUp = null; }
    if (!ate) snake.pop(); best = Math.max(best, score); localStorage.setItem("snake-best", best); draw(); ui();
  }
  function start() { clearInterval(timer); randomLib.setSeed(Date.now()); snake = [{x: 10, y: 10}, {x: 9, y: 10}, {x: 8, y: 10}]; direction = nextDirection = {x: 1, y: 0}; score = 0; powerUp = null; food = newFood(); active = true; draw(); ui(); timer = setInterval(tick, 145); }
  const dirs = {ArrowUp:{x:0,y:-1},w:{x:0,y:-1},ArrowDown:{x:0,y:1},s:{x:0,y:1},ArrowLeft:{x:-1,y:0},a:{x:-1,y:0},ArrowRight:{x:1,y:0},d:{x:1,y:0}};
  document.addEventListener("keydown", e => { const d = dirs[e.key]; if (d && active && d.x !== -direction.x && d.y !== -direction.y) { e.preventDefault(); nextDirection = d; } if ((e.key === " " || e.key === "Enter") && !active) start(); });
  let touch; canvas.addEventListener("touchstart", e => { touch = [e.touches[0].clientX, e.touches[0].clientY]; }, {passive:true});
  canvas.addEventListener("touchend", e => { if (!active) return start(); const dx = e.changedTouches[0].clientX - touch[0], dy = e.changedTouches[0].clientY - touch[1]; const d = Math.abs(dx) > Math.abs(dy) ? {x:Math.sign(dx),y:0} : {x:0,y:Math.sign(dy)}; if (d.x !== -direction.x && d.y !== -direction.y) nextDirection = d; }, {passive:true});
  canvas.addEventListener("click", () => { if (!active) start(); });
  draw(); ui();
})();
`);

const rendererPath = path.join(output, "renderer.js");
let renderer = await readFile(rendererPath, "utf8");
renderer = renderer.replace(
  /    if \(onShowMusicSelector\) \{[\s\S]*?\n    \}/,
  "    // La demo web no ofrece selección de música del dispositivo.",
);
await writeFile(rendererPath, renderer);

await writeFile(
  path.join(output, "demo.css"),
  `body { justify-content: flex-start; padding: 42px 18px 30px; background: radial-gradient(ellipse at 50% 0%, #254c35 0, #101d17 48%, #0b120e 100%); }\n.demo-intro { width: min(760px, 96vw); margin: 0 auto 28px; text-align: center; }\n.demo-kicker { color: #91d6a1; font-size: .75rem; font-weight: 800; letter-spacing: .15em; text-transform: uppercase; margin-bottom: 12px; }\n.demo-intro h1 { color: #f0fff2; font-size: clamp(1.8rem, 5vw, 3rem); line-height: 1.08; margin-bottom: 12px; }\n.demo-intro > p:not(.demo-kicker):not(.demo-note) { max-width: 620px; margin: 0 auto; color: #c3d5c8; line-height: 1.6; }\n.demo-algorithms { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; text-align: left; margin: 23px 0 14px; }\n.demo-algorithms article { display: grid; gap: 7px; padding: 14px; border: 1px solid #ffffff20; border-radius: 12px; background: #ffffff09; }\n.demo-algorithms strong { color: #a5d6a7; font-size: .83rem; }\n.demo-algorithms span, .demo-note { color: #c3d5c8; font-size: .82rem; line-height: 1.5; }\n.demo-note { margin: 0; opacity: .8; }\n@media (max-width: 560px) { body { padding-top: 26px; } .demo-algorithms { grid-template-columns: 1fr; } .demo-algorithms article { padding: 11px 13px; } }\n`,
);

console.log(`Demo web preparada en ${path.relative(root, output)}`);
