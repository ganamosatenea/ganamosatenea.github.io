// ===================== GANAMOS · ELEGÍ EL COFRE =====================
// ================= DIFICULTAD: probabilidad de cada premio (suman 100) =================
const PREMIOS = {
  b50: 30,       // Bono 50%
  b100: 33,      // Bono 100%
  b150: 18,      // Bono 150%
  b200: 3,       // Bono 200% (difícil)
  cb5: 8,        // Cashback 5%
  cb15: 2,       // Cashback 15% (difícil)
  fichas1000: 6  // 1000 fichas gratis
};
// Cómo se muestra cada premio: en el cofre (corto) y en el cartel final
const INFO = {
  b50:  { corto: '50%',  label: 'BONO DEL 50%',  bonus: 50 },
  b100: { corto: '100%', label: 'BONO DEL 100%', bonus: 100 },
  b150: { corto: '150%', label: 'BONO DEL 150%', bonus: 150 },
  b200: { corto: '200%', label: 'BONO DEL 200%', bonus: 200 },
  cb5:  { corto: 'Cashback 5%',  label: 'CASHBACK 5%',  bonus: 'cb5' },
  cb15: { corto: 'Cashback 15%', label: 'CASHBACK 15%', bonus: 'cb15', big: true },
  fichas1000: { corto: '1000 fichas', label: '1000 FICHAS GRATIS', bonus: 'fichas1000' }
};
// (acepta también los premios guardados por la versión anterior, que eran solo números: 50, 100…)
const info = (id) => INFO[id] || (typeof id === 'number' ? { corto: id + '%', label: 'BONO DEL ' + id + '%', bonus: id } : INFO.b50);
// =====================================================================================

const box = document.getElementById('chests');
const chests = [...box.querySelectorAll('.chest')];
const hint = document.getElementById('hint');
let busy = false;

function open(i, prizes, animate) {
  const mine = chests[i];
  mine.classList.add('mine');
  const show = () => {
    mine.querySelector('.label').textContent = info(prizes[i]).corto;
    mine.classList.add('open');
    // Después se abren los demás para ver qué tenían
    setTimeout(() => {
      chests.forEach((c, j) => {
        if (j === i) return;
        c.querySelector('.label').textContent = info(prizes[j]).corto;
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
  G.finish({ bonus: info(prizes[i]).bonus, label: info(prizes[i]).label, score: 'Cofre ' + (i + 1), delay: 2300, extra: { chosen: i, prizes, big: !!info(prizes[i]).big } });
}));

G.setup({
  key: 'ganamosCofresJugada',
  title: 'Elegí el Cofre',
  howTo: 'Hay 6 cofres y cada uno guarda un premio: bonos, cashback o fichas gratis. Elegí uno: lo que tenga adentro es tu premio.',
  gateNote: 'Una jugada por día · bonos, cashback y fichas gratis',
  scoreLabel: 'Elegiste',
  onReady() { box.classList.remove('locked'); },
  finishFromSaved(p) { const k = p.prizes ? p.prizes[p.chosen] : 'b50'; return { bonus: info(k).bonus, label: info(k).label, score: 'Cofre ' + (p.chosen + 1), extra: { chosen: p.chosen, prizes: p.prizes } }; },
  onLocked(p) {
    if (p && p.prizes) open(p.chosen, p.prizes, false);
    hint.textContent = 'Ya jugaste hoy. ¡Volvé mañana!';
  }
});
