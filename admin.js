/* Admin panel v2: categories, roles (owner / manager / sr mod / mod / helper), editable permission matrix, audit log.
   NOTE: this demo has no server. Accounts, bets and logs live in each browser's storage, so the panel manages the data held in THIS browser. */
(function () {
  var doc = document, AK = 'rollbet_audit_v1', TAB = 'dash', SEL = null, INTEL = null, F = { q: '', role: '', st: '', sort: 'joined', dir: -1, bg: '', bu: '', bmin: '', bwin: '', aq: '', pq: '' };
  function rj(k, fb) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? fb : v; } catch (e) { return fb; } }
  function wj(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function f2(n) { return Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function kf(n) { n = +n || 0; var a = Math.abs(n); return (n < 0 ? '-' : '') + (a >= 1e9 ? (a / 1e9).toFixed(2) + 'B' : a >= 1e6 ? (a / 1e6).toFixed(2) + 'M' : a >= 1e3 ? (a / 1e3).toFixed(1) + 'K' : Math.round(a)); }
  function pc(n) { return window.RB && RB.pc ? RB.pc(n) : '<span class="pc">' + f2(n) + '</span>'; }
  function ago(t) { if (!t) return 'never'; var d = Date.now() - t; return d < 6e4 ? 'just now' : d < 36e5 ? Math.floor(d / 6e4) + 'm ago' : d < 864e5 ? Math.floor(d / 36e5) + 'h ago' : Math.floor(d / 864e5) + 'd ago'; }
  function dt(t) { return t ? new Date(t).toLocaleString() : '-'; }
  function toast(t) { if (window.RBAuth) RBAuth.toast(t); }
  function AU() { return window.RBAuth; }

  /* ---------- roles & permissions ---------- */
  var RANK = { owner: 100, manager: 80, srmod: 60, mod: 40, helper: 20, user: 0 }, LABEL = { owner: 'Owner', manager: 'Manager', srmod: 'Sr. Mod', mod: 'Mod', helper: 'Helper', user: 'Player' }, COL = { owner: '#ff5a46', manager: '#ff9d3a', srmod: '#b46bff', mod: '#4aa3ff', helper: '#2be39a', user: '#8fa3b8' }, STAFF = ['owner', 'manager', 'srmod', 'mod', 'helper'];
  var PERMS = [['dashboard.view', 'View dashboard', 20], ['players.view', 'View players & profiles', 20], ['players.notes', 'Add player notes', 20], ['players.timeout', 'Timeout players', 40], ['players.ban', 'Ban / unban players', 60], ['players.balance', 'Adjust balances (limited)', 60], ['players.balance.unlimited', 'Adjust balances (no limit)', 80], ['players.role', 'Change roles (below own rank)', 80], ['players.delete', 'Delete accounts', 100], ['intel.view', 'Player Intel (basic)', 40], ['intel.full', 'Player Intel (flags, device, alts)', 60], ['bets.view', 'Live bet feed', 40], ['stats.view', 'Stats', 60], ['stats.money', 'Profit & revenue figures', 80], ['econ.view', 'Economy', 80], ['games.toggle', 'Enable / disable games', 80], ['announce.edit', 'Edit announcement banner', 80], ['settings.edit', 'Edit house edges & settings', 100], ['staff.view', 'Staff & Roles page', 80], ['audit.view', 'Audit log', 80], ['rig.manage', 'Rig control', 100], ['system.danger', 'Danger zone', 100]];
  var LIM_TO = { helper: 0, mod: 864e5, srmod: 6048e5, manager: 2592e6, owner: Infinity }, LIM_BAL = { helper: 0, mod: 0, srmod: 100000, manager: 5e6, owner: Infinity };
  function me() { return AU() && AU().current(); }
  function roleOf(u) { return AU() ? AU().roleOf(u) : 'user'; }
  function myRole() { return roleOf(me()); }
  function rank(u) { return RANK[roleOf(u)] || 0; }
  function permsFor(role) { var cfg = window.RBCFG ? RBCFG.get('staff.perms', null) : null; if (cfg && cfg[role]) return cfg[role]; return PERMS.filter(function (p) { return RANK[role] >= p[2]; }).map(function (p) { return p[0]; }); }
  function can(p) { var r = myRole(); if (r === 'owner') return true; return permsFor(r).indexOf(p) > -1; }
  function canAct(t) { var m = me(); return !!(m && t && m.id !== t.id && rank(m) > rank(t)); }
  function rolePill(r) { return '<i class="ad2-role" style="--c:' + COL[r] + '">' + LABEL[r] + '</i>'; }
  function audit(action, t, detail) { var m = me(), log = rj(AK, []); log.unshift({ t: Date.now(), by: m ? m.id : '', byName: m ? m.name : '', byRole: myRole(), action: action, target: t ? t.id : '', targetName: t ? t.name : '', detail: detail || '' }); if (log.length > 2000) log.length = 2000; wj(AK, log); }

  /* ---------- modal ---------- */
  function modal(o) {
    var d = doc.getElementById('ad2-modal'); if (d) d.remove();
    doc.body.insertAdjacentHTML('beforeend', '<dialog id="ad2-modal" class="ad2-modal"><form method="dialog"><h3>' + o.title + '</h3><div class="mb">' + o.body + '</div><div class="mf"><button type="button" class="dk" data-mc>Cancel</button><button type="submit" class="go2' + (o.danger ? ' dng' : '') + '">' + (o.ok || 'Confirm') + '</button></div></form></dialog>');
    d = doc.getElementById('ad2-modal'); d.querySelector('[data-mc]').onclick = function () { d.close(); };
    d.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); var r = o.onOk && o.onOk(d); if (r !== false) d.close(); });
    d.addEventListener('close', function () { d.remove(); }); d.showModal(); var f = d.querySelector('input,select,textarea'); if (f) f.focus();
  }
  function fv(d, id) { var e = d.querySelector('#' + id); return e ? e.value : ''; }
  function row(label, html) { return '<label class="ad2-f"><span>' + label + '</span>' + html + '</label>'; }

  /* ---------- data helpers ---------- */
  function data() { var A = AU(); return { users: A.users(), log: A.betlog(), econ: A.econLog(), audit: rj(AK, []), now: Date.now() }; }
  function aggBy(log) { var m = {}; log.forEach(function (r) { var a = m[r.uid] || (m[r.uid] = { n: 0, wag: 0, profit: 0, last: 0, wins: 0, rig: 0 }); a.n++; a.wag += r.bet; a.profit += r.payout; if (r.t > a.last) a.last = r.t; if (r.payout > 0) a.wins++; if (r.rig) a.rig++; }); return m; }
  function level(u) { return Math.floor(Math.sqrt(((u && u.xp) || 0) / 2500)); }
  function analyze(u, D) {
    var l = D.log.filter(function (r) { return r.uid === u.id; }), n = l.length, wag = 0, prof = 0, wins = 0, maxBet = 0, maxWin = 0, byG = {}, flags = [], i, j, rapid = 0;
    l.forEach(function (r) { wag += r.bet; prof += r.payout; if (r.payout > 0) wins++; if (r.bet > maxBet) maxBet = r.bet; if (r.payout > maxWin) maxWin = r.payout; var g = byG[r.game] || (byG[r.game] = { n: 0, wag: 0, prof: 0, wins: 0 }); g.n++; g.wag += r.bet; g.prof += r.payout; if (r.payout > 0) g.wins++; });
    var asc = l.slice().sort(function (a, b) { return a.t - b.t; }); for (i = 0, j = 0; i < asc.length; i++) { while (asc[i].t - asc[j].t > 60000) j++; rapid = Math.max(rapid, i - j + 1); }
    var spark = [], c = 0; asc.slice(-120).forEach(function (r) { c += r.payout; spark.push(c); });
    var alts = u.fp ? D.users.filter(function (x) { return x.id !== u.id && x.fp && x.fp === u.fp; }) : [];
    if (n >= 30 && wins / n > .65) flags.push(['High win rate', Math.round(wins / n * 100) + '% over ' + n + ' bets', 25]);
    if (n >= 40 && wag > 0 && (wag + prof) / wag > 1.3) flags.push(['Abnormal return', 'RTP ' + Math.round((wag + prof) / wag * 100) + '%', 25]);
    if (rapid >= 15) flags.push(['Rapid betting', rapid + ' bets in 60s', 15]);
    if (D.now - (u.createdAt || 0) < 864e5 && prof > 1e6) flags.push(['New account, big profit', '+' + kf(prof) + ' in <24h', 20]);
    if (alts.length) flags.push(['Linked accounts', alts.length + ' other account(s) on this device', 20]);
    var score = Math.min(100, flags.reduce(function (a, f) { return a + f[2]; }, 0)), rigN = l.filter(function (r) { return r.rig; }).length;
    return { l: l, n: n, wag: wag, prof: prof, wins: wins, maxBet: maxBet, maxWin: maxWin, byG: byG, flags: flags, score: score, alts: alts, spark: spark, rigN: rigN, rapid: rapid };
  }
  function riskPill(s) { var t = s < 25 ? ['Low', '#2be39a'] : s < 50 ? ['Medium', '#ffc24a'] : s < 75 ? ['High', '#ff9d3a'] : ['Critical', '#ff5a46']; return '<i class="ad2-role" style="--c:' + t[1] + '">' + t[0] + ' ' + s + '</i>'; }
  function spark(a, w, h) { if (!a.length) return '<div class="empty" style="padding:14px">No bets yet.</div>'; var mn = Math.min.apply(null, a.concat(0)), mx = Math.max.apply(null, a.concat(0)), r = (mx - mn) || 1, pts = a.map(function (v, i) { return (i / Math.max(1, a.length - 1) * w).toFixed(1) + ',' + (h - (v - mn) / r * h).toFixed(1); }).join(' '), zy = (h - (0 - mn) / r * h).toFixed(1); return '<svg class="ad2-spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none"><line x1="0" x2="' + w + '" y1="' + zy + '" y2="' + zy + '" stroke="rgba(255,255,255,.2)" stroke-dasharray="3 3"/><polyline points="' + pts + '" fill="none" stroke="' + (a[a.length - 1] >= 0 ? '#ffb04a' : '#ff6b8a') + '" stroke-width="2"/></svg>'; }
  function bar(label, v, max, color, txt) { return '<div class="ad2-bar"><span class="l">' + esc(label) + '</span><span class="t"><i style="width:' + Math.max(1, Math.min(100, Math.abs(v) / (max || 1) * 100)) + '%;background:' + (color || '#ff9d3a') + '"></i></span><b>' + txt + '</b></div>'; }
  function kpi(l, v, sub, c) { return '<div class="ad2-kpi"><small>' + l + '</small><b' + (c ? ' style="color:' + c + '"' : '') + '>' + v + '</b>' + (sub ? '<em>' + sub + '</em>' : '') + '</div>'; }
  function days(items, tf, vf) { var out = [0, 0, 0, 0, 0, 0, 0], now = Date.now(); items.forEach(function (x) { var d = Math.floor((now - tf(x)) / 864e5); if (d >= 0 && d < 7) out[6 - d] += vf(x); }); return out; }
  function cols(a, fmt) { var mx = Math.max.apply(null, a.concat(1)), nm = ['6d', '5d', '4d', '3d', '2d', 'yday', 'today']; return '<div class="ad2-cols">' + a.map(function (v, i) { return '<div><i style="height:' + Math.max(2, v / mx * 100) + '%"></i><b>' + fmt(v) + '</b><small>' + nm[i] + '</small></div>'; }).join('') + '</div>'; }

  /* ---------- navigation ---------- */
  var NAV = [['Overview', [['dash', 'Dashboard', '&#9672;', 'dashboard.view']]], ['Players', [['players', 'Players', '&#9786;', 'players.view'], ['intel', 'Player Intel', '&#128269;', 'intel.view'], ['bets', 'Live Bets', '&#9889;', 'bets.view']]], ['Analytics', [['stats', 'Stats', '&#128202;', 'stats.view'], ['econ', 'Economy', '&#128176;', 'econ.view']]], ['Control', [['rig', 'Rig Control', '&#127922;', 'rig.manage'], ['games', 'Games & Config', '&#127918;', 'games.toggle|settings.edit|announce.edit']]], ['Staff', [['staff', 'Staff & Roles', '&#128081;', 'staff.view'], ['audit', 'Audit Log', '&#128221;', 'audit.view']]], ['System', [['danger', 'Danger Zone', '&#9888;', 'system.danger']]]];
  function okTab(p) { return p.split('|').some(can); }
  function allowed() { var o = []; NAV.forEach(function (g) { g[1].forEach(function (i) { if (okTab(i[3])) o.push(i[0]); }); }); return o; }
  function shell() {
    var m = me(), r = myRole();
    return '<div class="ad2-top"><span class="t">&#9881; Admin Panel</span><span class="sp"></span><span class="ad2-me">' + AU().avatarHTML(m, 26) + '<b>' + esc(m.name) + '</b>' + rolePill(r) + '</span><a class="bk" href="#" aria-label="Back to site">&#8592;</a></div>' +
      '<div class="ad2"><aside class="ad2-nav">' + NAV.map(function (g) { var it = g[1].filter(function (i) { return okTab(i[3]); }); return it.length ? '<h6>' + g[0] + '</h6>' + it.map(function (i) { return '<a href="#admin/' + i[0] + '" class="' + (TAB === i[0] ? 'on' : '') + '"><i>' + i[2] + '</i>' + i[1] + '</a>'; }).join('') : ''; }).join('') + '</aside><section class="ad2-main" id="ad2-main"></section></div>';
  }
  function V(sub) {
    var s = doc.querySelector('[data-view="admin"]'); if (!s) return; var A = AU();
    if (!A || !A.isStaff()) { s.innerHTML = '<div class="empty" style="padding:60px">Staff access only.</div>'; return; }
    var al = allowed(); if (sub) TAB = sub; if (al.indexOf(TAB) < 0) TAB = al[0] || 'dash';
    s.innerHTML = shell(); main();
  }
  function main() { var e = doc.getElementById('ad2-main'); if (!e) return; var D = data(), fn = R[TAB]; e.innerHTML = fn ? fn(D) : ''; }
  var R = {};
  window.__adm = { R: R, V: V, main: main, can: can, data: data, analyze: analyze, aggBy: aggBy, esc: esc, f2: f2, kf: kf, pc: pc, ago: ago, dt: dt, rolePill: rolePill, riskPill: riskPill, spark: spark, bar: bar, kpi: kpi, days: days, cols: cols, modal: modal, fv: fv, row: row, audit: audit, canAct: canAct, rank: rank, level: level, permsFor: permsFor, PERMS: PERMS, STAFF: STAFF, RANK: RANK, LABEL: LABEL, COL: COL, LIM_TO: LIM_TO, LIM_BAL: LIM_BAL, F: F, st: function () { return { TAB: TAB, SEL: SEL, INTEL: INTEL }; }, setSel: function (v) { SEL = v; }, setIntel: function (v) { INTEL = v; }, setTab: function (t) { TAB = t; }, toast: toast, myRole: myRole, me: me, roleOf: roleOf, AU: AU, rj: rj, wj: wj, AK: AK };
  window.RBAdmin = { refresh: function () { V(); } };
  function reg() { if (window.RB) RB.V.admin = V; }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', reg); else reg();
  setInterval(function () { var s = doc.querySelector('[data-view="admin"]'); if (s && !s.hidden && (TAB === 'bets' || TAB === 'dash') && !doc.getElementById('ad2-modal') && !doc.getElementById('ad2-drawer')) main(); }, 4000);
})();
