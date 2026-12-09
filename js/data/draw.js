/* Çiz & Bil — 240 çizilebilir Türkçe kelime ({ w: kelime, c: kategori }) */
window.GameData = window.GameData || {};
window.GameData.draw = [
  // Hayvanlar (40)
  { w: 'Kedi', c: 'Hayvanlar' }, { w: 'Köpek', c: 'Hayvanlar' }, { w: 'Fil', c: 'Hayvanlar' }, { w: 'Zürafa', c: 'Hayvanlar' },
  { w: 'Penguen', c: 'Hayvanlar' }, { w: 'Ahtapot', c: 'Hayvanlar' }, { w: 'Kelebek', c: 'Hayvanlar' }, { w: 'Kaplumbağa', c: 'Hayvanlar' },
  { w: 'Tavşan', c: 'Hayvanlar' }, { w: 'Timsah', c: 'Hayvanlar' }, { w: 'Baykuş', c: 'Hayvanlar' }, { w: 'Arı', c: 'Hayvanlar' },
  { w: 'Balina', c: 'Hayvanlar' }, { w: 'Köpekbalığı', c: 'Hayvanlar' }, { w: 'Deve', c: 'Hayvanlar' }, { w: 'Kanguru', c: 'Hayvanlar' },
  { w: 'Aslan', c: 'Hayvanlar' }, { w: 'Maymun', c: 'Hayvanlar' }, { w: 'Kirpi', c: 'Hayvanlar' }, { w: 'Örümcek', c: 'Hayvanlar' },
  { w: 'Yengeç', c: 'Hayvanlar' }, { w: 'Denizatı', c: 'Hayvanlar' }, { w: 'Flamingo', c: 'Hayvanlar' }, { w: 'Salyangoz', c: 'Hayvanlar' },
  { w: 'Uğur Böceği', c: 'Hayvanlar' }, { w: 'Yarasa', c: 'Hayvanlar' }, { w: 'Kurbağa', c: 'Hayvanlar' }, { w: 'Ördek', c: 'Hayvanlar' },
  { w: 'İnek', c: 'Hayvanlar' }, { w: 'Koyun', c: 'Hayvanlar' }, { w: 'Horoz', c: 'Hayvanlar' }, { w: 'Fare', c: 'Hayvanlar' },
  { w: 'Yılan', c: 'Hayvanlar' }, { w: 'Panda', c: 'Hayvanlar' }, { w: 'Tilki', c: 'Hayvanlar' }, { w: 'Kartal', c: 'Hayvanlar' },
  { w: 'Papağan', c: 'Hayvanlar' }, { w: 'Kuğu', c: 'Hayvanlar' }, { w: 'Yunus', c: 'Hayvanlar' }, { w: 'Sincap', c: 'Hayvanlar' },

  // Nesneler & Eşyalar (50)
  { w: 'Şemsiye', c: 'Nesneler' }, { w: 'Gözlük', c: 'Nesneler' }, { w: 'Saat', c: 'Nesneler' }, { w: 'Anahtar', c: 'Nesneler' },
  { w: 'Makas', c: 'Nesneler' }, { w: 'Çekiç', c: 'Nesneler' }, { w: 'Testere', c: 'Nesneler' }, { w: 'Merdiven', c: 'Nesneler' },
  { w: 'Balon', c: 'Nesneler' }, { w: 'Uçurtma', c: 'Nesneler' }, { w: 'Mum', c: 'Nesneler' }, { w: 'Ampul', c: 'Nesneler' },
  { w: 'Fener', c: 'Nesneler' }, { w: 'Pusulalı Harita', c: 'Nesneler' }, { w: 'Dürbün', c: 'Nesneler' }, { w: 'Mikroskop', c: 'Nesneler' },
  { w: 'Teleskop', c: 'Nesneler' }, { w: 'Kulaklık', c: 'Nesneler' }, { w: 'Mikrofon', c: 'Nesneler' }, { w: 'Fotoğraf Makinesi', c: 'Nesneler' },
  { w: 'Televizyon', c: 'Nesneler' }, { w: 'Bilgisayar', c: 'Nesneler' }, { w: 'Telefon', c: 'Nesneler' }, { w: 'Klavye', c: 'Nesneler' },
  { w: 'Çalar Saat', c: 'Nesneler' }, { w: 'Kum Saati', c: 'Nesneler' }, { w: 'Ayna', c: 'Nesneler' }, { w: 'Tarak', c: 'Nesneler' },
  { w: 'Diş Fırçası', c: 'Nesneler' }, { w: 'Süpürge', c: 'Nesneler' }, { w: 'Kova', c: 'Nesneler' }, { w: 'Saksı', c: 'Nesneler' },
  { w: 'Kitap', c: 'Nesneler' }, { w: 'Kalem', c: 'Nesneler' }, { w: 'Cetvel', c: 'Nesneler' }, { w: 'Sırt Çantası', c: 'Nesneler' },
  { w: 'Bavul', c: 'Nesneler' }, { w: 'Şapka', c: 'Nesneler' }, { w: 'Taç', c: 'Nesneler' }, { w: 'Kemer', c: 'Nesneler' },
  { w: 'Çorap', c: 'Nesneler' }, { w: 'Eldiven', c: 'Nesneler' }, { w: 'Ayakkabı', c: 'Nesneler' }, { w: 'Yüzük', c: 'Nesneler' },
  { w: 'Kilit', c: 'Nesneler' }, { w: 'Hediye Paketi', c: 'Nesneler' }, { w: 'Zarf', c: 'Nesneler' }, { w: 'Kupa', c: 'Nesneler' },
  { w: 'Madalya', c: 'Nesneler' }, { w: 'Mıknatıs', c: 'Nesneler' },

  // Yiyecek & İçecek (40)
  { w: 'Pizza', c: 'Yiyecek & İçecek' }, { w: 'Hamburger', c: 'Yiyecek & İçecek' }, { w: 'Dondurma', c: 'Yiyecek & İçecek' }, { w: 'Karpuz', c: 'Yiyecek & İçecek' },
  { w: 'Muz', c: 'Yiyecek & İçecek' }, { w: 'Çilek', c: 'Yiyecek & İçecek' }, { w: 'Üzüm', c: 'Yiyecek & İçecek' }, { w: 'Ananas', c: 'Yiyecek & İçecek' },
  { w: 'Elma', c: 'Yiyecek & İçecek' }, { w: 'Kiraz', c: 'Yiyecek & İçecek' }, { w: 'Havuç', c: 'Yiyecek & İçecek' }, { w: 'Mısır', c: 'Yiyecek & İçecek' },
  { w: 'Patlıcan', c: 'Yiyecek & İçecek' }, { w: 'Biber', c: 'Yiyecek & İçecek' }, { w: 'Mantar', c: 'Yiyecek & İçecek' }, { w: 'Soğan', c: 'Yiyecek & İçecek' },
  { w: 'Pasta', c: 'Yiyecek & İçecek' }, { w: 'Simit', c: 'Yiyecek & İçecek' }, { w: 'Kruvasan', c: 'Yiyecek & İçecek' }, { w: 'Peynir', c: 'Yiyecek & İçecek' },
  { w: 'Yumurta', c: 'Yiyecek & İçecek' }, { w: 'Ekmek', c: 'Yiyecek & İçecek' }, { w: 'Sandviç', c: 'Yiyecek & İçecek' }, { w: 'Patates Kızartması', c: 'Yiyecek & İçecek' },
  { w: 'Spagetti', c: 'Yiyecek & İçecek' }, { w: 'Çorba', c: 'Yiyecek & İçecek' }, { w: 'Baklava', c: 'Yiyecek & İçecek' }, { w: 'Lahmacun', c: 'Yiyecek & İçecek' },
  { w: 'Döner', c: 'Yiyecek & İçecek' }, { w: 'Çay Bardağı', c: 'Yiyecek & İçecek' }, { w: 'Kahve Fincanı', c: 'Yiyecek & İçecek' }, { w: 'Biberon', c: 'Yiyecek & İçecek' },
  { w: 'Şekerleme', c: 'Yiyecek & İçecek' }, { w: 'Lolipop', c: 'Yiyecek & İçecek' }, { w: 'Kurabiye', c: 'Yiyecek & İçecek' }, { w: 'Limonata', c: 'Yiyecek & İçecek' },
  { w: 'Bal', c: 'Yiyecek & İçecek' }, { w: 'Sushi', c: 'Yiyecek & İçecek' }, { w: 'Donut', c: 'Yiyecek & İçecek' }, { w: 'Avokado', c: 'Yiyecek & İçecek' },

  // Doğa & Uzay (32)
  { w: 'Güneş', c: 'Doğa & Uzay' }, { w: 'Ay', c: 'Doğa & Uzay' }, { w: 'Yıldız', c: 'Doğa & Uzay' }, { w: 'Gökkuşağı', c: 'Doğa & Uzay' },
  { w: 'Bulut', c: 'Doğa & Uzay' }, { w: 'Şimşek', c: 'Doğa & Uzay' }, { w: 'Kar Tanesi', c: 'Doğa & Uzay' }, { w: 'Kardan Adam', c: 'Doğa & Uzay' },
  { w: 'Yanardağ', c: 'Doğa & Uzay' }, { w: 'Şelale', c: 'Doğa & Uzay' }, { w: 'Ada', c: 'Doğa & Uzay' }, { w: 'Çöl', c: 'Doğa & Uzay' },
  { w: 'Kaktüs', c: 'Doğa & Uzay' }, { w: 'Palmiye', c: 'Doğa & Uzay' }, { w: 'Çam Ağacı', c: 'Doğa & Uzay' }, { w: 'Gül', c: 'Doğa & Uzay' },
  { w: 'Papatya', c: 'Doğa & Uzay' }, { w: 'Ayçiçeği', c: 'Doğa & Uzay' }, { w: 'Yaprak', c: 'Doğa & Uzay' }, { w: 'Dağ', c: 'Doğa & Uzay' },
  { w: 'Deniz Dalgası', c: 'Doğa & Uzay' }, { w: 'Gezegen', c: 'Doğa & Uzay' }, { w: 'Satürn', c: 'Doğa & Uzay' }, { w: 'Roket', c: 'Doğa & Uzay' },
  { w: 'Uçan Daire', c: 'Doğa & Uzay' }, { w: 'Astronot', c: 'Doğa & Uzay' }, { w: 'Uydu', c: 'Doğa & Uzay' }, { w: 'Kuyruklu Yıldız', c: 'Doğa & Uzay' },
  { w: 'Kamp Ateşi', c: 'Doğa & Uzay' }, { w: 'Çadır', c: 'Doğa & Uzay' }, { w: 'Gökdelen', c: 'Doğa & Uzay' }, { w: 'Köprü', c: 'Doğa & Uzay' },

  // Spor & Hobi (28)
  { w: 'Futbol Topu', c: 'Spor & Hobi' }, { w: 'Basketbol Potası', c: 'Spor & Hobi' }, { w: 'Tenis Raketi', c: 'Spor & Hobi' }, { w: 'Boks Eldiveni', c: 'Spor & Hobi' },
  { w: 'Ok ve Yay', c: 'Spor & Hobi' }, { w: 'Hedef Tahtası', c: 'Spor & Hobi' }, { w: 'Kaykay', c: 'Spor & Hobi' }, { w: 'Paten', c: 'Spor & Hobi' },
  { w: 'Bisiklet', c: 'Spor & Hobi' }, { w: 'Halter', c: 'Spor & Hobi' }, { w: 'Bovling', c: 'Spor & Hobi' }, { w: 'Bilardo', c: 'Spor & Hobi' },
  { w: 'Satranç Tahtası', c: 'Spor & Hobi' }, { w: 'Zar', c: 'Spor & Hobi' }, { w: 'Gitar', c: 'Spor & Hobi' }, { w: 'Piyano', c: 'Spor & Hobi' },
  { w: 'Davul', c: 'Spor & Hobi' }, { w: 'Keman', c: 'Spor & Hobi' }, { w: 'Trompet', c: 'Spor & Hobi' }, { w: 'Resim Paleti', c: 'Spor & Hobi' },
  { w: 'Fırça', c: 'Spor & Hobi' }, { w: 'Olta', c: 'Spor & Hobi' }, { w: 'Dalış Gözlüğü', c: 'Spor & Hobi' }, { w: 'Sörf Tahtası', c: 'Spor & Hobi' },
  { w: 'Kayak', c: 'Spor & Hobi' }, { w: 'Oyun Kolu', c: 'Spor & Hobi' }, { w: 'Mikado', c: 'Spor & Hobi' }, { w: 'Trambolin', c: 'Spor & Hobi' },

  // Meslek & Karakter (24)
  { w: 'Doktor', c: 'Meslek & Karakter' }, { w: 'Aşçı', c: 'Meslek & Karakter' }, { w: 'İtfaiyeci', c: 'Meslek & Karakter' }, { w: 'Polis', c: 'Meslek & Karakter' },
  { w: 'Korsan', c: 'Meslek & Karakter' }, { w: 'Ninja', c: 'Meslek & Karakter' }, { w: 'Robot', c: 'Meslek & Karakter' }, { w: 'Uzaylı', c: 'Meslek & Karakter' },
  { w: 'Hayalet', c: 'Meslek & Karakter' }, { w: 'Büyücü', c: 'Meslek & Karakter' }, { w: 'Süper Kahraman', c: 'Meslek & Karakter' }, { w: 'Şövalye', c: 'Meslek & Karakter' },
  { w: 'Palyaço', c: 'Meslek & Karakter' }, { w: 'Kral', c: 'Meslek & Karakter' }, { w: 'Kraliçe', c: 'Meslek & Karakter' }, { w: 'Pilot', c: 'Meslek & Karakter' },
  { w: 'Kaptan', c: 'Meslek & Karakter' }, { w: 'Fotoğrafçı', c: 'Meslek & Karakter' }, { w: 'Mimar', c: 'Meslek & Karakter' }, { w: 'Ressam', c: 'Meslek & Karakter' },
  { w: 'Bahçıvan', c: 'Meslek & Karakter' }, { w: 'Dalgıç', c: 'Meslek & Karakter' }, { w: 'Dedektif', c: 'Meslek & Karakter' }, { w: 'Sihirbaz', c: 'Meslek & Karakter' },

  // Yerler & Taşıtlar (26)
  { w: 'Araba', c: 'Yerler & Taşıtlar' }, { w: 'Otobüs', c: 'Yerler & Taşıtlar' }, { w: 'Tren', c: 'Yerler & Taşıtlar' }, { w: 'Uçak', c: 'Yerler & Taşıtlar' },
  { w: 'Helikopter', c: 'Yerler & Taşıtlar' }, { w: 'Gemi', c: 'Yerler & Taşıtlar' }, { w: 'Yelkenli', c: 'Yerler & Taşıtlar' }, { w: 'Denizaltı', c: 'Yerler & Taşıtlar' },
  { w: 'Motosiklet', c: 'Yerler & Taşıtlar' }, { w: 'Traktör', c: 'Yerler & Taşıtlar' }, { w: 'Ambulans', c: 'Yerler & Taşıtlar' }, { w: 'İtfaiye Arabası', c: 'Yerler & Taşıtlar' },
  { w: 'Sıcak Hava Balonu', c: 'Yerler & Taşıtlar' }, { w: 'Teleferik', c: 'Yerler & Taşıtlar' }, { w: 'Ev', c: 'Yerler & Taşıtlar' }, { w: 'Kale', c: 'Yerler & Taşıtlar' },
  { w: 'Deniz Feneri', c: 'Yerler & Taşıtlar' }, { w: 'Yel Değirmeni', c: 'Yerler & Taşıtlar' }, { w: 'Piramit', c: 'Yerler & Taşıtlar' }, { w: 'Eyfel Kulesi', c: 'Yerler & Taşıtlar' },
  { w: 'Hastane', c: 'Yerler & Taşıtlar' }, { w: 'Okul', c: 'Yerler & Taşıtlar' }, { w: 'Stadyum', c: 'Yerler & Taşıtlar' }, { w: 'Sinema', c: 'Yerler & Taşıtlar' },
  { w: 'Lunapark', c: 'Yerler & Taşıtlar' }, { w: 'İglo', c: 'Yerler & Taşıtlar' },
];
