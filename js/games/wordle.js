/* WORDLE TÜRKÇE: 6 denemede 5 harfli Türkçe kelimeyi bul */
(function () {
  const ROWS = 6, COLS = 5;
  const KB = [
    ['E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', 'Ğ', 'Ü'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ş', 'İ'],
    ['ENTER', 'Z', 'C', 'V', 'B', 'N', 'M', 'Ö', 'Ç', '⌫'],
  ];

  const game = {
    id: 'wordle',
    name: 'Wordle Türkçe',
    icon: '🟩',
    desc: '6 denemede gizli 5 harfli Türkçe kelimeyi keşfet.',
    colors: ['#16a34a', '#166534'],

    start(app) {
      app.intro(game, `
        <ul>
          <li>Gizli <b>5 harfli</b> Türkçe kelimeyi <b>6 denemede</b> bul.</li>
          <li><span class="sw sw-g"></span><b>Yeşil:</b> Harf doğru yerde.</li>
          <li><span class="sw sw-y"></span><b>Sarı:</b> Harf kelimede var ama başka yerde.</li>
          <li><span class="sw sw-n"></span><b>Gri:</b> Harf kelimede yok.</li>
          <li>Ne kadar az denemede bulursan o kadar yüksek puan (en fazla 1.000). Takılırsan <b>İpucu</b> açabilirsin (-150 puan).</li>
        </ul>`, () => play(app));
    },
  };

  async function play(app) {
    const entry = await QuestionService.wordleWord();
    const target = Array.from(entry.w);
    const board = Array.from({ length: ROWS }, () => Array(COLS).fill(''));
    const states = Array.from({ length: ROWS }, () => Array(COLS).fill(''));
    const keyState = {}; // letter -> 'absent' | 'present' | 'correct'
    const prio = { '': 0, absent: 1, present: 2, correct: 3 };
    let row = 0, col = 0, hintUsed = false, finished = false, endT = null;

    const el = app.render(`
      ${app.header(game.name, { right: `<button class="icon-btn" id="hintbtn" aria-label="İpucu">${Icons.svg('hint', 16)}</button>` })}
      <div class="content">
        <div class="center small muted" id="hinttxt" style="min-height:1.3em;margin-bottom:4px"></div>
        <div class="wd-grid" id="grid"></div>
        <div class="feedback" id="fb"></div>
        <div class="wd-kb" id="kb">
          ${KB.map((r) => `<div class="wd-krow">${r.map((k) =>
            `<button class="wd-key ${k.length > 1 || k === '⌫' ? 'wide' : ''}" data-k="${k}">${k === 'ENTER' ? 'GİR' : k}</button>`).join('')}</div>`).join('')}
        </div>
      </div>`);
    const $ = (s) => el.querySelector(s);

    const onKey = (e) => {
      if (finished) return;
      if (e.key === 'Enter') return submit();
      if (e.key === 'Backspace') return del();
      if (e.key.length === 1) {
        const ch = U.upperTR(e.key);
        if (/^[ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ]$/.test(ch)) type(ch);
      }
    };
    document.addEventListener('keydown', onKey);
    app.setCleanup(() => { clearTimeout(endT); document.removeEventListener('keydown', onKey); });
    app.bindBack(el, 'Oyundan çıkmak istiyor musun?');

    $('#kb').addEventListener('click', (e) => {
      const b = e.target.closest('[data-k]');
      if (!b || finished) return;
      const k = b.dataset.k;
      if (k === 'ENTER') submit();
      else if (k === '⌫') del();
      else type(k);
    });

    $('#hintbtn').addEventListener('click', () => {
      if (finished || hintUsed) return;
      hintUsed = true;
      $('#hintbtn').disabled = true;
      $('#hinttxt').textContent = `İpucu: ${entry.h}`;
      Sound.pass();
    });

    function draw() {
      $('#grid').innerHTML = board.map((r, ri) => `<div class="wd-row" data-r="${ri}">${r.map((ch, ci) =>
        `<div class="wd-cell ${ch ? 'filled' : ''} ${states[ri][ci]}">${ch}</div>`).join('')}</div>`).join('');
      el.querySelectorAll('.wd-key').forEach((b) => {
        const st = keyState[b.dataset.k];
        b.classList.remove('absent', 'present', 'correct');
        if (st) b.classList.add(st);
      });
    }

    function type(ch) {
      if (col >= COLS) return;
      board[row][col] = ch;
      col++;
      Sound.click();
      draw();
    }

    function del() {
      if (col <= 0) return;
      col--;
      board[row][col] = '';
      draw();
    }

    function submit() {
      if (col < COLS) {
        const rEl = el.querySelector(`.wd-row[data-r="${row}"]`);
        if (rEl) { rEl.classList.remove('shake'); void rEl.offsetWidth; rEl.classList.add('shake'); }
        $('#fb').className = 'feedback no';
        $('#fb').textContent = '5 harf girin!';
        Sound.wrong();
        return;
      }
      $('#fb').textContent = '';
      const guess = board[row];
      const res = Array(COLS).fill('absent');
      const rem = {};
      // Önce tam eşleşmeler (yeşil)
      for (let i = 0; i < COLS; i++) {
        if (guess[i] === target[i]) res[i] = 'correct';
        else rem[target[i]] = (rem[target[i]] || 0) + 1;
      }
      // Sonra yanlış yerdeki eşleşmeler (sarı)
      for (let i = 0; i < COLS; i++) {
        if (res[i] === 'correct') continue;
        if (rem[guess[i]] > 0) {
          res[i] = 'present';
          rem[guess[i]]--;
        }
      }
      states[row] = res;
      for (let i = 0; i < COLS; i++) {
        const ch = guess[i];
        if (prio[res[i]] > prio[keyState[ch] || '']) keyState[ch] = res[i];
      }
      draw();

      const won = res.every((x) => x === 'correct');
      if (won) {
        finished = true;
        const attempt = row + 1;
        const score = Math.max(100, 1000 - (attempt - 1) * 150 - (hintUsed ? 150 : 0));
        Sound.correct(); U.vibrate(40);
        $('#fb').className = 'feedback ok';
        $('#fb').textContent = `Harika! ${attempt}. denemede buldun!`;
        endT = setTimeout(() => app.result({
          gameId: game.id,
          score,
          win: true,
          emoji: attempt <= 2 ? '🧠' : '🟩',
          title: `${attempt}. denemede buldun!`,
          detail: `${entry.w} · ${attempt}/6`,
          stats: [['Kelime', entry.w], ['Deneme', `${attempt}/6`], ['İpucu', hintUsed ? 'Kullanıldı' : 'Yok']],
        }), 1100);
        return;
      }

      row++; col = 0;
      if (row >= ROWS) {
        finished = true;
        Sound.wrong(); U.vibrate([80, 40, 80]);
        $('#fb').className = 'feedback no';
        $('#fb').textContent = `Doğru kelime: ${entry.w}`;
        endT = setTimeout(() => app.result({
          gameId: game.id,
          score: 0,
          win: false,
          emoji: '😅',
          title: `Kelime "${entry.w}" idi`,
          detail: 'Bulunamadı',
          stats: [['Kelime', entry.w], ['Deneme', '6/6']],
        }), 1400);
      } else {
        Sound.pass();
      }
    }

    draw();
  }

  App.register(game);
})();
