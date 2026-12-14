/* Deux appareils, un faux serveur en mémoire : la clé d'IA suit-elle le compte ?
   Lance le vrai code de donnees.js, ia.js et compte.js dans deux « navigateurs ». */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const src = ['donnees', 'ia', 'compte'].map((f) => [f, fs.readFileSync(new URL('../js/' + f + '.js', import.meta.url), 'utf8')]);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

function serveur() {
  const S = { lignes: {}, installe: true };
  S.client = (auth) => ({
    auth: {
      onAuthStateChange: () => {}, getSession: async () => ({ data: { session: auth.session } }),
      signOut: async () => { auth.session = null; return {}; },
    },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { pseudo: 'Test' } }) }) }) }),
    rpc: async (nom, p) => {
      if (!S.installe) return { error: { message: 'Could not find the function public.' + nom } };
      const u = auth.session.user.id, l = S.lignes[u];
      if (nom === 'khode_load') return { data: l ? [{ ...l }] : [] };
      if ((l ? l.rev : 0) !== p.p_rev) return { error: { message: 'KHODE_CONFLICT' } };
      S.lignes[u] = { data: p.p_data, rev: (l ? l.rev : 0) + 1 };
      return { data: S.lignes[u].rev };
    },
  });
  return S;
}
/* Un navigateur : son localStorage survit à une reconnexion */
async function ouvre(S, stock, uid = 'u1', hash = '') {
  const memoire = {
    getItem: (k) => (k in stock ? stock[k] : null), setItem: (k, v) => { stock[k] = String(v); }, removeItem: (k) => { delete stock[k]; },
  };
  const T = { demandes: 0 };
  const auth = { session: uid ? { user: { id: uid, email: 'test@example.org' } } : null };
  const g = {
    console, setTimeout, clearTimeout, setInterval: () => 0, clearInterval, URLSearchParams, AbortController, Promise,
    localStorage: memoire, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    location: { hostname: 'slipers.github.io', origin: 'https://slipers.github.io', pathname: '/khode/', hash, search: '' }, history: { replaceState: (a, b, u) => { T.adresse = u; } },
    document: { hidden: false, addEventListener() {}, body: { classList: { contains: () => false } } },
    addEventListener() {}, UI: { toast() {} },
    fetch: async () => (T.refus ? { ok: false, status: T.code || 429, json: async () => T.refus() } : { ok: true, json: async () => (T.reponse ? T.reponse() : { models: [{ name: 'models/gemini-9.0-flash-lite', supportedGenerationMethods: ['generateContent'] }], data: [{ id: 'llama-3-70b:free' }] }) }),
  };
  g.window = g;
  g.Route = { rafraichit() {} };
  g.Pages = { demandeCle: () => { if (g.IA.aDecider()) T.demandes++; } };
  /* Le client à part du mot de passe oublié : tout appel à setSession est noté */
  T.ouvertures = [];
  g.supabase = { createClient: (u, c, o) => {
    const principal = o.auth.persistSession, x = S.client(auth);
    x.auth.setSession = async (j) => { T.ouvertures.push(principal ? 'principal' : 'à part'); const s = { user: { id: 'autre', email: 'autre@example.org' } }; if (principal) auth.session = s; return { data: { user: s.user, session: s } }; };
    x.auth.updateUser = async (v) => { T.mdp = v.password; return { data: {} }; };
    if (!principal) x.auth.signOut = async () => ({});
    return x;
  } };
  g.Python = { oublie: () => { T.pythonArrete = (T.pythonArrete || 0) + 1; } };
  vm.createContext(g);
  src.forEach(([f, s]) => vm.runInContext(s, g, { filename: f + '.js' }));
  g.Compte.litRetour();
  await g.Compte.init();
  await pause(20);
  return Object.assign(T, { g, IA: g.IA, C: g.Compte, D: g.Donnees, cles: () => g.IA.lire().map((k) => k.f + ':' + k.cle).join(' ') });
}

let S = serveur(), a = {}, b = {};
const essais = {
  async 'une clé ajoutée arrive sur le deuxième appareil'() {
    const A = await ouvre(S, a); await A.IA.ajoute('AIzaA', 'gemini'); await A.C.synchro();
    const B = await ouvre(S, b); assert.equal(B.cles(), 'gemini:AIzaA'); assert.equal(B.demandes, 0);
  },
  async 'un autre compte ne la voit pas'() { const X = await ouvre(S, b, 'u2'); assert.equal(X.cles(), ''); },
  async 'deux clés, ordre et remplacement suivent'() {
    const B = await ouvre(S, b); await B.IA.ajoute('gsk_B', 'groq'); B.IA.premier('groq'); await B.C.synchro();
    const A = await ouvre(S, a); assert.equal(A.cles(), 'groq:gsk_B gemini:AIzaA');
    await pause(3); await A.IA.ajoute('AIzaNEUVE', 'gemini'); await A.C.synchro(); await B.C.synchro();
    assert.match(B.cles(), /AIzaNEUVE/);
  },
  async 'une clé retirée ne revient pas'() {
    const A = await ouvre(S, a), B = await ouvre(S, b); await pause(3);
    A.IA.retire('groq'); await A.C.synchro(); await B.C.synchro(); await A.C.synchro();
    assert.equal(B.cles(), 'gemini:AIzaNEUVE'); assert.equal(A.cles(), B.cles()); assert.ok(!S.lignes.u1.data.includes('gsk_B'));
  },
  async 'effacer sa progression garde la clé'() {
    const A = await ouvre(S, a); await pause(3); await A.C.razEnLigne(); assert.equal(A.cles(), 'gemini:AIzaNEUVE');
    const B = await ouvre(S, b); assert.equal(B.cles(), 'gemini:AIzaNEUVE');
  },
  async 'se déconnecter enlève la clé de l\'appareil, se reconnecter la rend'() {
    let A = await ouvre(S, a); await A.C.sortir(); assert.ok(!JSON.stringify(a).includes('AIzaNEUVE'));
    A = await ouvre(S, a); assert.equal(A.cles(), 'gemini:AIzaNEUVE');
  },
  async 'réglage coupé : la clé quitte le serveur et l\'autre appareil'() {
    const A = await ouvre(S, a), B = await ouvre(S, b); await pause(3);
    A.IA.suivre(false); await A.C.synchro(); await B.C.synchro();
    assert.equal(A.cles(), 'gemini:AIzaNEUVE'); assert.equal(B.cles(), ''); assert.ok(!S.lignes.u1.data.includes('AIza'));
    await pause(3); A.IA.suivre(true); await A.C.synchro(); await B.C.synchro(); assert.equal(B.cles(), 'gemini:AIzaNEUVE');
  },
  async 'clé d\'avant la 1.1 : rien n\'est envoyé sans accord'() {
    S = serveur(); a = { 'khode:ia:u1': JSON.stringify([{ f: 'gemini', cle: 'AIzaVIEILLE', ids: ['m'], choix: '', t: 5 }]) }; b = {};
    const A = await ouvre(S, a); assert.equal(A.demandes, 1); assert.equal(A.cles(), 'gemini:AIzaVIEILLE'); await A.C.synchro(); assert.ok(!S.lignes.u1.data.includes('VIEILLE'));
    A.IA.suivre(true); await A.C.synchro();
    const B = await ouvre(S, b); assert.equal(B.cles(), 'gemini:AIzaVIEILLE'); assert.ok(!a['khode:ia:u1']);
  },
  async 'les demandes d\'IA de tous les appareils s\'additionnent'() {
    S = serveur(); a = {}; b = {};
    const A = await ouvre(S, a); await A.IA.ajoute('AIzaA', 'gemini'); await A.C.synchro();
    const B = await ouvre(S, b);
    for (const [X, n] of [[A, 3], [B, 2]]) { X.reponse = () => ({ candidates: [{ content: { parts: [{ text: 'oui' }] } }] }); for (let i = 0; i < n; i++) await X.IA.discute('', [{ role: 'moi', texte: '?' }]); }
    await A.C.synchro(); await B.C.synchro(); await A.C.synchro();
    for (const X of [A, B]) { const c = X.IA.credits(); assert.deepEqual([c.faits, c.reste, c.max, c.sur], [5, 495, 500, false]); }
    assert.ok(!JSON.stringify(A.D.d.conso).includes('AIzaA'));
    await A.C.razEnLigne(); assert.equal(A.IA.credits().faits, 5);
  },
  async 'un refus « par jour » donne la vraie limite et arrête les essais'() {
    S = serveur(); const A = await ouvre(S, {}); await A.IA.ajoute('AIzaA', 'gemini');
    let appels = 0;
    A.refus = () => { appels++; return { error: { message: 'Quota exceeded', details: [{ violations: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier', quotaValue: '42' }] }] } }; };
    for (let i = 0; i < 2; i++) await assert.rejects(A.IA.discute('', [{ role: 'moi', texte: '?' }]), /du jour sont finies. Elles reviennent à (\d+ h|minuit)/);
    assert.equal(appels, 1); const c = A.IA.credits(); assert.deepEqual([c.reste, c.max], [0, 42]);
  },
  async 'une IA surchargée un instant répond à la question suivante'() {
    S = serveur(); const A = await ouvre(S, {}); await A.IA.ajoute('AIzaA', 'gemini');
    A.code = 503; A.refus = () => ({ error: { message: 'overloaded' } });
    await assert.rejects(A.IA.discute('', [{ role: 'moi', texte: '?' }]), /débordée/);
    A.refus = null; A.reponse = () => ({ candidates: [{ content: { parts: [{ text: 'oui' }] } }] });
    assert.equal(await A.IA.discute('', [{ role: 'moi', texte: '?' }]), 'oui');
  },
  async 'OpenRouter donne le compte exact'() {
    S = serveur(); const A = await ouvre(S, {}); await A.IA.ajoute('sk-or-X', 'openrouter');
    A.reponse = () => ({ data: { free_model_daily_requests: { limit: 50, remaining: 38, used: 12 } } });
    const c = await A.IA.actualise(); assert.deepEqual([c.reste, c.max, c.sur], [38, 50, true]);
  },
  async 'un lien avec des jetons n\'ouvre jamais de session'() {
    S = serveur();
    for (const type of ['', '&type=signup', '&type=magiclink']) {
      const X = await ouvre(S, {}, null, '#access_token=PIEGE&refresh_token=PIEGE' + type);
      assert.equal(X.C.uid(), null); assert.deepEqual(X.ouvertures, []); assert.match(X.C.E.note.texte, /Connecte-toi/); assert.ok(!/PIEGE/.test(X.adresse));
      const Y = await ouvre(S, {}, 'u1', '#access_token=PIEGE&refresh_token=PIEGE' + type);
      assert.equal(Y.C.uid(), 'u1'); assert.deepEqual(Y.ouvertures, []);
    }
  },
  async 'mot de passe oublié : change le mot de passe sans toucher à la session'() {
    S = serveur();
    for (const u of [null, 'u1']) {
      const X = await ouvre(S, {}, u, '#access_token=A&refresh_token=R&type=recovery');
      assert.deepEqual(X.ouvertures, ['à part']); assert.equal(X.C.uid(), u); assert.equal(X.C.E.recup.email, 'autre@example.org');
      await X.C.E.recup.enregistre('nouveau123'); assert.equal(X.mdp, 'nouveau123'); assert.equal(X.C.uid(), u); assert.equal(X.C.E.recup, null);
    }
    const V = await ouvre(S, {}, null, '#error_description=Email+link+is+invalid+or+has+expired'); assert.match(V.C.E.note.texte, /expiré/); assert.deepEqual(V.ouvertures, []);
  },
  async 'Python est arrêté à la déconnexion'() { S = serveur(); const X = await ouvre(S, {}); await X.C.sortir(); assert.equal(X.pythonArrete, 1); },
  async 'un texte glissé dans un nombre est neutralisé'() {
    S = serveur(); const X = await ouvre(S, {});
    X.D.remplace({ mods: { listes: { niv: '<img>', t: 5 } }, jours: { '2026-12-14': { a: ['<img>', 2, 0, 0] } }, rep: { e: { q: { 0: { v: '<b>texte de l\'élève</b>' } }, t: 1 } }, gen: { g: { t: 1, ex: { niveau: '3', duree: '<img>', titre: 'Titre' } } } });
    assert.equal(X.D.d.mods.listes.niv, 0); assert.deepEqual([...X.D.total()], [0, 2, 0, 0]); assert.equal(X.D.d.gen.g.ex.niveau, 3); assert.equal(X.D.d.gen.g.ex.duree, 0);
    assert.equal(X.D.d.gen.g.ex.titre, 'Titre'); assert.equal(X.D.d.rep.e.q[0].v, '<b>texte de l\'élève</b>');
  },
  async 'serveur pas installé : la clé reste utilisable, même après déconnexion'() {
    S = serveur(); S.installe = false; a = {}; console.warn = () => {};
    let A = await ouvre(S, a); await A.IA.ajoute('AIzaA', 'gemini'); await A.C.sortir();
    A = await ouvre(S, a); assert.equal(A.cles(), 'gemini:AIzaA');
    S.installe = true; await A.C.synchro(); const B = await ouvre(S, {}); assert.equal(B.cles(), 'gemini:AIzaA');
  },
};
for (const [nom, f] of Object.entries(essais)) { await f(); console.log('  ok  ' + nom); }
console.log('Comptes : ' + Object.keys(essais).length + ' vérifications passées');
process.exit(0);
