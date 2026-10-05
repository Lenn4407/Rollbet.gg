/* Upgrades: case drop tables + "potential drops", reels, battle room, Nyan crash, coins, background music. */
(function () {
  var RB = window.RB, q = RB.q, rf = RB.rf, rnd = RB.rnd, fl = RB.fl, f2 = RB.f2, pc = RB.pc, esc = RB.esc, doc = document;
  var ac;
  function AC() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) {} return ac; }
  function beep(f, d, v) { try { var c = AC(), o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.value = v || .04; o.connect(g); g.connect(c.destination); o.start(); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + d); o.stop(c.currentTime + d); } catch (e) {} }
  RB.beep = beep;

  /* ================= MORE CASES (cheap -> very expensive) ================= */
  var EXTRA = [['Pocket Change', 500], ['Starter Crate', 1200], ['Lucky Penny', 2500], ['Rookie Box', 4900], ['Pixel Pack', 7500], ['Neon Nights', 11000], ['Royal Vault', 52000], ['Dragon Hoard', 68000], ['Mythic Relics', 85000], ['Diamond Dynasty', 120000], ['Galaxy Elite', 175000], ['Emperor\u2019s Fortune', 250000],
    ['Penny Pouch', 250], ['Bronze Bucket', 800], ['Mini Mystery', 1500], ['Tiny Treasure', 3000], ['Lucky Clover', 6000], ['Cyber Crate', 15000], ['Arctic Cache', 22000], ['Volcano Vault', 33000], ['Platinum Prestige', 95000], ['Oblivion Box', 140000], ['Celestial Chest', 200000], ['Titan\u2019s Trove', 320000], ['Black Market', 450000], ['Infinity Vault', 700000], ['God Tier Crate', 1000000]];
  var og = RBCFG.get;
  RBCFG.get = function (p, fb) {
    var v = og.call(RBCFG, p, fb);
    if (p === 'cases' && Array.isArray(v)) return v.slice(0, 10).concat(EXTRA.map(function (e, i) { return [e[0], e[1], 'ch' + (10 + i)]; }));
    return v;
  };
  var st = doc.createElement('style'), css = '', pr = doc.createElement('i'); doc.body.appendChild(pr);
  for (var i = 10; i < 10 + EXTRA.length; i++) { pr.className = 'cimg ch' + (i % 10); var bg = getComputedStyle(pr).backgroundImage; css += '.ch' + i + '{background-image:' + bg + ';filter:hue-rotate(' + ((i - 9) * 47 % 360) + 'deg) saturate(' + (1 + (i % 4) * .12) + ') brightness(' + (.92 + (i % 3) * .08) + ')}'; }
  pr.remove(); st.textContent = css; doc.head.appendChild(st);

  /* ================= DROP TABLES (shown odds == real odds) ================= */
  var ODDS = [0.5, 1.5, 18, 20, 60], MUL = [22, 7, 1.6, .95, .42], RC = ['#f0c236', '#ff5fd0', '#9b6bff', '#4aa3ff', '#6b7a89'], DT = {};
  function srnd(s) { return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function drops(ci) {
    var c = RB.CS_()[ci]; if (!c) return []; var key = ci + '|' + c[1]; if (DT[key]) return DT[key];
    var r = srnd(ci * 7919 + 13), pool = RB.IT_().map(function (_, k) { return k; }), out = [];
    for (var k = 0; k < 5; k++) { var it = pool.splice(Math.floor(r() * pool.length), 1)[0]; out.push({ i: it, p: ODDS[k], k: k, v: Math.max(1, Math.round(c[1] * MUL[k] * (.97 + r() * .06))) }); }
    return (DT[key] = out);
  }
  function pull(ci) { var d = drops(ci), u = rf() * 100, a = 0, k; for (k = 0; k < 5; k++) { a += d[k].p; if (u < a) break; } return d[Math.min(k, 4)]; }
  window.RBPull = pull; RB.drops = drops;
  function dname(i) { return RB.IT_()[i][0]; }
  function tile(d) { return '<div class="ct" style="--rc:' + RC[d.k] + '">' + RB.itemArt(d.i) + '<span>' + esc(dname(d.i).slice(0, 20)) + '</span>' + pc(d.v) + '</div>'; }
  function dropCard(d) { return '<div class="dcard" style="--rc:' + RC[d.k] + '"><em>' + d.p + '%</em>' + RB.itemArt(d.i) + '<span>' + esc(dname(d.i).slice(0, 26)) + '</span>' + pc(d.v) + '</div>'; }
  function showDrops(ci, host) {
    var c = RB.CS_()[ci]; if (!c) return; var el = doc.createElement('div'); el.className = 'pd';
    el.innerHTML = '<div class="pd-in"><div class="pd-h">' + RB.chest(ci) + '<div class="pd-t"><b>' + esc(c[0]) + '</b><span class="pd-pill">' + pc(c[1]) + '</span></div><strong>POTENTIAL DROPS</strong><button class="pd-x" type="button" data-pd="x" aria-label="Close">&times;</button></div><div class="pd-g">' + drops(ci).map(dropCard).join('') + '</div></div>';
    (host || doc.body).appendChild(el); el.addEventListener('click', function (e) { if (e.target === el || e.target.closest('[data-pd]')) el.remove(); });
  }
  RB.showDrops = showDrops;
  RB.A.drops = function (a, e) { if (e) { e.preventDefault(); e.stopPropagation(); } showDrops(+a.dataset.i); };

  /* ================= COINS ================= */
  function coins(n) {
    n = Math.min(46, Math.max(6, n | 0));
    for (var i = 0; i < n; i++) {
      var c = doc.createElement('i'); c.className = 'fxc';
      c.style.setProperty('--dx', (rf() - .5) * 560 + 'px'); c.style.setProperty('--up', -(120 + rf() * 220) + 'px'); c.style.setProperty('--fall', (200 + rf() * 260) + 'px'); c.style.setProperty('--d', (1.1 + rf() * .8) + 's'); c.style.animationDelay = rf() * .25 + 's';
      doc.body.appendChild(c); setTimeout(function (e) { e.remove(); }.bind(null, c), 2400);
    }
    for (i = 0; i < Math.min(8, n / 4 + 2); i++) setTimeout(function (k) { beep(900 + k * 90, .09, .03); }.bind(null, i), i * 70);
  }
  RB.coins = coins;
  if (window.RBAuth && RBAuth.setBal) { var osb = RBAuth.setBal; RBAuth.setBal = function (n) { var b = RBAuth.bal(); osb.call(RBAuth, n); var d = n - b; if (d > 0 && b > 0) coins(8 + Math.log10(d + 1) * 6); }; }

  /* ================= BACKGROUND MUSIC (original synth loop; drop your own file at audio/bgm.mp3 to use it instead) ================= */
  var MU = (function () {
    var ctx, master, timer, step = 0, nxt = 0, on = 0, el = null, muted = false, BPM = 118, S = 60 / BPM / 4;
    try { muted = localStorage.getItem('rb_mute') === '1'; } catch (e) {}
    var BASS = [0, null, 0, 12, null, 0, 10, null, 7, null, 7, 12, null, 5, null, 3], ARP = [0, 7, 12, 7, 15, 12, 7, 3], ROOT = [0, 5, 3, 7];
    function tone(f, t, d, type, v, lp) { var o = ctx.createOscillator(), g = ctx.createGain(), fi = ctx.createBiquadFilter(); o.type = type; o.frequency.setValueAtTime(f, t); fi.type = 'lowpass'; fi.frequency.setValueAtTime(lp, t); fi.frequency.exponentialRampToValueAtTime(Math.max(150, lp * .3), t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(fi); fi.connect(g); g.connect(master); o.start(t); o.stop(t + d + .03); }
    function kick(t) { var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + .14); g.gain.setValueAtTime(.9, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(g); g.connect(master); o.start(t); o.stop(t + .25); }
    function noise(t, d, f0, v, type) { var n = Math.floor(ctx.sampleRate * d), b = ctx.createBuffer(1, n, ctx.sampleRate), a = b.getChannelData(0), k; for (k = 0; k < n; k++) a[k] = Math.random() * 2 - 1; var s = ctx.createBufferSource(), fi = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; fi.type = type; fi.frequency.value = f0; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(fi); fi.connect(g); g.connect(master); s.start(t); }
    function one(s, t) {
      var bar = Math.floor(s / 16) % 4, k = s % 16, base = 92.5 * Math.pow(2, ROOT[bar] / 12);
      if (k % 4 === 0) kick(t); if (k === 4 || k === 12) noise(t, .12, 1500, .35, 'bandpass'); if (k % 4 === 2) noise(t, .05, 7000, .22, 'highpass'); else if (k % 2 === 1) noise(t, .03, 8000, .07, 'highpass');
      if (BASS[k] != null) tone(base * Math.pow(2, BASS[k] / 12), t, S * 1.7, 'sawtooth', .2, 900);
      if (k % 2 === 0) tone(base * 4 * Math.pow(2, ARP[(k / 2 + bar) % 8] / 12), t, S * 1.9, 'square', .035, 2400);
    }
    function sched() { while (nxt < ctx.currentTime + .15) { one(step, nxt); step++; nxt += S; } }
    function synth() { if (ctx) return; ctx = AC(); if (!ctx) return; master = ctx.createGain(); master.gain.value = muted ? 0 : .3; master.connect(ctx.destination); nxt = ctx.currentTime + .05; timer = setInterval(sched, 25); }
    function start() {
      if (on) return; on = 1; btn(1);
      try { el = new Audio('audio/crash.mp3'); el.loop = true; el.volume = .35; el.muted = muted; el.addEventListener('error', function () { el = null; synth(); }); var p = el.play(); if (p && p.catch) p.catch(function () { el = null; synth(); }); } catch (e) { el = null; synth(); }
    }
    function stop() { if (!on) return; on = 0; btn(0); if (el) { el.pause(); el = null; } if (timer) { clearInterval(timer); timer = null; } if (ctx && master) { master.disconnect(); ctx = null; master = null; step = 0; } }
    function toggle() { muted = !muted; try { localStorage.setItem('rb_mute', muted ? '1' : '0'); } catch (e) {} if (master) master.gain.value = muted ? 0 : .3; if (el) el.muted = muted; btn(on); var m = q('#cr-mute'); if (m) m.textContent = muted ? 'Unmute' : 'Mute'; return muted; }
    function btn(show) { var b = q('#bgm-btn'); if (!b) { doc.body.insertAdjacentHTML('beforeend', '<button id="bgm-btn" type="button" aria-label="Toggle music"></button>'); b = q('#bgm-btn'); b.addEventListener('click', toggle); } b.hidden = !show; b.className = muted ? 'off' : ''; b.innerHTML = muted ? '&#128263;' : '&#127925;'; }
    function resume() { if (!on) return; try { if (el && el.paused) { var p = el.play(); if (p && p.catch) p.catch(function () {}); } if (ctx && ctx.state === 'suspended') ctx.resume(); } catch (e) {} }
    return { resume: resume, start: start, stop: stop, toggle: toggle, muted: function () { return muted; } };
  })();
  window.RBMusic = MU;
  function curView() { return location.hash.slice(1).split('/')[0]; }
  /* music plays on Crash only */
  function kick() { try { var c = AC(); if (c && c.state === 'suspended') c.resume(); } catch (e) {} MU.start(); MU.resume(); }
  doc.addEventListener('click', function (e) { if (curView() === 'crash' && !e.target.closest('#bgm-btn,[data-act="crmute"]')) kick(); }, true);
  window.addEventListener('hashchange', function () { if (curView() === 'crash') setTimeout(function () { MU.start(); }, 50); else MU.stop(); });
  if (curView() === 'crash') setTimeout(function () { MU.start(); }, 300);
  RB.A.crmute = function () { MU.toggle(); };
  RB.A.crtab = function (a) { if (a.dataset.k === 'a') RB.toast('Automatic mode is not available in this demo.'); };
  RB.A.crfair = function () { RB.toast('Results use your browser\u2019s secure random generator.'); };

  /* ================= CASES: list, reel, reveal ================= */
  var CH = [], busy = 0, TILE = 130, WIN = 58;
  RB.V.cases = function (sub) {
    var s = RB.sec('cases'), CS = RB.CS_(), k, c;
    if (sub == null || !CS[+sub]) {
      var idx = CS.map(function (_, i) { return i; }).sort(function (a, b) { return CS[a][1] - CS[b][1]; });
      function grp(t, f) { var l = idx.filter(f); return l.length ? '<div class="lbl3">' + t + '</div><div class="cl">' + l.map(function (k) { var c = CS[k]; return '<a class="cc" href="#cases/' + k + '"><span class="cc-i" role="button" tabindex="0" data-act="drops" data-i="' + k + '" title="Items inside">i</span><b>' + esc(c[0]) + '</b>' + pc(c[1]) + RB.chest(k) + '<span class="ad">Open</span></a>'; }).join('') + '</div>' : ''; }
      s.innerHTML = '<div class="gt"><span class="t">' + RB.ic('crd') + 'Unbox</span>' + pc(RB.bal(), 'xl') + '</div>' + grp('Budget cases', function (k) { return CS[k][1] < 10000; }) + grp('Standard cases', function (k) { return CS[k][1] >= 10000 && CS[k][1] < 50000; }) + grp('High roller cases', function (k) { return CS[k][1] >= 50000; });
      return;
    }
    k = +sub; c = CS[k]; var t = '', i;
    for (i = 0; i < 70; i++) t += tile(pull(k));
    s.innerHTML = '<div class="gt"><a class="bk" href="#cases" aria-label="Back">&larr;</a><span class="t">' + esc(c[0]) + '</span><span class="sp"></span>' + pc(RB.bal()) + '<button class="dk" type="button" data-act="drops" data-i="' + k + '">Items inside</button><button class="go2" id="cs-open" data-act="csopen" data-i="' + k + '">Open Case ' + f2(c[1]) + '</button></div><div class="cs-strip"><div class="cs-track" id="cs-track">' + t + '</div><i class="cs-mark"></i></div><div class="lbl3">Items inside</div><div class="pd-g inl">' + drops(k).map(dropCard).join('') + '</div><div class="lbl3">Your last openings</div><div id="cs-hist" class="dgrid" style="grid-template-columns:repeat(auto-fill,minmax(140px,1fr))"></div>';
    hist();
  };
  function hist() { var h = q('#cs-hist'); if (h) h.innerHTML = CH.length ? CH.slice(0, 8).map(function (d) { return tile(d); }).join('') : '<div class="empty" style="grid-column:1/-1">Nothing opened yet.</div>'; }
  RB.A.csopen = function (a) {
    if (busy) return; var k = +a.dataset.i, c = RB.CS_()[k];
    if (c[1] > RB.bal()) return RB.toast('Not enough balance.');
    RB.setBal(RB.bal() - c[1]); busy = 1; q('#cs-open').disabled = true;
    var tr = q('#cs-track'), d = pull(k), tiles = tr.children, off = Math.round((rf() - .5) * 80);
    tr.style.transition = 'none'; tr.style.transform = 'translateX(0)'; void tr.offsetWidth;
    tiles[WIN].outerHTML = tile(d);
    tr.style.transition = 'transform 6s cubic-bezier(.08,.6,.05,1)'; tr.style.transform = 'translateX(-' + (WIN * TILE + off) + 'px)';
    var tk = setInterval(function () { beep(500 + rnd(120), .03, .02); }, 110); setTimeout(function () { clearInterval(tk); }, 5200);
    setTimeout(function () {
      var col = RC[d.k]; if (tr.children[WIN]) tr.children[WIN].classList.add('w'); CH.unshift(d); RB.setBal(RB.bal() + d.v); busy = 0;
      var o = doc.createElement('div'); o.className = 'rv'; o.style.setProperty('--rc', col);
      o.innerHTML = '<div>' + RB.itemArt(d.i) + '<b>' + esc(dname(d.i)) + '</b>' + pc(d.v, 'xl') + '<br><button class="go2" type="button">Collect</button></div>';
      doc.body.appendChild(o); beep(d.v >= c[1] ? 880 : 300, .4, .06); if (d.v >= c[1]) coins(20 + d.v / c[1] * 4);
      o.addEventListener('click', function () { o.remove(); }); var b = q('#cs-open'); if (b) b.disabled = false; hist();
    }, 6300);
  };

  /* ================= CRASH: Nyan cat + stepped rainbow ================= */
  var NY = [[0, 13, 7, 4, '#000'], [1, 14, 5, 2, '#999'], [4, 3, 22, 19, '#000'], [3, 4, 24, 17, '#000'], [5, 4, 20, 17, '#fc9'], [4, 5, 22, 15, '#fc9'], [7, 6, 16, 13, '#f9f'], [6, 7, 18, 11, '#f9f'],
    [8, 8, 2, 2, '#f39'], [13, 7, 2, 2, '#f39'], [18, 9, 2, 2, '#f39'], [10, 13, 2, 2, '#f39'], [15, 12, 2, 2, '#f39'], [20, 14, 2, 2, '#f39'], [8, 16, 2, 2, '#f39'], [13, 16, 2, 2, '#f39'],
    [7, 20, 5, 4, '#000'], [8, 20, 3, 3, '#999'], [16, 20, 5, 4, '#000'], [17, 20, 3, 3, '#999'], [23, 20, 5, 4, '#000'], [24, 20, 3, 3, '#999'], [30, 19, 5, 4, '#000'], [31, 19, 3, 3, '#999'],
    [21, 8, 14, 13, '#000'], [20, 10, 16, 10, '#000'], [22, 9, 12, 11, '#999'], [21, 11, 14, 8, '#999'], [21, 4, 5, 5, '#000'], [22, 5, 3, 3, '#999'], [31, 4, 5, 5, '#000'], [32, 5, 3, 3, '#999'],
    [24, 12, 3, 3, '#000'], [24, 12, 1, 1, '#fff'], [30, 12, 3, 3, '#000'], [30, 12, 1, 1, '#fff'], [22, 16, 3, 3, '#f99'], [32, 16, 3, 3, '#f99'], [26, 16, 1, 1, '#000'], [27, 17, 3, 1, '#000'], [30, 16, 1, 1, '#000']];
  var CAT = '<svg viewBox="0 0 36 24">' + NY.map(function (r) { return '<rect x="' + r[0] + '" y="' + r[1] + '" width="' + r[2] + '" height="' + r[3] + '" fill="' + r[4] + '"/>'; }).join('') + '</svg>';
  var RBW = ['#fd0000', '#fe9800', '#ffff00', '#33ff00', '#0099ff', '#6633ff'], SP = [[.08, .18], [.2, .62], [.36, .3], [.47, .78], [.6, .22], [.72, .5], [.83, .15], [.9, .68], [.3, .88], [.55, .44]], lastRound = 0, RATE = RBCFG.get('crashRate', .12);
  window.RBCrashFx = function (x, pts, C, w, h, crashed) {
    var board = q('.cr-board'); if (!board) return; var t = Date.now() / 1000, pad = 36, k, j;
    var cat = q('#cr-cat'); if (!cat) { cat = doc.createElement('div'); cat.id = 'cr-cat'; cat.className = 'cr-cat idle'; cat.innerHTML = CAT; board.appendChild(cat); }
    var idle = !pts, el = C.ph === 'run' ? (Date.now() - C.start) / 1000 : C.ph === 'crash' ? Math.log(C.cp) / RATE : 0, Tm = Math.max(6, el * 1.12), Mm = Math.max(2, C.m * 1.15);
    x.save(); x.fillStyle = '#bcd'; SP.forEach(function (s, n) { x.globalAlpha = .2 + .35 * Math.abs(Math.sin(t * 1.3 + n)); var px = s[0] * w, py = s[1] * h; x.fillRect(px - 1, py - 5, 2, 10); x.fillRect(px - 5, py - 1, 10, 2); }); x.restore();
    x.save(); x.font = '600 12px system-ui,sans-serif'; x.textAlign = 'right';
    for (k = 1; k <= 4; k++) { var yy = h - pad - (k / 4) * (h - 2 * pad); x.fillStyle = 'rgba(150,110,255,.55)'; x.fillRect(w - 78, yy, 26, 2); x.fillStyle = '#8fa3c8'; x.fillText((1 + (Mm - 1) * k / 4).toFixed(1) + 'x', w - 14, yy + 4); }
    x.restore();
    if (idle) { pts = []; for (k = 0; k <= 60; k++) pts.push([pad + k / 60 * 130, h - 90]); }
    var n = pts.length - 1, tip = pts[n], x0 = pts[0][0], colw = 12, cnt = Math.ceil((tip[0] + 22) / colw) + 1;
    x.save(); x.globalAlpha = crashed ? .45 : 1;
    for (k = 0; k < cnt; k++) {
      var px = k * colw, f = Math.max(0, Math.min(1, (px - x0) / Math.max(1, tip[0] - x0))), y0 = pts[Math.floor(f * n)][1], yq = Math.round(y0 / 6) * 6, wob = (((k >> 1) + Math.floor(t * 7)) % 2) ? 4 : -2;
      for (j = 0; j < 6; j++) { x.fillStyle = RBW[j]; x.fillRect(px, yq + (j - 3) * 7 + wob, colw + 1, 7); }
    }
    x.globalAlpha = 1; x.fillStyle = '#fff';
    for (k = 0; k < 9; k++) { var s2 = 3 + ((k + Math.floor(t * 6)) % 3) * 2, p = pts[Math.floor(((k * 7 + Math.floor(t * 3)) % 10) / 10 * n)]; x.fillRect(p[0] - 20 - k * 6, p[1] + ((k % 3) - 1) * 30, s2, s2); }
    x.restore();
    x.save(); x.fillStyle = 'rgba(6,20,42,.9)'; x.fillRect(0, h - 24, w, 24); x.font = '600 11px system-ui,sans-serif'; x.fillStyle = '#7e93b8'; x.textAlign = 'center';
    for (k = 0; k <= 11; k++) x.fillText(k ? (Tm * k / 11).toFixed(1) + 's' : '0s', 34 + k / 11 * (w - 200), h - 8);
    x.textAlign = 'right'; x.fillText('Network Status', w - 28, h - 8); x.fillStyle = '#2be39a'; x.beginPath(); x.arc(w - 14, h - 12, 4, 0, 6.283); x.fill(); x.restore();
    var prev = pts[Math.max(0, n - 6)], ang = idle ? 0 : Math.max(-25, Math.min(25, Math.atan2(tip[1] - prev[1], tip[0] - prev[0]) * 57.3 * .6));
    if (C.ph === 'wait') { cat.className = 'cr-cat idle'; lastRound = 0; cat.style.transform = 'none'; cat.style.left = tip[0] - 28 + 'px'; cat.style.top = tip[1] - 36 + 'px'; return; }
    if (crashed) { if (!lastRound) { lastRound = 1; cat.className = 'cr-cat boom'; board.classList.add('shk'); setTimeout(function () { board.classList.remove('shk'); }, 500); beep(110, .5, .08); } }
    else { cat.className = 'cr-cat'; cat.style.transform = 'rotate(' + ang + 'deg)'; cat.style.left = tip[0] - 28 + 'px'; cat.style.top = tip[1] - 36 + 'px'; }
  };

  /* ================= CASE BATTLES: room, reels, results ================= */
  var BOTN = ['Bombaclat', 'Meek Mill', '9/Eleven', 'NightOwl', 'Zeke', 'LuckyLu', 'Wrex', 'Koala', 'Blorp', 'Doge'];
  function kfmt(n) { return n >= 1000 ? (n / 1000).toFixed(3) + 'k' : String(Math.round(n)); }
  function count(el, a, b, ms) { var t0 = Date.now(); (function tick() { var f = Math.min(1, (Date.now() - t0) / ms); if (el) el.textContent = kfmt(a + (b - a) * f); if (f < 1 && el && el.isConnected) requestAnimationFrame(tick); })(); }
  function confetti(host) { var w = doc.createElement('div'); w.className = 'br-cf'; var cl = ['#ff3df2', '#2be39a', '#ffe14d', '#4aa3ff', '#ff5a4a', '#b46bff'], h = ''; for (var i = 0; i < 90; i++) h += '<i style="left:' + rf() * 100 + '%;background:' + cl[i % 6] + ';animation-delay:' + rf() * .8 + 's;animation-duration:' + (1.8 + rf() * 1.6) + 's;--sx:' + ((rf() - .5) * 120) + 'px"></i>'; w.innerHTML = h; host.appendChild(w); setTimeout(function () { w.remove(); }, 4200); }
  window.RBBattleSpin = function (b) {
    var IT = RB.IT_(), n = b.n, R = b.RR.length, dead = 0, i, joined = [1], names = ['You'], tot = [], pool = BOTN.slice().sort(function () { return rf() - .5; });
    var old = q('#bt-dlg'); if (old) old.remove(); doc.body.insertAdjacentHTML('beforeend', '<dialog id="bt-dlg" class="br"></dialog>'); var d = q('#bt-dlg');
    var cost = b.cases.reduce(function (a, c) { return a + c[1]; }, 0) * n, cols = '', dots = '', cs = '';
    for (i = 0; i < n; i++) { tot.push(0); cols += '<div class="br-c" id="bc' + i + '"><div class="br-ph" id="bp' + i + '"></div><div class="br-body" id="bb' + i + '"></div></div>'; }
    for (i = 0; i < R; i++) { dots += '<i id="bd' + i + '"></i>'; cs += '<button type="button" class="br-cs" id="bs' + i + '" data-bt="drops" data-i="' + (b.ci ? b.ci[i] : 0) + '">' + (b.ci ? RB.chest(b.ci[i]) : '<i class="cimg ph"></i>') + '</button>'; }
    d.innerHTML = '<div class="br-top"><button class="br-back" id="bt-x" type="button">&lsaquo; Back to lobby</button><div class="br-mid"><b id="bt-ttl"></b><span class="br-dots">' + dots + '</span></div><div class="br-tl"><button type="button" data-bt="link">&#128279;</button><button type="button" data-bt="fair">Fairness</button></div></div><div class="br-info"><span class="br-mode">' + esc(b.mode || '') + '</span><div class="br-cases">' + cs + '</div><span class="br-tv">Total Value ' + pc(cost) + '</span></div><div class="br-cols" style="--n:' + n + '">' + cols + '</div>';
    d.showModal(); var ttl = q('#bt-ttl');
    function paintHead(p) { var e = q('#bp' + p), nm = names[p]; e.innerHTML = joined[p] ? RB.av(nm, p) + '<b>' + esc(nm) + '</b><span class="br-tot" id="bt' + p + '">' + kfmt(tot[p]) + '</span>' : '<i class="br-spin"></i><b>...</b><span class="br-tot">0</span>'; }
    function setTitle(t) { ttl.textContent = t; }
    function nj() { return joined.filter(Boolean).length; }
    for (i = 0; i < n; i++) { paintHead(i); q('#bb' + i).innerHTML = i ? '<button type="button" class="br-call" data-bt="call" data-i="' + i + '">Call Bot</button>' : '<div class="br-rdy"><i>&#10003;</i><span>Player Ready</span></div>'; }
    setTitle('Waiting For Players (1/' + n + ')');
    function callBot(p) { if (dead || joined[p]) return; joined[p] = 1; names[p] = pool[p % pool.length]; paintHead(p); q('#bb' + p).innerHTML = '<div class="br-rdy"><i>&#10003;</i><span>Bot Ready</span></div>'; setTitle('Waiting For Players (' + nj() + '/' + n + ')'); beep(520 + p * 70, .08); if (nj() === n) setTimeout(countdown, 500); }
    function countdown() { var c = 3; (function tick() { if (dead) return; if (c === 0) { spin(0); return; } setTitle('Starting in ' + c + '...'); beep(400 + (3 - c) * 120, .12); c--; setTimeout(tick, 650); })(); }
    d.addEventListener('click', function (e) {
      var t = e.target.closest('[data-bt]'); if (!t) return; var k = t.dataset.bt;
      if (k === 'call') callBot(+t.dataset.i); else if (k === 'drops') showDrops(+t.dataset.i, d); else if (k === 'fair') RB.toast('Results use your browser\u2019s secure random generator.'); else if (k === 'link') RB.toast('Demo battle \u2014 nothing to share.'); else if (k === 'rec') { d.close(); RB.recreate(b.ci, b.mode); }
    });
    d.addEventListener('close', function () { dead = 1; if (!b.replay && !b.done) { b.done = 1; b.pay && b.pay(); } d.remove(); });
    q('#bt-x').onclick = function () { d.close(); };
    for (i = 1; i < n; i++) setTimeout(function (p) { callBot(p); }.bind(null, i), 500 + i * 520);
    function spin(round) {
      if (dead) return; if (round >= R) return fin();
      setTitle('Battle (' + (round + 1) + '/' + R + ')'); var price = b.cases[round][1], ci = b.ci ? b.ci[round] : null, p;
      for (var s = 0; s < R; s++) { var bs = q('#bs' + s); if (bs) bs.classList.toggle('on', s === round); }
      for (p = 0; p < n; p++) (function (p) {
        var body = q('#bb' + p), v = b.RR[round][p], win = 34, it = b.RI ? b.RI[round][p] : rnd(IT.length), good = v / price >= 3, h = '', k;
        for (k = 0; k < 40; k++) { var fd = ci != null ? pull(ci) : { i: rnd(IT.length), v: price, k: 4 }, vv = k === win ? v : fd.v, ii = k === win ? it : fd.i, kk = k === win ? Math.max(0, 4 - Math.round(Math.min(4, Math.log(v / price * 2.4 + .1) / Math.log(2.6)))) : fd.k; h += '<div class="br-t" style="--rc:' + RC[kk] + '">' + RB.itemArt(ii) + '<b>' + f2(vv) + '</b></div>'; }
        body.innerHTML = '<div class="br-reel"><div class="br-tr" id="btr' + p + '">' + h + '</div></div>';
        var tr = q('#btr' + p), dur = 3 + p * .35; void tr.offsetWidth;
        tr.style.transition = 'transform ' + dur + 's cubic-bezier(.1,.7,.1,1)'; tr.style.transform = 'translateY(-' + ((win - 1) * 96) + 'px)';
        setTimeout(function () {
          if (dead) return; var from = tot[p]; tot[p] += (!b.term || round === R - 1) ? v : 0; count(q('#bt' + p), from, tot[p], 600); beep(600 + p * 80, .12);
          var rl = body.querySelector('.br-reel'); if (rl) { rl.classList.add('hit'); if (good) { rl.insertAdjacentHTML('beforeend', '<i class="br-logo"></i>'); beep(988, .3, .06); setTimeout(function () { beep(1318, .3, .05); }, 140); setTimeout(function () { var l = rl.querySelector('.br-logo'); if (l) l.remove(); }, 2300); } }
        }, dur * 1000 + 100);
      })(p);
      setTimeout(function () { var bd = q('#bd' + round); if (bd) bd.classList.add('ok'); spin(round + 1); }, 3000 + n * 350 + 1500);
    }
    function fin() {
      if (dead) return; setTitle('Battle Finished (' + R + '/' + R + ')');
      for (var p = 0; p < n; p++) { var w = b.win.indexOf(p) > -1, bd = q('#bb' + p); bd.innerHTML = w ? '<div class="br-res w"><small>WINNER</small><span>' + pc(b.share) + '</span></div>' : '<div class="br-res l">LOST BATTLE</div>'; if (p === 0 && !b.replay) bd.insertAdjacentHTML('beforeend', '<button type="button" class="br-rec" data-bt="rec">Recreate Battle</button>'); if (p === 0 && b.replay) bd.insertAdjacentHTML('beforeend', '<button type="button" class="br-rec" data-bt="rec">Recreate Battle</button>'); q('#bc' + p).classList.add(w ? 'win' : 'lose'); }
      confetti(d); if (!b.replay && !b.done) { b.done = 1; b.pay && b.pay(); } else if (b.you) coins(24);
      beep(b.you ? 880 : 200, .5, .07); if (b.you) setTimeout(function () { beep(1175, .4, .06); }, 180);
    }
  };
  RB.route();
})();
