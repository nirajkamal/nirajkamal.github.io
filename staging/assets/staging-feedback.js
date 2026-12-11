/* Pin-a-note feedback for the staging copy only. Added by tools/build_staging.py; never part of Draft/ or the live site.
   Notes stay in this browser (localStorage). "Copy all notes" gives a plain list to paste to Claude. */
(function () {
  'use strict';
  if (window.__stagingFeedback) return; window.__stagingFeedback = true;
  var KEY = 'staging-notes-v1';
  var page = location.pathname.replace(/\/index\.html$/, '/');
  var notes = [];
  try { notes = JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch (e) { notes = []; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(notes)); } catch (e) {} }
  function mine() { return notes.filter(function (n) { return n.page === page; }); }

  var host = document.createElement('div');
  host.setAttribute('data-staging-feedback', '');
  host.style.cssText = 'position:absolute;top:0;left:0;width:0;height:0;z-index:2147483000';
  var root = host.attachShadow({ mode: 'open' });
  root.innerHTML = '<style>' +
    ':host{all:initial}*{box-sizing:border-box;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}' +
    '.fab{position:fixed;right:16px;bottom:16px;min-height:44px;padding:0 16px;border:1px solid #16201b;background:#16201b;color:#fff;font-size:15px;font-weight:600;cursor:pointer}' +
    '.fab b{display:inline-block;min-width:22px;margin-left:8px;padding:1px 6px;background:#fff;color:#16201b;font-size:13px;text-align:center}' +
    '.panel{position:fixed;right:16px;bottom:68px;width:min(360px,calc(100vw - 32px));max-height:min(70vh,560px);display:flex;flex-direction:column;background:#fff;color:#16201b;border:1px solid #16201b;font-size:14px;line-height:1.4}' +
    '.panel[hidden],.pop[hidden],.banner[hidden]{display:none}' +
    '.head{display:flex;gap:8px;padding:10px;border-bottom:1px solid #d5d9d2}' +
    'button{font-size:14px;min-height:40px;padding:0 12px;border:1px solid #16201b;background:#fff;color:#16201b;cursor:pointer}' +
    'button.solid{background:#16201b;color:#fff}button.plain{border-color:transparent;min-height:32px;padding:0 6px;text-decoration:underline}' +
    'button:focus-visible,textarea:focus-visible{outline:2px solid #1f6b4a;outline-offset:2px}' +
    '.list{overflow:auto;padding:4px 10px;margin:0;list-style:none}' +
    '.list li{display:grid;grid-template-columns:28px 1fr auto;gap:8px;align-items:start;padding:10px 0;border-bottom:1px solid #e6e9e3}' +
    '.num{display:inline-grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#c8321e;color:#fff;font-size:13px;font-weight:700}' +
    '.where{display:block;color:#5b655f;font-size:12px;margin-top:2px}' +
    '.empty{padding:14px 10px;color:#5b655f}' +
    '.foot{padding:10px;border-top:1px solid #d5d9d2;display:grid;gap:8px}' +
    '.foot p{margin:0;color:#5b655f;font-size:12px}' +
    'textarea{width:100%;font:14px/1.4 system-ui,sans-serif;padding:8px;border:1px solid #16201b;color:#16201b;background:#fff;resize:vertical}' +
    '.out{height:110px;font:12px/1.4 ui-monospace,Consolas,monospace}' +
    '.pin{position:absolute;width:28px;height:28px;margin:-14px 0 0 -14px;border-radius:50%;border:2px solid #fff;background:#c8321e;color:#fff;font-size:13px;font-weight:700;display:grid;place-items:center;cursor:pointer;padding:0;min-height:0;box-shadow:0 1px 4px rgba(0,0,0,.45)}' +
    '.pop{position:absolute;width:min(300px,calc(100vw - 24px));padding:10px;background:#fff;border:1px solid #16201b;display:grid;gap:8px;box-shadow:0 4px 16px rgba(0,0,0,.25)}' +
    '.pop .row{display:flex;gap:8px;justify-content:flex-end}' +
    '.banner{position:fixed;left:50%;top:12px;transform:translateX(-50%);padding:10px 14px;background:#16201b;color:#fff;font-size:14px;max-width:calc(100vw - 24px)}' +
    '</style>' +
    '<div class="pins"></div>' +
    '<div class="pop" hidden role="dialog" aria-label="Note"><textarea rows="3" placeholder="What should change here?"></textarea><div class="row"><button type="button" class="plain" data-a="del">Delete</button><button type="button" data-a="cancel">Cancel</button><button type="button" class="solid" data-a="ok">Save</button></div></div>' +
    '<div class="banner" hidden role="status">Click the spot your note is about. Esc cancels.</div>' +
    '<div class="panel" hidden role="dialog" aria-label="Feedback notes">' +
      '<div class="head"><button type="button" class="solid" data-a="add">Add a note</button><button type="button" data-a="close" style="margin-left:auto">Close</button></div>' +
      '<ul class="list"></ul>' +
      '<div class="foot"><button type="button" data-a="copy">Copy all notes</button><textarea class="out" readonly hidden aria-label="All notes as text"></textarea><p class="msg">Notes stay in this browser only.</p><button type="button" class="plain" data-a="clear" style="justify-self:start">Delete all notes</button></div>' +
    '</div>' +
    '<button type="button" class="fab" aria-expanded="false">Feedback<b>0</b></button>';
  var $ = function (s) { return root.querySelector(s); };
  var pins = $('.pins'), pop = $('.pop'), popText = pop.querySelector('textarea'), banner = $('.banner'), panel = $('.panel'),
      list = $('.list'), fab = $('.fab'), out = $('.out'), msg = $('.msg');
  var picking = false, editing = null, clearArmed = false;

  function path(el) {                       // a short selector that finds the element again
    var parts = [];
    while (el && el.nodeType === 1 && el !== document.body && parts.length < 12) {
      if (el.id) { parts.unshift('#' + CSS.escape(el.id)); break; }
      var i = 1, s = el; while ((s = s.previousElementSibling)) if (s.tagName === el.tagName) i++;
      parts.unshift(el.tagName.toLowerCase() + ':nth-of-type(' + i + ')'); el = el.parentElement;
    }
    return parts.join(' > ');
  }
  function near(el) {                       // words that tell a reader where the pin is
    var own = (el.getAttribute && (el.getAttribute('alt') || el.getAttribute('aria-label'))) || (el.textContent || '').replace(/\s+/g, ' ').trim();
    var h = null, n = el;
    while (n && n !== document.body && !h) { var p = n; while ((p = p.previousElementSibling) && !h) { if (/^H[1-4]$/.test(p.tagName)) h = p; else h = p.querySelector && p.querySelector('h1,h2,h3,h4'); } n = n.parentElement; }
    return { text: own.slice(0, 70), heading: h ? h.textContent.replace(/\s+/g, ' ').trim().slice(0, 60) : '' };
  }
  function place(n) {                       // document coordinates of a note, following its element if it still exists
    var el = null; try { el = n.sel ? document.querySelector(n.sel) : null; } catch (e) {}
    if (el) { var r = el.getBoundingClientRect(); if (r.width || r.height) return { x: r.left + scrollX + r.width * n.fx, y: r.top + scrollY + r.height * n.fy }; }
    return { x: n.dx * document.documentElement.scrollWidth, y: n.dy };
  }
  function render() {
    var m = mine(); pins.textContent = ''; list.textContent = '';
    m.forEach(function (n, i) {
      var p = place(n), b = document.createElement('button');
      b.type = 'button'; b.className = 'pin'; b.textContent = i + 1; b.style.left = p.x + 'px'; b.style.top = p.y + 'px';
      b.setAttribute('aria-label', 'Note ' + (i + 1) + ': ' + n.text); b.onclick = function () { edit(n); };
      pins.appendChild(b);
      var li = document.createElement('li'), num = document.createElement('span'), body = document.createElement('div'), go = document.createElement('button');
      num.className = 'num'; num.textContent = i + 1;
      body.textContent = n.text; var w = document.createElement('span'); w.className = 'where'; w.textContent = where(n); body.appendChild(w);
      go.type = 'button'; go.className = 'plain'; go.textContent = 'Show';
      go.onclick = function () { var q = place(n); scrollTo({ top: Math.max(0, q.y - innerHeight / 3), behavior: 'smooth' }); };
      li.appendChild(num); li.appendChild(body); li.appendChild(go); list.appendChild(li);
    });
    if (!m.length) { var e = document.createElement('li'); e.className = 'empty'; e.style.display = 'block'; e.textContent = 'No notes on this page yet. Press "Add a note", then click the spot.'; list.appendChild(e); }
    fab.querySelector('b').textContent = notes.length;
    fab.setAttribute('aria-label', 'Feedback, ' + notes.length + ' notes in all');
  }
  function where(n) { return (n.heading ? 'under "' + n.heading + '"' : 'top of page') + (n.near ? ', at "' + n.near + '"' : ''); }
  function edit(n) {
    editing = n; var p = place(n); pop.hidden = false; popText.value = n.text || '';
    var w = Math.min(300, innerWidth - 24);
    pop.style.left = Math.max(scrollX + 12, Math.min(p.x - w / 2, scrollX + innerWidth - w - 12)) + 'px'; pop.style.top = (p.y + 20) + 'px';
    pop.querySelector('[data-a=del]').hidden = !n.saved; popText.focus();
  }
  function closePop(keep) {
    if (editing && !keep && !editing.saved) notes.splice(notes.indexOf(editing), 1);
    editing = null; pop.hidden = true; save(); render();
  }
  function pick(on) { picking = on; banner.hidden = !on; document.documentElement.style.cursor = on ? 'crosshair' : ''; if (on) panel.hidden = true, fab.setAttribute('aria-expanded', 'false'); }
  function exportText() {
    var byPage = {}, lines = ['Feedback notes on the staging site (' + location.origin + ')', ''];
    notes.forEach(function (n) { (byPage[n.page] = byPage[n.page] || []).push(n); });
    Object.keys(byPage).sort().forEach(function (pg) {
      lines.push('## ' + pg);
      byPage[pg].forEach(function (n, i) { lines.push((i + 1) + '. ' + n.text.replace(/\s*\n\s*/g, ' ') + '\n   where: ' + where(n) + ' | element: ' + (n.sel || 'none') + ' | screen: ' + n.vw + 'x' + n.vh); });
      lines.push('');
    });
    return lines.join('\n');
  }

  document.addEventListener('click', function (e) {
    if (!picking || e.composedPath().indexOf(host) > -1) return;
    e.preventDefault(); e.stopPropagation();
    var el = e.target.nodeType === 1 ? e.target : e.target.parentElement, r = el.getBoundingClientRect(), nr = near(el);
    var n = { page: page, text: '', sel: path(el), fx: r.width ? (e.clientX - r.left) / r.width : 0.5, fy: r.height ? (e.clientY - r.top) / r.height : 0.5,
      dx: (e.clientX + scrollX) / document.documentElement.scrollWidth, dy: e.clientY + scrollY, heading: nr.heading, near: nr.text, vw: innerWidth, vh: innerHeight, at: new Date().toISOString() };
    notes.push(n); pick(false); render(); edit(n);
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (picking) pick(false); else if (!pop.hidden) closePop(false); } });
  root.addEventListener('click', function (e) {
    var a = e.target.getAttribute && e.target.getAttribute('data-a'); if (!a) return;
    if (a !== 'clear' && clearArmed) { clearArmed = false; $('[data-a=clear]').textContent = 'Delete all notes'; }
    if (a === 'add') pick(true);
    else if (a === 'close') { panel.hidden = true; fab.setAttribute('aria-expanded', 'false'); fab.focus(); }
    else if (a === 'ok') { var t = popText.value.trim(); if (!t) { popText.focus(); return; } editing.text = t; editing.saved = true; closePop(true); }
    else if (a === 'cancel') closePop(false);
    else if (a === 'del') { notes.splice(notes.indexOf(editing), 1); editing = null; pop.hidden = true; save(); render(); }
    else if (a === 'copy') {
      var text = exportText(); out.hidden = false; out.value = text;
      var done = function (ok) { msg.textContent = ok ? (notes.length === 1 ? '1 note' : notes.length + ' notes') + ' copied. Paste them into the chat.' : 'Select the text above and copy it.'; if (!ok) { out.focus(); out.select(); } };
      try { navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); }); } catch (err) { done(false); }
    }
    else if (a === 'clear') {
      if (!clearArmed) { clearArmed = true; e.target.textContent = 'Press again to delete all ' + notes.length + ' notes'; return; }
      clearArmed = false; e.target.textContent = 'Delete all notes'; notes = []; out.hidden = true; save(); render();
    }
  });
  fab.addEventListener('click', function () { if (picking) { pick(false); return; } panel.hidden = !panel.hidden; fab.setAttribute('aria-expanded', String(!panel.hidden)); });
  addEventListener('resize', render); addEventListener('load', render);
  notes.forEach(function (n) { n.saved = true; });
  (document.body || document.documentElement).appendChild(host); render(); setTimeout(render, 1500);
})();
