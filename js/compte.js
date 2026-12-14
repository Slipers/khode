/* Comptes : ce sont ceux de LaTeX Home Edition (même projet Supabase, même
   adresse, même mot de passe). Sur slipers.github.io, la session est partagée :
   déjà connecté à LaTeX Home Edition = déjà connecté ici.
   La progression est rangée à part, dans khode_data (supabase/khode.sql). */
(function () {
  const URL_SB = 'https://temejdqaocdqqoodqjyk.supabase.co';
  const CLE = 'sb_publishable_MCpfjyXJgTyh64p80I5hiA_xAq30XtY';
  const PROD = 'https://slipers.github.io/khode/';
  const LHE = 'https://slipers.github.io/latex-home-edition/compte/';
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const ici = () => (LOCAL ? PROD : location.origin + location.pathname);

  let sb = null, retour = null;
  const E = { session: null, profil: null, pret: false, statut: 'arret', erreur: '', vu: 0, essai: false, note: null, recup: null };
  const ecoute = new Set();
  const dire = () => ecoute.forEach((f) => { try { f(E); } catch (e) { console.warn(e); } });

  const user = () => (E.essai ? { id: 'essai', email: 'essai@localhost' } : E.session && E.session.user);
  const uid = () => (user() && user().id) || null;
  const email = () => (user() && (user().email || '').toLowerCase()) || '';
  const pseudo = () => (E.profil && E.profil.pseudo) || (user() && user().user_metadata && user().user_metadata.pseudo) || email().split('@')[0];

  function client() {
    if (sb) return sb;
    if (!window.supabase || !window.supabase.createClient) throw new Error('Le module de connexion n\'a pas pu être chargé.');
    sb = window.supabase.createClient(URL_SB, CLE, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'lhe-compte' } });
    sb.auth.onAuthStateChange((ev, s) => setTimeout(() => change(ev, s), 0));
    return sb;
  }

  function fr(err) {
    const m = String((err && (err.message || err.error_description || err.msg)) || err || '');
    if (/KHODE_SIZE/.test(m)) return 'Ta sauvegarde est trop volumineuse.';
    if (/KHODE_AUTH|JWT|expired|refresh_token|Auth session missing/i.test(m)) return 'Ta session a expiré : reconnecte-toi.';
    if (/schema cache|Could not find the function|PGRST202|khode_load|khode_save/i.test(m)) return 'La sauvegarde en ligne n\'est pas encore installée sur le serveur (script supabase/khode.sql). Ta progression est gardée sur cet appareil.';
    if (/Invalid login credentials/i.test(m)) return 'Adresse e-mail ou mot de passe incorrect.';
    if (/Email not confirmed/i.test(m)) return 'Adresse pas encore confirmée : clique sur le lien reçu par e-mail (pense aux indésirables).';
    if (/User already registered/i.test(m)) return 'Un compte existe déjà avec cette adresse : connecte-toi.';
    if (/Password should be|weak_password|at least/i.test(m)) return 'Mot de passe trop faible : au moins 8 caractères, avec des lettres et des chiffres.';
    if (/rate limit|too many|over_email_send_rate_limit|security purposes/i.test(m)) return 'Trop de tentatives : patiente une minute avant de réessayer.';
    if (/Unable to validate email|invalid format|Email address .* is invalid/i.test(m)) return 'Cette adresse e-mail n\'est pas valide.';
    if (/Failed to fetch|NetworkError|network|Load failed|fetch/i.test(m)) return 'Impossible de joindre le serveur : vérifie ta connexion internet.';
    return m || 'Erreur inattendue.';
  }
  const reseau = (e) => /Failed to fetch|NetworkError|network|Load failed/i.test(String((e && e.message) || e));
  const doit = async (p) => { const r = await p; if (r.error) throw new Error(r.error.message || String(r.error)); return r.data; };

  /* Retour depuis un lien reçu par e-mail : les jetons sont dans l'adresse.
     N'importe qui peut fabriquer une telle adresse avec SES jetons : elle n'ouvre
     donc jamais de session ici. On se connecte toujours avec son mot de passe. */
  function litRetour() {
    const h = location.hash || '';
    if (!/access_token=|error_description=|error_code=/.test(h)) return;
    const p = new URLSearchParams(h.replace(/^#\/?/, ''));
    retour = { a: p.get('access_token'), r: p.get('refresh_token'), type: p.get('type'), erreur: p.get('error_description') };
    history.replaceState(null, '', location.pathname + location.search + '#/connexion');
  }
  async function traiteRetour() {
    if (!retour) return;
    const dit = (texte, faux) => { E.note = { texte, faux: !!faux }; };
    if (retour.erreur || !retour.a) return dit(/expired|invalid/i.test(retour.erreur || '') ? 'Ce lien a expiré ou a déjà servi.' : 'Ce lien n\'a pas marché. Redemandes-en un.', true);
    if (retour.type !== 'recovery') return dit('Adresse confirmée. Connecte-toi pour commencer.');
    /* Mot de passe oublié : un client à part, qui n'enregistre rien et ne touche
       pas à la session en cours. L'adresse affichée vient du serveur. */
    try {
      const c = window.supabase.createClient(URL_SB, CLE, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'khode-recup' } });
      const { user: u } = await doit(c.auth.setSession({ access_token: retour.a, refresh_token: retour.r || '' }));
      E.recup = {
        email: u.email,
        enregistre: async (p) => { await doit(c.auth.updateUser({ password: p })); E.recup = null; try { await c.auth.signOut({ scope: 'local' }); } catch (e) { /* déjà fermée */ } },
      };
    } catch (e) { dit(reseau(e) ? fr(e) : 'Ce lien a expiré ou a déjà servi.', true); }
  }

  async function init() {
    Donnees.surSauve(() => { modifs++; if (uid()) prevoit(4000); });
    /* Développement : #essai sur localhost ouvre un compte fictif, sans serveur */
    if (LOCAL && (location.hash === '#essai' || sessionStorage.getItem('khode:essai'))) {
      sessionStorage.setItem('khode:essai', '1');
      if (location.hash === '#essai') history.replaceState(null, '', location.pathname + '#/');
      E.essai = true; E.pret = true; E.profil = { pseudo: 'Essai' };
      Donnees.ouvre('essai');
      return dire();
    }
    try {
      const { data } = await client().auth.getSession();
      E.session = data.session || null;
    } catch (e) { console.warn('Compte', e); }
    try { await traiteRetour(); } catch (e) { console.warn('Compte', e); }
    retour = null;
    if (uid()) Donnees.ouvre(uid());
    E.pret = true;
    dire();
    if (uid()) apres();
    addEventListener('online', () => synchro());
    addEventListener('focus', () => { if (Date.now() - dernier > 20000) prevoit(500); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && modifs !== envoye) synchro(); });
    setInterval(() => { if (!document.hidden) synchro(); }, 120000);
  }

  /* Un programme lancé sous un compte ne doit pas survivre au suivant */
  const arretePython = () => { if (window.Python) window.Python.oublie(); };

  function change(ev, s) {
    if (E.essai) return;
    const avant = uid();
    E.session = s || null;
    if (uid() === avant) return;
    arretePython();
    if (!uid()) { E.profil = null; E.statut = 'arret'; Donnees.ferme(); } else Donnees.ouvre(uid());
    if (E.pret) { dire(); if (uid()) apres(); }
  }
  async function apres() {
    client().from('profiles').select('pseudo').eq('id', uid()).maybeSingle().then(({ data }) => { if (data) { E.profil = data; dire(); } }, () => {});
    await synchro();
  }

  /* ---------- Synchronisation ---------- */
  let modifs = 0, envoye = 0, enCours = null, encore = false, minuteur = null, dernier = 0;
  const prevoit = (ms) => { clearTimeout(minuteur); minuteur = setTimeout(synchro, ms); };
  const canon = (x) => JSON.stringify(x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((o, c) => { o[c] = v[c]; return o; }, {}) : v));

  function synchro() {
    if (!uid() || E.essai) return Promise.resolve();
    if (enCours) { encore = true; return enCours; }
    enCours = tourne().finally(() => { enCours = null; if (encore) { encore = false; prevoit(1000); } });
    return enCours;
  }
  async function tourne() {
    const id = uid();
    E.statut = 'envoi'; dire();
    try {
      for (let essai = 0; essai < 4; essai++) {
        const rows = await doit(client().rpc('khode_load'));
        const row = Array.isArray(rows) ? rows[0] : rows;
        if (uid() !== id) return;
        const loin = row ? JSON.parse(row.data) : null;
        const avant = modifs;
        Donnees.elague();
        const tout = Donnees.fusion(Donnees.d, loin);
        if (!loin || canon(tout) !== canon(loin)) {
          try { await doit(client().rpc('khode_save', { p_data: JSON.stringify(tout), p_rev: row ? row.rev : 0 })); } catch (e) { if (/KHODE_CONFLICT|duplicate key/.test(e.message)) continue; throw e; }
        }
        if (uid() !== id) return;
        if (canon(tout) !== canon(Donnees.d)) {
          Donnees.remplace(modifs === avant ? tout : Donnees.fusion(Donnees.d, tout));
          if (!document.body.classList.contains('en-seance')) window.Route.rafraichit();
        }
        if (modifs === avant) envoye = avant; else encore = true;
        dernier = E.vu = Date.now();
        E.statut = 'ok'; E.erreur = '';
        dire();
        if (window.Pages && Pages.demandeCle) Pages.demandeCle();
        return;
      }
      throw new Error('Trop de modifications en même temps.');
    } catch (e) {
      console.warn('Synchronisation', e);
      E.erreur = fr(e);
      E.statut = reseau(e) ? 'horsligne' : /installée/.test(E.erreur) ? 'serveur' : 'erreur';
      dire();
    }
  }

  window.Compte = {
    E, init, litRetour, uid, email, pseudo, fr, synchro, LHE,
    surChange: (f) => ecoute.add(f),
    connexion: (m, p) => { arretePython(); return doit(client().auth.signInWithPassword({ email: m.trim().toLowerCase(), password: p })); },
    inscription: async (m, p, n) => {
      arretePython();
      const r = await client().auth.signUp({ email: m.trim().toLowerCase(), password: p, options: { data: { pseudo: (n || '').trim() }, emailRedirectTo: ici() } });
      if (r.error) throw new Error(r.error.message);
      return { aConfirmer: !r.data.session, deja: !!(r.data.user && Array.isArray(r.data.user.identities) && !r.data.user.identities.length) };
    },
    renvoie: (m) => doit(client().auth.resend({ type: 'signup', email: m.trim().toLowerCase(), options: { emailRedirectTo: ici() } })),
    oubli: (m) => doit(client().auth.resetPasswordForEmail(m.trim().toLowerCase(), { redirectTo: ici() })),
    razEnLigne: async () => { Donnees.efface(); if (!E.essai) await synchro(); },
    sortir: async () => {
      if (E.essai) { sessionStorage.removeItem('khode:essai'); location.reload(); return; }
      if (modifs !== envoye || E.statut !== 'ok') await synchro();
      if (E.statut === 'ok' && modifs === envoye) Donnees.oublieIA();
      Donnees.ecrit();
      arretePython();
      try { await client().auth.signOut({ scope: 'local' }); } catch (e) { /* session déjà fermée */ }
      E.session = null; E.profil = null; Donnees.ferme(); dire();
    },
  };
})();
