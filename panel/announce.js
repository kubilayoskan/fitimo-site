// Fitimo admin panel — announcement band (D-236). Drawing only; every value via textContent.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const { el, ask } = window.FitimoUI;
  const nf = new Intl.NumberFormat('tr-TR');
  const when = (v) => { if (!v) return '–'; const d = new Date(v); return isNaN(d) ? '–' : d.toLocaleString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
  const LANG = { tr: 'Türkçe', en: 'İngilizce', de: 'Almanca', es: 'İspanyolca', fr: 'Fransızca', it: 'İtalyanca', ja: 'Japonca', ko: 'Korece', nl: 'Felemenkçe', pl: 'Lehçe', pt: 'Portekizce' };
  const LINK = { '': 'Yok (yalnızca metin)', 'fitapp://recipes': 'Tarifler', 'fitapp://progress': 'İlerleme', 'fitapp://profile': 'Profil', 'fitapp://meal-plan': 'Öğün planı', 'fitapp://photo-meal': 'Fotoğraftan öğün', 'fitapp://feedback': 'İstek ve öneri', 'fitapp://notifications': 'Bildirim ayarları' };
  const names = (codes) => codes.map((c) => LANG[c] || c).join(', ');
  // The form's own state: survives a redraw, cleared on sign-out.
  let draft = { texts: {}, url: '', from: '', until: '' }, tab = 'tr', meta = { locales: Object.keys(LANG), maxTitle: 60, maxBody: 240 };
  const filled = () => meta.locales.filter((l) => { const t = draft.texts[l]; return t && t.title.trim() && t.body.trim(); });
  const half = () => meta.locales.filter((l) => { const t = draft.texts[l]; return t && (!!t.title.trim() !== !!t.body.trim()); });
  const local = (iso) => { if (!iso) return ''; const d = new Date(iso); if (isNaN(d)) return ''; const p = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()); };

  /** Who will see it, in one sentence: the phone's language, then English, then nobody. */
  function reach(codes) {
    if (!codes.length) return 'Henüz hiçbir dilde başlık ve metin birlikte yazılmadı.';
    if (codes.includes('en')) return codes.length === meta.locales.length ? 'Her telefon kendi dilinde görür.' : names(codes) + ' telefonlar kendi dilinde, diğer bütün diller İngilizcesini görür.';
    return 'Yalnızca ' + names(codes) + ' telefonlar görür. İngilizce yazılmadığı için diğer dillerde hiç görünmez.';
  }

  function band(host, t, url) {
    host.replaceChildren();
    const b = el('div', 'annband'); const ic = el('div', 'annic', '📣'); ic.setAttribute('aria-hidden', 'true');
    const tx = el('div', 'anntx'); tx.append(el('b', null, t.title || 'Başlık'), el('span', null, t.body || 'Metin burada görünür.'));
    b.append(ic, tx); if (url) b.append(el('span', 'annarrow', '›')); b.append(el('span', 'annx', '×')); host.append(b);
  }

  function render(A, on) {
    meta = { locales: A.locales || meta.locales, maxTitle: A.maxTitle || 60, maxBody: A.maxBody || 240 };
    // What is live now.
    const live = $('anLive'); live.replaceChildren();
    const cur = A.current;
    if (!cur || !cur.texts) live.append(el('div', 'empty', 'Şu an yayında duyuru yok.'));
    else {
      const codes = Object.keys(cur.texts), first = cur.texts.tr || cur.texts.en || cur.texts[codes[0]];
      const now = Date.now(), state = cur.until && Date.parse(cur.until) <= now ? ['Süresi doldu', 'bad'] : cur.from && Date.parse(cur.from) > now ? ['Zamanlandı', 'warn'] : ['Yayında', 'good'];
      const head = el('div', 'anhead'); head.append(el('span', 'badge ' + state[1], state[0]), el('span', 'note', 'Kaydedildi: ' + when(A.updatedAt)));
      const pv = el('div'); band(pv, first, cur.url);
      const facts = el('dl', 'facts');
      const fact = (k, v) => { const d = el('div'); d.append(el('dt', null, k), el('dd', null, v)); facts.append(d); };
      fact('Diller', names(codes)); fact('Kim görür', reach(codes)); fact('Başlangıç', cur.from ? when(cur.from) : 'Hemen'); fact('Bitiş', cur.until ? when(cur.until) : 'Kaldırılana kadar');
      fact('Dokununca', LINK[cur.url || ''] || cur.url || '–');
      const S = A.stats;
      if (S) { fact('Gören telefon', nf.format(S.seen || 0)); if (cur.url) fact('Dokunan', nf.format(S.opened || 0)); fact('Kapatan', nf.format(S.dismissed || 0)); }
      else fact('Sayılar', 'Şu an okunamıyor.');
      const acts = el('div', 'acts');
      const edit = el('button', 'ghost', 'Forma al ve düzenle'); edit.type = 'button';
      edit.onclick = () => { draft = { texts: JSON.parse(JSON.stringify(cur.texts)), url: cur.url || '', from: '', until: cur.until && Date.parse(cur.until) > Date.now() ? local(cur.until) : '' }; tab = codes.includes('tr') ? 'tr' : codes[0]; form(on); $('anForm').scrollIntoView({ behavior: 'smooth' }); };
      const off = el('button', 'ghost danger', 'Yayından kaldır'); off.type = 'button';
      off.onclick = async () => { if (!(await ask('Duyuru kaldırılsın mı?', 'Uygulamayı bir sonraki açışlarında kimse görmez. Geri alınamaz; yeniden yayınlamak için baştan kaydedersin.', 'Kaldır', true))) return; off.disabled = true; on.clear(); };
      acts.append(edit, off); live.append(head, pv, facts, acts);
      live.append(el('div', 'note', 'Sayılar telefon sayısıdır; yalnızca kullanım istatistiğini açık bırakanlar sayılır, kimin gördüğü tutulmaz.'));
    }
    form(on);
  }

  function form(on) {
    const host = $('anForm'); host.replaceChildren();
    const tabs = el('div', 'antabs'); tabs.setAttribute('role', 'tablist');
    const done = filled();
    for (const l of meta.locales) {
      const b = el('button', 'antab' + (done.includes(l) ? ' on' : ''), LANG[l] || l); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(l === tab));
      b.onclick = () => { tab = l; form(on); }; tabs.append(b);
    }
    const cur = draft.texts[tab] || (draft.texts[tab] = { title: '', body: '' });
    const title = document.createElement('input'); title.type = 'text'; title.maxLength = meta.maxTitle; title.value = cur.title; title.placeholder = (LANG[tab] || tab) + ' başlık'; title.setAttribute('aria-label', 'Başlık');
    const body = document.createElement('textarea'); body.rows = 3; body.maxLength = meta.maxBody; body.value = cur.body; body.placeholder = (LANG[tab] || tab) + ' metin'; body.setAttribute('aria-label', 'Metin');
    const cnt = el('div', 'note'), pv = el('div'), who = el('div', 'note anwho');
    const link = document.createElement('select'); link.setAttribute('aria-label', 'Dokununca açılacak yer');
    for (const k of Object.keys(LINK)) { const o = document.createElement('option'); o.value = k; o.textContent = LINK[k]; if (k === draft.url) o.selected = true; link.append(o); }
    const until = document.createElement('input'); until.type = 'datetime-local'; until.value = draft.until; until.setAttribute('aria-label', 'Bitiş');
    const from = document.createElement('input'); from.type = 'datetime-local'; from.value = draft.from; from.setAttribute('aria-label', 'Başlangıç');
    const send = el('button', 'send', 'Yayınla'); send.type = 'button';
    const sync = () => {
      cur.title = title.value; cur.body = body.value; draft.url = link.value; draft.from = from.value; draft.until = until.value;
      cnt.textContent = 'Başlık ' + title.value.length + '/' + meta.maxTitle + ' · Metin ' + body.value.length + '/' + meta.maxBody;
      band(pv, { title: title.value.trim(), body: body.value.trim() }, link.value);
      const ok = filled(), bad = half();
      who.textContent = bad.length ? names(bad) + ': başlık ya da metin eksik. İkisini de yaz ya da ikisini de boş bırak.' : reach(ok);
      who.classList.toggle('bad', !!bad.length);
      send.disabled = !ok.length || !!bad.length;
      for (const b of tabs.children) b.classList.toggle('on', ok.includes(meta.locales[[...tabs.children].indexOf(b)]));
    };
    for (const i of [title, body, link, from, until]) i.addEventListener('input', sync);
    send.onclick = async () => {
      const ok = filled(); const texts = {}; for (const l of ok) texts[l] = { title: draft.texts[l].title.trim(), body: draft.texts[l].body.trim() };
      const f = draft.from ? new Date(draft.from) : null, u = draft.until ? new Date(draft.until) : null;
      if (u && u <= new Date()) return window.FitimoUI.toast('Bitiş zamanı geçmişte.', true);
      if (f && u && u <= f) return window.FitimoUI.toast('Bitiş, başlangıçtan sonra olmalı.', true);
      const lines = [reach(ok), '', 'Başlangıç: ' + (f ? when(f) : 'hemen') + ' · Bitiş: ' + (u ? when(u) : 'sen kaldırana kadar'), '', 'Kişiler uygulamayı bir sonraki açışlarında görür. Yayındaki duyuru varsa bunun yerine geçer ve daha önce kapatanlar yenisini yeniden görür.'];
      if (!(await ask('Duyuru yayınlansın mı?', lines.join('\n'), 'Yayınla'))) return;
      send.disabled = true; on.set({ texts, url: draft.url, from: f ? f.toISOString() : '', until: u ? u.toISOString() : '' });
    };
    const row = (label, node) => { const r = el('label', 'anrow'); r.append(el('span', null, label), node); return r; };
    const grid = el('div', 'angrid'); grid.append(row('Dokununca açılsın', link), row('Başlangıç (boş: hemen)', from), row('Bitiş (boş: kaldırana kadar)', until));
    const acts = el('div', 'acts'); const wipe = el('button', 'ghost', 'Formu temizle'); wipe.type = 'button'; wipe.onclick = () => { reset(); form(on); };
    acts.append(send, wipe);
    host.append(tabs, title, body, cnt, el('div', 'sub', 'Telefonda böyle görünür:'), pv, grid, who, acts);
    sync();
  }

  function reset() { draft = { texts: {}, url: '', from: '', until: '' }; tab = 'tr'; }
  function clear() { reset(); for (const id of ['anLive', 'anForm']) { const n = $(id); if (n) n.replaceChildren(); } }
  window.FitimoAnnounce = { render, clear, reset };
})();
