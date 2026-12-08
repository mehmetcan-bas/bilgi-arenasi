/* TERS TABU: Yasaklı kelimelerden asıl kelimeyi tahmin et */
(function () {
  const DURATION = 90;

  const game = {
    id: 'taboo',
    name: 'Ters Tabu',
    icon: '🚫',
    desc: 'Yasaklı ipuçlarından gizli kelimeyi en az ipucuyla tahmin et.',
    colors: ['#f43f5e', '#be123c'],

    start(app) {
      app.intro(game, `
        <ul>
          <li>Klasik Tabu’nun tek kişilik ters modu: <b>${DURATION} saniye</b> içinde olabildiğince çok kelime bil!</li>
          <li>Her kartta <b>5 yasaklı kelime</b> vardır; başta 2 tanesi açık gelir.</li>
          <li>Ne kadar az ipucuyla bilirsen o kadar çok puan: 2 ipucu <b>150</b>, 3 ipucu <b>120</b>, 4 ipucu <b>90</b>, 5 ipucu <b>60 puan</b>.</li>
          <li>Bilemezsen <b>Pas</b> geçebilirsin. Türkçe karakter toleransı aktiftir.</li>
        </ul>`, () => play(app));
    },
  };

  async function play(app) {
    let pool = await QuestionService.taboo();
    let idx = 0, revealed = 2, score = 0, found = 0, passed = 0, finished = false;
    const missed = [];

    const el = app.render(`
      ${app.header(game.name, { right: '<span class="pill" id="time">1:30</span><span class="pill" id="score">0</span>' })}
      <div class="content">
        <div class="timebar"><div id="tbar" style="width:100%"></div></div>
        <div class="taboo-card">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <span class="pill" id="cat"></span>
            <span class="small muted" id="pts"></span>
          </div>
          <ul class="taboo-list" id="clues"></ul>
        </div>
        <form class="answer-row" id="form" autocomplete="off">
          <input class="answer-input" id="ans" placeholder="Gizli kelime..." autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send">
          <button type="submit" class="btn primary" aria-label="Gönder">${Icons.svg('check', 18)}</button>
        </form>
        <div class="wg-actions" style="grid-template-columns:1fr 1fr;margin-top:10px">
          <button class="btn ghost" id="more">${Icons.svg('hint', 15)} İpucu Aç</button>
          <button class="btn pass" id="pass">${Icons.svg('skip', 15)} Pas Geç</button>
        </div>
        <div class="feedback" id="fb"></div>
      </div>`);
    const $ = (s) => el.querySelector(s);
    const input = $('#ans');

    const timer = U.timer(DURATION, (r) => {
      $('#time').textContent = U.formatTime(r);
      $('#time').classList.toggle('warn', r <= 15);
      $('#tbar').style.width = (r / DURATION) * 100 + '%';
      $('#tbar').style.background = r < 15 ? 'var(--red)' : r < 35 ? 'var(--yellow)' : 'var(--green)';
    }, finish);

    const unbindVp = U.lockMobileViewport(el);
    app.setCleanup(() => { timer.stop(); unbindVp(); });
    app.bindBack(el, 'Oyundan çıkmak istiyor musun?');

    const pointsFor = (n) => Math.max(60, 210 - n * 30);

    function draw() {
      if (idx >= pool.length) { pool = U.shuffle(pool); idx = 0; }
      const item = pool[idx];
      $('#cat').textContent = item.cat;
      $('#pts').textContent = `Değer: +${pointsFor(revealed)} puan`;
      $('#clues').innerHTML = item.clues.map((c, k) => k < revealed
        ? `<li class="taboo-item">${Icons.svg('ban', 15)}<span>${U.esc(c)}</span></li>`
        : `<li class="taboo-item locked">${Icons.svg('lock', 14)}<span>İpucu ${k + 1}</span></li>`).join('');
      $('#more').disabled = revealed >= item.clues.length;
      if (!U.isTouch()) input.focus({ preventScroll: true });
    }

    function nextCard() {
      idx++;
      revealed = 2;
      input.value = '';
      draw();
    }

    $('#more').addEventListener('click', () => {
      if (finished) return;
      const item = pool[idx];
      if (revealed < item.clues.length) {
        revealed++;
        Sound.click();
        draw();
      }
    });

    $('#pass').addEventListener('click', () => {
      if (finished) return;
      const item = pool[idx];
      passed++;
      missed.push(item.w);
      Sound.pass();
      $('#fb').className = 'feedback no';
      $('#fb').textContent = `Pas · Cevap: ${item.w}`;
      nextCard();
    });

    function submitTaboo() {
      if (finished) return;
      const val = input.value.trim();
      if (!val) return;
      const item = pool[idx];
      if (U.isMatch(val, item.a)) {
        const pts = pointsFor(revealed);
        score += pts; found++;
        $('#score').textContent = U.formatNumber(score);
        Sound.correct(); U.vibrate(30);
        $('#fb').className = 'feedback ok';
        $('#fb').textContent = `Doğru! "${item.w}" +${pts} puan`;
        nextCard();
      } else {
        Sound.wrong(); U.vibrate(40);
        $('#fb').className = 'feedback no';
        $('#fb').textContent = 'Olmadı, tekrar dene veya ipucu aç!';
        input.select();
      }
      U.resetScroll();
    }

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.keyCode === 13) {
        e.preventDefault();
        submitTaboo();
      }
    });

    $('#form').addEventListener('submit', (e) => {
      e.preventDefault();
      submitTaboo();
    });

    function finish() {
      if (finished) return;
      finished = true;
      timer.stop();
      app.result({
        gameId: game.id,
        score,
        win: found >= 4,
        emoji: found >= 10 ? '🔥' : found >= 5 ? '🎉' : '🚫',
        title: 'Süre doldu!',
        detail: `${found} doğru · ${passed} pas`,
        stats: [['Bilinen', found], ['Pas', passed], ['Puan', U.formatNumber(score)]],
        extraHtml: missed.length ? `<div class="review"><div><b>Pas geçilenler:</b> ${U.esc(missed.join(', '))}</div></div>` : '',
      });
    }

    draw();
    timer.start();
  }

  App.register(game);
})();
