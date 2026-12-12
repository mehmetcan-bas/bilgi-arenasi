/* Uygulama kabuğu: ekran yönetimi, arama & kategori filtreleri, üyelik/profil, başarımlar, sıralama, ayarlar */
(function () {
  const games = [];
  let root, current = null; // current: { destroy }

  const GAME_CATS = {
    passaparola: 'word',
    wordgame: 'word',
    hangman: 'word',
    wordle: 'word',
    taboo: 'word',
    wordchain: 'word',
    quiz: 'trivia',
    millionaire: 'trivia',
    flags: 'trivia',
    timeline: 'trivia',
    truefalse: 'speed',
    math: 'speed',
    mathdoku: 'speed',
    conquer: 'duel',
    drawguess: 'duel',
    chess: 'board',
    backgammon: 'board',
  };

  const CAT_LABELS = {
    word: 'Kelime',
    trivia: 'Bilgi & Kültür',
    speed: 'Hız & Sayısal',
    duel: 'Çok Oyunculu',
    board: 'Masa Oyunları',
  };

  const CAT_CHIPS = [
    ['all', 'Tümü'],
    ['board', 'Masa Oyunları'],
    ['duel', 'Çok Oyunculu'],
    ['word', 'Kelime'],
    ['trivia', 'Bilgi & Kültür'],
    ['speed', 'Hız & Sayısal'],
  ];

  const App = {
    games,

    register(game) { games.push(game); },

    async init() {
      root = document.getElementById('app');
      if (Settings.applyTheme) Settings.applyTheme();
      history.replaceState({ home: true }, '');
      window.addEventListener('popstate', () => {
        if (!this.atHome) this.home(true);
      });
      if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
        let reloaded = false;
        const hadController = !!navigator.serviceWorker.controller;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (hadController && !reloaded) {
            reloaded = true;
            location.reload();
          }
        });
        navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
          .then((reg) => reg.update().catch(() => {}))
          .catch(() => {});
      }
      const plat = window.AppConfig ? AppConfig.platform() : 'web';
      if (plat === 'web' && (location.hostname === 'localhost' || location.hostname === '127.0.0.1' || (window.AppConfig && AppConfig.getApiBase()))) {
        const hUrl = window.AppConfig ? AppConfig.apiUrl('/api/health') : '/api/health';
        fetch(hUrl, { cache: 'no-store' })
          .then((r) => { if (!r.ok) throw new Error(); })
          .catch(() => this.toast('Sunucu bağlantısı yok (çevrimdışı mod)', 3000));
      }
      if (U.attachRipples) U.attachRipples();
      await AuthService.init();
      this.home();
      if (window.Legal) Legal.mountConsent();
    },

    cleanup() {
      if (current && current.destroy) { try { current.destroy(); } catch (e) { console.error(e); } }
      current = null;
    },

    render(html, cls = '', navDir = 'forward') {
      if (cls !== 'screen-home') {
        if (this.atHome) history.pushState({ inner: true }, '');
        this.atHome = false;
      }
      const dirCls = navDir === 'back' ? 'nav-back' : 'nav-forward';
      root.innerHTML = `<div class="screen ${dirCls} ${cls}">${html}</div>`;
      root.scrollTop = 0;
      window.scrollTo(0, 0);
      return root.firstElementChild;
    },

    renderShell(activeNav, contentHtml, opts = {}) {
      const loggedIn = AuthService.isLoggedIn();
      const prog = Achievements.getProgress();
      const lvl = Profile.getLevelInfo(prog.xp);
      const navItems = [
        ['home', Icons.svg('games', 18), 'Oyunlar'],
        ['scores', Icons.svg('trophy', 18), 'Sıralama'],
        ['profile', Icons.svg('user', 18), 'Profil'],
        ['settings', Icons.svg('sliders', 18), 'Ayarlar'],
      ];

      const utilLeft = opts.search
        ? `<div class="search-wrap">
             <span class="search-icon">${Icons.svg('search', 16)}</span>
             <input class="search-input" id="gsearch" type="search" placeholder="Oyun ara..." autocomplete="off">
           </div>`
        : `<h1 class="util-title">${U.esc(opts.title || 'Bilgi Arenası')}</h1>`;

      const userChip = `<button class="user-chip ${loggedIn ? '' : 'guest'}" data-nav="profile">
        <span class="uc-av">${loggedIn ? Profile.getAvatar() : Icons.svg('user', 15)}</span>
        <span>${loggedIn ? U.esc(Profile.getName()) : 'Giriş Yap'}</span>
        ${loggedIn ? `<span class="uc-lvl">Sv.${lvl.level}</span>` : ''}
      </button>`;

      const el = this.render(`
        <div class="app-shell">
          <aside class="sidebar">
            <div class="sb-brand">
              <div class="sb-logo">BA</div>
              <b>Bilgi Arenası</b>
            </div>
            <nav class="sb-nav">
              ${navItems.map(([id, icon, label]) => `
                <button class="sb-item ${activeNav === id ? 'active' : ''}" data-nav="${id}">
                  ${icon}<span>${label}</span>
                </button>`).join('')}
            </nav>
          </aside>
          <div class="shell-main">
            <header class="util-bar">
              ${utilLeft}
              ${userChip}
            </header>
            <main class="canvas">${contentHtml}${window.Legal ? Legal.footerHtml() : ''}</main>
          </div>
        </div>`, opts.screenCls || 'screen-shell', opts.navDir || 'forward');

      if (window.Legal) Legal.bind(el);
      el.querySelectorAll('[data-nav]').forEach((b) => b.addEventListener('click', () => {
        const target = b.dataset.nav;
        Sound.click();
        if (target === 'home') this.home();
        else if (target === 'scores') this.scores();
        else if (target === 'profile') this.profile();
        else if (target === 'settings') this.settings();
      }));

      return el;
    },

    header(title, opts = {}) {
      return `<header class="topbar">
        <button class="icon-btn" data-act="back" aria-label="Geri">${Icons.svg('back', 18)}</button>
        <h1>${U.esc(title)}</h1>
        <div class="topbar-right">${opts.right || ''}</div>
      </header>`;
    },

    bindBack(el, confirmMsg) {
      el.querySelectorAll('[data-act="back"]').forEach((b) => b.addEventListener('click', () => {
        Sound.click();
        if (confirmMsg) this.confirm(confirmMsg, () => this.home());
        else this.home();
      }));
    },

    async home(fromPop) {
      this.cleanup();
      this.atHome = true;
      if (!fromPop && history.state && !history.state.home) history.back();

      const bests = await Promise.all(games.map((g) => ScoreService.best(g.id)));

      const D = window.GameData || {};
      const ppCount = D.ppBank ? Object.values(D.ppBank).reduce((s, a) => s + a.length, 0) : 0;
      const qCount = Array.isArray(D.quiz) ? D.quiz.reduce((s, c) => s + c.questions.length, 0) : 0;
      const mCount = D.millionaire && Array.isArray(D.millionaire.tiers) ? D.millionaire.tiers.reduce((s, t) => s + t.length, 0) : 0;
      const totalItems = ppCount + qCount + mCount
        + (D.truefalse ? D.truefalse.length : 0)
        + (D.words ? D.words.length : 0)
        + (D.flags ? D.flags.length : 0)
        + (D.hangman ? D.hangman.length : 0)
        + (D.wordle ? D.wordle.length : 0)
        + (D.taboo ? D.taboo.length : 0)
        + (D.timeline ? D.timeline.length : 0)
        + (D.draw ? D.draw.length : 0);

      const spotMeta = [
        ['passaparola', 'Kelime Çarkı'],
        ['drawguess', '2–8 Kişi Çizim'],
        ['chess', 'AI & Online'],
        ['conquer', 'Dünya Haritası'],
      ];
      const spotCards = spotMeta.map(([id, tag]) => {
        const g = games.find((x) => x.id === id);
        if (!g) return '';
        return `
          <button class="spot-card" data-game="${g.id}" style="--gc:${g.colors[0]};--gc2:${g.colors[1] || g.colors[0]}">
            <span class="spot-ic">${Icons.game(g.id, 34)}</span>
            <span class="spot-txt">
              <b>${U.esc(g.name)}</b>
              <small>${U.esc(tag)}</small>
            </span>
          </button>`;
      }).join('');

      const dSum = window.Daily ? Daily.getSummary() : null;
      const dailyHtml = dSum ? `
        <section class="daily-card">
          <div class="daily-top">
            <div class="daily-streak">
              <span class="daily-fire">${Icons.svg('flame', 16)}</span>
              <div>
                <b>${dSum.streak} Günlük Giriş Serisi</b>
                <small>Her gün gir, artan XP bonusu kazan</small>
              </div>
            </div>
            <button type="button" class="btn ${dSum.canClaim ? 'primary' : 'ghost'} small" id="claim-daily" ${dSum.canClaim ? '' : 'disabled'}>
              ${dSum.canClaim ? `+${dSum.loginXp} XP Al` : 'Bugün alındı ✓'}
            </button>
          </div>
          <div class="daily-quests">
            ${dSum.quests.map((q) => {
              const pct = Math.min(100, Math.round((q.cur / q.goal) * 100));
              return `
              <div class="dq-item ${q.done ? 'done' : ''}">
                <div class="dq-row">
                  <span class="dq-title">${q.done ? Icons.svg('check', 13) : Icons.svg('target', 13)} ${U.esc(q.title)}</span>
                  <span class="dq-xp">+${q.xp} XP</span>
                </div>
                <div class="dq-bar"><i style="width:${pct}%"></i></div>
              </div>`;
            }).join('')}
          </div>
        </section>` : '';

      const contentHtml = `
        <section class="page-head hero-banner">
          <span class="hero-orb o1" aria-hidden="true"></span>
          <span class="hero-orb o2" aria-hidden="true"></span>
          <div class="hero-copy">
            <span class="hero-kicker">${Icons.svg('zap', 13)} Canlı Bilgi & Strateji Arenası</span>
            <h2>Bilgi Arenası</h2>
            <p>Kelime, genel kültür, harita, çizim ve klasik masa oyunları. Web’den ya da Android’den hemen başla.</p>
            <div class="hero-actions">
              <button class="btn primary hero-cta" id="rand-game">${Icons.svg('zap', 15)} Rastgele Oyun</button>
            </div>
          </div>
          <div class="page-stats">
            <div class="ps-card"><b>${games.length}</b><span>Oyun</span></div>
            <div class="ps-card"><b>${U.formatNumber(totalItems)}</b><span>Soru ve kelime</span></div>
          </div>
        </section>

        ${dailyHtml}

        <div class="spotlight-row">${spotCards}</div>

        <div class="cat-chips">
          ${CAT_CHIPS.map(([id, label], idx) => `<button class="chip ${idx === 0 ? 'active' : ''}" data-gcat="${id}">${label}</button>`).join('')}
        </div>

        <div class="section-head">
          <h3>Oyunlar (${games.length})</h3>
        </div>

        <div class="game-grid">
          ${games.map((g, i) => {
            const isBoard = g.id === 'chess' || g.id === 'backgammon';
            const isDraw = g.id === 'drawguess';
            const isChain = g.id === 'wordchain';
            const hasDuel = g.id === 'conquer' || isDraw || isBoard || isChain || (window.Duel && Duel.has(g.id));
            const subTag = isDraw ? ' · 2–8 Kişi' : (isBoard ? ' · AI & Online' : (isChain ? ' · AI & 2 Kişi' : (window.Duel && Duel.has(g.id) ? ' · 1–2 Kişi' : '')));
            return `
            <button class="game-card" data-game="${g.id}" data-cat="${GAME_CATS[g.id] || 'trivia'}" data-duel="${hasDuel ? '1' : '0'}" data-title="${U.esc(U.fold(g.name + ' ' + g.desc))}" style="--gc:${g.colors[0]};--gc2:${g.colors[1] || g.colors[0]};--i:${Math.min(i, 12)}">
              <span class="gc-icon">${Icons.game(g.id, 42)}</span>
              <span class="gc-name">${U.esc(g.name)}</span>
              <span class="gc-desc">${U.esc(g.desc)}</span>
              <span class="gc-foot">
                <span class="gc-meta">${hasDuel ? '<span class="live-dot" aria-hidden="true"></span>' : ''}${CAT_LABELS[GAME_CATS[g.id]] || 'Bilgi'}${subTag}</span>
                ${bests[i] ? `<span class="gc-best">En iyi <b>${U.formatNumber(bests[i])}</b></span>` : '<span class="gc-play">Oyna →</span>'}
              </span>
            </button>`;
          }).join('')}
        </div>
        <p class="empty" id="gempty" style="display:none">Aradığın kriterde oyun bulunamadı.</p>
      `;

      const el = this.renderShell('home', contentHtml, { search: true, screenCls: 'screen-home screen-shell', navDir: 'back' });

      let activeCat = 'all';
      const searchInput = el.querySelector('#gsearch');
      const cards = [...el.querySelectorAll('.game-card')];
      const emptyEl = el.querySelector('#gempty');

      function applyFilter() {
        const q = U.fold(searchInput.value || '');
        let shown = 0;
        cards.forEach((c) => {
          const okCat = activeCat === 'all' || (activeCat === 'duel' ? c.dataset.duel === '1' : c.dataset.cat === activeCat);
          const okQuery = !q || c.dataset.title.includes(q);
          const vis = okCat && okQuery;
          c.style.display = vis ? '' : 'none';
          if (vis) shown++;
        });
        emptyEl.style.display = shown ? 'none' : '';
      }

      searchInput.addEventListener('input', applyFilter);
      el.querySelectorAll('[data-gcat]').forEach((b) => b.addEventListener('click', () => {
        Sound.click();
        activeCat = b.dataset.gcat;
        el.querySelectorAll('[data-gcat]').forEach((x) => x.classList.toggle('active', x === b));
        applyFilter();
      }));

      el.querySelectorAll('[data-game]').forEach((b) => b.addEventListener('click', () => {
        Sound.click();
        this.startGame(b.dataset.game);
      }));

      const randBtn = el.querySelector('#rand-game');
      if (randBtn && games.length) {
        randBtn.addEventListener('click', () => {
          Sound.click();
          const pick = games[Math.floor(Math.random() * games.length)];
          if (pick) this.startGame(pick.id);
        });
      }

      const claimBtn = el.querySelector('#claim-daily');
      if (claimBtn && window.Daily) {
        claimBtn.addEventListener('click', async () => {
          const res = await Daily.claimLogin();
          if (res && res.ok) {
            Sound.win();
            if (U.burstConfetti) U.burstConfetti();
            this.toast(`Günlük seri ödülü: +${res.xp} XP`);
            this.home(true);
          }
        });
      }
    },

    startGame(id) {
      const g = games.find((x) => x.id === id);
      if (!g) return;
      this.cleanup();
      g.start(this);
    },

    setCleanup(fn) { current = { destroy: fn }; },

    profile(authTab = 'login') {
      this.cleanup();
      const loggedIn = AuthService.isLoggedIn();
      const prog = Achievements.getProgress();
      const lvl = Profile.getLevelInfo(prog.xp);
      const s = prog.stats;
      const unlocked = prog.achievements || {};
      const unlockedCount = Object.keys(unlocked).length;

      const achHtml = `
        <h3 class="section-title">Başarımlar <span>${unlockedCount}/${Achievements.LIST.length}</span></h3>
        <div class="ach-grid">
          ${Achievements.LIST.map((a) => {
            const done = !!unlocked[a.id];
            return `<div class="ach-card ${done ? 'unlocked' : 'locked'}">
              <div class="ach-icon">${done ? Icons.ach(a.id, 18) : Icons.svg('lock', 16)}</div>
              <div class="ach-body">
                <b>${U.esc(a.name)}</b>
                <small>${U.esc(a.desc)}</small>
              </div>
              <span class="ach-xp">${done ? 'Açıldı' : `+${a.xp} XP`}</span>
            </div>`;
          }).join('')}
        </div>`;

      if (loggedIn) {
        const pickAvatar = Profile.getAvatar();
        const meUser = AuthService.user() || {};
        const pickFrame = Profile.getFrame();
        const pickTitle = Profile.getTitle();
        const pickBio = Profile.getBio();
        const pickAccent = Profile.getAccent();
        const rp = Profile.getRankPoints(meUser);
        const rankInfo = Profile.getRankInfo(rp);
        const plats = Array.isArray(meUser.platforms) ? meUser.platforms : [meUser.platform || 'web'];
        const hasCross = plats.includes('web') && plats.includes('android');
        const bs = meUser.boardStats || {};
        const boardCard = (gid, title) => {
          const st = bs[gid] || { played: 0, wins: 0, draws: 0, losses: 0 };
          const wr = st.played ? Math.round((st.wins / st.played) * 1000) / 10 : 0;
          return `
            <div class="board-stat-card">
              <div class="bs-head">
                <span class="bs-icon">${Icons.game(gid, 28)}</span>
                <b>${title}</b>
                <span class="bs-rate num">${st.played ? `%${wr}` : '—'}</span>
              </div>
              <div class="bs-metrics">
                <div><b class="num">${st.played || 0}</b><span>Maç</span></div>
                <div><b class="num">${st.wins || 0}</b><span>Galibiyet</span></div>
                <div><b class="num">${st.draws || 0}</b><span>Berabere</span></div>
                <div><b class="num">${st.losses || 0}</b><span>Mağlubiyet</span></div>
              </div>
            </div>`;
        };
        const el = this.renderShell('profile', `
          <div class="profile-hero accent-${U.esc(pickAccent)}">
            <div class="ph-avatar frame-${U.esc(pickFrame)}">${pickAvatar}</div>
            <div class="ph-meta">
              <div class="ph-top-row">
                <h2>${U.esc(Profile.getName())}</h2>
                <span class="rank-pill" style="--rc:${rankInfo.color}">${U.esc(rankInfo.name)} · ${U.formatNumber(rp)} RP</span>
              </div>
              <div class="ph-sub-row">
                <span class="ph-title-badge">${U.esc(pickTitle)}</span>
                <span class="plat-pill ${hasCross ? 'cross' : ''}">${hasCross ? 'Web + Android' : plats.includes('android') ? 'Android' : 'Web'}</span>
              </div>
              ${pickBio ? `<p class="ph-bio">${U.esc(pickBio)}</p>` : ''}
              <div class="lvl-row"><span class="lvl-pill">Seviye ${lvl.level}</span><span class="muted small num">${lvl.current} / ${lvl.needed} XP</span></div>
              <div class="xp-bar"><div style="width:${lvl.pct}%"></div></div>
              ${rankInfo.nextName ? `<div class="rank-next small muted num">Sonraki Rank (${U.esc(rankInfo.nextName)}): ${U.formatNumber(rp)} / ${U.formatNumber(rankInfo.nextMin)} RP</div>` : `<div class="rank-next small muted">En yüksek ligdesin!</div>`}
            </div>
          </div>

          <div class="stats">
            <div class="stat"><b>${s.played || 0}</b><span>Oyun</span></div>
            <div class="stat"><b>${s.wins || 0}</b><span>Galibiyet</span></div>
            <div class="stat"><b>${U.formatNumber(s.totalScore || 0)}</b><span>Toplam Puan</span></div>
            <div class="stat"><b>${(s.gamesPlayed || []).length}/${games.length}</b><span>Farklı Oyun</span></div>
          </div>

          <h3 class="section-title">Masa Oyunları Kariyeri <span>AI & Online</span></h3>
          <div class="board-stats-grid">
            ${boardCard('chess', 'Satranç')}
            ${boardCard('backgammon', 'Tavla')}
          </div>

          <div class="avatar-box prof-custom-card">
            <div class="choice-title" style="margin-top:0">Avatar</div>
            <div class="avatar-list" style="margin-bottom:14px">
              ${Achievements.AVATARS.map((av) => `<button type="button" class="av-btn ${av === pickAvatar ? 'active' : ''}" data-av="${av}">${av}</button>`).join('')}
            </div>

            <div class="choice-title">Avatar Çerçevesi</div>
            <div class="chips" style="margin-bottom:14px">
              ${Profile.FRAMES.map((fr) => `<button type="button" class="chip ${fr.id === pickFrame ? 'active' : ''}" data-pframe="${fr.id}">${U.esc(fr.name)}</button>`).join('')}
            </div>

            <div class="choice-title">Profil Vurgu Rengi</div>
            <div class="prof-accents" style="margin-bottom:14px">
              ${Profile.ACCENTS.map((ac) => `<button type="button" class="pa-btn ${ac.id === pickAccent ? 'active' : ''}" data-paccent="${ac.id}" style="--pa:${ac.hex}" title="${U.esc(ac.name)}">${U.esc(ac.name)}</button>`).join('')}
            </div>

            <label class="field" style="margin-bottom:10px">
              <span>Ünvan (Hızlı seç veya yaz)</span>
              <div class="chips" style="margin-bottom:8px">
                ${Profile.TITLES.map((t) => `<button type="button" class="chip ${t === pickTitle ? 'active' : ''}" data-ptitle="${U.esc(t)}">${U.esc(t)}</button>`).join('')}
              </div>
              <input id="pc-title" maxlength="28" value="${U.esc(pickTitle)}" placeholder="Ünvanın">
            </label>

            <label class="field" style="margin-bottom:12px">
              <span>Kısa Biyografi</span>
              <input id="pc-bio" maxlength="120" value="${U.esc(pickBio)}" placeholder="Kendinden kısaca bahset…">
            </label>

            <button type="button" class="btn primary block" id="pc-save">Profili Kaydet</button>
          </div>

          ${achHtml}

          <button class="btn danger block" id="logout" style="margin-top:18px">${Icons.svg('logout', 16)} Çıkış Yap</button>
        `, { title: 'Profil & Başarımlar' });

        let nextFrame = pickFrame;
        let nextAccent = pickAccent;

        el.querySelectorAll('[data-av]').forEach((b) => b.addEventListener('click', async () => {
          Sound.click();
          await AuthService.updateAvatar(b.dataset.av);
          this.toast('Avatar güncellendi');
          this.profile();
        }));
        el.querySelectorAll('[data-pframe]').forEach((b) => b.addEventListener('click', () => {
          Sound.click();
          nextFrame = b.dataset.pframe;
          el.querySelectorAll('[data-pframe]').forEach((x) => x.classList.toggle('active', x === b));
          const av = el.querySelector('.ph-avatar');
          if (av) av.className = `ph-avatar frame-${nextFrame}`;
        }));
        el.querySelectorAll('[data-paccent]').forEach((b) => b.addEventListener('click', () => {
          Sound.click();
          nextAccent = b.dataset.paccent;
          el.querySelectorAll('[data-paccent]').forEach((x) => x.classList.toggle('active', x === b));
          const hero = el.querySelector('.profile-hero');
          if (hero) hero.className = `profile-hero accent-${nextAccent}`;
        }));
        el.querySelectorAll('[data-ptitle]').forEach((b) => b.addEventListener('click', () => {
          Sound.click();
          el.querySelector('#pc-title').value = b.dataset.ptitle;
          el.querySelectorAll('[data-ptitle]').forEach((x) => x.classList.toggle('active', x === b));
        }));
        el.querySelector('#pc-save').addEventListener('click', async () => {
          Sound.click();
          const btn = el.querySelector('#pc-save');
          btn.disabled = true;
          try {
            await AuthService.updateProfile({
              frame: nextFrame,
              accent: nextAccent,
              title: el.querySelector('#pc-title').value.trim(),
              bio: el.querySelector('#pc-bio').value.trim(),
            });
            Sound.correct();
            this.toast('Profil özelleştirmeleri kaydedildi');
            this.profile();
          } catch (err) {
            Sound.wrong();
            this.toast(err.message);
            btn.disabled = false;
          }
        });
        el.querySelector('#logout').addEventListener('click', () => {
          this.confirm('Hesabından çıkış yapmak istiyor musun?', async () => {
            await AuthService.logout();
            this.toast('Çıkış yapıldı');
            this.home();
          });
        });
        return;
      }

      let chosenAv = Achievements.AVATARS[0];
      const el = this.renderShell('profile', `
        <div class="guest-notice">
          <b>Misafir Modu</b>
          <p class="small muted">Tüm oyunları ücretsiz oynayabilirsin; ancak skorların genel sıralamada yer almaz. Üye olarak sıralamaya gir ve rozetlerini kalıcı olarak sakla.</p>
        </div>

        <div class="tabs" style="margin-top:4px">
          <button class="tab ${authTab === 'login' ? 'active' : ''}" data-atab="login">Giriş Yap</button>
          <button class="tab ${authTab === 'register' ? 'active' : ''}" data-atab="register">Kayıt Ol</button>
        </div>

        <form class="auth-card" id="authform">
          <label class="field">
            <span>Kullanıcı adı</span>
            <input id="auser" maxlength="20" required placeholder="ör. bilgiustasi" autocomplete="username">
          </label>
          <label class="field">
            <span>Şifre</span>
            <input id="apass" type="password" minlength="4" required placeholder="En az 4 karakter" autocomplete="${authTab === 'login' ? 'current-password' : 'new-password'}">
          </label>
          ${authTab === 'register' ? `
            <div class="field">
              <span>Avatar seç</span>
              <div class="avatar-list">
                ${Achievements.AVATARS.map((av, idx) => `<button type="button" class="av-btn ${idx === 0 ? 'active' : ''}" data-av="${av}">${av}</button>`).join('')}
              </div>
            </div>` : ''}
          <div class="feedback no" id="aerr" style="margin:4px 0 8px"></div>
          ${authTab === 'register' ? `<p class="legal-note">Üye olarak <button type="button" class="legal-inline" data-legal="terms">Kullanım Koşulları</button> ve <button type="button" class="legal-inline" data-legal="privacy">KVKK Aydınlatma Metni</button>’ni kabul etmiş sayılırsın.</p>` : ''}
          <button type="submit" class="btn primary block">${authTab === 'login' ? 'Giriş Yap' : 'Üye Ol ve Başla'}</button>
        </form>

        ${achHtml}
      `, { title: 'Üyelik & Profil' });

      el.querySelectorAll('[data-atab]').forEach((b) => b.addEventListener('click', () => {
        Sound.click();
        this.profile(b.dataset.atab);
      }));
      el.querySelectorAll('[data-av]').forEach((b) => b.addEventListener('click', () => {
        Sound.click();
        chosenAv = b.dataset.av;
        el.querySelectorAll('[data-av]').forEach((x) => x.classList.toggle('active', x === b));
      }));
      el.querySelector('#authform').addEventListener('submit', async (e) => {
        e.preventDefault();
        const u = el.querySelector('#auser').value.trim();
        const p = el.querySelector('#apass').value;
        const errEl = el.querySelector('#aerr');
        errEl.textContent = '';
        try {
          if (authTab === 'login') await AuthService.login(u, p);
          else await AuthService.register(u, p, chosenAv);
          Sound.win();
          this.toast(authTab === 'login' ? `Hoş geldin, ${Profile.getName()}` : 'Üyelik oluşturuldu · Arena Üyesi açıldı');
          this.profile();
        } catch (err) {
          Sound.wrong();
          errEl.textContent = err.message;
        }
      });
    },

    async scores(selected) {
      this.cleanup();
      const gid = selected || 'global';
      const isGlobal = gid === 'global';
      const isBoard = gid === 'chess' || gid === 'backgammon';
      const list = isGlobal
        ? await ScoreService.globalLeaderboard(30)
        : isBoard
          ? await BoardService.leaderboard(gid, 20)
          : await ScoreService.top(gid, 20);
      const me = AuthService.user();

      const rowsHtml = list.length ? `<ol class="leaderboard">
        ${list.map((r, i) => {
          const lvl = Profile.getLevelInfo(r.xp || 0).level;
          const isMe = me && r.userId === me.id;
          if (isGlobal) {
            const rank = r.rank || Profile.getRankInfo(r.rankPoints || 0);
            const plats = Array.isArray(r.platforms) ? r.platforms : [r.platform || 'web'];
            const platLbl = (plats.includes('web') && plats.includes('android')) ? 'Web + Android' : plats.includes('android') ? 'Android' : 'Web';
            return `<li class="${isMe ? 'is-me' : ''}">
              <span class="lb-rank">${i + 1}</span>
              <span class="lb-av frame-${U.esc(r.frame || 'none')}">${r.avatar || Icons.svg('user', 16)}</span>
              <span class="lb-name">
                ${U.esc(r.name)}
                <span class="rank-pill sm" style="--rc:${rank.color}">${U.esc(rank.name)}</span>
                <span class="plat-pill sm">${platLbl}</span>
                <small>${U.esc(r.title || 'Yeni Çaylak')} · Sv.${lvl} · ${r.wins || 0}G / ${r.played || 0} oyun</small>
              </span>
              <span class="lb-score">${U.formatNumber(r.rankPoints || 0)}<small class="lb-sub">RP</small></span>
            </li>`;
          }
          if (isBoard) {
            return `<li class="${isMe ? 'is-me' : ''}">
              <span class="lb-rank">${i + 1}</span>
              <span class="lb-av">${r.avatar || Icons.svg('user', 16)}</span>
              <span class="lb-name">${U.esc(r.name)} <span class="lvl-pill">Sv.${lvl}</span><small>${r.played} maç · ${r.wins}G ${r.draws}B ${r.losses}M</small></span>
              <span class="lb-score">%${r.winRate}<small class="lb-sub">${r.played} maç</small></span>
            </li>`;
          }
          return `<li class="${isMe ? 'is-me' : ''}">
            <span class="lb-rank">${i + 1}</span>
            <span class="lb-av">${r.avatar || Icons.svg('user', 16)}</span>
            <span class="lb-name">${U.esc(r.name)} <span class="lvl-pill">Sv.${lvl}</span><small>${U.esc(r.detail)} · ${new Date(r.date).toLocaleDateString('tr-TR')}</small></span>
            <span class="lb-score">${U.formatNumber(r.score)}</span>
          </li>`;
        }).join('')}
      </ol>` : `<p class="empty">${isGlobal ? 'Henüz sıralamaya giren üye yok.' : isBoard ? 'Bu oyunda henüz kayıtlı Yapay Zekâ veya Online maç yok.' : 'Bu oyunda henüz üye skoru yok. İlk kaydı sen oluştur.'}</p>`;

      const el = this.renderShell('scores', `
        ${!me ? `<div class="guest-notice compact">
          <span>${Icons.svg('lock', 15)} Misafirler sıralamada yer almaz.</span>
          <button class="btn primary small" data-act="go-auth">Giriş Yap</button>
        </div>` : ''}
        <div class="tabs">
          <button class="tab ${isGlobal ? 'active' : ''}" data-tab="global">${Icons.svg('crown', 15)}<span>Genel Rank</span></button>
          ${games.map((g) => `<button class="tab ${g.id === gid ? 'active' : ''}" data-tab="${g.id}">${Icons.game(g.id, 18)}<span>${U.esc(g.name)}</span></button>`).join('')}
        </div>
        ${isGlobal ? `<div class="board-lb-note">${Icons.svg('trophy', 14)}<span>Rank puanı (<b>RP</b>): XP + galibiyet bonusu + Satranç/Tavla zaferleri. Web ve Android oyuncuları ortak ligde yarışır.</span></div>` : ''}
        ${isBoard ? `<div class="board-lb-note">${Icons.svg('info', 14)}<span>Kazanma oranı sıralamasına yalnızca <b>Yapay Zekâ</b> ve <b>Online Oda</b> maçları dahil edilir.</span></div>` : ''}
        ${rowsHtml}
      `, { title: 'Üye Sıralaması' });

      el.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { Sound.click(); this.scores(b.dataset.tab); }));
      const ga = el.querySelector('[data-act="go-auth"]');
      if (ga) ga.addEventListener('click', () => { Sound.click(); this.profile('login'); });
    },

    settings() {
      this.cleanup();
      const s = Settings.get();
      const themes = Settings.THEMES || [];
      const curTheme = s.theme || 'dark';
      const loggedIn = AuthService.isLoggedIn();
      const curApi = window.AppConfig ? AppConfig.getApiBase() : '';
      const plat = window.AppConfig ? AppConfig.platform() : 'web';
      const el = this.renderShell('settings', `
        <div class="guest-notice compact" style="margin-bottom:14px">
          <span>${loggedIn ? Profile.getAvatar() : Icons.svg('user', 16)} <b>${U.esc(Profile.getName())}</b> · ${loggedIn ? 'Üye' : 'Misafir'} <span class="plat-pill sm">${plat === 'android' ? 'Android' : 'Web'}</span></span>
          <button class="btn ghost small" id="go-prof">Profil</button>
        </div>
        <h3 class="section-title" style="margin-top:0">Görünüm Teması</h3>
        <div class="theme-grid">
          ${themes.map((t) => `
            <button type="button" class="theme-opt ${t.id === curTheme ? 'active' : ''}" data-theme="${t.id}">
              <span class="theme-swatch" style="background:${t.bg}"><i style="background:${t.accent}"></i></span>
              <b>${U.esc(t.name)}</b>
            </button>`).join('')}
        </div>
        <div class="settings-list">
          <label class="switch-row">
            <span>Ses efektleri<small>Doğru, yanlış ve buton sesleri</small></span>
            <input type="checkbox" id="snd" ${s.sound ? 'checked' : ''}>
          </label>
          <label class="switch-row">
            <span>Titreşim<small>Mobil cihazlarda dokunsal geri bildirim</small></span>
            <input type="checkbox" id="vib" ${s.vibration ? 'checked' : ''}>
          </label>
        </div>
        <button class="btn primary block" id="save">Kaydet</button>

        <h3 class="section-title">Çapraz Platform Sunucu Bağlantısı <span>Web & Android</span></h3>
        <div class="api-box">
          <p class="small muted" style="margin:0 0 8px">Web tarayıcısı ve Android uygulamasındaki oyuncuların aynı odalarda ve ortak sıralamada buluşması için canlı Node.js sunucu adresini girin (aynı sunucudan açıyorsanız boş bırakın).</p>
          <input id="api-base" value="${U.esc(curApi)}" placeholder="https://bilgi-arenasi.onrender.com veya http://192.168.1.25:8080" autocomplete="off">
          <div class="api-actions">
            <button type="button" class="btn primary small" id="save-api">Bağlan ve Kaydet</button>
            <button type="button" class="btn ghost small" id="clear-api">Varsayılana Dön</button>
          </div>
          <p class="small muted" id="api-status" style="margin:6px 0 0">${curApi ? `Aktif sunucu: ${U.esc(curApi)}` : (plat === 'android' ? 'Henüz uzak sunucu ayarlanmadı.' : 'Varsayılan: bulunulan adres')}</p>
        </div>

        <button class="btn ghost block" id="clearcache">${Icons.svg('reload', 16)} Önbelleği Temizle ve Yenile</button>
        <button class="btn danger block" id="cleardata">Yerel Verileri Sil</button>

        <h3 class="section-title">Yasal Bilgiler</h3>
        <div class="settings-list">
          <button type="button" class="switch-row legal-row" data-legal="privacy"><span>Gizlilik Politikası ve KVKK<small>6698 sayılı kanun kapsamında aydınlatma</small></span>${Icons.svg('next', 16)}</button>
          <button type="button" class="switch-row legal-row" data-legal="terms"><span>Kullanım Koşulları<small>Kurallar ve kullanıcı sorumlulukları</small></span>${Icons.svg('next', 16)}</button>
          <button type="button" class="switch-row legal-row" data-legal="cookies"><span>Çerez ve Yerel Depolama<small>Tarayıcıda tutulan anahtarlar</small></span>${Icons.svg('next', 16)}</button>
          <button type="button" class="switch-row legal-row" data-legal="copyright"><span>Telif Hakları ve Sorumluluk Reddi<small>İçerik niteliği ve açık kaynak lisansları</small></span>${Icons.svg('next', 16)}</button>
        </div>
        <p class="app-foot">Bilgi Arenası · v1.7</p>
      `, { title: 'Ayarlar' });

      el.querySelectorAll('[data-theme]').forEach((b) => b.addEventListener('click', () => {
        const th = b.dataset.theme;
        Settings.set({ theme: th });
        if (Settings.applyTheme) Settings.applyTheme(th);
        el.querySelectorAll('[data-theme]').forEach((x) => x.classList.toggle('active', x === b));
        Sound.click();
        this.toast('Tema güncellendi');
      }));
      el.querySelector('#go-prof').addEventListener('click', () => { Sound.click(); this.profile(); });
      el.querySelector('#save').addEventListener('click', () => {
        Settings.set({ sound: el.querySelector('#snd').checked, vibration: el.querySelector('#vib').checked });
        Sound.click();
        this.toast('Ayarlar kaydedildi');
        this.home();
      });
      el.querySelector('#save-api').addEventListener('click', async () => {
        if (!window.AppConfig) return;
        const val = el.querySelector('#api-base').value.trim();
        const st = el.querySelector('#api-status');
        if (!val) {
          AppConfig.setApiBase('');
          st.textContent = 'Varsayılan sunucuya dönüldü.';
          await AuthService.init();
          this.toast('Sunucu adresi sıfırlandı');
          return;
        }
        st.textContent = 'Bağlantı test ediliyor…';
        try {
          const normalized = await AppConfig.testConnection(val);
          AppConfig.setApiBase(normalized);
          el.querySelector('#api-base').value = normalized;
          st.textContent = `Bağlandı: ${normalized}`;
          Sound.correct();
          await AuthService.init();
          this.toast('Sunucu bağlantısı doğrulandı');
        } catch (err) {
          Sound.wrong();
          st.textContent = `Bağlantı hatası: ${err.message}`;
        }
      });
      el.querySelector('#clear-api').addEventListener('click', async () => {
        if (!window.AppConfig) return;
        AppConfig.setApiBase('');
        el.querySelector('#api-base').value = '';
        el.querySelector('#api-status').textContent = 'Varsayılan sunucuya dönüldü.';
        await AuthService.init();
        Sound.click();
        this.toast('Sunucu adresi sıfırlandı');
      });
      el.querySelector('#clearcache').addEventListener('click', async () => {
        Sound.click();
        try {
          if ('caches' in window) {
            const keys = await caches.keys();
            await Promise.all(keys.map((k) => caches.delete(k)));
          }
          if ('serviceWorker' in navigator) {
            const regs = await navigator.serviceWorker.getRegistrations();
            await Promise.all(regs.map((r) => r.unregister()));
          }
        } catch (e) { /* yoksay */ }
        location.reload();
      });
      el.querySelector('#cleardata').addEventListener('click', () => {
        this.confirm('Bu tarayıcıdaki ayarlar, yerel ilerleme ve oturum bilgileri silinsin mi?', () => {
          try {
            Object.keys(localStorage).forEach((k) => {
              if (k.startsWith(Store.prefix)) localStorage.removeItem(k);
            });
          } catch (e) { /* yoksay */ }
          location.reload();
        });
      });
    },

    async result({ gameId, score, title, stats = [], detail = '', win = true, extraHtml = '' }) {
      this.cleanup();
      const g = games.find((x) => x.id === gameId);
      const prevBest = await ScoreService.best(gameId);
      const achRes = await Achievements.recordGame({ gameId, score, win, detail });
      const sub = await ScoreService.submit(gameId, { score, detail });
      const isRecord = score > 0 && score > prevBest;
      win ? Sound.win() : Sound.lose();
      U.vibrate(win ? [60, 40, 60] : 200);
      if (win && score > 0 && U.burstConfetti) U.burstConfetti();

      let rankBadge = '';
      if (sub.guest) {
        rankBadge = `<div class="badge guest-badge">${Icons.svg('lock', 13)} Misafir · Sıralamaya girmedi</div>`;
      } else if (isRecord) {
        rankBadge = `<div class="badge gold">${Icons.svg('trophy', 13)} Yeni kişisel rekor${sub.rank ? ` · ${sub.rank}. sıra` : ''}</div>`;
      } else if (sub.rank) {
        rankBadge = `<div class="badge">${Icons.svg('trophy', 13)} Genel sıralama: ${sub.rank}.</div>`;
      }

      const achItems = achRes.newlyUnlocked.map((a) =>
        `<div class="ub-item"><span>${Icons.ach(a.id, 18)}</span><div><b>${U.esc(a.name)}</b><small>Yeni başarım · +${a.xp} XP</small></div></div>`);
      const dailyItems = (achRes.dailyCompleted || []).map((q) =>
        `<div class="ub-item"><span>${Icons.svg('flame', 18)}</span><div><b>${U.esc(q.title)}</b><small>Günlük görev tamamlandı · +${q.xp} XP</small></div></div>`);
      const allUnlockedHtml = achItems.length || dailyItems.length
        ? `<div class="unlocked-banner">${achItems.join('')}${dailyItems.join('')}</div>`
        : '';

      const el = this.render(`
        <div class="result">
          <div class="result-kicker">${Icons.game(gameId, 22)}<span>${U.esc(g ? g.name : '')}</span></div>
          <h2>${U.esc(title || 'Oyun bitti')}</h2>
          <div class="result-score"><span id="res-num">${U.formatNumber(score)}</span><small>puan</small></div>
          <div class="result-badges">
            ${rankBadge}
            <div class="badge xp-badge">+${achRes.xpEarned} XP${achRes.levelUp ? ` · Seviye ${achRes.level}` : ''}</div>
          </div>
          ${allUnlockedHtml}
          <div class="stats">${stats.map(([k, v]) => `<div class="stat"><b>${U.esc(v)}</b><span>${U.esc(k)}</span></div>`).join('')}</div>
          ${extraHtml}
          <div class="result-actions">
            ${sub.guest ? `<button class="btn primary block span-2" data-act="auth">Sıralama için Giriş Yap / Kayıt Ol</button>` : ''}
            <button class="btn ${sub.guest ? 'ghost' : 'primary'} block ${sub.guest ? '' : 'span-2'}" data-act="again">${Icons.svg('reload', 16)} Tekrar oyna</button>
            <button class="btn ghost block" data-act="scores">${Icons.svg('trophy', 16)} Sıralama</button>
            <button class="btn ghost block ${sub.guest ? 'span-2' : ''}" data-act="home">${Icons.svg('home', 16)} Ana menü</button>
          </div>
        </div>`, 'screen-result');
      const numEl = el.querySelector('#res-num');
      if (numEl && U.countUp) U.countUp(numEl, score, 600);
      const authBtn = el.querySelector('[data-act="auth"]');
      if (authBtn) authBtn.addEventListener('click', () => { Sound.click(); this.profile('register'); });
      el.querySelector('[data-act="again"]').addEventListener('click', () => { Sound.click(); this.startGame(g.id); });
      el.querySelector('[data-act="scores"]').addEventListener('click', () => { Sound.click(); this.scores(g.id); });
      el.querySelector('[data-act="home"]').addEventListener('click', () => { Sound.click(); this.home(); });
    },

    confirm(msg, onYes) {
      const m = document.createElement('div');
      m.className = 'modal';
      m.innerHTML = `<div class="modal-box"><p>${U.esc(msg)}</p>
        <div class="row"><button class="btn ghost" data-r="no">Vazgeç</button><button class="btn primary" data-r="yes">Evet</button></div></div>`;
      document.body.appendChild(m);
      m.addEventListener('click', (e) => {
        const r = e.target.dataset.r;
        if (r || e.target === m) {
          m.remove();
          if (r === 'yes') onYes();
        }
      });
    },

    alert(msg, btnText, onClose) {
      const m = document.createElement('div');
      m.className = 'modal';
      m.innerHTML = `<div class="modal-box"><p>${U.esc(msg)}</p>
        <div class="row"><button class="btn primary" data-r="ok">${U.esc(btnText || 'Tamam')}</button></div></div>`;
      document.body.appendChild(m);
      m.querySelector('[data-r="ok"]').addEventListener('click', () => { m.remove(); onClose && onClose(); });
    },

    toast(msg, ms = 1800) {
      const t = document.createElement('div');
      t.className = 'toast';
      t.textContent = msg;
      document.body.appendChild(t);
      requestAnimationFrame(() => t.classList.add('show'));
      setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, ms);
    },

    intro(game, rulesHtml, onStart, extraHtml = '') {
      const hasDuel = window.Duel && Duel.has(game.id);
      const switchHtml = hasDuel ? `
        <div class="tabs" style="margin-bottom:10px">
          <button type="button" class="tab active" data-pmode="solo">Tek Kişilik</button>
          <button type="button" class="tab" data-pmode="duel">${Icons.svg('users', 14)}<span>2 Kişilik Düello</span></button>
        </div>` : '';
      const el = this.render(`
        ${this.header(game.name)}
        <div class="content intro">
          <div class="intro-head">
            <div class="intro-icon" data-game="${game.id}" style="--gc:${game.colors[0]};--gc2:${game.colors[1] || game.colors[0]}">${Icons.game(game.id, 52)}</div>
            <p>${U.esc(game.desc)}</p>
          </div>
          ${switchHtml}
          <div class="rules">${rulesHtml}</div>
          ${extraHtml}
          <button class="btn primary block big" data-act="start">Başla</button>
        </div>`);
      const duelBtn = el.querySelector('[data-pmode="duel"]');
      if (duelBtn) duelBtn.addEventListener('click', () => { Sound.click(); Duel.start(this, game.id); });
      this.bindBack(el);
      el.querySelector('[data-act="start"]').addEventListener('click', () => { Sound.click(); onStart(el); });
      return el;
    },
  };

  window.App = App;
})();
