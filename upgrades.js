/* Upgrades: Nyan-style crash cat, case reels + reveal, battle arena spin, more cases, coin animations. */
(function () {
  var RB = window.RB, q = RB.q, rf = RB.rf, rnd = RB.rnd, fl = RB.fl, f2 = RB.f2, pc = RB.pc, esc = RB.esc, doc = document;
  var ac; function beep(f, d, v) { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); var o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.value = v || .04; o.connect(g); g.connect(ac.destination); o.start(); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + d); o.stop(ac.currentTime + d); } catch (e) {} }

  /* ---- more cases: cheap + expensive (appended to the config list) ---- */
  var EXTRA = [['Pocket Change', 500], ['Starter Crate', 1200], ['Lucky Penny', 2500], ['Rookie Box', 4900], ['Pixel Pack', 7500], ['Neon Nights', 11000], ['Royal Vault', 52000], ['Dragon Hoard', 68000], ['Mythic Relics', 85000], ['Diamond Dynasty', 120000], ['Galaxy Elite', 175000], ['Emperor’s Fortune', 250000]];
  var og = RBCFG.get;
  RBCFG.get = function (p, fb) {
    var v = og.call(RBCFG, p, fb);
    if (p === 'cases' && Array.isArray(v)) { var base = v.slice(0, 10).concat(EXTRA.map(function (e, i) { return [e[0], e[1], 'ch' + (10 + i)]; })); return base; }
    return v;
  };
  var st = doc.createElement('style'), css = '', pr = doc.createElement('i'); doc.body.appendChild(pr);
  for (var i = 10; i < 22; i++) { pr.className = 'cimg ch' + (i % 10); var bg = getComputedStyle(pr).backgroundImage; css += '.ch' + i + '{background-image:' + bg + ';filter:hue-rotate(' + ((i - 9) * 47) + 'deg) saturate(1.2)}'; }
  pr.remove(); st.textContent = css; doc.head.appendChild(st);
  if (RB.route) RB.route();

  /* ---- coins ---- */
  function coins(n, x, y) {
    n = Math.min(46, Math.max(6, n | 0));
    for (var i = 0; i < n; i++) {
      var c = doc.createElement('i'); c.className = 'fxc';
      c.style.setProperty('--dx', (rf() - .5) * 560 + 'px'); c.style.setProperty('--up', -(120 + rf() * 220) + 'px'); c.style.setProperty('--fall', (200 + rf() * 260) + 'px'); c.style.setProperty('--d', (1.1 + rf() * .8) + 's'); c.style.animationDelay = rf() * .25 + 's';
      if (x != null) { c.style.left = x + 'px'; c.style.top = y + 'px'; }
      doc.body.appendChild(c); setTimeout(function (e) { e.remove(); }.bind(null, c), 2400);
    }
    for (i = 0; i < Math.min(8, n / 4 + 2); i++) setTimeout(function (k) { beep(900 + k * 90, .09, .03); }.bind(null, i), i * 70);
  }
  if (window.RBAuth && RBAuth.setBal) { var osb = RBAuth.setBal; RBAuth.setBal = function (n) { var b = RBAuth.bal(); osb.call(RBAuth, n); var d = n - b; if (d > 0 && b > 0) coins(8 + Math.log10(d + 1) * 6); }; }

  /* ---- crash: flying pixel cat + rainbow trail ---- */
  var CAT = '<svg viewBox="0 0 48 32"><rect x="0" y="14" width="7" height="5" fill="#222"/><rect x="1" y="15" width="5" height="3" fill="#999"/><rect x="4" y="6" width="29" height="22" fill="#222"/><rect x="6" y="8" width="25" height="18" fill="#f9d29c"/><rect x="9" y="11" width="19" height="12" fill="#ff99ff"/><g fill="#ff3399"><rect x="11" y="13" width="2" height="2"/><rect x="17" y="12" width="2" height="2"/><rect x="23" y="14" width="2" height="2"/><rect x="13" y="19" width="2" height="2"/><rect x="20" y="18" width="2" height="2"/><rect x="25" y="20" width="2" height="2"/></g><rect x="27" y="7" width="5" height="6" fill="#222"/><rect x="38" y="7" width="5" height="6" fill="#222"/><rect x="26" y="11" width="19" height="17" fill="#222"/><rect x="28" y="9" width="3" height="4" fill="#999"/><rect x="40" y="9" width="3" height="4" fill="#999"/><rect x="28" y="13" width="15" height="13" fill="#999"/><rect x="31" y="16" width="4" height="4" fill="#fff"/><rect x="34" y="17" width="2" height="3" fill="#000"/><rect x="38" y="16" width="4" height="4" fill="#fff"/><rect x="41" y="17" width="2" height="3" fill="#000"/><rect x="29" y="21" width="3" height="3" fill="#ff9d9d"/><rect x="39" y="21" width="3" height="3" fill="#ff9d9d"/><rect x="33" y="23" width="6" height="1" fill="#222"/><rect x="8" y="28" width="5" height="4" fill="#222"/><rect x="24" y="28" width="5" height="4" fill="#222"/><rect x="38" y="26" width="5" height="5" fill="#222"/></svg>';
  var RBW = ['#ff2a2a', '#ff9a00', '#ffee00', '#33ff33', '#1a9bff', '#7a4dff'], lastRound = 0;
  window.RBCrashFx = function (x, pts, C, w, h, crashed) {
    var board = q('.cr-board'); if (!board) return;
    var cat = q('#cr-cat'); if (!cat) { cat = doc.createElement('div'); cat.id = 'cr-cat'; cat.className = 'cr-cat idle'; cat.innerHTML = CAT; board.appendChild(cat); }
    var t = Date.now() / 1000;
    if (!pts) { cat.className = 'cr-cat idle'; cat.style.transform = 'none'; cat.style.left = '40px'; cat.style.top = h - 110 + 'px'; lastRound = 0; return; }
    var n = pts.length - 1, tip = pts[n], prev = pts[Math.max(0, n - 6)], ang = Math.max(-35, Math.min(35, Math.atan2(tip[1] - prev[1], tip[0] - prev[0]) * 57.3 * .6));
    if (crashed) { if (!lastRound) { lastRound = 1; cat.className = 'cr-cat boom'; board.classList.add('shk'); setTimeout(function () { board.classList.remove('shk'); }, 500); beep(110, .5, .08); } }
    else { cat.className = 'cr-cat'; cat.style.transform = 'rotate(' + ang + 'deg)'; cat.style.left = tip[0] - 74 + 'px'; cat.style.top = tip[1] - 34 + 'px'; }
    x.save(); x.lineCap = 'butt';
    for (var j = 0; j < 6; j++) {
      x.beginPath(); x.strokeStyle = RBW[j]; x.lineWidth = 7; x.globalAlpha = crashed ? .5 : 1;
      for (var i = 0; i <= n; i++) { var yy = pts[i][1] + (j - 2.5) * 6.5 + Math.sin(t * 9 - i * .5) * 2.5; if (i) x.lineTo(pts[i][0] - 6, yy); else x.moveTo(pts[i][0] - 6, yy); }
      x.stroke();
    }
    x.globalAlpha = 1; x.fillStyle = '#fff';
    for (i = 0; i < 9; i++) { var k = Math.floor(((i * 7 + Math.floor(t * 3)) % 10) / 10 * n), p = pts[k], s = 3 + ((i + Math.floor(t * 6)) % 3) * 2; x.fillRect(p[0] - 20 - i * 6, p[1] + ((i % 3) - 1) * 26, s, s); }
    x.restore();
  };

  /* ---- shared loot / rarity ---- */
  var LOOT = [[0.15, .40], [0.4, .25], [0.8, .18], [1.5, .10], [4, .05], [15, .02]];
  function loot(price) { var u = rf(), a = 0, i; for (i = 0; i < LOOT.length; i++) { a += LOOT[i][1]; if (u < a) break; } return fl(Math.round(price * LOOT[Math.min(i, 5)][0] * (.9 + .2 * rf()))); }
  function rar(v, price) { var r = v / price; return r < .3 ? '#6b7a89' : r < .8 ? '#4aa3ff' : r < 1.6 ? '#9b6bff' : r < 5 ? '#ff5fd0' : '#f0c236'; }
  function tile(it, v, price, win) { return '<div class="ct' + (win ? ' w' : '') + '" style="--rc:' + rar(v, price) + '"><i class="im im' + it + '"></i><span>' + esc(RB.IT_()[it][0].slice(0, 20)) + '</span>' + pc(v) + '</div>'; }

  /* ---- cases: long reel, rarity colours, reveal card ---- */
  var CH = [], busy = 0, TILE = 130, WIN = 58;
  RB.V.cases = function (sub) {
    var s = RB.sec('cases'), CS = RB.CS_(), i, k, c;
    if (sub == null || !CS[+sub]) {
      s.innerHTML = '<div class="gt"><span class="t">' + RB.ic('crd') + 'Unbox</span>' + pc(RB.bal(), 'xl') + '</div><div class="lbl3">Cases</div><div class="cl">' + CS.map(function (c, k) { return '<a class="cc" href="#cases/' + k + '"><b>' + c[0] + '</b>' + pc(c[1]) + '<i class="cimg ch' + k + '"></i><span class="ad">Open</span></a>'; }).join('') + '</div>'; return;
    }
    k = +sub; c = CS[k]; var t = '', n = RB.IT_().length;
    for (i = 0; i < 70; i++) t += tile(rnd(n), loot(c[1]), c[1]);
    s.innerHTML = '<div class="gt"><a class="bk" href="#cases" aria-label="Back">&larr;</a><span class="t">' + c[0] + '</span><span class="sp"></span>' + pc(RB.bal()) + '<button class="go2" id="cs-open" data-act="csopen" data-i="' + k + '">Open Case ' + f2(c[1]) + '</button></div><div class="cs-strip"><div class="cs-track" id="cs-track">' + t + '</div><i class="cs-mark"></i></div><div class="lbl3">Your last openings</div><div id="cs-hist" class="dgrid" style="grid-template-columns:repeat(auto-fill,minmax(140px,1fr))"></div>';
    hist();
  };
  function hist() { var h = q('#cs-hist'); if (h) h.innerHTML = CH.length ? CH.slice(0, 8).map(function (x) { return '<div class="ct" style="width:auto;margin:0;--rc:' + x.rc + '"><i class="im im' + x.i + '"></i>' + pc(x.v) + '</div>'; }).join('') : '<div class="empty" style="grid-column:1/-1">Nothing opened yet.</div>'; }
  RB.A.csopen = function (a) {
    if (busy) return; var k = +a.dataset.i, c = RB.CS_()[k], n = RB.IT_().length;
    if (c[1] > RB.bal()) return RB.toast('Not enough balance.');
    RB.setBal(RB.bal() - c[1]); busy = 1; q('#cs-open').disabled = true;
    var tr = q('#cs-track'), v = loot(c[1]), it = rnd(n), tiles = tr.children, off = Math.round((rf() - .5) * 80);
    tr.style.transition = 'none'; tr.style.transform = 'translateX(0)'; void tr.offsetWidth;
    tiles[WIN].outerHTML = tile(it, v, c[1], 0);
    tr.style.transition = 'transform 6s cubic-bezier(.08,.6,.05,1)'; tr.style.transform = 'translateX(-' + (WIN * TILE + off) + 'px)';
    var tk = setInterval(function () { beep(500 + rnd(120), .03, .02); }, 110); setTimeout(function () { clearInterval(tk); }, 5200);
    setTimeout(function () {
      var col = rar(v, c[1]); tr.children[WIN].classList.add('w'); CH.unshift({ i: it, v: v, rc: col }); RB.setBal(RB.bal() + v); busy = 0;
      var o = doc.createElement('div'); o.className = 'rv'; o.style.setProperty('--rc', col);
      o.innerHTML = '<div><i class="im im' + it + '"></i><b>' + esc(RB.IT_()[it][0]) + '</b>' + pc(v, 'xl') + '<br><button class="go2" data-rv="1">Collect</button></div>';
      doc.body.appendChild(o); beep(v >= c[1] ? 880 : 300, .4, .06); if (v >= c[1]) coins(20 + v / c[1] * 4);
      o.addEventListener('click', function () { o.remove(); }); var b = q('#cs-open'); if (b) b.disabled = false; hist();
    }, 6300);
  };

  /* ---- battles: every player's reel spins, round by round ---- */
  window.RBBattleSpin = function (b) {
    var IT = RB.IT_(), n = b.n, R = b.RR.length, d = q('#bt-dlg'), tot = [], i, r;
    if (d) d.remove(); doc.body.insertAdjacentHTML('beforeend', '<dialog id="bt-dlg"></dialog>'); d = q('#bt-dlg');
    var cols = ''; for (i = 0; i < n; i++) { tot.push(0); cols += '<div class="bt-c" id="bc' + i + '"><b>' + (i ? 'Bot ' + i : 'You') + '</b><div class="bt-win"><div class="bt-tr" id="btr' + i + '"></div></div><div class="bt-tot" id="bt' + i + '">0</div></div>'; }
    d.innerHTML = '<div class="bt-h"><span>Battle &middot; ' + b.mode + '</span><span class="sp"></span><span id="bt-rd">Round 1/' + R + '</span><button class="dk" id="bt-x">Close</button></div><div class="bt-cols" style="--n:' + n + '">' + cols + '</div><div id="bt-ban"></div>';
    d.showModal(); var dead = 0; d.addEventListener('close', function () { dead = 1; if (!b.replay && !b.done) { b.done = 1; b.pay && b.pay(); } });
    q('#bt-x').onclick = function () { d.close(); };
    function spin(round) {
      if (dead) return; if (round >= R) return fin();
      q('#bt-rd').textContent = 'Round ' + (round + 1) + '/' + R; var price = b.cases[round][1];
      for (i = 0; i < n; i++) (function (p) {
        var tr = q('#btr' + p), h = '', v = b.RR[round][p], win = 34, it = rnd(IT.length);
        for (var k = 0; k < 40; k++) { var vv = k === win ? v : loot(price), ii = k === win ? it : rnd(IT.length); h += '<div class="bt-t" style="--rc:' + rar(vv, price) + '"><i class="im im' + ii + '"></i><b>' + f2(vv) + '</b></div>'; }
        tr.style.transition = 'none'; tr.style.transform = 'translateY(0)'; tr.innerHTML = h; void tr.offsetWidth;
        tr.style.transition = 'transform ' + (3 + p * .35) + 's cubic-bezier(.1,.7,.1,1)'; tr.style.transform = 'translateY(-' + ((win - 1) * 96) + 'px)';
        setTimeout(function () { tot[p] += (!b.term || round === R - 1) ? v : 0; var e = q('#bt' + p); if (e) e.textContent = f2(tot[p]); beep(600 + p * 80, .12); }, (3 + p * .35) * 1000 + 100);
      })(i);
      setTimeout(function () { spin(round + 1); }, 3000 + n * 350 + 900);
    }
    function fin() {
      if (dead) return; var team = b.win;
      for (i = 0; i < n; i++) q('#bc' + i).classList.add(team.indexOf(i) > -1 ? 'win' : 'lose');
      q('#bt-ban').innerHTML = '<div class="bt-ban">' + (b.you ? 'You won ' + f2(b.share) + '!' : 'You lost this battle.') + '</div>';
      if (!b.replay && !b.done) { b.done = 1; b.pay && b.pay(); } else if (b.you && !b.replay) coins(30); if (b.replay && b.you) coins(24);
      beep(b.you ? 880 : 200, .5, .07);
    }
    setTimeout(function () { spin(0); }, 500);
  };
  RB.route();
})();
