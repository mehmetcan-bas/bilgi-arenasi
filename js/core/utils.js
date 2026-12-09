/* Genel yardımcı fonksiyonlar */
(function () {
  const U = {};

  U.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  U.shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  U.sample = (arr, n) => U.shuffle(arr).slice(0, n);
  U.rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

  /* Türkçe duyarlı normalizasyon */
  U.normalize = (s) => String(s)
    .toLocaleLowerCase('tr-TR')
    .replace(/[âàá]/g, 'a').replace(/[îíì]/g, 'i').replace(/[ûúù]/g, 'u')
    .replace(/[^a-z0-9çğıöşü\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  /* Türkçe karakterleri sadeleştirir (Türkçe klavyesi olmayanlar için esnek eşleşme) */
  U.fold = (s) => U.normalize(s)
    .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i')
    .replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u');

  U.isMatch = (input, answers) => {
    const f = U.fold(input);
    if (!f) return false;
    return answers.some((a) => U.fold(a) === f);
  };

  U.upperTR = (s) => String(s).toLocaleUpperCase('tr-TR');

  U.formatTime = (sec) => {
    const s = Math.max(0, Math.ceil(sec));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };

  U.formatNumber = (n) => Number(n).toLocaleString('tr-TR');

  /* Duraklatılabilir geri sayım */
  U.timer = function (seconds, onTick, onEnd) {
    let remaining = seconds, id = null, last = 0;
    const t = {
      get remaining() { return remaining; },
      get running() { return id !== null; },
      start() {
        if (id !== null || remaining <= 0) return;
        last = Date.now();
        id = setInterval(() => {
          const now = Date.now();
          remaining -= (now - last) / 1000;
          last = now;
          if (remaining <= 0) {
            remaining = 0;
            t.stop();
            onTick && onTick(0);
            onEnd && onEnd();
          } else {
            onTick && onTick(remaining);
          }
        }, 100);
      },
      stop() { if (id !== null) clearInterval(id); id = null; },
      add(s) { remaining = Math.max(0, remaining + s); onTick && onTick(remaining); },
    };
    return t;
  };

  U.vibrate = (pattern) => {
    try {
      if (window.Settings && Settings.get().vibration && navigator.vibrate) navigator.vibrate(pattern);
    } catch (e) { /* yoksay */ }
  };

  U.isTouch = () => window.matchMedia('(hover: none)').matches;

  U.resetScroll = () => {
    window.scrollTo(0, 0);
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
    requestAnimationFrame(() => window.scrollTo(0, 0));
    setTimeout(() => window.scrollTo(0, 0), 60);
  };

  U.keepKeyboard = (btn, input) => {
    if (!btn || !input) return;
    const hold = (e) => {
      if (document.activeElement === input) e.preventDefault();
    };
    btn.addEventListener('mousedown', hold);
    btn.addEventListener('pointerdown', hold);
  };

  U.lockMobileViewport = (screenEl) => {
    if (!screenEl) return () => {};
    screenEl.classList.add('screen-pp');
    const sync = () => {
      if (window.scrollY > 0) window.scrollTo(0, 0);
    };
    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener('resize', sync);
      vv.addEventListener('scroll', sync);
    }
    window.addEventListener('scroll', sync, { passive: true });
    sync();
    return () => {
      if (vv) {
        vv.removeEventListener('resize', sync);
        vv.removeEventListener('scroll', sync);
      }
      window.removeEventListener('scroll', sync);
      screenEl.classList.remove('screen-pp');
    };
  };

  window.U = U;
})();
