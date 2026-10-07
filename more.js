/* Crash, Cases (unbox), Jackpot, Crossroad. Client-side demos on the shared balance (see games.js). */
(function () {
  var RB = window.RB, V = RB.V, A = RB.A, q = RB.q, sec = RB.sec, bal = RB.bal, setBal = RB.setBal, fl = RB.fl, f2 = RB.f2, hf = RB.hf, rf = RB.rf, rnd = RB.rnd, num = RB.num, toast = RB.toast, esc = RB.esc, pc = RB.pc, av = RB.av;
  var GEM = '<svg class="gem" aria-hidden="true"><use href="#gem"/></svg>';
  function amtBox(id, val, act) {
    return '<label class="fld"><span>' + GEM + ' Bet Amount</span><span class="amt"><input id="' + id + '" value="' + esc(val) + '" inputmode="decimal" aria-label="Bet amount"><button type="button" data-act="' + act + '" data-a="min">Min</button><button type="button" data-act="' + act + '" data-a="half">1/2</button><button type="button" data-act="' + act + '" data-a="dbl">2X</button><button type="button" data-act="' + act + '" data-a="max">Max</button></span></label>';
  }
  function setAmt(id, k) { var el = q('#' + id), v = num(el.value); v = k === 'min' ? 0.1 : k === 'half' ? v / 2 : k === 'dbl' ? v * 2 : bal(); el.value = Math.max(0, Math.min(fl(v), bal())).toFixed(2); }
  function row(game, t, b, m, p) {
    var d = new Date(t);
    return '<div class="r"><span class="g"><i class="mi"></i>' + game + '</span><span class="u"><i class="av-s"></i>Crazno</span><span>' + (d.getMonth() + 1) + '/' + d.getDate() + '/' + d.getFullYear() + ', ' + d.toLocaleTimeString('en-US') + '</span><span class="gm">' + GEM + hf(b) + '</span><span class="' + (m >= 2 ? 'win' : '') + '">' + m.toFixed(2) + 'x</span><span class="gm ' + (p >= 0 ? 'up' : 'dn') + '">' + GEM + (p >= 0 ? '+' : '-') + hf(Math.abs(p)) + '</span></div>';
  }
  var HEAD = '<div class="r head"><span>Game</span><span>User</span><span>Time</span><span>Bet amount</span><span>Multiplier</span><span>Payout</span></div>';
  window.RBUI = { amtBox: amtBox, setAmt: setAmt, row: row, HEAD: HEAD, GEM: GEM };

  /* ================= CRASH ================= */
  var RATE = RBCFG.get('crashRate', 0.12), C = { ph: 'wait', end: Date.now() + 6000, start: 0, cp: 1, m: 1, hist: [], bets: [], placed: 0, bet: 0, cashed: 0, autoV: 0, amt: '100.00', auto: '', hh: '', bn: -1 };
  function nextCp() { return Math.min(1000, Math.max(1, Math.floor(95 / (1 - rf())) / 100)); }
  function cRec(b, m, p) { C.bets.unshift({ t: Date.now(), bet: b, m: m, p: fl(p - b) }); C.bets = C.bets.slice(0, 30); }
  function cCash(m) { var mm = fl(m), pay = fl(C.bet * mm); setBal(bal() + pay); C.cashed = mm; cRec(C.bet, mm, pay); toast('Cashed out at ' + mm.toFixed(2) + 'x: +' + f2(pay - C.bet)); }
  function cLoop() {
    var now = Date.now();
    if (C.ph === 'wait' && now >= C.end) { C.ph = 'run'; C.start = now; C.cp = nextCp(); C.m = 1; }
    if (C.ph === 'run') {
      C.m = Math.exp(RATE * (now - C.start) / 1000);
      if (C.placed && !C.cashed && C.autoV >= 1.01 && C.m >= C.autoV && C.autoV <= C.cp) cCash(C.autoV);
      if (C.m >= C.cp) { C.m = C.cp; C.ph = 'crash'; C.end = now + 3500; C.hist.unshift(C.cp); C.hist = C.hist.slice(0, 14); if (C.placed && !C.cashed) cRec(C.bet, 0, 0); }
    } else if (C.ph === 'crash' && now >= C.end) { C.ph = 'wait'; C.end = now + 6000; C.placed = 0; C.cashed = 0; C.bet = 0; C.m = 1; }
    var s = sec('crash'); if (s && !s.hidden && q('#cr-canvas')) cPaint();
  }
  function cPaint() {
    var cv = q('#cr-canvas'), w = cv.clientWidth, h = cv.clientHeight, i; if (!w) return;
    if (cv.width !== w) cv.width = w; if (cv.height !== h) cv.height = h;
    var x = cv.getContext('2d'), pad = 36, crashed = C.ph === 'crash'; x.clearRect(0, 0, w, h);
    x.strokeStyle = 'rgba(128,94,176,.12)'; x.lineWidth = 1;
    for (i = 1; i < 5; i++) { x.beginPath(); x.moveTo(0, h * i / 5); x.lineTo(w, h * i / 5); x.stroke(); }
    if (C.ph !== 'wait') {
      var el = C.ph === 'run' ? (Date.now() - C.start) / 1000 : Math.log(C.cp) / RATE, Tm = Math.max(6, el * 1.12), Mm = Math.max(2, C.m * 1.15), pts = [], col = crashed ? '255,90,70' : '255,140,32';
      for (i = 0; i <= 60; i++) { var t = el * i / 60; pts.push([pad + t / Tm * (w - 2 * pad), h - pad - (Math.exp(RATE * t) - 1) / (Mm - 1) * (h - 2 * pad)]); }
      if (!window.RBCrashFx) {
      x.beginPath(); pts.forEach(function (p, k) { if (k) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); });
      x.lineWidth = 2; x.lineJoin = 'round'; x.strokeStyle = 'rgb(' + col + ')'; x.shadowColor = 'rgb(' + col + ')'; x.shadowBlur = 18; x.stroke(); x.shadowBlur = 0;
      x.lineTo(pts[60][0], h - pad); x.lineTo(pts[0][0], h - pad); x.closePath();
      var gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(' + col + ',.3)'); gr.addColorStop(1, 'rgba(' + col + ',0)'); x.fillStyle = gr; x.fill();
      }
          }
    if (window.RBCrashFx) RBCrashFx(x, C.ph === 'wait' ? null : pts, C, w, h, crashed);
    var left = Math.max(0, (C.end - Date.now()) / 1000), big = C.ph === 'wait' ? left.toFixed(1) + 's' : C.m.toFixed(2) + 'x';
    var sub = C.ph === 'wait' ? 'Next round starting' : crashed ? 'Crashed' : (C.placed && !C.cashed ? 'Potential win ' + f2(fl(C.bet * C.m)) : C.cashed ? 'You cashed out at ' + C.cashed.toFixed(2) + 'x' : 'Round in progress');
    var mu = q('#cr-mult'); mu.className = 'cr-mult' + (crashed ? ' x' : ''); mu.innerHTML = '<b>' + big + '</b><span>' + sub + '</span>';
    var b = q('#cr-go'), lab, dis = false;
    if (C.ph === 'wait') lab = C.placed ? 'Cancel Bet (' + f2(C.bet) + ')' : 'Place Bet';
    else if (C.ph === 'run') { if (C.placed && !C.cashed) lab = 'Cash Out ' + f2(fl(C.bet * C.m)); else { lab = C.cashed ? 'Cashed out @ ' + C.cashed.toFixed(2) + 'x' : 'Wait for next round'; dis = true; } }
    else { lab = C.placed ? (C.cashed ? 'Cashed out' : 'Busted') : 'Round over'; dis = true; }
    if (b.textContent !== lab) b.textContent = lab; b.disabled = dis;
    var hh = C.hist.map(function (v) { return '<span class="hc' + (v < 2 ? ' l' : '') + '">' + v.toFixed(2) + 'x</span>'; }).join('');
    if (hh !== C.hh) { C.hh = hh; q('#cr-hist').innerHTML = hh; }
    var pn = q('#cr-pn'); if (pn) { pn.textContent = C.placed ? 1 : 0; q('#cr-pt').innerHTML = C.placed ? pc(C.bet) : ''; var stt = !C.placed ? '' : C.cashed ? 'CASHED' : C.ph === 'crash' ? 'BUSTED' : C.ph === 'wait' ? 'READY' : 'FLYING', pl = C.placed ? '<div class="pr"><i class="av-s"></i><b>You</b><em class="st ' + stt.toLowerCase() + '">' + stt + '</em>' + pc(C.bet) + '</div>' : '<div class="empty" style="padding:10px">No players yet.</div>'; if (pl !== C.pl) { C.pl = pl; q('#cr-pl').innerHTML = pl; } }
    if (C.bets.length !== C.bn) { C.bn = C.bets.length; q('#cr-rows').innerHTML = C.bets.length ? C.bets.slice(0, 12).map(function (r) { return row('Crash', r.t, r.bet, r.m, r.p); }).join('') : '<div class="empty">No bets yet. Place a bet before the round starts.</div>'; }
  }
  V.crash = function () {
    sec('crash').innerHTML = '<div class="cr-wrap"><div class="m-panel cr-panel"><div class="cr-tabs"><button type="button" class="on" data-act="crtab" data-k="m">Manual</button><button type="button" data-act="crtab" data-k="a">Automatic</button></div><div class="cr-tools"><button type="button" data-act="crfair">Fairness</button><button type="button" data-act="crmute" id="cr-mute">Mute</button></div>' + amtBox('cr-amt', C.amt, 'cra') + '<label class="fld">Auto Cashout<span class="amt"><input id="cr-auto" placeholder="0.00" value="' + esc(C.auto) + '" inputmode="decimal" aria-label="Auto cashout"><span style="color:#684293;font-weight:800;padding-right:8px">x</span></span></label><button type="button" class="go" id="cr-go" data-act="crgo">Place Bet</button><div class="cr-play"><div class="cp-h"><span><b id="cr-pn">0</b> Playing</span><span id="cr-pt"></span></div><div id="cr-pl"></div></div></div><div class="cr-col"><div class="cr-board"><canvas id="cr-canvas"></canvas><div class="cr-mult" id="cr-mult"></div></div><div class="hist" id="cr-hist"></div></div><div class="m-bets" style="grid-column:1/-1"><div class="tabs"><button type="button" class="on">My Bets</button></div><div class="tbl">' + HEAD + '<div id="cr-rows"></div></div></div></div>';
    C.hh = ''; C.bn = -1; C.pl = ''; cPaint();
  };
  A.cra = function (a) { setAmt('cr-amt', a.dataset.a); C.amt = q('#cr-amt').value; };
  A.crgo = function () {
    if (C.ph === 'wait' && !C.placed) {
      var b = num(q('#cr-amt').value); if (b <= 0) return toast('Enter a bet amount.'); if (b > bal()) return toast('Not enough balance.');
      setBal(bal() - b); C.placed = 1; C.bet = b; C.amt = q('#cr-amt').value; C.auto = q('#cr-auto').value; C.autoV = parseFloat(C.auto) || 0;
    } else if (C.ph === 'wait' && C.placed) { setBal(bal() + C.bet); C.placed = 0; C.bet = 0; }
    else if (C.ph === 'run' && C.placed && !C.cashed) cCash(C.m);
    cPaint();
  };
  setInterval(cLoop, 50);

  /* ================= CASES (unbox) ================= */
  var LOOT = [[0.15, 0.40], [0.4, 0.25], [0.8, 0.18], [1.5, 0.10], [4, 0.05], [15, 0.02]], CH = [], CO = { busy: 0 };
  function loot(price) { var u = rf(), a = 0, i; for (i = 0; i < LOOT.length; i++) { a += LOOT[i][1]; if (u < a) break; } return fl(Math.round(price * LOOT[Math.min(i, 5)][0] * (0.9 + 0.2 * rf()))); }
  function CS() { return RB.CS_(); }
  function IT() { return RB.IT_(); }
  function tile(item, val, w) { return '<div class="ct' + (w ? ' w' : '') + '"><i class="im im' + item + '"></i><span>' + esc(RB.IT[item][0].slice(0, 22)) + '</span>' + pc(val) + '</div>'; }
  V.cases = function (sub) {
    var s = sec('cases'), i;
    if (sub == null || !CS()[+sub]) {
      s.innerHTML = '<div class="gt"><span class="t">' + RB.ic('crd') + 'Unbox</span>' + pc(bal(), 'xl') + '</div><div class="lbl3">Cases</div><div class="cl">' + CS().map(function (c, k) { return '<a class="cc" href="#cases/' + k + '"><b>' + c[0] + '</b>' + pc(c[1]) + '<i class="cimg ch' + k + '"></i><span class="ad">Open</span></a>'; }).join('') + '</div>';
      return;
    }
    var k = +sub, c = CS()[k], t = ''; var n = IT().length;
    for (i = 0; i < 46; i++) { var it = rnd(n); t += tile(it, loot(c[1])); }
    s.innerHTML = '<div class="gt"><a class="bk" href="#cases" aria-label="Back">&larr;</a><span class="t">' + c[0] + '</span><span class="sp"></span>' + pc(bal()) + '<button class="go2" id="cs-open" data-act="csopen" data-i="' + k + '">Open Case ' + f2(c[1]) + '</button></div><div class="cs-strip"><div class="cs-track" id="cs-track">' + t + '</div><i class="cs-mark"></i></div><div class="lbl3">Your last openings</div><div id="cs-hist" class="dgrid" style="grid-template-columns:repeat(auto-fill,minmax(140px,1fr))">' + (CH.length ? CH.slice(0, 8).map(function (h) { return '<div class="ct" style="width:auto;margin:0">' + '<i class="im im' + h.i + '"></i>' + pc(h.v) + '</div>'; }).join('') : '<div class="empty" style="grid-column:1/-1">Nothing opened yet.</div>') + '</div>';
  };
  A.csopen = function (a) {
    if (CO.busy) return; var k = +a.dataset.i, c = CS()[k]; var n = IT().length;
    if (c[1] > bal()) return toast('Not enough balance.');
    setBal(bal() - c[1]); CO.busy = 1; q('#cs-open').disabled = true;
    var tr = q('#cs-track'), win = 38, v = loot(c[1]), it = rnd(n), tiles = tr.children;
    tr.style.transition = 'none'; tr.style.transform = 'translateX(0)'; void tr.offsetWidth;
    tiles[win].outerHTML = tile(it, v, 1);
    tr.style.transition = 'transform 4.6s cubic-bezier(.12,.7,.08,1)'; tr.style.transform = 'translateX(-' + (win * 130 + Math.round((rf() - .5) * 70)) + 'px)';
    setTimeout(function () {
      setBal(bal() + v); CH.unshift({ i: it, v: v }); CO.busy = 0; toast('You unboxed ' + IT()[it][0] + ' worth ' + f2(v) + (v >= c[1] ? '!' : ''));
      if (location.hash === '#cases/' + k) { var h = q('#cs-hist'), b = q('#cs-open'); if (h) h.innerHTML = CH.slice(0, 8).map(function (x) { return '<div class="ct" style="width:auto;margin:0"><i class="im im' + x.i + '"></i>' + pc(x.v) + '</div>'; }).join(''); if (b) b.disabled = false; }
    }, 4800);
  };

  /* ================= JACKPOT ================= */
  var J = { ph: 'wait', end: Date.now() + 20000, pl: [], to: 0, t0: 0, win: -1, hist: [], nb: 0, fee: function () { return RBCFG.get('jackpotFee', 0.95); } }, JC = ['#f38713', '#f0c236', '#c073db', '#ff6b5b', '#a351f8', '#ff8ad8', '#e89256', '#ffa64d'], JB = [], jam = '100.00';
  function jtot() { return J.pl.reduce(function (a, p) { return a + p.bet; }, 0); }
  function jbot() { if (J.pl.length >= 8) return; J.pl.push({ n: 'Bot ' + (++J.nb), bet: Math.round((500 + rf() * rf() * 15000) / 10) * 10, bot: 1 }); }
  function jLoop() {
    var now = Date.now();
    if (J.ph === 'wait') {
      if (rf() < 0.025 && J.pl.length < 6) jbot();
      if (now >= J.end) {
        while (J.pl.length < 2) jbot();
        var tot = jtot(), r = rf() * tot, a = 0, w = 0, i;
        for (i = 0; i < J.pl.length; i++) { a += J.pl[i].bet; if (r < a) { w = i; break; } }
        J.feeV = J.fee(); var st = 0; for (i = 0; i < w; i++) st += J.pl[i].bet / tot * 6.283;
        var span = J.pl[w].bet / tot * 6.283, mid = st + span / 2 + (rf() - .5) * span * .7;
        J.win = w; J.to = 6.283 * 6 - mid; J.t0 = now; J.ph = 'spin';
      }
    } else if (J.ph === 'spin' && now - J.t0 >= 5500) {
      J.ph = 'done'; J.end = now + 4500; var p = J.pl[J.win], prize = fl(jtot() * (J.feeV || RBCFG.get('jackpotFee', 0.95)));
      if (p.me) { setBal(bal() + prize); JB.unshift({ t: now, bet: p.bet, m: fl(prize / p.bet), p: fl(prize - p.bet) }); toast('You won the jackpot: +' + f2(prize)); }
      else if (J.pl.some(function (x) { return x.me; })) { var me = J.pl.filter(function (x) { return x.me; })[0]; JB.unshift({ t: now, bet: me.bet, m: 0, p: -me.bet }); }
      J.hist.unshift(p.n + ' won ' + f2(prize)); J.hist = J.hist.slice(0, 5);
    } else if (J.ph === 'done' && now >= J.end) { J.ph = 'wait'; J.end = now + 20000; J.pl = []; J.win = -1; J.to = 0; }
    var s = sec('jackpot'); if (s && !s.hidden && q('#jp-c')) jPaint();
  }
  function jPaint() {
    var cv = q('#jp-c'), x = cv.getContext('2d'), S = cv.width, cx = S / 2, R = S / 2 - 10, tot = jtot(), rot = 0, i;
    if (J.ph === 'spin') { var u = Math.min(1, (Date.now() - J.t0) / 5500); rot = J.to * (1 - Math.pow(1 - u, 4)); } else if (J.ph === 'done') rot = J.to;
    x.clearRect(0, 0, S, S); x.save(); x.translate(cx, cx); x.rotate(rot - Math.PI / 2);
    if (!tot) { x.beginPath(); x.arc(0, 0, R, 0, 6.283); x.fillStyle = 'rgba(45,22,72,.6)'; x.fill(); }
    var a0 = 0; J.pl.forEach(function (p, k) { var a1 = a0 + p.bet / tot * 6.283; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R, a0, a1); x.closePath(); x.fillStyle = JC[k % 8]; x.fill(); x.strokeStyle = '#11051e'; x.lineWidth = 3; x.stroke(); a0 = a1; });
    x.restore(); x.beginPath(); x.arc(cx, cx, R * .5, 0, 6.283); x.fillStyle = '#11051e'; x.fill();
    x.fillStyle = '#fff'; x.font = '800 22px Exo 2,sans-serif'; x.textAlign = 'center'; x.fillText(f2(tot), cx, cx + 4); x.fillStyle = '#9581ab'; x.font = '800 11px Exo 2,sans-serif'; x.fillText('TOTAL POT', cx, cx + 24);
    x.beginPath(); x.moveTo(cx - 12, 0); x.lineTo(cx + 12, 0); x.lineTo(cx, 26); x.closePath(); x.fillStyle = '#fff'; x.fill();
    var left = Math.max(0, (J.end - Date.now()) / 1000);
    q('#jp-t').textContent = J.ph === 'wait' ? 'Round starts in ' + left.toFixed(1) + 's' : J.ph === 'spin' ? 'Spinning...' : J.pl[J.win].n + ' wins ' + f2(fl(tot * RBCFG.get('jackpotFee', 0.95)));
    var l = J.pl.map(function (p, k) { return '<div class="ri' + (J.ph === 'done' && k === J.win ? ' w' : '') + '"><span style="display:flex;align-items:center;gap:8px"><i class="pav" style="width:24px;height:24px;background:' + JC[k % 8] + ';color:#11051e">' + esc(p.n[0]) + '</i>' + esc(p.me ? 'You' : p.n) + '</span><span>' + f2(p.bet) + ' <small style="opacity:.6">' + (p.bet / tot * 100).toFixed(1) + '%</small></span></div>'; }).join('') || '<div class="empty">No players yet.</div>';
    if (l !== J.pll) { J.pll = l; q('#jp-l').innerHTML = l; }
    var b = q('#jp-go'); b.disabled = J.ph !== 'wait';
    if (JB.length !== J.bn) { J.bn = JB.length; q('#jr-rows').innerHTML = JB.length ? JB.slice(0, 8).map(function (r) { return row('Jackpot', r.t, r.bet, r.m, r.p); }).join('') : '<div class="empty">No bets yet.</div>'; }
  }
  V.jackpot = function () {
    sec('jackpot').innerHTML = '<div class="jp"><div class="m-panel">' + amtBox('jp-amt', jam, 'jpa') + '<button type="button" class="go" id="jp-go" data-act="jpgo">Join Round</button><p class="sub" style="margin:0;font-size:12px;color:#9581ab;font-weight:700">Winner is picked by chance: the more you put in, the bigger your slice. 5% fee.</p></div><div class="jw"><div class="jt" id="jp-t"></div><canvas id="jp-c" width="320" height="320"></canvas></div><div class="jl"><div class="lbl3">Players</div><div id="jp-l"></div><div class="lbl3" style="margin-top:14px">Last winners</div>' + (J.hist.map(function (h) { return '<div class="ri">' + esc(h) + '</div>'; }).join('') || '<div class="empty">None yet.</div>') + '</div><div class="m-bets" style="grid-column:1/-1"><div class="tabs"><button type="button" class="on">My Bets</button></div><div class="tbl">' + HEAD + '<div id="jr-rows"></div></div></div></div>';
    J.pll = ''; J.bn = -1; jPaint();
  };
  A.jpa = function (a) { setAmt('jp-amt', a.dataset.a); jam = q('#jp-amt').value; };
  A.jpgo = function () {
    if (J.ph !== 'wait') return; var b = num(q('#jp-amt').value); jam = q('#jp-amt').value;
    if (b <= 0) return toast('Enter a bet amount.'); if (b > bal()) return toast('Not enough balance.');
    var me = J.pl.filter(function (p) { return p.me; })[0]; if (me) me.bet = fl(me.bet + b); else J.pl.push({ n: 'You', bet: b, me: 1 });
    setBal(bal() - b); jPaint();
  };
  setInterval(jLoop, 80);

  /* ================= CROSSROAD ================= */
  var X = { ph: 'idle', k: 0, at: 0, bet: 0, n: 10, d: 'medium', amt: '100.00', res: '', bets: [] };
  function XP() { return RBCFG.get('crossroadP', { easy: .9, medium: .75, hard: .6 }); }
  function xm(k) { return fl(0.95 / Math.pow(XP()[X.d], k)); }
  function xpos(k) { return (k ? k + .3 : .4) / (X.n + .8) * 100; }
  function xamb() {
    var o = '', dur = (3 + rf() * 2.6).toFixed(2), r = rf(), two = rf() < .5, up = rf() < .5, i;
    for (i = 0; i < (two ? 2 : 1); i++) o += '<i class="cv cv' + rnd(5) + ' amb' + (up ? ' up' : '') + '" style="animation-duration:' + dur + 's;animation-delay:-' + ((r + i * .5) % 1 * dur).toFixed(2) + 's"></i>';
    return o;
  }
  function xPaint() {
    var lanes = q('#x-road').querySelectorAll('.ln'), i, ch = q('#x-ch');
    for (i = 1; i < lanes.length; i++) lanes[i].className = 'ln' + (X.k >= i ? ' past' : '');
    ch.style.left = xpos(X.at) + '%';
    q('#x-msg').textContent = X.res; q('#x-go').textContent = X.ph === 'play' ? 'Go' : X.ph === 'over' ? 'Play Again' : X.ph === 'hit' ? '...' : 'Start'; q('#x-go').disabled = X.ph === 'hit';
    q('#x-cash').disabled = !(X.ph === 'play' && X.k > 0); q('#x-cash').textContent = X.k > 0 && X.ph === 'play' ? 'Cash Out ' + f2(fl(X.bet * xm(X.k))) : 'Cash Out';
    q('#x-mu').textContent = X.k ? xm(X.k).toFixed(2) + 'x' : '0.00x'; q('#x-nx').textContent = X.k < X.n ? xm(X.k + 1).toFixed(2) + 'x' : '-';
    q('#x-d').disabled = q('#x-amt').disabled = X.ph === 'play' || X.ph === 'hit';
  }
  V.crossroad = function () {
    var l = '', i; for (i = 1; i <= X.n; i++) l += '<div class="ln"><span class="mu">' + xm(i).toFixed(2) + 'x</span>' + xamb() + '</div>';
    sec('crossroad').innerHTML = '<div class="cr-wrap"><div class="m-panel">' + amtBox('x-amt', X.amt, 'xa') + '<label class="fld"><span>Difficulty</span><select id="x-d">' + Object.keys(XP()).map(function (d) { return '<option' + (d === X.d ? ' selected' : '') + ' value="' + d + '">' + d[0].toUpperCase() + d.slice(1) + '</option>'; }).join('') + '</select></label><div class="pair"><div class="fld"><span>Multiplier</span><output class="box" id="x-mu"></output></div><div class="fld"><span>Next lane</span><output class="box" id="x-nx"></output></div></div><button type="button" class="go" id="x-go" data-act="xgo">Start</button><button type="button" class="ghost" id="x-cash" data-act="xcash">Cash Out</button></div><div class="xroad" id="x-road"><div class="ln start"><span class="mu">Start</span></div>' + l + '<div class="chk" id="x-ch"></div><div class="xmsg" id="x-msg"></div></div><div class="m-bets" style="grid-column:1/-1"><div class="tabs"><button type="button" class="on">My Bets</button></div><div class="tbl">' + HEAD + '<div id="xr-rows"></div></div></div></div>';
    if (X.ph === 'play' || X.ph === 'hit') X.at = X.k; xRows(); xPaint();
  };
  function xRows() { var e = q('#xr-rows'); if (e) e.innerHTML = X.bets.length ? X.bets.slice(0, 8).map(function (r) { return row('Crossroad', r.t, r.bet, r.m, r.p); }).join('') : '<div class="empty">No bets yet.</div>'; }
  document.addEventListener('change', function (e) { if (e.target.id === 'x-d') { X.d = e.target.value; X.amt = q('#x-amt').value; V.crossroad(); } });
  A.xa = function (a) { setAmt('x-amt', a.dataset.a); X.amt = q('#x-amt').value; };
  function xEnd(win) {
    var m = win ? xm(X.k) : 0, pay = win ? fl(X.bet * m) : 0; X.ph = 'over'; if (win) setBal(bal() + pay);
    X.bets.unshift({ t: Date.now(), bet: X.bet, m: m, p: fl(pay - X.bet) }); X.res = win ? 'You won ' + f2(pay) + ' (' + m.toFixed(2) + 'x)' : 'A car got you!'; xRows();
  }
  A.xgo = function () {
    var ch = q('#x-ch'), road = q('#x-road');
    if (X.ph !== 'play') {
      var b = num(q('#x-amt').value); if (b <= 0) return toast('Enter a bet amount.'); if (b > bal()) return toast('Not enough balance.');
      setBal(bal() - b); X.bet = b; X.amt = q('#x-amt').value; X.ph = 'play'; X.k = 0; X.at = 0; X.res = '';
      Array.prototype.forEach.call(road.querySelectorAll('.hit'), function (c) { c.remove(); }); ch.className = 'chk'; xPaint(); return;
    }
    var lane = X.k + 1, safe = rf() < XP()[X.d];
    ch.classList.remove('hop'); void ch.offsetWidth; ch.classList.add('hop');
    if (safe) { X.k++; X.at = X.k; xPaint(); if (X.k === X.n) { xEnd(true); xPaint(); } return; }
    X.ph = 'hit'; X.at = lane; xPaint();
    road.querySelectorAll('.ln')[lane].insertAdjacentHTML('beforeend', '<i class="cv cv' + rnd(5) + ' hit"></i>');
    setTimeout(function () {
      ch.classList.remove('hop'); ch.classList.add('dead'); road.classList.add('shake'); setTimeout(function () { road.classList.remove('shake'); }, 420);
      xEnd(false); xPaint();
    }, 560);
  };
  A.xcash = function () { if (X.ph === 'play' && X.k > 0) { xEnd(true); xPaint(); } };

  /* ================= TOWERS ================= */
  var T = { ph: 'idle', k: 0, bet: 0, d: 'easy', amt: '100.00', bombs: [], pick: [], res: '', bets: [] }, TR = 8;
  function TD() { return RBCFG.get('towersD', { easy: { c: 3, b: 1 }, medium: { c: 2, b: 1 }, hard: { c: 3, b: 2 } }); }
  function tm(k) { var d = TD()[T.d]; return fl(0.95 / Math.pow((d.c - d.b) / d.c, k)); }
  function tPaint() {
    var cells = q('#t-board').querySelectorAll('.tb'), over = T.ph === 'over';
    Array.prototype.forEach.call(cells, function (b) {
      var r = +b.dataset.r, c = +b.dataset.c, cls = 'tb';
      if (r < T.k && T.pick[r] === c) cls += ' safe';
      else if (T.pick[r] === c && r === T.k && over) cls += ' bomb';
      else if (over && T.bombs[r] && T.bombs[r].indexOf(c) > -1) cls += ' bomb dimb';
      b.className = cls; b.textContent = cls.indexOf('bomb') > -1 || cls.indexOf('safe') > -1 ? '' : tm(r + 1).toFixed(2) + 'x';
    });
    Array.prototype.forEach.call(q('#t-board').querySelectorAll('.tr'), function (r) { r.className = 'tr' + (T.ph === 'play' && +r.dataset.r === T.k ? ' on' : ''); });
    q('#t-msg').textContent = T.res; q('#t-go').textContent = T.ph === 'play' ? 'Playing...' : T.ph === 'over' ? 'Play Again' : 'Start'; q('#t-go').disabled = T.ph === 'play';
    q('#t-cash').disabled = !(T.ph === 'play' && T.k > 0); q('#t-cash').textContent = T.ph === 'play' && T.k > 0 ? 'Cash Out ' + f2(fl(T.bet * tm(T.k))) : 'Cash Out';
    q('#t-mu').textContent = T.k ? tm(T.k).toFixed(2) + 'x' : '0.00x'; q('#t-nx').textContent = T.k < TR ? tm(T.k + 1).toFixed(2) + 'x' : '-';
    q('#t-d').disabled = q('#t-amt').disabled = T.ph === 'play';
  }
  V.towers = function () {
    var rows = '', r, c, d = TD()[T.d];
    for (r = TR - 1; r >= 0; r--) { rows += '<div class="tr" data-r="' + r + '" style="--c:' + d.c + '">'; for (c = 0; c < d.c; c++) rows += '<button type="button" class="tb" data-act="tpick" data-r="' + r + '" data-c="' + c + '"></button>'; rows += '</div>'; }
    sec('towers').innerHTML = '<div class="cr-wrap"><div class="m-panel">' + amtBox('t-amt', T.amt, 'ta') + '<label class="fld"><span>Difficulty</span><select id="t-d">' + Object.keys(TD()).map(function (k) { return '<option value="' + k + '"' + (k === T.d ? ' selected' : '') + '>' + k[0].toUpperCase() + k.slice(1) + '</option>'; }).join('') + '</select></label><div class="pair"><div class="fld"><span>Multiplier</span><output class="box" id="t-mu"></output></div><div class="fld"><span>Next row</span><output class="box" id="t-nx"></output></div></div><button type="button" class="go" id="t-go" data-act="tgo">Start</button><button type="button" class="ghost" id="t-cash" data-act="tcash">Cash Out</button></div><div style="position:relative"><div class="tw" id="t-board">' + rows + '</div><div class="xmsg" id="t-msg"></div></div><div class="m-bets" style="grid-column:1/-1"><div class="tabs"><button type="button" class="on">My Bets</button></div><div class="tbl">' + HEAD + '<div id="tr-rows"></div></div></div></div>';
    tRows(); tPaint();
  };
  function tRows() { var e = q('#tr-rows'); if (e) e.innerHTML = T.bets.length ? T.bets.slice(0, 8).map(function (x) { return row('Towers', x.t, x.bet, x.m, x.p); }).join('') : '<div class="empty">No bets yet.</div>'; }
  document.addEventListener('change', function (e) { if (e.target.id === 't-d') { T.d = e.target.value; V.towers(); } });
  A.ta = function (a) { setAmt('t-amt', a.dataset.a); T.amt = q('#t-amt').value; };
  function tEnd(win) {
    var m = win ? tm(T.k) : 0, pay = win ? fl(T.bet * m) : 0; T.ph = 'over'; if (win) setBal(bal() + pay);
    T.bets.unshift({ t: Date.now(), bet: T.bet, m: m, p: fl(pay - T.bet) }); rec('Towers', T.bet, m, fl(pay - T.bet)); T.res = win ? 'You won ' + f2(pay) + ' (' + m.toFixed(2) + 'x)' : 'You hit a skull!'; tRows(); tPaint();
  }
  A.tgo = function () {
    var b = num(q('#t-amt').value); if (b <= 0) return toast('Enter a bet amount.'); if (b > bal()) return toast('Not enough balance.');
    setBal(bal() - b); T.bet = b; T.amt = q('#t-amt').value; T.ph = 'play'; T.k = 0; T.res = ''; T.pick = []; T.bombs = [];
    var d = TD()[T.d], r, i; for (r = 0; r < TR; r++) { var cols = []; for (i = 0; i < d.c; i++) cols.push(i); for (i = cols.length - 1; i > 0; i--) { var j = rnd(i + 1), x = cols[i]; cols[i] = cols[j]; cols[j] = x; } T.bombs.push(cols.slice(0, d.b)); }
    tPaint();
  };
  A.tpick = function (a) {
    if (T.ph !== 'play') return; var r = +a.dataset.r, c = +a.dataset.c; if (r !== T.k) return; T.pick[r] = c;
    if (T.bombs[r].indexOf(c) > -1) tEnd(false); else { T.k++; if (T.k === TR) tEnd(true); else tPaint(); }
  };
  A.tcash = function () { if (T.ph === 'play' && T.k > 0) tEnd(true); };

  RB.route();
})();
