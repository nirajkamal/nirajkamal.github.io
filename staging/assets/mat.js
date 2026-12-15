/* The mat (D97): moves section boundaries and ruled list lines onto grid rows,
 * and picks out each section boundary as a darker grid row.
 *
 * The grid rows are every --mat pixels from the top of .guides. For each
 * boundary, the gap to the next row is added to the element's top margin, in
 * page order, so the later ones see the earlier moves. Ruled list rows get a
 * height of whole cells, so every rule under them lands on a row as well.
 * Cards (D100) are boxes that share one line with each neighbour: each is
 * made a whole number of cells tall plus the one pixel it shares, and each
 * row of cards starts on a grid row.
 * Without this script the page reads the same, with the lines a little off.
 */
(function () {
  'use strict';
  var g = document.querySelector('.guides');
  if (!g || !window.ResizeObserver) return;

  var BOUNDS = 'main > section, main > .hero, main > header, main > .head, .footer';
  var RULED = '.fold, .lists ul, .tiles, .index, .proj, .intro > .mat';
  var ROWS = '.lists li';
  var CARDS = '.tiles > *, .index > *, .proj, .intro > .mat';
  var probe = document.createElement('i');
  probe.style.cssText = 'position:absolute;visibility:hidden;width:var(--mat-cell);height:0';
  var busy = false, queued = false;

  // the cell can be a calc() of the page width, so it is measured, not parsed
  function cell() {
    g.appendChild(probe);
    var w = probe.getBoundingClientRect().width;
    g.removeChild(probe);
    return w > 4 ? w : 25;
  }

  // Moves el down onto the next grid row. Its top margin can merge with the
  // bottom margin of the element before it; then only the larger of the two
  // counts, so the move starts from that one.
  function lift(el, c, top) {
    el.style.marginTop = '';
    var m = parseFloat(getComputedStyle(el).marginTop) || 0;
    var p = el.previousElementSibling;
    var pb = p ? parseFloat(getComputedStyle(p).marginBottom) || 0 : 0;
    if (m >= 0 && pb > m) m = pb;
    var y = el.getBoundingClientRect().top - top;
    var row = Math.ceil(y / c - 0.002) * c;
    var d = row - y;
    if (d > 0.01) {
      el.style.marginTop = (m + d) + 'px';
      var y2 = el.getBoundingClientRect().top - top;
      if (Math.abs(row - y2) > 0.01) el.style.marginTop = (m + d + row - y2) + 'px';
    }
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
    var cards = document.querySelectorAll(CARDS);
    for (i = 0; i < cards.length; i++) cards[i].style.minHeight = '';
    var hs = [];
    for (i = 0; i < cards.length; i++) hs.push(cards[i].getBoundingClientRect().height);
    for (i = 0; i < cards.length; i++) {
      if (!hs[i]) continue;
      cards[i].style.minHeight = Math.ceil((hs[i] - 1) / c - 0.01) * c + 1 + 'px';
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
    // a change that lands while this run is settling (an image or a font
    // arriving) is caught here, so the page never keeps stale moves
    var h0 = document.body.scrollHeight;
    requestAnimationFrame(function () {
      busy = false;
      if (document.body.scrollHeight !== h0) later();
    });
  }

  function later() {
    if (busy || queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; run(); });
  }

  new ResizeObserver(later).observe(document.body);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
  window.addEventListener('load', later);
  later();
})();
