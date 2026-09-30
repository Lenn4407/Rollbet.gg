(function () {
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function f2(n) { return Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function toast(t) { if (window.RBAuth) RBAuth.toast(t); }
  function pc(n) { return '<span class="pc"><svg class="coin"><use href="#gem"/></svg>' + f2(n) + '</span>'; }
  var TAB = 'users';

  function V() {
    var s = document.querySelector('[data-view="admin"]');
    if (!s) return;
    if (!window.RBAuth || !RBAuth.isAdmin()) { s.innerHTML = '<div class="empty" style="padding:60px">Admin access only.</div>'; return; }
    var users = RBAuth.users(), log = RBAuth.betlog(), now = Date.now();
    var totalBets = log.length, totalWagered = log.reduce(function (a, r) { return a + r.bet; }, 0), totalPnl = log.reduce(function (a, r) { return a + r.payout; }, 0);
    var recent = log.filter(function (r) { return now - r.t < 604800000; }), byGame = {};
    log.forEach(function (r) { byGame[r.game] = (byGame[r.game] || 0) + 1; });
    var topGame = Object.keys(byGame).sort(function (a, b) { return byGame[b] - byGame[a]; })[0] || '-';
    var tabs = ['users', 'bets', 'settings', 'games'].map(function (t) { return '<button type="button" class="adtab ' + (TAB === t ? 'on' : '') + '" data-at="' + t + '">' + t[0].toUpperCase() + t.slice(1) + '</button>'; }).join('');
    var body = TAB === 'users' ? renderUsers(users) : TAB === 'bets' ? renderBets(log) : TAB === 'settings' ? renderSettings() : renderGames();
    s.innerHTML =
      '<div class="gt"><span class="t">&#9881; Admin Panel</span><span class="sp"></span><a class="bk" href="#" aria-label="Home">&#8592;</a></div>' +
      '<div class="adstats">' + [['Users', users.length], ['Total Bets', totalBets], ['Wagered', f2(totalWagered)], ['House P&L', f2(-totalPnl)], ['Active 7d', recent.length], ['Top Game', topGame]].map(function (x) { return '<div class="adstat"><div class="adsl">' + x[0] + '</div><div class="adsv">' + x[1] + '</div></div>'; }).join('') + '</div>' +
      '<div class="adtabs">' + tabs + '</div><div class="adbd">' + body + '</div>';
    attachEvents(s, users);
  }

  function renderUsers(users) {
    if (!users.length) return '<div class="empty">No registered users yet.</div>';
    return '<div class="adtbl"><div class="adr adh"><span>User</span><span>Provider</span><span>Balance</span><span>Joined</span><span>Status</span><span>Actions</span></div>' +
      users.map(function (u) {
        var d = new Date(u.createdAt || 0);
        return '<div class="adr">' +
          '<span class="adname">' + RBAuth.avatarHTML(u, 26) + esc(u.name) + (u.admin ? ' <i class="adpill adm">admin</i>' : '') + '</span>' +
          '<span><i class="adpill">' + esc(u.provider || 'local') + '</i></span>' +
          '<span>' + pc(u.bal || 0) + '</span>' +
          '<span>' + d.toLocaleDateString() + '</span>' +
          '<span><i class="adpill ' + (u.banned ? 'ban' : 'ok') + '">' + (u.banned ? 'Banned' : 'Active') + '</i></span>' +
          '<span class="adac">' +
            '<input type="number" class="inp adbal" data-uid="' + esc(u.id) + '" value="' + Math.round(u.bal || 0) + '" style="width:80px">' +
            '<button class="dk adsetbal" data-uid="' + esc(u.id) + '">Set Bal</button>' +
            '<button class="dk adtogadm" data-uid="' + esc(u.id) + '" data-adm="' + !!u.admin + '">' + (u.admin ? 'De-admin' : 'Make Admin') + '</button>' +
            '<button class="dk adtogban" data-uid="' + esc(u.id) + '" data-ban="' + !!u.banned + '">' + (u.banned ? 'Unban' : 'Ban') + '</button>' +
            '<button class="dk adkick" data-uid="' + esc(u.id) + '">Delete</button>' +
          '</span></div>';
      }).join('') + '</div>';
  }

  function renderBets(log) {
    if (!log.length) return '<div class="empty">No bets recorded yet.</div>';
    return '<div style="margin-bottom:12px;display:flex;gap:10px;align-items:center">' +
      '<button type="button" class="dk adclrlog">Clear Log</button>' +
      '<span class="lb2">' + log.length + ' bets</span></div>' +
      '<div class="adtbl"><div class="adr adh"><span>User</span><span>Game</span><span>Time</span><span>Bet</span><span>Mult</span><span>Payout</span></div>' +
      log.slice(0, 200).map(function (r) {
        var d = new Date(r.t);
        return '<div class="adr"><span>' + esc(r.name || r.uid || '?') + '</span><span>' + esc(r.game) + '</span><span>' + d.toLocaleString() + '</span><span>' + pc(r.bet) + '</span><span>' + Number(r.mult || 0).toFixed(2) + 'x</span><span class="' + (r.payout >= 0 ? 'up' : 'dn') + '">' + (r.payout >= 0 ? '+' : '') + f2(r.payout) + '</span></div>';
      }).join('') + '</div>';
  }

  function renderSettings() {
    var c = window.RBCFG;
    return '<div class="adform">' +
      fld('Announcement Banner (empty = off)', 'text', 'announcement', c.get('announcement', '')) +
      fld('Maintenance Message', 'text', 'maintenanceMsg', c.get('maintenanceMsg', "We're down for maintenance. Check back soon.")) +
      tog('Maintenance Mode', 'maintenance', c.get('maintenance', false)) +
      '<div class="lbl3" style="margin-top:18px">House Edges</div>' +
      fld('Mines Edge (0–1)', 'number', 'minesEdge', c.get('minesEdge', 0.9), '0', '1', '0.01') +
      fld('Crash Rate', 'number', 'crashRate', c.get('crashRate', 0.12), '0.01', '1', '0.01') +
      fld('Jackpot Fee (fraction kept)', 'number', 'jackpotFee', c.get('jackpotFee', 0.95), '0.5', '1', '0.01') +
      fld('Upgrader Max Win Chance %', 'number', 'upgraderEdge', c.get('upgraderEdge', 95), '1', '99', '1') +
      fld('Start Balance for New Users', 'number', 'startBalance', c.get('startBalance', 500000), '0', '', '1') +
      '<div class="lbl3" style="margin-top:18px">Google Sign-In</div>' +
      fld('Google OAuth Client ID', 'text', 'login.googleClientId', c.get('login.googleClientId', '') || '705243803455-6gu9hg1lg5dclev6alje2aerdasltsja.apps.googleusercontent.com') +
      '<div style="margin-top:18px;display:flex;gap:10px">' +
        '<button class="go2" id="ad-save">Save Settings</button>' +
        '<button class="dk" id="ad-reset" style="color:#ff9d8f">Factory Reset</button>' +
      '</div></div>';
  }

  function renderGames() {
    var names = { battles: 'Case Battles', crossroad: 'Crossroad', crash: 'Crash', blackjack: 'Blackjack', mines: 'Mines', jackpot: 'Jackpot', duels: 'Dice Duels', upgrader: 'Upgrader', towers: 'Towers', cases: 'Cases (Unbox)' };
    return '<div class="adform"><div class="lbl3">Enable / Disable Games</div>' +
      Object.keys(names).map(function (g) { return tog(names[g], 'games.' + g, window.RBCFG.get('games.' + g, 1)); }).join('') +
      '<div style="margin-top:16px"><button class="go2" id="ad-savegames">Save</button></div></div>';
  }

  function fld(label, type, key, val, min, max, step) {
    return '<label class="fld" style="margin-bottom:12px"><span style="color:#9fb6cc;font-size:11px;font-weight:800;text-transform:uppercase">' + label + '</span><input class="inp" type="' + type + '" data-cfgkey="' + key + '" value="' + esc(String(val)) + '"' + (min !== undefined ? ' min="' + min + '"' : '') + (max ? ' max="' + max + '"' : '') + (step ? ' step="' + step + '"' : '') + '></label>';
  }
  function tog(label, key, val) {
    return '<label style="display:flex;align-items:center;gap:14px;margin-bottom:12px;cursor:pointer"><span class="sw ' + (val ? 'on' : '') + ' adtgl" data-cfgkey="' + key + '" role="switch" aria-checked="' + (val ? 'true' : 'false') + '" tabindex="0"></span><span style="font-weight:800;font-size:13px">' + label + '</span></label>';
  }

  function attachEvents(s, users) {
    s.querySelectorAll('.adtab').forEach(function (b) { b.addEventListener('click', function () { TAB = b.dataset.at; V(); }); });
    s.querySelectorAll('.adsetbal').forEach(function (b) { b.addEventListener('click', function () { var inp = s.querySelector('.adbal[data-uid="' + b.dataset.uid + '"]'); RBAuth.setUserBal(b.dataset.uid, parseFloat(inp.value) || 0); toast('Balance updated.'); V(); }); });
    s.querySelectorAll('.adtogadm').forEach(function (b) { b.addEventListener('click', function () { RBAuth.setAdmin(b.dataset.uid, b.dataset.adm !== 'true'); toast('Admin updated.'); V(); }); });
    s.querySelectorAll('.adtogban').forEach(function (b) { b.addEventListener('click', function () { RBAuth.setBanned(b.dataset.uid, b.dataset.ban !== 'true'); toast('Ban status updated.'); V(); }); });
    s.querySelectorAll('.adkick').forEach(function (b) { b.addEventListener('click', function () { if (!confirm('Delete this user permanently?')) return; RBAuth.deleteUser(b.dataset.uid); toast('User deleted.'); V(); }); });
    var clr = s.querySelector('.adclrlog'); if (clr) clr.addEventListener('click', function () { if (!confirm('Clear entire bet log?')) return; RBAuth.clearBetLog(); toast('Log cleared.'); V(); });
    s.querySelectorAll('.adtgl').forEach(function (sw) {
      sw.addEventListener('click', function () { var on = sw.getAttribute('aria-checked') === 'true'; sw.setAttribute('aria-checked', String(!on)); sw.classList.toggle('on', !on); });
      sw.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sw.click(); } });
    });
    var save = s.querySelector('#ad-save');
    if (save) save.addEventListener('click', function () {
      s.querySelectorAll('[data-cfgkey]').forEach(function (el) {
        var k = el.dataset.cfgkey, v;
        if (el.classList.contains('adtgl')) v = el.getAttribute('aria-checked') === 'true';
        else v = el.type === 'number' ? (parseFloat(el.value) || 0) : el.value;
        RBCFG.set(k, v);
      });
      toast('Settings saved.'); if (window.RBApplyFlags) RBApplyFlags(); if (window.RBAuth) RBAuth.refresh(); V();
    });
    var sg = s.querySelector('#ad-savegames');
    if (sg) sg.addEventListener('click', function () {
      s.querySelectorAll('.adtgl').forEach(function (sw) { var k = sw.dataset.cfgkey; if (k && k.indexOf('games.') === 0) RBCFG.set(k, sw.getAttribute('aria-checked') === 'true' ? 1 : 0); });
      toast('Game settings saved.'); if (window.RBApplyFlags) RBApplyFlags(); V();
    });
    var rst = s.querySelector('#ad-reset');
    if (rst) rst.addEventListener('click', function () { if (!confirm('Delete ALL users, sessions and bets?')) return; RBAuth.resetAll(); V(); });
  }

  function register() { if (window.RB) { RB.V.admin = V; } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', register); else register();
  window.addEventListener('hashchange', function () { if (location.hash.slice(1) === 'admin') V(); });
  window.RBAdmin = { refresh: V };
})();
