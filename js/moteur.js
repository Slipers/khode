/* Règles du jeu : choix des exercices selon le niveau, XP, badges, séances. */
(function () {
  const D = () => Donnees.d;
  const borne = (x, a, b) => Math.max(a, Math.min(b, x));

  const mod = (id) => D().mods[id] || { niv: 1, jauge: 0, rates: 0 };
  const ecritMod = (id, o) => { D().mods[id] = Object.assign({}, mod(id), o, { t: Date.now() }); };
  const exo = (id) => Contenu.exos[id] || (D().gen[id] && lireGen(id)) || null;
  function lireGen(id) { const e = JSON.parse(JSON.stringify(D().gen[id].ex)); e.id = id; return e; }
  const exosDe = (m) => (Contenu.parMod[m] || []).concat(Object.keys(D().gen).filter((k) => D().gen[k].ex.mod === m).map(lireGen));

  /* Maîtrise d'un module, de 0 à 1 : le niveau, plus la jauge en cours */
  function maitrise(id) {
    const m = mod(id);
    if (!m.t) return 0;
    return m.max ? 1 : borne((m.niv - 1 + Math.min(m.jauge, 1.9) / 2) / 5, 0, 1);
  }

  /* ---------- Choix de l'exercice suivant ----------
     Au niveau du module, jamais vu d'abord ; sinon un exercice raté, sinon le
     niveau voisin, sinon le plus ancien. */
  function choisir(mods, deja) {
    const pris = new Set(deja);
    const compte = {};
    deja.forEach((id) => { const e = exo(id); if (e) compte[e.mod] = (compte[e.mod] || 0) + 1; });
    const ordre = mods.slice().sort((a, b) => (compte[a] || 0) - (compte[b] || 0) || maitrise(a) - maitrise(b));
    for (const m of ordre) {
      const n = mod(m).niv, dispo = exosDe(m).filter((e) => !pris.has(e.id));
      if (!dispo.length) continue;
      const vu = (e) => D().exos[e.id];
      const note = (e) => {
        const v = vu(e), ecart = Math.abs(e.niveau - n) * 10 + (e.niveau > n ? 3 : 0);
        if (!v) return ecart;
        const jours = (Date.now() - v.t) / 864e5;
        return ecart + (v.dernier < 0.6 ? 4 : 25) - Math.min(jours, 10) * 0.5;
      };
      return dispo.map((e, i) => [note(e) + i * 0.01, e]).sort((a, b) => a[0] - b[0])[0][1];
    }
    return null;
  }

  /* ---------- Fin d'un exercice ---------- */
  function resultat(ex, score, questions) {
    const avant = D().exos[ex.id];
    const prem = !avant || avant.mieux < 0.8;
    D().exos[ex.id] = { n: ((avant && avant.n) || 0) + 1, mieux: Math.max(score, (avant && avant.mieux) || 0), dernier: score, rate: (avant && avant.rate) || score < 0.5, t: Date.now() };
    const m = mod(ex.mod), a = m.niv;
    let { niv, jauge, rates, max } = m;
    if (score >= 0.8) {
      rates = 0;
      if (ex.niveau >= niv) jauge += score >= 0.95 ? 2 : 1; else jauge += 0.5;
      if (jauge >= 2) { if (niv < 5) { niv++; jauge = 0; } else { max = true; jauge = 2; } }
    } else if (score < 0.5) {
      jauge = Math.max(0, jauge - 1);
      rates++;
      if (rates >= 2 && niv > 1) { niv--; rates = 0; jauge = 1; }
    }
    ecritMod(ex.mod, { niv, jauge, rates, max });
    const xp = Math.round(ex.niveau * 10 * score * (prem ? 1 : 0.3)) + (score > 0 ? 2 : 0);
    Donnees.ajoute(xp, 1, questions || ex.questions.length, 0);
    return { xp, avant: a, apres: niv, badges: badges() };
  }

  /* Une question comptée juste après coup (la correction s'était trompée) */
  function revise(ex, score) {
    const e = D().exos[ex.id];
    if (!e) return;
    e.dernier = Math.max(e.dernier, score); e.mieux = Math.max(e.mieux, score);
    Donnees.sauve();
  }

  /* ---------- Niveau du joueur ---------- */
  const RANGS = ['Print hésitant', 'Apprenti de la boucle', 'Dompteur d\'indices', 'Chasseur de bugs', 'Artisan des fonctions', 'Trieur de listes', 'Maître du dictionnaire', 'Récursif assumé', 'Explorateur de graphes', 'Architecte d\'algorithmes', 'Major de l\'épreuve d\'info', 'Légende de la khôlle'];
  const seuil = (n) => Math.round(60 * Math.pow(n, 1.6));
  function joueur() {
    const xp = Donnees.total()[0];
    let n = 0;
    while (xp >= seuil(n + 1)) n++;
    return { xp, niv: n + 1, rang: RANGS[Math.min(n, RANGS.length - 1)], bas: n ? seuil(n) : 0, haut: seuil(n + 1) };
  }

  /* ---------- Badges ---------- */
  const reussis = () => Object.values(D().exos).filter((e) => e.mieux >= 0.8).length;
  const BADGES = [
    ['premier', 'Hello, world', 'Réussir un premier exercice', () => reussis() >= 1],
    ['dix', 'Dans la boucle', 'Réussir 10 exercices', () => reussis() >= 10],
    ['cinquante', 'Compilateur humain', 'Réussir 50 exercices', () => reussis() >= 50],
    ['cent', 'Centurion', 'Réussir 100 exercices', () => reussis() >= 100],
    ['serie3', 'Trois d\'affilée', 'Travailler 3 jours de suite', () => Donnees.serie() >= 3],
    ['serie7', 'Semaine complète', 'Travailler 7 jours de suite', () => Donnees.serie() >= 7],
    ['serie30', 'Régularité de concours', 'Travailler 30 jours de suite', () => Donnees.serie() >= 30],
    ['niv3', 'Ça rentre', 'Atteindre le niveau 3 dans un module', () => Object.values(D().mods).some((m) => m.niv >= 3)],
    ['niv5', 'Niveau concours', 'Atteindre le niveau 5 dans un module', () => Object.values(D().mods).some((m) => m.niv >= 5)],
    ['bases', 'Socle solide', 'Niveau 3 dans tous les modules des bases', () => Contenu.CHAPITRES[0].mods.every((m) => mod(m).niv >= 3)],
    ['cours5', 'Bon lecteur', 'Lire 5 cours en entier', () => Object.values(D().mods).filter((m) => m.cours).length >= 5],
    ['ds1', 'Copie rendue', 'Terminer un premier DS', () => D().ds.length >= 1],
    ['ds16', 'Mention très bien', 'Avoir 16/20 ou plus à un DS', () => D().ds.some((d) => d.note >= 16)],
    ['ds20', 'Copie parfaite', 'Avoir 20/20 à un DS', () => D().ds.some((d) => d.note >= 19.95)],
    ['tour', 'Tour du programme', 'Travailler tous les modules', () => Contenu.ORDRE.every((m) => (D().mods[m] || {}).t)],
    ['revanche', 'Revanche', 'Réussir un exercice d\'abord raté', () => Object.values(D().exos).some((e) => e.n > 1 && e.dernier >= 0.8 && e.rate)],
  ].map(([id, nom, texte, ok]) => ({ id, nom, texte, ok }));
  function badges() {
    const neufs = BADGES.filter((b) => !D().badges[b.id] && b.ok());
    neufs.forEach((b) => { D().badges[b.id] = Date.now(); });
    if (neufs.length) Donnees.sauve();
    return neufs;
  }

  /* ---------- Séances : cours → exercices → mini-DS → problème ---------- */
  const ETAPES = [['cours', 'Cours'], ['exos', 'Exercices'], ['ds', 'Mini-DS'], ['probleme', 'Problème']];
  function creeSeance(mods, o) {
    const s = { id: Date.now(), mods: mods.slice().sort((a, b) => Contenu.ORDRE.indexOf(a) - Contenu.ORDRE.indexOf(b)), etape: 'cours', nb: (o && o.nb) || 5, cours: 0, faits: [], cur: null, xp: 0, ds: null, pb: null };
    if (o && o.etape) s.etape = o.etape;
    Donnees.seance(s);
    return s;
  }
  /* Un sujet dont les modules collent le mieux à ceux de la séance */
  function sujetPour(mods, genre) {
    const tous = Object.values(genre === 'ds' ? Contenu.ds : Contenu.problemes);
    const fait = new Set(D().ds.map((d) => d.ex));
    const cote = (s) => {
      const commun = s.mods.filter((m) => mods.includes(m)).length;
      if (!commun) return -1;
      return commun * 10 - (s.mods.length - commun) * 4 - (fait.has(s.id) ? 15 : 0);
    };
    return tous.map((s) => [cote(s), s]).filter((x) => x[0] > -1 || (fait.has(x[1].id) && x[1].mods.some((m) => mods.includes(m)))).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
  }
  /* Mini-DS composé : chaque module choisi est représenté, par un sujet entier
     tant que la durée le permet, sinon par un exercice de ton niveau. */
  function composeDS(mods, duree) {
    const parts = [], pris = [], couverts = new Set();
    let t = 0;
    const ajoute = (p, d) => { parts.push(p); pris.push(p.id); t += d; (p.mods || [p.mod]).forEach((m) => couverts.add(m)); };
    const faits = (m) => D().ds.filter((d) => (d.mods || []).includes(m)).length;
    const ordre = mods.slice().sort((a, b) => faits(a) - faits(b) || mods.indexOf(a) - mods.indexOf(b));
    for (const m of ordre) {
      if (couverts.has(m)) continue;
      const s = sujetPour(mods, 'ds').find((x) => x.mods.includes(m) && !pris.includes(x.id));
      if (s && (!t || t + s.duree <= duree * 1.2)) ajoute(s, s.duree);
      else if (t < duree * 1.5) { const e = choisir([m], pris.filter((x) => Contenu.exos[x])); if (e && !pris.includes(e.id)) ajoute(e, 4 + e.questions.length * 3); }
    }
    while (t < duree * 0.6) {
      const e = choisir(mods, pris.filter((x) => Contenu.exos[x]));
      if (!e || pris.includes(e.id)) break;
      ajoute(e, 4 + e.questions.length * 3);
    }
    return { parts: pris, duree: Math.max(10, Math.round(t / 5) * 5) };
  }
  /* Barème : un exercice ordinaire glissé dans un DS pèse autant qu'un vrai sujet */
  const points = (ex, q) => (ex.genre ? q.points : q.points * (['code', 'sql', 'texte'].includes(q.type) ? 2 : 1));
  function noteDS(o) {
    D().ds.push(Object.assign({ t: Date.now() }, o));
    const xp = Math.round(o.note * 4);
    Donnees.ajoute(xp, 1, o.n || 0, o.s || 0);
    return { xp, badges: badges() };
  }

  const ratees = () => Object.entries(D().exos).filter(([id, e]) => e.dernier < 0.6 && exo(id)).sort((a, b) => b[1].t - a[1].t).map(([id]) => exo(id));
  /* Le module conseillé : le premier du parcours qui n'est pas encore au niveau 3 */
  const conseil = () => Contenu.ORDRE.find((m) => mod(m).niv < 3 && !mod(m).max) || Contenu.ORDRE.find((m) => !mod(m).max) || Contenu.ORDRE[0];

  window.Moteur = { mod, ecritMod, exo, exosDe, maitrise, choisir, resultat, revise, joueur, BADGES, badges, ETAPES, creeSeance, sujetPour, composeDS, points, noteDS, ratees, conseil, RANGS };
})();
