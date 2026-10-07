/* Accounts + role-based admin gate. Client-side demo: users, session, audit data and
   bet history live in this browser's localStorage. A production deployment must move
   authentication, permissions, balances and game outcomes to a trusted server. */
(function () {
  var UK = 'rollbet_users_v1', SK = 'rollbet_session_v1', BK = 'rollbet_betlog_v1', AK = 'rollbet_audit_v1';
  var ROLES = ['player', 'helper', 'mod', 'sr_mod', 'manager', 'owner'];
  var RANK = { player: 0, helper: 1, mod: 2, sr_mod: 3, manager: 4, owner: 5 };
  var PERMS = {
    owner: ['*'],
    manager: ['admin.dashboard', 'players.view', 'players.intel', 'players.notes', 'players.flags', 'players.moderate', 'players.balance', 'stats.view', 'bets.view', 'games.manage', 'test.manage', 'staff.view', 'staff.roles', 'audit.view', 'settings.manage'],
    sr_mod: ['admin.dashboard', 'players.view', 'players.intel', 'players.notes', 'players.flags', 'players.moderate', 'stats.view', 'bets.view'],
    mod: ['admin.dashboard', 'players.view', 'players.intel', 'players.notes', 'players.flags', 'players.moderate', 'bets.view'],
    helper: ['admin.dashboard', 'players.view', 'players.intel', 'players.notes'],
    player: []
  };

  function rj(k, fb) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? fb : v; } catch (e) { return fb; } }
  function wj(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function roleOf(u) { if (!u) return 'player'; if (ROLES.indexOf(u.role) > -1) return u.role; return u.admin ? 'owner' : 'player'; }
  function normalize(u) { if (!u) return u; u.role = roleOf(u); u.admin = u.role !== 'player'; if (u.bal == null) u.bal = 0; if (u.createdAt == null) u.createdAt = Date.now(); return u; }
  function usersObj() { var o = rj(UK, {}); Object.keys(o).forEach(function (k) { normalize(o[k]); }); return o; }
  function saveUsers(u) { wj(UK, u); }
  function fl(n) { return Math.floor((Number(n) || 0) * 100 + 1e-9) / 100; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>\"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ini(s) { return (s || '?').trim().slice(0, 2).toUpperCase(); }

  function current() { var u = usersObj(), id = localStorage.getItem(SK); return (id && u[id]) || null; }
  function isStaff() { var u = current(); return !!(u && roleOf(u) !== 'player' && !u.banned); }
  function isAdmin() { return isStaff(); }
  function can(permission, u) {
    u = u || current(); if (!u || u.banned) return false;
    var p = PERMS[roleOf(u)] || [];
    return p.indexOf('*') > -1 || p.indexOf(permission) > -1;
  }
  function canManageRole(actorRole, targetRole, newRole) {
    actorRole = actorRole || 'player'; targetRole = targetRole || 'player'; newRole = newRole || targetRole;
    if (actorRole === 'owner') return true;
    if (actorRole !== 'manager') return false;
    return RANK[targetRole] < RANK.manager && RANK[newRole] < RANK.manager;
  }
  function ownerCount(us) { var n = 0; Object.keys(us).forEach(function (k) { if (roleOf(us[k]) === 'owner') n++; }); return n; }
  function canManageTarget(actor, target) { if (!actor || !target) return false; var ar = roleOf(actor), tr = roleOf(target); return ar === 'owner' || RANK[ar] > RANK[tr]; }

  function audit(action, target, detail) {
    var a = current(), log = rj(AK, []);
    log.unshift({ t: Date.now(), actorId: a ? a.id : 'system', actor: a ? a.name : 'System', actorRole: a ? roleOf(a) : 'system', action: action, target: target || '', detail: detail || '' });
    if (log.length > 500) log.length = 500; wj(AK, log);
  }
  function auditlog() { return rj(AK, []); }
  function clearAudit() { var a = current(); if (!a || roleOf(a) !== 'owner') return false; wj(AK, []); audit('audit.clear', '', 'Audit log cleared'); return true; }

  function avatarHTML(u, size) {
    size = size || 30;
    if (u && u.avatar) return '<img src="' + esc(u.avatar) + '" alt="" style="width:' + size + 'px;height:' + size + 'px;border-radius:50%;object-fit:cover">';
    return '<img src="img/avatar.png" alt="" style="width:' + size + 'px;height:' + size + 'px;border-radius:50%;object-fit:cover;background:#1c3a63">';
  }
  function xpInfo(u) { var x = (u && u.xp) || 0, lv = Math.floor(Math.sqrt(x / 2500)), cur = lv * lv * 2500, nxt = (lv + 1) * (lv + 1) * 2500; return { lv: lv, p: Math.max(0, Math.min(1, (x - cur) / (nxt - cur))), x: x, need: nxt - x }; }

  function login(p) {
    var us = usersObj(), ex = us[p.id], hasOwner = Object.keys(us).some(function (k) { return roleOf(us[k]) === 'owner'; });
    var rec;
    if (ex) {
      rec = {};
      Object.keys(ex).forEach(function (k) { rec[k] = ex[k]; });
      rec.name = p.name || rec.name; rec.email = p.email || rec.email; rec.avatar = p.avatar || rec.avatar; rec.provider = rec.provider || p.provider;
    } else {
      rec = { id: p.id, name: p.name, email: p.email || '', avatar: p.avatar || '', provider: p.provider, role: hasOwner ? 'player' : 'owner', banned: false, muted: false, frozen: false, watchlisted: false, testMode: false, bal: (window.RBCFG ? RBCFG.get('startBalance', 500000) : 500000), createdAt: Date.now(), xp: 0, adminNote: '' };
    }
    normalize(rec); us[rec.id] = rec; saveUsers(us); localStorage.setItem(SK, rec.id);
    refresh(); closeLogin();
    if (rec.banned) { toast('This account has been suspended.'); return rec; }
    toast('Welcome, ' + rec.name + (roleOf(rec) !== 'player' ? ' (' + roleLabel(roleOf(rec)) + ')' : '') + '!');
    if (pending) { location.hash = '#' + pending; pending = null; } else if (window.RB) RB.route();
    return rec;
  }
  function logout() { localStorage.removeItem(SK); refresh(); toast('Logged out.'); location.hash = ''; if (window.RB) RB.route(); }
  function bal() { var u = current(); return u ? u.bal : 0; }
  function setBal(n) { var u = current(); if (!u) return; var us = usersObj(); us[u.id].bal = fl(Math.max(0, n)); saveUsers(us); refresh(); }

  function setUserBal(id, n) {
    if (!can('players.balance')) return false; var us = usersObj(), actor = current(); if (!us[id] || !canManageTarget(actor, us[id])) return false;
    var old = us[id].bal || 0; us[id].bal = fl(Math.max(0, n)); saveUsers(us); audit('player.balance', id, old + ' -> ' + us[id].bal); if (current() && current().id === id) refresh(); return true;
  }
  function setRole(id, role) {
    if (ROLES.indexOf(role) < 0 || role === 'player' && !id) return false;
    var actor = current(), us = usersObj(), t = us[id]; if (!actor || !t || !can('staff.roles', actor)) return false;
    var old = roleOf(t), ar = roleOf(actor); if (!canManageRole(ar, old, role)) return false;
    if (old === 'owner' && role !== 'owner' && ownerCount(us) <= 1) return false;
    t.role = role; t.admin = role !== 'player'; saveUsers(us); audit('staff.role', id, old + ' -> ' + role); if (current() && current().id === id) refresh(); return true;
  }
  function setAdmin(id, on) { return setRole(id, on ? 'owner' : 'player'); }
  function setBanned(id, on) { var us = usersObj(), actor = current(), t = us[id]; if (!can('players.moderate') || !t || !actor || actor.id === id || !canManageTarget(actor, t)) return false; return setFlag(id, 'banned', !!on, 'player.ban'); }
  function setFlag(id, key, val, action) {
    var us = usersObj(), t = us[id]; if (!t) return false;
    t[key] = val; saveUsers(us); audit(action || ('player.' + key), id, key + '=' + String(val)); if (current() && current().id === id) refresh(); return true;
  }
  function setUserMeta(id, patch) {
    var us = usersObj(), t = us[id], actor = current(); if (!t || !actor || !patch || typeof patch !== 'object' || !canManageTarget(actor, t)) return false;
    var allowed = ['muted', 'frozen', 'watchlisted', 'verified', 'adminNote', 'testMode', 'testProfile', 'testWinRate'], changed = [];
    Object.keys(patch).forEach(function (k) {
      if (allowed.indexOf(k) < 0) return;
      if (k === 'adminNote' && !can('players.notes')) return;
      if ((k === 'testMode' || k === 'testProfile' || k === 'testWinRate') && (!can('test.manage') || roleOf(t) !== 'player')) return;
      if ((k === 'muted' || k === 'frozen') && !can('players.moderate')) return;
      if ((k === 'watchlisted' || k === 'verified') && !can('players.flags')) return;
      t[k] = patch[k]; changed.push(k);
    });
    if (!changed.length) return false; saveUsers(us); audit('player.meta', id, changed.join(', ')); return true;
  }
  function deleteUser(id) {
    if (!can('players.delete')) return false; var us = usersObj(), t = us[id]; if (!t) return false;
    if (roleOf(t) === 'owner' && ownerCount(us) <= 1) return false;
    audit('player.delete', id, t.name || id); delete us[id]; saveUsers(us); if (current() && current().id === id) logout(); return true;
  }

  function record(game, bet, mult, payout) {
    var u = current(); if (!u || u.frozen) return;
    var log = rj(BK, []); log.unshift({ t: Date.now(), uid: u.id, name: u.name, game: game, bet: fl(bet), mult: fl(mult), payout: fl(payout) });
    if (log.length > 1000) log.length = 1000; wj(BK, log);
    var us = usersObj(); if (us[u.id]) { us[u.id].xp = fl((us[u.id].xp || 0) + (+bet || 0)); us[u.id].lastActive = Date.now(); saveUsers(us); }
    try { refresh(); } catch (e) {}
  }
  function betlog() { return rj(BK, []); }
  function clearBetLog() { var a = current(); if (!a || roleOf(a) !== 'owner') return false; wj(BK, []); audit('bets.clear', '', 'Bet history cleared'); return true; }
  function resetAll() { var a = current(); if (!a || roleOf(a) !== 'owner') return false; localStorage.removeItem(UK); localStorage.removeItem(SK); localStorage.removeItem(BK); localStorage.removeItem(AK); refresh(); toast('All account data cleared.'); location.hash = ''; if (window.RB) RB.route(); return true; }

  function toast(t) {
    var e = document.getElementById('toast'); if (!e) { document.body.insertAdjacentHTML('beforeend', '<div id="toast" role="status"></div>'); e = document.getElementById('toast'); }
    e.textContent = t; e.className = 'show'; clearTimeout(toast.t); toast.t = setTimeout(function () { e.className = ''; }, 2400);
  }
  function roleLabel(r) { return ({ owner: 'Owner', manager: 'Manager', sr_mod: 'Sr Mod', mod: 'Mod', helper: 'Helper', player: 'Player' })[r] || r; }

  var pending = null;
  function openLogin(target) {
    pending = target || null; var dlg = document.getElementById('login-dlg'); if (!dlg) return; renderGoogle();
    var cid = RBCFG.get('login.googleClientId', ''), setup = document.getElementById('lg-setup'); if (setup) setup.hidden = !!cid;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  function closeLogin() { var dlg = document.getElementById('login-dlg'); if (dlg && dlg.open) dlg.close(); }
  function b64url(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(atob(s).split('').map(function (c) { return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2); }).join('')); }
  window.__onGoogleLogin = function (resp) { try { var payload = JSON.parse(b64url(resp.credential.split('.')[1])); login({ id: 'g_' + payload.sub, name: payload.name || payload.email, email: payload.email, avatar: payload.picture, provider: 'google' }); } catch (e) { toast('Google sign-in failed. Please try again.'); } };
  var gRendered = false;
  function renderGoogle() {
    var box = document.getElementById('g-btn'), note = document.getElementById('g-note'), cid = RBCFG.get('login.googleClientId', ''); if (!box) return;
    if (!cid) { box.innerHTML = ''; note.textContent = 'Google sign-in needs a Client ID — an owner can add one in Admin > Settings.'; return; }
    note.textContent = ''; if (!window.google || !google.accounts || !google.accounts.id) { box.innerHTML = '<div class="sub" style="text-align:center">Loading Google Sign-In…</div>'; return; }
    if (!gRendered || renderGoogle.cid !== cid) { google.accounts.id.initialize({ client_id: cid, callback: window.__onGoogleLogin }); box.innerHTML = ''; google.accounts.id.renderButton(box, { theme: 'filled_black', size: 'large', shape: 'pill', width: 280 }); gRendered = true; renderGoogle.cid = cid; }
  }

  function refresh() {
    var u = current(), acct = document.getElementById('acct'); if (!acct) return;
    var bb = document.getElementById('bal-amt'); if (bb) { var p = fl(bal()).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).split('.'); bb.innerHTML = p[0] + '.<small>' + p[1] + '</small>'; }
    if (!u) {
      acct.innerHTML = '<button type="button" class="loginbtn" id="acct-open">Log In</button>';
      document.getElementById('acct-open').addEventListener('click', function () { openLogin(); });
    } else {
      var xi = xpInfo(u), r = roleOf(u), staff = r !== 'player';
      acct.innerHTML = '<div class="acctwrap"><button type="button" class="user" id="acct-open" aria-haspopup="true" aria-expanded="false" aria-label="Account menu"><span class="pf-av">' + avatarHTML(u, 38) + '<i class="lv">' + xi.lv + '</i></span><span class="pf-nm"><b>' + esc(u.name) + '</b><i class="caret"></i></span><span class="xp" title="Level ' + xi.lv + ' · ' + Math.round(xi.p * 100) + '% to level ' + (xi.lv + 1) + '"><i style="width:' + Math.max(xi.p * 100, xi.x > 0 ? 3 : 0) + '%"></i></span></button><div class="acctmenu" id="acct-menu" hidden>' +
        '<div class="am-h">' + avatarHTML(u, 38) + '<div><b>' + esc(u.name) + '</b><small>' + esc(u.provider === 'google' ? u.email : 'Demo account') + (staff ? ' · ' + roleLabel(r) : '') + '</small></div></div>' +
        '<div class="am-lv"><span>Level <b>' + xi.lv + '</b></span><span>' + fl(xi.need).toLocaleString('en-US') + ' gems to level ' + (xi.lv + 1) + '</span></div>' +
        (staff ? '<a href="#admin">&#9881; Admin Panel <small style="float:right;opacity:.7">' + roleLabel(r) + '</small></a>' : '') + '<button type="button" id="acct-logout">&#8630; Log Out</button></div></div>';
      document.getElementById('acct-open').addEventListener('click', function (e) { e.stopPropagation(); var m = document.getElementById('acct-menu'); m.hidden = !m.hidden; this.setAttribute('aria-expanded', String(!m.hidden)); });
      document.getElementById('acct-logout').addEventListener('click', logout);
    }
    var ann = document.getElementById('announce'), txt = RBCFG.get('announcement', ''); if (ann) { ann.hidden = !txt; ann.textContent = txt; }
  }
  document.addEventListener('click', function (e) { var m = document.getElementById('acct-menu'); if (m && !m.hidden && !e.target.closest('.acctwrap')) m.hidden = true; });

  var GAMES = ['battles', 'crossroad', 'crash', 'blackjack', 'mines', 'jackpot', 'duels', 'upgrader', 'towers', 'cases'];
  function guard() {
    var v = location.hash.slice(1).split('/')[0] || 'home';
    if (v === 'admin') { if (!isStaff()) { toast('Staff access only.'); location.hash = ''; } return; }
    if (GAMES.indexOf(v) === -1) return;
    var u = current(); if (!u) { openLogin(v); location.hash = ''; return; }
    if (u.banned) { toast('Your account has been suspended.'); location.hash = ''; return; }
    if (u.frozen) { toast('Your account is temporarily frozen.'); location.hash = ''; return; }
    if (!RBCFG.get('games.' + v, 1)) { toast('This game is temporarily disabled.'); location.hash = ''; return; }
  }
  window.addEventListener('hashchange', guard);

  function init() {
    var savecid = document.getElementById('lg-savecid');
    if (savecid) savecid.addEventListener('click', function () { var v = document.getElementById('lg-cid').value.trim(); if (!v) return toast('Paste your Client ID first.'); RBCFG.set('login.googleClientId', v); var setup = document.getElementById('lg-setup'); if (setup) setup.hidden = true; toast('Client ID saved. Connecting to Google…'); renderGoogle(); });
    document.querySelectorAll('#login-dlg [data-close]').forEach(function (b) { b.addEventListener('click', closeLogin); });
    var dlg = document.getElementById('login-dlg'); if (dlg) dlg.addEventListener('click', function (e) { if (e.target === dlg) closeLogin(); });
    guard(); refresh();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.addEventListener('gsi-ready', renderGoogle);

  window.RBAuth = {
    users: function () { var u = usersObj(); return Object.keys(u).map(function (k) { return u[k]; }).sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); }); },
    current: current, isAdmin: isAdmin, isStaff: isStaff, can: can, roleOf: roleOf, roleLabel: roleLabel, roleRank: function (r) { return RANK[r] || 0; }, roles: ROLES.slice(), permissions: PERMS,
    avatarHTML: avatarHTML, login: login, logout: logout, bal: bal, setBal: setBal,
    setUserBal: setUserBal, setAdmin: setAdmin, setRole: setRole, setBanned: setBanned, setUserMeta: setUserMeta, deleteUser: deleteUser,
    record: record, betlog: betlog, clearBetLog: clearBetLog, audit: audit, auditlog: auditlog, clearAudit: clearAudit, resetAll: resetAll,
    openLogin: openLogin, closeLogin: closeLogin, refresh: refresh, toast: toast, esc: esc, ini: ini, xpInfo: xpInfo
  };
})();
