/* ADAM ASMACA: 5 kelime, 6 can, Türkçe harf klavyesi + ipucu */
(function () {
  const ROUNDS = 5, MAX_ERR = 6;
  const KEYS = Array.from('ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ');

  const game = {
    id: 'hangman',
    name: 'Adam Asmaca',
    icon: '🪢',
    desc: 'Harfleri tahmin ederek 6 hata yapmadan gizli kelimeyi bul.',
    colors: ['#ef4444', '#991b1b'],

    start(app) {
      app.intro(game, `
        <ul>
          <li>Her turda <b>${ROUNDS} kelime</b> gelir.</li>
          <li>Her kelime için en fazla <b>${MAX_ERR} yanlış harf</b> hakkın var.</li>
          <li>Doğru bildiğin her kelime <b>100 puan</b> + kalan can başına <b>+20 puan</b> kazandırır.</li>
          <li>İstersen <b>İpucu</b> açabilirsin (-25 puan). Fiziksel klavyeden de yazabilirsin.</li>
        </ul>`, () => play(app));
    },
  };

  async function play(app) {
    const words = (await QuestionService.hangman()).slice(0, ROUNDS);
    let r = 0, score = 0, solved = 0, errs = 0, hintUsed = false, locked = false, nextT = null;
    let guessed = new Set();

    const el = app.render(`
      ${app.header(game.name, { right: '<span class="pill" id="score">0</span>' })}
      <div class="content">
        <div class="progress"><div id="prog"></div></div>
        <div class="hm-top">
          <svg class="hm-svg" viewBox="0 0 130 145" aria-hidden="true">
            <line x1="15" y1="138" x2="105" y2="138"/>
            <line x1="35" y1="138" x2="35" y2="12"/>
            <line x1="35" y1="12" x2="90" y2="12"/>
            <line x1="90" y1="12" x2="90" y2="28"/>
            <circle class="hm-part" data-p="1" cx="90" cy="40" r="12"/>
            <line class="hm-part" data-p="2" x1="90" y1="52" x2="90" y2="92"/>
            <line class="hm-part" data-p="3" x1="90" y1="62" x2="70" y2="80"/>
            <line class="hm-part" data-p="4" x1="90" y1="62" x2="110" y2="80"/>
            <line class="hm-part" data-p="5" x1="90" y1="92" x2="73" y2="118"/>
            <line class="hm-part" data-p="6" x1="90" y1="92" x2="107" y2="118"/>
          </svg>
          <div class="hm-info">
            <span class="muted small" id="count"></span>
            <span class="pill" id="cat"></span>
            <span class="small" id="lives"></span>
            <button class="btn ghost small" id="hintbtn">${Icons.svg('hint', 14)} İpucu (-25)</button>
            <div class="small muted" id="hinttxt"></div>
          </div>
        </div>
        <div class="hm-word" id="word"></div>
        <div class="feedback" id="fb"></div>
        <div class="hm-kb" id="kb"></div>
      </div>`);
    const $ = (s) => el.querySelector(s);

    const onKey = (e) => {
      if (locked || e.key.length !== 1) return;
      const ch = U.upperTR(e.key);
      if (KEYS.includes(ch)) guess(ch);
    };
    document.addEventListener('keydown', onKey);
    app.setCleanup(() => { clearTimeout(nextT); document.removeEventListener('keydown', onKey); });
    app.bindBack(el, 'Oyundan çıkmak istiyor musun?');

    function setup() {
      const item = words[r];
      errs = 0; hintUsed = false; locked = false; guessed = new Set();
      $('#prog').style.width = (r / words.length) * 100 + '%';
      $('#count').textContent = `Kelime ${r + 1}/${words.length}`;
      $('#cat').textContent = item.c;
      $('#hinttxt').textContent = '';
      $('#hintbtn').disabled = false;
      $('#fb').textContent = '';
      $('#kb').innerHTML = KEYS.map((k) => `<button class="hm-key" data-k="${k}">${k}</button>`).join('');
      $('#kb').querySelectorAll('.hm-key').forEach((b) => b.addEventListener('click', () => guess(b.dataset.k)));
      draw();
    }

    function draw(revealAll = false) {
      const letters = Array.from(words[r].w);
      $('#lives').textContent = `Kalan hak: ${MAX_ERR - errs}`;
      el.querySelectorAll('.hm-part').forEach((p) => p.classList.toggle('show', +p.dataset.p <= errs));
      $('#word').innerHTML = letters.map((ch) => {
        const open = guessed.has(ch);
        const cls = open ? 'open' : revealAll ? 'miss' : '';
        return `<div class="hm-ch ${cls}">${open || revealAll ? ch : ''}</div>`;
      }).join('');
    }

    function guess(ch) {
      if (locked || guessed.has(ch)) return;
      guessed.add(ch);
      const item = words[r];
      const letters = Array.from(item.w);
      const btn = el.querySelector(`.hm-key[data-k="${ch}"]`);
      if (btn) btn.disabled = true;

      if (letters.includes(ch)) {
        if (btn) btn.classList.add('ok');
        Sound.click();
        draw();
        if (letters.every((c) => guessed.has(c))) {
          locked = true;
          solved++;
          const pts = Math.max(20, 100 + (MAX_ERR - errs) * 20 - (hintUsed ? 25 : 0));
          score += pts;
          $('#score').textContent = U.formatNumber(score);
          Sound.correct(); U.vibrate(30);
          $('#fb').className = 'feedback ok';
          $('#fb').textContent = `Bildin! +${pts} puan`;
          nextRound();
        }
      } else {
        errs++;
        if (btn) btn.classList.add('no');
        Sound.wrong(); U.vibrate(40);
        draw(errs >= MAX_ERR);
        if (errs >= MAX_ERR) {
          locked = true;
          $('#fb').className = 'feedback no';
          $('#fb').textContent = `Kelime: ${item.w}`;
          nextRound();
        }
      }
    }

    function nextRound() {
      nextT = setTimeout(() => {
        r++;
        if (r < words.length) setup(); else finish();
      }, 1400);
    }

    $('#hintbtn').addEventListener('click', () => {
      if (locked || hintUsed) return;
      hintUsed = true;
      $('#hintbtn').disabled = true;
      $('#hinttxt').textContent = `İpucu: ${words[r].h}`;
      Sound.pass();
    });

    function finish() {
      app.result({
        gameId: game.id,
        score,
        win: solved >= Math.ceil(words.length / 2),
        emoji: solved === words.length ? '🏆' : solved >= 3 ? '🎉' : '🪢',
        title: solved === words.length ? 'Hepsini kurtardın!' : 'Oyun bitti!',
        detail: `${solved}/${words.length} kelime`,
        stats: [['Bilinen', `${solved}/${words.length}`], ['Puan', U.formatNumber(score)]],
      });
    }

    setup();
  }

  App.register(game);
})();
