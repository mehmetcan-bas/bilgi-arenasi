/* ADAM ASMACA DÜELLOSU: sırayla rakibe gizli kelime ve ipucu belirle */
(function () {
  const ROUNDS = 4, MAX_ERR = 6;
  const KEYS = Array.from('ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ');
  const VALID_RE = /^[ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ]{3,14}$/;

  const game = {
    id: 'hangman_duel',
    name: 'Adam Asmaca',
    icon: '🪢',
    desc: 'Sırayla rakibine gizli kelime hazırla, 6 hata yapmadan çözmeye çalış.',
    colors: ['#ef4444', '#b91c1c'],

    start(app) {
      Duel.setup(app, game, {
        parentId: 'hangman',
        rules: `<ul>
          <li><b>4 tur:</b> Oyuncular sırayla kelime belirler ve tahmin eder (herkes 2’şer kez).</li>
          <li><b>Kelime Hazırlayan:</b> Rakip ekranı görmeden Türkçe harflerle (3–14 harf) gizli kelime ve ipucu girer ya da <b>Rastgele Öner</b> kullanır.</li>
          <li><b>Tahmin Eden:</b> Kelimeyi bilirse <b>100 + kalan can × 20</b> puan alır; bilemezse kelimeyi seçen <b>+80 puan</b> kazanır.</li>
        </ul>`,
      }, (ctx) => play(app, ctx));
    },
  };

  function play(app, ctx) {
    const isOnline = ctx.mode === 'online';
    const isHost = !isOnline || ctx.seat === 0;
    const names = ctx.names;

    const el = app.render(`
      ${app.header(game.name, { right: '<span class="pill" id="hdround">1/4</span>' })}
      <div class="content">
        <div id="hdscore"></div>

        <div id="hd-setup" class="auth-card" style="display:none;margin-top:8px">
          <div style="font-weight:600;margin-bottom:4px" id="hd-set-title"></div>
          <p class="small muted" id="hd-set-sub" style="margin:0 0 12px"></p>
          <form id="hdform" autocomplete="off">
            <label class="field">
              <span>Gizli Kelime (3–14 harf)</span>
              <input id="hdword" type="${isOnline ? 'text' : 'password'}" maxlength="14" required placeholder="ör. KAPADOKYA" autocomplete="off" style="text-transform:uppercase">
            </label>
            <label class="field">
              <span>İpucu (isteğe bağlı)</span>
              <input id="hdhint" maxlength="60" placeholder="ör. Turistik bölge veya meslek" autocomplete="off">
            </label>
            <div class="feedback no" id="hdserr" style="margin:2px 0 8px"></div>
            <div class="row" style="display:flex;gap:8px">
              <button type="button" class="btn ghost" id="hdrand" style="flex:1">Rastgele Öner</button>
              <button type="submit" class="btn primary" style="flex:1">Kelimeyi Gönder</button>
            </div>
          </form>
        </div>

        <div id="hd-wait" class="guest-notice" style="display:none;margin-top:8px">
          <b id="hd-wait-title">Kelime bekleniyor</b>
          <p class="small muted" id="hd-wait-sub">Rakip senin için gizli kelime hazırlıyor...</p>
        </div>

        <div id="hd-play" style="display:none">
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
              <span class="pill" id="hdrole"></span>
              <span class="small muted" id="hdlives"></span>
              <div class="small" id="hdclue"></div>
            </div>
          </div>
          <div class="hm-word" id="hdslots"></div>
          <div class="feedback" id="hdfb"></div>
          <div class="hm-kb" id="hdkb"></div>
        </div>
      </div>`);

    const $ = (s) => el.querySelector(s);
    let S = null, nextT = null;

    function finish() {
      Duel.result(app, {
        gameId: 'hangman',
        names,
        scores: S.scores,
        detail: `${ROUNDS} tur`,
        stats: [
          [`${names[0]} Bildiği`, S.solved[0]],
          [`${names[1]} Bildiği`, S.solved[1]],
        ],
        onReplay: () => Duel.start(app, 'hangman'),
      });
    }

    function push() {
      render();
      if (isOnline && isHost) ctx.room.setState(S);
    }

    function render() {
      if (!S) return;
      const setter = S.round % 2;
      const guesser = 1 - setter;
      $('#hdround').textContent = `${Math.min(S.round + 1, ROUNDS)}/${ROUNDS}`;
      $('#hdscore').innerHTML = Duel.scoreboard(names, S.scores, S.phase === 'setup' ? setter : guesser, `${Math.min(S.round + 1, ROUNDS)}/${ROUNDS}`);

      if (S.phase === 'setup') {
        $('#hd-play').style.display = 'none';
        const showForm = !isOnline || ctx.seat === setter;
        $('#hd-setup').style.display = showForm ? '' : 'none';
        $('#hd-wait').style.display = showForm ? 'none' : '';
        if (showForm) {
          $('#hd-set-title').textContent = `Kelime hazırlayan: ${names[setter]}`;
          $('#hd-set-sub').textContent = isOnline
            ? `${names[guesser]} için gizli bir Türkçe kelime yaz.`
            : `${names[guesser]} ekrana bakmıyorken gizli kelimeyi yazıp gönder.`;
        } else {
          $('#hd-wait-title').textContent = `${names[setter]} kelime hazırlıyor...`;
          $('#hd-wait-sub').textContent = 'Hazır olduğunda tahmin ekranı otomatik açılacak.';
        }
        return;
      }

      $('#hd-setup').style.display = 'none';
      $('#hd-wait').style.display = 'none';
      $('#hd-play').style.display = '';

      el.querySelectorAll('.hm-part').forEach((p) => p.classList.toggle('show', +p.dataset.p <= S.errs));
      $('#hdrole').textContent = `Tahmin eden: ${names[guesser]}`;
      $('#hdlives').textContent = `Kalan hak: ${MAX_ERR - S.errs}`;
      $('#hdclue').textContent = S.hint ? `İpucu: ${S.hint}` : 'İpucu belirtilmedi';

      const gSet = new Set(S.guessed);
      const chars = Array.from(S.word);
      const lost = S.errs >= MAX_ERR;
      const won = chars.every((ch) => gSet.has(ch));

      $('#hdslots').innerHTML = chars.map((ch) => {
        const open = gSet.has(ch);
        return `<div class="hm-ch ${open ? 'open' : ''} ${!open && lost ? 'miss' : ''}">${open || lost ? ch : ''}</div>`;
      }).join('');

      const canGuess = S.phase === 'play' && (!isOnline || ctx.seat === guesser);
      $('#hdkb').innerHTML = KEYS.map((k) => {
        const used = gSet.has(k);
        const cls = used ? (chars.includes(k) ? 'ok' : 'no') : '';
        return `<button type="button" class="hm-key ${cls}" data-hk="${k}" ${used || !canGuess ? 'disabled' : ''}>${k}</button>`;
      }).join('');

      $('#hdfb').textContent = S.msg || '';
      $('#hdfb').className = 'feedback ' + (S.fbCls || '');
      if (!canGuess && S.phase === 'play' && isOnline) {
        $('#hdfb').textContent = `${names[guesser]} harf seçiyor... (Sen izliyorsun)`;
        $('#hdfb').className = 'feedback';
      }
    }

    function submitSecret(seat, wordRaw, hintRaw) {
      if (!S || S.phase !== 'setup') return;
      const setter = S.round % 2;
      if (isOnline && !isHost) {
        ctx.room.send({ type: 'secret', word: wordRaw, hint: hintRaw });
        return;
      }
      if (isOnline && seat !== setter) return;
      S.word = wordRaw;
      S.hint = hintRaw;
      S.guessed = [];
      S.errs = 0;
      S.phase = 'play';
      S.msg = '';
      S.fbCls = '';
      push();
    }

    function doGuess(seat, ch) {
      if (!S || S.phase !== 'play') return;
      const setter = S.round % 2, guesser = 1 - setter;
      if (isOnline && !isHost) {
        ctx.room.send({ type: 'guess', ch });
        return;
      }
      if (isOnline && seat !== guesser) return;
      if (S.guessed.includes(ch)) return;
      S.guessed.push(ch);

      const chars = Array.from(S.word);
      const hit = chars.includes(ch);
      if (!hit) {
        S.errs++;
        Sound.wrong();
      } else {
        Sound.correct();
      }

      const gSet = new Set(S.guessed);
      const won = chars.every((x) => gSet.has(x));
      const lost = S.errs >= MAX_ERR;

      if (won || lost) {
        S.phase = 'reveal';
        if (won) {
          const pts = 100 + (MAX_ERR - S.errs) * 20;
          S.scores[guesser] += pts;
          S.solved[guesser]++;
          S.msg = `${names[guesser]} kelimeyi bildi (+${pts})`;
          S.fbCls = 'ok';
        } else {
          S.scores[setter] += 80;
          S.msg = `Can bitti (${S.word}) · ${names[setter]} +80 puan`;
          S.fbCls = 'no';
        }
        push();
        nextT = setTimeout(() => {
          if (S.round + 1 >= ROUNDS) {
            if (isOnline && isHost) { S.phase = 'done'; ctx.room.setState(S); }
            return finish();
          }
          S.round++;
          S.phase = 'setup';
          S.word = '';
          S.hint = '';
          S.guessed = [];
          S.errs = 0;
          S.msg = '';
          $('#hdword').value = '';
          $('#hdhint').value = '';
          $('#hdserr').textContent = '';
          push();
        }, 1800);
      } else {
        push();
      }
    }

    $('#hdrand').addEventListener('click', () => {
      Sound.click();
      const pool = GameData.hangman || [];
      if (!pool.length) return;
      const item = pool[U.rand(0, pool.length - 1)];
      $('#hdword').value = item.w;
      $('#hdhint').value = item.h || item.c || '';
      $('#hdserr').textContent = '';
    });

    $('#hdform').addEventListener('submit', (e) => {
      e.preventDefault();
      const w = U.upperTR($('#hdword').value.trim());
      const h = $('#hdhint').value.trim();
      if (!VALID_RE.test(w)) {
        $('#hdserr').textContent = 'Yalnızca Türkçe harflerden oluşan 3–14 harfli tek kelime gir.';
        return;
      }
      $('#hdserr').textContent = '';
      Sound.click();
      const setter = S.round % 2;
      submitSecret(isOnline ? ctx.seat : setter, w, h);
    });

    $('#hdkb').addEventListener('click', (e) => {
      const b = e.target.closest('[data-hk]');
      if (b && !b.disabled) doGuess(isOnline ? ctx.seat : (1 - (S.round % 2)), b.dataset.hk);
    });

    const onKey = (e) => {
      if (!S || S.phase !== 'play' || e.key.length !== 1) return;
      const setter = S.round % 2, guesser = 1 - setter;
      if (isOnline && ctx.seat !== guesser) return;
      const ch = U.upperTR(e.key);
      if (KEYS.includes(ch)) doGuess(isOnline ? ctx.seat : guesser, ch);
    };
    document.addEventListener('keydown', onKey);

    app.setCleanup(() => {
      clearTimeout(nextT);
      document.removeEventListener('keydown', onKey);
      if (ctx.room) ctx.room.close();
    });
    app.bindBack(el, 'Düellodan çıkmak istiyor musun?');

    if (isOnline) {
      const applyRemote = (payload) => {
        if (!payload || !payload.state || isHost) return;
        const prevPhase = S ? S.phase : '';
        S = payload.state;
        if (S.phase === 'setup' && prevPhase !== 'setup') {
          $('#hdword').value = '';
          $('#hdhint').value = '';
          $('#hdserr').textContent = '';
        }
        render();
        if (S.phase === 'done') nextT = setTimeout(finish, 900);
      };
      ctx.room.on('sync', applyRemote);
      ctx.room.on('state', applyRemote);
      if (isHost) {
        ctx.room.on('action', ({ seat, action }) => {
          if (!action) return;
          if (action.type === 'secret') submitSecret(seat, action.word, action.hint);
          else if (action.type === 'guess') doGuess(seat, action.ch);
        });
      }
    }

    if (isHost) {
      S = { round: 0, phase: 'setup', word: '', hint: '', guessed: [], errs: 0, scores: [0, 0], solved: [0, 0], msg: '', fbCls: '' };
      push();
    }
  }

  Duel.register('hangman', (app) => game.start(app));
})();
