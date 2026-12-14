/* Client du fil Python : une file d'attente, un délai maximal, un redémarrage
   automatique si le code de l'élève bloque l'interpréteur. */
(function () {
  let w = null, etat = 'arret', seq = 0;
  const attente = new Map(), ecoute = new Set();
  const DELAI = 12000;
  const dire = (e, m) => { etat = e; ecoute.forEach((f) => f(e, m)); };

  function demarre() {
    if (w) return;
    dire('charge');
    w = new Worker('js/py-worker.js?v=' + (window.VERSION || '1'), { type: 'module' });
    w.onmessage = (ev) => {
      const m = ev.data;
      if (m.type === 'pret') return dire('pret');
      if (m.type === 'panne') { dire('panne', m.message); tout({ panne: true }); w.terminate(); w = null; return; }
      const a = attente.get(m.id);
      if (!a) return;
      if (m.type === 'debut') { a.t = setTimeout(() => redemarre(m.id), DELAI); return; }
      clearTimeout(a.t);
      attente.delete(m.id);
      if (m.erreur) {
        a.ok(interrompu(a.nom, m.fatal ? 'Le programme a fait planter Python (récursion trop profonde ou mémoire pleine).' : m.erreur));
        if (m.fatal) relance();
      } else a.ok(m.r);
    };
    w.onerror = (e) => { dire('panne', e.message || 'Python n\'a pas pu démarrer.'); tout({ panne: true }); w = null; };
  }

  const interrompu = (nom, message) => ({
    ok: false, sortie: '', tests: [], contraintes: [], images: [], colonnes: [], lignes: [],
    erreur: { type: 'Interrompu', message, aide: 'Vérifie que tes boucles et tes appels récursifs se terminent.', ligne: null },
  });
  function tout(r) {
    attente.forEach((a) => { clearTimeout(a.t); a.ok(r.panne ? Object.assign(interrompu(a.nom, 'Python n\'a pas pu être chargé. Vérifie ta connexion internet, puis réessaie.'), { panne: true }) : r); });
    attente.clear();
  }
  function relance() {
    const reste = [...attente.entries()];
    if (w) w.terminate();
    w = null;
    demarre();
    reste.forEach(([id, a]) => { clearTimeout(a.t); w.postMessage({ id, nom: a.nom, args: a.args }); });
  }
  /* Changement de compte : on repart d'un Python neuf, au prochain usage */
  function oublie() {
    if (!w) return;
    tout(interrompu('', 'Arrêté.'));
    w.terminate();
    w = null;
    dire('arret');
  }
  function redemarre(id) {
    const a = attente.get(id);
    attente.delete(id);
    if (a) a.ok(interrompu(a.nom, 'Le programme tourne depuis trop longtemps : il a été arrêté.'));
    relance();
  }

  function appel(nom, args) {
    demarre();
    const id = ++seq;
    return new Promise((ok) => {
      attente.set(id, { ok, nom, args });
      w.postMessage({ id, nom, args });
    });
  }

  window.Python = {
    demarre, oublie,
    etat: () => etat,
    surEtat: (f) => { ecoute.add(f); return () => ecoute.delete(f); },
    executer: (code, o) => appel('executer', Object.assign({ code, images: true }, o)),
    verifier: (code, tests, o) => appel('verifier', Object.assign({ code, tests }, o)),
    sql: (creation, requete, attendu) => appel('sql', { creation, requete, attendu: attendu || null }),
    arreter: () => { tout(interrompu('', 'Arrêté.')); relance(); },
  };
})();
