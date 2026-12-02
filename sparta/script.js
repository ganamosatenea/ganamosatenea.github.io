// ===================== GANAMOS · SPARTAN GLORY =====================
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const W = canvas.width, H = canvas.height;

// ================= DIFICULTAD (cambiá estos números para ajustarla) =================
const TOTAL_COLUMNAS = 15;                              // columnas por partida
const COLUMNAS_PARA = { b50: 2, b100: 5, b150: 10, b200: 15 };  // columnas para cada bono
const HUECO_INICIAL = 430;    // alto del hueco entre columnas al principio (px)
const HUECO_FINAL = 320;      // alto del hueco en la última columna (más chico = más difícil)
const VELOCIDAD_INICIAL = 6;  // velocidad de las columnas al principio
const VELOCIDAD_FINAL = 8.5;  // velocidad al final
const SEPARACION = 560;       // distancia entre columnas (px)
const GRAVEDAD = 0.42;
const SALTO = -9.6;
// =====================================================================================

const TZ_AR = 'America/Argentina/Buenos_Aires';
const NAME_KEY = 'ganamosSpartaUsuario';
const PLAY_KEY = 'ganamosSpartaPartida';
const FLOOR = 70;   // alto del piso
const STEP = 1000 / 60;

// --- Imágenes ---
const sprites = { bird: new Image(), pipe: new Image(), bg: new Image() };
sprites.bird.src = "perrito-espartano.png";
sprites.pipe.src = "columna.png";
sprites.bg.src = "fondo.jpg";
const ok = (img) => img.complete && img.naturalWidth > 0;

// --- Estado ---
// gate = pidiendo usuario · ready = esperando el primer toque · game · over · win
let current = 'gate';
let frames = 0;
let passed = 0;
let playerName = '';
let popup = { text: '', until: 0 };

function bonusFor(n) {
    if (n >= COLUMNAS_PARA.b200) return 200;
    if (n >= COLUMNAS_PARA.b150) return 150;
    if (n >= COLUMNAS_PARA.b100) return 100;
    if (n >= COLUMNAS_PARA.b50) return 50;
    return 0;
}

// --- Fondo con desplazamiento suave ---
let bgX = 0;
const bg = {
    draw() {
        if (!ok(sprites.bg)) { ctx.fillStyle = "#2a0a52"; ctx.fillRect(0, 0, W, H); return; }
        const scale = H / sprites.bg.naturalHeight;
        const sw = sprites.bg.naturalWidth * scale;
        let x = -((bgX % sw) + sw) % sw;
        for (; x < W; x += sw) ctx.drawImage(sprites.bg, x, 0, sw, H);
    },
    update(speed) { if (current === 'game') bgX += speed * 0.25; }
};

// --- Piso ---
let floorX = 0;
function drawFloor() {
    const y = H - FLOOR;
    ctx.fillStyle = "#2a0a52";
    ctx.fillRect(0, y, W, FLOOR);
    ctx.fillStyle = "#4D1A87";
    for (let x = -((floorX % 60) + 60) % 60; x < W; x += 60) ctx.fillRect(x, y + 14, 30, FLOOR - 14);
    ctx.fillStyle = "#E5B94E";
    ctx.fillRect(0, y, W, 8);
    ctx.fillStyle = "#ffe9a8";
    ctx.fillRect(0, y, W, 2);
}

// --- Perrito espartano ---
const bird = {
    x: W / 3,
    y: H / 2,
    w: 150,
    h: 192,
    r: 34,          // radio de choque (más chico que el dibujo para que sea justo)
    speed: 0,
    rotation: 0,
    flap() { this.speed = SALTO; },
    update() {
        if (current === 'ready' || current === 'gate') {
            this.y = H / 2 - 40 + 12 * Math.sin(frames / 14);
            this.rotation = 0;
            return;
        }
        if (current === 'win') { this.y += (H / 2 - this.y) * 0.05; this.rotation *= 0.9; return; }
        this.speed += GRAVEDAD;
        this.y += this.speed;
        this.rotation = Math.max(-0.35, Math.min(0.6, this.speed * 0.05));
        if (this.y - this.r <= 0) { this.y = this.r; this.speed = 0; }
        if (this.y + this.r >= H - FLOOR) {
            this.y = H - FLOOR - this.r;
            if (current === 'game') gameOver();
        }
    },
    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        if (ok(sprites.bird)) {
            ctx.shadowColor = "rgba(170,2,229,0.8)";
            ctx.shadowBlur = 18;
            ctx.drawImage(sprites.bird, -this.w / 2, -this.h / 2 - 10, this.w, this.h);
            ctx.shadowBlur = 0;
        } else {
            ctx.fillStyle = "#AA02E5"; ctx.beginPath(); ctx.arc(0, 0, this.r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }
};

// --- Columnas ---
const pipes = {
    list: [],
    w: 150,
    margin: 16,     // margen de choque a los costados de la columna
    spawned: 0,
    sinceLast: 0,
    speed: VELOCIDAD_INICIAL,
    reset() { this.list = []; this.spawned = 0; this.sinceLast = SEPARACION; this.speed = VELOCIDAD_INICIAL; },
    gapFor(i) {
        const t = TOTAL_COLUMNAS > 1 ? i / (TOTAL_COLUMNAS - 1) : 1;
        return HUECO_INICIAL + (HUECO_FINAL - HUECO_INICIAL) * t;
    },
    update() {
        if (current !== 'game') return;
        const t = Math.min(1, passed / Math.max(1, TOTAL_COLUMNAS - 1));
        this.speed = VELOCIDAD_INICIAL + (VELOCIDAD_FINAL - VELOCIDAD_INICIAL) * t;

        this.sinceLast += this.speed;
        if (this.sinceLast >= SEPARACION && this.spawned < TOTAL_COLUMNAS) {
            const gap = this.gapFor(this.spawned);
            const minY = 170, maxY = H - FLOOR - gap - 170;
            this.list.push({ x: W, y: minY + Math.random() * (maxY - minY), gap, passed: false });
            this.spawned++;
            this.sinceLast = 0;
        }

        for (let i = 0; i < this.list.length; i++) {
            const p = this.list[i];
            p.x -= this.speed;

            // Choque
            const left = p.x + this.margin - bird.r * 0.8;
            const right = p.x + this.w - this.margin + bird.r * 0.8;
            if (bird.x > left && bird.x < right) {
                if (bird.y - bird.r < p.y || bird.y + bird.r > p.y + p.gap) { gameOver(); return; }
            }

            // Pasó la columna
            if (!p.passed && p.x + this.w < bird.x - bird.r) {
                p.passed = true;
                passed++;
                savePlay({ name: playerName, passed, done: false });
                const b = bonusFor(passed);
                if (b > bonusFor(passed - 1)) { popup = { text: '¡BONO ' + b + '%!', until: frames + 60 }; }
                if (passed >= TOTAL_COLUMNAS) { win(); return; }
            }

            if (p.x + this.w < -10) { this.list.splice(i, 1); i--; }
        }
    },
    draw() {
        for (const p of this.list) {
            const topH = Math.max(p.y + 20, 300);
            const botY = p.y + p.gap;
            const botH = Math.max(H - FLOOR - botY + 20, 300);
            if (ok(sprites.pipe)) {
                // Columna de arriba (invertida, con el capitel hacia el hueco)
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.scale(1, -1);
                ctx.drawImage(sprites.pipe, 0, 0, this.w, topH);
                ctx.restore();
                // Columna de abajo
                ctx.drawImage(sprites.pipe, p.x, botY, this.w, botH);
            } else {
                ctx.fillStyle = "#4D1A87";
                ctx.fillRect(p.x, p.y - topH, this.w, topH);
                ctx.fillRect(p.x, botY, this.w, botH);
            }
        }
    }
};

// --- Textos en pantalla ---
function text(str, x, y, size, fill, stroke, italic) {
    ctx.font = `${italic ? 'italic ' : ''}800 ${size}px 'Open Sans', sans-serif`;
    ctx.textAlign = "center";
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(6, size / 8);
    ctx.strokeStyle = stroke || "#16032b";
    ctx.strokeText(str, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(str, x, y);
}

const ui = {
    draw() {
        if (current === 'game' || current === 'over' || current === 'win') {
            const b = bonusFor(passed);
            text(b ? b + '%' : '0%', W / 2, 150, 110, "#E5B94E", "#16032b");
            text('COLUMNAS ' + passed + ' / ' + TOTAL_COLUMNAS, W / 2, 205, 34, "#EDE9ED", "#16032b");
            if (frames < popup.until) {
                const k = 1 + 0.15 * Math.sin((popup.until - frames) / 4);
                ctx.save(); ctx.translate(W / 2, H * 0.36); ctx.scale(k, k);
                text(popup.text, 0, 0, 80, "#ffffff", "#4D1A87", true);
                ctx.restore();
            }
        }
        if (current === 'ready') {
            ctx.fillStyle = "rgba(17,7,32,0.45)";
            ctx.fillRect(0, 0, W, H);
            text('SPARTAN GLORY', W / 2, 280, 76, "#ffffff", "#16032b", true);
            text('¡Tocá para volar!', W / 2, H / 2 + 170, 52, "#E5B94E", "#16032b");
            text('Pasá entre las columnas', W / 2, H / 2 + 230, 34, "#EDE9ED", "#16032b");
            text(`${COLUMNAS_PARA.b50} = 50% · ${COLUMNAS_PARA.b100} = 100% · ${COLUMNAS_PARA.b150} = 150% · ${COLUMNAS_PARA.b200} = 200%`,
                W / 2, H / 2 + 285, 28, "#ffe9a8", "#16032b");
        }
    }
};

// --- Fin de partida ---
function gameOver() {
    if (current !== 'game') return;
    current = 'over';
    finish();
}
function win() {
    current = 'win';
    finish();
}
function finish() {
    const play = { name: playerName, passed, bonus: bonusFor(passed), at: new Date().toISOString(), done: true };
    savePlay(play);
    setTimeout(() => showFinal(play), 900);
}

function showFinal(play) {
    const won = play.bonus > 0;
    const d = new Date(play.at);
    document.getElementById('final-title').textContent =
        play.bonus >= 200 ? '¡VICTORIA!' : (won ? '¡Bien hecho!' : '¡Uh, casi!');
    document.getElementById('final-prize').textContent = won ? 'BONO DEL ' + play.bonus + '%' : 'SIN BONO';
    document.getElementById('ticket-user').textContent = play.name || '-';
    document.getElementById('ticket-date').textContent =
        d.toLocaleDateString('es-AR', { timeZone: TZ_AR, day: '2-digit', month: '2-digit', year: 'numeric' });
    document.getElementById('ticket-time').textContent =
        d.toLocaleTimeString('es-AR', { timeZone: TZ_AR, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }) + ' hs';
    document.getElementById('ticket-score').textContent = play.passed + ' / ' + TOTAL_COLUMNAS;
    document.getElementById('claim-btn').style.display = won ? 'flex' : 'none';
    document.getElementById('final-note').textContent = won
        ? 'Volvé mañana por otra partida 🛡️'
        : 'Ya jugaste hoy. ¡Volvé mañana para intentarlo de nuevo!';
    const modal = document.getElementById('final-modal');
    modal.querySelector('.card').classList.toggle('lost', !won);
    modal.classList.remove('hidden');
}

document.getElementById('claim-btn').addEventListener('click', () => {
    const url = (typeof SITE_CONFIG !== 'undefined' && SITE_CONFIG.chatUrl) ? SITE_CONFIG.chatUrl : 'https://www.ganamos.latino/';
    window.location.href = url;
});

// --- Una partida por día (se libera a las 00:00 de Argentina) ---
function todayAR() { return new Date().toLocaleDateString('en-CA', { timeZone: TZ_AR }); }
function savePlay(data) {
    try { localStorage.setItem(PLAY_KEY, JSON.stringify(Object.assign({ day: todayAR() }, data))); } catch (e) {}
}
function loadPlay() {
    try {
        const p = JSON.parse(localStorage.getItem(PLAY_KEY)) || null;
        return (p && p.day === todayAR()) ? p : null;
    } catch (e) { return null; }
}

// --- Usuario ---
const gate = document.getElementById('player-gate');
const nameInput = document.getElementById('player-name');
const nameError = document.getElementById('player-error');
try { const s = localStorage.getItem(NAME_KEY); if (s) nameInput.value = s; } catch (e) {}
nameInput.addEventListener('input', () => { nameError.style.display = 'none'; });
nameInput.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') confirmName(); });
document.getElementById('player-ok').addEventListener('click', (e) => { e.stopPropagation(); confirmName(); });

function confirmName() {
    const name = nameInput.value.trim();
    if (!name) { nameError.style.display = 'block'; nameInput.focus(); return; }
    playerName = name;
    try { localStorage.setItem(NAME_KEY, name); } catch (e) {}
    gate.classList.add('hidden');
    nameInput.blur();
    current = 'ready';
}

// --- Control ---
function action(evt) {
    if (evt.target && evt.target.closest && evt.target.closest('.overlay')) return;
    if (evt.type === 'touchstart') evt.preventDefault();
    if (current === 'ready') {
        // Arranca la partida: desde acá ya cuenta como jugada del día
        savePlay({ name: playerName, passed: 0, done: false });
        passed = 0;
        pipes.reset();
        bird.speed = 0;
        current = 'game';
        bird.flap();
    } else if (current === 'game') {
        bird.flap();
    }
}
window.addEventListener("keydown", (e) => {
    if (e.code === "Space" || e.code === "ArrowUp") { e.preventDefault(); action(e); }
});
canvas.addEventListener("mousedown", action);
canvas.addEventListener("touchstart", action, { passive: false });

// --- Bucle con paso fijo (misma velocidad en cualquier pantalla: 60, 90 o 120 Hz) ---
let last = performance.now(), acc = 0;
function loop(now) {
    acc += Math.min(100, now - last);
    last = now;
    while (acc >= STEP) {
        pipes.update();
        bird.update();
        bg.update(pipes.speed);
        if (current === 'game') floorX += pipes.speed;
        frames++;
        acc -= STEP;
    }
    bg.draw();
    pipes.draw();
    drawFloor();
    bird.draw();
    ui.draw();
    requestAnimationFrame(loop);
}

// --- Inicio ---
(function init() {
    const p = loadPlay();
    if (p) {
        // Ya jugó hoy (o recargó a mitad de partida): muestra su resultado
        gate.classList.add('hidden');
        passed = p.passed || 0;
        playerName = p.name || '';
        current = 'over';
        if (!p.done) {
            p.bonus = bonusFor(passed);
            p.at = new Date().toISOString();
            p.done = true;
            savePlay(p);
        }
        showFinal(p);
    }
    const start = () => requestAnimationFrame((t) => { last = t; loop(t); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); else start();
})();
