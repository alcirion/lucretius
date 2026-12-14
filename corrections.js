/* On-page correction mode for the De Rerum Natura translation.
   Edits are kept in this browser (localStorage); nothing is sent anywhere.
   Use Copy list or Download to get the corrections. */
(function () {
  var KEY = 'lucretius-corrections';
  var m = /lucretius_ch(\d+)\.html/.exec(location.pathname);
  var book = m ? parseInt(m[1], 10) : null;
  var editing = false;

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function clean(s) { return s.replace(/\s+/g, ' ').trim(); }
  function verses() { return Array.prototype.slice.call(document.querySelectorAll('.verse')); }
  function numOf(p) { var n = p.querySelector('.num'); return n ? clean(n.textContent) : ''; }

  var css = document.createElement('style');
  css.textContent =
    'body{padding-bottom:5.5rem !important}' +
    '#corr-bar{position:fixed;left:0;right:0;bottom:0;z-index:50;background:#fff;border-top:1px solid #e0ddd6;box-shadow:0 -2px 8px rgba(0,0,0,.06);padding:.6rem 1rem;display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;justify-content:center;font-family:"Source Sans 3",system-ui,sans-serif;font-size:.9rem;color:#5c5c5c}' +
    '#corr-bar button{font-family:inherit;font-size:.9rem;font-weight:600;padding:.4rem .9rem;border:1px solid #e0ddd6;background:#fff;color:#2c3e50;border-radius:6px;cursor:pointer}' +
    '#corr-bar button:hover{background:#f0eeea}' +
    '#corr-bar button.on{background:#2c3e50;color:#fff;border-color:#2c3e50}' +
    '#corr-bar .hint{flex-basis:100%;text-align:center;font-size:.8rem}' +
    'body.corr-editing .verse .eng{outline:1px dashed #b8a06a;background:#fffbea;cursor:text;border-radius:4px}' +
    '.verse .eng.corrected{box-shadow:inset 3px 0 0 #5a3b5c;padding-left:.5rem !important}';
  document.head.appendChild(css);

  var bar = document.createElement('div');
  bar.id = 'corr-bar';
  bar.innerHTML =
    (book ? '<button type="button" id="corr-toggle" title="Click English lines to edit them">✎ Edit translation: off</button>' : '') +
    '<span id="corr-count"></span>' +
    '<button type="button" id="corr-copy">Copy list</button>' +
    '<button type="button" id="corr-dl">Download</button>' +
    '<button type="button" id="corr-clear">Clear</button>' +
    '<span class="hint" id="corr-hint"></span>';
  document.body.appendChild(bar);

  function count() { return Object.keys(load()).length; }
  function refresh() {
    var n = count();
    document.getElementById('corr-count').textContent = n + (n === 1 ? ' correction' : ' corrections') + ' saved in this browser';
    var t = document.getElementById('corr-toggle');
    if (t) { t.textContent = '✎ Edit translation: ' + (editing ? 'on' : 'off'); t.className = editing ? 'on' : ''; }
    document.getElementById('corr-hint').textContent = editing
      ? 'Click an English line, change it, press Enter to save (Esc cancels).' : '';
  }
  function markCorrected() {
    var o = load();
    verses().forEach(function (p, i) {
      var e = p.querySelector('.eng'); if (e) e.classList.toggle('corrected', !!o[book + '.' + (i + 1)]);
    });
  }
  function applySaved() {
    if (!book) return;
    var o = load();
    verses().forEach(function (p, i) {
      var e = p.querySelector('.eng'); if (!e) return;
      e.dataset.text = clean(e.textContent);
      var r = o[book + '.' + (i + 1)];
      if (r && (e.dataset.text === r.old || e.dataset.text === r['new'])) { e.textContent = r['new']; e.dataset.text = r['new']; }
    });
    markCorrected();
  }
  function commit(e) {
    var p = e.closest('.verse'), idx = verses().indexOf(p) + 1;
    var txt = clean(e.textContent);
    if (!txt) { e.textContent = e.dataset.text; return; }
    if (txt === e.dataset.text) { e.textContent = txt; return; }
    var o = load(), key = book + '.' + idx, rec = o[key];
    var base = rec ? rec.old : e.dataset.text;
    if (txt === base) delete o[key];
    else o[key] = { book: book, idx: idx, line: numOf(p), old: base, 'new': txt };
    e.dataset.text = txt; e.textContent = txt; save(o); markCorrected(); refresh();
  }
  function setEditing(on) {
    editing = on;
    document.body.classList.toggle('corr-editing', on);
    document.querySelectorAll('.verse .eng').forEach(function (e) {
      if (on) {
        try { e.contentEditable = 'plaintext-only'; if (e.contentEditable !== 'plaintext-only') e.contentEditable = 'true'; }
        catch (x) { e.contentEditable = 'true'; }
      } else { e.removeAttribute('contenteditable'); }
    });
    refresh();
  }
  function isEng(e) { return editing && e.classList && e.classList.contains('eng'); }
  document.addEventListener('focusout', function (ev) { if (isEng(ev.target)) commit(ev.target); });
  document.addEventListener('keydown', function (ev) {
    var e = ev.target; if (!isEng(e)) return;
    if (ev.key === 'Enter') { ev.preventDefault(); e.blur(); }
    else if (ev.key === 'Escape') { ev.preventDefault(); e.textContent = e.dataset.text; e.blur(); }
  });
  document.addEventListener('paste', function (ev) {
    if (!isEng(ev.target)) return;
    ev.preventDefault();
    document.execCommand('insertText', false, clean((ev.clipboardData || window.clipboardData).getData('text')));
  });
  document.addEventListener('click', function (ev) { if (ev.target.id === 'corr-toggle') setEditing(!editing); });

  function exportText() {
    var o = load(), list = Object.keys(o).map(function (k) { return o[k]; });
    list.sort(function (a, b) { return a.book - b.book || a.idx - b.idx; });
    var out = ['DE RERUM NATURA TRANSLATION CORRECTIONS', 'Format: BOOK.LINE (#position on page) / "-" old text / "+" new text', ''];
    list.forEach(function (r) {
      out.push(r.book + '.' + r.line + ' (#' + r.idx + ')');
      out.push('- ' + r.old);
      out.push('+ ' + r['new']);
      out.push('');
    });
    return out.join('\n');
  }
  document.getElementById('corr-copy').onclick = function () {
    if (!count()) { alert('No corrections yet.'); return; }
    var t = exportText();
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); alert('Copied.'); } catch (e) { alert('Copy failed; use Download instead.'); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { alert('Copied.'); }, fallback);
    else fallback();
  };
  document.getElementById('corr-dl').onclick = function () {
    if (!count()) { alert('No corrections yet.'); return; }
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([exportText()], { type: 'text/plain' }));
    a.download = 'lucretius-corrections.txt';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  };
  document.getElementById('corr-clear').onclick = function () {
    if (!count()) return;
    if (confirm('Discard all saved corrections? Download or copy them first if you want to keep them.')) {
      try { localStorage.removeItem(KEY); } catch (e) {}
      location.reload();
    }
  };
  function init() { applySaved(); refresh(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
