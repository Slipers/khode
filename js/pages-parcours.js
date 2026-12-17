/* Pages : connexion, parcours (accueil), module, cours, fiches. */
(function () {
  const { ico, esc, $, $$, elt } = UI;
  const P = window.Pages = {};
  const logo = '<span class="logo" aria-label="Khôde"><span aria-hidden="true">Kh<span class="chapeau">o</span>de</span></span>';
  P.logo = logo;

  /* ==================== Connexion ==================== */
  P.connexion = function (app, debut) {
    let mode = debut || 'entrer';
    app.innerHTML = '<div class="accueil"><section class="pub"><p class="pub-logo"><a href="#/accueil">' + logo + '</a></p>' +
      '<h1>L\'info de prépa,<br>copie après copie.</h1>' +
      '<p class="pub-txt">Choisis tes modules. Lis le cours ou saute-le. Écris du vrai Python, corrigé tout de suite, de plus en plus dur à mesure que tu réussis.</p>' +
      '<div class="demo" aria-hidden="true"><div class="demo-marge"><span class="q-num">2</span><span class="manus rouge">presque</span></div><div class="demo-code"><pre><code>' +
      MD.colore('def maximum(L):\n    m = 0\n    for x in L:\n        if x > m:\n            m = x\n    return m') + '</code></pre><p class="manus rouge">et si L = [-3, -1] ?</p></div></div>' +
      Tope.carte('<p>Moi, c\'est <strong>Tôpe</strong>. Je corrige tes copies, et je sais des trucs. Clique sur moi.</p>', 'salut', { mod: 'general' }).replace('Une autre', 'Raconte') + '</section>' +
      '<section class="porte"><a class="porte-r" href="#/accueil">' + ico('retour') + 'Accueil</a><div class="porte-cadre"></div></section></div>';
    const z = $('.porte-cadre', app);
    const champ = (id, nom, type, auto) => '<label class="champ"><span>' + nom + '</span><input id="' + id + '" type="' + type + '" autocomplete="' + auto + '" required></label>';

    function rend() {
      const t = { entrer: 'Se connecter', creer: 'Créer un compte', oubli: 'Mot de passe oublié' }[mode];
      const note = Compte.E.note;
      Compte.E.note = null;
      z.innerHTML = (note ? '<p class="porte-note' + (note.faux ? ' faux' : '') + '" role="status">' + esc(note.texte) + '</p>' : '') + '<h2>' + t + '</h2>' +
        (mode === 'entrer' ? '<p>Avec ton compte <strong>LaTeX Home Edition</strong> : même adresse, même mot de passe.</p>' : mode === 'creer' ? '<p>Ce compte marchera aussi pour LaTeX Home Edition et mnemo.</p>' : '<p>Tu recevras un lien pour en choisir un nouveau.</p>') +
        '<form novalidate>' + (mode === 'creer' ? champ('c-nom', 'Pseudo', 'text', 'nickname') : '') + champ('c-mail', 'Adresse e-mail', 'email', 'email') +
        (mode !== 'oubli' ? champ('c-mdp', 'Mot de passe', 'password', mode === 'creer' ? 'new-password' : 'current-password') : '') +
        '<p class="champ-err" role="alert"></p><button class="b plein large">' + (mode === 'entrer' ? 'Se connecter' : mode === 'creer' ? 'Créer mon compte' : 'Recevoir le lien') + '</button></form>' +
        '<p class="porte-liens">' + (mode === 'entrer' ? '<button class="lien" data-m="creer">Créer un compte</button><button class="lien" data-m="oubli">Mot de passe oublié</button>' : '<button class="lien" data-m="entrer">J\'ai déjà un compte</button>') + '</p>';
      $$('[data-m]', z).forEach((b) => { b.onclick = () => { mode = b.dataset.m; rend(); }; });
      const f = $('form', z), err = $('.champ-err', z), bt = $('.plein', z);
      f.onsubmit = async (e) => {
        e.preventDefault();
        const mail = $('#c-mail', z).value, mdp = mode !== 'oubli' && $('#c-mdp', z).value;
        err.textContent = '';
        if (!/^\S+@\S+\.\S+$/.test(mail.trim())) { err.textContent = 'Écris une adresse e-mail valide.'; return; }
        if (mode === 'entrer' && !mdp) { err.textContent = 'Écris ton mot de passe.'; return; }
        if (mode === 'creer' && (mdp.length < 8 || !/\d/.test(mdp) || !/[a-z]/i.test(mdp))) { err.textContent = 'Au moins 8 caractères, avec des lettres et des chiffres.'; return; }
        bt.disabled = true;
        const t0 = bt.textContent;
        bt.innerHTML = UI.attend('Un instant');
        try {
          if (mode === 'entrer') { await Compte.connexion(mail, mdp); return; }
          if (mode === 'oubli') { await Compte.oubli(mail); fini('Regarde tes e-mails', 'Si un compte existe pour cette adresse, un lien vient de partir. Pense aux indésirables.'); return; }
          const r = await Compte.inscription(mail, mdp, $('#c-nom', z).value);
          if (r.deja) { err.textContent = 'Un compte existe déjà avec cette adresse : connecte-toi.'; } else if (r.aConfirmer) { fini('Confirme ton adresse', 'Un e-mail vient de partir. Clique sur le lien qu\'il contient, puis reviens te connecter ici.', mail); return; } else return;
        } catch (x) {
          err.textContent = Compte.fr(x);
          if (/pas encore confirmée/.test(err.textContent)) { const b = elt('<button type="button" class="lien">Renvoyer l\'e-mail</button>'); b.onclick = () => Compte.renvoie(mail).then(() => UI.toast('E-mail renvoyé', 'juste'), (y) => UI.toast(Compte.fr(y), 'faux')); err.append(' ', b); }
        }
        bt.disabled = false; bt.textContent = t0;
      };
    }
    function fini(t, p) {
      z.innerHTML = '<h2>' + esc(t) + '</h2><p>' + esc(p) + '</p><button class="b large">Revenir à la connexion</button>';
      $('.b', z).onclick = () => { mode = 'entrer'; rend(); };
    }
    rend();
  };
  P.motDePasse = function (recup) {
    if (!recup || $('#n-mdp')) return;
    UI.fenetre({
      titre: 'Choisis un nouveau mot de passe', html: '<p>Pour le compte <strong>' + esc(recup.email) + '</strong>. Il servira aussi pour LaTeX Home Edition.</p><label class="champ"><span>Nouveau mot de passe</span><input id="n-mdp" type="password" autocomplete="new-password"></label><p class="champ-err" role="alert"></p>',
      boutons: [{ nom: 'Enregistrer', genre: 'plein', fait: async (f) => {
        const p = $('#n-mdp', f.el).value, e = $('.champ-err', f.el);
        if (p.length < 8) { e.textContent = 'Au moins 8 caractères.'; return false; }
        try { await recup.enregistre(p); UI.toast(Compte.uid() ? 'Mot de passe modifié' : 'Mot de passe modifié : connecte-toi avec.', 'juste'); } catch (x) { e.textContent = Compte.fr(x); return false; }
      } }],
    });
  };

  /* ==================== Parcours ==================== */
  let choix = null;
  const lisChoix = () => { if (!choix) { const s = Donnees.reglages().choix; choix = new Set((s || []).filter((m) => Contenu.mods[m])); } return choix; };
  P.oublieChoix = () => { choix = null; };
  const pastilles = (id) => {
    const m = Moteur.mod(id), n = !m.t ? 0 : m.max ? 5 : m.niv - 1;
    return '<span class="niv" title="' + (m.t ? 'Niveau ' + m.niv + ' sur 5' : 'Pas commencé') + '"><span class="sr">' + (m.t ? 'Niveau ' + m.niv + ' sur 5' : 'Pas commencé') + '</span>' + [0, 1, 2, 3, 4].map((i) => '<i class="' + (i < n ? 'p' : i === n && m.t && !m.max ? 'c' : '') + '"' + (i === n && m.t && !m.max ? ' style="--j:' + Math.min(1, m.jauge / 2) + '"' : '') + '></i>').join('') + '</span>';
  };
  P.pastilles = pastilles;

  P.parcours = function (app) {
    const sel = lisChoix(), s = Donnees.seance(), auj = Donnees.somme(Donnees.jour()), obj = Donnees.reglages().objectif;
    const conseil = Moteur.conseil(), neuf = !Object.keys(Donnees.d.mods).length;
    const enCours = s && s.etape !== 'fin';
    app.innerHTML = '<div class="parcours"><div class="plan"><header class="page-t"><h1>' + (neuf ? 'Par quoi on commence ?' : 'Que veux-tu travailler ?') + '</h1>' +
      '<p>' + (neuf ? 'Coche un ou plusieurs modules, puis lance la séance. Si tu débutes, suis l\'ordre de la liste.' : 'Coche un ou plusieurs modules. La difficulté s\'adapte à tes réussites.') + '</p></header>' +
      Contenu.CHAPITRES.map((c) => {
        const mods = c.mods.filter((m) => Contenu.mods[m]);
        if (!mods.length) return '';
        return '<section class="chap"><div class="chap-t"><h2>' + esc(c.nom) + '</h2><button class="lien" data-chap="' + c.id + '">Tout cocher</button></div><ul>' +
          mods.map((id) => {
            const m = Contenu.mods[id];
            return '<li class="mod" data-mod="' + id + '"><label><input type="checkbox"' + (sel.has(id) ? ' checked' : '') + '><span class="mod-c" aria-hidden="true">' + ico('coche') + '</span><span class="mod-n"><span class="mod-nom">' + esc(m.titre) + '</span>' + (id === conseil ? '<span class="etq">' + (neuf ? 'Commence ici' : 'La suite') + '</span>' : '') + '<small>' + esc(m.court) + '</small></span></label>' + pastilles(id) + '<a class="mod-o" href="#/module/' + id + '" aria-label="Ouvrir ' + esc(m.titre) + '">Ouvrir' + ico('fleche') + '</a></li>';
          }).join('') + '</ul></section>';
      }).join('') + '</div><aside class="cote"><div class="cote-in"></div></aside></div>';

    const cote = $('.cote-in', app);
    let coin = '';
    function rendCote() {
      const l = [...sel].sort((a, b) => Contenu.ORDRE.indexOf(a) - Contenu.ORDRE.indexOf(b));
      const nb = Donnees.reglages().nbExos || 5;
      cote.innerHTML = (enCours ? '<div class="carte reprise"><h2>Séance en cours</h2><p>' + s.mods.slice(0, 3).map((m) => esc(Contenu.mods[m].titre)).join(', ') + (s.mods.length > 3 ? '…' : '') + '</p><a class="b plein large" href="#/seance">Reprendre' + ico('fleche') + '</a></div>' : '') +
        '<div class="carte seance-c"><h2>Ma séance</h2>' +
        (l.length ? '<ul class="choisis">' + l.map((m) => '<li><span>' + esc(Contenu.mods[m].titre) + '</span><button data-x="' + m + '" aria-label="Retirer ' + esc(Contenu.mods[m].titre) + '">' + ico('croix') + '</button></li>').join('') + '</ul>' : '<p class="rien">Coche un module dans la liste.</p>') +
        '<ol class="suite"><li>Cours <small>tu peux le passer</small></li><li><span>Exercices</span> <span class="segment" role="radiogroup" aria-label="Nombre d\'exercices">' + [3, 5, 8, 12].map((n) => '<button role="radio" aria-checked="' + (n === nb) + '" data-nb="' + n + '">' + n + '</button>').join('') + '</span></li><li>Mini-DS noté</li><li>Problème type concours</li></ol>' +
        '<button class="b plein large go"' + (l.length ? '' : ' disabled') + '>Commencer' + ico('fleche') + '</button></div>' +
        '<div class="carte jour"><h2>Aujourd\'hui</h2><div class="batons" aria-hidden="true">' + Array.from({ length: Math.max(obj, Math.min(auj[1], 12)) }, (_, i) => '<i class="' + (i < auj[1] ? 'p' : '') + '"></i>').join('') + '</div><p>' + (auj[1] >= obj ? 'Objectif atteint : ' + auj[1] + ' exercice' + UI.s(auj[1]) + '.' : auj[1] + ' exercice' + UI.s(auj[1]) + ' sur ' + obj + '.') + '</p></div>' +
        (coin = coin || Tope.carteInfo(l[0] || 'general')) +
        (IA.active() ? '<div class="carte ia-c"><h2>Un exercice sur mesure</h2><p>Dis à Tôpe sur quoi tu veux t\'entraîner : il l\'écrit, Python vérifie son corrigé.</p><button class="b large" data-invente>' + ico('plus') + 'Demander un exercice</button></div>' : '<a class="carte ia-c" href="#/reglages"><h2>Donner une IA à Tôpe</h2><p>Avec ta propre clé gratuite, il répond à tes questions, relit ton code et invente des exercices sur mesure.</p></a>');
      const inv = $('[data-invente]', cote);
      if (inv) inv.onclick = () => P.inventer({ mod: l[0] });
      $$('[data-x]', cote).forEach((b) => { b.onclick = () => bascule(b.dataset.x, false); });
      $$('[data-nb]', cote).forEach((b) => { b.onclick = () => { Donnees.regle('nbExos', +b.dataset.nb); rendCote(); $('[data-nb="' + b.dataset.nb + '"]', cote).focus(); }; });
      $('.go', cote).onclick = async () => {
        if (enCours && !(await UI.confirme('Commencer une nouvelle séance ?', '<p>Elle remplacera la séance en cours. Tes exercices déjà faits restent enregistrés.</p>', 'Commencer'))) return;
        Moteur.creeSeance(l, { nb });
        Son.joue('depart');
        Route.va('#/seance');
      };
      let bar = $('.barre-go', app);
      if (bar) bar.remove();
      if (l.length) {
        bar = elt('<div class="barre-go"><span>' + l.length + ' module' + UI.s(l.length) + '</span><button class="b plein">Commencer' + ico('fleche') + '</button></div>');
        $('.b', bar).onclick = () => $('.go', cote).click();
        $('.parcours', app).append(bar);
      }
    }
    function bascule(id, on) {
      if (on) sel.add(id); else sel.delete(id);
      const i = $('[data-mod="' + id + '"] input', app);
      if (i) i.checked = on;
      Son.joue(on ? 'coche' : 'decoche');
      Donnees.regle('choix', [...sel]);
      rendCote(); chaps();
    }
    const chaps = () => $$('[data-chap]', app).forEach((b) => { const m = Contenu.CHAPITRES.find((c) => c.id === b.dataset.chap).mods.filter((x) => Contenu.mods[x]); b.textContent = m.every((x) => sel.has(x)) ? 'Tout décocher' : 'Tout cocher'; });
    $$('.mod input', app).forEach((i) => { i.onchange = () => bascule(i.closest('.mod').dataset.mod, i.checked); });
    $$('[data-chap]', app).forEach((b) => { b.onclick = () => { const m = Contenu.CHAPITRES.find((c) => c.id === b.dataset.chap).mods.filter((x) => Contenu.mods[x]); const on = !m.every((x) => sel.has(x)); m.forEach((x) => bascule(x, on)); }; });
    rendCote(); chaps();
  };

  /* ==================== Module ==================== */
  P.module = function (app, id) {
    const M = Contenu.mods[id];
    if (!M) return P.introuvable(app);
    const m = Moteur.mod(id), exos = Moteur.exosDe(id);
    const sujets = Moteur.sujetPour([id], 'ds').concat(Moteur.sujetPour([id], 'probleme'));
    const k = Contenu.ORDRE.indexOf(id), suiv = Contenu.ORDRE[k + 1];
    app.innerHTML = '<div class="page module"><a class="fil" href="#/">' + ico('retour') + 'Parcours</a><header class="page-t"><h1>' + esc(M.titre) + '</h1><p>' + esc(M.objectif || M.court) + '</p><div class="mod-etat">' + pastilles(id) + '<span>' + (m.t ? 'Niveau ' + m.niv + ' sur 5' : 'Pas encore commencé') + '</span></div></header>' +
      '<div class="rangee"><button class="b plein" data-go>Faire une séance' + ico('fleche') + '</button><a class="b" href="#/cours/' + id + '">' + ico('livre') + (m.cours ? 'Revoir le cours' : 'Lire le cours') + '</a><a class="b" href="#/fiches/' + id + '">Fiche</a></div>' +
      (M.avant.length ? '<p class="petit">À connaître avant : ' + M.avant.filter((x) => Contenu.mods[x]).map((x) => '<a href="#/module/' + x + '">' + esc(Contenu.mods[x].titre) + '</a>').join(', ') + '</p>' : '') +
      '<section><div class="sec-t"><h2>Exercices</h2>' + (exos.some((e) => Object.keys(Donnees.reponses(e.id)).length) || m.niv > 1 ? '<button class="b leger petit-b" data-raz>' + ico('recommence') + 'Recommencer le module</button>' : '') + '</div><ol class="liste">' + exos.slice().sort((a, b) => a.niveau - b.niveau).map((e) => {
        const r = Donnees.d.exos[e.id];
        return '<li><a href="#/exo/' + encodeURIComponent(e.id) + '"><span class="l-niv" title="Niveau ' + e.niveau + '">' + e.niveau + '</span><span class="l-t">' + esc(e.titre) + (e.ia ? ' <small>créé par l\'IA</small>' : '') + (e.source ? ' <small>TP de cours</small>' : '') + '</span><span class="l-q">' + e.questions.length + ' question' + UI.s(e.questions.length) + '</span><span class="l-e ' + (!r ? '' : r.mieux >= 0.8 ? 'juste' : 'moyen') + '">' + (!r ? '' : r.mieux >= 0.8 ? 'réussi' : 'à revoir') + '</span></a></li>';
      }).join('') + '</ol><button class="b" data-ia>' + ico('plus') + 'Un exercice sur mesure, par Tôpe</button></section>' +
      (sujets.length ? '<section><h2>DS et problèmes</h2><ol class="liste">' + sujets.map((x) => P.ligneSujet(x)).join('') + '</ol></section>' : '') +
      (suiv && Contenu.mods[suiv] ? '<p class="suivant">Ensuite : <a href="#/module/' + suiv + '">' + esc(Contenu.mods[suiv].titre) + '</a></p>' : '') + '</div>';
    $('[data-go]', app).onclick = () => { Moteur.creeSeance([id], { nb: Donnees.reglages().nbExos || 5 }); Route.va('#/seance'); };
    $('[data-ia]', app).onclick = () => P.inventer({ mod: id });
    /* Recommencer tout le module, comme une feuille de TD neuve */
    const raz = $('[data-raz]', app);
    if (raz) raz.onclick = () => {
      const faits = exos.filter((e) => Object.keys(Donnees.reponses(e.id)).length).length;
      UI.fenetre({
        titre: 'Recommencer « ' + M.titre + ' »',
        html: '<p>' + (faits ? 'Tes réponses aux ' + faits + ' exercice' + UI.s(faits) + ' déjà commencé' + UI.s(faits) + ' sont effacées : tu retrouves la feuille vierge, comme un TD neuf.' : 'Tu n\'as pas de réponse enregistrée dans ce module.') + ' Ton XP et tes meilleurs résultats sont gardés.</p>' +
          (m.niv > 1 ? '<label class="inter"><input type="checkbox" id="r-niv"' + (faits ? '' : ' checked') + '><span class="bouton-i" aria-hidden="true"></span><span>Remettre aussi le niveau à 1<small>Tu es au niveau ' + m.niv + '. Les séances repartiront des exercices faciles.</small></span></label>' : ''),
        boutons: [{ nom: 'Annuler' }, { nom: 'Recommencer', genre: 'plein', fait: (f) => {
          const niv = $('#r-niv', f.el);
          if (!faits && !(niv && niv.checked)) return;
          Donnees.oublieReponses(exos.map((e) => e.id));
          if (niv && niv.checked) Moteur.ecritMod(id, { niv: 1, jauge: 0, rates: 0, max: false });
          Donnees.sauve();
          UI.toast('« ' + M.titre + ' » remis à neuf' + (niv && niv.checked ? ', niveau 1' : '') + '.', 'juste');
          P.module(app, id);
        } }],
      });
    };
  };
  /* Un exercice sur mesure : l'élève dit sur quoi, choisit la section et le niveau.
     o : { mod, theme, apres(ex) : sinon on ouvre l'exercice } */
  const NOMS_NIV = ['Application directe', 'Facile', 'Exercice de TP', 'Difficile', 'Concours'];
  P.inventer = function (o) {
    o = o || {};
    if (!IA.active()) { P.proposeIA('Pour inventer un exercice sur mesure, il me faut une IA.'); return; }
    const sections = Contenu.CHAPITRES.map((c) => '<optgroup label="' + esc(c.nom) + '">' + c.mods.filter((m) => Contenu.mods[m]).map((m) => '<option value="' + m + '"' + (m === o.mod ? ' selected' : '') + '>' + esc(Contenu.mods[m].titre) + '</option>').join('') + '</optgroup>').join('');
    const c = IA.credits();
    const f = UI.fenetre({
      titre: 'Un exercice sur mesure',
      html: '<label class="champ"><span>Sur quoi ?</span><textarea id="i-theme" rows="3" maxlength="400" placeholder="Le maximum et le minimum d\'une liste, avec une boucle for, sans max ni min"></textarea></label>' +
        '<p class="petit">Tu peux préciser une notion, un contexte, ce qui est interdit ou imposé. Laisse vide pour une surprise.</p>' +
        '<div class="i-choix"><label class="champ"><span>Section</span><select id="i-mod"><option value="">Tôpe choisit</option>' + sections + '</select></label>' +
        '<label class="champ"><span>Niveau</span><select id="i-niv"><option value="">Le mien</option>' + NOMS_NIV.map((n, i) => '<option value="' + (i + 1) + '">' + (i + 1) + ' · ' + n + '</option>').join('') + '</select></label></div>' +
        '<p class="petit">Python vérifie le corrigé de Tôpe avant de te le donner. 1 demande d\'IA, parfois 2' + (c.large || c.reste === null ? '' : ' (il t\'en reste ' + (c.sur ? '' : 'environ ') + c.reste + ')') + '.</p><p class="champ-err" role="alert"></p>',
      boutons: [{ nom: 'Annuler' }, { nom: 'Inventer l\'exercice', genre: 'plein', fait: async (api) => {
        const bt = $('.b.plein', api.el), err = $('.champ-err', api.el), t = bt.innerHTML;
        if (bt.disabled) return false;
        bt.disabled = true; err.textContent = '';
        bt.innerHTML = UI.attend('Tôpe écrit, Python vérifie…');
        try {
          const ex = await IA.genere({ theme: $('#i-theme', api.el).value, mod: $('#i-mod', api.el).value, niveau: +$('#i-niv', api.el).value || null, ici: o.mod });
          if (!api.el.isConnected) { UI.toast('Ton exercice « ' + ex.titre + ' » est prêt, dans ' + Contenu.mods[ex.mod].titre + '.', 'juste'); return true; }
          if (o.apres) o.apres(ex); else Route.va('#/exo/' + encodeURIComponent(ex.id));
          return true;
        } catch (x) { err.textContent = x.message; bt.disabled = false; bt.innerHTML = t; return false; }
      } }],
    });
    const t = $('#i-theme', f.el);
    if (o.theme) t.value = o.theme;
    t.focus();
    t.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('.b.plein', f.el).click(); } });
  };
  P.proposeIA = (texte) => UI.fenetre({ titre: 'Tôpe a besoin d\'une clé', html: Tope.carte('<p>' + (texte || 'Pour ça, il me faut une IA.') + '</p>', 'pense', { classe: 'petite' }) + '<p>C\'est gratuit : tu crées une clé chez Google, Groq, Mistral ou OpenRouter, et tu la colles dans les réglages. Tu la retrouves ensuite sur tous tes appareils.</p>', boutons: [{ nom: 'Plus tard' }, { nom: 'Ouvrir les réglages', genre: 'plein', fait: () => { Route.va('#/reglages'); } }] });
  P.introuvable = (app) => { app.innerHTML = '<div class="page"><header class="page-t"><h1>Page introuvable</h1></header>' + Tope.carte('<p>J\'ai creusé partout : ce lien ne mène nulle part.</p>', 'surpris') + '<a class="b plein" href="#/">Revenir au parcours</a></div>'; };

  /* ==================== Cours ==================== */
  P.rendCours = function (zone, id, o) {
    const M = Contenu.mods[id];
    zone.innerHTML = '<div class="cours"><nav class="sommaire" aria-label="Sommaire du cours"><p>Dans ce cours</p><ol>' + M.cours.map((s, i) => '<li><a href="#s' + i + '" data-s="' + i + '">' + MD.ligne(s.titre) + '</a></li>').join('') + '</ol></nav>' +
      '<article class="feuille"><header class="page-t"><p class="surtitre">Cours</p><h1>' + esc(M.titre) + '</h1><p>' + esc(M.objectif || M.court) + '</p>' + (o.passe ? '<button class="b leger" data-passe>Passer ce cours' + ico('fleche') + '</button>' : '') + '</header><div class="cours-c"></div><footer class="cours-f"></footer></article></div>';
    const c = $('.cours-c', zone);
    M.cours.forEach((s, i) => {
      const e = elt('<section class="sec" id="s' + i + '"><h2>' + MD.ligne(s.titre) + '</h2></section>');
      s.blocs.forEach((b, j) => {
        if (b.question) {
          const q = Question.cree({ id: 'cours:' + id + ':' + i + ':' + j, titre: M.titre, questions: [b.question] }, 0, { mode: 'exo', libre: true, num: '?' });
          q.el.classList.add('mini');
          e.append(q.el);
        } else e.append(elt('<div class="txt">' + MD.rendre(b.texte) + '</div>'));
      });
      c.append(e);
    });
    if (Tope.parle()) {
      const secs = $$('.sec', c);
      if (secs.length > 3) secs[Math.floor(secs.length / 2) - 1].append(elt(Tope.carteInfo(id, { classe: 'petite' })));
      c.append(elt(Tope.carteInfo(id, { classe: 'petite', titre: 'Avant de partir', h: 'content' })));
    }
    P.essais(c);
    $$('[data-s]', zone).forEach((a) => { a.onclick = (ev) => { ev.preventDefault(); $('#s' + a.dataset.s, zone).scrollIntoView({ behavior: 'smooth' }); }; });
    if (o.passe) $('[data-passe]', zone).onclick = o.passe;
    const vus = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { $$('[data-s]', zone).forEach((a) => a.classList.toggle('ici', 's' + a.dataset.s === x.target.id)); } }), { rootMargin: '-20% 0px -70% 0px' });
    $$('.sec', c).forEach((x) => vus.observe(x));
    return $('.cours-f', zone);
  };
  /* Exemples de code exécutables et modifiables */
  P.essais = function (zone) {
    $$('.essai', zone).forEach((z) => {
      const sql = z.dataset.langue === 'sql';
      const ed = Editeur.cree({ valeur: z.dataset.code, langue: z.dataset.langue, label: sql ? 'Exemple de requête modifiable' : 'Exemple de code modifiable', lance: () => go(), valide: () => go() });
      const b = elt('<button type="button" class="b petit-b">' + ico('lance') + 'Exécuter</button>'), s = elt('<div class="essai-s" aria-live="polite"></div>');
      const barre = elt('<div class="essai-b"></div>');
      barre.append(b);
      z.append(ed.el, barre, s);
      async function go() {
        b.disabled = true;
        s.innerHTML = '<p class="petit">' + UI.attend(Python.etat() === 'pret' ? 'Exécution…' : 'Python se prépare (quelques secondes la première fois)…') + '</p>';
        if (sql) {
          const r = await Python.sql(window.BASE_SQL, ed.valeur());
          s.innerHTML = r.erreur ? Question.rendErreur(r.erreur) : Question.rendTable(r.colonnes, r.lignes);
          b.disabled = false;
          return;
        }
        const r = await Python.executer(ed.valeur());
        ed.erreur(r.erreur && r.erreur.ligne);
        s.innerHTML = (r.sortie ? '<pre class="sortie">' + esc(r.sortie) + '</pre>' : '') + (r.erreur ? Question.rendErreur(r.erreur) : '') + (!r.sortie && !r.erreur && !r.images.length ? '<p class="petit">Rien ne s\'affiche.</p>' : '');
        Question.dessine(s, r.images);
        b.disabled = false;
      }
      b.onclick = go;
    });
  };
  P.cours = function (app, id) {
    if (!Contenu.mods[id]) return P.introuvable(app);
    Python.demarre();
    const f = P.rendCours(app, id, {});
    app.prepend(elt('<div class="page fil-seul"><a class="fil" href="#/module/' + id + '">' + ico('retour') + esc(Contenu.mods[id].titre) + '</a></div>'));
    const b = elt('<button class="b plein">M\'entraîner sur ce module' + ico('fleche') + '</button>');
    b.onclick = () => { Moteur.ecritMod(id, { cours: Date.now() }); Moteur.creeSeance([id], { nb: Donnees.reglages().nbExos || 5, etape: 'exos' }); Moteur.badges(); Route.va('#/seance'); };
    f.append(b);
    P.aide(() => 'Cours « ' + Contenu.mods[id].titre + ' »\n' + Contenu.mods[id].fiche);
  };

  /* ==================== Fiches ==================== */
  P.fiches = function (app, id) {
    const M = Contenu.mods[id];
    if (id && M) {
      app.innerHTML = '<div class="page"><a class="fil" href="#/fiches">' + ico('retour') + 'Fiches</a><article class="feuille fiche"><header class="page-t"><p class="surtitre">Fiche</p><h1>' + esc(M.titre) + '</h1></header><div class="txt">' + MD.rendre(M.fiche) + '</div></article><div class="rangee"><button class="b" data-p>Imprimer</button><a class="b" href="#/cours/' + id + '">' + ico('livre') + 'Cours complet</a></div></div>';
      $('[data-p]', app).onclick = () => window.print();
      return;
    }
    app.innerHTML = '<div class="page"><header class="page-t"><h1>Fiches</h1><p>L\'essentiel de chaque module sur une page, à relire avant une interro.</p></header>' + Tope.carte('<p>Cache la fiche avec ta main et récite-la. Relire donne l\'impression de savoir, réciter le prouve.</p>', 'repos', { classe: 'petite' }) + Contenu.CHAPITRES.map((c) => '<section><h2>' + esc(c.nom) + '</h2><ul class="liste">' + c.mods.filter((m) => Contenu.mods[m]).map((m) => '<li><a href="#/fiches/' + m + '"><span class="l-t">' + esc(Contenu.mods[m].titre) + '</span><span class="l-q">' + esc(Contenu.mods[m].court) + '</span></a></li>').join('') + '</ul></section>').join('') + '</div>';
  };
})();
