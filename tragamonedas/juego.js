// ===================== GANAMOS · TRAGAMONEDAS =====================
// ================= DIFICULTAD: probabilidad de cada premio (suman 100) =================
const PREMIOS = { 50: 35, 100: 40, 150: 22, 200: 3 };
// 3 perritos = 200% · 3 diamantes = 150% · 3 bolsas = 100% · otra combinación = 50%
// =====================================================================================

const SYMBOLS = ['dog', '💎', '💰', '♠️', '🎁', '⭐'];
const TRIPLE = { 200: 'dog', 150: '💎', 100: '💰' };
const reelsEl = document.getElementById('reels');
const strips = [...document.querySelectorAll('.strip')];
const spinBtn = document.getElementById('spin');
const hint = document.getElementById('hint');
const H = 85;   // alto de cada símbolo (igual que en el CSS)

const symHTML = (s) => `<div class="sym">${s === 'dog' ? '<img src="perrito.png" alt="">' : s}</div>`;
const rnd = (arr) => arr[Math.floor(Math.random() * arr.length)];

// Combinación final de la línea del medio según el premio
function lineFor(bonus) {
  if (TRIPLE[bonus]) return [TRIPLE[bonus], TRIPLE[bonus], TRIPLE[bonus]];
  // 50%: cualquier combinación que NO sea tres iguales
  let a, b, c;
  do { a = rnd(SYMBOLS); b = rnd(SYMBOLS); c = rnd(SYMBOLS); } while (a === b && b === c);
  return [a, b, c];
}

// Arma cada rodillo: muchos símbolos al azar y termina con [arriba, LÍNEA, abajo]
function buildStrip(el, final, spins) {
  const list = [];
  for (let i = 0; i < spins; i++) list.push(rnd(SYMBOLS));
  list.push(rnd(SYMBOLS), final, rnd(SYMBOLS));
  el.innerHTML = list.map(symHTML).join('');
  return list.length;
}

function showStatic(line) {
  strips.forEach((el, i) => {
    el.style.transition = 'none';
    el.innerHTML = [rnd(SYMBOLS), line[i], rnd(SYMBOLS)].map(symHTML).join('');
    el.style.transform = 'translateY(0)';
  });
}

function spin() {
  if (spinBtn.disabled) return;
  spinBtn.disabled = true;
  reelsEl.classList.remove('win');
  const bonus = G.pick(PREMIOS);
  const line = lineFor(bonus);
  // Se guarda antes de girar: recargar no cambia el resultado
  G.save({ done: false, bonus, line });
  hint.textContent = '¡Girando...!';

  strips.forEach((el, i) => {
    const n = buildStrip(el, line[i], 22 + i * 8);
    el.style.transition = 'none';
    el.style.transform = 'translateY(0)';
    void el.offsetHeight;
    el.style.transition = `transform ${1.8 + i * 0.6}s cubic-bezier(.12,.75,.2,1.04)`;
    el.style.transform = `translateY(${-(n - 3) * H}px)`;
  });

  const total = (1.8 + 2 * 0.6) * 1000 + 150;
  setTimeout(() => {
    const triple = line[0] === line[1] && line[1] === line[2];
    if (triple) reelsEl.classList.add('win');
    hint.textContent = bonus >= 200 ? '¡TRES PERRITOS! 🐶🐶🐶' : triple ? '¡Tres iguales!' : '¡Premio de 50%!';
    G.finish({ bonus, score: triple ? 'Tres iguales' : 'Combinación', delay: 900, extra: { line } });
  }, total);
}

spinBtn.addEventListener('click', spin);
showStatic([rnd(SYMBOLS), rnd(SYMBOLS), rnd(SYMBOLS)]);

G.setup({
  key: 'ganamosTragamonedasJugada',
  title: 'Tragamonedas',
  howTo: 'Tenés una tirada por día. Tres perritos dan 200%, tres diamantes 150%, tres bolsas 100% y cualquier otra combinación 50%.',
  scoreLabel: 'Tirada',
  onReady() { spinBtn.disabled = false; hint.textContent = 'Tocá ¡GIRAR! para tirar'; },
  finishFromSaved(p) {
    const line = p.line || lineFor(p.bonus);
    const triple = line[0] === line[1] && line[1] === line[2];
    return { bonus: p.bonus, score: triple ? 'Tres iguales' : 'Combinación', extra: { line } };
  },
  onLocked(p) {
    showStatic(p.line || lineFor(p.bonus));
    if (p.line && p.line[0] === p.line[1] && p.line[1] === p.line[2]) reelsEl.classList.add('win');
    spinBtn.disabled = true;
    hint.textContent = 'Ya jugaste hoy. ¡Volvé mañana!';
  }
});
