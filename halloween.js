/* Halloween decor layer: moon, graveyard skyline, fog, bats, ghosts, spiders, cobwebs, embers, jack-o'-lantern. Purely visual. */
(function () {
  var doc = document, rf = Math.random;
  function web(corner) {
    var s = '', k, r, i, N = 6, R = 120, pts = [];
    for (k = 0; k <= N; k++) { var a = k / N * Math.PI / 2; pts.push([Math.cos(a), Math.sin(a)]); s += '<line x1="0" y1="0" x2="' + (pts[k][0] * R).toFixed(1) + '" y2="' + (pts[k][1] * R).toFixed(1) + '"/>'; }
    for (r = 26; r <= R; r += 24) { var d = ''; for (k = 0; k <= N; k++) { var x = pts[k][0] * r, y = pts[k][1] * r; if (k === 0) d += 'M' + x.toFixed(1) + ' ' + y.toFixed(1); else { var mx = (pts[k - 1][0] + pts[k][0]) / 2 * r * .8, my = (pts[k - 1][1] + pts[k][1]) / 2 * r * .8; d += 'Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1); } } s += '<path d="' + d + '" fill="none"/>'; }
    return '<svg class="hw-web ' + corner + '" viewBox="0 0 ' + R + ' ' + R + '" aria-hidden="true" stroke="rgba(255,255,255,.5)" stroke-width=".8">' + s + '</svg>';
  }
  var BAT = '<svg viewBox="0 0 64 32" aria-hidden="true"><path class="wing" d="M32 8c-4 0-6 4-8 6-4-4-12-6-22 0 6 0 8 4 10 8 4-4 8-4 12 0 2-2 4 2 8 8 4-6 6-10 8-8 4-4 8-4 12 0 2-4 4-8 10-8-10-6-18-4-22 0-2-2-4-6-8-6z" fill="#07010f"/></svg>';
  var SPIDER = '<svg viewBox="0 0 40 36" aria-hidden="true"><g stroke="#0a0212" stroke-width="2" fill="none" stroke-linecap="round"><path d="M14 16L4 8M14 18L2 18M14 20L4 30M15 22L8 34M26 16l10-8M26 18l12 0M26 20l10 10M25 22l7 12"/></g><ellipse cx="20" cy="22" rx="8" ry="9" fill="#0a0212"/><circle cx="20" cy="12" r="5" fill="#0a0212"/><circle cx="18" cy="11" r="1.3" fill="#ff7a1a"/><circle cx="22" cy="11" r="1.3" fill="#ff7a1a"/><path d="M17 20l3 3 3-3" stroke="#ff7a1a" stroke-width="1.2" fill="none"/></svg>';
  var GHOST = '<svg viewBox="0 0 60 80" aria-hidden="true"><path d="M30 4C14 4 6 18 6 34v40l8-8 8 8 8-8 8 8 8-8 8 8V34C54 18 46 4 30 4z" fill="rgba(255,255,255,.9)"/><ellipse cx="22" cy="32" rx="4" ry="6" fill="#1a0a2e"/><ellipse cx="38" cy="32" rx="4" ry="6" fill="#1a0a2e"/><ellipse cx="30" cy="48" rx="5" ry="7" fill="#1a0a2e"/></svg>';
  var PUMPKIN = '<svg viewBox="0 0 100 90" aria-hidden="true"><path d="M48 14c0-6 4-10 10-12-1 5-1 8-3 12z" fill="#3b7a2a"/><ellipse cx="30" cy="54" rx="26" ry="32" fill="#e8620c"/><ellipse cx="70" cy="54" rx="26" ry="32" fill="#e8620c"/><ellipse cx="50" cy="54" rx="24" ry="34" fill="#ff7a1a"/><path d="M50 22v64" stroke="#c24c06" stroke-width="2" opacity=".6"/><path d="M26 46l12 8-14 2z" fill="#ffe27a" class="eye"/><path d="M74 46L62 54l14 2z" fill="#ffe27a" class="eye"/><path d="M50 56l-5 8h10z" fill="#ffe27a" class="eye"/><path d="M26 68l8 6 6-6 6 6 6-6 6 6 8-6-6 12H32z" fill="#ffe27a" class="eye"/></svg>';
  var SKY = '<svg viewBox="0 0 1600 280" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="hwg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0a2e"/><stop offset="1" stop-color="#07010f"/></linearGradient></defs>' +
    '<path d="M0 220c120-40 220-30 340 0s260 30 380-10 240-40 360-10 300 40 520-10V280H0z" fill="url(#hwg)" opacity=".95"/>' +
    '<g fill="#0b0316"><path d="M1130 210V120l30-30 30 30V210z"/><path d="M1190 210V80l22-30 22 30V210z"/><path d="M1090 210v-60h50v60z"/><path d="M1250 210V140h60v70z"/><path d="M1215 50l-6-26 12 18 12-18-6 26z"/></g>' +
    '<g class="win" fill="#ffa43a"><rect x="1140" y="140" width="12" height="18" rx="2"/><rect x="1166" y="140" width="12" height="18" rx="2"/><rect x="1204" y="110" width="12" height="20" rx="6"/><rect x="1260" y="160" width="14" height="18" rx="2"/><rect x="1100" y="170" width="12" height="16" rx="2"/></g>' +
    '<g stroke="#0b0316" stroke-width="5" fill="none" stroke-linecap="round"><path d="M150 230c-4-40 4-70 0-110M150 170c-20-20-34-26-48-24M150 150c18-18 30-24 46-20M150 130c-10-14-14-26-12-40"/></g>' +
    '<g fill="#0b0316"><path d="M380 230v-44a14 14 0 0 1 28 0v44z"/><path d="M450 230v-34a12 12 0 0 1 24 0v34z"/><path d="M560 230v-50a16 16 0 0 1 32 0v50z"/><rect x="418" y="170" width="6" height="26"/><rect x="410" y="176" width="22" height="6"/><path d="M700 230v-38a13 13 0 0 1 26 0v38z"/><path d="M820 230v-30a11 11 0 0 1 22 0v30z"/><path d="M930 230v-44a14 14 0 0 1 28 0v44z"/><path d="M1400 230v-40a14 14 0 0 1 28 0v40z"/><path d="M1480 230v-30a11 11 0 0 1 22 0v30z"/></g></svg>';
  function build() {
    if (doc.getElementById('hw')) return; var h = '<div class="hw-moon"></div><div class="hw-fog"></div><div class="hw-sky">' + SKY + '</div>', i;
    for (i = 0; i < 16; i++) h += '<i class="hw-ember" style="left:' + (rf() * 100).toFixed(1) + '%;animation-duration:' + (9 + rf() * 12).toFixed(1) + 's;animation-delay:-' + (rf() * 14).toFixed(1) + 's;--dx:' + ((rf() - .5) * 120).toFixed(0) + 'px;--s:' + (3 + rf() * 4).toFixed(1) + 'px"></i>';
    for (i = 0; i < 3; i++) h += '<div class="hw-bat" style="top:' + (12 + rf() * 38).toFixed(0) + '%;animation-duration:' + (16 + rf() * 10).toFixed(1) + 's;animation-delay:-' + (rf() * 20).toFixed(1) + 's;--sc:' + (.7 + rf() * .7).toFixed(2) + '">' + BAT + '</div>';
    h += '<div class="hw-ghost g1">' + GHOST + '</div><div class="hw-ghost g2">' + GHOST + '</div>';
    h += '<div class="hw-spider" style="left:16%;--t:46px;animation-duration:5.5s"><i class="th"></i>' + SPIDER + '</div><div class="hw-spider" style="left:88%;--t:70px;animation-duration:7s;animation-delay:-2s"><i class="th"></i>' + SPIDER + '</div>';
    h += web('tl') + web('tr') + '<div class="hw-pump">' + PUMPKIN + '</div>';
    var d = doc.createElement('div'); d.id = 'hw'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = h; doc.body.appendChild(d);
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', build); else build();
})();
