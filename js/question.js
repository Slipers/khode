/* Une question = une case de réponse. Modes : « exo » (corrigé tout de suite),
   « ds » (aucun retour avant de rendre), « copie » (relecture corrigée). */
(function () {
  const { ico, esc, $, $$, elt, attend } = UI;
  const sansVar = (src, v) => src.replace(/§(\w+)(?::([^§]+))?§/g, (_, k, c) => { if (!(k in v)) { const l = (c || '').split('|'); v[k] = l[Math.floor(Math.random() * l.length)]; } return v[k]; });
  const normal = (t) => String(t).toLowerCase().replace(/²/g, '^2').replace(/³/g, '^3').replace(/\*\*/g, '^').replace(/log_?2/g, 'log').replace(/[×·]/g, '*').replace(/[’']/g, "'").replace(/\s+/g, '').replace(/^["'`«]+|["'`».;]+$/g, '').replace(/^(-?\d+),(\d+)$/, '$1.$2');
  const normSortie = (t) => t.trim().split('\n').map((l) => l.trim().replace(/\s+/g, ' ').replace(/\s*([,:[\](){}])\s*/g, '$1')).join('\n');
  const juste = (q, v) => q.reponses.some((r) => {
    const m = /^\/(.*)\/$/.exec(r);
    if (m) return new RegExp('^(?:' + m[1] + ')$', 'i').test(v.trim());
    const a = normal(r), b = normal(v);
    return a === b || (a !== '' && b !== '' && !isNaN(a) && !isNaN(b) && Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a)));
  });

  function rendErreur(e) {
    return '<div class="erreur"><p><strong>' + esc(e.type) + (e.ligne ? ', ligne ' + esc(e.ligne) : '') + '</strong> <span>' + esc(e.message) + '</span></p>' + (e.aide ? '<p>' + esc(e.aide) + '</p>' : '') + '</div>';
  }
  function rendTests(r) {
    if (r.erreur) return rendErreur(r.erreur);
    let h = '';
    if (r.contraintes && r.contraintes.length) h += '<p class="contrainte">' + r.contraintes.map(esc).join(' ') + '</p>';
    let deja = '';
    return h + '<ul class="tests">' + (r.tests || []).map((t) => {
      let d = '';
      if (!t.ok) {
        if (t.erreur) { const m = JSON.stringify(t.erreur); d = m === deja ? '<div class="t-detail"><p class="petit">Même erreur.</p></div>' : '<div class="t-detail">' + rendErreur(t.erreur) + '</div>'; deja = m; }
        else if (t.attendu !== undefined) {
          const b = (x) => (t.bloc ? '<pre>' + esc(x) + '</pre>' : '<code>' + esc(x) + '</code>');
          d = '<div class="t-detail">' + (t.prepa ? '<p>après <code>' + esc(t.prepa) + '</code></p>' : '') + '<p>attendu ' + b(t.attendu) + '</p><p>obtenu ' + b(t.obtenu) + '</p>' + (t.remarque ? '<p class="t-rem">' + esc(t.remarque) + '</p>' : '') + '</div>';
        }
      }
      return '<li class="' + (t.ok ? 'ok' : 'ko') + '">' + ico(t.ok ? 'coche' : 'croix') + '<div><code>' + esc(t.test) + '</code>' + (t.ok && t.attendu && !t.bloc && t.attendu.length < 60 ? ' <span class="t-val">' + esc(t.attendu) + '</span>' : '') + d + '</div></li>';
    }).join('') + '</ul>';
  }
  function rendTable(col, lig, total) {
    if (!col.length) return '';
    const n = total || lig.length;
    return '<div class="table"><table><thead><tr>' + col.map((c) => '<th>' + esc(c) + '</th>').join('') + '</tr></thead><tbody>' +
      lig.slice(0, 12).map((l) => '<tr>' + l.map((c) => '<td>' + (c === null ? '<i>NULL</i>' : esc(typeof c === 'number' ? +c.toFixed(4) : c)) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>' +
      '<p class="petit">' + n + ' ligne' + UI.s(n) + (n > Math.min(12, lig.length) ? ', seules les premières sont affichées' : '') + '</p>';
  }
  function dessine(zone, images) {
    (images || []).forEach((im) => {
      if (im.png) { const i = new Image(); i.src = 'data:image/png;base64,' + im.png; i.className = 'graphique'; i.alt = 'Graphique produit par le code'; zone.append(i); return; }
      const c = document.createElement('canvas');
      c.width = im.l; c.height = im.h; c.className = 'pixels';
      c.style.width = Math.min(320, Math.max(96, im.l * Math.ceil(160 / Math.max(im.l, im.h)))) + 'px';
      const x = c.getContext('2d'), d = x.createImageData(im.l, im.h);
      for (let i = 0, j = 0; i < im.px.length; i += 3, j += 4) { d.data[j] = im.px[i]; d.data[j + 1] = im.px[i + 1]; d.data[j + 2] = im.px[i + 2]; d.data[j + 3] = 255; }
      x.putImageData(d, 0, 0);
      const f = elt('<figure class="image"></figure>');
      f.append(c);
      if (im.titre) f.append(elt('<figcaption>' + esc(im.titre) + '</figcaption>'));
      zone.append(f);
    });
  }
  function rendCommentaire(c) {
    return '<div class="stylo"><h4>' + Tope.svg('repos') + 'Tôpe</h4>' + (c.resume ? MD.rendre(String(c.resume)) : '') +
      ((c.lignes || []).length ? '<ul>' + c.lignes.slice(0, 5).map((l) => '<li><b>ligne ' + esc(l.n) + '</b> ' + MD.ligne(String(l.texte || '')) + '</li>').join('') + '</ul>' : '') +
      ((c.manque || []).length ? '<ul>' + c.manque.slice(0, 5).map((l) => '<li>' + MD.ligne(String(l)) + '</li>').join('') + '</ul>' : '') +
      (c.conseil ? '<p>' + MD.ligne(String(c.conseil)) + '</p>' : '') + '</div>';
  }

  const baseSQL = (ex, q) => q.base || ex.base || window.BASE_SQL || '';
  const vide = (q, v) => v === undefined || v === null || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && !v.length) || (q.type === 'code' && String(v).trim() === (q.depart || '').trim());

  /* Correction automatique, sans IA. Renvoie { note, res }, ou null pour une
     réponse rédigée (à faire relire par l'IA ou par l'élève). */
  async function corrige(ex, i, rep) {
    const q = ex.questions[i], v = rep && rep.v;
    if (vide(q, v)) return { note: 0, vide: true };
    if (q.type === 'code') { const res = await Python.verifier(v, q.tests, { fourni: Contenu.fourniPour(ex, i), entrees: q.entrees || [], interdit: q.interdit, exige: q.exige }); return { note: res.ok ? 1 : 0, res }; }
    if (q.type === 'sql') { const res = await Python.sql(baseSQL(ex, q), v, q.solution); return { note: res.ok ? 1 : 0, res }; }
    if (q.type === 'qcm') { const ok = q.choix.every((c, k) => c.juste === v.includes(k)); return { note: ok ? 1 : 0, res: { ok } }; }
    if (q.type === 'court') { const ok = juste(q, v); return { note: ok ? 1 : 0, res: { ok } }; }
    if (q.type === 'sortie') {
      const r = await Python.executer(sansVar(q.code, Object.assign({}, rep.vars)), { fourni: Contenu.fourniPour(ex, i), images: false });
      if (r.panne) return { note: 0, res: r };
      const att = (r.sortie + (r.erreur ? r.erreur.type : '')).trim(), ok = normSortie(att) === normSortie(v);
      return { note: ok ? 1 : 0, res: { ok, sortie: att } };
    }
    return null;
  }

  function cree(ex, i, o) {
    const q = ex.questions[i], mode = o.mode, cleRep = o.cle || ex.id, num = o.num || i + 1;
    const R = Object.assign({ essais: 0, indices: 0 }, Donnees.reponses(cleRep)[i]);
    if (o.neuf) { ['ok', 'fini', 'note', 'vu', 'auto', 'com', 'vars', 'sortie', 'v', 'valide'].forEach((k) => delete R[k]); R.essais = 0; R.indices = 0; }
    let src = '';
    if (q.type === 'sortie') { R.vars = R.vars || {}; src = sansVar(q.code, R.vars); }
    const garde = () => { if (!o.libre) Donnees.note(cleRep, i, Object.assign({}, R)); };

    const racine = elt('<section class="q q-' + q.type + '" id="q' + num + '">' +
      (q.avant ? '<div class="q-inter">' + MD.rendre(q.avant) + '</div>' : '') +
      '<div class="q-marge"><span class="q-num">' + num + '</span>' + (mode !== 'exo' ? '<span class="q-pts">' + UI.nombre(Moteur.points(ex, q)) + ' pt' + UI.s(Moteur.points(ex, q)) + '</span>' : '') + '<span class="q-verdict" aria-live="polite"></span></div>' +
      '<div class="q-corps"><div class="q-enonce">' + MD.rendre(q.enonce || 'Qu\'affiche ce programme ?') + '</div><div class="q-rep"></div><div class="q-outils"></div><div class="q-retour" aria-live="polite"></div></div></section>');
    const zone = $('.q-rep', racine), outils = $('.q-outils', racine), retour = $('.q-retour', racine), verdict = $('.q-verdict', racine);
    if (o.valeur !== undefined && R.v === undefined) R.v = o.valeur;
    let ed = null, cadre = null, occupe = false, cherche = false;
    const pistes = [];

    const regles = [], inter = q.interdit.filter((x) => x !== 'comprehension');
    const noms = { '[:]': 'L[a:b]', recursif: 'récursivité', comprehension: 'liste en compréhension' };
    if (inter.length) regles.push('Interdit : ' + inter.map((x) => '<code>' + esc(noms[x] || x) + '</code>').join(' '));
    if (q.interdit.includes('comprehension')) regles.push('Sans liste en compréhension');
    if (q.exige.length) regles.push('Imposé : ' + q.exige.map((x) => (noms[x] ? esc(noms[x]) : '<code>' + esc(x) + '</code>')).join(' '));
    if (regles.length) zone.before(elt('<p class="q-regles">' + regles.join('<span> · </span>') + '</p>'));

    const pose = (x) => { R.v = x; garde(); if (o.change) o.change(); };
    const zoneTexte = (rows, cls, pl) => {
      const t = elt('<textarea class="saisie ' + cls + '" rows="' + rows + '" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" aria-label="Ta réponse à la question ' + num + '" placeholder="' + pl + '"></textarea>');
      t.value = R.v || ''; t.readOnly = mode === 'copie';
      t.oninput = () => pose(t.value);
      zone.append(t);
    };

    if (q.type === 'code' || q.type === 'sql') {
      ed = Editeur.cree({
        langue: q.type === 'sql' ? 'sql' : 'python', valeur: R.v !== undefined ? R.v : q.depart || '', min: q.type === 'sql' ? 3 : 5,
        label: 'Réponse à la question ' + num, lecture: mode === 'copie', change: pose, valide: () => (mode === 'exo' ? valide() : essaie()), lance: () => essaie(),
      });
      if (mode === 'copie') ed.lecture(true);
      cadre = elt('<div class="ed-cadre"></div>');
      cadre.append(ed.el);
      zone.append(cadre);
    } else if (q.type === 'sortie') {
      zone.append(elt('<pre class="code"><code>' + MD.colore(src) + '</code></pre>'));
      zoneTexte(Math.min(6, 1 + (q.code.match(/print/g) || []).length), 'mono', 'Écris exactement ce qui s\'affiche');
    } else if (q.type === 'qcm') {
      const f = elt('<fieldset class="choix"><legend class="sr">Réponses possibles</legend></fieldset>');
      if (q.multiple) f.append(elt('<p class="petit">Plusieurs réponses possibles</p>'));
      q.choix.forEach((c, k) => {
        const l = elt('<label><input type="' + (q.multiple ? 'checkbox' : 'radio') + '" name="' + esc('c' + cleRep + i) + '"><span>' + MD.ligne(c.texte) + '</span></label>'), inp = $('input', l);
        inp.checked = (R.v || []).includes(k); inp.disabled = mode === 'copie';
        inp.onchange = () => pose($$('input', f).map((x, n) => (x.checked ? n : -1)).filter((n) => n >= 0));
        f.append(l);
      });
      zone.append(f);
    } else if (q.type === 'court') {
      const t = elt('<input class="saisie" autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="off" aria-label="Ta réponse à la question ' + num + '" placeholder="Ta réponse">');
      t.value = R.v || ''; t.readOnly = mode === 'copie';
      t.oninput = () => pose(t.value);
      t.onkeydown = (e) => { if (e.key === 'Enter' && mode === 'exo') valide(); };
      zone.append(t);
    } else {
      if (q.code) zone.append(elt('<pre class="code"><code>' + MD.colore(q.code) + '</code></pre>'));
      zoneTexte(4, '', 'Rédige ta réponse');
    }

    const bouton = (nom, icone, f, genre) => { const b = elt('<button type="button" class="b ' + (genre || '') + '">' + (icone ? ico(icone) : '') + esc(nom) + '</button>'); b.onclick = f; outils.append(b); return b; };
    const message = (t) => { retour.innerHTML = '<p class="petit">' + esc(t) + '</p>'; };
    const patiente = (t) => { retour.innerHTML = '<p class="petit">' + attend(Python.etat() === 'pret' || !['code', 'sql', 'sortie'].includes(q.type) ? t : 'Python se prépare (quelques secondes la première fois)…') + '</p>'; };

    /* ---------- Essayer son code, sans le faire corriger ---------- */
    async function essaie() {
      if (occupe) return;
      occupe = true;
      patiente('Exécution…');
      ed.erreur(null);
      if (q.type === 'sql') {
        const r = await Python.sql(baseSQL(ex, q), ed.valeur());
        retour.innerHTML = r.erreur ? rendErreur(r.erreur) : rendTable(r.colonnes, r.lignes);
      } else {
        const code = ed.valeur(), r = await Python.executer(code, { fourni: Contenu.fourniPour(ex, i), entrees: q.entrees || [] });
        const f = (/def (\w+)/.exec(code) || [])[1];
        retour.innerHTML = (r.sortie ? '<pre class="sortie">' + esc(r.sortie) + '</pre>' : '') + (r.erreur ? rendErreur(r.erreur) : '') +
          (!r.sortie && !r.erreur && !(r.images || []).length ? '<p class="petit">Aucune erreur, mais rien ne s\'affiche. Ajoute par exemple <code>print(' + esc(f ? f + '(…)' : 'x') + ')</code> à la fin pour voir un résultat.</p>' : '');
        dessine(retour, r.images);
        if (r.erreur) ed.erreur(r.erreur.ligne);
      }
      occupe = false;
    }

    /* ---------- Verdict et corrigé ---------- */
    const sonne = (n) => Son.joue(n >= 0.8 ? 'juste' : n > 0.2 ? 'moyen' : 'faux');
    function marque(n, txt) {
      racine.classList.remove('juste', 'faux', 'moyen');
      if (n === null) { verdict.textContent = ''; return; }
      racine.classList.add(n >= 0.8 ? 'juste' : n > 0.2 ? 'moyen' : 'faux');
      verdict.textContent = txt || (n >= 0.8 ? 'juste' : n > 0.2 ? 'presque' : 'faux');
    }
    function corrigeHTML(sansTitre) {
      let h = '<div class="corrige">' + (sansTitre ? '' : '<h4>Corrigé</h4>');
      if (q.type === 'code' || q.type === 'sql') h += '<pre class="code"><code>' + MD.colore(q.solution, q.type === 'sql' ? 'sql' : 'python') + '</code></pre>';
      if (q.type === 'texte') h += MD.rendre(q.solution);
      if (q.type === 'court') h += '<p>Réponse : <strong>' + MD.ligne(q.reponses.find((r) => r[0] !== '/') || '') + '</strong></p>';
      if (q.type === 'qcm') h += '<ul>' + q.choix.filter((c) => c.juste).map((c) => '<li>' + MD.ligne(c.texte) + '</li>').join('') + '</ul>';
      if (q.type === 'sortie' && R.sortie !== undefined) h += '<pre class="sortie">' + esc(R.sortie) + '</pre>';
      return h + (q.explication ? MD.rendre(q.explication) : '') + '</div>';
    }
    const repliable = (ouvert, titre) => elt('<details class="voir"' + (ouvert ? ' open' : '') + '><summary>' + (titre || 'Corrigé') + '</summary>' + corrigeHTML(true) + '</details>');

    async function demandeIA(res) {
      const z = elt('<div><p class="petit">' + attend('Tôpe relit ta réponse…') + '</p></div>');
      retour.append(z);
      try { R.com = await IA.corrigeCode(ex, q, String(R.v), res); z.innerHTML = rendCommentaire(R.com); garde(); } catch (e) { z.innerHTML = '<p class="petit">' + esc(e.message) + '</p>'; }
    }
    function termine(note) {
      R.fini = true; R.note = note;
      garde(); boutons();
      if (o.fini) o.fini(i, R);
    }
    /* Ce que vaut une bonne réponse : moins si on a tâtonné ou pris des indices */
    const valeur = () => Math.max(0.4, 1 - 0.15 * Math.max(0, R.essais - 1) - 0.1 * Math.min(3, R.indices));

    async function valide() {
      const code = q.type === 'code' || q.type === 'sql';
      if (occupe || (R.fini && !code)) return;
      if (ed) R.v = ed.valeur();
      if (vide(q, R.v)) { message(q.type === 'code' && ed.valeur().trim() ? 'Complète d\'abord le code de départ.' : 'Écris d\'abord une réponse dans la case.'); return; }
      occupe = true;
      if (ed) ed.erreur(null);
      const deja = R.fini;
      if (!deja) R.essais++;
      marque(null);
      patiente(q.type === 'texte' ? 'Tôpe lit ta réponse…' : 'Vérification…');

      if (q.type === 'texte') {
        try {
          const c = await IA.corrigeTexte(ex, q, R.v);
          R.com = c;
          retour.innerHTML = rendCommentaire(c) + corrigeHTML();
          marque(c.note);
          sonne(c.note);
          termine(c.note);
          if (c.note < 0.8) conteste();
        } catch (e) { R.essais--; message(e.message); autoEval(); }
        occupe = false;
        return;
      }
      const c = await corrige(ex, i, R), r = c.res || {};
      occupe = false;
      if (r.panne) { if (!deja) R.essais--; retour.innerHTML = rendErreur(r.erreur); return; }
      if (q.type === 'code') {
        retour.innerHTML = (r.sortie ? '<pre class="sortie">' + esc(r.sortie) + '</pre>' : '') + rendTests(r);
        if (r.erreur) ed.erreur(r.erreur.ligne);
      } else if (q.type === 'sql') {
        retour.innerHTML = r.erreur ? rendErreur(r.erreur) : (r.ok ? '' : '<p class="contrainte">' + esc(r.remarque || '') + '</p><p class="petit">Ton résultat :</p>') + rendTable(r.colonnes, r.lignes) + (r.ok ? '' : '<p class="petit">Résultat attendu :</p>' + rendTable(r.attendu.colonnes, r.attendu.lignes, r.attendu.total));
      } else { if (r.sortie !== undefined) R.sortie = r.sortie; retour.innerHTML = ''; }
      marque(c.note);
      sonne(c.note);
      if (code && c.note < 1 && R.essais === 3 && mode === 'exo' && !o.libre) Tope.bulle(IA.active() ? 'Trois essais : clique sur « Aide », je viens lire ton code.' : R.indices < q.indices.length ? 'Trois essais : c\'est le bon moment pour prendre l\'indice.' : 'Trois essais. Prends un exemple minuscule et écris la valeur de chaque variable, tour par tour.', { h: 'pense' });

      /* Tôpe ne relit que si on le lui demande : chaque relecture coûte une demande d'IA */
      const ia = IA.active() && code;
      if (c.note === 1) {
        Balade.fete();
        if (deja) { garde(); boutons(); } else termine(valeur());
        retour.append(repliable(!code, code ? 'Comparer avec le corrigé' : 'Corrigé'));
        if (ia) relireSurDemande(r);
        return;
      }
      garde();
      if (!code) {
        const max = q.type === 'qcm' && q.choix.length < 4 ? 1 : 2;
        if (R.essais >= max) { retour.innerHTML = corrigeHTML(); termine(0); conteste(); return; }
        retour.innerHTML = '<p class="contrainte">Ce n\'est pas ça. Il te reste un essai.</p>';
      } else if (ia) relireSurDemande(r);
      boutons();
      if (!r.erreur) conteste();
    }
    function relireSurDemande(r) {
      const z = elt('<p class="relire"><button type="button" class="b aide"><span class="aide-t">' + Tope.svg('repos') + '</span>Demander à Tôpe de relire</button><small></small></p>'), c = IA.credits();
      $('small', z).textContent = '1 demande d\'IA.' + (c.large ? '' : ' Il t\'en reste ' + (c.sur || !c.reste ? '' : 'environ ') + c.reste + '.');
      $('button', z).onclick = () => { z.remove(); demandeIA(r); };
      retour.append(z);
    }

    /* ---------- La correction s'est trompée ? L'élève, ou Tôpe sur demande, tranche ---------- */
    const PAR = { moi: 'Comptée juste, à ta demande.', ia: 'Comptée juste : Tôpe a validé ta réponse.' };
    const parQui = (qui) => elt('<p class="valide-par">' + ico('coche') + PAR[qui] + '</p>');
    function conteste() {
      if (o.libre || R.vu || !(mode === 'exo' || (mode === 'copie' && o.conteste)) || vide(q, ed ? ed.valeur() : R.v)) return;
      const z = elt('<div class="conteste"><p>La correction s\'est trompée ?</p><div class="c-bt"><button type="button" class="b leger" data-moi>' + ico('coche') + 'J\'ai eu juste</button><button type="button" class="b aide" data-ia><span class="aide-t">' + Tope.svg('repos') + '</span>Demander à Tôpe de valider</button></div><small></small></div>');
      const moi = $('[data-moi]', z), ia = $('[data-ia]', z), note = $('small', z);
      if (IA.active()) { const c = IA.credits(); note.textContent = 'Tôpe : 1 demande d\'IA.' + (c.large || c.reste === null ? '' : ' Il t\'en reste ' + (c.sur ? '' : 'environ ') + c.reste + '.'); }
      moi.onclick = async () => {
        if (!(await UI.confirme('Compter cette question juste ?', '<p>Fais-le si ta réponse est vraiment correcte et que la correction s\'est trompée. La question sera marquée « comptée juste, à ta demande ».</p>', 'C\'était juste'))) return;
        z.remove(); accepte('moi');
      };
      ia.onclick = async () => {
        if (!IA.active()) { Pages.proposeIA('Pour vérifier ta réponse, il me faut une IA.'); return; }
        const t = ia.innerHTML;
        ia.disabled = moi.disabled = true; ia.innerHTML = attend('Tôpe vérifie…'); note.textContent = '';
        try {
          if (ed && mode === 'exo') R.v = ed.valeur();
          const c = await corrige(ex, i, R);
          if (c && c.res && c.res.panne) throw new Error(c.res.erreur.message);
          const v = await IA.tranche(ex, q, R.v, c && c.res, { code: src });
          const avis = elt('<div class="stylo"><h4>' + Tope.svg(v.juste ? 'content' : 'pense') + 'Tôpe</h4>' + MD.rendre(v.raison || (v.juste ? 'Ta réponse est juste.' : 'Ce n\'est pas encore juste.')) + '</div>');
          z.before(avis);
          if (v.juste) { z.remove(); accepte('ia'); return; }
          Son.joue('moyen');
          ia.remove(); moi.disabled = false;
          $('p', z).textContent = 'Tôpe pense que ce n\'est pas encore juste. Tu peux quand même la compter juste si tu as bien vérifié.';
        } catch (e) { ia.disabled = moi.disabled = false; ia.innerHTML = t; note.textContent = e.message; }
      };
      retour.append(z);
    }
    function accepte(qui) {
      Son.joue('juste');
      if (mode === 'copie') { o.conteste(qui); return; }
      const deja = R.fini;
      R.valide = qui; R.fini = true; R.note = Math.max(R.note || 0, valeur());
      marque(1);
      if (!ed) $$('.contrainte', retour).forEach((x) => x.remove());
      retour.append(parQui(qui));
      if (!$('.corrige', retour)) retour.append(repliable(false, ed ? 'Comparer avec le corrigé' : 'Corrigé'));
      garde(); boutons();
      if (o.fini) o.fini(i, R, deja);
    }

    /* Sans IA : la réponse type s'affiche et l'élève se note lui-même */
    function autoEval() {
      retour.insertAdjacentHTML('beforeend', corrigeHTML());
      const z = elt('<div class="auto"><p>Compare avec ta réponse. Tu avais :</p></div>');
      [['Juste', 1], ['En partie', 0.5], ['Faux', 0]].forEach(([t, n]) => { const b = elt('<button type="button" class="b">' + t + '</button>'); b.onclick = () => { z.remove(); R.auto = true; marque(n); termine(n); }; z.append(b); });
      retour.append(z);
      outils.innerHTML = '';
    }
    async function donneIndice() {
      const n = R.indices + 1;
      let t = q.indices[n - 1];
      if (!t) {
        const z = elt('<p class="petit">' + attend('Tôpe cherche un indice…') + '</p>');
        retour.prepend(z);
        try { t = await IA.indice(ex, Object.assign({}, q, q.type === 'sortie' ? { enonce: q.enonce + '\n' + src } : {}), ed ? ed.valeur() : String(R.v || ''), n); } catch (e) { z.textContent = e.message; return; }
        z.remove();
      }
      R.indices = n;
      retour.prepend(elt('<div class="indice">' + ico('ampoule') + '<div>' + MD.rendre(t) + '</div></div>'));
      garde(); boutons();
    }
    /* ---------- Aide : Tôpe vient lire le code et laisse un indice dessus ---------- */
    function aide() {
      if (cherche) return;
      if (!IA.active() && !o.aide) { Pages.proposeIA('Pour venir lire ton code et y laisser un indice, il me faut une IA.'); return; }
      Balade.arrete(true);
      cherche = true;
      boutons();
      Balade.lance({ ed, cadre, encore: aide, fin: () => { cherche = false; boutons(); }, cherche: () => chercheP().finally(() => { cherche = false; boutons(); }) });
    }
    async function chercheP() {
      const code = ed.valeur(), dodo = (ms) => new Promise((r) => setTimeout(() => r(null), ms));
      /* Les tests d'abord : l'IA sait alors ce qui rate vraiment. Si Python met
         trop longtemps à démarrer, on s'en passe. */
      let res = null;
      if (!vide(q, code)) res = await Promise.race([q.type === 'sql' ? Python.sql(baseSQL(ex, q), code, q.solution) : Python.verifier(code, q.tests, { fourni: Contenu.fourniPour(ex, i), entrees: q.entrees || [], interdit: q.interdit, exige: q.exige }), dodo(Python.etat() === 'pret' ? 14000 : 8000)]);
      if (res && res.panne) res = null;
      if (res && res.ok) return { texte: 'J\'ai tout testé, et tout passe. Appuie sur **Valider**.', humeur: 'fete' };
      let r;
      try { r = o.aide ? await o.aide(code, res, pistes.length) : await IA.piste(ex, q, code, res, { n: R.indices + 1, deja: pistes.map((p) => p.texte) }); } catch (e) {
        const t = q.indices[R.indices];
        if (!t) throw e;
        r = { texte: e.message + '\n\nVoici l\'indice prévu par le sujet : ' + t, humeur: 'pense', panne: true };
      }
      if (r.sansCout) return r;
      pistes.push(r);
      R.indices++;
      garde(); revoir();
      return Object.assign({ encore: !r.panne }, r);
    }
    const passees = elt('<details class="voir pistes" hidden><summary>Revoir les indices</summary><ul></ul></details>');
    outils.after(passees);
    function revoir() {
      passees.hidden = false;
      $('ul', passees).innerHTML = pistes.map((p) => '<li>' + (p.ligne ? '<b>ligne ' + esc(p.ligne) + '</b> ' : '') + MD.ligne(String(p.texte)) + '</li>').join('');
    }
    async function montre() {
      if (!(await UI.confirme('Voir le corrigé ?', '<p>La question comptera comme non réussie. Tu pourras la refaire plus tard.</p>', 'Voir le corrigé'))) return;
      R.vu = true;
      if (q.type === 'sortie') { const r = await Python.executer(src, { fourni: Contenu.fourniPour(ex, i), images: false }); R.sortie = (r.sortie + (r.erreur ? r.erreur.type : '')).trim(); }
      retour.innerHTML = corrigeHTML();
      marque(0, 'à revoir');
      termine(0);
    }

    function boutons() {
      outils.innerHTML = '';
      if (mode === 'copie') return;
      if (mode === 'ds') { if (ed) bouton(q.type === 'sql' ? 'Exécuter la requête' : 'Exécuter', 'lance', essaie); return; }
      if (R.fini && !ed) return;
      if (q.type === 'texte' && !IA.active()) {
        bouton('Comparer avec la réponse type', 'oeil', () => { if (vide(q, R.v)) return message('Écris d\'abord ta réponse, même courte : c\'est comme ça qu\'on apprend.'); retour.innerHTML = ''; autoEval(); }, 'plein');
        return;
      }
      bouton(q.type === 'texte' ? 'Faire corriger' : 'Valider', 'coche', valide, R.fini ? '' : 'plein');
      if (ed) bouton('Exécuter', 'lance', essaie);
      if (R.fini) return;
      if (ed) {
        const b = bouton(cherche ? 'Tôpe lit ton code…' : 'Aide', null, aide, 'aide');
        b.disabled = cherche;
        b.title = 'Tôpe vient lire ton code et y laisse un indice (un peu d\'XP en moins)';
        b.prepend(elt('<span class="aide-t">' + Tope.svg('repos') + '</span>'));
      }
      if (ed && (IA.active() || o.aide) ? false : R.indices < q.indices.length || (IA.active() && R.indices < 3)) bouton('Indice', 'ampoule', donneIndice, 'leger');
      if (!o.libre) bouton('Voir le corrigé', 'oeil', montre, 'leger');
    }

    if (mode === 'copie') {
      const c = o.correction || {}, r = c.res;
      marque(c.note || 0, c.vide ? 'non traité' : undefined);
      if (c.com) retour.insertAdjacentHTML('beforeend', rendCommentaire(c.com));
      if (r && q.type === 'code') retour.insertAdjacentHTML('beforeend', rendTests(r));
      if (r && q.type === 'sql') retour.insertAdjacentHTML('beforeend', r.erreur ? rendErreur(r.erreur) : (r.remarque ? '<p class="contrainte">' + esc(r.remarque) + '</p>' : '') + rendTable(r.colonnes, r.lignes));
      if (r && r.sortie !== undefined && q.type === 'sortie') R.sortie = r.sortie;
      if (c.valide) retour.append(parQui(c.valide)); else if (!c.vide && !c.attente && (c.note || 0) < 0.8 && !(r && r.erreur)) conteste();
      retour.append(repliable((c.note || 0) < 0.8 && !c.valide));
    } else if (R.fini && mode === 'exo') {
      marque(R.vu ? 0 : R.note >= 0.4 && !R.auto && q.type !== 'texte' ? 1 : R.note || 0, R.vu ? 'à revoir' : undefined);
      if (R.com) retour.insertAdjacentHTML('beforeend', rendCommentaire(R.com));
      if (R.valide) retour.append(parQui(R.valide));
      retour.append(repliable(false));
      if (!R.valide && !R.vu && !R.auto && (q.type === 'texte' ? (R.note || 0) < 0.8 : (R.note || 0) < 0.4)) conteste();
    }
    boutons();
    return { el: racine, R, q, ed, focus: () => { const f = $('textarea,input', racine); if (f) f.focus({ preventScroll: true }); } };
  }

  window.Question = { cree, corrige, rendErreur, rendTable, dessine, sansVar };
})();
