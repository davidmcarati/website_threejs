/* ShowUP "Tuff" — shared mockup helpers.
   Auto-runs on load. Two jobs only:
     [data-hero]  procedural low-light room texture (stands in for photography)
     [data-qr]    deterministic pseudo-QR so a stub reads as a real credential
   Both are canvas rather than hand-authored SVG paths, per the design direction. */
(function () {
  /* Stand-in for a real photograph. Not a gradient: a lit room with depth —
     key light, haze, crowd silhouettes, vignette, grain. Deterministic per seed
     so every card looks like a different night rather than the same swatch. */
  function hero(c) {
    var x = c.getContext('2d'), W = c.width, H = c.height;
    var seed = (c.dataset.hero | 0) || 7;
    function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }

    // Warm sodium through to cool blue — nightlife runs both.
    var palettes = [
      ['#8C5A1E', '#3A2412', '#150E0A'],  // amber room
      ['#7A4530', '#33201A', '#120C0A'],  // red-lit basement
      ['#4A5C7A', '#22242E', '#0D0E12'],  // cool blue floor
      ['#96702A', '#42301A', '#160F0A'],  // golden hour / rooftop
      ['#6B3A5A', '#2C1C28', '#110C10']   // magenta wash
    ];
    var pal = palettes[Math.floor(rnd() * palettes.length)];

    var kx = 0.24 + rnd() * 0.54, ky = 0.14 + rnd() * 0.3;
    var g = x.createRadialGradient(W * kx, H * ky, 6, W * kx, H * ky, H * 1.3);
    g.addColorStop(0, pal[0]); g.addColorStop(0.34, pal[1]); g.addColorStop(1, pal[2]);
    x.fillStyle = g; x.fillRect(0, 0, W, H);

    // secondary source — a lamp, a screen, a bar back
    x.globalCompositeOperation = 'lighter';
    var sx = rnd() * W, sy = H * (0.1 + rnd() * 0.35), sr = H * (0.2 + rnd() * 0.3);
    var g2 = x.createRadialGradient(sx, sy, 2, sx, sy, sr);
    g2.addColorStop(0, 'rgba(246,178,60,.34)'); g2.addColorStop(1, 'rgba(246,178,60,0)');
    x.fillStyle = g2; x.beginPath(); x.arc(sx, sy, sr, 0, Math.PI * 2); x.fill();

    for (var i = 0; i < 4; i++) {                 // beams through haze
      x.globalAlpha = 0.05 + rnd() * 0.05;
      x.fillStyle = '#FFE7BC';
      x.save();
      x.translate(W * rnd(), H * (0.05 + rnd() * 0.4));
      x.rotate(-0.9 + rnd() * 1.8);
      x.fillRect(-W * 0.5, 0, W, H * (0.02 + rnd() * 0.05));
      x.restore();
    }
    x.globalCompositeOperation = 'source-over';
    x.globalAlpha = 1;

    // crowd: overlapping head-and-shoulder silhouettes along the bottom
    var heads = 7 + Math.floor(rnd() * 7);
    for (var k = 0; k < heads; k++) {
      var hx = rnd() * W, hr = H * (0.055 + rnd() * 0.055), hy = H * (0.72 + rnd() * 0.26);
      x.fillStyle = 'rgba(6,4,3,' + (0.45 + rnd() * 0.4).toFixed(2) + ')';
      x.beginPath(); x.arc(hx, hy, hr, 0, Math.PI * 2); x.fill();               // head
      x.beginPath();
      x.ellipse(hx, hy + hr * 2.05, hr * 1.95, hr * 1.5, 0, Math.PI, Math.PI * 2); // shoulders
      x.fill();
    }

    // vignette — photographs have corners
    var v = x.createRadialGradient(W / 2, H * 0.45, H * 0.25, W / 2, H * 0.45, H * 1.05);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.62)');
    x.fillStyle = v; x.fillRect(0, 0, W, H);

    var d = x.getImageData(0, 0, W, H), p = d.data;   // film grain
    for (var j = 0; j < p.length; j += 4) {
      var n = (Math.random() - 0.5) * 24;
      p[j] += n; p[j + 1] += n; p[j + 2] += n;
    }
    x.putImageData(d, 0, 0);
  }

  function qr(c) {
    var x = c.getContext('2d'), N = 21;
    var seed = 20260809;
    function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
    x.fillStyle = '#F0EAE2'; x.fillRect(0, 0, N, N);
    x.fillStyle = '#100C0A';
    for (var i = 0; i < N; i++) for (var j = 0; j < N; j++) if (rnd() > 0.52) x.fillRect(i, j, 1, 1);
    [[0, 0], [N - 7, 0], [0, N - 7]].forEach(function (o) {
      x.fillStyle = '#F0EAE2'; x.fillRect(o[0], o[1], 7, 7);
      x.fillStyle = '#100C0A';
      x.fillRect(o[0], o[1], 7, 1); x.fillRect(o[0], o[1] + 6, 7, 1);
      x.fillRect(o[0], o[1], 1, 7); x.fillRect(o[0] + 6, o[1], 1, 7);
      x.fillRect(o[0] + 2, o[1] + 2, 3, 3);
    });
  }

  function run() {
    document.querySelectorAll('canvas[data-hero]').forEach(hero);
    document.querySelectorAll('canvas[data-qr]').forEach(qr);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();
