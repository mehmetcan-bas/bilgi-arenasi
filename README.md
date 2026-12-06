# 🧠 Bilgi Arenası

Passaparola, Bilgi Yarışması, Kim 1 Milyon İster, Doğru mu Yanlış mı ve Kelime Avı oyunlarını tek çatı altında toplayan, hem tarayıcıda hem de mobilde (PWA) çalışan bilgi oyunları uygulaması.

## 🎮 İçindeki Oyunlar

- **🔤 Passaparola:** 28 harflik Türkçe alfabe çarkı, **Kolay / Orta / Zor** zorluk seviyeleri, her harfte 200+ kelimeden oluşan **5.600+ kelimelik** tekrarsız banka, pas hakkı ve Türkçe karakter toleransı.
- **❓ Bilgi Yarışması:** 10 kategori (Genel Kültür, Tarih, Coğrafya, Bilim, Spor, Sanat & Edebiyat, Teknoloji, Sinema & Müzik, Türkçe & Dil Bilgisi, Felsefe & Mitoloji) + Karışık mod, 15 saniyelik soru süresi ve seri bonusu.
- **💰 Kim 1 Milyon İster:** 540 özgün soruluk tekrarsız havuzla her adımda artan 12 kademeli zorluk, 2 baraj puanı, 3 joker (%50, Seyirci, Telefon) ve çekilme seçeneği.
- **⚡ Doğru mu Yanlış mı?:** 60 saniyelik hızlı tur, seri çarpanı ve her sorudan sonra kısa açıklama.
- **🧩 Kelime Avı:** Karışık harflerden ipucuna göre kelime bulma, karıştırma ve harf alma jokerleri.
- **🚩 Bayrak & Başkent:** 80 ülke için 6 farklı soru tipi — bayrak, başkent ve **harita üzerinde ülke sınırlarından ülke/bayrak tahmini**.
- **🪢 Adam Asmaca:** 200+ kelime, açıklayıcı alt kategoriler ("Optik doğa olayı", "Turistik doğal alan" vb.), 6 can hakkı ve 29 harfli Türkçe klavye.
- **🟩 Wordle Türkçe:** 6 denemede 5 harfli gizli Türkçe kelimeyi bulma, renkli klavye takibi ve ipucu desteği.
- **🔢 Hızlı Matematik:** Kolay/Normal/Zor 60 sn dört işlem yarışı + **5 sayıyla Hedef Sayı** (en kısa işlem yolundan hedefe ulaşma) modu.
- **🚫 Ters Tabu:** 5 yasaklı ipucundan gizli kelimeyi en az ipucu açarak bulmaya çalışılan tek kişilik Tabu modu.
- **⏳ Tarih Sıralama:** 45 tarihi olayla "Hangisi Daha Eski?" düellosu ve 3'lü "Kronoloji Diz" modu.

## 🚀 Çalıştırma

Herhangi bir kurulum veya paket yükleme gerekmez.

1. Klasörde yerel sunucuyu başlatın:
   ```bash
   node server.js
   ```
2. Tarayıcıda `http://localhost:8080` adresini açın.
3. **Telefondan açmak için:** Telefonunuzu bilgisayarınızla aynı Wi-Fi ağına bağlayın ve bilgisayarın yerel IP adresiyle açın (ör. `http://192.168.1.20:8080`).
4. **Uygulama olarak kurmak (PWA):**
   - **Android (Chrome):** Menü → *Ana ekrana ekle* / *Uygulamayı yükle*
   - **iOS (Safari):** Paylaş → *Ana Ekrana Ekle*

> Not: Service Worker ve PWA kurulumu için uygulamanın HTTPS (ör. Netlify, Vercel, GitHub Pages) veya `localhost` üzerinden sunulması gerekir.

## 🧩 Proje Yapısı

```text
bilgi-arenasi/
├── index.html            # Ana giriş noktası
├── manifest.json         # PWA ayarları
├── sw.js                 # Çevrimdışı çalışma (Service Worker)
├── server.js             # Basit yerel geliştirme sunucusu
├── css/style.css         # Mobil öncelikli tasarım
├── icons/                # Uygulama ikonları (SVG + PNG)
├── js/
│   ├── app.js            # Ekran yönetimi, ana menü, skorlar, ayarlar
│   ├── core/
│   │   ├── utils.js      # Yardımcı fonksiyonlar, Türkçe eşleştirme, zamanlayıcı
│   │   ├── storage.js    # Skor ve profil servisi (async - backend'e hazır)
│   │   ├── sound.js      # WebAudio ses efektleri
│   │   └── questions.js  # Soru servisi (async - backend'e hazır)
│   ├── data/             # Oyunlara ait soru bankaları
│   └── games/            # Her oyunun kendi modülü
└── tests/
    └── validate.js       # Sözdizimi ve soru bankası doğrulama testi
```

## 👤 Üyelik, Profil & Başarım Sistemi

- **Misafir Modu:** Üye olmadan tüm oyunları oynayabilirsiniz; ancak misafir skorları genel sıralamaya kaydedilmez.
- **Üyelik (`/api/auth/register`, `/api/auth/login`):** `node server.js` ile çalışan yerleşik Node.js backend'i, şifreleri `scrypt` ile güvenli şekilde hash'ler ve kullanıcı verilerini `data/db.json` içinde saklar.
- **Sıralama (`/api/scores`):** Yalnızca giriş yapan üyelerin skorları genel sıralamada listelenir.
- **Profil, XP/Seviye ve 16 Başarım (Rozet):** Oyun oynadıkça XP kazanılır, seviye atlanır ve 16 farklı başarım otomatik olarak açılır.

## 🔌 İleride Online Çok Oyunculuya Geçiş

Mimari, ileride sunucuya bağlanmayı kolaylaştıracak şekilde ayrılmıştır:

1. **Soru Servisi ([js/core/questions.js](js/core/questions.js)):** Tüm oyunlar soruları `QuestionService` üzerinden `async` olarak alır. Backend eklendiğinde yalnızca bu dosyadaki fonksiyonların içi `fetch('/api/...')` çağrılarıyla değiştirilir.
2. **Skor & Profil ([js/core/storage.js](js/core/storage.js)):** `ScoreService.submit`, `top` ve `best` metodları halihazırda `async` çalışır; `localStorage` yerine sunucu API'sine yönlendirilebilir.
3. **Online Çok Oyunculu:** Oyun odaları, gerçek zamanlı skor paylaşımı ve eşzamanlı turlar için WebSocket / Socket.IO katmanı `js/core/` altına eklenebilir.

## ✅ Doğrulama Testi

Soru bankalarını ve tüm JavaScript dosyalarının sözdizimini kontrol etmek için:

```bash
node tests/validate.js
```
