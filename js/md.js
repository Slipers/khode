/* Petit moteur Markdown : tout est échappé d'abord (les réponses de l'IA
   passent aussi par ici), puis mis en forme. Formules $…$ avec KaTeX. */
(function () {
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Coloration ---------- */
  const PY = /(#[^\n]*)|((?:\b[fFrRbB]{1,2})?(?:"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?))|\b(\d[\d_]*(?:\.\d*)?(?:[eE][+-]?\d+)?|0[xXbB][\da-fA-F]+)\b|\b(False|None|True|and|as|assert|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield)\b|\b(abs|append|bool|dict|enumerate|float|input|int|len|list|max|min|open|pop|print|range|round|set|sorted|str|sum|tuple|type|zip)\b(?=\s*\()|([A-Za-z_À-ÿ]\w*)/g;
  const SQL = /(--[^\n]*)|('(?:[^'])*'?)|\b(\d+(?:\.\d+)?)\b|\b(select|from|where|join|on|group|by|having|order|asc|desc|limit|offset|as|and|or|not|in|like|between|is|null|distinct|union|intersect|except|left|inner|insert|into|values|create|table|primary|key|foreign|references|integer|text|real)\b|\b(count|sum|avg|min|max|round|length|upper|lower)\b(?=\s*\()|([A-Za-z_À-ÿ]\w*)/gi;
  function colore(code, langue) {
    const re = langue === 'sql' ? SQL : PY, n = ['c', 's', 'n', 'k', 'b', ''];
    let out = '', i = 0, defSuit = false;
    re.lastIndex = 0;
    for (const m of code.matchAll(re)) {
      out += esc(code.slice(i, m.index));
      const g = m.slice(1).findIndex((x) => x !== undefined);
      let cl = n[g];
      if (g === 5 && defSuit) cl = 'f';
      defSuit = g === 3 && /^(def|class)$/.test(m[0]);
      out += cl ? '<i class="h-' + cl + '">' + esc(m[0]) + '</i>' : esc(m[0]);
      i = m.index + m[0].length;
    }
    return out + esc(code.slice(i));
  }

  function tex(src, bloc) {
    try { return window.katex.renderToString(src, { displayMode: bloc, throwOnError: false, strict: false }); } catch (e) { return '<code>' + esc(src) + '</code>'; }
  }

  function ligne(s) {
    const garde = [];
    const met = (h) => { garde.push(h); return '\u0000' + (garde.length - 1) + '\u0000'; };
    s = s.replace(/``(.+?)``|`([^`]+)`/g, (_, a, b) => met('<code>' + esc(a || b) + '</code>'));
    s = s.replace(/\$([^$\n]+)\$/g, (_, t) => met(tex(t, false)));
    // Espaces insécables de la typographie française
    s = esc(s).replace(/« /g, '«\u00a0').replace(/ (?=[»:;!?](\s|$))/g, '\u00a0')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<em>$2</em>')
      .replace(/==(.+?)==/g, '<mark>$1</mark>')
      .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+|#\/[^\s)]*)\)/g, (_, t, u) => '<a href="' + u + '"' + (u[0] === '#' ? '' : ' target="_blank" rel="noopener noreferrer"') + '>' + t + '</a>');
    return s.replace(/\u0000(\d+)\u0000/g, (_, i) => garde[+i]);
  }

  /* Dessin d'un graphe : « A @ x y » place un sommet, « A - B 3 » trace une
     arête, « A > B 3 » un arc (le poids est facultatif). */
  function dessine(src) {
    const P = {}, aretes = [];
    for (const l of src.split('\n')) {
      let m;
      if ((m = /^\s*(\S+) @ (-?[\d.]+) (-?[\d.]+)\s*$/.exec(l))) P[m[1]] = [+m[2] * 84, +m[3] * 76];
      else if ((m = /^\s*(\S+) ([->]) (\S+)(?: (\S+))?\s*$/.exec(l))) aretes.push({ a: m[1], b: m[3], o: m[2] === '>', p: m[4] });
    }
    const pts = Object.values(P);
    if (!pts.length) return '<pre class="brut">' + esc(src) + '</pre>';
    const X = pts.map((p) => p[0]), Y = pts.map((p) => p[1]), b = 30;
    const x0 = Math.min(...X) - b, y0 = Math.min(...Y) - b, w = Math.max(...X) - x0 + b, t = Math.max(...Y) - y0 + b;
    let g = '', dit = [];
    for (const e of aretes) {
      const A = P[e.a], B = P[e.b];
      if (!A || !B) continue;
      const dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
      const courbe = e.o && aretes.some((f) => f.o && f.a === e.b && f.b === e.a) ? 18 : 0;
      const mx = (A[0] + B[0]) / 2 - uy * courbe, my = (A[1] + B[1]) / 2 + ux * courbe;
      const dep = [A[0] + ux * 17, A[1] + uy * 17], arr = [B[0] - ux * (e.o ? 20 : 17), B[1] - uy * (e.o ? 20 : 17)];
      const mil = [mx, my];
      g += '<path d="M' + dep.map((v) => v.toFixed(1)) + ' Q' + (mx - uy * courbe).toFixed(1) + ',' + (my + ux * courbe).toFixed(1) + ' ' + arr.map((v) => v.toFixed(1)) + '"/>';
      if (e.o) {
        const k = Math.atan2(arr[1] - (my + ux * courbe), arr[0] - (mx - uy * courbe));
        const c = (q) => (arr[0] - 9 * Math.cos(k + q)).toFixed(1) + ',' + (arr[1] - 9 * Math.sin(k + q)).toFixed(1);
        g += '<polygon points="' + (arr[0] + 2 * Math.cos(k)).toFixed(1) + ',' + (arr[1] + 2 * Math.sin(k)).toFixed(1) + ' ' + c(0.45) + ' ' + c(-0.45) + '"/>';
      }
      if (e.p) g += '<text class="poids" x="' + (mil[0] - uy * (courbe ? 8 : -11)).toFixed(1) + '" y="' + (mil[1] + ux * (courbe ? 8 : -11) + 4).toFixed(1) + '">' + esc(e.p) + '</text>';
      dit.push(e.a + (e.o ? ' vers ' : ' relié à ') + e.b + (e.p ? ' (' + e.p + ')' : ''));
    }
    for (const n in P) g += '<circle cx="' + P[n][0] + '" cy="' + P[n][1] + '" r="17"/><text x="' + P[n][0] + '" y="' + (P[n][1] + 5) + '">' + esc(n) + '</text>';
    return '<div class="graphe"><svg viewBox="' + [x0, y0, w, t].join(' ') + '" width="' + w + '" height="' + t + '" role="img" aria-label="' + esc('Graphe : ' + dit.join(', ')) + '">' + g + '</svg></div>';
  }

  const BOITES = { piege: 'Piège', retenir: 'À retenir', concours: 'Au concours', plus: 'Pour aller plus loin', exemple: 'Exemple' };

  function rendre(texte) {
    const L = String(texte || '').replace(/\r/g, '').split('\n');
    let h = '', i = 0;
    const par = [];
    const vide = () => { if (par.length) { h += '<p>' + par.map(ligne).join('<br>') + '</p>'; par.length = 0; } };
    while (i < L.length) {
      const l = L[i];
      let m;
      if ((m = /^\s*```\s*(\w*)\s*(\w*)\s*$/.exec(l))) {
        vide();
        const code = [];
        i++;
        while (i < L.length && !/^\s*```\s*$/.test(L[i])) code.push(L[i++]);
        i++;
        const t = code.join('\n');
        if (m[1] === 'graphe') h += dessine(t);
        else if (m[2] === 'run') h += '<div class="essai" data-langue="' + esc(m[1]) + '" data-code="' + esc(t) + '"></div>';
        else if (m[1] === 'python' || m[1] === 'sql' || m[1] === 'py') h += '<pre class="code"><code>' + colore(t, m[1]) + '</code></pre>';
        else h += '<pre class="brut">' + esc(t) + '</pre>';
        continue;
      }
      if ((m = /^:::(\w+)\s*(.*)$/.exec(l))) {
        vide();
        const dans = [];
        i++;
        while (i < L.length && !/^:::\s*$/.test(L[i])) dans.push(L[i++]);
        i++;
        const g = BOITES[m[1]] ? m[1] : 'plus';
        h += '<aside class="boite b-' + g + '"><p class="boite-t">' + (m[2] ? ligne(m[2]) : BOITES[g]) + '</p>' + rendre(dans.join('\n')) + '</aside>';
        continue;
      }
      if ((m = /^\$\$(.*)$/.exec(l))) {
        vide();
        let t = m[1];
        while (!/\$\$\s*$/.test(t) && i + 1 < L.length) t += '\n' + L[++i];
        i++;
        h += '<div class="formule">' + tex(t.replace(/\$\$\s*$/, ''), true) + '</div>';
        continue;
      }
      if ((m = /^(#{2,5}) (.*)$/.exec(l))) { vide(); const n = Math.min(5, m[1].length + 1); h += '<h' + n + '>' + ligne(m[2]) + '</h' + n + '>'; i++; continue; }
      if (/^\|.*\|\s*$/.test(l) && /^\|[\s:|-]+\|\s*$/.test(L[i + 1] || '')) {
        vide();
        const cel = (x) => x.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => ligne(c.trim().replace(/\\\|/g, '|')));
        h += '<div class="table"><table><thead><tr>' + cel(l).map((c) => '<th>' + c + '</th>').join('') + '</tr></thead><tbody>';
        i += 2;
        while (i < L.length && /^\|.*\|\s*$/.test(L[i])) h += '<tr>' + cel(L[i++]).map((c) => '<td>' + c + '</td>').join('') + '</tr>';
        h += '</tbody></table></div>';
        continue;
      }
      if (/^\s*([-*]|\d+[.)]) /.test(l)) {
        vide();
        const num = /^\s*\d/.test(l), tag = num ? 'ol' : 'ul';
        h += '<' + tag + '>';
        while (i < L.length && /^\s*([-*]|\d+[.)]) /.test(L[i])) {
          let t = L[i++].replace(/^\s*([-*]|\d+[.)]) /, '');
          while (i < L.length && /^ {2,}\S/.test(L[i]) && !/^\s*([-*]|\d+[.)]) /.test(L[i])) t += ' ' + L[i++].trim();
          h += '<li>' + ligne(t) + '</li>';
        }
        h += '</' + tag + '>';
        continue;
      }
      if (!l.trim()) { vide(); i++; continue; }
      par.push(l);
      i++;
    }
    vide();
    return h;
  }

  window.MD = { esc, colore, rendre, ligne };
})();
