(function () {
  var S = { tab: 'dashboard', q: '', betq: '', selected: '', range: 'all' };
  var GAME_NAMES = { battles: 'Case Battles', crossroad: 'Crossroad', crash: 'Crash', blackjack: 'Blackjack', mines: 'Mines', jackpot: 'Roll', duels: 'Dice Duels', upgrader: 'Upgrader', towers: 'Towers', cases: 'Cases / Unbox' };
  var NAV = [
    ['Overview', [['dashboard', 'Dashboard', 'admin.dashboard', '&#9632;']]],
    ['Players', [['players', 'Player Directory', 'players.view', '&#128100;'], ['intel', 'Player Intel', 'players.intel', '&#128269;'], ['moderation', 'Moderation', 'players.moderate', '&#128737;']]],
    ['Analytics', [['stats', 'Stats', 'stats.view', '&#128200;'], ['bets', 'Bet History', 'bets.view', '&#128203;']]],
    ['Operations', [['games', 'Game Controls', 'games.manage', '&#127918;'], ['test', 'Rigged / Test Accounts', 'test.manage', '&#129514;']]],
    ['Team', [['staff', 'Staff & Roles', 'staff.view', '&#128101;'], ['audit', 'Audit Log', 'audit.view', '&#128220;']]],
    ['System', [['settings', 'Settings', 'settings.manage', '&#9881;']]]
  ];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>\"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function f2(n) { return Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function n0(n) { return Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 0 }); }
  function dt(t) { return t ? new Date(t).toLocaleString() : 'Never'; }
  function date(t) { return t ? new Date(t).toLocaleDateString() : '-'; }
  function toast(t) { if (window.RBAuth) RBAuth.toast(t); }
  function pc(n) { return '<span class="pc"><svg class="coin"><use href="#gem"/></svg>' + f2(n) + '</span>'; }
  function can(p) { return !!(window.RBAuth && RBAuth.can && RBAuth.can(p)); }
  function role(u) { return RBAuth.roleOf ? RBAuth.roleOf(u) : (u.admin ? 'owner' : 'player'); }
  function rolePill(u) { var r = role(u); return '<i class="adpill role-' + r + '">' + esc(RBAuth.roleLabel ? RBAuth.roleLabel(r) : r) + '</i>'; }
  function flagPill(txt, cls) { return '<i class="adpill ' + cls + '">' + esc(txt) + '</i>'; }
  function byId(users, id) { for (var i = 0; i < users.length; i++) if (users[i].id === id) return users[i]; return null; }
  function qmatch(u, q) { q = (q || '').toLowerCase().trim(); if (!q) return true; return [u.name, u.email, u.id, u.provider, role(u)].join(' ').toLowerCase().indexOf(q) > -1; }
  function sectionTitle(title, sub, right) { return '<div class="adsec-head"><div><h2>' + esc(title) + '</h2>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div>' + (right || '') + '</div>'; }
  function empty(txt) { return '<div class="ad-empty">' + esc(txt) + '</div>'; }
  function statCard(label, value, sub, cls) { return '<div class="ad-kpi ' + (cls || '') + '"><span>' + esc(label) + '</span><b>' + value + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div>'; }

  function allowedTabs() {
    var out = [];
    NAV.forEach(function (g) { g[1].forEach(function (x) { if (can(x[2])) out.push(x[0]); }); });
    return out;
  }
  function navHTML() {
    return NAV.map(function (g) {
      var links = g[1].filter(function (x) { return can(x[2]); }); if (!links.length) return '';
      return '<div class="adnav-group"><span>' + esc(g[0]) + '</span>' + links.map(function (x) {
        return '<button type="button" class="adnav ' + (S.tab === x[0] ? 'on' : '') + '" data-adtab="' + x[0] + '"><i>' + x[3] + '</i><b>' + esc(x[1]) + '</b></button>';
      }).join('') + '</div>';
    }).join('');
  }

  function userStats(u, log) {
    var l = log.filter(function (r) { return r.uid === u.id; }), wager = 0, pnl = 0, wins = 0, big = 0, bigWin = 0, games = {};
    l.forEach(function (r) { wager += +r.bet || 0; pnl += +r.payout || 0; if ((+r.payout || 0) > 0) wins++; if ((+r.bet || 0) > big) big = +r.bet || 0; if ((+r.payout || 0) > bigWin) bigWin = +r.payout || 0; games[r.game] = (games[r.game] || 0) + 1; });
    var fav = Object.keys(games).sort(function (a, b) { return games[b] - games[a]; })[0] || '-';
    return { bets: l.length, wager: wager, pnl: pnl, wins: wins, winRate: l.length ? wins / l.length * 100 : 0, avg: l.length ? wager / l.length : 0, biggest: big, bigWin: bigWin, fav: fav, last: l.length ? l[0].t : 0, rows: l };
  }
  function aggregate(log) {
    var byGame = {}, byUser = {}, wager = 0, pnl = 0, wins = 0;
    log.forEach(function (r) {
      var g = byGame[r.game] || (byGame[r.game] = { game: r.game, bets: 0, wager: 0, pnl: 0, wins: 0 });
      g.bets++; g.wager += +r.bet || 0; g.pnl += +r.payout || 0; if ((+r.payout || 0) > 0) { g.wins++; wins++; }
      var u = byUser[r.uid] || (byUser[r.uid] = { uid: r.uid, name: r.name || r.uid, bets: 0, wager: 0, pnl: 0 }); u.bets++; u.wager += +r.bet || 0; u.pnl += +r.payout || 0;
      wager += +r.bet || 0; pnl += +r.payout || 0;
    });
    return { wager: wager, pnl: pnl, wins: wins, games: Object.keys(byGame).map(function (k) { return byGame[k]; }), users: Object.keys(byUser).map(function (k) { return byUser[k]; }) };
  }

  function renderDashboard(users, log) {
    var a = aggregate(log), now = Date.now(), staff = users.filter(function (u) { return role(u) !== 'player'; }).length;
    var active = users.filter(function (u) { var st = userStats(u, log); return st.last && now - st.last < 604800000; }).length;
    var risk = users.filter(function (u) { return u.watchlisted || u.banned || u.frozen; }).length;
    var topGame = a.games.sort(function (x, y) { return y.bets - x.bets; })[0];
    var cards = statCard('Players', n0(users.length), active + ' active in 7d') + statCard('Staff', n0(staff), 'all roles') + statCard('Total bets', n0(log.length), topGame ? topGame.game + ' is busiest' : 'no bets yet') + statCard('Wagered', f2(a.wager), 'gems') + statCard('House P&L', f2(-a.pnl), 'demo ledger', -a.pnl >= 0 ? 'good' : 'bad') + statCard('Flagged', n0(risk), 'watch / ban / freeze', risk ? 'warn' : '');
    var recent = log.slice(0, 8).map(function (r) { return '<div class="ad-feed"><span><b>' + esc(r.name || r.uid) + '</b><small>' + esc(r.game) + ' · ' + dt(r.t) + '</small></span><strong>' + pc(r.bet) + '</strong><em class="' + (r.payout >= 0 ? 'up' : 'dn') + '">' + (r.payout >= 0 ? '+' : '') + f2(r.payout) + '</em></div>'; }).join('') || empty('No bets recorded yet.');
    var alerts = users.filter(function (u) { return u.watchlisted || u.banned || u.frozen || u.muted; }).slice(0, 8).map(function (u) { return '<button type="button" class="ad-alert" data-openuser="' + esc(u.id) + '"><span>' + RBAuth.avatarHTML(u, 28) + '<b>' + esc(u.name) + '</b></span><span>' + (u.banned ? flagPill('Banned', 'ban') : '') + (u.frozen ? flagPill('Frozen', 'warn') : '') + (u.muted ? flagPill('Muted', 'muted') : '') + (u.watchlisted ? flagPill('Watch', 'watch') : '') + '</span></button>'; }).join('') || empty('No moderation alerts.');
    return sectionTitle('Command Center', 'Live overview of players, activity, risk and operations.') + '<div class="ad-kpis">' + cards + '</div><div class="ad-grid2"><section class="ad-card"><h3>Recent Activity</h3>' + recent + '</section><section class="ad-card"><h3>Moderation Queue</h3>' + alerts + '</section></div>';
  }

  function renderPlayers(users, log) {
    var list = users.filter(function (u) { return qmatch(u, S.q); });
    var search = '<div class="ad-tools"><label class="ad-search"><span>&#128269;</span><input id="ad-player-q" value="' + esc(S.q) + '" placeholder="Search name, email, user ID or role"></label><span class="ad-count">' + list.length + ' / ' + users.length + ' players</span></div>';
    if (!list.length) return sectionTitle('Player Directory', 'Search and manage every registered player.') + search + empty('No players match that search.');
    var rows = list.map(function (u) { var st = userStats(u, log); return '<div class="adrow players"><span class="adname">' + RBAuth.avatarHTML(u, 32) + '<span><b>' + esc(u.name) + '</b><small>' + esc(u.email || u.id) + '</small></span></span><span>' + rolePill(u) + '</span><span>' + pc(u.bal || 0) + '</span><span><b>' + n0(st.bets) + '</b><small>' + f2(st.wager) + ' wagered</small></span><span class="ad-flags">' + (!u.banned && !u.frozen ? flagPill('Active', 'ok') : '') + (u.banned ? flagPill('Banned', 'ban') : '') + (u.frozen ? flagPill('Frozen', 'warn') : '') + (u.watchlisted ? flagPill('Watch', 'watch') : '') + '</span><span class="ad-actions"><button class="dk" data-openuser="' + esc(u.id) + '">Intel</button>' + (can('players.moderate') ? '<button class="dk ' + (u.banned ? 'goodbtn' : 'danger') + '" data-useraction="ban" data-uid="' + esc(u.id) + '">' + (u.banned ? 'Unban' : 'Ban') + '</button>' : '') + '</span></div>'; }).join('');
    return sectionTitle('Player Directory', 'Search and manage every registered player.') + search + '<div class="adtable"><div class="adrow adhead players"><span>Player</span><span>Role</span><span>Balance</span><span>Activity</span><span>Status</span><span>Actions</span></div>' + rows + '</div>';
  }

  function renderIntel(users, log) {
    var list = users.filter(function (u) { return qmatch(u, S.q); });
    var u = byId(users, S.selected) || list[0] || users[0]; if (u) S.selected = u.id;
    var left = '<div class="ad-intel-list"><label class="ad-search compact"><span>&#128269;</span><input id="ad-player-q" value="' + esc(S.q) + '" placeholder="Find player"></label>' + list.slice(0, 40).map(function (x) { var st = userStats(x, log); return '<button type="button" class="ad-intel-person ' + (u && x.id === u.id ? 'on' : '') + '" data-openuser="' + esc(x.id) + '">' + RBAuth.avatarHTML(x, 34) + '<span><b>' + esc(x.name) + '</b><small>' + rolePill(x) + ' · ' + n0(st.bets) + ' bets</small></span></button>'; }).join('') + '</div>';
    if (!u) return sectionTitle('Player Intel', 'Detailed player profile, behavior and moderation notes.') + empty('No players yet.');
    var st = userStats(u, log), flags = (u.banned ? flagPill('Banned', 'ban') : flagPill('Active', 'ok')) + (u.frozen ? flagPill('Frozen', 'warn') : '') + (u.muted ? flagPill('Muted', 'muted') : '') + (u.watchlisted ? flagPill('Watchlisted', 'watch') : '') + (u.verified ? flagPill('Verified', 'verified') : '') + (u.testMode ? flagPill('QA Test', 'test') : '');
    var recent = st.rows.slice(0, 10).map(function (r) { return '<div class="ad-feed"><span><b>' + esc(r.game) + '</b><small>' + dt(r.t) + '</small></span><strong>' + pc(r.bet) + '</strong><em class="' + (r.payout >= 0 ? 'up' : 'dn') + '">' + (r.payout >= 0 ? '+' : '') + f2(r.payout) + '</em></div>'; }).join('') || empty('No bet history for this player.');
    var controls = '';
    if (can('players.moderate')) controls += '<div class="ad-control-row"><button class="dk ' + (u.banned ? 'goodbtn' : 'danger') + '" data-useraction="ban" data-uid="' + esc(u.id) + '">' + (u.banned ? 'Unban' : 'Ban player') + '</button><button class="dk" data-useraction="mute" data-uid="' + esc(u.id) + '">' + (u.muted ? 'Unmute' : 'Mute') + '</button><button class="dk" data-useraction="freeze" data-uid="' + esc(u.id) + '">' + (u.frozen ? 'Unfreeze' : 'Freeze') + '</button><button class="dk" data-useraction="watch" data-uid="' + esc(u.id) + '">' + (u.watchlisted ? 'Remove watch' : 'Watchlist') + '</button></div>';
    if (can('players.balance')) controls += '<div class="ad-balance-edit"><input class="inp" id="ad-intel-bal" type="number" min="0" value="' + Math.round(u.bal || 0) + '"><button class="go2" data-useraction="setbal" data-uid="' + esc(u.id) + '">Set balance</button></div>';
    var note = can('players.notes') ? '<label class="ad-note"><span>Internal staff note</span><textarea id="ad-note" rows="4" placeholder="Add context for other staff…">' + esc(u.adminNote || '') + '</textarea><button class="dk" data-useraction="savenote" data-uid="' + esc(u.id) + '">Save note</button></label>' : '';
    var profile = '<div class="ad-profile"><div class="ad-profile-top">' + RBAuth.avatarHTML(u, 58) + '<div><h2>' + esc(u.name) + '</h2><p>' + esc(u.email || 'No email') + '</p><div class="ad-flags">' + rolePill(u) + flags + '</div></div></div><div class="ad-meta"><span><small>User ID</small><b>' + esc(u.id) + '</b></span><span><small>Provider</small><b>' + esc(u.provider || 'local') + '</b></span><span><small>Joined</small><b>' + date(u.createdAt) + '</b></span><span><small>Last bet</small><b>' + (st.last ? dt(st.last) : 'Never') + '</b></span></div>' + controls + note + '</div>';
    var metrics = '<div class="ad-kpis mini">' + statCard('Balance', f2(u.bal), 'gems') + statCard('Total Bets', n0(st.bets), st.winRate.toFixed(1) + '% positive') + statCard('Wagered', f2(st.wager), 'gems') + statCard('Net P&L', (st.pnl >= 0 ? '+' : '') + f2(st.pnl), 'player result', st.pnl >= 0 ? 'good' : 'bad') + statCard('Avg Bet', f2(st.avg), 'gems') + statCard('Favorite Game', st.fav, '') + '</div>';
    return sectionTitle('Player Intel', 'Detailed player profile, behavior and moderation notes.') + '<div class="ad-intel">' + left + '<div class="ad-intel-main">' + profile + metrics + '<section class="ad-card"><h3>Recent Bets</h3>' + recent + '</section></div></div>';
  }

  function renderModeration(users, log) {
    var list = users.filter(function (u) { return u.banned || u.frozen || u.muted || u.watchlisted; });
    var cards = statCard('Banned', users.filter(function (u) { return u.banned; }).length, '') + statCard('Frozen', users.filter(function (u) { return u.frozen; }).length, '') + statCard('Muted', users.filter(function (u) { return u.muted; }).length, '') + statCard('Watchlisted', users.filter(function (u) { return u.watchlisted; }).length, '');
    var rows = list.map(function (u) { var st = userStats(u, log); return '<div class="adrow mod"><span class="adname">' + RBAuth.avatarHTML(u, 30) + '<span><b>' + esc(u.name) + '</b><small>' + esc(u.id) + '</small></span></span><span class="ad-flags">' + (u.banned ? flagPill('Banned', 'ban') : '') + (u.frozen ? flagPill('Frozen', 'warn') : '') + (u.muted ? flagPill('Muted', 'muted') : '') + (u.watchlisted ? flagPill('Watch', 'watch') : '') + '</span><span>' + n0(st.bets) + ' bets</span><span>' + (st.last ? dt(st.last) : 'Never') + '</span><span class="ad-actions"><button class="dk" data-openuser="' + esc(u.id) + '">Open intel</button><button class="dk" data-useraction="watch" data-uid="' + esc(u.id) + '">' + (u.watchlisted ? 'Unwatch' : 'Watch') + '</button></span></div>'; }).join('') || empty('No players are currently flagged.');
    return sectionTitle('Moderation', 'Bans, freezes, mutes and watchlist flags in one queue.') + '<div class="ad-kpis mini four">' + cards + '</div><div class="adtable"><div class="adrow adhead mod"><span>Player</span><span>Flags</span><span>Activity</span><span>Last bet</span><span>Actions</span></div>' + rows + '</div>';
  }

  function renderStats(users, log) {
    var a = aggregate(log), games = a.games.sort(function (x, y) { return y.wager - x.wager; }), tops = a.users.sort(function (x, y) { return y.wager - x.wager; }).slice(0, 12);
    var cards = statCard('Bets', n0(log.length), '') + statCard('Wagered', f2(a.wager), 'gems') + statCard('Player P&L', (a.pnl >= 0 ? '+' : '') + f2(a.pnl), 'all players', a.pnl >= 0 ? 'good' : 'bad') + statCard('House P&L', f2(-a.pnl), 'demo ledger', -a.pnl >= 0 ? 'good' : 'bad') + statCard('Positive Results', log.length ? (a.wins / log.length * 100).toFixed(1) + '%' : '0%', '') + statCard('Avg Bet', log.length ? f2(a.wager / log.length) : '0.00', 'gems');
    var gr = games.map(function (g) { return '<div class="adrow stats"><span><b>' + esc(g.game) + '</b></span><span>' + n0(g.bets) + '</span><span>' + f2(g.wager) + '</span><span>' + (g.bets ? (g.wins / g.bets * 100).toFixed(1) : '0.0') + '%</span><span class="' + (g.pnl >= 0 ? 'up' : 'dn') + '">' + (g.pnl >= 0 ? '+' : '') + f2(g.pnl) + '</span><span class="' + (-g.pnl >= 0 ? 'up' : 'dn') + '">' + (-g.pnl >= 0 ? '+' : '') + f2(-g.pnl) + '</span></div>'; }).join('') || empty('No game data yet.');
    var tr = tops.map(function (u) { return '<div class="ad-feed"><span><b>' + esc(u.name) + '</b><small>' + n0(u.bets) + ' bets</small></span><strong>' + pc(u.wager) + '</strong><em class="' + (u.pnl >= 0 ? 'up' : 'dn') + '">' + (u.pnl >= 0 ? '+' : '') + f2(u.pnl) + '</em></div>'; }).join('') || empty('No player data yet.');
    return sectionTitle('Stats', 'Site-wide performance, game volume and player activity.') + '<div class="ad-kpis">' + cards + '</div><div class="ad-grid-stats"><section class="ad-card wide"><h3>Game Performance</h3><div class="adtable"><div class="adrow adhead stats"><span>Game</span><span>Bets</span><span>Wagered</span><span>Positive %</span><span>Player P&L</span><span>House P&L</span></div>' + gr + '</div></section><section class="ad-card"><h3>Top Players by Volume</h3>' + tr + '</section></div>';
  }

  function renderBets(log) {
    var q = (S.betq || '').toLowerCase().trim(), list = log.filter(function (r) { return !q || [r.name, r.uid, r.game].join(' ').toLowerCase().indexOf(q) > -1; });
    var tools = '<div class="ad-tools"><label class="ad-search"><span>&#128269;</span><input id="ad-bet-q" value="' + esc(S.betq) + '" placeholder="Search player, ID or game"></label><span class="ad-count">' + list.length + ' bets</span>' + (role(RBAuth.current()) === 'owner' ? '<button class="dk danger" id="ad-clear-bets">Clear bet log</button>' : '') + '</div>';
    var rows = list.slice(0, 300).map(function (r) { return '<div class="adrow bets"><span><b>' + esc(r.name || r.uid || '?') + '</b><small>' + esc(r.uid || '') + '</small></span><span>' + esc(r.game) + '</span><span>' + dt(r.t) + '</span><span>' + pc(r.bet) + '</span><span>' + Number(r.mult || 0).toFixed(2) + 'x</span><span class="' + (r.payout >= 0 ? 'up' : 'dn') + '">' + (r.payout >= 0 ? '+' : '') + f2(r.payout) + '</span></div>'; }).join('') || empty('No bets match this filter.');
    return sectionTitle('Bet History', 'Recent activity across all games. Up to the latest 1,000 records are kept in this demo.') + tools + '<div class="adtable"><div class="adrow adhead bets"><span>Player</span><span>Game</span><span>Time</span><span>Bet</span><span>Mult</span><span>Result</span></div>' + rows + '</div>';
  }

  function tog(label, key, val, desc) { return '<label class="ad-toggle-row"><span><b>' + esc(label) + '</b>' + (desc ? '<small>' + esc(desc) + '</small>' : '') + '</span><i class="sw ' + (val ? 'on' : '') + ' adtgl" data-cfgkey="' + key + '" role="switch" aria-checked="' + (val ? 'true' : 'false') + '" tabindex="0"></i></label>'; }
  function renderGames() {
    var body = Object.keys(GAME_NAMES).map(function (g) { return tog(GAME_NAMES[g], 'games.' + g, !!RBCFG.get('games.' + g, 1), RBCFG.get('games.' + g, 1) ? 'Visible and playable' : 'Disabled for players'); }).join('');
    return sectionTitle('Game Controls', 'Enable or disable games globally. Changes take effect immediately.') + '<div class="ad-card ad-settings-card"><div class="ad-game-list">' + body + '</div><div class="ad-savebar"><button class="go2" id="ad-savegames">Save game controls</button></div></div>';
  }

  function renderTest(users) {
    var list = users.filter(function (u) { return u.testMode; }), all = users.filter(function (u) { return role(u) === 'player'; });
    var options = all.map(function (u) { return '<option value="' + esc(u.id) + '">' + esc(u.name) + ' · ' + esc(u.id) + '</option>'; }).join('');
    var rows = list.map(function (u) { return '<div class="adrow test"><span class="adname">' + RBAuth.avatarHTML(u, 30) + '<span><b>' + esc(u.name) + '</b><small>' + esc(u.id) + '</small></span></span><span>' + flagPill('QA Test', 'test') + '</span><span><select class="inp ad-test-profile" data-uid="' + esc(u.id) + '"><option value="normal"' + ((u.testProfile || 'normal') === 'normal' ? ' selected' : '') + '>Normal</option><option value="win-heavy"' + (u.testProfile === 'win-heavy' ? ' selected' : '') + '>Win-heavy scenario</option><option value="lose-heavy"' + (u.testProfile === 'lose-heavy' ? ' selected' : '') + '>Lose-heavy scenario</option></select></span><span class="ad-actions"><button class="dk" data-test-save="' + esc(u.id) + '">Save</button><button class="dk danger" data-useraction="testoff" data-uid="' + esc(u.id) + '">Remove</button></span></div>'; }).join('') || empty('No QA test accounts enabled.');
    return sectionTitle('Rigged / Test Accounts', 'QA-only account flags for testing admin flows and scenario labels.') + '<div class="ad-callout"><b>Demo safety:</b> these flags are visible QA metadata only. They do not secretly alter game RNG or real player outcomes.</div><div class="ad-card"><div class="ad-addtest"><select class="inp" id="ad-test-user"><option value="">Choose a player…</option>' + options + '</select><button class="go2" id="ad-add-test">Enable QA test mode</button></div><div class="adtable"><div class="adrow adhead test"><span>Player</span><span>Status</span><span>Scenario label</span><span>Actions</span></div>' + rows + '</div></div>';
  }

  function roleSelect(u, actor) {
    var ar = role(actor), tr = role(u), rank = RBAuth.roleRank || function () { return 0; };
    var canEdit = can('staff.roles') && (ar === 'owner' || (ar === 'manager' && rank(tr) < rank('manager')));
    if (!canEdit) return rolePill(u);
    return '<select class="inp ad-role-select" data-uid="' + esc(u.id) + '">' + RBAuth.roles.map(function (r) { var disabled = ar === 'manager' && rank(r) >= rank('manager'); return '<option value="' + r + '"' + (tr === r ? ' selected' : '') + (disabled ? ' disabled' : '') + '>' + esc(RBAuth.roleLabel(r)) + '</option>'; }).join('') + '</select>';
  }
  function renderStaff(users) {
    var actor = RBAuth.current(), staff = users.filter(function (u) { return role(u) !== 'player'; }), players = users.filter(function (u) { return role(u) === 'player'; });
    var rows = staff.map(function (u) { return '<div class="adrow staff"><span class="adname">' + RBAuth.avatarHTML(u, 32) + '<span><b>' + esc(u.name) + '</b><small>' + esc(u.email || u.id) + '</small></span></span><span>' + roleSelect(u, actor) + '</span><span>' + date(u.createdAt) + '</span><span class="ad-flags">' + (u.banned ? flagPill('Banned', 'ban') : flagPill('Active', 'ok')) + '</span></div>'; }).join('') || empty('No staff accounts.');
    var promote = can('staff.roles') ? '<div class="ad-promote"><select class="inp" id="ad-promote-user"><option value="">Promote a player…</option>' + players.map(function (u) { return '<option value="' + esc(u.id) + '">' + esc(u.name) + ' · ' + esc(u.id) + '</option>'; }).join('') + '</select><select class="inp" id="ad-promote-role"><option value="helper">Helper</option><option value="mod">Mod</option><option value="sr_mod">Sr Mod</option>' + (role(actor) === 'owner' ? '<option value="manager">Manager</option><option value="owner">Owner</option>' : '') + '</select><button class="go2" id="ad-promote">Assign role</button></div>' : '';
    var matrix = '<div class="ad-role-matrix"><div><b>Owner</b><span>Everything: roles, settings, balances, games, audit, resets.</span></div><div><b>Manager</b><span>Operations, balances, lower staff, game controls, test accounts, audit.</span></div><div><b>Sr Mod</b><span>Player intel, notes, bans, freezes, mutes, watchlist, stats and bets.</span></div><div><b>Mod</b><span>Player intel, notes, moderation and bet review.</span></div><div><b>Helper</b><span>Player lookup, intel and internal notes only.</span></div></div>';
    return sectionTitle('Staff & Roles', 'Assign access by responsibility. Managers cannot promote anyone to Manager or Owner.') + '<div class="ad-grid2"><section class="ad-card"><h3>Role Permissions</h3>' + matrix + '</section><section class="ad-card"><h3>Assign Staff</h3>' + (promote || '<p class="ad-muted">You can view staff, but only Owner/Manager can change roles.</p>') + '</section></div><section class="ad-card ad-staff-card"><h3>Current Staff</h3><div class="adtable"><div class="adrow adhead staff"><span>Staff member</span><span>Role</span><span>Joined</span><span>Status</span></div>' + rows + '</div></section>';
  }

  function renderAudit() {
    var log = RBAuth.auditlog ? RBAuth.auditlog() : [], clear = role(RBAuth.current()) === 'owner' ? '<button class="dk danger" id="ad-clear-audit">Clear audit</button>' : '';
    var rows = log.slice(0, 300).map(function (r) { return '<div class="adrow audit"><span>' + dt(r.t) + '</span><span><b>' + esc(r.actor || r.actorId) + '</b><small>' + esc(RBAuth.roleLabel ? RBAuth.roleLabel(r.actorRole) : r.actorRole) + '</small></span><span><code>' + esc(r.action) + '</code></span><span>' + esc(r.target || '-') + '</span><span>' + esc(r.detail || '-') + '</span></div>'; }).join('') || empty('No admin actions logged yet.');
    return sectionTitle('Audit Log', 'Administrative actions are recorded locally for accountability.', clear) + '<div class="adtable"><div class="adrow adhead audit"><span>Time</span><span>Staff</span><span>Action</span><span>Target</span><span>Details</span></div>' + rows + '</div>';
  }

  function fld(label, type, key, val, min, max, step, desc) { return '<label class="ad-field"><span><b>' + esc(label) + '</b>' + (desc ? '<small>' + esc(desc) + '</small>' : '') + '</span><input class="inp" type="' + type + '" data-cfgkey="' + key + '" value="' + esc(String(val)) + '"' + (min !== undefined && min !== '' ? ' min="' + min + '"' : '') + (max !== undefined && max !== '' ? ' max="' + max + '"' : '') + (step ? ' step="' + step + '"' : '') + '></label>'; }
  function renderSettings() {
    var settings = fld('Announcement banner', 'text', 'announcement', RBCFG.get('announcement', ''), '', '', '', 'Leave empty to hide it.') + fld('Starting balance', 'number', 'startBalance', RBCFG.get('startBalance', 500000), 0, '', 1, 'Balance given to new demo accounts.') + fld('Google OAuth Client ID', 'text', 'login.googleClientId', RBCFG.get('login.googleClientId', ''), '', '', '', 'Used by the browser demo sign-in.');
    var odds = fld('Mines edge', 'number', 'minesEdge', RBCFG.get('minesEdge', .9), 0, 1, .01, 'Demo game configuration.') + fld('Crash rate', 'number', 'crashRate', RBCFG.get('crashRate', .12), .01, 1, .01, '') + fld('Jackpot fee', 'number', 'jackpotFee', RBCFG.get('jackpotFee', .95), .5, 1, .01, '') + fld('Upgrader max win chance %', 'number', 'upgraderEdge', RBCFG.get('upgraderEdge', 95), 1, 99, 1, '');
    var danger = role(RBAuth.current()) === 'owner' ? '<section class="ad-card danger-zone"><h3>Danger Zone</h3><p>Factory reset removes local users, sessions, bets and audit data from this browser.</p><button class="dk danger" id="ad-reset">Factory reset local data</button></section>' : '';
    return sectionTitle('Settings', 'Global demo configuration and account defaults.') + '<div class="ad-grid2"><section class="ad-card"><h3>General</h3><div class="ad-fields">' + settings + '</div></section><section class="ad-card"><h3>Game Configuration</h3><div class="ad-fields">' + odds + '</div></section></div><div class="ad-savebar standalone"><button class="go2" id="ad-save-settings">Save settings</button></div>' + danger;
  }

  function body(users, log) {
    if (S.tab === 'dashboard') return renderDashboard(users, log);
    if (S.tab === 'players') return renderPlayers(users, log);
    if (S.tab === 'intel') return renderIntel(users, log);
    if (S.tab === 'moderation') return renderModeration(users, log);
    if (S.tab === 'stats') return renderStats(users, log);
    if (S.tab === 'bets') return renderBets(log);
    if (S.tab === 'games') return renderGames();
    if (S.tab === 'test') return renderTest(users);
    if (S.tab === 'staff') return renderStaff(users);
    if (S.tab === 'audit') return renderAudit();
    if (S.tab === 'settings') return renderSettings();
    return empty('You do not have access to this section.');
  }

  function V() {
    var s = document.querySelector('[data-view="admin"]'); if (!s) return;
    if (!window.RBAuth || !RBAuth.isStaff || !RBAuth.isStaff()) { s.innerHTML = '<div class="empty" style="padding:60px">Staff access only.</div>'; return; }
    var allowed = allowedTabs(); if (allowed.indexOf(S.tab) < 0) S.tab = allowed[0] || 'dashboard';
    var users = RBAuth.users(), log = RBAuth.betlog(), me = RBAuth.current(), r = role(me);
    s.innerHTML = '<div class="gt ad-top"><span class="t">&#9881; Admin Panel</span><span class="ad-current-role">Signed in as ' + esc(me.name) + ' · ' + rolePill(me) + '</span><span class="sp"></span><a class="bk" href="#" aria-label="Home">&#8592;</a></div>' +
      '<div class="admin-shell"><aside class="admin-side"><div class="adbrand"><b>ROLLBET OPS</b><small>Staff Control Center</small></div>' + navHTML() + '<div class="ad-side-foot"><span>Access level</span><b>' + esc(RBAuth.roleLabel(r)) + '</b><small>Client-side demo permissions</small></div></aside><main class="admin-main">' + body(users, log) + '</main></div>';
    attach(s, users);
  }

  function toggleSwitch(sw) { var on = sw.getAttribute('aria-checked') === 'true'; sw.setAttribute('aria-checked', String(!on)); sw.classList.toggle('on', !on); }
  function setMeta(uid, patch, msg) { if (!RBAuth.setUserMeta(uid, patch)) return toast('You do not have permission for that action.'); toast(msg); V(); }
  function attach(s, users) {
    s.querySelectorAll('[data-adtab]').forEach(function (b) { b.addEventListener('click', function () { S.tab = b.dataset.adtab; V(); }); });
    s.querySelectorAll('[data-openuser]').forEach(function (b) { b.addEventListener('click', function () { S.selected = b.dataset.openuser; S.tab = 'intel'; V(); }); });
    var pq = s.querySelector('#ad-player-q'); if (pq) pq.addEventListener('input', function () { S.q = pq.value; clearTimeout(S.qt); S.qt = setTimeout(V, 180); });
    var bq = s.querySelector('#ad-bet-q'); if (bq) bq.addEventListener('input', function () { S.betq = bq.value; clearTimeout(S.bt); S.bt = setTimeout(V, 180); });

    s.querySelectorAll('[data-useraction]').forEach(function (b) { b.addEventListener('click', function () {
      var uid = b.dataset.uid, u = byId(RBAuth.users(), uid), k = b.dataset.useraction; if (!u) return;
      if (k === 'ban') { if (!can('players.moderate')) return toast('Permission denied.'); if (RBAuth.setBanned(uid, !u.banned)) { toast(u.banned ? 'Player unbanned.' : 'Player banned.'); V(); } else toast('Action blocked.'); }
      else if (k === 'mute') { if (!can('players.moderate')) return toast('Permission denied.'); setMeta(uid, { muted: !u.muted }, u.muted ? 'Player unmuted.' : 'Player muted.'); }
      else if (k === 'freeze') { if (!can('players.moderate')) return toast('Permission denied.'); setMeta(uid, { frozen: !u.frozen }, u.frozen ? 'Account unfrozen.' : 'Account frozen.'); }
      else if (k === 'watch') { if (!can('players.flags')) return toast('Permission denied.'); setMeta(uid, { watchlisted: !u.watchlisted }, u.watchlisted ? 'Removed from watchlist.' : 'Added to watchlist.'); }
      else if (k === 'setbal') { if (!can('players.balance')) return toast('Permission denied.'); var inp = s.querySelector('#ad-intel-bal'); if (RBAuth.setUserBal(uid, parseFloat(inp.value) || 0)) { toast('Balance updated.'); V(); } }
      else if (k === 'savenote') { if (!can('players.notes')) return toast('Permission denied.'); var note = s.querySelector('#ad-note'); setMeta(uid, { adminNote: note ? note.value : '' }, 'Staff note saved.'); }
      else if (k === 'testoff') { if (!can('test.manage')) return toast('Permission denied.'); setMeta(uid, { testMode: false, testProfile: 'normal' }, 'QA test mode removed.'); }
    }); });

    s.querySelectorAll('.ad-role-select').forEach(function (sel) { sel.addEventListener('change', function () { if (RBAuth.setRole(sel.dataset.uid, sel.value)) { toast('Role updated.'); V(); } else { toast('Role change blocked by hierarchy rules.'); V(); } }); });
    var promote = s.querySelector('#ad-promote'); if (promote) promote.addEventListener('click', function () { var uid = s.querySelector('#ad-promote-user').value, r = s.querySelector('#ad-promote-role').value; if (!uid) return toast('Choose a player first.'); if (RBAuth.setRole(uid, r)) { toast('Staff role assigned.'); V(); } else toast('Role assignment blocked.'); });

    s.querySelectorAll('.adtgl').forEach(function (sw) { sw.addEventListener('click', function () { toggleSwitch(sw); }); sw.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleSwitch(sw); } }); });
    var savegames = s.querySelector('#ad-savegames'); if (savegames) savegames.addEventListener('click', function () { if (!can('games.manage')) return toast('Permission denied.'); s.querySelectorAll('.adtgl[data-cfgkey^="games."]').forEach(function (sw) { RBCFG.set(sw.dataset.cfgkey, sw.getAttribute('aria-checked') === 'true' ? 1 : 0); }); RBAuth.audit('games.settings', '', 'Game availability updated'); if (window.RBApplyFlags) RBApplyFlags(); toast('Game controls saved.'); V(); });

    var addTest = s.querySelector('#ad-add-test'); if (addTest) addTest.addEventListener('click', function () { if (!can('test.manage')) return toast('Permission denied.'); var uid = s.querySelector('#ad-test-user').value; if (!uid) return toast('Choose a player first.'); setMeta(uid, { testMode: true, testProfile: 'normal' }, 'QA test mode enabled.'); });
    s.querySelectorAll('[data-test-save]').forEach(function (b) { b.addEventListener('click', function () { if (!can('test.manage')) return toast('Permission denied.'); var uid = b.dataset.testSave, sel = null; s.querySelectorAll('.ad-test-profile').forEach(function (x) { if (x.dataset.uid === uid) sel = x; }); setMeta(uid, { testMode: true, testProfile: sel ? sel.value : 'normal' }, 'QA scenario label saved.'); }); });

    var save = s.querySelector('#ad-save-settings'); if (save) save.addEventListener('click', function () { if (!can('settings.manage')) return toast('Permission denied.'); s.querySelectorAll('[data-cfgkey]').forEach(function (el) { var v = el.type === 'number' ? (parseFloat(el.value) || 0) : el.value; RBCFG.set(el.dataset.cfgkey, v); }); RBAuth.audit('settings.update', '', 'Global settings updated'); if (window.RBApplyFlags) RBApplyFlags(); RBAuth.refresh(); toast('Settings saved.'); V(); });
    var clearBets = s.querySelector('#ad-clear-bets'); if (clearBets) clearBets.addEventListener('click', function () { if (role(RBAuth.current()) !== 'owner' || !confirm('Clear the entire local bet history?')) return; RBAuth.clearBetLog(); toast('Bet history cleared.'); V(); });
    var clearAudit = s.querySelector('#ad-clear-audit'); if (clearAudit) clearAudit.addEventListener('click', function () { if (role(RBAuth.current()) !== 'owner' || !confirm('Clear the local admin audit log?')) return; RBAuth.clearAudit(); toast('Audit log cleared.'); V(); });
    var reset = s.querySelector('#ad-reset'); if (reset) reset.addEventListener('click', function () { if (role(RBAuth.current()) !== 'owner') return toast('Owner access required.'); if (!confirm('Factory reset this browser? This removes ALL local users, bets, sessions and admin logs.')) return; RBAuth.resetAll(); });
  }

  function register() { if (window.RB) RB.V.admin = V; }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', register); else register();
  window.addEventListener('hashchange', function () { if (location.hash.slice(1).split('/')[0] === 'admin') V(); });
  window.RBAdmin = { refresh: V, state: S };
})();
