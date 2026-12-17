/* Pages de travail : exercice, séance guidée, DS, copie corrigée. */
(function () {
  const { ico, esc, $, $$, elt } = UI;
  const P = window.Pages;
  let chrono = null, veille = null;
  P.quitte = () => { clearInterval(chrono); clearTimeout(veille); chrono = null; document.body.classList.remove('en-seance'); };

  /* ---------- Un exercice, question par question ---------- */
  P.recommenceExo = function (zone, ex, o) {
    Balade.arrete(true);
    Donnees.oublieReponses(ex.id);
    P.rendExo(zone, ex, Object.assign({}, o, { neuf: true }));
    const h = zone.getBoundingClientRect().top + scrollY - 90;
    if (scrollY > h) scrollTo(0, Math.max(0, h));
  };
  P.rendExo = function (zone, ex, o) {
    const refait = o.neuf, t0 = Date.now();
    zone.innerHTML = '<article class="feuille copie"><header class="exo-t"><div class="exo-haut"><p class="surtitre">' + (ex.genre ? (ex.genre === 'ds' ? 'Mini-DS' : 'Problème') + ' · ' + ex.duree + ' min' : esc(Contenu.mods[ex.mod].titre) + ' · niveau ' + ex.niveau + (ex.ia ? ' · créé par l\'IA' : '') + (ex.source ? ' · d\'après le TP de cours' : '')) + '</p><button type="button" class="b leger petit-b recommence-exo" hidden title="Effacer tes réponses et repartir de zéro">' + ico('recommence') + 'Recommencer</button></div><h1>' + esc(ex.titre) + '</h1>' + (ex.demande ? '<p class="demande">Ta demande : « ' + esc(ex.demande) + ' »</p>' : '') + '</header>' +
      (ex.intro ? '<div class="exo-i txt">' + MD.rendre(ex.intro) + '</div>' : '') + (ex.fourni ? '<div class="exo-i"><p class="petit">Code fourni, déjà exécuté :</p><pre class="code"><code>' + MD.colore(ex.fourni) + '</code></pre></div>' : '') +
      (ex.questions.some((q) => q.type === 'sql') ? P.schemaSQL(ex) : '') + '<div class="questions"></div><footer class="exo-f"></footer></article>';
    const qs = $('.questions', zone), pied = $('.exo-f', zone), faits = new Set();
    const cases = ex.questions.map((q, i) => {
      const c = Question.cree(ex, i, { mode: 'exo', neuf: refait, change: () => { rec.hidden = false; }, fini: (k, R, revu) => { rec.hidden = false; faits.add(k); if (revu && clos) revise(); else etat(k); } });
      if (c.R.fini) faits.add(i);
      qs.append(c.el);
      return c;
    });
    /* Recommencer quand on veut : on efface les réponses et on repart d'une copie blanche */
    const rec = $('.recommence-exo', zone);
    rec.hidden = !cases.some((c) => c.R.fini || c.R.essais > 0 || (c.R.v !== undefined && String(c.R.v).trim() !== '' && String(c.R.v).trim() !== String(c.q.depart || '').trim()));
    rec.onclick = async () => {
      if (!(await UI.confirme('Recommencer cet exercice ?', '<p>Tes réponses sont effacées et tu repars d\'une copie blanche. Ton meilleur résultat reste dans ton suivi.</p>', 'Recommencer'))) return;
      P.recommenceExo(zone, ex, o);
    };
    let clos = false;
    function etat(k) {
      const n = faits.size, N = cases.length;
      if (n < N) {
        pied.innerHTML = '<p class="petit">' + n + ' question' + UI.s(n) + ' sur ' + N + '</p>';
        if (o.passe) { const b = elt('<button class="b leger">Passer cet exercice' + ico('fleche') + '</button>'); b.onclick = o.passe; pied.append(b); }
        return;
      }
      if (clos) return;
      clos = true;
      clearTimeout(veille);
      const tot = ex.questions.reduce((a, q) => a + q.points, 0);
      const score = cases.reduce((a, c) => a + (c.R.note || 0) * c.q.points, 0) / tot;
      o.fini(score, pied, { secondes: (Date.now() - t0) / 1000, notes: cases.map((c) => c.R.note || 0), vif: k !== undefined });
      if (k !== undefined) setTimeout(() => pied.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 200);
    }
    /* Une question comptée juste après coup : la note de l'exercice suit, sans le recompter */
    function revise() {
      const tot = ex.questions.reduce((a, q) => a + q.points, 0), score = cases.reduce((a, c) => a + (c.R.note || 0) * c.q.points, 0) / tot;
      if (!ex.genre) Moteur.revise(ex, score);
      clos = false; etat();
      UI.toast('Note de l\'exercice mise à jour : ' + Math.round(score * 100) + ' %.', 'juste');
    }
    etat();
    /* Deux minutes et demie sans rien écrire : Tôpe passe la tête, une fois */
    let dit = false;
    const guette = () => { clearTimeout(veille); if (dit || clos) return; veille = setTimeout(() => { if (!zone.isConnected || document.hidden || clos) return; dit = true; const c = cases.find((x) => !x.R.fini); Tope.bulle(c && c.ed && IA.active() ? 'Bloqué à la question ' + (cases.indexOf(c) + 1) + ' ? Clique sur « Aide » : je viens lire ton code.' : c && c.q.indices.length > c.R.indices ? 'Bloqué ? La question ' + (cases.indexOf(c) + 1) + ' a un indice. Le prendre coûte moins cher qu\'abandonner.' : 'Bloqué ? Déroule le code à la main sur un tout petit exemple. Ou pose-moi une question.', { h: 'pense' }); }, 150000); };
    ['keydown', 'pointerdown'].forEach((n) => zone.addEventListener(n, guette));
    guette();
    if (!refait) { const p = cases.find((c) => !c.R.fini); if (p && matchMedia('(min-width:800px)').matches && cases[0] === p) p.focus(); }
    P.aide(() => 'Exercice « ' + ex.titre + ' » :\n' + ex.intro + '\n' + ex.questions.map((q, i) => (i + 1) + ') ' + q.enonce + (cases[i].R.v ? '\nRéponse actuelle de l\'élève :\n' + cases[i].R.v : '')).join('\n'));
    return cases;
  };

  const bilan = (r, ex, score, vif) => {
    const M = Contenu.mods[ex.mod], mieux = r.apres > r.avant, moins = r.apres < r.avant;
    if (vif) Son.joue(mieux ? 'niveau' : score >= 0.8 ? 'reussi' : score >= 0.5 ? 'moyen' : 'faux', 420);
    return '<div class="bilan ' + (score >= 0.8 ? 'juste' : score >= 0.5 ? 'moyen' : 'faux') + '">' + Tope.svg(mieux ? 'fete' : Tope.humeur(score)) + '<p class="manus">' + (score >= 0.95 ? 'Très bien' : score >= 0.8 ? 'Bien' : score >= 0.5 ? 'Encore un effort' : 'À retravailler') + '</p><div><p><strong>+' + r.xp + ' XP</strong></p><p>' +
      (mieux ? esc(M.titre) + ' : tu passes au niveau ' + r.apres + '.' : moins ? esc(M.titre) + ' : on redescend au niveau ' + r.apres + ' pour consolider.' : score >= 0.8 ? 'Encore une réussite comme celle-ci pour monter de niveau.' : 'Tu restes au niveau ' + r.apres + ' : le prochain exercice sera du même genre.') + '</p><p class="mot">' + esc(Tope.mot(score)) + '</p></div>' + Pages.pastilles(ex.mod) + '</div>';
  };
  P.feteBadges = (l) => (l || []).forEach((b, i) => { UI.toast('Badge obtenu : ' + b.nom, 'juste'); Son.joue('badge', 1250 + i * 500); });

  /* Exercice choisi dans la liste d'un module */
  P.exo = function (app, id) {
    const ex = Moteur.exo(id) || Contenu.ds[id] || Contenu.problemes[id];
    if (!ex) return P.introuvable(app);
    Python.demarre();
    const rep = Donnees.reponses(id), tout = ex.questions.every((q, i) => rep[i] && rep[i].fini);
    const retour = ex.genre ? '#/ds' : '#/module/' + ex.mod;
    app.innerHTML = '<div class="page large"><a class="fil" href="' + retour + '">' + ico('retour') + (ex.genre ? 'DS et problèmes' : esc(Contenu.mods[ex.mod].titre)) + '</a><div class="z"></div></div>';
    const lance = (neuf) => P.rendExo($('.z', app), ex, {
      neuf,
      fini: (score, pied, i) => {
        let h = '';
        if (i.vif) {
          if (ex.genre) { const r = Moteur.noteDS({ ex: ex.id, titre: ex.titre, genre: ex.genre, mods: ex.mods, note: score * 20, libre: true, n: ex.questions.length, s: i.secondes }); h = '<div class="bilan juste"><p class="manus">' + UI.nombre(score * 20) + '/20</p><div><p><strong>+' + r.xp + ' XP</strong></p></div></div>'; P.feteBadges(r.badges); } else { const r = Moteur.resultat(ex, score); h = bilan(r, ex, score, true); P.feteBadges(r.badges); }
        }
        pied.innerHTML = h + '<div class="rangee"><button class="b" data-r>' + ico('recommence') + 'Refaire</button><a class="b plein" href="' + retour + '">Terminer</a></div>';
        $('[data-r]', pied).onclick = () => { Balade.arrete(true); Donnees.oublieReponses(ex.id); lance(true); scrollTo(0, 0); };
      },
    });
    lance(false);
    if (tout) scrollTo(0, 0);
  };

  /* ==================== Séance guidée ==================== */
  P.seance = function (app) {
    const s = Donnees.seance();
    if (!s || s.etape === 'fin' && !s.bilan) { Route.va('#/'); return; }
    document.body.classList.add('en-seance');
    Python.demarre();
    const sauve = () => Donnees.seance(s);
    const va = (e) => { s.etape = e; sauve(); P.seance(app); scrollTo(0, 0); };
    const K = Moteur.ETAPES.findIndex((e) => e[0] === s.etape);
    app.innerHTML = '<div class="seance"><nav class="etapes" aria-label="Étapes de la séance"><a class="b-ico" href="#/" aria-label="Quitter la séance (elle est enregistrée)">' + ico('croix') + '</a><ol>' +
      Moteur.ETAPES.map(([id, nom], i) => '<li class="' + (s.etape === 'fin' || i < K ? 'fait' : i === K ? 'ici' : '') + '"><button data-e="' + id + '"' + (i === K ? ' aria-current="step"' : '') + '>' + nom + '</button></li>').join('') + '</ol><p class="etapes-i"></p></nav><div class="z"></div></div>';
    $$('[data-e]', app).forEach((b) => { b.onclick = () => { if (b.dataset.e !== s.etape) va(b.dataset.e); }; });
    const z = $('.z', app), info = $('.etapes-i', app);

    if (s.etape === 'cours') {
      const id = s.mods[Math.min(s.cours, s.mods.length - 1)], n = s.mods.length;
      info.textContent = n > 1 ? 'Cours ' + (s.cours + 1) + ' sur ' + n : '';
      const suite = (lu) => { if (lu) { Moteur.ecritMod(id, { cours: Date.now() }); P.feteBadges(Moteur.badges()); } if (s.cours + 1 < n) { s.cours++; va('cours'); } else va('exos'); };
      const f = P.rendCours(z, id, { passe: () => suite(false) });
      const b = elt('<button class="b plein">' + (s.cours + 1 < n ? 'Cours suivant : ' + esc(Contenu.mods[s.mods[s.cours + 1]].titre) : 'Passer aux exercices') + ico('fleche') + '</button>');
      b.onclick = () => suite(true);
      f.append(b);
      P.aide(() => 'Cours « ' + Contenu.mods[id].titre + ' »\n' + Contenu.mods[id].fiche);
      return;
    }

    if (s.etape === 'exos') {
      if (s.faits.length >= s.nb && !s.cur) return finExos();
      let ex = s.cur && Moteur.exo(s.cur);
      if (!ex) {
        ex = Moteur.choisir(s.mods, s.faits.map((f) => f.id).concat(s.passes || []));
        if (!ex) return finExos(true);
        s.cur = ex.id;
        const r = Donnees.d.exos[ex.id];
        s.neuf = !!r;
        sauve();
      }
      info.textContent = 'Exercice ' + Math.min(s.faits.length + 1, s.nb) + ' sur ' + s.nb;
      const neuf = s.neuf;
      if (neuf) { s.neuf = false; sauve(); }
      P.rendExo(z, ex, {
        neuf,
        passe: () => { s.passes = (s.passes || []).concat(ex.id); s.cur = null; va('exos'); },
        fini: (score, pied, i) => {
          const vif = i.vif || !s.res;
          let r = s.res;
          if (i.vif || !r) { r = Moteur.resultat(ex, score); s.res = r; s.xp += r.xp; P.feteBadges(r.badges); r = s.res = { xp: r.xp, avant: r.avant, apres: r.apres }; sauve(); }
          pied.innerHTML = bilan(r, ex, score, vif) + '<div class="rangee"></div>';
          const der = s.faits.length + 1 >= s.nb, b = elt('<button class="b plein">' + (der ? 'Continuer' : 'Exercice suivant') + ico('fleche') + '</button>');
          b.onclick = () => { s.faits.push({ id: ex.id, mod: ex.mod, niv: ex.niveau, score }); s.cur = null; s.res = null; va('exos'); };
          $('.rangee', pied).append(b);
          b.focus({ preventScroll: true });
        },
      });
      return;
    }

    function finExos(vide) {
      const ok = s.faits.filter((f) => f.score >= 0.8).length;
      info.textContent = '';
      z.innerHTML = '<div class="page"><header class="page-t"><h1>' + (vide && !s.faits.length ? 'Tu as fait le tour des exercices' : 'Entraînement terminé') + '</h1><p>' + (s.faits.length ? ok + ' réussi' + UI.s(ok) + ' sur ' + s.faits.length + '. ' : '') + (ok >= s.faits.length * 0.6 ? 'Tu es prêt pour le mini-DS.' : 'Tu peux encore t\'entraîner, ou tenter le mini-DS.') + '</p></header>' + Tope.carteInfo(s.mods[Math.floor(Math.random() * s.mods.length)], { h: ok >= s.faits.length * 0.6 ? 'content' : 'repos', titre: 'Une pause ? Le savais-tu :' }) +
        '<ol class="liste">' + s.faits.map((f) => { const e = Moteur.exo(f.id); return e ? '<li><div><span class="l-niv">' + f.niv + '</span><span class="l-t">' + esc(e.titre) + '</span><span class="l-e ' + (f.score >= 0.8 ? 'juste' : f.score >= 0.5 ? 'moyen' : 'faux') + '">' + (f.score >= 0.8 ? 'réussi' : f.score >= 0.5 ? 'presque' : 'à revoir') + '</span></div></li>' : ''; }).join('') + '</ol>' +
        '<div class="rangee"><button class="b plein" data-ds>Passer au mini-DS' + ico('fleche') + '</button><button class="b" data-plus>Encore 3 exercices</button><button class="b leger" data-ia>' + ico('plus') + 'Un exercice sur mesure (IA)</button></div></div>';
      $('[data-ds]', z).onclick = () => va('ds');
      $('[data-plus]', z).onclick = () => { s.nb = s.faits.length + 3; if (vide) s.passes = []; const e = Moteur.choisir(s.mods, s.faits.map((f) => f.id)); if (!e) { UI.toast('Plus d\'exercice disponible sur ces modules. Essaie un exercice inédit avec l\'IA.'); return; } va('exos'); };
      $('[data-ia]', z).onclick = () => {
        const m = s.mods.slice().sort((a, b) => Moteur.maitrise(a) - Moteur.maitrise(b))[0];
        P.inventer({ mod: m, apres: (e) => { if (!/^#\/seance/.test(location.hash)) return Route.va('#/exo/' + encodeURIComponent(e.id)); s.nb = s.faits.length + 1; s.cur = e.id; s.neuf = false; va('exos'); } });
      };
    }

    if (s.etape === 'ds') {
      const c = Donnees.copie();
      if (c && c.seance === s.id && !c.rendu) { P.rendDS(z, c, (t) => { s.dsT = t; sauve(); P.seance(app); scrollTo(0, 0); }); return; }
      if (s.dsT) {
        P.rendCopie(z, s.dsT, '<button class="b plein" data-pb>Passer au problème' + ico('fleche') + '</button><button class="b" data-fin>Terminer la séance</button>');
        $('[data-pb]', z).onclick = () => va('probleme');
        $('[data-fin]', z).onclick = () => finir();
        return;
      }
      const d = Moteur.composeDS(s.mods, s.mods.length > 1 ? 40 : 30), parts = d.parts.map(Contenu.trouve);
      z.innerHTML = '<div class="page"><header class="page-t"><h1>Mini-DS</h1><p>' + d.duree + ' minutes, noté sur 20. Aucun retour avant de rendre la copie : comme en vrai.</p></header>' + Tope.carte('<p>Pendant le DS, je rentre dans mon trou et je me tais. Un conseil avant : lis tout le sujet, et commence par ce que tu sais faire.</p>', 'salut') + '<ul class="liste">' + parts.map((p) => '<li><div><span class="l-t">' + esc(p.titre) + '</span><span class="l-q">' + p.questions.length + ' questions</span></div></li>').join('') + '</ul><div class="rangee"><button class="b plein" data-go>' + ico('horloge') + 'Commencer, le temps tourne</button><button class="b leger" data-passe>Passer au problème' + ico('fleche') + '</button></div></div>';
      $('[data-go]', z).onclick = () => { Son.joue('cloche'); Donnees.copie({ cle: 'ds' + Date.now(), seance: s.id, parts: d.parts, duree: d.duree, debut: Date.now(), titre: 'Mini-DS : ' + s.mods.slice(0, 3).map((m) => Contenu.mods[m].titre).join(', ') + (s.mods.length > 3 ? '…' : ''), mods: s.mods, genre: 'ds' }); va('ds'); };
      $('[data-passe]', z).onclick = () => va('probleme');
      return;
    }

    if (s.etape === 'probleme') {
      const l = Moteur.sujetPour(s.mods, 'probleme');
      let pb = s.pb && Contenu.problemes[s.pb];
      if (!pb) {
        if (!l.length) return finir();
        z.innerHTML = '<div class="page"><header class="page-t"><h1>Problème type concours</h1><p>Un sujet long qui mélange plusieurs notions. Il est corrigé question par question : prends ton temps.</p></header>' + Tope.carte('<p>Un problème de concours se mange par petits bouts. Si une question résiste, admets son résultat et passe à la suivante.</p>', 'repos') + '<ol class="liste">' + l.slice(0, 4).map((x, i) => '<li><a href="#" data-pb="' + esc(x.id) + '"><span class="l-t">' + esc(x.titre) + (i ? '' : ' <small>conseillé</small>') + '</span><span class="l-q">' + x.questions.length + ' questions, ' + x.duree + ' min</span></a></li>').join('') + '</ol><div class="rangee"><button class="b" data-fin>Terminer la séance</button></div></div>';
        $$('[data-pb]', z).forEach((a) => { a.onclick = (e) => { e.preventDefault(); s.pb = a.dataset.pb; const r = Donnees.reponses(s.pb); s.neuf = Contenu.problemes[s.pb].questions.every((q, i) => r[i] && r[i].fini); va('probleme'); }; });
        $('[data-fin]', z).onclick = finir;
        return;
      }
      const neuf = s.neuf;
      s.neuf = false; sauve();
      P.rendExo(z, pb, {
        neuf, passe: () => finir(),
        fini: (score, pied, i) => {
          if (i.vif) { const r = Moteur.noteDS({ ex: pb.id, titre: pb.titre, genre: 'probleme', mods: pb.mods, note: score * 20, libre: true, n: pb.questions.length, s: i.secondes }); s.xp += r.xp; sauve(); P.feteBadges(r.badges); }
          pied.innerHTML = '<div class="bilan ' + (score >= 0.5 ? 'juste' : 'moyen') + '"><p class="manus">' + UI.nombre(score * 20) + '/20</p><div><p>Problème terminé.</p></div></div><div class="rangee"><button class="b plein">Voir le bilan' + ico('fleche') + '</button></div>';
          $('.b', pied).onclick = finir;
        },
      });
      $('.exo-f .b.leger', z) && ($('.exo-f .b.leger', z).firstChild.textContent = 'Arrêter là et voir le bilan');
      return;
    }

    function finir() {
      const ds = s.dsT && Donnees.d.ds.find((d) => d.t === s.dsT);
      s.bilan = { ok: s.faits.filter((f) => f.score >= 0.8).length, n: s.faits.length, note: ds ? ds.note : null };
      if (ds) s.xp += Math.round(ds.note * 4);
      va('fin');
    }
    if (s.etape === 'fin') {
      const revoir = [...new Set(s.faits.filter((f) => f.score < 0.6).map((f) => f.id))].map(Moteur.exo).filter(Boolean);
      const der = Contenu.ORDRE.indexOf(s.mods[s.mods.length - 1]), suiv = Contenu.ORDRE.slice(der + 1).concat(Contenu.ORDRE).find((m) => Moteur.mod(m).niv < 3 && !s.mods.includes(m)) || Moteur.conseil();
      z.innerHTML = '<div class="page fin"><header class="page-t"><h1>Séance terminée</h1></header>' + Tope.carte('<p>' + (s.bilan.note !== null && s.bilan.note >= 14 ? 'Beau travail. ' : '') + (revoir.length ? 'Avant demain, refais « ' + esc(revoir[0].titre) + ' » sans regarder le corrigé. C\'est ce qui te fera le plus progresser.' : 'Rien à revoir. Reviens demain : un peu chaque jour vaut mieux que tout le dimanche soir.') + '</p>', revoir.length ? 'salut' : 'fete') + '<div class="chiffres"><div><b>+' + s.xp + '</b><span>XP</span></div>' + (s.bilan.n ? '<div><b>' + s.bilan.ok + '/' + s.bilan.n + '</b><span>exercices réussis</span></div>' : '') + (s.bilan.note !== null ? '<div><b class="manus rouge">' + UI.nombre(s.bilan.note) + '/20</b><span>au mini-DS</span></div>' : '') + '</div>' +
        '<section><h2>Où tu en es</h2><ul class="liste">' + s.mods.map((m) => '<li><a href="#/module/' + m + '"><span class="l-t">' + esc(Contenu.mods[m].titre) + '</span>' + P.pastilles(m) + '</a></li>').join('') + '</ul></section>' +
        (revoir.length ? '<section><h2>À refaire</h2><ul class="liste">' + revoir.map((e) => '<li><a href="#/exo/' + encodeURIComponent(e.id) + '"><span class="l-niv">' + e.niveau + '</span><span class="l-t">' + esc(e.titre) + '</span></a></li>').join('') + '</ul></section>' : '') +
        '<div class="rangee"><button class="b plein" data-s>Continuer avec : ' + esc(Contenu.mods[suiv].titre) + ico('fleche') + '</button><button class="b" data-m>Refaire une séance identique</button><a class="b leger" href="#/">Choisir autre chose</a></div></div>';
      $('[data-s]', z).onclick = () => { Moteur.creeSeance([suiv], { nb: s.nb > 12 ? 5 : s.nb }); P.seance(app); scrollTo(0, 0); };
      $('[data-m]', z).onclick = () => { Moteur.creeSeance(s.mods, { nb: Donnees.reglages().nbExos || 5, etape: 'exos' }); P.seance(app); scrollTo(0, 0); };
    }
  };

  /* ==================== DS en temps limité ==================== */
  const partsDe = (c) => c.parts.map((id) => Moteur.exo(id) || Contenu.trouve(id)).filter(Boolean);

  P.rendDS = function (z, c, rendu) {
    const parts = partsDe(c), N = parts.reduce((a, p) => a + p.questions.length, 0);
    z.innerHTML = '<article class="feuille copie seyes"><header class="exo-t ds-t"><div><p class="surtitre">' + (c.genre === 'probleme' ? 'Problème' : 'Devoir surveillé') + ' · ' + c.duree + ' min</p><h1>' + esc(c.titre) + '</h1></div><div class="ds-note" aria-hidden="true"><span>Note</span></div></header><div class="ds-c"></div><footer class="exo-f"><p class="petit"></p><button class="b plein" data-r>' + ico('copie') + 'Rendre la copie</button></footer></article><div class="montre" role="timer"><span></span><button class="b petit-b" data-r>Rendre</button></div>';
    const corps = $('.ds-c', z);
    let n = 0;
    const cases = [];
    parts.forEach((p, k) => {
      if (parts.length > 1) corps.append(elt('<h2 class="ds-ex">Exercice ' + (k + 1) + ' : ' + esc(p.titre) + '</h2>'));
      if (p.intro) corps.append(elt('<div class="exo-i txt">' + MD.rendre(p.intro) + '</div>'));
      if (p.fourni) corps.append(elt('<div class="exo-i"><p class="petit">Code fourni, déjà exécuté :</p><pre class="code"><code>' + MD.colore(p.fourni) + '</code></pre></div>'));
      if (p.questions.some((q) => q.type === 'sql')) corps.append(elt('<div>' + P.schemaSQL(p) + '</div>'));
      p.questions.forEach((q, i) => { const x = Question.cree(p, i, { mode: 'ds', cle: c.cle + '|' + p.id, num: ++n, change: compte }); cases.push(x); corps.append(x.el); });
    });
    function compte() { const f = cases.filter((x) => x.R.v !== undefined && String(x.R.v).trim() && !(x.q.type === 'code' && String(x.R.v).trim() === (x.q.depart || '').trim())).length; $('.exo-f .petit', z).textContent = f + ' réponse' + UI.s(f) + ' sur ' + N; return f; }
    compte();
    const montre = $('.montre span', z), fin = c.debut + c.duree * 60000;
    let prevenu = false, encours = false;
    const tic = () => {
      const r = (fin - Date.now()) / 1000;
      montre.textContent = r >= 0 ? UI.duree(r) : '+' + UI.duree(-r);
      montre.parentElement.classList.toggle('presse', r < 300);
      if (r < 0 && !prevenu) { prevenu = true; Son.joue('cloche'); UI.toast('Temps écoulé. Termine ta ligne et rends ta copie.'); }
    };
    clearInterval(chrono);
    tic();
    chrono = setInterval(tic, 1000);
    $$('[data-r]', z).forEach((b) => { b.onclick = async () => {
      if (encours) return;
      const f = compte();
      if (f < N && !(await UI.confirme('Rendre la copie ?', '<p>' + (N - f) + ' question' + UI.s(N - f) + ' sans réponse.</p>', 'Rendre'))) return;
      encours = true;
      Son.joue('papier');
      clearInterval(chrono);
      cases.forEach((x) => { if (x.ed) x.R.v = x.ed.valeur(); });
      const t = await corrigeCopie(z, c, parts, cases);
      rendu(t);
    }; });
    P.aide(null);
  };

  async function corrigeCopie(z, c, parts, cases) {
    const ia = IA.active();
    z.innerHTML = '<div class="page attente-ds">' + Tope.svg('pense') + '<h1>Tôpe corrige ta copie</h1><p></p><div class="jauge"><i></i></div></div>';
    const det = [];
    let pts = 0, tot = 0, n = 0;
    for (const p of parts) {
      for (let i = 0; i < p.questions.length; i++) {
        const q = p.questions[i], R = cases[n].R;
        n++;
        $('.attente-ds p', z).textContent = 'Question ' + n + ' sur ' + cases.length;
        $('.jauge i', z).style.width = (100 * n / cases.length) + '%';
        let r = await Question.corrige(p, i, R);
        if (!r) {
          if (ia) { try { const k = await IA.corrigeTexte(p, q, R.v); r = { note: k.note, com: k }; } catch (e) { r = { note: 0, attente: true }; } } else r = { note: 0, attente: true };
        }
        /* Code faux mais en partie bon : des points comme sur une vraie copie */
        if (q.type === 'code' && r.res && !r.note && r.res.tests && r.res.tests.length && !r.res.erreur && !(r.res.contraintes || []).length) r.note = Math.min(0.6, r.res.tests.filter((t) => t.ok).length / r.res.tests.length * 0.6);
        det.push({ p: p.id, i, note: r.note, vide: r.vide, attente: r.attente, com: r.com, res: allege(r.res), pts: Moteur.points(p, q) });
        tot += Moteur.points(p, q); pts += Moteur.points(p, q) * r.note;
      }
    }
    const note = 20 * pts / tot, s = (Date.now() - c.debut) / 1000;
    const r = Moteur.noteDS({ cle: c.cle, parts: c.parts, ex: c.parts.length === 1 ? c.parts[0] : '', titre: c.titre, genre: c.genre, mods: c.mods, duree: c.duree, note, det, n: det.length, s });
    P.feteBadges(r.badges);
    Son.joue(note >= 14 ? 'niveau' : note >= 10 ? 'reussi' : 'moyen', 350);
    Donnees.copie(null);
    return Donnees.d.ds[Donnees.d.ds.length - 1].t;
  }
  const allege = (r) => { if (!r) return r; const c = JSON.parse(JSON.stringify(r)); delete c.images; if (c.lignes) c.lignes = c.lignes.slice(0, 12); if (c.sortie) c.sortie = c.sortie.slice(0, 800); return c; };

  /* ---------- Copie corrigée ---------- */
  /* Tôpe commente la copie à partir de ce qu'elle contient vraiment */
  function motCopie(d) {
    const N = d.det.length, vides = d.det.filter((x) => x.vide).length, attente = d.det.filter((x) => x.attente).length, presque = d.det.filter((x) => !x.vide && x.note > 0 && x.note < 0.8).length;
    if (attente) return 'Il me reste ' + attente + ' réponse' + UI.s(attente) + ' rédigée' + UI.s(attente) + ' à noter : compare avec la réponse type et dis-moi. Ta note va bouger.';
    if (vides >= N * 0.4) return vides + ' questions sans réponse : c\'est là que sont tes points. Même incomplète, une réponse rapporte souvent quelque chose.';
    if (presque >= 2) return presque + ' réponses étaient presque justes. Regarde les tests en rouge : il manque souvent un seul cas.';
    if (d.note >= 16) return 'Voilà une copie que j\'accrocherais dans ma galerie.';
    if (d.note >= 12) return 'C\'est solide. Refais demain les questions ratées, sans le corrigé.';
    return 'On ne s\'arrête pas à la note. Choisis une seule question ratée, comprends-la à fond, et refais-la.';
  }
  P.rendCopie = function (z, t, boutons) {
    const d = Donnees.d.ds.find((x) => x.t === t);
    if (!d || !d.det) { z.innerHTML = '<div class="page"><p>Cette copie n\'est plus disponible.</p><a class="b" href="#/ds">DS et problèmes</a></div>'; return; }
    const parts = partsDe(d);
    const mention = d.note >= 18 ? 'Excellent' : d.note >= 16 ? 'Très bien' : d.note >= 14 ? 'Bien' : d.note >= 12 ? 'Assez bien' : d.note >= 10 ? 'Passable, à consolider' : 'À reprendre';
    z.innerHTML = '<article class="feuille copie seyes"><header class="exo-t ds-t"><div><p class="surtitre">Copie corrigée · rendue en ' + UI.duree(d.s || 0) + '</p><h1>' + esc(d.titre) + '</h1><p class="manus rouge mention">' + mention + '</p></div><div class="ds-note" aria-label="Note : ' + UI.nombre(d.note) + ' sur 20"><span class="manus rouge">' + UI.nombre(d.note) + '</span><small>/20</small></div></header>' + Tope.carte('<p>' + motCopie(d) + '</p>', d.note >= 16 ? 'fete' : d.note >= 12 ? 'content' : d.note >= 8 ? 'pense' : 'triste') + '<div class="ds-c"></div><footer class="exo-f"><div class="rangee">' + (boutons || '<a class="b plein" href="#/ds">DS et problèmes</a>') + '</div></footer></article>';
    const corps = $('.ds-c', z);
    let n = 0;
    /* Une note qui change (réponse rédigée notée, question comptée juste) : on recalcule et on réaffiche */
    const renote = () => { d.note = 20 * d.det.reduce((x, y) => x + y.pts * y.note, 0) / d.det.reduce((x, y) => x + y.pts, 0); Donnees.sauve(); const y = scrollY; P.rendCopie(z, t, boutons); scrollTo(0, y); if (P.apresCopie) P.apresCopie(); };
    parts.forEach((p, k) => {
      if (parts.length > 1) corps.append(elt('<h2 class="ds-ex">Exercice ' + (k + 1) + ' : ' + esc(p.titre) + '</h2>'));
      if (p.intro) corps.append(elt('<div class="exo-i txt">' + MD.rendre(p.intro) + '</div>'));
      p.questions.forEach((q, i) => {
        const c = d.det.find((x) => x.p === p.id && x.i === i) || {};
        const e = Question.cree(p, i, { mode: 'copie', cle: d.cle + '|' + p.id, num: ++n, correction: c, conteste: (qui) => { c.note = 1; c.valide = qui; renote(); } });
        if (c.attente) {
          $('.q-verdict', e.el).textContent = 'à noter';
          e.el.classList.remove('faux');
          const a = elt('<div class="auto"><p>Compare avec la réponse type. Tu avais :</p></div>');
          [['Juste', 1], ['En partie', 0.5], ['Faux', 0]].forEach(([nom, v]) => { const b = elt('<button class="b">' + nom + '</button>'); b.onclick = () => { c.note = v; c.attente = false; renote(); }; a.append(b); });
          $('.q-retour', e.el).append(a);
        }
        corps.append(e.el);
      });
    });
    P.aide(() => 'Copie corrigée : ' + d.titre + '\n' + parts.map((p) => p.questions.map((q) => q.enonce).join('\n')).join('\n'));
  };

  /* ==================== Page DS et problèmes ==================== */
  P.ligneSujet = (x) => {
    const n = Donnees.d.ds.filter((d) => d.ex === x.id), m = n.length ? Math.max(...n.map((d) => d.note)) : null;
    return '<li><a href="#/sujet/' + encodeURIComponent(x.id) + '"><span class="l-g">' + (x.genre === 'ds' ? 'DS' : 'Pb') + '</span><span class="l-t">' + esc(x.titre) + '<small>' + x.mods.map((m2) => esc(Contenu.mods[m2] ? Contenu.mods[m2].titre : m2)).join(', ') + '</small></span><span class="l-q">' + x.questions.length + ' questions, ' + x.duree + ' min</span><span class="l-e">' + (m === null ? '' : '<b class="rouge">' + UI.nombre(m) + '/20</b>') + '</span></a></li>';
  };
  P.ds = function (app) {
    const c = Donnees.copie(), hist = Donnees.d.ds.filter((d) => d.det).slice(-8).reverse();
    app.innerHTML = '<div class="page"><header class="page-t"><h1>DS et problèmes</h1><p>Des sujets entiers, chronométrés et notés, ou corrigés au fur et à mesure.</p></header>' + (hist.length ? '' : Tope.carte('<p>Premier DS ? Prends « Interro de vocabulaire » : 15 minutes, et tu verras comment je note.</p>', 'salut', { classe: 'petite' })) +
      (c ? '<div class="carte reprise"><h2>DS en cours</h2><p>' + esc(c.titre) + '</p><a class="b plein" href="' + (c.seance ? '#/seance' : '#/ds/en-cours') + '">Reprendre' + ico('fleche') + '</a></div>' : '') +
      '<section><h2>Composer un DS</h2><p>Coche des modules sur le <a href="#/">parcours</a>, ou prends ceux-ci : ' + (Donnees.reglages().choix || []).map((m) => Contenu.mods[m] && esc(Contenu.mods[m].titre)).filter(Boolean).join(', ') + '</p><div class="rangee">' + [20, 40, 60].map((n) => '<button class="b" data-d="' + n + '">' + n + ' minutes</button>').join('') + '</div></section>' +
      '<section><h2>Mini-DS</h2><ol class="liste">' + Object.values(Contenu.ds).map(P.ligneSujet).join('') + '</ol></section><section><h2>Problèmes type concours</h2><ol class="liste">' + Object.values(Contenu.problemes).map(P.ligneSujet).join('') + '</ol></section>' +
      (hist.length ? '<section><h2>Copies rendues</h2><ol class="liste">' + hist.map((d) => '<li><a href="#/copie/' + d.t + '"><span class="l-t">' + esc(d.titre) + '</span><span class="l-q">' + new Date(d.t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) + '</span><span class="l-e"><b class="rouge">' + UI.nombre(d.note) + '/20</b></span></a></li>').join('') + '</ol></section>' : '') + '</div>';
    $$('[data-d]', app).forEach((b) => { b.onclick = async () => {
      const m = (Donnees.reglages().choix || []).filter((x) => Contenu.mods[x]);
      if (!m.length) { UI.toast('Coche d\'abord des modules sur le parcours.'); Route.va('#/'); return; }
      const d = Moteur.composeDS(m, +b.dataset.d);
      P.lanceDS({ parts: d.parts, duree: d.duree, titre: 'DS : ' + m.slice(0, 3).map((x) => Contenu.mods[x].titre).join(', ') + (m.length > 3 ? '…' : ''), mods: m, genre: 'ds' });
    }; });
  };
  P.lanceDS = async function (o) {
    if (Donnees.copie() && !(await UI.confirme('Abandonner le DS en cours ?', '<p>Tu as déjà un DS commencé. Il sera remplacé.</p>', 'Remplacer'))) return;
    Donnees.copie(Object.assign({ cle: 'ds' + Date.now(), debut: Date.now() }, o));
    Route.va('#/ds/en-cours');
  };
  P.sujet = function (app, id) {
    const x = Contenu.ds[id] || Contenu.problemes[id];
    if (!x) return P.introuvable(app);
    app.innerHTML = '<div class="page"><a class="fil" href="#/ds">' + ico('retour') + 'DS et problèmes</a><header class="page-t"><p class="surtitre">' + (x.genre === 'ds' ? 'Mini-DS' : 'Problème') + '</p><h1>' + esc(x.titre) + '</h1><p>' + x.questions.length + ' questions, environ ' + x.duree + ' minutes. Modules : ' + x.mods.map((m) => esc(Contenu.mods[m].titre)).join(', ') + '.</p></header>' +
      '<div class="deux"><button class="carte choixc" data-a><h2>En conditions de DS</h2><p>Chronomètre, aucune aide, note sur 20 à la fin.</p></button><a class="carte choixc" href="#/exo/' + encodeURIComponent(id) + '"><h2>Pas à pas</h2><p>Chaque question est corrigée tout de suite, avec des indices.</p></a></div></div>';
    $('[data-a]', app).onclick = () => P.lanceDS({ parts: [id], duree: x.duree, titre: x.titre, mods: x.mods, genre: x.genre });
  };
  P.dsEnCours = function (app) {
    const c = Donnees.copie();
    if (!c) { Route.va('#/ds'); return; }
    document.body.classList.add('en-seance');
    Python.demarre();
    app.innerHTML = '<div class="seance"><nav class="etapes"><a class="b-ico" href="#/ds" aria-label="Quitter (le temps continue)">' + ico('croix') + '</a></nav><div class="z"></div></div>';
    P.rendDS($('.z', app), c, (t) => Route.va('#/copie/' + t));
  };
  P.copie = function (app, t) {
    app.innerHTML = '<div class="page large"><a class="fil" href="#/ds">' + ico('retour') + 'DS et problèmes</a><div class="z"></div></div>';
    P.rendCopie($('.z', app), +t);
  };
  /* Schéma affiché à côté des exercices SQL, lu dans les CREATE TABLE */
  P.litSchema = function (t) {
    return [...t.matchAll(/CREATE TABLE (\w+) \(([\s\S]*?)\n\);/g)].map((m) => {
      const cols = [], liens = {};
      m[2].split('\n').forEach((l) => {
        const f = /FOREIGN KEY \((\w+)\) REFERENCES (\w+)/.exec(l), c = /^\s*(\w+) (INTEGER|TEXT|REAL)(.*)$/.exec(l);
        if (f) liens[f[1]] = f[2]; else if (c) cols.push({ nom: c[1], cle: /PRIMARY KEY/.test(c[3]) });
      });
      const cp = /PRIMARY KEY \(([^)]+)\)/.exec(m[2]);
      if (cp) cp[1].split(',').forEach((x) => { const c = cols.find((y) => y.nom === x.trim()); if (c) c.cle = true; });
      cols.forEach((c) => { if (liens[c.nom]) c.vers = liens[c.nom]; });
      return { nom: m[1], cols };
    });
  };
  P.schemaSQL = (ex) => '<details class="schema" open><summary>Tables disponibles</summary><div class="schema-t">' + (ex && ex.base ? P.litSchema(ex.base) : window.SCHEMA_SQL || []).map((t) => '<div><h4>' + esc(t.nom) + '</h4><ul>' + t.cols.map((c) => '<li>' + (c.cle ? '<u>' + esc(c.nom) + '</u>' : esc(c.nom)) + (c.vers ? ' <small>→ ' + esc(c.vers) + '</small>' : '') + '</li>').join('') + '</ul></div>').join('') + '</div></details>';
})();
