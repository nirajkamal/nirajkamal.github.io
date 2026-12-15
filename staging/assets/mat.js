/* The mat (D97): moves section boundaries and ruled list lines onto grid rows,
 * and picks out each section boundary as a darker grid row.
 *
 * The grid rows are every --mat pixels from the top of .guides. For each
 * boundary, the gap to the next row is added to the element's top margin, in
 * page order, so the later ones see the earlier moves. Ruled list rows get a
 * height of whole cells, so every rule under them lands on a row as well.
 * Without this script the page reads the same, with the lines a little off.
 */
(function () {
  'use strict';
  var g = document.querySelector('.guides');
  if (!g || !window.ResizeObserver) return;

  var BOUNDS = 'main > section, main > .hero, main > header, main > .head, .footer';
  var RULED = '.lists ul';
  var ROWS = '.lists li';
  var busy = false, queued = false;

  function cell() { return parseFloat(getComputedStyle(g).getPropertyValue('--mat-cell')) || 25; }

  function lift(el, c, top) {
    el.style.marginTop = '';
    var m = parseFloat(getComputedStyle(el).marginTop) || 0;
    var y = el.getBoundingClientRect().top - top;
    var row = Math.ceil(y / c - 0.002) * c;
    var d = row - y;
    if (d > 0.01) el.style.marginTop = (m + d) + 'px';
    return row;
  }

  function run() {
    busy = true;
    var c = cell();
    var rows = document.querySelectorAll(ROWS);
    for (var i = 0; i < rows.length; i++) rows[i].style.minHeight = '';
    for (i = 0; i < rows.length; i++) {
      var h = rows[i].getBoundingClientRect().height;
      rows[i].style.minHeight = Math.ceil(h / c - 0.01) * c + 'px';
    }
    var old = g.querySelectorAll('b');
    for (i = 0; i < old.length; i++) g.removeChild(old[i]);
    var els = document.querySelectorAll(BOUNDS + ', ' + RULED);
    var top = g.getBoundingClientRect().top;
    for (i = 0; i < els.length; i++) {
      var y = lift(els[i], c, top);
      if (els[i].matches(BOUNDS) && y > c) {
        var b = document.createElement('b');
        b.style.top = y + 'px';
        g.appendChild(b);
      }
    }
    requestAnimationFrame(function () { busy = false; });
  }

  function later() {
    if (busy || queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; run(); });
  }

  new ResizeObserver(later).observe(document.body);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
  later();
})();
