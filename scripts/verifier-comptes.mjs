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
async function ouvre(S, stock, uid = 'u1') {
  const memoire = {
    getItem: (k) => (k in stock ? stock[k] : null), setItem: (k, v) => { stock[k] = String(v); }, removeItem: (k) => { delete stock[k]; },
  };
  const auth = { session: { user: { id: uid, email: 'test@example.org' } } };
  const g = {
    console, setTimeout, clearTimeout, setInterval: () => 0, clearInterval, URLSearchParams, AbortController, Promise,
    localStorage: memoire, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    location: { hostname: 'slipers.github.io', origin: 'https://slipers.github.io', pathname: '/khode/', hash: '', search: '' },
    document: { hidden: false, addEventListener() {}, body: { classList: { contains: () => false } } },
    addEventListener() {}, UI: { toast() {} },
    fetch: async () => ({ ok: true, json: async () => ({ models: [{ name: 'models/gemini-9.0-flash-lite', supportedGenerationMethods: ['generateContent'] }], data: [{ id: 'llama-3-70b' }] }) }),
  };
  g.window = g;
  const T = { demandes: 0 };
  g.Route = { rafraichit() {} };
  g.Pages = { demandeCle: () => { if (g.IA.aDecider()) T.demandes++; } };
  g.supabase = { createClient: () => S.client(auth) };
  vm.createContext(g);
  src.forEach(([f, s]) => vm.runInContext(s, g, { filename: f + '.js' }));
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
