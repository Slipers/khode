/* Petits outils d'interface : icônes, messages, fenêtres. */
(function () {
  const I = {
    coche: '<path d="M4 12.5l5 5L20 6.5"/>', croix: '<path d="M6 6l12 12M18 6L6 18"/>',
    fleche: '<path d="M5 12h14M13 6l6 6-6 6"/>', retour: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    lance: '<path d="M7 5l12 7-12 7z"/>', stop: '<path d="M7 7h10v10H7z"/>',
    ampoule: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.800c.7.6 1.1 1.300 1.100 2.200h5c0-.9.400-1.600 1.100-2.200A6 6 0 0 0 12 3z"/>',
    oeil: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>',
    bulle: '<path d="M4 5h16v11H9l-5 4z"/>', cle: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l3 3"/>',
    reglage: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    flamme: '<path d="M12 3c.5 4 5 5.500 5 10.500a5 5 0 0 1-10 0c0-2 1-3 1.800-4 .4 1.300 1 2 1.900 2.300C10.200 9 10.500 6 12 3z"/>',
    horloge: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',
    livre: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
    eclair: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>', crayon: '<path d="M4 20l1-5L16 4l4 4L9 19z"/>', monte: '<path d="M4 19h5v-5h5V9h6"/>', telecharge: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', copie: '<path d="M6 3h9l4 4v14H6z"/><path d="M9.500 3v18M12.500 11h4M12.500 15h4"/>',
    compte: '<circle cx="12" cy="8.500" r="3.500"/><path d="M5 20c.8-4 3.500-5.500 7-5.500s6.200 1.500 7 5.500"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', recommence: '<path d="M5 12a7 7 0 1 0 2.200-5.100M5 4v4h4"/>',
  };
  const ico = (n) => '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + (I[n] || '') + '</svg>';
  const esc = MD.esc;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const elt = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };

  function toast(t, genre) {
    const e = elt('<div class="toast ' + (genre || '') + '">' + esc(t) + '</div>');
    $('#toasts').append(e);
    setTimeout(() => { e.classList.add('part'); setTimeout(() => e.remove(), 300); }, 4500);
  }

  function fenetre(o) {
    const d = elt('<dialog class="fenetre"><div class="f-cadre"><header><h2>' + esc(o.titre) + '</h2><button type="button" class="b-ico" data-fermer aria-label="Fermer">' + ico('croix') + '</button></header>' +
      '<div class="f-corps">' + (o.html || '') + '</div><footer></footer></div></dialog>');
    const pied = $('footer', d), api = { el: d, corps: $('.f-corps', d), ferme: () => d.close() };
    (o.boutons || []).forEach((b) => {
      const e = elt('<button type="button" class="b ' + (b.genre || '') + '">' + esc(b.nom) + '</button>');
      e.onclick = async () => { if (!b.fait || (await b.fait(api)) !== false) d.close(); };
      pied.append(e);
    });
    if (!(o.boutons || []).length) pied.remove();
    $('[data-fermer]', d).onclick = () => d.close();
    d.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); const p = $('.b.plein', d); if (p) p.click(); } });
    d.addEventListener('close', () => { d.remove(); if (o.fin) o.fin(); });
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    document.body.append(d);
    d.showModal();
    return api;
  }
  const confirme = (titre, html, oui) => new Promise((ok) => {
    let r = false;
    fenetre({ titre, html, boutons: [{ nom: 'Annuler' }, { nom: oui, genre: 'plein', fait: () => { r = true; } }], fin: () => ok(r) });
  });

  const duree = (s) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
  const nombre = (x) => (Math.round(x * 10) / 10).toString().replace('.', ',');
  const s = (n) => (n > 1 ? 's' : '');
  const attend = (t) => '<span class="attend"><i></i><i></i><i></i></span> ' + esc(t);

  window.UI = { ico, esc, $, $$, elt, toast, fenetre, confirme, duree, nombre, s, attend };
})();
