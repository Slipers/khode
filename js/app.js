/* Démarrage, barre du haut et navigation. */
(function () {
  const { ico, esc, $, $$, elt } = UI;
  const app = $('#app'), barre = $('#barre');
  let pret = false, courant = null;
  const TITRE = document.title;

  const PAGES = [
    [/^#\/?$/, (a) => Pages.parcours(a), 'parcours'],
    [/^#\/module\/(\w+)$/, (a, m) => Pages.module(a, m[1]), 'parcours'],
    [/^#\/cours\/(\w+)$/, (a, m) => Pages.cours(a, m[1]), 'parcours'],
    [/^#\/seance$/, (a) => Pages.seance(a), 'parcours'],
    [/^#\/exo\/(.+)$/, (a, m) => Pages.exo(a, decodeURIComponent(m[1])), 'parcours'],
    [/^#\/ds$/, (a) => Pages.ds(a), 'ds'],
    [/^#\/ds\/en-cours$/, (a) => Pages.dsEnCours(a), 'ds'],
    [/^#\/sujet\/(.+)$/, (a, m) => Pages.sujet(a, decodeURIComponent(m[1])), 'ds'],
    [/^#\/copie\/(\d+)$/, (a, m) => Pages.copie(a, m[1]), 'ds'],
    [/^#\/fiches(?:\/(\w+))?$/, (a, m) => Pages.fiches(a, m[1]), 'fiches'],
    [/^#\/brouillon$/, (a) => Pages.brouillon(a), 'brouillon'],
    [/^#\/progres$/, (a) => Pages.progres(a), 'progres'],
    [/^#\/reglages$/, (a) => Pages.reglages(a), 'reglages'],
  ];
  const MENU = [['', 'parcours', 'Parcours'], ['ds', 'ds', 'DS'], ['fiches', 'fiches', 'Fiches'], ['brouillon', 'brouillon', 'Brouillon']];

  /* Ce qu'il reste de demandes d'IA aujourd'hui */
  function puceCredits() {
    if (!IA.active()) return '';
    const c = IA.credits(), bas = !c.large && c.reste <= Math.max(3, c.max * 0.1);
    const t = c.large ? c.faits + ' demande' + UI.s(c.faits) + ' d\'IA aujourd\'hui' : 'Il te reste ' + IA.resteTexte() + ' d\'IA aujourd\'hui';
    return '<a class="credits' + (bas ? c.reste ? ' bas' : ' vide' : '') + '" href="#/reglages" title="' + t + '" aria-label="' + t + '">' + ico('eclair') + (c.large ? c.faits : c.reste) + '</a>';
  }
  function rendBarre(page) {
    barre.hidden = false;
    const j = Moteur.joueur(), s = Donnees.serie(), E = Compte.E;
    barre.innerHTML = '<div class="barre-in"><a href="#/" class="barre-logo">' + Pages.logo + '</a><nav aria-label="Pages">' + MENU.map(([h, id, n]) => '<a href="#/' + h + '"' + (id === page ? ' aria-current="page"' : '') + '>' + n + '</a>').join('') + '</nav>' +
      '<div class="barre-d"><a class="serie" href="#/progres" title="' + s + ' jour' + UI.s(s) + ' de suite">' + ico('flamme') + s + '<span class="sr"> jours de suite</span></a>' + puceCredits() + '<a class="xp" href="#/progres"' + (page === 'progres' ? ' aria-current="page"' : '') + '><span>Niv. ' + j.niv + '</span><i class="jauge" aria-hidden="true"><i style="width:' + (100 * (j.xp - j.bas) / (j.haut - j.bas)) + '%"></i></i></a>' +
      '<a class="b-ico" href="#/reglages" aria-label="Réglages et compte"' + (page === 'reglages' ? ' aria-current="page"' : '') + ' title="' + esc(Compte.pseudo()) + '">' + ico('reglage') + (E.statut === 'serveur' || E.statut === 'erreur' ? '<i class="point"></i>' : '') + '</a></div></div>';
  }

  function rend(garde) {
    if (!pret) return;
    Pages.quitte();
    Pages.aide(null);
    Tope.tait();
    Balade.arrete(true);
    let h = location.hash || '#/';
    const dehors = !Compte.uid(), porte = /^#\/(connexion|inscription)$/.exec(h);
    if (dehors || h === '#/accueil') {
      barre.hidden = true;
      document.body.classList.add('dehors');
      /* Une adresse précise (un exercice, un module) mène à la connexion, puis à cette page */
      const vitrine = /^#\/?(accueil)?$/.test(h);
      if (vitrine) Pages.accueil(app); else Pages.connexion(app, porte && porte[1] === 'inscription' ? 'creer' : 'entrer');
      if (!garde) { scrollTo(0, 0); if (courant !== null) app.focus({ preventScroll: true }); }
      courant = h;
      document.title = vitrine ? TITRE : (porte && porte[1] === 'inscription' ? 'Inscription' : 'Connexion') + ' · Khôde';
      return;
    }
    if (porte) { h = '#/'; history.replaceState(null, '', '#/'); }
    document.body.classList.remove('dehors');
    const r = PAGES.map(([re, f, n]) => [re.exec(h), f, n]).find((x) => x[0]);
    rendBarre(r ? r[2] : '');
    app.innerHTML = '';
    Pages.aide(() => 'L\'élève est sur la page « ' + document.title.replace(' · Khôde', '') + ' » de Khôde, une application de cours et d\'exercices. Ses modules en cours : ' + (Contenu.ORDRE.filter((m) => Moteur.mod(m).t).map((m) => Contenu.mods[m].titre + ' (niveau ' + Moteur.mod(m).niv + ' sur 5)').join(', ') || 'aucun pour l\'instant') + '.');
    try { if (r) r[1](app, r[0]); else Pages.introuvable(app); } catch (e) { console.error(e); app.innerHTML = '<div class="page"><h1>Un problème est survenu</h1><p>' + esc(e.message) + '</p><a class="b plein" href="#/">Revenir au parcours</a></div>'; }
    if (!garde) { scrollTo(0, 0); if (courant !== null) app.focus({ preventScroll: true }); }
    courant = h;
    const t = $('h1', app);
    document.title = (t && h !== '#/' ? t.textContent + ' · ' : '') + 'Khôde';
  }

  window.Route = {
    va: (h) => { if (location.hash === h) rend(); else location.hash = h; },
    rafraichit: () => { const y = scrollY, rends = Pages.gardeVolet(); rend(true); rends(); scrollTo(0, y); },
    barre: () => { if (!barre.hidden) rendBarre((PAGES.find((x) => x[0].test(location.hash || '#/')) || [])[2]); },
  };

  async function demarre() {
    Compte.litRetour();
    let avant = null;
    Compte.surChange(() => { const u = Compte.uid(); if (!pret) return; if (u !== avant) { avant = u; Pages.oublieChoix(); rend(); } else if (u) Route.barre(); });
    let m = null;
    Donnees.surSauve(() => { clearTimeout(m); m = setTimeout(() => { if (Compte.uid()) Route.barre(); }, 60); });
    try {
      Charge.total(Contenu.ORDRE.length + 4);
      const texte = (f) => fetch('content/' + f + '?v=' + VERSION).then((r) => { if (!r.ok) throw new Error(f + ' : ' + r.status); return r.text(); }).then((t) => { Charge.pas(); return t; });
      await Promise.all([
        Contenu.charge(VERSION, Charge.pas),
        texte('base.sql').then((t) => { window.BASE_SQL = t; window.SCHEMA_SQL = Pages.litSchema(t); }),
        texte('tope.txt').then(Tope.pose, () => Charge.pas()),
        Compte.init().then(Charge.pas),
      ]);
    } catch (e) {
      console.error(e);
      app.innerHTML = '<div class="page"><h1>Khôde n\'a pas pu s\'ouvrir</h1><p>Le contenu ne s\'est pas chargé. Vérifie ta connexion, puis réessaie.</p><button class="b plein">Réessayer</button></div>';
      $('.b', app).onclick = () => location.reload();
      Charge.fini(true);
      return;
    }
    pret = true;
    avant = Compte.uid();
    rend();
    Charge.fini().then(() => {
      const n = Compte.E.note;
      if (Compte.uid() && n) { Compte.E.note = null; if (n.faux) UI.toast(n.texte, 'faux'); }
      if (Compte.E.recup) Pages.motDePasse(Compte.E.recup); else Pages.bonjour();
    });
    addEventListener('hashchange', () => { if (!/^#s\d+$/.test(location.hash)) rend(); });
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  demarre();
})();
