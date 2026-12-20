// Fitimo admin panel — drawing only. No network, no secrets. Every value from the server is written with textContent
// (event names and props can be sent by anyone holding the app's public key, so nothing here is ever parsed as HTML).
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = String(text).slice(0, 200); return e; };
  const nf = new Intl.NumberFormat('tr-TR');
  const pct = (a, b) => (b ? '%' + nf.format(Math.round((a / b) * 100)) : '–');
  const mb = (bytes) => (bytes >= 1048576 ? nf.format(Math.round(bytes / 104857.6) / 10) + ' MB' : nf.format(Math.round(bytes / 1024)) + ' kB');
  const when = (iso) => { const d = new Date(iso); return isNaN(d) ? '–' : d.toLocaleString('tr-TR'); };
  const EV = {
    app_opened: 'Uygulama açıldı', onboarding_started: 'Tanışma başladı', onboarding_step_viewed: 'Tanışma adımı görüldü', onboarding_step_answered: 'Tanışma adımı cevaplandı',
    onboarding_abandoned: 'Tanışma yarıda kaldı', onboarding_completed: 'Tanışma tamamlandı', plan_generated: 'Plan oluşturuldu', plan_result_viewed: 'Plan sonucu görüldü',
    consent_changed: 'Onay değişti', checkin_completed: 'Haftalık kontrol yapıldı', apple_health_prompt_viewed: 'Apple Sağlık teklifi görüldü', health_connected: 'Sağlık bağlandı',
    paywall_viewed: 'Abonelik ekranı görüldü', paywall_abandoned: 'Abonelik ekranı seçmeden kapatıldı', paywall_plan_selected: 'Paket seçildi', paywall_free_chosen: 'Ücretsiz devam edildi',
    purchase_started: 'Satın alma başlatıldı', trial_started: 'Deneme başladı', purchase_completed: 'Satın alma tamamlandı', purchase_failed: 'Satın alma başarısız', restore_result: 'Geri yükleme',
    pro_gate_viewed: 'Kilitli özelliğe dokunuldu', meal_gate_shown: 'Reklam sorusu (eski sürüm)', meal_gate_choice: 'Reklam sorusunda seçim (eski sürüm)', ad_result: 'Reklam sonucu (eski sürüm)',
    att_result: 'Takip izni cevabı (eski sürüm)', notif_permission: 'Bildirim izni cevabı', review_requested: 'Puan isteği gösterildi',
    food_logged: 'Öğün kaydedildi', water_logged: 'Su eklendi', weight_logged: 'Kilo girildi', barcode_scan_success: 'Barkod bulundu', barcode_scan_miss: 'Barkod bulunamadı',
    photo_analysis_started: 'Fotoğraf analizi başladı', photo_analysis_completed: 'Fotoğraf analizi bitti', photo_analysis_corrected: 'Fotoğraf sonucu düzeltildi',
    tour_step: 'Tur adımı', tour_skipped: 'Tur atlandı', tour_done: 'Tur bitti',
  };
  const VAL = { true: 'Evet', false: 'Hayır', annual: 'Yıllık', monthly: 'Aylık', weekly: 'Haftalık', free: 'Ücretsiz', earned: 'İzlendi', closed: 'Kapatıldı', unavailable: 'Reklam gelmedi', google: 'Google', apple: 'Apple', email: 'E-posta kodu' };
  // Etiketler (özellik, değer) çiftine göre: aynı kelime farklı özelliklerde farklı anlama gelebilir. Bilinmeyen değer olduğu gibi gösterilir.
  const PLACE = { onboarding: 'Tanışma sonu', lapsed: 'Aboneliği biten', profile: 'Profil', photo: 'Fotoğraftan öğün', photoMeal: 'Fotoğraftan öğün', voice: 'Sesle ekleme', fasting: 'Aralıklı oruç', mealPlan: 'Öğün planı', nutrients: 'Besin ayrıntıları', report: 'Rapor', watchKcal: 'Saatten yakılan kalori', whatCanIEat: 'Ne yiyebilirim', checkinDetail: 'Haftalık kontrol ayrıntısı' };
  // Tanışma adımları: sıra uygulamadaki akışla aynı (mobile/src/features/onboarding/flow.ts); COND = herkese gösterilmeyen adımlar.
  const STEP = { welcome: 'Karşılama', goal: 'Ana hedef', sex: 'Cinsiyet', name: 'İsim', 'mascot.hello': 'Maskot: merhaba', birthDate: 'Doğum tarihi', pregnancy: 'Hamilelik / emzirme', conditions: 'Sağlık durumu', height: 'Boy', activity: 'Aktiflik', exercise: 'Egzersiz günü', weight: 'Kilo', 'edu.sustainable': 'Bilgi: sürdürülebilir kilo', goalWeight: 'Hedef kilo', event: 'Motive eden etkinlik', eventDate: 'Etkinlik tarihi', timeframe: 'Hedefe ulaşma süresi', 'mascot.target': 'Maskot: hedef', pace: 'İlerleme hızı', goalReason: 'Neden istiyor', commitment: 'Söz verme', pastExperience: 'Kilo verme deneyimi', medication: 'Kilo verme ilacı', difficulties: 'Zorluklar', 'mascot.support': 'Maskot: destek', feelings: 'Başlarken hisler', 'mascot.feelings': 'Maskot: hisler', weeklyLogGoal: 'Haftalık kayıt hedefi', diet: 'Beslenme tarzı', eatsPork: 'Domuz eti', allergies: 'Alerji / intolerans', 'mascot.diet': 'Maskot: beslenme', weekendsHarder: 'Hafta sonu zorluğu', flexibleDays: 'Esnek günler', eatingTrigger: 'Aç değilken yeme nedeni', 'mascot.notAlone': 'Maskot: yalnız değilsin', loggingMoment: 'Kayıt zamanı', weighIn: 'Tartı ritmi', workSchedule: 'Çalışma düzeni', 'mascot.thanks': 'Maskot: teşekkür', planLoading: 'Plan hazırlanıyor', safetyGate: 'Güvenlik uyarısı', planResult: 'Plan sonucu', paywall: 'Abonelik ekranı', notify: 'Hatırlatma izni', health: 'Sağlık verisi bağlantısı', whatsNext: 'Bundan sonra', account: 'Hesap' };
  const STEP_ORDER = Object.keys(STEP);
  const COND = { pregnancy: 1, 'edu.sustainable': 1, goalWeight: 1, event: 1, eventDate: 1, timeframe: 1, 'mascot.target': 1, pace: 1, eatsPork: 1, flexibleDays: 1, safetyGate: 1 };
  const LAB = {
    method: { search: 'Arama', recent: 'Son yenenler', barcode: 'Barkod', photo: 'Fotoğraf', recipe: 'Tarif', manual: 'Elle giriş', quick: 'Hızlı kalori', voice: 'Ses', label: 'Etiket okuma' },
    meal: { breakfast: 'Kahvaltı', lunch: 'Öğle', dinner: 'Akşam', snack: 'Ara öğün' },
    placement: PLACE, feature: PLACE, stepId: STEP, lastStepId: STEP,
    step: { welcome: 'Karşılama', day: 'Gün özeti', add: 'Öğün ekleme', meals: 'Öğünler', water: 'Su', recipes: 'Tarifler', progress: 'İlerleme', profile: 'Profil', done: 'Bitiş' },
    reason: { failed: 'Başarısız', unavailable: 'Satın alma kullanılamıyor' },
    source: { manual: 'Elle' },
  };
  const lab = (key, value) => (LAB[key] && LAB[key][value]) || VAL[value] || value;
  const METRICS = { active: 'Aktif kurulum', new: 'Yeni kurulum', events: 'Olay' };
  const RC = { active_trials: 'Süren deneme', active_subscriptions: 'Süren abonelik', mrr: 'Aylık yinelenen gelir', revenue: 'Gelir (son 28 gün)', new_customers: 'Yeni müşteri (son 28 gün)', active_users: 'Aktif kullanıcı (son 28 gün)' };
  const CONNECT = { 'not-connected': 'Bağlı değil: anahtar henüz girilmedi.', 'key-refused': 'Anahtar kabul edilmedi; yenisi gerekiyor.', unreachable: 'Servise şu an ulaşılamadı.', error: 'Servis hata döndürdü.' };
  let metric = 'active';

  function seg(host, opts, cur, on) {
    host.replaceChildren(...Object.entries(opts).map(([k, label]) => { const b = el('button', null, label); b.type = 'button'; b.setAttribute('aria-pressed', String(k === String(cur))); b.onclick = () => on(k); return b; }));
  }
  function kpi(host, label, value, note) { const c = el('div', 'card kpi'); c.append(el('div', 'v', value), el('div', 'l', label)); if (note) c.append(el('div', 'n', note)); host.append(c); }
  function rows(card, items, total, unit, limit) {
    if (!items.length) { card.append(el('div', 'empty', 'Bu dönemde veri yok.')); return; }
    const max = Math.max(...items.map((i) => i.v), 1);
    for (const i of items.slice(0, limit || 14)) {
      const r = el('div', 'row'); const n = el('div', 'name', i.label); n.title = String(i.label).slice(0, 200);
      const b = el('div', 'bar'); const f = el('i'); f.style.width = (i.v / max) * 100 + '%'; b.append(f);
      r.append(n, b, el('div', 'num', (i.text || nf.format(i.v)) + (total ? ' · ' + pct(i.v, total) : '') + (unit ? ' ' + unit : ''))); card.append(r);
    }
  }
  function card(host, title) { const c = el('div', 'card'); c.append(el('h3', null, title)); host.append(c); return c; }
  function table(t, heads, lines, empty) {
    t.replaceChildren(); const hr = el('tr'); for (const h of heads) hr.append(el('th', h.r ? 'r' : null, h.t)); t.append(hr);
    for (const cells of lines) { const tr = el('tr'); cells.forEach((c, i) => { const td = el('td', heads[i].r ? 'r' : null); if (c instanceof Node) td.append(c); else td.textContent = String(c).slice(0, 200); tr.append(td); }); t.append(tr); }
    if (!lines.length) { const tr = el('tr'); const td = el('td', 'empty', empty); td.colSpan = heads.length; tr.append(td); t.append(tr); }
  }

  // Kayıt defteri: her işlem adı burada bir kez tanımlanır; bilinmeyen ad olduğu gibi yazılır.
  const AUD = { overview: 'Panel açıldı', whoami: 'Giriş denemesi', login: 'Giriş', setup: 'İlk kurulum', 'feedback-reply': 'Mesaj yanıtlandı', 'feedback-done': 'Mesaj kapatıldı / açıldı', user: 'Hesap açıldı (tam adres görüldü)', grant: 'Ücretsiz Pro verildi', revoke: 'Ücretsiz Pro geri alındı', 'config-set': 'Uzaktan ayar değişti', 'announcement-set': 'Duyuru yayınlandı', 'announcement-clear': 'Duyuru kaldırıldı', announcement: 'Duyuru sayfası açıldı', 'product-save': 'Ürün kaydedildi', 'product-ok': 'Ürün bildirimi kapatıldı', 'product-remove': 'Ürün kaldırıldı', 'vision-settings': 'Fotoğraf analizi ayarı değişti' };
  const AUD_VIEW = { overview: 1, whoami: 1 };
  let auditRows = [], auditFilter = 'all';
  function drawAudit() {
    seg($('auFilter'), { all: 'Hepsi', acts: 'Yalnız işlemler' }, auditFilter, (k) => { auditFilter = k; drawAudit(); });
    const shown = auditFilter === 'all' ? auditRows : auditRows.filter((a) => !AUD_VIEW[a.action]);
    table($('audit'), [{ t: 'Zaman' }, { t: 'İşlem' }, { t: 'Sonuç' }],
      shown.map((a) => [when(a.at), (AUD[a.action] || a.action) + (a.reason && a.reason !== 'not-admin' && a.reason !== 'wrong' ? ' · ' + a.reason : ''), a.ok ? 'Yapıldı' : 'Reddedildi' + (a.reason === 'not-admin' ? ' (yetkisiz hesap)' : a.reason === 'wrong' ? ' (yanlış parola ya da kod)' : '')]),
      auditFilter === 'all' ? 'Kayıt yok.' : 'Son kayıtlar arasında işlem yok; yalnızca panel açılışları var.');
    $('foot').textContent = 'Son 15 kayıt gösterilir (' + nf.format(shown.length) + ' satır). Panelden yapılan her değişiklik (yanıt, ayar, ücretsiz Pro, ürün) ve açılan her hesap buraya yazılır. Kilo, yemek ya da sağlık bilgisi panelde hiçbir yerde gösterilmez.';
  }

  // Ana sayfadaki "dikkat isteyenler" kutusu: üç ayrı yüklemeden (genel, mesajlar, fotoğraf analizi) beslenir.
  const seen = { D: null, fbOpen: null, V: null };
  let go = () => {};
  function drawAlerts() {
    const host = $('alerts'); if (!host) return; host.replaceChildren(el('h3', null, 'Dikkat isteyenler'));
    const add = (cls, text, page, label) => { const r = el('div', 'alert ' + cls); r.append(el('i'), el('div', null, text)); if (page) { const b = el('button', 'ghost', label || 'Aç'); b.type = 'button'; b.onclick = () => go(page); r.append(b); } host.append(r); };
    let n = 0; const D = seen.D, V = seen.V;
    if (seen.fbOpen) { n++; add('', nf.format(seen.fbOpen) + ' yanıt bekleyen mesaj var.', 'feedback', 'Mesajlara git'); }
    if (D) {
      const E = D.sentry || {};
      if (E.status === 'ok' && E.crashFree != null && E.crashFree < 0.99) { n++; add(E.crashFree < 0.97 ? 'bad' : '', 'Çökmesiz oturum oranı %' + nf.format(Math.round(E.crashFree * 1000) / 10) + ' (hedef en az %99).', 'health', 'Hatalara bak'); }
      if (E.status === 'ok' && E.issues.length) { n++; add('', nf.format(E.issues.length) + (E.issues.length === 10 ? '+' : '') + ' açık hata türü var.', 'health', 'Hatalara bak'); }
      if (E.status && E.status !== 'ok') { n++; add('', 'Hata takibi bağlı değil: ' + (CONNECT[E.status] || CONNECT.error), 'health'); }
      const R = D.revenue || {};
      if (R.status && R.status !== 'ok') { n++; add('', 'Gelir verisi gelmiyor: ' + (CONNECT[R.status] || CONNECT.error), 'revenue'); }
      const failed = (D.stats.events.find((e) => e.name === 'purchase_failed') || {}).installs || 0;
      if (failed) { n++; add('', nf.format(failed) + ' kurulumda satın alma başarısız oldu (son ' + D.days + ' gün).', 'revenue', 'Ayrıntı'); }
      if (D.refused24h) { n++; add('bad', 'Son 24 saatte ' + nf.format(D.refused24h) + ' panel girişi reddedildi.', 'log', 'Kayıtlara bak'); }
      if (D.services.reportedProducts) { n++; add('', nf.format(D.services.reportedProducts) + ' ürün hatalı diye bildirildi.', 'products', 'Ürünlere git'); }
      const h = D.health; if (h && h.rows && (new Date(D.generated) - new Date(h.last)) / 36e5 > 24) { n++; add('', 'Uygulamadan 24 saattir hiç kayıt gelmedi.', 'health'); }
    }
    if (V && V.settings) {
      const S = V.settings, M = V.month || {};
      if (S.enabled === false) { n++; add('bad', 'Fotoğraf analizi kapalı.', 'vision', 'Ayarlara git'); }
      else if (S.monthlyBudgetUsd > 0 && M.cost / S.monthlyBudgetUsd >= 0.8) { n++; add(M.cost >= S.monthlyBudgetUsd ? 'bad' : '', 'Fotoğraf analizi bütçesinin %' + nf.format(Math.round((M.cost / S.monthlyBudgetUsd) * 100)) + "'i harcandı.", 'vision', 'Bütçeye bak'); }
    }
    if (!n) add('ok', D ? 'Şu an dikkat isteyen bir şey yok.' : 'Yükleniyor…');
  }

  function render(D, onWin) {
    seen.D = D; drawAlerts();
    const W = D.stats, A = D.accounts, S = D.services, days = D.days;
    const inst = Object.fromEntries(W.events.map((e) => [e.name, e.installs]));
    const cnt = Object.fromEntries(W.events.map((e) => [e.name, e.n]));
    const prop = (name, key) => W.props.filter((p) => p.name === name && p.key === key).map((p) => ({ label: lab(key, p.value), v: p.n })).sort((a, b) => b.v - a.v);
    const sum = (it) => it.reduce((s, i) => s + i.v, 0);
    $('gen').textContent = 'Veri: ' + when(D.generated) + ' · son ' + days + ' gün' + (D.excluded ? ' · ' + nf.format(D.excluded) + ' test kurulumu hariç' : '');
    seg($('win'), { 7: '7 gün', 30: '30 gün', 90: '90 gün' }, days, (k) => onWin(Number(k)));
    seg($('metric'), METRICS, metric, (k) => { metric = k; render(D, onWin); });

    const k = $('kpis'); k.replaceChildren();
    kpi(k, 'Aktif kurulum', nf.format(W.kpi.active), 'bu dönemde en az bir olay gönderen');
    kpi(k, 'Yeni kurulum', nf.format(W.new), 'ilk kez görülen');
    kpi(k, 'Öğün kaydeden', nf.format(W.kpi.loggers), 'aktiflere oranı ' + pct(W.kpi.loggers, W.kpi.active));
    kpi(k, 'Abonelik ekranını gören', nf.format(W.kpi.paywall), 'aktiflere oranı ' + pct(W.kpi.paywall, W.kpi.active));
    kpi(k, 'Deneme / satın alma', nf.format(W.kpi.paid), 'ekranı görenlere oranı ' + pct(W.kpi.paid, W.kpi.paywall));
    kpi(k, 'Toplam olay', nf.format(W.kpi.events), nf.format(W.kpi.opens) + ' açılış');

    drawDaily(W.daily || []);

    const rv = $('revenue'); rv.replaceChildren(); const R = D.revenue || { status: 'not-connected' };
    if (R.status === 'ok') {
      for (const m of R.metrics) kpi(rv, RC[m.id] || m.name, (m.unit === '$' ? '$' : '') + nf.format(Math.round(m.value * 100) / 100), m.unit === '$' ? 'ABD doları, RevenueCat' : 'RevenueCat');
      $('revenueNote').textContent = 'Sayılar RevenueCat\'in kendi özetidir; kişi ya da hesap bilgisi içermez.';
    } else $('revenueNote').textContent = 'Gelir bölümü — ' + (CONNECT[R.status] || CONNECT.error);

    const r = $('ret'); r.replaceChildren();
    for (const x of D.retention) kpi(r, x.n + '. gün', x.base ? pct(x.back, x.base) : '–', x.base ? nf.format(x.back) + ' / ' + nf.format(x.base) + ' kurulum' : 'henüz yeterli veri yok');

    const fu = $('funnels'); fu.replaceChildren();
    const funnel = (title, steps, note) => { const c = card(fu, title); rows(c, steps, steps[0].v, 'kurulum'); if (note) c.append(el('div', 'note', note)); };
    funnel('İlk kullanım', [
      { label: 'Tanışma başladı', v: inst.onboarding_started || 0 }, { label: 'Plan oluşturuldu', v: inst.plan_generated || 0 },
      { label: 'Plan sonucu görüldü', v: inst.plan_result_viewed || 0 }, { label: 'Abonelik ekranı görüldü', v: inst.paywall_viewed || 0 },
      { label: 'Tanışma tamamlandı', v: inst.onboarding_completed || 0 }, { label: 'Öğün kaydedildi', v: inst.food_logged || 0 },
    ], 'Yüzdeler ilk adıma göredir.');
    funnel('Abonelik', [
      { label: 'Abonelik ekranı görüldü', v: inst.paywall_viewed || 0 }, { label: 'Paket seçildi', v: inst.paywall_plan_selected || 0 },
      { label: 'Satın alma başlatıldı', v: inst.purchase_started || 0 }, { label: 'Deneme / satın alma', v: W.kpi.paid || 0 },
    ], (inst.paywall_free_chosen ? 'Ücretsiz devam eden: ' + nf.format(inst.paywall_free_chosen) + ' · ' : '') + 'Seçmeden kapatan: ' + nf.format(inst.paywall_abandoned || 0) + ' · başarısız satın alma: ' + nf.format(inst.purchase_failed || 0) + ' kurulum');
    funnel('Uygulama turu', [{ label: 'Tur başladı', v: inst.tour_step || 0 }, { label: 'Tur bitti', v: inst.tour_done || 0 }, { label: 'Tur atlandı', v: inst.tour_skipped || 0 }]);

    const brk = (host, title, name, key, note) => { const c = card(host, title); const it = prop(name, key); rows(c, it, sum(it)); if (note) c.append(el('div', 'note', note)); };
    const mo = $('money'); mo.replaceChildren();
    brk(mo, 'Hangi kilitli özelliğe dokunuluyor', 'pro_gate_viewed', 'feature', 'En çok istenen ücretli özellikler.');
    brk(mo, 'Seçilen paket', 'paywall_plan_selected', 'plan');
    brk(mo, 'Abonelik ekranı nereden açıldı', 'paywall_viewed', 'placement');
    brk(mo, 'Deneme hangi paketle başladı', 'trial_started', 'plan');
    brk(mo, 'Satın alma neden başarısız', 'purchase_failed', 'reason');
    brk(mo, 'Bildirim izni verildi mi', 'notif_permission', 'granted');

    const us = $('usage'); us.replaceChildren();
    brk(us, 'Öğün nasıl ekleniyor', 'food_logged', 'method');
    brk(us, 'Hangi öğün', 'food_logged', 'meal');
    { const c = card(us, 'Tanışma: adım adım'); c.classList.add('wide');
      const raw = W.props.filter((p) => p.name === 'onboarding_step_viewed' && p.key === 'stepId'), pos = (id) => { const i = STEP_ORDER.indexOf(id); return i < 0 ? 999 : i; };
      const it = raw.map((p) => ({ label: (STEP[p.value] || p.value) + (COND[p.value] ? ' *' : ''), v: p.installs != null ? p.installs : p.n, o: pos(p.value) })).sort((a, b) => a.o - b.o);
      const box = el('div', 'cols'); c.append(box); rows(box, it, Math.max(0, ...it.map((i) => i.v)), null, 80);
      { const nt = el('div', 'note'); nt.textContent = 'Adımlar uygulamadaki sırayla; sayı, o adımı gören kurulum sayısıdır, yüzde en çok görülen adıma göredir. * işaretli adımlar herkese gösterilmez (örneğin yalnızca kilo vermek isteyenlere), bu yüzden düşük olmaları kayıp demek değildir. Kaybı, işaretsiz iki adım arasındaki düşüşten okuyun.'; c.append(nt); } }
    brk(us, 'Tanışma: bırakılan adım', 'onboarding_abandoned', 'lastStepId');
    brk(us, 'Tur: görülen adımlar', 'tour_step', 'step');
    brk(us, 'Tur: atlanan adım', 'tour_skipped', 'step');
    brk(us, 'Kilo nereden girildi', 'weight_logged', 'source');
    { const c = card(us, 'Barkod'); const ok = cnt.barcode_scan_success || 0, miss = cnt.barcode_scan_miss || 0; rows(c, ok + miss ? [{ label: 'Bulundu', v: ok }, { label: 'Bulunamadı', v: miss }] : [], ok + miss); }

    const cr = $('crash'); cr.replaceChildren(); const E = D.sentry || { status: 'not-connected' };
    $('issuesCard').hidden = E.status !== 'ok';
    if (E.status === 'ok') {
      kpi(cr, 'Çökmesiz oturum', E.crashFree == null ? '–' : '%' + nf.format(Math.round(E.crashFree * 1000) / 10), E.sessions ? nf.format(E.sessions) + ' oturum' : 'oturum verisi yok');
      kpi(cr, 'Açık hata türü', nf.format(E.issues.length) + (E.issues.length === 10 ? '+' : ''), 'en sık görülenler aşağıda');
      table($('issues'), [{ t: 'Hata' }, { t: 'Kaç kez', r: 1 }, { t: 'Kullanıcı', r: 1 }, { t: 'Son görülme', r: 1 }],
        E.issues.map((i) => { const d = el('div'); d.append(el('div', null, i.title), el('code', null, i.culprit)); return [d, nf.format(i.count), nf.format(i.users), when(i.lastSeen)]; }), 'Açık hata yok.');
    } else kpi(cr, 'Hata takibi (Sentry)', '–', CONNECT[E.status] || CONNECT.error);

    const sv = $('services'); sv.replaceChildren();
    const cost = D.visionCostPerCallUsd ? '≈ $' + nf.format(Math.round(S.visionCalls * D.visionCostPerCallUsd * 100) / 100) + ' tahmini' : 'birim fiyat girilmedi';
    kpi(sv, 'Yapay zekâ analizi çağrısı', nf.format(S.visionCalls), nf.format(S.visionUsers) + ' hesap · ' + cost);
    kpi(sv, 'Önbellekteki analiz', nf.format(S.visionCache), 'aynı fotoğraf yeniden ücretlenmez');
    kpi(sv, 'Bulunamayan barkod', nf.format(S.barcodeMisses), 'bu dönemde');
    kpi(sv, 'Paylaşılan ürün', nf.format(S.sharedProducts), nf.format(S.reportedProducts) + ' tanesi hatalı diye bildirildi');
    kpi(sv, 'Tarif puanı', nf.format(S.recipeRatings), 'toplam');
    kpi(sv, 'Veritabanı', mb(S.dbBytes), 'ücretsiz sınır 500 MB');
    const sc = $('servicesCards'); sc.replaceChildren();
    { const c = card(sc, 'En büyük tablolar'); rows(c, S.tables.map((t) => ({ label: t.value, v: t.bytes, text: mb(t.bytes) }))); }
    { const c = card(sc, 'Günlük analiz çağrısı'); const it = (S.visionDaily || []).filter((d) => d.n > 0).slice(-14).map((d) => ({ label: new Date(d.day + 'T00:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }), v: d.n })); rows(c, it); }

    const ac = $('accounts'); ac.replaceChildren();
    kpi(ac, 'Kayıtlı hesap', nf.format(A.total), 'toplam');
    kpi(ac, 'Yeni hesap', nf.format(A.new), 'bu dönemde');
    kpi(ac, 'Giriş yapan hesap', nf.format(A.active), 'bu dönemde');
    kpi(ac, 'Silinen hesap', nf.format(A.deleted), 'bu dönemde · toplam ' + nf.format(A.deletedAll));
    const acc = $('accountsCards'); acc.replaceChildren();
    { const c = card(acc, 'Giriş yöntemi'); const it = A.providers.map((p) => ({ label: VAL[p.value] || p.value, v: p.n })); rows(c, it, sum(it), 'hesap'); }
    { const c = card(acc, 'Onaylar'); const it = A.consents.map((p) => ({ label: p.value, v: p.accepted, text: nf.format(p.accepted) + ' açık · ' + nf.format(p.withdrawn) + ' geri çekildi' })); rows(c, it); }
    { const c = card(acc, 'Günlük yeni hesap'); const it = (A.daily || []).filter((d) => d.n > 0).slice(-14).map((d) => ({ label: new Date(d.day + 'T00:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }), v: d.n })); rows(c, it); }

    table($('events'), [{ t: 'Olay' }, { t: 'Kaç kez', r: 1 }, { t: 'Kurulum', r: 1 }, { t: 'Aktiflerin', r: 1 }],
      W.events.map((e) => { const d = el('span'); d.append(document.createTextNode((EV[e.name] || e.name) + ' '), el('code', null, e.name)); return [d, nf.format(e.n), nf.format(e.installs), pct(e.installs, W.kpi.active)]; }), 'Bu dönemde olay yok.');

    const dm = $('dims'); dm.replaceChildren();
    for (const dim of ['Sürüm', 'Dil', 'Platform']) { const c = card(dm, dim); const it = W.dims.filter((x) => x.dim === dim).map((x) => ({ label: x.value, v: x.installs })); rows(c, it, sum(it), 'kurulum'); }

    const ch = $('checks'); ch.replaceChildren();
    const check = (state, label, text) => { const c = el('div', 'chk ' + state); c.append(el('b', null, { ok: '✓ Yolunda', wa: '! Dikkat', ba: '✕ Sorun' }[state]), el('div', null, label + ': ' + text)); ch.append(c); };
    const h = D.health, now = new Date(D.generated);
    if (!h.rows) check('wa', 'Veri akışı', 'tabloda hiç kayıt yok.');
    else {
      const hrs = (now - new Date(h.last)) / 36e5;
      check(hrs < 24 ? 'ok' : hrs < 72 ? 'wa' : 'ba', 'Son kayıt', when(h.last) + ' (' + (hrs < 1 ? 'bir saatten az' : Math.round(hrs) + ' saat') + ' önce)');
      check(h.last24h > 0 ? 'ok' : 'wa', 'Son 24 saat', nf.format(h.last24h) + ' olay');
      const months = (now - new Date(h.oldest)) / (30.44 * 864e5);
      check(months <= 13.5 ? 'ok' : 'ba', 'Saklama süresi (en çok 13 ay)', 'en eski kayıt ' + new Date(h.oldest).toLocaleDateString('tr-TR'));
    }
    const share = S.dbBytes / (500 * 1048576);
    check(share < 0.6 ? 'ok' : share < 0.85 ? 'wa' : 'ba', 'Veritabanı doluluğu', mb(S.dbBytes) + ' / 500 MB');
    check(S.reportedProducts ? 'wa' : 'ok', 'Hatalı diye bildirilen ürün', nf.format(S.reportedProducts));
    check(E.status === 'ok' ? (E.crashFree == null || E.crashFree >= 0.99 ? 'ok' : E.crashFree >= 0.97 ? 'wa' : 'ba') : 'wa', 'Çökme', E.status === 'ok' ? (E.crashFree == null ? 'oturum verisi yok' : 'çökmesiz oturum %' + nf.format(Math.round(E.crashFree * 1000) / 10)) : CONNECT[E.status] || CONNECT.error);
    check(D.refused24h ? 'wa' : 'ok', 'Reddedilen panel girişi (24 saat)', nf.format(D.refused24h || 0));

    auditRows = D.audit || []; drawAudit();
  }

  function drawDaily(daily) {
    const svg = $('daily'), NS = 'http://www.w3.org/2000/svg', tip = $('tip');
    const mk = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const a in attrs) e.setAttribute(a, attrs[a]); if (text != null) e.textContent = text; return e; };
    svg.replaceChildren(); $('dailyTitle').textContent = 'Günlük ' + METRICS[metric].toLowerCase();
    if (!daily.length) return;
    const W = 1000, H = 240, L = 44, R = 8, T = 12, B = 28, pw = W - L - R, ph = H - T - B;
    const rawMax = Math.max(...daily.map((d) => d[metric]), 1);
    const step = Math.max(1, Math.ceil(rawMax / 4)); const max = step * Math.ceil(rawMax / step);
    const css = getComputedStyle(document.documentElement); const line = css.getPropertyValue('--line'), muted = css.getPropertyValue('--muted'), series = css.getPropertyValue('--series');
    for (let v = 0; v <= max; v += step) { const y = T + ph - (v / max) * ph; svg.append(mk('line', { x1: L, x2: W - R, y1: y, y2: y, stroke: line, 'stroke-width': 1 }), mk('text', { x: L - 8, y: y + 4, 'text-anchor': 'end', 'font-size': 12, fill: muted }, nf.format(v))); }
    const slot = pw / daily.length, bw = Math.max(2, Math.min(28, slot - 2)); const every = Math.ceil(daily.length / 8);
    daily.forEach((d, i) => {
      const v = d[metric], h = (v / max) * ph, x = L + i * slot + (slot - bw) / 2, y = T + ph - h, r = Math.min(4, bw / 2, h);
      if (v > 0) svg.append(mk('path', { d: `M${x} ${T + ph}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + bw - r}Q${x + bw} ${y} ${x + bw} ${y + r}V${T + ph}Z`, fill: series }));
      const dt = new Date(d.day + 'T00:00:00');
      if (i % every === 0) svg.append(mk('text', { x: x + bw / 2, y: H - 8, 'text-anchor': 'middle', 'font-size': 12, fill: muted }, dt.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })));
      const hit = mk('rect', { x: L + i * slot, y: T, width: slot, height: ph, fill: 'transparent' });
      hit.addEventListener('mousemove', () => { const b = svg.getBoundingClientRect(); tip.textContent = dt.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) + ' · ' + nf.format(v) + ' ' + METRICS[metric].toLowerCase(); tip.style.left = ((x + bw / 2) / W) * b.width + 'px'; tip.style.top = (y / H) * b.height + 'px'; tip.style.display = 'block'; });
      hit.addEventListener('mouseleave', () => { tip.style.display = 'none'; });
      svg.append(hit);
    });
    svg.setAttribute('aria-label', 'Günlük ' + METRICS[metric].toLowerCase() + ', son ' + daily.length + ' gün');
  }

  // ── İstek ve öneriler (D-207) ── every text is written with textContent; drafts survive the 30-second refresh.
  const KIND = { idea: 'Öneri', bug: 'Hata', other: 'Diğer' };
  const drafts = {};
  let fbData = { items: [] }; const F0 = () => fbData;
  let fbFilter = 'open', fbKind = 'all', fbLang = '', fbQ = '', fbLast = '', fbWired = false;
  function renderFeedback(F, on, force) {
    const key = JSON.stringify(F) + fbFilter + '|' + fbKind + '|' + fbLang + '|' + fbQ;
    if (!force && key === fbLast) return;
    fbLast = key;
    const items = F.items || [], open = items.filter((i) => !i.done);
    const pill = $('fbOpen'); pill.hidden = !open.length; pill.textContent = nf.format(F.open != null ? F.open : open.length);
    seen.fbOpen = F.open != null ? F.open : open.length; drawAlerts();
    seg($('fbFilter'), { open: 'Bekleyenler', answered: 'Yanıtlananlar', all: 'Hepsi' }, fbFilter, (k) => { fbFilter = k; renderFeedback(F, on, true); });
    seg($('fbKind'), { all: 'Her tür', idea: 'Öneri', bug: 'Hata', other: 'Diğer' }, fbKind, (k) => { fbKind = k; renderFeedback(F, on, true); });
    const langs = [...new Set(items.map((i) => i.locale).filter(Boolean))].sort(), ls = $('fbLang');
    if (fbLang && !langs.includes(fbLang)) fbLang = '';
    ls.hidden = langs.length < 2;
    ls.replaceChildren(...[['', 'Her dil']].concat(langs.map((l) => [l, l])).map(([v, t]) => { const o = el('option', null, t); o.value = v; return o; })); ls.value = fbLang;
    if (!fbWired) { fbWired = true; ls.onchange = () => { fbLang = ls.value; renderFeedback(F0(), on, true); }; $('fbQ').addEventListener('input', () => { fbQ = $('fbQ').value.trim().toLocaleLowerCase('tr-TR'); renderFeedback(F0(), on, true); }); }
    fbData = F;
    $('fbInfo').textContent = 'Liste 30 saniyede bir kendiliğinden yenilenir · ' + when(new Date().toISOString());
    const focused = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.fb : null;
    const host = $('fbList'); host.replaceChildren();
    const narrowed = fbKind !== 'all' || fbLang || fbQ;
    const shown = (fbFilter === 'open' ? open : fbFilter === 'answered' ? items.filter((i) => i.reply) : items).filter((i) => (fbKind === 'all' || i.kind === fbKind) && (!fbLang || i.locale === fbLang)
      && (!fbQ || [i.message, i.reply, i.app_version].some((t) => t && String(t).toLocaleLowerCase('tr-TR').includes(fbQ))));
    $('fbCount').textContent = nf.format(shown.length) + ' mesaj' + (narrowed ? ' (süzülmüş)' : '');
    if (!shown.length) { const c = el('div', 'card fb'); c.append(el('div', 'empty', narrowed ? 'Bu süzgeçlere uyan mesaj yok.' : fbFilter === 'open' ? 'Bekleyen mesaj yok.' : fbFilter === 'answered' ? 'Yanıtlanmış mesaj yok.' : 'Henüz mesaj yok.')); host.append(c); return; }
    for (const i of shown) {
      const c = el('div', 'card fb'), meta = el('div', 'meta');
      meta.append(el('span', 'tag' + (i.done ? '' : ' new'), i.done ? (i.reply ? 'Yanıtlandı' : 'Kapatıldı') : 'Yeni'), el('span', 'tag', KIND[i.kind] || i.kind), el('span', null, when(i.created_at)),
        el('span', null, [i.pro == null ? null : i.pro ? 'Abone' : 'Abone değil', i.locale, i.platform === 'ios' ? 'iOS' : i.platform === 'android' ? 'Android' : null, i.app_version ? 'sürüm ' + i.app_version : null].filter(Boolean).join(' · ')));
      const body = el('div', 'text'); body.textContent = String(i.message); // full text, not the 200-character cut of el()
      c.append(meta, body);
      if (i.reply) { const a = el('div', 'answer'); a.append(el('small', null, 'Yanıtın · ' + when(i.replied_at) + (i.seen_at ? ' · kullanıcı gördü' : ' · henüz görülmedi'))); a.append(document.createTextNode(String(i.reply))); c.append(a); }
      const ta = document.createElement('textarea'); ta.maxLength = 2000; ta.dataset.fb = i.id; ta.placeholder = i.reply ? 'Yanıtı değiştir…' : 'Yanıt yaz… (kullanıcı uygulamada görür)'; ta.value = drafts[i.id] || '';
      ta.addEventListener('input', () => { drafts[i.id] = ta.value; });
      const acts = el('div', 'acts'), send = el('button', 'send', 'Yanıtla'), done = el('button', 'ghost', i.done ? 'Yeniden aç' : 'Yanıtsız kapat');
      send.type = done.type = 'button';
      send.onclick = () => { const v = ta.value.trim(); if (!v) { ta.focus(); return; } send.disabled = true; delete drafts[i.id]; on.reply(i.id, v); };
      done.onclick = () => { done.disabled = true; on.done(i.id, !i.done); };
      acts.append(send, done); c.append(ta, acts); host.append(c);
      if (focused === i.id) ta.focus();
    }
  }

  // D-224: photo analysis spend. Dollars are what Anthropic bills (list prices × the tokens it reported).
  const usd = (v) => '$' + (Number(v) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: Number(v) < 1 ? 4 : 2 });
  function renderVision(V, on) {
    seen.V = V; drawAlerts();
    const S = V.settings || {}, M = V.month || {}, K = V.kpi || {};
    const m = $('vMonth'); m.replaceChildren();
    const used = S.monthlyBudgetUsd > 0 ? Math.round((M.cost / S.monthlyBudgetUsd) * 100) : 0;
    kpi(m, 'Bu ay harcanan', usd(M.cost), 'bütçenin %' + nf.format(used) + "'i · bütçe " + usd(S.monthlyBudgetUsd));
    kpi(m, 'Kalan bütçe', usd(M.budgetLeft), 'bitince analiz ay sonuna kadar durur');
    kpi(m, 'Ay sonu tahmini', usd(M.forecast), 'bugüne kadarki hızla');
    kpi(m, 'Bu ay kullanan', nf.format(M.users || 0), nf.format(M.paidCalls || 0) + ' ücretli analiz');
    kpi(m, 'Analiz başına', usd(M.paidCalls ? M.cost / M.paidCalls : 0), 'bu ay ortalama');
    kpi(m, 'Kullanıcı başına', usd(M.users ? M.cost / M.users : 0), 'bu ay ortalama');

    const s = $('vSettings'); s.replaceChildren(el('h3', null, 'Ayarlar'));
    const field = (label, input, hint) => { const w = el('label', 'field'); w.append(el('span', null, label), input); if (hint) w.append(el('small', null, hint)); return w; };
    const onOff = document.createElement('input'); onOff.type = 'checkbox'; onOff.checked = !!S.enabled;
    const lim = document.createElement('input'); lim.type = 'number'; lim.min = '0'; lim.max = '100'; lim.step = '1'; lim.value = String(S.dailyLimit ?? 10);
    const bud = document.createElement('input'); bud.type = 'number'; bud.min = '0'; bud.max = '10000'; bud.step = '1'; bud.value = String(S.monthlyBudgetUsd ?? 20);
    const save = el('button', 'send', 'Kaydet'); save.type = 'button';
    const st = el('small', 'sub', S.updatedAt ? 'Son değişiklik: ' + when(S.updatedAt) : '');
    save.onclick = () => { save.disabled = true; on.save({ enabled: onOff.checked, dailyLimit: Number(lim.value), monthlyBudgetUsd: Number(bud.value) }).finally(() => { save.disabled = false; }); };
    s.append(field('Fotoğraf analizi açık', onOff, 'Kapalıyken kimse analiz yaptıramaz; uygulama "şu an kullanılamıyor" der.'),
      field('Kişi başı günlük sınır', lim, 'Bir kullanıcının bir günde yaptırabileceği analiz sayısı.'),
      field('Aylık bütçe (USD)', bud, 'Bu ayki harcama buna ulaşınca analiz ay sonuna kadar durur.'), save, st);

    const k = $('vKpis'); k.replaceChildren();
    const paid = (K.ok || 0) + (K.empty || 0) + (K.failed || 0);
    kpi(k, 'Dönemde harcanan', usd(K.cost), 'son ' + V.days + ' gün');
    kpi(k, 'Ücretli analiz', nf.format(paid), nf.format(K.ok || 0) + ' başarılı · ' + nf.format(K.empty || 0) + ' boş · ' + nf.format(K.failed || 0) + ' hata');
    kpi(k, 'Kullanan kişi', nf.format(K.users || 0), paid && K.users ? 'kişi başı ' + nf.format(Math.round((paid / K.users) * 10) / 10) + ' analiz' : '');
    kpi(k, 'Ücretsiz tekrar', nf.format(K.cached || 0), 'aynı fotoğraf, modele gidilmedi');
    kpi(k, 'Engellenen', nf.format((K.limit || 0) + (K.budget || 0) + (K.off || 0)), nf.format(K.limit || 0) + ' günlük sınır · ' + nf.format(K.budget || 0) + ' bütçe · ' + nf.format(K.off || 0) + ' kapalı');
    kpi(k, 'Ortalama süre', K.avgMs ? nf.format(Math.round(K.avgMs / 100) / 10) + ' sn' : '–', nf.format(K.inputTokens || 0) + ' giriş · ' + nf.format(K.outputTokens || 0) + ' çıkış jetonu');

    const c = $('vCards'); c.replaceChildren();
    const daily = card(c, 'Günlük harcama');
    rows(daily, (V.daily || []).slice().reverse().filter((d) => d.calls || d.cached).map((d) => ({ label: new Date(d.day).toLocaleDateString('tr-TR'), v: Number(d.cost), text: usd(d.cost) + ' · ' + nf.format(d.calls) + ' analiz · ' + nf.format(d.users) + ' kişi' })));
    const spread = card(c, 'Kişi başına analiz sayısı');
    rows(spread, (V.spread || []).map((b) => ({ label: b.bucket + ' analiz', v: b.users, text: nf.format(b.users) + ' kişi · ' + usd(b.cost) })));
    const models = card(c, 'Model');
    rows(models, (V.models || []).map((x) => ({ label: x.model, v: x.calls, text: nf.format(x.calls) + ' çağrı · ' + usd(x.cost) })));

    table($('vTop'), [{ t: 'Kullanıcı' }, { t: 'E-posta' }, { t: 'Analiz', r: 1 }, { t: 'Tekrar', r: 1 }, { t: 'Sınıra takıldı', r: 1 }, { t: 'Harcama', r: 1 }, { t: 'Son kullanım' }],
      (V.top || []).map((u) => [u.id, u.email || '–', nf.format(u.paid), nf.format(u.cached), nf.format(u.limited), usd(u.cost), when(u.last)]), 'Bu dönemde fotoğraf analizi yapılmadı.');
    $('vNote').textContent = 'Harcama, Anthropic\'in bildirdiği jeton sayıları ile liste fiyatından hesaplanır; faturayla birkaç sent farkı olabilir. Fotoğraflar saklanmaz.';
  }

  window.FitimoPanel = { render, renderFeedback, renderVision, onGo: (fn) => { go = fn; }, reset: () => { seen.D = seen.V = seen.fbOpen = null; } };
})();
