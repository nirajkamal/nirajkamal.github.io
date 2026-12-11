/* Site search (H3). Adds a Search button to the header of every page and opens a
   dialog that searches work, research, writing and talks. The index is
   assets/search-index.js, written by tools/build_search.py, loaded on first use.
   Keys: "/" opens, Esc closes, arrow keys move, Enter opens the result. */
(function () {
  'use strict';
  var me = document.currentScript;
  var root = me.src.replace(/assets\/search\.js.*$/, '');
  var nav = document.querySelector('.nav-links');
  if (!nav || !window.HTMLDialogElement) return;

  var css = document.createElement('style');
  css.textContent = [
    '.nav-search{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 12px;border:1.5px solid var(--ink);border-radius:999px;background:#fff;color:var(--ink);font:inherit;font-size:var(--t-meta);font-weight:500;cursor:pointer}',
    '.nav-search:hover{background:var(--ink);color:#fff}',
    '.nav-search svg{width:15px;height:15px;flex:none}',
    '.nav-search kbd{font-family:var(--mono);font-size:.7rem;padding:1px 5px;border:1px solid currentColor;border-radius:4px;opacity:.6}',
    '.sdlg{width:min(680px,calc(100vw - 24px));max-height:min(640px,calc(100vh - 48px));margin:6vh auto auto;padding:0;border:1px solid var(--ink);border-radius:var(--r-card);background:#fcfcfc;color:var(--ink);box-shadow:0 24px 60px rgba(0,0,0,.18);overflow:hidden}',
    '.sdlg[open]{display:flex;flex-direction:column}',
    '.sdlg::backdrop{background:rgba(23,23,23,.32)}',
    '.sdlg-top{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid #e4e4e4}',
    '.sdlg-top svg{width:18px;height:18px;flex:none;color:var(--ink-2)}',
    '.sdlg input{flex:1;min-width:0;border:0;outline:0;background:transparent;font:inherit;font-size:1.1rem;color:var(--ink)}',
    '.sdlg-close{min-width:40px;min-height:40px;border:0;border-radius:var(--radius);background:#ececE6;font:inherit;font-size:var(--t-small);cursor:pointer}',
    '.sdlg-groups{display:flex;flex-wrap:wrap;gap:6px;padding:10px 16px;border-bottom:1px solid #e4e4e4}',
    '.sdlg-groups button{min-height:32px;padding:0 12px;border:1px solid #c9c9c4;border-radius:999px;background:#fff;font:inherit;font-size:var(--t-small);cursor:pointer}',
    '.sdlg-groups button[aria-pressed=true]{background:var(--ink);border-color:var(--ink);color:#fff}',
    '.sdlg-list{margin:0;padding:6px;list-style:none;overflow:auto;flex:1}',
    '.sdlg-list a{display:grid;grid-template-columns:1fr auto;gap:2px 12px;padding:10px 12px;border-radius:var(--radius);color:var(--ink);text-decoration:none}',
    '.sdlg-list a b{font-weight:600}',
    '.sdlg-list a span{grid-column:1;font-size:var(--t-small);color:var(--ink-2)}',
    '.sdlg-list a .tag{grid-column:2;grid-row:1 / 3;align-self:center}',
    '.sdlg-list li.on a,.sdlg-list a:hover{background:#ececE6}',
    '.sdlg-none{padding:20px 18px;color:var(--ink-2);font-size:var(--t-meta)}',
    '.sdlg-status{padding:8px 16px;border-top:1px solid #e4e4e4;font-size:var(--t-small);color:var(--ink-2)}',
    '@media (max-width:700px){.nav-search span,.nav-search kbd{display:none}.nav-search{padding:0;width:40px;justify-content:center}}',
    '@media (max-width:560px){.nav-links{gap:10px}.nav-id svg{flex:none}}'
  ].join('\n');
  document.head.appendChild(css);

  var ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10.6 10.6 14 14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  var li = document.createElement('li');
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'nav-search';
  btn.setAttribute('aria-label', 'Search the site');
  btn.innerHTML = ICON + '<span>Search</span><kbd aria-hidden="true">/</kbd>';
  li.appendChild(btn);
  nav.appendChild(li);

  var GROUPS = ['All', 'Work', 'Research', 'Writing', 'Talks'];
  var dlg, input, list, status, groupBar, data = null, group = 'All', shown = [], at = 0;

  function build() {
    dlg = document.createElement('dialog');
    dlg.className = 'sdlg';
    dlg.setAttribute('aria-label', 'Search the site');
    dlg.innerHTML = '<div class="sdlg-top">' + ICON + '<input type="search" placeholder="Search work, research, writing and talks" aria-label="Search" autocomplete="off" spellcheck="false"><button type="button" class="sdlg-close">Close</button></div>' +
      '<div class="sdlg-groups" role="group" aria-label="Show"></div><ul class="sdlg-list"></ul><p class="sdlg-status" role="status"></p>';
    document.body.appendChild(dlg);
    input = dlg.querySelector('input');
    list = dlg.querySelector('.sdlg-list');
    status = dlg.querySelector('.sdlg-status');
    groupBar = dlg.querySelector('.sdlg-groups');
    GROUPS.forEach(function (g) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = g;
      b.setAttribute('aria-pressed', g === group ? 'true' : 'false');
      b.addEventListener('click', function () {
        group = g;
        Array.prototype.forEach.call(groupBar.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        render();
        input.focus();
      });
      groupBar.appendChild(b);
    });
    dlg.querySelector('.sdlg-close').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    input.addEventListener('input', function () { at = 0; render(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!shown.length) return;
        at = (at + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length;
        mark();
      } else if (e.key === 'Enter' && shown[at]) {
        location.href = root + shown[at].u;
      }
    });
  }

  function load(done) {
    if (data) return done();
    var s = document.createElement('script');
    s.src = root + 'assets/search-index.js';
    s.onload = function () { data = window.SITE_SEARCH || []; done(); };
    s.onerror = function () { data = []; status.textContent = 'The search list could not be loaded. Reload the page and try again.'; };
    document.head.appendChild(s);
  }

  function score(e, words) {
    var t = e.t.toLowerCase(), d = (e.d + ' ' + e.k).toLowerCase(), w = e.w.toLowerCase(), total = 0;
    for (var i = 0; i < words.length; i++) {
      var q = words[i];
      if (t.indexOf(q) !== -1) total += 6;
      else if (d.indexOf(q) !== -1) total += 3;
      else if (w.indexOf(q) !== -1) total += 1;
      else return 0;
    }
    return total;
  }

  function render() {
    var words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    shown = (data || []).filter(function (e) {
      if (group === 'All') return true;
      return e.g === group || (group === 'Work' && e.k === 'Project');
    }).map(function (e) {
      return { e: e, s: words.length ? score(e, words) : (e.k === 'Page' ? 0.5 : 1) };
    }).filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s; }).map(function (x) { return x.e; });
    list.textContent = '';
    shown.forEach(function (e) {
      var item = document.createElement('li');
      var a = document.createElement('a');
      a.href = root + e.u;
      var b = document.createElement('b'); b.textContent = e.t;
      var sp = document.createElement('span'); sp.textContent = e.d;
      var tg = document.createElement('i'); tg.className = 'tag'; tg.style.fontStyle = 'normal'; tg.textContent = e.k;
      a.appendChild(b); a.appendChild(sp); a.appendChild(tg);
      item.appendChild(a);
      list.appendChild(item);
    });
    if (!shown.length && data) {
      var none = document.createElement('li');
      none.className = 'sdlg-none';
      none.textContent = 'Nothing matches "' + input.value + '". Try a shorter word, or another group.';
      list.appendChild(none);
    }
    status.textContent = shown.length + (shown.length === 1 ? ' result' : ' results') + (group === 'All' ? '' : ' in ' + group);
    mark();
  }

  function mark() {
    Array.prototype.forEach.call(list.children, function (x, i) {
      x.classList.toggle('on', i === at && shown.length > 0);
      if (i === at && x.scrollIntoView) x.scrollIntoView({ block: 'nearest' });
    });
  }

  function open() {
    if (!dlg) build();
    if (dlg.open) return;
    dlg.showModal();
    input.value = '';
    at = 0;
    load(render);
    input.focus();
  }

  btn.addEventListener('click', open);
  document.addEventListener('keydown', function (e) {
    var el = document.activeElement;
    var typing = el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);
    if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); open(); }
  });
})();
