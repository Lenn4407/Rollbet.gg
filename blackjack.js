/* Blackjack table (redesign): timer bar, Hit/Stand/Split/Double, side bets (21+3, Perfect Pairs). Demo only. */
(function () {
  var RB = window.RB, V = RB.V, A = RB.A, q = RB.q, sec = RB.sec, bal = RB.bal, setBal = RB.setBal, fl = RB.fl, f2 = RB.f2, rf = RB.rf, rnd = RB.rnd, toast = RB.toast, esc = RB.esc, pc = RB.pc, ic = RB.ic, av = RB.av, doc = document;
  var oldV = V.blackjack, K = null, TL = 15000, uid = 0;
  var SU = ['\u2660', '\u2665', '\u2666', '\u2663'], RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  var SP = [[9, 50], [25, 72], [50, 78], [75, 72], [91, 50]], SB = [[1.5, 58], [17, 93], [50, 103], [83, 93], [98.5, 58]];
  function tier(n) { var w = n > 8, t = RBCFG.get(w ? 'bjTiers.whale' : 'bjTiers.std', w ? { min: 2500, max: 35000 } : { min: 25, max: 15000 }); var chB = w ? [2500, 5000, 10000, 25000] : [25, 100, 500, 1000]; return { min: t.min, max: t.max, ch: chB.map(function (v) { return Math.min(v, t.max); }), wh: w ? 1 : 0 }; }
  function kf(n) { return n >= 1000 ? (n / 1000) + 'K' : String(n); }
  function cv(c) { return c.r === 'A' ? 11 : 'JQK'.indexOf(c.r) > -1 ? 10 : +c.r; }
  function val(h) { var t = 0, a = 0; h.forEach(function (c) { t += cv(c); if (c.r === 'A') a++; }); while (t > 21 && a--) t -= 10; return t; }
  function red(c) { return c.s === SU[1] || c.s === SU[2]; }
  function draw() { return { r: RK[rnd(13)], s: SU[rnd(4)], fresh: 1 }; }
  function rg(g) { return window.RBAuth && RBAuth.rigFor ? RBAuth.rigFor(g) : null; }
  function rc(ranks) { return { r: ranks[rnd(ranks.length)], s: SU[rnd(4)], fresh: 1 }; }
  var TENS = ['10', 'J', 'Q', 'K'];
  function cardFor(who, hand) {   // rigged draws: who = 'p' (player hit) or 'd' (dealer draw)
    var t = val(hand), room = 21 - t, small = RK.filter(function (r) { return cv({ r: r }) <= room && r !== 'A'; });
    if (K.rig === 'win') { if (who === 'p') return small.length ? rc(small) : draw(); return t < 17 ? rc(TENS) : draw(); }
    if (K.rig === 'lose') { if (who === 'p') return t >= 12 ? rc(TENS) : draw(); var need = RK.filter(function (r) { var v = t + cv({ r: r }); return v >= 17 && v <= 21; }); return need.length ? rc(need) : draw(); }
    return draw();
  }
  function hexid(n) { var a = new Uint8Array(n); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function newK(n) { return { n: n, seat: null, bet: 0, s21: 0, spp: 0, last: null, sel: 2, ph: 'bet', hands: [], hi: 0, d: [], msg: '', sub: '', gid: hexid(12), t0: Date.now(), wager: 0, sideBack: 0, split: 0 }; }
  function cur() { return K.hands[K.hi]; }

  /* ---------- side bets ---------- */
  function pp(h) { var a = h[0], b = h[1]; if (a.r !== b.r) return null; if (a.s === b.s) return { x: 25, n: 'Perfect Pair' }; if (red(a) === red(b)) return { x: 12, n: 'Colored Pair' }; return { x: 6, n: 'Mixed Pair' }; }
  function t21(c) {
    var s = c.map(function (x) { return RK.indexOf(x.r) + 1; }).sort(function (a, b) { return a - b; }), fl_ = c[0].s === c[1].s && c[1].s === c[2].s, tr = s[0] === s[1] && s[1] === s[2], st = (s[2] - s[0] === 2 && s[0] !== s[1] && s[1] !== s[2]) || (s[0] === 1 && s[1] === 12 && s[2] === 13);
    if (tr && fl_) return { x: 100, n: 'Suited Trips' }; if (st && fl_) return { x: 40, n: 'Straight Flush' }; if (tr) return { x: 30, n: 'Three of a Kind' }; if (st) return { x: 10, n: 'Straight' }; if (fl_) return { x: 5, n: 'Flush' }; return null;
  }

  /* ---------- rendering ---------- */
  function card(c, hide) {
    var cls = 'bjc' + (hide ? ' bk' : red(c) ? ' r' : '') + (c.fresh ? ' deal' : ''); c.fresh = 0;
    return hide ? '<div class="' + cls + '"><i></i></div>' : '<div class="' + cls + '"><b>' + c.r + '</b><span>' + c.s + '</span><em>' + c.s + '</em></div>';
  }
  function hand(cs, total, hideIdx, on) { return '<div class="bjh' + (on ? ' on' : '') + '"><div class="bjcs">' + cs.map(function (c, i) { return card(c, hideIdx === i); }).join('') + '</div>' + (total != null ? '<div class="bjtot">' + total + '</div>' : '') + '</div>'; }
  function arc(id, txt, top) { var d = top ? 'M4 30a26 26 0 0 1 52 0' : 'M4 30a26 26 0 0 0 52 0'; return '<svg class="bjarc" viewBox="0 0 60 60" aria-hidden="true"><defs><path id="' + id + '" d="' + d + '"/></defs><text><textPath href="#' + id + '" startOffset="50%" text-anchor="middle">' + txt + '</textPath></text></svg>'; }
  function chipEl(v, c) { return '<span class="chp cc' + (c || 3) + ' bjchip">' + kf(v) + '</span>'; }
  function spot(i) {
    var mine = K.seat === i, id = 'a' + (++uid), lab = i < 2 ? ['21 + 3', 0] : i > 2 ? ['PERFECT PAIRS', 1] : null, inner = '';
    if (mine && K.bet) inner = chipEl(K.bet, K.sel + 1) + '<i class="bjg"></i>';
    return '<div class="a" style="left:' + SP[i][0] + '%;top:' + SP[i][1] + '%"><span class="bjs' + (mine ? ' me' : '') + '">' + (lab && !mine ? arc(id, lab[0], 0) : '') + inner + '</span></div>';
  }
  function sideSpot(k, lab) {
    var x = SP[K.seat][0], y = SP[K.seat][1], dx = k === 's21' ? -1 : 1, id = 'a' + (++uid), v = K[k];
    return '<div class="a" style="left:calc(' + x + '% + ' + dx * 66 + 'px);top:' + (y + 1) + '%"><button type="button" class="bjs sd' + (v ? ' on' : '') + '" data-act="kside" data-k="' + k + '" ' + (K.ph === 'bet' ? '' : 'disabled') + ' aria-label="' + lab + ' side bet">' + arc(id, lab, 1) + (v ? chipEl(v, 2) : '') + '</button></div>';
  }
  function render() {
    var n = K.n, T = tier(n), s = sec('blackjack'), play = K.ph === 'play', bet = K.ph === 'bet', done = K.ph === 'done', o = '', i, title, tm = '';
    if (K.seat == null) title = 'Take a seat to play'; else if (bet) { title = 'Place your bets'; tm = 1; } else if (play) { title = 'Make a decision'; tm = 1; } else title = K.msg;
    for (i = 0; i < 5; i++) {
      o += spot(i);
      o += '<div class="a" style="left:' + SB[i][0] + '%;top:' + SB[i][1] + '%">' + (K.seat === i ? '<div class="me">' + av('You', 1, '') + '<span>You</span></div>' : (K.seat == null ? '<button class="seatb" data-act="ksit" data-i="' + i + '" aria-label="Sit at seat ' + (i + 1) + '">' + ic('usr') + '</button>' : '')) + '</div>';
    }
    if (K.seat != null) { o += sideSpot('s21', '21+3'); o += sideSpot('spp', 'PAIRS'); }
    var cards = '', h = K.hands, hide = play ? 1 : -1;
    if (K.d.length) cards += '<div class="a" style="left:50%;top:28%">' + hand(K.d, play ? val([K.d[0]]) : val(K.d), hide) + '</div>';
    if (h.length && K.seat != null) h.forEach(function (hd, k) { var off = h.length > 1 ? (k ? 9 : -9) : 0; cards += '<div class="a" style="left:' + (SP[K.seat][0] + off) + '%;top:' + (SP[K.seat][1] - 22) + '%">' + hand(hd.c, val(hd.c), -1, play && K.hi === k && h.length > 1) + '</div>'; });
    var mid = '';
    if (K.seat != null && bet) mid = '<div class="betui"><div class="chs">' + T.ch.map(function (v, k) { return '<button class="chp cc' + (k + 1) + (k === K.sel ? ' big' : '') + '" data-act="kchip" data-v="' + v + '" data-i="' + k + '">' + kf(v) + '</button>'; }).join('') + '</div><div class="ctl"><button class="dk" data-act="kclr">Clear</button><button class="dk" data-act="kredo">Redo</button><button class="dk gd" data-act="kmax">Max Bet</button></div><button class="go2" data-act="kdeal">Deal</button></div>';
    else if (K.seat != null && done) mid = '<div class="betui"><div class="bjres">' + (K.sub ? '<small>' + esc(K.sub) + '</small>' : '') + '</div><button class="go2" data-act="knew">New Hand</button></div>';
    var cd = play ? cur() : null, canD = play && cd.c.length === 2 && cd.bet <= bal(), canS = play && K.hands.length === 1 && cd.c.length === 2 && cv(cd.c[0]) === cv(cd.c[1]) && cd.bet <= bal();
    var act = play ? '<div class="bj2-act"><button type="button" data-act="khit"><i class="a1"></i>Hit</button><button type="button" data-act="kstand"><i class="a2">&#9995;</i>Stand</button><button type="button" data-act="ksplit"' + (canS ? '' : ' disabled') + '><i class="a3">V</i>Split</button><button type="button" data-act="kdbl"' + (canD ? '' : ' disabled') + '><i class="a4">x2</i>Double</button></div>' : '';
    s.innerHTML = '<div class="gt" style="align-items:center"><a class="bk" href="#blackjack" aria-label="Back">&larr;</a><div><div class="bj2-nm"><span>' + ic('crd') + '</span>Blackjack</div><div class="lb2" style="text-transform:none;margin-top:3px">Lobby ' + n + ' - Game ID ' + K.gid + '</div></div><span class="sp"></span><div style="text-align:center">' + (T.wh ? '<div class="wt lb2" style="justify-content:center">Whale</div>' : '') + '<span class="bj2-rng' + (T.wh ? ' w' : '') + '">' + pc(T.min) + '<b>-</b>' + pc(T.max) + '</span></div><span class="sp"></span><button class="dk" data-act="krules">' + ic('lnk') + ' Game Rules</button></div>' +
      '<div class="bj2"><div class="bj2-st"><div class="bj2-tt">' + (tm ? '<svg class="ring" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="rgba(158,124,216,.25)" stroke-width="3"/><circle id="bj-ring" cx="12" cy="12" r="9" fill="none" stroke="#f38713" stroke-width="3" stroke-linecap="round" stroke-dasharray="56.5" stroke-dashoffset="0" transform="rotate(-90 12 12)"/></svg>' : '') + '<b>' + esc(title) + '</b>' + (tm ? '<em id="bj-tm">(15.00s)</em>' : '') + '</div>' + act + '</div>' +
      '<div class="bj2-tbl"><div class="bj2-rim"></div><div class="bj2-felt"></div>' +
      '<svg viewBox="0 0 780 430" class="bj2-txt" aria-hidden="true"><defs><path id="ar1" d="M170 190Q390 330 610 190"/><path id="ar2" d="M130 230Q390 400 650 230"/><path id="ar3" d="M190 160Q390 280 590 160"/></defs><text font-weight="800" fill="rgba(0,0,0,.26)"><textPath href="#ar3" startOffset="50%" text-anchor="middle" font-size="9" letter-spacing="1">DEALER MUST STAND ON 17 AND MUST DRAW ON 16</textPath></text><text font-weight="800" fill="rgba(0,0,0,.26)"><textPath href="#ar1" startOffset="50%" text-anchor="middle" font-size="17" letter-spacing="2">BLACKJACK PAYS 3 TO 2</textPath></text><text font-weight="800" fill="rgba(0,0,0,.26)"><textPath href="#ar2" startOffset="50%" text-anchor="middle" font-size="14" letter-spacing="2">INSURANCE PAYS 2 TO 1</textPath></text><text x="390" y="140" text-anchor="middle" font-style="italic" font-weight="800" font-size="44" fill="rgba(0,0,0,.2)">ROLL</text><text x="390" y="178" text-anchor="middle" font-style="italic" font-weight="800" font-size="44" fill="rgba(0,0,0,.2)">BET</text></svg>' +
      '<div class="a" style="left:19%;top:17%"><div class="bjd"></div></div><div class="a" style="left:81%;top:17%"><div class="bjd"></div></div><div class="a" style="left:50%;top:9%"><div class="tray"><i class="cc1"></i><i class="cc2"></i><i class="cc3"></i><i class="cc4"></i></div></div>' + o + cards + (mid ? '<div class="a" style="left:50%;top:' + (K.d.length ? '54%' : '36%') + '">' + mid + '</div>' : '') + '</div></div>';
  }
  function tick() {
    var s = sec('blackjack'); if (!K || !s || s.hidden || K.seat == null) return; var el = Date.now() - K.t0, left = Math.max(0, (TL - el) / 1000), e = q('#bj-tm'), r = q('#bj-ring');
    if (e) e.textContent = '(' + left.toFixed(2) + 's)'; if (r) r.setAttribute('stroke-dashoffset', String(56.5 * (1 - left / (TL / 1000))));
    if (el >= TL) { if (K.ph === 'bet') { if (K.bet >= tier(K.n).min && K.bet + K.s21 + K.spp <= bal()) deal(); else K.t0 = Date.now(); } else if (K.ph === 'play') next(); }
  }
  setInterval(tick, 100);

  V.blackjack = function (sub) { var n = +sub; if (!sub || !(n >= 1 && n <= 12)) { K = null; return oldV(sub); } if (!K || K.n !== n) K = newK(n); render(); };

  /* ---------- actions ---------- */
  A.ksit = function (a) { K.seat = +a.dataset.i; K.t0 = Date.now(); render(); };
  A.krules = function () { toast('Blackjack pays 3 to 2. Dealer stands on 17. Side bets: Perfect Pairs (6/12/25 to 1) and 21+3 (5 to 100 to 1).'); };
  A.kchip = function (a) { var T = tier(K.n), v = K.bet + +a.dataset.v; K.sel = +a.dataset.i; if (v > T.max) return toast('Table max is ' + f2(T.max)); if (v + K.s21 + K.spp > bal()) return toast('Not enough balance.'); K.bet = v; render(); };
  A.kside = function (a) { var T = tier(K.n), k = a.dataset.k, v = K[k] + T.ch[K.sel]; if (K.ph !== 'bet') return; if (v > T.max) return toast('Table max is ' + f2(T.max)); if (K.bet + K.s21 + K.spp - K[k] + v > bal()) return toast('Not enough balance.'); K[k] = v; render(); };
  A.kclr = function () { K.bet = K.s21 = K.spp = 0; render(); };
  A.kredo = function () { if (!K.last) return; var T = tier(K.n); K.bet = Math.min(K.last.b, T.max); K.s21 = K.last.a; K.spp = K.last.p; while (K.bet + K.s21 + K.spp > bal() && (K.s21 || K.spp || K.bet)) { if (K.s21) K.s21 = 0; else if (K.spp) K.spp = 0; else K.bet = Math.min(K.bet, bal()); } render(); };
  A.kmax = function () { K.bet = Math.min(bal() - K.s21 - K.spp, tier(K.n).max); if (K.bet < 0) K.bet = 0; render(); };
  A.knew = function () { K.ph = 'bet'; K.hands = []; K.d = []; K.bet = K.s21 = K.spp = 0; K.msg = ''; K.sub = ''; K.split = 0; K.hi = 0; K.t0 = Date.now(); render(); };
  A.kdeal = function () { deal(); };
  function deal() {
    var T = tier(K.n); if (K.bet < T.min) return toast('Table minimum is ' + f2(T.min)); var tot = K.bet + K.s21 + K.spp; if (tot > bal()) return toast('Not enough balance.');
    setBal(bal() - tot); K.last = { b: K.bet, a: K.s21, p: K.spp }; K.wager = tot; K.rig = rg('blackjack'); K.hands = [{ c: K.rig === 'win' ? [rc(TENS), rc(['9', '10', 'A'])] : K.rig === 'lose' ? [rc(TENS), rc(['6', '5'])] : [draw(), draw()], bet: K.bet, done: 0 }]; K.hi = 0; K.d = K.rig === 'win' ? [rc(TENS), rc(['6', '5'])] : K.rig === 'lose' ? [rc(TENS), rc(['9', '10', 'A'])] : [draw(), draw()]; K.ph = 'play'; K.msg = ''; K.sub = ''; K.split = 0; K.t0 = Date.now();
    var back = 0, parts = [], h = K.hands[0].c; if (K.spp) { var m = pp(h); if (m) { back += K.spp * (1 + m.x); parts.push(m.n + ' +' + f2(K.spp * m.x)); } } if (K.s21) { var t = t21([h[0], h[1], K.d[0]]); if (t) { back += K.s21 * (1 + t.x); parts.push(t.n + ' +' + f2(K.s21 * t.x)); } }
    K.sideBack = back; K.sideStake = K.s21 + K.spp; K.sideMsg = parts.join(' \u00b7 '); if (back) setBal(bal() + back);
    if (val(h) === 21) return finish(); render();
  }
  A.khit = function () { if (K.ph !== 'play') return; var h = cur(); h.c.push(cardFor('p', h.c)); K.t0 = Date.now(); if (val(h.c) >= 21) return next(); render(); };
  A.kstand = function () { if (K.ph === 'play') next(); };
  A.kdbl = function () { if (K.ph !== 'play') return; var h = cur(); if (h.c.length !== 2 || h.bet > bal()) return; setBal(bal() - h.bet); K.wager += h.bet; h.bet *= 2; h.c.push(cardFor('p', h.c)); next(); };
  A.ksplit = function () { if (K.ph !== 'play') return; var h = cur(); if (K.hands.length !== 1 || h.c.length !== 2 || cv(h.c[0]) !== cv(h.c[1]) || h.bet > bal()) return; setBal(bal() - h.bet); K.wager += h.bet; var c2 = h.c.pop(); h.c.push(draw()); K.hands.push({ c: [c2, draw()], bet: h.bet, done: 0 }); K.split = 1; K.t0 = Date.now(); if (val(h.c) === 21) return next(); render(); };
  function next() {
    cur().done = 1; if (K.hi < K.hands.length - 1) { K.hi++; K.t0 = Date.now(); if (val(cur().c) >= 21) return next(); render(); } else finish();
  }
  function finish() {
    K.ph = 'done'; var any = K.hands.some(function (h) { return val(h.c) <= 21; }); if (any) while (val(K.d) < 17) K.d.push(cardFor('d', K.d));
    var dv = val(K.d), dnat = dv === 21 && K.d.length === 2, back = 0, res = [];
    K.hands.forEach(function (h) {
      var pv = val(h.c), nat = pv === 21 && h.c.length === 2 && !K.split, b = 0, r;
      if (pv > 21) r = 'Bust'; else if (nat) { b = dnat ? h.bet : h.bet * 2.5; r = dnat ? 'Push' : 'Blackjack'; } else if (dnat) r = 'Lose'; else if (dv > 21 || pv > dv) { b = h.bet * 2; r = 'Win'; } else if (pv === dv) { b = h.bet; r = 'Push'; } else r = 'Lose';
      back += b; res.push({ r: r, net: b - h.bet });
    });
    if (back) setBal(bal() + back); var total = back + K.sideBack, profit = total - K.wager; if (window.RBAuth && RBAuth.record) RBAuth.record('Blackjack', K.wager, K.wager ? total / K.wager : 0, profit);
    var handNet = back - (K.wager - K.sideStake), top = res.length === 1 ? res[0].r : res.map(function (x) { return x.r; }).join(' / '); K.msg = (top === 'Blackjack' ? 'Blackjack! ' : top === 'Win' ? 'You win ' : top === 'Bust' ? 'Bust ' : top === 'Push' ? 'Push ' : top === 'Lose' ? 'Dealer wins ' : top + ' ') + (handNet > 0 ? '+' + f2(handNet) : handNet < 0 ? '\u2212' + f2(-handNet) : '');
    K.sub = K.sideMsg ? 'Side bet: ' + K.sideMsg : (K.sideStake ? 'Side bets lost' : ''); K.bet = K.s21 = K.spp = 0; K.t0 = Date.now(); render(); if (profit > 0) RB.beep(880, .25, .05);
  }
  RB.route();
})();
