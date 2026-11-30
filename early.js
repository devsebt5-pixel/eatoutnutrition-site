/* Captures the hash the page was actually requested with, before app.js
   takes over location.hash for calculator state. Must load before app.js —
   see ui.js for how this is used to restore a deep link like #faq or #menu. */
window.__initialHash = location.hash;
