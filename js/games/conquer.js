/* BİL & FETHET: gerçek dünya / kıta haritaları üzerinde 2 kişilik fetih & saldırı oyunu */
(function () {
  const MAPS = {
    europe: {
      name: 'Avrupa',
      sub: 'İspanya → Türkiye',
      bounds: [-11, 45, 34, 71],
      countries: ['İspanya', 'Fransa', 'Birleşik Krallık', 'Almanya', 'İtalya', 'Polonya', 'İsveç', 'Norveç', 'Ukrayna', 'Romanya', 'Yunanistan', 'Türkiye'],
      adj: [
        [1, 4], [0, 2, 3, 4], [1, 7], [1, 4, 5, 6], [0, 1, 3, 10], [3, 6, 8, 9],
        [3, 5, 7], [2, 6], [5, 9, 11], [5, 8, 10, 11], [4, 9, 11], [8, 9, 10],
      ],
    },
    asia: {
      name: 'Asya',
      sub: 'Türkiye → Endonezya',
      bounds: [25, 146, -11, 56],
      countries: ['Türkiye', 'Suudi Arabistan', 'İran', 'Kazakistan', 'Pakistan', 'Hindistan', 'Çin', 'Moğolistan', 'Tayland', 'Vietnam', 'Japonya', 'Endonezya'],
      adj: [
        [1, 2], [0, 2, 4, 5], [0, 1, 3, 4], [2, 6, 7], [1, 2, 5, 6], [1, 4, 6, 8, 11],
        [3, 4, 5, 7, 8, 9, 10], [3, 6], [5, 6, 9, 11], [6, 8, 10, 11], [6, 9, 11], [5, 8, 9, 10],
      ],
    },
    africa: {
      name: 'Afrika',
      sub: 'Fas → Güney Afrika',
      bounds: [-18, 52, -36, 38],
      countries: ['Fas', 'Cezayir', 'Libya', 'Mısır', 'Mali', 'Nijerya', 'Sudan', 'Etiyopya', 'Kongo DC', 'Kenya', 'Angola', 'Güney Afrika'],
      adj: [
        [1, 4], [0, 2, 4], [1, 3, 4, 5, 6], [2, 6], [0, 1, 2, 5], [2, 4, 6, 8],
        [2, 3, 5, 7, 8], [6, 8, 9], [5, 6, 7, 9, 10], [7, 8, 11], [8, 11], [9, 10],
      ],
    },
    americas: {
      name: 'Amerika',
      sub: 'Kanada → Arjantin',
      bounds: [-142, -33, -56, 72],
      countries: ['Kanada', 'ABD', 'Meksika', 'Küba', 'Kolombiya', 'Venezuela', 'Peru', 'Brezilya', 'Bolivya', 'Şili', 'Paraguay', 'Arjantin'],
      adj: [
        [1], [0, 2, 3], [1, 3, 4], [1, 2, 4, 5], [2, 3, 5, 6, 7], [3, 4, 7],
        [4, 7, 8, 9], [4, 5, 6, 8, 10, 11], [6, 7, 9, 10], [6, 8, 11], [7, 8, 11], [7, 9, 10],
      ],
    },
    world: {
      name: 'Dünya',
      sub: 'Küresel harita',
      bounds: [-168, 178, -56, 74],
      countries: ['Kanada', 'ABD', 'Brezilya', 'Arjantin', 'Birleşik Krallık', 'Fransa', 'Türkiye', 'Mısır', 'Güney Afrika', 'Hindistan', 'Çin', 'Avustralya'],
      adj: [
        [1, 4], [0, 2, 10], [1, 3, 7, 8], [2, 8], [0, 5], [4, 6, 7],
        [5, 7, 9], [2, 5, 6, 8, 9], [2, 3, 7, 11], [6, 7, 10, 11], [1, 9, 11], [8, 9, 10],
      ],
    },
  };

  const MAP_KEYS = Object.keys(MAPS);
  const SHORT_NAMES = { 'Birleşik Krallık': 'B. Krallık', 'Suudi Arabistan': 'S. Arabistan', 'Güney Afrika': 'G. Afrika' };

  function makeProjector(bounds) {
    const [minLon, maxLon, minLat, maxLat] = bounds;
    const midLat = (minLat + maxLat) / 2;
    const cosLat = Math.max(0.38, Math.cos((midLat * Math.PI) / 180));
    const lonSpan = (maxLon - minLon) * cosLat;
    const latSpan = maxLat - minLat;
    const W = 576, H = 316;
    const scale = Math.min(W / lonSpan, H / latSpan);
    const offX = (600 - lonSpan * scale) / 2;
    const offY = (340 - latSpan * scale) / 2;
    return {
      x: (lon) => +(offX + (lon - minLon) * cosLat * scale).toFixed(1),
      y: (lat) => +(offY + (maxLat - lat) * scale).toFixed(1),
    };
  }

  function polysToPath(polys, proj) {
    return (polys || []).map((poly) =>
      poly.map(([lon, lat], k) => `${k === 0 ? 'M' : 'L'}${proj.x(lon)},${proj.y(lat)}`).join('') + 'Z').join(' ');
  }

  function mainLabelPoint(polys, proj) {
    if (!polys || !polys.length) return [300, 170];
    let best = polys[0], bestArea = -1;
    for (const p of polys) {
      let x0 = 999, x1 = -999, y0 = 999, y1 = -999;
      for (const [lon, lat] of p) {
        if (lon < x0) x0 = lon; if (lon > x1) x1 = lon;
        if (lat < y0) y0 = lat; if (lat > y1) y1 = lat;
      }
      const area = (x1 - x0) * (y1 - y0);
      if (area > bestArea) { bestArea = area; best = p; }
    }
    let sx = 0, sy = 0;
    const n = best.length > 1 ? best.length - 1 : best.length;
    for (let i = 0; i < n; i++) { sx += best[i][0]; sy += best[i][1]; }
    return [proj.x(sx / n), proj.y(sy / n)];
  }

  function polyTouchesBounds(polys, bounds) {
    const [minLon, maxLon, minLat, maxLat] = bounds;
    return (polys || []).some((poly) =>
      poly.some(([lon, lat]) => lon >= minLon - 5 && lon <= maxLon + 5 && lat >= minLat - 5 && lat <= maxLat + 5));
  }

  function renderWorldSvg(mapDef, board, allowed, targetIdx, canPick) {
    const allMaps = (window.GameData && GameData.maps) || {};
    const proj = makeProjector(mapDef.bounds);
    const activeSet = new Set(mapDef.countries);

    // Arka plan kara parçaları (harita sınırları içindeki diğer ülkeler)
    const bgPaths = [];
    for (const [cname, cdata] of Object.entries(allMaps)) {
      if (activeSet.has(cname)) continue;
      if (!polyTouchesBounds(cdata.polys, mapDef.bounds)) continue;
      const d = polysToPath(cdata.polys, proj);
      if (d) bgPaths.push(`<path class="wm-bg" d="${d}"/>`);
    }

    const regionsHtml = board.map((cell, i) => {
      const cdata = allMaps[cell.name];
      const d = cdata ? polysToPath(cdata.polys, proj) : '';
      const [lx, ly] = cdata ? mainLabelPoint(cdata.polys, proj) : [300, 170];
      const cls = ['wm-country'];
      if (cell.owner === 0) cls.push('cq-p1');
      else if (cell.owner === 1) cls.push('cq-p2');
      if (allowed.has(i)) cls.push('cq-can');
      if (targetIdx === i) cls.push('cq-target');
      const short = SHORT_NAMES[cell.name] || cell.name;
      const clickAttr = canPick && allowed.has(i) ? `role="button" tabindex="0" data-cell="${i}"` : `data-cell="${i}"`;
      const hpBadge = cell.base ? ` ★${cell.hp}` : '';

      return `<g class="${cls.join(' ')}" ${clickAttr}>
        ${d ? `<path d="${d}"/>` : `<circle cx="${lx}" cy="${ly}" r="12"/>`}
        <text class="wm-lbl" x="${lx}" y="${ly}" text-anchor="middle" dominant-baseline="central">${U.esc(short)}${hpBadge}</text>
      </g>`;
    }).join('');

    return `<div class="wm-wrap">
      <svg class="wm-svg" viewBox="0 0 600 340" aria-label="${U.esc(mapDef.name)} haritası">
        <rect width="600" height="340" fill="#0B0E14"/>
        ${bgPaths.join('')}
        ${regionsHtml}
      </svg>
    </div>`;
  }

  window.ConquerMaps = { MAPS, renderWorldSvg };

  const game = {
    id: 'conquer',
    name: 'Bil & Fethet',
    icon: '🏰',
    desc: 'Gerçek dünya ve kıta haritalarında soruları bilerek ülkeleri fethet.',
    colors: ['#10b981', '#047857'],

    start(app) {
      let mapId = 'random';
      const choices = [
        ['random', 'Rastgele', 'Her maç farklı kıta'],
        ...MAP_KEYS.map((k) => [k, MAPS[k].name, MAPS[k].sub]),
      ];

      Duel.setup(app, game, {
        rules: `<ul>
          <li><b>Gerçek Harita:</b> Seçtiğin kıtada 12 ülke yer alır. İki köşedeki başkentler oyuncuların üssüdür (200 puan, 2 can); tarafsız ülkeler 100 puandır.</li>
          <li><b>1. Aşama (Fetih):</b> Oyuncular sırayla komşu tarafsız bir ülke seçip soruyu bilerek toprak genişletir (10 tur).</li>
          <li><b>2. Aşama (Saldırı):</b> Her oyuncu rakibinin ülkesine 3 saldırı düzenler; aynı soruda daha hızlı ve doğru yanıt veren ülkeyi alır (6 tur).</li>
        </ul>`,
        extraHtml: `
          <div class="choice-title">Harita / Kıta Seçimi</div>
          <div class="choices" style="grid-template-columns:repeat(3,1fr);margin-bottom:8px">
            ${choices.map(([id, name, sub]) => `<button type="button" class="choice ${id === mapId ? 'active' : ''}" data-cmap="${id}">${U.esc(name)}<small>${U.esc(sub)}</small></button>`).join('')}
          </div>`,
        onInit(el) {
          el.querySelectorAll('[data-cmap]').forEach((b) => b.addEventListener('click', () => {
            Sound.click();
            mapId = b.dataset.cmap;
            el.querySelectorAll('[data-cmap]').forEach((x) => x.classList.toggle('active', x === b));
          }));
        },
        getConfig: () => ({ mapId }),
      }, (ctx) => play(app, ctx));
    },
  };

  function validTargets(mapDef, board, phase, turn) {
    const mine = new Set(board.map((x, i) => (x.owner === turn ? i : -1)).filter((i) => i >= 0));
    const desired = (cell) => (phase === 'conquer' ? cell.owner === -1 : cell.owner === (1 - turn));
    const adj = new Set();
    mine.forEach((m) => (mapDef.adj[m] || []).forEach((n) => { if (desired(board[n])) adj.add(n); }));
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
        <div id="cqmap"></div>
        <div class="cq-targets" id="cqtargets"></div>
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
    let qStartMs = 0;
    let nextT = null;

    app.setCleanup(() => {
      clearTimeout(nextT);
      if (ctx.room) ctx.room.close();
    });
    app.bindBack(el, 'Oyundan çıkmak istiyor musun?');

    function initState() {
      let chosenId = (ctx.config && ctx.config.mapId) || 'random';
      if (chosenId === 'random' || !MAPS[chosenId]) {
        chosenId = MAP_KEYS[U.rand(0, MAP_KEYS.length - 1)];
      }
      const mapDef = MAPS[chosenId];
      const board = mapDef.countries.map((name, i) => ({
        name,
        owner: i === 0 ? 0 : i === 11 ? 1 : -1,
        base: i === 0 || i === 11,
        hp: i === 0 || i === 11 ? 2 : 1,
      }));
      return {
        mapId: chosenId,
        phase: 'conquer',
        sub: 'pick',
        turn: 0,
        conquerTurns: 0,
        attackTurns: 0,
        target: -1,
        question: null,
        ans: [null, null],
        responder: 0,
        msg: `${mapDef.name} haritası · ${names[0]} komşu tarafsız bir ülke seçsin.`,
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
      S.msg = `${msg} · Sıra ${who}'da (${S.phase === 'conquer' ? 'ülke seç' : 'saldıracak ülke seç'})`;
      pushState();
    }

    function pickRegion(cellIdx) {
      if (!S || S.sub !== 'pick') return;
      if (isOnline && !isHost) {
        ctx.room.send({ type: 'pick', cellIdx });
        return;
      }
      const mapDef = MAPS[S.mapId];
      const allowed = validTargets(mapDef, S.board, S.phase, S.turn);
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
          advanceTurnAfterResolve(ok ? `${names[S.turn]} ${S.board[S.target].name} ülkesini fethetti` : `${names[S.turn]} fetih sorusunu bilemedi`);
        }, 1250);
        return;
      }

      if (!isOnline) {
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
              ? `${names[def]} ${S.board[S.target].name} ülkesini savundu`
              : `${names[S.turn]} ${S.board[S.target].name} ülkesini ele geçirdi`);
          }, 1250);
          return;
        }
      }

      if (S.ans[seat]) return;
      S.ans[seat] = { k, ms };
      if (!S.ans[0] || !S.ans[1]) { pushState(); return; }
      const att = S.turn, def = 1 - S.turn;
      const aOk = S.ans[att].k === q.a;
      const dOk = S.ans[def].k === q.a;
      const attWins = aOk && (!dOk || S.ans[att].ms <= S.ans[def].ms);
      if (attWins) applyConquest(att);
      S.sub = 'resolve';
      pushState();
      nextT = setTimeout(() => {
        advanceTurnAfterResolve(attWins
          ? `${names[att]} ${S.board[S.target].name} ülkesini ele geçirdi`
          : `${names[def]} ${S.board[S.target].name} ülkesini savundu`);
      }, 1350);
    }

    function showResult() {
      const sc = calcScores(S.board);
      const count0 = S.board.filter((x) => x.owner === 0).length;
      const count1 = S.board.filter((x) => x.owner === 1).length;
      const mapDef = MAPS[S.mapId];
      Duel.result(app, {
        gameId: game.id,
        names,
        scores: sc,
        detail: `${mapDef.name} · ${count0} – ${count1} ülke`,
        stats: [
          ['Harita', mapDef.name],
          [`${names[0]} Ülke`, count0],
          [`${names[1]} Ülke`, count1],
        ],
        onReplay: () => app.startGame(game.id),
      });
    }

    function render() {
      if (!S) return;
      const mapDef = MAPS[S.mapId];
      const sc = calcScores(S.board);
      const phaseLbl = S.phase === 'conquer'
        ? `Fetih ${Math.min(S.conquerTurns + 1, 10)}/10`
        : S.phase === 'attack'
          ? `Saldırı ${Math.min(S.attackTurns + 1, 6)}/6`
          : 'Bitti';
      $('#cqphase').textContent = `${mapDef.name} · ${phaseLbl}`;
      $('#cqscore').innerHTML = Duel.scoreboard(names, sc, S.turn, phaseLbl);
      $('#cqbanner').textContent = S.msg || '';

      const canPick = S.sub === 'pick' && (!isOnline || ctx.seat === S.turn);
      const allowed = S.sub === 'pick' ? validTargets(mapDef, S.board, S.phase, S.turn) : new Set();

      $('#cqmap').innerHTML = renderWorldSvg(mapDef, S.board, allowed, S.target, canPick);

      if (canPick && allowed.size) {
        $('#cqtargets').innerHTML = [...allowed].map((idx) =>
          `<button type="button" class="cq-tbtn ${S.turn === 0 ? 'p1' : 'p2'}" data-cell="${idx}">${U.esc(S.board[idx].name)}</button>`).join('');
        $('#cqtargets').style.display = '';
      } else {
        $('#cqtargets').innerHTML = '';
        $('#cqtargets').style.display = 'none';
      }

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

    const onCellTap = (e) => {
      const btn = e.target.closest('[data-cell]');
      if (!btn || !S || S.sub !== 'pick') return;
      if (isOnline && ctx.seat !== S.turn) return;
      const idx = +btn.dataset.cell;
      if (!validTargets(MAPS[S.mapId], S.board, S.phase, S.turn).has(idx)) return;
      Sound.click();
      pickRegion(idx);
    };
    $('#cqmap').addEventListener('click', onCellTap);
    $('#cqtargets').addEventListener('click', onCellTap);

    $('#cqopts').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-ok]');
      if (!btn || btn.disabled) return;
      const k = +btn.dataset.ok;
      const seat = isOnline ? ctx.seat : (S.phase === 'conquer' ? S.turn : S.responder);
      Sound.click();
      submitAnswer(seat, k, Date.now() - qStartMs);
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
