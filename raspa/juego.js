// ===================== GANAMOS · RASPA Y GANA =====================
// ================= DIFICULTAD: probabilidad de cada premio (suman 100) =================
const PREMIOS = { 50: 35, 100: 40, 150: 22, 200: 3 };
const PORCENTAJE_PARA_REVELAR = 0.5;   // cuánto hay que raspar para que se descubra todo (0.5 = la mitad)
// =====================================================================================

const ICONS = { 50: '🎁', 100: '💰', 150: '💎', 200: '🐶' };
const cellsEl = document.getElementById('cells');
const canvas = document.getElementById('scratch');
const ctx = canvas.getContext('2d');
const hint = document.getElementById('hint');
let enabled = false, started = false, revealed = false, result = null, layout = null;

// Arma las 6 casillas: 3 con el premio ganador y 3 que nunca forman otro trío
function makeLayout(win) {
  const others = Object.keys(PREMIOS).map(Number).filter(v => v !== win);
  const pool = [];
  others.forEach(v => { pool.push(v); pool.push(v); });   // como máximo 2 de cada uno
  pool.sort(() => Math.random() - .5);
  const cells = [win, win, win, pool[0], pool[1], pool[2]];
  return cells.sort(() => Math.random() - .5);
}

function renderCells(cells, win) {
  cellsEl.innerHTML = cells.map(v =>
    `<div class="cell${win != null && v === win ? ' win' : ''}"><span class="ic">${ICONS[v]}</span><b>${v}%</b></div>`).join('');
}

// --- Capa para raspar ---
function paintCover() {
  const r = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = r.width * dpr; canvas.height = r.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const g = ctx.createLinearGradient(0, 0, r.width, r.height);
  g.addColorStop(0, '#d9d4e0'); g.addColorStop(.35, '#ffffff'); g.addColorStop(.55, '#bdb4c9'); g.addColorStop(1, '#efeaf4');
  ctx.fillStyle = g; ctx.fillRect(0, 0, r.width, r.height);
  ctx.fillStyle = 'rgba(77,26,135,.12)';
  ctx.font = '28px serif'; ctx.textAlign = 'center';
  for (let y = 30; y < r.height; y += 46) for (let x = (y / 46 % 2) * 26 + 20; x < r.width; x += 52) ctx.fillText('♠', x, y);
  ctx.fillStyle = '#4D1A87';
  ctx.font = "italic 800 30px 'Open Sans', sans-serif";
  ctx.fillText('RASPÁ ACÁ', r.width / 2, r.height / 2 - 6);
  ctx.font = "800 16px 'Open Sans', sans-serif";
  ctx.fillStyle = '#8a6417';
  ctx.fillText('★ GANAMOS ★', r.width / 2, r.height / 2 + 22);
  ctx.globalCompositeOperation = 'destination-out';
}

function scratchAt(x, y) {
  ctx.beginPath(); ctx.arc(x, y, 24, 0, Math.PI * 2); ctx.fill();
}
let last = null, moves = 0;
function pos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
function onDown(e) {
  if (!enabled || revealed) return;
  e.preventDefault();
  if (!started) {
    // Primer raspón: se sortea el premio y queda guardado (recargar no lo cambia)
    started = true;
    G.save({ done: false, bonus: result, cells: layout });
    hint.textContent = '¡Seguí raspando!';
  }
  canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
  last = pos(e); scratchAt(last.x, last.y);
}
function onMove(e) {
  if (!last || revealed) return;
  const p = pos(e);
  const dist = Math.hypot(p.x - last.x, p.y - last.y), steps = Math.ceil(dist / 8);
  for (let i = 1; i <= steps; i++) scratchAt(last.x + (p.x - last.x) * i / steps, last.y + (p.y - last.y) * i / steps);
  last = p;
  if (++moves % 12 === 0) checkCleared();
}
function onUp() { if (last) checkCleared(); last = null; }

function checkCleared() {
  const { width, height } = canvas;
  const data = ctx.getImageData(0, 0, width, height).data;
  let clear = 0, total = 0;
  for (let i = 3; i < data.length; i += 4 * 40) { total++; if (data[i] === 0) clear++; }
  if (clear / total >= PORCENTAJE_PARA_REVELAR) reveal();
}

function reveal() {
  if (revealed) return;
  revealed = true;
  canvas.classList.add('done');
  renderCells(layout, result);
  hint.textContent = result >= 200 ? '¡TRES PERRITOS! 🐶🐶🐶' : '¡Encontraste 3 iguales!';
  G.finish({ bonus: result, score: result + '% x3', delay: 1100, extra: { cells: layout } });
}

canvas.addEventListener('pointerdown', onDown);
canvas.addEventListener('pointermove', onMove);
window.addEventListener('pointerup', onUp);
window.addEventListener('pointercancel', onUp);

// --- Inicio ---
result = G.pick(PREMIOS);
layout = makeLayout(result);
renderCells(layout, null);
const ready = () => paintCover();
(document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(ready);

G.setup({
  key: 'ganamosRaspaJugada',
  title: 'Raspa y Gana',
  howTo: 'Raspá la tarjeta con el dedo. Si encontrás 3 iguales, ese es tu bono.',
  scoreLabel: 'Juego',
  onReady() { enabled = true; },
  finishFromSaved(p) { return { bonus: p.bonus, score: p.bonus + '% x3', extra: { cells: p.cells } }; },
  onLocked(p) {
    // Ya jugó hoy: muestra la tarjeta raspada con su resultado
    const cells = (p && p.cells) || makeLayout(p.bonus);
    layout = cells; result = p.bonus; revealed = true;
    renderCells(cells, p.bonus);
    canvas.classList.add('done');
    hint.textContent = 'Ya jugaste hoy. ¡Volvé mañana!';
  }
});
