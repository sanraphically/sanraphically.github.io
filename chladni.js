/* Sanraphically · Chladni Resonance Studio
   Interactive acoustic standing-wave sand plate, hover physics decomposition,
   unique random discovery generator, and
   client-side high-DPI archival exports (PNG, JPG, PDF, SVG, WebP). */
(function () {
  'use strict';

  var PI = Math.PI, TAU = PI * 2;
  var NS = 'http://www.w3.org/2000/svg';

  /* ---------------- Curated Print & Plate Palettes ---------------- */
  var PALETTES = {
    daylight: {
      name: 'Daylight Ink',
      pageBg: '#ffffff',
      plateBg: '#f7f9fe',
      plateRim: '#c7d8f2',
      plateShadow: 'rgba(52,82,143,0.10)',
      ink: '#34528f',
      soft: '#5c78b2',
      grain: [52, 82, 143],
      grainAlt: [110, 126, 214],
      grainHi: [95, 134, 214],
      posCol: 'rgba(95,134,214,',
      negCol: 'rgba(226,138,186,',
      potCol: 'rgba(95,134,214,',
      nodeCol: 'rgba(52,82,143,0.52)',
      reticle: '52,82,143',
      svgBg: '#ffffff',
      svgPlate: '#f7f9fe',
      svgStroke: '#34528f',
      dark: false
    },
    twilight: {
      name: 'Twilight Portal',
      pageBg: '#0a1030',
      plateBg: '#0c1339',
      plateRim: '#3f4896',
      plateShadow: 'rgba(2,4,18,0.55)',
      ink: '#f3f0ff',
      soft: '#b9b6e6',
      grain: [242, 238, 255],
      grainAlt: [184, 214, 255],
      grainHi: [246, 204, 234],
      posCol: 'rgba(138,186,255,',
      negCol: 'rgba(240,164,216,',
      potCol: 'rgba(164,178,255,',
      nodeCol: 'rgba(244,240,255,0.62)',
      reticle: '238,242,255',
      svgBg: '#0a1030',
      svgPlate: '#0c1339',
      svgStroke: '#edeaff',
      dark: true
    },
    brass: {
      name: '1787 Brass & Quartz',
      pageBg: '#f6f1e6',
      plateBg: '#2b2218',
      plateRim: '#b5945d',
      plateShadow: 'rgba(42,28,12,0.22)',
      ink: '#382a1a',
      soft: '#7a6345',
      grain: [250, 238, 206],
      grainAlt: [228, 200, 146],
      grainHi: [255, 250, 235],
      posCol: 'rgba(232,188,108,',
      negCol: 'rgba(182,118,86,',
      potCol: 'rgba(236,196,120,',
      nodeCol: 'rgba(255,244,218,0.58)',
      reticle: '255,244,218',
      svgBg: '#f6f1e6',
      svgPlate: '#2b2218',
      svgStroke: '#f7ead0',
      dark: true
    },
    obsidian: {
      name: 'Harvard Obsidian',
      pageBg: '#121318',
      plateBg: '#090a0e',
      plateRim: '#343844',
      plateShadow: 'rgba(0,0,0,0.6)',
      ink: '#f1f3f8',
      soft: '#9aa0b4',
      grain: [246, 248, 252],
      grainAlt: [198, 212, 236],
      grainHi: [255, 255, 255],
      posCol: 'rgba(148,196,255,',
      negCol: 'rgba(232,148,176,',
      potCol: 'rgba(196,214,255,',
      nodeCol: 'rgba(255,255,255,0.56)',
      reticle: '246,248,255',
      svgBg: '#121318',
      svgPlate: '#090a0e',
      svgStroke: '#f4f6fb',
      dark: true
    },
    rose: {
      name: 'Rose Dawn',
      pageBg: '#fdf6f9',
      plateBg: '#faf0f5',
      plateRim: '#e2bfd2',
      plateShadow: 'rgba(116,66,98,0.12)',
      ink: '#5d3b66',
      soft: '#906c99',
      grain: [94, 58, 108],
      grainAlt: [178, 106, 152],
      grainHi: [130, 86, 156],
      posCol: 'rgba(154,116,198,',
      negCol: 'rgba(232,124,162,',
      potCol: 'rgba(176,104,154,',
      nodeCol: 'rgba(94,58,108,0.52)',
      reticle: '94,58,108',
      svgBg: '#fdf6f9',
      svgPlate: '#faf0f5',
      svgStroke: '#5d3b66',
      dark: false
    },
    cyanotype: {
      name: 'Cyanotype',
      pageBg: '#13315c',
      plateBg: '#0e284e',
      plateRim: '#4a76b0',
      plateShadow: 'rgba(4,14,34,0.48)',
      ink: '#eef6ff',
      soft: '#a9c8ec',
      grain: [242, 249, 255],
      grainAlt: [184, 220, 255],
      grainHi: [255, 255, 255],
      posCol: 'rgba(130,210,255,',
      negCol: 'rgba(196,178,255,',
      potCol: 'rgba(164,220,255,',
      nodeCol: 'rgba(242,249,255,0.56)',
      reticle: '242,249,255',
      svgBg: '#13315c',
      svgPlate: '#0e284e',
      svgStroke: '#f2f9ff',
      dark: true
    }
  };

  /* ---------------- Accurate Bessel J_m(z) & Free-Edge Disk Eigenvalues ---------------- */
  function fact(n) { var r = 1; for (var i = 2; i <= n; i++) r *= i; return r; }
  function besselJ(m, x) {
    m = Math.max(0, Math.round(Math.abs(m)));
    var ax = Math.abs(x);
    if (ax < 1e-8) return m === 0 ? 1 : 0;
    if (ax < 14) {
      var half = ax * 0.5;
      var term = Math.pow(half, m) / fact(m);
      var sum = term;
      var x2 = -half * half;
      for (var k = 1; k <= 34; k++) {
        term *= x2 / (k * (m + k));
        sum += term;
        if (Math.abs(term) < 1e-12 * Math.abs(sum)) break;
      }
      return (x < 0 && (m & 1)) ? -sum : sum;
    }
    /* Hankel asymptotic expansion for large arguments */
    var mu = 4 * m * m;
    var z8 = 8 * ax;
    var p = 1 - ((mu - 1) * (mu - 9)) / (2 * z8 * z8);
    var q = (mu - 1) / z8 - ((mu - 1) * (mu - 9) * (mu - 25)) / (6 * z8 * z8 * z8);
    var th = ax - (m * 0.5 + 0.25) * PI;
    var val = Math.sqrt(2 / (PI * ax)) * (p * Math.cos(th) - q * Math.sin(th));
    return (x < 0 && (m & 1)) ? -val : val;
  }

  /* Approximate free-edge circular Chladni radial wavenumbers λ_{m,n} (nth root of J'_m = 0) */
  function diskLambda(m, n) {
    m = Math.max(0, Math.round(m));
    n = Math.max(1, Math.round(n));
    /* Accurate McMahon/Chladni free-plate root approximation */
    var beta = (n + 0.5 * m - 0.75) * PI;
    if (m === 0 && n === 1) return 3.8317;
    if (beta < 1.2) beta = 1.8412 + m * 1.12;
    var mu = 4 * m * m;
    var lam = beta - (mu + 3) / (8 * beta);
    return Math.max(1.84, lam);
  }

  /* ---------------- Chladni Standing-Wave Physics Model ---------------- */
  var state = {
    shape: 'square',      // 'square' | 'circle' | 'rosette'
    n: 3,
    m: 5,
    alpha: 1.0,           // superposition coefficient (-1..1)
    beta: 0.0,            // subtle secondary harmonic overtone (0..0.45)
    n2: 7,
    m2: 2,
    rotation: 0,          // radians for circle/rosette
    seed: '7F3A',
    discoveryName: 'Dihedral Resonance',
    palette: 'daylight',
    lens: 'waves',        // 'art' | 'waves' | 'acoustics' | 'particles'
    title: 'Resonance Study',
    subtitle: '',
    layout: 'poster',     // 'poster' | 'square' | 'sheet'
    includeColophon: true,
    paused: false,
    soundOn: false,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches || (function () { try { return localStorage.getItem('disp-calm') === '1'; } catch (e) { return false; } })(),
    probe: { x: 0.32, y: -0.22, active: false, pinned: false }
  };

  /* Evaluate normalized displacement W(x, y) in [-1, 1] for plate coordinates (x, y) ∈ [-1, 1]² */
  function evalW(x, y, st) {
    st = st || state;
    if (st.shape === 'square') {
      var u = (x + 1) * 0.5, v = (y + 1) * 0.5;
      var n = st.n, m = st.m, a = st.alpha;
      var w1 = Math.cos(n * PI * u) * Math.cos(m * PI * v) + a * Math.cos(m * PI * u) * Math.cos(n * PI * v);
      var norm = 1 + Math.abs(a);
      if (Math.abs(st.beta) > 0.005) {
        var w2 = Math.cos(st.n2 * PI * u) * Math.cos(st.m2 * PI * v) - Math.cos(st.m2 * PI * u) * Math.cos(st.n2 * PI * v);
        w1 += st.beta * w2;
        norm += 2 * Math.abs(st.beta);
      }
      return w1 / Math.max(0.25, norm);
    }
    if (st.shape === 'circle') {
      var r = Math.hypot(x, y);
      if (r > 1.005) return 0;
      var th = Math.atan2(y, x) + st.rotation;
      var mDeg = Math.max(0, Math.round(st.m));
      var nRad = Math.max(1, Math.round(st.n));
      var lam = diskLambda(mDeg, nRad);
      var w = besselJ(mDeg, lam * r) * Math.cos(mDeg * th);
      /* Secondary angular superposition (breaks rotational degeneracy like real asymmetric excitation) */
      var a = st.alpha;
      if (Math.abs(a) > 0.01) {
        var m2 = Math.max(0, Math.round(st.m2));
        var n2 = Math.max(1, Math.round(st.n2));
        w += a * 0.52 * besselJ(m2, diskLambda(m2, n2) * r) * Math.cos(m2 * th + PI * 0.25);
      }
      var maxAmp = (mDeg === 0 ? 1.0 : 0.62) + Math.abs(a) * 0.34;
      return Math.max(-1, Math.min(1, w / Math.max(0.35, maxAmp)));
    }
    /* 'rosette': 6-fold hexagonal crystal / lotus Chladni superposition */
    var cr = Math.cos(st.rotation), sr = Math.sin(st.rotation);
    var rx = x * cr - y * sr, ry = x * sr + y * cr;
    var k1 = (st.n + 1.5) * PI * 0.72;
    var k2 = (st.m + 1.5) * PI * 0.72;
    var s1 = 0, s2 = 0;
    for (var j = 0; j < 3; j++) {
      var a1 = j * PI / 3;
      var a2 = a1 + PI / 6;
      s1 += Math.cos(k1 * (rx * Math.cos(a1) + ry * Math.sin(a1)));
      s2 += Math.cos(k2 * (rx * Math.cos(a2) + ry * Math.sin(a2)));
    }
    var val = (s1 + st.alpha * s2) / (3 * (1 + Math.abs(st.alpha)));
    if (Math.abs(st.beta) > 0.005) {
      val = (val + st.beta * Math.cos(Math.hypot(rx, ry) * (st.n + st.m) * PI * 0.55)) / (1 + Math.abs(st.beta));
    }
    return val;
  }

  function evalGrad(x, y, st) {
    var e = 0.004;
    var wx = (evalW(x + e, y, st) - evalW(x - e, y, st)) / (2 * e);
    var wy = (evalW(x, y + e, st) - evalW(x, y - e, st)) / (2 * e);
    return [wx, wy];
  }

  /* Physical eigenfrequency (calibrated to a 24 cm × 1.5 mm brass Chladni plate) */
  function estimateFreq(st) {
    st = st || state;
    if (st.shape === 'square') {
      /* Kirchhoff-Love thin plate dispersion: f ∝ (n² + m²), calibrated so (1,2) ≈ 215 Hz */
      return Math.round(43 * (st.n * st.n + st.m * st.m));
    }
    if (st.shape === 'circle') {
      var lam = diskLambda(st.m, st.n);
      return Math.round(14.5 * lam * lam);
    }
    return Math.round(38 * (st.n * st.n + st.m * st.m * 0.85 + 2));
  }

  var NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  function freqToNote(hz) {
    var midi = 69 + 12 * Math.log(Math.max(20, hz) / 440) / Math.LN2;
    var r = Math.round(midi);
    var cents = Math.round((midi - r) * 100);
    var oct = Math.floor(r / 12) - 1;
    var nm = NOTE_NAMES[((r % 12) + 12) % 12] + oct;
    return nm + (cents === 0 ? '' : (cents > 0 ? ' +' + cents + '¢' : ' ' + cents + '¢'));
  }

  function symmetryName(st) {
    st = st || state;
    if (st.shape === 'circle') {
      var m = Math.round(st.m), n = Math.round(st.n);
      if (m === 0) return 'Axisymmetric Ring · C∞ (' + n + ' circles)';
      return 'Bessel ' + m + '-Fold · ' + m + ' diameters, ' + n + ' rings';
    }
    if (st.shape === 'rosette') return 'Hexagonal Lattice · D₆ Standing Field';
    if (Math.abs(st.alpha - 1) < 0.08) return 'Square Symmetric · D₄ Dihedral';
    if (Math.abs(st.alpha + 1) < 0.08) return 'Square Antisymmetric · Nodal Diagonal';
    if (Math.abs(st.alpha) < 0.08) return 'Orthogonal Grid · Pure Product Mode';
    return 'Hybrid Superposition · Mixed Eigenmode';
  }

  function equationPlain(st) {
    st = st || state;
    if (st.shape === 'circle') {
      var s = 'W(r, θ) = J' + Math.round(st.m) + '(' + diskLambda(st.m, st.n).toFixed(2) + ' r) cos(' + Math.round(st.m) + 'θ)';
      if (Math.abs(st.alpha) > 0.05) s += (st.alpha >= 0 ? ' + ' : ' − ') + Math.abs(st.alpha * 0.52).toFixed(2) + ' J' + Math.round(st.m2) + ' cos(' + Math.round(st.m2) + 'θ)';
      return s;
    }
    if (st.shape === 'rosette') {
      return 'W(x, y) = Σ cos(k₁·r) ' + (st.alpha >= 0 ? '+ ' : '− ') + Math.abs(st.alpha).toFixed(2) + ' Σ cos(k₂·r)';
    }
    var sign = st.alpha >= 0 ? ' + ' : ' − ';
    var base = 'cos(' + st.n + 'πx)cos(' + st.m + 'πy)' + sign + Math.abs(st.alpha).toFixed(2) + ' cos(' + st.m + 'πx)cos(' + st.n + 'πy)';
    if (Math.abs(st.beta) > 0.01) base += ' + ' + st.beta.toFixed(2) + ' H(' + st.n2 + ',' + st.m2 + ')';
    return 'W(x, y) = ' + base;
  }

  /* ---------------- Curated Unique Random Discovery Engine ---------------- */
  var POETIC_PREFIX = [
    'Solstice', 'Vesper', 'Lumen', 'Harmonic', 'Crystalline', 'Aeolian', 'Celestial',
    'Meridian', 'Quartz', 'Nodal', 'Silver', 'Alabaster', 'Overtone', 'Whispered',
    'Resonant', 'Astral', 'Seraphic', 'Nocturne', 'Prism', 'Standing'
  ];
  var POETIC_NOUN = [
    'Lattice', 'Rosette', 'Chime', 'Bloom', 'Cathedral', 'Chord', 'Tessellation',
    'Shell', 'Star', 'Mandala', 'Figure', 'Harmonic', 'Crown', 'Echo',
    'Loom', 'Chorus', 'Study', 'Constellation'
  ];

  var historyList = [];
  var titleEditedByUser = false;

  function randomHex4() {
    return ((Math.random() * 0xffff) | 0).toString(16).toUpperCase().padStart(4, '0');
  }

  function makeDiscovery(opts) {
    opts = opts || {};
    var shapes = ['square', 'square', 'circle', 'rosette'];
    var shape = opts.shape || shapes[(Math.random() * shapes.length) | 0];
    var n, m, alpha, beta = 0, n2 = 5, m2 = 2, rot = 0;

    if (shape === 'square') {
      /* Pick compelling non-degenerate (n, m) pairs with rich visual geometry */
      do {
        n = 1 + ((Math.random() * 9) | 0);
        m = 2 + ((Math.random() * 10) | 0);
      } while (n === m || (n === 1 && m === 2 && Math.random() < 0.6));
      var alphaChoices = [-1, -1, 1, 1, -0.75, 0.75, -0.5, 0.5, Number(((Math.random() * 2 - 1) * 0.95).toFixed(2))];
      alpha = alphaChoices[(Math.random() * alphaChoices.length) | 0];
      if (Math.random() < 0.34) {
        beta = Number((0.12 + Math.random() * 0.22).toFixed(2));
        n2 = 1 + ((Math.random() * 8) | 0);
        m2 = 2 + ((Math.random() * 9) | 0);
        if (n2 === m2) m2++;
      }
    } else if (shape === 'circle') {
      m = 2 + ((Math.random() * 8) | 0);
      n = 2 + ((Math.random() * 5) | 0);
      alpha = Math.random() < 0.45 ? 0 : Number(((Math.random() < 0.5 ? -1 : 1) * (0.3 + Math.random() * 0.65)).toFixed(2));
      m2 = Math.max(1, m + (Math.random() < 0.5 ? -2 : 2));
      n2 = Math.max(1, n + (Math.random() < 0.5 ? -1 : 1));
      rot = Number((Math.random() * PI).toFixed(2));
    } else {
      n = 2 + ((Math.random() * 7) | 0);
      m = 2 + ((Math.random() * 7) | 0);
      if (n === m) m = (m % 7) + 2;
      alpha = Number(((Math.random() < 0.5 ? 1 : -1) * (0.45 + Math.random() * 0.55)).toFixed(2));
      beta = Math.random() < 0.4 ? Number((0.15 + Math.random() * 0.25).toFixed(2)) : 0;
      rot = Number((Math.random() * PI / 3).toFixed(2));
    }

    var seed = randomHex4();
    var pIdx = parseInt(seed.slice(0, 2), 16) % POETIC_PREFIX.length;
    var nIdx = parseInt(seed.slice(2, 4), 16) % POETIC_NOUN.length;
    var dName = POETIC_PREFIX[pIdx] + ' ' + POETIC_NOUN[nIdx];

    return {
      shape: shape, n: n, m: m, alpha: alpha, beta: beta, n2: n2, m2: m2,
      rotation: rot, seed: seed, discoveryName: dName
    };
  }

  /* Encode/decode state cleanly in URL hash for shareable Chladni pages */
  function encodeHash() {
    var parts = [
      state.shape[0], state.n, state.m, state.alpha.toFixed(2),
      state.beta.toFixed(2), state.n2, state.m2, state.rotation.toFixed(2),
      state.seed, state.palette
    ];
    var h = '#s=' + parts.join(',');
    if (state.title && state.title !== 'Resonance Study') h += '&t=' + encodeURIComponent(state.title);
    if (state.subtitle) h += '&d=' + encodeURIComponent(state.subtitle);
    return h;
  }

  function loadFromHash() {
    var h = location.hash || '';
    if (!h.startsWith('#s=')) return false;
    try {
      var params = new URLSearchParams(h.slice(1));
      var raw = (params.get('s') || '').split(',');
      if (raw.length < 9) return false;
      var shMap = { s: 'square', c: 'circle', r: 'rosette' };
      state.shape = shMap[raw[0]] || 'square';
      state.n = Math.max(1, Math.min(14, parseFloat(raw[1]) || 3));
      state.m = Math.max(1, Math.min(14, parseFloat(raw[2]) || 5));
      state.alpha = Math.max(-1, Math.min(1, parseFloat(raw[3]) || 0));
      state.beta = Math.max(0, Math.min(0.5, parseFloat(raw[4]) || 0));
      state.n2 = Math.max(1, Math.min(14, parseFloat(raw[5]) || 5));
      state.m2 = Math.max(1, Math.min(14, parseFloat(raw[6]) || 2));
      state.rotation = parseFloat(raw[7]) || 0;
      state.seed = raw[8] || randomHex4();
      if (raw[9] && PALETTES[raw[9]]) state.palette = raw[9];
      if (params.get('t')) state.title = params.get('t').slice(0, 64);
      if (params.get('d')) state.subtitle = params.get('d').slice(0, 96);
      var pIdx = parseInt(state.seed.slice(0, 2), 16) % POETIC_PREFIX.length;
      var nIdx = parseInt(state.seed.slice(2, 4), 16) % POETIC_NOUN.length;
      state.discoveryName = POETIC_PREFIX[isNaN(pIdx) ? 0 : pIdx] + ' ' + POETIC_NOUN[isNaN(nIdx) ? 0 : nIdx];
      return true;
    } catch (e) { return false; }
  }

  /* ---------------- Sand Particle Simulation ---------------- */
  var isMobile = innerWidth < 680;
  var PARTICLE_N = isMobile ? 14000 : 24000;
  var px = new Float32Array(PARTICLE_N);
  var py = new Float32Array(PARTICLE_N);
  var ps = new Float32Array(PARTICLE_N);
  var pk = new Uint8Array(PARTICLE_N);
  var energy = 1.0;
  var bowImpulse = { x: 0, y: 0, power: 0 };

  function seedParticles(keepExisting) {
    for (var i = 0; i < PARTICLE_N; i++) {
      if (!keepExisting) {
        if (state.shape === 'circle') {
          var a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 0.96;
          px[i] = Math.cos(a) * r; py[i] = Math.sin(a) * r;
        } else {
          px[i] = (Math.random() * 2 - 1) * 0.985;
          py[i] = (Math.random() * 2 - 1) * 0.985;
        }
        ps[i] = 0.72 + Math.random() * 0.85;
        pk[i] = Math.random() < 0.22 ? 1 : (Math.random() < 0.14 ? 2 : 0);
      } else {
        /* Gentle acoustic scatter so grains migrate smoothly into the new resonant figure */
        px[i] += (Math.random() * 2 - 1) * 0.18;
        py[i] += (Math.random() * 2 - 1) * 0.18;
        clampParticle(i);
      }
    }
    energy = 1.0;
  }

  function clampParticle(i) {
    if (state.shape === 'circle') {
      var r = Math.hypot(px[i], py[i]);
      if (r > 0.97) {
        var ang = Math.atan2(py[i], px[i]) + (Math.random() - 0.5) * 0.2;
        var nr = 0.2 + Math.random() * 0.74;
        px[i] = Math.cos(ang) * nr;
        py[i] = Math.sin(ang) * nr;
      }
    } else {
      if (px[i] < -0.985 || px[i] > 0.985) px[i] = (Math.random() * 2 - 1) * 0.95;
      if (py[i] < -0.985 || py[i] > 0.985) py[i] = (Math.random() * 2 - 1) * 0.95;
    }
  }

  function stepParticles(subSteps) {
    var kKick = 0.052 * (0.28 + 0.72 * energy);
    var kDrift = 0.019 * (0.35 + 0.65 * energy);
    var hasBow = bowImpulse.power > 0.02;
    var bx = bowImpulse.x, by = bowImpulse.y, bp = bowImpulse.power;
    var eps = 0.006;

    for (var s = 0; s < subSteps; s++) {
      for (var i = 0; i < PARTICLE_N; i++) {
        var x = px[i], y = py[i];
        var w = evalW(x, y);
        var aw = Math.abs(w);

        if (aw > 0.006) {
          /* Gradient of W² pulls grains cleanly down into nodal lines W = 0 */
          var wx = (evalW(x + eps, y) - evalW(x - eps, y)) / (2 * eps);
          var wy = (evalW(x, y + eps) - evalW(x, y - eps)) / (2 * eps);
          var kick = Math.pow(aw, 1.12) * kKick;
          var ang = Math.random() * TAU;
          x += Math.cos(ang) * kick - w * wx * kDrift;
          y += Math.sin(ang) * kick - w * wy * kDrift;
        } else if (energy > 0.15) {
          /* Whisper micro-settle inside nodal valley */
          x += (Math.random() - 0.5) * 0.0012;
          y += (Math.random() - 0.5) * 0.0012;
        }

        if (hasBow) {
          var dx = x - bx, dy = y - by;
          var d2 = dx * dx + dy * dy;
          if (d2 < 0.09) {
            var f = (1 - d2 / 0.09) * bp * 0.06;
            var a2 = Math.random() * TAU;
            x += Math.cos(a2) * f;
            y += Math.sin(a2) * f;
          }
        }
        px[i] = x; py[i] = y;
        clampParticle(i);
      }
    }
    energy *= 0.986;
    bowImpulse.power *= 0.86;
  }

  /* Pre-converge rapidly for reduced-motion or static snapshot */
  function fastConverge(steps) {
    energy = 1.0;
    for (var k = 0; k < steps; k++) stepParticles(2);
    energy = 0.04;
  }

  /* ---------------- Web Audio Pure Resonant Tone (Optional, Muted by Default) ---------------- */
  var audioCtx = null, osc = null, osc2 = null, gainNode = null;
  function updateSound() {
    if (!state.soundOn) {
      if (gainNode && audioCtx) {
        gainNode.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.08);
      }
      return;
    }
    try {
      if (!audioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
        gainNode = audioCtx.createGain();
        gainNode.gain.value = 0.0001;
        osc = audioCtx.createOscillator();
        osc2 = audioCtx.createOscillator();
        var subGain = audioCtx.createGain();
        subGain.gain.value = 0.16;
        osc.type = 'sine';
        osc2.type = 'triangle';
        osc.connect(gainNode);
        osc2.connect(subGain);
        subGain.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        osc.start();
        osc2.start();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      /* Scale high plate frequencies gently into a pleasant crystalline listening register (180–1100 Hz) */
      var hz = estimateFreq();
      while (hz > 1180) hz *= 0.5;
      while (hz < 180) hz *= 2;
      osc.frequency.setTargetAtTime(hz, audioCtx.currentTime, 0.06);
      osc2.frequency.setTargetAtTime(hz * 2, audioCtx.currentTime, 0.06);
      gainNode.gain.setTargetAtTime(0.045, audioCtx.currentTime, 0.08);
    } catch (e) {}
  }

  /* ---------------- Field Heatmap Offscreen Cache (for Physics Lenses) ---------------- */
  var fieldCv = document.createElement('canvas');
  var FIELD_RES = 150;
  fieldCv.width = fieldCv.height = FIELD_RES;
  var fieldCtx = fieldCv.getContext('2d');
  var fieldKey = '';

  function ensureFieldMap() {
    var key = [state.shape, state.n, state.m, state.alpha.toFixed(2), state.beta.toFixed(2), state.n2, state.m2, state.rotation.toFixed(2), state.palette, state.lens].join('|');
    if (key === fieldKey) return;
    fieldKey = key;
    var im = fieldCtx.createImageData(FIELD_RES, FIELD_RES);
    var d = im.data;
    var pal = PALETTES[state.palette] || PALETTES.daylight;
    var lens = state.lens;

    for (var j = 0; j < FIELD_RES; j++) {
      var y = (j / (FIELD_RES - 1)) * 2 - 1;
      for (var i = 0; i < FIELD_RES; i++) {
        var x = (i / (FIELD_RES - 1)) * 2 - 1;
        var idx = (j * FIELD_RES + i) * 4;
        if (state.shape === 'circle' && x * x + y * y > 1.0) {
          d[idx + 3] = 0; continue;
        }
        var w = evalW(x, y);
        var aw = Math.abs(w);
        var r = 0, g = 0, b = 0, a = 0;

        if (lens === 'waves') {
          /* Signed standing-wave phase wash + luminous hairline at nodal locus W = 0 */
          var nearNode = Math.exp(-Math.pow(aw / 0.055, 2));
          if (w >= 0) {
            r = pal.dark ? 110 : 88; g = pal.dark ? 174 : 132; b = pal.dark ? 255 : 216;
          } else {
            r = pal.dark ? 236 : 220; g = pal.dark ? 140 : 122; b = pal.dark ? 204 : 178;
          }
          a = Math.round(Math.pow(aw, 0.8) * (pal.dark ? 58 : 42));
          if (nearNode > 0.25) {
            r = pal.dark ? 245 : 52; g = pal.dark ? 242 : 82; b = pal.dark ? 255 : 143;
            a = Math.max(a, Math.round(nearNode * (pal.dark ? 110 : 85)));
          }
        } else if (lens === 'acoustics') {
          /* Iso-amplitude standing phase contours (acoustic wavefront bands) */
          var bands = 0.5 + 0.5 * Math.cos(w * PI * 6);
          var crisp = Math.pow(bands, 6);
          r = pal.dark ? 156 : 92; g = pal.dark ? 206 : 124; b = pal.dark ? 255 : 210;
          a = Math.round((0.08 + 0.24 * crisp) * (pal.dark ? 220 : 175) * (0.25 + 0.75 * aw));
        } else if (lens === 'particles') {
          /* Effective potential U_eff ∝ W²: calm dark valleys on nodes, warm glow on antinodes */
          var uPot = Math.min(1, aw * aw * 1.45);
          r = pal.dark ? 196 : 126; g = pal.dark ? 170 : 114; b = pal.dark ? 255 : 218;
          a = Math.round(uPot * (pal.dark ? 102 : 76));
        }
        d[idx] = r; d[idx + 1] = g; d[idx + 2] = b; d[idx + 3] = a;
      }
    }
    fieldCtx.putImageData(im, 0, 0);
  }

  /* ---------------- Main Canvas Rendering ---------------- */
  var stageCv, ctx, CW = 0, CH = 0, DPR = 1, raf = 0, t0 = performance.now();

  function renderPlate(targetCtx, W, H, pal, opts) {
    opts = opts || {};
    var pad = opts.pad != null ? opts.pad : Math.round(Math.min(W, H) * 0.045);
    var size = Math.min(W, H) - pad * 2;
    var ox = (W - size) * 0.5, oy = (H - size) * 0.5;
    var cx = ox + size * 0.5, cy = oy + size * 0.5, half = size * 0.5;
    var isCircle = state.shape === 'circle';

    targetCtx.save();
    /* Plate body & subtle bevel */
    targetCtx.beginPath();
    if (isCircle) {
      targetCtx.arc(cx, cy, half, 0, TAU);
    } else if (targetCtx.roundRect) {
      targetCtx.roundRect(ox, oy, size, size, Math.max(4, size * 0.018));
    } else {
      targetCtx.rect(ox, oy, size, size);
    }
    targetCtx.fillStyle = pal.plateBg;
    targetCtx.fill();

    /* Subtle radial sheen on plate surface */
    targetCtx.save();
    targetCtx.clip();
    var sh = targetCtx.createRadialGradient(cx - half * 0.25, cy - half * 0.25, 0, cx, cy, half * 1.4);
    sh.addColorStop(0, pal.dark ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.65)');
    sh.addColorStop(1, pal.dark ? 'rgba(0,0,0,0.18)' : 'rgba(95,134,214,0.04)');
    targetCtx.fillStyle = sh;
    targetCtx.fillRect(ox, oy, size, size);

    /* Physics lens overlay (skipped during clean Art mode or clean export) */
    if (!opts.clean && state.lens !== 'art') {
      ensureFieldMap();
      targetCtx.imageSmoothingEnabled = true;
      targetCtx.drawImage(fieldCv, ox, oy, size, size);

      /* Subtle coordinate reticle lines for Geometry/Acoustics */
      if (state.lens === 'waves' || state.lens === 'acoustics') {
        targetCtx.strokeStyle = 'rgba(' + pal.reticle + ',0.13)';
        targetCtx.lineWidth = 0.8;
        targetCtx.beginPath();
        targetCtx.moveTo(ox, cy); targetCtx.lineTo(ox + size, cy);
        targetCtx.moveTo(cx, oy); targetCtx.lineTo(cx, oy + size);
        targetCtx.stroke();
      }
    }

    /* Draw fine sand grains (batch by tint bucket for silky 60fps!) */
    var pArrX = opts.px || px, pArrY = opts.py || py, pArrS = opts.ps || ps, pArrK = opts.pk || pk;
    var count = pArrX.length;
    var gScale = (size / 540) * (opts.grainScale || 1.0);
    var cols = [
      'rgba(' + pal.grain[0] + ',' + pal.grain[1] + ',' + pal.grain[2] + ',' + (pal.dark ? '0.86' : '0.82') + ')',
      'rgba(' + pal.grainAlt[0] + ',' + pal.grainAlt[1] + ',' + pal.grainAlt[2] + ',' + (pal.dark ? '0.78' : '0.72') + ')',
      'rgba(' + pal.grainHi[0] + ',' + pal.grainHi[1] + ',' + pal.grainHi[2] + ',' + (pal.dark ? '0.94' : '0.88') + ')'
    ];
    for (var bucket = 0; bucket < 3; bucket++) {
      targetCtx.fillStyle = cols[bucket];
      targetCtx.beginPath();
      for (var i = 0; i < count; i++) {
        if (pArrK[i] !== bucket) continue;
        var gx = cx + pArrX[i] * half * 0.96;
        var gy = cy + pArrY[i] * half * 0.96;
        var r = Math.max(0.55, pArrS[i] * gScale);
        targetCtx.rect(gx - r * 0.5, gy - r * 0.5, r, r);
      }
      targetCtx.fill();
    }

    /* Subtle central acoustic driver pin */
    targetCtx.fillStyle = pal.dark ? 'rgba(255,255,255,0.22)' : 'rgba(52,82,143,0.18)';
    targetCtx.beginPath(); targetCtx.arc(cx, cy, Math.max(2, size * 0.005), 0, TAU); targetCtx.fill();

    /* Live interactive hover probe reticle + cross-section guide + force vector */
    if (!opts.clean && (state.probe.active || state.lens !== 'art')) {
      var prx = cx + state.probe.x * half * 0.96;
      var pry = cy + state.probe.y * half * 0.96;
      var t = (performance.now() - t0) / 1000;
      var pulse = state.reduced || state.paused ? 0.4 : 0.5 + 0.5 * Math.sin(t * 2.8);

      /* Horizontal slice guide in Standing Waves lens */
      if (state.lens === 'waves') {
        targetCtx.strokeStyle = 'rgba(' + pal.reticle + ',0.24)';
        targetCtx.lineWidth = 0.85;
        targetCtx.setLineDash([3, 4]);
        targetCtx.beginPath();
        targetCtx.moveTo(ox, pry); targetCtx.lineTo(ox + size, pry);
        targetCtx.stroke();
        targetCtx.setLineDash([]);
      }

      /* Drift force vector arrow -∇(W²) in Particles lens */
      if (state.lens === 'particles') {
        var pw = evalW(state.probe.x, state.probe.y);
        var gr = evalGrad(state.probe.x, state.probe.y);
        var fx = -pw * gr[0], fy = -pw * gr[1];
        var fMag = Math.hypot(fx, fy);
        if (fMag > 0.08) {
          var len = Math.min(54, 14 + fMag * 9.5);
          var ux = fx / fMag, uy = fy / fMag;
          var ex = prx + ux * len, ey = pry + uy * len;
          targetCtx.strokeStyle = pal.dark ? 'rgba(244,210,255,0.92)' : 'rgba(95,134,214,0.92)';
          targetCtx.lineWidth = 1.5;
          targetCtx.beginPath(); targetCtx.moveTo(prx, pry); targetCtx.lineTo(ex, ey); targetCtx.stroke();
          var ang = Math.atan2(uy, ux);
          targetCtx.beginPath();
          targetCtx.moveTo(ex, ey);
          targetCtx.lineTo(ex - Math.cos(ang - 0.45) * 7, ey - Math.sin(ang - 0.45) * 7);
          targetCtx.moveTo(ex, ey);
          targetCtx.lineTo(ex - Math.cos(ang + 0.45) * 7, ey - Math.sin(ang + 0.45) * 7);
          targetCtx.stroke();
        }
      }

      /* Crisp breathing hairline reticle */
      targetCtx.strokeStyle = 'rgba(' + pal.reticle + ',' + (0.28 * (1 - pulse)).toFixed(3) + ')';
      targetCtx.lineWidth = 1;
      targetCtx.beginPath(); targetCtx.arc(prx, pry, 7.5 + pulse * 7.5, 0, TAU); targetCtx.stroke();

      targetCtx.strokeStyle = 'rgba(' + pal.reticle + ',0.92)';
      targetCtx.lineWidth = 1.05;
      targetCtx.beginPath(); targetCtx.arc(prx, pry, 6.5, 0, TAU); targetCtx.stroke();
      targetCtx.strokeStyle = 'rgba(' + pal.reticle + ',0.55)';
      targetCtx.beginPath();
      targetCtx.moveTo(prx - 13, pry); targetCtx.lineTo(prx - 8.5, pry);
      targetCtx.moveTo(prx + 8.5, pry); targetCtx.lineTo(prx + 13, pry);
      targetCtx.moveTo(prx, pry - 13); targetCtx.lineTo(prx, pry - 8.5);
      targetCtx.moveTo(prx, pry + 8.5); targetCtx.lineTo(prx, pry + 13);
      targetCtx.stroke();
      targetCtx.fillStyle = 'rgba(' + pal.reticle + ',1)';
      targetCtx.beginPath(); targetCtx.arc(prx, pry, 1.5, 0, TAU); targetCtx.fill();
    }

    targetCtx.restore(); /* end clip */

    /* Crisp hairline plate border */
    targetCtx.beginPath();
    if (isCircle) {
      targetCtx.arc(cx, cy, half, 0, TAU);
    } else if (targetCtx.roundRect) {
      targetCtx.roundRect(ox, oy, size, size, Math.max(4, size * 0.018));
    } else {
      targetCtx.rect(ox, oy, size, size);
    }
    targetCtx.strokeStyle = pal.plateRim;
    targetCtx.lineWidth = Math.max(1, size * 0.0022);
    targetCtx.stroke();
    targetCtx.restore();
  }

  function paintMain() {
    if (!ctx || !CW) return;
    var pal = PALETTES[state.palette] || PALETTES.daylight;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, CW, CH);
    renderPlate(ctx, CW, CH, pal, { pad: Math.round(CW * 0.03) });
  }

  /* ---------------- Animated SVG Physics Visualizers ---------------- */
  function svgEl(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  var viz = {
    sliceSvg: null, sliceCurve: null, sliceEnvPos: null, sliceEnvNeg: null, sliceBead: null, sliceHalo: null, sliceLine: null,
    acoustSvg: null, acoustFund: null, acoustCurr: null, acoustGlow: null,
    potSvg: null, potCurve: null, potArea: null, potBead: null, potHalo: null, potLine: null, potArrow: null
  };

  function initVisualizers() {
    viz.sliceSvg = document.getElementById('viz-slice');
    if (viz.sliceSvg) {
      svgEl('line', { x1: 12, y1: 52, x2: 428, y2: 52, 'class': 'v-axis' }, viz.sliceSvg);
      viz.sliceEnvPos = svgEl('path', { 'class': 'v-env' }, viz.sliceSvg);
      viz.sliceEnvNeg = svgEl('path', { 'class': 'v-env' }, viz.sliceSvg);
      viz.sliceCurve = svgEl('path', { 'class': 'v-wave' }, viz.sliceSvg);
      viz.sliceLine = svgEl('line', { x1: 220, y1: 14, x2: 220, y2: 90, 'class': 'v-probe-line' }, viz.sliceSvg);
      viz.sliceHalo = svgEl('circle', { cx: 220, cy: 52, r: 7, 'class': 'v-halo' }, viz.sliceSvg);
      viz.sliceBead = svgEl('circle', { cx: 220, cy: 52, r: 3.1, 'class': 'v-bead' }, viz.sliceSvg);
    }
    viz.acoustSvg = document.getElementById('viz-acoustics');
    if (viz.acoustSvg) {
      svgEl('line', { x1: 0, y1: 20, x2: 440, y2: 20, 'class': 'v-axis' }, viz.acoustSvg);
      svgEl('line', { x1: 0, y1: 56, x2: 440, y2: 56, 'class': 'v-axis' }, viz.acoustSvg);
      viz.acoustFund = svgEl('path', { 'class': 'v-em' }, viz.acoustSvg);
      viz.acoustGlow = svgEl('path', { 'class': 'v-obs-glow' }, viz.acoustSvg);
      viz.acoustCurr = svgEl('path', { 'class': 'v-obs' }, viz.acoustSvg);
    }
    viz.potSvg = document.getElementById('viz-potential');
    if (viz.potSvg) {
      svgEl('line', { x1: 12, y1: 80, x2: 428, y2: 80, 'class': 'v-axis' }, viz.potSvg);
      viz.potArea = svgEl('path', { 'class': 'v-area' }, viz.potSvg);
      viz.potCurve = svgEl('path', { 'class': 'v-wave' }, viz.potSvg);
      viz.potLine = svgEl('line', { x1: 220, y1: 18, x2: 220, y2: 80, 'class': 'v-probe-line' }, viz.potSvg);
      viz.potArrow = svgEl('path', { 'class': 'v-arrow' }, viz.potSvg);
      viz.potHalo = svgEl('circle', { cx: 220, cy: 50, r: 7, 'class': 'v-halo' }, viz.potSvg);
      viz.potBead = svgEl('circle', { cx: 220, cy: 50, r: 3.1, 'class': 'v-bead' }, viz.potSvg);
    }
  }

  function updateVisualizers(tSec) {
    var pr = state.probe;
    var pyVal = pr.y;
    var wProbe = evalW(pr.x, pr.y);
    var grProbe = evalGrad(pr.x, pr.y);
    var oscPhase = state.reduced || state.paused ? 0.65 : Math.cos(tSec * 4.4);

    /* 1. Standing Wave 1D cross-section along hovered row y = probe.y */
    if (state.lens === 'waves' && viz.sliceCurve) {
      var x0 = 12, x1 = 428, yMid = 52, amp = 32, N = 84;
      var dCur = [], dPos = [], dNeg = [];
      for (var i = 0; i <= N; i++) {
        var u = i / N;
        var sx = u * 2 - 1;
        var val = (state.shape === 'circle' && sx * sx + pyVal * pyVal > 1) ? 0 : evalW(sx, pyVal);
        var px2 = x0 + u * (x1 - x0);
        var yp = yMid - val * amp * oscPhase;
        var yeP = yMid - Math.abs(val) * amp;
        var yeN = yMid + Math.abs(val) * amp;
        dCur.push((i ? 'L' : 'M') + px2.toFixed(1) + ',' + yp.toFixed(1));
        dPos.push((i ? 'L' : 'M') + px2.toFixed(1) + ',' + yeP.toFixed(1));
        dNeg.push((i ? 'L' : 'M') + px2.toFixed(1) + ',' + yeN.toFixed(1));
      }
      viz.sliceCurve.setAttribute('d', dCur.join(' '));
      viz.sliceEnvPos.setAttribute('d', dPos.join(' '));
      viz.sliceEnvNeg.setAttribute('d', dNeg.join(' '));
      var bx = x0 + ((pr.x + 1) * 0.5) * (x1 - x0);
      var by = yMid - wProbe * amp * oscPhase;
      viz.sliceLine.setAttribute('x1', bx.toFixed(1)); viz.sliceLine.setAttribute('x2', bx.toFixed(1));
      viz.sliceBead.setAttribute('cx', bx.toFixed(1)); viz.sliceBead.setAttribute('cy', by.toFixed(1));
      viz.sliceHalo.setAttribute('cx', bx.toFixed(1)); viz.sliceHalo.setAttribute('cy', by.toFixed(1));
      viz.sliceHalo.setAttribute('r', (5.5 + Math.abs(wProbe) * 5.2).toFixed(1));
    }

    /* 2. Acoustics wave comparison (fundamental vs active eigenfrequency) */
    if (state.lens === 'acoustics' && viz.acoustFund) {
      var hz = estimateFreq();
      var ratio = Math.max(1.2, Math.min(9.5, hz / 215));
      var ph = (state.reduced || state.paused) ? 0 : tSec * 3.2;
      function buildSin(y0, a, cyc, phase) {
        var pts = [], M = 90;
        for (var k = 0; k <= M; k++) {
          var u2 = k / M, xx = u2 * 440, env = Math.sin(u2 * PI);
          var yy = y0 + Math.sin(u2 * TAU * cyc - phase) * a * (0.28 + 0.72 * env);
          pts.push((k ? 'L' : 'M') + xx.toFixed(1) + ',' + yy.toFixed(1));
        }
        return pts.join(' ');
      }
      viz.acoustFund.setAttribute('d', buildSin(20, 8.5, 3.0, ph));
      var dObs = buildSin(56, 9.5, 3.0 * Math.sqrt(ratio), ph * Math.sqrt(ratio));
      viz.acoustCurr.setAttribute('d', dObs);
      viz.acoustGlow.setAttribute('d', dObs);
    }

    /* 3. Particles Effective Potential Well U_eff ∝ W² along hovered row */
    if (state.lens === 'particles' && viz.potCurve) {
      var px0 = 12, px1 = 428, yBase = 80, pH = 58, K = 84;
      var pLine = [], pArea = ['M' + px0 + ',' + yBase];
      for (var j = 0; j <= K; j++) {
        var u3 = j / K, sx3 = u3 * 2 - 1;
        var w3 = (state.shape === 'circle' && sx3 * sx3 + pyVal * pyVal > 1) ? 0 : evalW(sx3, pyVal);
        var uPot = Math.min(1, w3 * w3 * 1.4);
        var xPos = px0 + u3 * (px1 - px0);
        var yPos = yBase - uPot * pH;
        pLine.push((j ? 'L' : 'M') + xPos.toFixed(1) + ',' + yPos.toFixed(1));
        pArea.push('L' + xPos.toFixed(1) + ',' + yPos.toFixed(1));
      }
      pArea.push('L' + px1 + ',' + yBase + ' Z');
      viz.potCurve.setAttribute('d', pLine.join(' '));
      viz.potArea.setAttribute('d', pArea.join(' '));
      var qx = px0 + ((pr.x + 1) * 0.5) * (px1 - px0);
      var qPot = Math.min(1, wProbe * wProbe * 1.4);
      var qy = yBase - qPot * pH;
      viz.potLine.setAttribute('x1', qx.toFixed(1)); viz.potLine.setAttribute('x2', qx.toFixed(1));
      viz.potLine.setAttribute('y1', qy.toFixed(1));
      viz.potBead.setAttribute('cx', qx.toFixed(1)); viz.potBead.setAttribute('cy', qy.toFixed(1));
      viz.potHalo.setAttribute('cx', qx.toFixed(1)); viz.potHalo.setAttribute('cy', qy.toFixed(1));
      viz.potHalo.setAttribute('r', (5.2 + qPot * 6.5).toFixed(1));
      /* Slope drift arrow along x */
      var driftX = -wProbe * grProbe[0];
      if (Math.abs(driftX) > 0.08) {
        var dir = driftX > 0 ? 1 : -1;
        var aLen = Math.min(34, 10 + Math.abs(driftX) * 6);
        var ax2 = Math.max(px0 + 4, Math.min(px1 - 4, qx + dir * aLen));
        viz.potArrow.setAttribute('d', 'M' + qx.toFixed(1) + ',' + qy.toFixed(1) + ' L' + ax2.toFixed(1) + ',' + qy.toFixed(1) +
          ' M' + (ax2 - dir * 5).toFixed(1) + ',' + (qy - 3.5).toFixed(1) + ' L' + ax2.toFixed(1) + ',' + qy.toFixed(1) + ' L' + (ax2 - dir * 5).toFixed(1) + ',' + (qy + 3.5).toFixed(1));
      } else {
        viz.potArrow.setAttribute('d', '');
      }
    }
  }

  /* ---------------- Live Probe Readout & UI Telemetry ---------------- */
  function updateProbeReadout() {
    var x = state.probe.x, y = state.probe.y;
    var w = evalW(x, y);
    var aw = Math.abs(w);
    var gr = evalGrad(x, y);
    var gMag = Math.hypot(gr[0], gr[1]);
    var uPot = w * w;
    var hz = estimateFreq();

    var reg;
    if (aw < 0.06) reg = 'On nodal line (equilibrium)';
    else if (aw < 0.28) reg = 'Nodal slope (drifting inward)';
    else if (aw < 0.65) reg = 'Active oscillation';
    else reg = 'Antinode peak (maximum kick)';

    var bar = document.getElementById('probe-bar');
    if (bar) {
      var coord = state.shape === 'circle'
        ? 'r = ' + Math.hypot(x, y).toFixed(2) + ', θ = ' + Math.round((Math.atan2(y, x) * 180 / PI + 360) % 360) + '°'
        : 'x = ' + x.toFixed(2) + ', y = ' + y.toFixed(2);
      bar.innerHTML = '<span>' + coord + '</span><span><i>W</i> = <b>' + (w >= 0 ? '+' : '−') + aw.toFixed(2) + '</b></span><span>|∇<i>W</i>| = <b>' + gMag.toFixed(2) + '</b></span><span>' + reg + '</span>';
    }

    var elW = document.getElementById('st-w'), elG = document.getElementById('st-grad'), elReg = document.getElementById('st-reg');
    if (elW) elW.textContent = (w >= 0 ? '+' : '−') + aw.toFixed(2);
    if (elG) elG.textContent = gMag.toFixed(2);
    if (elReg) elReg.textContent = aw < 0.07 ? 'Nodal quiet' : (w > 0 ? '+ Crest' : '− Trough');

    var pWaves = document.getElementById('probe-waves');
    if (pWaves) {
      pWaves.innerHTML = (aw < 0.065
        ? 'Right on a <b>nodal line (<i>W</i> ≈ 0)</b>: destructive interference cancels vertical motion completely, leaving a silent ridge where quartz grains come to rest.'
        : 'Displacement <b><i>W</i> = ' + (w >= 0 ? '+' : '−') + aw.toFixed(2) + '</b> (' + (w > 0 ? 'upward crest' : 'downward trough') + ' half-cycle). Local slope <b>|∇<i>W</i>| = ' + gMag.toFixed(2) + '</b> guides sand toward the nearest zero crossing.');
    }

    var pAcoust = document.getElementById('probe-acoustics');
    if (pAcoust) {
      var note = freqToNote(hz);
      var chladniIndex = state.shape === 'square' ? (state.m + 2 * state.n) : (Math.round(state.m) + 2 * Math.round(state.n));
      pAcoust.innerHTML = 'Eigenfrequency <b>' + hz.toLocaleString() + ' Hz</b> (near <b>' + note + '</b>) · Chladni index <i>m</i> + 2<i>n</i> = <b>' + chladniIndex + '</b>. Bending waves are dispersive: group speed <i>v</i><sub>g</sub> = 2<i>v</i><sub>p</sub>.';
    }

    var pPart = document.getElementById('probe-particles');
    if (pPart) {
      var drift = Math.hypot(w * gr[0], w * gr[1]);
      pPart.innerHTML = 'Effective potential <b><i>U</i><sub>eff</sub> ∝ <i>W</i><sup>2</sup> = ' + uPot.toFixed(2) + '</b> · Drift force <b>|<b>F</b>| ∝ ' + drift.toFixed(2) + '</b>. ' +
        (aw < 0.07
          ? 'A grain here sits peacefully in a potential minimum — zero bounce, permanent accumulation.'
          : 'The plate accelerates grains vertically at <i>a</i> ∝ ω²|<i>W</i>|; repeated micro-bounces walk them downhill along −∇(<i>W</i>²) until they settle on <i>W</i> = 0.');
    }

    var gFreq = document.getElementById('ac-freq');
    if (gFreq) gFreq.textContent = hz.toLocaleString() + ' Hz · ' + freqToNote(hz);
  }

  function updateHeaderTelemetry() {
    var hz = estimateFreq();
    var note = freqToNote(hz);
    var elSeed = document.getElementById('disc-seed');
    var elTitle = document.getElementById('disc-name');
    var elMeta = document.getElementById('disc-meta');
    var elEq = document.getElementById('disc-eq');
    if (elSeed) elSeed.textContent = 'SPECIMEN #' + state.seed + ' · ' + symmetryName();
    if (elTitle) elTitle.textContent = state.discoveryName;
    if (elMeta) elMeta.innerHTML = '<span>Mode (' + state.n + ', ' + state.m + ')</span><span>α = ' + state.alpha.toFixed(2) + '</span><span>' + hz.toLocaleString() + ' Hz · ' + note + '</span>';
    if (elEq) elEq.textContent = equationPlain();

    /* Sync active formula typography in Geometry card */
    var eqMode = document.getElementById('meq-mode');
    if (eqMode) {
      if (state.shape === 'circle') {
        eqMode.innerHTML = '<span class="mf"><span class="sym">W</span><span class="paren">(</span><span class="sym">r</span>,<span class="grk">θ</span><span class="paren">)</span><span class="op">=</span><span class="sym">J</span><sub>' + Math.round(state.m) + '</sub><span class="paren">(</span><span class="grk">λ</span><span class="sym">r</span><span class="paren">)</span>cos<span class="paren">(</span>' + Math.round(state.m) + '<span class="grk">θ</span><span class="paren">)</span></span>';
      } else if (state.shape === 'rosette') {
        eqMode.innerHTML = '<span class="mf"><span class="sym">W</span><span class="op">=</span>∑cos<span class="paren">(</span><span class="sym">k</span><sub>1</sub>·<span class="sym">r</span><span class="paren">)</span><span class="op">' + (state.alpha >= 0 ? '+' : '−') + '</span>' + Math.abs(state.alpha).toFixed(2) + '∑cos<span class="paren">(</span><span class="sym">k</span><sub>2</sub>·<span class="sym">r</span><span class="paren">)</span></span>';
      } else {
        eqMode.innerHTML = '<span class="mf">cos<span class="paren">(</span>' + state.n + '<span class="grk grk-up">π</span><span class="sym">x</span><span class="paren">)</span>cos<span class="paren">(</span>' + state.m + '<span class="grk grk-up">π</span><span class="sym">y</span><span class="paren">)</span><span class="op">' + (state.alpha >= 0 ? '+' : '−') + '</span>' + Math.abs(state.alpha).toFixed(2) + 'cos<span class="paren">(</span>' + state.m + '<span class="grk grk-up">π</span><span class="sym">x</span><span class="paren">)</span>cos<span class="paren">(</span>' + state.n + '<span class="grk grk-up">π</span><span class="sym">y</span><span class="paren">)</span></span>';
      }
    }
    updateProbeReadout();
    updateSound();
  }

  /* ---------------- High-DPI Archival Exporter (PNG, JPG, WebP, SVG, PDF) ---------------- */
  function buildExportCanvas() {
    var pal = PALETTES[state.palette] || PALETTES.daylight;
    var W = 2400, H = state.layout === 'square' ? 2400 : (state.layout === 'sheet' ? 3106 : 3000);
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var g = c.getContext('2d');

    /* Clean archival background */
    g.fillStyle = pal.pageBg;
    g.fillRect(0, 0, W, H);

    /* Subtle radial warmth on poster background */
    var bgG = g.createRadialGradient(W * 0.5, H * 0.42, W * 0.08, W * 0.5, H * 0.45, W * 0.78);
    bgG.addColorStop(0, pal.dark ? 'rgba(130,152,255,0.06)' : 'rgba(186,210,250,0.12)');
    bgG.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = bgG; g.fillRect(0, 0, W, H);

    /* Freshly simulate 52,000 ultra-crisp archival grains so exported prints are tack-sharp at 2400px */
    var EN = 52000;
    var ex = new Float32Array(EN), ey = new Float32Array(EN), es = new Float32Array(EN), ek = new Uint8Array(EN);
    for (var i = 0; i < EN; i++) {
      if (state.shape === 'circle') {
        var a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 0.96;
        ex[i] = Math.cos(a) * r; ey[i] = Math.sin(a) * r;
      } else {
        ex[i] = (Math.random() * 2 - 1) * 0.98; ey[i] = (Math.random() * 2 - 1) * 0.98;
      }
      es[i] = 0.65 + Math.random() * 0.85;
      ek[i] = Math.random() < 0.24 ? 1 : (Math.random() < 0.14 ? 2 : 0);
    }
    var eps = 0.0055;
    for (var step = 0; step < 34; step++) {
      var decay = 1 - step / 38;
      var kK = 0.056 * (0.20 + 0.80 * decay), kD = 0.022 * (0.30 + 0.70 * decay);
      for (var j = 0; j < EN; j++) {
        var x = ex[j], y = ey[j];
        var w = evalW(x, y);
        var aw = Math.abs(w);
        if (aw > 0.004) {
          var wx = (evalW(x + eps, y) - evalW(x - eps, y)) / (2 * eps);
          var wy = (evalW(x, y + eps) - evalW(x, y - eps)) / (2 * eps);
          var ang = Math.random() * TAU;
          var kick = Math.pow(aw, 1.12) * kK;
          x += Math.cos(ang) * kick - w * wx * kD;
          y += Math.sin(ang) * kick - w * wy * kD;
        }
        if (state.shape === 'circle') {
          var rr = Math.hypot(x, y);
          if (rr > 0.965) {
            var a2 = Math.random() * TAU, r2 = Math.sqrt(Math.random()) * 0.92;
            x = Math.cos(a2) * r2; y = Math.sin(a2) * r2;
          }
        } else {
          if (x < -0.985 || x > 0.985) x = (Math.random() * 2 - 1) * 0.94;
          if (y < -0.985 || y > 0.985) y = (Math.random() * 2 - 1) * 0.94;
        }
        ex[j] = x; ey[j] = y;
      }
    }

    var isSquare = state.layout === 'square';
    var plateBox = isSquare ? (W - 220) : (W - 320);
    var plateTop = isSquare ? 110 : 190;

    g.save();
    g.translate((W - plateBox) * 0.5, plateTop);
    renderPlate(g, plateBox, plateBox, pal, {
      pad: 0, clean: true, px: ex, py: ey, ps: es, pk: ek, grainScale: 0.95
    });
    g.restore();

    /* Archival gallery typography */
    var titleTxt = (state.title || '').trim();
    var subTxt = (state.subtitle || '').trim();
    var hz = estimateFreq();

    if (!isSquare) {
      var textTop = plateTop + plateBox + 145;
      g.textAlign = 'center';
      g.fillStyle = pal.soft;
      g.font = '300 28px "SanraText", "Jost", sans-serif';
      g.fillText(('CHLADNI SPECIMEN  ·  #' + state.seed + '  ·  ' + hz.toLocaleString() + ' HZ').toUpperCase(), W * 0.5, textTop);

      if (titleTxt) {
        g.fillStyle = pal.ink;
        g.font = 'italic 200 108px "SanraDisplay", Georgia, serif';
        g.fillText(titleTxt, W * 0.5, textTop + 126, W - 320);
      }
      if (subTxt) {
        g.fillStyle = pal.soft;
        g.font = '300 38px "SanraText", "Jost", sans-serif';
        g.fillText(subTxt, W * 0.5, textTop + (titleTxt ? 196 : 96), W - 360);
      }

      /* Delicate horizontal rule */
      g.strokeStyle = pal.plateRim;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(W * 0.5 - 240, H - 220);
      g.lineTo(W * 0.5 + 240, H - 220);
      g.stroke();

      if (state.includeColophon) {
        g.fillStyle = pal.soft;
        g.font = '300 29px "SanraText", "Jost", sans-serif';
        g.fillText(equationPlain() + ' = 0', W * 0.5, H - 154, W - 320);
        g.font = '300 24px "SanraText", "Jost", sans-serif';
        g.fillText(symmetryName().toUpperCase() + '  ·  ' + freqToNote(hz) + '  ·  SANRAPHICALLY.COM/CHLADNI', W * 0.5, H - 104, W - 320);
      }
    } else if (state.includeColophon || titleTxt) {
      g.fillStyle = pal.soft;
      g.textAlign = 'left';
      g.font = 'italic 300 34px "SanraDisplay", Georgia, serif';
      g.fillText(titleTxt || state.discoveryName, 118, H - 44);
      g.textAlign = 'right';
      g.font = '300 24px "SanraText", "Jost", sans-serif';
      g.fillText('#' + state.seed + ' · ' + hz + ' Hz · sanraphically.com/chladni', W - 118, H - 44);
    }
    return c;
  }

  /* Pure zero-dependency binary PDF 1.4 writer embedding a high-DPI JPEG stream via /DCTDecode */
  function buildPdfFromCanvas(canvas) {
    var dataUrl = canvas.toDataURL('image/jpeg', 0.94);
    var b64 = dataUrl.split(',')[1];
    var bin = atob(b64);
    var jpg = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) jpg[i] = bin.charCodeAt(i);

    /* Exact archival print size in PDF points (72 pt = 1 inch) */
    var pw = 612;
    var ph = Math.round(pw * (canvas.height / canvas.width));
    var enc = new TextEncoder();
    var chunks = [];
    var offsets = [0];
    var pos = 0;

    function pushBytes(u8) { chunks.push(u8); pos += u8.length; }
    function pushStr(s) { pushBytes(enc.encode(s)); }
    function startObj(id) { offsets[id] = pos; pushStr(id + ' 0 obj\n'); }

    pushStr('%PDF-1.4\n');
    pushBytes(new Uint8Array([0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A]));

    startObj(1);
    pushStr('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    startObj(2);
    pushStr('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

    startObj(3);
    pushStr('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pw + ' ' + ph + '] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n');

    startObj(4);
    pushStr('<< /Type /XObject /Subtype /Image /Width ' + canvas.width + ' /Height ' + canvas.height +
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpg.length + ' >>\nstream\n');
    pushBytes(jpg);
    pushStr('\nendstream\nendobj\n');

    var contentStr = 'q\n' + pw + ' 0 0 ' + ph + ' 0 0 cm\n/Im0 Do\nQ\n';
    startObj(5);
    pushStr('<< /Length ' + contentStr.length + ' >>\nstream\n' + contentStr + 'endstream\nendobj\n');

    var xrefPos = pos;
    pushStr('xref\n0 6\n0000000000 65535 f \n');
    for (var id = 1; id <= 5; id++) {
      pushStr(String(offsets[id]).padStart(10, '0') + ' 00000 n \n');
    }
    pushStr('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF\n');

    return new Blob(chunks, { type: 'application/pdf' });
  }

  /* Pure Vector Marching-Squares Nodal Contour SVG Generator (infinite resolution for print/plotters!) */
  function buildVectorSvg() {
    var pal = PALETTES[state.palette] || PALETTES.daylight;
    var isSquare = state.layout === 'square';
    var W = 1200, H = isSquare ? 1200 : (state.layout === 'sheet' ? 1553 : 1500);
    var box = isSquare ? 1040 : 1000;
    var ox = (W - box) * 0.5, oy = isSquare ? 80 : 100;
    var N = 136;
    var vals = new Float32Array((N + 1) * (N + 1));

    for (var j = 0; j <= N; j++) {
      var y = (j / N) * 2 - 1;
      for (var i = 0; i <= N; i++) {
        var x = (i / N) * 2 - 1;
        vals[j * (N + 1) + i] = evalW(x, y);
      }
    }

    var segs = [];
    function interp(x1, y1, v1, x2, y2, v2) {
      var t = v1 / (v1 - v2 || 1e-9);
      return [ox + (x1 + (x2 - x1) * t) * box, oy + (y1 + (y2 - y1) * t) * box];
    }

    for (var jj = 0; jj < N; jj++) {
      for (var ii = 0; ii < N; ii++) {
        var u0 = ii / N, u1 = (ii + 1) / N, v0 = jj / N, v1 = (jj + 1) / N;
        if (state.shape === 'circle') {
          var mx = (u0 + u1) - 1, my = (v0 + v1) - 1;
          if (mx * mx + my * my > 0.985) continue;
        }
        var a = vals[jj * (N + 1) + ii];
        var b = vals[jj * (N + 1) + ii + 1];
        var c = vals[(jj + 1) * (N + 1) + ii + 1];
        var d = vals[(jj + 1) * (N + 1) + ii];
        var pts = [];
        if ((a > 0) !== (b > 0)) pts.push(interp(u0, v0, a, u1, v0, b));
        if ((b > 0) !== (c > 0)) pts.push(interp(u1, v0, b, u1, v1, c));
        if ((c > 0) !== (d > 0)) pts.push(interp(u1, v1, c, u0, v1, d));
        if ((d > 0) !== (a > 0)) pts.push(interp(u0, v1, d, u0, v0, a));
        if (pts.length >= 2) {
          segs.push('M' + pts[0][0].toFixed(1) + ',' + pts[0][1].toFixed(1) + 'L' + pts[1][0].toFixed(1) + ',' + pts[1][1].toFixed(1));
          if (pts.length === 4) {
            segs.push('M' + pts[2][0].toFixed(1) + ',' + pts[2][1].toFixed(1) + 'L' + pts[3][0].toFixed(1) + ',' + pts[3][1].toFixed(1));
          }
        }
      }
    }

    function esc(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
    var hz = estimateFreq();
    var clipShape = state.shape === 'circle'
      ? '<circle cx="' + (ox + box / 2) + '" cy="' + (oy + box / 2) + '" r="' + (box / 2) + '"/>'
      : '<rect x="' + ox + '" y="' + oy + '" width="' + box + '" height="' + box + '" rx="18"/>';

    var textBlock = '';
    if (!isSquare) {
      var ty = oy + box + 74;
      textBlock += '<text x="' + (W / 2) + '" y="' + ty + '" text-anchor="middle" fill="' + pal.soft + '" font-family="Jost,Helvetica,sans-serif" font-size="14" letter-spacing="4">CHLADNI SPECIMEN · #' + esc(state.seed) + ' · ' + hz + ' HZ</text>';
      if ((state.title || '').trim()) {
        textBlock += '<text x="' + (W / 2) + '" y="' + (ty + 62) + '" text-anchor="middle" fill="' + pal.ink + '" font-family="Georgia,serif" font-style="italic" font-size="52">' + esc(state.title.trim()) + '</text>';
      }
      if ((state.subtitle || '').trim()) {
        textBlock += '<text x="' + (W / 2) + '" y="' + (ty + 100) + '" text-anchor="middle" fill="' + pal.soft + '" font-family="Jost,Helvetica,sans-serif" font-size="19">' + esc(state.subtitle.trim()) + '</text>';
      }
      if (state.includeColophon) {
        textBlock += '<line x1="' + (W / 2 - 120) + '" y1="' + (H - 110) + '" x2="' + (W / 2 + 120) + '" y2="' + (H - 110) + '" stroke="' + pal.plateRim + '" stroke-width="1"/>';
        textBlock += '<text x="' + (W / 2) + '" y="' + (H - 76) + '" text-anchor="middle" fill="' + pal.soft + '" font-family="Jost,Helvetica,sans-serif" font-size="14.5">' + esc(equationPlain() + ' = 0') + '</text>';
        textBlock += '<text x="' + (W / 2) + '" y="' + (H - 50) + '" text-anchor="middle" fill="' + pal.soft + '" font-family="Jost,Helvetica,sans-serif" font-size="12" letter-spacing="2.5">' + esc(symmetryName().toUpperCase() + ' · SANRAPHICALLY.COM/CHLADNI') + '</text>';
      }
    } else if (state.includeColophon || (state.title || '').trim()) {
      textBlock += '<text x="80" y="' + (H - 28) + '" text-anchor="start" fill="' + pal.soft + '" font-family="Georgia,serif" font-style="italic" font-size="18">' + esc((state.title || '').trim() || state.discoveryName) + '</text>';
      textBlock += '<text x="' + (W - 80) + '" y="' + (H - 28) + '" text-anchor="end" fill="' + pal.soft + '" font-family="Jost,Helvetica,sans-serif" font-size="13">#' + esc(state.seed) + ' · ' + hz + ' Hz · sanraphically.com/chladni</text>';
    }

    var svg = '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '">\n' +
      '<defs><clipPath id="pl">' + clipShape + '</clipPath></defs>\n' +
      '<rect width="' + W + '" height="' + H + '" fill="' + pal.svgBg + '"/>\n' +
      '<g fill="' + pal.svgPlate + '" stroke="' + pal.plateRim + '" stroke-width="1.5">' + clipShape + '</g>\n' +
      '<g clip-path="url(#pl)" fill="none" stroke="' + pal.svgStroke + '" stroke-linecap="round">\n' +
      '<path d="' + segs.join('') + '" stroke-width="4.2" opacity="0.22"/>\n' +
      '<path d="' + segs.join('') + '" stroke-width="1.8" opacity="0.92"/>\n' +
      '</g>\n' + textBlock + '\n</svg>';
    return new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  }

  function triggerDownload(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  function safeFilename(ext) {
    var base = (state.title || state.discoveryName || 'chladni').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'chladni';
    return 'sanraphically-' + base + '-' + state.seed.toLowerCase() + '.' + ext;
  }

  function exportAs(fmt) {
    var status = document.getElementById('export-status');
    if (status) status.textContent = 'Rendering 2400px archival ' + fmt.toUpperCase() + '…';
    setTimeout(function () {
      try {
        if (fmt === 'svg') {
          triggerDownload(buildVectorSvg(), safeFilename('svg'));
          if (status) status.textContent = 'Vector SVG downloaded (infinite resolution nodal contours).';
          return;
        }
        var c = buildExportCanvas();
        if (fmt === 'pdf') {
          var pdfBlob = buildPdfFromCanvas(c);
          triggerDownload(pdfBlob, safeFilename('pdf'));
          if (status) status.textContent = 'Archival PDF downloaded (' + (pdfBlob.size / 1024).toFixed(0) + ' KB).';
          return;
        }
        var mime = fmt === 'jpg' ? 'image/jpeg' : (fmt === 'webp' ? 'image/webp' : 'image/png');
        var q = fmt === 'png' ? undefined : 0.95;
        if (c.toBlob) {
          c.toBlob(function (blob) {
            if (!blob) {
              if (status) status.textContent = 'Could not encode ' + fmt.toUpperCase() + ' in this browser; try PNG.';
              return;
            }
            triggerDownload(blob, safeFilename(fmt));
            if (status) status.textContent = fmt.toUpperCase() + ' saved (' + c.width + '×' + c.height + ' px · ' + (blob.size / 1024).toFixed(0) + ' KB).';
          }, mime, q);
        } else {
          var du = c.toDataURL(mime, q);
          var a = document.createElement('a'); a.href = du; a.download = safeFilename(fmt); a.click();
          if (status) status.textContent = fmt.toUpperCase() + ' saved.';
        }
      } catch (err) {
        if (status) status.textContent = 'Export error: ' + err.message;
      }
    }, 30);
  }

  /* ---------------- Animation Loop ---------------- */
  function loop() {
    raf = 0;
    if (document.hidden) return;
    var activeMotion = !state.reduced && !state.paused;
    if (activeMotion && (energy > 0.015 || bowImpulse.power > 0.02)) {
      stepParticles(2);
    }
    paintMain();
    if (state.lens !== 'art') {
      updateVisualizers((performance.now() - t0) / 1000);
    }
    if (activeMotion && (energy > 0.015 || bowImpulse.power > 0.02 || state.lens !== 'art' || state.probe.active)) {
      raf = requestAnimationFrame(loop);
    }
  }

  function wake() {
    if (state.reduced || state.paused) {
      paintMain();
      if (state.lens !== 'art') updateVisualizers(0.4);
      return;
    }
    if (!raf && !document.hidden) raf = requestAnimationFrame(loop);
  }

  /* ---------------- UI Sync & Bindings ---------------- */
  function syncControls() {
    var setVal = function (id, v) { var e = document.getElementById(id); if (e) e.value = v; };
    var setTxt = function (id, t) { var e = document.getElementById(id); if (e) e.textContent = t; };
    setVal('ctrl-n', state.n); setTxt('val-n', state.n);
    setVal('ctrl-m', state.m); setTxt('val-m', state.m);
    setVal('ctrl-alpha', state.alpha); setTxt('val-alpha', state.alpha.toFixed(2));
    setVal('ctrl-beta', state.beta); setTxt('val-beta', state.beta.toFixed(2));
    setVal('inp-title', state.title);
    setVal('inp-sub', state.subtitle);
    var colCb = document.getElementById('inp-colophon');
    if (colCb) colCb.checked = state.includeColophon;

    document.querySelectorAll('[data-shape]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-shape') === state.shape));
    });
    document.querySelectorAll('[data-palette]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-palette') === state.palette));
    });
    document.querySelectorAll('[data-layout]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-layout') === state.layout));
    });
    var ln1 = document.getElementById('lbl-n'), ln2 = document.getElementById('lbl-m');
    if (ln1 && ln2) {
      if (state.shape === 'circle') { ln1.textContent = 'Radial rings (n)'; ln2.textContent = 'Angular folds (m)'; }
      else if (state.shape === 'rosette') { ln1.textContent = 'Primary wave (k₁)'; ln2.textContent = 'Harmonic wave (k₂)'; }
      else { ln1.textContent = 'Horizontal mode (n)'; ln2.textContent = 'Vertical mode (m)'; }
    }
    updateHeaderTelemetry();
    if (history.replaceState) {
      try { history.replaceState(null, '', encodeHash()); } catch (e) {}
    }
  }

  function pushHistory(spec) {
    historyList = historyList.filter(function (h) { return h.seed !== spec.seed; });
    historyList.unshift(Object.assign({}, spec));
    if (historyList.length > 6) historyList.pop();
    var tray = document.getElementById('disc-history');
    if (!tray) return;
    tray.innerHTML = '';
    historyList.forEach(function (item) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'hist-chip' + (item.seed === state.seed ? ' on' : '');
      b.innerHTML = '<span>#' + item.seed + '</span><small>(' + item.n + ',' + item.m + ')</small>';
      b.title = item.discoveryName + ' · ' + estimateFreq(item) + ' Hz';
      b.addEventListener('click', function () { applySpec(item, false); });
      tray.appendChild(b);
    });
  }

  function applySpec(spec, record) {
    state.shape = spec.shape;
    state.n = spec.n;
    state.m = spec.m;
    state.alpha = spec.alpha;
    state.beta = spec.beta || 0;
    state.n2 = spec.n2 || 5;
    state.m2 = spec.m2 || 2;
    state.rotation = spec.rotation || 0;
    state.seed = spec.seed || randomHex4();
    state.discoveryName = spec.discoveryName || 'Custom Resonance';
    if (!titleEditedByUser) {
      state.title = state.discoveryName;
    }
    fieldKey = '';
    seedParticles(true);
    if (state.reduced) fastConverge(22);
    syncControls();
    if (record !== false) pushHistory(spec);
    else {
      document.querySelectorAll('.hist-chip').forEach(function (el) {
        el.classList.toggle('on', el.textContent.indexOf('#' + state.seed) === 0);
      });
    }
    wake();
  }

  function setLens(v) {
    state.lens = v;
    fieldKey = '';
    document.querySelectorAll('[data-lens]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lens') === v));
    });
    var eqWrap = document.getElementById('ch-eq');
    if (eqWrap) {
      eqWrap.hidden = v === 'art';
      eqWrap.querySelectorAll('[data-panel]').forEach(function (p) {
        p.hidden = p.getAttribute('data-panel') !== v;
      });
    }
    updateProbeReadout();
    wake();
  }

  function sizeCanvas() {
    if (!stageCv) return;
    var r = stageCv.parentElement.getBoundingClientRect();
    var w = Math.max(240, Math.round(r.width));
    CW = w; CH = w;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    stageCv.width = Math.round(CW * DPR);
    stageCv.height = Math.round(CH * DPR);
    paintMain();
  }

  function pointerToPlate(e) {
    var r = stageCv.getBoundingClientRect();
    var pad = r.width * 0.03;
    var size = r.width - pad * 2;
    var nx = ((e.clientX - r.left - pad) / size) * 2 - 1;
    var ny = ((e.clientY - r.top - pad) / size) * 2 - 1;
    nx = Math.max(-0.98, Math.min(0.98, nx));
    ny = Math.max(-0.98, Math.min(0.98, ny));
    if (state.shape === 'circle') {
      var rad = Math.hypot(nx, ny);
      if (rad > 0.96) { nx = (nx / rad) * 0.96; ny = (ny / rad) * 0.96; }
    }
    return [nx, ny];
  }

  function boot() {
    stageCv = document.getElementById('chladni-cv');
    if (!stageCv) return;
    ctx = stageCv.getContext('2d');
    initVisualizers();

    /* Default palette follows current Sanraphically Day/Night theme unless hash specifies one */
    var isDarkTheme = document.documentElement.dataset.theme === 'dark';
    state.palette = isDarkTheme ? 'twilight' : 'daylight';

    if (!loadFromHash()) {
      var initial = makeDiscovery();
      Object.assign(state, initial);
      state.title = initial.discoveryName;
    }

    seedParticles(false);
    fastConverge(state.reduced ? 24 : 10);
    sizeCanvas();
    syncControls();
    pushHistory(state);
    setLens('waves');
    wake();

    new ResizeObserver(sizeCanvas).observe(stageCv.parentElement);

    /* Hover & Bow pointer physics on the Chladni plate */
    var dragging = false;
    stageCv.addEventListener('pointermove', function (e) {
      var pt = pointerToPlate(e);
      state.probe.x = pt[0]; state.probe.y = pt[1]; state.probe.active = true;
      if (dragging) {
        bowImpulse.x = pt[0]; bowImpulse.y = pt[1]; bowImpulse.power = 1.0;
        energy = Math.max(energy, 0.72);
      }
      updateProbeReadout();
      wake();
    });
    stageCv.addEventListener('pointerdown', function (e) {
      dragging = true;
      var pt = pointerToPlate(e);
      state.probe.x = pt[0]; state.probe.y = pt[1]; state.probe.active = true;
      bowImpulse.x = pt[0]; bowImpulse.y = pt[1]; bowImpulse.power = 1.15;
      energy = Math.max(energy, 0.85);
      updateProbeReadout();
      wake();
    });
    window.addEventListener('pointerup', function () { dragging = false; });
    stageCv.addEventListener('pointerleave', function () {
      state.probe.active = false;
      paintMain();
    });

    /* Unique Random Discovery button */
    var btnDisc = document.getElementById('btn-discover');
    if (btnDisc) btnDisc.addEventListener('click', function () { applySpec(makeDiscovery(), true); });

    /* Spacebar shortcut for new discovery when not typing in an input */
    document.addEventListener('keydown', function (e) {
      if (e.code === 'Space' && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement && document.activeElement.tagName) || '')) {
        e.preventDefault();
        applySpec(makeDiscovery(), true);
      }
    });

    /* Geometry, Sliders, Palettes, Lenses */
    document.querySelectorAll('[data-shape]').forEach(function (b) {
      b.addEventListener('click', function () {
        var sh = b.getAttribute('data-shape');
        if (sh === state.shape) return;
        state.shape = sh;
        state.seed = randomHex4();
        state.discoveryName = symmetryName().split(' · ')[0];
        fieldKey = '';
        seedParticles(false);
        if (state.reduced) fastConverge(22);
        syncControls();
        wake();
      });
    });

    function bindRange(id, key, parseFn) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', function () {
        state[key] = parseFn(el.value);
        state.seed = randomHex4();
        fieldKey = '';
        energy = Math.max(energy, 0.92);
        if (state.reduced) fastConverge(16);
        syncControls();
        wake();
      });
    }
    bindRange('ctrl-n', 'n', function (v) { return parseInt(v, 10); });
    bindRange('ctrl-m', 'm', function (v) { return parseInt(v, 10); });
    bindRange('ctrl-alpha', 'alpha', function (v) { return parseFloat(v); });
    bindRange('ctrl-beta', 'beta', function (v) { return parseFloat(v); });

    /* Curated classical presets (1787 Ernst Chladni & Harvard plate favorites) */
    document.querySelectorAll('[data-preset]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.getAttribute('data-preset').split(',');
        applySpec({
          shape: p[0], n: parseInt(p[1], 10), m: parseInt(p[2], 10),
          alpha: parseFloat(p[3]), beta: parseFloat(p[4] || '0'),
          n2: 5, m2: 2, rotation: 0, seed: randomHex4(),
          discoveryName: b.getAttribute('data-label') || 'Classical Mode'
        }, true);
      });
    });

    /* Physics Lenses */
    document.querySelectorAll('[data-lens]').forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-lens');
        setLens(state.lens === v ? 'art' : v);
      });
    });
    document.querySelectorAll('.eq-close').forEach(function (x) {
      x.addEventListener('click', function () { setLens('art'); });
    });

    /* Probe sample buttons inside physics panels */
    document.querySelectorAll('[data-probe]').forEach(function (b) {
      b.addEventListener('click', function () {
        var mode = b.getAttribute('data-probe');
        /* Search plate for exact nodal crossing, peak antinode, or steepest drift slope */
        var bestX = 0.2, bestY = 0.2, bestScore = -1e9;
        for (var yi = -18; yi <= 18; yi++) {
          for (var xi = -18; xi <= 18; xi++) {
            var sx = xi / 20, sy = yi / 20;
            if (state.shape === 'circle' && sx * sx + sy * sy > 0.85) continue;
            var w = evalW(sx, sy), aw = Math.abs(w), g = evalGrad(sx, sy), gm = Math.hypot(g[0], g[1]);
            var sc = mode === 'node' ? (-aw * 10 + gm * 0.25)
              : (mode === 'antinode' ? aw : (aw * gm));
            if (sc > bestScore) { bestScore = sc; bestX = sx; bestY = sy; }
          }
        }
        state.probe.x = bestX; state.probe.y = bestY; state.probe.active = true;
        updateProbeReadout();
        wake();
      });
    });

    /* Print Palettes & Layout */
    document.querySelectorAll('[data-palette]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.palette = b.getAttribute('data-palette');
        fieldKey = '';
        syncControls();
        paintMain();
      });
    });
    document.querySelectorAll('[data-layout]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.layout = b.getAttribute('data-layout');
        syncControls();
      });
    });

    var inpTitle = document.getElementById('inp-title');
    if (inpTitle) inpTitle.addEventListener('input', function () {
      titleEditedByUser = inpTitle.value.trim().length > 0;
      state.title = inpTitle.value;
      syncControls();
    });
    var inpSub = document.getElementById('inp-sub');
    if (inpSub) inpSub.addEventListener('input', function () { state.subtitle = inpSub.value; syncControls(); });
    var inpCol = document.getElementById('inp-colophon');
    if (inpCol) inpCol.addEventListener('change', function () { state.includeColophon = inpCol.checked; });

    /* Export buttons */
    document.querySelectorAll('[data-export]').forEach(function (b) {
      b.addEventListener('click', function () { exportAs(b.getAttribute('data-export')); });
    });

    /* Copy shareable discovery link */
    var btnShare = document.getElementById('btn-share');
    if (btnShare) {
      btnShare.addEventListener('click', function () {
        var url = location.href.split('#')[0] + encodeHash();
        var sub = btnShare.querySelector('span');
        var status = document.getElementById('export-status');
        function done(ok) {
          if (sub) {
            var old = sub.textContent;
            sub.textContent = ok ? 'Copied ✦' : 'Ready in URL';
            setTimeout(function () { sub.textContent = old; }, 2200);
          }
          if (status) status.textContent = ok ? 'Shareable discovery link copied to clipboard.' : 'Discovery seed saved in the page URL.';
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(function () { done(true); }, function () { done(false); });
        } else {
          done(false);
        }
      });
    }

    /* Rescatter / Re-bow sand button */
    var btnScatter = document.getElementById('btn-scatter');
    if (btnScatter) {
      btnScatter.addEventListener('click', function () {
        seedParticles(false);
        if (state.reduced) fastConverge(22);
        wake();
      });
    }

    /* Pure Tone audio toggle */
    var btnSound = document.getElementById('btn-sound');
    if (btnSound) {
      btnSound.addEventListener('click', function () {
        state.soundOn = !state.soundOn;
        btnSound.setAttribute('aria-pressed', String(state.soundOn));
        btnSound.querySelector('span').textContent = state.soundOn ? 'Tone On' : 'Pure Tone';
        updateSound();
      });
    }

    /* Pause/Play motion */
    var btnPause = document.getElementById('btn-pause');
    if (btnPause) {
      btnPause.addEventListener('click', function () {
        state.paused = !state.paused;
        btnPause.setAttribute('aria-pressed', String(state.paused));
        btnPause.querySelector('span').textContent = state.paused ? 'Resume' : 'Pause';
        if (!state.paused) wake();
      });
    }

    /* Sync default palette if user toggles Day/Night while on daylight/twilight */
    document.addEventListener('sanra:theme', function (e) {
      var dark = e.detail && e.detail.theme === 'dark';
      if (state.palette === 'daylight' || state.palette === 'twilight') {
        state.palette = dark ? 'twilight' : 'daylight';
        fieldKey = '';
        syncControls();
        paintMain();
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        if (state.soundOn && gainNode && audioCtx) gainNode.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.05);
      } else {
        if (state.soundOn) updateSound();
        wake();
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
