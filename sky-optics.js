/* Sky optics: curated atmospheric & orbital light scenes with slow dual-buffer dissolves.
   Minimal, DPR-capped, zero idle CPU when on the default state. Needs sky-scenes.js first. */
(function () {
  'use strict';
  var TAU = Math.PI * 2, PI = Math.PI, Sky = window.SkyScenes, _grain = null;
  function grainTile() {
    if (_grain) return _grain;
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var gx = c.getContext('2d'), im = gx.createImageData(128, 128), d = im.data;
    for (var i = 0; i < d.length; i += 4) { var v = (Math.random() * 255) | 0; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
    gx.putImageData(im, 0, 0);
    _grain = c;
    return c;
  }

  function ease(x) { x = Math.max(0, Math.min(1, x)); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function ease5(x) { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10); }
  function h01(n) { var s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

  function sun(g, x, y, r, dark, al) {
    Sky.pool(g, x, y, r * 9, dark ? '220,224,255' : '255,244,234', .48 * al);
    Sky.pool(g, x, y, r * 3, '255,255,255', .85 * al);
    g.globalAlpha = al; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.globalAlpha = 1;
    Sky.sparkle(g, x, y, r * 3.4, .92, '#fff', .8 * al);
  }
  function tracePts(g, fn, steps, u0, u1, off) {
    g.beginPath();
    for (var k = 0; k <= steps; k++) {
      var u = u0 + (u1 - u0) * (k / steps), q = fn(u);
      var x = q[0] + (off ? q[2] * off : 0), y = q[1] + (off ? q[3] * off : 0);
      k ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  }
  function hexRgba(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a.toFixed(3) + ')';
  }
  function softCurve(g, fn, steps, color, al, lw, p) {
    if (!(p > 0) || !(al > 0)) return;
    var span = p * .5, u0 = .5 - span, u1 = .5 + span, a = fn(u0), b = fn(u1);
    var gr = g.createLinearGradient(a[0], a[1], b[0], b[1]);
    gr.addColorStop(0, hexRgba(color, 0));
    gr.addColorStop(.18, hexRgba(color, al * .72));
    gr.addColorStop(.5, hexRgba(color, al));
    gr.addColorStop(.82, hexRgba(color, al * .72));
    gr.addColorStop(1, hexRgba(color, 0));
    g.globalAlpha = 1; g.strokeStyle = gr;
    g.lineWidth = lw * 2.4; g.globalAlpha = .34; tracePts(g, fn, steps, u0, u1, 0);
    g.lineWidth = lw; g.globalAlpha = .88; tracePts(g, fn, steps, u0, u1, 0);
    g.globalAlpha = 1;
  }
  function ribbon(g, pal, fn, steps, w, al, p) {
    if (!(p > 0) || !(al > 0)) return;
    var n = pal.length, step = n > 1 ? w / (n - 1) : 0, span = p * .5, u0 = .5 - span, u1 = .5 + span;
    var p0 = fn(u0), p1 = fn(u1);
    for (var i = 0; i < n; i++) {
      var off = -w / 2 + i * step, bell = Math.sin(((i + .75) / (n + .5)) * PI);
      var a = al * (.42 + .58 * bell);
      var gr = g.createLinearGradient(p0[0] + (p0[2] || 0) * off, p0[1] + (p0[3] || 0) * off, p1[0] + (p1[2] || 0) * off, p1[1] + (p1[3] || 0) * off);
      gr.addColorStop(0, hexRgba(pal[i], 0));
      gr.addColorStop(.16, hexRgba(pal[i], a * .52));
      gr.addColorStop(.38, hexRgba(pal[i], a * .88));
      gr.addColorStop(.5, hexRgba(pal[i], a));
      gr.addColorStop(.62, hexRgba(pal[i], a * .88));
      gr.addColorStop(.84, hexRgba(pal[i], a * .52));
      gr.addColorStop(1, hexRgba(pal[i], 0));
      g.strokeStyle = gr; g.globalAlpha = 1;
      g.lineWidth = step * 2.3; g.globalAlpha = .34; tracePts(g, fn, steps, u0, u1, off);
      g.lineWidth = step * 1.45; g.globalAlpha = .68; tracePts(g, fn, steps, u0, u1, off);
    }
    g.globalAlpha = 1;
  }

  /* ---- Shared Belt of Venus (Anti-Twilight Arch + Full Moon + Serene Ocean) ---- */
  function drawBeltOfVenus(g, W, H, t, dark, p, opts) {
    if (p <= .004 || !W || !H) return;
    opts = opts || {};
    var hy = H * (opts.horizon != null ? opts.horizon : .55);
    var mx = W * .5, my = H * (opts.moonY != null ? opts.moonY : .245);
    var mr = Math.max(8, Math.min(15, H * .022)), mob = W < 680;
    g.save();
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = p;

    /* 1. Twilight sky: periwinkle dusk -> rose-pink Belt of Venus -> slate-blue Earth's shadow */
    var sg = g.createLinearGradient(0, 0, 0, hy);
    if (dark) {
      sg.addColorStop(0, '#0a1236'); sg.addColorStop(.24, '#2d2f6e'); sg.addColorStop(.48, '#a66ba6');
      sg.addColorStop(.68, '#d48ab8'); sg.addColorStop(.85, '#4c66a4'); sg.addColorStop(1, '#263a72');
    } else {
      sg.addColorStop(0, '#bdd6f5'); sg.addColorStop(.20, '#d2c2ec'); sg.addColorStop(.45, '#f2aecb');
      sg.addColorStop(.65, '#f6b8d1'); sg.addColorStop(.83, '#8eb0de'); sg.addColorStop(1, '#688ec4');
    }
    g.fillStyle = sg;
    g.fillRect(0, 0, W, hy + 2);

    /* Arched rose-pink anti-twilight radiance */
    g.save();
    g.translate(W * .5, hy * .78); g.scale(W * .82, hy * .56);
    var archG = g.createRadialGradient(0, 0, .18, 0, 0, 1);
    archG.addColorStop(0, dark ? 'rgba(232,148,200,.26)' : 'rgba(255,186,216,.44)');
    archG.addColorStop(.52, dark ? 'rgba(218,136,194,.16)' : 'rgba(250,174,210,.26)');
    archG.addColorStop(1, 'rgba(220,180,224,0)');
    g.fillStyle = archG; g.fillRect(-1, -1, 2, 2);
    g.restore();

    /* Line-free radial dome of Earth's shadow hugging the horizon + subtle low twilight cloud silhouettes */
    g.save();
    g.beginPath(); g.rect(0, 0, W, hy + 2); g.clip();
    g.translate(W * .5, hy + hy * .88); g.scale(W * .95, hy * 1.18);
    var esG = g.createRadialGradient(0, 0, .50, 0, 0, 1);
    esG.addColorStop(0, dark ? 'rgba(24,38,84,.68)' : 'rgba(84,120,180,.58)');
    esG.addColorStop(.50, dark ? 'rgba(42,60,116,.38)' : 'rgba(112,146,204,.32)');
    esG.addColorStop(.78, dark ? 'rgba(132,96,154,.14)' : 'rgba(226,162,202,.18)');
    esG.addColorStop(1, 'rgba(132,162,214,0)');
    g.fillStyle = esG; g.fillRect(-1, -1, 2, 2);
    g.restore();

    /* Whisper-fine distant horizon cloud silhouettes tucked along Earth's shadow */
    g.save();
    g.beginPath(); g.rect(0, 0, W, hy); g.clip();
    for (var hc = 0; hc < 5; hc++) {
      var hcx = W * (.10 + hc * .20) + Math.sin(t * .025 + hc * 2.1) * 14;
      var hcw = W * (.10 + .06 * h01(hc * 5.7)), hch = hy * (.016 + .012 * h01(hc * 3.1));
      var hcg = g.createRadialGradient(hcx, hy - hch * .35, 0, hcx, hy - hch * .35, hcw);
      hcg.addColorStop(0, dark ? 'rgba(22,30,68,.38)' : 'rgba(90,118,168,.24)');
      hcg.addColorStop(.65, dark ? 'rgba(26,36,78,.14)' : 'rgba(104,132,182,.09)');
      hcg.addColorStop(1, 'rgba(104,132,182,0)');
      g.fillStyle = hcg;
      g.beginPath(); g.ellipse(hcx, hy - hch * .2, hcw, hch, 0, 0, TAU); g.fill();
    }
    g.restore();

    /* 2. Subtle twilight stars & Evening Star (Venus) */
    var starN = mob ? 12 : 22;
    g.fillStyle = '#fff9f4';
    for (var si = 0; si < starN; si++) {
      var sx = h01(si * 3.17 + 1) * W, sy = H * .06 + h01(si * 7.31 + 2) * (hy * .44);
      var sa = (dark ? .55 : .32) * (.45 + .55 * Math.sin(t * (.6 + h01(si * 5.1) * .9) + si * 2.3)) * Math.max(0, 1 - sy / (hy * .52));
      if (sa < .03) continue;
      g.globalAlpha = p * sa; g.beginPath(); g.arc(sx, sy, .55 + h01(si * 9.7) * .85, 0, TAU); g.fill();
    }
    var vx = W * (mob ? .26 : .34), vy = hy * .46, vTw = .72 + .28 * Math.sin(t * 1.15);
    g.globalAlpha = p;
    Sky.pool(g, vx, vy, 12, dark ? '220,236,255' : '255,244,238', (dark ? .32 : .38) * vTw);
    Sky.sparkle(g, vx, vy, (mob ? 4.2 : 5.4) * vTw, .58, '#fffdf8', (dark ? .82 : .72) * vTw);

    /* 3. Full moon */
    Sky.pool(g, mx, my, mr * 7.2, dark ? '255,214,238' : '255,232,242', dark ? .40 : .52);
    Sky.pool(g, mx, my, mr * 2.5, '255,250,246', .78);
    g.globalAlpha = p; g.fillStyle = '#fffdf9';
    g.beginPath(); g.arc(mx, my, mr, 0, TAU); g.fill();
    g.fillStyle = dark ? 'rgba(176,166,208,.15)' : 'rgba(194,174,200,.17)';
    g.beginPath(); g.arc(mx - mr * .22, my - mr * .11, mr * .36, 0, TAU); g.fill();
    g.beginPath(); g.arc(mx + mr * .25, my + mr * .17, mr * .27, 0, TAU); g.fill();

    /* 4. Serene mirror-twilight ocean */
    var wg = g.createLinearGradient(0, hy, 0, H);
    if (dark) {
      wg.addColorStop(0, '#233468'); wg.addColorStop(.16, '#434980'); wg.addColorStop(.44, '#8b5e8a');
      wg.addColorStop(.74, '#6b4b76'); wg.addColorStop(1, '#241c40');
    } else {
      wg.addColorStop(0, '#668ac0'); wg.addColorStop(.15, '#8ca2d0'); wg.addColorStop(.42, '#d89ebd');
      wg.addColorStop(.72, '#e6afc9'); wg.addColorStop(.90, '#c799b8'); wg.addColorStop(1, '#9f82a8');
    }
    g.fillStyle = wg; g.fillRect(0, hy, W, H - hy);

    var hzG = g.createLinearGradient(0, hy - 3, 0, hy + 5);
    hzG.addColorStop(0, 'rgba(255,238,248,0)');
    hzG.addColorStop(.45, dark ? 'rgba(220,206,238,.28)' : 'rgba(255,244,250,.48)');
    hzG.addColorStop(1, 'rgba(255,238,248,0)');
    g.fillStyle = hzG; g.fillRect(0, hy - 3, W, 8);

    /* 5. Organic perspective ocean ripples */
    var ripN = mob ? 22 : 36;
    for (var ri = 0; ri < ripN; ri++) {
      var rv = Math.pow(ri / (ripN - 1), 1.55), ry = hy + 4 + rv * (H - hy - 10);
      var rx = h01(ri * 4.91 + 7) * W + Math.sin(t * (.22 + h01(ri * 2.7) * .28) + ri * 1.9) * (12 + rv * 24);
      var rw = W * (.045 + rv * .12) * (.72 + .28 * h01(ri * 8.3)), rh = .8 + rv * 3.6;
      var warm = ri % 3 !== 0, col = warm ? (dark ? '238,176,218' : '255,226,240') : (dark ? '66,86,144' : '124,154,202');
      var ra = (warm ? (dark ? .13 : .22) : (dark ? .16 : .14)) * (.55 + .45 * Math.sin(t * (.55 + (ri % 5) * .14) + ri * 2.1)) * (.9 - rv * .35);
      var rg = g.createLinearGradient(rx - rw, ry, rx + rw, ry);
      rg.addColorStop(0, 'rgba(' + col + ',0)'); rg.addColorStop(.5, 'rgba(' + col + ',' + ra.toFixed(3) + ')'); rg.addColorStop(1, 'rgba(' + col + ',0)');
      g.fillStyle = rg; g.beginPath(); g.ellipse(rx, ry, rw, rh, 0, 0, TAU); g.fill();
    }

    /* 6. Shimmering golden-rose moonlight reflection column */
    for (var r = 0; r < 24; r++) {
      var v = Math.pow(r / 23, 1.38), my2 = hy + 5 + v * (H - hy - 12);
      var spread = (12 + v * W * .115) * (.72 + .28 * Math.sin(t * .85 + r * 1.7));
      var mx2 = mx + Math.sin(t * .58 + r * 2.2) * (3.5 + v * 15);
      var shim = .26 + .74 * Math.pow(.5 + .5 * Math.sin(t * (1.0 + (r % 5) * .20) + r * 1.85), 2);
      var mrg = g.createLinearGradient(mx2 - spread, my2, mx2 + spread, my2);
      mrg.addColorStop(0, 'rgba(255,236,214,0)');
      mrg.addColorStop(.5, dark ? 'rgba(255,234,214,' + (.46 * shim).toFixed(3) + ')' : 'rgba(255,246,230,' + (.62 * shim).toFixed(3) + ')');
      mrg.addColorStop(1, 'rgba(255,236,214,0)');
      g.strokeStyle = mrg; g.lineWidth = 1.0 + v * 2.2;
      g.beginPath(); g.moveTo(mx2 - spread, my2); g.lineTo(mx2 + spread, my2); g.stroke();
    }

    /* 7. Two soft curving twilight shore swells */
    for (var sw = 0; sw < 2; sw++) {
      var cyc = ((t * .042 + sw * .5) % 1), depth = Math.pow(cyc, 1.5), wy = hy + (H - hy) * (.44 + depth * .48);
      var fadeW = Math.sin(Math.min(1, cyc / .20) * PI * .5) * Math.sin(Math.min(1, (1 - cyc) / .28) * PI * .5);
      for (var seg = 0; seg < 5; seg++) {
        var fx = W * (.08 + seg * .21 + .035 * Math.sin(sw * 2.9 + seg * 2.1 + t * .18));
        var fw = W * (.085 + .055 * h01(sw * 13 + seg * 5));
        var fy = wy + Math.sin(fx * .005 + sw * 2.4 + t * .32) * (3 + depth * 5.5);
        var fa = (dark ? .18 : .28) * fadeW * (.6 + .4 * Math.sin(t * .65 + seg * 1.8 + sw));
        var srg = g.createLinearGradient(fx - fw, fy, fx + fw, fy);
        srg.addColorStop(0, 'rgba(255,246,250,0)'); srg.addColorStop(.5, 'rgba(255,248,252,' + fa.toFixed(3) + ')'); srg.addColorStop(1, 'rgba(255,246,250,0)');
        g.fillStyle = srg; g.beginPath(); g.ellipse(fx, fy, fw, 2.2 + depth * 4.2, 0, 0, TAU); g.fill();
      }
    }

    /* 8. Seamless vertical edge feathering */
    g.globalCompositeOperation = 'destination-in';
    var mk = g.createLinearGradient(0, 0, 0, H);
    mk.addColorStop(0, 'rgba(0,0,0,0)'); mk.addColorStop(.08, 'rgba(0,0,0,.84)'); mk.addColorStop(.13, 'rgba(0,0,0,1)');
    if (opts.featherBottom) { mk.addColorStop(.86, 'rgba(0,0,0,1)'); mk.addColorStop(.94, 'rgba(0,0,0,.78)'); mk.addColorStop(1, 'rgba(0,0,0,0)'); }
    else mk.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = mk; g.fillRect(0, 0, W, H);
    g.restore();
  }

  /* ---- Photographic Ocean-Horizon Green Flash ---- */
  function drawGreenFlash(g, W, H, t, dark, p) {
    if (p <= .004 || !W || !H) return;
    var hy = H * .56, cx = W * .5, sunR = Math.max(24, Math.min(42, H * .058)), mob = W < 680;
    var cyc = (t % 8.5) / 8.5, flash = .52 + .48 * Math.exp(-Math.pow((cyc - .46) / .28, 2));
    var sunCy = hy + sunR * (.24 + .16 * Math.sin(cyc * TAU - PI * .5));

    g.save();
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = p;

    /* 1. Dusk sunset twilight sky */
    var sg = g.createLinearGradient(0, 0, 0, hy);
    if (dark) {
      sg.addColorStop(0, '#09102c'); sg.addColorStop(.26, '#232854'); sg.addColorStop(.52, '#5e3c5c');
      sg.addColorStop(.74, '#a65446'); sg.addColorStop(.90, '#c06844'); sg.addColorStop(1, '#685464');
    } else {
      sg.addColorStop(0, '#728aa8'); sg.addColorStop(.24, '#a68fa4'); sg.addColorStop(.50, '#df9a78');
      sg.addColorStop(.74, '#ee9258'); sg.addColorStop(.90, '#e07c54'); sg.addColorStop(1, '#9a8492');
    }
    g.fillStyle = sg; g.fillRect(0, 0, W, hy + 2);

    g.save(); g.translate(cx, hy); g.scale(W * .42, hy * .58);
    var dome = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    dome.addColorStop(0, dark ? 'rgba(255,142,72,.38)' : 'rgba(255,186,112,.48)');
    dome.addColorStop(.45, dark ? 'rgba(216,92,66,.16)' : 'rgba(244,136,84,.20)');
    dome.addColorStop(1, 'rgba(244,136,84,0)');
    g.fillStyle = dome; g.fillRect(-1, -1, 2, 1.05);
    g.restore();

    /* 2. Feathery 2D-radial sunset stratus cloud wisps */
    var clouds = [
      [.22, .085, .26, .46, dark ? '42,38,76' : '114,116,144', .34],
      [.30, .075, .74, .48, dark ? '54,42,78' : '140,116,136', .30],
      [.43, .062, .24, .42, dark ? '168,78,58' : '236,136,86', .36],
      [.48, .056, .76, .44, dark ? '142,68,58' : '220,124,84', .34],
      [.60, .048, .48, .60, dark ? '220,116,62' : '255,174,102', .40],
      [.70, .042, .34, .48, dark ? '248,144,68' : '255,194,114', .42],
      [.76, .038, .68, .46, dark ? '210,104,64' : '244,140,86', .34]
    ];
    for (var ci = 0; ci < clouds.length; ci++) {
      var cl = clouds[ci], cx2 = W * cl[2] + Math.sin(t * .04 + ci * 1.7) * 18;
      g.save(); g.translate(cx2, hy * cl[0]); g.scale(W * cl[3], hy * cl[1]);
      var cg = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      cg.addColorStop(0, 'rgba(' + cl[4] + ',' + cl[5] + ')');
      cg.addColorStop(.45, 'rgba(' + cl[4] + ',' + (cl[5] * .48).toFixed(3) + ')');
      cg.addColorStop(1, 'rgba(' + cl[4] + ',0)');
      g.fillStyle = cg; g.fillRect(-1, -1, 2, 2);
      g.restore();
    }

    /* 3. Molten setting sun limb + detached emerald mock-mirage ribbons clipped strictly above horizon */
    g.save();
    g.beginPath(); g.rect(0, 0, W, hy); g.clip();
    g.save(); g.translate(cx, hy); g.scale(2.4, .82);
    Sky.pool(g, 0, -sunR * .2, sunR * 2.1, '255,112,48', .44);
    g.restore();

    var sunG = g.createLinearGradient(cx, sunCy - sunR, cx, hy);
    sunG.addColorStop(0, '#ffe878'); sunG.addColorStop(.26, '#ff9836'); sunG.addColorStop(.62, '#ff5624'); sunG.addColorStop(1, '#dc2c24');
    g.fillStyle = sunG;
    g.beginPath(); g.ellipse(cx, sunCy, sunR * 1.16, sunR * .92, 0, 0, TAU); g.fill();

    /* Lateral emerald atmospheric inversion bloom (source-over keeps true green over warm coral sky) */
    var crestY = sunCy - sunR * .92;
    g.save(); g.translate(cx, Math.min(hy - 4, crestY - 1)); g.scale(mob ? 3.8 : 4.8, .54);
    var emR = sunR * (1.35 + .25 * flash), emG = g.createRadialGradient(0, 0, 0, 0, 0, emR);
    emG.addColorStop(0, 'rgba(32,236,118,' + (.74 * flash).toFixed(3) + ')');
    emG.addColorStop(.32, 'rgba(18,214,102,' + (.50 * flash).toFixed(3) + ')');
    emG.addColorStop(.68, 'rgba(14,186,92,' + (.18 * flash).toFixed(3) + ')');
    emG.addColorStop(1, 'rgba(14,186,92,0)');
    g.fillStyle = emG; g.fillRect(-emR, -emR, emR * 2, emR * 2);
    g.restore();

    /* 3 stratified detached emerald mirage slices */
    var slices = [
      [-1.8, sunR * 1.04, 2.6, .92 * flash, '18,224,104', '150,255,192'],
      [-6.2 - flash * 1.6, sunR * .84, 2.1, .94 * flash, '26,238,118', '196,255,220'],
      [-10.8 - flash * 2.8, sunR * .54, 1.5, .78 * flash, '44,244,132', '220,255,234']
    ];
    for (var si2 = 0; si2 < slices.length; si2++) {
      var sl = slices[si2];
      g.save(); g.translate(cx, Math.min(hy - 3, crestY + sl[0])); g.scale(sl[1], sl[2]);
      var slG = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      slG.addColorStop(0, 'rgba(' + sl[5] + ',' + Math.min(1, sl[3]).toFixed(3) + ')');
      slG.addColorStop(.48, 'rgba(' + sl[4] + ',' + (sl[3] * .86).toFixed(3) + ')');
      slG.addColorStop(1, 'rgba(' + sl[4] + ',0)');
      g.fillStyle = slG; g.fillRect(-1, -1, 2, 2);
      g.restore();
    }
    g.restore(); /* end sky clip */

    /* 4. Marine-sapphire ocean & sunset water reflection */
    var og = g.createLinearGradient(0, hy, 0, H);
    if (dark) { og.addColorStop(0, '#182442'); og.addColorStop(.28, '#101d3b'); og.addColorStop(.72, '#0a142d'); og.addColorStop(1, '#070d22'); }
    else { og.addColorStop(0, '#2c4166'); og.addColorStop(.26, '#1f355c'); og.addColorStop(.68, '#14274b'); og.addColorStop(1, '#0e1d3b'); }
    g.fillStyle = og; g.fillRect(0, hy, W, H - hy);

    var oRipN = mob ? 22 : 34;
    for (var oi = 0; oi < oRipN; oi++) {
      var ov = Math.pow(oi / (oRipN - 1), 1.55), oy = hy + 3 + ov * (H - hy - 8);
      var ox = h01(oi * 6.13 + 3) * W + Math.sin(t * .25 + oi * 1.6) * (10 + ov * 20), ow = W * (.04 + ov * .11);
      var oc = oi % 2 ? '118,154,198' : '22,36,68', oa = (oi % 2 ? .10 : .22) * (1 - ov * .3);
      var org = g.createLinearGradient(ox - ow, oy, ox + ow, oy);
      org.addColorStop(0, 'rgba(' + oc + ',0)'); org.addColorStop(.5, 'rgba(' + oc + ',' + oa.toFixed(3) + ')'); org.addColorStop(1, 'rgba(' + oc + ',0)');
      g.fillStyle = org; g.beginPath(); g.ellipse(ox, oy, ow, .7 + ov * 2.5, 0, 0, TAU); g.fill();
    }
    for (var gr = 0; gr < 20; gr++) {
      var gv = Math.pow(gr / 19, 1.45), gy = hy + 4 + gv * (H - hy) * .72;
      var gsp = (14 + gv * W * .09) * (.75 + .25 * Math.sin(t * .9 + gr * 1.9)), gx = cx + Math.sin(t * .6 + gr * 2.1) * (3 + gv * 12);
      var gsh = .3 + .7 * Math.pow(.5 + .5 * Math.sin(t * (1.1 + (gr % 4) * .25) + gr * 1.7), 2);
      var gCol = gr < 5 ? '122,250,178' : '255,168,108', gA = (gr < 5 ? .28 * flash : .32) * gsh * (1 - gv * .55);
      var glg = g.createLinearGradient(gx - gsp, gy, gx + gsp, gy);
      glg.addColorStop(0, 'rgba(' + gCol + ',0)'); glg.addColorStop(.5, 'rgba(' + gCol + ',' + gA.toFixed(3) + ')'); glg.addColorStop(1, 'rgba(' + gCol + ',0)');
      g.strokeStyle = glg; g.lineWidth = .9 + gv * 1.8;
      g.beginPath(); g.moveTo(gx - gsp, gy); g.lineTo(gx + gsp, gy); g.stroke();
    }
    g.strokeStyle = dark ? 'rgba(255,196,158,.24)' : 'rgba(255,214,180,.36)'; g.lineWidth = .8;
    g.beginPath(); g.moveTo(0, hy); g.lineTo(W, hy); g.stroke();

    /* 5. Clean top sky feather */
    g.globalCompositeOperation = 'destination-in';
    var mk = g.createLinearGradient(0, 0, 0, H * .12);
    mk.addColorStop(0, 'rgba(0,0,0,0)'); mk.addColorStop(.55, 'rgba(0,0,0,.86)'); mk.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = mk; g.fillRect(0, 0, W, H);
    g.restore();
  }

  /* ---- Ethereal Orbital Satellite (high-DPI vector aerospace silhouette, zero shadowBlur) ---- */
  function drawSatellite(g, opt) {
    var al = opt.alpha != null ? opt.alpha : 1;
    if (al <= .005) return;
    var x = opt.x, y = opt.y, sc = opt.scale || 1, rot = opt.rot || 0, t = opt.t || 0;
    var sunSide = opt.sunSide != null ? opt.sunSide : -1; /* -1 = sunlit from left, +1 = from right */
    var glint = opt.glint != null ? opt.glint : .5;

    g.save();
    g.globalCompositeOperation = 'source-over';

    /* 1. Optional whisper-fine cerulean nadir telemetry light thread kissing Earth's limb */
    if (opt.beamTo && opt.beamAlpha > .005) {
      var bx = opt.beamTo[0], by = opt.beamTo[1], ba = opt.beamAlpha * al;
      var nx = x - Math.sin(rot) * (14 * sc), ny = y + Math.cos(rot) * (14 * sc);
      /* Soft outer optical scatter */
      var bg = g.createLinearGradient(nx, ny, bx, by);
      bg.addColorStop(0, 'rgba(182,226,255,' + (.02 * ba).toFixed(3) + ')');
      bg.addColorStop(.45, 'rgba(168,220,255,' + (.11 * ba).toFixed(3) + ')');
      bg.addColorStop(.86, 'rgba(196,236,255,' + (.20 * ba).toFixed(3) + ')');
      bg.addColorStop(1, 'rgba(232,248,255,' + (.26 * ba).toFixed(3) + ')');
      g.strokeStyle = bg; g.lineWidth = Math.max(2.4, 4.8 * sc); g.lineCap = 'round';
      g.beginPath(); g.moveTo(nx, ny); g.lineTo(bx, by); g.stroke();
      /* Razor-crisp optical core filament */
      var cg = g.createLinearGradient(nx, ny, bx, by);
      cg.addColorStop(0, 'rgba(235,248,255,' + (.10 * ba).toFixed(3) + ')');
      cg.addColorStop(.32, 'rgba(235,248,255,' + (.56 * ba).toFixed(3) + ')');
      cg.addColorStop(.78, 'rgba(220,242,255,' + (.68 * ba).toFixed(3) + ')');
      cg.addColorStop(1, 'rgba(255,255,255,' + (.42 * ba).toFixed(3) + ')');
      g.strokeStyle = cg; g.lineWidth = Math.max(.65, .95 * sc);
      g.beginPath(); g.moveTo(nx, ny); g.lineTo(bx, by); g.stroke();
      /* Delicate luminous scatter bloom where the telemetry beam meets Earth's limb */
      Sky.pool(g, bx, by, 30 * sc, '166,216,255', .30 * ba);
      Sky.pool(g, bx, by, 11 * sc, '255,255,255', .48 * ba);
    }

    g.translate(x, y);
    g.rotate(rot);
    g.scale(sc, sc);
    g.globalAlpha = al;

    /* 2. Soft ethereal pearl-cerulean aura cradling the spacecraft */
    Sky.pool(g, 0, -2, 34, '174,214,255', .13 * al);

    /* 3. Gossamer tapered whip antennae (three delicate needles catching starlight) */
    var ant = [
      [-1.8, -10.5, -13.5, -34.5, .58],
      [-4.2, 7.2, -25.5, 20.5, .50],
      [3.4, 8.6, 11.8, 30.5, .50]
    ];
    for (var ai = 0; ai < ant.length; ai++) {
      var a = ant[ai], ag = g.createLinearGradient(a[0], a[1], a[2], a[3]);
      ag.addColorStop(0, 'rgba(244,250,255,.86)');
      ag.addColorStop(.45, 'rgba(196,226,255,.36)');
      ag.addColorStop(1, 'rgba(166,208,255,0)');
      g.strokeStyle = ag; g.lineWidth = a[4];
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[2], a[3]); g.stroke();
    }

    /* 4. Twin symmetrical 3-panel articulated solar-array wings with subtle 3D perspective & cell grid */
    var sheen = ((t * .20) % 2.6) - .8; /* slow travelling solar specular sweep */
    for (var sd = -1; sd <= 1; sd += 2) {
      var lit = (sd === sunSide);
      /* Open triangular aerospace yoke truss connecting bus to wing */
      g.strokeStyle = lit ? 'rgba(232,244,255,.78)' : 'rgba(164,198,240,.54)';
      g.lineWidth = .65;
      g.beginPath();
      g.moveTo(sd * 5.6, -4.4); g.lineTo(sd * 15.2, -2.6);
      g.moveTo(sd * 5.6, 4.2); g.lineTo(sd * 15.2, 2.2);
      g.moveTo(sd * 6.0, 0); g.lineTo(sd * 15.2, -.2);
      g.stroke();

      /* 3 articulated photovoltaic panels per wing with gentle orbital perspective sweep */
      for (var seg = 0; seg < 3; seg++) {
        var x0 = sd * (15.5 + seg * 14.2), x1 = sd * (28.5 + seg * 14.2);
        var sy0 = -Math.abs(x0) * .065, sy1 = -Math.abs(x1) * .065;
        var h0 = 6.7 - seg * .28, h1 = 6.42 - seg * .28;

        /* Wing panel trapezoid path */
        g.beginPath();
        g.moveTo(x0, sy0 - h0); g.lineTo(x1, sy1 - h1);
        g.lineTo(x1, sy1 + h1); g.lineTo(x0, sy0 + h0);
        g.closePath();

        /* Luminous sapphire-to-ice-cerulean photovoltaic shading + subtle travelling sun glint */
        var pg = g.createLinearGradient(x0, sy0 - h0, x1, sy1 + h1);
        var segU = (sd < 0 ? (2 - seg) : (3 + seg)) / 6;
        var sHit = Math.exp(-Math.pow((segU - sheen) / .24, 2)) * (.38 + .58 * glint);
        if (lit) {
          pg.addColorStop(0, '#74b0ee');
          pg.addColorStop(.48, '#3b74be');
          pg.addColorStop(1, '#1b4080');
        } else {
          pg.addColorStop(0, '#508ad4');
          pg.addColorStop(.52, '#28569c');
          pg.addColorStop(1, '#132d62');
        }
        g.fillStyle = pg; g.fill();

        /* Silky diagonal sunlit specular glint across silicon cells */
        if (sHit > .03) {
          var gg = g.createLinearGradient(x0, sy0 - h0, x1, sy1 + h1);
          gg.addColorStop(0, 'rgba(255,255,255,0)');
          gg.addColorStop(.5, 'rgba(242,250,255,' + Math.min(.84, sHit).toFixed(3) + ')');
          gg.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gg; g.fill();
        }

        /* Hair-thin photovoltaic grid lines (2 longitudinal busbars + 3 cross dividers) */
        g.strokeStyle = lit ? 'rgba(232,246,255,.52)' : 'rgba(202,228,255,.36)';
        g.lineWidth = .44;
        g.beginPath();
        for (var r = -1; r <= 1; r++) {
          var yf = r * .46;
          g.moveTo(x0, sy0 + h0 * yf); g.lineTo(x1, sy1 + h1 * yf);
        }
        for (var c = 1; c <= 2; c++) {
          var f = c / 3, cx = x0 + (x1 - x0) * f, csy = sy0 + (sy1 - sy0) * f, ch = h0 + (h1 - h0) * f;
          g.moveTo(cx, csy - ch); g.lineTo(cx, csy + ch);
        }
        g.stroke();

        /* Crisp metallic panel perimeter + sunlit top specular edge */
        g.strokeStyle = lit ? 'rgba(244,250,255,.82)' : 'rgba(204,228,255,.60)';
        g.lineWidth = .62;
        g.beginPath();
        g.moveTo(x0, sy0 - h0); g.lineTo(x1, sy1 - h1);
        g.lineTo(x1, sy1 + h1); g.lineTo(x0, sy0 + h0);
        g.closePath(); g.stroke();

        g.strokeStyle = 'rgba(255,255,255,' + (lit ? '.95' : '.68') + ')';
        g.lineWidth = .82;
        g.beginPath(); g.moveTo(x0, sy0 - h0); g.lineTo(x1, sy1 - h1); g.stroke();

        /* Hinge tie pins between segments */
        if (seg < 2) {
          var hx = x1 + sd * .6;
          g.strokeStyle = 'rgba(226,242,255,.72)'; g.lineWidth = .8;
          g.beginPath();
          g.moveTo(x1, sy1 - h1 * .62); g.lineTo(hx + sd * .6, sy1 - h1 * .62);
          g.moveTo(x1, sy1 + h1 * .62); g.lineTo(hx + sd * .6, sy1 + h1 * .62);
          g.stroke();
        }
      }
    }

    /* 5. Slender cylindrical spacecraft core bus with 3D sunlit-to-shadow titanium shading */
    var bg2 = g.createLinearGradient(sunSide * 6, 0, -sunSide * 6, 0);
    bg2.addColorStop(0, '#ffffff');
    bg2.addColorStop(.22, '#d8e9fc');
    bg2.addColorStop(.54, '#5676a8');
    bg2.addColorStop(.84, '#162342');
    bg2.addColorStop(1, '#3e68a6'); /* faint blue Earthshine rim bounce */
    g.fillStyle = bg2;
    g.beginPath();
    if (g.roundRect) g.roundRect(-5.8, -10.2, 11.6, 20.2, 2.2);
    else g.rect(-5.8, -10.2, 11.6, 20.2);
    g.fill();
    g.strokeStyle = 'rgba(232,244,255,.52)'; g.lineWidth = .55; g.stroke();

    /* Circumferential structural ribs & sunlit rim catchlight */
    g.strokeStyle = 'rgba(18,32,64,.48)'; g.lineWidth = .6;
    g.beginPath();
    g.moveTo(-5.6, -4.4); g.lineTo(5.6, -4.4);
    g.moveTo(-5.6, 3.8); g.lineTo(5.6, 3.8);
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.88)'; g.lineWidth = .85;
    g.beginPath(); g.moveTo(sunSide * 4.3, -9.2); g.lineTo(sunSide * 4.3, 8.8); g.stroke();

    /* Nadir optical instrument shroud / thruster bell pointing toward Earth */
    var ng = g.createLinearGradient(sunSide * 5, 10, -sunSide * 5, 10);
    ng.addColorStop(0, '#eef7ff'); ng.addColorStop(.45, '#5a7eb4'); ng.addColorStop(1, '#182648');
    g.fillStyle = ng;
    g.beginPath();
    g.moveTo(-3.4, 9.8); g.lineTo(3.4, 9.8); g.lineTo(5.2, 14.2); g.lineTo(-5.2, 14.2); g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(220,238,255,.55)'; g.lineWidth = .5; g.stroke();
    /* Tiny pale-cyan optical sensor lens jewel */
    var lensPulse = .68 + .32 * Math.sin(t * 1.6);
    g.fillStyle = 'rgba(204,242,255,' + (.85 * lensPulse).toFixed(3) + ')';
    g.beginPath(); g.arc(0, 14.3, 1.25, 0, TAU); g.fill();

    /* 6. Parabolic high-gain dish & tripod feed horn on zenith mast */
    g.strokeStyle = 'rgba(220,238,255,.78)'; g.lineWidth = .9;
    g.beginPath(); g.moveTo(0, -10.2); g.lineTo(1.2, -14.2); g.stroke();
    g.save();
    g.translate(1.4, -16.4); g.rotate(-.22 * -sunSide);
    /* Outer convex dish shell */
    g.fillStyle = '#243c6c';
    g.beginPath(); g.ellipse(0, .9, 9.4, 4.3, 0, 0, PI); g.fill();
    /* Inner concave sunlit parabolic reflector */
    var dg = g.createLinearGradient(sunSide * 9, -2, -sunSide * 9, 3);
    dg.addColorStop(0, '#ffffff');
    dg.addColorStop(.36, '#cde4fc');
    dg.addColorStop(.72, '#4a6fa6');
    dg.addColorStop(1, '#1d315c');
    g.fillStyle = dg;
    g.beginPath(); g.ellipse(0, 0, 9.4, 4.0, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.88)'; g.lineWidth = .72; g.stroke();
    /* Tripod feed-horn struts converging to focal apex */
    g.strokeStyle = 'rgba(232,244,255,.78)'; g.lineWidth = .48;
    g.beginPath();
    g.moveTo(-6.2, .4); g.lineTo(.4, -6.2);
    g.moveTo(6.2, .4); g.lineTo(.4, -6.2);
    g.moveTo(.2, 2.2); g.lineTo(.4, -6.2);
    g.stroke();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(.4, -6.4, 1.0, 0, TAU); g.fill();
    g.restore();

    /* 7. Delicate 4-point sunlight catchlight diamond on sunward dish rim */
    var sparkS = (5.2 + 3.0 * glint) * (.86 + .14 * Math.sin(t * 1.4));
    Sky.sparkle(g, sunSide * 5.2, -15.4, sparkS, .22, '#ffffff', (.66 + .28 * glint) * al);

    g.restore();
    g.globalAlpha = 1;
  }

  /* ---- Light-mode Kelvin–Helmholtz Wave Clouds (Silky pink clouds shearing into breaking sky-waves) ---- */
  function drawKelvinHelmholtz(g, W, H, t, dark, p, opts) {
    if (p <= .004 || !W || !H) return;
    opts = opts || {};
    var mob = W < 680;
    /* Smooth wind-shear morph: soft pink cumulus swells steepen and curl into breaking Kelvin–Helmholtz billows */
    var breath = .84 + .16 * Math.sin(t * .26 - .5);
    var shear = ease5(Math.min(1, p * 1.15)) * (opts.liveMorph ? (.46 + .54 * (.5 + .5 * Math.sin(t * .24 - .4))) : breath);
    var deckY = H * (opts.deckY != null ? opts.deckY : (mob ? .54 : .52));
    var ridgeY = H * (opts.ridgeY != null ? opts.ridgeY : (mob ? .67 : .65));

    g.save();
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = p;

    /* 1. Wyoming alpine dawn/dusk sky: soft cerulean zenith -> pearlescent lilac -> warm blush-rose backlit horizon */
    var sg = g.createLinearGradient(0, 0, 0, H);
    if (dark) {
      sg.addColorStop(0, '#10193c'); sg.addColorStop(.26, '#263468'); sg.addColorStop(.52, '#5c558c');
      sg.addColorStop(.70, '#8e6c96'); sg.addColorStop(1, '#1a2244');
    } else {
      sg.addColorStop(0, '#b5d3f2'); sg.addColorStop(.20, '#d3d7f2'); sg.addColorStop(.38, '#f1d6e8');
      sg.addColorStop(.54, '#fce1e5'); sg.addColorStop(.68, '#d4e2f3'); sg.addColorStop(1, '#dce9f7');
    }
    g.fillStyle = sg;
    g.fillRect(0, 0, W, H);

    /* Luminous backlit champagne-rose dawn wash glowing behind the breaking wave crests */
    g.save();
    g.translate(W * .50, deckY - H * .08); g.scale(W * .82, H * .36);
    var radG = g.createRadialGradient(0, 0, .05, 0, 0, 1);
    radG.addColorStop(0, dark ? 'rgba(244,174,210,.26)' : 'rgba(255,238,228,.78)');
    radG.addColorStop(.48, dark ? 'rgba(210,148,200,.14)' : 'rgba(255,198,220,.46)');
    radG.addColorStop(1, 'rgba(255,198,220,0)');
    g.fillStyle = radG; g.fillRect(-1, -1, 2, 2);
    g.restore();

    /* 2. High-altitude wind-sheared cirrus stratus bands (whisper-soft, continuous upper shear flow) */
    var streakN = mob ? 7 : 12;
    for (var si = 0; si < streakN; si++) {
      var sy = H * (.09 + (si / streakN) * .34);
      var drift = ((t * (5 + (si % 4) * 2) + h01(si * 7.3) * W) % (W * 1.5)) - W * .25;
      var sw = W * (.32 + .24 * h01(si * 4.1)), sh = H * (.009 + .016 * h01(si * 9.2));
      var warmS = si % 2 === 0;
      var colS = dark ? (warmS ? '220,182,216' : '156,178,228') : (warmS ? '255,244,242' : '242,196,220');
      var alS = (dark ? .14 : .30) * (.55 + .45 * h01(si * 2.9));
      var stg = g.createLinearGradient(drift - sw, sy, drift + sw, sy);
      stg.addColorStop(0, 'rgba(' + colS + ',0)');
      stg.addColorStop(.32, 'rgba(' + colS + ',' + (alS * .75).toFixed(3) + ')');
      stg.addColorStop(.55, 'rgba(' + colS + ',' + alS.toFixed(3) + ')');
      stg.addColorStop(1, 'rgba(' + colS + ',0)');
      g.fillStyle = stg;
      g.beginPath(); g.ellipse(drift, sy, sw, sh, -.014, 0, TAU); g.fill();
    }

    /* 3. Continuous Smooth Kelvin–Helmholtz Pink Cloud Wave Train (painted as silky fluid Bezier silhouettes,
       matching the iconic Sheridan, Wyoming wave-cloud photograph — zero segmented beads!) */
    var waveCount = mob ? 3 : 4;
    var span = W * (mob ? .38 : .295);
    var scrollX = ((t * (mob ? 6.5 : 9.0)) % span);
    var ampH = Math.min(H * .24, span * .56) * (.55 + .45 * shear);

    /* Build a single silky breaking-wave silhouette path (curling left over an open backlit trough) */
    function traceKHLayer(yOff, hScale, expandY, curlMul) {
      g.beginPath();
      var startX = (-1.6) * span + scrollX;
      g.moveTo(startX, deckY + H * .18);
      for (var wi = -1; wi <= waveCount + 1; wi++) {
        var bx = (wi - .18) * span + scrollX;
        var wMod = .88 + .18 * Math.sin(wi * 1.9 + .5);
        var wh = ampH * wMod * hScale;
        var cAmt = shear * curlMul;

        /* Wave trough (left edge of this wave cell) -> rising leeward flank -> overhanging curling crest -> hollow curl back down */
        var xTroughL = bx - span * .48;
        var yTroughL = deckY + yOff + H * .018 * Math.sin(wi * 1.4);

        /* Under-hook recess (concave wave barrel just beneath the breaking lip) */
        var xHollow = bx - span * (.16 + .06 * cAmt);
        var yHollow = deckY + yOff - wh * (.42 + .10 * cAmt) + expandY * .35;

        /* Breaking crest tip curling leftward and slightly downward like ocean surf */
        var xTip = bx - span * (.27 + .16 * cAmt);
        var yTip = deckY + yOff - wh * (.64 - .16 * cAmt) + expandY * .12;

        /* Highest smooth rounded crown of the breaking billow */
        var xApex = bx - span * (.05 + .10 * cAmt);
        var yApex = deckY + yOff - wh - expandY;

        /* Gently sloping windward back connecting down to the right trough */
        var xBack = bx + span * .26;
        var yBack = deckY + yOff - wh * .34 - expandY * .45;

        var xTroughR = bx + span * .52;
        var yTroughR = deckY + yOff + H * .018 * Math.sin((wi + 1) * 1.4);

        if (wi === -1) g.lineTo(xTroughL, yTroughL);
        /* Trace left-to-right across the curling barrel: hollow -> tip -> sweeping crown -> back -> right trough */
        g.bezierCurveTo(
          xTroughL + span * .18, yTroughL - wh * .05,
          xHollow + span * (.09 * cAmt), yHollow + wh * .26,
          xHollow, yHollow
        );
        g.bezierCurveTo(
          xHollow - span * (.08 * cAmt), yHollow - wh * .12,
          xTip + span * .05, yTip + wh * .14,
          xTip, yTip
        );
        g.bezierCurveTo(
          xTip - span * (.05 * cAmt), yTip - wh * (.22 + .10 * cAmt),
          xApex - span * .17, yApex - wh * .02,
          xApex, yApex
        );
        g.bezierCurveTo(
          xApex + span * .16, yApex + wh * .02,
          xBack - span * .08, yBack - wh * .16,
          xBack, yBack
        );
        g.bezierCurveTo(
          xBack + span * .12, yBack + wh * .16,
          xTroughR - span * .12, yTroughR - wh * .02,
          xTroughR, yTroughR
        );
      }
      g.lineTo(W + span * 1.6, deckY + H * .18);
      g.closePath();
    }

    /* Multi-pass feathered painterly cloud rendering (gives true translucent misty cloud edges with zero hard outlines) */
    g.save();
    /* Pass A: Far secondary translucent rose-lilac wave train peeking gently behind the main train */
    g.save();
    g.shadowColor = dark ? 'rgba(186,136,192,.36)' : 'rgba(255,212,228,.55)';
    g.shadowBlur = mob ? 16 : 26;
    traceKHLayer(-H * .025, .74, 8, .75);
    var farG = g.createLinearGradient(0, deckY - ampH * 1.05, 0, deckY + H * .12);
    farG.addColorStop(0, dark ? 'rgba(232,176,214,.32)' : 'rgba(255,232,238,.56)');
    farG.addColorStop(.52, dark ? 'rgba(154,124,186,.24)' : 'rgba(244,196,222,.42)');
    farG.addColorStop(1, dark ? 'rgba(84,88,142,0)' : 'rgba(214,204,236,0)');
    g.fillStyle = farG;
    g.fill();
    g.restore();

    /* Pass B: Soft backlit sunlit blush halo blooming around the main curling wave crests */
    g.save();
    g.shadowColor = dark ? 'rgba(244,188,224,.42)' : 'rgba(255,244,240,.85)';
    g.shadowBlur = mob ? 22 : 36;
    traceKHLayer(-2, 1.03, 7, 1.0);
    var haloG = g.createLinearGradient(0, deckY - ampH * 1.12, 0, deckY + H * .14);
    haloG.addColorStop(0, dark ? 'rgba(252,212,234,.36)' : 'rgba(255,248,246,.74)');
    haloG.addColorStop(.40, dark ? 'rgba(216,148,196,.28)' : 'rgba(255,204,224,.52)');
    haloG.addColorStop(1, 'rgba(210,192,232,0)');
    g.fillStyle = haloG;
    g.fill();
    g.restore();

    /* Pass C: Main volumetric pink-lavender Kelvin–Helmholtz cloud body (sunlit blush crown -> rose body -> cool shadowed base) */
    g.save();
    g.shadowColor = dark ? 'rgba(132,102,168,.46)' : 'rgba(222,182,216,.58)';
    g.shadowBlur = mob ? 12 : 18;
    traceKHLayer(0, 1.0, 0, 1.0);
    var bodyG = g.createLinearGradient(0, deckY - ampH * 1.05, 0, deckY + H * .14);
    if (dark) {
      bodyG.addColorStop(0, 'rgba(252,218,236,.84)');
      bodyG.addColorStop(.22, 'rgba(222,158,204,.78)');
      bodyG.addColorStop(.54, 'rgba(148,118,176,.74)');
      bodyG.addColorStop(.82, 'rgba(92,94,148,.58)');
      bodyG.addColorStop(1, 'rgba(66,76,126,0)');
    } else {
      bodyG.addColorStop(0, 'rgba(255,252,250,.94)');
      bodyG.addColorStop(.16, 'rgba(255,222,234,.90)');
      bodyG.addColorStop(.42, 'rgba(240,188,218,.84)');
      bodyG.addColorStop(.70, 'rgba(186,184,222,.72)');
      bodyG.addColorStop(.90, 'rgba(176,186,222,.36)');
      bodyG.addColorStop(1, 'rgba(190,204,234,0)');
    }
    g.fillStyle = bodyG;
    g.fill();
    g.restore();

    /* Pass D: Delicate sunlit ivory-rose specular rim & wispy wind-sheared spray streaming off each breaking crest */
    g.save();
    g.shadowColor = dark ? 'rgba(255,224,240,.55)' : 'rgba(255,252,248,.92)';
    g.shadowBlur = mob ? 8 : 14;
    for (var wi2 = -1; wi2 <= waveCount + 1; wi2++) {
      var bx2 = (wi2 - .18) * span + scrollX;
      var wMod2 = .88 + .18 * Math.sin(wi2 * 1.9 + .5);
      var wh2 = ampH * wMod2;
      var xTip2 = bx2 - span * (.27 + .16 * shear);
      var yTip2 = deckY - wh2 * (.64 - .16 * shear);
      var xApex2 = bx2 - span * (.05 + .10 * shear);
      var yApex2 = deckY - wh2;
      var xBack2 = bx2 + span * .24;
      var yBack2 = deckY - wh2 * .36;

      /* Sunlit crest highlight arc */
      var rimG = g.createLinearGradient(xTip2 - 12, yApex2, xBack2, yBack2);
      rimG.addColorStop(0, 'rgba(255,248,246,0)');
      rimG.addColorStop(.26, dark ? 'rgba(255,232,242,.72)' : 'rgba(255,254,252,.92)');
      rimG.addColorStop(.62, dark ? 'rgba(246,192,222,.48)' : 'rgba(255,226,236,.68)');
      rimG.addColorStop(1, 'rgba(255,226,236,0)');
      g.strokeStyle = rimG;
      g.lineWidth = mob ? 4.5 : 7.0;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(xTip2, yTip2);
      g.bezierCurveTo(xTip2 - span * (.05 * shear), yTip2 - wh2 * (.22 + .10 * shear), xApex2 - span * .17, yApex2 - wh2 * .02, xApex2, yApex2);
      g.bezierCurveTo(xApex2 + span * .15, yApex2 + wh2 * .02, xBack2 - span * .08, yBack2 - wh2 * .14, xBack2, yBack2);
      g.stroke();

      /* Fine sheared cirrus spray wisps trailing horizontally from the breaking crest */
      if (shear > .25) {
        for (var fi = 0; fi < 3; fi++) {
          var wy = yApex2 + (fi * .14 + .02) * wh2;
          var wx0 = xApex2 - span * (.06 + fi * .04);
          var wx1 = wx0 - span * (.18 + fi * .07) * shear;
          var wg = g.createLinearGradient(wx0, wy, wx1, wy + 4);
          wg.addColorStop(0, dark ? 'rgba(250,214,234,.42)' : 'rgba(255,248,250,.68)');
          wg.addColorStop(.55, dark ? 'rgba(218,162,206,.20)' : 'rgba(250,206,226,.34)');
          wg.addColorStop(1, 'rgba(250,206,226,0)');
          g.strokeStyle = wg;
          g.lineWidth = Math.max(1.4, (3.4 - fi * .8) * (mob ? .8 : 1));
          g.beginPath();
          g.moveTo(wx0, wy);
          g.quadraticCurveTo((wx0 + wx1) * .5, wy - wh2 * .05, wx1, wy + wh2 * (.03 + fi * .02));
          g.stroke();
        }
      }
    }
    g.restore();
    g.restore();

    /* 4. Soft translucent atmospheric haze separating the pink wave deck from the alpine ridges */
    var mistG = g.createLinearGradient(0, deckY - H * .02, 0, ridgeY + H * .06);
    mistG.addColorStop(0, 'rgba(255,232,242,0)');
    mistG.addColorStop(.52, dark ? 'rgba(84,88,142,.36)' : 'rgba(232,232,248,.58)');
    mistG.addColorStop(1, 'rgba(224,232,248,0)');
    g.fillStyle = mistG;
    g.fillRect(0, deckY - H * .02, W, ridgeY - deckY + H * .08);

    /* 5. Atmospheric-perspective Wyoming alpine mountain ridges (multi-octave natural mountain silhouettes) */
    function drawRidge(yBase, amp, freq, phase, colTop, colBot) {
      var rg = g.createLinearGradient(0, yBase - amp * 1.2, 0, H);
      rg.addColorStop(0, colTop); rg.addColorStop(.48, colBot); rg.addColorStop(1, colBot);
      g.fillStyle = rg;
      g.beginPath();
      g.moveTo(-4, H + 4);
      var stepX = Math.max(4, Math.round(W / 180));
      for (var rx = -4; rx <= W + stepX; rx += stepX) {
        var u = rx / W;
        /* Ridged multi-octave alpine noise: sharp mountain crests & gentle saddles */
        var h = (1 - Math.abs(Math.sin(u * freq + phase))) * amp * .56
              + Math.sin(u * freq * 1.9 + phase * 1.3) * amp * .22
              + (1 - Math.abs(Math.sin(u * freq * 4.3 + phase * 2.1))) * amp * .14
              + Math.sin(u * freq * 9.7 + phase * .7) * amp * .05;
        g.lineTo(rx, yBase - h);
      }
      g.lineTo(W + stepX, H + 4); g.closePath(); g.fill();
    }
    /* Distant misty blue-periwinkle peaks */
    drawRidge(ridgeY + H * .01, H * .085, 3.8, 1.15,
      dark ? 'rgba(58,72,124,.72)' : 'rgba(146,172,216,.66)',
      dark ? 'rgba(34,46,90,.82)' : 'rgba(122,150,200,.76)');
    /* Mid-ground alpine ridge */
    drawRidge(ridgeY + H * .065, H * .072, 2.9, 3.45,
      dark ? 'rgba(36,48,92,.88)' : 'rgba(100,130,182,.82)',
      dark ? 'rgba(22,32,68,.95)' : 'rgba(76,106,160,.90)');

    /* 6. Silky continuous luminous valley-fog ribbon drifting gently across the foothills (Wyoming valley mist) */
    g.save();
    var fogTop = ridgeY + H * .085;
    var fogG = g.createLinearGradient(0, fogTop - H * .04, 0, H);
    if (dark) {
      fogG.addColorStop(0, 'rgba(176,196,236,0)');
      fogG.addColorStop(.28, 'rgba(156,178,224,.28)');
      fogG.addColorStop(.58, 'rgba(92,114,172,.38)');
      fogG.addColorStop(1, 'rgba(24,36,74,.86)');
    } else {
      fogG.addColorStop(0, 'rgba(255,250,254,0)');
      fogG.addColorStop(.24, 'rgba(252,248,254,.76)');
      fogG.addColorStop(.48, 'rgba(222,234,250,.72)');
      fogG.addColorStop(.78, 'rgba(182,208,240,.82)');
      fogG.addColorStop(1, 'rgba(156,188,228,.88)');
    }
    g.shadowColor = dark ? 'rgba(148,170,224,.30)' : 'rgba(255,250,254,.75)';
    g.shadowBlur = mob ? 14 : 22;
    g.fillStyle = fogG;
    g.beginPath();
    g.moveTo(-10, H + 10);
    for (var fx = -10; fx <= W + 16; fx += 14) {
      var fu = fx / W;
      var fy = fogTop + Math.sin(fu * 5.2 + t * .12) * H * .018 + Math.sin(fu * 11.4 - t * .08) * H * .008;
      g.lineTo(fx, fy);
    }
    g.lineTo(W + 16, H + 10); g.closePath(); g.fill();
    g.restore();

    /* Subtle edge feathering so the scene melts seamlessly into the page or footer */
    g.globalCompositeOperation = 'destination-in';
    var mk = g.createLinearGradient(0, 0, 0, H);
    mk.addColorStop(0, 'rgba(0,0,0,0)'); mk.addColorStop(.09, 'rgba(0,0,0,.86)'); mk.addColorStop(.15, 'rgba(0,0,0,1)');
    if (opts.featherBottom) { mk.addColorStop(.85, 'rgba(0,0,0,1)'); mk.addColorStop(.94, 'rgba(0,0,0,.76)'); mk.addColorStop(1, 'rgba(0,0,0,0)'); }
    else mk.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = mk; g.fillRect(0, 0, W, H);
    g.restore();
  }

  /* ---- Shared Earth's Limb + Orbital Sunrise Flare + Crescent Moon + Gliding Satellite ---- */
  function drawOrbitalLimb(g, W, H, t, dark, p, opts) {
    if (p <= .004 || !W || !H) return;
    opts = opts || {};
    var mob = W < 680;
    /* Exact circular limb geometry: apex at upper-left flare (fx, fy), sweeping diagonally to lower-right */
    var fx = W * (mob ? .21 : .195);
    var fy = H * (mob ? .50 : .485);
    var x1 = W * .99, y1 = H * (mob ? .69 : .77);
    var dx = x1 - fx, dy = y1 - fy;
    var R = (dx * dx + dy * dy) / (2 * dy);
    var Cx = fx, Cy = fy + R;
    var atm = Math.max(28, Math.min(54, H * .088));
    function limbY(x) { var d = x - Cx; return Cy - Math.sqrt(Math.max(1, R * R - d * d)); }

    g.save();
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = p;

    /* 1. Pure deep space void (~90% stark black restraint) */
    g.fillStyle = '#02030a';
    g.fillRect(0, 0, W, H);

    /* 2. Soft wide outer atmospheric cerulean scatter concentrated around the sunrise limb */
    var outerR = R + atm * 2.15;
    var og = g.createRadialGradient(Cx, Cy, R - 1, Cx, Cy, outerR);
    og.addColorStop(0, 'rgba(130,192,255,.32)');
    og.addColorStop(.26, 'rgba(66,136,236,.16)');
    og.addColorStop(.58, 'rgba(24,58,136,.05)');
    og.addColorStop(1, 'rgba(2,3,10,0)');
    g.fillStyle = og;
    g.beginPath(); g.arc(Cx, Cy, outerR, PI * 1.18, PI * 1.88); g.lineTo(Cx, Cy); g.closePath(); g.fill();

    /* 3. Exact 5-stage physical Rayleigh atmospheric gradient from planet outward:
       warm white cloud-deck -> pale powder-blue/cyan -> narrow luminous cerulean -> ultramarine/navy -> black */
    var bandR = R + atm * 1.38;
    var rg = g.createRadialGradient(Cx, Cy, R - 2.5, Cx, Cy, bandR);
    rg.addColorStop(0, 'rgba(255,252,244,0)');
    rg.addColorStop(.048, 'rgba(255,253,248,1)');
    rg.addColorStop(.125, 'rgba(218,242,255,.94)');
    rg.addColorStop(.235, 'rgba(98,176,250,.82)');
    rg.addColorStop(.375, 'rgba(48,112,216,.40)');
    rg.addColorStop(.545, 'rgba(18,44,114,.15)');
    rg.addColorStop(.76, 'rgba(6,14,44,.04)');
    rg.addColorStop(1, 'rgba(2,3,10,0)');
    g.fillStyle = rg;
    g.beginPath(); g.arc(Cx, Cy, bandR, PI * 1.18, PI * 1.88); g.lineTo(Cx, Cy); g.closePath(); g.fill();

    /* Optional whisper-thin warm amber-peach sunrise layer tucked just under the cerulean near the flare */
    var sunSpan = W * (mob ? .20 : .15);
    var wg = g.createLinearGradient(fx - sunSpan, fy, fx + sunSpan * 1.4, fy + 8);
    wg.addColorStop(0, 'rgba(255,196,146,0)');
    wg.addColorStop(.38, 'rgba(255,204,158,.24)');
    wg.addColorStop(.62, 'rgba(255,186,136,.16)');
    wg.addColorStop(1, 'rgba(255,186,136,0)');
    g.strokeStyle = wg; g.lineWidth = 3.2;
    g.beginPath(); g.arc(Cx, Cy, R + 1.8, PI * 1.38, PI * 1.62); g.stroke();

    /* 4. Crisp sunlit grazing cloud-deck core arc (white -> #9db8e8 -> transparent along length) */
    var lg = g.createLinearGradient(0, fy, W * .98, y1);
    lg.addColorStop(0, 'rgba(222,240,255,.72)');
    lg.addColorStop(.19, 'rgba(255,255,255,1)');
    lg.addColorStop(.46, 'rgba(186,216,250,.88)');
    lg.addColorStop(.72, 'rgba(110,154,224,.56)');
    lg.addColorStop(.90, 'rgba(56,96,178,.22)');
    lg.addColorStop(1, 'rgba(20,40,98,0)');
    g.strokeStyle = lg; g.lineWidth = 3.2;
    g.beginPath(); g.arc(Cx, Cy, R + .4, PI * 1.24, PI * 1.84); g.stroke();
    g.strokeStyle = lg; g.lineWidth = 1.15;
    g.beginPath(); g.arc(Cx, Cy, R + 1.0, PI * 1.24, PI * 1.80); g.stroke();

    /* 5. Solid dark Earth silhouette masking inside R — pure velvety void with a single soft inner atmospheric hug */
    g.save();
    g.beginPath(); g.arc(Cx, Cy, R - .3, 0, TAU); g.clip();
    var eg = g.createLinearGradient(0, fy, 0, H);
    eg.addColorStop(0, '#02040b');
    eg.addColorStop(.14, '#010207');
    eg.addColorStop(1, '#000000');
    g.fillStyle = eg; g.fillRect(0, 0, W, H);
    /* Whisper-soft sunlit cloud-deck grazing glow hugging just 0..5px inside the bright limb (zero double-line edge) */
    var inG = g.createRadialGradient(Cx, Cy, R - 6.5, Cx, Cy, R);
    inG.addColorStop(0, 'rgba(140,184,238,0)');
    inG.addColorStop(.55, 'rgba(182,216,252,.11)');
    inG.addColorStop(1, 'rgba(255,252,248,.34)');
    g.fillStyle = inG;
    g.beginPath(); g.arc(Cx, Cy, R, PI * 1.24, PI * 1.82); g.lineTo(Cx, Cy); g.closePath(); g.fill();
    g.restore();

    /* 6. Orbital night terminator veil: tapers the right limb smoothly into pure space black */
    var tg = g.createLinearGradient(W * .42, 0, W, 0);
    tg.addColorStop(0, 'rgba(2,3,10,0)');
    tg.addColorStop(.44, 'rgba(2,3,10,.30)');
    tg.addColorStop(.76, 'rgba(2,3,10,.76)');
    tg.addColorStop(.95, 'rgba(2,3,10,.96)');
    tg.addColorStop(1, 'rgba(2,3,10,1)');
    g.fillStyle = tg; g.fillRect(0, 0, W, H);

    /* 7. Very sparse, dim deep-space stars above the limb (camera exposed for bright Earth) */
    var starN = mob ? 14 : 24;
    g.fillStyle = '#eef5ff';
    for (var si = 0; si < starN; si++) {
      var stx = h01(si * 4.31 + 2.7) * W, sty = h01(si * 9.17 + 1.3) * H * .72;
      if (sty > limbY(stx) - 22) continue;
      if (Math.hypot(stx - fx, sty - fy) < 70) continue;
      var sta = (.07 + .16 * h01(si * 5.7)) * (.62 + .38 * Math.sin(t * (.45 + h01(si * 2.9) * .8) + si * 3.1));
      g.globalAlpha = p * sta;
      g.beginPath(); g.arc(stx, sty, .42 + h01(si * 7.1) * .55, 0, TAU); g.fill();
    }
    g.globalAlpha = p;

    /* 8. Tiny, jewel-crisp Crescent Moon poised above the curving atmospheric limb (ISS moonrise view) */
    var mx = W * (mob ? .67 : .635);
    var my = limbY(mx) - H * (mob ? .13 : .15);
    var mr = Math.max(6.0, Math.min(9.2, H * .015));
    var ma = Math.atan2(fy - my, fx - mx); /* true sunlight direction from orbital sunrise flare */
    Sky.pool(g, mx, my, mr * 2.8, '190,220,255', .15 * p);
    g.save();
    g.translate(mx, my); g.rotate(ma);
    /* Whisper-faint earthshine on unlit lunar hemisphere */
    g.fillStyle = 'rgba(154,188,236,.07)';
    g.beginPath(); g.arc(0, 0, mr * .96, 0, TAU); g.fill();
    /* Crisp sunlit thin fingernail crescent facing the flare (+x after rotate(ma)) */
    var r1 = mr, r2 = mr * .95, dd = mr * .22;
    var ix = (r2 * r2 - r1 * r1 - dd * dd) / (2 * dd);
    var iy = Math.sqrt(Math.max(0, r1 * r1 - ix * ix));
    var a1 = Math.atan2(iy, ix), a2 = Math.atan2(iy, ix + dd);
    g.fillStyle = '#f8fbff';
    g.beginPath(); g.arc(0, 0, r1, -a1, a1, false); g.arc(-dd, 0, r2, a2, -a2, true); g.closePath(); g.fill();
    g.restore();

    /* 9. Ethereal Orbital Satellite gliding serenely along a concentric Keplerian arc above Earth's limb */
    var orbAlt = H * (mob ? .20 : .22), Rorb = R + orbAlt;
    var uOrb = ((t / 34) + .38) % 1;
    var satX = W * (-.08 + 1.16 * uOrb), dsat = satX - Cx;
    var satY = Cy - Math.sqrt(Math.max(1, Rorb * Rorb - dsat * dsat));
    var satFade = Math.min(1, uOrb / .09, (1 - uOrb) / .09);
    var nadirAng = Math.atan2(Cy - satY, Cx - satX);
    var satRot = nadirAng - PI / 2;
    var distC = Math.hypot(satX - Cx, satY - Cy) || 1;
    var beamX = Cx + ((satX - Cx) / distC) * R;
    var beamY = Cy + ((satY - Cy) / distC) * R;
    var beamEnv = Math.sin(Math.max(0, Math.min(1, (uOrb - .12) / .76)) * PI);
    var sunProx = Math.exp(-Math.pow((satX - fx) / (W * .36), 2));
    var satSc = Math.max(.66, Math.min(1.04, Math.min(W / 1280, H / 540) * .96));
    drawSatellite(g, {
      x: satX, y: satY, scale: satSc, rot: satRot, t: t,
      sunSide: satX >= fx ? -1 : 1,
      glint: .32 + .68 * sunProx,
      alpha: satFade * p,
      beamTo: [beamX, beamY],
      beamAlpha: beamEnv * .62
    });

    /* 10. Left-anchored Orbital Sunrise Flare: 1px faded crosshairs + faint diffraction ring + blazing core */
    var fp = .88 + .12 * Math.sin(t * .65); /* serene slow 0.85..1 pulse */
    var ringR = Math.max(17, Math.min(25, H * .038));
    var coreR = Math.max(6.5, Math.min(10.5, H * .016));

    /* Vertical 1px diffraction spike (faded cleanly at ends, ~86% peak opacity) */
    var vg = g.createLinearGradient(fx, 0, fx, H);
    vg.addColorStop(0, 'rgba(196,222,255,0)');
    vg.addColorStop(Math.max(.04, fy / H - .32), 'rgba(214,234,255,' + (.34 * fp).toFixed(3) + ')');
    vg.addColorStop(fy / H, 'rgba(255,255,255,' + (.88 * fp).toFixed(3) + ')');
    vg.addColorStop(Math.min(.96, fy / H + .32), 'rgba(214,234,255,' + (.32 * fp).toFixed(3) + ')');
    vg.addColorStop(1, 'rgba(196,222,255,0)');
    g.strokeStyle = vg; g.lineWidth = 1;
    g.beginPath(); g.moveTo(fx, 0); g.lineTo(fx, H); g.stroke();
    /* Soft bloom hugging the flare on the vertical spike */
    var vbg = g.createLinearGradient(fx, fy - 110, fx, fy + 110);
    vbg.addColorStop(0, 'rgba(210,234,255,0)'); vbg.addColorStop(.5, 'rgba(236,246,255,' + (.20 * fp).toFixed(3) + ')'); vbg.addColorStop(1, 'rgba(210,234,255,0)');
    g.strokeStyle = vbg; g.lineWidth = 3.2;
    g.beginPath(); g.moveTo(fx, fy - 110); g.lineTo(fx, fy + 110); g.stroke();

    /* Horizontal 1px diffraction spike (slightly dimmer than vertical, crisp sweep across frame) */
    var hg = g.createLinearGradient(0, fy, W, fy);
    hg.addColorStop(0, 'rgba(196,222,255,0)');
    hg.addColorStop(Math.max(.04, fx / W - .10), 'rgba(222,238,255,' + (.42 * fp).toFixed(3) + ')');
    hg.addColorStop(fx / W, 'rgba(255,255,255,' + (.78 * fp).toFixed(3) + ')');
    hg.addColorStop(Math.min(.92, fx / W + .38), 'rgba(218,236,255,' + (.40 * fp).toFixed(3) + ')');
    hg.addColorStop(.92, 'rgba(196,220,255,' + (.16 * fp).toFixed(3) + ')');
    hg.addColorStop(1, 'rgba(182,210,255,0)');
    g.strokeStyle = hg; g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, fy); g.lineTo(W, fy); g.stroke();
    var hbg = g.createLinearGradient(fx - 95, fy, fx + 95, fy);
    hbg.addColorStop(0, 'rgba(210,234,255,0)'); hbg.addColorStop(.5, 'rgba(236,246,255,' + (.15 * fp).toFixed(3) + ')'); hbg.addColorStop(1, 'rgba(210,234,255,0)');
    g.strokeStyle = hbg; g.lineWidth = 2.6;
    g.beginPath(); g.moveTo(fx - 95, fy); g.lineTo(fx + 95, fy); g.stroke();

    /* Faint circular lens diffraction ring around the solar flare */
    g.strokeStyle = 'rgba(184,216,255,' + (.11 * fp).toFixed(3) + ')'; g.lineWidth = 3.2;
    g.beginPath(); g.arc(fx, fy, ringR, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(232,244,255,' + (.26 * fp).toFixed(3) + ')'; g.lineWidth = .85;
    g.beginPath(); g.arc(fx, fy, ringR, 0, TAU); g.stroke();

    /* Radial bloom (~44-56px) + blazing 8-12px white core */
    Sky.pool(g, fx, fy, ringR * 2.35, '166,210,255', .32 * fp * p);
    Sky.pool(g, fx, fy, ringR * 1.15, '234,246,255', .72 * fp * p);
    var fc = g.createRadialGradient(fx, fy, 0, fx, fy, coreR * 1.5);
    fc.addColorStop(0, '#ffffff');
    fc.addColorStop(.44, 'rgba(255,255,255,' + (.96 * fp).toFixed(3) + ')');
    fc.addColorStop(.76, 'rgba(220,238,255,' + (.38 * fp).toFixed(3) + ')');
    fc.addColorStop(1, 'rgba(180,214,255,0)');
    g.fillStyle = fc; g.beginPath(); g.arc(fx, fy, coreR * 1.5, 0, TAU); g.fill();
    Sky.sparkle(g, fx, fy, coreR * 2.1, .28, '#ffffff', .52 * fp * p, PI / 4);

    /* 11. Subtle radial corner vignette & ultra-fine cached analog film grain */
    var vig = g.createRadialGradient(W * .42, H * .50, Math.min(W, H) * .28, W * .50, H * .50, Math.hypot(W, H) * .64);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(.72, 'rgba(0,0,0,.16)');
    vig.addColorStop(1, 'rgba(0,0,0,.48)');
    g.fillStyle = vig; g.fillRect(0, 0, W, H);

    var pat = g.createPattern(grainTile(), 'repeat');
    if (pat) { g.globalAlpha = .034 * p; g.fillStyle = pat; g.fillRect(0, 0, W, H); g.globalAlpha = p; }

    /* 12. Optional soft edge feathering (top in footer, top+bottom in Night mode standalone band) */
    if (opts.featherTop || opts.featherBottom) {
      g.globalCompositeOperation = 'destination-in';
      var fm = g.createLinearGradient(0, 0, 0, H);
      if (opts.featherTop) { fm.addColorStop(0, 'rgba(0,0,0,0)'); fm.addColorStop(.06, 'rgba(0,0,0,.85)'); fm.addColorStop(.12, 'rgba(0,0,0,1)'); }
      else fm.addColorStop(0, 'rgba(0,0,0,1)');
      if (opts.featherBottom) { fm.addColorStop(.88, 'rgba(0,0,0,1)'); fm.addColorStop(.95, 'rgba(0,0,0,.78)'); fm.addColorStop(1, 'rgba(0,0,0,0)'); }
      else fm.addColorStop(1, 'rgba(0,0,0,1)');
      g.fillStyle = fm; g.fillRect(0, 0, W, H);
    }
    g.restore();
  }

  /* ---- Dedicated Minimalist Scene: Antarctic Aurora Fleeing from Sunrise (ESA / Alexander Gerst, 2014) ----
     Pure, quiet, uncluttered orbital stillness: vast starry night, Earth's gentle dark silhouette, subtle 5-layer
     atmosphere (orange troposphere w/ cloud silhouettes -> white-blue stratosphere -> rose-pink mesosphere ->
     hair-thin 100 km orange/green airglow line), and ONE solitary, gossamer emerald-to-crimson aurora veil
     drifting peacefully eastward away from approaching dawn. */
  function drawAntarcticAurora(g, W, H, t, dark, p, opts) {
    if (p <= .004 || !W || !H) return;
    opts = opts || {};
    var mob = W < 680;
    var drift = t * .028;

    /* Quiet, sweeping ISS limb curve — uncluttered wide space above */
    var apexX = W * (mob ? .44 : .42);
    var apexY = H * (mob ? .70 : .71);
    var dropY = H * (mob ? .085 : .105);
    var halfW = W * .58;
    var R = (halfW * halfW + dropY * dropY) / (2 * dropY);
    var Cx = apexX, Cy = apexY + R;
    var atm = Math.max(26, Math.min(48, H * .086));
    var angSpan = Math.asin(Math.min(.92, (W * .60) / R));
    function limbY(x) { var d = x - Cx; return Cy - Math.sqrt(Math.max(1, R * R - d * d)); }

    g.save();
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = p;

    /* 1. Vast, velvety deep-space night */
    g.fillStyle = '#020309';
    g.fillRect(0, 0, W, H);

    /* 2. Quiet, crisp starfield shining through the upper thermosphere */
    var starN = mob ? 48 : 96;
    for (var si = 0; si < starN; si++) {
      var stx = h01(si * 4.71 + 3.1) * W;
      var sty = h01(si * 8.93 + 1.7) * H * .78;
      if (sty > limbY(stx) - 10) continue;
      var sta = (.12 + .52 * Math.pow(h01(si * 5.3), 1.8)) * (.76 + .24 * Math.sin(t * (.35 + h01(si * 2.3) * .7) + si * 2.9));
      if (sta < .03) continue;
      g.fillStyle = si % 8 === 0 ? '#ffe0c0' : si % 5 === 0 ? '#cfe4ff' : '#f2f6ff';
      g.globalAlpha = p * sta;
      var sr = .42 + Math.pow(h01(si * 6.7), 2.4) * 1.05;
      g.beginPath(); g.arc(stx, sty, sr, 0, TAU); g.fill();
    }
    g.globalAlpha = p;

    /* 3. ONE Solitary, Ethereal, Gossamer Antarctic Aurora Veil Fleeing Sunrise (ESA313457):
       Minimalistic & serene — a single delicate emerald-green ribbon (557.7 nm) gliding along the nightside right
       half, melting upward into a whisper-soft crimson-rose mist (630.0 nm) and fading gracefully away from dawn. */
    g.save();
    g.globalCompositeOperation = 'lighter';

    /* Soft distant crimson upper-thermosphere breath (subtle, never overwhelming) */
    g.save();
    var redCx = W * (.67 + .02 * Math.sin(drift * .7));
    var redCy = limbY(redCx) - atm * 2.25;
    g.translate(redCx, redCy);
    g.scale(W * .34, atm * 2.15);
    var rmG = g.createRadialGradient(0, .18, .06, 0, 0, 1);
    rmG.addColorStop(0, 'rgba(162,24,54,.24)');
    rmG.addColorStop(.52, 'rgba(138,20,48,.10)');
    rmG.addColorStop(1, 'rgba(120,16,44,0)');
    g.fillStyle = rmG; g.fillRect(-1, -1, 2, 2);
    g.restore();

    /* Single continuous silk ribbon sweeping gently across the nightside limb */
    var steps = mob ? 92 : 160;
    var prevBx = 0, prevBy = 0, prevTx = 0, prevTy = 0;
    for (var iA = 0; iA <= steps; iA++) {
      var u = iA / steps;
      var ang = -PI * .5 + (u - .5) * angSpan * 2.06;
      var nx = Math.cos(ang), ny = Math.sin(ang);

      /* Graceful envelope: vanishes completely on the approaching-sunrise left, blooms softly across right-center */
      var envL = ease5(Math.max(0, Math.min(1, (u - .26) / .30)));
      var envR = ease5(Math.max(0, Math.min(1, (1.02 - u) / .22)));
      var env = envL * envR;

      /* Single gentle, unbroken serpentine fold — quiet & elegant */
      var swell = .55 + .45 * Math.sin(u * 4.8 - drift * 1.45 + .5);
      var ripple = .78 + .22 * Math.sin(u * 11.2 - drift * 2.4 + Math.sin(u * 3.2) * .8);
      var intensity = env * Math.pow(swell, 1.15) * ripple;

      var baseR = R + atm * (1.16 + .20 * Math.sin(u * 4.4 - drift * 1.1 + .3));
      var topR = baseR + atm * (2.25 + 1.65 * intensity);

      var bx = Cx + nx * baseR, by = Cy + ny * baseR;
      var tx = Cx + nx * topR, ty = Cy + ny * topR;

      if (iA > 0 && intensity > .008) {
        var mx0 = (prevBx + bx) * .5, my0 = (prevBy + by) * .5;
        var mx1 = (prevTx + tx) * .5, my1 = (prevTy + ty) * .5;
        var sgA = g.createLinearGradient(mx0, my0, mx1, my1);
        var gAl = Math.min(.36, intensity * .38);
        var rAl = Math.min(.22, intensity * .24);
        sgA.addColorStop(0, 'rgba(92,248,162,0)');
        sgA.addColorStop(.08, 'rgba(116,255,176,' + (gAl * 1.05).toFixed(3) + ')');
        sgA.addColorStop(.22, 'rgba(70,228,140,' + (gAl * .72).toFixed(3) + ')');
        sgA.addColorStop(.42, 'rgba(72,158,128,' + (gAl * .22).toFixed(3) + ')');
        sgA.addColorStop(.62, 'rgba(168,36,68,' + (rAl * .66).toFixed(3) + ')');
        sgA.addColorStop(.84, 'rgba(142,20,52,' + (rAl * .32).toFixed(3) + ')');
        sgA.addColorStop(1, 'rgba(116,14,42,0)');
        g.fillStyle = sgA;
        g.beginPath();
        g.moveTo(prevBx, prevBy); g.lineTo(bx, by);
        g.lineTo(tx, ty); g.lineTo(prevTx, prevTy);
        g.closePath();
        g.fill();

        /* Whisper-faint vertical magnetic silk filament only at the quiet crest of the veil */
        if (intensity > .38 && iA % 3 === 0) {
          var sh = .5 + .5 * Math.sin(u * 48 - drift * 6.5);
          var fG = g.createLinearGradient(bx, by, bx + nx * (topR - baseR) * .42, by + ny * (topR - baseR) * .42);
          fG.addColorStop(0, 'rgba(182,255,212,0)');
          fG.addColorStop(.16, 'rgba(170,255,204,' + (intensity * sh * .15).toFixed(3) + ')');
          fG.addColorStop(.60, 'rgba(86,226,148,' + (intensity * sh * .05).toFixed(3) + ')');
          fG.addColorStop(1, 'rgba(86,226,148,0)');
          g.strokeStyle = fG; g.lineWidth = 1.1;
          g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + nx * (topR - baseR) * .42, by + ny * (topR - baseR) * .42); g.stroke();
        }
      }
      prevBx = bx; prevBy = by; prevTx = tx; prevTy = ty;
    }
    g.restore();

    /* 4. Understated, Authentic 4-Layer Night-Side Atmosphere (ESA313457):
       Troposphere (warm orange) -> Stratosphere (white & cobalt blue) -> Mesosphere (delicate rose-pink) ->
       ~100 km Lowest Airglow (hair-thin orange & faintly green arc) */
    var bandOuter = R + atm * 1.48;
    var rg = g.createRadialGradient(Cx, Cy, R - 1, Cx, Cy, bandOuter);
    rg.addColorStop(0, 'rgba(196,76,30,.86)');      /* Troposphere base: warm burnt orange */
    rg.addColorStop(.08, 'rgba(224,112,50,.82)');   /* Troposphere upper edge */
    rg.addColorStop(.14, 'rgba(248,242,238,.86)');  /* Lower stratosphere: clean luminous white */
    rg.addColorStop(.22, 'rgba(142,198,252,.80)');  /* Mid stratosphere: clear pale blue */
    rg.addColorStop(.32, 'rgba(56,120,228,.58)');   /* Upper stratosphere: deep cobalt blue */
    rg.addColorStop(.44, 'rgba(112,92,162,.24)');   /* Stratopause transition */
    rg.addColorStop(.55, 'rgba(184,104,136,.18)');  /* Mesosphere: whisper-soft rose-pink */
    rg.addColorStop(.66, 'rgba(146,82,110,.09)');   /* Upper mesosphere */
    rg.addColorStop(.74, 'rgba(218,132,76,.40)');   /* ~100 km Lowest Airglow: thin orange line */
    rg.addColorStop(.79, 'rgba(136,222,142,.20)');  /* ~100 km upper edge: faintly green airglow */
    rg.addColorStop(.88, 'rgba(66,120,90,.03)');
    rg.addColorStop(1, 'rgba(2,3,9,0)');
    g.fillStyle = rg;
    g.beginPath(); g.arc(Cx, Cy, bandOuter, -PI * .5 - angSpan * 1.14, -PI * .5 + angSpan * 1.14);
    g.lineTo(Cx, Cy); g.closePath(); g.fill();

    /* Quiet pre-dawn brightening hugging ONLY the far-left stratosphere (sunrise approaching off-frame) */
    g.save();
    g.globalCompositeOperation = 'lighter';
    var srSpan = W * .36;
    var sunStrat = g.createLinearGradient(0, limbY(0), srSpan, limbY(srSpan));
    sunStrat.addColorStop(0, 'rgba(255,252,248,.82)');
    sunStrat.addColorStop(.30, 'rgba(216,238,255,.58)');
    sunStrat.addColorStop(.68, 'rgba(84,154,242,.22)');
    sunStrat.addColorStop(1, 'rgba(30,72,168,0)');
    g.strokeStyle = sunStrat; g.lineWidth = atm * .20; g.lineCap = 'round';
    g.beginPath(); g.arc(Cx, Cy, R + atm * .22, -PI * .5 - angSpan * 1.12, -PI * .5 - angSpan * .18); g.stroke();

    /* Delicate ~100 km airglow twin hairline */
    var airglowR = R + atm * 1.10;
    var agO = g.createLinearGradient(0, limbY(0), W, limbY(W));
    agO.addColorStop(0, 'rgba(232,148,94,.28)');
    agO.addColorStop(.36, 'rgba(238,142,82,.54)');
    agO.addColorStop(.74, 'rgba(214,122,68,.42)');
    agO.addColorStop(1, 'rgba(170,92,52,.18)');
    g.strokeStyle = agO; g.lineWidth = Math.max(1.6, atm * .055);
    g.beginPath(); g.arc(Cx, Cy, airglowR, -PI * .5 - angSpan * 1.12, -PI * .5 + angSpan * 1.12); g.stroke();

    var agG = g.createLinearGradient(0, limbY(0), W, limbY(W));
    agG.addColorStop(0, 'rgba(124,220,152,.06)');
    agG.addColorStop(.45, 'rgba(134,232,150,.26)');
    agG.addColorStop(.82, 'rgba(112,218,138,.22)');
    agG.addColorStop(1, 'rgba(86,174,116,.08)');
    g.strokeStyle = agG; g.lineWidth = Math.max(1.1, atm * .038);
    g.beginPath(); g.arc(Cx, Cy, airglowR + atm * .048, -PI * .5 - angSpan * 1.12, -PI * .5 + angSpan * 1.12); g.stroke();
    g.restore();

    /* 5. Subtle Tropospheric Cloud-Top Silhouettes etched delicately along the orange troposphere */
    g.save();
    for (var ci = 0; ci < (mob ? 7 : 12); ci++) {
      var cu = .08 + (ci / (mob ? 6 : 11)) * .84;
      var cAng = -PI * .5 + (cu - .5) * angSpan * 1.88;
      var cR = R + atm * (.055 + .045 * h01(ci * 4.7));
      var ccx = Cx + Math.cos(cAng) * cR, ccy = Cy + Math.sin(cAng) * cR;
      var cw = W * (.020 + .028 * h01(ci * 7.1)), ch = Math.max(1.5, atm * (.032 + .026 * h01(ci * 2.9)));
      g.save();
      g.translate(ccx, ccy); g.rotate(cAng + PI * .5);
      var clG = g.createRadialGradient(0, 0, 0, 0, 0, cw);
      clG.addColorStop(0, 'rgba(12,8,14,.74)');
      clG.addColorStop(.62, 'rgba(20,12,18,.38)');
      clG.addColorStop(1, 'rgba(20,12,18,0)');
      g.fillStyle = clG;
      g.beginPath(); g.ellipse(0, 0, cw, ch, 0, 0, TAU); g.fill();
      g.restore();
    }
    g.restore();

    /* 6. Quiet Dark Night-Side Earth Silhouette below R (minimalistic, pure velvet stillness) */
    g.save();
    g.beginPath(); g.arc(Cx, Cy, R + 1, 0, TAU); g.clip();
    var eg = g.createLinearGradient(0, apexY - 6, 0, H);
    eg.addColorStop(0, '#0d0911');
    eg.addColorStop(.14, '#04050c');
    eg.addColorStop(.46, '#020308');
    eg.addColorStop(1, '#010105');
    g.fillStyle = eg; g.fillRect(0, 0, W, H);
    var inTro = g.createRadialGradient(Cx, Cy, R - atm * .26, Cx, Cy, R + 1);
    inTro.addColorStop(0, 'rgba(182,72,30,0)');
    inTro.addColorStop(.65, 'rgba(188,78,34,.18)');
    inTro.addColorStop(1, 'rgba(216,100,44,.40)');
    g.fillStyle = inTro;
    g.beginPath(); g.arc(Cx, Cy, R + 1, -PI * .5 - angSpan * 1.14, -PI * .5 + angSpan * 1.14);
    g.lineTo(Cx, Cy); g.closePath(); g.fill();
    g.restore();

    /* 7. Subtle vignette & analog film grain */
    var vig = g.createRadialGradient(W * .50, H * .56, Math.min(W, H) * .28, W * .50, H * .50, Math.hypot(W, H) * .66);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(.76, 'rgba(0,0,0,.16)');
    vig.addColorStop(1, 'rgba(0,0,0,.46)');
    g.fillStyle = vig; g.fillRect(0, 0, W, H);

    var pat = g.createPattern(grainTile(), 'repeat');
    if (pat) { g.globalAlpha = .032 * p; g.fillStyle = pat; g.fillRect(0, 0, W, H); g.globalAlpha = p; }

    /* 8. Soft edge feathering */
    if (opts.featherTop || opts.featherBottom) {
      g.globalCompositeOperation = 'destination-in';
      var fm = g.createLinearGradient(0, 0, 0, H);
      if (opts.featherTop) { fm.addColorStop(0, 'rgba(0,0,0,0)'); fm.addColorStop(.07, 'rgba(0,0,0,.85)'); fm.addColorStop(.14, 'rgba(0,0,0,1)'); }
      else fm.addColorStop(0, 'rgba(0,0,0,1)');
      if (opts.featherBottom) { fm.addColorStop(.86, 'rgba(0,0,0,1)'); fm.addColorStop(.94, 'rgba(0,0,0,.78)'); fm.addColorStop(1, 'rgba(0,0,0,0)'); }
      else fm.addColorStop(1, 'rgba(0,0,0,1)');
      g.fillStyle = fm; g.fillRect(0, 0, W, H);
    }
    g.restore();
  }

  var LIST = [
    { id: 'triple',
      name: 'Triple rainbow',
      line: 'The primary, the secondary reversed across Alexander’s dark band, and a faint third.',
      nightName: 'Aurora borealis',
      nightLine: 'Silky curtains of charged solar light drifting quietly across the polar night.',
      bows: [1, 1, 1],
      idle: true,
      draw: function () {} },

    { id: 'parhelic',
      name: 'Supralateral arc',
      line: '22° halo, parhelic circle, parhelia, upper tangent, Parry, Moilanen & helic arcs, framed by supralateral, infralateral & circumzenithal arcs.',
      bows: [0, 0, 0],
      draw: function (g, c) {
        /* Positioned comfortably in the upper-middle sky so the complex never clashes with the footer controls below */
        var W = c.W, H = c.H, mob = W < 680, sx = W * .5, sy = H * (mob ? .43 : .47);
        var d = Math.min(H * (mob ? .0076 : .0084), W * .0076), p = c.p, t = c.t, dark = c.dark;
        if (p <= .005) return;
        var pCore = Math.min(1, p * 2.2), p22 = ease(Math.max(0, Math.min(1, (p - .05) / .65)));
        var pMid = ease(Math.max(0, Math.min(1, (p - .18) / .68))), pOut = ease(Math.max(0, Math.min(1, (p - .28) / .72)));
        var R22 = 22 * d, R46 = 46 * d, side, k, nk = dark ? .82 : 1;
        /* Natural alpine glacial-ice palette harmonizing with blue-purple-pink mountains & indigo night */
        var ICE = dark
          ? ['#f8c6dc', '#ffe0d6', '#fff6f0', '#ffffff', '#dceeff', '#c4d8ff', '#d6c8ff']
          : ['#f2bccb', '#f8d8d0', '#fff2ec', '#ffffff', '#e4effe', '#cadcfb', '#d4caf7'];
        var WHITE = dark ? '#eaf2ff' : '#ffffff';

        g.save();
        g.globalCompositeOperation = 'source-over';
        /* 1. Softly tapered vertical sun pillar */
        Sky.pool(g, sx, sy, 25 * d, dark ? '194,214,255' : '255,244,236', (dark ? .26 : .42) * pCore);
        g.save(); g.translate(sx, sy); g.scale(1, 4.4);
        Sky.pool(g, 0, 0, 5.2 * d * p22, dark ? '220,232,255' : '255,244,232', (dark ? .26 : .50) * pCore);
        Sky.pool(g, 0, 0, 2.1 * d * p22, '255,255,255', (dark ? .34 : .66) * pCore);
        g.restore();

        /* 2. Parhelic circle */
        softCurve(g, function (u) {
          var x = (u - .5) * W * 1.06 + sx, dx = (x - sx) / Math.max(1, R46);
          return [x, sy + dx * dx * 2.0 * d];
        }, 56, WHITE, (dark ? .46 : .74), 1.0, p22);

        /* 3. Radial-gradient 22° ice halo */
        if (p22 > .01) {
          g.save(); g.globalAlpha = p22;
          var hR0 = R22 - 1.5 * d, hR1 = R22 + 5.6 * d, hg = g.createRadialGradient(sx, sy, hR0, sx, sy, hR1);
          hg.addColorStop(0, 'rgba(244,188,206,0)');
          hg.addColorStop(.18, dark ? 'rgba(248,194,218,.26)' : 'rgba(238,184,204,.44)');
          hg.addColorStop(.30, dark ? 'rgba(255,236,226,.32)' : 'rgba(255,238,228,.58)');
          hg.addColorStop(.42, dark ? 'rgba(246,251,255,.42)' : 'rgba(255,255,255,.76)');
          hg.addColorStop(.60, dark ? 'rgba(190,220,255,.22)' : 'rgba(196,220,254,.40)');
          hg.addColorStop(.82, dark ? 'rgba(202,206,255,.06)' : 'rgba(212,210,250,.12)');
          hg.addColorStop(1, 'rgba(212,210,250,0)');
          g.fillStyle = hg; g.beginPath(); g.arc(sx, sy, hR1, 0, TAU); g.fill();
          g.restore();
        }

        /* 4. Moilanen arc & 5. Helic arcs */
        softCurve(g, function (u) {
          var s = (u - .5) * 2;
          return [sx + s * 13 * d, sy - (12.0 + 8.0 * Math.pow(Math.abs(s), 1.38)) * d];
        }, 32, WHITE, (dark ? .34 : .52), .85, pMid);
        for (side = -1; side <= 1; side += 2) {
          (function (sd) {
            softCurve(g, function (u) {
              return [sx + sd * (3 + u * 43) * d, sy - (1.5 + 40 * Math.pow(u, 1.48)) * d];
            }, 38, WHITE, (dark ? .26 : .40), .85, pMid);
          })(side);
        }

        /* 6. Upper tangent arc + contact crown */
        ribbon(g, ICE, function (u) {
          var s = (u - .5) * 2;
          return [sx + s * 32 * d, sy - (22.0 + 4.2 * (1 - Math.exp(-s * s * 6.0)) - 3.4 * s * s * s * s) * d, 0, -1];
        }, 48, 2.3 * d, .82 * nk, pMid);
        Sky.pool(g, sx, sy - R22 - .5 * d, 9.5 * d, dark ? '248,236,244' : '255,248,242', (dark ? .44 : .78) * pMid);
        Sky.pool(g, sx, sy - R22 - .5 * d, 3.8 * d, '255,255,255', (dark ? .65 : .92) * pMid);

        /* 7. Suncave Parry arc */
        ribbon(g, ICE, function (u) {
          var s = (u - .5) * 2;
          return [sx + s * 21 * d, sy - (26.2 - 3.2 * s * s) * d, s * .15, -1];
        }, 38, 1.9 * d, .60 * nk, pMid);

        /* 8. 46° Supralateral arc */
        ribbon(g, ICE, function (u) {
          var a = PI * 1.02 + u * PI * .96;
          return [sx + Math.cos(a) * R46 * 1.03, sy + Math.sin(a) * R46, Math.cos(a), Math.sin(a)];
        }, 68, 3.5 * d, .86 * nk, pOut);

        /* 9. Infralateral arcs (curving softly downward, feathered well above the footer caption bar) */
        for (side = -1; side <= 1; side += 2) {
          (function (sd) {
            ribbon(g, ICE, function (u) {
              var a = (sd < 0 ? PI * 1.00 : 0) + sd * u * .40;
              return [sx + Math.cos(a) * R46 * (1.03 - .03 * u * u), sy + Math.sin(a) * R46 * 1.02, Math.cos(a), Math.sin(a)];
            }, 30, 3.0 * d, .60 * nk, pOut);
          })(side);
        }

        /* 10. Circumzenithal arc */
        var czaR = 30 * d, czaCy = sy - R46 - czaR - .4 * d;
        ribbon(g, ICE, function (u) {
          var a = PI / 2 - .90 + u * 1.80;
          return [sx + Math.cos(a) * czaR, czaCy + Math.sin(a) * czaR, -Math.cos(a), -Math.sin(a)];
        }, 48, 3.3 * d, .92 * nk, pOut);
        Sky.pool(g, sx, sy - R46 - .4 * d, 7.5 * d, dark ? '224,238,255' : '255,250,248', (dark ? .24 : .40) * pOut);

        /* 11. Parhelia (Sun Dogs) */
        for (side = -1; side <= 1; side += 2) {
          var px = sx + side * (R22 + 1.2 * d), py = sy + .45 * d;
          Sky.pool(g, px, py, 8.5 * d, dark ? '214,228,255' : '255,244,238', (dark ? .40 : .68) * p22);
          var tl = g.createLinearGradient(px, py, px + side * 20 * d, py + 1.1 * d);
          tl.addColorStop(0, dark ? 'rgba(255,255,255,.72)' : 'rgba(255,255,255,.94)');
          tl.addColorStop(.45, 'rgba(255,255,255,.26)'); tl.addColorStop(1, 'rgba(255,255,255,0)');
          g.save(); g.globalAlpha = p22; g.strokeStyle = tl; g.lineWidth = 2.0 * d * .26;
          g.beginPath(); g.moveTo(px, py); g.lineTo(px + side * 20 * d, py + 1.1 * d); g.stroke();
          for (var j = 0; j < 5; j++) {
            Sky.pool(g, px + side * (j - 1) * d * .42, py, (2.4 - j * .22) * d,
              j === 0 ? '248,184,204' : j === 1 ? '255,228,208' : j === 2 ? '255,255,255' : '196,222,255',
              (j === 2 ? (dark ? .68 : .95) : (dark ? .36 : .62)) * p22);
          }
          g.restore();
          Sky.sparkle(g, px + side * .5 * d, py, (8.2 + 2 * Math.sin(t * 1.4 + side)) * (d / 6.2), .85, '#fff', (dark ? .80 : .94) * p22);
        }

        /* 12. Blazing solar core & gentle diamond-dust sparkles */
        sun(g, sx, sy, Math.max(5, 1.1 * d), dark, pCore);
        for (k = 0; k < 4; k++) {
          var f = (t * .028 + k / 4) % 1, q = Math.sin(f * PI) * pOut, sa = PI * 1.08 + f * PI * .84;
          Sky.sparkle(g, sx + Math.cos(sa) * R46 * 1.03, sy + Math.sin(sa) * R46, (4 + 3 * q) * (d / 6.2), .8, '#fff', .74 * q);
        }

        /* Clean lower mist fade well above the footer caption & arrows so zero geometry overlaps the controls */
        g.globalCompositeOperation = 'destination-in';
        var pm = g.createLinearGradient(0, 0, 0, H);
        pm.addColorStop(0, 'rgba(0,0,0,1)');
        pm.addColorStop(mob ? .58 : .68, 'rgba(0,0,0,1)');
        pm.addColorStop(mob ? .74 : .83, 'rgba(0,0,0,.18)');
        pm.addColorStop(mob ? .80 : .89, 'rgba(0,0,0,0)');
        pm.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = pm; g.fillRect(0, 0, W, H);
        g.restore();
      } },

    { id: 'kelvin',
      name: 'Kelvin–Helmholtz clouds',
      line: 'Velocity shear tilts pink cumulus billows into breaking sky-waves — curling atmospheric surf over mountain ridges.',
      refs: [
        ['Wyoming waves', 'https://www.washingtonpost.com/weather/2022/12/08/kelvin-helmholtz-wave-clouds-wyoming/'],
        ['Instability', 'https://en.wikipedia.org/wiki/Kelvin%E2%80%93Helmholtz_instability']
      ],
      bows: [0, 0, 0],
      draw: function (g, c) { drawKelvinHelmholtz(g, c.W, c.H, c.t, c.dark, c.p); } },

    { id: 'belt',
      name: 'Belt of Venus',
      line: 'The anti-twilight arch: a rose-pink band above the blue shadow of the Earth, a full moon rising over a serene ocean.',
      bows: [0, 0, 0],
      draw: function (g, c) { drawBeltOfVenus(g, c.W, c.H, c.t, c.dark, c.p); } },

    { id: 'greenflash',
      name: 'Green flash',
      line: 'As the last molten limb of the sun slips beneath the ocean horizon, atmospheric mirage layers detach a brief emerald glow.',
      bows: [0, 0, 0],
      draw: function (g, c) { drawGreenFlash(g, c.W, c.H, c.t, c.dark, c.p); } },

    { id: 'orbit',
      name: 'Earth’s limb',
      line: 'Orbital sunrise — a razor of sunlit blue curving into the dark, a crescent moon and a quiet satellite.',
      bows: [0, 0, 0],
      draw: function (g, c) { drawOrbitalLimb(g, c.W, c.H, c.t, c.dark, c.p, { featherTop: c.dark }); } },

    { id: 'antarctic',
      name: 'Antarctic aurora',
      line: 'Orange troposphere, blue stratosphere, pink mesosphere, 100 km airglow, and a solitary green-crimson aurora fleeing sunrise.',
      refs: [
        ['ESA / Gerst (2014)', 'https://en.wikipedia.org/wiki/Aurora#/media/File:Antarctic_aurora_ESA313457.jpg'],
        ['Auroras from space', 'https://www.livescience.com/space/the-sun/stunning-photos-of-auroras-seen-from-space']
      ],
      bows: [0, 0, 0],
      draw: function (g, c) { drawAntarcticAurora(g, c.W, c.H, c.t, c.dark, c.p, { featherTop: c.dark }); } }
  ];
  var BY = {}; LIST.forEach(function (o) { BY[o.id] = o; });

  function mount(host, opt) {
    var cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none';
    host.appendChild(cv);
    var g = cv.getContext('2d'), curBuf = null, prevBuf = null, cg = null, pg = null;
    var W = 0, H = 0, D = 1, cur = BY.triple, prev = null, since = -9, prevSince = -9, transAt = -9, seen = false, raf = 0, lastPaint = 0, t0 = performance.now();
    var XFADE = 2.4, UNFURL = 2.6;
    function now() { return (performance.now() - t0) / 1000; }
    function ensureBufs() {
      var cw = Math.max(2, Math.round(W * D)), ch = Math.max(2, Math.round(H * D));
      if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
      if (!curBuf) { curBuf = document.createElement('canvas'); cg = curBuf.getContext('2d'); }
      if (curBuf.width !== cw || curBuf.height !== ch) { curBuf.width = cw; curBuf.height = ch; }
      if (prev && !prev.idle) {
        if (!prevBuf) { prevBuf = document.createElement('canvas'); pg = prevBuf.getContext('2d'); }
        if (prevBuf.width !== cw || prevBuf.height !== ch) { prevBuf.width = cw; prevBuf.height = ch; }
      }
    }
    function drawLayer(ctx, item, t, dark, still, prog) {
      ctx.setTransform(D, 0, 0, D, 0, 0); ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over'; ctx.lineCap = 'round'; ctx.globalAlpha = 1;
      item.draw(ctx, { W: W, H: H, t: still ? 6 : t, p: prog, dark: dark });
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
    function paint() {
      if (!W) return false;
      if (!prev && cur.idle) {
        if (cv.width > 2) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); }
        return false;
      }
      ensureBufs();
      var t = now(), still = opt.still(), dark = opt.dark();
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
      g.globalCompositeOperation = 'source-over';
      var u = still ? 1 : Math.max(0, Math.min(1, (t - transAt) / XFADE)), mix = ease5(u);
      if (prev && u < 1) {
        if (!prev.idle && pg) {
          drawLayer(pg, prev, t, dark, still, still ? 1 : ease(Math.min(1, (t - prevSince) / UNFURL)));
          g.globalAlpha = 1 - mix; g.drawImage(prevBuf, 0, 0);
        }
      } else if (prev && u >= 1) prev = null;
      if (!cur.idle && cg) {
        drawLayer(cg, cur, t, dark, still, still ? 1 : ease(Math.min(1, (t - since) / UNFURL)));
        g.globalAlpha = prev ? mix : 1; g.drawImage(curBuf, 0, 0);
      }
      g.globalAlpha = 1;
      return !!(prev || !cur.idle);
    }
    function size() {
      if (!seen && !W) return;
      var r = host.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height);
      if (!w || !h) return;
      W = w; H = h; D = Math.min(window.devicePixelRatio || 1, w * h > 900000 ? 1.5 : 2);
      if (prev || !cur.idle) { ensureBufs(); paint(); }
    }
    function frame(ts) {
      raf = 0; if (!seen || document.hidden || opt.still()) return;
      if (lastPaint && ts - lastPaint < 22) { raf = requestAnimationFrame(frame); return; }
      lastPaint = ts;
      if (paint()) raf = requestAnimationFrame(frame);
    }
    function wake() { if (opt.still()) { paint(); return; } if (!raf && seen && !document.hidden && (prev || !cur.idle)) raf = requestAnimationFrame(frame); }
    new ResizeObserver(size).observe(host);
    new IntersectionObserver(function (en) {
      seen = en[0].isIntersecting;
      if (seen) { if (!W) size(); wake(); }
      else if (raf) { cancelAnimationFrame(raf); raf = 0; }
    }, { rootMargin: '20px', threshold: .01 }).observe(host);
    document.addEventListener('visibilitychange', wake);
    return {
      by: BY,
      show: function (id, instant) {
        var next = BY[id] || BY.triple;
        if (next === cur && since > -8 && !instant) return;
        var tNow = now(); prev = instant ? null : cur; prevSince = since; cur = next; since = tNow; transAt = instant ? tNow - XFADE : tNow;
        if (opt.onBows) opt.onBows(cur.bows);
        if (!W && seen) size();
        wake(); paint();
      },
      current: function () { return cur.id; },
      refresh: function () { if (W) paint(); }
    };
  }
  window.SkyOptics = { mount: mount, list: LIST, drawBeltOfVenus: drawBeltOfVenus, drawKelvinHelmholtz: drawKelvinHelmholtz, drawOrbitalLimb: drawOrbitalLimb, drawAntarcticAurora: drawAntarcticAurora, drawSatellite: drawSatellite };
})();
