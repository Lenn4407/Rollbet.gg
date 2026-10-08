/* Battles, Dice Duels, Blackjack, Upgrader. Client-side demo; balance shared via localStorage (KEY).
   Replace bal()/setBal() with your backend. */
(function () {
  var doc = document, A = {}, V = {};
  function q(s) { return doc.querySelector(s); }
  function fl(n) { return Math.floor(n * 100 + 1e-9) / 100; }
  function f2(n) { return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function bal() { return window.RBAuth ? RBAuth.bal() : 0; }
  function head() { if (window.RBAuth) RBAuth.refresh(); }
  function setBal(n) { if (window.RBAuth) RBAuth.setBal(n); }
  function rec(game, bet, mult, payout) { if (window.RBAuth) RBAuth.record(game, bet, mult, payout); }
  function ini(s) { return (s || '?').split(' ').slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase(); }
  function chest(i, e) { e = e || CS[i] || ['?', 0]; var img = e[2]; if (img && img.indexOf('ch') === 0) return '<i class="cimg ' + img + '"></i>'; if (img && img.indexOf('data:') === 0) return '<i class="cimg ph" style="background-image:url(\'' + img + '\')"></i>'; return '<i class="cimg ph" style="--h:' + (i * 53 % 360) + '">' + ini(e[0]) + '</i>'; }
  function itemArt(i, e) { e = e || IT[i] || ['?', 0]; var img = e[2]; if (img && img.indexOf('im') === 0) return '<i class="im ' + img + '"></i>'; if (img && img.indexOf('data:') === 0) return '<i class="im ph" style="background-image:url(\'' + img + '\')"></i>'; return '<i class="im ph" style="--h:' + (i * 53 % 360) + '">' + ini(e[0]) + '</i>'; }
  function rf() { var a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; }
  function rnd(n) { return Math.floor(rf() * n); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function num(v) { return fl(parseFloat(String(v).replace(/,/g, '')) || 0); }
  function ic(n, c) { return '<svg class="ic ' + (c || '') + '" aria-hidden="true"><use href="#' + n + '"/></svg>'; }
  function pc(n, c) { var p = f2(n).split('.'); return '<span class="pc ' + (c || '') + '"><svg class="coin" aria-hidden="true"><use href="#coin"/></svg>' + p[0] + '<small>.' + p[1] + '</small></span>'; }
  function toast(t) {
    var e = q('#toast'); if (!e) { doc.body.insertAdjacentHTML('beforeend', '<div id="toast" role="status"></div>'); e = q('#toast'); }
    e.textContent = t; e.className = 'show'; clearTimeout(toast.t); toast.t = setTimeout(function () { e.className = ''; }, 2400);
  }
  function hf(n) { var p = f2(n).split('.'); return p[0] + '.<small>' + p[1] + '</small>'; }
  function sec(n) { return q('[data-view="' + n + '"]'); }
  function av(n, i, x) { return '<i class="pav ' + (x || '') + '" style="background:hsl(' + (i * 67 % 360) + ' 50% 34%)">' + esc(n[0]) + '</i>'; }
  function sw(on, act, k) { return '<span class="sw ' + (on ? 'on' : '') + '" role="switch" aria-checked="' + !!on + '" tabindex="0" data-act="' + act + '" data-k="' + (k || '') + '"></span>'; }
  function hex(n) { var a = new Uint8Array(n); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }

  /* ================= BATTLES ================= */
  function CS_() { return RBCFG.get('cases'); }
  Object.defineProperty(window, '__CS', { get: CS_ });
  var CS = new Proxy([], { get: function (_, p) { var a = CS_(); return a[p] !== undefined ? a[p] : Array.prototype[p]; }, has: function (_, p) { return p in CS_(); } });
  var NP = { '1v1': 2, '1v1v1': 3, '1v1v1v1': 4, '2v2': 4 };
  var B = { cases: [], mode: '1v1', cur: 0, term: 0, priv: 0, lvl: 0, fund: 0, list: [], sort: 'date', q: '', dir: -1, pr: 'all' };
  function bcost() { return B.cases.reduce(function (a, i) { return a + CS[i][1]; }, 0); }
  V.battles = function (sub) {
    var s = sec('battles'), h = '';
    if (sub === 'create') {
      h = '<div class="gt"><a class="bk" href="#battles" aria-label="Back">&larr;</a><span class="t">' + ic('sw') + 'Battles Creation</span><span class="sp"></span><span class="lb2">Battle Cost</span>' + pc(bcost()) + '<span class="dv"></span><button class="go2" data-act="bcreate">' + ic('sw') + 'Create</button></div>' +
        '<div class="fr"><select class="dk" id="b-mode" aria-label="Mode">' + Object.keys(NP).map(function (m) { return '<option' + (m === B.mode ? ' selected' : '') + ' value="' + m + '">Mode: ' + m + '</option>'; }).join('') + '</select><span class="dv"></span><button class="dk on">Standard</button><button class="dk" disabled>Group</button><span class="sp"></span>' +
        '<span class="lb2">Min. Level <b>' + B.lvl + '</b><input type="range" id="b-lvl" min="0" max="100" value="' + B.lvl + '" aria-label="Min level"></span><span class="dv"></span><span class="lb2">Battle Funding <b>' + B.fund + '%</b><input type="range" id="b-fund" min="0" max="100" value="' + B.fund + '" aria-label="Battle funding"></span></div>' +
        '<div class="box2 slots">' + B.cases.map(function (i, k) { return '<div class="slot"><button class="x" data-act="rmcase" data-i="' + k + '" aria-label="Remove">&times;</button>' + chest(i) + '' + CS[i][0] + pc(CS[i][1]) + '</div>'; }).join('') + '<div class="slot add" data-act="pick" role="button" tabindex="0" aria-label="Add case"><i>+</i></div></div>' +
        '<div class="fr" style="margin:22px 4px 0"><span class="lb2">Private Battle ' + sw(B.priv, 'tg', 'priv') + '</span><span class="sp"></span><span class="lb2">' + ic('skl') + 'Cursed Mode ' + sw(B.cur, 'tg', 'cur') + '</span><span class="lb2">' + ic('tgt') + 'Terminal Mode ' + sw(B.term, 'tg', 'term') + '</span></div>';
    } else {
      var l = B.list.slice().sort(function (a, b) { return B.sort === 'price' ? b.cost - a.cost : b.t - a.t; });
      h = '<div class="gt"><span class="t">' + ic('sw') + 'Battles Lobby</span>' + pc(bal(), 'xl') + '<span class="sp"></span><span class="lb2"><span class="n">' + l.length + '</span> Battles</span><span class="dv"></span><span class="sortw"><b class="' + (B.sort === 'date' ? 'a' : '') + '">Sort by Date</b>' + sw(B.sort === 'price', 'bsort') + '<b class="' + (B.sort === 'price' ? 'a' : '') + '">Sort by Price</b></span><span class="dv"></span><a class="go2" href="#battles/create">' + ic('sw') + 'Create</a></div><div class="lbl3">All Battles</div>' +
        (l.length ? l.map(function (b, bi) {
          var n = b.T.length, half = b.mode === '2v2' ? 2 : 1;
          var pl = b.T.map(function (t, i) { return av(i ? 'Bot ' + i : 'You', i, b.win.indexOf(i) > -1 ? 'w' : '') + ((i + 1) % half === 0 && i < n - 1 ? ic('sw') : ''); }).join('');
          return '<div class="brow"><div class="mch">' + (b.cur ? '<span class="mc sk">' + ic('skl') + '</span>' : '') + (b.term ? '<span class="mc tg">' + ic('tgt') + '</span>' : '') + '<span class="mc">' + b.mode + '</span></div><div class="pls">' + pl + '</div><div class="strip">' + b.cases.map(function (i) { return chest(i); }).join('') + '</div>' + pc(b.cost) + '<span class="vd"></span><button class="rp" data-act="replay" data-i="' + B.list.indexOf(b) + '">' + ic('eye') + 'Replay</button></div>';
        }).join('') : '<div class="empty">No battles yet. Press Create to start one.</div>');
    }
    s.innerHTML = h;
  };
  function pickerGrid() {
    var l = CS.map(function (c, i) { return i; }).filter(function (i) { var p = CS[i][1]; return CS[i][0].toLowerCase().indexOf(B.q) > -1 && (B.pr === 'all' || (B.pr === 'lo' ? p < 25000 : p >= 25000)); }).sort(function (a, b) { return (CS[a][1] - CS[b][1]) * B.dir; });
    q('#c-grid').innerHTML = l.map(function (i) { return '<div class="cc"><b>' + CS[i][0] + '</b>' + pc(CS[i][1]) + '' + chest(i) + '<button class="ad" data-act="addcase" data-i="' + i + '">' + (B.cases.indexOf(i) > -1 ? '+' + B.cases.filter(function (x) { return x === i; }).length : '+') + '</button></div>'; }).join('') || '<div class="empty" style="grid-column:1/-1">No cases found.</div>';
    q('#c-cost').innerHTML = pc(bcost());
  }
  A.pick = function () {
    if (!q('#case-dlg')) {
      doc.body.insertAdjacentHTML('beforeend', '<dialog id="case-dlg" class="big"><div class="dh"><span class="t" style="display:flex;align-items:center;gap:10px;font-weight:800;font-size:14px;text-transform:uppercase"><span style="color:#f38713">' + ic('sw') + '</span>Battles Creation</span><span class="sp"></span><label class="se">' + ic('srch') + '<input id="c-q" placeholder="Search for cases..." aria-label="Search cases"></label><label class="se">Price Range: <select id="c-pr"><option value="all">All</option><option value="lo">Under 25,000</option><option value="hi">25,000+</option></select></label><label class="se" style="color:#f38713">' + ic('flt') + ' Sort by: <select id="c-sort"><option value="-1">Highest</option><option value="1">Lowest</option></select></label><button class="bk" style="width:40px;height:40px" data-act="pickdone" aria-label="Close">X</button></div><div class="cgrid" id="c-grid"></div><div class="df"><span class="lb2">Total Cost</span><span id="c-cost"></span><span class="sp"></span><button class="go2" data-act="pickdone">' + ic('sw') + 'Create</button></div></dialog>');
      q('#c-q').addEventListener('input', function () { B.q = this.value.toLowerCase(); pickerGrid(); });
      q('#c-pr').addEventListener('change', function () { B.pr = this.value; pickerGrid(); });
      q('#c-sort').addEventListener('change', function () { B.dir = +this.value; pickerGrid(); });
    }
    pickerGrid(); q('#case-dlg').showModal();
  };
  A.addcase = function (a) { B.cases.push(+a.dataset.i); pickerGrid(); };
  A.rmcase = function (a) { B.cases.splice(+a.dataset.i, 1); V.battles('create'); };
  A.pickdone = function () { q('#case-dlg').close(); V.battles('create'); };
  A.tg = function (a) { var k = a.dataset.k; B[k] = B[k] ? 0 : 1; V.battles('create'); };
  A.bsort = function () { B.sort = B.sort === 'date' ? 'price' : 'date'; V.battles(); };
  A.replay = function (a) { var b = B.list[+a.dataset.i]; if (window.RBBattleSpin && b.RR) return RBBattleSpin({ ci: b.cases, cases: b.cs, n: b.T.length, RR: b.RR, RI: b.RI, T: b.T, win: b.win, you: b.you, share: b.share, mode: b.mode, replay: 1 }); toast(b.T.map(function (t, i) { return (i ? 'Bot ' + i : 'You') + ' ' + f2(t); }).join('  |  ') + (b.you ? '  (you won ' + f2(b.share) + ')' : '  (you lost)')); };
  A.bcreate = function () {
    var c = bcost(), n = NP[B.mode], i;
    if (!B.cases.length) return toast('Add at least one case.');
    if (c > bal()) return toast('Not enough balance.');
    setBal(bal() - c);
    var T = []; for (i = 0; i < n; i++) T.push(0);
    var RR = [], RI = []; B.cases.forEach(function (ci, k) { RR.push([]); RI.push([]); for (i = 0; i < n; i++) { var pr = window.RBPull ? RBPull(ci) : { v: Math.round(CS[ci][1] * Math.pow(rf(), 2.2) * 2.6), i: rnd(IT.length) }; RR[k].push(pr.v); RI[k].push(pr.i); if (!B.term || k === B.cases.length - 1) T[i] += pr.v; } });
    var teams = B.mode === '2v2' ? [[0, 1], [2, 3]] : T.map(function (x, k) { return [k]; });
    var sc = teams.map(function (t) { return t.reduce(function (a, k) { return a + T[k]; }, 0); }), best = 0;
    sc.forEach(function (v, k) { if (B.cur ? v < sc[best] : v > sc[best]) best = k; });
    var win = teams[best], share = fl(c * n / win.length), you = win.indexOf(0) > -1;
    var pay = function () { if (you) setBal(bal() + share); }; if (!window.RBBattleSpin) pay();
    B.list.unshift({ RR: RR, RI: RI, cs: B.cases.map(function (ci) { return CS[ci]; }), t: Date.now(), mode: B.mode, cur: B.cur, term: B.term, cases: B.cases.slice(), cost: c, T: T, win: win, you: you, share: share }); rec('Battles', c, you ? share / c : 0, you ? share - c : -c);
    var csv = B.cases.map(function (ci) { return CS[ci]; }); B.cases0 = B.cases.slice(); B.cases = []; location.hash = '#battles';
    if (window.RBBattleSpin) RBBattleSpin({ ci: B.cases0, cases: csv, n: n, RR: RR, RI: RI, T: T, win: win, you: you, share: share, mode: B.mode, pay: pay }); else toast(you ? 'You won the battle: +' + f2(share) : 'You lost the battle.');
  };
  doc.addEventListener('change', function (e) { if (e.target.id === 'b-mode') B.mode = e.target.value; });
  doc.addEventListener('input', function (e) {
    if (e.target.id === 'b-lvl') { B.lvl = +e.target.value; e.target.previousElementSibling.textContent = B.lvl; }
    if (e.target.id === 'b-fund') { B.fund = +e.target.value; e.target.previousElementSibling.textContent = B.fund + '%'; }
  });

  /* ================= DICE DUELS ================= */
  var D = { list: [], fast: false, bet: '10000', n: 4, snd: true, sort: 'high' };
  function dpot(b, n) { return fl(b * n * RBCFG.get('duelsEdge', 0.95)); }
  function dsync() { var v = q('#d-bet'), n = q('#d-n'); if (v) D.bet = v.value; if (n) D.n = +n.value; }
  V.duels = function (sub) {
    var s = sec('duels'), g = sub && D.list.filter(function (x) { return x.id === sub; })[0], i;
    if (sub && !g) { location.hash = '#duels'; return; }
    if (g) {
      var sh = g.shown == null ? g.n : g.shown, w = g.win, done = w != null && sh >= g.n, dice = '', seats = '';
      for (i = 0; i < g.n; i++) dice += '<span class="' + (g.p[i] && g.p[i].r != null && i < sh ? 'on' : '') + (done && i === w ? ' win' : '') + '">' + (g.p[i] && g.p[i].r != null && i < sh ? g.p[i].r : 0) + '</span>';
      for (i = 0; i < g.n; i++) seats += g.p[i] ? '<div class="seat' + (done && i === w ? ' w' : '') + '"><span style="display:flex;gap:8px;align-items:center">' + av(g.p[i].n, i) + '<span>' + esc(g.p[i].n) + '<small>CHANCE: ' + f2(100 / g.n) + '%</small></span></span><span class="rl">' + (g.p[i].r != null && i < sh ? g.p[i].r : '...') + '</span></div>' : '<div class="seat"><span><small>CHANCE: ' + f2(100 / g.n) + '%</small></span><button class="go2" data-act="dbot" data-id="' + g.id + '">Call Bot</button></div>';
      s.innerHTML = '<div class="frame"><div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap"><div><div class="dbar" style="border:0;background:none;padding:0;margin:0"><span class="t">' + ic('sw') + 'Dice Duel</span></div><div class="lb2" style="margin-top:6px">Game ID = <b>' + g.id + '</b></div></div><span class="sp"></span><span class="lb2">' + sw(D.snd, 'dsnd') + ' Sound ' + (D.snd ? 'On' : 'Off') + '</span><button class="dk" style="border:0;background:none" data-act="dcopy">' + ic('lnk') + ' Copy Link</button></div><div class="dv" style="width:100%;height:1px;margin:14px 0"></div>' +
        '<div class="droom"><div><div class="dinf" style="justify-content:center"><span>Buy in ' + pc(g.bet) + '</span><span class="dv"></span><span class="g">Potential winnings ' + pc(g.pot) + '</span><span class="dv"></span><span>' + ic('usr', 'g') + ' Players: <b>' + g.n + '</b></span></div><div class="arena">' + dice + (done ? '' : '<div class="m">' + (g.p.length === g.n ? 'Rolling...' : 'Waiting for players') + '</div>') + '</div><div class="seed"><span class="g" style="color:#f19035">Duel Winner:</span></div><div class="wbox">' + (done ? esc(g.p[w].n) + ' (highest number wins)' : '') + '</div><div class="seed">Server seed hash:<b>' + g.seed + '</b></div></div><div><div class="sh"><span>User</span><span>Roll</span></div>' + seats + '</div></div></div>';
      return;
    }
    var l = D.list.slice().sort(function (a, b) { return D.sort === 'high' ? b.pot - a.pot : a.pot - b.pot; });
    function card(x, m) { return '<a class="dcard' + (m ? ' mine' : '') + '" href="#duels/' + x.id + '"><div class="l"><div class="r1">Bet: ' + pc(x.bet) + '<span>/</span>' + pc(x.pot) + '</div><div class="r1">Created by: <i class="mini">' + esc(x.p[0].n[0]) + '</i> ' + esc(x.p[0].n) + '</div></div><div class="p">' + ic('usr') + x.p.length + (m ? '<small style="font-size:9px;opacity:.7">/' + x.n + '</small>' : '') + '</div></a>'; }
    s.innerHTML = '<div class="dbar"><span class="t">' + ic('sw') + 'Dice Duels</span><span class="sp"></span><div class="bin"><svg class="coin"><use href="#coin"/></svg><input id="d-bet" value="' + esc(D.bet) + '" inputmode="decimal" aria-label="Bet amount"><button class="dk" data-act="dclr">Clear</button><button class="dk" data-act="d2x">2x</button><button class="dk gr" data-act="dmax">Max</button></div><select class="dk" id="d-n" aria-label="Players">' + [2, 3, 4].map(function (n) { return '<option value="' + n + '"' + (n === D.n ? ' selected' : '') + '>' + n + ' Players</option>'; }).join('') + '</select><button class="go2" data-act="dcreate">Create Duel</button></div>' +
      '<div class="dinf"><span class="lb2">' + sw(D.fast, 'dfast') + ' Fast Animation</span><span class="sp"></span><span>Your buy in ' + pc(num(D.bet)) + '</span><span class="g">Potential winnings ' + pc(dpot(num(D.bet), D.n)) + '</span><span>House edge <b>5.00%</b></span></div>' +
      '<div class="lbl3">My Games (' + l.length + ')</div>' + (l.length ? '<div class="dgrid">' + l.map(function (x) { return card(x, 1); }).join('') + '</div>' : '<div class="empty">You have no duels yet.</div>') +
      '<div class="lbl3" style="display:flex;margin-top:22px">All Games (' + l.length + ')<span class="sp"></span><span>Sort by <select class="dk" id="d-sort" style="border:0;background:none;color:#fff;height:auto;padding:0"><option value="high"' + (D.sort === 'high' ? ' selected' : '') + '>Highest price</option><option value="low"' + (D.sort === 'low' ? ' selected' : '') + '>Lowest price</option></select></span></div>' + (l.length ? '<div class="dgrid">' + l.map(function (x) { return card(x); }).join('') + '</div>' : '<div class="empty">No open duels. Create the first one.</div>');
  };
  doc.addEventListener('change', function (e) { if (e.target.id === 'd-sort') { D.sort = e.target.value; dsync(); V.duels(); } if (e.target.id === 'd-n') { dsync(); V.duels(); } });
  doc.addEventListener('input', function (e) { if (e.target.id === 'd-bet') { D.bet = e.target.value; } });
  A.dclr = function () { D.bet = ''; V.duels(); q('#d-bet').focus(); };
  A.d2x = function () { dsync(); D.bet = String(Math.min(fl(num(D.bet) * 2), Math.floor(bal()))); V.duels(); };
  A.dmax = function () { D.bet = String(Math.floor(bal())); V.duels(); };
  A.dfast = function () { dsync(); D.fast = !D.fast; V.duels(); };
  A.dsnd = function () { D.snd = !D.snd; V.duels(location.hash.split('/')[1]); };
  A.dcopy = function () { try { navigator.clipboard.writeText(location.href); toast('Link copied.'); } catch (e) { toast('Copy the address bar link.'); } };
  A.dcreate = function () {
    dsync(); var b = num(D.bet);
    if (b <= 0) return toast('Enter a bet amount.'); if (b > bal()) return toast('Not enough balance.');
    setBal(bal() - b); var id = hex(12);
    D.list.unshift({ id: id, bet: b, n: D.n, pot: dpot(b, D.n), p: [{ n: 'You' }], seed: hex(32), win: null });
    location.hash = '#duels/' + id;
  };
  A.dbot = function (a) {
    var g = D.list.filter(function (x) { return x.id === a.dataset.id; })[0]; if (!g || g.p.length >= g.n) return;
    g.p.push({ n: 'Bot ' + g.p.length });
    if (g.p.length === g.n) {
      var r, mx;
      do { r = g.p.map(function () { return 1 + rnd(100); }); mx = Math.max.apply(null, r); } while (r.filter(function (x) { return x === mx; }).length > 1);
      var rgd = (window.RBAuth && RBAuth.rigFor ? RBAuth.rigFor('duels') : null); if (rgd === 'win') { r[0] = 101; mx = 101; } else if (rgd === 'lose') { r[0] = 0; mx = Math.max.apply(null, r); }
      g.p.forEach(function (p, i) { p.r = r[i]; }); g.win = r.indexOf(mx); g.shown = D.fast ? g.n : 0;
      if (g.win === 0) { setBal(bal() + g.pot); rec('Dice Duels', g.bet, g.pot / g.bet, g.pot - g.bet); } else rec('Dice Duels', g.bet, 0, -g.bet);
      var t = setInterval(function () { g.shown++; if (location.hash === '#duels/' + g.id) V.duels(g.id); if (g.shown >= g.n) { clearInterval(t); toast(g.win === 0 ? 'You won ' + f2(g.pot) + '!' : 'You lost the duel.'); } }, 600);
    }
    V.duels(g.id);
  };

  /* ================= BLACKJACK ================= */
  var K = null, SU = ['\u2660', '\u2665', '\u2666', '\u2663'], RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  function tier(n) { var w = n > 8, t = RBCFG.get(w ? 'bjTiers.whale' : 'bjTiers.std', w ? { min: 2500, max: 35000 } : { min: 25, max: 15000 }); var chB = w ? [2500, 5000, 10000, 25000] : [25, 100, 500, 1000]; return { min: t.min, max: t.max, ch: chB.map(function (v) { return Math.min(v, t.max); }), wh: w ? 1 : 0 }; }
  function kf(n) { return n >= 1000 ? (n / 1000) + 'K' : String(n); }
  function val(h) { var t = 0, a = 0; h.forEach(function (c) { t += c.r === 'A' ? 11 : 'JQK'.indexOf(c.r) > -1 ? 10 : +c.r; if (c.r === 'A') a++; }); while (t > 21 && a--) t -= 10; return t; }
  function pcard(c, hide) { return hide ? '<div class="pcard bk2">&#9679;</div>' : '<div class="pcard' + (c.s === SU[1] || c.s === SU[2] ? ' r' : '') + '">' + c.r + '<span>' + c.s + '</span></div>'; }
  var SP = [[10.9, 44], [25.3, 68], [50, 73.5], [74.6, 68], [88.8, 44]], SB = [[3.2, 50], [19.9, 86], [50, 96], [79.9, 86], [96.5, 50]];
  function chp(v, i, big) { return '<button class="chp cc' + (i + 1) + (big ? ' big' : '') + '" data-act="kchip" data-v="' + v + '" data-i="' + i + '">' + kf(v) + '</button>'; }
  V.blackjack = function (sub) {
    var s = sec('blackjack');
    if (!sub) {
      var mk = function (a, b, wh) { var o = ''; for (var i = a; i <= b; i++) o += '<a class="tc' + (wh ? ' wh' : '') + '" href="#blackjack/' + i + '"><span class="cn">0<i>/5</i></span><i class="mt"></i><span class="lp">' + ic('crd') + 'Lobby ' + i + '</span></a>'; return o; };
      s.innerHTML = '<div class="lbl3" style="color:#f19035;margin-bottom:6px">Standard Tables</div><div class="gt" style="padding-top:0"><span class="pc" style="font-size:10px;padding:3px 8px">' + pc(25).replace(/<\/?span[^>]*>/g, '') + ' - ' + '</span>' + pc(15000) + '</div><div class="tables">' + mk(1, 8, 0) + '</div><div class="lbl3 wt" style="margin-bottom:6px">Whale Tables</div><div class="gt" style="padding-top:0">' + pc(2500) + '<span class="lb2">-</span>' + pc(35000) + '</div><div class="tables">' + mk(9, 12, 1) + '</div>';
      K = null; return;
    }
    var n = +sub, T = tier(n); if (!K || K.n !== n) K = { n: n, seat: null, bet: 0, last: 0, sel: 2, ph: 'bet', p: [], d: [], msg: '', gid: hex(12) };
    var play = K.ph === 'play', bet = K.ph === 'bet', o = '', i, msg = K.seat == null ? 'Waiting for players to join...' : (K.msg || (bet ? 'Place your bet' : 'Your move'));
    for (i = 0; i < 5; i++) {
      o += '<div class="a" style="left:' + SP[i][0] + '%;top:' + SP[i][1] + '%"><span class="spot">' + (K.seat === i && K.bet ? '<span class="chp cc' + (K.sel + 1) + '" style="width:44px;height:44px;font-size:11px;cursor:default">' + kf(K.bet) + '</span>' : '') + '</span></div>';
      o += '<div class="a" style="left:' + SB[i][0] + '%;top:' + SB[i][1] + '%">' + (K.seat === i ? '<div class="me">' + av('You', 1, '') + 'You</div>' : (K.seat == null ? '<button class="seatb" data-act="ksit" data-i="' + i + '" aria-label="Sit at seat ' + (i + 1) + '">' + ic('usr') + '</button>' : '')) + '</div>';
    }
    var mid = '';
    if (K.seat != null) mid = bet ? '<div class="betui"><div class="chs">' + T.ch.map(function (v, k) { return chp(v, k, k === K.sel); }).join('') + '</div><div class="ctl"><button class="dk" data-act="kclr">Clear</button><button class="dk" data-act="kredo">Redo</button><button class="dk gd" data-act="kmax">Max Bet</button></div><button class="go2" data-act="kdeal">Deal</button></div>' : play ? '<div class="betui"><div class="ctl"><button class="dk gr" data-act="khit">Hit</button><button class="dk gr" data-act="kstand">Stand</button>' + (K.p.length === 2 && K.bet <= bal() ? '<button class="dk gd" data-act="kdbl">Double</button>' : '') + '</div></div>' : '<div class="betui"><button class="go2" data-act="knew">New Hand</button></div>';
    var cards = '';
    if (K.d.length) cards += '<div class="a" style="left:50%;top:24%"><div class="hnd">' + K.d.map(function (c, k) { return pcard(c, play && k === 1); }).join('') + '</div><div class="tt">' + (play ? '' : 'Dealer ' + val(K.d)) + '</div></div>';
    if (K.p.length && K.seat != null) cards += '<div class="a" style="left:' + SP[K.seat][0] + '%;top:' + (SP[K.seat][1] - 17) + '%"><div class="hnd">' + K.p.map(function (c) { return pcard(c); }).join('') + '</div><div class="tt">' + val(K.p) + '</div></div>';
    s.innerHTML = '<div class="gt" style="align-items:center"><a class="bk" href="#blackjack" aria-label="Back">&larr;</a><div><div style="display:flex;align-items:center;gap:8px;font-weight:800;font-size:13px;text-transform:uppercase"><span style="color:#f38713">' + ic('crd') + '</span>Blackjack</div><div class="lb2" style="text-transform:none;margin-top:3px">Lobby ' + n + ' - Game ID ' + K.gid + '</div></div><span class="sp"></span><div style="text-align:center">' + (T.wh ? '<div class="wt lb2" style="justify-content:center">Whale</div>' : '') + '<span class="pc" style="' + (T.wh ? 'border-color:rgba(240,194,54,.6)' : '') + '">' + pc(T.min).replace(/<\/?span[^>]*>/g, '') + ' - </span>' + pc(T.max) + '</div><span class="sp"></span><button class="dk" data-act="krules">' + ic('lnk') + ' Game Rules</button></div>' +
      '<div class="banner">' + msg + '</div><div class="bjt"><div class="rim"></div><div class="felt"></div>' +
      '<svg viewBox="0 0 780 430" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none" aria-hidden="true"><defs><path id="ar1" d="M170 150Q390 300 610 150"/><path id="ar2" d="M130 190Q390 370 650 190"/><path id="ar3" d="M190 130Q390 250 590 130"/></defs><text font-family="Exo 2,sans-serif" font-weight="800" fill="rgba(0,0,0,.26)"><textPath href="#ar3" startOffset="50%" text-anchor="middle" font-size="9" letter-spacing="1">DEALER MUST STAND ON 17 AND MUST DRAW ON 16</textPath></text><text font-family="Exo 2,sans-serif" font-weight="800" fill="rgba(0,0,0,.26)"><textPath href="#ar1" startOffset="50%" text-anchor="middle" font-size="17" letter-spacing="2">BLACKJACK PAYS 3 TO 2</textPath></text><text font-family="Exo 2,sans-serif" font-weight="800" fill="rgba(0,0,0,.26)"><textPath href="#ar2" startOffset="50%" text-anchor="middle" font-size="14" letter-spacing="2">INSURANCE PAYS 2 TO 1</textPath></text><text x="390" y="112" text-anchor="middle" font-family="Exo 2,sans-serif" font-style="italic" font-weight="800" font-size="40" fill="rgba(0,0,0,.2)">ROLL</text><text x="390" y="146" text-anchor="middle" font-family="Exo 2,sans-serif" font-style="italic" font-weight="800" font-size="40" fill="rgba(0,0,0,.2)">BET</text></svg>' +
      '<div class="a" style="left:20.5%;top:16%"><div class="deck"></div></div><div class="a" style="left:79%;top:16%"><div class="deck"></div></div><div class="a" style="left:50%;top:9%"><div class="tray"><i class="cc1"></i><i class="cc2"></i><i class="cc3"></i><i class="cc4"></i></div></div>' + o + cards + (mid ? '<div class="a" style="left:50%;top:' + (K.d.length ? '48%' : '32%') + '">' + mid + '</div>' : '') + '</div>';
  };
  function rt() { V.blackjack(String(K.n)); }
  function draw() { return { r: RK[rnd(13)], s: SU[rnd(4)] }; }
  A.ksit = function (a) { K.seat = +a.dataset.i; rt(); };
  A.krules = function () { toast('Blackjack pays 3 to 2. Dealer stands on 17 and draws on 16. Insurance pays 2 to 1.'); };
  A.kchip = function (a) { var T = tier(K.n), v = K.bet + +a.dataset.v; K.sel = +a.dataset.i; if (v > T.max) return toast('Table max is ' + f2(T.max)); if (v > bal()) return toast('Not enough balance.'); K.bet = v; rt(); };
  A.kclr = function () { K.bet = 0; rt(); };
  A.kredo = function () { K.bet = Math.min(K.last, bal(), tier(K.n).max); rt(); };
  A.kmax = function () { K.bet = Math.min(bal(), tier(K.n).max); rt(); };
  A.knew = function () { K.ph = 'bet'; K.p = []; K.d = []; K.bet = 0; K.msg = ''; rt(); };
  A.kdeal = function () {
    var T = tier(K.n); if (K.bet < T.min) return toast('Table minimum is ' + f2(T.min)); if (K.bet > bal()) return toast('Not enough balance.');
    setBal(bal() - K.bet); K.last = K.bet; K.p = [draw(), draw()]; K.d = [draw(), draw()]; K.ph = 'play'; K.msg = '';
    if (val(K.p) === 21) return kend(); rt();
  };
  A.khit = function () { K.p.push(draw()); if (val(K.p) >= 21) return kend(); rt(); };
  A.kstand = function () { kend(); };
  A.kdbl = function () { setBal(bal() - K.bet); K.bet *= 2; K.p.push(draw()); kend(); };
  function kend() {
    K.ph = 'done'; var pv = val(K.p), nat = pv === 21 && K.p.length === 2 && K.bet === K.last;
    if (pv <= 21) while (val(K.d) < 17) K.d.push(draw());
    var dv = val(K.d), back = 0, m;
    if (pv > 21) m = 'Bust. You lose'; else if (nat && dv !== 21) { back = K.bet * 2.5; m = 'Blackjack! Pays 3 to 2'; } else if (dv > 21 || pv > dv) { back = K.bet * 2; m = 'You win'; } else if (pv === dv) { back = K.bet; m = 'Push'; } else m = 'Dealer wins';
    if (back) setBal(bal() + back); rec('Blackjack', K.last, K.last ? back / K.last : 0, back - K.last); K.msg = m + (back > K.bet ? ' +' + f2(back - K.bet) : ''); K.bet = 0; rt();
  }

  /* ================= UPGRADER ================= */
  function IT_() { return RBCFG.get('items'); }
  var IT = new Proxy([], { get: function (_, p) { var a = IT_(); return a[p] !== undefined ? a[p] : Array.prototype[p]; } });
  var U = { t: 2, amt: '', mode: 'under', q: '', tab: 'recent', hist: [], res: '', rc: '', min: '', max: '', sort: 'desc' };
  function ucalc() { var p = IT[U.t][1], a = num(U.amt), E = RBCFG.get('upgraderEdge', 95); return { p: p, a: a, ch: a > 0 ? Math.min(E, a / p * E) : 0, mu: a > 0 ? p / a : 0 }; }
  V.upgrader = function () {
    var s = sec('upgrader'), c = ucalc(), t = IT[U.t];
    var rec = U.hist.filter(function (h) { return U.tab === 'recent' || h.mu >= 5; }).slice(0, 6).map(function (h) { return '<div class="ri ' + (h.w ? 'w' : '') + '"><div class="u">' + av('You', 1) + 'You</div><div class="r"><div class="o"><span class="cr"><i class="coinimg"></i></span>' + f2(h.a).replace('.00', '') + '</div><div class="o bo"><span style="color:#f19035;font-size:18px">&#9889;</span>' + h.mu.toFixed(2) + 'x</div><div class="o ' + (h.w ? 'y' : '') + '"><span class="cr">' + (h.w ? itemArt(h.i) : '') + '</span>' + (h.w ? f2(h.p).replace('.00', '') : '0') + '</div></div></div>'; }).join('') || '<div class="empty">No upgrades yet.</div>';
    var mn = num(U.min), mx = num(U.max) || 1e12;
    var list = IT.map(function (x, i) { return { x: x, i: i }; }).filter(function (o) { return o.x[0].toLowerCase().indexOf(U.q) > -1 && o.x[1] >= mn && o.x[1] <= mx; }).sort(function (a, b) { return U.sort === 'desc' ? b.x[1] - a.x[1] : a.x[1] - b.x[1]; });
    var items = list.map(function (o) { return '<div class="item' + (o.i === U.t ? ' on' : '') + '" data-act="utarget" data-i="' + o.i + '" role="button" tabindex="0">' + itemArt(o.i) + '<span class="nm">' + o.x[0] + '</span>' + pc(o.x[1]) + '</div>'; }).join('');
    s.innerHTML = '<div class="up"><div><div class="tabs2"><button class="' + (U.tab === 'recent' ? 'on' : '') + '" data-act="utab" data-k="recent">Recent</button><button class="' + (U.tab === 'big' ? 'on' : '') + '" data-act="utab" data-k="big">Big Wins</button></div>' + rec + '</div>' +
      '<div><div class="ut"><div><h3>Your Amount</h3><div class="orb"><i class="coinimg"></i></div><div class="gold">Gems Balance</div><div style="margin-top:6px">' + pc(bal()) + '</div></div>' +
      '<div><div class="stt"><div id="u-ch">&le;' + c.ch.toFixed(2) + '%<span>Win Chance</span></div><div id="u-mu">' + c.mu.toFixed(2) + 'x<span>Multiplier</span></div></div><label class="ui2"><svg class="coin"><use href="#coin"/></svg><input id="u-amt" value="' + esc(U.amt) + '" inputmode="decimal" aria-label="Amount to upgrade"></label><div class="rbx"><div class="sg"><button class="' + (U.mode === 'under' ? 'on' : '') + '" data-act="umode" data-k="under">&#8595; Roll Under &le; ' + c.ch.toFixed(2) + '</button><button class="' + (U.mode === 'over' ? 'on' : '') + '" data-act="umode" data-k="over">&#8593; Roll Over ' + (100 - c.ch).toFixed(2) + '</button></div><button class="upb" data-act="upgrade">&#10227; Upgrade!</button></div><div class="upres ' + U.rc + '">' + U.res + '</div><div class="quick">' + [1.5, 2, 5, 10, 25].map(function (m) { return '<button data-act="uq" data-m="' + m + '">' + m + 'x</button>'; }).join('') + '</div></div>' +
      '<div><h3>Upgrade</h3><div class="orb t"><i class="tgt"></i></div><div style="font-weight:800;font-size:12px;margin-bottom:6px">' + t[0] + '</div>' + pc(t[1]) + '</div></div>' +
      '<div class="tool"><label class="se">' + ic('srch') + '<input id="u-q" placeholder="Search Items" aria-label="Search items" value="' + esc(U.q) + '"></label><span class="sp"></span><label class="se"><svg class="coin"><use href="#coin"/></svg><input id="u-min" placeholder="35000" value="' + esc(U.min) + '" aria-label="Min price"></label><label class="se"><svg class="coin"><use href="#coin"/></svg><input id="u-max" placeholder="40000" value="' + esc(U.max) + '" aria-label="Max price"></label><label class="se" style="color:#f38713">' + ic('flt') + '<select id="u-sort"><option value="desc"' + (U.sort === 'desc' ? ' selected' : '') + '>Price &#8595;</option><option value="asc"' + (U.sort === 'asc' ? ' selected' : '') + '>Price &#8593;</option></select></label></div><div class="items">' + (items || '<div class="empty" style="grid-column:1/-1">No items found.</div>') + '</div></div></div>';
  };
  doc.addEventListener('input', function (e) {
    var id = e.target.id;
    if (id === 'u-amt' && q('#u-ch')) { U.amt = e.target.value; U.res = ''; var c = ucalc(); q('#u-ch').firstChild.textContent = '\u2264' + c.ch.toFixed(2) + '%'; q('#u-mu').firstChild.textContent = c.mu.toFixed(2) + 'x'; }
    if (false && (id === 'u-q' || id === 'u-min' || id === 'u-max')) { U[id === 'u-q' ? 'q' : id === 'u-min' ? 'min' : 'max'] = id === 'u-q' ? e.target.value.toLowerCase() : e.target.value; V.upgrader(); var i = q('#' + id); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
  });
  doc.addEventListener('change', function (e) { if (false && e.target.id === 'u-sort') { U.sort = e.target.value; V.upgrader(); } });
  A.utab = function (a) { U.tab = a.dataset.k; V.upgrader(); };
  A.umode = function (a) { U.mode = a.dataset.k; V.upgrader(); };
  A.utarget = function (a) { U.t = +a.dataset.i; U.res = ''; U.rc = ''; V.upgrader(); };
  A.uq = function (a) { U.amt = String(fl(IT[U.t][1] / +a.dataset.m)); U.res = ''; V.upgrader(); };
  A.upgrade = function () {
    var c = ucalc(); if (c.a <= 0) return toast('Enter an amount to upgrade.'); if (c.a > bal()) return toast('Not enough balance.'); if (c.a >= c.p) return toast('Amount must be below the item price.');
    setBal(bal() - c.a); var r = fl(rf() * 100), w = U.mode === 'under' ? r < c.ch : r > 100 - c.ch;
    if (w) setBal(bal() + c.p);
    U.hist.unshift({ a: c.a, mu: c.mu, w: w, p: c.p, i: U.t }); rec('Upgrader', c.a, w ? c.mu : 0, w ? c.p - c.a : -c.a); U.res = 'Rolled ' + r.toFixed(2) + ': ' + (w ? 'You won ' + f2(c.p) + '!' : 'Not this time.'); U.rc = w ? 'w' : 'l'; V.upgrader();
  };

  /* ================= wiring ================= */
  doc.addEventListener('click', function (e) { var a = e.target.closest('[data-act]'); if (a && A[a.dataset.act]) A[a.dataset.act](a, e); });
  doc.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button][data-act],[role=switch][data-act]')) { e.preventDefault(); e.target.click(); } });
  function route() { var p = location.hash.slice(1).split('/'); head(); if (V[p[0]]) V[p[0]](p[1]); }
  window.addEventListener('hashchange', route); route();
  window.RB = { recreate: function (ci, mode) { B.cases = (ci || []).slice(); B.mode = mode || B.mode; location.hash = '#battles/create'; V.battles('create'); }, V: V, A: A, q: q, sec: sec, bal: bal, setBal: setBal, fl: fl, f2: f2, hf: hf, rf: rf, rnd: rnd, num: num, toast: toast, esc: esc, pc: pc, ic: ic, av: av, route: route, CS_: CS_, IT_: IT_, chest: chest, itemArt: itemArt, ini: ini };
})();
