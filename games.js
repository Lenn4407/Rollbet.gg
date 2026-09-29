/* Battles, Dice Duels, Blackjack, Upgrader. Client-side demo sharing the balance in localStorage (KEY).
   Hook real balance/bets into your backend where setBal()/bal() are used. */
(function () {
  var KEY = 'rollbet_demo_v2', doc = document, A = {}, V = {};
  function q(s) { return doc.querySelector(s); }
  function st() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function fl(n) { return Math.floor(n * 100 + 1e-9) / 100; }
  function f2(n) { return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function bal() { var s = st(); return typeof s.bal === 'number' ? s.bal : 100000; }
  function head() { var b = q('#bal-amt'); if (b) { var p = f2(bal()).split('.'); b.innerHTML = p[0] + '.<small>' + p[1] + '</small>'; } }
  function setBal(n) { var s = st(); s.bal = fl(Math.max(0, n)); s.hist = s.hist || []; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} head(); }
  function rf() { var a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; }
  function rnd(n) { return Math.floor(rf() * n); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function num(v) { return fl(parseFloat(String(v).replace(/,/g, '')) || 0); }
  var GM = '<svg class="gem" aria-hidden="true"><use href="#gem"/></svg>';
  function chip(n) { return '<span class="chip">' + GM + f2(n) + '</span>'; }
  function toast(t) {
    var e = q('#toast'); if (!e) { doc.body.insertAdjacentHTML('beforeend', '<div id="toast" role="status"></div>'); e = q('#toast'); }
    e.textContent = t; e.className = 'show'; clearTimeout(toast.t); toast.t = setTimeout(function () { e.className = ''; }, 2200);
  }
  function sec(n) { return q('[data-view="' + n + '"]'); }
  function back(h) { return '<a class="sm" href="' + h + '" aria-label="Back">&larr;</a>'; }

  /* ================= BATTLES ================= */
  var CS = [['Underworld Case', 37520, 270], ['Doge Apocalypse', 36482, 140], ['Hat Heaven', 35039, 190], ["Layer's Of Gold", 25219, 35], ['Deadly Beasts', 24432, 350], ['Emerald City', 23739, 130], ['The Bucketeers', 19862, 280], ["Adurite's Mystery", 19356, 10], ['Elemental Horns', 19336, 200], ['Egg Festival', 17616, 310], ['Sapphire Mystery', 15892, 125], ['Federation Of Lilac', 15144, 170], ['Tentacle Spectre', 14980, 225], ['Sinister Catalyst', 14120, 305], ['Masked Or Nat', 13750, 335]];
  var NP = { '1v1': 2, '1v1v1': 3, '1v1v1v1': 4, '2v2': 4 };
  var B = { cases: [], mode: '1v1', cur: 0, term: 0, priv: 0, list: [
    {t:5,mode:'2v2',cost:1786.33,cases:[5,1,1,7,7,8,9],T:[420,398,455,381],win:[0,2],you:true,share:893.16},
    {t:4,mode:'1v1',cost:1221.89,cases:[1],T:[0,0],win:[1],you:false,share:0},
    {t:3,mode:'2v2',cost:347.32,cases:[5],T:[180,172,205,160],win:[0,1],you:true,share:173.66},
    {t:2,mode:'1v1v1',cost:0,cases:[8],T:[0,0,0],win:[1],you:false,share:0},
    {t:1,mode:'2v2',cost:525.80,cases:[0],T:[240,210,225,218],win:[2,3],you:false,share:0}
  ], sort: 'date', q: '', dir: -1 };
  function chest(h) { return '<svg class="chest" viewBox="0 0 64 56" style="filter:hue-rotate(' + h + 'deg)"><path d="M6 24h52v26H6z" fill="#3a3f8f"/><path d="M6 24C6 8 58 8 58 24z" fill="#6a5fd0"/><path d="M6 24h52" stroke="#1de9b6" stroke-width="3"/><rect x="27" y="22" width="10" height="12" rx="2" fill="#ffd76a"/></svg>'; }
  function bcost() { return B.cases.reduce(function (a, i) { return a + CS[i][1]; }, 0); }
  function pav(n, c) { return '<i class="pav" style="background:hsl(' + (c * 67 % 360) + ' 55% 38%)">' + esc(n[0]) + '</i>'; }
  function battleAvatar(label, cls) { return '<span class="b-avatar ' + (cls || '') + '">' + esc(label.charAt(0)) + '</span>'; }
  function battleChest(i) { return '<span class="battle-chest" style="--h:' + (CS[i][2] || 0) + 'deg"><span></span></span>'; }
  function replayBtn() { return '<button class="replay" type="button" aria-label="Replay"><span>◉</span> REPLAY</button>'; }
  V.battles = function (sub) {
    var s = sec('battles'), h = '';
    document.body.classList.add('battle-screen');
    if (sub === 'create') {
      h = '<div class="battle-top"><a class="battle-back" href="#battles" aria-label="Back">‹</a><b class="battle-title">⚔ BATTLES CREATION</b><span class="battle-sp"></span><span class="battle-meta">BATTLE COST</span><span class="battle-price">' + chip(bcost()) + '</span><button class="battle-create" data-act="bcreate">⚔ CREATE</button></div>' +
        '<div class="creation-options"><label>MODE: <select id="b-mode">' + Object.keys(NP).map(function (m) { return '<option' + (m === B.mode ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select></label><button class="mode-btn active">STANDARD</button><button class="mode-btn" disabled>GROUP</button><span class="battle-sp"></span><span>MIN. LEVEL <b>0</b></span><i class="tiny-toggle"></i><span>BATTLE FUNDING <b>0%</b></span><i class="tiny-toggle"></i></div>' +
        '<div class="creation-canvas"><div class="creation-slot">' + (B.cases.length ? B.cases.map(function (i,k){ return '<div class="selected-case">' + battleChest(i) + '<b>' + CS[i][0] + '</b><span>' + f2(CS[i][1]) + '</span><button data-act="rmcase" data-i="'+k+'">×</button></div>'; }).join('') : '<button class="add-round" data-act="pick" aria-label="Add case">+</button>') + '</div></div>' +
        '<div class="creation-bottom"><button class="bottom-toggle ' + (B.priv?'on':'') + '" data-act="tg" data-k="priv"><span class="switch"></span> PRIVATE BATTLE</button><span></span><button class="bottom-toggle ' + (B.cur?'on':'') + '" data-act="tg" data-k="cur">◉ CURSED MODE <i></i></button><button class="bottom-toggle ' + (B.term?'on':'') + '" data-act="tg" data-k="term">◉ TERMINAL MODE <i></i></button></div>';
    } else {
      var l = B.list.slice().sort(function(a,b){ return B.sort === 'price' ? b.cost-a.cost : b.t-a.t; });
      h = '<div class="battle-lobby-head"><b class="battle-title">⚔ BATTLES LOBBY</b><span class="lobby-balance">' + chip(bal()) + '</span><span class="battle-sp"></span><span class="battle-count"><b>' + l.length + '</b> BATTLES</span><button class="sort-date" data-act="bsort">SORT BY ' + (B.sort === 'date' ? 'DATE' : 'PRICE') + '</button><button class="sort-price" data-act="bsort">SORT BY PRICE</button><a class="battle-create" href="#battles/create">⚔ CREATE</a></div><div class="lobby-label">ALL BATTLES</div>' +
      (l.length ? l.map(function(b,idx){ var n=b.T.length; var pl=b.T.map(function(t,i){return battleAvatar(i===0?'A':i===1?'C':'', i===0?'you':'') + (i<n-1?'<span class="versus">⚔</span>':'');}).join(''); return '<div class="lobby-row"><div class="row-mode ' + (b.mode==='1v1'?'red':'') + '">' + b.mode + '</div><div class="players">' + pl + '</div><div class="case-strip">' + b.cases.map(battleChest).join('') + '</div><div class="row-cost">' + chip(b.cost) + '</div>' + replayBtn() + '<button class="eye" aria-label="View">◉</button></div>'; }).join('') : '<div class="empty">No battles yet. Create one to start.</div>');
    }
    s.innerHTML = h;
  };
  function pickerGrid() {
    var l = CS.map(function(c,i){return i;}).filter(function(i){return CS[i][0].toLowerCase().indexOf(B.q)>-1;}).sort(function(a,b){return (CS[a][1]-CS[b][1])*B.dir;});
    q('#c-grid').innerHTML = l.map(function(i){var n=B.cases.filter(function(x){return x===i;}).length;return '<div class="case-card"><b>'+CS[i][0]+'</b><span class="case-price">◉ '+f2(CS[i][1])+'</span>'+battleChest(i)+'<button class="case-add '+(n?'added':'')+'" data-act="addcase" data-i="'+i+'">'+(n?'Added x'+n+' (+)':'Add Case')+'</button></div>';}).join('') || '<div class="empty">No cases found.</div>';
    q('#c-cost').innerHTML = '<span class="case-total">◉ ' + f2(bcost()) + '</span>';
  }
  A.pick = function(){
    if(!q('#case-dlg')){doc.body.insertAdjacentHTML('beforeend','<dialog id="case-dlg" class="battle-picker"><div class="picker-head"><b>⚔ BATTLES CREATION</b><input id="c-q" placeholder="SEARCH FOR CASES..." aria-label="Search for cases"><button class="range">◉ PRICE RANGE: <b>ALL</b>⌄</button><button class="sorter" id="c-sort-btn">⚱ SORT BY: <b>HIGHEST</b>⌄</button><button class="picker-close" data-act="pickdone">×</button></div><div class="cgrid" id="c-grid"></div><div class="picker-foot"><span>TOTAL COST</span><span id="c-cost"></span><button class="picker-create" data-act="pickdone">⚔ CREATE</button></div></dialog>');q('#c-q').addEventListener('input',function(){B.q=this.value.toLowerCase();pickerGrid();});q('#c-sort-btn').addEventListener('click',function(){B.dir=B.dir===-1?1:-1;this.innerHTML='⚱ SORT BY: <b>'+(B.dir===-1?'HIGHEST':'LOWEST')+'</b>⌄';pickerGrid();});}
    pickerGrid();q('#case-dlg').showModal();
  };
  A.addcase = function (a) { B.cases.push(+a.dataset.i); pickerGrid(); };
  A.rmcase = function (a) { B.cases.splice(+a.dataset.i, 1); V.battles('create'); };
  A.pickdone = function () { q('#case-dlg').close(); V.battles('create'); };
  A.tg = function (a) { B[a.dataset.k] = B[a.dataset.k] ? 0 : 1; V.battles('create'); };
  A.bsort = function () { B.sort = B.sort === 'date' ? 'price' : 'date'; V.battles(); };
  A.bcreate = function () {
    var c = bcost(), n = NP[B.mode], i;
    if (!B.cases.length) return toast('Add at least one case.');
    if (c > bal()) return toast('Not enough balance.');
    setBal(bal() - c);
    var T = []; for (i = 0; i < n; i++) T.push(0);
    B.cases.forEach(function (ci, k) { for (i = 0; i < n; i++) if (!B.term || k === B.cases.length - 1) T[i] += Math.round(CS[ci][1] * Math.pow(rf(), 2.2) * 2.6); });
    var teams = B.mode === '2v2' ? [[0, 1], [2, 3]] : T.map(function (x, k) { return [k]; });
    var sc = teams.map(function (t) { return t.reduce(function (a, k) { return a + T[k]; }, 0); }), best = 0;
    sc.forEach(function (v, k) { if (B.cur ? v < sc[best] : v > sc[best]) best = k; });
    var win = teams[best], share = fl(c * n / win.length), you = win.indexOf(0) > -1;
    if (you) setBal(bal() + share);
    B.list.unshift({ t: Date.now(), mode: B.mode, cur: B.cur, term: B.term, cases: B.cases.slice(), cost: c, T: T, win: win, you: you, share: share });
    B.cases = []; toast(you ? 'You won the battle: +' + f2(share) : 'You lost the battle.'); location.hash = '#battles';
  };
  doc.addEventListener('change', function (e) { if (e.target.id === 'b-mode') B.mode = e.target.value; });

  /* ================= DICE DUELS ================= */
  var D = { list: [], fast: false, bet: 1000, n: 2 };
  function hex(n) { var a = new Uint8Array(n); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function dpot(b, n) { return fl(b * n * 0.95); }
  V.duels = function (sub) {
    var s = sec('duels'), g = sub && D.list.filter(function (x) { return x.id === sub; })[0];
    if (sub && !g) { location.hash = '#duels'; return; }
    if (g) {
      var full = g.p.length === g.n, sh = g.shown == null ? g.n : g.shown, w = g.win;
      var dice = ''; for (var i = 0; i < g.n; i++) dice += '<span class="die ' + (g.p[i] && g.p[i].r != null && i < sh ? 'on' : '') + (w != null && i < sh && sh >= g.n && i === w ? ' win' : '') + '">' + (g.p[i] && g.p[i].r != null && i < sh ? g.p[i].r : 0) + '</span>';
      var seats = ''; for (i = 0; i < g.n; i++) seats += g.p[i] ? '<div class="seat' + (w != null && sh >= g.n && i === w ? ' w' : '') + '"><span>' + esc(g.p[i].n) + '<small>CHANCE: ' + (100 / g.n) + '%</small></span><b>' + (g.p[i].r != null && i < sh ? g.p[i].r : '...') + '</b></div>' : '<div class="seat"><span></span><button class="cta" style="height:30px" data-act="dbot" data-id="' + g.id + '">Call Bot</button></div>';
      s.innerHTML = '<div class="gh">' + back('#duels') + '<b class="t">&#9876; Dice Duel</b><span class="lbl">GAME ID = ' + g.id + '</span><span class="sp"></span><button class="sm ' + (D.snd ? 'on' : '') + '" data-act="dsnd">Sound ' + (D.snd ? 'On' : 'Off') + '</button><button class="sm" data-act="dcopy">Copy Link</button></div>' +
        '<div class="droom"><div class="pn"><div class="info" style="justify-content:center"><span>BUY IN <b>' + f2(g.bet) + '</b></span><span class="g">POTENTIAL WINNINGS <b>' + f2(g.pot) + '</b></span><span>PLAYERS: <b>' + g.n + '</b></span></div><div class="arena">' + dice + (w == null || sh < g.n ? '<div class="msg">' + (full ? 'ROLLING...' : 'WAITING FOR PLAYERS') + '</div>' : '') + '</div>' +
        '<div class="seed"><span class="g">DUEL WINNER:</span><br><b style="color:#fff;font-size:16px">' + (w != null && sh >= g.n ? esc(g.p[w].n) + ' (highest number wins)' : '-') + '</b></div><div class="seed">SERVER SEED HASH:<b>' + g.seed + '</b></div></div><div>' + seats + '</div></div>';
      return;
    }
    var mine = D.list;
    function card(x) { return '<a class="dcard" href="#duels/' + x.id + '"><div>BET: ' + chip(x.bet) + ' / ' + chip(x.pot) + '<div class="who">CREATED BY: ' + esc(x.p[0].n) + '</div></div><span class="pc">' + x.p.length + '/' + x.n + '</span></a>'; }
    s.innerHTML = '<div class="gh"><b class="t">&#9876; Dice Duels</b><span class="sp"></span><input class="inp" id="d-bet" value="' + D.bet + '" inputmode="decimal" aria-label="Bet"><button class="sm" data-act="dclr">Clear</button><button class="sm" data-act="d2x">2x</button><button class="sm on" data-act="dmax">Max</button><select id="d-n">' + [2, 3, 4].map(function (n) { return '<option value="' + n + '"' + (n === D.n ? ' selected' : '') + '>' + n + ' players</option>'; }).join('') + '</select><button class="cta" data-act="dcreate">Create Duel</button></div>' +
      '<div class="info"><button class="sm ' + (D.fast ? 'on' : '') + '" data-act="dfast">Fast Animation</button><span class="sp"></span><span>YOUR BUY IN <b>' + f2(num(D.bet)) + '</b></span><span class="g">POTENTIAL WINNINGS <b>' + f2(dpot(num(D.bet), D.n)) + '</b></span><span>HOUSE EDGE <b>5.00%</b></span></div>' +
      '<h4 class="sect">MY GAMES (' + mine.length + ')</h4>' + (mine.length ? '<div class="dgrid">' + mine.map(card).join('') + '</div>' : '<div class="empty">You have no duels yet.</div>') +
      '<h4 class="sect">ALL GAMES (' + mine.length + ')</h4>' + (mine.length ? '<div class="dgrid">' + mine.map(card).join('') + '</div>' : '<div class="empty">No open duels. Create the first one.</div>');
  };
  function dsync() { var v = q('#d-bet'), n = q('#d-n'); if (v) D.bet = v.value; if (n) D.n = +n.value; }
  A.dclr = function () { D.bet = ''; V.duels(); q('#d-bet').focus(); };
  A.d2x = function () { dsync(); D.bet = String(Math.min(fl(num(D.bet) * 2), bal())); V.duels(); };
  A.dmax = function () { D.bet = String(Math.floor(bal())); V.duels(); };
  A.dfast = function () { dsync(); D.fast = !D.fast; V.duels(); };
  A.dsnd = function () { D.snd = !D.snd; V.duels(location.hash.split('/')[1]); };
  A.dcopy = function () { try { navigator.clipboard.writeText(location.href); toast('Link copied.'); } catch (e) { toast('Copy the address bar link.'); } };
  A.dcreate = function () {
    dsync(); var b = num(D.bet);
    if (b <= 0) return toast('Enter a bet amount.'); if (b > bal()) return toast('Not enough balance.');
    setBal(bal() - b); var id = hex(12);
    D.list.unshift({ id: id, bet: b, n: D.n, pot: dpot(b, D.n), p: [{ n: 'You' }], seed: hex(32), win: null });
    location.hash = '#duels/' + id;
  };
  A.dbot = function (a) {
    var g = D.list.filter(function (x) { return x.id === a.dataset.id; })[0]; if (!g || g.p.length >= g.n) return;
    g.p.push({ n: 'Bot ' + g.p.length });
    if (g.p.length === g.n) {
      var r, mx, tie; do { r = g.p.map(function () { return 1 + rnd(100); }); mx = Math.max.apply(null, r); tie = r.filter(function (x) { return x === mx; }).length > 1; } while (tie);
      g.p.forEach(function (p, i) { p.r = r[i]; }); g.win = r.indexOf(mx); g.shown = D.fast ? g.n : 0;
      if (g.win === 0) setBal(bal() + g.pot);
      var t = setInterval(function () { g.shown++; if (location.hash === '#duels/' + g.id) V.duels(g.id); if (g.shown >= g.n) { clearInterval(t); toast(g.win === 0 ? 'You won ' + f2(g.pot) + '!' : 'You lost the duel.'); } }, 600);
    }
    V.duels(g.id);
  };

  /* ================= BLACKJACK ================= */
  var K = null, SU = ['\u2660', '\u2665', '\u2666', '\u2663'], RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  function tier(n) { return n > 8 ? { min: 2500, max: 35000, ch: [2500, 5000, 10000, 25000], wh: 1 } : { min: 25, max: 15000, ch: [25, 100, 500, 1000], wh: 0 }; }
  function kf(n) { return n >= 1000 ? (n / 1000) + 'K' : n; }
  function val(h) { var t = 0, a = 0; h.forEach(function (c) { var r = c.r; t += r === 'A' ? 11 : 'JQK'.indexOf(r) > -1 ? 10 : +r; if (r === 'A') a++; }); while (t > 21 && a--) t -= 10; return t; }
  function cardH(c, hide) { return hide ? '<div class="card back">&#9679;</div>' : '<div class="card' + (c.s === SU[1] || c.s === SU[2] ? ' red' : '') + '">' + c.r + '<span>' + c.s + '</span></div>'; }
  V.blackjack = function (sub) {
    var s = sec('blackjack');
    if (!sub) {
      var mk = function (a, b, wh) { var o = ''; for (var i = a; i <= b; i++) o += '<a class="tc' + (wh ? ' wh' : '') + '" href="#blackjack/' + i + '"><span class="cnt">0/5</span><i class="mt"></i>Lobby ' + i + '</a>'; return o; };
      s.innerHTML = '<div class="gh"><b class="t">Blackjack</b>' + chip(bal()) + '</div><h4 class="sect" style="color:#3ee8a8">STANDARD TABLES</h4><div class="info"><span>' + chip(25) + ' - ' + chip(15000) + '</span></div><div class="tables">' + mk(1, 8, 0) + '</div><h4 class="sect wt">WHALE TABLES</h4><div class="info"><span>' + chip(2500) + ' - ' + chip(35000) + '</span></div><div class="tables">' + mk(9, 12, 1) + '</div>';
      K = null; return;
    }
    var n = +sub, T = tier(n); if (!K || K.n !== n) K = { n: n, bet: 0, last: 0, ph: 'bet', p: [], d: [], msg: 'Place your bet' };
    var play = K.ph === 'play', bet = K.ph === 'bet';
    s.innerHTML = '<div class="gh">' + back('#blackjack') + '<b class="t">Lobby ' + n + '</b>' + (T.wh ? '<span class="wt lbl">WHALE</span>' : '') + '<span class="sp"></span>' + chip(T.min) + '<span class="lbl">-</span>' + chip(T.max) + chip(bal()) + '</div>' +
      '<div class="felt"><div class="brand">ROLLBET</div><div><div class="hand">' + K.d.map(function (c, i) { return cardH(c, play && i === 1); }).join('') + '</div><div class="tot">' + (K.d.length ? (play ? '' : 'Dealer ' + val(K.d)) : '') + '</div></div><div><span class="bmsg">' + K.msg + '</span></div>' +
      '<div><div class="tot">' + (K.p.length ? 'You ' + val(K.p) : '') + '</div><div class="hand">' + K.p.map(function (c) { return cardH(c); }).join('') + '</div></div>' +
      '<div class="chips"><span class="bet-o">' + (K.bet ? kf(K.bet) : 'BET') + '</span>' + (play ? '' : T.ch.map(function (c, i) { return '<button class="ch" style="background:' + ['#8a8f99', '#3a63c9', '#c0313c', '#2aa957'][i] + '" data-act="kchip" data-v="' + c + '" ' + (play ? 'disabled' : '') + '>' + kf(c) + '</button>'; }).join('')) + '</div></div>' +
      '<div class="acts" style="margin-top:14px">' + (bet ? '<button class="sm" data-act="kclr">Clear</button><button class="sm" data-act="kredo">Redo</button><button class="sm on" data-act="kmax">Max Bet</button><button class="cta" data-act="kdeal">Deal</button>' : play ? '<button class="cta" data-act="khit">Hit</button><button class="cta" data-act="kstand">Stand</button>' + (K.p.length === 2 && K.bet <= bal() ? '<button class="sm on" data-act="kdbl">Double</button>' : '') : '<button class="cta" data-act="knew">New Hand</button>') + '</div>';
  };
  function rt() { V.blackjack(String(K.n)); }
  function draw() { return { r: RK[rnd(13)], s: SU[rnd(4)] }; }
  A.kchip = function (a) { var T = tier(K.n), v = K.bet + +a.dataset.v; if (v > T.max) return toast('Table max is ' + f2(T.max)); if (v > bal()) return toast('Not enough balance.'); K.bet = v; rt(); };
  A.kclr = function () { K.bet = 0; rt(); };
  A.kredo = function () { K.bet = Math.min(K.last, bal(), tier(K.n).max); rt(); };
  A.kmax = function () { K.bet = Math.min(bal(), tier(K.n).max); rt(); };
  A.knew = function () { K.ph = 'bet'; K.p = []; K.d = []; K.bet = 0; K.msg = 'Place your bet'; rt(); };
  A.kdeal = function () {
    var T = tier(K.n); if (K.bet < T.min) return toast('Table minimum is ' + f2(T.min)); if (K.bet > bal()) return toast('Not enough balance.');
    setBal(bal() - K.bet); K.last = K.bet; K.p = [draw(), draw()]; K.d = [draw(), draw()]; K.ph = 'play'; K.msg = 'Your move';
    if (val(K.p) === 21) return kend(); rt();
  };
  A.khit = function () { K.p.push(draw()); if (val(K.p) >= 21) return kend(); rt(); };
  A.kstand = function () { kend(); };
  A.kdbl = function () { setBal(bal() - K.bet); K.bet *= 2; K.p.push(draw()); kend(); };
  function kend() {
    K.ph = 'done'; var pv = val(K.p), nat = pv === 21 && K.p.length === 2 && K.bet === K.last;
    if (pv <= 21) while (val(K.d) < 17) K.d.push(draw());
    var dv = val(K.d), back_ = 0, m;
    if (pv > 21) m = 'Bust. You lose'; else if (nat && dv !== 21) { back_ = K.bet * 2.5; m = 'Blackjack! Pays 3 to 2'; } else if (dv > 21 || pv > dv) { back_ = K.bet * 2; m = 'You win'; } else if (pv === dv) { back_ = K.bet; m = 'Push'; } else m = 'Dealer wins';
    if (back_) setBal(bal() + back_); K.msg = m + (back_ > K.bet ? ' +' + f2(back_ - K.bet) : ''); K.bet = 0; rt();
  }

  /* ================= UPGRADER ================= */
  var IT = [['Doge Santa', 40000], ['Spec Zeta Biograft Energy Sword', 40000], ['Undead Prince Robot', 40000], ['Monstars Visor', 40000], ['General Protection Fault', 40000], ['Knight of the Violet Abyss', 40000], ['Sapphire Starstone of the Federation', 40000], ['Crybaby', 40000], ['Metal Horus', 40000], ['Glaurung the Greedy', 40000], ["Rock N' Roll Necktie", 40000], ['Platinum and Sapphire Circle', 39609], ['Enchanted Ruler', 38617], ['Dr. Shamrock', 38000]];
  var U = { t: 2, amt: '', mode: 'under', q: '', tab: 'recent', hist: [], res: '' };
  function ini(n) { return n.split(' ').slice(0, 2).map(function (w) { return w[0]; }).join(''); }
  function ucalc() { var p = IT[U.t][1], a = num(U.amt); return { p: p, a: a, ch: a > 0 ? Math.min(95, a / p * 95) : 0, mu: a > 0 ? p / a : 0 }; }
  V.upgrader = function () {
    var s = sec('upgrader'), c = ucalc(), t = IT[U.t];
    var rec = U.hist.filter(function (h) { return U.tab === 'recent' || h.w; }).slice(0, 8).map(function (h) { return '<div class="ri ' + (h.w ? 'w' : 'l') + '"><span>You<br>' + chip(h.a) + '</span><span>' + h.mu.toFixed(2) + 'x</span><span>' + (h.w ? '+' + f2(h.p) : '0') + '</span></div>'; }).join('') || '<div class="empty">No upgrades yet.</div>';
    var items = IT.map(function (x, i) { return { x: x, i: i }; }).filter(function (o) { return o.x[0].toLowerCase().indexOf(U.q) > -1; }).map(function (o) { return '<div class="item' + (o.i === U.t ? ' on' : '') + '" data-act="utarget" data-i="' + o.i + '" role="button" tabindex="0"><i class="it" style="--h:' + (o.i * 47 % 360) + '">' + ini(o.x[0]) + '</i>' + o.x[0] + chip(o.x[1]) + '</div>'; }).join('');
    s.innerHTML = '<div class="up"><div><div class="seg2" style="margin-bottom:10px"><button class="sm ' + (U.tab === 'recent' ? 'on' : '') + '" data-act="utab" data-k="recent">Recent</button><button class="sm ' + (U.tab === 'big' ? 'on' : '') + '" data-act="utab" data-k="big">Big Wins</button></div><div class="rec">' + rec + '</div></div>' +
      '<div><div class="pn"><div class="ut"><div><div class="lbl" style="font-size:15px;color:#fff">Your Amount</div><div class="orb">&#9670;</div><div class="lbl">Gems Balance</div>' + chip(bal()) + '</div>' +
      '<div><div class="stats"><div><b>&le; ' + c.ch.toFixed(2) + '%</b><span>Win Chance</span></div><div><b>' + c.mu.toFixed(2) + 'x</b><span>Multiplier</span></div></div><input class="inp" id="u-amt" style="width:100%" placeholder="Amount to upgrade" value="' + esc(U.amt) + '" inputmode="decimal" aria-label="Amount"><div class="seg2" style="margin:10px 0"><button class="sm ' + (U.mode === 'under' ? 'on' : '') + '" data-act="umode" data-k="under">Roll Under &le; ' + c.ch.toFixed(2) + '</button><button class="sm ' + (U.mode === 'over' ? 'on' : '') + '" data-act="umode" data-k="over">Roll Over ' + (100 - c.ch).toFixed(2) + '</button></div><button class="cta" style="width:100%" data-act="upgrade">Upgrade!</button><div class="upres ' + (U.rc || '') + '" id="u-res">' + U.res + '</div><div class="quick">' + [1.5, 2, 5, 10, 25].map(function (m) { return '<button data-act="uq" data-m="' + m + '">' + m + 'x</button>'; }).join('') + '</div></div>' +
      '<div><div class="lbl" style="font-size:15px;color:#fff">Upgrade</div><div class="orb t">' + ini(t[0]) + '</div><div class="lbl">' + t[0] + '</div>' + chip(t[1]) + '</div></div></div>' +
      '<input class="inp" id="u-q" placeholder="Search Items" value="' + esc(U.q) + '" aria-label="Search items"><div class="items">' + (items || '<div class="empty">No items found.</div>') + '</div></div></div>';
  };
  doc.addEventListener('input', function (e) {
    if (e.target.id === 'u-amt') { U.amt = e.target.value; U.res = ''; var c = ucalc(), s = sec('upgrader'), st_ = s.querySelectorAll('.stats b'); st_[0].innerHTML = '&le; ' + c.ch.toFixed(2) + '%'; st_[1].textContent = c.mu.toFixed(2) + 'x'; }
    if (e.target.id === 'u-q') { U.q = e.target.value.toLowerCase(); V.upgrader(); var i = q('#u-q'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
  });
  A.utab = function (a) { U.tab = a.dataset.k; V.upgrader(); };
  A.umode = function (a) { U.mode = a.dataset.k; V.upgrader(); };
  A.utarget = function (a) { U.t = +a.dataset.i; U.res = ''; V.upgrader(); };
  A.uq = function (a) { U.amt = String(fl(IT[U.t][1] / +a.dataset.m)); U.res = ''; V.upgrader(); };
  A.upgrade = function () {
    var c = ucalc(); if (c.a <= 0) return toast('Enter an amount to upgrade.'); if (c.a > bal()) return toast('Not enough balance.'); if (c.a >= c.p) return toast('Amount must be below the item price.');
    setBal(bal() - c.a); var r = fl(rf() * 100), w = U.mode === 'under' ? r < c.ch : r > 100 - c.ch;
    if (w) setBal(bal() + c.p);
    U.hist.unshift({ a: c.a, mu: c.mu, w: w, p: c.p }); U.res = 'Rolled ' + r.toFixed(2) + ': ' + (w ? 'You won ' + f2(c.p) + '!' : 'Not this time.'); U.rc = w ? 'w' : 'l'; V.upgrader();
  };

  /* ================= wiring ================= */
  doc.addEventListener('click', function (e) { var a = e.target.closest('[data-act]'); if (a && A[a.dataset.act]) A[a.dataset.act](a, e); });
  doc.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button][data-act]')) { e.preventDefault(); e.target.click(); } });
  function route() { var p = location.hash.slice(1).split('/'); head(); document.body.classList.toggle('battle-screen', p[0] === 'battles'); if (V[p[0]]) V[p[0]](p[1]); }
  window.addEventListener('hashchange', route); route();
})();
