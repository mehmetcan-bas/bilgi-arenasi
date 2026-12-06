/* KELİME AVI: karışık harflerden kelimeyi bul */
(function () {
  const ROUNDS = 8, DURATION = 120;

  const game = {
    id: 'wordgame',
    name: 'Kelime Avı',
    icon: '🧩',
    desc: 'Karışık harfleri diz, ipucundaki kelimeyi bul.',
    colors: ['#ec4899', '#9d174d'],

    start(app) {
      app.intro(game, `
        <ul>
          <li><b>${ROUNDS}</b> kelime, toplam <b>${DURATION} saniye</b>.</li>
          <li>Harflere dokunarak kelimeyi oluştur; yerleştirdiğin harfe dokunursan geri alırsın.</li>
          <li>Her doğru kelime: <b>harf sayısı × 20</b> puan.</li>
          <li><b>Harf al</b> jokeri bir harfi açar ama <b>-15</b> puan.</li>
          <li>Klavyeden de yazabilirsin (Backspace ile sil).</li>
        </ul>`, () => play(app));
    },
  };

  async function play(app) {
    const words = (await QuestionService.words()).slice(0, ROUNDS);
    let r = 0, score = 0, found = 0, hintsUsed = 0, finished = false, busy = false, t = null;
    let word, letters, tiles, slots; // tiles: [{ch, used}], slots: [{tile, locked}]

    const el = app.render(`
      ${app.header(game.name, { right: '<span class="pill" id="time"></span><span class="pill" id="score">0</span>' })}
      <div class="content">
        <div class="progress"><div id="prog"></div></div>
        <div class="wg-hint" id="count"></div>
        <div class="question-card" style="min-height:80px"><span class="qcat">İpucu</span><span id="hint"></span></div>
        <div class="wg-slots" id="slots"></div>
        <div class="wg-tiles" id="tiles"></div>
        <div class="feedback" id="fb"></div>
        <div class="wg-actions">
          <button class="btn ghost" id="shuffle">${Icons.svg('shuffle', 15)} Karıştır</button>
          <button class="btn ghost" id="reveal">${Icons.svg('hint', 15)} Harf al</button>
          <button class="btn ghost" id="skip">${Icons.svg('skip', 15)} Geç</button>
        </div>
      </div>`);
    const $ = (s) => el.querySelector(s);

    const timer = U.timer(DURATION, (rem) => {
      $('#time').textContent = U.formatTime(rem);
      $('#time').classList.toggle('warn', rem <= 15);
    }, () => finish());

    const onKey = (e) => {
      if (finished || busy) return;
      if (e.key === 'Backspace') { e.preventDefault(); removeLast(); return; }
      if (e.key.length !== 1) return;
      const ch = U.upperTR(e.key);
      const ti = tiles.findIndex((x) => !x.used && x.ch === ch);
      if (ti >= 0) place(ti);
    };
    document.addEventListener('keydown', onKey);
    app.setCleanup(() => { timer.stop(); clearTimeout(t); document.removeEventListener('keydown', onKey); });
    app.bindBack(el, 'Oyundan çıkmak istiyor musun?');

    function setup() {
      word = words[r].w;
      letters = Array.from(word);
      let order;
      do { order = U.shuffle(letters); } while (order.join('') === word && new Set(letters).size > 1);
      tiles = order.map((ch) => ({ ch, used: false }));
      slots = letters.map(() => ({ tile: null, locked: false }));
      $('#hint').textContent = words[r].h;
      $('#count').textContent = `Kelime ${r + 1}/${words.length} · ${letters.length} harf`;
      $('#prog').style.width = (r / words.length) * 100 + '%';
      $('#fb').textContent = '';
      draw();
    }

    function draw(state) {
      $('#slots').innerHTML = slots.map((s, k) =>
        `<button class="wg-slot ${s.tile !== null ? 'filled' : ''} ${s.locked ? 'revealed' : ''} ${state || ''}" data-s="${k}">${s.tile !== null ? tiles[s.tile].ch : ''}</button>`).join('');
      $('#tiles').innerHTML = tiles.map((x, k) =>
        `<button class="wg-tile ${x.used ? 'used' : ''}" data-t="${k}">${x.ch}</button>`).join('');
    }

    $('#tiles').addEventListener('click', (e) => {
      const b = e.target.closest('[data-t]');
      if (b) place(+b.dataset.t);
    });
    $('#slots').addEventListener('click', (e) => {
      const b = e.target.closest('[data-s]');
      if (!b || busy) return;
      const s = slots[+b.dataset.s];
      if (s.tile === null || s.locked) return;
      tiles[s.tile].used = false;
      s.tile = null;
      Sound.click();
      draw();
    });

    function place(ti) {
      if (finished || busy || tiles[ti].used) return;
      const si = slots.findIndex((s) => s.tile === null);
      if (si < 0) return;
      slots[si].tile = ti;
      tiles[ti].used = true;
      Sound.click();
      draw();
      if (slots.every((s) => s.tile !== null)) check();
    }

    function removeLast() {
      for (let k = slots.length - 1; k >= 0; k--) {
        if (slots[k].tile !== null && !slots[k].locked) {
          tiles[slots[k].tile].used = false;
          slots[k].tile = null;
          draw();
          return;
        }
      }
    }

    function check() {
      const guess = slots.map((s) => tiles[s.tile].ch).join('');
      if (guess === word) {
        const pts = Math.max(10, letters.length * 20 - hintsUsedThisWord * 15);
        score += pts; found++;
        $('#score').textContent = score;
        Sound.correct(); U.vibrate(30);
        draw('ok');
        $('#fb').className = 'feedback ok';
        $('#fb').textContent = `Doğru! +${pts}`;
        next(900);
      } else {
        Sound.wrong(); U.vibrate([60, 30, 60]);
        draw('bad');
        $('#fb').className = 'feedback no';
        $('#fb').textContent = 'Olmadı, tekrar dene!';
        busy = true;
        t = setTimeout(() => {
          busy = false;
          slots.forEach((s) => { if (!s.locked) { tiles[s.tile].used = false; s.tile = null; } });
          draw();
        }, 600);
      }
    }

    let hintsUsedThisWord = 0;

    function next(delay) {
      busy = true;
      t = setTimeout(() => {
        busy = false;
        r++;
        hintsUsedThisWord = 0;
        if (r >= words.length) finish(); else setup();
      }, delay);
    }

    $('#shuffle').addEventListener('click', () => {
      if (busy) return;
      Sound.click();
      // Kullanılmamış taşların yerlerini karıştır (slot referanslarını koruyarak)
      const free = tiles.map((x, k) => k).filter((k) => !tiles[k].used);
      const chars = U.shuffle(free.map((k) => tiles[k].ch));
      free.forEach((k, n) => { tiles[k].ch = chars[n]; });
      draw();
    });

    $('#reveal').addEventListener('click', () => {
      if (busy || finished) return;
      const pos = slots.findIndex((s) => !s.locked);
      if (pos < 0) return;
      // Kilitli olmayan tüm harfleri geri al, sonra doğru harfi yerleştir
      slots.forEach((s) => { if (!s.locked && s.tile !== null) { tiles[s.tile].used = false; s.tile = null; } });
      const ti = tiles.findIndex((x) => !x.used && x.ch === letters[pos]);
      slots[pos] = { tile: ti, locked: true };
      tiles[ti].used = true;
      hintsUsed++; hintsUsedThisWord++;
      Sound.pass();
      draw();
      if (slots.every((s) => s.tile !== null)) check();
    });

    $('#skip').addEventListener('click', () => {
      if (busy || finished) return;
      Sound.pass();
      $('#fb').className = 'feedback no';
      $('#fb').textContent = `Cevap: ${word}`;
      slots = letters.map(() => ({ tile: null, locked: true }));
      $('#slots').innerHTML = letters.map((ch) => `<div class="wg-slot revealed">${ch}</div>`).join('');
      next(1300);
    });

    function finish() {
      if (finished) return;
      finished = true;
      timer.stop();
      app.result({
        gameId: game.id,
        score,
        win: found >= words.length / 2,
        emoji: found === words.length ? '🏆' : found >= words.length / 2 ? '🎉' : '⏰',
        title: r >= words.length ? 'Tüm kelimeler bitti!' : 'Süre doldu!',
        detail: `${found}/${words.length} kelime`,
        stats: [['Bulunan', `${found}/${words.length}`], ['Harf jokeri', hintsUsed], ['Kalan süre', U.formatTime(timer.remaining)]],
      });
    }

    setup();
    $('#time').textContent = U.formatTime(DURATION);
    timer.start();
  }

  App.register(game);
})();
