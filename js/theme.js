/* Posé avant l'affichage pour éviter un éclair blanc en mode sombre */
window.VERSION = '1.2.0';
(function () {
  const sombre = matchMedia('(prefers-color-scheme: dark)');
  window.poseTheme = function (t) {
    if (t) localStorage.setItem('khode:theme', t);
    const x = t || localStorage.getItem('khode:theme') || 'auto';
    document.documentElement.dataset.theme = x === 'auto' ? (sombre.matches ? 'sombre' : 'clair') : x;
  };
  sombre.addEventListener('change', () => window.poseTheme());
  window.poseTheme();
})();
