/*
 * Günlük Giriş Serisi ve Günlük Görevler sistemi.
 * Her gün otomatik yenilenen 3 görev ve art arda giriş XP ödülü sağlar.
 */
(function () {
  const WORD_GAMES = new Set(['passaparola', 'wordgame', 'hangman', 'wordle', 'taboo', 'wordchain']);

  function localDateKey(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function todayKey() { return localDateKey(new Date()); }

  function yesterdayKey() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return localDateKey(d);
  }

  function dayNumber(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  }

  function emptyState(today) {
    return {
      streak: 1,
      lastVisit: today,
      lastClaim: '',
      day: today,
      played: 0,
      wins: 0,
      score: 0,
      games: [],
      wordGames: 0,
      claimedQuests: {},
    };
  }

  function load() {
    const today = todayKey();
    const prev = yesterdayKey();
    const raw = Store.get('dailyState', null);
    if (!raw || typeof raw !== 'object') {
      const fresh = emptyState(today);
      Store.set('dailyState', fresh);
      return fresh;
    }
    const st = Object.assign(emptyState(today), raw);
    if (st.day !== today) {
      const keepStreak = st.lastVisit === prev ? (st.streak || 0) + 1 : 1;
      const next = {
        streak: keepStreak,
        lastVisit: today,
        lastClaim: st.lastClaim || '',
        day: today,
        played: 0,
        wins: 0,
        score: 0,
        games: [],
        wordGames: 0,
        claimedQuests: {},
      };
      Store.set('dailyState', next);
      return next;
    }
    return st;
  }

  function getQuests(st) {
    const thirdPool = [
      { id: 'q_score500', title: '500 puan topla', cur: st.score, goal: 500, xp: 80 },
      { id: 'q_diff2', title: '2 farklı oyun oyna', cur: (st.games || []).length, goal: 2, xp: 75 },
      { id: 'q_word1', title: '1 kelime oyunu oyna', cur: st.wordGames, goal: 1, xp: 70 },
    ];
    const third = thirdPool[dayNumber(st.day) % thirdPool.length];
    return [
      { id: 'q_play2', title: '2 oyun tamamla', cur: st.played, goal: 2, xp: 50 },
      { id: 'q_win1', title: '1 oyun kazan', cur: st.wins, goal: 1, xp: 60 },
      third,
    ].map((q) => ({
      ...q,
      cur: Math.min(q.cur, q.goal),
      done: q.cur >= q.goal || !!(st.claimedQuests && st.claimedQuests[q.id]),
    }));
  }

  function loginRewardXp(streak) {
    return 20 + Math.min(5, Math.max(1, streak)) * 10;
  }

  function getSummary() {
    const st = load();
    const today = todayKey();
    return {
      streak: st.streak || 1,
      canClaim: st.lastClaim !== today,
      loginXp: loginRewardXp(st.streak || 1),
      quests: getQuests(st),
    };
  }

  async function claimLogin() {
    const st = load();
    const today = todayKey();
    if (st.lastClaim === today) return { ok: false, xp: 0, streak: st.streak };
    const xp = loginRewardXp(st.streak || 1);
    st.lastClaim = today;
    Store.set('dailyState', st);
    if (window.Achievements && Achievements.addBonusXp) {
      await Achievements.addBonusXp(xp);
    }
    return { ok: true, xp, streak: st.streak };
  }

  function recordGame({ gameId, score, win }) {
    const st = load();
    st.played = (st.played || 0) + 1;
    if (win) st.wins = (st.wins || 0) + 1;
    st.score = (st.score || 0) + Math.max(0, Math.round(score) || 0);
    st.games = Array.isArray(st.games) ? st.games : [];
    if (gameId && !st.games.includes(gameId)) st.games.push(gameId);
    if (WORD_GAMES.has(gameId)) st.wordGames = (st.wordGames || 0) + 1;
    st.claimedQuests = st.claimedQuests || {};

    let bonusXp = 0;
    const completed = [];
    for (const q of getQuests(st)) {
      if (q.done && !st.claimedQuests[q.id]) {
        st.claimedQuests[q.id] = true;
        bonusXp += q.xp;
        completed.push(q);
      }
    }
    Store.set('dailyState', st);
    return { bonusXp, completed };
  }

  window.Daily = { getSummary, claimLogin, recordGame };
})();
