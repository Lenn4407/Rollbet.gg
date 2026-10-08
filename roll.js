/* Roll (replaces Jackpot): bet + pick a target multiplier. Green bar counts 5 -> 0, the reel spins and lands on a random multiplier.
   You win bet x target if the landed multiplier is >= your target. P(landed >= x) = 0.95 / x. Demo only (client-side randomness). */
(function () {
  var RB = window.RB, V = RB.V, A = RB.A, q = RB.q, sec = RB.sec, bal = RB.bal, setBal = RB.setBal, fl = RB.fl, f2 = RB.f2, rf = RB.rf, rnd = RB.rnd, num = RB.num, toast = RB.toast, esc = RB.esc, U = window.RBUI, doc = document;
  var CW = 156, WAIT = 5000, SPIN = 6500, SHOW = 3800, NC = 70, START = 4, IDX = 52, COIN = '<svg class="coin" aria-hidden="true"><use href="#coin"/></svg>';
  var NAMES = ['Bombaclat', 'Meek Mill', '9/Eleven', 'NightOwl', 'Zeke', 'LuckyLu', 'Wrex', 'Koala', 'Blorp', 'Doge', 'Frostbyte', 'Nova', 'Pixel', 'Rexxy'];
  var R = { ph: 'wait', t0: Date.now(), m: 1, bets: [], hist: [2.35, 1.09, 4.51, 1.48, 1.01, 2.89, 1.19, 8.48, 1.15, 3.12], mine: null, mybets: [], amt: '1000.00', tgt: '2.00', cards: null, cidx: START, jit: 0, sig: { a: '', h: '', p: '' }, bn: -1, tk: null };
  function gen() { return Math.min(100, Math.max(1, Math.floor(95 / (1 - rf())) / 100)); }
  function dgen() { return Math.min(60, Math.max(1, Math.floor(95 / (1 - rf())) / 100)); }
  function tier(m) { return m < 2 ? 'lo' : m < 5 ? 'mid' : m < 20 ? 'hi' : 'max'; }
  function rc() { return { m: dgen(), i: rnd(RB.IT_().length) }; }
  function cardHTML(c) { return '<div class="rl-c t-' + tier(c.m) + '"><em>' + c.m.toFixed(2) + 'x</em>' + RB.itemArt(c.i) + '<i class="rl-pl"></i><span class="rl-bp">' + COIN + '0</span></div>'; }
  function mkBots() { var n = 3 + rnd(7), a = [], i, pool = NAMES.slice().sort(function () { return rf() - .5; }); for (i = 0; i < n; i++) a.push({ n: pool[i], bet: Math.round(Math.pow(10, 2 + rf() * 3.3) / 10) * 10, tgt: fl(1.1 + Math.pow(rf(), 2.2) * 14), at: Date.now() + 300 + rf() * 4000 }); return a; }
  R.bets = mkBots(); R.cards = []; for (var ci = 0; ci < NC; ci++) R.cards.push(rc());

  V.jackpot = function () {
    var b = ['clear', '1000', '5000', '10000', '50000', 'half', 'dbl', 'max'], bl = ['Clear', '+1k', '+5k', '+10k', '+50k', '1/2', '2x', 'Max'];
    sec('jackpot').innerHTML = '<div class="rl-wrap"><div class="rl-side"><div class="rl-pn"><h4>Highest Bet<span class="ib"></span></h4><div id="rl-hi"></div></div><div class="rl-pn grow"><h4>All Bets <small id="rl-n">0</small></h4><div id="rl-all" class="rl-list"></div></div></div>' +
      '<div class="rl-main"><div class="rl-top"><div class="rl-bar"><i id="rl-fill"></i><span id="rl-sec">Rolling in 5.0s</span></div></div><div class="rl-reel"><div class="rl-tr" id="rl-tr"></div><i class="rl-mk"></i><i class="rl-glow"></i></div>' +
      '<div class="rl-prev"><b>PREVIOUS ROLLS:</b><div id="rl-ph"></div></div>' +
      '<div class="rl-bet"><div class="rl-bl"><label>ENTER BET:</label><div class="rl-in"><i class="g"></i><span>:</span><input id="rl-amt" value="' + esc(R.amt) + '" inputmode="decimal" aria-label="Bet amount"></div><div class="rl-qs">' + b.map(function (k, i) { return '<button type="button" data-act="rlq" data-k="' + k + '">' + bl[i] + '</button>'; }).join('') + '</div></div>' +
      '<div class="rl-br"><label>MULTIPLIER</label><div class="rl-in"><i class="x">X</i><span>:</span><input id="rl-tgt" value="' + esc(R.tgt) + '" inputmode="decimal" aria-label="Target multiplier"></div></div><button type="button" class="rl-go" id="rl-go" data-act="rlgo">Place Bet</button></div>' +
      '<div class="m-bets"><div class="tabs"><button type="button" class="on">My Bets</button></div><div class="tbl">' + U.HEAD + '<div id="rl-rows"></div></div></div></div></div>';
    R.sig = { a: '', h: '', p: '' }; R.bn = -1; var tr = q('#rl-tr'); tr.innerHTML = R.cards.map(cardHTML).join('');
    pos(R.cidx === IDX ? IDX * CW + R.jit : R.cidx * CW, ''); if (R.ph === 'show' || R.ph === 'spin') mark(); paint();
  };
  function pos(px, anim) { var tr = q('#rl-tr'); if (!tr) return; tr.style.transition = anim || 'none'; tr.style.transform = 'translateX(-' + px + 'px)'; }
  function mark() { var tr = q('#rl-tr'); if (tr && tr.children[R.cidx]) tr.children[R.cidx].classList.add('win'); }
  function startSpin() {
    var old = R.cards, oc = R.cidx, k, nw = []; R.m = gen(); if (R.mine) { var rg = (window.RBAuth && RBAuth.rigFor ? RBAuth.rigFor('roll') : null); if (rg === 'win') R.m = Math.max(R.m, fl(R.mine.tgt + rf() * 2)); else if (rg === 'lose') R.m = R.mine.tgt > 1.02 ? fl(1 + rf() * (R.mine.tgt - 1.02)) : 1; } R.jit = Math.round((rf() - .5) * CW * .55);
    for (k = 0; k < NC; k++) nw.push(rc()); for (k = -START; k <= START; k++) if (old[oc + k]) nw[START + k] = old[oc + k];
    nw[IDX] = { m: R.m, i: rnd(RB.IT_().length) }; R.cards = nw; R.cidx = IDX;
    var tr = q('#rl-tr'); if (!tr) return; tr.innerHTML = nw.map(cardHTML).join(''); pos(START * CW, ''); void tr.offsetWidth; pos(IDX * CW + R.jit, 'transform ' + SPIN + 'ms cubic-bezier(.1,.75,.1,1)');
    if (R.tk) clearInterval(R.tk); R.tk = setInterval(function () { RB.beep(520 + rnd(140), .03, .02); }, 120); setTimeout(function () { clearInterval(R.tk); R.tk = null; }, SPIN - 1200);
  }
  function resolve() {
    var m = R.m; R.bets.forEach(function (b) { b.win = b.tgt <= m; b.pay = b.win ? fl(b.bet * b.tgt) : 0; });
    if (R.mine) {
      var b = R.mine; if (b.win) setBal(bal() + b.pay); var prof = fl(b.pay - b.bet), mult = b.win ? b.tgt : 0;
      R.mybets.unshift({ t: Date.now(), bet: b.bet, m: mult, p: prof }); R.mybets = R.mybets.slice(0, 30); if (window.RBAuth && RBAuth.record) RBAuth.record('Roll', b.bet, mult, prof);
      toast(b.win ? 'Landed ' + m.toFixed(2) + 'x \u2014 you won ' + f2(b.pay) : 'Landed ' + m.toFixed(2) + 'x \u2014 you lost');
    }
    R.hist.unshift(m); R.hist = R.hist.slice(0, 16); mark(); RB.beep(m >= 2 ? 988 : 330, .3, .05);
  }
  function tick() {
    var now = Date.now(), el = now - R.t0;
    if (R.ph === 'wait' && el >= WAIT) { R.ph = 'spin'; R.t0 = now; startSpin(); }
    else if (R.ph === 'spin' && el >= SPIN + 250) { R.ph = 'show'; R.t0 = now; resolve(); }
    else if (R.ph === 'show' && el >= SHOW) { R.ph = 'wait'; R.t0 = now; R.bets = mkBots(); R.mine = null; }
    paint();
  }
  function row(b, k) { return '<div class="rl-r' + (R.ph === 'show' ? (b.win ? ' w' : ' l') : '') + '">' + RB.av(b.me ? 'You' : b.n, k) + '<b>' + esc(b.me ? 'You' : b.n) + '</b><span>' + f2(b.bet) + '</span><small>' + (R.ph === 'show' ? (b.win ? '+' + f2(b.pay) : '\u2715') : '@' + b.tgt.toFixed(2) + 'x') + '</small></div>'; }
  function paint() {
    var s = sec('jackpot'), fill = q('#rl-fill'); if (!s || s.hidden || !fill) return; var now = Date.now(), el = now - R.t0, t = q('#rl-sec');
    if (R.ph === 'wait') { var left = Math.max(0, (WAIT - el) / 1000); fill.style.width = left / 5 * 100 + '%'; t.textContent = 'Rolling in ' + left.toFixed(1) + 's'; } else { fill.style.width = '0%'; t.textContent = R.ph === 'spin' ? 'Rolling...' : 'Landed ' + R.m.toFixed(2) + 'x'; }
    var vis = R.bets.filter(function (b) { return b.at <= now; }), hi = vis.slice().sort(function (a, b) { return b.bet - a.bet; })[0], hh = hi ? row(hi, 1) : '<div class="rl-em">No bets yet</div>', ah = vis.slice().reverse().map(row).join('') || '<div class="rl-em">No bets yet</div>', sg = R.ph + hh + '|' + ah;
    if (sg !== R.sig.a) { R.sig.a = sg; q('#rl-hi').innerHTML = hh; q('#rl-all').innerHTML = ah; q('#rl-n').textContent = vis.length; }
    var ph = R.hist.map(function (m) { return '<span class="' + (m >= 2 ? 'g' : '') + '">' + m.toFixed(2) + 'x</span>'; }).join(''); if (ph !== R.sig.h) { R.sig.h = ph; q('#rl-ph').innerHTML = ph; }
    var g = q('#rl-go'), lab = R.ph === 'wait' ? (R.mine ? 'Cancel Bet (' + f2(R.mine.bet) + ' @ ' + R.mine.tgt.toFixed(2) + 'x)' : 'Place Bet') : R.ph === 'spin' ? 'Rolling...' : 'Next round...'; if (g.textContent !== lab) g.textContent = lab; g.disabled = R.ph !== 'wait'; g.classList.toggle('cx', !!R.mine);
    if (R.mybets.length !== R.bn) { R.bn = R.mybets.length; q('#rl-rows').innerHTML = R.mybets.length ? R.mybets.slice(0, 8).map(function (r) { return U.row('Roll', r.t, r.bet, r.m, r.p); }).join('') : '<div class="empty">No bets yet.</div>'; }
  }
  A.rlq = function (a) { var el = q('#rl-amt'), v = num(el.value), k = a.dataset.k; v = k === 'clear' ? 0 : k === 'half' ? v / 2 : k === 'dbl' ? v * 2 : k === 'max' ? bal() : v + +k; el.value = Math.max(0, Math.min(fl(v), bal())).toFixed(2); R.amt = el.value; };
  A.rlgo = function () {
    if (R.ph !== 'wait') return;
    if (R.mine) { setBal(bal() + R.mine.bet); R.bets = R.bets.filter(function (b) { return b !== R.mine; }); R.mine = null; R.sig.a = ''; paint(); return; }
    var b = num(q('#rl-amt').value), t = parseFloat(q('#rl-tgt').value); if (!(b > 0)) return toast('Enter a bet amount.'); if (b > bal()) return toast('Not enough balance.'); if (!(t >= 1.01)) return toast('Multiplier must be at least 1.01x.'); t = Math.min(1000, fl(t));
    setBal(bal() - b); R.mine = { n: 'You', bet: b, tgt: t, at: 0, me: 1 }; R.bets.push(R.mine); R.amt = q('#rl-amt').value; R.tgt = t.toFixed(2); q('#rl-tgt').value = R.tgt; R.sig.a = ''; RB.beep(660, .08, .04); paint();
  };
  setInterval(tick, 50);
  RB.route();
})();
