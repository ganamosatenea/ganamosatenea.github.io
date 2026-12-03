// ===================== GANAMOS · PENALES =====================
// ================= DIFICULTAD (cambiá estos números para ajustarla) =================
const TIROS = 5;
const ARQUERO_ATAJA = 0.45;   // probabilidad de que el arquero adivine la zona (0.45 = 45%)
// Bono según goles: menos de 3 goles = 50% · 3 = 100% · 4 = 150% · 5 = 200%
function bonoPorGoles(g) { return g >= 5 ? 200 : g === 4 ? 150 : g === 3 ? 100 : 50; }
// =====================================================================================

const pitch = document.getElementById('pitch');
const goal = document.getElementById('goal');
const keeper = document.getElementById('keeper');
const ball = document.getElementById('ball');
const hint = document.getElementById('hint');
const shotsEl = document.getElementById('shots');

// 6 zonas del arco (columna, fila) en % del arco
const ZONES = [];
[0.2, 0.5, 0.8].forEach(cx => [0.3, 0.72].forEach(cy => ZONES.push({ cx, cy })));

let goles = 0, tiros = 0, busy = false, history = [];

function renderShots() {
  shotsEl.innerHTML = Array.from({ length: TIROS }, (_, i) => {
    const h = history[i];
    return `<i class="${h === 'g' ? 'gol' : h === 'a' ? 'ata' : ''}">${h === 'g' ? '⚽' : h === 'a' ? '✋' : ''}</i>`;
  }).join('');
}

// Posición de una zona en % de la cancha
function zonePos(z) {
  const pr = pitch.getBoundingClientRect(), gr = goal.getBoundingClientRect();
  return {
    x: ((gr.left - pr.left) + gr.width * z.cx) / pr.width * 100,
    y: ((gr.top - pr.top) + gr.height * z.cy) / pr.height * 100
  };
}

function buildZones() {
  ZONES.forEach((z, i) => {
    const d = document.createElement('div');
    d.className = 'zone';
    const p = zonePos(z);
    d.style.left = p.x + '%'; d.style.top = p.y + '%';
    d.innerHTML = '🎯';
    d.addEventListener('click', () => shoot(i));
    pitch.appendChild(d);
  });
}

function resetPositions() {
  ball.style.left = '50%'; ball.style.top = '84%'; ball.style.transform = 'scale(1)';
  keeper.style.left = '50%'; keeper.style.bottom = '55%'; keeper.style.transform = 'translateX(-50%)';
}

function shoot(i) {
  if (busy || tiros >= TIROS) return;
  busy = true;
  pitch.classList.add('locked');

  // El arquero elige: con ARQUERO_ATAJA adivina tu zona; si no, se tira a otra
  let k;
  if (Math.random() < ARQUERO_ATAJA) k = i;
  else { const others = ZONES.map((_, j) => j).filter(j => j !== i); k = others[Math.floor(Math.random() * others.length)]; }
  const saved = (k === i);

  const target = zonePos(ZONES[i]), kp = zonePos(ZONES[k]);
  ball.style.left = target.x + '%'; ball.style.top = target.y + '%'; ball.style.transform = 'scale(.62) rotate(540deg)';
  const pr = pitch.getBoundingClientRect();
  const kx = kp.x, rot = (ZONES[k].cx - 0.5) * 110;
  keeper.style.left = kx + '%';
  keeper.style.bottom = (100 - kp.y - 11) + '%';
  keeper.style.transform = `translateX(-50%) rotate(${rot}deg)`;

  tiros++;
  if (!saved) goles++;
  history.push(saved ? 'a' : 'g');
  G.save({ done: false, goles, tiros, history });

  setTimeout(() => {
    G.toast(saved ? '¡ATAJÓ! ✋' : '¡GOOOL! ⚽');
    renderShots();
    document.getElementById('hud-goles').textContent = goles;
    document.getElementById('hud-tiros').textContent = (TIROS - tiros);
    if (tiros >= TIROS) {
      hint.textContent = `¡Terminaste! Hiciste ${goles} de ${TIROS}`;
      G.finish({ bonus: bonoPorGoles(goles), score: `${goles} de ${TIROS}`, delay: 900, extra: { history } });
      return;
    }
    setTimeout(() => {
      resetPositions();
      setTimeout(() => { busy = false; pitch.classList.remove('locked'); hint.textContent = `Penal ${tiros + 1} de ${TIROS}: elegí dónde patear`; }, 350);
    }, 900);
  }, 480);
}

// HUD
const hud = document.createElement('div');
hud.className = 'g-hud';
hud.innerHTML = '<div><span>Goles</span><b id="hud-goles">0</b></div><div><span>Te quedan</span><b id="hud-tiros">' + TIROS + '</b></div>';
shotsEl.parentNode.insertBefore(hud, shotsEl);

renderShots();
requestAnimationFrame(buildZones);

G.setup({
  key: 'ganamosPenalesJugada',
  title: 'Penales',
  howTo: 'Tenés 5 penales. Tocá la zona del arco donde querés patear. Con 3 goles ganás 100%, con 4 el 150% y con 5 el 200%.',
  scoreLabel: 'Goles',
  onReady() { pitch.classList.remove('locked'); hint.textContent = `Penal 1 de ${TIROS}: elegí dónde patear`; },
  finishFromSaved(p) {
    // Recargó a mitad: los penales que faltaban cuentan como errados
    return { bonus: bonoPorGoles(p.goles || 0), score: `${p.goles || 0} de ${TIROS}`, extra: { history: p.history || [] } };
  },
  onLocked(p) {
    history = p.history || []; goles = history.filter(h => h === 'g').length; tiros = TIROS;
    renderShots();
    document.getElementById('hud-goles').textContent = goles;
    document.getElementById('hud-tiros').textContent = 0;
    hint.textContent = 'Ya jugaste hoy. ¡Volvé mañana!';
  }
});
