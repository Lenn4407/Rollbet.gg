/* Shared demo config: game odds/payouts, case & item catalogs, login provider settings.
   Everything here is editable from the Admin Panel (#admin) and persisted to localStorage.
   This is a client-side demo: real money/odds must live on a server you control. */
(function () {
  var KEY = 'rollbet_cfg_v1';
  var D = {
    startBalance: 500000,
    maintenance: false,
    maintenanceMsg: "We're down for maintenance. Please check back soon.",
    announcement: '',
    minesEdge: 0.9,
    duelsEdge: 0.95,
    crashRate: 0.12,
    jackpotFee: 0.95,
    upgraderEdge: 95,
    crossroadP: { easy: 0.9, medium: 0.75, hard: 0.6 },
    towersD: { easy: { c: 3, b: 1 }, medium: { c: 2, b: 1 }, hard: { c: 3, b: 2 } },
    bjTiers: { std: { min: 25, max: 15000 }, whale: { min: 2500, max: 35000 } },
    games: { battles: 1, crossroad: 1, crash: 1, blackjack: 1, mines: 1, jackpot: 1, duels: 1, upgrader: 1, towers: 1, cases: 1 },
    cases: [['Underworld Case', 37520, 'ch0'], ['Doge Apocalypse', 36482, 'ch1'], ['Hat Heaven', 35039, 'ch2'], ["Layer's Of Gold", 25219, 'ch3'], ['Deadly Beasts', 24432, 'ch4'], ['Emerald City', 23739, 'ch5'], ['The Bucketeers', 19962, 'ch6'], ["Adurite's Mystery", 19956, 'ch7'], ['Elemental Horns', 19336, 'ch8'], ['Egg Festival', 17616, 'ch9']],
    items: [['Doge Santa', 40000, 'im0'], ['Spec Zeta Biograft Energy Sword', 40000, 'im1'], ['Undead Prince Robot', 40000, 'im2'], ['Monstars Visor', 40000, 'im3'], ['General Protection Fault', 40000, 'im4'], ['Knight of the Violet Abyss', 40000, 'im5'], ['Sapphire Starstone of the Federation', 40000, 'im6'], ['Crybaby', 40000, 'im7'], ['Metal Horus', 40000, 'im8'], ['Glaurung the Greedy', 40000, 'im9'], ["Rock N' Roll Necktie", 40000, 'im10'], ['Platinum and Sapphire Circle of..', 39609, 'im11'], ['Enchanted Ruler', 38617, 'im12'], ['Dr. Shamrock', 38000, 'im13']],
    login: { googleClientId: '' }
  };
  function load() { try { var s = JSON.parse(localStorage.getItem(KEY)); return s && typeof s === 'object' ? s : {}; } catch (e) { return {}; } }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function deep(base, over) {
    var out = Array.isArray(base) ? base.slice() : {};
    if (Array.isArray(base)) return over !== undefined ? over : base;
    Object.keys(base).forEach(function (k) { out[k] = base[k]; });
    if (over) Object.keys(over).forEach(function (k) { out[k] = (typeof base[k] === 'object' && base[k] && !Array.isArray(base[k])) ? deep(base[k], over[k]) : over[k]; });
    return out;
  }
  var cur = deep(D, load());
  /* Recovery: open the site with ?maintenance=off (e.g. index.html?maintenance=off) to switch maintenance off in this browser. */
  try { if (/[?&]maintenance=off\b/.test(location.search)) { cur.maintenance = false; save(cur); } } catch (e) {}
  window.RBCFG = {
    defaults: D,
    all: function () { return cur; },
    get: function (path, fb) {
      var p = path.split('.'), v = cur;
      for (var i = 0; i < p.length; i++) { if (v == null) return fb; v = v[p[i]]; }
      return v === undefined ? fb : v;
    },
    set: function (path, val) {
      var p = path.split('.'), o = cur;
      for (var i = 0; i < p.length - 1; i++) { if (typeof o[p[i]] !== 'object' || o[p[i]] == null) o[p[i]] = {}; o = o[p[i]]; }
      o[p[p.length - 1]] = val; save(cur);
    },
    reset: function () { cur = deep(D, {}); save(cur); },
    replace: function (obj) { cur = deep(D, obj); save(cur); }
  };
})();
