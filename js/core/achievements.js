/*
 * Profil istatistikleri, XP / Seviye ve Başarım (Rozet) sistemi.
 * Üyeler için backend ile senkronize olur; misafirler için yerel önizleme tutar.
 */
(function () {
  const AVATARS = ['🧠', '🦊', '🦁', '🚀', '🎓', '👑', '⚡', '🦉', '🐉', '🎯', '🌟', '🤖'];

  const LIST = [
    { id: 'member_club', icon: '🛡️', name: 'Arena Üyesi', desc: 'Üyelik oluştur ve sıralamaya katıl', xp: 50, check: () => AuthService.isLoggedIn() },
    { id: 'first_game', icon: '🎯', name: 'İlk Adım', desc: 'İlk oyununu tamamla', xp: 40, check: (c) => c.stats.played >= 1 },
    { id: 'games_10', icon: '🎮', name: 'Müdavim', desc: 'Toplam 10 oyun tamamla', xp: 100, check: (c) => c.stats.played >= 10 },
    { id: 'games_25', icon: '🔥', name: 'Bilgi Tutkunu', desc: 'Toplam 25 oyun tamamla', xp: 200, check: (c) => c.stats.played >= 25 },
    { id: 'explorer', icon: '🧭', name: 'Kaşif', desc: '5 farklı oyunu oyna', xp: 100, check: (c) => (c.stats.gamesPlayed || []).length >= 5 },
    { id: 'all_games', icon: '🌟', name: 'Arena Hakimi', desc: '14 oyunun tamamını oyna', xp: 250, check: (c) => (c.stats.gamesPlayed || []).length >= 14 },
    { id: 'win_streak_3', icon: '⚡', name: 'Üçte Üç', desc: 'Art arda 3 oyun kazan', xp: 120, check: (c) => (c.stats.bestWinStreak || 0) >= 3 },
    { id: 'score_1000', icon: '💎', name: 'Binlik Baraj', desc: 'Tek oyunda 1.000+ puan al', xp: 80, check: (c) => c.last.score >= 1000 },
    { id: 'score_5000', icon: '👑', name: 'Skor Makinesi', desc: 'Toplamda 5.000+ puana ulaş', xp: 150, check: (c) => c.stats.totalScore >= 5000 },
    { id: 'pp_master', icon: '🔤', name: 'Çark Ustası', desc: 'Passaparola’da 2.000+ puan yap', xp: 150, check: (c) => c.last.gameId === 'passaparola' && c.last.score >= 2000 },
    { id: 'quiz_ace', icon: '❓', name: 'Bilgi Küpü', desc: 'Bilgi Yarışması’nda 800+ puan yap', xp: 120, check: (c) => c.last.gameId === 'quiz' && c.last.score >= 800 },
    { id: 'millionaire_safe', icon: '🛟', name: 'Baraj Geçildi', desc: 'Milyoner’de 30.000+ puana ulaş', xp: 150, check: (c) => c.last.gameId === 'millionaire' && c.last.score >= 30000 },
    { id: 'millionaire_win', icon: '💰', name: 'Milyoner!', desc: '1.000.000 büyük ödülü kazan', xp: 400, check: (c) => c.last.gameId === 'millionaire' && c.last.score >= 1000000 },
    { id: 'wordle_fast', icon: '🟩', name: 'Kelime Dedektifi', desc: 'Wordle’ı 3 veya daha az denemede bil', xp: 120, check: (c) => c.last.gameId === 'wordle' && c.last.win && c.last.score >= 700 },
    { id: 'math_wiz', icon: '🔢', name: 'Hesap Makinesi', desc: 'Hızlı Matematik’te 300+ puan yap', xp: 120, check: (c) => c.last.gameId === 'math' && c.last.score >= 300 },
    { id: 'mathdoku_pro', icon: '🔢', name: 'Mantık Ustası', desc: 'Mathdoku’da 5×5 veya 6×6 bulmacayı çöz', xp: 150, check: (c) => c.last.gameId === 'mathdoku' && c.last.win && c.last.score >= 600 },
    { id: 'flags_pro', icon: '🚩', name: 'Dünya Gezgini', desc: 'Bayrak & Başkent’te 800+ puan yap', xp: 120, check: (c) => c.last.gameId === 'flags' && c.last.score >= 800 },
    { id: 'chess_win', icon: '♟️', name: 'Şah Mat', desc: 'Yapay Zekâ veya Online Satranç maçı kazan', xp: 150, check: (c) => c.last.gameId === 'chess' && c.last.win },
    { id: 'backgammon_win', icon: '🎲', name: 'Tavla Ustası', desc: 'Yapay Zekâ veya Online Tavla maçı kazan', xp: 150, check: (c) => c.last.gameId === 'backgammon' && c.last.win },
    { id: 'board_master', icon: '🏆', name: 'Strateji Dehası', desc: 'Satranç ve Tavlada toplam 5 galibiyet al', xp: 250, check: (c) => (c.stats.boardWins || 0) >= 5 },
  ];

  function emptyProgress() {
    return {
      xp: 0,
      stats: { played: 0, wins: 0, totalScore: 0, winStreak: 0, bestWinStreak: 0, gamesPlayed: [], bestByGame: {} },
      achievements: {},
    };
  }

  function getProgress() {
    const user = AuthService.user();
    const base = user
      ? { xp: user.xp || 0, stats: Object.assign(emptyProgress().stats, user.stats || {}), achievements: Object.assign({}, user.achievements || {}) }
      : Object.assign(emptyProgress(), Store.get('guestProgress', {}));
    base.stats.gamesPlayed = Array.isArray(base.stats.gamesPlayed) ? base.stats.gamesPlayed : [];
    base.stats.bestByGame = base.stats.bestByGame || {};
    return base;
  }

  async function recordGame({ gameId, score, win }) {
    const prog = getProgress();
    const prevLevel = Profile.getLevelInfo(prog.xp).level;
    const s = prog.stats;

    s.played = (s.played || 0) + 1;
    if (win) {
      s.wins = (s.wins || 0) + 1;
      s.winStreak = (s.winStreak || 0) + 1;
      s.bestWinStreak = Math.max(s.bestWinStreak || 0, s.winStreak);
    } else {
      s.winStreak = 0;
    }
    const pts = Math.max(0, Math.round(score) || 0);
    s.totalScore = (s.totalScore || 0) + pts;
    if (!s.gamesPlayed.includes(gameId)) s.gamesPlayed.push(gameId);
    s.bestByGame[gameId] = Math.max(s.bestByGame[gameId] || 0, pts);
    if ((gameId === 'chess' || gameId === 'backgammon') && win) {
      s.boardWins = (s.boardWins || 0) + 1;
    }

    let xpEarned = (win ? 35 : 15) + Math.min(60, Math.floor(pts / 40));
    const newlyUnlocked = [];
    const now = new Date().toISOString();
    const ctx = { stats: s, last: { gameId, score: pts, win } };

    for (const ach of LIST) {
      if (!prog.achievements[ach.id] && ach.check(ctx)) {
        prog.achievements[ach.id] = now;
        xpEarned += ach.xp;
        newlyUnlocked.push(ach);
      }
    }

    let dailyCompleted = [];
    if (window.Daily && Daily.recordGame) {
      const dailyRes = Daily.recordGame({ gameId, score: pts, win });
      xpEarned += dailyRes.bonusXp || 0;
      dailyCompleted = dailyRes.completed || [];
    }

    prog.xp += xpEarned;
    const newLevel = Profile.getLevelInfo(prog.xp).level;

    if (AuthService.isLoggedIn()) {
      await AuthService.syncProgress(prog.xp, s, prog.achievements);
    } else {
      Store.set('guestProgress', prog);
    }

    return { newlyUnlocked, dailyCompleted, xpEarned, levelUp: newLevel > prevLevel, level: newLevel };
  }

  async function addBonusXp(amount) {
    const pts = Math.max(0, Math.round(amount) || 0);
    if (!pts) return null;
    const prog = getProgress();
    prog.xp = (prog.xp || 0) + pts;
    if (AuthService.isLoggedIn()) {
      await AuthService.syncProgress(prog.xp, prog.stats, prog.achievements);
    } else {
      Store.set('guestProgress', prog);
    }
    return prog.xp;
  }

  window.Achievements = { AVATARS, LIST, getProgress, recordGame, addBonusXp };
})();
