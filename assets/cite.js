// Copy buttons for the cite block on paper pages. A button names the element to copy in
// data-copy. Clipboard first; if that is refused, the text is selected so Ctrl+C works.
(function () {
  function selectText(el) {
    var r = document.createRange();
    r.selectNodeContents(el);
    var s = window.getSelection();
    s.removeAllRanges();
    s.addRange(r);
  }
  function legacyCopy(el) {
    selectText(el);
    try { return document.execCommand('copy'); } catch (e) { return false; }
  }
  document.querySelectorAll('button[data-copy]').forEach(function (btn) {
    var label = btn.textContent;
    var status = document.createElement('span');
    status.className = 'visually-hidden';
    status.setAttribute('aria-live', 'polite');
    btn.after(status);
    var timer;
    btn.addEventListener('click', function () {
      var el = document.getElementById(btn.getAttribute('data-copy'));
      if (!el) return;
      var text = el.textContent.trim();
      var done = function (ok) {
        if (!ok) selectText(el);
        btn.textContent = ok ? 'Copied' : 'Selected';
        btn.classList.toggle('is-done', ok);
        status.textContent = ok ? 'Copied to the clipboard.' : 'Text selected. Press Control C to copy.';
        clearTimeout(timer);
        timer = setTimeout(function () { btn.textContent = label; btn.classList.remove('is-done'); status.textContent = ''; }, 1800);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(legacyCopy(el)); });
      } else {
        done(legacyCopy(el));
      }
    });
  });
})();
