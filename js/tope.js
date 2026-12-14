/* Tôpe, la taupe de Khôde (les « taupins » sont les élèves de maths sup/spé).
   Son chapeau est l'accent circonflexe du logo. Ce fichier est chargé en
   premier : il dessine aussi l'écran d'ouverture. Ses infos sont dans
   content/tope.txt. */
(function () {
  const trait = (d, w, c) => '<path d="' + d + '" fill="none" stroke="' + (c || 'var(--t-trait)') + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const patte = (cote, x, y, r) => '<g class="t-patte ' + cote + '"><g transform="translate(' + x + ' ' + y + ') rotate(' + r + ')">' +
    trait('M-9-5L-13-13M-2-8L-3-17M6-7L8-15', 7.5, 'var(--t-rose)') + '<ellipse rx="14" ry="11.500" fill="var(--t-rose)"/>' + trait('M-13-14L-13.500-16M-3-18L-3-20.500M8.500-16L9-18', 3.6, 'var(--t-ongle)') + '</g></g>';
  const pupille = (x) => '<circle cx="' + x + '" cy="61" r="5.400" fill="#15193b"/><circle cx="' + (x + 1.9) + '" cy="58.900" r="1.800" fill="#fff"/>';

  /* Humeurs : repos, salut, content, fete, triste, pense, dort, creuse, surpris, marche.
     Avec la classe « debout », on voit ses pieds. */
  const svg = (humeur, classe) => '<svg class="tope ' + (classe || '') + '" data-h="' + (humeur || 'repos') + '" viewBox="0 0 120 124" aria-hidden="true" focusable="false">' +
    '<g class="t-fete"><path d="M14 30v10M9 35h10M104 22v10M99 27h10" stroke="var(--t-jaune)" stroke-width="4" stroke-linecap="round"/><circle cx="22" cy="12" r="3.500" fill="var(--marge)"/><circle cx="98" cy="46" r="3" fill="var(--bleu)"/><circle cx="90" cy="8" r="3" fill="var(--vert)"/></g>' +
    '<g class="t-tout"><g class="t-corps"><path d="M15 126C10 74 24 35 60 35s50 39 45 91z" fill="var(--t-poil)"/><path d="M34 126c-2-22 9-31 26-31s28 9 26 31z" fill="var(--t-ventre)"/></g>' +
    '<g class="t-tete"><ellipse cx="60" cy="84" rx="22" ry="15.500" fill="var(--t-ventre)"/>' + trait('M36 82L22 79M36 88L23 91M84 82L98 79M84 88L97 91', 1.8) +
    '<g class="t-bouche"><g class="b-sourit">' + trait('M50 88Q60 97 70 88', 2.8) + '<path d="M56.500 92.200h7v4.300a1.800 1.800 0 0 1-1.800 1.800h-3.400a1.800 1.800 0 0 1-1.800-1.800z" fill="#fff"/></g>' +
    '<g class="b-ouvre"><path d="M49 86.500h22c0 8-4.500 12.500-11 12.500s-11-4.500-11-12.500z" fill="#5c1f3a"/><path d="M56 86.500h8v4a1.800 1.800 0 0 1-1.800 1.800h-4.400a1.800 1.800 0 0 1-1.800-1.800z" fill="#fff"/></g>' +
    '<g class="b-triste">' + trait('M52 94Q60 88 68 94', 2.8) + '</g><ellipse class="b-o" cx="60" cy="92" rx="3.800" ry="4.600" fill="#5c1f3a"/></g>' +
    '<g class="t-nez"><ellipse cx="60" cy="76" rx="9.500" ry="7" fill="var(--t-rose)"/><ellipse cx="57" cy="73.500" rx="3" ry="1.700" fill="#fff" opacity=".75"/></g>' +
    '<g class="t-verres" fill="var(--t-verre)" stroke="var(--t-trait)" stroke-width="3.400"><circle cx="43" cy="59" r="14.500"/><circle cx="77" cy="59" r="14.500"/><path d="M57 57.500q3-2.500 6 0M28.500 56L20 53M91.500 56L100 53" fill="none" stroke-linecap="round"/></g>' +
    '<g class="y-ouverts"><g class="t-clin">' + pupille(45) + pupille(75) + '</g></g>' +
    '<g class="y-rit">' + trait('M36 62Q43 53 50 62M70 62Q77 53 84 62', 3.600, '#15193b') + '</g><g class="y-dort">' + trait('M37 60Q43 65 49 60M71 60Q77 65 83 60', 3.200, '#15193b') + '</g>' +
    '<g class="t-sourcils">' + trait('M34 43L50 39M86 43L70 39', 3.400) + '</g></g>' +
    '<g class="t-chapeau"><path d="M38 33L60 12L82 33" fill="none" stroke="var(--t-rouge)" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></g>' +
    '<g class="t-pieds"><ellipse class="t-pied g" cx="43" cy="119" rx="14" ry="6" fill="var(--t-rose)"/><ellipse class="t-pied d" cx="77" cy="119" rx="14" ry="6" fill="var(--t-rose)"/></g>' +
    patte('g', 19, 110, -24) + patte('d', 101, 110, 24) + '</g>' +
    '<g class="t-z" fill="var(--encre3)" font-family="Atkinson, sans-serif" font-weight="800"><text x="92" y="34" font-size="17">z</text><text x="104" y="18" font-size="13">z</text></g></svg>';

  /* Écran d'ouverture : la galerie avance avec le vrai chargement, la note monte */
  const DIT = ['Tôpe sort de sa galerie…', 'Il range les indices à partir de 0…', 'Il compte les parenthèses…', 'Il taille ses crayons…', 'Il remet son accent droit…', 'Il relit l\'énoncé, lui aussi…', 'Il réveille Python…'];
  window.Charge = (function () {
    const z = document.getElementById('charge');
    if (!z) return { total() {}, pas() {}, fini: () => Promise.resolve() };
    const calme = matchMedia('(prefers-reduced-motion: reduce)').matches, t0 = performance.now(), MIN = calme ? 0 : 1300;
    let total = 1, fait = 0, p = 0, clos = false, dit = 0, sorti;
    const sortie = new Promise((r) => { sorti = r; });
    z.innerHTML = '<div class="ch"><div class="ch-t"><span class="logo" aria-hidden="true">Kh<span class="chapeau">o</span>de</span><div class="ds-note" aria-hidden="true"><span class="manus rouge">0</span><small>/20</small></div></div>' +
      '<div class="ch-terre" aria-hidden="true"><i class="ch-trou"></i><span class="ch-tope">' + svg('creuse') + '<b></b><b></b><b></b><b></b></span></div><p class="ch-dit">' + DIT[0] + '</p></div>';
    const note = z.querySelector('.ds-note .manus'), texte = z.querySelector('.ch-dit'), cadre = z.querySelector('.ch');
    const pose = () => { cadre.style.setProperty('--p', p.toFixed(4)); note.textContent = Math.round(p * 20); };
    const part = () => { if (!z.isConnected || z.classList.contains('parti')) return; p = 1; pose(); z.classList.add('parti'); sorti(); setTimeout(() => z.remove(), calme ? 0 : 620); };
    let dernier = t0;
    (function tourne(t) {
      if (!z.isConnected || z.classList.contains('parti')) return;
      const dt = Math.min(60, (t || t0) - dernier); dernier = t || t0;
      /* Jamais plus vite que le minimum, jamais plus loin que ce qui est chargé */
      const cible = Math.min(clos ? 1 : 0.92, fait / total, MIN ? (performance.now() - t0) / MIN : 1);
      p += (cible - p) * Math.min(1, dt / 110);
      if (clos && p > 0.985) { p = 1; pose(); z.querySelector('.tope').dataset.h = 'fete'; texte.textContent = '20/20, entre !'; setTimeout(part, calme ? 0 : 420); return; }
      pose();
      const k = Math.floor((performance.now() - t0) / 1100) % DIT.length;
      if (k !== dit) { dit = k; texte.textContent = DIT[k]; }
      requestAnimationFrame(tourne);
    })(t0);
    return {
      total: (n) => { total = n; },
      pas: () => { fait++; },
      fini: (vite) => { clos = true; fait = total; if (vite) part(); else setTimeout(part, MIN + 1500); return sortie; },
    };
  })();

  /* ---------- Ce qu'il raconte ---------- */
  let infos = {};
  /* content/tope.txt : « %% module », puis une info par ligne « - … » */
  function lit(t) {
    const o = {};
    let k = null;
    t.split(/\r?\n/).forEach((l) => {
      const m = /^%% (\w+)/.exec(l);
      if (m) { k = m[1]; o[k] = []; } else if (k && /^- /.test(l)) o[k].push(l.slice(2).trim());
    });
    return o;
  }
  const memoire = () => { try { return JSON.parse(localStorage.getItem('khode:tope')) || {}; } catch (e) { return {}; } };
  /* L'info suivante d'un module : toutes passent avant qu'une revienne */
  function info(mod) {
    const k = infos[mod] && infos[mod].length ? mod : 'general', l = infos[k] || [];
    if (!l.length) return '';
    const m = memoire(), n = m[k] === undefined ? Math.floor(Math.random() * l.length) : (m[k] + 1) % l.length;
    m[k] = n;
    try { localStorage.setItem('khode:tope', JSON.stringify(m)); } catch (e) { /* tant pis */ }
    return l[n];
  }
  const hasard = (l) => l[Math.floor(Math.random() * l.length)];
  const MOTS = {
    parfait: ['Propre. Rien à redire.', 'Tope là !', 'Un sans-faute, comme en galerie.', 'Je n\'aurais pas fait mieux, et j\'ai des lunettes.'],
    bien: ['Presque tout y est. Regarde ce qui a coincé, puis on avance.', 'Solide. Le prochain sera un peu plus dur.', 'Bien creusé.'],
    moyen: ['Tu tiens le bon bout. Relis le corrigé, ligne par ligne.', 'La moitié du tunnel est faite. On finit l\'autre ?', 'Refais-le demain sans regarder : c\'est là que ça rentre.'],
    faux: ['Ça arrive à toutes les taupes. Relis le corrigé et recopie-le de tête.', 'Pas grave : une erreur comprise ne revient presque jamais.', 'On reprend plus doucement. Je reste là.'],
  };
  const mot = (score) => hasard(MOTS[score >= 0.95 ? 'parfait' : score >= 0.8 ? 'bien' : score >= 0.5 ? 'moyen' : 'faux']);
  const humeur = (score) => (score >= 0.95 ? 'fete' : score >= 0.8 ? 'content' : score >= 0.5 ? 'pense' : 'triste');

  const parle = () => window.Donnees && Donnees.reglages().tope !== false;
  /* Tôpe et sa bulle, dans la page. o.mod : cliquer sur lui donne une autre info */
  function carte(html, h, o) {
    o = o || {};
    const bouge = o.mod !== undefined;
    return '<aside class="tope-dit ' + (o.classe || '') + '"' + (bouge ? ' data-mod="' + o.mod + '"' : '') + '><button type="button" class="tope-tap"' + (bouge ? ' aria-label="Tôpe : une autre info"' : ' tabindex="-1" aria-hidden="true"') + '>' + svg(h) + '</button>' +
      '<div class="dit"' + (bouge ? ' aria-live="polite"' : '') + '>' + (o.titre ? '<p class="dit-t">' + o.titre + '</p>' : '') + '<div class="dit-c">' + html + '</div>' + (bouge ? '<button type="button" class="lien dit-a">Une autre</button>' : '') + '</div></aside>';
  }
  const carteInfo = (mod, o) => { const t = info(mod); return t ? carte('<p>' + MD.ligne(t) + '</p>', (o && o.h) || 'repos', Object.assign({ titre: 'Le savais-tu ?' }, o, { mod: mod || '' })) : ''; };
  function change(e, h) { if (!e) return; const a = e.dataset.h; e.dataset.h = h; clearTimeout(e.retour); e.retour = setTimeout(() => { if (e.dataset.h === h) e.dataset.h = e.repos || (['content', 'fete', 'salut', 'surpris'].includes(a) ? 'repos' : a); }, 1500); }

  /* Bulle au-dessus du bouton, en bas à gauche. Elle s'efface toute seule. */
  let ouverte = null, minuteur = null;
  function tait() { clearTimeout(minuteur); if (ouverte) { ouverte.remove(); ouverte = null; } const t = document.querySelector('#demander .tope'); if (t) t.dataset.h = 'repos'; }
  function bulle(texte, o) {
    o = o || {};
    const b = document.getElementById('demander');
    if (!b || (!o.force && !parle()) || document.querySelector('.volet:not([hidden]), dialog[open]')) return;
    tait();
    ouverte = document.createElement('div');
    ouverte.className = 'tope-bulle';
    ouverte.setAttribute('role', 'status');
    ouverte.innerHTML = '<p>' + MD.ligne(texte) + '</p><button type="button" class="b-ico" aria-label="Fermer">' + UI.ico('croix') + '</button>';
    ouverte.lastChild.onclick = tait;
    document.body.append(ouverte);
    const t = b.querySelector('.tope');
    if (t) t.dataset.h = o.h || 'salut';
    if (window.Son) Son.joue('tope');
    minuteur = setTimeout(tait, o.duree || Math.max(7000, texte.length * 75));
  }
  addEventListener('click', (e) => {
    const c = e.target.closest && e.target.closest('.tope-tap, .dit-a');
    if (!c) return;
    const d = c.closest('.tope-dit');
    if (window.Son) Son.joue('tope');
    change(d.querySelector('.tope'), 'content');
    if (d.dataset.mod !== undefined) { const z = d.querySelector('.dit-c'); z.innerHTML = '<p>' + MD.ligne(info(d.dataset.mod)) + '</p>'; z.classList.remove('neuf'); void z.offsetWidth; z.classList.add('neuf'); }
  });

  window.Tope = { svg, lit, info, carte, carteInfo, bulle, tait, mot, humeur, change, parle, hasard, pose: (t) => { infos = lit(t); }, liste: (k) => infos[k] || [] };
})();
