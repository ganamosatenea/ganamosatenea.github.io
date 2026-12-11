// ===================== GANAMOS · TRAGAMONEDAS =====================
// ================= DIFICULTAD: probabilidad de cada premio (suman 100) =================
const PREMIOS = {
  b50: 30,    // Bono 50%            → cualquier combinación sin premio
  b100: 33,   // Bono 100%           → 💰💰💰
  b150: 18,   // Bono 150%           → 💎💎💎
  b200: 3,    // Bono 200%           → 🐶🐶🐶 (difícil)
  cb5: 8,     // Cashback 5%         → ⭐⭐⭐
  cb10: 3,    // Cashback 10%        → 🍀🍀🍀
  fichas500: 5 // 500 fichas gratis  → 🪙🪙🪙
};
// =====================================================================================

// Qué es cada premio, cómo se muestra y qué símbolo lo forma
const INFO = {
  b50:  { label: 'BONO DEL 50%',  bonus: 50,  sym: null },
  b100: { label: 'BONO DEL 100%', bonus: 100, sym: '💰' },
  b150: { label: 'BONO DEL 150%', bonus: 150, sym: '💎' },
  b200: { label: 'BONO DEL 200%', bonus: 200, sym: 'dog' },
  cb5:  { label: 'CASHBACK 5%',   bonus: 'cb5',  sym: '⭐' },
  cb10: { label: 'CASHBACK 10%',  bonus: 'cb10', sym: '🍀' },
  fichas500: { label: '500 FICHAS GRATIS', bonus: 'fichas500', sym: '🪙' }
};
const SYMBOLS = ['dog', '💎', '💰', '⭐', '🍀', '🪙', '♠️', '🎁'];
const TRIPLE = Object.fromEntries(Object.entries(INFO).filter(([, v]) => v.sym).map(([k, v]) => [k, v.sym]));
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
  const bonus = G.pick(PREMIOS);   // id del premio: 'b50', 'cb5', 'fichas500'…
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
    hint.textContent = bonus === 'b200' ? '¡TRES PERRITOS! 🐶🐶🐶' : triple ? '¡Tres iguales! ' + INFO[bonus].label : '¡Premio de 50%!';
    G.finish({ bonus: INFO[bonus].bonus, label: INFO[bonus].label, score: triple ? 'Tres iguales' : 'Combinación', delay: 900, extra: { line, prize: bonus } });
  }, total);
}

spinBtn.addEventListener('click', spin);
showStatic([rnd(SYMBOLS), rnd(SYMBOLS), rnd(SYMBOLS)]);

G.setup({
  key: 'ganamosTragamonedasJugada',
  title: 'Tragamonedas',
  howTo: 'Tenés una tirada por día. Alineá 3 símbolos iguales para ganar el premio de la tabla. Cualquier otra combinación te da un bono del 50%.',
  gateNote: 'Una tirada por día · bonos, cashback y fichas gratis',
  scoreLabel: 'Tirada',
  onReady() { spinBtn.disabled = false; hint.textContent = 'Tocá ¡GIRAR! para tirar'; },
  finishFromSaved(p) {
    const id = INFO[p.bonus] ? p.bonus : 'b50';
    const line = p.line || lineFor(id);
    const triple = line[0] === line[1] && line[1] === line[2];
    return { bonus: INFO[id].bonus, label: INFO[id].label, score: triple ? 'Tres iguales' : 'Combinación', extra: { line, prize: id } };
  },
  onLocked(p) {
    showStatic(p.line || lineFor(p.prize || 'b50'));
    if (p.line && p.line[0] === p.line[1] && p.line[1] === p.line[2]) reelsEl.classList.add('win');
    spinBtn.disabled = true;
    hint.textContent = 'Ya jugaste hoy. ¡Volvé mañana!';
  }
});
