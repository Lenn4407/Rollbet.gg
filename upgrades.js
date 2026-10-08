/* Upgrades: case drop tables + "potential drops", reels, battle room, Nyan crash, coins, background music. */
(function () {
  var RB = window.RB, q = RB.q, rf = RB.rf, rnd = RB.rnd, fl = RB.fl, f2 = RB.f2, pc = RB.pc, esc = RB.esc, doc = document;
  var ac;
  function AC() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) {} return ac; }
  function beep(f, d, v) { try { var c = AC(), o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.value = v || .04; o.connect(g); g.connect(c.destination); o.start(); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + d); o.stop(c.currentTime + d); } catch (e) {} }
  RB.beep = beep;

  /* ================= MORE CASES (cheap -> very expensive) ================= */
  var EXTRA = [['Pocket Change', 500], ['Starter Crate', 1200], ['Lucky Penny', 2500], ['Rookie Box', 4900], ['Pixel Pack', 7500], ['Neon Nights', 11000], ['Royal Vault', 52000], ['Dragon Hoard', 68000], ['Mythic Relics', 85000], ['Diamond Dynasty', 120000], ['Galaxy Elite', 175000], ['Emperor\u2019s Fortune', 250000],
    ['Penny Pouch', 250], ['Bronze Bucket', 800], ['Mini Mystery', 1500], ['Tiny Treasure', 3000], ['Lucky Clover', 6000], ['Cyber Crate', 15000], ['Arctic Cache', 22000], ['Volcano Vault', 33000], ['Platinum Prestige', 95000], ['Oblivion Box', 140000], ['Celestial Chest', 200000], ['Titan\u2019s Trove', 320000], ['Black Market', 450000], ['Infinity Vault', 700000], ['God Tier Crate', 1000000],
    ['Dust Bin', 50], ['Spare Change', 100], ['Sock Drawer', 150], ['Penny Jar', 350], ['Rusty Chest', 650], ['Garage Sale', 900], ['Lunch Money', 1800], ['Pocket Lint', 2200], ['Bargain Bin', 3500], ['Loose Coins', 4200], ['Thrift Haul', 5500], ['Coin Toss', 6800], ['Mystery Sack', 8500], ['Gift Wrap', 9500], ['Daily Drop', 12500],
    ['Gilded Vault', 150000], ['Obsidian Cache', 185000], ['Solar Flare', 225000], ['Midas Touch', 275000], ['Whale Watch', 350000], ['Dragon Emperor', 400000], ['Crown Jewels', 525000], ['Quantum Crate', 650000], ['Black Hole', 800000], ['Zeus Armory', 950000], ['Pharaoh Tomb', 1250000], ['Atlantis', 1600000], ['Kraken\u2019s Hoard', 2000000], ['Infinity War Chest', 3000000], ['Mythic Mega Box', 5000000]];
  var XITEMS = [['Rusty Spoon', 150], ['Wooden Buckler', 320], ['Plain Cap', 480], ['Tin Crown', 700], ['Pixel Sword', 950], ['Lucky Socks', 1200], ['Neon Visor', 1650], ['Coder Hoodie', 2100], ['Bubble Wand', 2800], ['Retro Boombox', 3500], ['Jade Mask', 4300], ['Frost Katana', 5200], ['Solar Halo', 6400], ['Candy Cane Axe', 7800], ['Ghost Lantern', 9300], ['Ninja Hood', 11500], ['Magma Gauntlets', 13800], ['Starlight Wings', 16500], ['Cyber Katana', 19800], ['Royal Scepter', 24000], ['Void Walker', 28500], ['Phoenix Feather', 32000], ['Dragon Helm', 46000], ['Gilded Fedora', 52000], ['Storm Hammer', 60000], ['Shadow Cloak', 69000], ['Crystal Dominus', 78000], ['Plasma Rifle', 89000], ['Tesla Wings', 99000], ['Obsidian Crown', 115000], ['Celestial Blade', 135000], ['Golden Antlers', 155000], ['Eternal Flame', 180000], ['Warlord Armor', 210000], ['Galaxy Fedora', 245000], ['Mythic Aegis', 285000], ['Titan Gauntlet', 330000], ['Lunar Scythe', 380000], ['Emperor Halo', 430000], ['Infinity Gauntlet', 500000]];
  var og = RBCFG.get;
  RBCFG.get = function (p, fb) {
    var v = og.call(RBCFG, p, fb);
    if (p === 'items' && Array.isArray(v) && v.length < 30) return v.concat(XITEMS.map(function (e, i) { return [e[0], e[1], 'im' + (14 + i)]; }));
    if (p === 'cases' && Array.isArray(v)) return v.slice(0, 10).concat(EXTRA.map(function (e, i) { return [e[0], e[1], 'ch' + (10 + i)]; }));
    return v;
  };
  var st = doc.createElement('style'), css = '', pr = doc.createElement('i'); doc.body.appendChild(pr);
  for (var i = 10; i < 10 + EXTRA.length; i++) { pr.className = 'cimg ch' + (i % 10); var bg = getComputedStyle(pr).backgroundImage; css += '.ch' + i + '{background-image:' + bg + ';filter:hue-rotate(' + (i * 47 % 360) + 'deg) saturate(' + (.9 + (i % 5) * .15) + ') brightness(' + (.92 + (i % 3) * .07) + ')}'; }
  for (i = 0; i < XITEMS.length; i++) { pr.className = 'im im' + (i % 14); var bg2 = getComputedStyle(pr).backgroundImage; css += '.im' + (14 + i) + '{background-image:' + bg2 + ';filter:hue-rotate(' + ((i + 1) * 37 % 360) + 'deg) saturate(' + (1 + (i % 4) * .1) + ')}'; }
  pr.remove(); st.textContent = css; doc.head.appendChild(st);

  /* ================= DROP TABLES (shown odds == real odds) ================= */
  var ODDS = [0.5, 1.5, 18, 20, 60], MUL = [22, 7, 1.6, .95, .42], RC = ['#f0c236', '#ff5fd0', '#9b6bff', '#a351f8', '#7a6c88'], DT = {};
  function srnd(s) { return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function drops(ci) {
    var c = RB.CS_()[ci]; if (!c) return []; var key = ci + '|' + c[1]; if (DT[key]) return DT[key];
    var r = srnd(ci * 7919 + 13), pool = RB.IT_().map(function (_, k) { return k; }), out = [];
    for (var k = 0; k < 5; k++) { var it = pool.splice(Math.floor(r() * pool.length), 1)[0]; out.push({ i: it, p: ODDS[k], k: k, v: Math.max(1, Math.round(c[1] * MUL[k] * (.97 + r() * .06))) }); }
    return (DT[key] = out);
  }
  function pull(ci, force) { var d = drops(ci), u = rf() * 100, a = 0, k; if (force === 'win') { u = rf() * 3 + (rf() < .15 ? 0 : 1); return d[rf() < .1 ? 0 : rf() < .3 ? 1 : 2]; } if (force === 'lose') return d[4]; for (k = 0; k < 5; k++) { a += d[k].p; if (u < a) break; } return d[Math.min(k, 4)]; }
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
    var tr = q('#cs-track'), d = pull(k, (window.RBAuth && RBAuth.rigFor ? RBAuth.rigFor('cases') : null)), tiles = tr.children, off = Math.round((rf() - .5) * 80);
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
    x.save(); x.fillStyle = '#ccbcdc'; SP.forEach(function (s, n) { x.globalAlpha = .2 + .35 * Math.abs(Math.sin(t * 1.3 + n)); var px = s[0] * w, py = s[1] * h; x.fillRect(px - 1, py - 5, 2, 10); x.fillRect(px - 5, py - 1, 10, 2); }); x.restore();
    x.save(); x.font = '600 12px system-ui,sans-serif'; x.textAlign = 'right';
    for (k = 1; k <= 4; k++) { var yy = h - pad - (k / 4) * (h - 2 * pad); x.fillStyle = 'rgba(150,110,255,.55)'; x.fillRect(w - 78, yy, 26, 2); x.fillStyle = '#ae91c6'; x.fillText((1 + (Mm - 1) * k / 4).toFixed(1) + 'x', w - 14, yy + 4); }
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
    x.save(); x.fillStyle = 'rgba(25,7,41,.9)'; x.fillRect(0, h - 24, w, 24); x.font = '600 11px system-ui,sans-serif'; x.fillStyle = '#9d80b6'; x.textAlign = 'center';
    for (k = 0; k <= 11; k++) x.fillText(k ? (Tm * k / 11).toFixed(1) + 's' : '0s', 34 + k / 11 * (w - 200), h - 8);
    x.textAlign = 'right'; x.fillText('Network Status', w - 28, h - 8); x.fillStyle = '#ec8222'; x.beginPath(); x.arc(w - 14, h - 12, 4, 0, 6.283); x.fill(); x.restore();
    var prev = pts[Math.max(0, n - 6)], ang = idle ? 0 : Math.max(-25, Math.min(25, Math.atan2(tip[1] - prev[1], tip[0] - prev[0]) * 57.3 * .6));
    if (C.ph === 'wait') { cat.className = 'cr-cat idle'; lastRound = 0; cat.style.transform = 'none'; cat.style.left = tip[0] - 28 + 'px'; cat.style.top = tip[1] - 36 + 'px'; return; }
    if (crashed) { if (!lastRound) { lastRound = 1; cat.className = 'cr-cat boom'; board.classList.add('shk'); setTimeout(function () { board.classList.remove('shk'); }, 500); beep(110, .5, .08); } }
    else { cat.className = 'cr-cat'; cat.style.transform = 'rotate(' + ang + 'deg)'; cat.style.left = tip[0] - 28 + 'px'; cat.style.top = tip[1] - 36 + 'px'; }
  };

  RB.tierColors = RC; RB.confetti = function (host) { var w = doc.createElement('div'); w.className = 'br-cf'; var cl = ['#ff3df2', '#ec8222', '#ffe14d', '#a351f8', '#ff5a4a', '#b46bff'], h = ''; for (var i = 0; i < 90; i++) h += '<i style="left:' + rf() * 100 + '%;background:' + cl[i % 6] + ';animation-delay:' + rf() * .8 + 's;animation-duration:' + (1.8 + rf() * 1.6) + 's;--sx:' + ((rf() - .5) * 120) + 'px"></i>'; w.innerHTML = h; (host || doc.body).appendChild(w); setTimeout(function () { w.remove(); }, 4200); };
  RB.route();
})();
