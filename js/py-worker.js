/* Python (Pyodide) dans un fil séparé : la page reste fluide, et un programme
   bloqué peut être arrêté sans rien perdre. */
const V = '314.0.8';
const BASE = 'https://cdn.jsdelivr.net/pyodide/v' + V + '/full/';

/* Python peut appeler JavaScript (« import js »), et ce fil a la même origine que
   le site. On retire donc, avant tout le reste, ce qui mène à la session du
   compte (canal de Supabase), au cache du site et à un autre fil intact. */
const RETIRES = ['BroadcastChannel', 'caches', 'indexedDB', 'Worker', 'SharedWorker'];
const retire = (cible, noms) => noms.forEach((n) => {
  for (let o = cible; o; o = Object.getPrototypeOf(o)) Reflect.deleteProperty(o, n);
  if (n in cible) throw new Error('Python ne peut pas démarrer sans risque dans ce navigateur (' + n + ').');
});
retire(self, RETIRES);
retire(navigator, ['serviceWorker', 'storage']);

let py = null;
const charges = new Set();

const pret = (async () => {
  const { loadPyodide } = await import(BASE + 'pyodide.mjs');
  py = await loadPyodide({ indexURL: BASE });
  const src = await (await fetch('harness.py')).text();
  py.FS.writeFile('/home/pyodide/khode_banc.py', src);
  py.runPython('import os; os.environ["MPLBACKEND"] = "AGG"\nimport khode_banc');
  postMessage({ type: 'pret' });
})().catch((e) => postMessage({ type: 'panne', message: String((e && e.message) || e) }));

async function paquets(textes, plus) {
  for (const p of plus || []) if (!charges.has(p)) { await py.loadPackage(p, { messageCallback() {} }); charges.add(p); }
  const tout = textes.join('\n');
  if (/^\s*(import|from)\s/m.test(tout)) {
    try { await py.loadPackagesFromImports(tout, { messageCallback() {} }); } catch (e) { /* module inconnu : l'erreur Python le dira */ }
  }
}

onmessage = async (ev) => {
  const { id, nom, args } = ev.data;
  await pret;
  if (!py) return;
  try {
    const textes = [args.code || ''].concat(args.fourni || []);
    await paquets(textes, /\bnp\.|numpy/.test(textes.join() + (args.tests || []).join()) ? ['numpy'] : []);
    postMessage({ type: 'debut', id });
    const f = py.globals.get('khode_banc') || py.pyimport('khode_banc');
    const r = f.appel(nom, JSON.stringify(args));
    postMessage({ type: 'fini', id, r: JSON.parse(r) });
  } catch (e) {
    postMessage({ type: 'fini', id, erreur: String((e && e.message) || e), fatal: !!(e && e.pyodide_fatal_error) || /fatal|call stack|out of bounds|unreachable/i.test(String(e)) });
  }
};
