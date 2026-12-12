/* PASSAPAROLA: harf çarkı, süre, pas hakkı */
(function () {
  const game = {
    id: 'passaparola',
    name: 'Passaparola',
    icon: '🔤',
    desc: 'Harf çarkındaki tüm soruları süre bitmeden bil!',
    colors: ['#f59e0b', '#c2410c'],

    start(app) {
      let duration = 240, diff = 2;
      const el = app.intro(game, `
        <ul>
          <li>Her harf için <b>5.600+ kelimelik</b> bankadan seçilen bir soru gelir.</li>
          <li>Bilemediğin soruyu <b>Pas</b> geç; turun sonunda tekrar gelir.</li>
          <li>Puanlama zorluğa göre artar: Kolay <b>100</b>, Orta <b>125</b>, Zor <b>150</b> (yanlış <b>-25</b>, kalan her saniye <b>+2</b>).</li>
          <li>Türkçe karakter yazamıyorsan sorun değil (ç→c, ş→s kabul edilir).</li>
        </ul>`, () => play(app, duration, diff), `
        <div class="choice-title">Zorluk</div>
        <div class="choices" style="grid-template-columns:repeat(3,1fr);margin-bottom:8px">
          ${[[1, 'Kolay', 'Temel'], [2, 'Orta', 'Kültür'], [3, 'Zor', 'İleri']]
            .map(([d, t, s]) => `<button class="choice ${d === diff ? 'active' : ''}" data-lv="${d}"><span class="diff" data-l="${d}"><i></i><i></i><i></i></span>${t}<small>${s}</small></button>`).join('')}
        </div>
        <div class="choice-title">Süre</div>
        <div class="choices">
          ${[[150, '2,5 dk', 'Hızlı'], [240, '4 dk', 'Normal'], [300, '5 dk', 'Rahat'], [420, '7 dk', 'Uzun']]
            .map(([s, t, d]) => `<button class="choice ${s === duration ? 'active' : ''}" data-d="${s}">${t}<small>${d}</small></button>`).join('')}
        </div>`);
      el.querySelectorAll('[data-lv]').forEach((b) => b.addEventListener('click', () => {
        Sound.click();
        diff = +b.dataset.lv;
        el.querySelectorAll('[data-lv]').forEach((x) => x.classList.toggle('active', x === b));
      }));
      el.querySelectorAll('[data-d]').forEach((b) => b.addEventListener('click', () => {
        Sound.click();
        duration = +b.dataset.d;
        el.querySelectorAll('[data-d]').forEach((x) => x.classList.toggle('active', x === b));
      }));
    },
  };

  async function play(app, duration, diff = 2) {
    const set = await QuestionService.passaparolaSet(diff);
    const diffNames = { 1: 'Kolay', 2: 'Orta', 3: 'Zor' };
    const ptsPerCorrect = { 1: 100, 2: 125, 3: 150 }[diff] || 100;
    const items = set.map((x) => ({ ...x, status: 'pending', given: '' })); // pending | passed | correct | wrong
    let idx = 0, finished = false;

    const el = app.render(`
      ${app.header(game.name, { right: `<button class="icon-btn" id="pause" aria-label="Duraklat">${Icons.svg('pause', 16)}</button>` })}
      <div class="content">
        <div class="pp-wrap">
          ${items.map((it, i) => {
            const ang = (-90 + (i * 360) / items.length) * (Math.PI / 180);
            const x = 50 + 44 * Math.cos(ang), y = 50 + 44 * Math.sin(ang);
            return `<div class="pp-letter" data-i="${i}" style="left:${x}%;top:${y}%">${it.l}</div>`;
          }).join('')}
          <div class="pp-center" id="pp-center">
            <div class="pp-time" id="time">${U.formatTime(duration)}</div>
            <div class="pp-score"><span class="c">${Icons.svg('check', 14)}<b id="cc">0</b></span><span class="w">${Icons.svg('x', 14)}<b id="wc">0</b></span></div>
          </div>
        </div>
        <div class="pp-q">
          <div class="pp-hint" id="hint"></div>
          <div class="pp-text" id="qtext"></div>
        </div>
        <form class="answer-row" id="form" autocomplete="off">
          <input class="answer-input" id="ans" type="text" inputmode="text" placeholder="Cevabın..." autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send">
          <button type="button" class="btn pass" id="pass">Pas</button>
          <button type="submit" class="btn primary" id="sub" aria-label="Gönder">${Icons.svg('check', 18)}</button>
        </form>
        <div class="feedback" id="fb"></div>
        <div class="pp-kb" id="pp-kb"></div>
      </div>`);

    const $ = (s) => el.querySelector(s);
    const letters = el.querySelectorAll('.pp-letter');
    const input = $('#ans');

    const timer = U.timer(duration, (r) => {
      $('#time').textContent = U.formatTime(r);
      $('#time').classList.toggle('warn', r <= 15);
      if (r <= 10 && Math.ceil(r) !== Math.ceil(r + 0.1)) Sound.tick();
    }, () => end(false));

    const unbindVp = U.lockMobileViewport(el);
    app.setCleanup(() => { timer.stop(); unbindVp(); unmountKb && unmountKb(); });
    app.bindBack(el, 'Oyundan çıkmak istiyor musun? İlerlemen kaybolacak.');

    $('#pause').addEventListener('click', () => {
      timer.stop();
      app.alert('Oyun duraklatıldı', 'Devam et', () => { if (!finished) { timer.start(); focusInput(); } });
    });

    function focusInput(forceKeep = false) {
      if (forceKeep || !U.isTouch() || document.activeElement === input) {
        try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); }
      }
    }

    function show(keepKb = false) {
      letters.forEach((L, i) => {
        L.className = 'pp-letter ' + (items[i].status === 'pending' ? '' : items[i].status) + (i === idx ? ' current' : '');
      });
      const it = items[idx];
      $('#hint').textContent = `${it.l} ${it.t === 'b' ? 'ile başlar' : 'içerir'}`;
      $('#qtext').textContent = it.q;
      if (U.animateSwap) U.animateSwap($('.pp-q'));
      input.value = '';
      focusInput(keepKb);
    }

    function nextIndex() {
      const n = items.length;
      for (let k = 1; k <= n; k++) {
        const j = (idx + k) % n;
        if (items[j].status === 'pending' || items[j].status === 'passed') return j;
      }
      return -1;
    }

    function advance(keepKb = false) {
      const j = nextIndex();
      if (j === -1) return end(true);
      idx = j;
      show(keepKb);
    }

    function counts() {
      const c = items.filter((x) => x.status === 'correct').length;
      const w = items.filter((x) => x.status === 'wrong').length;
      $('#cc').textContent = c;
      $('#wc').textContent = w;
      const ctr = $('#pp-center');
      if (ctr && items.length) ctr.style.setProperty('--pct', Math.round(((c + w) / items.length) * 100) + '%');
    }

    function feedback(msg, cls) {
      const fb = $('#fb');
      fb.textContent = msg;
      fb.className = 'feedback ' + cls;
    }

    function submitAnswer() {
      if (finished) return;
      const keepKb = document.activeElement === input;
      const val = input.value.trim();
      if (!val) return doPass();
      const it = items[idx];
      it.given = val;
      if (U.isMatch(val, it.a)) {
        it.status = 'correct';
        Sound.correct(); U.vibrate(30);
        feedback('Doğru', 'ok');
        if (U.floatScore) U.floatScore($('#sub'), '+' + ptsPerCorrect, 'ok');
      } else {
        it.status = 'wrong';
        Sound.wrong(); U.vibrate([80, 40, 80]);
        feedback(`Yanlış. Doğru cevap: ${U.upperTR(it.a[0])}`, 'no');
        if (U.floatScore) U.floatScore($('#sub'), '-25', 'no');
      }
      counts();
      advance(keepKb);
      U.resetScroll();
    }

    U.keepKeyboard($('#pass'), input);
    U.keepKeyboard($('#sub'), input);

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.keyCode === 13) {
        e.preventDefault();
        submitAnswer();
      }
    });

    $('#form').addEventListener('submit', (e) => {
      e.preventDefault();
      submitAnswer();
    });

    function doPass() {
      if (finished) return;
      const keepKb = document.activeElement === input;
      items[idx].status = 'passed';
      Sound.pass();
      feedback('Pas geçildi', '');
      advance(keepKb);
      U.resetScroll();
    }
    $('#pass').addEventListener('click', doPass);

    const unmountKb = U.mountTurkishKeyboard($('#pp-kb'), input, {
      onSubmit: submitAnswer,
      onPass: doPass,
      isEnabled: () => !finished,
    });

    function end(allAnswered) {
      if (finished) return;
      finished = true;
      timer.stop();
      const c = items.filter((x) => x.status === 'correct').length;
      const w = items.filter((x) => x.status === 'wrong').length;
      const left = items.length - c - w;
      const timeBonus = allAnswered ? Math.floor(timer.remaining) * 2 : 0;
      const score = Math.max(0, c * ptsPerCorrect - w * 25 + timeBonus);
      const missed = items.filter((x) => x.status !== 'correct');
      setTimeout(() => app.result({
        gameId: game.id,
        score,
        win: c >= items.length / 2,
        emoji: c === items.length ? '🏆' : c >= items.length / 2 ? '🎉' : '⏰',
        title: allAnswered ? (c === items.length ? 'Kusursuz! Tüm harfleri bildin!' : 'Tüm harfler bitti!') : 'Süre doldu!',
        detail: `${diffNames[diff] || 'Orta'} · ${c}D ${w}Y`,
        stats: [['Doğru', c], ['Yanlış', w], ['Boş', left], ['Zorluk', diffNames[diff] || 'Orta']],
        extraHtml: missed.length ? `<div class="review">${missed.map((x) =>
          `<div><b>${x.l}:</b> ${U.esc(U.upperTR(x.a[0]))} ${x.given ? `<span class="muted">(senin: ${U.esc(x.given)})</span>` : ''}</div>`).join('')}</div>` : '',
      }), 500);
    }

    show();
    timer.start();
  }

  App.register(game);
})();
