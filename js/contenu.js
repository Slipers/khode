/* Lecture des fichiers content/*.txt : cours, fiches, exercices, DS, problèmes.
   Le même lecteur sert au site et à scripts/verifier.mjs. Le format est décrit
   dans content/FORMAT.md. */
(function (G) {
  const CHAPITRES = [
    { id: 'bases', nom: 'Les bases', mods: ['vocabulaire', 'variables', 'conditions', 'for', 'while', 'fonctions'] },
    { id: 'donnees', nom: 'Ranger des données', mods: ['listes', 'tableaux', 'chaines', 'dictionnaires', 'fichiers'] },
    { id: 'algo', nom: 'Algorithmique', mods: ['algolistes', 'tris', 'recursivite', 'complexite', 'gloutons'] },
    { id: 'graphes', nom: 'Graphes', mods: ['graphes', 'parcours', 'chemins'] },
    { id: 'nombres', nom: 'Nombres et calcul', mods: ['binaire', 'numerique', 'images'] },
    { id: 'bdd', nom: 'Bases de données', mods: ['sql', 'jointures'] },
  ];
  const ORDRE = CHAPITRES.flatMap((c) => c.mods);
  const PARTIES = new Set(['depart', 'solution', 'tests', 'indice', 'explication', 'code', 'reponse', 'criteres', 'fourni', 'entrees', 'base']);

  const net = (t) => t.replace(/^\s*\n/, '').replace(/\s+$/, '');

  /* Questions d'un exercice : « ?? type options », puis des blocs « -- nom ». */
  function lireQuestions(lignes) {
    const ex = { intro: '', fourni: '', questions: [] };
    let cible = { partie: 'intro', q: null }, tampon = [], inter = '';
    const pose = () => {
      const t = net(tampon.join('\n'));
      tampon = [];
      if (!cible.q) { if (cible.partie === 'intro') ex.intro = t; else if (cible.partie === 'inter') inter = t; else ex[cible.partie] = t; return; }
      if (cible.partie === 'indice') { if (t) cible.q.indices.push(t); } else cible.q[cible.partie] = t;
    };
    for (const l of lignes) {
      let m;
      if ((m = /^\?\? (\w+)(.*)$/.exec(l))) {
        pose();
        const q = { type: m[1], enonce: '', indices: [], points: 1, interdit: [], exige: [], avant: inter };
        inter = '';
        for (const [, k, v] of m[2].matchAll(/(\w+)=(\S+)/g)) {
          if (k === 'points') q.points = +v;
          else if (k === 'interdit' || k === 'exige') q[k] = v.split(',');
          else q[k] = v;
        }
        ex.questions.push(q);
        cible = { partie: 'enonce', q };
      } else if (/^!!/.test(l)) {
        pose();
        cible = { partie: 'inter', q: null };
        tampon = [l.slice(2).trim()];
      } else if ((m = /^-- (\w+)\s*$/.exec(l)) && PARTIES.has(m[1])) {
        pose();
        cible = { partie: m[1], q: cible.q };
      } else tampon.push(l);
    }
    pose();
    ex.questions.forEach((q) => {
      if (q.type === 'qcm') {
        const choix = [], reste = [];
        q.enonce.split('\n').forEach((l) => {
          const m = /^- \[( |x)\] (.*)$/.exec(l);
          if (m) choix.push({ juste: m[1] === 'x', texte: m[2] }); else reste.push(l);
        });
        q.enonce = net(reste.join('\n'));
        q.choix = choix;
        q.multiple = choix.filter((c) => c.juste).length > 1;
      }
      if (q.type === 'court') q.reponses = (q.reponse || '').split('\n').map((x) => x.trim()).filter(Boolean);
      if (q.type === 'texte') q.criteres = (q.criteres || '').split('\n').map((x) => x.replace(/^- /, '').trim()).filter(Boolean);
      if (q.type === 'code') q.tests = (q.tests || '').split('\n').filter((x) => x.trim());
      if (q.type === 'code' && q.entrees) q.entrees = q.entrees.split('\n');
      ['points'].forEach((k) => { q[k] = q[k] || 1; });
    });
    return ex;
  }

  function lire(texte) {
    const out = { mod: null, exos: [], ds: [], problemes: [] };
    const blocs = [];
    let cur = null;
    texte.replace(/\r/g, '').split('\n').forEach((l) => {
      const m = /^%% (\w+)(?::\s*(.*))?$/.exec(l);
      if (m) { cur = { genre: m[1], arg: (m[2] || '').trim(), lignes: [] }; blocs.push(cur); } else if (cur) cur.lignes.push(l);
    });
    blocs.forEach((b) => {
      const arg = b.arg.split('|').map((x) => x.trim());
      if (b.genre === 'module') {
        const mod = { id: arg[0], cours: [], fiche: '' };
        b.lignes.forEach((l) => { const m = /^(\w+):\s*(.*)$/.exec(l); if (m) mod[m[1]] = m[2].trim(); });
        mod.avant = (mod.avant || '').split(',').map((x) => x.trim()).filter(Boolean);
        out.mod = mod;
      } else if (b.genre === 'cours') {
        out.mod.cours = lireCours(b.lignes);
      } else if (b.genre === 'fiche') {
        out.mod.fiche = net(b.lignes.join('\n'));
      } else if (b.genre === 'exo') {
        const ex = lireQuestions(b.lignes);
        ex.niveau = +arg[0]; ex.titre = arg[1]; ex.source = arg[2] || '';
        ex.mod = out.mod.id;
        ex.mods = [out.mod.id];
        ex.id = out.mod.id + ':' + slug(ex.titre);
        out.exos.push(ex);
      } else if (b.genre === 'ds' || b.genre === 'probleme') {
        const ex = lireQuestions(b.lignes);
        ex.duree = +arg[0]; ex.titre = arg[1];
        ex.mods = (arg[2] || (out.mod ? out.mod.id : '')).split(',').map((x) => x.trim()).filter(Boolean);
        ex.genre = b.genre;
        ex.id = (b.genre === 'ds' ? 'ds:' : 'pb:') + slug(ex.titre);
        (b.genre === 'ds' ? out.ds : out.problemes).push(ex);
      }
    });
    return out;
  }

  /* Cours : sections « ## », avec des mini-questions « ?? … » closes par « ??fin ». */
  function lireCours(lignes) {
    const sections = [];
    let sec = null, dans = null;
    lignes.forEach((l) => {
      let m;
      if (dans) {
        if (/^\?\?fin/.test(l)) { sec.blocs.push({ question: lireQuestions(dans).questions[0] }); dans = null; } else dans.push(l);
      } else if ((m = /^## (.*)$/.exec(l))) { sec = { titre: m[1].trim(), blocs: [] }; sections.push(sec); } else if (/^\?\? /.test(l)) dans = [l];
      else if (sec) {
        let d = sec.blocs[sec.blocs.length - 1];
        if (!d || d.question) { d = { texte: '' }; sec.blocs.push(d); }
        d.texte += l + '\n';
      }
    });
    sections.forEach((s) => { s.blocs = s.blocs.filter((b) => b.question || (b.texte = net(b.texte))); });
    return sections;
  }

  const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  /* Code déjà écrit dont une question peut se servir : ce qui est fourni par
     l'exercice, puis les corrigés des questions de code précédentes. */
  function fourniPour(ex, i) {
    const out = [];
    if (ex.fourni) out.push(ex.fourni);
    const q = ex.questions[i];
    if (!(q && q.seul)) ex.questions.slice(0, i).forEach((p) => { if (p.type === 'code' && p.solution && !p.seul) out.push(p.solution); });
    if (q && q.fourni) out.push(q.fourni);
    return out;
  }

  const C = { CHAPITRES, ORDRE, lire, lireQuestions, slug, fourniPour, mods: {}, exos: {}, ds: {}, problemes: {}, parMod: {} };
  C.ajoute = (p) => {
    if (p.mod) { C.mods[p.mod.id] = p.mod; C.parMod[p.mod.id] = p.exos; }
    p.exos.forEach((e) => { C.exos[e.id] = e; });
    p.ds.forEach((e) => { C.ds[e.id] = e; });
    p.problemes.forEach((e) => { C.problemes[e.id] = e; });
  };
  C.charge = async (v, pas) => {
    const noms = ORDRE.concat(['sujets']);
    const textes = await Promise.all(noms.map((n) => fetch('content/' + n + '.txt?v=' + v).then((r) => { if (r.status === 404) { console.warn('Contenu absent : ' + n); return ''; } if (!r.ok) throw new Error(n + ' : ' + r.status); return r.text(); }).then((t) => { if (pas) pas(); return t; })));
    textes.forEach((t) => C.ajoute(lire(t)));
  };
  C.trouve = (id) => C.exos[id] || C.ds[id] || C.problemes[id] || null;
  G.Contenu = C;
})(globalThis);
