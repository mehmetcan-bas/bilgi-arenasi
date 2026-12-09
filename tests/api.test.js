/* Üyelik ve Sıralama API birim testi (soket açmadan doğrudan handleApi ile) */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { EventEmitter } = require('events');

const dbFile = path.join(__dirname, '..', 'data', 'db.json');
const hadDb = fs.existsSync(dbFile);
const backup = hadDb ? fs.readFileSync(dbFile, 'utf8') : null;
if (hadDb) fs.unlinkSync(dbFile);

const { handleApi } = require('../server.js');

async function call(method, urlPath, body, token) {
  const req = new EventEmitter();
  req.method = method;
  req.url = urlPath;
  req.headers = { host: 'localhost' };
  if (token) req.headers.authorization = 'Bearer ' + token;

  let status = 200, raw = '';
  const res = {
    writeHead(s) { status = s; },
    end(d) { raw = d || ''; },
  };
  const p = handleApi(req, res, new URL(urlPath, 'http://localhost'));
  process.nextTick(() => {
    if (body !== undefined) req.emit('data', JSON.stringify(body));
    req.emit('end');
  });
  await p;
  return { status, body: raw ? JSON.parse(raw) : {} };
}

(async () => {
  try {
    // 1. Misafir skor gönderemez
    const guestSub = await call('POST', '/api/scores', { gameId: 'quiz', score: 900, detail: '9/10' });
    assert.strictEqual(guestSub.status, 401, 'Misafir skor gönderebilmemeli');

    // 2. Kayıt ol
    const reg = await call('POST', '/api/auth/register', { username: 'TestUye', password: 'secret', avatar: '🦊' });
    assert.strictEqual(reg.status, 201);
    assert.ok(reg.body.token);
    assert.ok(reg.body.user.achievements.member_club);

    // 3. Aynı kullanıcı adı tekrar alınamaz
    const dup = await call('POST', '/api/auth/register', { username: 'testuye', password: 'secret' });
    assert.strictEqual(dup.status, 409);

    // 4. Yanlış şifre reddedilir, doğru şifre girer
    const badLogin = await call('POST', '/api/auth/login', { username: 'TestUye', password: 'wrong' });
    assert.strictEqual(badLogin.status, 401);
    const okLogin = await call('POST', '/api/auth/login', { username: 'TestUye', password: 'secret' });
    assert.strictEqual(okLogin.status, 200);
    const token = okLogin.body.token;

    // 5. Üye skor gönderir ve sıralamada görünür
    const sub = await call('POST', '/api/scores', { gameId: 'quiz', score: 850, detail: '9/10' }, token);
    assert.strictEqual(sub.status, 201);
    assert.strictEqual(sub.body.rank, 1);

    const list = await call('GET', '/api/scores?gameId=quiz&limit=10');
    assert.strictEqual(list.status, 200);
    assert.strictEqual(list.body.scores.length, 1);
    assert.strictEqual(list.body.scores[0].name, 'TestUye');
    assert.strictEqual(list.body.scores[0].avatar, '🦊');

    // 6. Profil & başarım senkronizasyonu
    const sync = await call('POST', '/api/profile/sync', { xp: 240, stats: { played: 3, wins: 3 }, achievements: { first_game: '2026-12-06T00:00:00Z' } }, token);
    assert.strictEqual(sync.status, 200);
    assert.strictEqual(sync.body.user.xp, 240);
    assert.ok(sync.body.user.achievements.first_game);

    // 7. İki kişilik online oda oluşturma, katılma, durum ve aksiyon
    const rCreate = await call('POST', '/api/rooms', { gameId: 'trivia_duel', name: 'Ahmet', config: {} });
    assert.strictEqual(rCreate.status, 201);
    assert.ok(rCreate.body.code && rCreate.body.code.length === 5);
    assert.strictEqual(rCreate.body.seat, 0);

    const rJoin = await call('POST', `/api/rooms/${rCreate.body.code}/join`, { name: 'Mehmet' });
    assert.strictEqual(rJoin.status, 200);
    assert.strictEqual(rJoin.body.seat, 1);
    assert.strictEqual(rJoin.body.players.length, 2);

    const rFull = await call('POST', `/api/rooms/${rCreate.body.code}/join`, { name: 'Üçüncü' });
    assert.strictEqual(rFull.status, 409);

    const rState = await call('POST', `/api/rooms/${rCreate.body.code}/state`, { playerId: rCreate.body.playerId, state: { round: 1 } });
    assert.strictEqual(rState.status, 200);
    assert.strictEqual(rState.body.ok, true);

    const rAction = await call('POST', `/api/rooms/${rCreate.body.code}/action`, { playerId: rJoin.body.playerId, action: { type: 'pick', ans: 2 } });
    assert.strictEqual(rAction.status, 200);
    assert.strictEqual(rAction.body.ok, true);

    const rMissing = await call('POST', '/api/rooms/ZZZZZ/join', { name: 'Kimse' });
    assert.strictEqual(rMissing.status, 404);

    // 8. Satranç & Tavla maç kaydı ve kazanma oranı sıralaması
    const b1 = await call('POST', '/api/board/result', { gameId: 'chess', mode: 'ai', outcome: 'win' }, token);
    assert.strictEqual(b1.status, 200);
    assert.strictEqual(b1.body.boardStats.chess.played, 1);
    assert.strictEqual(b1.body.boardStats.chess.wins, 1);

    const b2 = await call('POST', '/api/board/result', { gameId: 'chess', mode: 'online', outcome: 'loss' }, token);
    assert.strictEqual(b2.status, 200);
    assert.strictEqual(b2.body.boardStats.chess.played, 2);
    assert.strictEqual(b2.body.boardStats.chess.wins, 1);

    const bLocal = await call('POST', '/api/board/result', { gameId: 'chess', mode: 'local', outcome: 'win' }, token);
    assert.strictEqual(bLocal.status, 400);

    const bLead = await call('GET', '/api/board/leaderboard?gameId=chess&limit=10');
    assert.strictEqual(bLead.status, 200);
    assert.strictEqual(bLead.body.leaderboard.length, 1);
    assert.strictEqual(bLead.body.leaderboard[0].played, 2);
    assert.strictEqual(bLead.body.leaderboard[0].winRate, 50);

    // 9. Çok oyunculu (8 kişiye kadar) oda & rastgele eşleşme + hazır başlatma API'si
    const dgPriv = await call('POST', '/api/rooms', { gameId: 'drawguess', name: 'Kurucu', maxPlayers: 5, config: { rounds: 2 } });
    assert.strictEqual(dgPriv.status, 201);
    assert.strictEqual(dgPriv.body.maxPlayers, 5);
    const dgJ2 = await call('POST', `/api/rooms/${dgPriv.body.code}/join`, { name: 'Ali' });
    const dgJ3 = await call('POST', `/api/rooms/${dgPriv.body.code}/join`, { name: 'Ayşe' });
    assert.strictEqual(dgJ2.status, 200);
    assert.strictEqual(dgJ2.body.seat, 1);
    assert.strictEqual(dgJ3.status, 200);
    assert.strictEqual(dgJ3.body.seat, 2);
    const dgStart = await call('POST', `/api/rooms/${dgPriv.body.code}/start`, { playerId: dgPriv.body.playerId });
    assert.strictEqual(dgStart.status, 200);
    assert.strictEqual(dgStart.body.started, true);
    const dgLate = await call('POST', `/api/rooms/${dgPriv.body.code}/join`, { name: 'GeçKalan' });
    assert.strictEqual(dgLate.status, 409);

    const m1 = await call('POST', '/api/rooms/match', { gameId: 'drawguess', name: 'Rastgele1', maxPlayers: 8 });
    assert.strictEqual(m1.status, 201);
    assert.strictEqual(m1.body.created, true);
    const openList = await call('GET', '/api/rooms/open?gameId=drawguess');
    assert.strictEqual(openList.status, 200);
    assert.ok(openList.body.rooms.some((r) => r.code === m1.body.code && r.count === 1));
    const m2 = await call('POST', '/api/rooms/match', { gameId: 'drawguess', name: 'Rastgele2' });
    assert.strictEqual(m2.status, 200);
    assert.strictEqual(m2.body.code, m1.body.code);
    assert.strictEqual(m2.body.created, false);
    const rd1 = await call('POST', `/api/rooms/${m1.body.code}/ready`, { playerId: m1.body.playerId, ready: true });
    assert.strictEqual(rd1.status, 200);
    assert.strictEqual(rd1.body.started, false);
    const rd2 = await call('POST', `/api/rooms/${m1.body.code}/ready`, { playerId: m2.body.playerId, ready: true });
    assert.strictEqual(rd2.status, 200);
    assert.strictEqual(rd2.body.allReady, true);
    assert.strictEqual(rd2.body.started, true);

    console.log('✔ Tüm üyelik, profil, sıralama, masa oyunu, çok oyunculu oda ve eşleşme API testleri geçti.');
  } finally {
    if (hadDb) fs.writeFileSync(dbFile, backup, 'utf8');
    else if (fs.existsSync(dbFile)) fs.unlinkSync(dbFile);
  }
})().catch((e) => { console.error('✖ API testi başarısız:', e); process.exit(1); });
