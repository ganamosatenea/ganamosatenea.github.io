// config.js
const SITE_CONFIG = {
  source: 'ganamos',
  // A dónde lleva el botón de reclamar
  chatUrl: 'https://www.ganamos.latino/',
  // DIFICULTAD: "weight" es la probabilidad de cada premio (75 + 20 + 5 = 100 → 75%, 20%, 5%)
  prizes: [
    { label: '100% de bono + 1000 fichas', weight: 75, msg: '¡Hola! Gané 100% de bono + 1000 fichas en las estrellas de Ganamos, ¡quiero reclamarlo! 🌟' },
    { label: '150% de bono + 1500 fichas', weight: 20, msg: '¡Hola! Gané 150% de bono + 1500 fichas en las estrellas de Ganamos, ¡quiero reclamarlo! 🌟' },
    { label: '200% de bono + 2000 fichas', weight: 5, msg: '¡Hola! Gané 200% de bono + 2000 fichas en las estrellas de Ganamos, ¡quiero reclamarlo! 🌟' }
  ]
};
