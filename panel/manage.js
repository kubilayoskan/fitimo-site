// Fitimo admin panel — remote settings and shared products (D-230). Drawing only; every server value via textContent.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const { el, drawer, closeDrawer, ask } = window.FitimoUI;
  const nf = new Intl.NumberFormat('tr-TR');
  const when = (v) => { if (!v) return '–'; const d = new Date(v); return isNaN(d) ? '–' : d.toLocaleString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };

  // What each switch means, in the owner's words. `def` = what the store build does when the panel has no row.
  const SW = {
    packagedProducts: { t: 'Barkod ve paketli ürün arama', d: 'Kapatırsan barkod okutma ve paketli ürün araması uygulamada görünmez.', def: true },
    labelScan: { t: 'Etiketten besin değeri okuma', d: 'Ürün bulunamadığında paketteki tablonun fotoğrafından değerleri doldurur. Telefonda çalışır, masrafı yoktur.', def: true },
    planBeforePaywall: { t: 'Plan, abonelik ekranından önce gösterilsin', d: 'Açıkken kişi sorulardan sonra planını görür, sonra abonelik ekranına gelir. Kapalıyken plan kilitli önizleme olarak görünür.', def: true },
  };
  const LOCKED = {
    photoMealAnalysis: ['Fotoğraftan kalori tahmini', 'Açıp kapatma ve bütçe "Fotoğraf analizi" sayfasından yapılır; tek bir düğme olsun diye burada kilitli.'],
    softPaywallExit: ['Ücretsiz devam seçeneği', 'Abonelik ekranına "ücretsiz devam et" yolunu ekler. Ücretsiz kısmın kapsamı ve metinleri önce telefonda denenmeli; ilk haftadan sonra birlikte açacağız.'],
    fasting: ['Aralıklı oruç', 'Sürümle birlikte yönetilir.'], muscleGainGoal: ['Kas kazanma hedefi', 'Geliştirme aşamasında.'],
    adaptiveCaloriePlan: ['Kendini ayarlayan kalori planı', 'Geliştirme aşamasında.'], mealRecommendations: ['Öğün önerileri', 'Geliştirme aşamasında.'],
    healthKitAdvancedInsights: ['Gelişmiş Sağlık içgörüleri', 'Geliştirme aşamasında.'], remoteFoodSearchV2: ['Yeni besin araması', 'Geliştirme aşamasında.'],
    barcodeCommunitySubmission: ['Topluluk barkod gönderimi', 'Geliştirme aşamasında.'], googleSignIn: ['Google ile giriş', 'Sürümle birlikte yönetilir.'],
  };

  function renderConfig(C, on) {
    const rows = Object.fromEntries((C.rows || []).map((r) => [r.key, r]));
    const host = $('cfSwitches'); host.replaceChildren();
    for (const key of C.writable || Object.keys(SW)) {
      const info = SW[key] || { t: key, d: '', def: false }, row = rows['flag.' + key];
      const value = row && typeof row.value === 'boolean' ? row.value : info.def;
      const line = el('div', 'sw'), txt = el('div', 'txt');
      txt.append(el('b', null, info.t), el('span', null, info.d), el('small', null, row ? 'Panelden ayarlandı · ' + when(row.updated_at) : 'Uygulamanın kendi ayarı (' + (info.def ? 'açık' : 'kapalı') + ')'));
      const tg = el('button', 'toggle'); tg.type = 'button'; tg.setAttribute('role', 'switch'); tg.setAttribute('aria-checked', String(value)); tg.setAttribute('aria-label', info.t);
      tg.onclick = async () => {
        const next = !value;
        if (!(await ask(info.t, (next ? 'Açılsın mı?' : 'Kapatılsın mı?') + '\n\nBütün kullanıcıları etkiler; uygulamayı iki kez açtıklarında geçerli olur.', next ? 'Aç' : 'Kapat', !next))) return;
        tg.disabled = true; on.set('flag.' + key, next);
      };
      line.append(txt, tg); host.append(line);
    }
    const min = rows.min_app_version;
    $('cfMinInfo').textContent = min ? 'Şu an: ' + min.value + ' · ' + when(min.updated_at) : 'Şu an sürüm zorlaması yok; herkes kullandığı sürümle devam ediyor.';
    const lk = $('cfLocked'); lk.replaceChildren();
    for (const key of Object.keys(LOCKED)) {
      const line = el('div', 'sw'), txt = el('div', 'txt'), row = rows['flag.' + key];
      txt.append(el('b', null, LOCKED[key][0]), el('span', null, LOCKED[key][1]));
      line.append(txt, el('span', 'badge', (row && typeof row.value === 'boolean' ? row.value : key === 'photoMealAnalysis') ? 'Açık' : 'Kapalı')); lk.append(line);
    }
    for (const r of C.rows || []) {
      const name = String(r.key).replace(/^flag\./, ''); if (r.key === 'min_app_version' || SW[name] || LOCKED[name]) continue;
      const line = el('div', 'sw'), txt = el('div', 'txt'); txt.append(el('b', null, name), el('span', null, 'Daha önce elle eklenmiş ayar · ' + when(r.updated_at)));
      line.append(txt, el('span', 'badge', r.value === true ? 'Açık' : r.value === false ? 'Kapalı' : String(r.value).slice(0, 20))); lk.append(line);
    }
  }

  // ── Products ──
  const FILTER = { user: 'Kullanıcı ekledi', reported: 'Hatalı bildirilen', all: 'Hepsi' };
  const num = (v, unit) => (v == null ? '–' : nf.format(Number(v)) + (unit || ''));
  function seg(host, opts, cur, onPick) { host.replaceChildren(...Object.entries(opts).map(([k, label]) => { const b = el('button', null, label); b.type = 'button'; b.setAttribute('aria-pressed', String(k === cur)); b.onclick = () => onPick(k); return b; })); }
  function kpi(host, label, value, note) { const c = el('div', 'card kpi'); c.append(el('div', 'v', value), el('div', 'l', label)); if (note) c.append(el('div', 'n', note)); host.append(c); }

  function renderProducts(P, on, state) {
    const k = $('prKpis'); k.replaceChildren();
    kpi(k, 'Listelenen ürün', nf.format(P.total || 0), FILTER[state.filter] + (state.q ? ' · "' + state.q + '"' : ''));
    kpi(k, 'Hatalı diye bildirilen', nf.format(P.reported || 0), P.reported ? 'kontrol bekliyor' : 'bekleyen yok');
    kpi(k, 'Bulunamayan barkod', nf.format(P.missTotal || 0), 'kullanıcıların okuttuğu');
    const pill = $('prOpen'); pill.hidden = !P.reported; pill.textContent = nf.format(P.reported || 0);
    seg($('prFilter'), FILTER, state.filter, on.filter);
    const t = $('prList'); t.replaceChildren();
    const heads = [['Ürün'], ['Barkod'], ['kcal', 1], ['Protein', 1], ['Karb.', 1], ['Yağ', 1], ['Bildirim', 1], ['Eklendi']];
    const hr = el('tr'); for (const h of heads) hr.append(el('th', h[1] ? 'r' : null, h[0])); t.append(hr);
    for (const p of P.items || []) {
      const tr = el('tr', 'pick'); tr.tabIndex = 0;
      const name = el('td'); name.append(document.createTextNode(String(p.name).slice(0, 120)), el('span', 'two', [p.brand, p.source === 'usda' ? 'USDA' : 'kullanıcı', p.locale].filter(Boolean).join(' · ')));
      const rep = el('td', 'r'); rep.append(p.reports > 0 ? el('span', 'badge bad', nf.format(p.reports)) : document.createTextNode('–'));
      tr.append(name, el('td', null, p.gtin), el('td', 'r', num(p.kcal_100g)), el('td', 'r', num(p.protein_100g, ' g')), el('td', 'r', num(p.carbs_100g, ' g')), el('td', 'r', num(p.fat_100g, ' g')), rep, el('td', null, when(p.created_at)));
      const open = () => editor(p, on); tr.onclick = open; tr.onkeydown = (e) => { if (e.key === 'Enter') open(); };
      t.append(tr);
    }
    if (!(P.items || []).length) { const tr = el('tr'); const td = el('td', 'empty', state.filter === 'reported' ? 'Hatalı diye bildirilen ürün yok.' : 'Bu süzgece uyan ürün yok.'); td.colSpan = heads.length; tr.append(td); t.append(tr); }
    const to = (P.offset || 0) + (P.items || []).length;
    $('prInfo').textContent = P.total ? ((P.offset || 0) + 1) + '–' + to + ' / ' + nf.format(P.total) : '';
    $('prPrev').disabled = !P.offset; $('prNext').disabled = to >= (P.total || 0);
    $('prPrev').onclick = () => on.page(Math.max(0, P.offset - 25)); $('prNext').onclick = () => on.page(P.offset + 25);

    const m = $('prMiss'); m.replaceChildren();
    const mh = el('tr'); for (const h of ['Barkod', 'Son okutulma', '']) mh.append(el('th', null, h)); m.append(mh);
    for (const x of P.misses || []) {
      const tr = el('tr'), act = el('td', 'r'), b = el('button', 'ghost', 'Ürünü gir'); b.type = 'button'; b.onclick = () => editor({ gtin: x.gtin, fresh: true }, on); act.append(b);
      tr.append(el('td', null, x.gtin), el('td', null, when(x.checked_at)), act); m.append(tr);
    }
    if (!(P.misses || []).length) { const tr = el('tr'); const td = el('td', 'empty', 'Bulunamayan barkod yok.'); td.colSpan = 3; tr.append(td); m.append(tr); }
  }

  /** Side sheet: check or correct one product (values per 100 g, as printed on the pack). */
  function editor(p, on) {
    const body = drawer(p.fresh ? 'Yeni ürün · ' + p.gtin : p.name);
    const form = el('form', 'form'); form.autocomplete = 'off';
    const inputs = {};
    const add = (key, label, value, opts) => {
      const w = el('label', 'field' + (opts && opts.wide ? ' wide' : '')); const i = document.createElement('input');
      i.type = opts && opts.text ? 'text' : 'number'; if (!(opts && opts.text)) { i.step = '0.1'; i.min = '0'; i.max = String(opts && opts.max ? opts.max : 100); i.inputMode = 'decimal'; } else i.maxLength = opts.len;
      i.value = value == null ? '' : String(value); if (opts && opts.req) i.required = true;
      w.append(el('span', null, label), i); if (opts && opts.hint) w.append(el('small', null, opts.hint)); form.append(w); inputs[key] = i;
    };
    add('name', 'Ürün adı', p.name, { text: 1, len: 120, wide: 1, req: 1 });
    add('brand', 'Marka', p.brand, { text: 1, len: 80, wide: 1 });
    add('kcal', 'Kalori (100 g)', p.kcal_100g, { max: 950, req: 1 }); add('protein', 'Protein (g)', p.protein_100g, { req: 1 });
    add('carbs', 'Karbonhidrat (g)', p.carbs_100g, { req: 1 }); add('fat', 'Yağ (g)', p.fat_100g, { req: 1 });
    add('fiber', 'Lif (g)', p.fiber_100g, {}); add('serving', 'Porsiyon (g)', p.serving_g, { max: 1999, hint: 'isteğe bağlı' });
    const box = el('div', 'box'); box.append(el('div', 'sub', 'Barkod ' + p.gtin + (p.fresh ? '' : ' · ' + (p.source === 'usda' ? 'USDA kaydı' : 'kullanıcı ekledi') + (p.reports > 0 ? ' · ' + nf.format(p.reports) + ' kez hatalı bildirildi' : ''))), form);
    const acts = el('div', 'acts'); const save = el('button', 'send', p.fresh ? 'Ekle' : 'Kaydet'); save.type = 'submit'; acts.append(save);
    if (!p.fresh && p.reports > 0) { const ok = el('button', 'ghost', 'Değerler doğru, bildirimi kapat'); ok.type = 'button'; ok.onclick = () => { closeDrawer(); on.ok(p.gtin); }; acts.append(ok); }
    if (!p.fresh) { const rm = el('button', 'ghost danger', 'Ürünü kaldır'); rm.type = 'button'; rm.onclick = async () => { if (await ask('Ürünü kaldır', p.name + '\n\nBu ürün herkes için silinir. Geri alınamaz.', 'Kaldır', true)) { closeDrawer(); on.remove(p.gtin); } }; acts.append(rm); }
    form.append(acts); form.lastChild.classList.add('wide');
    form.onsubmit = (ev) => {
      ev.preventDefault(); const v = (k) => (inputs[k].value.trim() === '' ? null : Number(inputs[k].value.replace(',', '.')));
      const macros = (v('protein') || 0) + (v('carbs') || 0) + (v('fat') || 0);
      if (macros > 100.5) { window.FitimoUI.toast('Protein + karbonhidrat + yağ 100 gramı geçemez.', true); return; }
      save.disabled = true; closeDrawer();
      on.save({ gtin: p.gtin, name: inputs.name.value.trim(), brand: inputs.brand.value.trim(), kcal: v('kcal'), protein: v('protein'), carbs: v('carbs'), fat: v('fat'), fiber: v('fiber'), serving: v('serving') });
    };
    body.append(box, el('div', 'note', 'Değerler paketteki tablodaki gibi, 100 gram içindir. Kaydettiğin ürün herkese açılır ve varsa hata bildirimleri sıfırlanır.'));
  }

  function clear() { for (const id of ['cfSwitches', 'cfLocked', 'prKpis', 'prList', 'prMiss', 'prFilter']) $(id).replaceChildren(); $('prQ').value = ''; $('prOpen').hidden = true; }
  window.FitimoManage = { renderConfig, renderProducts, clear };
})();
