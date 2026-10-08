/* Accounts + admin gate. Client-side demo: users, session and the bet log all live in this
   browser's localStorage. Google login decodes the identity token in the browser for demo
   purposes only — a real deployment must verify it on a server before trusting it. */
(function () {
  var UK = 'rollbet_users_v1', SK = 'rollbet_session_v1', BK = 'rollbet_betlog_v1';
  function rj(k, fb) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? fb : v; } catch (e) { return fb; } }
  function wj(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function users() { return rj(UK, {}); }
  function saveUsers(u) { wj(UK, u); }
  function fl(n) { return Math.floor(n * 100 + 1e-9) / 100; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ini(s) { return (s || '?').trim().slice(0, 2).toUpperCase(); }
  function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'player'; }

  var ROLE_RANK = { owner: 100, manager: 80, srmod: 60, mod: 40, helper: 20, user: 0 }, ROLE_LABEL = { owner: 'Owner', manager: 'Manager', srmod: 'Sr. Mod', mod: 'Mod', helper: 'Helper', user: 'Player' };
  function roleOf(u) { if (!u) return 'user'; if (u.role && ROLE_RANK[u.role] !== undefined) return u.role; return u.admin ? 'owner' : 'user'; }
  function current() {
    var u = users(), id = localStorage.getItem(SK), x = (id && u[id]) || null;
    if (x && x.banned && x.banUntil && Date.now() > x.banUntil) { x.banned = false; x.banUntil = 0; x.banReason = ''; saveUsers(u); }
    return x;
  }
  function isStaff() { var u = current(); return !!(u && roleOf(u) !== 'user' && !u.banned); }
  function isAdmin() { return isStaff(); }
  function banMsg(u) { return 'Your account is suspended' + (u.banReason ? ': ' + u.banReason : '') + (u.banUntil ? ' (until ' + new Date(u.banUntil).toLocaleString() + ')' : '') + '.'; }
  function deviceInfo() {
    var ua = navigator.userAgent || '', br = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Other',
      os = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'Other', tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    var raw = [ua, navigator.language, tz, screen.width + 'x' + screen.height, navigator.hardwareConcurrency || 0, navigator.platform || ''].join('|'), h = 0, i; for (i = 0; i < raw.length; i++) h = (h * 31 + raw.charCodeAt(i)) >>> 0;
    return { br: br, os: os, tz: tz, lang: navigator.language || '', scr: screen.width + 'x' + screen.height, mobile: /Mobi|Android|iPhone/.test(ua) ? 1 : 0, fp: h.toString(16) };
  }

  function avatarHTML(u, size) {
    size = size || 30;
    if (u && u.avatar) return '<img src="' + u.avatar + '" alt="" style="width:' + size + 'px;height:' + size + 'px;border-radius:50%;object-fit:cover">';
    return '<img src="img/avatar.png" alt="" style="width:' + size + 'px;height:' + size + 'px;border-radius:50%;object-fit:cover;background:#1c3a63">';
  }
  /* level / xp: level n needs n*n*2500 total wagered gems */
  function xpInfo(u) { var x = (u && u.xp) || 0, lv = Math.floor(Math.sqrt(x / 2500)), cur = lv * lv * 2500, nxt = (lv + 1) * (lv + 1) * 2500; return { lv: lv, p: Math.max(0, Math.min(1, (x - cur) / (nxt - cur))), x: x, need: nxt - x }; }

  function login(p) {
    var u = users(), ex = u[p.id], dev = deviceInfo();
    var hasStaff = Object.keys(u).some(function (k) { return roleOf(u[k]) !== 'user'; }), now = Date.now(), rec;
    if (ex) { rec = {}; Object.keys(ex).forEach(function (k) { rec[k] = ex[k]; }); rec.name = p.name || ex.name; rec.email = p.email || ex.email; rec.avatar = p.avatar || ex.avatar; rec.lastLogin = now; rec.logins = (ex.logins || 0) + 1; rec.dev = dev; rec.fp = dev.fp; if (!rec.role) rec.role = roleOf(ex); }
    else rec = { id: p.id, name: p.name, email: p.email || '', avatar: p.avatar || '', provider: p.provider, role: hasStaff ? 'user' : 'owner', admin: !hasStaff, banned: false, bal: (window.RBCFG ? RBCFG.get('startBalance', 500000) : 500000), createdAt: now, lastLogin: now, logins: 1, dev: dev, fp: dev.fp };
    rec.admin = roleOf(rec) !== 'user';
    if (rec.banned && rec.banUntil && now > rec.banUntil) { rec.banned = false; rec.banUntil = 0; rec.banReason = ''; }
    u[rec.id] = rec; saveUsers(u); localStorage.setItem(SK, rec.id);
    if (!ex) econ('signup', rec.bal, 'Starting balance', rec.id, rec.name);
    refresh(); closeLogin();
    if (rec.banned) { toast(banMsg(rec)); return rec; }
    toast('Welcome, ' + rec.name + (roleOf(rec) !== 'user' ? ' (' + ROLE_LABEL[roleOf(rec)] + ')' : '') + '!');
    if (pending) { location.hash = '#' + pending; pending = null; } else if (window.RB) RB.route();
    return rec;
  }
  function logout() { localStorage.removeItem(SK); refresh(); toast('Logged out.'); location.hash = ''; if (window.RB) RB.route(); }
  function bal() { var u = current(); return u ? u.bal : 0; }
  function setBal(n) { var u = current(); if (!u) return; var us = users(); us[u.id].bal = fl(Math.max(0, n)); saveUsers(us); refresh(); }
  function setUserBal(id, n) { var us = users(); if (!us[id]) return; us[id].bal = fl(Math.max(0, n)); saveUsers(us); if (current() && current().id === id) refresh(); }
  function setAdmin(id, on) { var us = users(); if (us[id]) { us[id].admin = !!on; us[id].role = on ? 'owner' : 'user'; saveUsers(us); } }
  function patchUser(id, patch) { var us = users(); if (!us[id]) return null; Object.keys(patch).forEach(function (k) { if (patch[k] === undefined) delete us[id][k]; else us[id][k] = patch[k]; }); if (patch.role !== undefined) us[id].admin = roleOf(us[id]) !== 'user'; saveUsers(us); if (current() && current().id === id) refresh(); return us[id]; }
  function getUser(id) { return users()[id] || null; }
  var EK = 'rollbet_econ_v1';
  function econ(type, amount, note, uid, name) { var u = current(), log = rj(EK, []); log.unshift({ t: Date.now(), uid: uid || (u && u.id) || '', name: name || (u && u.name) || '', type: type, amount: fl(amount), note: note || '' }); if (log.length > 3000) log.length = 3000; wj(EK, log); }
  var _rigFlag = false;
  function rigFor(game) {
    var u = current(); if (!u || !u.rig) return null; var r = u.rig, now = Date.now(), out = null;
    if (!r.mode || r.mode === 'off') return null;
    if (r.until && now > r.until) { patchUser(u.id, { rig: undefined }); return null; }
    if (r.games && r.games.length && r.games.indexOf(game) < 0) return null;
    if (r.mode === 'win' || r.mode === 'lose') out = r.mode; else if (r.mode === 'luck') { var p = Math.abs(+r.luck || 0) / 100; if (Math.random() < p) out = (+r.luck > 0 ? 'win' : 'lose'); }
    if (!out) return null;
    var us = users(), rr = us[u.id].rig; rr.used = (rr.used || 0) + 1; if (rr.charges > 0) { rr.charges--; if (rr.charges <= 0) rr.mode = 'off'; } saveUsers(us);
    _rigFlag = true; return out;
  }
  function setBanned(id, on) { var us = users(); if (us[id]) { us[id].banned = !!on; saveUsers(us); } }
  function deleteUser(id) { var us = users(); delete us[id]; saveUsers(us); if (current() && current().id === id) logout(); }

  function record(game, bet, mult, payout) {
    var u = current(); if (!u) return;
    var log = rj(BK, []), ent = { t: Date.now(), uid: u.id, name: u.name, game: game, bet: fl(bet), mult: fl(mult), payout: fl(payout) }; if (_rigFlag) { ent.rig = 1; _rigFlag = false; }
    log.unshift(ent);
    if (log.length > 3000) log.length = 3000; wj(BK, log);
    var us = users(); if (us[u.id]) { us[u.id].xp = fl((us[u.id].xp || 0) + (+bet || 0)); saveUsers(us); }
    try { refresh(); } catch (e) {}
  }
  function betlog() { return rj(BK, []); }
  function clearBetLog() { wj(BK, []); }
  function resetAll() { localStorage.removeItem(UK); localStorage.removeItem(SK); localStorage.removeItem(BK); localStorage.removeItem(EK); localStorage.removeItem('rollbet_audit_v1'); refresh(); toast('All account data cleared.'); location.hash = ''; if (window.RB) RB.route(); }

  function toast(t) {
    var e = document.getElementById('toast'); if (!e) { document.body.insertAdjacentHTML('beforeend', '<div id="toast" role="status"></div>'); e = document.getElementById('toast'); }
    e.textContent = t; e.className = 'show'; clearTimeout(toast.t); toast.t = setTimeout(function () { e.className = ''; }, 2400);
  }

  var pending = null;
  function openLogin(target) {
    pending = target || null;
    var dlg = document.getElementById('login-dlg'); if (!dlg) return;
    renderGoogle();
    // If no client ID set yet, show the quick-setup form instead of just an error
    var cid = RBCFG.get('login.googleClientId', '');
    var setup = document.getElementById('lg-setup');
    if (setup) setup.hidden = !!cid;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  function closeLogin() { var dlg = document.getElementById('login-dlg'); if (dlg && dlg.open) dlg.close(); }

  function b64url(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(atob(s).split('').map(function (c) { return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2); }).join('')); }
  window.__onGoogleLogin = function (resp) {
    try {
      var payload = JSON.parse(b64url(resp.credential.split('.')[1]));
      login({ id: 'g_' + payload.sub, name: payload.name || payload.email, email: payload.email, avatar: payload.picture, provider: 'google' });
    } catch (e) { toast('Google sign-in failed. Please try again.'); }
  };
  var gRendered = false;
  function renderGoogle() {
    var box = document.getElementById('g-btn'), note = document.getElementById('g-note'), cid = RBCFG.get('login.googleClientId', '');
    if (!box) return;
    if (!cid) { box.innerHTML = ''; note.textContent = 'Google sign-in needs a Client ID — an admin can add one in the Admin Panel under Settings.'; return; }
    note.textContent = '';
    if (!window.google || !google.accounts || !google.accounts.id) { box.innerHTML = '<div class="sub" style="text-align:center">Loading Google Sign-In…</div>'; return; }
    if (!gRendered || renderGoogle.cid !== cid) {
      google.accounts.id.initialize({ client_id: cid, callback: window.__onGoogleLogin });
      box.innerHTML = ''; google.accounts.id.renderButton(box, { theme: 'filled_black', size: 'large', shape: 'pill', width: 280 });
      gRendered = true; renderGoogle.cid = cid;
    }
  }

  function refresh() {
    var u = current(), acct = document.getElementById('acct'); if (!acct) return;
    var bb = document.getElementById('bal-amt'); if (bb) { var p = fl(bal()).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).split('.'); bb.innerHTML = p[0] + '.<small>' + p[1] + '</small>'; }
    if (!u) {
      acct.innerHTML = '<button type="button" class="loginbtn" id="acct-open">Log In</button>';
      document.getElementById('acct-open').addEventListener('click', function () { openLogin(); });
    } else {
      var xi = xpInfo(u);
      acct.innerHTML = '<div class="acctwrap"><button type="button" class="user" id="acct-open" aria-haspopup="true" aria-expanded="false" aria-label="Account menu"><span class="pf-av">' + avatarHTML(u, 38) + '<i class="lv">' + xi.lv + '</i></span><span class="pf-nm"><b>' + esc(u.name) + '</b><i class="caret"></i></span><span class="xp" title="Level ' + xi.lv + ' \u00b7 ' + Math.round(xi.p * 100) + '% to level ' + (xi.lv + 1) + '"><i style="width:' + Math.max(xi.p * 100, xi.x > 0 ? 3 : 0) + '%"></i></span></button><div class="acctmenu" id="acct-menu" hidden>' +
        '<div class="am-h">' + avatarHTML(u, 38) + '<div><b>' + esc(u.name) + '</b><small>' + esc(u.provider === 'google' ? u.email : 'Demo account') + (roleOf(u) !== 'user' ? ' \u00b7 ' + ROLE_LABEL[roleOf(u)] : '') + '</small></div></div>' +
        '<div class="am-lv"><span>Level <b>' + xi.lv + '</b></span><span>' + fl(xi.need).toLocaleString('en-US') + ' gems to level ' + (xi.lv + 1) + '</span></div>' +
        (roleOf(u) !== 'user' ? '<a href="#admin">&#9881; Admin Panel</a>' : '') + '<button type="button" id="acct-logout">&#8630; Log Out</button></div></div>';
      document.getElementById('acct-open').addEventListener('click', function (e) { e.stopPropagation(); var m = document.getElementById('acct-menu'); m.hidden = !m.hidden; this.setAttribute('aria-expanded', String(!m.hidden)); });
      document.getElementById('acct-logout').addEventListener('click', logout);
    }
    var ann = document.getElementById('announce'), txt = RBCFG.get('announcement', '');
    if (ann) { ann.hidden = !txt; ann.textContent = txt; }
  }
  document.addEventListener('click', function (e) { var m = document.getElementById('acct-menu'); if (m && !m.hidden && !e.target.closest('.acctwrap')) m.hidden = true; });

  var GAMES = ['battles', 'crossroad', 'crash', 'blackjack', 'mines', 'jackpot', 'duels', 'upgrader', 'cases'];
  function guard() {
    var v = location.hash.slice(1).split('/')[0] || 'home';
    if (v === 'admin') { if (!isAdmin()) { toast('Admin access only.'); location.hash = ''; } return; }
    if (GAMES.indexOf(v) === -1) return;
    var u = current();
    if (!u) { openLogin(v); location.hash = ''; return; }
    if (u.banned) { toast(banMsg(u)); location.hash = ''; return; }
    if (!RBCFG.get('games.' + v, 1)) { toast('This game is temporarily disabled.'); location.hash = ''; return; }
  }
  window.addEventListener('hashchange', guard);

  function init() {
    var savecid = document.getElementById('lg-savecid');
    if (savecid) savecid.addEventListener('click', function () {
      var v = document.getElementById('lg-cid').value.trim();
      if (!v) return toast('Paste your Client ID first.');
      RBCFG.set('login.googleClientId', v);
      var setup = document.getElementById('lg-setup');
      if (setup) setup.hidden = true;
      toast('Client ID saved. Connecting to Google…');
      renderGoogle();
    });
    document.querySelectorAll('#login-dlg [data-close]').forEach(function (b) { b.addEventListener('click', closeLogin); });
    var dlg = document.getElementById('login-dlg'); if (dlg) dlg.addEventListener('click', function (e) { if (e.target === dlg) closeLogin(); });
    guard(); refresh();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.addEventListener('gsi-ready', renderGoogle);

  window.RBAuth = {
    users: function () { var u = users(); return Object.keys(u).map(function (k) { return u[k]; }).sort(function (a, b) { return b.createdAt - a.createdAt; }); },
    current: current, isAdmin: isAdmin, isStaff: isStaff, roleOf: roleOf, ROLE_RANK: ROLE_RANK, ROLE_LABEL: ROLE_LABEL, patchUser: patchUser, getUser: getUser, rigFor: rigFor, econ: econ, econLog: function () { return rj(EK, []); }, clearEcon: function () { wj(EK, []); }, avatarHTML: avatarHTML,
    login: login, logout: logout, bal: bal, setBal: setBal,
    setUserBal: setUserBal, setAdmin: setAdmin, setBanned: setBanned, deleteUser: deleteUser,
    record: record, betlog: betlog, clearBetLog: clearBetLog, resetAll: resetAll,
    openLogin: openLogin, closeLogin: closeLogin, refresh: refresh, toast: toast, esc: esc, ini: ini
  };
})();
