// Fitimo admin panel — sign-in and data loading (D-197: passphrase + authenticator app, no e-mail).
// The page holds no secret. The session token is kept in this browser's localStorage (D-235, owner's choice): a reload
// or a closed tab keeps you signed in on this device until "Çıkış" or 30 days without use. The page runs no foreign script.
(function () {
  'use strict';
  // Never run inside another site's frame (clickjacking).
  if (window.top !== window.self) { document.documentElement.replaceChildren(); return; }

  const CFG = window.FITIMO_ADMIN || {};
  const API = CFG.url + '/functions/v1/admin-api';
  const KEY = 'fitimo.admin.session';
  const keep = (v) => { try { if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch { /* private mode: memory only */ } };
  const kept = () => { try { const v = localStorage.getItem(KEY) || ''; return /^[A-Za-z0-9_-]{20,100}$/.test(v) ? v : ''; } catch { return ''; } };
  const $ = (id) => document.getElementById(id);
  let session = '', setupToken = '', days = 30, fbTimer = 0, usersLoaded = false, uQuery = '', uOffset = 0, cfLoaded = false, prLoaded = false, anLoaded = false;
  const pr = { q: '', filter: 'user', offset: 0 };
  const toast = (t, bad) => window.FitimoUI.toast(t, bad);

  // Pages live in memory only (no address-bar routing: a reload signs you out anyway, and the fragment is reserved
  // for the one-time set-up link).
  const PAGES = { home: 'Ana sayfa', users: 'Kullanıcılar', revenue: 'Gelir ve abonelik', funnels: 'Huniler ve kullanım', feedback: 'İstek ve öneriler', settings: 'Uzaktan ayarlar', announce: 'Duyurular', products: 'Ürünler ve barkodlar', vision: 'Fotoğraf analizi', health: 'Sağlık durumu', log: 'Kayıt defteri' };
  const NO_PERIOD = { users: 1, feedback: 1, log: 1, settings: 1, products: 1, announce: 1 };
  function goTo(page) {
    if (!PAGES[page]) page = 'home';
    for (const sec of document.querySelectorAll('section[data-page]')) sec.hidden = sec.dataset.page !== page;
    for (const b of document.querySelectorAll('#nav button[data-go]')) { if (b.dataset.go === page) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }
    $('pageTitle').textContent = PAGES[page]; $('win').hidden = !!NO_PERIOD[page]; $('gen').hidden = !!NO_PERIOD[page]; $('nav').classList.remove('open');
    if (page === 'users' && session && !usersLoaded) loadUsers();
    if (page === 'settings' && session && !cfLoaded) loadConfig();
    if (page === 'products' && session && !prLoaded) loadProducts();
    if (page === 'announce' && session && !anLoaded) loadAnnounce();
    window.FitimoUI.closeDrawer();
    window.scrollTo(0, 0);
  }

  const msg = (t) => { $('msg').textContent = t || ''; };
  const show = (form) => {
    for (const f of ['fLogin', 'fSetup']) { $(f).hidden = f !== form; $(f).reset(); }
    $('login').hidden = false; $('panel').hidden = true;
    const first = $(form).querySelector('input'); if (first) first.focus();
  };

  async function api(body) {
    const headers = { 'Content-Type': 'application/json' };
    if (session) headers.Authorization = 'Bearer ' + session;
    const r = await fetch(API, { method: 'POST', headers, body: JSON.stringify(body), cache: 'no-store', credentials: 'omit' });
    let data = null; try { data = await r.json(); } catch { /* not json */ }
    return { status: r.status, data: data || {} };
  }

  function signOut(text) {
    if (session) api({ action: 'logout' }).catch(() => {});
    session = ''; keep(''); clearInterval(fbTimer);
    for (const id of ['alerts', 'vMonth', 'vSettings', 'vKpis', 'vCards', 'vTop', 'fbList', 'kpis', 'revenue', 'ret', 'funnels', 'money', 'usage', 'crash', 'issues', 'services', 'servicesCards', 'accounts', 'accountsCards', 'events', 'dims', 'checks', 'audit']) $(id).replaceChildren();
    window.FitimoUsers.clear(); window.FitimoManage.clear(); window.FitimoAnnounce.clear(); anLoaded = false; window.FitimoPanel.reset(); usersLoaded = cfLoaded = prLoaded = false; pr.q = ''; pr.filter = 'user'; pr.offset = 0; goTo('home');
    show('fLogin'); msg(text);
  }
  function touch() { /* no idle sign-out since D-235 */ }

  async function load() {
    touch();
    const r = await api({ action: 'overview', days });
    if (r.status === 200) { if ($('panel').hidden) goTo('home'); $('login').hidden = true; $('panel').hidden = false; msg(''); window.FitimoPanel.render(r.data, (d) => { days = d; load(); }); loadVision(); startFeedback(); return; }
    if (r.status === 429) { $('gen').textContent = 'Çok sık yenilendi; birkaç dakika sonra yeniden dene.'; return; }
    if (r.status === 503) { $('gen').textContent = 'Veri şu an alınamadı; biraz sonra yeniden dene.'; if ($('panel').hidden) { show('fLogin'); msg('Veri şu an alınamadı. Sayfayı biraz sonra yenile.'); } return; }
    signOut('Oturum sona erdi. Yeniden gir.');
  }

  // Photo analysis spend (D-224): loaded with the panel; the settings form saves and reloads.
  const vActions = { save: (patch) => api({ action: 'vision-settings', ...patch }).then((r) => { toast(r.status === 200 ? 'Kaydedildi.' : 'Kaydedilemedi.', r.status !== 200); return loadVision(); }) };
  async function loadVision() {
    if (!session) return;
    try { const r = await api({ action: 'vision', days }); $('vOff').hidden = r.status === 200; if (r.status === 200) window.FitimoPanel.renderVision(r.data, vActions); } catch { /* next reload */ }
  }

  // Requests and suggestions (D-207): loaded with the panel, then every 30 seconds while the tab is in front.
  const fbActions = {
    reply: (id, reply) => api({ action: 'feedback-reply', id, reply }).then(() => loadFeedback(true), () => loadFeedback(true)),
    done: (id, done) => api({ action: 'feedback-done', id, done }).then(() => loadFeedback(true), () => loadFeedback(true)),
  };
  async function loadFeedback(force) {
    if (!session) return;
    try {
      const r = await api({ action: 'feedback' });
      if (r.status === 200) window.FitimoPanel.renderFeedback(r.data, fbActions, force);
      else if (r.status === 401) signOut('Oturum sona erdi. Yeniden gir.');
    } catch { /* offline: the next round tries again */ }
  }
  function startFeedback() {
    clearInterval(fbTimer); loadFeedback(true);
    fbTimer = setInterval(() => { if (!document.hidden) loadFeedback(false); }, 30000);
  }

  const LOCKED = 'Çok fazla yanlış deneme. 15 dakika sonra yeniden dene.';
  const submit = (id, fn) => $(id).addEventListener('submit', async (ev) => {
    ev.preventDefault(); const form = ev.currentTarget;
    for (const b of form.querySelectorAll('button')) b.disabled = true; msg('');
    try { await fn(); } catch { msg('Bağlantı kurulamadı. Yeniden dene.'); }
    for (const b of form.querySelectorAll('button')) b.disabled = false;
  });

  submit('fLogin', async () => {
    const r = await api({ action: 'login', passphrase: $('pass').value, code: $('code').value.trim() });
    $('pass').value = ''; $('code').value = '';
    if (r.status === 200 && r.data.session) { session = r.data.session; keep(session); return load(); }
    msg(r.status === 429 ? LOCKED : r.status === 401 ? 'Parola ya da kod yanlış.' : 'Giriş şu an yapılamıyor. Biraz sonra yeniden dene.');
    $('pass').focus();
  });

  submit('fSetup', async () => {
    const p1 = $('newPass').value, p2 = $('newPass2').value;
    if (p1 !== p2) return msg('İki parola aynı değil.');
    if (p1.length < 10) return msg('Parola en az 10 karakter olmalı.');
    const r = await api({ action: 'setup-finish', setupToken, passphrase: p1, code: $('setupCode').value.trim() });
    if (r.status === 200 && r.data.session) {
      session = r.data.session; keep(session); setupToken = ''; $('qr').removeAttribute('src'); $('secret').textContent = ''; $('fSetup').reset();
      return load();
    }
    $('setupCode').value = '';
    msg(r.status === 429 ? LOCKED : r.data.error === 'code-wrong' ? 'Kod yanlış. Uygulamadaki güncel kodu yaz.' : r.data.error === 'setup-invalid' ? 'Kurulum bağlantısının süresi dolmuş. Yenisi gerekiyor.' : 'Kurulum tamamlanamadı. Yeniden dene.');
  });

  async function startSetup() {
    show('fSetup'); $('loginHint').textContent = '';
    const r = await api({ action: 'setup-start', setupToken });
    if (r.status !== 200 || !r.data.secret) { setupToken = ''; show('fLogin'); return msg(r.status === 429 ? LOCKED : 'Kurulum bağlantısı geçersiz ya da süresi dolmuş. Yenisi gerekiyor.'); }
    $('qr').src = 'data:image/svg+xml;utf-8,' + encodeURIComponent(String(r.data.qr));
    $('secret').textContent = String(r.data.secret).replace(/(.{4})/g, '$1 ').trim();
  }

  // Accounts (D-229). One request per page or search; opening a card is the only audited read.
  const uActions = {
    open: (id) => openUser(id),
    page: (offset) => { uOffset = offset; loadUsers(); },
    grant: (id, d, note) => api({ action: 'grant', id, days: d, note }).then((r) => { toast(r.status === 200 ? 'Ücretsiz Pro verildi.' : 'Verilemedi: ' + (window.FitimoUsers.WHY[r.data.error] || 'yeniden dene') + '.', r.status !== 200); return openUser(id).then(loadUsers); }),
    revoke: (id) => api({ action: 'revoke', id }).then((r) => { toast(r.status === 200 ? 'Ücretsiz Pro geri alındı.' : 'Geri alınamadı: ' + (window.FitimoUsers.WHY[r.data.error] || 'yeniden dene') + '.', r.status !== 200); return openUser(id).then(loadUsers); }),
  };
  async function loadUsers() {
    if (!session) return; touch();
    try {
      const r = await api({ action: 'users', q: uQuery, offset: uOffset });
      if (r.status === 200) { usersLoaded = true; window.FitimoUsers.renderList({ ...r.data, q: uQuery }, uActions); }
      else if (r.status === 401) signOut('Oturum sona erdi. Yeniden gir.');
      else $('uInfo').textContent = r.status === 429 ? 'Çok sık yenilendi; birkaç dakika sonra yeniden dene.' : 'Hesaplar şu an alınamadı.';
    } catch { $('uInfo').textContent = 'Bağlantı kurulamadı.'; }
  }
  async function openUser(id) {
    if (!session) return;
    try {
      const r = await api({ action: 'user', id });
      if (r.status === 200) window.FitimoUsers.renderCard(r.data, uActions);
      else if (r.status === 401) signOut('Oturum sona erdi. Yeniden gir.');
      else $('uInfo').textContent = r.status === 404 ? 'Bu hesap artık yok.' : 'Hesap şu an açılamadı.';
    } catch { $('uInfo').textContent = 'Bağlantı kurulamadı.'; }
  }
  // Remote settings and shared products (D-230). Loaded when the page is first opened; every write reloads the page's data.
  const said = (r, okText) => { if (r.status === 401) return signOut('Oturum sona erdi. Yeniden gir.'); toast(r.status === 200 ? okText : r.status === 400 ? 'Değerler kabul edilmedi; alanları kontrol et.' : r.status === 429 ? 'Çok sık işlem yapıldı; birkaç dakika bekle.' : 'Kaydedilemedi. Yeniden dene.', r.status !== 200); };
  const cfActions = { set: (key, value) => api({ action: 'config-set', key, value }).then((r) => { said(r, 'Ayar kaydedildi.'); return loadConfig(); }, () => { toast('Bağlantı kurulamadı.', true); return loadConfig(); }) };
  // D-236: the announcement band. Publishing replaces the live one; the form is emptied only after a success.
  const anDone = (okText) => (r) => { if (r.status === 200) window.FitimoAnnounce.reset(); said(r, okText); return loadAnnounce(); };
  const anFail = () => { toast('Bağlantı kurulamadı.', true); return loadAnnounce(); };
  const anActions = { set: (v) => api({ action: 'announcement-set', ...v }).then(anDone('Duyuru yayında.'), anFail), clear: () => api({ action: 'announcement-clear' }).then(anDone('Duyuru kaldırıldı.'), anFail) };
  async function loadAnnounce() {
    if (!session) return;
    try { const r = await api({ action: 'announcement' }); if (r.status === 200) { anLoaded = true; window.FitimoAnnounce.render(r.data, anActions); } else if (r.status === 401) signOut('Oturum sona erdi. Yeniden gir.'); else toast('Duyurular şu an alınamadı.', true); } catch { toast('Bağlantı kurulamadı.', true); }
  }
  async function loadConfig() {
    if (!session) return; touch();
    try { const r = await api({ action: 'config' }); if (r.status === 200) { cfLoaded = true; window.FitimoManage.renderConfig(r.data, cfActions); } else if (r.status === 401) signOut('Oturum sona erdi. Yeniden gir.'); else toast('Ayarlar şu an alınamadı.', true); } catch { toast('Bağlantı kurulamadı.', true); }
  }
  const prWrite = (body, okText) => api(body).then((r) => { said(r, okText); return loadProducts(); }, () => toast('Bağlantı kurulamadı.', true));
  const prActions = {
    filter: (f) => { pr.filter = f; pr.offset = 0; loadProducts(); }, page: (o) => { pr.offset = o; loadProducts(); },
    save: (p) => prWrite({ action: 'product-save', ...p }, 'Ürün kaydedildi.'), ok: (gtin) => prWrite({ action: 'product-ok', gtin }, 'Bildirim kapatıldı.'), remove: (gtin) => prWrite({ action: 'product-remove', gtin }, 'Ürün kaldırıldı.'),
  };
  async function loadProducts() {
    if (!session) return; touch();
    try { const r = await api({ action: 'products', q: pr.q, filter: pr.filter, offset: pr.offset }); if (r.status === 200) { prLoaded = true; window.FitimoManage.renderProducts(r.data, prActions, pr); } else if (r.status === 401) signOut('Oturum sona erdi. Yeniden gir.'); else toast('Ürünler şu an alınamadı.', true); } catch { toast('Bağlantı kurulamadı.', true); }
  }
  $('prSearch').addEventListener('submit', (ev) => { ev.preventDefault(); pr.q = $('prQ').value.trim(); pr.offset = 0; loadProducts(); });

  $('uSearch').addEventListener('submit', (ev) => { ev.preventDefault(); uQuery = $('uQ').value.trim(); uOffset = 0; loadUsers(); });
  for (const b of document.querySelectorAll('#nav button[data-go]')) b.addEventListener('click', () => goTo(b.dataset.go));
  $('menu').addEventListener('click', () => $('nav').classList.toggle('open'));
  window.FitimoPanel.onGo(goTo);

  $('logout').addEventListener('click', () => signOut(''));
  $('reload').addEventListener('click', () => { load(); if (usersLoaded) loadUsers(); if (cfLoaded) loadConfig(); if (prLoaded) loadProducts(); if (anLoaded) loadAnnounce(); });

  if (CFG.sample) $('sample').hidden = false;
  if (!CFG.url) { $('login').hidden = false; msg('Panel yapılandırılmamış.'); return; }
  // A one-time set-up link carries its token in the fragment (never sent to the site's server). Take it into memory
  // and wipe it from the address bar and history at once.
  function fromAddress() {
    const m = /^#setup=([A-Za-z0-9_-]{20,100})$/.exec(location.hash);
    if (location.hash) history.replaceState(null, '', location.pathname);
    if (!m) return false;
    if (session) signOut('');
    setupToken = m[1];
    startSetup().catch(() => { show('fLogin'); msg('Bağlantı kurulamadı. Yeniden dene.'); });
    return true;
  }
  window.addEventListener('hashchange', fromAddress);
  if (!fromAddress()) {
    session = kept();
    // A kept session is tried at once; the sign-in form shows only if the server no longer knows it.
    if (session) load().catch(() => { show('fLogin'); msg('Bağlantı kurulamadı. Sayfayı yenile.'); }); else show('fLogin');
  }
})();
