// =========================================
// LÓGICA DE PANTALLA DE CARGA, SONIDO Y TRIDENTES
// =========================================
document.addEventListener("DOMContentLoaded", () => {
    const loadingScreen = document.getElementById('loading-screen');
    const barFill = document.getElementById('loading-bar-fill');
    const loadingText = document.getElementById('loading-text');
    const enterBtn = document.getElementById('enter-btn');
    const barContainer = document.querySelector('.loading-bar-container');
    const bgIconContainer = document.querySelector('.loading-bg-icons');

    const startSound = new Audio('sonido1.mp3'); 
    startSound.volume = 0.5;

    if (bgIconContainer) {
        bgIconContainer.innerHTML = ''; 
        const numIcons = 40; 
        for (let i = 0; i < numIcons; i++) {
            const span = document.createElement('span');
            span.textContent = Math.random() < 0.7 ? "♠" : "★";
            span.style.left = Math.random() * 100 + '%';
            span.style.top = Math.random() * 100 + '%';
            const randomSize = 20 + Math.random() * 40; 
            span.style.fontSize = `${randomSize}px`;
            const randomDuration = 6 + Math.random() * 6; 
            const randomDelay = Math.random() * 5; 
            span.style.animationDuration = `${randomDuration}s`;
            span.style.animationDelay = `-${randomDelay}s`;
            bgIconContainer.appendChild(span);
        }
    }

    let progress = 0;
    const interval = setInterval(() => {
        progress += Math.random() * 4; 
        if (progress > 100) progress = 100;
        if (barFill) barFill.style.width = `${progress}%`;

        if (progress === 100) {
            clearInterval(interval);
            setTimeout(() => {
                if (barContainer) barContainer.style.display = 'none';
                if (loadingText) loadingText.style.display = 'none';
                
                if (enterBtn) {
                    const playerBox = document.getElementById('player-box');
                    const playerInput = document.getElementById('player-name');
                    const playerError = document.getElementById('player-error');
                    const yaJugo = window.GANAMOS_RULETA && window.GANAMOS_RULETA.isLockedToday();

                    // Pedir usuario (si ya jugó hoy, entra directo a ver su premio)
                    if (!yaJugo && playerBox) {
                        playerBox.style.display = 'flex';
                        const saved = window.GANAMOS_RULETA ? window.GANAMOS_RULETA.getName() : '';
                        if (saved && playerInput) playerInput.value = saved;
                        if (playerInput) {
                            playerInput.addEventListener('input', () => { if (playerError) playerError.style.display = 'none'; });
                            playerInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') enterBtn.click(); });
                        }
                    }

                    enterBtn.style.display = 'inline-block'; 
                    enterBtn.addEventListener('click', () => {
                        if (!yaJugo && playerInput) {
                            const name = playerInput.value.trim();
                            if (!name) {
                                if (playerError) playerError.style.display = 'block';
                                playerInput.focus();
                                return;
                            }
                            if (window.GANAMOS_RULETA) window.GANAMOS_RULETA.setName(name);
                        }
                        startSound.play().catch(e => console.log("Audio error:", e));
                        if (loadingScreen) {
                            loadingScreen.classList.add('fade-out');
                            setTimeout(() => loadingScreen.style.display = 'none', 600);
                        }
                    });
                } else {
                    if (loadingScreen) loadingScreen.style.display = 'none';
                }
            }, 500); 
        }
    }, 80);
});

// =========================================
// LÓGICA DE LA RULETA (CON PROBABILIDADES)
// =========================================
(function () {
  const prizes = [
      "PREMIO A ELECCIÓN", // Indice 0
      "3000 FICHAS",       // Indice 1
      "PREMIO SORPRESA",   // Indice 2
      "100% BONO DOBLE",   // Indice 3
      "200% BONO DOBLE",   // Indice 4
      "OTRO INTENTO",      // Indice 5
      "150% BONO DOBLE",   // Indice 6
      "1500 FICHAS",       // Indice 7
      "CASHBACK 10%"       // Indice 8 (nuevo)
  ];

  // --- CONFIGURACIÓN DE PROBABILIDAD (Suman 100 idealmente) ---
  // ================= DIFICULTAD: probabilidad de cada premio (suman 100) =================
  const prizeWeights = [
      2,   // 0. PREMIO A ELECCIÓN (2%)
      1,   // 1. 3000 FICHAS (1%)
      15,  // 2. PREMIO SORPRESA (15%)
      29,  // 3. 100% BONO DOBLE (29% - el más común)
      3,   // 4. 200% BONO DOBLE (3% - difícil)
      30,  // 5. OTRO INTENTO (30%)
      12,  // 6. 150% BONO DOBLE (12%)
      2,   // 7. 1500 FICHAS (2%)
      6    // 8. CASHBACK 10% (6%)
  ];
  // -----------------------------------------------------------

  const emojis = ["\uD83C\uDF1F", "\uD83C\uDFB0", "\uD83C\uDF81", "\u26A1", "\uD83D\uDD25", "\uD83D\uDC40", "\u2728", "\uD83D\uDCB0", "\uD83C\uDF40"];
  // Gajos violeta Ganamos (alternando claro / oscuro)
  const orangeTones = ['#AA02E5', '#4D1A87', '#A619E1', '#3a0d6e', '#B42CF0', '#4D1A87', '#9A12D8', '#2a0a52', '#7a10b8'];

  let lightsOn = true;
  let isSpinning = false;
  let size = 0, cx = 0, cy = 0, radius = 0;

  const centerLogoImg = new Image();
  centerLogoImg.src = 'logo1.png';
  let logoLoaded = false;
  centerLogoImg.onload = () => { logoLoaded = true; };

  const LOCK_KEY = 'ganamos_ruleta_dia';
  const PRIZE_KEY = 'ganamos_ruleta_premio';
  const TIME_KEY = 'ganamos_ruleta_hora';
  const NAME_KEY = 'ganamos_ruleta_usuario';
  const TZ_AR = 'America/Argentina/Buenos_Aires';
  const CFG = (typeof SITE_CONFIG !== 'undefined') ? SITE_CONFIG : {};
  const CLAIM_URL = CFG.chatUrl || 'https://ganamos.latino/';

  // Día en hora de Argentina (AAAA-MM-DD)
  function todayKey() { return new Date().toLocaleDateString('en-CA', { timeZone: TZ_AR }); }
  function fechaAR(iso) { return new Date(iso).toLocaleDateString('es-AR', { timeZone: TZ_AR, day:'2-digit', month:'2-digit', year:'numeric' }); }
  function horaAR(iso) { return new Date(iso).toLocaleTimeString('es-AR', { timeZone: TZ_AR, hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:false }) + ' hs'; }
  function getName() { try { return localStorage.getItem(NAME_KEY) || ''; } catch (e) { return ''; } }
  function setName(n) { try { localStorage.setItem(NAME_KEY, n); } catch (e) {} }
  function lockForToday() { try { localStorage.setItem(LOCK_KEY, todayKey()); } catch (e) { } }
  function isLockedToday() { try { const lastDate = localStorage.getItem(LOCK_KEY); return lastDate === todayKey(); } catch (e) { return false } }
  function savePrizeDetails(p, t) { try { localStorage.setItem(PRIZE_KEY, p); localStorage.setItem(TIME_KEY, t); } catch (e) {} }
  function getSavedPrize() { try { return { name: localStorage.getItem(PRIZE_KEY), time: localStorage.getItem(TIME_KEY) }; } catch (e) { return null; } }
  function clearSavedData() { try { localStorage.removeItem(PRIZE_KEY); localStorage.removeItem(TIME_KEY); } catch (e) {} }

  // Para que la pantalla de carga sepa si ya jugó y guarde el usuario
  window.GANAMOS_RULETA = { isLockedToday, getName, setName };
  
  function shade(hex, percent) {
    const f = hex.slice(1), t = percent<0?0:255, p = Math.abs(percent)/100;
    const R = parseInt(f.substring(0,2),16), G = parseInt(f.substring(2,4),16), B = parseInt(f.substring(4,6),16);
    return `rgb(${Math.round((t-R)*p)+R},${Math.round((t-G)*p)+G},${Math.round((t-B)*p)+B})`;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('wheel-canvas');
    const rotor = document.getElementById('wheel-rotor');
    const spinBtn = document.getElementById('spin-btn');
    const modal = document.getElementById('prize-modal');
    const prizeText = document.getElementById('prize-text');
    const prizeTitle = document.getElementById('prize-title');
    const closeModal = document.getElementById('close-modal');
    const tryAgainBtn = document.getElementById('try-again-btn');
    const pointer = document.querySelector('.pointer');
    const dateEl = document.getElementById('prize-date');

    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    function updateDimensions() {
      if (isSpinning) return;
      const rect = canvas.getBoundingClientRect();
      const cssWidth = rect.width || 340; 
      const dpr = window.devicePixelRatio || 1;
      canvas.width = cssWidth * dpr; canvas.height = cssWidth * dpr;
      canvas.style.width = cssWidth + 'px'; canvas.style.height = cssWidth + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      size = cssWidth; cx = size/2; cy = size/2; radius = (size/2)-10;
      drawWheel();
    }

    function drawLightOn(x, y, r) {
      const radial = ctx.createRadialGradient(x-r/3, y-r/3, 1, x, y, r);
      radial.addColorStop(0, '#fff'); radial.addColorStop(1, '#E5B94E');
      ctx.beginPath(); ctx.fillStyle = radial; ctx.arc(x, y, r, 0, Math.PI*2); ctx.fill();
    }
    function drawLightOff(x, y, r) {
      ctx.beginPath(); ctx.fillStyle = '#4D1A87'; ctx.arc(x, y, r, 0, Math.PI*2); ctx.fill();
    }
    function drawCenterKnob(x, y, r) {
      const g = ctx.createLinearGradient(x-r, y-r, x+r, y+r);
      g.addColorStop(0, '#fff6d6'); g.addColorStop(0.5, '#E5B94E'); g.addColorStop(1, '#8a6417');
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI*2); ctx.fillStyle = g; ctx.fill();
      const inner = ctx.createRadialGradient(x, y - r*0.3, 2, x, y, r*0.72);
      inner.addColorStop(0, '#fff6d6'); inner.addColorStop(0.7, '#ffe9a8'); inner.addColorStop(1, '#E5B94E');
      ctx.beginPath(); ctx.arc(x, y, r*0.72, 0, Math.PI*2); ctx.fillStyle = inner; ctx.fill();
      if (logoLoaded) {
          const logoSize = r * 1.3; 
          ctx.drawImage(centerLogoImg, x - logoSize / 2, y - logoSize / 2, logoSize, logoSize);
      }
    }
    function drawSegmentTextCurved(text, startAngle, endAngle, rad) {
        if (!text) return;
        ctx.save(); ctx.fillStyle = '#ffe9a8'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 3;
        const arcLength = rad * (endAngle - startAngle);
        let fontSize = Math.floor(rad * 0.12); 
        ctx.font = `800 ${fontSize}px 'Open Sans', sans-serif`;
        while (ctx.measureText(text).width > arcLength * 0.85 && fontSize > 8) {
             fontSize--; ctx.font = `800 ${fontSize}px 'Open Sans', sans-serif`;
        }
        const totalTextWidth = ctx.measureText(text).width;
        let currentAngle = (startAngle + (endAngle - startAngle)/2) - (totalTextWidth/rad)/2;
        for (let i = 0; i < text.length; i++) {
            const char = text[i]; const charWidth = ctx.measureText(char).width;
            ctx.save(); ctx.translate(cx, cy); ctx.rotate(currentAngle + (charWidth/rad)/2);
            ctx.translate(rad, 0); ctx.rotate(Math.PI/2); ctx.fillText(char, 0, 0); ctx.restore();
            currentAngle += charWidth / rad;
        }
        ctx.restore();
    }
    function drawEmojiCentered(emoji, startAngle, endAngle, rad) {
        if (!emoji) return;
        const fontSize = Math.floor(radius * 0.15); 
        ctx.save();
        ctx.font = `${fontSize}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const midAngle = startAngle + (endAngle - startAngle)/2;
        ctx.translate(cx, cy); ctx.rotate(midAngle); ctx.translate(rad, 0); ctx.rotate(Math.PI/2);
        ctx.fillText(emoji, 0, 0); ctx.restore();
    }

    function drawWheel() {
      ctx.clearRect(0, 0, size, size);
      const len = prizes.length; const segmentAngle = (2 * Math.PI) / len;
      const rimOuter = radius + 8, rimInner = radius;
      
      const g = ctx.createLinearGradient(0, cy - rimOuter, 0, cy + rimOuter);
      g.addColorStop(0, '#fff6d6'); g.addColorStop(0.5, '#E5B94E'); g.addColorStop(1, '#8a6417');
      ctx.beginPath(); ctx.arc(cx, cy, rimOuter, 0, Math.PI*2); ctx.fillStyle = g; ctx.fill();
      ctx.beginPath(); ctx.arc(cx, cy, rimInner, 0, Math.PI*2); ctx.fillStyle = '#8a6417'; ctx.fill();

      const segOuter = radius - 2;
      for (let i = 0; i < len; i++) {
        const start = -Math.PI/2 - segmentAngle/2 + i * segmentAngle; 
        const end = start + segmentAngle;
        
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, segOuter, start, end); ctx.closePath();
        const fillColor = orangeTones[i % orangeTones.length];
        const segG = ctx.createLinearGradient(cx + Math.cos(start+segmentAngle/2)*segOuter, cy + Math.sin(start+segmentAngle/2)*segOuter, cx, cy);
        segG.addColorStop(0, shade(fillColor, -10)); segG.addColorStop(1, shade(fillColor, 10));
        ctx.fillStyle = segG; ctx.fill();
        ctx.strokeStyle = 'rgba(229,185,78,0.55)'; ctx.lineWidth = 2; ctx.stroke();
        drawSegmentTextCurved(prizes[i], start, end, segOuter * 0.85);
        drawEmojiCentered(emojis[i], start, end, segOuter * 0.65);
      }
      const lights = 12;
      for (let i = 0; i < lights; i++) {
        const ang = -Math.PI/2 + (i/lights)*Math.PI*2;
        const lx = cx + Math.cos(ang)*(rimOuter-5), ly = cy + Math.sin(ang)*(rimOuter-5);
        if (lightsOn ? (i%2===0) : (i%2!==0)) drawLightOn(lx, ly, 5); else drawLightOff(lx, ly, 5);
      }
      drawCenterKnob(cx, cy, radius * 0.20 * 2.2);
    }

    // --- FUNCIÓN PARA ELEGIR PREMIO SEGÚN PESO ---
    function getWeightedRandomIndex() {
        // Sumamos todos los pesos
        const totalWeight = prizeWeights.reduce((a, b) => a + b, 0);
        // Elegimos un número al azar entre 0 y el total
        let random = Math.random() * totalWeight;
        
        // Recorremos para ver dónde cae
        for (let i = 0; i < prizeWeights.length; i++) {
            if (random < prizeWeights[i]) {
                return i;
            }
            random -= prizeWeights[i];
        }
        return 0; // Fallback
    }

    // 4. LÓGICA DE GIRO (AHORA CON ÁNGULO CALCULADO)
    function spin() {
      if (isSpinning) return;
      if (isLockedToday()) { alert('Ya usaste tu giro de hoy. ¡Volvé mañana!'); return; }
      isSpinning = true; spinBtn.disabled = true;

      // 1. Decidimos el premio YA MISMO usando las probabilidades
      const targetIndex = getWeightedRandomIndex();
      
      // 2. Calculamos el ángulo exacto para caer en ese premio
      // Queremos que el premio 'targetIndex' termine arriba (en -90 grados visuales, o 0 grados logicos)
      // Cada gajo mide 360/8 = 45 grados.
      const segmentDeg = 360 / prizes.length;
      
      // El centro del gajo 'i' está en i * segmentDeg.
      // Para que ese gajo llegue arriba (0 grados relativos), hay que girar (360 - i*segmentDeg).
      // Le agregamos 5 vueltas completas (360*5) para emoción.
      // Le agregamos un pequeño aleatorio (-20 a +20 grados) para que no caiga siempre en el centro exacto del gajo.
      
      const randomOffset = (Math.random() * (segmentDeg * 0.8)) - (segmentDeg * 0.4); 
      const targetRotation = (360 * 5) + (360 - (targetIndex * segmentDeg)) + randomOffset;

      if (rotor) {
        rotor.style.transition = 'transform 5s cubic-bezier(.14,.99,.38,1)';
        rotor.style.transform = `rotate(${targetRotation}deg)`;
        
        const onEnd = () => { 
            rotor.removeEventListener('transitionend', onEnd); 
            finalizeRotation(targetRotation, targetIndex); // Pasamos el índice que ya elegimos
        };
        rotor.addEventListener('transitionend', onEnd);
      }
    }

    function finalizeRotation(stopAt, knownIndex) {
      const finalDeg = stopAt % 360;
      if (rotor) { rotor.style.transition = 'none'; rotor.style.transform = `rotate(${finalDeg}deg)`; }
      
      const prize = prizes[knownIndex];
      
      if (pointer) { pointer.classList.remove('bounce'); void pointer.offsetWidth; pointer.classList.add('bounce'); }
      const rect = rotor.getBoundingClientRect();
      launchConfetti(rect.left + rect.width/2, rect.top);
      playWinSound();
      showPrizeModal(prize);
    }

    function showPrizeModal(prize, savedTime = null) {
        const prizeNormalized = String(prize || '').trim().toLowerCase();
        const isTryAgain = prizeNormalized.startsWith('otro intento');
        const alreadyPlayed = !!savedTime;
        if (prizeTitle) prizeTitle.textContent = isTryAgain ? '¡Seguí intentando!' : (alreadyPlayed ? 'Ya giraste hoy' : '¡Ganaste!');
        if (prizeText) prizeText.textContent = isTryAgain ? '¡Tenés otra oportunidad!' : prize;

        let timeString = savedTime;
        if (!timeString && !isTryAgain) timeString = new Date().toISOString();

        const ticket = document.getElementById('prize-ticket');
        const note = document.getElementById('prize-note');
        if (ticket) ticket.style.display = isTryAgain ? 'none' : 'grid';
        if (note) note.style.display = isTryAgain ? 'none' : 'block';
        if (!isTryAgain) {
            const u = document.getElementById('ticket-user');
            const f = document.getElementById('ticket-date');
            const h = document.getElementById('ticket-time');
            if (u) u.textContent = getName() || '-';
            const d = new Date(timeString);
            if (!isNaN(d)) { if (f) f.textContent = fechaAR(timeString); if (h) h.textContent = horaAR(timeString); }
        }

        if (!isTryAgain) { lockForToday(); savePrizeDetails(prize, timeString); }

        // --- ACÁ EMPIEZAN LOS CAMBIOS DE BOTONES ---
        if (isTryAgain) {
            if (tryAgainBtn) { 
                tryAgainBtn.style.display = 'inline-block'; 
                tryAgainBtn.disabled = false; 
                tryAgainBtn.onclick = () => { modal.classList.add('hidden'); setTimeout(spin, 200); }; 
            }
            if (closeModal) {
                closeModal.style.display = 'none';
                // Si es "Otro Intento" y lo cierran por X motivo, que vuelva a la ruleta
                closeModal.onclick = () => modal.classList.add('hidden'); 
            }
        } else {
            if (tryAgainBtn) tryAgainBtn.style.display = 'none';
            if (closeModal) { 
                closeModal.style.display = 'flex'; 
                
                // Botón dorado de reclamar
                closeModal.classList.add('btn-claim');
                closeModal.innerHTML = '<span>RECLAMAR PREMIO 📸</span><small>Sacale captura y mandala acá</small>'; 
                closeModal.onclick = () => { window.location.href = CLAIM_URL; };
            }
        }
        // --- FIN DE CAMBIOS DE BOTONES ---

        if (modal) modal.classList.remove('hidden');
        isSpinning = false;
        if (isTryAgain && spinBtn) spinBtn.disabled = false;
    }

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    
    if (spinBtn) {
        spinBtn.addEventListener('click', spin);
        if (isLockedToday()) {
            spinBtn.disabled = true;
            const savedData = getSavedPrize();
            if (savedData && savedData.name) showPrizeModal(savedData.name, savedData.time);
        } else {
            spinBtn.disabled = false;
            clearSavedData();
        }
    }
    
    // --- ESTA LÍNEA DEBE ESTAR COMENTADA O BORRADA ---
    // if (closeModal) closeModal.addEventListener('click', () => modal.classList.add('hidden')); 
    // ---------------------------------------------------
    
    setInterval(() => { lightsOn = !lightsOn; drawWheel(); }, 500);
    if (document.fonts) document.fonts.ready.then(drawWheel);
  });

  function launchConfetti(x, y) {
      const c = document.createElement('canvas');
      c.style.position='fixed'; c.style.inset='0'; c.style.pointerEvents='none'; c.style.zIndex='9999';
      document.body.appendChild(c);
      const ctx = c.getContext('2d');
      c.width = window.innerWidth; c.height = window.innerHeight;
      const particles = Array.from({length: 80}, () => ({ x: x, y: y, vx: (Math.random()-0.5)*10, vy: (Math.random()-1)*10 - 5, color: ['#AA02E5','#E5B94E','#ffe9a8','#EDE9ED','#4D1A87'][Math.floor(Math.random()*5)], life: 100 }));
      function step() {
          ctx.clearRect(0,0,c.width,c.height);
          particles.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.5; p.life--; ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, 8, 8); });
          if(particles.some(p => p.life > 0)) requestAnimationFrame(step); else c.remove();
      }
      step();
  }
  function playWinSound() { try { const A = new (window.AudioContext || window.webkitAudioContext)(); const o = A.createOscillator(); o.connect(A.destination); o.type='triangle'; o.frequency.setValueAtTime(600, A.currentTime); o.frequency.exponentialRampToValueAtTime(1000, A.currentTime+0.1); o.start(); o.stop(A.currentTime+0.5); } catch(e){} }
})();
