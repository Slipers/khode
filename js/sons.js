/* Sons de Khôde, fabriqués par le navigateur : aucun fichier. Un xylophone de
   bois pour les résultats, un froissement pour le papier, un couinement pour
   Tôpe. Réglage « volume » : 0 coupé, 1 discret, 2 normal. */
(function () {
  let c = null, sortie = null, bruit = null;
  const volume = () => { const v = window.Donnees ? Donnees.reglages().volume : 2; return [0, 0.35, 1][v] === undefined ? 1 : [0, 0.35, 1][v]; };
  /* Les navigateurs n'autorisent le son qu'après un premier geste */
  function pret() {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!c) {
      if (!A) return false;
      c = new A();
      sortie = c.createDynamicsCompressor();
      const g = c.createGain();
      g.gain.value = 0.5;
      sortie.connect(g); g.connect(c.destination);
      bruit = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = bruit.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (c.state === 'suspended') c.resume();
    return true;
  }
  const eveille = () => { if (volume()) pret(); };
  addEventListener('pointerdown', eveille, { capture: true, passive: true });
  addEventListener('keydown', eveille, { capture: true });

  const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
  /* Une lame de bois : fondamentale, et une quarte au-dessus de deux octaves qui s'éteint vite */
  function lame(n, t, f, d) {
    t += c.currentTime; f *= volume(); d = d || 0.45;
    [[1, f, d], [4, f * 0.28, d * 0.22]].forEach(([m, g, duree]) => {
      const o = c.createOscillator(), e = c.createGain();
      o.type = 'sine'; o.frequency.value = hz(n) * m;
      e.gain.setValueAtTime(0.0001, t);
      e.gain.exponentialRampToValueAtTime(g, t + 0.006);
      e.gain.exponentialRampToValueAtTime(0.0001, t + duree);
      o.connect(e); e.connect(sortie);
      o.start(t); o.stop(t + duree + 0.02);
    });
  }
  function souffle(t, d, f, de, a) {
    t += c.currentTime;
    const s = c.createBufferSource(), p = c.createBiquadFilter(), e = c.createGain();
    s.buffer = bruit; p.type = 'bandpass'; p.Q.value = 0.9;
    p.frequency.setValueAtTime(de, t); p.frequency.exponentialRampToValueAtTime(a, t + d);
    e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(f * volume(), t + d * 0.3); e.gain.linearRampToValueAtTime(0.0001, t + d);
    s.connect(p); p.connect(e); e.connect(sortie);
    s.start(t, Math.random() * 0.5, d + 0.05);
  }
  function couine(t, base, haut, d, f) {
    t += c.currentTime;
    const o = c.createOscillator(), e = c.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(base, t); o.frequency.exponentialRampToValueAtTime(haut, t + d * 0.45); o.frequency.exponentialRampToValueAtTime(base * 0.9, t + d);
    e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(f * volume(), t + 0.015); e.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(e); e.connect(sortie);
    o.start(t); o.stop(t + d + 0.02);
  }

  const SONS = {
    coche: () => lame(81, 0, 0.22, 0.12),
    decoche: () => lame(74, 0, 0.2, 0.12),
    clic: () => lame(69, 0, 0.16, 0.09),
    juste: () => { lame(79, 0, 0.4); lame(84, 0.09, 0.42, 0.6); },
    moyen: () => { lame(76, 0, 0.34); lame(76, 0.13, 0.3); },
    faux: () => { lame(64, 0, 0.36, 0.3); lame(59, 0.12, 0.38, 0.5); },
    reussi: () => [72, 76, 79, 84].forEach((n, i) => lame(n, i * 0.085, 0.38, 0.6)),
    niveau: () => { [67, 72, 76, 79, 84].forEach((n, i) => lame(n, i * 0.08, 0.36, 0.55)); [76, 79, 84, 88].forEach((n) => lame(n, 0.52, 0.2, 1.1)); },
    badge: () => { lame(88, 0, 0.26, 0.5); lame(91, 0.08, 0.26, 0.5); lame(96, 0.16, 0.28, 0.9); },
    depart: () => { lame(67, 0, 0.32); lame(74, 0.11, 0.34); lame(79, 0.22, 0.36, 0.7); },
    papier: () => { souffle(0, 0.16, 0.5, 1800, 4200); souffle(0.13, 0.24, 0.42, 3800, 1200); },
    cloche: () => { lame(76, 0, 0.36, 1.4); lame(83, 0.02, 0.2, 1.2); lame(76, 0.5, 0.3, 1.4); lame(83, 0.52, 0.16, 1.2); },
    creuse: () => [0, 0.13, 0.25].forEach((t, i) => souffle(t, 0.11, 0.34 - i * 0.05, 900 + i * 160, 340)),
    tope: () => { const b = 520 + Math.random() * 140; couine(0, b, b * 1.65, 0.11, 0.2); couine(0.13, b * 1.1, b * 1.9, 0.14, 0.18); },
  };
  let dernier = {};
  function joue(nom, apres) {
    if (!volume() || !SONS[nom]) return;
    if (apres) { setTimeout(() => joue(nom), apres); return; }
    const t = performance.now();
    if (t - (dernier[nom] || -1e4) < 60) return;
    dernier[nom] = t;
    try { if (c && c.state !== 'closed') { pret(); SONS[nom](); } } catch (e) { console.warn('Son', e); }
  }
  /* Les boutons principaux font un petit toc */
  addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('.b.plein, .segment button, #demander'); if (b && !b.dataset.muet) joue('clic'); });

  window.Son = { joue, SONS: Object.keys(SONS) };
})();
