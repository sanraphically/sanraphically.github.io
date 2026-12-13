/* Sanraphically · Sanctuary Playlist Visual-Audio Experience
   Tracks (each with 30s perceptual fade-in & 30s decrescendo / diminuendo):
     1. QSqVRNWGlKI — Mrs Magic (orchestral-version) · Strawberry Guy (4/4, 80->132 BPM)
     2. MkTKLGScWKY — Beanie (Ambient Version) · Chezile, VØVK (3/4 waltz, ♩ = 139 from the sheet)
        The 2:32 upload (qcboKr_2JPA) is blocked from playing on other sites, so this uses
        VØVK's own 1-hour upload of the same ambient version and stops after one 2:32 pass.
     3. v0YTP4nXgYA — Đi Qua Cầu Vồng (Beat) · Phúc Bồ, Rick, Kellie (instrumental, 4/4, 118 BPM)
   - A track YouTube refuses to play here is skipped instead of leaving the player stuck
   - Pause / Off with localStorage track + timestamp resume
   - Angelic beat-synced musical notes:
     * Day mode: soft white notes with dreamy pastel-pink backdrop shadow & rose-blush halo
     * Night mode: pure white notes with soft, ethereal bioluminescent cobalt-blue dinoflagellate glow */
(function () {
  'use strict';

  var FADE_IN_SEC = 30;
  var FADE_OUT_SEC = 30;
  var STORAGE_TIME = 'sanra-music-t';
  var STORAGE_IDX = 'sanra-music-idx';
  var STORAGE_OFF = 'sanra-music-off';

  var TRACKS = [
    {
      id: 'QSqVRNWGlKI',
      title: 'Mrs Magic (orchestral)',
      artist: 'Strawberry Guy',
      dur: 221,
      meter: 4,
      bpmIntro: 80,
      introSec: 14,
      bpm: 132,
      glyphs: ['♪', '♫', '♬', '♩', '♫', '♪', '𝄞']
    },
    {
      id: 'MkTKLGScWKY',
      title: 'Beanie (Ambient Version)',
      artist: 'Chezile',
      dur: 152,
      end: 152, // one pass of the 2:32 piece, then the playlist moves on
      meter: 3, // 3/4 waltz (♩ = 139 from the sheet music)
      bpmIntro: 139,
      introSec: 0,
      bpm: 139,
      glyphs: ['♩', '♪', '♫', '♪', '♫', '𝄞']
    },
    {
      id: 'v0YTP4nXgYA',
      title: 'Đi Qua Cầu Vồng (Beat)',
      artist: 'Phúc Bồ, Rick, Kellie',
      dur: 220,
      meter: 4,
      bpmIntro: 118,
      introSec: 0,
      bpm: 118,
      glyphs: ['♪', '♫', '♩', '♬', '♪', '♫', '𝄞']
    }
  ];

  /* Arguments for load/cue: a track with `end` stops there instead of at the video's end */
  function vidArgs(tr, startAt) {
    var a = { videoId: tr.id, startSeconds: startAt || 0 };
    if (tr.end) a.endSeconds = tr.end;
    return a;
  }
  /* The player reports the whole video's length; a track with `end` is only that long */
  function playLen(tr, d) {
    return tr.end ? Math.min(d, tr.end) : d;
  }

  var root = document.documentElement;
  var isDark = function () { return root.dataset.theme === 'dark'; };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || (function () {
    try { return localStorage.getItem('disp-calm') === '1'; } catch (e) { return false; }
  })();

  /* DOM refs */
  var dock = document.getElementById('music-dock');
  var cv = document.getElementById('music-notes');
  if (!dock || !cv) return;

  var btnPlay = document.getElementById('m-play');
  var btnOff = document.getElementById('m-off');
  var btnExpand = document.getElementById('m-expand');
  var btnPrev = document.getElementById('m-prev');
  var btnNext = document.getElementById('m-next');
  var drawer = document.getElementById('m-drawer');
  var titleEl = document.getElementById('m-title');
  var statusEl = document.getElementById('m-status');
  var timeEl = document.getElementById('m-time');
  var envBar = document.getElementById('m-env');
  var listEl = document.getElementById('m-tracks');
  var iframeEl = document.getElementById('yt-mrs-magic');

  /* Canvas state */
  var g = cv.getContext('2d');
  var W = 0, H = 0, DPR = 1, raf = 0;
  var notes = [], wakes = [];

  /* Playback & envelope state */
  var player = null;
  var playerReady = false;
  var playing = false;
  var userOff = false;
  var waitingGesture = false;
  var trackIdx = 0;
  var savedTime = 0;
  var trackDur = TRACKS[0].dur;
  var lastTime = 0;
  var lastTickPerf = 0;
  var lastBeatIndex = -1;
  var lastSavePerf = 0;
  var currentEnv = 0;
  var pendingPlay = false;
  var blockedRun = 0;   // songs YouTube refused in a row (stops the skip loop if all are blocked)
  var switchedAt = 0;   // when the last song change happened (ignores a late "ended" from the old song)

  try {
    userOff = localStorage.getItem(STORAGE_OFF) === '1';
    var si = parseInt(localStorage.getItem(STORAGE_IDX) || '0', 10);
    /* A saved place in a song that has since left the playlist starts fresh from track 1 */
    if (isFinite(si) && si >= 0 && si < TRACKS.length) {
      trackIdx = si;
      trackDur = TRACKS[trackIdx].dur;
      var st = parseFloat(localStorage.getItem(STORAGE_TIME) || '0');
      if (isFinite(st) && st > 0 && st < trackDur - 4) savedTime = st;
    }
  } catch (e) {}

  function curTrack() { return TRACKS[trackIdx] || TRACKS[0]; }

  /* ---------------- Smooth 30s Fade-In & 30s Decrescendo / Diminuendo Envelope ---------------- */
  function computeEnvelope(curSec, durSec) {
    var d = durSec > 20 ? durSec : curTrack().dur;
    var fIn = Math.min(FADE_IN_SEC, d * 0.45);
    var fOut = Math.min(FADE_OUT_SEC, d * 0.45);
    var t = Math.max(0, Math.min(d, curSec));
    var fadeIn = Math.min(1, t / Math.max(1, fIn));
    var rem = Math.max(0, d - t);
    var fadeOut = Math.min(1, rem / Math.max(1, fOut));
    var eIn = fadeIn * fadeIn * (3 - 2 * fadeIn);
    var eOut = fadeOut * fadeOut * (3 - 2 * fadeOut);
    return Math.max(0, Math.min(1, Math.min(eIn, eOut)));
  }

  function formatTime(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function persistState(tSec, isOff) {
    try {
      localStorage.setItem(STORAGE_IDX, String(trackIdx));
      if (typeof tSec === 'number' && isFinite(tSec)) {
        localStorage.setItem(STORAGE_TIME, tSec.toFixed(1));
      }
      if (typeof isOff === 'boolean') {
        localStorage.setItem(STORAGE_OFF, isOff ? '1' : '0');
      }
    } catch (e) {}
  }

  function buildTrackList() {
    if (!listEl) return;
    listEl.innerHTML = '';
    TRACKS.forEach(function (tr, idx) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'm-trk' + (idx === trackIdx ? ' on' : '');
      b.setAttribute('aria-current', idx === trackIdx ? 'true' : 'false');
      b.innerHTML = '<span class="m-tn">0' + (idx + 1) + '</span><span class="m-tt"><b></b><small></small></span>';
      b.querySelector('b').textContent = tr.title;
      b.querySelector('small').textContent = tr.artist;
      b.addEventListener('click', function () { selectTrack(idx, true); });
      listEl.appendChild(b);
    });
  }

  function syncUI() {
    var tr = curTrack();
    dock.classList.toggle('is-playing', playing);
    dock.classList.toggle('is-waiting', waitingGesture && !playing && !userOff);
    dock.classList.toggle('is-off', userOff);
    if (titleEl) titleEl.textContent = tr.title;
    if (iframeEl) iframeEl.title = tr.title + ' — ' + tr.artist;
    if (btnPlay) {
      btnPlay.setAttribute('aria-pressed', String(playing));
      btnPlay.setAttribute('aria-label', (playing ? 'Pause ' : 'Play ') + tr.title);
      var lbl = btnPlay.querySelector('.m-lbl');
      if (lbl) {
        if (playing) lbl.textContent = 'Pause';
        else if (userOff) lbl.textContent = 'Play';
        else if (savedTime > 2) lbl.textContent = 'Resume';
        else lbl.textContent = 'Play';
      }
    }
    if (btnOff) btnOff.setAttribute('aria-pressed', String(userOff));
    if (listEl) {
      [].forEach.call(listEl.children, function (el, idx) {
        el.classList.toggle('on', idx === trackIdx);
        el.setAttribute('aria-current', idx === trackIdx ? 'true' : 'false');
      });
    }
    if (statusEl) {
      if (userOff) {
        statusEl.textContent = savedTime > 1 ? ('Off · saved at ' + formatTime(savedTime)) : 'Off';
      } else if (playing) {
        var rem = Math.max(0, trackDur - lastTime);
        if (lastTime < Math.min(FADE_IN_SEC, trackDur * 0.45)) statusEl.textContent = 'Crescendo · fading in';
        else if (rem <= Math.min(FADE_OUT_SEC, trackDur * 0.45)) statusEl.textContent = 'Decrescendo · fading out';
        else statusEl.textContent = tr.artist;
      } else if (waitingGesture) {
        statusEl.textContent = 'Tap Play to hear ' + tr.title;
      } else {
        statusEl.textContent = savedTime > 1 ? ('Paused · ' + formatTime(savedTime)) : (tr.artist + ' · paused');
      }
    }
    if (timeEl) timeEl.textContent = formatTime(lastTime) + ' / ' + formatTime(trackDur);
    if (envBar) envBar.style.transform = 'scaleX(' + (playing ? Math.max(0.06, currentEnv) : 0).toFixed(3) + ')';
  }

  /* ---------------- Canvas Sizing & Softened Bioluminescent / Pastel-Pink Note Engine ---------------- */
  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, W * H > 900000 ? 1.5 : 2);
    cv.width = Math.max(2, Math.round(W * DPR));
    cv.height = Math.max(2, Math.round(H * DPR));
  }

  function rand(a, b) { return a + Math.random() * (b - a); }

  function pickSpawnOrigin() {
    var mob = W < 720;
    var r = Math.random();
    if (r < 0.28 && window.scrollY < H * 0.72) {
      var harp = document.querySelector('.harp');
      if (harp) {
        var hr = harp.getBoundingClientRect();
        if (hr.width > 0 && hr.bottom > 40) {
          return {
            x: hr.left + rand(-18, hr.width + 12),
            y: Math.min(H - 60, hr.top + hr.height * rand(0.32, 0.72)),
            zone: 'harp'
          };
        }
      }
    }
    if (r < 0.46) {
      var dr = dock.getBoundingClientRect();
      return {
        x: dr.left + rand(12, Math.max(40, dr.width - 12)),
        y: dr.bottom + rand(2, 18),
        zone: 'dock'
      };
    }
    var onLeft = Math.random() < 0.48;
    var marginW = mob ? W * 0.16 : Math.min(180, W * 0.14);
    var x = onLeft ? rand(18, Math.max(36, marginW)) : rand(W - Math.max(36, marginW), W - 18);
    var y = rand(H * 0.38, H * 0.90);
    return { x: x, y: y, zone: onLeft ? 'left' : 'right' };
  }

  function spawnBeatNotes(beatIdx, curSec, env) {
    if (reduce) return;
    var dark = isDark();
    var tr = curTrack();
    var meter = tr.meter || 4;
    var accent = (beatIdx % meter === 0) ? 1.0 : (beatIdx % 2 === 0 ? 0.76 : 0.56);
    var count = (W < 680 ? 1 : (accent > 0.9 ? 2 : 1));
    if (env < 0.08) count = 1;

    for (var i = 0; i < count; i++) {
      var org = pickSpawnOrigin();
      var glyph = tr.glyphs[(beatIdx + i * 2) % tr.glyphs.length];
      var scaleEnv = 0.65 + 0.45 * env;
      var size = (glyph === '𝄞' ? rand(23, 32) : rand(17, 28)) * (0.85 + 0.25 * accent) * scaleEnv;

      var vx = (org.zone === 'left' ? rand(4, 18) : (org.zone === 'right' || org.zone === 'dock' ? rand(-18, -4) : rand(-14, 14)));
      var vy = org.zone === 'dock' ? rand(14, 28) : -rand(32, 58) * (0.85 + 0.25 * accent);

      notes.push({
        x: org.x, y: org.y, vx: vx, vy: vy,
        glyph: glyph, size: size,
        rot: rand(-0.22, 0.22), vrot: rand(-0.34, 0.34),
        swayPh: rand(0, Math.PI * 2), swayF: rand(1.1, 2.1), swayA: rand(10, 22),
        age: 0, life: rand(3.2, 4.8),
        env: Math.max(0.28, env), accent: accent
      });

      var sparkN = dark ? (W < 680 ? 3 : 5) : (W < 680 ? 3 : 5);
      for (var s = 0; s < sparkN; s++) {
        var ang = rand(0, Math.PI * 2);
        var spd = rand(10, 36);
        wakes.push({
          x: org.x + rand(-6, 6), y: org.y + rand(-6, 6),
          vx: Math.cos(ang) * spd + vx * 0.25,
          vy: Math.sin(ang) * spd + vy * 0.22,
          r: rand(0.95, dark ? 2.2 : 2.2),
          age: 0, life: rand(0.9, 1.8),
          env: Math.max(0.26, env)
        });
      }
    }
    if (notes.length > 42) notes.splice(0, notes.length - 42);
    if (wakes.length > 120) wakes.splice(0, wakes.length - 120);
  }

  function paintNotes(dt) {
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    g.clearRect(0, 0, W, H);
    if (!notes.length && !wakes.length) return;

    var dark = isDark();

    /* 1. Wake sparks: gentle moonlit dinoflagellate cobalt-blue shimmer in Night; pastel rose in Day */
    g.save();
    if (dark) g.globalCompositeOperation = 'lighter';
    wakes = wakes.filter(function (w) {
      w.age += dt;
      if (w.age >= w.life) return false;
      var u = w.age / w.life;
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      w.vx *= Math.pow(0.25, dt);
      w.vy *= Math.pow(0.35, dt);
      var a = Math.sin(u * Math.PI) * (1 - u * 0.4) * w.env * (dark ? 0.56 : 0.65);

      if (dark) {
        var rg = g.createRadialGradient(w.x, w.y, 0, w.x, w.y, w.r * 4.4);
        rg.addColorStop(0, 'rgba(222,244,255,' + (a * 0.80).toFixed(3) + ')');
        rg.addColorStop(0.38, 'rgba(72,150,248,' + (a * 0.42).toFixed(3) + ')');
        rg.addColorStop(0.76, 'rgba(28,86,214,' + (a * 0.14).toFixed(3) + ')');
        rg.addColorStop(1, 'rgba(16,60,180,0)');
        g.fillStyle = rg;
        g.beginPath(); g.arc(w.x, w.y, w.r * 4.4, 0, Math.PI * 2); g.fill();
      } else {
        var pg = g.createRadialGradient(w.x, w.y, 0, w.x, w.y, w.r * 4.4);
        pg.addColorStop(0, 'rgba(255,255,255,' + (a * 0.95).toFixed(3) + ')');
        pg.addColorStop(0.42, 'rgba(255,186,218,' + (a * 0.58).toFixed(3) + ')');
        pg.addColorStop(1, 'rgba(255,176,214,0)');
        g.fillStyle = pg;
        g.beginPath(); g.arc(w.x, w.y, w.r * 4.4, 0, Math.PI * 2); g.fill();
      }
      return true;
    });
    g.restore();

    /* 2. Angelic beat-leaping musical notes */
    g.textAlign = 'center';
    g.textBaseline = 'middle';

    notes = notes.filter(function (n) {
      n.age += dt;
      if (n.age >= n.life) return false;
      var u = n.age / n.life;
      var popIn = Math.min(1, n.age / 0.22);
      var scale = (0.55 + 0.55 * (1 - Math.pow(1 - popIn, 3))) * (1 + 0.12 * Math.exp(-n.age * 4.5));
      var alpha = (u < 0.10 ? u / 0.10 : (u > 0.68 ? Math.pow(1 - (u - 0.68) / 0.32, 1.5) : 1)) * n.env;

      n.x += (n.vx + Math.sin(n.age * n.swayF + n.swayPh) * n.swayA) * dt;
      n.y += n.vy * dt;
      n.vy *= Math.pow(0.76, dt);
      n.rot += n.vrot * dt * 0.35;

      if (dark && u < 0.65 && Math.random() < dt * 2.0) {
        wakes.push({
          x: n.x + rand(-4, 4), y: n.y + 5,
          vx: rand(-7, 7), vy: rand(4, 12),
          r: rand(0.9, 1.7), age: 0, life: rand(0.7, 1.3), env: alpha * 0.58
        });
      }

      var haloR = n.size * (dark ? 1.65 : 1.75) * scale;

      g.save();
      g.translate(n.x, n.y);

      if (dark) {
        /* NIGHT MODE: Soft, ethereal bioluminescent cobalt-blue bay aura + pure luminous white note */
        g.globalCompositeOperation = 'lighter';
        var bg = g.createRadialGradient(0, 0, 0, 0, 0, haloR);
        bg.addColorStop(0, 'rgba(176,226,255,' + (alpha * 0.32).toFixed(3) + ')');
        bg.addColorStop(0.32, 'rgba(66,142,248,' + (alpha * 0.24).toFixed(3) + ')');
        bg.addColorStop(0.66, 'rgba(28,84,212,' + (alpha * 0.10).toFixed(3) + ')');
        bg.addColorStop(1, 'rgba(14,48,164,0)');
        g.fillStyle = bg;
        g.beginPath(); g.arc(0, 0, haloR, 0, Math.PI * 2); g.fill();

        g.rotate(n.rot);
        g.scale(scale, scale);
        g.font = '300 ' + Math.round(n.size) + 'px Georgia, "Times New Roman", serif';
        g.shadowColor = 'rgba(54, 140, 248, ' + (alpha * 0.64).toFixed(3) + ')';
        g.shadowBlur = 12;
        g.fillStyle = 'rgba(246, 251, 255, ' + Math.min(0.94, alpha * 0.92).toFixed(3) + ')';
        g.fillText(n.glyph, 0, 0);
        g.shadowColor = 'rgba(176, 226, 255, ' + (alpha * 0.46).toFixed(3) + ')';
        g.shadowBlur = 4;
        g.fillText(n.glyph, 0, 0);
      } else {
        /* DAY MODE: Soft white angelic note cradled in a luminous light-pink backdrop shadow */
        var dg = g.createRadialGradient(0, 2, 0, 0, 2, haloR);
        dg.addColorStop(0, 'rgba(255,172,212,' + (alpha * 0.58).toFixed(3) + ')');
        dg.addColorStop(0.36, 'rgba(255,194,224,' + (alpha * 0.42).toFixed(3) + ')');
        dg.addColorStop(0.72, 'rgba(255,214,234,' + (alpha * 0.16).toFixed(3) + ')');
        dg.addColorStop(1, 'rgba(255,214,234,0)');
        g.fillStyle = dg;
        g.beginPath(); g.arc(0, 2, haloR, 0, Math.PI * 2); g.fill();

        g.rotate(n.rot);
        g.scale(scale, scale);
        g.font = '300 ' + Math.round(n.size) + 'px Georgia, "Times New Roman", serif';
        g.shadowColor = 'rgba(242, 134, 186, ' + (alpha * 0.82).toFixed(3) + ')';
        g.shadowBlur = 13;
        g.shadowOffsetY = 2;
        g.fillStyle = 'rgba(255, 255, 255, ' + Math.min(1, alpha * 0.98).toFixed(3) + ')';
        g.fillText(n.glyph, 0, 0);
        g.shadowBlur = 0;
        g.shadowOffsetY = 0;
        g.lineWidth = 0.65;
        g.strokeStyle = 'rgba(238, 148, 194, ' + (alpha * 0.48).toFixed(3) + ')';
        g.strokeText(n.glyph, 0, 0);
      }

      g.restore();
      return true;
    });
  }

  /* ---------------- Audio-Visual Sync Loop ---------------- */
  function tick(nowPerf) {
    raf = 0;
    if (document.hidden) return;
    var dt = lastTickPerf ? Math.min(0.05, (nowPerf - lastTickPerf) / 1000) : 0.016;
    lastTickPerf = nowPerf;

    if (playing && playerReady && player && typeof player.getCurrentTime === 'function') {
      try {
        /* Right after a song change the player still reports the old song's time for a moment;
           reading it would jump the fade-in envelope to full volume */
        var vd = player.getVideoData ? player.getVideoData() : null;
        if (!vd || !vd.video_id || vd.video_id === curTrack().id) {
          var cur = player.getCurrentTime();
          var dur = player.getDuration();
          if (dur && dur > 20) trackDur = playLen(curTrack(), dur);
          if (isFinite(cur)) lastTime = cur;
        }
      } catch (e) {
        lastTime += dt;
      }

      /* A track cut short with `end`: move on once that point is reached */
      if (curTrack().end && lastTime >= curTrack().end - 0.3) {
        selectTrack(trackIdx + 1, true);
        raf = requestAnimationFrame(tick);
        return;
      }

      /* Smooth 30s fade-in & 30s decrescendo/diminuendo */
      currentEnv = computeEnvelope(lastTime, trackDur);
      try {
        if (player && typeof player.setVolume === 'function') {
          player.setVolume(Math.round(currentEnv * 100));
        }
      } catch (e) {}

      /* Per-track beat scheduler */
      var tr = curTrack(), beatIdx;
      if (tr.introSec > 0 && lastTime < tr.introSec) {
        beatIdx = Math.floor(lastTime * (tr.bpmIntro / 60) * 1.5);
      } else {
        beatIdx = 100 + Math.floor(Math.max(0, lastTime - tr.introSec) * (tr.bpm / 60));
      }
      if (beatIdx !== lastBeatIndex) {
        lastBeatIndex = beatIdx;
        spawnBeatNotes(beatIdx, lastTime, currentEnv);
      }

      if (nowPerf - lastSavePerf > 2000) {
        lastSavePerf = nowPerf;
        persistState(lastTime, false);
        syncUI();
      } else if (timeEl) {
        timeEl.textContent = formatTime(lastTime) + ' / ' + formatTime(trackDur);
        if (envBar) envBar.style.transform = 'scaleX(' + Math.max(0.06, currentEnv).toFixed(3) + ')';
      }
    }

    paintNotes(dt);

    if (playing || notes.length || wakes.length) {
      raf = requestAnimationFrame(tick);
    } else {
      lastTickPerf = 0;
    }
  }

  function wake() {
    if (!raf && !document.hidden && (playing || notes.length || wakes.length)) {
      lastTickPerf = performance.now();
      raf = requestAnimationFrame(tick);
    }
  }

  /* ---------------- Beat lookup for the hero arrow ---------------- */
  /* Seconds from now to the beat nearest `want`, between min and max (bar = first beats of bars only).
     null when nothing is playing. */
  function beatIn(min, max, want, bar) {
    if (!playing || !player || typeof player.getCurrentTime !== 'function') return null;
    var tr = curTrack(), now, best = null;
    try { now = player.getCurrentTime(); } catch (e) { return null; }
    if (!isFinite(now)) return null;
    function consider(at) {
      var d = at - now;
      if (d >= min && d <= max && (best === null || Math.abs(d - want) < Math.abs(best - want))) best = d;
    }
    var step, t;
    for (step = 60 / tr.bpmIntro * (bar ? tr.meter : 1), t = 0; t < tr.introSec; t += step) consider(t);
    for (step = 60 / tr.bpm * (bar ? tr.meter : 1), t = tr.introSec; t < tr.dur; t += step) consider(t);
    return best;
  }
  /* Tell the page when music first starts on this visit. YouTube can report "playing" for a moment
     even when the browser blocks autoplay, so an untapped start only counts once it has lasted. */
  var startedByTap = false, announced = false;
  function announceStart() {
    if (announced) return;
    if (startedByTap) announced = true;
    else setTimeout(function () { if (playing) announced = true; }, 1500);
    document.dispatchEvent(new CustomEvent('sanra:music', { detail: { tap: startedByTap } }));
  }

  /* ---------------- Track Switching & Playback Controls ---------------- */
  function selectTrack(idx, autoPlay) {
    trackIdx = ((idx % TRACKS.length) + TRACKS.length) % TRACKS.length;
    switchedAt = performance.now();
    var tr = curTrack();
    trackDur = tr.dur;
    lastTime = 0;
    savedTime = 0;
    lastBeatIndex = -1;
    currentEnv = 0;
    if (autoPlay) {
      userOff = false;
      waitingGesture = false;
    }
    persistState(0, userOff);
    if (playerReady && player && typeof player.loadVideoById === 'function') {
      try {
        player.setVolume(0);
        if (autoPlay) {
          player.unMute();
          player.loadVideoById(vidArgs(tr, 0));
          spawnBeatNotes(0, 0, 0.55);
          wake();
        } else {
          player.cueVideoById(vidArgs(tr, 0));
        }
      } catch (e) {}
    } else if (autoPlay) {
      pendingPlay = true;
    }
    syncUI();
  }

  function startPlayback(fromGesture) {
    if (fromGesture) startedByTap = true;
    userOff = false;
    waitingGesture = false;
    persistState(savedTime || lastTime, false);
    if (!playerReady || !player) {
      pendingPlay = true;
      syncUI();
      return;
    }
    try {
      var tr = curTrack();
      var resumeAt = savedTime > 1 ? savedTime : lastTime;
      var env = computeEnvelope(resumeAt, trackDur);
      var loadedId = '';
      try { loadedId = (player.getVideoData && player.getVideoData().video_id) || ''; } catch (e) {}
      player.unMute();
      player.setVolume(Math.round(env * 100));
      if (loadedId && loadedId !== tr.id) {
        player.loadVideoById(vidArgs(tr, resumeAt));
      } else {
        if (resumeAt > 1 && Math.abs((player.getCurrentTime() || 0) - resumeAt) > 1.5) {
          player.seekTo(resumeAt, true);
        }
        player.playVideo();
      }
      if (fromGesture) {
        spawnBeatNotes(Math.max(0, lastBeatIndex + 1), resumeAt, Math.max(0.45, env));
        wake();
      }
    } catch (e) {}
    syncUI();
  }

  function pausePlayback() {
    waitingGesture = false;
    if (playerReady && player) {
      try {
        var cur = player.getCurrentTime();
        if (isFinite(cur)) { lastTime = cur; savedTime = cur; }
        player.pauseVideo();
      } catch (e) {}
    }
    playing = false;
    persistState(savedTime, false);
    syncUI();
  }

  function turnOff() {
    waitingGesture = false;
    userOff = true;
    if (playerReady && player) {
      try {
        var cur = player.getCurrentTime();
        if (isFinite(cur) && cur > 0) { lastTime = cur; savedTime = cur; }
        player.pauseVideo();
      } catch (e) {}
    }
    playing = false;
    persistState(savedTime, true);
    setDrawer(false);
    syncUI();
  }

  function setDrawer(open) {
    dock.classList.toggle('open', open);
    if (drawer) drawer.setAttribute('aria-hidden', String(!open));
    if (btnExpand) {
      btnExpand.setAttribute('aria-expanded', String(open));
      btnExpand.setAttribute('aria-label', open ? 'Hide YouTube player' : 'Show YouTube player');
    }
  }

  if (btnPlay) btnPlay.addEventListener('click', function () { if (playing) pausePlayback(); else startPlayback(true); });
  if (btnOff) btnOff.addEventListener('click', function () { if (userOff) startPlayback(true); else turnOff(); });
  if (btnExpand) btnExpand.addEventListener('click', function () { setDrawer(!dock.classList.contains('open')); });
  if (btnPrev) btnPrev.addEventListener('click', function () { selectTrack(trackIdx - 1, true); });
  if (btnNext) btnNext.addEventListener('click', function () { selectTrack(trackIdx + 1, true); });

  function armFirstGesture() {
    if (userOff || playing) return;
    waitingGesture = true;
    syncUI();
    function onGesture(e) {
      if (e.target && e.target.closest && e.target.closest('#m-off')) return;
      window.removeEventListener('pointerdown', onGesture, true);
      window.removeEventListener('keydown', onGesture, true);
      if (!userOff && !playing) startPlayback(true);
    }
    window.addEventListener('pointerdown', onGesture, { capture: true });
    window.addEventListener('keydown', onGesture, { capture: true });
  }

  /* ---------------- YouTube IFrame Player API Initialization ---------------- */
  function initYTPlayer() {
    if (!iframeEl || !window.YT || !window.YT.Player) return;
    player = new window.YT.Player(iframeEl, {
      events: {
        onReady: function () {
          playerReady = true;
          var tr = curTrack();
          try {
            var d = player.getDuration();
            if (d && d > 20) trackDur = playLen(tr, d);
          } catch (e) {}
          if (userOff) {
            try {
              if (trackIdx !== 0) player.cueVideoById(vidArgs(tr, savedTime));
              else player.pauseVideo();
            } catch (e) {}
            syncUI();
            return;
          }
          try {
            var startAt = savedTime > 1 ? savedTime : 0;
            lastTime = startAt;
            currentEnv = computeEnvelope(startAt, trackDur);
            player.setVolume(Math.round(currentEnv * 100));
            if (trackIdx !== 0) {
              player.loadVideoById(vidArgs(tr, startAt));
            } else {
              if (startAt > 1) player.seekTo(startAt, true);
              player.playVideo();
            }
          } catch (e) {}

          if (pendingPlay) {
            pendingPlay = false;
            startPlayback(true);
          }

          setTimeout(function () {
            if (!playing && !userOff) armFirstGesture();
          }, 1100);
          syncUI();
        },
        onStateChange: function (ev) {
          var S = window.YT && window.YT.PlayerState;
          if (!S) return;
          if (ev.data === S.PLAYING) {
            playing = true;
            announceStart();
            userOff = false;
            waitingGesture = false;
            blockedRun = 0;
            try {
              var d = player.getDuration();
              if (d && d > 20) trackDur = playLen(curTrack(), d);
              var cur = player.getCurrentTime();
              if (isFinite(cur)) lastTime = cur;
            } catch (e) {}
            currentEnv = computeEnvelope(lastTime, trackDur);
            try { player.setVolume(Math.round(currentEnv * 100)); } catch (e) {}
            wake();
            syncUI();
          } else if (ev.data === S.PAUSED) {
            playing = false;
            try {
              var c2 = player.getCurrentTime();
              if (isFinite(c2)) { lastTime = c2; savedTime = c2; }
            } catch (e) {}
            persistState(savedTime, userOff);
            syncUI();
          } else if (ev.data === S.ENDED) {
            /* Smoothly advance to the next sanctuary track with a fresh 30s fade-in!
               (An "ended" that arrives just after a song change belongs to the old song.) */
            if (!userOff && performance.now() - switchedAt > 1500) selectTrack(trackIdx + 1, true);
          }
        },
        onError: function (ev) {
          /* 101/150: the owner blocks playback on other sites; 100: removed; 2/5: bad id or player.
             Skip to the next song rather than sitting on "This video is unavailable". */
          blockedRun++;
          playing = false;
          if (blockedRun >= TRACKS.length) {
            if (statusEl) statusEl.textContent = 'YouTube won’t play these songs here right now';
            return;
          }
          if (!userOff) selectTrack(trackIdx + 1, true);
        }
      }
    });
  }

  var prevReady = window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady = function () {
    if (typeof prevReady === 'function') prevReady();
    initYTPlayer();
  };
  if (window.YT && window.YT.Player) {
    initYTPlayer();
  } else {
    var tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.async = true;
    document.head.appendChild(tag);
  }

  window.addEventListener('beforeunload', function () {
    if (lastTime > 0) persistState(lastTime, userOff);
  });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) wake();
  });
  window.addEventListener('resize', resize);

  buildTrackList();
  resize();
  syncUI();

  window.SanraMusic = {
    tracks: TRACKS,
    computeEnvelope: computeEnvelope,
    selectTrack: selectTrack,
    beatIn: beatIn,
    spawnDemoBurst: function (env) {
      var e = env != null ? env : 0.88;
      for (var k = 0; k < 5; k++) spawnBeatNotes(k, 2 + k * 0.5, e);
      wake();
    },
    openDrawer: setDrawer
  };
})();
