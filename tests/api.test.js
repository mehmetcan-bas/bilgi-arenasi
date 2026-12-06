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

    console.log('✔ Tüm üyelik, profil ve sıralama API testleri geçti.');
  } finally {
    if (hadDb) fs.writeFileSync(dbFile, backup, 'utf8');
    else if (fs.existsSync(dbFile)) fs.unlinkSync(dbFile);
  }
})().catch((e) => { console.error('✖ API testi başarısız:', e); process.exit(1); });
