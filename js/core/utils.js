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

  U.mountTurkishKeyboard = (container, input, { onSubmit, onPass, isEnabled } = {}) => {
    if (!container || !input) return () => {};
    const mobileKb = (window.AppConfig && AppConfig.platform() === 'android')
      || U.isTouch()
      || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

    if (mobileKb) {
      input.readOnly = true;
      input.setAttribute('inputmode', 'none');
    }

    const rows = [
      ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', 'Ğ', 'Ü'],
      ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ş', 'İ'],
      ['Z', 'X', 'C', 'V', 'B', 'N', 'M', 'Ö', 'Ç', { k: 'BACK', lbl: '⌫', cls: 'wide' }],
      [{ k: 'PASS', lbl: 'Pas', cls: 'act-pass' }, { k: 'SPACE', lbl: 'Boşluk', cls: 'space' }, { k: 'ENTER', lbl: 'Gönder', cls: 'act-send' }],
    ];

    container.innerHTML = rows.map((row) => `<div class="pp-krow">${row.map((item) => {
      const k = typeof item === 'string' ? item : item.k;
      const lbl = typeof item === 'string' ? item : item.lbl;
      const cls = typeof item === 'string' ? '' : (' ' + item.cls);
      return `<button type="button" class="pp-key${cls}" data-k="${k}">${lbl}</button>`;
    }).join('')}</div>`).join('');

    const can = () => (!isEnabled || isEnabled());

    const handleKey = (k) => {
      if (!can()) return;
      if (k === 'ENTER') { onSubmit && onSubmit(); return; }
      if (k === 'PASS') { onPass && onPass(); return; }
      if (k === 'BACK') {
        const arr = Array.from(input.value);
        arr.pop();
        input.value = arr.join('');
        return;
      }
      if (k === 'SPACE') {
        if (input.value && !input.value.endsWith(' ')) input.value += ' ';
        return;
      }
      input.value += k;
    };

    const onPtrDown = (e) => {
      const btn = e.target.closest('.pp-key');
      if (!btn) return;
      e.preventDefault();
      U.vibrate(10);
      btn.classList.add('pressed');
      setTimeout(() => btn.classList.remove('pressed'), 90);
      handleKey(btn.dataset.k);
    };

    const onKeyDown = (e) => {
      if (!mobileKb || !can()) return;
      if (e.key === 'Enter' || e.keyCode === 13) { e.preventDefault(); onSubmit && onSubmit(); return; }
      if (e.key === 'Backspace') { e.preventDefault(); handleKey('BACK'); return; }
      if (e.key === ' ') { e.preventDefault(); handleKey('SPACE'); return; }
      if (e.key && e.key.length === 1 && /^[a-zA-ZçğıöşüÇĞİÖŞÜ0-9]$/.test(e.key)) {
        e.preventDefault();
        handleKey(U.upperTR(e.key));
      }
    };

    container.addEventListener('pointerdown', onPtrDown);
    if (mobileKb) document.addEventListener('keydown', onKeyDown);

    return () => {
      container.removeEventListener('pointerdown', onPtrDown);
      if (mobileKb) document.removeEventListener('keydown', onKeyDown);
    };
  };

  U.burstConfetti = () => {
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const palette = ['#C7FF4D', '#38BDF8', '#F5B544', '#EC4899', '#A78BFA', '#3DD68C'];
      const layer = document.createElement('div');
      layer.className = 'confetti-layer';
      for (let i = 0; i < 26; i++) {
        const p = document.createElement('i');
        const col = palette[i % palette.length];
        const left = 10 + Math.random() * 80;
        const dx = Math.round((Math.random() - 0.5) * 140);
        const rot = Math.round(Math.random() * 540 - 270);
        const delay = Math.round(Math.random() * 220);
        const dur = 1150 + Math.round(Math.random() * 500);
        p.style.cssText = `left:${left}%;background:${col};--dx:${dx}px;--rot:${rot}deg;animation-delay:${delay}ms;animation-duration:${dur}ms`;
        layer.appendChild(p);
      }
      document.body.appendChild(layer);
      setTimeout(() => layer.remove(), 1900);
    } catch (e) { /* yoksay */ }
  };

  U.attachRipples = () => {
    if (U._ripplesBound) return;
    U._ripplesBound = true;
    const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.addEventListener('pointerdown', (e) => {
      if (reduced()) return;
      const target = e.target.closest('.btn, .game-card, .option, .choice, .tf-btn, .sb-item, .spot-card, .chip');
      if (!target || target.disabled) return;
      const rect = target.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const size = Math.max(rect.width, rect.height);
      const x = (e.clientX ? e.clientX - rect.left : rect.width / 2) - size / 2;
      const y = (e.clientY ? e.clientY - rect.top : rect.height / 2) - size / 2;
      const wave = document.createElement('span');
      wave.className = 'ripple-wave';
      wave.style.cssText = `width:${size}px;height:${size}px;left:${x}px;top:${y}px`;
      target.appendChild(wave);
      setTimeout(() => wave.remove(), 480);
    }, { passive: true });
  };

  U.floatScore = (anchorEl, text, kind = 'ok') => {
    try {
      if (!anchorEl || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
      const r = anchorEl.getBoundingClientRect();
      if (!r.width && !r.height) return;
      const pop = document.createElement('div');
      pop.className = `float-score ${kind}`;
      pop.textContent = text;
      pop.style.left = `${Math.round(r.left + r.width / 2)}px`;
      pop.style.top = `${Math.max(12, Math.round(r.top - 6))}px`;
      document.body.appendChild(pop);
      setTimeout(() => pop.remove(), 780);
    } catch (e) { /* yoksay */ }
  };

  U.countUp = (el, target, ms = 560) => {
    if (!el) return;
    const n = Number(target) || 0;
    if (n <= 0 || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      el.textContent = U.formatNumber(n);
      return;
    }
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / ms);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = U.formatNumber(Math.round(n * eased));
      if (t < 1) requestAnimationFrame(tick);
      else el.textContent = U.formatNumber(n);
    };
    requestAnimationFrame(tick);
  };

  U.animateSwap = (el) => {
    if (!el) return;
    el.classList.remove('q-enter');
    void el.offsetWidth;
    el.classList.add('q-enter');
  };

  window.U = U;
})();
