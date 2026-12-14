/* Page d'accueil. On arrive sur la feuille, à la surface, puis on descend dans
   les galeries de Tôpe. Les nombres affichés sont comptés dans les contenus. */
(function () {
  const { ico, esc, $, $$, elt } = UI;
  const P = window.Pages;
  const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Un vrai exercice, avec un vrai bug. Les indices sont écrits ici : sans
     compte, il n'y a pas d'IA. */
  const ESSAI = {
    id: 'accueil', titre: 'Essai', intro: '', fourni: '', questions: [{
      type: 'code', avant: '', points: 1, exige: [], interdit: ['max', 'sorted'], indices: [], depart: '',
      enonce: '`maximum(L)` doit renvoyer le plus grand élément de `L`. Elle se trompe sur certaines listes. Corrige-la.',
      solution: 'def maximum(L):\n    m = L[0]\n    for x in L:\n        if x > m:\n            m = x\n    return m',
      tests: ['maximum([3, 8, 5]) == 8', 'maximum([-3, -1]) == -1', 'maximum([4]) == 4'],
    }],
  };
  const BUG = 'def maximum(L):\n    m = 0\n    for x in L:\n        if x > m:\n            m = x\n    return m';
  async function indice(code, res, n) {
    await new Promise((r) => setTimeout(r, 1500));
    if (res && res.erreur) return { ligne: res.erreur.ligne || 1, texte: 'Python s\'arrête ici : ' + res.erreur.message + (res.erreur.aide ? ' ' + res.erreur.aide : '') };
    const i = code.split('\n').findIndex((l) => /^\s*m\s*=\s*0\s*$/.test(l));
    if (i < 0) return { ligne: 2, texte: 'Regarde le test raté, et déroule ton code à la main sur cette liste.' };
    return { ligne: i + 1, extrait: 'm = 0', texte: n ? 'Il faut partir d\'une valeur qui est **dans la liste**. Laquelle existe à coup sûr ?' : 'Essaie avec `L = [-3, -1]`. Quel élément dépasse 0 ?' };
  }

  const ETAPES = [
    ['cours', 'Le cours', 'Court, avec des exemples que tu modifies et relances. Tu connais déjà ? Saute-le.'],
    ['exos', 'Les exercices', 'Une case par question, corrigée sur-le-champ. Tu réussis, ça monte d\'un cran.'],
    ['ds', 'Le mini-DS', 'Chronomètre et barème. Aucun retour avant de rendre ta copie.'],
    ['pb', 'Le problème', 'Un sujet long, façon concours, qui mélange les modules.'],
  ];
  const objet = {
    cours: '<i class="o-l"></i><i class="o-l s"></i><i class="o-l"></i><i class="o-l c"></i>',
    exos: '<code>for x in L:</code><code>&nbsp; s += x</code><span class="o-v">' + ico('coche') + '</span>',
    ds: '<span class="o-n"><b>15</b>/20</span><i class="o-l"></i><i class="o-l c"></i>',
    pb: '<b class="o-t">Épreuve d\'informatique</b><i class="o-l"></i><i class="o-l"></i><i class="o-l c"></i>',
  };
  const ATOUTS = [
    ['coche', 'Corrigé par le vrai Python', 'Ton code est testé tout de suite. Tu vois ce qui était attendu, et ce que tu as obtenu.'],
    ['crayon', 'Aucune autocomplétion', 'L\'éditeur colore et numérote. Les deux-points, les crochets et les noms, c\'est toi.'],
    ['monte', 'La difficulté te suit', 'Cinq niveaux par module. Elle monte quand tu réussis et redescend quand tu bloques.'],
    ['ampoule', 'Tôpe lit ton code', 'Bloqué ? Il vient marcher sur tes lignes et laisse un indice là où ça coince. Il lui faut une clé d\'IA, gratuite.'],
    ['horloge', 'Des copies sur 20', 'Mini-DS, sujets entiers et problèmes, notés question par question.'],
    ['telecharge', 'Même sans réseau', 'Une fois ouvert, Khôde marche hors ligne, sur ordinateur comme sur téléphone.'],
  ];
  const QUESTIONS = [
    ['C\'est gratuit ?', 'Oui, sans abonnement ni publicité.'],
    ['Pourquoi faut-il un compte ?', 'Pour garder ta progression. C\'est le même compte que LaTeX Home Edition : si tu en as déjà un, connecte-toi avec.'],
    ['L\'IA est-elle obligatoire ?', 'Non. Les tests, les corrigés, les indices écrits et les notes marchent sans. Pour discuter avec Tôpe ou lui faire lire ton code, tu ajoutes ta propre clé gratuite, chez Google, Groq, Mistral ou OpenRouter.'],
    ['Quel programme est couvert ?', 'Le tronc commun d\'informatique (ITC) des prépas scientifiques, de la première variable aux graphes et à SQL. Un module de vocabulaire reprend tout à zéro.'],
    ['Où va mon code ?', 'Python tourne dans ton navigateur. Tes réponses sont gardées avec ton compte. Elles ne partent vers une IA que si tu as ajouté ta clé.'],
  ];

  const vague = (n) => '<svg class="v-vague" viewBox="0 0 1440 70" preserveAspectRatio="none" aria-hidden="true"><path d="' + ['M0 34C180 8 330 54 560 38S980 6 1180 30s200 22 260 6V70H0z', 'M0 22C220 60 420 12 700 30s420 34 740-8V70H0z', 'M0 40C260 4 520 58 780 34s440-30 660 6V70H0z'][n % 3] + '"/></svg>';
  const nombre = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u202f');

  P.accueil = function (app) {
    const dedans = !!Compte.uid(), vif = () => app.contains(page);
    const tout = Object.values(Contenu.exos).concat(Object.values(Contenu.ds), Object.values(Contenu.problemes));
    const nb = { modules: Contenu.ORDRE.filter((m) => Contenu.mods[m]).length, sujets: tout.length, questions: tout.reduce((s, e) => s + e.questions.length, 0) };
    const action = dedans ? '<a class="b plein" href="#/">Ouvrir mon parcours' + ico('fleche') + '</a>' : '<a class="b plein" href="#/inscription">Commencer gratuitement' + ico('fleche') + '</a>';
    const theme = document.documentElement.dataset.theme === 'sombre' ? '' : ' data-theme="clair"';

    const page = elt('<div class="v">' +
      '<header class="v-barre"><div class="v-in"><a class="v-logo" href="#/accueil" data-vers="haut">' + P.logo + '</a><nav aria-label="Dans cette page"><button data-vers="etapes">Comment ça marche</button><button data-vers="essai">Essayer</button><button data-vers="modules">Modules</button><button data-vers="questions">Questions</button></nav>' +
      (dedans ? '<a class="b" href="#/">Mon parcours</a>' : '<a class="b" href="#/connexion">Se connecter</a>') + '</div></header>' +

      '<section class="v-haut" id="v-haut"><div class="v-in"><div class="v-scene"><div class="v-papiers" aria-hidden="true"><span class="v-p a"><code>for x in L:</code></span><span class="v-p b"><b class="manus rouge">18</b>/20</span><span class="v-p c"><code>L[-1]</code></span><span class="v-p d"><code>O(n log n)</code></span></div>' +
      '<div class="v-terrier"><i class="v-fosse"></i><button class="v-tope" type="button" aria-label="Tôpe, la taupe de Khôde : lui faire dire quelque chose">' + Tope.svg('creuse') + '</button><svg class="v-butte" viewBox="0 0 560 130" preserveAspectRatio="none" aria-hidden="true"><path d="M0 130C60 128 96 92 130 58c12-12 24-14 38-6 60 34 164 34 224 0 14-8 26-6 38 6 34 34 70 70 130 72z"/></svg><b></b><b></b><b></b><b></b><b></b></div>' +
      '<div class="v-bulle" role="status"><p></p></div></div>' +
      '<div class="v-titre"><h1>Code comme<br>au <mark>concours</mark>.</h1><p>Les cours, les exercices et les DS d\'informatique de prépa. Tu écris du vrai Python, et il est corrigé tout de suite.</p><div class="rangee">' + action + '<button class="b" data-vers="essai">' + (dedans ? 'Voir un exercice' : 'Essayer sans compte') + '</button></div></div></div></section>' +

      '<div class="v-sol" data-theme="sombre">' +
      '<section class="v-s s1" id="v-etapes">' + vague(0) + '<button class="v-descend" type="button" data-vers="etapes" aria-label="Descendre">' + ico('fleche') + '</button><div class="v-in"><h2>Un tunnel, quatre étapes</h2><p class="v-sous">Tu choisis tes modules. Khôde te fait avancer dans l\'ordre.</p>' +
      '<div class="v-tunnel"><i class="v-boyau"></i><ol>' + ETAPES.map(([k, t, d]) => '<li><span class="v-o o-' + k + '" aria-hidden="true"' + theme + '>' + objet[k] + '</span><div><h3>' + t + '</h3><p>' + d + '</p></div></li>').join('') + '</ol><span class="v-marche" aria-hidden="true">' + Tope.svg('repos', 'debout') + '</span></div></div></section>' +

      '<section class="v-s s2" id="v-essai">' + vague(1) + '<div class="v-in v-deux"><div><h2>Cette fonction est fausse</h2><p class="v-sous">Valide pour voir le test qui casse. Puis clique sur <strong>Aide</strong> : Tôpe vient voir.</p><p class="petit">Ici, ses indices sont écrits d\'avance. Une fois connecté, une IA lit vraiment ce que tu as écrit.</p></div><div class="v-feuille feuille"' + theme + '></div></div></section>' +

      '<section class="v-s s3" id="v-atouts">' + vague(2) + '<div class="v-in v-deux large"><div class="v-grand" aria-hidden="true">' + Tope.svg('pense') + '</div><div><h2>Tout pour le jour du DS</h2><ul class="v-atouts">' + ATOUTS.map(([i, t, d]) => '<li>' + ico(i) + '<div><h3>' + t + '</h3><p>' + d + '</p></div></li>').join('') + '</ul></div></div>' +
      '<div class="v-in"><ul class="v-nombres"><li><b>' + nb.modules + '</b>modules</li><li><b>' + nombre(nb.sujets) + '</b>exercices et sujets</li><li><b>' + nombre(nb.questions) + '</b>questions corrigées</li><li><b>0</b>ligne écrite à ta place</li></ul></div></section>' +

      '<section class="v-s s4" id="v-modules">' + vague(0) + '<div class="v-in"><h2>Jusqu\'où tu veux creuser</h2><p class="v-sous">De ta première variable aux plus courts chemins. Commence où tu veux.</p><div class="v-galeries">' +
      Contenu.CHAPITRES.map((c) => '<div class="v-g"><h3>' + esc(c.nom) + '</h3><ul>' + c.mods.filter((m) => Contenu.mods[m]).map((m) => '<li><a href="#/module/' + m + '">' + esc(Contenu.mods[m].titre) + '</a></li>').join('') + '</ul></div>').join('') + '</div></div></section>' +

      '<section class="v-s s5" id="v-questions">' + vague(1) + '<div class="v-in v-deux"><h2>Avant de te lancer</h2><div class="v-faq">' + QUESTIONS.map(([q, r]) => '<details><summary>' + esc(q) + '</summary><p>' + esc(r) + '</p></details>').join('') + '</div></div>' +
      '<div class="v-in v-fin">' + Tope.svg('salut') + '<h2>On creuse ?</h2><div class="rangee">' + action + '</div></div>' +
      '<footer class="v-in v-pied"><span>' + P.logo + '</span><a href="https://github.com/Slipers/khode" target="_blank" rel="noopener">Code source</a><a href="' + esc(Compte.LHE) + '" target="_blank" rel="noopener">LaTeX Home Edition</a>' + (dedans ? '' : '<a href="#/connexion">Se connecter</a>') + '</footer></section></div></div>');
    /* Pas de « ? » ou de « : » seul en début de ligne */
    const w = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) w.currentNode.data = w.currentNode.data.replace(/ ([?!:;»])/g, '\u00a0$1');
    app.innerHTML = '';
    app.append(page);

    /* ---------- Aller à une partie ---------- */
    $$('[data-vers]', page).forEach((b) => { b.onclick = (e) => { e.preventDefault(); $('#v-' + b.dataset.vers, page).scrollIntoView({ behavior: calme() ? 'auto' : 'smooth', block: 'start' }); }; });

    /* ---------- Tôpe sort de terre, une fois l'écran d'ouverture parti ---------- */
    const trou = $('.v-terrier', page), grand = $('.v-tope .tope', page), bulle = $('.v-bulle', page);
    let tait = null;
    const dit = (t) => { clearTimeout(tait); tait = setTimeout(() => bulle.classList.remove('vue'), 3500 + t.length * 60); bulle.firstElementChild.innerHTML = MD.ligne(t); bulle.classList.remove('vue'); void bulle.offsetWidth; bulle.classList.add('vue'); };
    (function attend() {
      if (!vif()) return;
      if (document.querySelector('#charge:not(.parti)')) { setTimeout(attend, 80); return; }
      trou.classList.add('sorti');
      setTimeout(() => { grand.dataset.h = 'salut'; dit('Salut, moi c\'est **Tôpe**. Tu me suis ?'); }, calme() ? 0 : 900);
      setTimeout(() => { if (grand.dataset.h === 'salut') grand.dataset.h = 'repos'; }, 4200);
    })();
    $('.v-tope', page).onclick = () => { Son.joue('tope'); Tope.change(grand, 'content'); dit(Tope.info('general')); };
    /* Il suit la souris des yeux */
    const regarde = (e) => {
      if (!vif()) { removeEventListener('pointermove', regarde); return; }
      if (e.pointerType === 'touch' || scrollY > innerHeight) return;
      const r = grand.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height * 0.48, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 260) * 5.5;
      grand.style.setProperty('--rx', (dx / d * k).toFixed(1) + 'px');
      grand.style.setProperty('--ry', (dy / d * k).toFixed(1) + 'px');
    };
    if (!calme()) addEventListener('pointermove', regarde, { passive: true });

    /* ---------- Le tunnel : il va d'une étape à l'autre ---------- */
    const tunnel = $('.v-tunnel', page), pas = $$('li', tunnel), marche = $('.v-marche', tunnel), mt = $('.tope', marche);
    let la = -1, tourne = null, arret = null;
    function vers(i, net) {
      const o = $('.v-o', pas[i]), T = tunnel.getBoundingClientRect(), r = o.getBoundingClientRect(), etroit = matchMedia('(max-width: 860px)').matches;
      const x = etroit ? r.right - T.left - 26 : r.left - T.left - 66, y = r.bottom - T.top - marche.offsetHeight + (etroit ? 10 : 12);
      const avant = new DOMMatrixReadOnly(getComputedStyle(marche).transform), d = Math.hypot(x - avant.e, y - avant.f), duree = net || calme() ? 0 : Math.min(1900, 300 + d * 4.5);
      marche.style.transitionDuration = duree + 'ms';
      marche.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      mt.dataset.sens = x < avant.e ? 'g' : 'd';
      clearTimeout(arret);
      if (duree) mt.dataset.h = 'marche';
      pas.forEach((p, k) => p.classList.toggle('ici', k === i));
      arret = setTimeout(() => { mt.dataset.h = ['repos', 'content', 'pense', 'fete'][i]; }, duree);
      la = i;
    }
    const lance = () => { if (tourne || calme()) return; tourne = setInterval(() => { if (!vif()) { clearInterval(tourne); return; } if (!tunnel.matches(':hover')) vers((la + 1) % pas.length); }, 4200); };
    pas.forEach((p, i) => p.addEventListener('pointerenter', () => { if (la !== i) vers(i); }));
    vers(0, true);
    new IntersectionObserver((l) => { if (l.some((x) => x.isIntersecting)) lance(); else { clearInterval(tourne); tourne = null; } }, { threshold: 0.3 }).observe(tunnel);
    new ResizeObserver(() => { if (vif()) vers(Math.max(0, la), true); }).observe(tunnel);

    /* ---------- L'essai ---------- */
    const feuille = $('.v-feuille', page);
    const q = Question.cree(ESSAI, 0, { mode: 'exo', libre: true, num: '1', valeur: BUG, aide: indice, fini: (i, R) => {
      if (!R.note) return;
      Balade.fete();
      feuille.append(elt('<div class="v-bravo">' + Tope.svg('fete') + '<div><p><strong>Corrigé.</strong> ' + (dedans ? 'Il y en a d\'autres dans ton parcours.' : 'Il reste ' + nombre(nb.questions) + ' questions.') + '</p>' + action + '</div></div>'));
      Son.joue('reussi', 350);
      setTimeout(() => { const b = $('.v-bravo', feuille); if (b) b.scrollIntoView({ block: 'nearest', behavior: calme() ? 'auto' : 'smooth' }); }, 900);
    } });
    feuille.append(q.el);
  };
})();
