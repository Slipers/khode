/* Tôpe vient aider dans l'éditeur : il sort de terre, se promène sur les lignes
   pendant que l'IA lit le code, creuse à l'endroit qui coince et y laisse un
   indice. Le code de l'élève n'est jamais modifié. */
(function () {
  const { elt, $ } = UI;
  const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HAUT = 62, LARGE = 60, LIGNE = 24;
  const borne = (v, a, b) => Math.max(a, Math.min(b, v));
  let scene = null;

  /* o : { ed, cadre, cherche() → { ligne, extrait, texte, humeur, encore }, encore(), fin() } */
  function lance(o) {
    arrete(true);
    const { ed, cadre } = o;
    const z = elt('<div class="balade"><div class="bal-tope" aria-hidden="true"><div class="bal-saut">' + Tope.svg('surpris', 'debout') + '</div><b></b><b></b><b></b><b></b></div><div role="status"></div></div>');
    const t = $('.bal-tope', z), saut = $('.bal-saut', z), svg = $('.tope', z), S = scene = { vif: true };
    let x = 0, y = 0, anim = null, coupe = false, fini = false, note = null, ligne = 0;
    const la = () => S.vif && z.isConnected;
    const dodo = (ms) => new Promise((r) => setTimeout(r, calme() ? 0 : ms));
    const humeur = (h) => { svg.dataset.h = h; };
    const ou = (a, b) => 'translate(' + (a - LARGE / 2) + 'px,' + (b - HAUT) + 'px)';
    const pose = () => { t.style.transform = ou(x, y); };
    const bouge = (e, images, duree, easing) => { const a = e.animate(images, { duration: duree, easing: easing || 'ease-out', fill: 'forwards' }); return { a, attend: Promise.race([a.finished.catch(() => {}), dodo(duree + 80)]) }; };

    /* Repère : l'origine est le coin de l'éditeur, (x, y) le point sous ses pieds */
    const lignes = () => ed.valeur().split('\n');
    const X = (car) => { const g = ed.geo(); return borne(g.gauche + car * g.car - g.defile, g.gauche, cadre.clientWidth - LARGE / 2 - 4); };
    const Y = (i) => ed.geo().haut + i * LIGNE + 3;

    async function va(x1, y1) {
      const dx = x1 - x, dy = y1 - y, d = Math.hypot(dx, dy);
      if (d < 2 || !la()) return;
      if (calme()) { x = x1; y = y1; pose(); return; }
      const marche = Math.abs(dy) < 4, duree = marche ? d / 0.17 : 320 + d * 0.45;
      humeur(marche ? 'marche' : 'surpris');
      svg.dataset.sens = dx < 0 ? 'g' : 'd';
      coupe = false;
      const m = bouge(t, [{ transform: ou(x, y) }, { transform: ou(x1, y1) }], duree, marche ? 'linear' : 'cubic-bezier(.45,0,.55,1)');
      anim = m.a;
      if (!marche) bouge(saut, [{ transform: 'none' }, { transform: 'translateY(-28px)', offset: 0.45, easing: 'ease-in' }, { transform: 'none' }], duree);
      await m.attend;
      if (!coupe) { x = x1; y = y1; pose(); m.a.cancel(); }
      anim = null;
    }
    /* La réponse est là : il s'arrête où il est */
    function halte() {
      fini = true;
      if (!anim || coupe) return;
      const m = new DOMMatrixReadOnly(getComputedStyle(t).transform);
      coupe = true; x = m.e + LARGE / 2; y = m.f + HAUT; pose(); anim.cancel();
    }
    async function sort() {
      t.classList.add('trou');
      if (window.Son) Son.joue('creuse');
      await bouge(saut, [{ transform: 'translateY(105%)' }, { transform: 'translateY(-9%)', offset: 0.72 }, { transform: 'none' }], calme() ? 1 : 460).attend;
      t.classList.remove('trou');
    }
    async function rentre() {
      t.classList.add('trou');
      await bouge(saut, [{ transform: 'none' }, { transform: 'translateY(-12%)', offset: 0.3 }, { transform: 'translateY(105%)' }], calme() ? 1 : 420, 'ease-in').attend;
    }
    async function flane() {
      for (let k = 0; !fini && la(); k++) {
        const l = lignes(), pleines = l.map((_, i) => i).filter((i) => l[i].trim()), i = pleines.length ? pleines[k % pleines.length] : 0;
        const s = l[i] || '', a = X(Math.max(0, s.search(/\S/))), b = X(Math.max(s.length, 8));
        const loin = Math.abs(x - a) > Math.abs(x - b);
        await va(loin ? b : a, Y(i));
        if (fini || !la()) return;
        await va(loin ? a : b, Y(i));
        if (fini || !la()) return;
        humeur('pense');
        for (let n = 0; n < 8 && !fini; n++) await dodo(90);
        if (calme()) { await new Promise((r) => setTimeout(r, 120)); }
      }
    }
    /* L'endroit montré : le morceau cité par l'IA, sinon toute la ligne */
    function cible(r) {
      const l = lignes(), e = String(r.extrait || '').split('\n').map((s) => s.trim()).find(Boolean) || '';
      let i = borne((parseInt(r.ligne, 10) || 1) - 1, 0, l.length - 1);
      if (e && !l[i].includes(e)) { const j = l.findIndex((s) => s.includes(e)); if (j >= 0) i = j; }
      const s = l[i];
      let a = e ? s.indexOf(e) : -1, b = a + e.length;
      if (a < 0) { a = Math.max(0, s.search(/\S/)); b = Math.max(a, s.trimEnd().length); }
      return { i, a, b };
    }
    /* L'indice se met à droite de la ligne s'il y a la place, sinon sous le code.
       Renvoie l'endroit où Tôpe se pose. */
    function place() {
      const g = ed.geo(), l = lignes(), W = cadre.clientWidth, m = ed.marque();
      if (m && m.n !== ligne) { ligne = m.n; $('.bal-l', note).textContent = 'Ligne ' + ligne; }
      const finL = (i, j) => Math.max(0, ...l.slice(Math.max(0, i), j).map((s) => s.trimEnd().length)) * g.car + g.gauche;
      note.style.width = Math.min(330, W - 28) + 'px';
      let h = note.offsetHeight, i = ligne ? Math.min(ligne, l.length) - 1 : 0;
      const libre = W - 14 - 26 - finL(i, i + Math.ceil(h / LIGNE) + 1);
      const cote = ligne && libre >= 236;
      if (cote) { note.style.width = Math.min(330, libre) + 'px'; h = note.offsetHeight; }
      note.classList.toggle('cote', !!cote);
      const large = note.offsetWidth, fin = finL(i, i + Math.ceil(h / LIGNE) + 1) + 26;
      const gauche = cote ? fin + Math.min(44, (W - 14 - large - fin) * 0.5) : Math.max(14, Math.min(g.gauche, W - 14 - large));
      const haut = cote ? g.haut + i * LIGNE - 8 : g.haut + l.length * LIGNE + (finL(l.length - 2, l.length) > gauche + large - LARGE - 20 ? 60 : 12);
      note.style.transform = 'translate(' + gauche + 'px,' + haut + 'px)';
      ed.place(haut + h + 14);
      return [gauche + large - LARGE / 2 - 8, haut + 3];
    }
    const suit = () => { if (note && la()) { [x, y] = place(); pose(); } };

    async function montre(r) {
      if (r.ligne) {
        const c = cible(r);
        ligne = c.i + 1;
        await va(X((c.a + c.b) / 2), Y(c.i));
        if (!la()) return;
        humeur('creuse'); t.classList.add('creuse');
        if (window.Son) Son.joue('creuse');
        await dodo(680);
        if (!la()) return;
        t.classList.remove('creuse');
        ed.marque(c.i + 1, c.a, c.b);
      }
      note = elt('<div class="bal-note">' + (ligne ? '<p class="bal-l">Ligne ' + ligne + '</p>' : '') + '<div class="bal-t">' + MD.rendre(String(r.texte)) + '</div><div class="bal-b"><button type="button" class="b petit-b">' + (r.panne ? 'Fermer' : 'Compris') + '</button>' + (r.encore ? '<button type="button" class="lien">Encore une piste</button>' : '') + '</div></div>');
      $('[role=status]', z).append(note);
      $('.b', note).onclick = () => { arrete(); ed.focus(); };
      if (r.encore) $('.lien', note).onclick = () => o.encore();
      const [nx, ny] = place();
      if (!calme()) note.animate([{ opacity: 0, scale: '.86' }, { opacity: 1, scale: '1.02', offset: 0.7 }, { opacity: 1, scale: '1' }], { duration: 300, easing: 'ease-out' });
      if (window.Son) Son.joue('tope');
      ed.ta.addEventListener('input', suit);
      await va(nx, ny);
      if (!la()) return;
      suit();
      humeur(r.humeur || 'salut');
      setTimeout(() => { if (la() && ['salut', 'content', 'fete'].includes(svg.dataset.h)) humeur('repos'); }, 3200);
      const y0 = note.getBoundingClientRect();
      if (y0.bottom > innerHeight - 12 || y0.top < 70) note.scrollIntoView({ block: 'center', behavior: calme() ? 'auto' : 'smooth' });
    }

    const ro = window.ResizeObserver ? new ResizeObserver(() => suit()) : null;
    S.part = async (vite) => {
      S.vif = false;
      ed.ta.removeEventListener('input', suit);
      if (ro) ro.disconnect();
      ed.marque(null); ed.place(0);
      document.body.classList.remove('tope-parti');
      if (note) { if (vite) note.remove(); else { note.style.opacity = 0; setTimeout(() => note.remove(), 180); } }
      if (o.fin) o.fin();
      if (vite || !z.isConnected) { z.remove(); return; }
      humeur('content');
      await rentre();
      z.remove();
    };
    S.fete = () => { if (la()) humeur('fete'); setTimeout(() => { if (scene === S) arrete(); }, 1500); };

    (async () => {
      document.body.classList.add('tope-parti');
      cadre.append(z);
      x = X(2); y = 1; pose();
      const t0 = performance.now();
      let r = null;
      const attente = o.cherche().then((v) => { r = v; }, (e) => { r = { texte: String(e.message || 'Je n\'ai pas réussi à lire ton code.'), humeur: 'triste', panne: true }; })
        /* Même si la réponse est immédiate, on le voit se promener un peu */
        .then(() => dodo(Math.max(0, 1900 - (performance.now() - t0)))).then(halte);
      await sort();
      await flane();
      await attente;
      if (la()) await montre(r);
      if (la() && ro) ro.observe(cadre);
    })().catch((e) => { console.warn('Balade', e); arrete(true); });
  }

  function arrete(vite) { const s = scene; scene = null; if (s) s.part(vite); }
  window.Balade = { lance, arrete, fete: () => { if (scene) scene.fete(); } };
})();
