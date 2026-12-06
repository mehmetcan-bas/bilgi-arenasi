/* BİL & FETHET: 2 kişilik bölge fethetme & saldırı bilgi yarışması */
(function () {
  const REGIONS = [
    'Marmara', 'Trakya', 'Batı Karadeniz', 'Doğu Karadeniz',
    'Ege', 'İç Anadolu', 'Kapadokya', 'Doğu Anadolu',
    'Göller', 'Akdeniz', 'Çukurova', 'Güneydoğu',
  ];

  const game = {
    id: 'conquer',
    name: 'Bil & Fethet',
    icon: '🏰',
    desc: 'Soruları bilerek haritadaki bölgeleri fethet ve rakibin kalesini ele geçir.',
    colors: ['#10b981', '#047857'],

    start(app) {
      Duel.setup(app, game, {
        rules: `<ul>
          <li><b>12 bölgeli harita:</b> Köşelerdeki kaleler (200 puan, 2 can) oyuncuların üssüdür; tarafsız bölgeler 100 puandır.</li>
          <li><b>1. Aşama (Fetih):</b> Oyuncular sırayla komşu tarafsız bir bölge seçip soruyu bilerek toprak genişletir (10 tur).</li>
          <li><b>2. Aşama (Saldırı):</b> Her oyuncu rakibinin bölgesine 3 saldırı düzenler; aynı soruda daha hızlı ve doğru yanıt veren bölgeyi alır (6 tur).</li>
          <li>Oyun sonunda en yüksek toprak puanına sahip oyuncu kazanır.</li>
        </ul>`,
      }, (ctx) => play(app, ctx));
    },
  };

  function adjOf(idx) {
    const r = Math.floor(idx / 4), c = idx % 4, out = [];
    if (r > 0) out.push(idx - 4);
    if (r < 2) out.push(idx + 4);
    if (c > 0) out.push(idx - 1);
    if (c < 3) out.push(idx + 1);
    return out;
  }

  function validTargets(board, phase, turn) {
    const mine = new Set(board.map((x, i) => (x.owner === turn ? i : -1)).filter((i) => i >= 0));
    const desired = (cell) => (phase === 'conquer' ? cell.owner === -1 : cell.owner === (1 - turn));
    const adj = new Set();
    mine.forEach((m) => adjOf(m).forEach((n) => { if (desired(board[n])) adj.add(n); }));
    if (adj.size) return adj;
    return new Set(board.map((c, i) => (desired(c) ? i : -1)).filter((i) => i >= 0));
  }

  function calcScores(board) {
    const sc = [0, 0];
    board.forEach((cell) => {
      if (cell.owner === 0 || cell.owner === 1) sc[cell.owner] += cell.base ? 200 : 100;
    });
    return sc;
  }

  async function play(app, ctx) {
    const isOnline = ctx.mode === 'online';
    const isHost = !isOnline || ctx.seat === 0;
    const names = ctx.names;

    const el = app.render(`
      ${app.header(game.name, { right: '<span class="pill" id="cqphase">Hazırlanıyor</span>' })}
      <div class="content">
        <div id="cqscore"></div>
        <div class="conquer-map" id="cqmap"></div>
        <div class="cq-banner" id="cqbanner">Oyun yükleniyor...</div>
        <div id="cqqa" style="display:none">
          <div class="question-card"><span class="qcat" id="cqqcat"></span><span id="cqqtext"></span></div>
          <div class="options" id="cqopts"></div>
        </div>
        <div class="feedback" id="cqfb"></div>
      </div>`);

    const $ = (s) => el.querySelector(s);
    let S = null;
    let questions = [];
    let qIdx = 0;
    let lockedLocal = false;
    let duelLocalAnswers = {};
    let qStartMs = 0;
    let tmr = null;
    let nextT = null;

    app.setCleanup(() => {
      clearTimeout(nextT);
      tmr && tmr.stop();
      if (ctx.room) ctx.room.close();
    });
    app.bindBack(el, 'Oyundan çıkmak istiyor musun?');

    function initState() {
      const board = REGIONS.map((name, i) => ({
        name,
        owner: i === 0 ? 0 : i === 11 ? 1 : -1,
        base: i === 0 || i === 11,
        hp: i === 0 || i === 11 ? 2 : 1,
      }));
      return {
        phase: 'conquer', // conquer | attack | done
        sub: 'pick',      // pick | question | resolve
        turn: 0,
        conquerTurns: 0,
        attackTurns: 0,
        target: -1,
        question: null,
        ans: [null, null], // online or local per-seat answer { k, ms }
        responder: 0,      // local attack sub-turn (attacker first, then defender)
        msg: `${names[0]} komşu tarafsız bir bölge seçsin.`,
        board,
      };
    }

    function nextQ() {
      const q = questions[qIdx % questions.length];
      qIdx++;
      return q;
    }

    function pushState() {
      render();
      if (isOnline && isHost) ctx.room.setState(S);
    }

    function advanceTurnAfterResolve(msg) {
      S.question = null;
      S.target = -1;
      S.ans = [null, null];
      S.msg = msg;

      if (S.phase === 'conquer') {
        S.conquerTurns++;
        const hasNeutral = S.board.some((c) => c.owner === -1);
        if (!hasNeutral || S.conquerTurns >= 10) {
          S.phase = 'attack';
          S.turn = 0;
        } else {
          S.turn = 1 - S.turn;
        }
      } else if (S.phase === 'attack') {
        S.attackTurns++;
        const sc = calcScores(S.board);
        if (sc[0] === 0 || sc[1] === 0 || S.attackTurns >= 6) {
          S.phase = 'done';
        } else {
          S.turn = 1 - S.turn;
        }
      }

      if (S.phase === 'done') {
        S.sub = 'done';
        pushState();
        nextT = setTimeout(showResult, 1100);
        return;
      }

      S.sub = 'pick';
      const who = names[S.turn];
      S.msg = `${msg} · Sıra ${who}'da (${S.phase === 'conquer' ? 'bölge seç' : 'saldıracak bölge seç'})`;
      pushState();
    }

    function pickRegion(cellIdx) {
      if (!S || S.sub !== 'pick') return;
      if (isOnline && !isHost) {
        ctx.room.send({ type: 'pick', cellIdx });
        return;
      }
      const allowed = validTargets(S.board, S.phase, S.turn);
      if (!allowed.has(cellIdx)) return;
      S.target = cellIdx;
      S.sub = 'question';
      S.ans = [null, null];
      S.responder = S.turn;
      S.question = nextQ();
      S.msg = S.phase === 'conquer'
        ? `${names[S.turn]} → ${S.board[cellIdx].name} fethi için yanıtlıyor`
        : `${names[S.turn]} → ${S.board[cellIdx].name} saldırısı (${isOnline ? 'iki oyuncu yanıtlıyor' : `${names[S.turn]} yanıtlıyor`})`;
      qStartMs = Date.now();
      pushState();
    }

    function submitAnswer(seat, k, ms) {
      if (!S || S.sub !== 'question') return;
      if (isOnline && !isHost) {
        ctx.room.send({ type: 'ans', k, ms });
        return;
      }

      const q = S.question;
      if (S.phase === 'conquer') {
        if (seat !== S.turn || S.ans[seat]) return;
        S.ans[seat] = { k, ms };
        S.sub = 'resolve';
        const ok = k === q.a;
        if (ok) {
          S.board[S.target].owner = S.turn;
          S.board[S.target].hp = 1;
        }
        pushState();
        nextT = setTimeout(() => {
          advanceTurnAfterResolve(ok ? `${names[S.turn]} ${S.board[S.target].name} bölgesini fethetti` : `${names[S.turn]} fetih sorusunu bilemedi`);
        }, 1250);
        return;
      }

      // Saldırı aşaması
      if (!isOnline) {
        // Aynı cihaz: önce saldıran, doğru bilirse savunan yeni soruda savunur
        if (S.responder === S.turn) {
          const ok = k === q.a;
          S.ans[S.turn] = { k, ms };
          S.sub = 'resolve';
          pushState();
          if (!ok) {
            nextT = setTimeout(() => advanceTurnAfterResolve(`${names[S.turn]} saldırı sorusunu bilemedi`), 1200);
          } else {
            nextT = setTimeout(() => {
              const def = 1 - S.turn;
              S.sub = 'question';
              S.responder = def;
              S.ans = [null, null];
              S.question = nextQ();
              S.msg = `Savunma sırası: ${names[def]} (${S.board[S.target].name})`;
              qStartMs = Date.now();
              pushState();
            }, 1100);
          }
          return;
        } else {
          const def = 1 - S.turn;
          const ok = k === q.a;
          S.ans[def] = { k, ms };
          S.sub = 'resolve';
          if (!ok) applyConquest(S.turn);
          pushState();
          nextT = setTimeout(() => {
            advanceTurnAfterResolve(ok
              ? `${names[def]} ${S.board[S.target].name} bölgesini savundu`
              : `${names[S.turn]} ${S.board[S.target].name} bölgesini ele geçirdi`);
          }, 1250);
          return;
        }
      }

      // Online saldırı: iki oyuncu aynı soruda yarışır
      if (S.ans[seat]) return;
      S.ans[seat] = { k, ms };
      if (!S.ans[0] || !S.ans[1]) {
        pushState();
        return;
      }
      const att = S.turn, def = 1 - S.turn;
      const aOk = S.ans[att].k === q.a;
      const dOk = S.ans[def].k === q.a;
      const attWins = aOk && (!dOk || S.ans[att].ms <= S.ans[def].ms);
      if (attWins) applyConquest(att);
      S.sub = 'resolve';
      pushState();
      nextT = setTimeout(() => {
        advanceTurnAfterResolve(attWins
          ? `${names[att]} ${S.board[S.target].name} bölgesini ele geçirdi`
          : `${names[def]} ${S.board[S.target].name} bölgesini savundu`);
      }, 1350);
    }

    function applyConquest(attacker) {
      const cell = S.board[S.target];
      if (cell.base && cell.hp > 1) {
        cell.hp--;
      } else {
        cell.owner = attacker;
        cell.base = false;
        cell.hp = 1;
      }
    }

    function showResult() {
      const sc = calcScores(S.board);
      const count0 = S.board.filter((x) => x.owner === 0).length;
      const count1 = S.board.filter((x) => x.owner === 1).length;
      Duel.result(app, {
        gameId: game.id,
        names,
        scores: sc,
        detail: `${count0} – ${count1} bölge`,
        stats: [
          [`${names[0]} Bölge`, count0],
          [`${names[1]} Bölge`, count1],
          ['Toplam Tur', S.conquerTurns + S.attackTurns],
        ],
        onReplay: () => app.startGame(game.id),
      });
    }

    function render() {
      if (!S) return;
      const sc = calcScores(S.board);
      const phaseLbl = S.phase === 'conquer'
        ? `Fetih ${Math.min(S.conquerTurns + 1, 10)}/10`
        : S.phase === 'attack'
          ? `Saldırı ${Math.min(S.attackTurns + 1, 6)}/6`
          : 'Bitti';
      $('#cqphase').textContent = phaseLbl;
      $('#cqscore').innerHTML = Duel.scoreboard(names, sc, S.turn, phaseLbl);
      $('#cqbanner').textContent = S.msg || '';

      const canPick = S.sub === 'pick' && (!isOnline || ctx.seat === S.turn);
      const allowed = S.sub === 'pick' ? validTargets(S.board, S.phase, S.turn) : new Set();

      $('#cqmap').innerHTML = S.board.map((cell, i) => {
        const cls = ['cq-cell'];
        if (cell.owner === 0) cls.push('cq-p1');
        else if (cell.owner === 1) cls.push('cq-p2');
        if (allowed.has(i)) cls.push('cq-can');
        if (S.target === i) cls.push('cq-target');
        return `<button type="button" class="${cls.join(' ')}" data-cell="${i}" ${canPick && allowed.has(i) ? '' : 'disabled'}>
          <span class="cq-name">${U.esc(cell.name)}</span>
          <span class="cq-meta">${cell.base ? `Kale · ${cell.hp} Can` : cell.owner === -1 ? '100' : (cell.owner === 0 ? names[0] : names[1])}</span>
        </button>`;
      }).join('');

      if ((S.sub === 'question' || S.sub === 'resolve') && S.question) {
        const q = S.question;
        $('#cqqa').style.display = '';
        $('#cqqcat').textContent = q.cat || 'Genel Kültür';
        $('#cqqtext').textContent = q.q;

        const mySeat = isOnline ? ctx.seat : (S.phase === 'conquer' ? S.turn : S.responder);
        const alreadyAnswered = isOnline ? !!S.ans[mySeat] : S.sub === 'resolve';
        const canAnswer = S.sub === 'question' && !alreadyAnswered && (
          S.phase === 'attack' || !isOnline || ctx.seat === S.turn
        );

        $('#cqopts').innerHTML = q.o.map((opt, k) => {
          const cls = ['option'];
          if (S.sub === 'resolve') {
            if (k === q.a) cls.push('correct');
            else if ((S.ans[0] && S.ans[0].k === k) || (S.ans[1] && S.ans[1].k === k)) cls.push('wrong');
          } else if (alreadyAnswered && S.ans[mySeat] && S.ans[mySeat].k === k) {
            cls.push('selected');
          }
          return `<button type="button" class="${cls.join(' ')}" data-ok="${k}" ${canAnswer ? '' : 'disabled'}>
            <span class="key">${'ABCD'[k]}</span><span>${U.esc(opt)}</span>
          </button>`;
        }).join('');

        if (S.sub === 'question' && isOnline && S.phase === 'conquer' && ctx.seat !== S.turn) {
          $('#cqfb').className = 'feedback';
          $('#cqfb').textContent = `${names[S.turn]} soruyu yanıtlıyor...`;
        } else if (S.sub === 'question' && isOnline && alreadyAnswered) {
          $('#cqfb').className = 'feedback';
          $('#cqfb').textContent = 'Yanıtın gönderildi, rakip bekleniyor...';
        } else if (S.sub === 'resolve') {
          const right = S.ans.some((a) => a && a.k === q.a);
          $('#cqfb').className = 'feedback ' + (right ? 'ok' : 'no');
          $('#cqfb').textContent = `Doğru cevap: ${q.o[q.a]}`;
        } else {
          $('#cqfb').textContent = '';
        }
      } else {
        $('#cqqa').style.display = 'none';
        $('#cqfb').textContent = '';
      }
    }

    $('#cqmap').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cell]');
      if (!btn || btn.disabled) return;
      Sound.click();
      pickRegion(+btn.dataset.cell);
    });

    $('#cqopts').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-ok]');
      if (!btn || btn.disabled) return;
      const k = +btn.dataset.ok;
      const seat = isOnline ? ctx.seat : (S.phase === 'conquer' ? S.turn : S.responder);
      const ms = Date.now() - qStartMs;
      Sound.click();
      submitAnswer(seat, k, ms);
    });

    if (isOnline) {
      ctx.room.on('sync', (payload) => {
        if (payload && payload.state && !isHost) {
          S = payload.state;
          render();
          if (S.phase === 'done') nextT = setTimeout(showResult, 900);
        }
      });
      ctx.room.on('state', (payload) => {
        if (payload && payload.state && !isHost) {
          S = payload.state;
          render();
          if (S.phase === 'done') nextT = setTimeout(showResult, 900);
        }
      });
      if (isHost) {
        ctx.room.on('action', ({ seat, action }) => {
          if (!action) return;
          if (action.type === 'pick' && seat === S.turn) pickRegion(action.cellIdx);
          else if (action.type === 'ans') submitAnswer(seat, action.k, action.ms || 5000);
        });
      }
    }

    if (isHost) {
      questions = await QuestionService.quizQuestions('mix', 28);
      S = initState();
      pushState();
    }
  }

  App.register(game);
})();
