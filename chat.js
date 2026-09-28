/* Chat + rain. Client-side only: hook send/rain into your backend where marked. */
(function () {
  /* ---- EDIT ME: the logged-in user (level comes from your backend) ---- */
  var USER = { name: 'You', level: 1, balance: 1037.74 };
  var ONLINE = 1;
  var MIN_LEVEL = 1;      // minimum level needed to chat / tip / join rain
  var COOLDOWN = 2000;    // ms between messages
  var RAIN_TIME = 15;     // seconds a rain stays open
  var EMOJIS = ['😀','😂','😍','😎','🔥','💎','🎉','👍','😭','🤝','💰','🍀'];

  var chat = document.getElementById('chat');
  if (!chat) return;
  var $ = function (id) { return document.getElementById(id); };
  var feed = $('chat-feed'), form = $('chat-form'), input = $('chat-text');
  var lock = $('chat-lock'), pop = $('rain-pop'), err = $('rain-err'), emo = $('emoji-pop');
  var lastSent = 0;

  function canChat() { return USER.level >= MIN_LEVEL; }
  function money(n) { return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function renderBalance() { $('chat-balance').textContent = money(USER.balance); }
  function scroll() { feed.scrollTop = feed.scrollHeight; }
  function trim() { while (feed.children.length > 100) feed.removeChild(feed.firstChild); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

  function applyLevel() {
    var ok = canChat();
    input.disabled = !ok;
    $('chat-send').disabled = !ok;
    input.placeholder = ok ? 'Message...' : 'Reach level ' + MIN_LEVEL + ' to chat';
    lock.hidden = ok;
  }

  function addMessage(name, level, text) {
    var m = el('div', 'msg');
    var av = el('div', 'av', (name || '?').charAt(0).toUpperCase());
    var body = el('div', 'msg-body');
    var head = el('div', 'msg-head');
    head.appendChild(el('span', null, name));
    head.appendChild(el('span', 'lvl', String(level)));
    body.appendChild(head);
    body.appendChild(el('div', 'msg-text', text));
    m.appendChild(av); m.appendChild(body);
    feed.appendChild(m); trim(); scroll();
  }
  window.RollbetChat = { addMessage: addMessage };  // call this for messages coming from your server

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!canChat()) { lock.hidden = false; return; }
    var text = input.value.trim();
    if (!text) return;
    var now = Date.now();
    if (now - lastSent < COOLDOWN) return;
    lastSent = now;
    addMessage(USER.name, USER.level, text);   // TODO: also send `text` to your server here
    input.value = '';
    emo.hidden = true;
  });

  /* emoji picker */
  EMOJIS.forEach(function (x) {
    var b = el('button', null, x); b.type = 'button';
    b.addEventListener('click', function () { if (!input.disabled) { input.value += x; input.focus(); } });
    emo.appendChild(b);
  });
  $('emoji-btn').addEventListener('click', function () { emo.hidden = !emo.hidden; });

  /* rain */
  $('rain-toggle').addEventListener('click', function () { pop.hidden = !pop.hidden; err.textContent = ''; });
  $('rain-start').addEventListener('click', function () {
    var amt = Math.round(parseFloat($('rain-amount').value) * 100) / 100;
    if (!canChat()) { err.textContent = 'You need level ' + MIN_LEVEL + ' to tip rain.'; return; }
    if (!(amt > 0)) { err.textContent = 'Enter a valid amount.'; return; }
    if (amt > USER.balance) { err.textContent = 'Not enough balance.'; return; }
    err.textContent = ''; pop.hidden = true;
    USER.balance -= amt; renderBalance();      // TODO: do this on the server
    startRain(amt);
  });

  function gem() {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'gem');
    var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', 'M6 3h12l4 6-10 12L2 9z'); s.appendChild(p);
    var f = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    f.setAttribute('class', 'facet'); f.setAttribute('d', 'M2 9h20M9 3l-2 6 5 12 5-12-2-6'); s.appendChild(f); return s;
  }
  function amountPill(a) { var d = el('div', 'rain-amt'); d.appendChild(el('i', 'coin')); d.appendChild(el('span', null, money(a))); return d; }

  function startRain(amount) {
    var card = el('div', 'rain-card'), joined = 0, left = RAIN_TIME;
    var title = el('h4', null, 'Rain!'), sub = el('p', null, USER.name + ' made it rain'), join = el('button', 'join', 'Join (' + left + 's)');
    join.type = 'button';
    var gems = el('div', 'gems'); gems.appendChild(gem()); gems.appendChild(gem()); card.appendChild(gems); card.appendChild(title); card.appendChild(sub); card.appendChild(amountPill(amount)); card.appendChild(join);
    feed.appendChild(card); trim(); scroll();
    join.addEventListener('click', function () {
      if (!canChat()) { sub.textContent = 'You need level ' + MIN_LEVEL + ' to join.'; return; }
      joined = 1; join.disabled = true;      // TODO: register the join on the server
    });
    var t = setInterval(function () {
      left--;
      if (joined) join.textContent = 'Joined (' + left + 's)'; else join.textContent = 'Join (' + left + 's)';
      if (left > 0) return;
      clearInterval(t);
      join.remove();
      title.textContent = 'Rain Faded Away';
      sub.textContent = joined + (joined === 1 ? ' Participant was' : ' Participants were') + ' awarded';
      if (joined) { USER.balance += amount / joined; renderBalance(); }
      else { USER.balance += amount; renderBalance(); }   // nobody joined: refund
    }, 1000);
  }

  /* mobile drawer */
  $('chat-toggle').addEventListener('click', function () { chat.classList.toggle('open'); });

  $('chat-online').textContent = ONLINE;
  renderBalance(); applyLevel();
})();
