// ===================== GANAMOS · CARRERA DEL PERRITO =====================
// ================= DIFICULTAD (cambiá estos números para ajustarla) =================
const SALTOS_PARA = { b100: 8, b150: 18, b200: 30 };  // obstáculos saltados para cada bono (menos de 8 = 50%)
const VELOCIDAD_INICIAL = 7;     // velocidad al arrancar
const VELOCIDAD_FINAL = 13;      // velocidad al llegar a la meta (más alto = más difícil)
const DISTANCIA_MIN = 380;       // separación mínima entre obstáculos (px)
const DISTANCIA_MAX = 640;       // separación máxima entre obstáculos (px)
const GRAVEDAD = 1.15;
const SALTO = -24;
const FICHA = 34;   // alto de cada ficha (px)
// =====================================================================================

const canvas = document.getElementById('run');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;
const GROUND = H - 150;
const STEP = 1000 / 60;
document.getElementById('legend').textContent =
  `${SALTOS_PARA.b100} saltos = 100% · ${SALTOS_PARA.b150} = 150% · ${SALTOS_PARA.b200} = 200%`;

function bonusFor(n) {
  return n >= SALTOS_PARA.b200 ? 200 : n >= SALTOS_PARA.b150 ? 150 : n >= SALTOS_PARA.b100 ? 100 : 50;
}

const img = { dog: new Image(), bg: new Image() };
img.dog.src = 'perrito.png';
img.bg.src = 'fondo.jpg';
const ok = (i) => i.complete && i.naturalWidth > 0;

let state = 'locked';   // locked → ready → run → over
let frames = 0, saltos = 0, speed = VELOCIDAD_INICIAL, dist = 0, nextGap = 500, bgX = 0;
const obstacles = [];
const dog = { x: 170, y: GROUND, vy: 0, w: 170, h: 194, onGround: true };

function jump() {
  if (state === 'ready') { start(); }
  if (state !== 'run') return;
  if (dog.onGround) { dog.vy = SALTO; dog.onGround = false; }
}

function start() {
  state = 'run';
  G.save({ done: false, saltos: 0 });
}

function spawn() {
  // Pilas angostas de 2 a 4 fichas, y a veces pilas anchas de 1 o 2 (siempre se pueden saltar)
  const wide = saltos > 6 && Math.random() < 0.3;
  const h = wide ? 1 + Math.floor(Math.random() * 2) : 2 + Math.floor(Math.random() * (saltos > 12 ? 3 : 2));
  obstacles.push({ x: W + 20, h, w: wide ? 160 : 84, passed: false });
}

function update() {
  if (state === 'run') {
    const t = Math.min(1, saltos / SALTOS_PARA.b200);
    speed = VELOCIDAD_INICIAL + (VELOCIDAD_FINAL - VELOCIDAD_INICIAL) * t;
    bgX += speed * 0.3;
    dist += speed;
    if (dist >= nextGap) {
      spawn();
      dist = 0;
      const extra = speed * 14;   // a más velocidad, un poco más de espacio para reaccionar
      nextGap = DISTANCIA_MIN + extra + Math.random() * (DISTANCIA_MAX - DISTANCIA_MIN);
    }
  }
  // Física del perrito
  if (!dog.onGround) {
    dog.vy += GRAVEDAD;
    dog.y += dog.vy;
    if (dog.y >= GROUND) { dog.y = GROUND; dog.vy = 0; dog.onGround = true; }
  }
  for (let i = 0; i < obstacles.length; i++) {
    const o = obstacles[i];
    if (state === 'run') o.x -= speed;
    const oh = o.h * FICHA, top = GROUND - oh;
    // Choque (con un margen para que sea justo)
    const dl = dog.x - dog.w / 2 + 40, dr = dog.x + dog.w / 2 - 40, db = dog.y - 12;
    if (state === 'run' && dr > o.x + 6 && dl < o.x + o.w - 6 && db > top + 6) { crash(); return; }
    if (state === 'run' && !o.passed && o.x + o.w < dl) {
      o.passed = true; saltos++;
      G.save({ done: false, saltos });
      const b = bonusFor(saltos);
      if (b > bonusFor(saltos - 1)) G.toast(`¡BONO ${b}%!`);
      document.getElementById('hud-saltos').textContent = saltos;
      document.getElementById('hud-bono').textContent = b + '%';
      if (saltos >= SALTOS_PARA.b200) { finishRun(true); return; }
    }
    if (o.x + o.w < -20) { obstacles.splice(i, 1); i--; }
  }
}

function crash() { state = 'over'; finishRun(false); }
function finishRun(won) {
  state = 'over';
  G.finish({ bonus: bonusFor(saltos), score: `${saltos} saltos`, delay: 900, title: undefined });
}

// --- Dibujo ---
function drawChips(x, n, w) {
  const cw = 84, rx = 42, ry = 14;
  for (let k = 0; k < n; k++) {
    const y = GROUND - (k + 1) * FICHA;
    for (let c = 0; c < Math.round(w / cw); c++) {
      const cx = x + c * (cw - 8);
      ctx.fillStyle = k % 2 ? '#7a10b8' : '#b8892c';
      ctx.beginPath(); ctx.ellipse(cx + rx, y + FICHA - ry, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = k % 2 ? '#AA02E5' : '#E5B94E';
      ctx.fillRect(cx, y + ry, cw, FICHA - 2 * ry);
      ctx.fillStyle = k % 2 ? '#c95cf5' : '#ffe9a8';
      ctx.beginPath(); ctx.ellipse(cx + rx, y + ry, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#16032b'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(cx + rx, y + ry, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#16032b'; ctx.font = "800 18px 'Open Sans', sans-serif"; ctx.textAlign = 'center';
      ctx.fillText('♠', cx + rx, y + ry + 6);
    }
  }
}

function draw() {
  // Fondo
  if (ok(img.bg)) {
    const s = H / img.bg.naturalHeight, sw = img.bg.naturalWidth * s;
    for (let x = -((bgX % sw) + sw) % sw; x < W; x += sw) ctx.drawImage(img.bg, x, 0, sw, H);
  } else { ctx.fillStyle = '#2a0a52'; ctx.fillRect(0, 0, W, H); }
  // Piso
  ctx.fillStyle = '#2a0a52'; ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.fillStyle = '#4D1A87';
  const off = (frames * speed * (state === 'run' ? 1 : 0)) % 80;
  for (let x = -off; x < W; x += 80) ctx.fillRect(x, GROUND + 22, 40, H - GROUND - 22);
  ctx.fillStyle = '#E5B94E'; ctx.fillRect(0, GROUND, W, 8);
  // Meta a la vista cerca del final
  // Obstáculos
  obstacles.forEach(o => drawChips(o.x, o.h, o.w));
  // Perrito (rebota al correr)
  const bob = dog.onGround && state === 'run' ? Math.abs(Math.sin(frames / 4)) * 8 : 0;
  ctx.save();
  ctx.shadowColor = 'rgba(170,2,229,.8)'; ctx.shadowBlur = 16;
  if (ok(img.dog)) ctx.drawImage(img.dog, dog.x - dog.w / 2, dog.y - dog.h - bob, dog.w, dog.h);
  ctx.restore();
  // Textos
  ctx.textAlign = 'center';
  if (state === 'ready') {
    ctx.fillStyle = 'rgba(17,7,32,.5)'; ctx.fillRect(0, 0, W, H);
    txt('¡Tocá para arrancar!', W / 2, H / 2 - 40, 56, '#E5B94E');
    txt('y tocá de nuevo para saltar', W / 2, H / 2 + 20, 34, '#EDE9ED');
  }
  if (state === 'run' || state === 'over') {
    const left = SALTOS_PARA.b200 - saltos;
    txt(left > 0 ? `Meta: faltan ${left}` : '¡META!', W / 2, 70, 38, '#ffffff');
  }
}
function txt(s, x, y, size, color) {
  ctx.font = `800 ${size}px 'Open Sans', sans-serif`;
  ctx.lineWidth = Math.max(6, size / 7); ctx.strokeStyle = '#16032b'; ctx.lineJoin = 'round';
  ctx.strokeText(s, x, y); ctx.fillStyle = color; ctx.fillText(s, x, y);
}

// --- Bucle con paso fijo (igual en 60 o 120 Hz) ---
let last = performance.now(), acc = 0;
function loop(now) {
  acc += Math.min(100, now - last); last = now;
  while (acc >= STEP) { update(); frames++; acc -= STEP; }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame((t) => { last = t; loop(t); });

canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); jump(); });
window.addEventListener('keydown', (e) => {
  if (e.target && e.target.tagName === 'INPUT') return;
  if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); jump(); }
});

G.setup({
  key: 'ganamosCarreraJugada',
  title: 'Carrera del Perrito',
  howTo: 'El perrito corre solo: tocá la pantalla para saltar las pilas de fichas. Cuantas más saltes, más bono. ¡Va cada vez más rápido!',
  scoreLabel: 'Saltos',
  onReady() { state = 'ready'; },
  finishFromSaved(p) { return { bonus: bonusFor(p.saltos || 0), score: `${p.saltos || 0} saltos` }; },
  onLocked(p) { state = 'over'; }
});
