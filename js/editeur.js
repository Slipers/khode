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
    el.innerHTML = '<div class="e-num" aria-hidden="true"></div><div class="e-corps"><pre class="e-fond" aria-hidden="true"></pre>' +
      '<textarea class="e-texte" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" aria-autocomplete="none" ' +
      'data-gramm="false" data-gramm_editor="false" data-enable-grammarly="false" data-lt-active="false" data-ms-editor="false" wrap="off"></textarea></div>';
    const ta = el.querySelector('textarea'), fond = el.querySelector('.e-fond'), num = el.querySelector('.e-num');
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
    /* Remplacer en gardant l'historique Ctrl+Z du navigateur */
    function remplace(a, b, t) {
      ta.focus();
      ta.setSelectionRange(a, b);
      if (!(t === '' ? document.execCommand('delete') : document.execCommand('insertText', false, t))) ta.setRangeText(t, a, b, 'end');
    }

    ta.addEventListener('input', () => { ligneErreur = null; peint(); if (o.change) o.change(ta.value); });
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
    if (window.ResizeObserver) { let w = 0; new ResizeObserver((r) => { const n = r[0].contentRect.width; if (Math.abs(n - w) > 1) { w = n; peint(); } }).observe(el); }

    return {
      el, ta,
      valeur: () => ta.value,
      pose: (v) => { ta.value = v; ligneErreur = null; peint(); },
      erreur: (n) => { ligneErreur = n || null; peint(); },
      lecture: (b) => { ta.readOnly = b; el.classList.toggle('e-fige', b); },
      focus: () => ta.focus(),
      repeint: peint,
    };
  }
  window.Editeur = { cree };
})();
