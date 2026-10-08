(function () {
  var HK = 'rollbet_mines_hist_v1';
  var $ = function (i) { return document.getElementById(i); };
  function bal() { return window.RBAuth ? RBAuth.bal() : 0; }
  function setBal(n) { if (window.RBAuth) RBAuth.setBal(n); }
  function EDGE_() { return window.RBCFG ? RBCFG.get('minesEdge', 0.9) : 0.9; }
  var S = { hist: [] }, G = null, muted = false, tab = 'all', ac;
  try { var _h = JSON.parse(localStorage.getItem(HK)); if (Array.isArray(_h)) S.hist = _h; } catch (e) {}
  function save() { try { localStorage.setItem(HK, JSON.stringify(S.hist)); } catch (e) {} }
  function f2(n) { return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function hf(n) { var p = f2(n).split('.'); return p[0] + '.<small>' + p[1] + '</small>'; }
  function fl(n) { return Math.floor(n * 100 + 1e-9) / 100; }
  function rnd(n) { var a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; }
  function beep(f, d, type, v) {
    if (muted) return;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      var o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(v || .05, ac.currentTime); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + d);
      o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + d); } catch (e) {}
  }
  function whoosh() { for (var i = 0; i < 6; i++) setTimeout(function (k) { beep(300 + k * 110, .05, 'triangle', .025); }.bind(null, i), i * 38); }
  function chime(k) { beep(560 + k * 38, .12, 'triangle', .06); setTimeout(function () { beep(840 + k * 50, .16, 'sine', .05); }, 70); }
  function boom() {
    if (muted) return;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); var n = Math.floor(ac.sampleRate * .45), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0), i;
      for (i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2);
      var src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = buf; f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = .5; src.connect(f); f.connect(g); g.connect(ac.destination); src.start(); } catch (e) {}
    beep(80, .4, 'sine', .22);
  }
  function cells() { return +$('m-grid').value * +$('m-grid').value; }
  function raw(k, T, M) { var m = EDGE_(); for (var i = 0; i < k; i++) m *= (T - i) / (T - M - i); return m; }
  function mx(m) { return (+m.toFixed(2)) + 'x'; }
  function bet() { return fl(parseFloat($('m-bet').value.replace(/,/g, '')) || 0); }
  function err(t) { $('m-err').textContent = t || ''; }
  function fillMines() {
    var T = cells(), sel = $('m-mines'), cur = Math.min(+sel.value || 1, T - 1), h = '';
    for (var i = 1; i < T; i++) h += '<option' + (i === cur ? ' selected' : '') + '>' + i + '</option>';
    sel.innerHTML = h;
  }
  function board() {
    var n = +$('m-grid').value, el = $('m-cells'); el.style.setProperty('--n', n); el.innerHTML = '';
    for (var i = 0; i < n * n; i++) {
      var c = document.createElement('button'); c.type = 'button'; c.className = 'cell'; c.dataset.i = i; c.setAttribute('aria-label', 'Tile ' + (i + 1));
      c.style.setProperty('--d', (i % n) + Math.floor(i / n)); c.innerHTML = '<span class="orb"></span><i class="logo"></i><i class="skull"></i>'; el.appendChild(c);
    }
  }
  function lock(on) { ['m-bet', 'm-grid', 'm-mines'].forEach(function (i) { $(i).disabled = on; }); document.querySelectorAll('[data-a]').forEach(function (b) { b.disabled = on; }); }
  function ui() {
    if (window.RBAuth) RBAuth.refresh();
    var playing = G && !G.over, T = playing ? G.T : cells(), M = playing ? G.M : +$('m-mines').value, k = playing ? G.open.length : 0, b = playing ? G.bet : bet();
    var cash = k ? fl(b * raw(k, T, M)) : 0, nx = k < T - M ? fl(b * raw(k + 1, T, M)) : 0;
    $('m-cash').innerHTML = '<span>' + f2(cash) + '</span><em>' + (k ? mx(raw(k, T, M)) : '0x') + '</em>';
    $('m-next').innerHTML = '<span>' + f2(nx) + '</span><em>' + (k < T - M ? mx(raw(k + 1, T, M)) : '-') + '</em>';
    $('m-go').textContent = playing ? 'Cash Out' : (G ? 'Mine Again' : 'Place Bet');
    $('m-go').disabled = playing && (!k || G.busy);
    $('m-random').disabled = !playing;
    $('m-cells').classList.toggle('live', !!playing);
    var lv = $('m-live'); if (lv) { if (playing && k) { var mm = mx(raw(k, T, M)), nm = '<b>' + mm + '</b><small>' + f2(cash) + '</small>'; if (lv.dataset.v !== mm) { lv.dataset.v = mm; lv.innerHTML = nm; lv.hidden = false; lv.classList.remove('pop'); void lv.offsetWidth; lv.classList.add('pop'); } } else { lv.hidden = true; lv.dataset.v = ''; } }
  }
  function burst(c, cls) {
    var n = cls === 'red' ? 14 : 12, i;
    for (i = 0; i < n; i++) {
      var s = document.createElement('i'), a = i / n * 6.283 + Math.random() * .6, d = 38 + Math.random() * 40;
      s.className = 'spk ' + (cls || '') + (i % 4 === 0 && cls !== 'red' ? ' gm' : ''); s.style.setProperty('--dx', Math.cos(a) * d + 'px'); s.style.setProperty('--dy', Math.sin(a) * d - 8 + 'px'); c.appendChild(s);
    }
    setTimeout(function () { Array.prototype.forEach.call(c.querySelectorAll('.spk'), function (e) { e.remove(); }); }, 900);
  }
  function mpop(c, txt) { var e = document.createElement('b'); e.className = 'mpop'; e.textContent = txt; c.appendChild(e); setTimeout(function () { e.remove(); }, 950); }
  function shake() {
    var b = document.querySelector('.m-board'); b.classList.remove('shake', 'flash'); void b.offsetWidth; b.classList.add('shake', 'flash');
    setTimeout(function () { b.classList.remove('shake', 'flash'); }, 700);
  }
  function start() {
    var b = bet(); err('');
    if (b <= 0) return err('Enter a bet amount.');
    if (b > bal()) return err('Not enough balance.');
    setBal(bal() - b);
    var T = cells(), M = +$('m-mines').value, a = [], i;
    for (i = 0; i < T; i++) a.push(i);
    for (i = T - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; }
    G = { bet: b, T: T, M: M, mines: a.slice(0, M), open: [], over: false, rig: (window.RBAuth && RBAuth.rigFor ? RBAuth.rigFor('mines') : null) };
    board(); $('m-res').hidden = true; lock(true); ui();
  }
  var SPIN = 520;
  function pick(i) {
    if (!G || G.over || G.busy || G.open.indexOf(i) > -1) return;
    var c = $('m-cells').children[i]; if (c.classList.contains('spin')) return;
    if (G.rig === 'win' && G.mines.indexOf(i) > -1) { var fr = [], tt; for (tt = 0; tt < G.T; tt++) if (G.open.indexOf(tt) < 0 && G.mines.indexOf(tt) < 0 && tt !== i) fr.push(tt); if (fr.length) G.mines[G.mines.indexOf(i)] = fr[rnd(fr.length)]; }
    else if (G.rig === 'lose' && G.mines.indexOf(i) < 0) G.mines[rnd(G.mines.length)] = i;
    c.classList.add('spin'); whoosh();
    if (G.mines.indexOf(i) > -1) {
      G.busy = true; var g = G;
      setTimeout(function () { c.classList.remove('spin'); c.classList.add('mine', 'hit'); burst(c, 'red'); shake(); boom(); if (G === g) end(false); }, SPIN + 40);
      return;
    }
    G.open.push(i); var k = G.open.length, T = G.T, M = G.M, m = raw(k, T, M), clear = k === T - M;
    ui();
    setTimeout(function () { c.classList.remove('spin'); c.classList.add('safe'); burst(c); mpop(c, mx(m)); chime(k); }, SPIN);
    if (clear) end(true, true);
  }
  function end(win, clear) {
    G.over = true; var k = G.open.length, m = win ? raw(k, G.T, G.M) : 0, pay = win ? fl(G.bet * m) : 0;
    if (win) setBal(bal() + pay);
    var g = G, kk = 0, cs = $('m-cells').children, delay;
    Array.prototype.forEach.call(cs, function (c, i) {
      if (c.classList.contains('safe') || c.classList.contains('hit') || c.classList.contains('spin')) return;
      setTimeout(function () { c.classList.add(g.mines.indexOf(i) > -1 ? 'mine' : 'dim'); }, SPIN + 60 + (kk++) * 45);
    });
    delay = Math.min(1300, SPIN + 300 + kk * 45);
    S.hist.unshift({ t: Date.now(), bet: G.bet, m: fl(m), p: fl(pay - G.bet) });
    S.hist = S.hist.slice(0, 60); save();
    if (window.RBAuth) RBAuth.record('Mines', G.bet, fl(m), fl(pay - G.bet));
    var gem = '<svg class="gem" aria-hidden="true"><use href="#gem"/></svg>';
    var r = $('m-res');
    r.className = 'res' + (win ? '' : ' lose');
    $('r-t').textContent = win ? (clear ? 'You Cleared The Mines' : 'You Cashed Out') : 'You Hit A Mine';
    $('r-p').innerHTML = win ? 'You Successfully Mined <b>' + k + '</b> Tiles And You Won ' + gem + '<b>' + f2(pay) + '</b>' : 'You Lost ' + gem + '<b>' + f2(G.bet) + '</b>';
    setTimeout(function () { if (G === g) r.hidden = false; }, delay);
    if (win) { beep(880, .2, 'triangle', .06); setTimeout(function () { beep(1175, .3, 'triangle', .05); }, 120); }
    lock(false); ui(); bets();
  }
  function bets() {
    var l = S.hist.filter(function (h) { return tab === 'big' ? h.bet >= 100 : tab === 'lucky' ? h.m >= 5 : true; });
    var g = '<svg class="gem" aria-hidden="true"><use href="#gem"/></svg>';
    $('m-rows').innerHTML = l.length ? l.slice(0, 15).map(function (h) {
      var d = new Date(h.t);
      return '<div class="r"><span class="g"><i class="mi"></i>Mines</span><span class="u"><i class="av-s"></i>' + (window.RBAuth && RBAuth.current() ? RBAuth.esc(RBAuth.current().name) : 'Crazno') + '</span><span>' + (d.getMonth() + 1) + '/' + d.getDate() + '/' + d.getFullYear() + ', ' + d.toLocaleTimeString('en-US') +
        '</span><span class="gm">' + g + hf(h.bet) + '</span><span class="' + (h.m >= 2 ? 'win' : '') + '">' + h.m.toFixed(2) + 'x</span><span class="gm ' + (h.p >= 0 ? 'up' : 'dn') + '">' + g + (h.p >= 0 ? '+' : '-') + hf(Math.abs(h.p)) + '</span></div>';
    }).join('') : '<div class="empty">No bets here yet. Play a round and it shows up.</div>';
  }
  $('m-cells').addEventListener('click', function (e) { var c = e.target.closest('.cell'); if (c) pick(+c.dataset.i); });
  $('m-go').addEventListener('click', function () { if (G && G.busy) return; if (G && !G.over) end(true, false); else start(); });
  $('r-again').addEventListener('click', start);
  $('m-random').addEventListener('click', function () {
    if (!G || G.busy) return; var f = []; for (var i = 0; i < G.T; i++) if (G.open.indexOf(i) < 0 && !$('m-cells').children[i].classList.contains('spin')) f.push(i);
    if (f.length) pick(f[rnd(f.length)]);
  });
  document.querySelectorAll('[data-a]').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = bet(), a = b.dataset.a;
      v = a === 'min' ? 0.1 : a === 'half' ? v / 2 : a === 'dbl' ? v * 2 : bal();
      $('m-bet').value = Math.max(0, Math.min(fl(v), bal())).toFixed(2); err(''); ui();
    });
  });
  $('m-bet').addEventListener('input', function () { err(''); ui(); });
  $('m-grid').addEventListener('change', function () { fillMines(); G = null; board(); $('m-res').hidden = true; ui(); });
  $('m-mines').addEventListener('change', ui);
  $('m-mute').addEventListener('click', function () { muted = !muted; this.setAttribute('aria-pressed', muted); this.textContent = muted ? 'Unmute' : 'Mute'; });
  $('m-fair').addEventListener('click', function () { $('fair-dlg').showModal(); });
  [['sp-on', 0], ['sp-off', 1]].forEach(function (p) {
    $(p[0]).addEventListener('click', function () {
      document.body.classList.toggle('sp-off', !!p[1]); $('sp-on').classList.toggle('on', !p[1]); $('sp-off').classList.toggle('on', !!p[1]);
    });
  });
  document.querySelectorAll('.tabs button').forEach(function (b) {
    b.addEventListener('click', function () {
      tab = b.dataset.t; document.querySelectorAll('.tabs button').forEach(function (x) { x.classList.toggle('on', x === b); }); bets();
    });
  });
  window.addEventListener('hashchange', ui);
  fillMines(); board(); ui(); bets();
})();
