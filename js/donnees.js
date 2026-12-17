/* Données de l'utilisateur : progression, réponses, réglages. Rangées dans le
   navigateur (une case par compte), puis synchronisées par compte.js. */
(function () {
  const NEUF = () => ({ v: 1, mods: {}, exos: {}, jours: {}, ds: [], rep: {}, gen: {}, ia: {}, conso: {}, badges: {}, seance: null, copie: null, reglages: {}, t: {} });
  const DEFAUT = { theme: 'auto', coloration: true, indentation: true, objectif: 3, iaSuit: true, volume: 2, tope: true };
  let qui = null, D = NEUF();
  const suivi = new Set();
  const appareil = (() => { let a = localStorage.getItem('khode:appareil'); if (!a) { a = Math.random().toString(36).slice(2, 8); localStorage.setItem('khode:appareil', a); } return a; })();
  const cle = () => 'khode:u:' + qui;

  /* Ces champs sont des nombres, affichés tels quels : un texte glissé dans une
     sauvegarde est converti avant d'atteindre la page. */
  const NOMBRES = new Set(['niv', 'niveau', 'duree', 'jauge', 't', 'n', 'note', 'xp', 's', 'ok', 'points', 'essais', 'objectif', 'volume', 'length']);
  function sain(x) {
    if (x && typeof x === 'object') Object.keys(x).forEach((k) => { if (typeof x[k] === 'string') { if (NOMBRES.has(k)) x[k] = Number(x[k]) || 0; } else sain(x[k]); });
    return x;
  }

  function ouvre(uid) {
    if (qui === uid) return;
    qui = uid;
    D = NEUF();
    try { const s = JSON.parse(localStorage.getItem(cle())); if (s && s.v === 1) D = Object.assign(NEUF(), sain(s)); } catch (e) { console.warn(e); }
  }
  function ferme() { qui = null; D = NEUF(); }
  let minuteur = null;
  function ecrit() {
    clearTimeout(minuteur);
    minuteur = null;
    if (!qui) return;
    try { localStorage.setItem(cle(), JSON.stringify(D)); } catch (e) { elague(); try { localStorage.setItem(cle(), JSON.stringify(D)); } catch (e2) { console.warn('Stockage plein', e2); } }
  }
  /* quoi : « seance » ou « rep » pour les petites sauvegardes fréquentes */
  function sauve(calme) {
    if (!minuteur) minuteur = setTimeout(ecrit, 250);
    if (!calme) suivi.forEach((f) => f());
  }
  addEventListener('pagehide', ecrit);

  /* Les réponses les plus anciennes sont oubliées au-delà de 250 exercices */
  function elague() {
    const k = Object.keys(D.rep);
    if (k.length > 250) k.sort((a, b) => (D.rep[a].t || 0) - (D.rep[b].t || 0)).slice(0, k.length - 250).forEach((x) => delete D.rep[x]);
    const g = Object.keys(D.gen);
    if (g.length > 60) g.sort((a, b) => D.gen[a].t - D.gen[b].t).slice(0, g.length - 60).forEach((x) => delete D.gen[x]);
    /* Demandes d'IA : seuls les derniers jours servent */
    const vieux = jour(new Date(Date.now() - 3 * 864e5));
    Object.keys(D.conso).forEach((x) => { if (x.slice(-10) < vieux) delete D.conso[x]; });
    if (D.ds.length > 100) D.ds = D.ds.slice(-100);
  }

  const jour = (d) => { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  /* Compteurs du jour, un par appareil : on peut les additionner sans conflit.
     [xp, exercices terminés, questions, secondes] */
  function ajoute(xp, exos, questions, secondes) {
    const j = D.jours[jour()] = D.jours[jour()] || {};
    const c = j[appareil] = j[appareil] || [0, 0, 0, 0];
    [xp, exos, questions, secondes].forEach((x, i) => { c[i] += Math.round(x || 0); });
    sauve();
  }
  const somme = (j) => Object.values(D.jours[j] || {}).reduce((a, c) => a.map((x, i) => x + (Number(c[i]) || 0)), [0, 0, 0, 0]);
  const total = () => Object.keys(D.jours).reduce((a, j) => somme(j).map((x, i) => x + a[i]), [0, 0, 0, 0]);
  function serie() {
    let n = 0;
    const d = new Date();
    if (!somme(jour(d))[1]) d.setDate(d.getDate() - 1);
    while (somme(jour(d))[1]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  /* ---------- Fusion de deux appareils ---------- */
  function fusion(a, b) {
    if (!b) return a;
    if (!a) return b;
    /* Une remise à zéro efface aussi ce que gardent les autres appareils */
    const recent = (x, y) => (!x ? y : !y ? x : (y.t || 0) > (x.t || 0) ? y : x);
    const reunit = (k) => { const r = {}; new Set([...Object.keys(a[k] || {}), ...Object.keys(b[k] || {})]).forEach((i) => { r[i] = recent((a[k] || {})[i], (b[k] || {})[i]); }); return r; };
    /* Clés d'IA : une par fournisseur, la plus récente gagne ; une clé retirée
       laisse une trace { t, x: 1 }, sinon l'autre appareil la ferait revenir. */
    const cles = (regl) => { const r = reunit('ia'); if (regl && regl.iaSuit === false) Object.keys(r).forEach((f) => { r[f] = { t: r[f].t, x: 1 }; }); return r; };
    /* Demandes d'IA : chaque appareil a son compteur, on garde le plus grand */
    const conso = () => {
      const r = {};
      [a.conso, b.conso].forEach((c) => Object.keys(c || {}).forEach((id) => {
        const e = r[id] = r[id] || { n: {}, fin: {} };
        Object.assign(e.fin, c[id].fin);
        Object.keys(c[id].n || {}).forEach((ap) => { const x = e.n[ap] = e.n[ap] || {}; Object.keys(c[id].n[ap]).forEach((m) => { x[m] = Math.max(x[m] || 0, c[id].n[ap][m]); }); });
      }));
      return r;
    };
    if ((a.raz || 0) !== (b.raz || 0)) { const g = (a.raz || 0) > (b.raz || 0) ? a : b; return Object.assign({}, g, { ia: cles(g.reglages), conso: conso() }); }
    const o = NEUF();
    o.raz = a.raz || 0;
    ['mods', 'exos', 'rep', 'gen'].forEach((k) => { o[k] = reunit(k); });
    new Set([...Object.keys(a.jours || {}), ...Object.keys(b.jours || {})]).forEach((j) => {
      o.jours[j] = {};
      const x = (a.jours || {})[j] || {}, y = (b.jours || {})[j] || {};
      new Set([...Object.keys(x), ...Object.keys(y)]).forEach((ap) => { o.jours[j][ap] = [0, 1, 2, 3].map((i) => Math.max((x[ap] || [])[i] || 0, (y[ap] || [])[i] || 0)); });
    });
    const vu = new Map();
    (a.ds || []).concat(b.ds || []).forEach((d) => vu.set(d.t, d));
    o.ds = [...vu.values()].sort((x, y) => x.t - y.t);
    Object.assign(o.badges, b.badges, a.badges);
    Object.keys(o.badges).forEach((k) => { o.badges[k] = Math.min((a.badges || {})[k] || Infinity, (b.badges || {})[k] || Infinity); });
    const ta = (a.t || {}), tb = (b.t || {});
    o.seance = (tb.seance || 0) > (ta.seance || 0) ? b.seance : a.seance;
    o.reglages = (tb.reglages || 0) > (ta.reglages || 0) ? b.reglages : a.reglages;
    o.ia = cles(o.reglages);
    o.conso = conso();
    o.copie = (tb.copie || 0) > (ta.copie || 0) ? b.copie : a.copie;
    o.t = { copie: Math.max(ta.copie || 0, tb.copie || 0), seance: Math.max(ta.seance || 0, tb.seance || 0), reglages: Math.max(ta.reglages || 0, tb.reglages || 0) };
    return o;
  }

  window.Donnees = {
    ouvre, ferme, sauve, ecrit, elague, fusion, jour, ajoute, somme, total, serie,
    get d() { return D; },
    qui: () => qui,
    appareil,
    remplace: (n) => { D = Object.assign(NEUF(), sain(n)); ecrit(); },
    surSauve: (f) => suivi.add(f),
    reglages: () => Object.assign({}, DEFAUT, D.reglages),
    regle: (k, v) => { D.reglages = Object.assign({}, D.reglages, { [k]: v }); D.t.reglages = Date.now(); sauve(); },
    seance: (s) => { if (s !== undefined) { D.seance = s; D.t.seance = Date.now(); sauve(); } return D.seance; },
    copie: (c) => { if (c !== undefined) { D.copie = c; D.t.copie = Date.now(); sauve(); } return D.copie; },
    touche: () => { D.t.seance = Date.now(); sauve(); },
    note: (ex, i, v) => { const r = D.rep[ex] = D.rep[ex] || { q: {} }; r.q[i] = v; r.t = Date.now(); sauve(true); },
    reponses: (ex) => (D.rep[ex] || { q: {} }).q,
    /* Repartir d'une copie blanche. Une trace datée, sinon un autre appareil ferait revenir les réponses */
    oublieReponses: (ids) => { const t = Date.now(); [].concat(ids).forEach((id) => { D.rep[id] = { q: {}, t }; }); sauve(); },
    /* À la déconnexion : la clé reste sur le compte, pas sur cet appareil */
    oublieIA: () => { D.ia = {}; },
    efface: () => { const r = D.reglages, ia = D.ia, conso = D.conso; D = NEUF(); D.reglages = r; D.ia = ia; D.conso = conso; D.raz = Date.now(); D.t = { reglages: Date.now(), seance: Date.now() }; ecrit(); sauve(); },
  };
})();
