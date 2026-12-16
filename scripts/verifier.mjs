// Vérifie tout le contenu : chaque corrigé doit passer ses tests, chaque code de
// départ doit échouer, chaque exemple du cours doit tourner. Usage : npm test [module…]
import fs from 'node:fs';
import { loadPyodide } from 'pyodide';
import '../js/contenu.js';

const C = globalThis.Contenu, seuls = process.argv.slice(2).filter((x) => !x.startsWith('-')), bavard = process.argv.includes('-v');
const py = await loadPyodide();
await py.loadPackage(['numpy', 'matplotlib'], { messageCallback() {} });
py.FS.writeFile('/home/pyodide/khode_banc.py', fs.readFileSync(new URL('../js/harness.py', import.meta.url), 'utf8'));
py.runPython('import os; os.environ["MPLBACKEND"] = "AGG"');
const banc = py.pyimport('khode_banc');
const appel = (n, a) => JSON.parse(banc.appel(n, JSON.stringify(a)));

let faux = 0, nq = 0, nc = 0;
const rate = (ou, quoi) => { faux++; console.log('✗ ' + ou + '\n    ' + quoi); };
const combos = (src) => {
  const vars = [...src.matchAll(/§(\w+):([^§]+)§/g)].map((m) => [m[1], m[2].split('|')]);
  let out = [{}];
  vars.forEach(([k, v]) => { out = out.flatMap((o) => v.map((x) => ({ ...o, [k]: x }))); });
  return out.slice(0, 60);
};
const pose = (s, v) => s.replace(/§(\w+)(?::[^§]+)?§/g, (_, k) => v[k]);

function question(ex, i, ou) {
  const q = ex.questions[i], f = C.fourniPour(ex, i);
  nq++;
  if (!q.enonce && q.type !== 'sortie') rate(ou, 'énoncé vide');
  if (q.type === 'code') {
    if (!q.solution) return rate(ou, 'pas de solution');
    if (!q.tests.length) return rate(ou, 'pas de tests');
    const r = appel('verifier', { code: q.solution, tests: q.tests, fourni: f, entrees: q.entrees || [], interdit: q.interdit, exige: q.exige });
    if (!r.ok) rate(ou, JSON.stringify({ e: r.erreur, c: r.contraintes, t: r.tests.filter((t) => !t.ok) }, null, 1));
    const d = appel('verifier', { code: q.depart || '', tests: q.tests, fourni: f, entrees: q.entrees || [], interdit: q.interdit, exige: q.exige });
    if (d.ok) rate(ou, 'le code de départ passe déjà les tests');
  } else if (q.type === 'sortie') {
    if (!q.code) return rate(ou, 'pas de code');
    const vus = new Set();
    combos(q.code).forEach((v) => {
      const r = appel('executer', { code: pose(q.code, v), fourni: f });
      if (r.erreur && q.erreur !== 'oui') rate(ou, JSON.stringify(r.erreur));
      if (!r.sortie.trim() && !r.erreur) rate(ou, 'n\'affiche rien');
      vus.add(r.sortie.trim());
    });
    if (bavard) console.log('  ' + ou + ' → ' + [...vus].slice(0, 3).map((x) => JSON.stringify(x)).join(' | '));
  } else if (q.type === 'qcm') {
    if (!q.choix.some((c) => c.juste) || q.choix.length < 2) rate(ou, 'QCM sans bonne réponse');
  } else if (q.type === 'court') {
    if (!q.reponses.length) rate(ou, 'pas de réponse');
  } else if (q.type === 'texte') {
    if (!q.solution) rate(ou, 'pas de réponse type');
  } else if (q.type === 'sql') {
    const base = q.base || ex.base || bases[q.schema || ex.schema] || globalBase;
    const r = appel('sql', { creation: base, requete: q.solution || '', attendu: q.solution });
    if (!r.ok) rate(ou, JSON.stringify(r.erreur || r));
    else if (!r.lignes.length) rate(ou, 'le résultat est vide');
    if (bavard) console.log('  ' + ou + ' → ' + JSON.stringify(r.lignes.slice(0, 3)) + ' ' + r.lignes.length + ' lignes');
  } else rate(ou, 'type inconnu ' + q.type);
  if (!['qcm', 'texte'].includes(q.type) && !q.explication && q.type !== 'code' && q.type !== 'sql') rate(ou, 'pas d\'explication');
}

const bases = {};
const globalBase = fs.readFileSync(new URL('../content/base.sql', import.meta.url), 'utf8');
const ids = new Set();
for (const n of C.ORDRE.concat(['sujets'])) {
  if (seuls.length && !seuls.includes(n)) continue;
  const f = new URL('../content/' + n + '.txt', import.meta.url);
  if (!fs.existsSync(f)) { rate(n, 'fichier manquant'); continue; }
  const p = C.lire(fs.readFileSync(f, 'utf8'));
  if (p.mod) {
    if (!p.mod.titre || !p.mod.court || !p.mod.fiche || !p.mod.cours.length) rate(n, 'titre, court, fiche ou cours manquant');
    p.mod.cours.forEach((s) => s.blocs.forEach((b) => {
      if (b.question) return question({ questions: [b.question] }, 0, n + ' · cours · ' + s.titre);
      for (const m of b.texte.matchAll(/```python run\n([\s\S]*?)```/g)) {
        nc++;
        const r = appel('executer', { code: m[1], images: true });
        if (r.erreur && !/# erreur/.test(m[1])) rate(n + ' · cours · ' + s.titre, JSON.stringify(r.erreur) + '\n' + m[1]);
      }
      for (const m of b.texte.matchAll(/```sql run\n([\s\S]*?)```/g)) {
        nc++;
        const r = appel('sql', { creation: globalBase, requete: m[1], attendu: null });
        if (r.erreur || !r.lignes.length) rate(n + ' · cours · ' + s.titre, JSON.stringify(r.erreur || 'résultat vide') + '\n' + m[1]);
      }
      const rest = b.texte.match(/^```/gm) || [];
      if (rest.length % 2) rate(n + ' · cours · ' + s.titre, 'bloc de code non fermé');
      const bo = b.texte.match(/^:::/gm) || [];
      if (bo.length % 2) rate(n + ' · cours · ' + s.titre, 'encadré non fermé');
    }));
  }
  const niv = [0, 0, 0, 0, 0, 0];
  for (const ex of p.exos.concat(p.ds, p.problemes)) {
    if (ids.has(ex.id)) rate(ex.id, 'identifiant en double');
    ids.add(ex.id);
    if (ex.niveau) niv[ex.niveau]++;
    if (!ex.genre && !(ex.niveau >= 1 && ex.niveau <= 5)) rate(ex.id, 'niveau ' + ex.niveau);
    if (ex.genre && !(ex.duree > 0 && ex.mods.length && ex.mods.every((m) => C.ORDRE.includes(m)))) rate(ex.id, 'durée ou modules incorrects');
    if (!ex.questions.length) rate(ex.id, 'aucune question');
    ex.questions.forEach((q, i) => question(ex, i, ex.id + ' Q' + (i + 1)));
  }
  console.log(n.padEnd(14) + ' exos par niveau ' + niv.slice(1).join('/') + '  ds ' + p.ds.length + '  problèmes ' + p.problemes.length);
}
if (!seuls.length) {
  const T = {}; let k = null;
  fs.readFileSync(new URL('../content/tope.txt', import.meta.url), 'utf8').split(/\r?\n/).forEach((l) => { const m = /^%% (\w+)/.exec(l); if (m) T[k = m[1]] = []; else if (k && /^- /.test(l)) T[k].push(l.slice(2)); });
  for (const m of C.ORDRE.concat('general', 'brouillon')) if ((T[m] || []).length < 4) rate('tope.txt ' + m, 'moins de 4 infos');
  for (const m of Object.keys(T)) if (!C.ORDRE.concat('general', 'brouillon').includes(m)) rate('tope.txt ' + m, 'module inconnu');
  for (const l of T.brouillon || []) { const c = l.split(' :: ')[1]; const r = c && appel('executer', { code: c.replace(/\\n/g, '\n'), fourni: '' }); if (!r || r.erreur || (!r.sortie && !r.images.length)) rate('tope.txt brouillon', l.slice(0, 60) + ' → ' + JSON.stringify(r && r.erreur)); else if (bavard) console.log(r.sortie.slice(0, 300)); }
  const lis = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  const ailleurs = fs.readdirSync(new URL('../js', import.meta.url)).filter((f) => f.endsWith('.js') && f !== 'pages-accueil.js').map((f) => lis('js/' + f)).join('\n');
  for (const c of new Set(lis('css/accueil.css').match(/\.[vo]-[a-z]+/g))) if (new RegExp('class="[^"]*\\b' + c.slice(1) + '(?![\\w-])').test(ailleurs)) rate('accueil.css', 'le style ' + c + ' déborde sur une autre page');
  console.log('Tôpe'.padEnd(14) + ' ' + Object.values(T).flat().length + ' infos');
  /* Dans la discussion, « génère-moi un exercice » crée un exercice ; une question sur un exercice reste une question */
  const s = lis('js/pages-suivi.js'), bloc = s.slice(s.indexOf('const V = '), s.indexOf('function sectionIci'));
  const demande = new Function(bloc + 'return (q) => DEMANDE_EXO.test(q) && !QUESTION.test(q);')();
  const cree = ['Genere moi un exercice sur les max et min en python à l\'aide de boucles for etc.', 'Génère-moi un exo sur les dictionnaires', 'tu peux me faire un exercice sur les graphes ?', 'Écris-moi un exercice difficile', 'je voudrais un exercice sur les piles', 'Propose moi des exercices sur while', 'crée moi un autre exo'];
  const parle = ['pourquoi cet exercice est faux ?', 'comment je fais l\'exercice 2 ?', 'comment je fais un exercice récursif ?', 'donne moi un indice pour cet exercice', 'je veux comprendre cet exercice', 'fais moi une explication de l\'exercice', 'explique moi l\'exercice'];
  for (const q of cree) if (!demande(q)) rate('discussion', 'devrait créer un exercice : ' + q);
  for (const q of parle) if (demande(q)) rate('discussion', 'devrait rester une question : ' + q);
}
console.log((faux ? faux + ' problème(s)' : 'Tout est bon') + ' : ' + ids.size + ' sujets, ' + nq + ' questions, ' + nc + ' exemples de cours exécutés');
process.exit(faux ? 1 : 0);
