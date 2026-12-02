// ================= DIFICULTAD (cambiá estos números para ajustarla) =================
const TOTAL_DUCKS_PER_ROUND = 20;          // perritos por partida
const BONUS_TIERS = { b50: 3, b100: 6, b150: 12, b200: 17 };  // aciertos para cada bono
const CROSS_TIME_MIN = 1.8;                // segundos que tarda en cruzar (el más rápido)
const CROSS_TIME_MAX = 3.2;                // segundos que tarda en cruzar (el más lento)
const SPAWN_GAP_MIN = 500;                 // ms entre perritos (mínimo)
const SPAWN_GAP_MAX = 1100;                // ms entre perritos (máximo)
const HEIGHT_MIN = 150;                    // altura más baja donde aparecen (px)
const HEIGHT_MAX = 310;                    // altura más alta donde aparecen (px)
// =====================================================================================
const WINNING_SCORE = BONUS_TIERS.b200;

let ducksRemaining = TOTAL_DUCKS_PER_ROUND;
let ducksHitCount = 0;
let isPlaying = false;
let gameCheckInterval = null; // Intervalo de seguridad
let playerName = '';
let attemptNumber = 0;

const playerBox = document.getElementById('player-box');
const playerInput = document.getElementById('player-name');
const playerError = document.getElementById('player-error');

// Guardado en el navegador (si el navegador no deja, sigue andando igual)
function storeGet(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }
function storeSet(k,v){ try { localStorage.setItem(k,v); } catch(e){} }

const savedName = storeGet('ganamos_duckat_usuario');
if (savedName && playerInput) playerInput.value = savedName;

function escapeHtml(t){
    return String(t).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

// Fecha y hora de Argentina
function nowAR(){
    const d = new Date();
    const tz = 'America/Argentina/Buenos_Aires';
    const fecha = d.toLocaleDateString('es-AR', { timeZone: tz, day:'2-digit', month:'2-digit', year:'numeric' });
    const hora  = d.toLocaleTimeString('es-AR', { timeZone: tz, hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:false });
    return { fecha, hora };
}

if (playerInput) {
    playerInput.addEventListener('input', () => { playerError.style.display = 'none'; });
    playerInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') startGame(); });
}

const container = document.getElementById('game-container');
const introScreen = document.getElementById('intro-screen');
const gameUI = document.getElementById('game-ui');
const counterElement = document.getElementById('duck-counter');
const gameLayer = document.getElementById('ducks-layer');
const progressFill = document.getElementById('progress-fill');
const bonusPopup = document.getElementById('bonus-popup');
const startBtn = document.getElementById('start-btn');
const rifleContainer = document.querySelector('.rifle-container');
const shotAudio = document.getElementById('shot-audio');

const flashes = [
    document.querySelector('.flash-1'),
    document.querySelector('.flash-2'),
    document.querySelector('.flash-3')
];
let flashIndex = 0;

function playShotSound() {
    if (!shotAudio) return;
    shotAudio.currentTime = 0;
    shotAudio.play().catch(() => {});
}

function triggerMuzzleFlash() {
    const el = flashes[flashIndex % flashes.length];
    flashIndex = (flashIndex + 1) % flashes.length;
    if (!el) return;
    el.classList.remove('flash-on');
    void el.offsetWidth;
    el.classList.add('flash-on');
}

function updateProgressBar() {
    let percentage = (ducksHitCount / WINNING_SCORE) * 100;
    if (percentage > 100) percentage = 100;
    if (progressFill) progressFill.style.width = percentage + '%';
}

function showBonus(text) {
    if (!bonusPopup) return;
    bonusPopup.innerText = text;
    bonusPopup.classList.remove('bonus-anim');
    void bonusPopup.offsetWidth;
    bonusPopup.classList.add('bonus-anim');
}

function getResult() {
    if (ducksHitCount >= BONUS_TIERS.b200) return { title: "¡GANASTE!", bonus: "BONO 200%", level: "win" };
    if (ducksHitCount >= BONUS_TIERS.b150) return { title: "¡MUY BIEN!", bonus: "BONO 150%", level: "high" };
    if (ducksHitCount >= BONUS_TIERS.b100) return { title: "BIEN", bonus: "BONO 100%", level: "mid" };
    if (ducksHitCount >= BONUS_TIERS.b50)  return { title: "REGULAR", bonus: "BONO 50%", level: "low" };
    return { title: "¡UH, CASI!", bonus: "SIN BONO", level: "none" };
}

function renderFinalPopup({ title, bonus, level, fecha, hora }) {
    // Cambiamos la clase para que el diseño sepa que es el final
    startBtn.className = 'final-card ' + `lvl-${level}`;
    
    const isWinner = level !== 'none';
    const CFG = (typeof SITE_CONFIG !== 'undefined') ? SITE_CONFIG : {};
    const chatUrl = CFG.chatUrl || "https://www.ganamos.latino/"; // URL del botón de premio

    startBtn.innerHTML = `
        <img class="final-dog" src="assets/perrito.png" alt="" draggable="false" />
        <div class="final-title">${title}</div>
        <div class="final-bonus">${bonus}</div>

        <div class="final-ticket">
            <div><span>Usuario</span><b>${escapeHtml(playerName)}</b></div>
            <div><span>Fecha</span><b>${fecha}</b></div>
            <div><span>Hora</span><b>${hora} hs</b></div>
            <div><span>Intento</span><b>N° ${attemptNumber}</b></div>
        </div>
        
        <div class="final-actions">
            ${isWinner ? `
                <button class="btn-claim" onclick="window.location.href='${chatUrl}'">
                    <span>RECLAMAR PREMIO 📸</span>
                    <small>Sacale captura y mandala acá</small>
                </button>
                <div class="final-note">Volvé mañana por otro tiro 🐶</div>
            ` : `
                <div class="final-note">Ya usaste tu tiro de hoy. ¡Volvé mañana para jugar de nuevo!</div>
            `}
        </div>
    `;
    
    // Anulamos el onclick del contenedor padre para que no interfiera con los botones hijos
    startBtn.onclick = null;
}

function startGame() {
    // Pedir el usuario antes de jugar
    const name = (playerInput ? playerInput.value : playerName).trim();
    if (!name) {
        if (playerError) playerError.style.display = 'block';
        if (playerBox) playerBox.style.display = 'flex';
        if (playerInput) playerInput.focus();
        return;
    }
    // Una sola partida por dispositivo
    if (loadPlay()) { showSavedResult(); return; }

    playerName = name;
    storeSet('ganamos_duckat_usuario', name);

    // Número de intento (se cuenta en este dispositivo)
    attemptNumber = (parseInt(storeGet('ganamos_duckat_intentos'), 10) || 0) + 1;
    storeSet('ganamos_duckat_intentos', String(attemptNumber));
    if (playerBox) playerBox.style.display = 'none';
    savePlay({ name: playerName, attempt: attemptNumber, hits: 0, done: false });

    if (gameCheckInterval) clearInterval(gameCheckInterval);
    
    ducksRemaining = TOTAL_DUCKS_PER_ROUND;
    ducksHitCount = 0;
    isPlaying = true;

    introScreen.style.opacity = '0';
    setTimeout(() => { introScreen.style.display = 'none'; }, 500);

    container.classList.add('curtains-open');
    container.classList.add('game-active');
    gameUI.style.display = 'block';
    
    setTimeout(() => {
        gameUI.style.opacity = '1';
        if (rifleContainer) rifleContainer.style.opacity = '1';
    }, 100);

    if (counterElement) counterElement.innerText = ducksRemaining;
    updateProgressBar();
    
    // Iniciar el generador de patos
    setTimeout(spawnDuck, 1000);

    // SEGURIDAD: Revisa cada segundo si ya no quedan patos para terminar el juego
    gameCheckInterval = setInterval(() => {
        const activeDucks = document.querySelectorAll('.duck-container').length;
        if (ducksRemaining <= 0 && activeDucks === 0 && isPlaying) {
            endGame();
        }
    }, 1000);
}

function endGame(custom) {
    if (!isPlaying) return;
    isPlaying = false;
    if (gameCheckInterval) clearInterval(gameCheckInterval);

    // Limpiar patos
    document.querySelectorAll('.duck-container').forEach(d => d.remove());

    container.classList.remove('curtains-open');
    container.classList.remove('game-active');
    gameUI.style.opacity = '0';
    if (rifleContainer) rifleContainer.style.opacity = '0';

    setTimeout(() => { gameUI.style.display = 'none'; }, 500);

    setTimeout(() => {
        const result = Object.assign({}, custom || getResult(), nowAR());
        savePlay({ name: playerName, attempt: attemptNumber, hits: ducksHitCount, done: true, result });
        introScreen.style.display = 'flex';
        setTimeout(() => { introScreen.style.opacity = '1'; }, 50);
        renderFinalPopup(result);
    }, 1500);
}

function spawnDuck() {
    if (!isPlaying || ducksRemaining <= 0) return;

    ducksRemaining--;
    if (counterElement) counterElement.innerText = ducksRemaining;

    const duckContainer = document.createElement('div');
    duckContainer.classList.add('duck-container');
    duckContainer.style.bottom = (Math.floor(Math.random() * (HEIGHT_MAX - HEIGHT_MIN)) + HEIGHT_MIN) + 'px';
    const duration = Math.random() * (CROSS_TIME_MAX - CROSS_TIME_MIN) + CROSS_TIME_MIN;
    // La mitad cruza de derecha a izquierda
    if (Math.random() < 0.5) duckContainer.classList.add('from-right');
    duckContainer.style.animationDuration = duration + 's';

    duckContainer.innerHTML = `
        <div class="duck-stick"></div>
        <div class="duck-wrapper">
            <img class="dog-target" src="assets/perrito.png" alt="" draggable="false" />
        </div>
    `;

    const duckBody = duckContainer.querySelector('.duck-wrapper');
    duckBody.addEventListener('mousedown', (e) => {
        if (duckBody.classList.contains('duck-hit')) return;
        
        ducksHitCount++;
        savePlay({ name: playerName, attempt: attemptNumber, hits: ducksHitCount, done: false });
        updateProgressBar();
        
        if (ducksHitCount === BONUS_TIERS.b50)  showBonus('¡BONO 50%!');
        if (ducksHitCount === BONUS_TIERS.b100) showBonus('¡BONO 100%!');
        if (ducksHitCount === BONUS_TIERS.b150) showBonus('¡BONO 150%!');
        
        playShotSound();
        triggerMuzzleFlash();
        createExplosion(e.clientX, e.clientY);
        
        duckBody.classList.add('duck-hit');
        setTimeout(() => duckContainer.remove(), 300);

        if (ducksHitCount === BONUS_TIERS.b200) {
            showBonus('¡BONO 200%!');
            setTimeout(() => endGame(), 600);
        }
        e.stopPropagation();
    });

    gameLayer.appendChild(duckContainer);

    setTimeout(() => {
        if (duckContainer.parentNode) duckContainer.remove();
    }, duration * 1000);

    if (ducksRemaining > 0) {
        setTimeout(spawnDuck, Math.random() * (SPAWN_GAP_MAX - SPAWN_GAP_MIN) + SPAWN_GAP_MIN);
    }
}

function createExplosion(x, y) {
    const boom = document.createElement('div');
    boom.classList.add('explosion');
    boom.innerText = Math.random() < 0.5 ? '💸' : '⭐';
    boom.style.left = x + 'px';
    boom.style.top = y + 'px';
    document.body.appendChild(boom);
    setTimeout(() => boom.remove(), 500);
}

// Disparo al aire
container.addEventListener('pointerdown', (e) => {
    if (!isPlaying || e.target.closest('.duck-wrapper') || e.target.closest('#start-btn')) return;
    playShotSound();
    triggerMuzzleFlash();
}, { passive: true });

// ===== Una partida por día (se libera a las 00:00 de Argentina) =====
const PLAY_KEY = 'ganamos_duckat_partida';

function todayAR() {
    return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' });
}
function savePlay(data) { storeSet(PLAY_KEY, JSON.stringify(Object.assign({ day: todayAR() }, data))); }
function loadPlay() {
    try {
        const p = JSON.parse(storeGet(PLAY_KEY)) || null;
        // Solo cuenta la partida de hoy; la de días anteriores ya no bloquea
        return (p && p.day === todayAR()) ? p : null;
    } catch (e) { return null; }
}

// Muestra el resultado guardado (también si recargó la página a mitad de partida)
function showSavedResult() {
    let play = loadPlay();
    if (!play) return;
    if (!play.done || !play.result) {
        ducksHitCount = play.hits || 0;
        play.result = Object.assign({}, getResult(), nowAR());
        play.done = true;
        savePlay(play);
    }
    playerName = play.name || '';
    attemptNumber = play.attempt || 1;
    if (playerBox) playerBox.style.display = 'none';
    introScreen.style.display = 'flex';
    introScreen.style.opacity = '1';
    renderFinalPopup(play.result);
}

if (loadPlay()) showSavedResult();

// Marcas del medidor de bono según los aciertos configurados
(function setTicks() {
    const ticks = document.querySelectorAll('.progress-bar .tick');
    const vals = [BONUS_TIERS.b50, BONUS_TIERS.b100, BONUS_TIERS.b150, BONUS_TIERS.b200];
    ticks.forEach((t, i) => {
        if (vals[i] === undefined) return;
        t.style.left = (vals[i] / WINNING_SCORE * 100) + '%';
        const sp = t.querySelector('span'); if (sp) sp.textContent = vals[i];
    });
})();
