/* Sanraphically · 404 Red Sprites (Upper-Atmospheric Plasma)
   Four-act theatrical atmospheric plasma simulation over a nocturnal blue ocean:
   Act I  (0.0-1.5s): Unearthly blue-ocean calm + first ghostly mesospheric sprite
   Act II (1.5-3.7s): Theatrical 404 alarm — ominous crimson bolt + 2.1s all-red cosmic surge + jellyfish sprite chorus
   Act III(3.7-6.2s): Physical N2 plasma decay dissolving gracefully back into soothing blue ocean calm
   Act IV (6.2s+):    Lingering wistful ocean reflections, peaceful butterfly & occasional quiet distant sprites */
(function () {
  'use strict';

  var PI = Math.PI, TAU = PI * 2;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || (function () { try { return localStorage.getItem('disp-calm') === '1'; } catch (e) { return false; } })();

  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function easeOut(x) { x = clamp(x, 0, 1); return 1 - Math.pow(1 - x, 3); }
  function easeInOut(x) { x = clamp(x, 0, 1); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function h01(n) { var s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

  var cv = document.getElementById('sprite-cv');
  if (!cv) return;
  var g = cv.getContext('2d');
  var W = 0, H = 0, DPR = 1, raf = 0;
  var t0 = performance.now();

  /* Scene state */
  var stars = [], glints = [], clouds = [], sprites = [], bolts = [], ripples = [];
  var soundOn = false, audioCtx = null;
  var surgeStart = 1.55;         // Theatrical 404 ominous crimson surge start (s)
  var surgeHoldEnd = 3.65;       // 2.1s unnatural all-red surge
  var surgeCalmEnd = 6.20;       // Smooth decay back into soothing nocturnal blue
  var surgeActive = !reduce;
  var firstGhostFired = false;
  var mainAlarmFired = false;
  var nextAmbientAt = 9.2;
  var butterfly = { x: 0.72, y: 0.76, ph: 0.8, vis: 0 };

  /* Cached organic film grain */
  var grainCv = document.createElement('canvas');
  grainCv.width = grainCv.height = 128;
  (function () {
    var gx = grainCv.getContext('2d'), im = gx.createImageData(128, 128), d = im.data;
    for (var i = 0; i < d.length; i += 4) { var v = (Math.random() * 255) | 0; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
    gx.putImageData(im, 0, 0);
  })();

  function pool(ctx, x, y, r, rgb, a) {
    if (!(r > 0.5) || !(a > 0.003)) return;
    var p = ctx.createRadialGradient(x, y, 0, x, y, r);
    p.addColorStop(0, 'rgba(' + rgb + ',' + clamp(a, 0, 1).toFixed(3) + ')');
    p.addColorStop(0.32, 'rgba(' + rgb + ',' + clamp(a * 0.52, 0, 1).toFixed(3) + ')');
    p.addColorStop(0.68, 'rgba(' + rgb + ',' + clamp(a * 0.14, 0, 1).toFixed(3) + ')');
    p.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = p;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  /* ---------------- Subtle Optional Acoustic Synthesis (Muted by Default) ---------------- */
  function playThunder(dramatic) {
    if (!soundOn) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var now = audioCtx.currentTime;
      /* Soft distant sub-bass storm rumble + ethereal glass resonance */
      var osc = audioCtx.createOscillator();
      var gn = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(dramatic ? 68 : 54, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + (dramatic ? 2.2 : 1.4));
      gn.gain.setValueAtTime(0.001, now);
      gn.gain.linearRampToValueAtTime(dramatic ? 0.12 : 0.05, now + 0.06);
      gn.gain.exponentialRampToValueAtTime(0.0001, now + (dramatic ? 2.4 : 1.5));
      osc.connect(gn); gn.connect(audioCtx.destination);
      osc.start(now); osc.stop(now + 2.5);
    } catch (e) {}
  }

  /* ---------------- Procedural Jellyfish & Carrot Red Sprite Generator ---------------- */
  function buildTendril(x0, y0, len, spread, depth, out) {
    var segs = depth === 0 ? 8 : 5;
    var pts = [[x0, y0]];
    var cx = x0, cy = y0, drift = spread * rand(0.45, 1.15);
    for (var i = 1; i <= segs; i++) {
      var u = i / segs;
      /* Natural downward dendritic flare: gentle widening near the crown, vertical trailing tips below */
      var curveWeight = Math.pow(1 - u * 0.55, 1.2);
      cx += (drift / segs) * curveWeight + Math.sin(u * PI * 2.2 + depth) * rand(1.5, 4.5) + rand(-len * 0.032, len * 0.032);
      cy += (len / segs) * rand(0.84, 1.16);
      pts.push([cx, cy]);
      if (depth < 2 && i >= 2 && i <= segs - 1 && Math.random() < (depth === 0 ? 0.62 : 0.38)) {
        buildTendril(cx, cy, len * (1 - u * 0.85) * rand(0.56, 0.86), (Math.random() < 0.5 ? -1 : 1) * rand(10, 32), depth + 1, out);
      }
    }
    out.push({ pts: pts, depth: depth, w: depth === 0 ? rand(1.15, 2.0) : (depth === 1 ? rand(0.68, 1.18) : 0.48) });
  }

  function spawnSpriteCluster(centerX, nowSec, opts) {
    opts = opts || {};
    var hy = H * 0.54;
    var dramatic = !!opts.dramatic;
    var count = opts.count || (dramatic ? (W < 680 ? 5 : 9) : (W < 680 ? 3 : 5));
    var clusterW = W * (dramatic ? (W < 680 ? 0.72 : 0.56) : (W < 680 ? 0.42 : 0.34));
    var members = [];

    for (var i = 0; i < count; i++) {
      var frac = count > 1 ? (i / (count - 1) - 0.5) : 0;
      var sx = clamp(centerX + frac * clusterW + rand(-24, 24), W * 0.08, W * 0.92);
      var bell = 1 - Math.abs(frac) * 0.58;
      var hScale = Math.min(H * 0.34, Math.max(115, H * (dramatic ? 0.27 : 0.20))) * bell * rand(0.82, 1.22);
      var coreY = hy * rand(0.26, 0.42) + Math.abs(frac) * hy * 0.14;
      var tendrils = [];
      var tCount = dramatic ? (5 + ((Math.random() * 4) | 0)) : (4 + ((Math.random() * 3) | 0));
      for (var ti = 0; ti < tCount; ti++) {
        var spread = (ti / Math.max(1, tCount - 1) - 0.5) * hScale * 0.48;
        buildTendril(sx + spread * 0.22, coreY + hScale * 0.06, hScale * rand(0.76, 1.20), spread, 0, tendrils);
      }
      members.push({
        x: sx, y: coreY, h: hScale,
        w: hScale * rand(0.28, 0.44),
        delay: Math.abs(frac) * (dramatic ? 0.18 : 0.10) + rand(0, 0.06),
        beads: (function () {
          var arr = [];
          for (var b = 0; b < 9; b++) arr.push([rand(-18, 18), rand(6, hScale * 0.68), rand(0.65, 1.8)]);
          return arr;
        })(),
        tendrils: tendrils
      });
    }

    sprites.push({
      cx: centerX,
      born: nowSec,
      dur: dramatic ? 4.4 : 2.9,
      dramatic: dramatic,
      cgFlash: 1.0,
      members: members
    });
    if (sprites.length > 4) sprites.shift();

    /* Add ocean shimmer ripple below the storm */
    ripples.push({ x: centerX, y: hy + H * rand(0.08, 0.24), born: nowSec, dur: 3.4, red: dramatic ? 1.0 : 0.55 });
    playThunder(dramatic);
  }

  function spawnOminousBolt(x0, nowSec) {
    var hy = H * 0.54;
    var pts = [];
    var steps = 22;
    var curX = x0;
    for (var i = 0; i <= steps; i++) {
      var u = i / steps;
      var y = H * 0.02 + u * (hy - H * 0.02);
      /* Gentle sweeping curve like image 2 with subtle jagged electrical kinks */
      var curve = Math.sin(u * PI * 0.85) * W * 0.032;
      var jag = (i === 0 || i === steps) ? 0 : rand(-12, 12) * Math.sin(u * PI);
      pts.push([curX + curve + jag, y]);
    }
    var forks = [];
    for (var f = 0; f < 4; f++) {
      var idx = 5 + ((Math.random() * 11) | 0);
      var fp = [pts[idx]];
      var fx = pts[idx][0], fy = pts[idx][1], dir = Math.random() < 0.5 ? -1 : 1;
      for (var k = 1; k <= 5; k++) {
        fx += dir * rand(8, 22); fy += rand(10, 24);
        fp.push([fx, fy]);
      }
      forks.push(fp);
    }
    bolts.push({ x: x0, born: nowSec, dur: 1.65, pts: pts, forks: forks });
  }

  /* Compute the unnatural all-red crimson wash level (0 = soothing nocturnal blue, 1 = full cosmic crimson surge) */
  function crimsonSurgeLevel(t) {
    if (!surgeActive || reduce) return 0;
    if (t < surgeStart) return 0;
    if (t < surgeStart + 0.14) return easeOut((t - surgeStart) / 0.14);
    if (t < surgeHoldEnd) return 0.94 + 0.06 * Math.sin((t - surgeStart) * 9.5);
    if (t < surgeCalmEnd) return 1 - easeInOut((t - surgeHoldEnd) / (surgeCalmEnd - surgeHoldEnd));
    return 0;
  }

  /* ---------------- Population & Layout ---------------- */
  function seedScene() {
    var mob = W < 680;
    var hy = H * 0.54;
    stars = [];
    for (var i = 0, n = mob ? 85 : 175; i < n; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * hy * 0.92,
        r: 0.4 + Math.pow(Math.random(), 2.3) * 1.25,
        f: rand(0.4, 1.4),
        p: rand(0, TAU),
        a: rand(0.22, 0.88)
      });
    }
    clouds = [];
    for (var c = 0; c < (mob ? 7 : 12); c++) {
      var u = c / (mob ? 6 : 11);
      clouds.push({
        x: W * (0.04 + u * 0.92),
        y: hy - H * rand(0.008, 0.055),
        rx: W * rand(0.08, 0.18),
        ry: H * rand(0.025, 0.065),
        v: rand(-2.2, 2.2)
      });
    }
    glints = [];
    for (var j = 0, gn = mob ? 170 : 380; j < gn; j++) {
      var fv = Math.pow(Math.random(), 1.35);
      var road = Math.random() < 0.68;
      var u2 = (Math.random() + Math.random() + Math.random()) / 1.5 - 1;
      glints.push({
        x: road ? W * 0.5 + u2 * W * (0.08 + fv * 0.42) : Math.random() * W,
        v: fv,
        s: (6 + fv * 26) * rand(0.55, 1.25),
        f: rand(0.45, 1.55),
        p: rand(0, TAU)
      });
    }
  }

  function resize() {
    var w = window.innerWidth, h = window.innerHeight;
    if (!w || !h) return;
    W = w; H = h;
    DPR = Math.min(window.devicePixelRatio || 1, w * h > 900000 ? 1.5 : 2);
    cv.width = Math.round(W * DPR);
    cv.height = Math.round(H * DPR);
    seedScene();
    if (reduce) {
      /* Serene static portrait for reduced-motion visitors */
      sprites = [];
      spawnSpriteCluster(W * 0.5, 0, { dramatic: true, count: W < 680 ? 4 : 7 });
      render(0.45);
    }
  }

  /* ---------------- Draw Single Red Sprite Cluster (Sky OR Mirrored Ocean Reflection) ---------------- */
  function drawSpriteCluster(ctx, sp, t, mirror, hy) {
    var age = t - sp.born;
    if (age < 0 || age > sp.dur) return;
    /* Real sprite physics: rapid incandescent ignition (~60ms) -> lingering optical afterglow decay */
    var env;
    if (reduce) env = 0.88;
    else if (age < 0.08) env = easeOut(age / 0.08);
    else if (age < (sp.dramatic ? 1.85 : 0.55)) env = 0.88 + 0.12 * Math.sin(age * 18);
    else env = Math.pow(Math.max(0, 1 - (age - (sp.dramatic ? 1.85 : 0.55)) / (sp.dur - (sp.dramatic ? 1.85 : 0.55))), 1.75);
    if (env <= 0.005) return;

    ctx.save();
    if (mirror) {
      /* True mirrored reflection distorted gently by horizontal sea swell */
      ctx.beginPath(); ctx.rect(0, hy, W, H - hy); ctx.clip();
      ctx.translate(0, hy * 2);
      ctx.scale(1, -0.78);
      ctx.globalAlpha = env * 0.42;
    } else {
      ctx.globalAlpha = env;
    }
    ctx.globalCompositeOperation = 'lighter';

    /* Broad diffuse mesospheric crimson halo cap (75-90 km, N2 first-positive red band) */
    var haloY = hy * 0.26;
    ctx.save();
    ctx.translate(sp.cx, haloY);
    ctx.scale(W * (sp.dramatic ? 0.34 : 0.22), H * (sp.dramatic ? 0.13 : 0.095));
    var capG = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1);
    capG.addColorStop(0, 'rgba(255,34,62,' + (sp.dramatic ? 0.62 : 0.42) + ')');
    capG.addColorStop(0.42, 'rgba(220,18,48,' + (sp.dramatic ? 0.36 : 0.22) + ')');
    capG.addColorStop(0.80, 'rgba(150,12,38,0.10)');
    capG.addColorStop(1, 'rgba(120,8,32,0)');
    ctx.fillStyle = capG; ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();

    /* Individual jellyfish & carrot plasma columns */
    for (var i = 0; i < sp.members.length; i++) {
      var m = sp.members[i];
      var mAge = reduce ? 0.5 : age - m.delay;
      if (mAge <= 0) continue;
      var mIn = reduce ? 1 : Math.min(1, mAge / 0.09);
      var sx = m.x + (mirror ? Math.sin(t * 2.4 + i * 1.9) * 8 : 0);

      /* Upper glowing jellyfish bell & feathery crimson-rose plume */
      ctx.save();
      ctx.translate(sx, m.y - m.h * 0.12);
      ctx.scale(m.w * 0.82, m.h * 0.48);
      var bellG = ctx.createRadialGradient(0, 0.12, 0.04, 0, 0, 1);
      bellG.addColorStop(0, 'rgba(255,204,212,' + (0.68 * mIn).toFixed(3) + ')');
      bellG.addColorStop(0.28, 'rgba(255,44,74,' + (0.66 * mIn).toFixed(3) + ')');
      bellG.addColorStop(0.65, 'rgba(198,16,52,' + (0.28 * mIn).toFixed(3) + ')');
      bellG.addColorStop(1, 'rgba(160,12,44,0)');
      ctx.fillStyle = bellG; ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();

      /* Soft misty violet-magenta plasma veil shrouding the lower dendritic streamers (like real photographs) */
      ctx.save();
      ctx.translate(sx, m.y + m.h * 0.36);
      ctx.scale(m.w * 0.68, m.h * 0.44);
      var veilG = ctx.createRadialGradient(0, -0.2, 0.05, 0, 0, 1);
      veilG.addColorStop(0, 'rgba(235,56,98,' + (0.28 * mIn).toFixed(3) + ')');
      veilG.addColorStop(0.55, 'rgba(156,48,136,' + (0.14 * mIn).toFixed(3) + ')');
      veilG.addColorStop(1, 'rgba(110,64,190,0)');
      ctx.fillStyle = veilG; ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();

      /* Incandescent vertical ionized column core */
      var colG = ctx.createLinearGradient(sx, m.y - m.h * 0.42, sx, m.y + m.h * 0.24);
      colG.addColorStop(0, 'rgba(255,48,74,0)');
      colG.addColorStop(0.45, 'rgba(255,148,166,' + (0.75 * mIn).toFixed(3) + ')');
      colG.addColorStop(0.64, 'rgba(255,232,236,' + (0.95 * mIn).toFixed(3) + ')');
      colG.addColorStop(0.82, 'rgba(255,60,92,' + (0.58 * mIn).toFixed(3) + ')');
      colG.addColorStop(1, 'rgba(210,24,70,0)');
      ctx.strokeStyle = colG;
      ctx.lineWidth = Math.max(2.2, m.w * 0.14);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, m.y - m.h * 0.42);
      ctx.lineTo(sx, m.y + m.h * 0.22);
      ctx.stroke();

      /* Downward-branching fractal tendrils: hot rose-red upper -> violet-blue lower tips (40-55 km) */
      for (var ti = 0; ti < m.tendrils.length; ti++) {
        var tr = m.tendrils[ti], pts = tr.pts;
        var yTop = pts[0][1], yBot = pts[pts.length - 1][1];
        var tg = ctx.createLinearGradient(sx, yTop, sx, yBot);
        tg.addColorStop(0, 'rgba(255,176,192,' + (0.74 * mIn).toFixed(3) + ')');
        tg.addColorStop(0.35, 'rgba(248,46,84,' + (0.64 * mIn).toFixed(3) + ')');
        tg.addColorStop(0.76, 'rgba(186,44,116,' + (0.36 * mIn).toFixed(3) + ')');
        tg.addColorStop(1, 'rgba(116,74,196,0)');
        ctx.strokeStyle = tg;
        ctx.lineWidth = tr.w * (mirror ? 1.8 : 1);
        ctx.beginPath();
        for (var k = 0; k < pts.length; k++) {
          var px2 = pts[k][0] + (mirror ? Math.sin(t * 3.1 + k * 1.4 + i) * 7 : 0);
          k ? ctx.lineTo(px2, pts[k][1]) : ctx.moveTo(px2, pts[k][1]);
        }
        ctx.stroke();
      }

      /* Tiny ionized sprite beads glowing along lower streamers */
      if (!mirror) {
        ctx.fillStyle = 'rgba(255,204,216,' + (0.65 * mIn).toFixed(3) + ')';
        for (var bi = 0; bi < m.beads.length; bi++) {
          var bd = m.beads[bi];
          ctx.beginPath(); ctx.arc(sx + bd[0], m.y + bd[1], bd[2], 0, TAU); ctx.fill();
        }
      }
    }

    /* Triggering positive cloud-to-ground (+CG) storm flash inside the lower cumulonimbus clouds */
    var flashFade = reduce ? 0.35 : Math.exp(-age * 4.5);
    if (flashFade > 0.02) {
      pool(ctx, sp.cx, hy - 8, W * 0.22, '196,216,255', flashFade * (mirror ? 0.35 : 0.72));
      pool(ctx, sp.cx, hy - 4, W * 0.08, '255,250,255', flashFade * (mirror ? 0.40 : 0.92));
    }
    ctx.restore();
  }

  /* ---------------- Draw Ominous Crimson Bolt (Theatrical 404 Alarm) ---------------- */
  function drawBolt(ctx, bt, t, hy) {
    var age = t - bt.born;
    if (age < 0 || age > bt.dur) return;
    var env = age < 0.06 ? age / 0.06 : Math.pow(Math.max(0, 1 - (age - 0.06) / (bt.dur - 0.06)), 1.85);
    var flicker = 0.78 + 0.22 * Math.sin(age * 62);
    var a = env * flicker;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    function trace(pts) {
      ctx.beginPath();
      for (var i = 0; i < pts.length; i++) i ? ctx.lineTo(pts[i][0], pts[i][1]) : ctx.moveTo(pts[i][0], pts[i][1]);
      ctx.stroke();
    }
    /* Wide crimson plasma sheath */
    ctx.strokeStyle = 'rgba(255,28,58,' + (a * 0.38).toFixed(3) + ')';
    ctx.lineWidth = 22; trace(bt.pts);
    ctx.strokeStyle = 'rgba(255,82,102,' + (a * 0.72).toFixed(3) + ')';
    ctx.lineWidth = 7.5; trace(bt.pts);
    /* Blazing incandescent rose-white core */
    ctx.strokeStyle = 'rgba(255,244,246,' + Math.min(1, a * 1.1).toFixed(3) + ')';
    ctx.lineWidth = 2.6; trace(bt.pts);

    /* Branching electrical forks */
    ctx.strokeStyle = 'rgba(255,74,104,' + (a * 0.62).toFixed(3) + ')';
    ctx.lineWidth = 1.4;
    for (var fi = 0; fi < bt.forks.length; fi++) trace(bt.forks[fi]);

    /* Horizon impact blast & crimson reflection down the ocean */
    var foot = bt.pts[bt.pts.length - 1];
    pool(ctx, foot[0], hy, W * 0.26, '255,36,64', a * 0.85);
    pool(ctx, foot[0], hy, W * 0.09, '255,232,226', a * 0.95);
    var refG = ctx.createLinearGradient(foot[0], hy, foot[0], H);
    refG.addColorStop(0, 'rgba(255,120,136,' + (a * 0.68).toFixed(3) + ')');
    refG.addColorStop(0.45, 'rgba(220,24,52,' + (a * 0.42).toFixed(3) + ')');
    refG.addColorStop(1, 'rgba(140,10,34,0)');
    ctx.fillStyle = refG;
    ctx.fillRect(foot[0] - 52, hy, 104, H - hy);
    ctx.restore();
  }

  /* ---------------- Tiny Calming White Butterfly (Emerging Once the Storm Calms) ---------------- */
  function drawButterfly(ctx, t, surge) {
    var targetVis = (t > surgeCalmEnd - 0.8 && surge < 0.15) ? 1 : 0;
    butterfly.vis += (targetVis - butterfly.vis) * 0.025;
    if (butterfly.vis < 0.02) return;
    var bx = W * butterfly.x + Math.sin(t * 0.34) * 34;
    var by = H * butterfly.y + Math.cos(t * 0.46) * 14;
    var flap = 0.28 + 0.72 * Math.abs(Math.sin(t * 3.1 + butterfly.ph));

    ctx.save();
    ctx.globalAlpha = butterfly.vis * 0.85;
    pool(ctx, bx, by, 22, '150,206,255', 0.34 * butterfly.vis);
    ctx.translate(bx, by);
    ctx.rotate(-0.22 + Math.sin(t * 0.6) * 0.12);
    ctx.fillStyle = '#edf7ff';
    /* Left & right gossamer wings */
    ctx.beginPath();
    ctx.ellipse(-4.5 * flap, -2.5, 6.2 * flap, 3.8, -0.35, 0, TAU);
    ctx.ellipse(-3.2 * flap, 2.2, 4.2 * flap, 2.6, 0.25, 0, TAU);
    ctx.ellipse(4.5 * flap, -2.5, 6.2 * flap, 3.8, 0.35, 0, TAU);
    ctx.ellipse(3.2 * flap, 2.2, 4.2 * flap, 2.6, -0.25, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  /* ---------------- Main Render Pass ---------------- */
  var lastSurgeClass = null;
  function render(t) {
    if (!W || !H) return;
    var hy = H * 0.54;
    var surge = crimsonSurgeLevel(t);

    /* Orchestrate the 4-Act dramatic arc automatically */
    if (!reduce) {
      if (!firstGhostFired && t >= 0.65) {
        firstGhostFired = true;
        spawnSpriteCluster(W * 0.62, t, { dramatic: false, count: W < 680 ? 2 : 4 });
      }
      if (!mainAlarmFired && t >= surgeStart) {
        mainAlarmFired = true;
        spawnOminousBolt(W * 0.50, t);
        spawnSpriteCluster(W * 0.50, t, { dramatic: true, count: W < 680 ? 5 : 9 });
        document.body.classList.add('is-alarm');
        setTimeout(function () { document.body.classList.remove('is-alarm'); }, 220);
      }
      if (t > nextAmbientAt) {
        nextAmbientAt = t + rand(7.5, 11.5);
        spawnSpriteCluster(W * rand(0.24, 0.76), t, { dramatic: false, count: W < 680 ? 3 : 5 });
      }
    }

    /* Update UI mood attributes smoothly (crimson alert -> soothing serene nocturnal blue) */
    var root = document.documentElement;
    var modeName = surge > 0.28 ? 'crimson' : (t > surgeCalmEnd - 0.5 || reduce ? 'calm' : 'prelude');
    if (modeName !== lastSurgeClass) {
      lastSurgeClass = modeName;
      root.dataset.mood = modeName;
      var statusEl = document.getElementById('mood-whisper');
      if (statusEl) {
        if (modeName === 'crimson') statusEl.textContent = 'MESOSPHERIC ANOMALY · 404 NOT FOUND';
        else if (modeName === 'calm') statusEl.textContent = 'The storm has settled · Click the sky to summon a quiet sprite';
        else statusEl.textContent = 'Listening above the distant storm horizon…';
      }
    }

    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;

    /* 1. Sky backdrop: Deep nocturnal sapphire ocean night, shifting smoothly into unnatural cosmic crimson during Act II */
    var skyG = g.createLinearGradient(0, 0, 0, hy);
    if (surge < 0.01) {
      skyG.addColorStop(0, '#020616');
      skyG.addColorStop(0.45, '#071336');
      skyG.addColorStop(0.78, '#102458');
      skyG.addColorStop(1, '#182f62');
    } else {
      function mixHex(a, b, u) {
        var r = Math.round(a[0] + (b[0] - a[0]) * u);
        var gr = Math.round(a[1] + (b[1] - a[1]) * u);
        var bl = Math.round(a[2] + (b[2] - a[2]) * u);
        return 'rgb(' + r + ',' + gr + ',' + bl + ')';
      }
      skyG.addColorStop(0, mixHex([2, 6, 22], [38, 2, 10], surge));
      skyG.addColorStop(0.45, mixHex([7, 19, 54], [96, 6, 22], surge));
      skyG.addColorStop(0.78, mixHex([16, 36, 88], [142, 14, 34], surge));
      skyG.addColorStop(1, mixHex([24, 47, 98], [116, 12, 28], surge));
    }
    g.fillStyle = skyG;
    g.fillRect(0, 0, W, hy + 2);

    /* Subtle mesospheric airglow & distant storm horizon light (blue-silver normally, eerie crimson during surge) */
    g.save();
    g.translate(W * 0.5, hy); g.scale(W * 0.56, hy * 0.34);
    var hzG = g.createRadialGradient(0, 0, 0.04, 0, 0, 1);
    hzG.addColorStop(0, surge > 0.1 ? 'rgba(255,68,88,' + (0.28 + 0.36 * surge).toFixed(3) + ')' : 'rgba(136,184,242,0.28)');
    hzG.addColorStop(0.55, surge > 0.1 ? 'rgba(182,22,48,' + (0.14 + 0.24 * surge).toFixed(3) + ')' : 'rgba(92,142,196,0.12)');
    hzG.addColorStop(1, 'rgba(18,34,76,0)');
    g.fillStyle = hzG; g.fillRect(-1, -1, 2, 1.05);
    g.restore();

    /* Unnatural All-Red Cosmic Nebula Veil during the 1-3 second surge (inspired by images 12 & 13) */
    if (surge > 0.02) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      pool(g, W * 0.32, H * 0.22, W * 0.42, '210,18,46', surge * 0.44);
      pool(g, W * 0.68, H * 0.30, W * 0.38, '178,12,38', surge * 0.38);
      /* Blazing scarlet flare star echoing image 12 */
      var flX = W * 0.50, flY = H * 0.24;
      pool(g, flX, flY, Math.min(W, H) * 0.24, '255,48,72', surge * 0.42);
      pool(g, flX, flY, Math.min(W, H) * 0.06, '255,220,224', surge * 0.55);
      g.restore();
    }

    /* 2. Starfield */
    for (var si = 0; si < stars.length; si++) {
      var st = stars[si];
      var tw = reduce ? 0.78 : 0.45 + 0.55 * Math.sin(t * st.f + st.p);
      g.fillStyle = surge > 0.3 ? 'rgba(255,222,228,' + (st.a * tw).toFixed(3) + ')' : 'rgba(234,244,255,' + (st.a * tw).toFixed(3) + ')';
      g.beginPath(); g.arc(st.x, st.y, st.r, 0, TAU); g.fill();
    }

    /* 3. Red Sprites in the upper mesosphere */
    for (var spI = 0; spI < sprites.length; spI++) {
      drawSpriteCluster(g, sprites[spI], t, false, hy);
    }

    /* 4. Dark distant cumulonimbus thunderhead silhouettes brooding along the ocean horizon */
    for (var ci = 0; ci < clouds.length; ci++) {
      var cl = clouds[ci];
      var cx2 = ((cl.x + t * cl.v) % (W + cl.rx * 2) + W + cl.rx * 2) % (W + cl.rx * 2) - cl.rx;
      var cg = g.createRadialGradient(cx2, cl.y, cl.ry * 0.15, cx2, cl.y, cl.rx);
      cg.addColorStop(0, surge > 0.25 ? 'rgba(26,4,10,0.88)' : 'rgba(6,12,34,0.86)');
      cg.addColorStop(0.62, surge > 0.25 ? 'rgba(34,6,14,0.52)' : 'rgba(10,18,46,0.48)');
      cg.addColorStop(1, 'rgba(10,18,46,0)');
      g.fillStyle = cg;
      g.beginPath(); g.ellipse(cx2, cl.y, cl.rx, cl.ry, 0, 0, TAU); g.fill();
    }

    /* 5. Deep Nocturnal Blue Ocean (red sprite reflections) */
    var seaG = g.createLinearGradient(0, hy, 0, H);
    if (surge < 0.01) {
      seaG.addColorStop(0, '#0a1d54');
      seaG.addColorStop(0.24, '#0f2b74');
      seaG.addColorStop(0.62, '#13378e');
      seaG.addColorStop(0.88, '#0b225e');
      seaG.addColorStop(1, '#04091a');
    } else {
      function mSea(a, b, u) {
        return 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * u) + ',' + Math.round(a[1] + (b[1] - a[1]) * u) + ',' + Math.round(a[2] + (b[2] - a[2]) * u) + ')';
      }
      seaG.addColorStop(0, mSea([10, 29, 84], [78, 8, 22], surge));
      seaG.addColorStop(0.24, mSea([15, 43, 116], [108, 12, 30], surge));
      seaG.addColorStop(0.62, mSea([19, 55, 142], [96, 10, 26], surge));
      seaG.addColorStop(0.88, mSea([11, 34, 94], [52, 6, 18], surge));
      seaG.addColorStop(1, mSea([4, 9, 26], [18, 2, 8], surge));
    }
    g.fillStyle = seaG;
    g.fillRect(0, hy, W, H - hy);

    /* Subtle horizontal ocean wave bands */
    for (var wb = 0; wb < 26; wb++) {
      var wv = Math.pow(wb / 25, 1.5), wy = hy + 4 + wv * (H - hy - 26);
      var wx = h01(wb * 5.7 + 2) * W + Math.sin(t * 0.28 + wb * 1.6) * (10 + wv * 22);
      var ww = W * (0.05 + wv * 0.13);
      var colW = surge > 0.25 ? '255,104,126' : '116,174,255';
      var wa = (0.05 + 0.08 * (1 - wv)) * (0.6 + 0.4 * Math.sin(t * 0.7 + wb));
      var wbg = g.createLinearGradient(wx - ww, wy, wx + ww, wy);
      wbg.addColorStop(0, 'rgba(' + colW + ',0)');
      wbg.addColorStop(0.5, 'rgba(' + colW + ',' + wa.toFixed(3) + ')');
      wbg.addColorStop(1, 'rgba(' + colW + ',0)');
      g.fillStyle = wbg;
      g.beginPath(); g.ellipse(wx, wy, ww, 0.8 + wv * 2.4, 0, 0, TAU); g.fill();
    }

    /* 6. Real-time mirrored Red Sprite reflections shimmering across the dark blue ocean! */
    for (var spR = 0; spR < sprites.length; spR++) {
      drawSpriteCluster(g, sprites[spR], t, true, hy);
    }

    /* 7. Luminous starlight / bioluminescent ocean glints (signature ocean.js sparkle!) */
    for (var gi = 0; gi < glints.length; gi++) {
      var gl = glints[gi];
      var aG = reduce ? 0.55 : Math.sin(t * gl.f + gl.p);
      if (aG <= 0.08) continue;
      var gy = hy + 6 + gl.v * (H - hy - 36);
      var ga = Math.pow(aG, 2.2) * (0.45 + 0.45 * gl.v);
      g.fillStyle = surge > 0.35
        ? 'rgba(255,198,206,' + (ga * 0.85).toFixed(3) + ')'
        : 'rgba(220,240,255,' + (ga * 0.82).toFixed(3) + ')';
      g.beginPath(); g.ellipse(gl.x, gy, gl.s * 0.42, Math.max(0.7, gl.s * 0.08), 0, 0, TAU); g.fill();
    }

    /* Interactive water ripples when sprites ignite */
    ripples = ripples.filter(function (rp) {
      var age = t - rp.born;
      if (age < 0 || age > rp.dur) return false;
      var u = age / rp.dur;
      var colR = rp.red > 0.5 ? '255,126,148' : '168,214,255';
      g.strokeStyle = 'rgba(' + colR + ',' + ((1 - u) * 0.45).toFixed(3) + ')';
      g.lineWidth = 1.1;
      g.beginPath(); g.ellipse(rp.x, rp.y, 18 + u * 160, 5 + u * 38, 0, 0, TAU); g.stroke();
      return true;
    });

    /* 8. Gentle dark shoreline & luminous sea-foam ribbon along the very bottom (echoing image 7!) */
    var shoreBase = H - Math.min(34, H * 0.048);
    function shoreY(x) {
      var k = x / W;
      return shoreBase + Math.sin(k * 7.2 + t * 0.32) * 6 + Math.sin(k * 15 - t * 0.18) * 2.5;
    }
    g.save();
    g.strokeStyle = surge > 0.25 ? 'rgba(255,168,184,0.42)' : 'rgba(182,222,255,0.46)';
    g.lineWidth = 10;
    g.beginPath();
    for (var sx = -8; sx <= W + 8; sx += 12) sx < 0 ? g.moveTo(sx, shoreY(sx)) : g.lineTo(sx, shoreY(sx));
    g.stroke();
    g.strokeStyle = surge > 0.25 ? 'rgba(255,226,232,0.82)' : 'rgba(240,248,255,0.85)';
    g.lineWidth = 2.6;
    g.stroke();
    g.fillStyle = '#02040d';
    g.beginPath();
    for (var sx2 = -8; sx2 <= W + 8; sx2 += 12) sx2 < 0 ? g.moveTo(sx2, shoreY(sx2) + 2) : g.lineTo(sx2, shoreY(sx2) + 2);
    g.lineTo(W + 8, H + 4); g.lineTo(-8, H + 4); g.closePath(); g.fill();
    g.restore();

    /* 9. Ominous crimson lightning bolt (drawn cleanly above clouds & ocean) */
    bolts = bolts.filter(function (bt) {
      if (t - bt.born > bt.dur) return false;
      drawBolt(g, bt, t, hy);
      return true;
    });

    /* Prune finished sprites */
    if (!reduce) sprites = sprites.filter(function (sp) { return t - sp.born <= sp.dur; });

    /* 10. Horizon hairline & calming nocturnal butterfly */
    g.strokeStyle = surge > 0.25 ? 'rgba(255,160,174,0.34)' : 'rgba(180,214,255,0.22)';
    g.lineWidth = 0.8;
    g.beginPath(); g.moveTo(0, hy); g.lineTo(W, hy); g.stroke();
    drawButterfly(g, t, surge);

    /* Subtle vignette & analog film grain */
    var vig = g.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.28, W * 0.5, H * 0.5, Math.hypot(W, H) * 0.65);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, surge > 0.25 ? 'rgba(34,0,6,0.48)' : 'rgba(2,4,14,0.46)');
    g.fillStyle = vig; g.fillRect(0, 0, W, H);

    var pat = g.createPattern(grainCv, 'repeat');
    if (pat) { g.globalAlpha = 0.032; g.fillStyle = pat; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }

  function frame() {
    raf = 0;
    if (document.hidden || reduce) return;
    var t = (performance.now() - t0) / 1000;
    render(t);
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (reduce) { render(0.45); return; }
    if (!raf && !document.hidden) raf = requestAnimationFrame(frame);
  }

  /* ---------------- Interactive Triggers ---------------- */
  function replaySurge() {
    if (reduce) {
      sprites = [];
      spawnSpriteCluster(W * rand(0.35, 0.65), 0, { dramatic: true, count: W < 680 ? 4 : 7 });
      render(0.45);
      return;
    }
    var nowSec = (performance.now() - t0) / 1000;
    surgeStart = nowSec;
    surgeHoldEnd = nowSec + 2.05;
    surgeCalmEnd = nowSec + 4.45;
    surgeActive = true;
    spawnOminousBolt(W * rand(0.36, 0.64), nowSec);
    spawnSpriteCluster(W * 0.50, nowSec, { dramatic: true, count: W < 680 ? 5 : 9 });
    document.body.classList.add('is-alarm');
    setTimeout(function () { document.body.classList.remove('is-alarm'); }, 220);
  }

  cv.addEventListener('pointerdown', function (e) {
    var r = cv.getBoundingClientRect();
    var x = e.clientX - r.left;
    var nowSec = reduce ? 0 : (performance.now() - t0) / 1000;
    spawnSpriteCluster(x, nowSec, { dramatic: false, count: W < 680 ? 3 : 6 });
    if (reduce) render(0.45);
  });

  var btnReplay = document.getElementById('btn-sprite-replay');
  if (btnReplay) btnReplay.addEventListener('click', replaySurge);

  var btnSound = document.getElementById('btn-sprite-sound');
  if (btnSound) {
    btnSound.addEventListener('click', function () {
      soundOn = !soundOn;
      btnSound.setAttribute('aria-pressed', String(soundOn));
      btnSound.textContent = soundOn ? 'Storm Audio: On' : 'Storm Audio: Off';
      if (soundOn) playThunder(false);
    });
  }

  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    else start();
  });

  resize();
  start();
})();
