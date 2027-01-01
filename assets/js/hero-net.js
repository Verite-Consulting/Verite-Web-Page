/* Floating nodes round the page headers (vanilla canvas, no library).
   Runs on every <canvas class="hero-net"> inside a .hero (homepage) or a .page-hero (subpage header),
   behind the header text. The colour and opacity are the same on every page. Subpage headers get a
   quieter version: fewer, smaller nodes and a gentler cursor pull (see the SUBTLE settings below). Phones get fewer, smaller nodes still (see PHONES).
   - Nodes are spread evenly in a band round the hero text (label, headline, subhead, buttons, process line).
     Each floats in a slow loop round its own home spot, and is pushed gently off the words.
   - Nearby nodes are joined by lines; a line that runs across the text is faded out.
   - Cursor: nodes are drawn towards the pointer, held off a small ring round it, and drift home after.
   Reduced motion: one still frame, no cursor. Touch screens: nodes drift, no pointer tracking.
   Pauses when the hero is off-screen or the tab is hidden. With JavaScript off nothing draws. */
(function () {
  var canvases = document.querySelectorAll('.hero .hero-net, .page-hero .hero-net');
  for (var ci = 0; ci < canvases.length; ci++) net(canvases[ci]);

function net(canvas) {
  if (!canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var hero = canvas.closest('.hero, .page-hero');
  var subtle = hero.classList.contains('page-hero');
  var reduceMq = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduce = !!(reduceMq && reduceMq.matches);

  var LINE = '80,119,188';    /* blue-400 */
  var NODE = '47,86,158';     /* accent, blue-500 */
  var LINK = 140;             /* max link distance, px */
  var LINE_A = 0.3;           /* line opacity at zero distance (same on every page) */
  var NODE_A = 0.45;          /* node opacity at rest (same on every page) */
  var PULL = 170;             /* cursor influence radius, px */
  var HOLD = 70;              /* inside this, nodes are pushed off the cursor */
  var MAXV = 0.55;            /* speed cap, px per frame */
  var IN = 18;                /* clear space kept round each text block, px */
  var OUT = 210;              /* outer edge of the band round the text, px */
  var DRIFT = [8, 20];        /* each node floats in a slow loop this many px round its home spot */
  var HOME = 0.0022;          /* how firmly a node returns home after the cursor moves it */
  var MAXN = 64;              /* most nodes */
  var RAD = [2, 4.2];         /* node radius range, px */
  var TEXT = '.hero__label, h1, .lede, .cta-row, .trust';   /* the words the band follows */
  if (subtle) {               /* SUBTLE: subpage headers */
    /* nodes fill the whole banner, edge to edge, keeping a clear margin (IN) round the text */
    PULL = 140; OUT = 1e9; IN = 36; MAXN = 44; RAD = [1.5, 3];
    TEXT = '.head > *';
  }

  var MINN = 10;              /* fewest nodes */
  if (window.innerWidth < 600) {   /* PHONES: fewer, smaller nodes, as they only have thin strips above and below the text */
    MAXN = subtle ? 8 : 26; MINN = 8; RAD = subtle ? [1.3, 2.6] : [1.7, 3.4];
  }

  var W = 0, H = 0, nodes = [], raf = 0, running = false, onScreen = true;
  var mouse = { x: -1e4, y: -1e4 };
  var rects = [], centre = null, out = OUT, link = LINK;   /* text blocks, their middle, and the band width in use */

  /* Measure the hero text so the band follows the real words: label, headline, subhead, buttons, process line. */
  function measure() {
    var els = hero.querySelectorAll(TEXT);
    var c = canvas.getBoundingClientRect(), x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    rects = [];
    for (var i = 0; i < els.length; i++) {
      var r = els[i].getBoundingClientRect();
      if (!r.width || !r.height) continue;
      var b = { l: r.left - c.left, t: r.top - c.top, r: r.right - c.left, b: r.bottom - c.top };
      rects.push(b);
      x0 = Math.min(x0, b.l); y0 = Math.min(y0, b.t); x1 = Math.max(x1, b.r); y1 = Math.max(y1, b.b);
    }
    centre = rects.length ? { x: (x0 + x1) / 2, y: (y0 + y1) / 2 } : null;
    out = subtle ? OUT : Math.max(70, Math.min(OUT, W * 0.15));
    link = W < 600 ? 95 : LINK;
  }
  /* Distance to the nearest text block (0 inside one), and the direction away from it. */
  function near(x, y) {
    var best = 1e9, ux = 0, uy = 0;
    for (var i = 0; i < rects.length; i++) {
      var b = rects[i];
      var dx = Math.max(b.l - x, 0, x - b.r), dy = Math.max(b.t - y, 0, y - b.b), d = Math.sqrt(dx * dx + dy * dy);
      if (d < best) {
        best = d;
        if (d > 0.001) { ux = (x < b.l ? -dx : dx) / d; uy = (y < b.t ? -dy : dy) / d; }
        else { var cx = x - (b.l + b.r) / 2, cy = y - (b.t + b.b) / 2, cl = Math.sqrt(cx * cx + cy * cy) || 1; ux = cx / cl; uy = cy / cl; }
      }
    }
    return { d: best, ux: ux, uy: uy };
  }
  /* 0 on top of text, rising to 1 once clear of it. */
  function clear(x, y) { var d = near(x, y).d; return d >= IN ? 1 : 0.08 + 0.92 * (d / IN); }

  function size() {
    var r = hero.getBoundingClientRect();
    var oldW = W, oldH = H;
    W = Math.max(1, Math.round(r.width));
    H = Math.max(1, Math.round(r.height));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    measure();
    if (!nodes.length) { seed(); return; }
    var sx = oldW ? W / oldW : 1, sy = oldH ? H / oldH : 1;   /* scale, never reshuffle */
    for (var i = 0; i < nodes.length; i++) { var o = nodes[i]; o.x *= sx; o.y *= sy; o.hx *= sx; o.hy *= sy; }
  }

  function seed() {
    nodes = [];
    if (!rects.length) return;
    var pts = [], tries = 0;
    while (pts.length < 4000 && tries++ < 40000) {           /* even sample of the band */
      var x = 6 + Math.random() * (W - 12), y = 6 + Math.random() * (H - 12), d = near(x, y).d;
      if (d > IN + 14 && d < out && y > (subtle ? 14 : 24) && y < H - (subtle ? 14 : 24)) pts.push({ x: x, y: y });
    }
    var n = subtle
      ? Math.round(Math.min(MAXN, Math.max(MINN, W * H / 11000)))          /* by banner area, so a phone header gets fewer */
      : Math.round(Math.min(MAXN, Math.max(MINN, pts.length / 90)));   /* fewer where the band is small */
    for (var i = 0; i < n && pts.length; i++) {
      /* best of a few candidates: the one furthest from nodes already placed, so they spread out */
      var pick = null, far = -1;
      for (var c = 0; c < 8; c++) {
        var p = pts[(Math.random() * pts.length) | 0], m = 1e9;
        for (var j = 0; j < nodes.length; j++) { var ex = nodes[j].x - p.x, ey = nodes[j].y - p.y; m = Math.min(m, ex * ex + ey * ey); }
        if (m > far) { far = m; pick = p; }
      }
      nodes.push({ x: pick.x, y: pick.y, hx: pick.x, hy: pick.y, vx: 0, vy: 0, r: RAD[0] + Math.random() * (RAD[1] - RAD[0]),
        a: DRIFT[0] + Math.random() * (DRIFT[1] - DRIFT[0]), ph: Math.random() * 6.283, w: 0.00025 + Math.random() * 0.0003 });
    }
  }

  function step(now) {
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      /* float round home in a slow, slightly uneven loop */
      var tx = n.hx + Math.cos(n.ph + now * n.w) * n.a, ty = n.hy + Math.sin(n.ph * 1.3 + now * n.w * 0.8) * n.a;
      n.vx += (tx - n.x) * HOME; n.vy += (ty - n.y) * HOME;
      var dx = mouse.x - n.x, dy = mouse.y - n.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < PULL && d > 0.001) {
        var f = d > HOLD ? 0.025 * (1 - d / PULL) : -0.05 * (1 - d / HOLD);
        n.vx += (dx / d) * f; n.vy += (dy / d) * f;
      }
      if (rects.length) {
        var t = near(n.x, n.y);
        if (t.d < IN) { var p = 0.12 * (1 - t.d / IN) + 0.02; n.vx += t.ux * p; n.vy += t.uy * p; }   /* off the text */
      }
      n.vx *= 0.96; n.vy *= 0.96;
      var v = Math.sqrt(n.vx * n.vx + n.vy * n.vy);
      if (v > MAXV) { n.vx = n.vx / v * MAXV; n.vy = n.vy / v * MAXV; }
      n.x += n.vx; n.y += n.vy;
      if (n.x < 0) { n.x = 0; n.vx = Math.abs(n.vx); } else if (n.x > W) { n.x = W; n.vx = -Math.abs(n.vx); }
      if (n.y < 0) { n.y = 0; n.vy = Math.abs(n.vy); } else if (n.y > H) { n.y = H; n.vy = -Math.abs(n.vy); }
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1;
    var cl = [];
    for (var c = 0; c < nodes.length; c++) cl.push(clear(nodes[c].x, nodes[c].y));
    for (var i = 0; i < nodes.length; i++) {
      var a = nodes[i];
      for (var j = i + 1; j < nodes.length; j++) {
        var b = nodes[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
        if (d2 < link * link) {
          /* fade a line that runs across text: check its ends and three points along it */
          var k = Math.min(cl[i], cl[j], clear(a.x - dx * .25, a.y - dy * .25), clear(a.x - dx * .5, a.y - dy * .5), clear(a.x - dx * .75, a.y - dy * .75));
          var alpha = (1 - Math.sqrt(d2) / link) * LINE_A * k;
          if (alpha < 0.01) continue;
          ctx.strokeStyle = 'rgba(' + LINE + ',' + alpha.toFixed(3) + ')';
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
    }
    for (var m = 0; m < nodes.length; m++) {
      var n = nodes[m];
      var mx = mouse.x - n.x, my = mouse.y - n.y, isNear = (mx * mx + my * my) < PULL * PULL;
      ctx.fillStyle = 'rgba(' + NODE + ',' + ((isNear ? 0.95 : NODE_A) * cl[m]).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(n.x, n.y, isNear ? n.r + 0.9 : n.r, 0, Math.PI * 2); ctx.fill();
    }
  }

  function frame(now) { step(now || 0); draw(); raf = requestAnimationFrame(frame); }
  function start() { if (running || reduce || !onScreen || document.hidden) return; running = true; raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { size(); draw(); }, 150);
  });

  size();
  draw();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); draw(); });

  if (reduceMq && reduceMq.addEventListener) reduceMq.addEventListener('change', function () {
    reduce = reduceMq.matches;
    if (reduce) { stop(); mouse.x = mouse.y = -1e4; draw(); } else start();
  });
  if (reduce) return;                        /* still frame, no loop, no cursor */


  var hoverable = !(window.matchMedia && window.matchMedia('(hover: none)').matches);
  if (hoverable) {
    hero.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch' || reduce) return;
      var r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    hero.addEventListener('pointerleave', function () { mouse.x = -1e4; mouse.y = -1e4; });
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      onScreen = entries[0].isIntersecting;
      if (onScreen) start(); else stop();
    }, { threshold: 0 }).observe(hero);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
  start();
}
})();
