// Fitimo admin panel — accounts page (D-229). Drawing only: no network, no secrets. Every value from the server is
// written with textContent. The list shows masked addresses; the card shows the full one (the server audits that).
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = String(text).slice(0, 300); return e; };
  const nf = new Intl.NumberFormat('tr-TR');
  const day = (v) => { if (!v) return '–'; const d = new Date(v); return isNaN(d) ? '–' : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }); };
  const when = (v) => { if (!v) return '–'; const d = new Date(v); return isNaN(d) ? '–' : d.toLocaleString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
  const PROVIDER = { apple: 'Apple', google: 'Google', email: 'E-posta kodu' };
  const STATE = {
    trial: ['Denemede', 'warn'], active: ['Abone', 'good'], cancelled: ['İptal etti (süresi sürüyor)', 'warn'], expired: ['Süresi doldu', 'bad'],
    granted: ['Ücretsiz Pro', 'gift'], none: ['Abone değil', ''], unknown: ['Bilinmiyor', ''],
  };
  const WHY = { 'not-connected': 'RevenueCat anahtarı girilmedi', 'key-refused': 'RevenueCat anahtarının yetkisi yetmiyor', unreachable: 'RevenueCat\'e ulaşılamadı', busy: 'RevenueCat şu an yoğun', error: 'RevenueCat hata döndürdü', 'no-entitlement': 'RevenueCat\'te "pro" hakkı bulunamadı' };
  const PLAN = (id) => (/annual|year/i.test(id) ? 'Yıllık' : /month/i.test(id) ? 'Aylık' : /week/i.test(id) ? 'Haftalık' : id || '–');
  const STORE = { app_store: 'App Store', play_store: 'Google Play', promotional: 'Panelden verildi' };
  const DAYS = { 7: '1 hafta', 30: '1 ay', 90: '3 ay', 365: '1 yıl' };

  function badge(access, giftUntil) {
    const a = access || { state: 'unknown' }; const [label, cls] = STATE[a.state] || STATE.unknown;
    const b = el('span', 'badge ' + cls, label);
    if (a.state === 'unknown' && a.reason) b.title = WHY[a.reason] || '';
    if (!giftUntil || a.state === 'granted') return b;
    // A paid plan or trial wins as the state; a running free grant behind it is shown too (D-234).
    const w = el('span', 'badges'); const g = el('span', 'badge gift', '+ Ücretsiz Pro'); g.title = 'Ücretsiz Pro bitişi: ' + day(giftUntil);
    w.append(b, g); return w;
  }

  function renderList(L, on) {
    const t = $('uList'); t.replaceChildren();
    const heads = ['E-posta', 'Durum', 'Bitiş / yenileme', 'Giriş yöntemi', 'Kayıt', 'Son giriş'];
    const hr = el('tr'); for (const h of heads) hr.append(el('th', null, h)); t.append(hr);
    for (const u of L.items || []) {
      const tr = el('tr', 'pick'); tr.tabIndex = 0; tr.setAttribute('role', 'button');
      const cells = [u.email, badge(u.access, u.grant_until), u.access && u.access.until ? day(u.access.until) : u.grant_until ? day(u.grant_until) : '–', PROVIDER[u.provider] || u.provider, day(u.created_at), day(u.last_sign_in_at)];
      for (const c of cells) { const td = el('td'); if (c instanceof Node) td.append(c); else td.textContent = String(c).slice(0, 120); tr.append(td); }
      const open = () => on.open(u.id);
      tr.onclick = open; tr.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } };
      t.append(tr);
    }
    if (!(L.items || []).length) { const tr = el('tr'); const td = el('td', 'empty', L.q ? 'Bu aramaya uyan hesap yok.' : 'Henüz giriş yapmış hesap yok.'); td.colSpan = heads.length; tr.append(td); t.append(tr); }
    const from = L.total ? L.offset + 1 : 0, to = L.offset + (L.items || []).length;
    $('uInfo').textContent = nf.format(L.total || 0) + ' hesap' + (L.total > to || L.offset ? ' · ' + from + '–' + to + ' gösteriliyor' : '') + (L.revenuecat === 'ok' ? '' : ' · abonelik durumu gelmiyor: ' + WHY['not-connected']);
    $('uPrev').disabled = !L.offset; $('uNext').disabled = to >= (L.total || 0);
    $('uPrev').onclick = () => on.page(Math.max(0, L.offset - 25)); $('uNext').onclick = () => on.page(L.offset + 25);
  }

  function renderCard(U, on) {
    const body = window.FitimoUI.drawer(U.email || 'Hesap');
    const box1 = el('div', 'box'), c = el('div', 'box'); body.append(box1, c);
    const a = U.access || { state: 'unknown' };
    const liveGift = (U.grants || []).find((g) => !g.revoked_at && new Date(g.expires_at) > new Date());
    const gifted = a.state === 'granted' || !!liveGift;
    const facts = el('dl', 'facts');
    const fact = (k, v) => { const d = el('div'); const dd = el('dd'); if (v instanceof Node) dd.append(v); else dd.textContent = String(v); d.append(el('dt', null, k), dd); facts.append(d); };
    fact('Durum', badge(a, liveGift && liveGift.expires_at));
    if (a.state === 'unknown') fact('Neden bilinmiyor', WHY[a.reason] || '–');
    if (a.product) fact('Plan', a.store === 'promotional' ? 'Ücretsiz Pro' : PLAN(a.product));
    if (a.until) fact(a.state === 'active' || a.state === 'trial' ? 'Yenileme / deneme sonu' : 'Bitiş', day(a.until));
    if (liveGift && a.state !== 'granted') fact('Ücretsiz Pro bitişi', day(liveGift.expires_at));
    if (a.startedAt) fact('Başlangıç', day(a.startedAt));
    if (a.store) fact('Nereden', STORE[a.store] || a.store);
    if (a.revenueUsd) fact('Toplam ödediği', '$' + nf.format(Math.round(a.revenueUsd * 100) / 100));
    if (a.country) fact('Mağaza ülkesi', a.country);
    fact('Giriş yöntemi', PROVIDER[U.provider] || U.provider || '–');
    fact('Kayıt', when(U.created_at)); fact('Son giriş', when(U.last_sign_in_at));
    const V = U.vision || {};
    fact('Fotoğraf analizi', nf.format(V.total || 0) + ' toplam · son 30 günde ' + nf.format(V.last30 || 0) + (V.lastDay ? ' · son: ' + day(V.lastDay) : ''));
    fact('Hesap kimliği', U.id);
    box1.append(facts);

    c.append(el('h3', null, 'Ücretsiz Pro'));
    const acts = el('div', 'acts');
    const sel = document.createElement('select'); sel.setAttribute('aria-label', 'Süre');
    for (const d of Object.keys(DAYS)) { const o = document.createElement('option'); o.value = d; o.textContent = DAYS[d]; if (d === '30') o.selected = true; sel.append(o); }
    const why = document.createElement('input'); why.type = 'text'; why.maxLength = 200; why.placeholder = 'Not (isteğe bağlı): kim, neden';
    const give = el('button', 'send', gifted ? 'Süreyi yeniden belirle' : 'Ücretsiz Pro ver'); give.type = 'button';
    give.onclick = async () => {
      if (!(await window.FitimoUI.ask(DAYS[sel.value] + ' ücretsiz Pro', U.email + '\n\nKart istenmez, kendiliğinden yenilenmez; süre dolunca biter.', 'Ver'))) return;
      give.disabled = true; on.grant(U.id, Number(sel.value), why.value);
    };
    acts.append(sel, why, give);
    if (gifted) { const back = el('button', 'ghost danger', 'Geri al'); back.type = 'button'; back.onclick = async () => { if (!(await window.FitimoUI.ask('Ücretsiz Pro geri alınsın mı?', U.email + '\n\nErişimi hemen biter.', 'Geri al', true))) return; back.disabled = true; on.revoke(U.id); }; acts.append(back); }
    c.append(acts);
    if (a.state === 'active' || a.state === 'trial') c.append(el('div', 'note', 'Bu kişinin zaten süren bir aboneliği ya da denemesi var. ' + (liveGift ? 'Ücretsiz Pro da tanımlı; ikisi birlikte geçerli, ödemesi durmaz. Ödemeyi yalnızca kişi kendi telefonundan iptal edebilir.' : 'Ücretsiz Pro verirsen ikisi birlikte geçerli olur; ödemesi durmaz.')));
    c.append(el('div', 'note', 'Kişi uygulamayı yeniden açtığında Pro görünür. Hemen görünmezse abonelik ekranındaki "Satın alımları geri yükle" yeterlidir.'));

    const G = U.grants || [];
    if (G.length) {
      const hb = el('div', 'box'); body.append(hb); hb.append(el('h3', null, 'Geçmiş'));
      const t = el('table'); const hr = el('tr'); for (const h of ['Verildi', 'Bitiş', 'Durum', 'Not']) hr.append(el('th', null, h)); t.append(hr);
      for (const g of G) { const tr = el('tr'); for (const v of [when(g.granted_at), day(g.expires_at), g.revoked_at ? 'Geri alındı · ' + day(g.revoked_at) : new Date(g.expires_at) > new Date() ? 'Sürüyor' : 'Bitti', g.note || '–']) tr.append(el('td', null, v)); t.append(tr); }
      hb.append(t);
    }
  }

  function clear() { for (const id of ['uList', 'uInfo']) $(id).replaceChildren(); $('uQ').value = ''; }
  window.FitimoUsers = { renderList, renderCard, clear, WHY };
})();
