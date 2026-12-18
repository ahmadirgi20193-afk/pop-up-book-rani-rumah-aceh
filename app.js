/* Buku Pop-Up Digital — Petualangan Rani Mengenal Rumoh Aceh
   Halaman 1..12  |  gambarN = tampilan diam halaman N
   videoN = animasi dari halaman N ke halaman N+1 (video1: buka sampul, video11: tutup buku)
   audioN = narasi halaman N                                                          */
(function () {
  'use strict';

  var TOTAL = 12;
  var TITLES = [
    'Sampul Depan',
    'Cover Terbuka',
    'Awal Petualangan',
    'Mengenal Rumoh Aceh',
    'Keunikan Bentuk Rumoh',
    'Bagian-Bagian Rumoh Aceh',
    'Ruangan di Dalam Rumoh',
    'Bahan Pembuatan Rumoh Aceh',
    'Nilai Budaya Rumoh Aceh',
    'Ayo Bermain dan Mengingat (Kuis)',
    'Akhir Petualangan',
    'Penutup Terima Kasih'
  ];

  var $ = function (id) { return document.getElementById(id); };
  var app = $('app'), stage = $('stage'), vid = $('vid');
  var stills = [$('stillA'), $('stillB')];
  var btnPrev = $('btnPrev'), btnNext = $('btnNext'), btnSkip = $('btnSkip');
  var btnListen = $('btnListen'), btnSound = $('btnSound'), btnFull = $('btnFull');
  var hint = $('hint'), toastEl = $('toast');

  var page = 1;          // halaman yang sedang tampil
  var busy = false;      // video transisi sedang berjalan
  var soundOn = true;
  var narration = null;  // objek Audio yang sedang aktif
  var narrationToken = 0;
  var transitionToken = 0;
  var frontIdx = 0;      // indeks <img> yang sedang tampil
  var toastTimer = null;

  var img = function (n) { return 'images/gambar' + n + '.jpg'; };
  var vidSrc = function (n) { return 'video/video' + n + '.mp4'; };
  var audSrc = function (n) { return 'audio/audio' + n + '.mp3'; };

  /* ---------- Muat awal ---------- */
  for (var i = 1; i <= TOTAL; i++) { (new Image()).src = img(i); }
  stills[0].src = img(1);
  stills[0].alt = TITLES[0];

  var preloader = document.createElement('video');
  preloader.preload = 'auto'; preloader.muted = true;
  function preloadNext() {
    if (page < TOTAL) { preloader.src = vidSrc(page); preloader.load(); }
  }

  /* ---------- Tampilan diam ---------- */
  function showStill(n, fade) {
    var front = stills[frontIdx], back = stills[1 - frontIdx];
    if (!fade) { back.style.transition = 'none'; front.style.transition = 'none'; }
    back.src = img(n); back.alt = TITLES[n - 1];
    back.classList.add('on'); front.classList.remove('on');
    frontIdx = 1 - frontIdx;
    if (!fade) {
      void back.offsetWidth;
      back.style.transition = ''; front.style.transition = '';
    }
  }

  /* ---------- Antarmuka ---------- */
  function updateUI() {
    $('pageTitle').textContent = TITLES[page - 1];
    $('counter').textContent = page + '/' + TOTAL;
    $('progressBar').style.width = (page / TOTAL * 100) + '%';
    document.title = TITLES[page - 1] + ' — Petualangan Rani Mengenal Rumoh Aceh';

    var last = page === TOTAL;
    var glyph = $('nextGlyph'), cap = $('nextCap');
    if (last) {
      glyph.innerHTML = '&#8635;&#xFE0E;';
      cap.textContent = 'Baca Lagi';
      btnNext.setAttribute('aria-label', 'Ulangi buku dari sampul depan');
      btnNext.title = 'Ulangi dari sampul depan';
    } else {
      glyph.innerHTML = '&#9654;&#xFE0E;';
      cap.textContent = page === 1 ? 'Buka' : 'Lanjut';
      btnNext.setAttribute('aria-label', page === 1 ? 'Buka buku' : 'Halaman berikutnya');
      btnNext.title = 'Lanjut (\u2192)';
    }
    btnPrev.disabled = busy || page === 1;
    btnNext.disabled = false;
    btnNext.classList.toggle('pulse', !busy && (page === 1 || last));
    btnSkip.classList.toggle('on', busy);
    hint.classList.toggle('on', page === 1 && !busy);
    stage.classList.toggle('is-cover', page === 1 && !busy);
  }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 2800);
  }

  /* ---------- Audio narasi ---------- */
  function stopNarration() {
    narrationToken++;
    if (narration) {
      narration.onended = narration.onerror = null;
      narration.pause();
      try { narration.currentTime = 0; } catch (e) {}
      narration = null;
    }
    btnListen.classList.remove('playing');
  }

  function playNarration(n, manual) {
    stopNarration();
    if (!soundOn) { if (!manual) return; }
    var token = narrationToken;
    var a = new Audio(audSrc(n));
    a.preload = 'auto';
    narration = a;
    a.onended = function () { if (token === narrationToken) btnListen.classList.remove('playing'); };
    a.onerror = function () {
      if (token !== narrationToken) return;
      btnListen.classList.remove('playing');
      narration = null;
      if (manual) toast('Audio narasi halaman ' + n + ' belum tersedia.');
    };
    var p = a.play();
    btnListen.classList.add('playing');
    if (p && p.catch) {
      p.catch(function () {
        if (token !== narrationToken) return;
        btnListen.classList.remove('playing');
        if (manual) toast('Audio narasi halaman ' + n + ' tidak bisa diputar.');
      });
    }
  }

  /* ---------- Transisi video ---------- */
  function playTransition() {
    var from = page, target = page + 1;
    var token = ++transitionToken;
    busy = true;
    stopNarration();
    updateUI();

    vid.muted = !soundOn;
    vid.classList.remove('show');
    vid.src = vidSrc(from);
    vid.currentTime = 0;

    var done = false;
    function finish() {
      if (done || token !== transitionToken) return;
      done = true;
      vid.onended = vid.onerror = vid.onplaying = null;
      try { vid.pause(); } catch (e) {}
      page = target;
      showStill(page, false);   // gambar diam = frame terakhir video
      requestAnimationFrame(function () {
        vid.classList.remove('show');
        busy = false;
        updateUI();
        playNarration(page, false);
        preloadNext();
      });
    }
    vid.onplaying = function () { vid.classList.add('show'); };
    vid.onended = finish;
    vid.onerror = finish;
    vid._finish = finish;

    var p = vid.play();
    if (p && p.catch) {
      p.catch(function () {
        // Pemutaran dengan suara ditolak? coba tanpa suara.
        if (!vid.muted) {
          vid.muted = true;
          vid.play().catch(finish);
        } else { finish(); }
      });
    }
  }

  function skip() {
    if (busy && vid._finish) vid._finish();
  }

  /* ---------- Navigasi ---------- */
  function goNext() {
    if (busy) return skip();
    if (page === TOTAL) return restart();
    playTransition();
  }

  function goPrev() {
    if (busy || page === 1) return;
    page--;
    stopNarration();
    showStill(page, true);
    updateUI();
    playNarration(page, false);
    preloadNext();
  }

  function restart() {
    if (busy) return;
    stopNarration();
    page = 1;
    showStill(1, true);
    updateUI();
    preloadNext();
  }

  /* ---------- Suara & layar penuh ---------- */
  function setSound(on) {
    soundOn = on;
    btnSound.setAttribute('aria-pressed', String(on));
    btnSound.setAttribute('aria-label', on ? 'Matikan suara' : 'Nyalakan suara');
    vid.muted = !on;
    if (!on) stopNarration();
  }

  var fsTarget = app;
  var fsSupported = !!(fsTarget.requestFullscreen || fsTarget.webkitRequestFullscreen);
  if (!fsSupported) btnFull.style.display = 'none';

  function isFull() { return document.fullscreenElement || document.webkitFullscreenElement; }
  function toggleFull() {
    if (!isFull()) {
      var req = fsTarget.requestFullscreen || fsTarget.webkitRequestFullscreen;
      var r = req.call(fsTarget);
      var lock = function () {
        try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {}); } catch (e) {}
      };
      if (r && r.then) r.then(lock).catch(function () {}); else lock();
    } else {
      var ex = document.exitFullscreen || document.webkitExitFullscreen;
      ex.call(document);
    }
  }

  /* ---------- Pemasangan kontrol ---------- */
  btnNext.addEventListener('click', goNext);
  btnPrev.addEventListener('click', goPrev);
  btnSkip.addEventListener('click', skip);
  btnListen.addEventListener('click', function () {
    if (busy) return;
    if (!soundOn) setSound(true);
    playNarration(page, true);
  });
  btnSound.addEventListener('click', function () { setSound(!soundOn); });
  btnFull.addEventListener('click', toggleFull);

  // Ketuk sampul untuk membuka buku
  stage.addEventListener('click', function () {
    if (page === 1 && !busy) goNext();
  });

  // Keyboard
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var onButton = e.target && e.target.tagName === 'BUTTON';
    switch (e.key) {
      case 'ArrowRight': case 'PageDown': e.preventDefault(); goNext(); break;
      case 'ArrowLeft': case 'PageUp': e.preventDefault(); goPrev(); break;
      case ' ': case 'Enter':
        if (onButton) return;
        e.preventDefault(); goNext(); break;
      case 'Escape': if (busy) skip(); break;
      case 'm': case 'M': setSound(!soundOn); break;
      case 'f': case 'F': if (fsSupported) toggleFull(); break;
      case 'r': case 'R': btnListen.click(); break;
      case 'Home': if (!busy) { e.preventDefault(); restart(); } break;
    }
  });

  // Usapan layar (geser kiri = lanjut, geser kanan = kembali)
  var sx = 0, sy = 0, tracking = false;
  stage.addEventListener('pointerdown', function (e) {
    tracking = true; sx = e.clientX; sy = e.clientY;
  });
  stage.addEventListener('pointerup', function (e) {
    if (!tracking) return; tracking = false;
    var dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) goNext(); else goPrev();
      suppressClick = true; setTimeout(function () { suppressClick = false; }, 0);
    }
  });
  stage.addEventListener('pointercancel', function () { tracking = false; });
  var suppressClick = false;
  stage.addEventListener('click', function (e) {
    if (suppressClick) e.stopImmediatePropagation();
  }, true);

  // Halaman disembunyikan: hentikan narasi
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && narration) { narration.pause(); btnListen.classList.remove('playing'); }
  });

  updateUI();
  preloadNext();
})();
