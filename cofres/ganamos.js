// ===== GANAMOS · funciones comunes de los juegos =====
// Usuario, una jugada por día (00:00 de Argentina), cartel final con fecha/hora y link de reclamo.
const G = (() => {
  const TZ = 'America/Argentina/Buenos_Aires';
  const CLAIM_URL = 'https://ganamos.latino/';
  let cfg = {};
  let playerName = '';

  const $ = (id) => document.getElementById(id);
  const today = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ });
  const fecha = (iso) => new Date(iso).toLocaleDateString('es-AR', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric' });
  const hora = (iso) => new Date(iso).toLocaleTimeString('es-AR', { timeZone: TZ, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }) + ' hs';

  function load() {
    try {
      const p = JSON.parse(localStorage.getItem(cfg.key)) || null;
      return (p && p.day === today()) ? p : null;
    } catch (e) { return null; }
  }
  function save(data) {
    try { localStorage.setItem(cfg.key, JSON.stringify(Object.assign({ day: today(), name: playerName }, data))); } catch (e) {}
  }

  // Sortea un premio según su peso. Ej: pick({50: 35, 100: 40, 150: 22, 200: 3})
  function pick(weights) {
    const entries = Object.entries(weights);
    const total = entries.reduce((s, [, w]) => s + w, 0);
    let r = Math.random() * total;
    const out = (k) => (isNaN(Number(k)) ? k : Number(k));   // acepta claves numéricas (50, 100…) o de texto ('cb5'…)
    for (const [k, w] of entries) { r -= w; if (r < 0) return out(k); }
    return out(entries[entries.length - 1][0]);
  }

  function injectOverlays() {
    const wrap = document.createElement('div');
    wrap.innerHTML = `
      <div id="g-gate" class="g-overlay hidden">
        <div class="g-card">
          <img class="g-card-dog" src="perrito.png" alt="" draggable="false">
          <h2>${cfg.title}</h2>
          <p>${cfg.howTo}</p>
          <label for="g-name">Tu usuario de Ganamos</label>
          <input id="g-name" type="text" maxlength="24" autocomplete="off" placeholder="Escribí tu usuario">
          <div id="g-error" class="g-error">Poné tu usuario para jugar</div>
          <button id="g-ok" class="g-btn">¡Dale, a jugar!</button>
          <p class="g-note">${cfg.gateNote || 'Una jugada por día · premios de 50% a 200%'}</p>
        </div>
      </div>
      <div id="g-final" class="g-overlay hidden">
        <div class="g-card" id="g-final-card">
          <img class="g-card-dog" src="perrito.png" alt="" draggable="false">
          <h2 id="g-final-title">¡Ganaste!</h2>
          <div class="g-prize" id="g-final-prize">BONO DEL 50%</div>
          <div class="g-ticket">
            <div><span>Usuario</span><b id="g-t-user">-</b></div>
            <div><span>Fecha</span><b id="g-t-date">-</b></div>
            <div><span>Hora</span><b id="g-t-time">-</b></div>
            <div><span id="g-t-label">${cfg.scoreLabel || 'Juego'}</span><b id="g-t-score">-</b></div>
          </div>
          <button id="g-claim" class="g-claim"><span>RECLAMAR PREMIO 📸</span><small>Sacale captura y mandala acá</small></button>
          <p class="g-note">Volvé mañana para jugar de nuevo 🐶</p>
        </div>
      </div>
      <div id="g-toast" class="g-toast hidden"></div>
      <div id="g-confetti" class="g-confetti"></div>`;
    document.body.appendChild(wrap);
  }

  function showFinal(p) {
    const titles = { 200: '¡INCREÍBLE!', 150: '¡Muy bien!', 100: '¡Bien ahí!', 50: '¡Ganaste!' };
    $('g-final-title').textContent = p.title || titles[p.bonus] || '¡Ganaste!';
    // p.label permite premios que no son bono (cashback, fichas gratis…)
    $('g-final-prize').textContent = p.label || ('BONO DEL ' + p.bonus + '%');
    $('g-t-user').textContent = p.name || '-';
    $('g-t-date').textContent = fecha(p.at);
    $('g-t-time').textContent = hora(p.at);
    $('g-t-score').textContent = p.score != null ? p.score : cfg.title;
    $('g-final-card').classList.toggle('top', p.bonus === 200);
    $('g-final').classList.remove('hidden');
    if ((p.bonus === 150 || p.bonus === 200 || p.big) && !p.restored) confetti();
  }

  // Termina la jugada: guarda el resultado y muestra el cartel
  function finish({ bonus, score, label, delay = 600, extra = {} }) {
    const p = Object.assign({}, extra, { name: playerName, bonus, score, label, at: new Date().toISOString(), done: true });
    save(p);
    setTimeout(() => showFinal(p), delay);
    return p;
  }

  function toast(text, ms = 1300) {
    const t = $('g-toast');
    t.textContent = text;
    t.classList.remove('hidden');
    clearTimeout(t._h);
    t._h = setTimeout(() => t.classList.add('hidden'), ms);
  }

  function confetti() {
    const box = $('g-confetti');
    const colors = ['#AA02E5', '#E5B94E', '#ffe9a8', '#EDE9ED', '#4D1A87'];
    for (let i = 0; i < 80; i++) {
      const c = document.createElement('i');
      c.style.left = Math.random() * 100 + 'vw';
      c.style.background = colors[i % colors.length];
      c.style.animationDuration = (2 + Math.random() * 2) + 's';
      c.style.animationDelay = (Math.random() * .6) + 's';
      box.appendChild(c);
      setTimeout(() => c.remove(), 5000);
    }
  }

  function setup(c) {
    cfg = c;
    injectOverlays();
    $('g-claim').addEventListener('click', () => {
      const url = (typeof SITE_CONFIG !== 'undefined' && SITE_CONFIG.chatUrl) ? SITE_CONFIG.chatUrl : CLAIM_URL;
      window.location.href = url;
    });

    const p = load();
    if (p && p.done) { playerName = p.name || ''; p.restored = true; showFinal(p); if (c.onLocked) c.onLocked(p); return; }
    if (p && !p.done) {
      // Recargó a mitad de jugada: cuenta como jugada con lo que llevaba
      playerName = p.name || '';
      const r = c.finishFromSaved ? c.finishFromSaved(p) : { bonus: 50, score: '-' };
      const f = finish(Object.assign({ delay: 0 }, r));
      if (c.onLocked) c.onLocked(f);
      return;
    }

    const input = $('g-name');
    try { const s = localStorage.getItem('ganamosUsuario'); if (s) input.value = s; } catch (e) {}
    $('g-gate').classList.remove('hidden');
    const ok = () => {
      const name = input.value.trim();
      if (!name) { $('g-error').style.display = 'block'; input.focus(); return; }
      playerName = name;
      try { localStorage.setItem('ganamosUsuario', name); } catch (e) {}
      $('g-gate').classList.add('hidden');
      input.blur();
      c.onReady && c.onReady(name);
    };
    $('g-ok').addEventListener('click', ok);
    input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') ok(); });
    input.addEventListener('input', () => { $('g-error').style.display = 'none'; });
  }

  return { setup, save, load, pick, finish, toast, confetti, get name() { return playerName; } };
})();
