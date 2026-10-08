/* Wallet (DEMO): Deposit / Withdraw / Redeem. No real payments: addresses are placeholders and "Simulate deposit" credits demo gems. */
(function () {
  var RB = window.RB, V = RB.V, A = RB.A, q = RB.q, sec = RB.sec, esc = RB.esc, toast = RB.toast, doc = document, GEMUSD = .0022;
  var W = { tab: 'deposit', sub: 'crypto', m: null, gems: '1000', promo: '', addr: '', used: {}, sel: {}, busy: 0 };
  function svg(inner, bg) { return '<svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="26" fill="' + bg + '"/>' + inner + '</svg>'; }
  var T = function (s, c, sz) { return '<text x="28" y="' + (sz ? 37 : 38) + '" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="' + (sz || 28) + '" fill="' + (c || '#fff') + '">' + s + '</text>'; };
  var IC = {
    fiat: '<svg viewBox="0 0 56 56"><rect x="6" y="14" width="44" height="30" rx="4" fill="#4aa3ff" transform="rotate(-8 28 28)"/><rect x="6" y="19" width="44" height="7" fill="#1b4f9c" transform="rotate(-8 28 28)"/><rect x="9" y="12" width="40" height="26" rx="4" fill="#ffd24a" transform="rotate(6 28 28)"/><rect x="9" y="19" width="40" height="6" fill="#d9941e" transform="rotate(6 28 28)"/></svg>',
    ltc: svg(T('\u0141'), '#345d9d'), eth: svg('<polygon points="28,10 40,29 28,35 16,29" fill="#fff"/><polygon points="28,38 40,31 28,46 16,31" fill="#c9d4ff"/>', '#627eea'),
    sol: svg('<rect x="14" y="16" width="28" height="5" rx="2" fill="#9945ff" transform="skewX(-20) translate(8 0)"/><rect x="14" y="26" width="28" height="5" rx="2" fill="#5ec7d4" transform="skewX(-20) translate(8 0)"/><rect x="14" y="36" width="28" height="5" rx="2" fill="#19fb9b" transform="skewX(-20) translate(8 0)"/>', '#14151b'),
    btc: svg(T('\u20bf'), '#f7931a'), usdt: svg(T('\u20ae'), '#26a17b'), usdc: svg('<circle cx="28" cy="28" r="17" fill="none" stroke="#fff" stroke-width="3"/>' + T('$', '#fff', 22), '#2775ca'),
    kin: svg('<ellipse cx="28" cy="34" rx="12" ry="14" fill="#111"/><ellipse cx="28" cy="37" rx="7" ry="10" fill="#fff"/><polygon points="25,28 31,28 28,32" fill="#ff9d2e"/><circle cx="24" cy="25" r="1.6" fill="#fff"/><circle cx="32" cy="25" r="1.6" fill="#fff"/><polygon points="20,14 24,19 28,12 32,19 36,14 35,22 21,22" fill="#ffd24a"/>', '#233145'),
    g2a: '<svg viewBox="0 0 56 56"><text x="28" y="35" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="19" fill="#ff7a1a">G2A</text></svg>',
    rbx: '<svg viewBox="0 0 56 56"><polygon points="8,34 22,26 36,34 22,42" fill="#3fbf5a"/><polygon points="8,34 22,42 22,50 8,42" fill="#2a8c3f"/><polygon points="22,42 36,34 36,42 22,50" fill="#237a36"/><polygon points="22,20 36,12 50,20 36,28" fill="#5be07a"/><polygon points="22,20 36,28 36,36 22,28" fill="#37a352"/></svg>',
    lim: '<svg viewBox="0 0 56 56"><path d="M10 18c8 2 12 8 14 14-6-1-11-3-14-8zM46 18c-8 2-12 8-14 14 6-1 11-3 14-8z" fill="#e8e8f0"/><path d="M18 34c0-8 6-12 10-12s10 4 10 12c0 4-2 6-4 6H22c-2 0-4-2-4-6z" fill="#2b2230"/><circle cx="28" cy="31" r="4" fill="#ffb030"/></svg>',
    skin: '<svg viewBox="0 0 120 56"><path d="M10 44l56-30 16 6-4 8-52 22z" fill="#2fe28a"/><path d="M62 14l30 6 18-6-4 10-18 6-26-6z" fill="#243b32"/><path d="M14 46l8-4 4 6-8 4z" fill="#111"/></svg>'
  };
  var DEP = [['fiat', 'Fiat Methods', 'green', 1, 'USD', 1], ['ltc', 'Litecoin', 'blue', 1, 'LTC', 95.7], ['eth', 'Ethereum', 'blue', 0, 'ETH', 3200], ['sol', 'Solana', 'purple', 0, 'SOL', 150], ['btc', 'Bitcoin', 'orange', 0, 'BTC', 62000], ['usdt', 'Usdt Erc20', 'green', 0, 'USDT', 1], ['usdc', 'Usdc Erc20', 'blue', 0, 'USDC', 1], ['kin', 'Kinguin', 'gold', 0, 'EUR', .92], ['g2a', 'G2A', 'off', 0, 'USD', 1]];
  var WD = [['ltc', 'Litecoin', 'blue', 1, 'LTC', 95.7], ['eth', 'Ethereum', 'blue', 0, 'ETH', 3200], ['sol', 'Solana', 'purple', 0, 'SOL', 150], ['usdt', 'Usdt Erc20', 'green', 0, 'USDT', 1], ['usdc', 'Usdc Erc20', 'blue', 0, 'USDC', 1], ['btc', 'Bitcoin', 'orange', 0, 'BTC', 62000]];
  var LIM = [['Dominus Aureus', 52000], ['Blackvalk', 31000], ['Sparkle Time Fedora', 18500], ['Valkyrie Helm', 9800], ['Super Super Happy Face', 4200], ['Red Tango', 1500]], SKN = [['AK-47 | Redline', 9100], ['AWP | Asiimov', 14200], ['Karambit | Fade', 410000], ['M4A4 | Howl', 260000], ['Glock-18 | Fade', 21500], ['USP-S | Kill Confirmed', 8700]];
  function pcn(n) { return RB.pc(n); }
  function tile(m, act, dep) { return '<button type="button" class="wl-t ' + m[2] + '" data-act="' + act + '" data-k="' + m[0] + '"' + (m[2] === 'off' ? ' disabled' : '') + '>' + (m[3] ? '<em class="hot">HOT</em>' : '') + '<span class="ic"><i class="ring"></i>' + IC[m[0]] + '</span><span class="tx"><small>' + (dep ? 'Deposit With' : 'Withdraw With') + '</small><b>' + m[1] + '</b></span></button>'; }
  function rnda(n) { var s = '', c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', i; for (i = 0; i < n; i++) s += c[RB.rnd(c.length)]; return s; }
  function conv(g) { var m = W.m, usd = g * GEMUSD; return { g: g, usd: usd, c: usd / m[5] }; }
  function cf(n, m) { return m[4] === 'USD' || m[4] === 'EUR' || m[1] === 'Fiat Methods' ? n.toFixed(2) : n < 1 ? n.toFixed(8) : n.toFixed(4); }
  function head() {
    var pr = W.tab === 'deposit' ? '<div class="wl-pr"><i class="qm">?</i><span>Code <b>Roll</b> For <em>10%</em> Bonus</span><button type="button" class="' + (W.promo ? 'ok' : '') + '" data-act="wpromo">' + (W.promo ? 'Applied' : 'Apply') + '</button></div>' : '';
    return '<div class="wl-hd">' + [['deposit', 'Deposit'], ['withdraw', 'Withdraw'], ['redeem', 'Redeem']].map(function (t) { return '<button type="button" class="wl-tab ' + (W.tab === t[0] ? 'on' : '') + '" data-act="wtab" data-k="' + t[0] + '"><i class="g-' + t[0] + '"></i>' + t[1] + '</button>'; }).join('') + '<span class="wl-sep"></span>' + pr + '<button type="button" class="wl-x" data-act="wclose" aria-label="Close">&times;</button></div>';
  }
  function sub(list) { return '<div class="wl-sub">' + list.map(function (s) { return '<button type="button" class="' + (W.sub === s[0] && !W.m ? 'on' : '') + '" data-act="wsub" data-k="' + s[0] + '">' + s[1] + '</button>'; }).join('') + '</div>'; }
  function crypto() {
    var m = W.m, g = parseFloat(W.gems) || 0, c = conv(g), dep = W.tab === 'deposit';
    return '<div class="wl-sub d"><button type="button" class="bk" data-act="wback">&larr;</button><button type="button" class="on"><span class="mi">' + IC[m[0]] + '</span>' + (dep ? 'Deposit ' : 'Withdraw ') + m[1] + '</button></div><div class="wl-body">' +
      '<div class="wl-lbl">Conversion</div><div class="wl-cv"><label><i class="wgm"></i><input id="w-g" value="' + esc(W.gems) + '" inputmode="decimal"></label><span class="sw2">&#8646;</span><label><b>$</b><input id="w-u" value="' + c.usd.toFixed(2) + '" inputmode="decimal"></label><span class="sw2">&#8646;</span><label><span class="mi">' + IC[m[0]] + '</span><input id="w-c" value="' + cf(c.c, m) + '" inputmode="decimal"></label></div>' +
      (dep ? '<div class="wl-lbl">Your Wallet Address <em>(demo placeholder)</em></div><div class="wl-ad"><span id="w-addr">' + W.addr + '</span><button type="button" data-act="wcopy">Copy</button></div><div class="wl-note"><i class="in">!</i><p><b>Demo mode.</b> No real payment is made and this is not a real wallet address. Use the button below to credit demo gems and see the flow.</p></div><div class="wl-row"><canvas id="w-qr" width="120" height="120"></canvas><div class="wl-go"><p>Final amount credited: <b id="w-final">' + RB.f2(g * (W.promo ? 1.1 : 1)) + '</b> gems' + (W.promo ? ' <em>(+10% bonus)</em>' : '') + '</p><div class="wl-bar"><i id="w-pb"></i></div><small id="w-ps">Waiting for deposit \u2014 0/2 confirmations</small><button type="button" class="wl-btn" id="w-sim" data-act="wsim">Simulate deposit</button></div></div>'
        : '<div class="wl-lbl">Destination address</div><div class="wl-ad"><input id="w-to" placeholder="Paste a ' + m[1] + ' address" style="flex:1;background:none;border:0;color:#fff;font:inherit;outline:0"></div><div class="wl-note"><i class="in">!</i><p><b>Demo mode.</b> Nothing is sent anywhere. Withdrawing just removes demo gems from your balance. Minimum 1,000 gems.</p></div><button type="button" class="wl-btn" data-act="wwd">Withdraw</button>') + '</div>';
  }
  function items(list, key) {
    var tot = 0; list.forEach(function (it, i) { if (W.sel[key + i]) tot += it[1]; });
    return '<div class="wl-sub d"><button type="button" class="bk" data-act="wback">&larr;</button><button type="button" class="on"><span class="mi">' + IC[key === 'L' ? 'lim' : 'skin'] + '</span>Deposit ' + (key === 'L' ? 'Limiteds' : 'Steam Skins') + '</button></div><div class="wl-body"><div class="wl-lbl">Select items from your demo inventory</div><div class="wl-it">' + list.map(function (it, i) { return '<button type="button" class="' + (W.sel[key + i] ? 'on' : '') + '" data-act="wsel" data-k="' + key + i + '"><b>' + it[0] + '</b>' + pcn(it[1]) + '</button>'; }).join('') + '</div><div class="wl-go"><p>Selected value: ' + pcn(tot) + '</p><button type="button" class="wl-btn" data-act="wsell" data-k="' + key + '"' + (tot ? '' : ' disabled') + '>Deposit selected</button></div></div>';
  }
  function robux() { return '<div class="wl-sub d"><button type="button" class="bk" data-act="wback">&larr;</button><button type="button" class="on"><span class="mi">' + IC.rbx + '</span>Deposit Robux</button></div><div class="wl-body"><div class="wl-lbl">Robux amount (demo: 1 R$ = 4 gems)</div><div class="wl-cv"><label><span class="mi">' + IC.rbx + '</span><input id="w-rb" value="1000" inputmode="numeric"></label><span class="sw2">&rarr;</span><label><i class="wgm"></i><input id="w-rg" value="4,000" readonly></label></div><button type="button" class="wl-btn" data-act="wrbx">Deposit Robux</button></div>'; }
  function draw() {
    var s = sec('wallet'), b = '';
    if (W.tab === 'redeem') b = '<div class="wl-body"><div class="wl-lbl">Redeem a code</div><div class="wl-cv one"><label><i class="wgm"></i><input id="w-code" placeholder="Enter code" autocomplete="off"></label></div><button type="button" class="wl-btn" data-act="wredeem">Redeem</button><p class="wl-hint">Try <b>ROLL</b> (10% deposit bonus) or <b>WELCOME</b> (one-time 1,000 gems).</p></div>';
    else if (W.m) b = W.m === 'rbx' ? robux() : W.m === 'lim' ? items(LIM, 'L') : W.m === 'skn' ? items(SKN, 'S') : crypto();
    else if (W.tab === 'deposit') b = sub([['crypto', 'Crypto & Fiat'], ['roblox', 'Roblox'], ['steam', 'Steam Skins']]) + '<div class="wl-body">' + (W.sub === 'crypto' ? '<div class="wl-grid">' + DEP.map(function (m) { return tile(m, 'wpick', 1); }).join('') + '</div>' : W.sub === 'roblox' ? '<div class="wl-grid two"><button type="button" class="wl-t green" data-act="wpick" data-k="rbx"><span class="ic big"><i class="ring"></i>' + IC.rbx + '</span><span class="tx"><small>Deposit With</small><b>Robux</b></span></button><button type="button" class="wl-t red" data-act="wpick" data-k="lim"><span class="ic big"><i class="ring"></i>' + IC.lim + '</span><span class="tx"><small>Deposit With</small><b>Limiteds</b></span></button></div>' : '<div class="wl-grid one"><button type="button" class="wl-t gold" data-act="wpick" data-k="skn"><span class="ic big wide"><i class="ring"></i>' + IC.skin + '</span><span class="tx"><small>Deposit With</small><b>CS:GO, Rust, Dota &amp; TF2 Skins</b></span></button></div>') + '</div>';
    else b = sub([['crypto', 'Crypto & Fiat'], ['roblox', 'Roblox']]) + '<div class="wl-body">' + (W.sub === 'crypto' ? '<div class="wl-grid">' + WD.map(function (m) { return tile(m, 'wpick', 0); }).join('') + '</div>' : '<div class="wl-empty">Robux withdrawals are not available in this demo.</div>') + '</div>';
    s.innerHTML = '<div class="wl-wrap"><div class="wl-panel">' + head() + b + '</div><div class="wl-fx" aria-hidden="true">' + '<i></i><i></i><i></i><i></i><i></i><i></i>' + '</div></div>';
    if (W.m && W.tab === 'deposit' && W.m !== 'rbx' && W.m !== 'lim' && W.m !== 'skn') qr();
  }
  function qr() { var c = q('#w-qr'); if (!c) return; var x = c.getContext('2d'), n = 25, u = 120 / n, h = 0, i, j; for (i = 0; i < W.addr.length; i++) h = (h * 31 + W.addr.charCodeAt(i)) >>> 0; x.fillStyle = '#fff'; x.fillRect(0, 0, 120, 120); x.fillStyle = '#0b1a2a'; for (i = 0; i < n; i++) for (j = 0; j < n; j++) { h = (h * 1103515245 + 12345) >>> 0; if (h >> 16 & 1) x.fillRect(i * u, j * u, u, u); } [[0, 0], [18, 0], [0, 18]].forEach(function (p) { x.fillStyle = '#fff'; x.fillRect(p[0] * u - 1, p[1] * u - 1, 8 * u, 8 * u); x.fillStyle = '#0b1a2a'; x.fillRect(p[0] * u, p[1] * u, 7 * u, 7 * u); x.fillStyle = '#fff'; x.fillRect((p[0] + 1) * u, (p[1] + 1) * u, 5 * u, 5 * u); x.fillStyle = '#0b1a2a'; x.fillRect((p[0] + 2) * u, (p[1] + 2) * u, 3 * u, 3 * u); }); }
  V.wallet = function (s) { if (s && ['deposit', 'withdraw', 'redeem'].indexOf(s) > -1) W.tab = s; if (!q('.wl-panel')) { W.m = null; } draw(); };
  A.wtab = function (a) { W.tab = a.dataset.k; W.m = null; W.sub = 'crypto'; W.sel = {}; draw(); };
  A.wsub = function (a) { W.sub = a.dataset.k; W.m = null; draw(); };
  A.wback = function () { W.m = null; draw(); };
  A.wclose = function () { W.m = null; location.hash = ''; RB.route(); };
  A.wpick = function (a) { var k = a.dataset.k, list = W.tab === 'deposit' ? DEP : WD, m = list.filter(function (x) { return x[0] === k; })[0]; if (m) { W.m = m; W.addr = 'DEMO-' + m[4] + '-' + rnda(22); } else W.m = k; W.gems = '1000'; W.sel = {}; draw(); };
  A.wpromo = function () { W.promo = W.promo ? '' : 'ROLL'; toast(W.promo ? 'Code ROLL applied: +10% on your next deposit.' : 'Code removed.'); draw(); };
  A.wcopy = function () { try { navigator.clipboard.writeText(W.addr); } catch (e) {} toast('Placeholder address copied.'); };
  A.wsel = function (a) { var k = a.dataset.k; W.sel[k] = !W.sel[k]; draw(); };
  function credit(g, label) {
    var start = RB.bal(); RB.setBal(start + g); if (window.RBAuth && RBAuth.econ) RBAuth.econ(/deposit/i.test(label) ? 'deposit' : /code/i.test(label) ? 'code' : 'items', g, label); RB.coins(Math.min(46, 14 + Math.log10(g + 1) * 6)); toast(label + ' +' + RB.f2(g) + ' gems'); var el = q('#bal-amt'); if (el) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
  }
  A.wsim = function () {
    if (W.busy) return; var g = parseFloat(W.gems) || 0; if (g < 100) return toast('Minimum deposit is 100 gems.'); W.busy = 1; var pb = q('#w-pb'), ps = q('#w-ps'), b = q('#w-sim'); b.disabled = true; b.textContent = 'Confirming...';
    var steps = [[0, 'Waiting for deposit \u2014 0/2 confirmations', 12], [900, 'Detected in mempool \u2014 0/2 confirmations', 36], [1900, '1/2 confirmations', 68], [2900, '2/2 confirmations', 100]];
    steps.forEach(function (s) { setTimeout(function () { if (pb) pb.style.width = s[2] + '%'; if (ps) ps.textContent = s[1]; RB.beep(500 + s[2] * 4, .08, .03); }, s[0]); });
    setTimeout(function () { var bonus = W.promo ? 1.1 : 1; credit(Math.round(g * bonus * 100) / 100, 'Deposit credited'); if (W.promo) { W.promo = ''; } W.busy = 0; if (ps) ps.textContent = 'Credited!'; var bb = q('#w-sim'); if (bb) { bb.disabled = false; bb.textContent = 'Simulate deposit'; } }, 3300);
  };
  A.wwd = function () { var g = parseFloat(W.gems) || 0; if (g < 1000) return toast('Minimum withdrawal is 1,000 gems.'); if (g > RB.bal()) return toast('Not enough balance.'); RB.setBal(RB.bal() - g); if (window.RBAuth && RBAuth.econ) RBAuth.econ('withdraw', -g, 'Demo withdrawal'); toast('Demo withdrawal of ' + RB.f2(g) + ' gems queued (nothing was sent).'); W.m = null; draw(); };
  A.wsell = function (a) { var key = a.dataset.k, list = key === 'L' ? LIM : SKN, tot = 0; list.forEach(function (it, i) { if (W.sel[key + i]) tot += it[1]; }); if (!tot) return; credit(tot, 'Items deposited'); W.sel = {}; W.m = null; draw(); };
  A.wrbx = function () { var r = parseFloat(String((q('#w-rb') || {}).value).replace(/,/g, '')) || 0; if (r <= 0) return toast('Enter a Robux amount.'); credit(r * 4, 'Robux deposited'); };
  A.wredeem = function () {
    var c = (q('#w-code').value || '').trim().toUpperCase(); if (!c) return toast('Enter a code.');
    if (c === 'ROLL') { W.promo = 'ROLL'; toast('Code ROLL applied: +10% on your next deposit.'); } else if (c === 'WELCOME') { if (W.used.WELCOME) return toast('Code already used.'); W.used.WELCOME = 1; credit(1000, 'Code redeemed'); } else toast('Invalid code.');
  };
  doc.addEventListener('input', function (e) {
    var t = e.target.id; if (!W.m || !/^w-(g|u|c|rb)$/.test(t)) return; var v = parseFloat(String(e.target.value).replace(/,/g, '')) || 0;
    if (t === 'w-rb') { q('#w-rg').value = RB.f2(v * 4).replace('.00', ''); return; }
    var g = t === 'w-g' ? v : t === 'w-u' ? v / GEMUSD : v * W.m[5] / GEMUSD, c = conv(g); W.gems = String(Math.round(g * 100) / 100);
    if (t !== 'w-g') q('#w-g').value = W.gems; if (t !== 'w-u') q('#w-u').value = c.usd.toFixed(2); if (t !== 'w-c') q('#w-c').value = cf(c.c, W.m);
    var f = q('#w-final'); if (f) f.textContent = RB.f2(g * (W.promo ? 1.1 : 1));
  });
  RB.route();
})();
