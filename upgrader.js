/* Upgrader (rebuilt): pick a target item, wager gems. Win chance = 95 x (your gems / item price).
   Roll Under wins if roll < chance, Roll Over wins if roll > 100 - chance. Demo only. */
(function () {
  var RB = window.RB, V = RB.V, A = RB.A, q = RB.q, sec = RB.sec, bal = RB.bal, setBal = RB.setBal, fl = RB.fl, f2 = RB.f2, rf = RB.rf, rnd = RB.rnd, num = RB.num, toast = RB.toast, esc = RB.esc, pc = RB.pc, doc = document;
  var EDGE = function () { return RBCFG.get('upgraderEdge', 95); };
  var NAMES = ['Abcdefg1233', 'Eliassanus', 'TomSideBett', 'markus22', 'Qloudd', 'NightOwl', 'Zeke', 'LuckyLu', 'Wrex', 'Koala', 'Blorp', 'Nova'];
  var U = { t: -1, amt: '', mode: 'under', q: '', tab: 'recent', hist: [], min: '', max: '', sort: 'desc', busy: 0, roll: null, res: '', bn: 0 };
  function IT() { return RB.IT_(); }
  function rar(p) { return p < 1000 ? '#7a6c88' : p < 10000 ? '#a351f8' : p < 60000 ? '#9b6bff' : p < 200000 ? '#ff5fd0' : '#f0c236'; }
  function calc() { var p = U.t >= 0 ? IT()[U.t][1] : 0, a = num(U.amt), E = EDGE(), ch = p > 0 && a > 0 ? Math.min(E, a / p * E) : 0; return { p: p, a: a, ch: ch, mu: a > 0 && p > 0 ? p / a : 0 }; }
  function seed() { for (var i = 0; i < 7; i++) bot(true); }
  function bot(silent) {
    var its = IT(), t = rnd(its.length), p = its[t][1], a = Math.max(1, Math.round(p / (1.3 + Math.pow(rf(), 2) * 30))), ch = Math.min(EDGE(), a / p * EDGE()), r = fl(rf() * 100), w = r < ch;
    U.hist.unshift({ n: NAMES[rnd(NAMES.length)], a: a, mu: p / a, w: w, p: p, i: t }); U.hist = U.hist.slice(0, 40); if (!silent) { sideRender(); }
  }
  seed(); setInterval(function () { var s = sec('upgrader'); if (s && !s.hidden && q('#up-side')) bot(); }, 4500);

  function sideHTML() {
    var l = U.hist.filter(function (h) { return U.tab === 'recent' || h.mu >= 5; }).slice(0, 7);
    return l.length ? l.map(function (h) {
      return '<div class="up-ri' + (h.w ? ' w' : '') + '"><div class="u">' + RB.av(h.n, h.n.length, '') + '<b>' + esc(h.n) + '</b></div><div class="r"><div class="o"><i class="orb2"><i class="gm2"></i></i><span>' + f2(h.a).replace('.00', '') + '</span></div><div class="bo"><i>&#9889;</i><span>' + h.mu.toFixed(2) + 'x</span></div><div class="o ' + (h.w ? 'y' : 'z') + '"><i class="orb2">' + (h.w ? RB.itemArt(h.i) : '') + '</i><span>' + (h.w ? f2(h.p).replace('.00', '') : '0') + '</span></div></div></div>';
    }).join('') : '<div class="empty">Nothing here yet.</div>';
  }
  function sideRender() { var e = q('#up-list'); if (e) e.innerHTML = sideHTML(); }
  function itemsHTML() {
    var mn = num(U.min), mx = num(U.max) || 1e12, its = IT();
    var list = its.map(function (x, i) { return { x: x, i: i }; }).filter(function (o) { return o.x[0].toLowerCase().indexOf(U.q) > -1 && o.x[1] >= mn && o.x[1] <= mx; }).sort(function (a, b) { return U.sort === 'desc' ? b.x[1] - a.x[1] : a.x[1] - b.x[1]; });
    return list.map(function (o) { return '<div class="up-it' + (o.i === U.t ? ' on' : '') + '" style="--rc:' + rar(o.x[1]) + '" data-act="utarget" data-i="' + o.i + '" role="button" tabindex="0">' + RB.itemArt(o.i) + '<span class="nm">' + esc(o.x[0]) + '</span>' + pc(o.x[1]) + '</div>'; }).join('') || '<div class="empty" style="grid-column:1/-1">No items found.</div>';
  }
  function ringSVG() {
    var pts = function (r, rot) { var o = [], k; for (k = 0; k < 8; k++) { var a = (k * 45 + rot) * Math.PI / 180, rr = r * (k % 2 ? .93 : 1); o.push((60 + Math.cos(a) * rr).toFixed(1) + ',' + (60 + Math.sin(a) * rr).toFixed(1)); } return o.join(' '); };
    return '<svg class="rg g1" viewBox="0 0 120 120"><polygon points="' + pts(54, 22) + '" fill="none" stroke-width="1.6"/></svg><svg class="rg g2" viewBox="0 0 120 120"><polygon points="' + pts(52, 0) + '" fill="none" stroke-width="1.6"/></svg><svg class="rg g3" viewBox="0 0 120 120"><polygon points="' + pts(47, 10) + '" fill="none" stroke-width="1"/></svg>';
  }
  function center() {
    if (U.roll == null) return '<svg class="bolt" viewBox="0 0 24 24"><path d="M13 2L4 14h6l-1 8 9-12h-6z"/></svg>';
    return '<div class="rr"><small>Roll: <b id="up-rn">' + U.roll.toFixed(2) + '</b></small><i class="rt">&#10227;</i><em>' + esc(U.res) + '</em></div>';
  }
  function barHTML(c) {
    var lo = U.mode === 'under' ? 0 : 100 - c.ch, w = c.ch;
    return '<div class="up-bar"><i class="zone" style="left:' + lo + '%;width:' + w + '%"></i><i class="mk" id="up-mk"' + (U.roll != null ? ' style="left:' + U.roll + '%"' : '') + '></i></div>';
  }
  V.upgrader = function () {
    var s = sec('upgrader'), c = calc(), t = U.t >= 0 ? IT()[U.t] : null, busy = U.busy;
    s.innerHTML = '<div class="up2"><aside class="up-side" id="up-side"><div class="up-tabs"><button class="' + (U.tab === 'recent' ? 'on' : '') + '" data-act="utab" data-k="recent">Recent</button><button class="' + (U.tab === 'big' ? 'on' : '') + '" data-act="utab" data-k="big">Big Wins</button></div><div id="up-list">' + sideHTML() + '</div></aside>' +
      '<section class="up-main"><div class="up-top"><div class="up-orbw"><h3>Your Amount</h3><div class="up-orb" id="up-l"><i class="gem3"></i></div><div class="gold">' + (c.a > 0 ? 'Your Bet' : 'Gems Balance') + '</div><div id="up-lv">' + pc(c.a > 0 ? c.a : bal()) + '</div></div>' +
      '<div class="up-mid"><div class="up-ring' + (busy ? ' spin' : '') + (U.roll != null && !busy ? (U.win ? ' win' : ' lose') : '') + '" id="up-ring">' + ringSVG() + '<div class="rc" id="up-rc">' + center() + '</div></div><div class="up-stats"><span><b id="up-ch">' + c.ch.toFixed(2) + '%</b>Win Chance</span><span><b id="up-mu">' + c.mu.toFixed(2) + 'x</b>Multiplier</span></div></div>' +
      '<div class="up-orbw"><h3>Upgrade</h3><div class="up-orb t' + (t ? ' has' : '') + '" id="up-r" style="--rc:' + (t ? rar(t[1]) : '#a351f8') + '">' + (t ? RB.itemArt(U.t) : '<small>Select Items Below To Start</small>') + '</div><div class="gold" style="color:#fff">' + (t ? esc(t[0]) : '&nbsp;') + '</div>' + (t ? pc(t[1]) : '<div>&nbsp;</div>') + '</div></div>' +
      '<div class="up-ctl"><label class="up-in"><svg class="coin"><use href="#coin"/></svg><input id="u-amt" value="' + esc(U.amt) + '" placeholder="Enter your bet" inputmode="decimal" aria-label="Amount to upgrade"' + (busy ? ' disabled' : '') + '></label><div class="up-chips"><button data-act="uchip" data-k="half">1/2</button><button data-act="uchip" data-k="dbl">2x</button><button data-act="uchip" data-k="max">Max</button><button data-act="uchip" data-k="clr">Clear</button></div>' +
      '<div class="up-box"><div class="sg"><button class="' + (U.mode === 'under' ? 'on' : '') + '" data-act="umode" data-k="under" id="up-mu1">&#8595; Roll Under <small>' + c.ch.toFixed(2) + '</small></button><button class="' + (U.mode === 'over' ? 'on' : '') + '" data-act="umode" data-k="over" id="up-mo1">&#8593; Roll Over <small>' + (100 - c.ch).toFixed(2) + '</small></button></div>' + barHTML(c) + '<button class="upb" id="up-go" data-act="upgrade"' + (busy ? ' disabled' : '') + '>&#10227; Upgrade!</button></div>' +
      '<div class="up-q">' + [1.5, 2, 5, 10, 25].map(function (m) { return '<button data-act="uq" data-m="' + m + '">' + m + 'x</button>'; }).join('') + '</div></div>' +
      '<div class="up-tool"><label class="se"><span style="opacity:.7">&#128269;</span><input id="u-q" placeholder="Search Items" aria-label="Search items" value="' + esc(U.q) + '"></label><span class="sp"></span><label class="se"><svg class="coin"><use href="#coin"/></svg><input id="u-min" placeholder="Min." value="' + esc(U.min) + '" aria-label="Min price"></label><label class="se"><svg class="coin"><use href="#coin"/></svg><input id="u-max" placeholder="Max." value="' + esc(U.max) + '" aria-label="Max price"></label><label class="se" style="color:#f38713"><select id="u-sort"><option value="desc"' + (U.sort === 'desc' ? ' selected' : '') + '>Price \u2193</option><option value="asc"' + (U.sort === 'asc' ? ' selected' : '') + '>Price \u2191</option></select></label></div><div class="up-items" id="up-items">' + itemsHTML() + '</div></section></div>';
  };
  function refresh() {
    var c = calc(); if (!q('#up-ch')) return; q('#up-ch').textContent = c.ch.toFixed(2) + '%'; q('#up-mu').textContent = c.mu.toFixed(2) + 'x';
    q('#up-mu1').innerHTML = '&#8595; Roll Under <small>' + c.ch.toFixed(2) + '</small>'; q('#up-mo1').innerHTML = '&#8593; Roll Over <small>' + (100 - c.ch).toFixed(2) + '</small>';
    var z = q('.up-bar .zone'); if (z) { z.style.left = (U.mode === 'under' ? 0 : 100 - c.ch) + '%'; z.style.width = c.ch + '%'; } var lv = q('#up-lv'); if (lv) lv.innerHTML = pc(c.a > 0 ? c.a : bal());
  }
  doc.addEventListener('input', function (e) {
    var id = e.target.id; if (id === 'u-amt') { U.amt = e.target.value; refresh(); }
    if (id === 'u-q' || id === 'u-min' || id === 'u-max') { U[id === 'u-q' ? 'q' : id === 'u-min' ? 'min' : 'max'] = id === 'u-q' ? e.target.value.toLowerCase() : e.target.value; q('#up-items').innerHTML = itemsHTML(); }
  });
  doc.addEventListener('change', function (e) { if (e.target.id === 'u-sort') { U.sort = e.target.value; q('#up-items').innerHTML = itemsHTML(); } });
  A.utab = function (a) { U.tab = a.dataset.k; V.upgrader(); };
  A.umode = function (a) { if (U.busy) return; U.mode = a.dataset.k; U.roll = null; V.upgrader(); };
  A.utarget = function (a) { if (U.busy) return; U.t = +a.dataset.i; U.roll = null; U.res = ''; V.upgrader(); RB.beep(700, .06, .03); var m = q('.up-top'); if (m) m.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
  A.uq = function (a) { if (U.busy) return; if (U.t < 0) return toast('Pick an item first.'); U.amt = String(fl(IT()[U.t][1] / +a.dataset.m)); U.roll = null; V.upgrader(); };
  A.uchip = function (a) { if (U.busy) return; var v = num(U.amt), k = a.dataset.k; v = k === 'half' ? v / 2 : k === 'dbl' ? v * 2 : k === 'max' ? Math.min(bal(), U.t >= 0 ? IT()[U.t][1] - 1 : bal()) : 0; U.amt = v > 0 ? String(Math.max(0, fl(v))) : ''; U.roll = null; V.upgrader(); };
  A.upgrade = function () {
    if (U.busy) return; if (U.t < 0) return toast('Select an item below first.');
    var c = calc(); if (c.a <= 0) return toast('Enter an amount to upgrade.'); if (c.a > bal()) return toast('Not enough balance.'); if (c.a >= c.p) return toast('Your amount must be below the item price.'); if (c.ch < .01) return toast('Win chance is too low.');
    setBal(bal() - c.a); U.busy = 1; U.roll = null; U.res = ''; U.win = 0; V.upgrader(); var ring = q('#up-ring'), rc = q('#up-rc'), r = fl(rf() * 100), w, k = 0, tk, rg = (window.RBAuth && RBAuth.rigFor ? RBAuth.rigFor('upgrader') : null); if (rg) { var lo = U.mode === 'under' ? 0 : 100 - c.ch, wl = c.ch; r = rg === 'win' ? fl(lo + rf() * wl * .98) : fl(U.mode === 'under' ? c.ch + rf() * (100 - c.ch) : rf() * (100 - c.ch)); } w = U.mode === 'under' ? r < c.ch : r > 100 - c.ch;
    ring.classList.add('spin'); q('#up-l').classList.add('pulse'); q('#up-go').disabled = true;
    tk = setInterval(function () { k++; RB.beep(420 + k * 22, .05, .025); var mk = q('#up-mk'); if (mk) mk.style.left = (rf() * 100) + '%'; var e = q('#up-rc'); if (e && k % 2 === 0) e.innerHTML = '<div class="rr"><small>Roll: <b>' + (rf() * 100).toFixed(2) + '</b></small></div>'; }, 110);
    setTimeout(function () {
      clearInterval(tk); U.busy = 0; U.roll = r; U.win = w; U.res = w ? 'Win!' : 'Loss'; var p = c.p;
      if (w) setBal(bal() + p); U.hist.unshift({ n: 'You', a: c.a, mu: c.mu, w: w, p: p, i: U.t }); U.hist = U.hist.slice(0, 40); if (window.RBAuth && RBAuth.record) RBAuth.record('Upgrader', c.a, w ? c.mu : 0, w ? p - c.a : -c.a);
      V.upgrader(); var rg = q('#up-ring'), mk = q('#up-mk'); if (mk) { mk.style.transition = 'none'; mk.style.left = r + '%'; } var ro = q('#up-r');
      if (w) { rg.classList.add('win'); if (ro) ro.classList.add('winpop'); RB.beep(880, .25, .06); setTimeout(function () { RB.beep(1175, .35, .05); }, 150); RB.confetti(q('.up-top')); toast('You won ' + f2(p) + '!'); } else { rg.classList.add('lose'); if (ro) ro.classList.add('losepop'); RB.beep(180, .4, .07); }
    }, 2300);
  };
  RB.route();
})();
