/*
 * Bilgi Arenası Sunucusu (sıfır harici bağımlılık)
 * - Statik dosyaları sunar (http://localhost:8080)
 * - Üyelik (/api/auth/register, /api/auth/login, /api/auth/me)
 * - Profil & Başarım senkronizasyonu (/api/profile, /api/profile/sync)
 * - Sadece üyelere açık sıralama (/api/scores)
 * Veriler data/db.json dosyasında saklanır.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 8080;
const ROOT = __dirname;
const DB_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(ROOT, 'data');
const DB_FILE = path.join(DB_DIR, 'db.json');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
};

function loadDB() {
  try {
    if (fs.existsSync(DB_FILE)) return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch (e) { console.error('DB okuma hatası:', e.message); }
  return { users: {}, sessions: {}, scores: {} };
}

let db = loadDB();
function saveDB() {
  if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
}

function hashPassword(password, salt) {
  salt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, orig] = String(stored || '').split(':');
  if (!salt || !orig) return false;
  const hash = crypto.scryptSync(String(password), salt, 64);
  const origBuf = Buffer.from(orig, 'hex');
  return hash.length === origBuf.length && crypto.timingSafeEqual(hash, origBuf);
}

const RANKS = [
  { id: 'bronze', name: 'Bronz', min: 0, color: '#CD7F32' },
  { id: 'silver', name: 'Gümüş', min: 300, color: '#94A3B8' },
  { id: 'gold', name: 'Altın', min: 800, color: '#F5B544' },
  { id: 'platinum', name: 'Platin', min: 1500, color: '#38BDF8' },
  { id: 'diamond', name: 'Elmas', min: 2500, color: '#A78BFA' },
  { id: 'legend', name: 'Efsane', min: 4000, color: '#C7FF4D' },
];
const VALID_FRAMES = new Set(['none', 'lime', 'gold', 'cyan', 'violet', 'fire']);
const VALID_ACCENTS = new Set(['lime', 'cyan', 'amber', 'rose', 'violet']);

function computeRank(u) {
  const s = u.stats || {};
  const bs = u.boardStats || {};
  const chessWins = (bs.chess && bs.chess.wins) || 0;
  const bgWins = (bs.backgammon && bs.backgammon.wins) || 0;
  const rankPoints = Math.max(0, Math.round((u.xp || 0) + (s.wins || 0) * 15 + (chessWins + bgWins) * 40));
  let cur = RANKS[0], next = RANKS[1];
  for (let i = 0; i < RANKS.length; i++) {
    if (rankPoints >= RANKS[i].min) {
      cur = RANKS[i];
      next = RANKS[i + 1] || null;
    }
  }
  const pct = next
    ? Math.min(100, Math.round(((rankPoints - cur.min) / (next.min - cur.min)) * 100))
    : 100;
  return {
    rankPoints,
    rank: { id: cur.id, name: cur.name, color: cur.color, min: cur.min, nextMin: next ? next.min : null, nextName: next ? next.name : null, pct },
  };
}

function clientPlatform(req) {
  const raw = String(req.headers['x-client-platform'] || '').trim().toLowerCase();
  return raw === 'android' ? 'android' : 'web';
}

function notePlatform(user, req) {
  const plat = clientPlatform(req);
  user.platform = plat;
  if (!Array.isArray(user.platforms)) user.platforms = [plat];
  else if (!user.platforms.includes(plat)) user.platforms.push(plat);
}

function publicUser(u) {
  const { rankPoints, rank } = computeRank(u);
  const plat = u.platform || 'web';
  const plats = Array.isArray(u.platforms) && u.platforms.length ? u.platforms : [plat];
  return {
    id: u.id,
    username: u.username,
    avatar: u.avatar || '🧠',
    frame: u.frame || 'none',
    title: u.title || 'Yeni Çaylak',
    bio: u.bio || '',
    accent: u.accent || 'lime',
    platform: plat,
    platforms: plats,
    xp: u.xp || 0,
    rankPoints,
    rank,
    stats: u.stats || { played: 0, wins: 0, totalScore: 0, winStreak: 0, bestWinStreak: 0, gamesPlayed: [] },
    boardStats: u.boardStats || {},
    achievements: u.achievements || {},
    createdAt: u.createdAt,
  };
}

function getAuthUser(req) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7).trim() : '';
  if (!token || !db.sessions[token]) return null;
  const uid = db.sessions[token];
  return db.users[uid] || null;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 1e5) { req.destroy(); reject(new Error('İstek çok büyük')); }
    });
    req.on('end', () => {
      try { resolve(data ? JSON.parse(data) : {}); } catch (e) { reject(new Error('Geçersiz JSON')); }
    });
  });
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Platform',
};

function json(res, status, obj) {
  res.writeHead(status, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, CORS_HEADERS));
  res.end(JSON.stringify(obj));
}

const rooms = new Map();
const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function makeRoomCode() {
  for (let t = 0; t < 20; t++) {
    let code = '';
    for (let i = 0; i < 5; i++) code += ROOM_CHARS[crypto.randomInt(ROOM_CHARS.length)];
    if (!rooms.has(code)) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 5);
}

function pubPlayers(room) {
  return room.players.map((pl) => ({ name: pl.name, seat: pl.seat, ready: !!pl.ready }));
}

function sendSse(client, eventName, data) {
  client.write(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`);
}

function broadcastRoom(room, eventName, data) {
  for (const client of room.clients) {
    try { sendSse(client, eventName, data); } catch (e) { room.clients.delete(client); }
  }
}

const roomSweep = setInterval(() => {
  const cutoff = Date.now() - 30 * 60 * 1000;
  for (const [code, room] of rooms.entries()) {
    if (room.updatedAt < cutoff) {
      for (const client of room.clients) { try { client.end(); } catch (e) {} }
      rooms.delete(code);
    }
  }
}, 5 * 60 * 1000);
if (roomSweep.unref) roomSweep.unref();

async function handleApi(req, res, urlObj) {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, CORS_HEADERS);
    return res.end();
  }
  const p = urlObj.pathname;

  if (p === '/api/health' && req.method === 'GET') {
    return json(res, 200, { ok: true });
  }

  if (p === '/api/auth/register' && req.method === 'POST') {
    const body = await readBody(req);
    const username = String(body.username || '').trim();
    const password = String(body.password || '');
    const avatar = String(body.avatar || '🧠').slice(0, 4);
    if (username.length < 3 || username.length > 20) return json(res, 400, { error: 'Kullanıcı adı 3–20 karakter olmalıdır.' });
    if (!/^[a-zA-Z0-9çğıöşüÇĞİÖŞÜ_ -]+$/.test(username)) return json(res, 400, { error: 'Kullanıcı adı sadece harf, rakam ve _ içerebilir.' });
    if (password.length < 4) return json(res, 400, { error: 'Şifre en az 4 karakter olmalıdır.' });

    const key = username.toLocaleLowerCase('tr-TR');
    if (Object.values(db.users).some((u) => u.usernameLower === key)) {
      return json(res, 409, { error: 'Bu kullanıcı adı zaten alınmış.' });
    }
    const id = 'u_' + crypto.randomBytes(8).toString('hex');
    const now = new Date().toISOString();
    const plat = clientPlatform(req);
    const user = {
      id,
      username,
      usernameLower: key,
      passwordHash: hashPassword(password),
      avatar,
      frame: 'none',
      title: 'Yeni Çaylak',
      bio: '',
      accent: 'lime',
      platform: plat,
      platforms: [plat],
      xp: 50,
      stats: { played: 0, wins: 0, totalScore: 0, winStreak: 0, bestWinStreak: 0, gamesPlayed: [] },
      achievements: { member_club: now },
      createdAt: now,
    };
    db.users[id] = user;
    const token = crypto.randomBytes(24).toString('hex');
    db.sessions[token] = id;
    saveDB();
    return json(res, 201, { token, user: publicUser(user) });
  }

  if (p === '/api/auth/login' && req.method === 'POST') {
    const body = await readBody(req);
    const key = String(body.username || '').trim().toLocaleLowerCase('tr-TR');
    const password = String(body.password || '');
    const user = Object.values(db.users).find((u) => u.usernameLower === key);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return json(res, 401, { error: 'Kullanıcı adı veya şifre hatalı.' });
    }
    const token = crypto.randomBytes(24).toString('hex');
    db.sessions[token] = user.id;
    notePlatform(user, req);
    saveDB();
    return json(res, 200, { token, user: publicUser(user) });
  }

  if (p === '/api/auth/logout' && req.method === 'POST') {
    const h = req.headers.authorization || '';
    const token = h.startsWith('Bearer ') ? h.slice(7).trim() : '';
    if (token && db.sessions[token]) { delete db.sessions[token]; saveDB(); }
    return json(res, 200, { ok: true });
  }

  if (p === '/api/auth/me' && req.method === 'GET') {
    const user = getAuthUser(req);
    if (!user) return json(res, 401, { error: 'Oturum bulunamadı.' });
    notePlatform(user, req);
    saveDB();
    return json(res, 200, { user: publicUser(user) });
  }

  if (p === '/api/profile' && req.method === 'PATCH') {
    const user = getAuthUser(req);
    if (!user) return json(res, 401, { error: 'Giriş yapmalısınız.' });
    const body = await readBody(req);
    if (body.avatar) user.avatar = String(body.avatar).slice(0, 4);
    if (body.frame !== undefined) {
      const fr = String(body.frame || 'none').trim();
      user.frame = VALID_FRAMES.has(fr) ? fr : 'none';
    }
    if (body.title !== undefined) {
      user.title = String(body.title || '').trim().slice(0, 28) || 'Yeni Çaylak';
    }
    if (body.bio !== undefined) {
      user.bio = String(body.bio || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 120);
    }
    if (body.accent !== undefined) {
      const ac = String(body.accent || 'lime').trim();
      user.accent = VALID_ACCENTS.has(ac) ? ac : 'lime';
    }
    notePlatform(user, req);
    saveDB();
    return json(res, 200, { user: publicUser(user) });
  }

  if (p === '/api/profile/sync' && req.method === 'POST') {
    const user = getAuthUser(req);
    if (!user) return json(res, 401, { error: 'Giriş yapmalısınız.' });
    const body = await readBody(req);
    if (typeof body.xp === 'number' && body.xp >= user.xp) user.xp = Math.round(body.xp);
    if (body.stats && typeof body.stats === 'object') user.stats = body.stats;
    if (body.achievements && typeof body.achievements === 'object') {
      user.achievements = Object.assign({}, user.achievements, body.achievements);
    }
    notePlatform(user, req);
    saveDB();
    return json(res, 200, { user: publicUser(user) });
  }

  if (p === '/api/leaderboard/global' && req.method === 'GET') {
    const limit = Math.min(50, Math.max(1, parseInt(urlObj.searchParams.get('limit') || '30', 10)));
    const list = Object.values(db.users)
      .map((u) => {
        const pu = publicUser(u);
        return {
          userId: pu.id,
          name: pu.username,
          avatar: pu.avatar,
          frame: pu.frame,
          title: pu.title,
          accent: pu.accent,
          platform: pu.platform,
          platforms: pu.platforms,
          xp: pu.xp,
          rankPoints: pu.rankPoints,
          rank: pu.rank,
          played: (pu.stats && pu.stats.played) || 0,
          wins: (pu.stats && pu.stats.wins) || 0,
        };
      })
      .sort((a, b) => (b.rankPoints - a.rankPoints) || (b.xp - a.xp));
    return json(res, 200, { leaderboard: list.slice(0, limit) });
  }

  if (p === '/api/board/result' && req.method === 'POST') {
    const user = getAuthUser(req);
    if (!user) return json(res, 401, { error: 'Maç kaydetmek için üye girişi yapmalısınız.' });
    const body = await readBody(req);
    const gameId = String(body.gameId || '').trim();
    const mode = String(body.mode || '').trim();
    const outcome = String(body.outcome || '').trim();
    if (!['chess', 'backgammon'].includes(gameId)) {
      return json(res, 400, { error: 'Geçersiz masa oyunu.' });
    }
    if (!['ai', 'online'].includes(mode)) {
      return json(res, 400, { error: 'Sadece Yapay Zekâ ve Online maçlar kaydedilir.' });
    }
    if (!['win', 'draw', 'loss'].includes(outcome)) {
      return json(res, 400, { error: 'Geçersiz maç sonucu.' });
    }

    if (!user.boardStats || typeof user.boardStats !== 'object') user.boardStats = {};
    const cur = user.boardStats[gameId] || {
      played: 0, wins: 0, draws: 0, losses: 0,
      aiPlayed: 0, aiWins: 0, onlinePlayed: 0, onlineWins: 0,
    };
    cur.played += 1;
    if (outcome === 'win') cur.wins += 1;
    else if (outcome === 'draw') cur.draws += 1;
    else cur.losses += 1;
    if (mode === 'ai') {
      cur.aiPlayed = (cur.aiPlayed || 0) + 1;
      if (outcome === 'win') cur.aiWins = (cur.aiWins || 0) + 1;
    } else {
      cur.onlinePlayed = (cur.onlinePlayed || 0) + 1;
      if (outcome === 'win') cur.onlineWins = (cur.onlineWins || 0) + 1;
    }
    cur.lastMatchAt = new Date().toISOString();
    user.boardStats[gameId] = cur;
    notePlatform(user, req);
    saveDB();
    return json(res, 200, { boardStats: user.boardStats, user: publicUser(user) });
  }

  if (p === '/api/board/leaderboard' && req.method === 'GET') {
    const gameId = String(urlObj.searchParams.get('gameId') || '').trim();
    if (!['chess', 'backgammon'].includes(gameId)) {
      return json(res, 400, { error: 'Geçersiz masa oyunu.' });
    }
    const limit = Math.min(50, Math.max(1, parseInt(urlObj.searchParams.get('limit') || '20', 10)));
    const list = Object.values(db.users)
      .map((u) => {
        const s = u.boardStats && u.boardStats[gameId];
        if (!s || !s.played) return null;
        const wins = s.wins || 0;
        const winRate = Math.round((wins / s.played) * 1000) / 10;
        return {
          userId: u.id,
          name: u.username,
          avatar: u.avatar || '🧠',
          xp: u.xp || 0,
          played: s.played,
          wins,
          draws: s.draws || 0,
          losses: s.losses || 0,
          winRate,
          lastMatchAt: s.lastMatchAt || '',
        };
      })
      .filter(Boolean)
      .sort((a, b) => (b.winRate - a.winRate) || (b.wins - a.wins) || (b.played - a.played) || (b.xp - a.xp));
    return json(res, 200, { leaderboard: list.slice(0, limit) });
  }

  if (p === '/api/scores' && req.method === 'GET') {
    const gameId = urlObj.searchParams.get('gameId') || '';
    const limit = Math.min(50, Math.max(1, parseInt(urlObj.searchParams.get('limit') || '10', 10)));
    const list = (db.scores[gameId] || []).slice(0, limit).map((r) => {
      const u = db.users[r.userId];
      return {
        id: r.id,
        userId: r.userId,
        name: u ? u.username : r.name,
        avatar: u ? u.avatar : (r.avatar || '🧠'),
        xp: u ? u.xp : 0,
        score: r.score,
        detail: r.detail,
        date: r.date,
      };
    });
    return json(res, 200, { scores: list });
  }

  if (p === '/api/scores' && req.method === 'POST') {
    const user = getAuthUser(req);
    if (!user) return json(res, 401, { error: 'Sıralamaya girmek için üye girişi yapmalısınız.' });
    const body = await readBody(req);
    const gameId = String(body.gameId || '').trim();
    const score = Math.max(0, Math.round(Number(body.score) || 0));
    const detail = String(body.detail || '').slice(0, 60);
    if (!gameId) return json(res, 400, { error: 'gameId gerekli.' });

    const list = db.scores[gameId] || [];
    const rec = {
      id: Date.now() + '-' + crypto.randomBytes(3).toString('hex'),
      userId: user.id,
      name: user.username,
      avatar: user.avatar,
      score,
      detail,
      date: new Date().toISOString(),
    };
    list.push(rec);
    list.sort((a, b) => b.score - a.score);
    db.scores[gameId] = list.slice(0, 50);
    saveDB();
    const idx = db.scores[gameId].findIndex((r) => r.id === rec.id);
    return json(res, 201, { record: rec, rank: idx >= 0 ? idx + 1 : null });
  }

  if (p === '/api/rooms' && req.method === 'POST') {
    const body = await readBody(req);
    const code = makeRoomCode();
    const playerId = 'p_' + crypto.randomBytes(6).toString('hex');
    const name = String(body.name || 'Oyuncu 1').trim().slice(0, 20) || 'Oyuncu 1';
    const maxPlayers = Math.min(8, Math.max(2, parseInt(body.maxPlayers, 10) || 2));
    const isPublic = !!body.isPublic;
    const config = body.config && typeof body.config === 'object' ? body.config : {};
    const room = {
      code,
      gameId: String(body.gameId || '').slice(0, 40),
      config,
      maxPlayers,
      isPublic,
      started: false,
      players: [{ id: playerId, name, seat: 0, ready: false }],
      state: null,
      clients: new Set(),
      updatedAt: Date.now(),
    };
    rooms.set(code, room);
    return json(res, 201, {
      code,
      playerId,
      seat: 0,
      players: pubPlayers(room),
      maxPlayers,
      isPublic,
      config,
    });
  }

  if (p === '/api/rooms/open' && req.method === 'GET') {
    const gameId = String(urlObj.searchParams.get('gameId') || '').trim();
    const list = [];
    for (const room of rooms.values()) {
      if (!room.isPublic || room.started) continue;
      if (gameId && room.gameId !== gameId) continue;
      if (room.players.length >= room.maxPlayers) continue;
      list.push({
        code: room.code,
        gameId: room.gameId,
        host: room.players[0] ? room.players[0].name : 'Kurucu',
        count: room.players.length,
        maxPlayers: room.maxPlayers,
        config: room.config,
      });
    }
    return json(res, 200, { rooms: list });
  }

  if (p === '/api/rooms/match' && req.method === 'POST') {
    const body = await readBody(req);
    const gameId = String(body.gameId || '').slice(0, 40);
    if (!gameId) return json(res, 400, { error: 'gameId gerekli.' });
    const name = String(body.name || 'Oyuncu').trim().slice(0, 20) || 'Oyuncu';

    let target = null;
    for (const room of rooms.values()) {
      if (room.isPublic && !room.started && room.gameId === gameId && room.players.length < room.maxPlayers) {
        target = room;
        break;
      }
    }

    if (target) {
      const playerId = 'p_' + crypto.randomBytes(6).toString('hex');
      const seat = target.players.length;
      target.players.push({ id: playerId, name, seat, ready: false });
      target.updatedAt = Date.now();
      const players = pubPlayers(target);
      broadcastRoom(target, 'join', { players, maxPlayers: target.maxPlayers });
      return json(res, 200, {
        code: target.code,
        gameId: target.gameId,
        config: target.config,
        playerId,
        seat,
        players,
        maxPlayers: target.maxPlayers,
        isPublic: true,
        created: false,
      });
    }

    const code = makeRoomCode();
    const playerId = 'p_' + crypto.randomBytes(6).toString('hex');
    const maxPlayers = Math.min(8, Math.max(2, parseInt(body.maxPlayers, 10) || 8));
    const config = body.config && typeof body.config === 'object' ? body.config : {};
    const room = {
      code,
      gameId,
      config,
      maxPlayers,
      isPublic: true,
      started: false,
      players: [{ id: playerId, name, seat: 0, ready: false }],
      state: null,
      clients: new Set(),
      updatedAt: Date.now(),
    };
    rooms.set(code, room);
    return json(res, 201, {
      code,
      gameId,
      config,
      playerId,
      seat: 0,
      players: pubPlayers(room),
      maxPlayers,
      isPublic: true,
      created: true,
    });
  }

  const rm = p.match(/^\/api\/rooms\/([A-Z0-9]{4,8})\/(join|events|state|action|ready|start)$/i);
  if (rm) {
    const room = rooms.get(rm[1].toUpperCase());
    const sub = rm[2].toLowerCase();
    if (!room) return json(res, 404, { error: 'Oda bulunamadı.' });

    if (sub === 'join' && req.method === 'POST') {
      const body = await readBody(req);
      if (room.started) return json(res, 409, { error: 'Oyun zaten başladı.' });
      if (room.players.length >= room.maxPlayers) return json(res, 409, { error: 'Bu oda dolu.' });
      const playerId = 'p_' + crypto.randomBytes(6).toString('hex');
      const seat = room.players.length;
      const name = String(body.name || `Oyuncu ${seat + 1}`).trim().slice(0, 20) || `Oyuncu ${seat + 1}`;
      room.players.push({ id: playerId, name, seat, ready: false });
      room.updatedAt = Date.now();
      const players = pubPlayers(room);
      broadcastRoom(room, 'join', { players, maxPlayers: room.maxPlayers });
      return json(res, 200, {
        code: room.code,
        gameId: room.gameId,
        config: room.config,
        playerId,
        seat,
        players,
        maxPlayers: room.maxPlayers,
        isPublic: room.isPublic,
      });
    }

    if (sub === 'ready' && req.method === 'POST') {
      const body = await readBody(req);
      const pl = room.players.find((x) => x.id === body.playerId);
      if (!pl) return json(res, 403, { error: 'Yetkisiz oyuncu.' });
      pl.ready = typeof body.ready === 'boolean' ? body.ready : !pl.ready;
      room.updatedAt = Date.now();
      const players = pubPlayers(room);
      const allReady = room.players.length >= 2 && room.players.every((x) => x.ready);
      const shouldAutoStart = room.isPublic && allReady && !room.started;
      if (shouldAutoStart) room.started = true;
      broadcastRoom(room, 'ready', { players, allReady, started: room.started });
      if (shouldAutoStart) broadcastRoom(room, 'start', { players, config: room.config });
      return json(res, 200, { ok: true, players, allReady, started: room.started });
    }

    if (sub === 'start' && req.method === 'POST') {
      const body = await readBody(req);
      const pl = room.players.find((x) => x.id === body.playerId);
      if (!pl || pl.seat !== 0) return json(res, 403, { error: 'Oyunu sadece oda kurucusu başlatabilir.' });
      if (room.players.length < 2) return json(res, 400, { error: 'Başlamak için en az 2 oyuncu gerekir.' });
      room.started = true;
      room.updatedAt = Date.now();
      const players = pubPlayers(room);
      broadcastRoom(room, 'start', { players, config: room.config });
      return json(res, 200, { ok: true, players, started: true });
    }

    if (sub === 'events' && req.method === 'GET') {
      const pid = urlObj.searchParams.get('playerId') || '';
      if (!room.players.some((pl) => pl.id === pid)) return json(res, 403, { error: 'Odaya erişim yetkisi yok.' });
      res.writeHead(200, Object.assign({
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      }, CORS_HEADERS));
      room.clients.add(res);
      room.updatedAt = Date.now();
      try {
        sendSse(res, 'sync', {
          players: pubPlayers(room),
          state: room.state,
          maxPlayers: room.maxPlayers,
          isPublic: room.isPublic,
          started: room.started,
          config: room.config,
        });
      } catch (e) {}
      const ping = setInterval(() => {
        try { res.write(': ping\n\n'); } catch (e) { clearInterval(ping); room.clients.delete(res); }
      }, 20000);
      if (ping.unref) ping.unref();
      req.on('close', () => {
        clearInterval(ping);
        room.clients.delete(res);
      });
      return;
    }

    if (sub === 'state' && req.method === 'POST') {
      const body = await readBody(req);
      const pl = room.players.find((x) => x.id === body.playerId);
      if (!pl) return json(res, 403, { error: 'Yetkisiz oyuncu.' });
      room.state = body.state;
      room.updatedAt = Date.now();
      broadcastRoom(room, 'state', { state: room.state, seat: pl.seat });
      return json(res, 200, { ok: true });
    }

    if (sub === 'action' && req.method === 'POST') {
      const body = await readBody(req);
      const pl = room.players.find((x) => x.id === body.playerId);
      if (!pl) return json(res, 403, { error: 'Yetkisiz oyuncu.' });
      room.updatedAt = Date.now();
      broadcastRoom(room, 'action', { seat: pl.seat, action: body.action });
      return json(res, 200, { ok: true });
    }
  }

  return json(res, 404, { error: 'Endpoint bulunamadı.' });
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (urlObj.pathname.startsWith('/api/')) {
    try { await handleApi(req, res, urlObj); } catch (e) { json(res, 400, { error: e.message || 'Sunucu hatası' }); }
    return;
  }

  let p = decodeURIComponent(urlObj.pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT) || file.startsWith(DB_DIR)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Bulunamadı'); }
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0',
    });
    res.end(data);
  });
});

if (require.main === module) {
  server.listen(PORT, '0.0.0.0', () => console.log(`Bilgi Arenası çalışıyor: http://0.0.0.0:${PORT}`));
}

module.exports = { server, handleApi };
