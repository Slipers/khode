/* Pages : brouillon, progression, réglages. Et Tôpe, en bas à gauche, à qui on
   pose ses questions. */
(function () {
  const { ico, esc, $, $$, elt } = UI;
  const P = window.Pages;

  /* ==================== Brouillon ==================== */
  P.brouillon = function (app) {
    Python.demarre();
    const cle = 'khode:brouillon:' + Donnees.qui();
    const lu = (() => { try { return JSON.parse(localStorage.getItem(cle)) || {}; } catch (e) { return {}; } })();
    app.innerHTML = '<div class="page large"><header class="page-t"><h1>Brouillon</h1><p>Un Python libre pour essayer des choses. Rien n\'est noté.</p></header><div class="defi"></div><div class="brouillon"><div class="b-g"><div class="rangee"><button class="b plein" data-go>' + ico('lance') + 'Exécuter</button><button class="b" data-stop>' + ico('stop') + 'Arrêter</button><button class="b leger" data-vide>Effacer</button></div><details class="entrees"' + (lu.e ? ' open' : '') + '><summary>Entrées pour input()</summary><textarea class="saisie mono" rows="3" spellcheck="false" autocomplete="off" aria-label="Entrées, une par ligne" placeholder="Une réponse par ligne"></textarea></details></div><div class="b-d" aria-live="polite"><p class="petit">Le résultat s\'affiche ici. Maj + Entrée pour exécuter.</p></div></div></div>';
    const ent = $('.entrees textarea', app), s = $('.b-d', app);
    ent.value = lu.e || '';
    const garde = () => localStorage.setItem(cle, JSON.stringify({ c: ed.valeur(), e: ent.value, mien: lu.mien }));
    const ed = Editeur.cree({ valeur: lu.c === undefined ? 'L = [3, 1, 4, 1, 5]\n\nfor x in L:\n    print(x, "au carré fait", x ** 2)\n' : lu.c, min: 14, label: 'Brouillon de code', change: () => { lu.mien = true; garde(); }, lance: () => go(), valide: () => go() });
    $('.b-g', app).prepend(ed.el);
    ent.oninput = garde;
    /* Une petite expérience proposée par Tôpe, à mettre dans le brouillon */
    const defi = (h) => {
      const [t, code] = Tope.info('brouillon').split(' :: ');
      if (!code) return;
      const e = elt(Tope.carte('<p>' + MD.ligne(t) + '</p><p class="rangee"><button type="button" class="b petit-b" data-essaie>Essayer ce code</button><button type="button" class="lien" data-suite>Une autre idée</button></p>', h, { classe: 'petite' }));
      $('.defi', app).replaceChildren(e);
      $('[data-suite]', e).onclick = () => { Son.joue('tope'); defi('content'); };
      $('[data-essaie]', e).onclick = async () => {
        if (ed.valeur().trim() && lu.mien !== false && !(await UI.confirme('Remplacer ton brouillon ?', '<p>Ce que tu as écrit sera remplacé par le code de Tôpe.</p>', 'Remplacer'))) return;
        ed.pose(code.replace(/\\n/g, '\n')); lu.mien = false; garde(); go();
      };
    };
    defi('repos');
    async function go() {
      garde();
      s.innerHTML = '<p class="petit">' + UI.attend(Python.etat() === 'pret' ? 'Exécution…' : 'Python se prépare…') + '</p>';
      const t = performance.now(), r = await Python.executer(ed.valeur(), { entrees: ent.value ? ent.value.split('\n') : [] });
      ed.erreur(r.erreur && r.erreur.ligne);
      s.innerHTML = (r.sortie ? '<pre class="sortie">' + esc(r.sortie) + '</pre>' : '') + (r.erreur ? Question.rendErreur(r.erreur) : '') + (!r.sortie && !r.erreur && !r.images.length ? '<p class="petit">Terminé, rien à afficher.</p>' : '');
      Question.dessine(s, r.images);
      s.append(elt('<p class="petit">' + Math.round(performance.now() - t) + ' ms</p>'));
    }
    $('[data-go]', app).onclick = go;
    $('[data-stop]', app).onclick = () => Python.arreter();
    $('[data-vide]', app).onclick = () => { ed.pose(''); garde(); s.innerHTML = ''; ed.focus(); };
    P.aide(() => 'L\'élève écrit librement dans son brouillon :\n' + ed.valeur());
  };

  /* ==================== Progression ==================== */
  function motProgres(t, serie, rate) {
    if (!t[1]) return 'Tout est encore à creuser. Un exercice suffit pour commencer ta série.';
    const haut = Contenu.ORDRE.filter((m) => Moteur.mod(m).niv >= 4).length;
    if (serie >= 3) return serie + ' jours de suite. C\'est la régularité qui fait les bonnes notes, pas les nuits blanches.';
    if (rate.length >= 3) return 'Tu as ' + rate.length + ' exercices à refaire. Prends-en deux aujourd\'hui : ce sont eux qui te feront monter.';
    if (haut) return haut + ' module' + UI.s(haut) + ' au niveau 4 ou plus. Va te mesurer à un problème de concours.';
    return 'Ton prochain module conseillé : <a href="#/module/' + Moteur.conseil() + '">' + esc(Contenu.mods[Moteur.conseil()].titre) + '</a>.';
  }
  /* Un mot à l'ouverture, selon la journée. Jamais pendant une séance. */
  P.bonjour = function () {
    if (!Compte.uid() || !/^#?\/?$/.test(location.hash)) return;
    const h = new Date().getHours(), serie = Donnees.serie(), fait = Donnees.somme(Donnees.jour())[1], n = Compte.pseudo();
    if (!Donnees.total()[1]) return Tope.bulle('Salut ' + n.replace(/[*_`$=[\]]/g, '') + ' ! Moi, c\'est **Tôpe**. Coche un module, et on creuse ensemble. Une question ? Je suis là, en bas.', { duree: 12000 });
    if (h >= 23 || h < 5) return Tope.bulle('Il est tard. Ce que tu apprends maintenant, c\'est le sommeil qui le range. Une fiche, et au lit.', { h: 'dort' });
    if (serie >= 2 && !fait) return Tope.bulle('Ta série est à ' + serie + ' jours. Un seul exercice aujourd\'hui et elle continue.');
  };
  P.progres = function (app) {
    const j = Moteur.joueur(), t = Donnees.total(), serie = Donnees.serie(), rate = Moteur.ratees();
    const jours = [];
    const d = new Date();
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - 7 * 11);
    for (let i = 0; i < 84; i++) { const k = Donnees.jour(d); jours.push([k, Donnees.somme(k)[1], d > new Date(), d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })]); d.setDate(d.getDate() + 1); }
    const notes = Donnees.d.ds.slice(-12);
    app.innerHTML = '<div class="page"><header class="page-t"><h1>Ta progression</h1></header>' + Tope.carte('<p>' + motProgres(t, serie, rate) + '</p>', t[1] ? 'content' : 'salut') +
      '<div class="rang"><div><p class="surtitre">Niveau ' + j.niv + '</p><p class="rang-n">' + esc(j.rang) + '</p><div class="jauge"><i style="width:' + (100 * (j.xp - j.bas) / (j.haut - j.bas)) + '%"></i></div><p class="petit">' + j.xp + ' XP, encore ' + (j.haut - j.xp) + ' pour le niveau ' + (j.niv + 1) + '</p></div><dl><div><dt>Série</dt><dd>' + serie + ' jour' + UI.s(serie) + '</dd></div><div><dt>Exercices</dt><dd>' + t[1] + '</dd></div><div><dt>Questions</dt><dd>' + t[2] + '</dd></div></dl></div>' +
      '<section><h2>Les 12 dernières semaines</h2><div class="semaines" role="img" aria-label="Exercices par jour sur 12 semaines">' + jours.map(([k, n, fut, nom]) => '<i class="' + (fut ? 'fut' : n === 0 ? '' : n < 3 ? 'a' : n < 6 ? 'b' : 'c') + '" title="' + esc(nom) + ' : ' + n + ' exercice' + UI.s(n) + '"></i>').join('') + '</div></section>' +
      '<section><h2>Modules</h2><ul class="liste">' + Contenu.ORDRE.filter((m) => Contenu.mods[m]).map((m) => { const e = Moteur.exosDe(m), ok = e.filter((x) => (Donnees.d.exos[x.id] || {}).mieux >= 0.8).length; return '<li><a href="#/module/' + m + '"><span class="l-t">' + esc(Contenu.mods[m].titre) + '</span><span class="l-q">' + ok + ' sur ' + e.length + ' exercices</span>' + P.pastilles(m) + '</a></li>'; }).join('') + '</ul></section>' +
      (rate.length ? '<section><h2>À refaire</h2><p>Tes derniers exercices ratés. Les réussir les enlève de la liste.</p><ul class="liste">' + rate.slice(0, 15).map((e) => '<li><a href="#/exo/' + encodeURIComponent(e.id) + '"><span class="l-niv">' + e.niveau + '</span><span class="l-t">' + esc(e.titre) + '<small>' + esc(Contenu.mods[e.mod].titre) + '</small></span></a></li>').join('') + '</ul></section>' : '') +
      (notes.length ? '<section><h2>Notes</h2><div class="notes">' + notes.map((n) => '<div title="' + esc(n.titre) + '"><b>' + UI.nombre(n.note) + '</b><span><i style="height:' + Math.max(3, n.note * 5) + '%"></i></span><small>' + new Date(n.t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'numeric' }) + '</small></div>').join('') + '</div></section>' : '') +
      '<section><h2>Badges</h2><ul class="badges">' + Moteur.BADGES.map((b) => '<li class="' + (Donnees.d.badges[b.id] ? 'eu' : '') + '"><b>' + esc(b.nom) + '</b><span>' + esc(b.texte) + '</span></li>').join('') + '</ul></section></div>';
  };

  /* ==================== Réglages ==================== */
  P.reglages = function (app) {
    const r = Donnees.reglages(), E = Compte.E;
    const inter = (k, t, d) => '<label class="inter"><input type="checkbox" data-k="' + k + '"' + (r[k] ? ' checked' : '') + '><span class="bouton-i" aria-hidden="true"></span><span><b>' + t + '</b>' + (d ? '<small>' + d + '</small>' : '') + '</span></label>';
    const seg = (k, v, l) => '<span class="segment" role="radiogroup">' + l.map(([x, n]) => '<button role="radio" aria-checked="' + (x === v) + '" data-seg="' + k + '" data-v="' + x + '">' + n + '</button>').join('') + '</span>';
    const etat = { ok: 'Ta progression est sauvegardée en ligne.', envoi: 'Synchronisation…', horsligne: 'Hors ligne : tout est gardé sur cet appareil et sera envoyé plus tard.', serveur: E.erreur, erreur: E.erreur, arret: E.essai ? 'Mode essai local.' : '' }[E.statut];
    app.innerHTML = '<div class="page reglages"><header class="page-t"><h1>Réglages</h1></header>' +
      '<section id="ia"><h2>L\'IA de Tôpe</h2><p>Avec une IA, Tôpe répond à tes questions, explique tes erreurs, corrige les réponses rédigées, donne des indices et invente des exercices. Chacun utilise sa propre clé gratuite, qu\'aucun autre utilisateur ne peut voir.</p><div class="cles"></div><p class="petit" data-cout hidden>Une demande par question à Tôpe, par indice, par relecture et par réponse rédigée à noter. Valider ou exécuter du code n\'en coûte aucune. Khôde ne voit pas ce que tu utilises ailleurs avec la même clé.</p>' +
      '<form class="ajout"><label class="champ"><span>Colle ta clé ici</span><input type="password" autocomplete="off" spellcheck="false" data-cle placeholder="AIza… , gsk_… , sk-or-…"></label><label class="champ"><span>Fournisseur</span><select data-f><option value="">Reconnu tout seul</option>' + Object.entries(IA.FOURNISSEURS).map(([k, f]) => '<option value="' + k + '">' + f.nom + '</option>').join('') + '</select></label><button class="b plein">Connecter</button><p class="champ-err" role="alert"></p></form>' +
      '<div class="suit">' + inter('iaSuit', 'Retrouver ma clé sur mes autres appareils', '&nbsp;') + '</div><p class="petit">Compte connecté : <strong>' + esc(Compte.email()) + '</strong></p>' +
      '<h3>Où trouver une clé gratuite</h3><ul class="fourn">' + Object.values(IA.FOURNISSEURS).map((f) => '<li><a href="' + f.lien + '" target="_blank" rel="noopener noreferrer">' + f.nom + '</a>' + (f.conseil ? ' <span class="etq">Conseillé</span>' : '') + '<p>' + f.note + '</p></li>').join('') + '</ul><p class="petit">Les offres gratuites peuvent réutiliser ce que tu envoies pour améliorer leurs modèles : n\'écris rien de personnel dans tes réponses. Avec deux clés, Khôde passe à la seconde quand la première est à sa limite.</p>' +
      '</section>' +
      '<section><h2>Éditeur</h2><p>Aucune autocomplétion, jamais : c\'est toi qui écris.</p>' + inter('coloration', 'Colorer le code', 'Décoche pour écrire comme sur papier.') + inter('indentation', 'Décaler tout seul après « : »', 'Sans ça, tu fais toi-même tes espaces.') + '</section>' +
      '<section><h2>Affichage et rythme</h2><div class="ligne-r"><b>Thème</b>' + seg('theme', localStorage.getItem('khode:theme') || 'auto', [['auto', 'Automatique'], ['clair', 'Clair'], ['sombre', 'Sombre']]) + '</div><div class="ligne-r"><b>Objectif par jour</b>' + seg('objectif', r.objectif, [[1, '1'], [3, '3'], [5, '5'], [10, '10']]) + '</div></section>' +
      '<section><h2>Tôpe et les sons</h2><div class="ligne-r"><b>Sons</b>' + seg('volume', r.volume, [[0, 'Coupés'], [1, 'Discrets'], [2, 'Normaux']]) + '</div>' + inter('tope', 'Tôpe parle sans qu\'on lui demande', 'Décoche pour ne plus avoir ses bulles ni ses infos dans les cours.') + '</section>' +
      '<section><h2>Compte</h2><p><strong>' + esc(Compte.pseudo()) + '</strong>, ' + esc(Compte.email()) + '</p><p class="petit" data-sync>' + esc(etat || '') + '</p><div class="rangee"><button class="b" data-s>Synchroniser</button><a class="b" href="' + Compte.LHE + '" target="_blank" rel="noopener">Gérer le compte</a><button class="b" data-out>Se déconnecter</button><button class="b leger rouge" data-raz>Effacer ma progression</button></div></section></div>';

    const cles = $('.cles', app);
    /* Ce qu'il reste aujourd'hui sur une clé */
    const credit = (c) => {
      if (!c) return '';
      const env = c.sur ? '' : 'environ ', un = (n) => n + ' demande' + UI.s(n);
      if (c.reste === null) return '<div class="credit"><p><b>' + un(c.faits) + '</b> aujourd\'hui. ' + (c.f === 'mistral' ? 'L\'offre gratuite de Mistral se compte en milliard de jetons par mois : tu as de la marge.' : 'Limite inconnue pour ce modèle.') + '</p><p class="petit"><a href="' + c.lien + '" target="_blank" rel="noopener noreferrer">Compte exact chez ' + c.chez + '</a></p></div>';
      const p = c.max ? 100 * c.reste / c.max : 0;
      return '<div class="credit' + (!c.reste ? ' vide' : p <= 10 ? ' bas' : '') + '"><p>' + (c.reste ? 'Il te reste ' + env + '<b>' + un(c.reste) + '</b> sur ' + c.max + ' aujourd\'hui.' : '<b>Plus de demandes gratuites aujourd\'hui.</b>') + '</p>' +
        '<i class="jauge" aria-hidden="true"><i style="width:' + p + '%"></i></i><p class="petit">' + un(c.faits) + ' faite' + UI.s(c.faits) + ' avec Khôde. Remise à zéro à ' + c.retour + '. <a href="' + c.lien + '" target="_blank" rel="noopener noreferrer">Compte exact chez ' + c.chez + '</a></p>' +
        (c.lignes.length > 1 ? '<details><summary>Détail par modèle</summary><ul>' + c.lignes.map((x) => '<li><code>' + esc(x.modele) + '</code> ' + (x.max === null ? x.faits + ' faites' : x.reste + ' sur ' + x.max) + '</li>').join('') + '</ul><p class="petit">Khôde prend le premier, et passe au suivant quand il est vide.</p></details>' : '') + '</div>';
    };
    function rendCles() {
      const l = IA.lire();
      cles.innerHTML = l.map((k, i) => '<div class="cle"><div><b>' + esc(IA.FOURNISSEURS[k.f].nom) + '</b><small>clé …' + esc(k.cle.slice(-4)) + (l.length > 1 ? i === 0 ? ', utilisée en premier' : ', en secours' : '') + '</small></div><label class="sr" for="m-' + k.f + '">Modèle</label><select id="m-' + k.f + '" data-m="' + k.f + '"><option value="">Automatique (' + esc(k.ids[0]) + ')</option>' + k.ids.map((m) => '<option' + (m === k.choix ? ' selected' : '') + '>' + esc(m) + '</option>').join('') + '</select>' + (i ? '<button class="b petit-b" data-p="' + k.f + '">En premier</button>' : '') + '<button class="b-ico" data-x="' + k.f + '" aria-label="Retirer cette clé">' + ico('croix') + '</button>' + credit(IA.credits().cles.find((c) => c.f === k.f)) + '</div>').join('');
      $('[data-cout]', app).hidden = !l.length;
      $$('[data-m]', cles).forEach((s) => { s.onchange = () => IA.choisit(s.dataset.m, s.value); });
      $$('[data-x]', cles).forEach((b) => { b.onclick = () => { IA.retire(b.dataset.x); rendCles(); Route.barre(); }; });
      $$('[data-p]', cles).forEach((b) => { b.onclick = () => { IA.premier(b.dataset.p); rendCles(); }; });
    }
    rendCles();
    if (IA.active()) IA.actualise().then(() => { if (cles.isConnected) rendCles(); Route.barre(); });
    const f = $('.ajout', app), ch = $('[data-cle]', f), sel = $('[data-f]', f), err = $('.champ-err', f);
    ch.oninput = () => { const x = IA.devine(ch.value); if (x) sel.value = x; };
    f.onsubmit = async (e) => {
      e.preventDefault();
      err.textContent = '';
      if (!ch.value.trim()) { err.textContent = 'Colle d\'abord une clé.'; return; }
      const b = $('button', f);
      b.disabled = true; b.innerHTML = UI.attend('Vérification');
      try { const x = await IA.ajoute(ch.value, sel.value); ch.value = ''; sel.value = ''; rendCles(); Route.barre(); IA.actualise().then(() => { if (cles.isConnected) rendCles(); }); UI.toast(IA.FOURNISSEURS[x.f].nom + ' est connecté', 'juste'); if (IA.suit()) Compte.synchro(); } catch (x) { err.textContent = x.message; }
      b.disabled = false; b.textContent = 'Connecter';
    };
    $$('[data-k]', app).forEach((i) => { i.onchange = () => Donnees.regle(i.dataset.k, i.checked); });
    const suit = $('[data-k="iaSuit"]', app), dit = $('.suit small', app);
    const ditSuit = () => {
      dit.textContent = !IA.suit() ? 'Ta clé reste seulement dans ce navigateur.'
        : Compte.E.statut === 'serveur' ? 'Pas encore possible : la sauvegarde en ligne n\'est pas installée sur le serveur. En attendant, ta clé reste ici.'
          : 'Elle est enregistrée en ligne avec ta progression : connecte-toi ailleurs, elle y sera déjà.';
    };
    ditSuit();
    suit.onchange = () => { IA.suivre(suit.checked); rendCles(); ditSuit(); Compte.synchro(); };
    $$('[data-seg]', app).forEach((b) => { b.onclick = () => {
      const k = b.dataset.seg, v = k === 'objectif' || k === 'volume' ? +b.dataset.v : b.dataset.v;
      if (k === 'theme') poseTheme(v); else Donnees.regle(k, v);
      if (k === 'volume') Son.joue('juste');
      $$('[data-seg="' + k + '"]', app).forEach((x) => x.setAttribute('aria-checked', x === b));
    }; });
    $('[data-s]', app).onclick = async () => { await Compte.synchro(); Route.rafraichit(); };
    $('[data-out]', app).onclick = () => Compte.sortir();
    $('[data-raz]', app).onclick = async () => { if (await UI.confirme('Effacer toute ta progression ?', '<p>Niveaux, XP, badges, copies et réponses seront supprimés, ici et en ligne. C\'est définitif.</p>', 'Tout effacer')) { await Compte.razEnLigne(); UI.toast('Progression effacée'); Route.va('#/'); } };
  };

  /* Une clé collée quand elle ne quittait pas le navigateur : on demande avant de
     l'enregistrer en ligne, une seule fois, et jamais pendant un exercice. */
  let demande = false;
  P.demandeCle = function () {
    if (demande || document.body.classList.contains('en-seance') || $('dialog[open]') || !IA.aDecider()) return;
    demande = true;
    const fait = (oui) => () => { IA.suivre(oui); if (/^#\/reglages/.test(location.hash)) Route.rafraichit(); Compte.synchro(); };
    UI.fenetre({
      titre: 'Retrouver ta clé d\'IA partout ?',
      html: '<p>Jusqu\'ici, ta clé restait dans ce navigateur. Elle peut maintenant suivre ton compte : tu la retrouves sur chaque appareil où tu te connectes.</p><p class="petit">Elle est alors enregistrée en ligne avec ta progression. Aucun autre utilisateur ne peut la voir. Tu peux changer d\'avis dans les réglages.</p>',
      boutons: [{ nom: 'La garder ici', fait: fait(false) }, { nom: 'Oui, partout', genre: 'plein', fait: fait(true) }],
    });
  };

  /* ==================== Poser une question à Tôpe ==================== */
  /* « Génère-moi un exercice sur… », « tu peux me faire un exo de… » : Tôpe l'écrit
     vraiment, Python vérifie son corrigé. Les vraies questions restent des questions. */
  const V = '(?:^|[^\\wÀ-ÿ])', F = '(?![\\wÀ-ÿ])';
  const DEMANDE_EXO = new RegExp(V + '(g[ée]n[èée]re?\\w*|cr[ée]e\\w*|invente?\\w*|fabrique?\\w*|propose?\\w*|donne?\\w*|fai(?:s|t|re)|pr[ée]pare?\\w*|[ée]cri(?:s|re|t)\\w*|veux|voudrais|aimerais)' + F + '[^?]{0,40}?' + V + '(?:un|une|des|d\'|plusieurs|\\d+)\\s*(?:(?:nouv|autre|petit|vrai)\\w*\\s+)?(?:exo|exercice)s?' + F, 'i');
  const QUESTION = /^\s*(comment|pourquoi|quand|où|est-ce|qu'est|que |quel|c'est quoi)/i;
  function sectionIci() {
    const h = location.hash, m = /^#\/(?:module|cours|fiches)\/(\w+)/.exec(h);
    if (m) return m[1];
    const e = /^#\/exo\/([^/?]+)/.exec(h), s = Donnees.seance();
    const x = e ? Moteur.exo(decodeURIComponent(e[1])) : /^#\/seance/.test(h) && s && s.cur ? Moteur.exo(s.cur) : null;
    return x ? x.mod : null;
  }
  let contexte = null, fil = [], volet = null;
  /* Une page redessinée sur place (synchronisation) ne ferme pas la discussion :
     on met le volet de côté, puis on le rend si la page a encore droit à Tôpe. */
  P.gardeVolet = function () {
    const v = volet, f = fil;
    volet = null;
    return () => { if (contexte) { if (volet) volet.remove(); volet = v; fil = f; } else if (v) v.remove(); };
  };
  P.aide = function (ctx) {
    contexte = ctx;
    fil = [];
    if (volet) { volet.remove(); volet = null; }
    let b = $('#demander');
    if (!ctx) { if (b) b.remove(); return; }
    if (!b) { b = elt('<button id="demander" class="b" aria-label="Poser une question à Tôpe"><span class="d-trou">' + Tope.svg('repos') + '</span><span class="d-txt"><span class="d-long">Poser une question </span><span class="d-a">à </span>Tôpe</span></button>'); document.body.append(b); b.onclick = ouvre; }
  };
  function ouvre() {
    Tope.tait();
    const avec = IA.active();
    if (volet && !volet.hidden) { volet.hidden = true; const b = $('#demander'); if (b) b.focus(); return; }
    Son.joue('tope');
    if (volet && volet.dataset.ia === String(avec)) { volet.hidden = false; const z = $('.fil-ia', volet); z.scrollTop = z.scrollHeight; if (avec) $('textarea', volet).focus(); return; }
    if (volet) { volet.remove(); volet = null; }
    volet = elt('<aside class="volet" aria-label="Poser une question à Tôpe"><header><span class="v-trou">' + Tope.svg('salut') + '</span><h2>Tôpe</h2><button class="b-ico" aria-label="Fermer">' + ico('croix') + '</button></header><div class="fil-ia" aria-live="polite"><p class="petit">' + (avec ? 'Demande-moi ce que tu veux sur ce que tu as sous les yeux. Je t\'aide sans te donner la réponse. Je peux aussi t\'inventer un exercice : « Génère-moi un exercice sur… ».' : 'Pour te répondre, il me faut une IA. C\'est gratuit : tu crées une clé, tu la colles dans les réglages, et on discute. En attendant, je peux te raconter des choses.') + '</p></div>' + (avec ? '' : '<form class="v-sans"><a class="b plein" href="#/reglages">Donner une clé à Tôpe</a><button class="b" type="button" data-raconte>Raconte-moi quelque chose</button></form>') + '<form' + (avec ? '' : ' hidden') + '><textarea class="saisie" rows="2" aria-label="Ta question" placeholder="Pourquoi range(5) s\'arrête à 4 ?"></textarea><button class="b plein">Envoyer</button><a class="petit v-reste" href="#/reglages"></a></form></aside>');
    volet.dataset.ia = avec;
    const v = volet, sien = fil;
    v.onkeydown = (e) => { if (e.key === 'Escape') { e.stopPropagation(); ouvre(); } };
    const reste = () => { const c = IA.credits(); $('.v-reste', v).textContent = c.cles.length ? (c.large ? IA.resteTexte() : 'Il te reste ' + IA.resteTexte() + ' aujourd\'hui') : ''; };
    reste();
    if (avec) IA.actualise().then(reste);
    document.body.append(volet);
    const z = $('.fil-ia', volet), t = $('textarea', volet), f = $('form:last-of-type', volet), tete = $('.tope', volet);
    $('.b-ico', volet).onclick = ouvre;
    const bulle = (r, h) => { const e = elt('<div class="bulle ' + r + '">' + h + '</div>'); z.append(e); z.scrollTop = z.scrollHeight; return e; };
    fil.forEach((m) => bulle(m.role, MD.rendre(m.texte)));
    if (!avec) {
      const m = (/^#\/(?:module|cours|fiches)\/(\w+)/.exec(location.hash) || /^#\/exo\/(\w+)/.exec(location.hash) || [])[1];
      $('[data-raconte]', volet).onclick = () => { Son.joue('tope'); Tope.change(tete, 'content'); bulle('ia', MD.rendre(Tope.info(m))); };
      return;
    }
    f.onsubmit = async (e) => {
      e.preventDefault();
      const q = t.value.trim();
      if (!q || f.dataset.o) return;
      f.dataset.o = '1'; t.value = '';
      sien.push({ role: 'moi', texte: q });
      bulle('moi', MD.rendre(q));
      const r = bulle('ia', UI.attend(''));
      tete.dataset.h = 'pense';
      if (DEMANDE_EXO.test(q) && !QUESTION.test(q)) {
        r.innerHTML = '<p>' + UI.attend('J\'écris l\'exercice, puis Python vérifie mon corrigé…') + '</p>';
        try {
          const ex = await IA.genere({ theme: q, ici: sectionIci() });
          const l = (k) => [...new Set(ex.questions.flatMap((x) => x[k] || []))].join(', ');
          const dit = 'Voilà « ' + ex.titre + ' », en ' + Contenu.mods[ex.mod].titre + ', niveau ' + ex.niveau + '.' + (l('interdit') ? ' Interdit : ' + l('interdit') + '.' : '') + (l('exige') ? ' Imposé : ' + l('exige') + '.' : '') + (/\b(exos|exercices|plusieurs|\d+ ex)/i.test(q) ? ' J\'en écris un à la fois : redemande-moi pour le suivant.' : '');
          sien.push({ role: 'ia', texte: dit });
          r.innerHTML = '<p>' + esc(dit) + '</p><a class="b plein" href="#/exo/' + encodeURIComponent(ex.id) + '">Ouvrir l\'exercice' + ico('fleche') + '</a>';
          Son.joue('tope'); tete.dataset.h = 'content';
        } catch (x) { sien.pop(); r.innerHTML = '<p class="petit">' + esc(x.message) + '</p>'; tete.dataset.h = 'triste'; if (!t.value) t.value = q; }
        z.scrollTop = z.scrollHeight; reste(); delete f.dataset.o;
        return;
      }
      try { const x = await IA.discute(contexte ? contexte() : '', sien.slice(-9)); sien.push({ role: 'ia', texte: x }); r.innerHTML = MD.rendre(x); Son.joue('tope'); tete.dataset.h = 'content'; $$('.essai', r).forEach((k) => k.replaceWith(elt('<pre class="code"><code>' + MD.colore(k.dataset.code) + '</code></pre>'))); } catch (x) { sien.pop(); r.innerHTML = '<p class="petit">' + esc(x.message) + '</p>'; tete.dataset.h = 'triste'; if (!t.value) t.value = q; }
      z.scrollTop = z.scrollHeight;
      reste();
      delete f.dataset.o;
    };
    t.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); f.requestSubmit(); } };
    t.focus();
  }
})();
