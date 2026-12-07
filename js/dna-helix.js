/* ==========================================================
   dna-helix.js — animated DNA double helix (canvas)
   Used as a soft background behind the homepage hero.

   How it works:
   - Finds the element that has the attribute  data-dna-bg
   - Inserts a <canvas> inside it and draws a rotating B-DNA-like helix
   - No libraries, no images. Remove the attribute to turn it off.

   Biology details kept on purpose:
   - ~10.5 base pairs per helical turn (B-DNA)
   - the two strands are offset by ~150 degrees, so there is a
     wide (major) groove and a narrow (minor) groove
   - base pairs: A-T and G-C (each rung is two colours, one per base)
   Simplified: it is a drawing, not a structural model.
   ========================================================== */
(function () {
  'use strict';
  var host = document.querySelector('[data-dna-bg]');
  if (!host) return;

  var BP_PER_TURN = 10.5;          // base pairs per turn (B-DNA)
  var STRAND_OFFSET = 2.6;         // radians (~150 deg) -> major/minor groove
  var SPEED = 0.55;                // radians per second
  var COLORS = {
    strandA: '#2f6fed',            // sky blue
    strandB: '#12213c',            // navy
    A: '#2f6fed', T: '#8fb2f6',    // A-T rung
    G: '#12213c', C: '#56637c'     // G-C rung
  };

  // canvas + the little CSS it needs (injected, so no edit in style.css)
  var st = document.createElement('style');
  st.textContent =
    '.dna-bg-canvas{position:absolute;inset:0;width:100%;height:100%;' +
    'pointer-events:none;z-index:0;opacity:.28;' +
    '-webkit-mask-image:linear-gradient(to right,transparent 0,#000 14%,#000 86%,transparent 100%);' +
    'mask-image:linear-gradient(to right,transparent 0,#000 14%,#000 86%,transparent 100%)}';
  document.head.appendChild(st);

  var cv = document.createElement('canvas');
  cv.className = 'dna-bg-canvas';
  cv.setAttribute('aria-hidden', 'true');
  host.insertBefore(cv, host.firstChild);
  var ctx = cv.getContext('2d');

  var W = 0, H = 0, dpr = 1, phase = 0, last = 0, raf = 0, visible = true;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function resize() {
    var r = host.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  // which base pair at rung i (fixed pattern, just for the look)
  function pair(i) {
    var gc = ((i * 7 + 3) % 5) < 2;
    var flip = ((i * 3) % 2) === 0;
    var a = gc ? 'G' : 'A', b = gc ? 'C' : 'T';
    return flip ? [a, b] : [b, a];
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    var cy = H * 0.5;
    var R = Math.min(H * 0.26, 95);
    var pitch = Math.max(240, Math.min(W / 3.2, 380));
    var k = 2 * Math.PI / pitch;
    var items = [];

    function pt(x, off) {
      var th = k * x + phase + off;
      return { x: x, y: cy + R * Math.cos(th), z: Math.sin(th) };
    }

    // two strands as short segments
    var step = 5, x;
    for (x = -step; x <= W + step; x += step) {
      [[0, COLORS.strandA], [STRAND_OFFSET, COLORS.strandB]].forEach(function (s) {
        var p0 = pt(x, s[0]), p1 = pt(x + step, s[0]);
        items.push({ z: (p0.z + p1.z) / 2, x0: p0.x, y0: p0.y, x1: p1.x, y1: p1.y, c: s[1], w: 5 + 3 * ((p0.z + 1) / 2) });
      });
    }
    // base-pair rungs, one every pitch / 10.5 pixels
    var gap = pitch / BP_PER_TURN, i = 0;
    for (x = gap * 0.5; x < W; x += gap, i++) {
      var a = pt(x, 0), b = pt(x, STRAND_OFFSET), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      var p = pair(i);
      items.push({ z: a.z, x0: a.x, y0: a.y, x1: m.x, y1: m.y, c: COLORS[p[0]], w: 3.2 });
      items.push({ z: b.z, x0: b.x, y0: b.y, x1: m.x, y1: m.y, c: COLORS[p[1]], w: 3.2 });
    }
    items.sort(function (u, v) { return u.z - v.z; });   // back to front
    ctx.lineCap = 'round';
    items.forEach(function (it) {
      ctx.globalAlpha = 0.45 + 0.55 * ((it.z + 1) / 2);  // far = fainter
      ctx.strokeStyle = it.c; ctx.lineWidth = it.w;
      ctx.beginPath(); ctx.moveTo(it.x0, it.y0); ctx.lineTo(it.x1, it.y1); ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }

  function frame(t) {
    if (!visible) { raf = 0; return; }
    var dt = last ? Math.min((t - last) / 1000, 0.1) : 0;
    last = t; phase += SPEED * dt;
    draw();
    raf = requestAnimationFrame(frame);
  }
  function start() { if (!reduce && !raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } }
  function stop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }

  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(host);
  else window.addEventListener('resize', resize);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; visible ? start() : stop(); }).observe(host);
  }
  document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });

  resize();
  start();
})();
