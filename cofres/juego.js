// ===================== GANAMOS · ELEGÍ EL COFRE =====================
// ================= DIFICULTAD: probabilidad de cada premio (suman 100) =================
const PREMIOS = { 50: 35, 100: 40, 150: 22, 200: 3 };
// =====================================================================================

const box = document.getElementById('chests');
const chests = [...box.querySelectorAll('.chest')];
const hint = document.getElementById('hint');
let busy = false;

function open(i, prizes, animate) {
  const mine = chests[i];
  mine.classList.add('mine');
  const show = () => {
    mine.querySelector('.label').textContent = prizes[i] + '%';
    mine.classList.add('open');
    // Después se abren los demás para ver qué tenían
    setTimeout(() => {
      chests.forEach((c, j) => {
        if (j === i) return;
        c.querySelector('.label').textContent = prizes[j] + '%';
        c.classList.add('open', 'other');
      });
    }, animate ? 900 : 0);
  };
  if (animate) { mine.classList.add('shake'); setTimeout(show, 1000); } else show();
}

chests.forEach((c, i) => c.addEventListener('click', () => {
  if (busy || box.classList.contains('locked')) return;
  busy = true;
  box.classList.add('locked');
  // Cada cofre tiene su premio sorteado; el tuyo es el que elegiste
  const prizes = chests.map(() => G.pick(PREMIOS));
  G.save({ done: false, bonus: prizes[i], chosen: i, prizes });
  hint.textContent = '¡Abriendo tu cofre...!';
  open(i, prizes, true);
  setTimeout(() => { hint.textContent = '¡Ese es tu premio!'; }, 1100);
  G.finish({ bonus: prizes[i], score: 'Cofre ' + (i + 1), delay: 2300, extra: { chosen: i, prizes } });
}));

G.setup({
  key: 'ganamosCofresJugada',
  title: 'Elegí el Cofre',
  howTo: 'Hay 5 cofres y cada uno guarda un bono. Elegí uno: lo que tenga adentro es tu premio.',
  scoreLabel: 'Elegiste',
  onReady() { box.classList.remove('locked'); },
  finishFromSaved(p) { return { bonus: p.bonus, score: 'Cofre ' + (p.chosen + 1), extra: { chosen: p.chosen, prizes: p.prizes } }; },
  onLocked(p) {
    if (p && p.prizes) open(p.chosen, p.prizes, false);
    hint.textContent = 'Ya jugaste hoy. ¡Volvé mañana!';
  }
});
