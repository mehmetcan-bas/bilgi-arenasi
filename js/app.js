/* Uygulama kabuğu: ekran yönetimi, Crazy Games Dark shell, arama & kategori filtreleri, üyelik/profil, başarımlar, sıralama, ayarlar */
(function () {
  const games = [];
  let root, current = null; // current: { destroy }

  const GAME_CATS = {
    passaparola: 'word',
    wordgame: 'word',
    hangman: 'word',
    wordle: 'word',
    taboo: 'word',
    quiz: 'trivia',
    millionaire: 'trivia',
    flags: 'trivia',
    timeline: 'trivia',
    truefalse: 'speed',
    math: 'speed',
  };

  const CAT_CHIPS = [
    ['all', '🔥 Tümü'],
    ['word', '🔤 Kelime Oyunları'],
    ['trivia', '🧠 Bilgi & Kültür'],
    ['speed', '⚡ Hız & Sayısal'],
  ];

  const App = {
    games,

    register(game) { games.push(game); },

    async init() {
      root = document.getElementById('app');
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
      if (location.protocol.startsWith('http')) {
        fetch('/api/health', { cache: 'no-store' })
          .then((r) => { if (!r.ok) throw new Error(); })
          .catch(() => this.toast('⚠️ Sunucu kapalı görünüyor (çevrimdışı önbellek)', 3500));
      }
      await AuthService.init();
      this.home();
    },

    cleanup() {
      if (current && current.destroy) { try { current.destroy(); } catch (e) { console.error(e); } }
      current = null;
    },

    render(html, cls = '') {
      if (cls !== 'screen-home') {
        if (this.atHome) history.pushState({ inner: true }, '');
        this.atHome = false;
      }
      root.innerHTML = `<div class="screen ${cls}">${html}</div>`;
      root.scrollTop = 0;
      window.scrollTo(0, 0);
      return root.firstElementChild;
    },

    renderShell(activeNav, contentHtml, opts = {}) {
      const loggedIn = AuthService.isLoggedIn();
      const prog = Achievements.getProgress();
      const lvl = Profile.getLevelInfo(prog.xp);
      const navItems = [
        ['home', '🎮', 'Oyunlar'],
        ['scores', '🏆', 'Sıralama'],
        ['profile', '👤', 'Profil'],
        ['settings', '⚙️', 'Ayarlar'],
      ];

      const utilLeft = opts.search
        ? `<div class="search-wrap">
             <span class="search-icon">🔍</span>
             <input class="search-input" id="gsearch" type="search" placeholder="Oyun ara..." autocomplete="off">
           </div>`
        : `<h1 class="util-title">${U.esc(opts.title || 'Bilgi Arenası')}</h1>`;

      const userChip = `<button class="user-chip ${loggedIn ? '' : 'guest'}" data-nav="profile">
        <span>${Profile.getAvatar()}</span>
        <span>${loggedIn ? `${U.esc(Profile.getName())} · Sv.${lvl.level}` : 'Giriş Yap'}</span>
      </button>`;

      const el = this.render(`
        <div class="app-shell">
          <aside class="sidebar">
            <div class="sb-brand">
              <div class="sb-logo">🧠</div>
              <b>Bilgi Arenası</b>
            </div>
            <nav class="sb-nav">
              ${navItems.map(([id, icon, label]) => `
                <button class="sb-item ${activeNav === id ? 'active' : ''}" data-nav="${id}">
                  <span>${icon}</span><span>${label}</span>
                </button>`).join('')}
            </nav>
          </aside>
          <div class="shell-main">
            <header class="util-bar">
              ${utilLeft}
              ${userChip}
            </header>
            <main class="canvas">${contentHtml}</main>
          </div>
        </div>`, opts.screenCls || 'screen-shell');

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
        <button class="icon-btn" data-act="back" aria-label="Geri">←</button>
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
      const featured = games[0] || { id: 'passaparola', name: 'Passaparola', icon: '🔤', desc: 'Harf çarkındaki tüm soruları süre bitmeden bil!', colors: ['#7361FF', '#4338CA'] };

      const contentHtml = `
        <section class="hero-promo" style="--c1:${featured.colors[0]};--c2:${featured.colors[1]}">
          <div class="hero-copy">
            <span class="hero-badge">⚡ Öne Çıkan Oyun</span>
            <h2>${U.esc(featured.name)}</h2>
            <p>${U.esc(featured.desc)}</p>
            <div class="hero-actions">
              <button class="btn primary" data-game="${featured.id}">▶ Hemen Oyna</button>
              <button class="btn tertiary" data-nav="scores">Sıralamayı Gör →</button>
            </div>
          </div>
          <div class="hero-art">${featured.icon}</div>
        </section>

        <div class="cat-chips">
          ${CAT_CHIPS.map(([id, label], idx) => `<button class="chip ${idx === 0 ? 'active' : ''}" data-gcat="${id}">${label}</button>`).join('')}
        </div>

        <div class="section-head">
          <h3>Tüm Oyunlar (${games.length})</h3>
        </div>

        <div class="game-grid">
          ${games.map((g, i) => `
            <button class="game-card" data-game="${g.id}" data-cat="${GAME_CATS[g.id] || 'trivia'}" data-title="${U.esc(U.fold(g.name + ' ' + g.desc))}" style="--c1:${g.colors[0]};--c2:${g.colors[1]}">
              <div class="gc-thumb">
                <span class="gc-icon">${g.icon}</span>
                ${bests[i] ? `<span class="gc-best">🏆 ${U.formatNumber(bests[i])}</span>` : ''}
              </div>
              <div class="gc-meta">
                <span class="gc-name">${U.esc(g.name)}</span>
                <span class="gc-desc">${U.esc(g.desc)}</span>
              </div>
            </button>`).join('')}
        </div>
        <p class="empty" id="gempty" style="display:none">Aradığın kriterde oyun bulunamadı.</p>
      `;

      const el = this.renderShell('home', contentHtml, { search: true, screenCls: 'screen-home screen-shell' });

      let activeCat = 'all';
      const searchInput = el.querySelector('#gsearch');
      const cards = [...el.querySelectorAll('.game-card')];
      const emptyEl = el.querySelector('#gempty');

      function applyFilter() {
        const q = U.fold(searchInput.value || '');
        let shown = 0;
        cards.forEach((c) => {
          const okCat = activeCat === 'all' || c.dataset.cat === activeCat;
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
        <h3 class="section-title">🏅 Başarımlar (${unlockedCount}/${Achievements.LIST.length})</h3>
        <div class="ach-grid">
          ${Achievements.LIST.map((a) => {
            const done = !!unlocked[a.id];
            return `<div class="ach-card ${done ? 'unlocked' : 'locked'}">
              <div class="ach-icon">${done ? a.icon : '🔒'}</div>
              <div class="ach-body">
                <b>${U.esc(a.name)}</b>
                <small>${U.esc(a.desc)}</small>
                <span class="ach-xp">${done ? '✔ Açıldı' : `+${a.xp} XP`}</span>
              </div>
            </div>`;
          }).join('')}
        </div>`;

      if (loggedIn) {
        const pickAvatar = Profile.getAvatar();
        const el = this.renderShell('profile', `
          <div class="profile-hero">
            <div class="ph-avatar">${pickAvatar}</div>
            <div class="ph-meta">
              <h2>${U.esc(Profile.getName())}</h2>
              <div class="lvl-row"><span class="lvl-pill">Seviye ${lvl.level}</span><span class="muted small">${lvl.current} / ${lvl.needed} XP</span></div>
              <div class="xp-bar"><div style="width:${lvl.pct}%"></div></div>
            </div>
          </div>

          <div class="stats">
            <div class="stat"><b>${s.played || 0}</b><span>Oyun</span></div>
            <div class="stat"><b>${s.wins || 0}</b><span>Galibiyet</span></div>
            <div class="stat"><b>${U.formatNumber(s.totalScore || 0)}</b><span>Toplam Puan</span></div>
            <div class="stat"><b>${(s.gamesPlayed || []).length}/${games.length}</b><span>Farklı Oyun</span></div>
          </div>

          <div class="avatar-box">
            <div class="small muted" style="margin-bottom:8px">Avatarını değiştir</div>
            <div class="avatar-list">
              ${Achievements.AVATARS.map((av) => `<button class="av-btn ${av === pickAvatar ? 'active' : ''}" data-av="${av}">${av}</button>`).join('')}
            </div>
          </div>

          ${achHtml}

          <button class="btn danger block" id="logout" style="margin-top:18px">🚪 Çıkış Yap</button>
        `, { title: 'Profil & Başarımlar' });

        el.querySelectorAll('[data-av]').forEach((b) => b.addEventListener('click', async () => {
          Sound.click();
          await AuthService.updateAvatar(b.dataset.av);
          this.toast('Avatar güncellendi');
          this.profile();
        }));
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
          <b>👤 Misafir Modundasın</b>
          <p class="small muted">Misafir olarak tüm oyunları oynayabilirsin, ancak skorların genel sıralamada yer almaz. Üye olarak sıralamaya gir ve rozetlerini kalıcı olarak sakla!</p>
        </div>

        <div class="tabs" style="margin-top:4px">
          <button class="tab ${authTab === 'login' ? 'active' : ''}" data-atab="login">🔑 Giriş Yap</button>
          <button class="tab ${authTab === 'register' ? 'active' : ''}" data-atab="register">✨ Kayıt Ol</button>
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
          this.toast(authTab === 'login' ? `Hoş geldin, ${Profile.getName()}!` : 'Üyelik oluşturuldu! 🏅 Arena Üyesi açıldı!');
          this.profile();
        } catch (err) {
          Sound.wrong();
          errEl.textContent = err.message;
        }
      });
    },

    async scores(selected) {
      this.cleanup();
      const gid = selected || (games[0] && games[0].id);
      const list = await ScoreService.top(gid, 20);
      const me = AuthService.user();

      const el = this.renderShell('scores', `
        ${!me ? `<div class="guest-notice compact">
          <span>🔒 Misafirler sıralamada yer almaz.</span>
          <button class="btn primary small" data-act="go-auth">Giriş Yap</button>
        </div>` : ''}
        <div class="tabs">
          ${games.map((g) => `<button class="tab ${g.id === gid ? 'active' : ''}" data-tab="${g.id}">${g.icon} ${U.esc(g.name)}</button>`).join('')}
        </div>
        ${list.length ? `<ol class="leaderboard">
          ${list.map((r, i) => {
            const lvl = Profile.getLevelInfo(r.xp || 0).level;
            const isMe = me && r.userId === me.id;
            return `<li class="${isMe ? 'is-me' : ''}">
              <span class="lb-rank">${['🥇', '🥈', '🥉'][i] || i + 1}</span>
              <span class="lb-av">${r.avatar || '🧠'}</span>
              <span class="lb-name">${U.esc(r.name)} <span class="lvl-pill">Sv.${lvl}</span><small>${U.esc(r.detail)} · ${new Date(r.date).toLocaleDateString('tr-TR')}</small></span>
              <span class="lb-score">${U.formatNumber(r.score)}</span>
            </li>`;
          }).join('')}
        </ol>` : `<p class="empty">Bu oyunda henüz üye skoru yok. İlk rekoru sen kır! 🚀</p>`}
      `, { title: 'Üye Sıralaması' });

      el.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { Sound.click(); this.scores(b.dataset.tab); }));
      const ga = el.querySelector('[data-act="go-auth"]');
      if (ga) ga.addEventListener('click', () => { Sound.click(); this.profile('login'); });
    },

    settings() {
      this.cleanup();
      const s = Settings.get();
      const el = this.renderShell('settings', `
        <div class="guest-notice compact" style="margin-bottom:12px">
          <span>${Profile.getAvatar()} <b>${U.esc(Profile.getName())}</b> (${AuthService.isLoggedIn() ? 'Üye' : 'Misafir'})</span>
          <button class="btn ghost small" id="go-prof">Profil</button>
        </div>
        <label class="switch-row"><span>🔊 Ses efektleri</span><input type="checkbox" id="snd" ${s.sound ? 'checked' : ''}></label>
        <label class="switch-row"><span>📳 Titreşim</span><input type="checkbox" id="vib" ${s.vibration ? 'checked' : ''}></label>
        <button class="btn primary block" id="save">Kaydet</button>
        <button class="btn ghost block" id="clearcache">🔄 Önbelleği Temizle ve Yenile</button>
        <p class="muted small center" style="margin-top:20px">Bilgi Arenası v1.5 · Crazy Games Dark</p>
      `, { title: 'Ayarlar' });

      el.querySelector('#go-prof').addEventListener('click', () => { Sound.click(); this.profile(); });
      el.querySelector('#save').addEventListener('click', () => {
        Settings.set({ sound: el.querySelector('#snd').checked, vibration: el.querySelector('#vib').checked });
        Sound.click();
        this.toast('Kaydedildi ✔');
        this.home();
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
    },

    async result({ gameId, score, title, emoji, stats = [], detail = '', win = true, extraHtml = '' }) {
      this.cleanup();
      const g = games.find((x) => x.id === gameId);
      const prevBest = await ScoreService.best(gameId);
      const achRes = await Achievements.recordGame({ gameId, score, win, detail });
      const sub = await ScoreService.submit(gameId, { score, detail });
      const isRecord = score > 0 && score > prevBest;
      win ? Sound.win() : Sound.lose();
      U.vibrate(win ? [60, 40, 60] : 200);

      let rankBadge = '';
      if (sub.guest) {
        rankBadge = `<div class="badge guest-badge">🔒 Misafir modu · Sıralamaya girmedi</div>`;
      } else if (isRecord) {
        rankBadge = `<div class="badge gold">🏆 Yeni kişisel rekor!${sub.rank ? ` (Sıralama: ${sub.rank}.)` : ''}</div>`;
      } else if (sub.rank) {
        rankBadge = `<div class="badge">🏆 Genel Sıralama: ${sub.rank}.</div>`;
      }

      const achUnlockHtml = achRes.newlyUnlocked.length
        ? `<div class="unlocked-banner">${achRes.newlyUnlocked.map((a) =>
            `<div class="ub-item"><span>${a.icon}</span><div><b>Yeni Başarım: ${U.esc(a.name)}</b><small>+${a.xp} XP</small></div></div>`).join('')}</div>`
        : '';

      const el = this.render(`
        <div class="result">
          <div class="result-emoji">${emoji || (win ? '🎉' : '😅')}</div>
          <h2>${U.esc(title || 'Oyun bitti')}</h2>
          <div class="result-score">${U.formatNumber(score)}<small>puan</small></div>
          <div class="result-badges">
            ${rankBadge}
            <div class="badge xp-badge">+${achRes.xpEarned} XP${achRes.levelUp ? ` · ⬆️ Seviye ${achRes.level}!` : ''}</div>
          </div>
          ${achUnlockHtml}
          <div class="stats">${stats.map(([k, v]) => `<div class="stat"><b>${U.esc(v)}</b><span>${U.esc(k)}</span></div>`).join('')}</div>
          ${extraHtml}
          <div class="result-actions">
            ${sub.guest ? '<button class="btn primary block" data-act="auth">🔑 Sıralamaya girmek için Giriş Yap / Kayıt Ol</button>' : ''}
            <button class="btn ${sub.guest ? 'ghost' : 'primary'} block" data-act="again">🔁 Tekrar oyna</button>
            <button class="btn secondary block" data-act="scores">🏆 Sıralama</button>
            <button class="btn ghost block" data-act="home">🏠 Ana menü</button>
          </div>
        </div>`, 'screen-result');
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
      const el = this.render(`
        ${this.header(game.name)}
        <div class="content intro" style="--c1:${game.colors[0]};--c2:${game.colors[1]}">
          <div class="intro-icon">${game.icon}</div>
          <div class="rules">${rulesHtml}</div>
          ${extraHtml}
          <button class="btn primary block big" data-act="start">Başla</button>
        </div>`);
      this.bindBack(el);
      el.querySelector('[data-act="start"]').addEventListener('click', () => { Sound.click(); onStart(el); });
      return el;
    },
  };

  window.App = App;
})();
