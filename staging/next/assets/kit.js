/* Explainer kit, draft v1. Shared by every visual post.
 *
 *   Kit.reduced                  true when the reader asked for reduced motion
 *   Kit.el(tag, attrs, kids)     HTML element helper
 *   Kit.svg(tag, attrs, kids)    SVG element helper
 *   Kit.scrolly(root, onStep)    scroll-driven steps  -> { go(i), index() }
 *   Kit.player(host, opts)       prev / play / next   -> { go(i), play(), pause(), index() }
 *   Kit.trace(pre, source)       code excerpt         -> { on(lines) }
 *   Kit.lerp, Kit.clamp, Kit.ease
 *
 * A post normally has ONE piece of state (the step index). Scrolling and the
 * player both set it, and one render(step) function redraws the figure.
 */
(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';

  function setAttrs(node, attrs) {
    if (!attrs) return;
    Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'text') node.textContent = v;
      else if (k === 'html') node.innerHTML = v;
      else if (k === 'class') node.setAttribute('class', v);
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v);
    });
  }

  function addKids(node, kids) {
    if (kids === null || kids === undefined) return;
    (Array.isArray(kids) ? kids : [kids]).forEach(function (k) {
      if (k === null || k === undefined) return;
      node.appendChild(typeof k === 'string' ? document.createTextNode(k) : k);
    });
  }

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    setAttrs(n, attrs);
    addKids(n, kids);
    return n;
  }

  function svg(tag, attrs, kids) {
    var n = document.createElementNS(SVG_NS, tag);
    setAttrs(n, attrs);
    addKids(n, kids);
    return n;
  }

  function clamp(x, a, b) {
    return Math.max(a, Math.min(b, x));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function ease(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Scroll-driven steps.
   * root holds elements with class "step". The step nearest the middle of
   * the viewport becomes active and onStep(index, element) is called. */
  function scrolly(root, onStep) {
    var steps = Array.prototype.slice.call(root.querySelectorAll('.step'));
    var current = -1;

    function activate(i) {
      i = clamp(i, 0, steps.length - 1);
      if (i === current) return;
      current = i;
      steps.forEach(function (s, k) {
        s.classList.toggle('is-active', k === i);
      });
      if (say) fillSay(i);
      if (onStep) onStep(i, steps[i]);
    }

    var stage = root.querySelector('.stage');

    // scrolly--card: the figure card carries the words of the active step, so
    // the picture and its sentence are read in one place. The steps stay in the
    // page (for scrolling and for screen readers) but are not painted.
    var say = null;
    if (stage && root.classList.contains('scrolly--card')) {
      say = el('div', { class: 'stage-say', 'aria-hidden': 'true' });
      stage.insertBefore(say, stage.firstChild);
    }

    function fillSay(i) {
      var st = steps[i];
      var title = root.querySelector('.sec-title');
      var n = st.querySelector('.step-n');
      var h = st.querySelector('h3');
      say.textContent = '';
      if (title) say.appendChild(el('span', { class: 'say-sec', text: title.textContent }));
      var head = el('div', { class: 'say-head' });
      if (n) head.appendChild(el('b', { class: 'say-n', text: n.textContent }));
      if (h) head.appendChild(el('span', { class: 'say-h', text: h.textContent }));
      say.appendChild(head);
      Array.prototype.forEach.call(st.querySelectorAll('p'), function (para) {
        var c = para.cloneNode(true);
        c.removeAttribute('id');
        say.appendChild(c);
      });
      var dots = el('div', { class: 'say-dots' });
      steps.forEach(function (x, k) { dots.appendChild(el('i', { class: k === i ? 'on' : null })); });
      say.appendChild(dots);
    }

    function pick() {
      var mid = window.innerHeight * 0.5;
      // On small screens the figure is stuck to the top and covers the middle
      // of the viewport, so measure against the middle of the space below it.
      if (stage && window.innerWidth <= 860) {
        var sb = stage.getBoundingClientRect().bottom;
        if (sb > 0 && sb < window.innerHeight) mid = (sb + window.innerHeight) / 2;
      }
      var best = 0;
      var bestD = Infinity;
      steps.forEach(function (s, k) {
        var r = s.getBoundingClientRect();
        var d = Math.abs(r.top + Math.min(r.height, 160) / 2 - mid);
        if (d < bestD) {
          bestD = d;
          best = k;
        }
      });
      activate(best);
    }

    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        ticking = false;
        pick();
      });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    pick();

    return {
      go: function (i) {
        var s = steps[clamp(i, 0, steps.length - 1)];
        if (s) s.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
      },
      index: function () {
        return current;
      },
      count: steps.length
    };
  }

  var ICON = {
    prev: 'M10 3 5 8l5 5',
    next: 'm6 3 5 5-5 5',
    play: 'M5 3v10l8-5z',
    pause: 'M5 3v10M11 3v10'
  };

  function icon(name) {
    return svg('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true' }, svg('path', { d: ICON[name] }));
  }

  /* Step player: previous, play or pause, next, a scrubber and a readout.
   * opts: { count, onStep(i), interval (ms, default 700), label(i) -> string, loop } */
  function player(host, opts) {
    var count = opts.count;
    var i = 0;
    var timer = null;

    var bPrev = el('button', { type: 'button', 'aria-label': 'Previous step' }, icon('prev'));
    var bPlay = el('button', { type: 'button', 'aria-label': 'Play' }, icon('play'));
    var bNext = el('button', { type: 'button', 'aria-label': 'Next step' }, icon('next'));
    var range = el('input', { type: 'range', min: 0, max: Math.max(0, count - 1), step: 1, value: 0, 'aria-label': 'Step' });
    var out = el('output');

    host.classList.add('player');
    addKids(host, [bPrev, bPlay, bNext, range, out]);

    function paint() {
      range.value = i;
      bPrev.disabled = i <= 0;
      bNext.disabled = i >= count - 1;
      out.textContent = opts.label ? opts.label(i) : i + 1 + ' / ' + count;
    }

    function go(n, silent) {
      i = clamp(n, 0, count - 1);
      paint();
      if (!silent && opts.onStep) opts.onStep(i);
    }

    function pause() {
      if (timer) window.clearInterval(timer);
      timer = null;
      bPlay.replaceChildren(icon('play'));
      bPlay.setAttribute('aria-label', 'Play');
    }

    function play() {
      if (timer) return;
      if (i >= count - 1) go(0);
      bPlay.replaceChildren(icon('pause'));
      bPlay.setAttribute('aria-label', 'Pause');
      timer = window.setInterval(function () {
        if (i >= count - 1) {
          if (opts.loop) go(0);
          else pause();
          return;
        }
        go(i + 1);
      }, opts.interval || 700);
    }

    bPrev.addEventListener('click', function () {
      pause();
      go(i - 1);
    });
    bNext.addEventListener('click', function () {
      pause();
      go(i + 1);
    });
    bPlay.addEventListener('click', function () {
      if (timer) pause();
      else play();
    });
    range.addEventListener('input', function () {
      pause();
      go(parseInt(range.value, 10));
      keepInView();
    });
    // a keyboard reader must see the control they are moving
    function keepInView() {
      var r = range.getBoundingClientRect();
      if (r.top < 0 || r.bottom > window.innerHeight) range.scrollIntoView({ block: 'center' });
    }
    range.addEventListener('focus', keepInView);

    paint();

    return {
      go: go,
      play: play,
      pause: pause,
      index: function () {
        return i;
      },
      setCount: function (n) {
        count = n;
        range.max = Math.max(0, n - 1);
        go(Math.min(i, n - 1), true);
      }
    };
  }

  /* Code excerpt with a moving "currently executing" highlight.
   * pre: a <pre class="trace"> element. source: the code as a string.
   * on(lines): 1-based line number, or an array of them, or null for none. */
  function trace(pre, source) {
    pre.classList.add('trace');
    pre.replaceChildren();
    var lines = source.replace(/\n$/, '').split('\n').map(function (text) {
      var span = el('span', { class: 'ln', text: text === '' ? ' ' : text });
      pre.appendChild(span);
      return span;
    });

    return {
      on: function (which) {
        var set = which === null || which === undefined ? [] : Array.isArray(which) ? which : [which];
        lines.forEach(function (span, k) {
          span.classList.toggle('is-on', set.indexOf(k + 1) !== -1);
        });
      },
      lines: lines
    };
  }

  window.Kit = {
    reduced: reduced,
    el: el,
    svg: svg,
    clamp: clamp,
    lerp: lerp,
    ease: ease,
    scrolly: scrolly,
    player: player,
    trace: trace
  };
})();
