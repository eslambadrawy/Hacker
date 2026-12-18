/* ISLAM // Breach Console
   Timeline: boot intro (skippable with ESC) -> fake breach (22s) -> reveal that it is a joke.
   Everything runs in the browser. Nothing is sent anywhere. */
(function () {
  'use strict';

  // ----- Settings you can change -----
  var OPERATOR = 'إسلام';
  var BOOT_MS = 3400;
  var DURATION = 22000;

  // [seconds, message] shown in the terminal while the fake hack runs
  var LOG = [
    [0.0, 'فتح اتصال مع الجهاز...'],
    [1.6, 'تخطي الحماية... تم (كانت سهلة أوي)'],
    [3.0, 'بدء نسخ الصور'],
    [4.8, 'لقينا 47 ستيكر قطة في الجاليري'],
    [7.0, 'قراءة آخر 3 رسايل ملهاش رد'],
    [10.5, 'بنفتح سجل البحث... يا ساتر'],
    [14.0, 'تحميل قايمة الأغاني اللي بتسمعها لوحدك'],
    [17.5, 'إرسال كل حاجة لـ ' + OPERATOR],
    [20.4, 'المخترق: ' + OPERATOR + ' | العملية نجحت']
  ];

  // Each card fills in its own time window (ms)
  var CARD_WINDOWS = [
    { start: 1500, len: 4500 },
    { start: 6500, len: 4500 },
    { start: 11500, len: 4500 },
    { start: 16500, len: 4500 }
  ];

  var BOOT_STEPS = [
    [0, 'Handshaking with target device...'],
    [25, 'Bypassing firewall...'],
    [55, 'Injecting payload...'],
    [85, 'Opening root session...']
  ];

  // ----- Helpers -----
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function mmss(ms) {
    var s = Math.floor(ms / 1000);
    return pad(Math.floor(s / 60)) + ':' + pad(s % 60);
  }

  var el = {
    boot: $('boot'), bootPct: $('bootPct'), bootFill: $('bootFill'), bootStatus: $('bootStatus'),
    skip: $('skip'), app: $('app'), chip: $('chip'), clock: $('clock'),
    alertView: $('alertView'), revealView: $('revealView'),
    device: $('device'), files: $('files'), term: $('term'),
    pct: $('pct'), fill: $('fill'), again: $('again')
  };
  var cards = Array.prototype.slice.call(document.querySelectorAll('.card'));

  // ----- Device name (read locally from the browser, never sent) -----
  function detectDevice() {
    var u = navigator.userAgent || '';
    if (/android/i.test(u)) return 'ANDROID';
    if (/iphone|ipad|ipod/i.test(u)) return 'IOS';
    if (/windows/i.test(u)) return 'WINDOWS';
    if (/mac/i.test(u)) return 'MACOS';
    if (/linux/i.test(u)) return 'LINUX';
    return 'UNKNOWN';
  }
  el.device.textContent = detectDevice();

  // ----- Clock -----
  function updateClock() {
    var d = new Date();
    el.clock.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }
  updateClock();
  setInterval(updateClock, 1000);

  // ----- Code rain background -----
  var canvas = $('rain');
  var ctx = canvas.getContext('2d');
  var CHARS = '01ABCDEF<>/{}#$%&';
  var FONT_SIZE = 16;
  var drops = [];
  var rainColor = '#ff2b2b';
  var rainFade = 'rgba(6,3,4,0.1)';
  var lastRain = 0;

  function resizeRain() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#060304';
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
    var n = Math.ceil(window.innerWidth / FONT_SIZE);
    drops = [];
    for (var i = 0; i < n; i++) drops.push(Math.random() * -40);
  }

  function drawRain(now) {
    requestAnimationFrame(drawRain);
    if (now - lastRain < 45) return;
    lastRain = now;
    var w = window.innerWidth;
    var h = window.innerHeight;
    ctx.fillStyle = rainFade;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = rainColor;
    ctx.font = FONT_SIZE + 'px "Share Tech Mono", monospace';
    for (var i = 0; i < drops.length; i++) {
      var ch = CHARS.charAt(Math.floor(Math.random() * CHARS.length));
      ctx.fillText(ch, i * FONT_SIZE, drops[i] * FONT_SIZE);
      if (drops[i] * FONT_SIZE > h && Math.random() > 0.975) drops[i] = 0;
      drops[i] += 1;
    }
  }

  function setRainTheme(safe) {
    rainColor = safe ? '#3ddc84' : '#ff2b2b';
    rainFade = safe ? 'rgba(3,10,6,0.1)' : 'rgba(6,3,4,0.1)';
  }

  resizeRain();
  window.addEventListener('resize', resizeRain);
  if (reduceMotion) {
    for (var k = 0; k < 40; k++) drawRainOnce();
  } else {
    requestAnimationFrame(drawRain);
  }
  function drawRainOnce() {
    var w = window.innerWidth, h = window.innerHeight;
    ctx.fillStyle = rainColor;
    ctx.font = FONT_SIZE + 'px "Share Tech Mono", monospace';
    for (var i = 0; i < drops.length; i += 3) {
      ctx.fillText(CHARS.charAt(Math.floor(Math.random() * CHARS.length)), i * FONT_SIZE, Math.random() * h);
    }
  }

  // ----- Boot intro -----
  var bootRaf = 0;
  var bootStarted = 0;
  var bootDone = false;

  function bootTick(now) {
    var p = clamp((now - bootStarted) / BOOT_MS, 0, 1);
    var pct = Math.floor(p * 100);
    el.bootPct.textContent = pct;
    el.bootFill.style.width = pct + '%';
    for (var i = BOOT_STEPS.length - 1; i >= 0; i--) {
      if (pct >= BOOT_STEPS[i][0]) { el.bootStatus.textContent = BOOT_STEPS[i][1]; break; }
    }
    if (p >= 1) { finishBoot(); return; }
    bootRaf = requestAnimationFrame(bootTick);
  }

  function finishBoot() {
    if (bootDone) return;
    bootDone = true;
    cancelAnimationFrame(bootRaf);
    el.boot.classList.add('done');
    el.app.hidden = false;
    startBreach();
  }

  el.skip.addEventListener('click', finishBoot);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !bootDone) finishBoot();
  });

  // ----- Fake breach -----
  var breachRaf = 0;
  var breachStart = 0;
  var logIndex = 0;

  function addLog(ms, text) {
    var li = document.createElement('li');
    var ts = document.createElement('span');
    ts.className = 'ts';
    ts.textContent = '[' + mmss(ms) + ']';
    var msg = document.createElement('span');
    msg.className = 'msg';
    msg.textContent = text;
    li.appendChild(ts);
    li.appendChild(msg);
    el.term.appendChild(li);
    el.term.scrollTop = el.term.scrollHeight;
  }

  function resetBreach() {
    cancelAnimationFrame(breachRaf);
    logIndex = 0;
    el.term.innerHTML = '';
    el.fill.style.width = '0%';
    el.pct.textContent = '0%';
    el.files.textContent = '0';
    cards.forEach(function (c) {
      c.classList.remove('active', 'done');
      c.querySelector('.fill').style.width = '0%';
      c.querySelector('.state').textContent = 'QUEUED';
    });
    document.body.classList.remove('safe');
    setRainTheme(false);
    el.chip.textContent = 'BREACH ACTIVE';
    document.title = 'ISLAM // Breach Console';
    el.revealView.hidden = true;
    el.alertView.hidden = false;
  }

  function breachTick(now) {
    var t = now - breachStart;
    var p = clamp(t / DURATION, 0, 1);
    var pct = Math.floor(p * 100);
    el.fill.style.width = (p * 100) + '%';
    el.pct.textContent = pct + '%';
    el.files.textContent = Math.floor(p * 9847).toLocaleString('en-US');

    cards.forEach(function (c, i) {
      var w = CARD_WINDOWS[i];
      var cp = clamp((t - w.start) / w.len, 0, 1);
      var bar = c.querySelector('.fill');
      var state = c.querySelector('.state');
      bar.style.width = (cp * 100) + '%';
      if (cp >= 1) {
        c.classList.remove('active');
        c.classList.add('done');
        state.textContent = 'DONE';
      } else if (cp > 0) {
        c.classList.add('active');
        state.textContent = 'COPYING ' + Math.floor(cp * 100) + '%';
      }
    });

    while (logIndex < LOG.length && t >= LOG[logIndex][0] * 1000) {
      addLog(LOG[logIndex][0] * 1000, LOG[logIndex][1]);
      logIndex++;
    }

    if (p >= 1) { showReveal(); return; }
    breachRaf = requestAnimationFrame(breachTick);
  }

  function startBreach() {
    resetBreach();
    breachStart = performance.now();
    breachRaf = requestAnimationFrame(breachTick);
  }

  function showReveal() {
    cancelAnimationFrame(breachRaf);
    el.alertView.hidden = true;
    el.revealView.hidden = false;
    document.body.classList.add('safe');
    setRainTheme(true);
    el.chip.textContent = 'SYSTEM SAFE';
    document.title = 'Pranked by Islam';
    window.scrollTo(0, 0);
  }

  el.again.addEventListener('click', startBreach);

  // ----- Go -----
  bootStarted = performance.now();
  bootRaf = requestAnimationFrame(bootTick);
})();
