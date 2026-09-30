(function () {
  var NAMES = {battles:'Battles',crossroad:'Crossroad',crash:'Crash',blackjack:'Blackjack',mines:'Mines',jackpot:'Jackpot',duels:'Duels',slide:'Slide',towers:'Towers',cases:'Cases'};
  var dlg = document.getElementById('game-dlg'), btn = document.getElementById('play-btn'), menu = document.getElementById('play-menu');
  function openGame(id, src) {
    dlg.querySelector('img').src = src || '';
    document.getElementById('dlg-title').textContent = NAMES[id] || id;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    menu.hidden = !menu.hidden; btn.setAttribute('aria-expanded', String(!menu.hidden));
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-game]');
    if (a && document.querySelector('[data-view="' + a.dataset.game + '"]')) { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); return; }
    if (a) {
      e.preventDefault(); menu.hidden = true; btn.setAttribute('aria-expanded', 'false');
      var img = a.querySelector('img');
      openGame(a.dataset.game, img && img.src);
    } else if (!menu.contains(e.target)) { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
  });
  document.getElementById('dlg-close').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  function route() {
    var v = location.hash.slice(1).split('/')[0];
    if (!document.querySelector('[data-view="' + v + '"]')) v = 'home';
    document.querySelectorAll('[data-view]').forEach(function (s) { s.hidden = s.dataset.view !== v; });
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route); route();
  function applyFlags() {
    if (!window.RBCFG) return;
    document.querySelectorAll('[data-game]').forEach(function (a) {
      var on = !!RBCFG.get('games.' + a.dataset.game, 1);
      a.classList.toggle('off', !on); a.title = on ? '' : 'Temporarily disabled';
    });
  }
  window.RBApplyFlags = applyFlags; applyFlags();
})();
