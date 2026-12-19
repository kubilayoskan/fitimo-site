// Fitimo admin panel — shared pieces (D-230): drawer, confirmation dialog, toast. No network, no secrets; text only.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = String(text).slice(0, 400); return e; };

  function closeDrawer() { $('drawer').hidden = true; $('scrim').hidden = true; $('drawerBody').replaceChildren(); $('drawerTitle').textContent = ''; }
  /** Opens the side sheet with a title; returns the empty body to fill. */
  function drawer(title) { $('drawerTitle').textContent = String(title).slice(0, 200); const b = $('drawerBody'); b.replaceChildren(); $('drawer').hidden = false; $('scrim').hidden = false; b.scrollTop = 0; return b; }
  $('drawerClose').addEventListener('click', closeDrawer);
  $('scrim').addEventListener('click', closeDrawer);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('drawer').hidden && !$('ask').open) closeDrawer(); });

  /** A yes/no question in the panel's own dialog. Resolves true only on the confirm button. */
  function ask(title, text, yesLabel, danger) {
    return new Promise((resolve) => {
      const d = $('ask'), yes = $('askYes'), no = $('askNo');
      $('askTitle').textContent = title; $('askText').textContent = text || ''; yes.textContent = yesLabel || 'Onayla';
      yes.className = danger ? 'ghost danger' : 'send';
      const done = (v) => { yes.onclick = no.onclick = d.oncancel = null; if (d.open) d.close(); resolve(v); };
      yes.onclick = () => done(true); no.onclick = () => done(false); d.oncancel = () => done(false);
      d.showModal(); no.focus();
    });
  }

  function toast(text, bad) {
    const t = el('div', 'toast' + (bad ? ' bad' : ''), text); $('toasts').append(t);
    setTimeout(() => t.remove(), bad ? 6000 : 3200);
  }

  window.FitimoUI = { el, drawer, closeDrawer, ask, toast };
})();
