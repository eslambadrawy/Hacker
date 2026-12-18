/* ISLAM // Breach Console
   Timeline: boot intro (skippable with ESC) -> fake breach (22s) -> reveal that it is a joke.
   Runs entirely in the visitor's browser. The optional visit notification
   below is the only thing that leaves the page (see BOT_TOKEN/CHAT_ID). */
(function () {
  'use strict';

  // ----- Settings you can change -----
  var OPERATOR = 'إسلام';
  var BOOT_MS = 3400;
  var DURATION = 22000;

  // Visit notification: fill these in to get a Telegram message whenever
  // someone opens the page (local time, device/browser, and an approximate
  // city from a free IP-lookup service — nothing more precise than that,
  // and no camera/mic/contacts/files, whatever the terminal log below says).
  // Leave BOT_TOKEN empty to turn this off. See README.txt for how to
  // create a bot with BotFather and find your chat id.
  var BOT_TOKEN = '';
  var CHAT_ID = '';

  // [seconds, message] shown in the terminal while the fake hack runs
  var LOG = [
    [0.0, 'فتح اتصال مع الجهاز...'],
    [1.0, 'تحديد الموقع التقريبي...'],
    [1.8, 'تخطي الحماية... تم (كانت سهلة أوي)'],
    [2.6, 'تعطيل مكافح الفيروسات'],
    [3.4, 'بدء نسخ الصور'],
    [4.8, 'لقينا 47 ستيكر قطة في الجاليري'],
    [5.8, 'صورة محرجة اتلقت في مجلد مخفي...'],
    [7.0, 'قراءة آخر 3 رسايل ملهاش رد'],
    [8.4, 'جاري فتح كاميرا الجهاز... فشل (محظوظ)'],
    [9.2, 'استخراج كلمات السر المحفوظة'],
    [10.0, 'كلمة السر "123456"... يا نهار أسود'],
    [10.8, 'بنفتح سجل البحث... يا ساتر'],
    [11.8, 'أول نتيجة: "ليه حبيبتي مش بترد عليا"'],
    [13.0, 'تنزيل جهات الاتصال كلها'],
    [14.2, 'تحميل قايمة الأغاني اللي بتسمعها لوحدك'],
    [15.4, 'ملف صوتي باسم "مكالمة خاصة.mp3" اتفتح'],
    [16.4, 'تفعيل وضع التحكم الكامل بالجهاز'],
    [17.5, 'إرسال كل حاجة لـ ' + OPERATOR],
    [18.6, 'حذف أي أثر للعملية...'],
    [19.6, 'تم محو السجلات بنجاح'],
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

  // ----- Device name (read locally from the browser) -----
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

  // ----- Visit notification (optional, off unless BOT_TOKEN/CHAT_ID are set) -----
  function notifyVisit() {
    if (!BOT_TOKEN || !CHAT_ID) return;
    var when = new Date().toLocaleString('en-GB', { timeZone: 'Africa/Cairo' });
    var device = detectDevice();
    var lang = navigator.language || 'unknown';
    fetch('https://ipapi.co/json/')
      .then(function (r) { return r.ok ? r.json() : {}; })
      .catch(function () { return {}; })
      .then(function (geo) {
        var place = (geo && (geo.city || geo.country_name))
          ? [geo.city, geo.country_name].filter(Boolean).join(', ')
          : 'unknown';
        var text = [
          '👀 حد فتح صفحة المقلب',
          'الوقت: ' + when,
          'الجهاز: ' + device,
          'اللغة: ' + lang,
          'المكان التقريبي: ' + place
        ].join('\n');
        return fetch('https://api.telegram.org/bot' + BOT_TOKEN + '/sendMessage', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: CHAT_ID, text: text })
        });
      })
      .catch(function () { /* no connection or bot not set up — ignore */ });
  }
  notifyVisit();

  // ----- Alarm beep -----
  // Four alternating square-wave tones, built with WebAudio so no sound
  // file is needed. Browsers usually require a user gesture before audio
  // plays, so this is called from "Skip intro" or once boot finishes.
  var audioCtx = null;
  function playBeep() {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      var now = audioCtx.currentTime;
      [0, 0.3, 0.6, 0.9].forEach(function (offset, i) {
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(i % 2 === 0 ? 880 : 660, now + offset);
        gain.gain.setValueAtTime(0.0001, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.07, now + offset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.26);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.3);
      });
    } catch (e) { /* no WebAudio support — stay silent */ }
  }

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
    playBeep();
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
