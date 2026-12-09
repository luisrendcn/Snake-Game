import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const output = path.join(root, "dist", "snake-demo");
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

const qrImage = await fetch("https://api.qrserver.com/v1/create-qr-code/?size=420x420&format=png&data=https%3A%2F%2Fluisrendcn.github.io%2FSnake-Game%2F");
if (!qrImage.ok) throw new Error(`QR generation failed: ${qrImage.status}`);
await writeFile(path.join(output, "qr-snake-demo.png"), Buffer.from(await qrImage.arrayBuffer()));
await cp(path.join(root, "snake-cover.svg"), path.join(output, "snake-cover.svg"));

await writeFile(path.join(output, "index.html"), `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#102017"><title>Snake · Modelación y simulación</title><link rel="stylesheet" href="demo.css"></head>
<body><main class="page"><header class="intro"><p class="eyebrow">Proyecto de modelación y simulación de software</p><h1>Snake: aleatoriedad en juego</h1><p>Una exploración de generadores pseudoaleatorios y probabilidades a través de un juego clásico.</p><div class="concepts"><article><b>01 · Semilla</b><span>El método de medios cuadrados transforma el valor inicial.</span></article><article><b>02 · Secuencia</b><span>El generador lineal congruencial produce valores pseudoaleatorios.</span></article><article><b>03 · Simulación</b><span>Los valores controlan posiciones, comida y eventos con probabilidades.</span></article></div><p class="note">Esta demo explora aleatoriedad y probabilidad; no incluye predicción de movimientos.</p></header>
<img class="cover" src="snake-cover.svg" alt="Serpiente caricaturesca persiguiendo una manzana en una cuadrícula arcade"><section class="play"><div class="score"><span>PUNTAJE<strong id="score">0</strong></span><b>🐍 SNAKE</b><span>RÉCORD<strong id="best">0</strong></span></div><canvas id="game" width="400" height="400" aria-label="Tablero de Snake"></canvas><div class="controls"><button id="start" type="button">Iniciar juego</button><span id="help">Flechas o WASD · desliza en móvil</span></div><p class="legend">🍎 normal +1 &nbsp; ✨ especial +3 &nbsp; ◉ negativa −1 &nbsp; ◆ power-up +5</p></section><aside class="qr"><img src="qr-snake-demo.png" alt="QR que abre esta demo"><span>Escanea para abrir la demo</span></aside></main><script src="random.js"></script><script src="game.js"></script></body></html>`);

await writeFile(path.join(output, "random.js"), `// LCG: X(n+1) = (aX(n) + c) mod m.
const random = (() => { const a=1103515245,c=12345,m=32768; let seed=Date.now()%m||1; return { setSeed(value){seed=Math.abs(Number(value))%m||1}, next(){seed=(a*seed+c)%m;return seed/m}, int(min,max){return Math.floor(this.next()*(max-min+1))+min}, chance(percent){return this.next()<percent/100} }; })();
`);

const gameJs = `(() => {
const N=20,C=20,canvas=document.querySelector("#game"),ctx=canvas.getContext("2d"),scoreEl=document.querySelector("#score"),bestEl=document.querySelector("#best"),button=document.querySelector("#start");
let snake,dir,next,food,power,score=0,best=Number(localStorage.getItem("snake-demo-best")||0),running=false,loop;
bestEl.textContent=best;
function free(){let p;do{p={x:random.int(0,N-1),y:random.int(0,N-1)}}while(snake.some(s=>s.x===p.x&&s.y===p.y));return p}
function makeFood(){const p=free();p.kind=random.chance(12)?"bonus":random.chance(8)?"minus":"normal";return p}
function paint(){ctx.fillStyle="#102017";ctx.fillRect(0,0,400,400);ctx.strokeStyle="#ffffff12";for(let i=0;i<=N;i++){ctx.beginPath();ctx.moveTo(i*C,0);ctx.lineTo(i*C,400);ctx.stroke();ctx.beginPath();ctx.moveTo(0,i*C);ctx.lineTo(400,i*C);ctx.stroke()}if(food){ctx.fillStyle=food.kind==="bonus"?"#ffd54f":food.kind==="minus"?"#9e9e9e":"#ef5350";ctx.beginPath();ctx.arc(food.x*C+10,food.y*C+10,7,0,7);ctx.fill()}if(power){ctx.fillStyle="#ab47bc";ctx.fillRect(power.x*C+3,power.y*C+3,14,14)}snake?.forEach((p,i)=>{ctx.fillStyle=i?"#4caf50":"#b4f26a";ctx.beginPath();ctx.roundRect(p.x*C+1,p.y*C+1,18,18,i?4:7);ctx.fill()});if(!running){ctx.fillStyle="#0009";ctx.fillRect(0,0,400,400);ctx.textAlign="center";ctx.fillStyle="#d9ffb0";ctx.font="bold 28px system-ui";ctx.fillText("🐍 SNAKE",200,185);ctx.fillStyle="white";ctx.font="15px system-ui";ctx.fillText("Toca o presiona espacio para iniciar",200,220)}}
function updateUI(){scoreEl.textContent=score;bestEl.textContent=best;button.textContent=running?"Reiniciar":"Iniciar juego"}
function finish(){running=false;clearInterval(loop);paint();updateUI()}
function tick(){dir=next;const h={x:snake[0].x+dir.x,y:snake[0].y+dir.y};if(h.x<0||h.y<0||h.x>=N||h.y>=N||snake.slice(0,-1).some(p=>p.x===h.x&&p.y===h.y))return finish();snake.unshift(h);let ate=h.x===food.x&&h.y===food.y;if(ate){score=Math.max(0,score+(food.kind==="bonus"?3:food.kind==="minus"?-1:1));food=makeFood();if(!power&&random.chance(15))power=free()}if(power&&h.x===power.x&&h.y===power.y){score+=5;power=null}if(!ate)snake.pop();best=Math.max(best,score);localStorage.setItem("snake-demo-best",best);paint();updateUI()}
function start(){clearInterval(loop);random.setSeed?random.setSeed(Date.now()):null;snake=[{x:10,y:10},{x:9,y:10},{x:8,y:10}];dir=next={x:1,y:0};score=0;food=makeFood();power=null;running=true;paint();updateUI();loop=setInterval(tick,145)}
const keys={ArrowUp:{x:0,y:-1},w:{x:0,y:-1},ArrowDown:{x:0,y:1},s:{x:0,y:1},ArrowLeft:{x:-1,y:0},a:{x:-1,y:0},ArrowRight:{x:1,y:0},d:{x:1,y:0}};document.addEventListener("keydown",e=>{const d=keys[e.key];if(d&&running&&d.x!==-dir.x&&d.y!==-dir.y){e.preventDefault();next=d}if((e.key===" "||e.key==="Enter")&&!running)start()});button.addEventListener("click",start);let touch;canvas.addEventListener("touchstart",e=>touch=[e.touches[0].clientX,e.touches[0].clientY],{passive:true});canvas.addEventListener("touchend",e=>{if(!running)return start();const dx=e.changedTouches[0].clientX-touch[0],dy=e.changedTouches[0].clientY-touch[1],d=Math.abs(dx)>Math.abs(dy)?{x:Math.sign(dx),y:0}:{x:0,y:Math.sign(dy)};if(d.x!==-dir.x&&d.y!==-dir.y)next=d},{passive:true});canvas.addEventListener("click",()=>{if(!running)start()});paint();updateUI();
})();
`;
if (!gameJs.includes('button.addEventListener("click",start)') || !gameJs.includes("loop=setInterval(tick,145)")) {
  throw new Error("Snake demo controls or game loop are missing.");
}
await writeFile(path.join(output, "game.js"), gameJs);

await writeFile(path.join(output, "demo.css"), `*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 50% 0,#254c35,#101d17 56%,#0b120e);color:#f1fff2;font-family:system-ui,sans-serif}.page{width:min(1020px,94vw);margin:auto;padding:38px 0 54px}.intro{text-align:center;width:min(800px,100%);margin:0 auto 25px}.eyebrow{color:#a5d6a7;text-transform:uppercase;letter-spacing:.14em;font-size:.78rem;font-weight:800}.intro h1{font-size:clamp(2rem,5vw,3.6rem);line-height:1.05;margin:10px 0}.intro>p:not(.eyebrow):not(.note){color:#cfddcf;line-height:1.6}.concepts{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:22px 0 14px;text-align:left}.concepts article{padding:14px;border:1px solid #ffffff22;border-radius:12px;background:#ffffff0a;display:grid;gap:7px}.concepts b{color:#b4f26a}.concepts span,.note{color:#cfddcf;font-size:.83rem;line-height:1.45}.note{opacity:.8}.cover{width:100%;aspect-ratio:18/7;object-fit:cover;border-radius:22px;box-shadow:0 18px 60px #0008;margin:0 auto 25px;display:block}.play{width:min(440px,100%);margin:auto}.score{display:flex;align-items:center;justify-content:space-between;background:#ffffff0d;padding:10px 16px;border:1px solid #ffffff20;border-radius:12px 12px 0 0}.score span{font-size:.62rem;letter-spacing:.1em;color:#b9cbbd;display:grid}.score strong{font-size:1.3rem;color:#b4f26a}.score>b{color:#b4f26a;letter-spacing:.12em}canvas{display:block;width:100%;height:auto;border:1px solid #ffffff20;touch-action:none}.controls{display:flex;align-items:center;justify-content:center;gap:14px;padding:12px;background:#ffffff0c;border:1px solid #ffffff20;border-top:0;border-radius:0 0 12px 12px;flex-wrap:wrap}button{border:1px solid #8bcf91;border-radius:7px;background:#244e32;color:#d9ffb0;padding:9px 20px;font:inherit;font-weight:700;cursor:pointer}.controls span,.legend{font-size:.76rem;color:#bfcebf;text-align:center}.legend{margin:12px}.qr{display:flex;align-items:center;justify-content:center;gap:12px;margin:26px auto 0;color:#cad9cb;font-size:.85rem}.qr img{width:90px;height:90px;background:white;border-radius:8px;padding:5px}@media(max-width:640px){.page{padding-top:25px}.concepts{grid-template-columns:1fr}.concepts article{padding:11px 13px}.cover{aspect-ratio:4/3;border-radius:15px}.controls{gap:8px}}
`);
console.log(`Demo preparada en ${path.relative(root, output)}`);

