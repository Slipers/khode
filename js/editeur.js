/* Éditeur de code de Khôde : numéros de ligne, coloration, indentation.
   Volontairement AUCUNE autocomplétion, aucune parenthèse fermée toute seule :
   on écrit comme le jour du concours. */
(function () {
  const UNITE = '    ';

  function cree(o) {
    o = o || {};
    const reg = () => (window.Donnees ? Donnees.reglages() : {});
    const el = document.createElement('div');
    el.className = 'editeur' + (o.langue === 'sql' ? ' e-sql' : '');
    el.innerHTML = '<div class="e-num" aria-hidden="true"></div><div class="e-corps"><i class="e-stabilo" hidden></i><pre class="e-fond" aria-hidden="true"></pre>' +
      '<textarea class="e-texte" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" aria-autocomplete="none" ' +
      'data-gramm="false" data-gramm_editor="false" data-enable-grammarly="false" data-lt-active="false" data-ms-editor="false" wrap="off"></textarea></div>';
    const ta = el.querySelector('textarea'), fond = el.querySelector('.e-fond'), num = el.querySelector('.e-num'), corps = el.querySelector('.e-corps'), stab = el.querySelector('.e-stabilo');
    ta.setAttribute('aria-label', o.label || 'Ton code');
    if (o.lecture) ta.readOnly = true;
    let ligneErreur = null, sortTab = false;

    function peint() {
      const v = ta.value, n = v.split('\n').length;
      fond.innerHTML = (reg().coloration === false ? MD.esc(v) : MD.colore(v, o.langue)) + '\n';
      const k = Math.max(n, o.min || 1);
      let h = '';
      for (let i = 1; i <= k; i++) h += '<span' + (i === ligneErreur ? ' class="e-err"' : '') + '>' + (i <= n ? i : '') + '</span>';
      num.innerHTML = h;
      ta.style.height = 'auto';
      const hauteur = Math.max(ta.scrollHeight, k * 24 + 24);
      ta.style.height = hauteur + 'px';
      fond.style.minHeight = hauteur + 'px';
      ta.style.width = '100%';
      const w = Math.max(fond.scrollWidth, el.querySelector('.e-corps').clientWidth);
      ta.style.width = w + 'px';
    }
    /* Largeur d'un caractère et marges, pour poser quelque chose sur le code */
    let car = 0;
    function geo() {
      if (!car) { const s = document.createElement('span'); s.textContent = '0'.repeat(50); s.style.cssText = 'position:absolute;visibility:hidden;white-space:pre'; corps.append(s); car = s.getBoundingClientRect().width / 50; s.remove(); }
      return { car, haut: 13.5, gauche: num.offsetWidth + 15.5, defile: corps.scrollLeft };
    }
    /* Surligneur de Tôpe : il suit sa ligne, et s'efface dès qu'on la modifie */
    let st = null, vu = '';
    function surligne() {
      stab.hidden = !st;
      if (!st) return;
      const g = geo();
      stab.style.cssText = 'top:' + (12 + (st.n - 1) * 24) + 'px;left:' + (14 + st.a * g.car - 2) + 'px;width:' + (Math.max(1, st.b - st.a) * g.car + 4) + 'px';
    }
    function suit() {
      const v = ta.value, a = vu, m = Math.min(a.length, v.length);
      vu = v;
      if (!st) return;
      let p = 0, s = 0;
      while (p < m && a[p] === v[p]) p++;
      while (s < m - p && a[a.length - 1 - s] === v[v.length - 1 - s]) s++;
      const L = a.split('\n'), deb = L.slice(0, st.n - 1).reduce((n, l) => n + l.length + 1, 0), fin = deb + L[st.n - 1].length;
      const otes = a.slice(p, a.length - s), mis = v.slice(p, v.length - s), bout = a.length - s;
      if (bout < deb || (bout === deb && (mis.endsWith('\n') || (!mis && otes.endsWith('\n') && p && a[p - 1] === '\n')))) st.n += mis.split('\n').length - otes.split('\n').length;
      else if (!(p > fin || (p === fin && (mis || otes).startsWith('\n') && mis))) st = null;
      surligne();
    }
    /* Remplacer en gardant l'historique Ctrl+Z du navigateur */
    function remplace(a, b, t) {
      ta.focus();
      ta.setSelectionRange(a, b);
      if (!(t === '' ? document.execCommand('delete') : document.execCommand('insertText', false, t))) ta.setRangeText(t, a, b, 'end');
    }

    ta.addEventListener('input', () => { ligneErreur = null; suit(); peint(); if (o.change) o.change(ta.value); });
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { sortTab = true; return; }
      const a = ta.selectionStart, b = ta.selectionEnd, v = ta.value;
      const deb = v.lastIndexOf('\n', a - 1) + 1;
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); if (o.valide) o.valide(); return; }
      if (e.key === 'Enter' && e.shiftKey && o.lance) { e.preventDefault(); o.lance(); return; }
      if (ta.readOnly) return;
      if (e.key === 'Tab') {
        if (sortTab) { sortTab = false; return; }
        e.preventDefault();
        if (a !== b && v.slice(a, b).includes('\n') || e.shiftKey) {
          const fin = v.indexOf('\n', b > a && v[b - 1] === '\n' ? b - 1 : b), f = fin < 0 ? v.length : fin;
          const bloc = v.slice(deb, f), neuf = bloc.split('\n').map((l) => (e.shiftKey ? l.replace(/^( {1,4}|\t)/, '') : l ? UNITE + l : l)).join('\n');
          if (neuf !== bloc) { remplace(deb, f, neuf); ta.setSelectionRange(a === b ? Math.max(deb, a - (bloc.length - neuf.length)) : deb, a === b ? Math.max(deb, a - (bloc.length - neuf.length)) : deb + neuf.length); }
        } else remplace(a, b, ' '.repeat(4 - ((a - deb) % 4)));
        return;
      }
      sortTab = false;
      if (e.key === 'Enter' && reg().indentation !== false && o.langue !== 'sql') {
        e.preventDefault();
        const av = v.slice(deb, a), ind = /^ */.exec(av)[0];
        const nu = av.replace(/#.*$/, '').trimEnd();
        const plus = nu.endsWith(':') ? UNITE : '';
        const moins = /^\s*(return|break|continue|pass)\b/.test(nu) && ind.length >= 4 ? ind.slice(4) : ind;
        remplace(a, b, '\n' + (plus ? ind + plus : moins));
        return;
      }
      if (e.key === 'Backspace' && a === b && a > deb && /^ +$/.test(v.slice(deb, a))) {
        e.preventDefault();
        remplace(a - (((a - deb - 1) % 4) + 1), a, '');
      }
    });
    ta.addEventListener('scroll', () => { fond.scrollLeft = ta.scrollLeft; });
    ta.value = o.valeur || '';
    requestAnimationFrame(peint);
    if (window.ResizeObserver) { let w = 0; new ResizeObserver((r) => { const n = r[0].contentRect.width; if (Math.abs(n - w) > 1) { w = n; car = 0; peint(); surligne(); } }).observe(el); }

    return {
      el, ta,
      valeur: () => ta.value,
      pose: (v) => { ta.value = v; ligneErreur = null; st = null; surligne(); peint(); },
      erreur: (n) => { ligneErreur = n || null; peint(); },
      lecture: (b) => { ta.readOnly = b; el.classList.toggle('e-fige', b); },
      focus: () => ta.focus(),
      repeint: peint,
      geo,
      marque: (n, a, b) => { if (n !== undefined) { st = n ? { n, a, b } : null; vu = ta.value; surligne(); } return st; },
      /* Agrandir l'éditeur pour que ce qui est posé dessus tienne (0 : taille normale) */
      place: (h) => { el.style.minHeight = h ? h + 'px' : ''; },
    };
  }
  window.Editeur = { cree };
})();
