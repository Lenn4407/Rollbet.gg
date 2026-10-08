/* Case Battles (rebuilt): create page, case picker, waiting room, horizontal reels, results, lobby/replay.
   Modes: 1v1, 1v1v1, 1v1v1v1, 1v1v1v1v1v1, 2v2, 2v2v2, 3v3 | Versions: Standard, Group | Cursed, Terminal, Private, Affiliates, Min level, Funding.
   Winners split the pot (sum of every pull). Demo only. */
(function () {
  var RB = window.RB, V = RB.V, A = RB.A, q = RB.q, sec = RB.sec, bal = RB.bal, setBal = RB.setBal, fl = RB.fl, f2 = RB.f2, rf = RB.rf, rnd = RB.rnd, toast = RB.toast, esc = RB.esc, pc = RB.pc, ic = RB.ic, av = RB.av, doc = document;
  var MODES = { '1v1': { n: 2, t: [[0], [1]], cols: 2 }, '1v1v1': { n: 3, t: [[0], [1], [2]], cols: 3 }, '1v1v1v1': { n: 4, t: [[0], [1], [2], [3]], cols: 4 }, '1v1v1v1v1v1': { n: 6, t: [[0], [1], [2], [3], [4], [5]], cols: 3 }, '2v2': { n: 4, t: [[0, 1], [2, 3]], cols: 2 }, '2v2v2': { n: 6, t: [[0, 1], [2, 3], [4, 5]], cols: 2 }, '3v3': { n: 6, t: [[0, 1, 2], [3, 4, 5]], cols: 3 } };
  var BOTS = ['Bombaclat', 'Meek Mill', '9/Eleven', 'NightOwl', 'Zeke', 'LuckyLu', 'Wrex', 'Koala', 'Blorp', 'Doge', 'Frostbyte', 'Nova', 'Pixel', 'Rexxy', 'SaddamH', 'BigLaden'];
  var S = { cases: [], mode: '1v1', ver: 'std', cur: 0, term: 0, priv: 0, aff: 0, lvl: 0, fund: 0, hist: [], sort: 'date', q: '', pr: 'all', dir: -1, X: null }, CW = 112, WIN = 30, ST = 3, MAXC = 12, uid = 0;
  var T = function (ms) { return ms * (RB.speed || 1); }, $ = function (i) { return doc.getElementById(i); }, CS = function () { return RB.CS_(); };
  function me() { try { var u = window.RBAuth && RBAuth.current && RBAuth.current(); return u && u.name ? u.name : 'You'; } catch (e) { return 'You'; } }
  function sw(on, k) { return '<button type="button" class="swt' + (on ? ' on' : '') + '" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" data-act="btg" data-k="' + k + '"><i></i></button>'; }
  function costOf() { var m = MODES[S.mode], base = S.cases.reduce(function (a, i) { return a + CS()[i][1]; }, 0); return { base: base, cost: fl(base * (1 + S.fund / 100 * (m.n - 1))) }; }

  /* ---------------- create page ---------------- */
  function renderCreate() {
    var c = costOf(), cnt = {}, order = [], s = sec('battles');
    S.cases.forEach(function (i) { if (!cnt[i]) { cnt[i] = 0; order.push(i); } cnt[i]++; });
    s.innerHTML = '<div class="bt2-page"><div class="bt2-bar"><a class="btback" href="#battles">&lsaquo; Back to lobby</a><span class="t">' + ic('sw') + 'Battles Creation</span><span class="sp"></span><span class="lb2">Total Cost</span>' + pc(c.cost) + '<button class="go2" data-act="bcreate">' + ic('sw') + 'Create</button></div>' +
      '<div class="bt2-mv"><div><h5>Choose A Mode</h5><div class="bt2-modes">' + Object.keys(MODES).map(function (m) { return '<button type="button" class="' + (S.mode === m ? 'on' : '') + '" data-act="bmode" data-k="' + m + '">' + ic('usr') + '<span>' + m + '</span></button>'; }).join('') + '</div></div><div><h5>Choose Version</h5><div class="bt2-ver"><button type="button" class="' + (S.ver === 'std' ? 'on' : '') + '" data-act="bver" data-k="std"><i>VS</i>Standard</button><button type="button" class="' + (S.ver === 'grp' ? 'on' : '') + '" data-act="bver" data-k="grp">' + ic('usr') + 'Group</button></div></div></div>' +
      '<div class="bt2-slots">' + order.map(function (i) { return '<div class="slot2"><button class="x" data-act="brm" data-i="' + i + '" aria-label="Remove one">&times;</button>' + (cnt[i] > 1 ? '<span class="cn">&times;' + cnt[i] + '</span>' : '') + RB.chest(i) + '<b>' + esc(CS()[i][0]) + '</b>' + pc(CS()[i][1]) + '</div>'; }).join('') + '<div class="slot2 add" data-act="bpick" role="button" tabindex="0" aria-label="Add case"><i>+</i></div></div>' +
      (S.ver === 'grp' ? '<p class="bt2-note">Group: every player\'s pulls are pooled and split equally between everyone.</p>' : '') +
      '<div class="bt2-opts"><span>' + ic('skl') + 'Cursed Mode ' + sw(S.cur, 'cur') + '</span><span>' + ic('tgt') + 'Terminal Mode ' + sw(S.term, 'term') + '</span><span>Private Battle ' + sw(S.priv, 'priv') + '</span><span>Affiliates Only ' + sw(S.aff, 'aff') + '</span><span class="sl">Min. Level <b>' + S.lvl + '</b><input type="range" id="bt-lvl" min="0" max="100" value="' + S.lvl + '" aria-label="Min level"></span><span class="sl">Battle Funding <b id="bt-fv">' + S.fund + '%</b><input type="range" id="bt-fund" min="0" max="100" value="' + S.fund + '" aria-label="Battle funding"></span></div></div>';
  }
  A.bmode = function (a) { S.mode = a.dataset.k; renderCreate(); };
  A.bver = function (a) { S.ver = a.dataset.k; renderCreate(); };
  A.btg = function (a) { var k = a.dataset.k; S[k] = S[k] ? 0 : 1; renderCreate(); };
  A.brm = function (a) { var i = S.cases.lastIndexOf(+a.dataset.i); if (i > -1) S.cases.splice(i, 1); renderCreate(); };
  doc.addEventListener('input', function (e) {
    if (e.target.id === 'bt-lvl') { S.lvl = +e.target.value; e.target.previousElementSibling.textContent = S.lvl; }
    if (e.target.id === 'bt-fund') { S.fund = +e.target.value; e.target.previousElementSibling.textContent = S.fund + '%'; var t = q('.bt2-bar .pc'); if (t) t.outerHTML = pc(costOf().cost); }
  });

  /* ---------------- case picker ---------------- */
  var PR = { all: [0, 1e12], a: [0, 1000], b: [1000, 10000], c: [10000, 100000], d: [100000, 1e12] };
  function pickGrid() {
    var cs = CS(), r = PR[S.pr], g = q('#bt-pg'); if (!g) return;
    var l = cs.map(function (c, i) { return i; }).filter(function (i) { var p = cs[i][1]; return cs[i][0].toLowerCase().indexOf(S.q) > -1 && p >= r[0] && p < r[1]; }).sort(function (a, b) { return (cs[a][1] - cs[b][1]) * S.dir; });
    g.innerHTML = l.map(function (i) { var n = S.cases.filter(function (x) { return x === i; }).length; return '<div class="bpcard"><b>' + esc(cs[i][0]) + '</b>' + pc(cs[i][1]) + RB.chest(i) + (n ? '<div class="stp"><button data-act="bdec" data-i="' + i + '">&minus;</button><span>' + n + '</span><button data-act="badd" data-i="' + i + '">+</button></div>' : '<button class="add" data-act="badd" data-i="' + i + '">+</button>') + '<button class="inf" data-act="drops" data-i="' + i + '" aria-label="Items inside">i</button></div>'; }).join('') || '<div class="empty" style="grid-column:1/-1">No cases found.</div>';
    q('#bt-pc').innerHTML = pc(costOf().cost);
  }
  A.bpick = function () {
    var d = q('#bt-pick'); if (!d) { doc.body.insertAdjacentHTML('beforeend', '<dialog id="bt-pick" class="bt2-pick"><div class="ph2"><span class="t">' + ic('sw') + 'Battles Creation</span><span class="sp"></span><label class="se">' + ic('srch') + '<input id="bt-q" placeholder="Search for cases..." aria-label="Search cases"></label><label class="se">Price Range: <select id="bt-pr"><option value="all">All</option><option value="a">Under 1,000</option><option value="b">1,000 - 10,000</option><option value="c">10,000 - 100,000</option><option value="d">100,000+</option></select></label><label class="se" style="color:#f38713">Sort by: <select id="bt-sort"><option value="-1">Highest</option><option value="1">Lowest</option></select></label><button class="x2" data-act="bpdone" aria-label="Close">&times;</button></div><div class="pg" id="bt-pg"></div><div class="pf"><span class="lb2">Total Cost</span><span id="bt-pc"></span><span class="sp"></span><button class="go2" data-act="bpdone">' + ic('sw') + 'Create</button></div></dialog>'); d = q('#bt-pick');
      q('#bt-q').addEventListener('input', function () { S.q = this.value.toLowerCase(); pickGrid(); }); q('#bt-pr').addEventListener('change', function () { S.pr = this.value; pickGrid(); }); q('#bt-sort').addEventListener('change', function () { S.dir = +this.value; pickGrid(); }); }
    pickGrid(); d.showModal();
  };
  A.badd = function (a) { if (S.cases.length >= MAXC) return toast('Maximum ' + MAXC + ' cases per battle.'); S.cases.push(+a.dataset.i); pickGrid(); RB.beep(660, .05, .03); };
  A.bdec = function (a) { var i = S.cases.lastIndexOf(+a.dataset.i); if (i > -1) S.cases.splice(i, 1); pickGrid(); };
  A.bpdone = function () { var d = q('#bt-pick'); if (d) d.close(); renderCreate(); };

  /* ---------------- battle model ---------------- */
  function makeX() {
    var m = MODES[S.mode], c = costOf(), n = m.n, i, r, ci = S.cases.slice(), cs = ci.map(function (k) { return CS()[k]; });
    var rg = (window.RBAuth && RBAuth.rigFor ? RBAuth.rigFor('battles') : null), pulls = ci.map(function (k) { var row = []; for (i = 0; i < n; i++) row.push(RBPull(k, i === 0 ? rg : null)); return row; });
    var names = [me()], pool = BOTS.slice().sort(function () { return rf() - .5; }); for (i = 1; i < n; i++) names.push(pool[i]);
    return { id: ++uid, mode: S.mode, ver: S.ver, cur: S.cur, term: S.term, priv: S.priv, aff: S.aff, lvl: S.lvl, fund: S.fund, ci: ci, cs: cs, n: n, teams: S.ver === 'grp' ? [m.t.reduce(function (a, t) { return a.concat(t); }, [])] : m.t, cols: m.cols, base: c.base, cost: c.cost, names: names, joined: [1], ph: 'wait', rd: 0, R: ci.length, pulls: pulls, run: names.map(function () { return 0; }), reels: [], last: [], landed: 0, cnt: 0, t: Date.now(), replay: 0, done: 0 };
  }
  function outcome(X) {
    var n = X.n, tot = [], sc = [], i, r; for (i = 0; i < n; i++) { tot.push(0); for (r = 0; r < X.R; r++) tot[i] += X.pulls[r][i].v; sc.push(X.term ? X.pulls[X.R - 1][i].v : tot[i]); }
    var pot = tot.reduce(function (a, b) { return a + b; }, 0), win;
    if (X.ver === 'grp') win = X.teams[0].slice(); else { var ts = X.teams.map(function (t) { return t.reduce(function (a, k) { return a + sc[k]; }, 0); }), best = 0; ts.forEach(function (v, k) { if (X.cur ? v < ts[best] : v > ts[best]) best = k; }); win = X.teams[best].slice(); }
    return { tot: tot, pot: fl(pot), win: win, share: fl(pot / win.length) };
  }
  function nj(X) { return X.joined.filter(Boolean).length; }
  function cancelX() { var X = S.X; if (!X || X.ph !== 'wait' || X.replay) { if (X && X.replay) S.X = null; return; } X.dead = 1; setBal(bal() + X.cost); S.X = null; toast('Battle cancelled \u2014 ' + f2(X.cost) + ' refunded.'); }
  A.bcreate = function () {
    var c = costOf(); if (!S.cases.length) return toast('Add at least one case.'); if (c.cost > bal()) return toast('Not enough balance.');
    if (S.X && !S.X.replay && S.X.ph !== 'done') { if (S.X.ph === 'wait') cancelX(); else return toast('Finish your current battle first.'); }
    setBal(bal() - c.cost); S.X = makeX(); S.cases = []; location.hash = '#battles/room'; RB.beep(520, .08, .04);
  };
  RB.recreate = function (ci, mode) { S.cases = (ci || []).slice(); if (mode && MODES[mode]) S.mode = mode; location.hash = '#battles/create'; };

  /* ---------------- room rendering ---------------- */
  function card2(d) { var gem = d.k === 4; return '<div class="rc2' + (gem ? ' gem' : '') + '" style="--rc:' + RB.tierColors[d.k] + '">' + (gem ? '<i class="gm4"></i>' : RB.itemArt(d.i)) + '<b>' + f2(d.v) + '</b></div>'; }
  function head(X, p) { var j = X.joined[p]; return j ? av(X.names[p], p, '') + '<b>' + esc(X.names[p]) + '</b><span class="tot"><i class="gmi"></i><b id="tt' + p + '">' + f2(X.run[p]) + '</b></span>' : '<i class="spn"></i><b>...</b><span class="tot"><i class="gmi"></i><b>0.00</b></span>'; }
  function body(X, p) {
    if (X.ph === 'done') { var o = X.out, w = o.win.indexOf(p) > -1; return '<div class="res ' + (w ? 'w' : 'l') + '">' + (w ? '<small>WINNER</small><span><i class="gmi"></i>' + f2(o.share) + '</span>' : 'LOST BATTLE') + '</div>' + (p === 0 ? '<div class="rec"><button class="ico" data-bt="replay" aria-label="Replay">&#10227;</button><button class="rb" data-bt="rec">' + ic('sw') + ' Recreate Battle</button></div>' : '') + '<i class="bar ' + (w ? 'w' : 'l') + '"></i>'; }
    if (!X.joined[p]) return X.ph === 'wait' ? '<button class="call" data-bt="call" data-p="' + p + '">' + ic('usr') + ' Call Bot</button>' : '';
    if (X.ph === 'wait' || X.ph === 'count') return '<div class="rdy"><i>&#10003;</i><span>' + (p === 0 ? 'Player' : 'Bot') + ' Ready</span></div>';
    var rl = X.reels[p]; return rl ? '<div class="rl2"><div class="rl2-tr" style="padding-left:calc(50% - 50px);transform:translateX(-' + (rl.idx * CW) + 'px)">' + rl.cards.map(card2).join('') + '</div><i class="mk t"></i><i class="mk b"></i></div>' : '';
  }
  function title(X) { return X.ph === 'wait' ? 'Waiting For Players (' + nj(X) + '/' + X.n + ')' : X.ph === 'count' ? 'Starting...' : X.ph === 'spin' ? 'Battle (' + (X.rd + 1) + '/' + X.R + ')' : 'Battle Finished (' + X.R + '/' + X.R + ')'; }
  function roomHTML(X) {
    var i, p, cells = '', slots = '', dots = '', nSl = Math.max(7, X.R);
    for (i = 0; i < nSl; i++) slots += i < X.R ? '<button type="button" class="cs2' + (X.ph !== 'wait' && i === X.rd && X.ph !== 'done' ? ' on' : '') + '" id="cs' + i + '" data-bt="drops" data-i="' + X.ci[i] + '">' + RB.chest(X.ci[i]) + '</button>' : '<i class="cs2 e"></i>';
    for (i = 0; i < X.R; i++) dots += '<i id="bd' + i + '" class="' + (X.ph === 'done' || (X.ph === 'spin' && i < X.rd) ? 'ok' : '') + '"></i>';
    X.teams.forEach(function (t) { t.forEach(function (pl) { cells += '<div class="pnl' + (X.ph === 'done' && X.out.win.indexOf(pl) > -1 ? ' win' : X.ph === 'done' ? ' lose' : '') + '" id="pn' + pl + '"><div class="ph" id="ph' + pl + '">' + head(X, pl) + '</div><div class="pb" id="pb' + pl + '">' + body(X, pl) + '</div></div>'; }); });
    var fl_ = (X.cur ? '<span class="bdg">' + ic('skl') + '</span>' : '') + (X.term ? '<span class="bdg">' + ic('tgt') + '</span>' : '');
    return '<div class="bt2-wrap" id="bt-room"><div class="bt2-top"><a class="btback" href="#battles">&lsaquo; Back to lobby</a><div class="mid"><b id="bt-ttl">' + title(X) + '</b><span class="dots" id="bt-dots">' + dots + '</span></div><div class="tl">' + (X.ph === 'wait' ? '<button type="button" data-bt="callall">Call all bots</button>' : '') + '<button type="button" data-bt="link">&#128279;</button><button type="button" data-bt="fair">Fairness</button></div></div>' +
      '<div class="bt2-info"><span class="mode">' + (X.ver === 'grp' ? 'Group ' : '') + X.mode + '</span>' + fl_ + '<div class="cs">' + slots + '</div><span class="tv">Total Value ' + pc(X.base) + '</span></div>' +
      '<div class="bt2-grid" style="--c:' + X.cols + '">' + cells + '<div class="vs"><b>VS</b></div><div class="cnt" id="bt-cnt" hidden></div></div></div>';
  }
  V.battles = function (sub) {
    var s = sec('battles'); if (sub !== 'room' && S.X && S.X.ph === 'wait') cancelX();
    if (sub === 'create') return renderCreate();
    if (sub === 'room') { if (!S.X) { location.hash = '#battles'; return; } s.innerHTML = roomHTML(S.X); return; }
    lobby(s);
  };
  function lobby(s) {
    var l = S.hist.slice().sort(function (a, b) { return S.sort === 'price' ? b.cost - a.cost : b.t - a.t; }), X = S.X, live = X && X.ph !== 'done' && !X.replay;
    s.innerHTML = '<div class="bt2-page"><div class="gt"><span class="t">' + ic('sw') + 'Battles Lobby</span>' + pc(bal(), 'xl') + '<span class="sp"></span><span class="lb2"><span class="n">' + (l.length + (live ? 1 : 0)) + '</span> Battles</span><span class="dv"></span><span class="sortw"><b class="' + (S.sort === 'date' ? 'a' : '') + '">Sort by Date</b>' + sw(S.sort === 'price', 'bsortx').replace('btg', 'bsort') + '<b class="' + (S.sort === 'price' ? 'a' : '') + '">Sort by Price</b></span><span class="dv"></span><a class="go2" href="#battles/create">' + ic('sw') + 'Create</a></div><div class="lbl3">All Battles</div>' +
      (live ? '<div class="brow live"><div class="mch"><span class="mc">' + X.mode + '</span></div><div class="pls">' + X.names.map(function (n, i) { return av(X.joined[i] ? n : '?', i, ''); }).join('') + '</div><div class="strip">' + X.ci.map(function (i) { return RB.chest(i); }).join('') + '</div>' + pc(X.cost) + '<span class="vd"></span><a class="rp" href="#battles/room">' + ic('eye') + 'Watch</a></div>' : '') +
      (l.length ? l.map(function (b) { return '<div class="brow"><div class="mch">' + (b.cur ? '<span class="mc sk">' + ic('skl') + '</span>' : '') + (b.term ? '<span class="mc tg">' + ic('tgt') + '</span>' : '') + (b.ver === 'grp' ? '<span class="mc">Group</span>' : '') + (b.priv ? '<span class="mc">Private</span>' : '') + '<span class="mc">' + b.mode + '</span></div><div class="pls">' + b.names.map(function (n, i) { return av(n, i, b.out.win.indexOf(i) > -1 ? 'w' : ''); }).join('') + '</div><div class="strip">' + b.ci.map(function (i) { return RB.chest(i); }).join('') + '</div>' + pc(b.cost) + '<span class="vd"></span><span class="res3 ' + (b.you ? 'w' : 'l') + '">' + (b.you ? '+' + f2(b.out.share) : 'Lost') + '</span><button class="rp" data-act="replay" data-i="' + S.hist.indexOf(b) + '">' + ic('eye') + 'Replay</button></div>'; }).join('') : (live ? '' : '<div class="empty">No battles yet. Press Create to start one.</div>')) + '</div>';
  }
  A.bsort = function () { S.sort = S.sort === 'date' ? 'price' : 'date'; V.battles(); };
  A.replay = function (a) {
    var b = S.hist[+a.dataset.i]; if (!b) return; if (S.X && !S.X.replay && S.X.ph !== 'done') return toast('Finish your current battle first.');
    var X = JSON.parse(JSON.stringify(b)); X.id = ++uid; X.ph = 'count'; X.joined = X.names.map(function () { return 1; }); X.rd = 0; X.run = X.names.map(function () { return 0; }); X.reels = []; X.last = []; X.replay = 1; X.srcId = b.id; X.done = 0; X.out = null; S.X = X; location.hash = '#battles/room'; setTimeout(function () { if (S.X === X) countdown(X); }, T(500));
  };

  /* ---------------- room events ---------------- */
  function live(X) { return S.X === X && !X.dead && $('bt-room'); }
  function setTitle(X, t) { var e = $('bt-ttl'); if (e && S.X === X) e.textContent = t; }
  function bodyEl(X, p) { return $('pb' + p); }
  function paintPlayer(X, p) { if (!live(X)) return; var h = $('ph' + p), b = $('pb' + p); if (h) h.innerHTML = head(X, p); if (b) b.innerHTML = body(X, p); }
  function callBot(X, p) { if (X.ph !== 'wait' || X.joined[p]) return; X.joined[p] = 1; paintPlayer(X, p); setTitle(X, title(X)); RB.beep(520 + p * 70, .08, .04); if (nj(X) === X.n) setTimeout(function () { if (S.X === X && !X.dead) countdown(X); }, T(600)); }
  function countdown(X) {
    X.ph = 'count'; var c = 3, cn; var cb = q('.bt2-top .tl button[data-bt=callall]'); if (cb) cb.remove();
    (function tick() { if (S.X !== X || X.dead) return; cn = $('bt-cnt'); if (c === 0) { if (cn) cn.hidden = true; spinRound(X, 0); return; } setTitle(X, 'Starting in ' + c + '...'); if (cn) { cn.hidden = false; cn.innerHTML = '<b class="pop">' + c + '</b>'; } RB.beep(400 + (3 - c) * 120, .12, .05); c--; setTimeout(tick, T(750)); })();
  }
  function spinRound(X, r) {
    if (S.X !== X || X.dead) return; if (r >= X.R) return finish(X);
    X.ph = 'spin'; X.rd = r; setTitle(X, title(X)); var p, maxd = 0;
    for (var i = 0; i < X.R; i++) { var cs = $('cs' + i); if (cs) cs.classList.toggle('on', i === r); var bd = $('bd' + i); if (bd && i < r) bd.classList.add('ok'); }
    for (p = 0; p < X.n; p++) (function (p) {
      var ci = X.ci[r], cards = [], k, d = X.pulls[r][p], old = X.reels[p], dur = 3000 + p * 220; maxd = Math.max(maxd, dur);
      for (k = 0; k < 40; k++) cards.push(RBPull(ci)); if (old) for (k = -ST; k <= ST; k++) if (old.cards[old.idx + k]) cards[ST + k] = old.cards[old.idx + k]; cards[WIN] = d;
      var jit = Math.round((rf() - .5) * 40); X.reels[p] = { cards: cards, idx: WIN, jit: jit }; var b = $('pb' + p); if (!b || S.X !== X) { setTimeout(function () { land(X, r, p); }, T(dur)); return; }
      b.innerHTML = '<div class="rl2"><div class="rl2-tr" id="rt' + p + '" style="padding-left:calc(50% - 50px)">' + cards.map(card2).join('') + '</div><i class="mk t"></i><i class="mk b"></i></div>';
      var tr = $('rt' + p); tr.style.transition = 'none'; tr.style.transform = 'translateX(-' + (ST * CW) + 'px)'; void tr.offsetWidth; tr.style.transition = 'transform ' + T(dur) / 1000 + 's cubic-bezier(.12,.72,.1,1)'; tr.style.transform = 'translateX(-' + (WIN * CW + jit) + 'px)';
      (function loop() { if (!tr.isConnected) return; var tx = -new DOMMatrix(getComputedStyle(tr).transform).m41, idx = Math.round((tx + jit * 0) / CW), kids = tr.children; if (tr._c !== idx) { if (tr._c != null && kids[tr._c]) kids[tr._c].classList.remove('ctr'); if (kids[idx]) kids[idx].classList.add('ctr'); tr._c = idx; if (idx !== ST) RB.beep(500 + (idx % 5) * 20, .02, .008); } if (!tr._done) requestAnimationFrame(loop); })();
      setTimeout(function () { tr._done = 1; land(X, r, p); }, T(dur) + 60);
    })(p);
    setTimeout(function () { spinRound(X, r + 1); }, T(maxd) + T(1500));
  }
  function land(X, r, p) {
    var d = X.pulls[r][p], from = X.run[p]; X.run[p] = fl(from + d.v); X.last[p] = d; if (!live(X)) return;
    var e = $('tt' + p), t0 = Date.now(); (function a() { var f = Math.min(1, (Date.now() - t0) / T(600)); if (e) e.textContent = f2(from + (X.run[p] - from) * f); if (f < 1 && e && e.isConnected) requestAnimationFrame(a); })();
    RB.beep(600 + p * 80, .1, .04); var rl = q('#pb' + p + ' .rl2'), good = d.v / X.cs[r][1] >= 3;
    if (rl) { var tr = rl.firstChild, k = tr.children[WIN]; if (k) k.classList.add('hit'); if (good && p === 0) { rl.insertAdjacentHTML('beforeend', '<i class="lg"></i>'); RB.beep(988, .3, .06); setTimeout(function () { RB.beep(1318, .3, .05); }, T(140)); setTimeout(function () { var l = rl.querySelector('.lg'); if (l) l.remove(); }, T(2300)); } else if (good) { rl.classList.add('glow'); } }
  }
  function finish(X) {
    if (S.X !== X || X.dead || X.done) return; X.done = 1; X.ph = 'done'; X.out = outcome(X); X.you = X.out.win.indexOf(0) > -1; var o = X.out;
    for (var p = 0; p < X.n; p++) X.run[p] = o.tot[p];
    if (!X.replay) {
      if (X.you) setBal(bal() + o.share); var prof = fl((X.you ? o.share : 0) - X.cost); if (window.RBAuth && RBAuth.record) RBAuth.record('Battles', X.cost, X.you ? o.share / X.cost : 0, prof);
      var snap = JSON.parse(JSON.stringify(X)); snap.reels = []; snap.last = []; S.hist.unshift(snap); S.hist = S.hist.slice(0, 30);
    }
    var room = $('bt-room'); if (!room) { if (!X.replay) toast(X.you ? 'You won the battle: +' + f2(o.share) : 'You lost the battle.'); return; }
    setTitle(X, title(X)); for (var i = 0; i < X.R; i++) { var bd = $('bd' + i); if (bd) bd.classList.add('ok'); }
    for (p = 0; p < X.n; p++) { var pn = $('pn' + p), tt = $('tt' + p); if (tt) tt.textContent = f2(o.tot[p]); if (pn) pn.classList.add(o.win.indexOf(p) > -1 ? 'win' : 'lose'); var b = $('pb' + p); if (b) b.innerHTML = body(X, p); }
    room.style.position = 'relative'; RB.confetti(room); RB.beep(X.you ? 880 : 200, .5, .07); if (X.you) { setTimeout(function () { RB.beep(1175, .4, .06); }, T(180)); RB.coins(30); }
  }
  doc.addEventListener('click', function (e) {
    var t = e.target.closest('[data-bt]'), X = S.X; if (!t || !X || !$('bt-room')) return; var k = t.dataset.bt;
    if (k === 'call') callBot(X, +t.dataset.p);
    else if (k === 'callall') { for (var p = 1; p < X.n; p++) setTimeout(function (pp) { callBot(X, pp); }.bind(null, p), T(p * 260)); }
    else if (k === 'drops') RB.showDrops(+t.dataset.i); else if (k === 'fair') toast('Pulls use your browser\u2019s secure random generator.'); else if (k === 'link') toast('Demo battle \u2014 nothing to share.');
    else if (k === 'rec') { RB.recreate(X.ci, X.mode); S.cur = X.cur; S.term = X.term; S.priv = X.priv; S.aff = X.aff; S.lvl = X.lvl; S.fund = X.fund; S.ver = X.ver; renderCreate(); }
    else if (k === 'replay') { var src = S.hist.filter(function (h) { return h.id === (X.srcId || X.id); })[0]; if (src) A.replay({ dataset: { i: S.hist.indexOf(src) } }); }
  });
  RB.route();
})();
