/* Veri doğrulama + sözdizimi kontrolü: node tests/validate.js */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const ctx = { console };
ctx.window = ctx; // tarayıcıdaki gibi window === global
vm.createContext(ctx);

let errors = 0;
const fail = (m) => { errors++; console.error('✖ ' + m); };

// Tüm JS dosyalarının sözdizimini kontrol et
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []);
walk(path.join(root, 'js')).concat([path.join(root, 'sw.js')]).forEach((f) => {
  try { new vm.Script(fs.readFileSync(f, 'utf8'), { filename: f }); } catch (e) { fail(`${f}: ${e.message}`); }
});

// Veri dosyalarını yükle
['passaparola', 'pp_1', 'pp_2', 'pp_3', 'pp_4', 'pp_5', 'pp_6', 'pp_7', 'quiz', 'truefalse', 'words', 'millionaire', 'flags', 'maps', 'hangman', 'wordle', 'taboo', 'timeline', 'draw'].forEach((n) => {
  vm.runInContext(fs.readFileSync(path.join(root, 'js/data', n + '.js'), 'utf8'), ctx);
});
const D = ctx.window.GameData;
const lower = (s) => s.toLocaleLowerCase('tr-TR');

// manifest.json ve DOM id tutarlılığı kontrolü
try { JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8')); } catch (e) { fail('manifest.json: ' + e.message); }
['js/app.js', ...fs.readdirSync(path.join(root, 'js/games')).filter((f) => f.endsWith('.js')).map((f) => 'js/games/' + f)].forEach((rel) => {
  const s = fs.readFileSync(path.join(root, rel), 'utf8');
  const ids = new Set([...s.matchAll(/id=["']([^"']+)["']/g)].map((m) => m[1]));
  for (const m of s.matchAll(/\$\('#([^']+)'\)|querySelector\('#([^']+)'\)/g)) {
    const id = m[1] || m[2];
    if (!ids.has(id)) fail(`${rel}: #${id} seçicisi için eşleşen id bulunamadı`);
  }
});

// Passaparola: 28 harf × 200+ kelime bankası + yedek setler
const ALPHABET = 'ABCÇDEFGHIİJKLMNOÖPRSŞTUÜVYZ';
D.passaparola.forEach((set, si) => {
  const ls = set.map((x) => x.l).join('');
  if (ls !== ALPHABET) fail(`Passaparola set ${si + 1}: harf sırası hatalı (${ls})`);
  set.forEach((x) => {
    if (!x.a.length) fail(`Passaparola ${si + 1}/${x.l}: cevap yok`);
    if (x.t === 'b' && !lower(x.a[0]).startsWith(lower(x.l))) fail(`Passaparola ${si + 1}/${x.l}: "${x.a[0]}" harfle başlamıyor`);
    if (x.t === 'i' && !lower(x.a[0]).includes(lower(x.l))) fail(`Passaparola ${si + 1}/${x.l}: "${x.a[0]}" harfi içermiyor`);
  });
});

let ppBankCount = 0;
if (!D.ppBank) {
  fail('Passaparola ppBank bulunamadı');
} else {
  Array.from(ALPHABET).forEach((L) => {
    const arr = D.ppBank[L];
    const minCount = (L === 'I' || L === 'J') ? 85 : 200;
    const minDiff = (L === 'I' || L === 'J') ? 25 : 45;
    if (!Array.isArray(arr) || arr.length < minCount) {
      fail(`Passaparola ppBank['${L}']: en az ${minCount} kelime gerekli (${arr ? arr.length : 0})`);
      return;
    }
    const seenAns = new Set();
    const diffCounts = { 1: 0, 2: 0, 3: 0 };
    const lowL = lower(L);
    arr.forEach((item, idx) => {
      if (!Array.isArray(item) || item.length < 3) return fail(`ppBank['${L}']#${idx}: hatalı biçim`);
      const [rawAns, clue, diff] = item;
      const primary = lower(String(rawAns || '').split('|')[0].trim());
      if (!primary || !clue) return fail(`ppBank['${L}']#${idx}: boş cevap/ipucu`);
      if (!primary.startsWith(lowL)) return fail(`ppBank['${L}']#${idx}: "${primary}" '${lowL}' ile başlamıyor`);
      if (seenAns.has(primary)) return fail(`ppBank['${L}']#${idx}: tekrar eden cevap "${primary}"`);
      seenAns.add(primary);
      if (![1, 2, 3].includes(diff)) return fail(`ppBank['${L}']#${idx}: geçersiz zorluk ${diff}`);
      diffCounts[diff]++;
    });
    if (diffCounts[1] < minDiff || diffCounts[2] < minDiff || diffCounts[3] < minDiff) {
      fail(`ppBank['${L}']: zorluk dağılımı dengesiz (1:${diffCounts[1]}, 2:${diffCounts[2]}, 3:${diffCounts[3]})`);
    }
    ppBankCount += arr.length;
  });
}

const checkMC = (q, where) => {
  if (!Array.isArray(q.o) || q.o.length !== 4) fail(`${where}: 4 şık olmalı`);
  if (!(q.a >= 0 && q.a < 4)) fail(`${where}: geçersiz cevap indeksi`);
  if (new Set(q.o).size !== q.o.length) fail(`${where}: tekrar eden şık`);
};
D.quiz.forEach((c) => c.questions.forEach((q, i) => checkMC(q, `Quiz ${c.id}#${i + 1}`)));
if (!Array.isArray(D.millionaire.tiers) || D.millionaire.tiers.length !== 12) {
  fail('Milyoner: 12 zorluk basamağı (tiers) olmalı');
} else {
  const seenMil = new Set();
  D.millionaire.tiers.forEach((tier, t) => {
    if (!Array.isArray(tier) || tier.length < 42) fail(`Milyoner basamak ${t + 1}: en az 42 soru gerekli (${tier ? tier.length : 0})`);
    tier.forEach((q, i) => {
      checkMC(q, `Milyoner Seviye ${t + 1}#${i + 1}`);
      const norm = q.q.trim().toLocaleLowerCase('tr-TR');
      if (seenMil.has(norm)) fail(`Milyoner tekrar eden soru (Seviye ${t + 1}#${i + 1}): "${q.q}"`);
      seenMil.add(norm);
    });
  });
  if (seenMil.size < 500) fail(`Milyoner: toplam en az 500 özgün soru olmalı (${seenMil.size})`);
}
D.truefalse.forEach((x, i) => { if (typeof x.a !== 'boolean' || !x.s) fail(`D/Y #${i + 1} hatalı`); });
const checkUniqueUpper = (arr, name, extraCheck) => {
  const seen = new Set();
  arr.forEach((x) => {
    if (x.w !== x.w.toLocaleUpperCase('tr-TR') || !/^[ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ]+$/.test(x.w)) {
      fail(`${name} "${x.w}": geçersiz karakter veya büyük harf değil`);
    }
    if (seen.has(x.w)) fail(`${name} "${x.w}": tekrar eden kelime`);
    seen.add(x.w);
    if (extraCheck) extraCheck(x);
  });
};
checkUniqueUpper(D.words, 'Kelime', (x) => { if (x.w.length > 9) fail(`Kelime "${x.w}" 9 harften uzun`); });
D.flags.forEach((x, i) => { if (!x.name || !x.capital || !x.svg.startsWith('<svg')) fail(`Bayrak #${i + 1} hatalı`); });
const mapKeys = D.maps ? Object.keys(D.maps) : [];
if (mapKeys.length < 48 || typeof D.renderCountryMap !== 'function') fail(`Harita verisi eksik (${mapKeys.length})`);
else {
  ['Türkiye', 'İtalya', 'Japonya', 'Brezilya'].forEach((cn) => {
    if (!D.renderCountryMap(cn).startsWith('<svg')) fail(`renderCountryMap('${cn}') SVG döndürmedi`);
  });
}
const genericHm = new Set(['Doğa', 'Yer', 'Genel', 'Mekan', 'Kültür']);
checkUniqueUpper(D.hangman, 'Adam Asmaca', (x) => {
  if (!x.c || !x.h) fail(`Adam Asmaca "${x.w}" eksik alan`);
  if (genericHm.has(x.c)) fail(`Adam Asmaca "${x.w}": genel kategori "${x.c}" kullanılmış`);
});
checkUniqueUpper(D.wordle, 'Wordle', (x) => { if (Array.from(x.w).length !== 5 || !x.h) fail(`Wordle "${x.w}" 5 harfli değil`); });
D.taboo.forEach((x) => { if (!x.w || !x.a.length || x.clues.length !== 5) fail(`Tabu "${x.w}" hatalı`); });
D.timeline.forEach((x, i) => { if (!x.title || typeof x.year !== 'number') fail(`Tarih #${i + 1} hatalı`); });
if (!Array.isArray(D.draw) || D.draw.length < 200) {
  fail(`Çiz & Bil kelimeleri eksik (${D.draw ? D.draw.length : 0})`);
} else {
  const seenDraw = new Set();
  D.draw.forEach((x, i) => {
    if (!x.w || !x.c) fail(`Çiz & Bil #${i + 1}: eksik kelime/kategori`);
    const norm = lower(String(x.w).trim());
    if (seenDraw.has(norm)) fail(`Çiz & Bil "${x.w}": tekrar eden kelime`);
    seenDraw.add(norm);
  });
}

const milCount = Array.isArray(D.millionaire.tiers) ? D.millionaire.tiers.reduce((s, t) => s + t.length, 0) : 0;
const count = ppBankCount + D.quiz.reduce((s, c) => s + c.questions.length, 0) + D.truefalse.length + D.words.length
  + milCount
  + D.flags.length + D.hangman.length + D.wordle.length + D.taboo.length + D.timeline.length + (D.draw ? D.draw.length : 0);
console.log(errors ? `\n${errors} hata bulundu.` : `✔ Tüm kontroller geçti. Toplam ${count} soru/kelime (Passaparola: ${ppBankCount}, Milyoner: ${milCount}, Bayrak: ${D.flags.length}, Harita: ${mapKeys.length}, Adam Asmaca: ${D.hangman.length}, Çiz & Bil: ${D.draw.length}).`);
process.exit(errors ? 1 : 0);
