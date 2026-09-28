/* Hides the loader once the page has fully loaded (and at least data-min-time ms have passed). */
(function () {
  var el = document.getElementById('page-loader');
  if (!el) return;
  var MIN_TIME = parseInt(el.getAttribute('data-min-time') || '2000', 10);
  var start = Date.now();
  var text = el.getAttribute('data-text');
  if (text) el.querySelector('.brand').textContent = text;
  document.documentElement.style.overflow = 'hidden';
  function finish() {
    var wait = Math.max(0, MIN_TIME - (Date.now() - start));
    setTimeout(function () {
      el.classList.add('done');
      document.documentElement.style.overflow = '';
      document.dispatchEvent(new Event('loader:done'));
      setTimeout(function () { el.remove(); }, 900);
    }, wait);
  }
  if (document.readyState === 'complete') finish();
  else window.addEventListener('load', finish);
})();
