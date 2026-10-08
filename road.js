/* Chicken Road (crossroad): vertical lanes, hex multipliers, chicken gets run over and lies flat; that lane stays empty. */
(function () {
  var RB = window.RB, V = RB.V, A = RB.A, q = RB.q, sec = RB.sec, bal = RB.bal, setBal = RB.setBal, fl = RB.fl, f2 = RB.f2, rf = RB.rf, rnd = RB.rnd, num = RB.num, toast = RB.toast, U = window.RBUI, doc = document;
  var N = 10, X = { ph: 'idle', k: 0, at: 0, bet: 0, d: 'easy', amt: '10000.00', dead: 0, bets: [], res: '' };
  function P() { var p = RBCFG.get('crossroadP', { easy: .9, medium: .75, hard: .6 }), o = {}, k; for (k in p) o[k] = p[k]; if (o.extreme == null) o.extreme = .45; return o; }
  function mu(k) { return fl(.95 / Math.pow(P()[X.d], k)); }
  function lx(k) { return k === 0 ? 8 : 14 + (k - .5) / N * 86; }
  function traffic() { var o = '', dur = (3.2 + rf() * 2.8).toFixed(2), r = rf(), two = rf() < .55, up = rf() < .5, i; for (i = 0; i < (two ? 2 : 1); i++) o += '<i class="cv cv' + rnd(5) + ' amb' + (up ? ' up' : '') + '" style="animation-duration:' + dur + 's;animation-delay:-' + (((r + i * .5) % 1) * dur).toFixed(2) + 's"></i>'; return o; }
  var DECOR = '<i class="tree" style="left:22%;top:10%"></i><i class="tree s" style="left:26%;top:62%"></i><i class="tree s" style="left:30%;top:86%"></i><i class="bush" style="left:4%;top:24%"></i><i class="bush b2" style="left:6%;top:70%"></i><i class="fl" style="left:12%;top:8%;--c:#ff8a5c"></i><i class="fl" style="left:8%;top:14%;--c:#ffd24a"></i><i class="fl" style="left:14%;top:48%;--c:#ff8a5c"></i><i class="fl" style="left:5%;top:52%;--c:#ffd24a"></i><i class="fl" style="left:12%;top:90%;--c:#ff8a5c"></i><i class="dog" style="left:10%;top:92%"></i>';
  function hexHTML(k) {
    var passed = X.ph !== 'idle' && X.k >= k && !(X.dead === k), nx = X.ph === 'play' && k === X.k + 1;
    if (X.dead === k) return '<i class="lk x"></i><b>' + mu(k).toFixed(2) + 'x</b>';
    if (passed) return '<b>' + Math.round(X.bet * mu(k)).toLocaleString('en-US') + '</b><small>' + mu(k).toFixed(2) + 'x</small>';
    return (nx ? '<i class="ar"></i>' : '<i class="lk"></i>') + '<b>' + mu(k).toFixed(2) + 'x</b>';
  }
  function bar() {
    var d = Object.keys(P());
    return '<div class="rd-bar"><b class="rd-l"><i class="gdot"></i>Bet Amount:</b><span class="amt"><input id="rd-amt" value="' + RB.esc(X.amt) + '" inputmode="decimal" aria-label="Bet amount"><button type="button" data-act="rda" data-a="min">Min</button><button type="button" data-act="rda" data-a="half">1/2</button><button type="button" data-act="rda" data-a="dbl">2x</button><button type="button" data-act="rda" data-a="max">Max</button></span><b class="rd-l"><i class="qm">?</i>Difficulty:</b><span class="rd-diff">' + d.map(function (k) { return '<button type="button" class="' + (k === X.d ? 'on' : '') + '" data-act="rdd" data-k="' + k + '">' + k[0].toUpperCase() + k.slice(1) + '</button>'; }).join('') + '</span><button type="button" class="rd-start" id="rd-go" data-act="rdstart">Start The Game</button></div>';
  }
  V.crossroad = function () {
    var l = '', i; for (i = 1; i <= N; i++) l += '<div class="rd-ln" data-k="' + i + '">' + traffic() + '<button type="button" class="rd-hx" data-act="rdgo" data-k="' + i + '"></button></div>';
    sec('crossroad').innerHTML = '<div class="rd-wrap"><div class="rd-board" id="rd-board"><div class="rd-side">' + DECOR + '</div><div class="rd-lanes">' + l + '</div><div class="rd-ch" id="rd-ch"></div><div class="rd-msg" id="rd-msg"></div></div>' + bar() + '<div class="m-bets"><div class="tabs"><button type="button" class="on">My Bets</button></div><div class="tbl">' + U.HEAD + '<div id="rd-rows"></div></div></div></div>';
    paint(); rows();
  };
  function rows() { var e = q('#rd-rows'); if (e) e.innerHTML = X.bets.length ? X.bets.slice(0, 8).map(function (r) { return U.row('Crossroad', r.t, r.bet, r.m, r.p); }).join('') : '<div class="empty">No bets yet.</div>'; }
  function paint() {
    var board = q('#rd-board'); if (!board) return; var lanes = board.querySelectorAll('.rd-ln'), ch = q('#rd-ch'), busy = X.ph === 'hit' || X.ph === 'hop';
    Array.prototype.forEach.call(lanes, function (l, i) {
      var k = i + 1, hx = l.querySelector('.rd-hx'); l.classList.toggle('past', X.ph !== 'idle' && X.k >= k);
      hx.innerHTML = hexHTML(k); hx.className = 'rd-hx' + (X.ph !== 'idle' && X.k >= k ? ' ok' : '') + (X.ph === 'play' && k === X.k + 1 ? ' nx' : '') + (X.dead === k ? ' bad' : '');
    });
    ch.style.left = lx(X.at) + '%'; ch.classList.toggle('dead', !!X.dead && X.ph === 'over');
    var go = q('#rd-go'), cash = X.ph === 'play' && X.k > 0;
    go.textContent = X.ph === 'play' ? (cash ? 'Cash Out ' + f2(fl(X.bet * mu(X.k))) : 'Pick a lane') : busy ? '...' : 'Start The Game'; go.disabled = busy || (X.ph === 'play' && !cash); go.classList.toggle('cash', cash);
    var on = X.ph === 'play' || busy; q('#rd-amt').disabled = on; Array.prototype.forEach.call(doc.querySelectorAll('[data-act="rdd"],[data-act="rda"]'), function (b) { b.disabled = on; });
    var m = q('#rd-msg'); m.textContent = X.res; m.className = 'rd-msg' + (X.res ? ' show' : '');
  }
  A.rda = function (a) { U.setAmt('rd-amt', a.dataset.a); X.amt = q('#rd-amt').value; };
  A.rdd = function (a) { if (X.ph === 'play' || X.ph === 'hit' || X.ph === 'hop') return; X.amt = q('#rd-amt').value; X.d = a.dataset.k; X.ph = X.ph === 'over' ? 'over' : 'idle'; V.crossroad(); };
  function end(win) {
    var m = win ? mu(X.k) : 0, pay = win ? fl(X.bet * m) : 0; X.ph = 'over'; if (win) setBal(bal() + pay);
    var prof = fl(pay - X.bet); X.bets.unshift({ t: Date.now(), bet: X.bet, m: m, p: prof }); if (window.RBAuth && RBAuth.record) RBAuth.record('Crossroad', X.bet, m, prof);
    X.res = win ? 'You won ' + f2(pay) + ' (' + m.toFixed(2) + 'x)' : 'A car got you!'; rows(); paint(); setTimeout(function () { var e = q('#rd-msg'); if (e) e.classList.remove('show'); }, 3200);
  }
  A.rdstart = function () {
    if (X.ph === 'play' && X.k > 0) return end(true);
    if (X.ph === 'hit' || X.ph === 'hop' || X.ph === 'play') return;
    var b = num(q('#rd-amt').value); if (b <= 0) return toast('Enter a bet amount.'); if (b > bal()) return toast('Not enough balance.');
    setBal(bal() - b); X.bet = b; X.amt = q('#rd-amt').value; X.ph = 'play'; X.k = 0; X.at = 0; X.dead = 0; X.res = ''; X.rig = (window.RBAuth && RBAuth.rigFor ? RBAuth.rigFor('crossroad') : null); V.crossroad(); RB.beep(660, .08, .04);
  };
  function feathers(ch) { var r = ch.getBoundingClientRect(), i; for (i = 0; i < 9; i++) { var f = doc.createElement('i'); f.className = 'ft'; f.style.left = r.left + r.width / 2 + 'px'; f.style.top = r.top + r.height / 2 + 'px'; f.style.setProperty('--dx', (rf() - .5) * 140 + 'px'); f.style.setProperty('--dy', (rf() - .7) * 120 + 'px'); doc.body.appendChild(f); setTimeout(function (e) { e.remove(); }.bind(null, f), 900); } }
  function step() {
    var board = q('#rd-board'), ch = q('#rd-ch'), lane = X.k + 1, ln = board.querySelectorAll('.rd-ln')[lane - 1], safe = X.rig === 'win' ? true : X.rig === 'lose' ? false : rf() < P()[X.d];
    ch.classList.remove('hop'); void ch.offsetWidth; ch.classList.add('hop'); X.at = lane; ch.style.left = lx(lane) + '%'; ln.classList.add('quiet'); RB.beep(520 + lane * 30, .07, .04);
    if (safe) { X.ph = 'hop'; paint(); setTimeout(function () { X.k = lane; X.ph = lane === N ? 'play' : 'play'; ch.classList.remove('hop'); if (X.k === N) end(true); else paint(); }, 370); return; }
    X.ph = 'hit'; paint();
    var H = board.clientHeight, car = doc.createElement('i'); car.className = 'cv cv' + rnd(5) + ' rhit'; car.style.setProperty('--imp', Math.round(H * .5 - 92) + 'px'); car.style.setProperty('--out', H + 40 + 'px'); ln.appendChild(car);
    setTimeout(function () { ch.classList.remove('hop'); ch.classList.add('dead'); X.dead = lane; board.classList.add('shake'); feathers(ch); RB.beep(150, .35, .09); setTimeout(function () { board.classList.remove('shake'); }, 420); }, 470);
    setTimeout(function () { car.remove(); ln.classList.add('deadln'); end(false); }, 1100);
  }
  A.rdgo = function (a) { if (X.ph !== 'play' || +a.dataset.k !== X.k + 1) return; step(); };
  doc.addEventListener('keydown', function (e) { var s = sec('crossroad'); if (!s || s.hidden || X.ph !== 'play' || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); step(); } });
  RB.route();
})();
