// --- LÓGICA PANTALLA DE CARGA ---
window.addEventListener('DOMContentLoaded', () => {
    const loaderScreen = document.querySelector('#loader-screen');
    const progressBar = document.querySelector('#progress-bar');
    const loaderText = document.querySelector('#loader-text');

    let progress = 0;
    const interval = setInterval(() => {
        progress += Math.floor(Math.random() * 12) + 5; // Incremento aleatorio fluido

        if (progress >= 100) {
            progress = 100;
            clearInterval(interval);

            // Oculta la pantalla de carga pasados unos ms cuando llega al 100%
            setTimeout(() => {
                loaderScreen.classList.add('fade-out');
            }, 400);
        }

        progressBar.style.width = `${progress}%`;
        loaderText.textContent = `Cargando el juego... ${progress}%`;
    }, 120);
});

// --- RESTO DEL CÓDIGO DE TU JUEGO ---
const holes = document.querySelectorAll('.hole');
const scoreDisplay = document.querySelector('#score');
const timeLeftDisplay = document.querySelector('#time-left');
const startButton = document.querySelector('#start-btn');

// Elementos de notificaciones y carteles
const bonusToast = document.querySelector('#bonus-toast');
const bonusText = document.querySelector('#bonus-text');

const finalModal = document.querySelector('#final-modal');
const finalTitle = document.querySelector('#final-title');
const finalMessage = document.querySelector('#final-message');
const claimBtn = document.querySelector('#claim-btn');
const playerBox = document.querySelector('#player-box');
const playerInput = document.querySelector('#player-name');
const playerError = document.querySelector('#player-error');

const TZ_AR = 'America/Argentina/Buenos_Aires';
const NAME_KEY = 'ganamosToposUsuario';
let playerName = '';

try { const saved = localStorage.getItem(NAME_KEY); if (saved) playerInput.value = saved; } catch (e) {}
playerInput.addEventListener('input', () => { playerError.style.display = 'none'; });
playerInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') startButton.click(); });

let score = 0;
let currentTime = 15;
let activeHole = null;
let gameTimeout = null;
let moleTimeout = null;
let countDownTimerId = null;
let toastTimeout = null;
let isPlaying = false;

// ================= DIFICULTAD (cambiá estos números para ajustarla) =================
const TOPOS_PARA = { b50: 3, b100: 6, b150: 11, b200: 16 };  // topos para cada bono
const TOPO_VISIBLE_MIN = 650;    // ms que el topo queda afuera (mínimo)
const TOPO_VISIBLE_MAX = 1000;   // ms que el topo queda afuera (máximo)
const PAUSA_SI_ESCAPA = 300;     // ms hasta el próximo topo si se escapó
const PAUSA_SI_ACIERTA = 250;    // ms hasta el próximo topo si le pegaste
// =====================================================================================

const bonusMilestones = [
    { target: TOPOS_PARA.b50, percent: 50, text: '¡Bono de 50%!' },
    { target: TOPOS_PARA.b100, percent: 100, text: '¡Bono de 100%!' },
    { target: TOPOS_PARA.b150, percent: 150, text: '¡Bono de 150%!' },
    { target: TOPOS_PARA.b200, percent: 200, text: '¡Bono de 200%!' }
];
let currentBonusIndex = 0;

function getRandomHole() {
    const index = Math.floor(Math.random() * holes.length);
    const hole = holes[index];
    if (hole === activeHole) {
        return getRandomHole();
    }
    return hole;
}

function getRandomTime(min, max) {
    return Math.round(Math.random() * (max - min) + min);
}

function popUpMole() {
    if (!isPlaying) return;

    const hole = getRandomHole();
    activeHole = hole;
    hole.classList.add('mole');

    const displayTime = getRandomTime(TOPO_VISIBLE_MIN, TOPO_VISIBLE_MAX);

    moleTimeout = setTimeout(() => {
        hole.classList.remove('mole');
        activeHole = null;

        if (isPlaying) {
            gameTimeout = setTimeout(popUpMole, PAUSA_SI_ESCAPA);
        }
    }, displayTime);
}

function showBonusNotice(message) {
    bonusText.textContent = message;
    bonusToast.classList.remove('hidden');

    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
        bonusToast.classList.add('hidden');
    }, 1200);
}

function getAchievedBonusPercentage() {
    if (score >= TOPOS_PARA.b200) return 200;
    if (score >= TOPOS_PARA.b150) return 150;
    if (score >= TOPOS_PARA.b100) return 100;
    if (score >= TOPOS_PARA.b50) return 50;
    return 0;
}

holes.forEach(hole => {
    hole.addEventListener('click', () => {
        if (hole === activeHole && isPlaying) {
            score++;
            scoreDisplay.textContent = score;
            savePlay({ name: playerName, score, done: false });

            hole.classList.remove('mole');
            activeHole = null;
            clearTimeout(moleTimeout);

            if (currentBonusIndex < bonusMilestones.length && score === bonusMilestones[currentBonusIndex].target) {
                const milestone = bonusMilestones[currentBonusIndex];
                showBonusNotice(milestone.text);
                currentBonusIndex++;

                if (milestone.percent === 200) {
                    endGame();
                    return;
                }
            }

            if (isPlaying) {
                gameTimeout = setTimeout(popUpMole, PAUSA_SI_ACIERTA);
            }
        }
    });
});

function countDown() {
    currentTime--;
    timeLeftDisplay.textContent = currentTime;

    if (currentTime <= 0) {
        endGame();
    }
}

function endGame() {
    isPlaying = false;
    clearInterval(countDownTimerId);
    clearTimeout(moleTimeout);
    clearTimeout(gameTimeout);

    holes.forEach(hole => hole.classList.remove('mole'));
    activeHole = null;

    const play = { name: playerName, score, bonus: getAchievedBonusPercentage(), at: new Date().toISOString(), done: true };
    savePlay(play);
    showFinal(play);
}

// Muestra el cartel final (al terminar y al volver a entrar el mismo día)
function showFinal(play) {
    const won = play.bonus > 0;
    const formattedDate = new Date(play.at).toLocaleDateString('es-AR', { timeZone: TZ_AR, day: '2-digit', month: '2-digit', year: 'numeric' });
    const formattedTime = new Date(play.at).toLocaleTimeString('es-AR', { timeZone: TZ_AR, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

    finalTitle.textContent = won ? '¡Ganaste!' : '¡Uh, casi!';
    finalMessage.textContent = won ? `BONO DEL ${play.bonus}%` : 'SIN BONO';
    document.querySelector('#ticket-user').textContent = play.name || '-';
    document.querySelector('#ticket-date').textContent = formattedDate;
    document.querySelector('#ticket-time').textContent = formattedTime + ' hs';
    document.querySelector('#ticket-score').textContent = play.score;
    claimBtn.style.display = won ? 'flex' : 'none';
    finalNote.textContent = won ? 'Volvé mañana por otra partida 🐹' : 'Ya jugaste hoy. ¡Volvé mañana para intentarlo de nuevo!';
    finalModal.classList.toggle('no-bonus', !won);
    finalModal.classList.remove('hidden');

    // Ya jugó hoy: no se puede volver a jugar hasta mañana
    startButton.disabled = true;
    startButton.textContent = 'Volvé mañana';
    playerBox.style.display = 'none';
}

startButton.addEventListener('click', () => {
    if (isPlaying) return;
    if (loadPlay()) { showSavedResult(); return; }
    const name = playerInput.value.trim();
    if (!name) {
        playerError.style.display = 'block';
        playerInput.focus();
        return;
    }
    playerName = name;
    try { localStorage.setItem(NAME_KEY, name); } catch (e) {}
    playerBox.style.display = 'none';
    savePlay({ name: playerName, score: 0, done: false });

    score = 0;
    currentTime = 15;
    currentBonusIndex = 0;
    isPlaying = true;

    scoreDisplay.textContent = score;
    timeLeftDisplay.textContent = currentTime;
    startButton.disabled = true;
    
    bonusToast.classList.add('hidden');
    finalModal.classList.add('hidden');

    popUpMole();
    countDownTimerId = setInterval(countDown, 1000);
});

// ===== Una partida por día (se libera a las 00:00 de Argentina) =====
const PLAY_KEY = 'ganamosToposPartida';
const finalNote = document.querySelector('#final-note');

function todayAR() {
    return new Date().toLocaleDateString('en-CA', { timeZone: TZ_AR });
}
function savePlay(data) {
    try { localStorage.setItem(PLAY_KEY, JSON.stringify(Object.assign({ day: todayAR() }, data))); } catch (e) {}
}
function loadPlay() {
    try {
        const p = JSON.parse(localStorage.getItem(PLAY_KEY)) || null;
        return (p && p.day === todayAR()) ? p : null;
    } catch (e) { return null; }
}

// Si recargó a mitad de partida, cuenta como jugada con los topos que llevaba
function showSavedResult() {
    const p = loadPlay();
    if (!p) return;
    if (!p.done) {
        score = p.score || 0;
        p.bonus = getAchievedBonusPercentage();
        p.at = new Date().toISOString();
        p.done = true;
        savePlay(p);
    }
    showFinal(p);
}

if (loadPlay()) showSavedResult();
