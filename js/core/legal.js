/*
 * Yasal bilgilendirme modülü (KVKK, Kullanım Koşulları, Çerez/Yerel Depolama, Telif & Sorumluluk Reddi).
 */
(function () {
  const DOCS = {
    privacy: {
      tab: 'Gizlilik & KVKK',
      title: 'Gizlilik Politikası ve KVKK Aydınlatma Metni',
      updated: 'Son güncelleme: Aralık 2026',
      html: `
        <p><b>Bilgi Arenası</b>, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında veri minimizasyonu ilkesiyle çalışır ve kullanıcı verilerini üçüncü taraflarla paylaşmaz.</p>
        <h4>1. Misafir Modu</h4>
        <ul>
          <li>Misafir olarak oynadığınızda adınız, şifreniz veya kimlik veriniz sunucuya gönderilmez.</li>
          <li>Ses/titreşim tercihleri, yerel başarım önizlemeleri ve tekrar etmeyen soru listeleri yalnızca kendi tarayıcınızda (<code>localStorage</code>) saklanır.</li>
        </ul>
        <h4>2. Üyelik ve Sıralama (Node.js Sunucu Sürümü)</h4>
        <ul>
          <li>Kayıt sırasında yalnızca belirlediğiniz <b>kullanıcı adı</b>, seçtiğiniz avatar ve tek yönlü <code>scrypt</code> + rastgele tuz ile karma (hash) edilmiş şifreniz saklanır. Düz metin şifre tutulmaz.</li>
          <li>Oyun skorları, XP, seviye ve başarımlar genel sıralama ve profil devamlılığı amacıyla işlenir.</li>
        </ul>
        <h4>3. İki Kişilik Online Odalar</h4>
        <ul>
          <li>Oda koduyla oynanan maçlarda geçici oda durumu yalnızca sunucu belleğinde (RAM) tutulur; işlem yapılmayan odalar <b>30 dakika</b> içinde otomatik silinir.</li>
        </ul>
        <h4>4. KVKK Madde 11 Kapsamındaki Haklarınız</h4>
        <p>Yerel tarayıcı verilerinizi dilediğiniz an <b>Ayarlar → Yerel Verileri Sil</b> seçeneğiyle temizleyebilirsiniz. Üye hesabınızla ilgili erişim, düzeltme ve silme talepleri için sunucu yöneticisine başvurabilirsiniz.</p>`,
    },
    terms: {
      tab: 'Kullanım Koşulları',
      title: 'Kullanım Koşulları',
      updated: 'Son güncelleme: Aralık 2026',
      html: `
        <p>Bilgi Arenası’na erişerek ve oyunları oynayarak aşağıdaki koşulları kabul etmiş sayılırsınız.</p>
        <h4>1. Hizmetin Niteliği</h4>
        <ul>
          <li>Uygulama ücretsiz olarak genel kültür, kelime dağarcığı ve zeka egzersizi amacıyla "olduğu gibi" sunulmaktadır.</li>
          <li>İçeriklerin, oyun kurallarının veya puanlama sisteminin önceden bildirim yapılmaksızın güncellenme hakkı saklıdır.</li>
        </ul>
        <h4>2. Kullanıcı Sorumlulukları</h4>
        <ul>
          <li>Üyelik adlarında ve iki kişilik oyun odalarında hakaret, nefret söylemi, reklam veya başkalarının kişilik haklarını ihlal eden ifadeler kullanılamaz.</li>
          <li>Skor tablosunu veya oda akışını bozmaya yönelik bot, otomatik istek veya manipülasyon girişimleri yasaktır; tespit edilen kayıtlar kaldırılabilir.</li>
        </ul>
        <h4>3. Hesap Güvenliği</h4>
        <p>Üye şifrenizi gizli tutmak ve üçüncü kişilerle paylaşmamak kendi sorumluluğunuzdadır.</p>`,
    },
    cookies: {
      tab: 'Çerez & Depolama',
      title: 'Çerez ve Yerel Depolama Politikası',
      updated: 'Son güncelleme: Aralık 2026',
      html: `
        <p>Bilgi Arenası’nda <b>reklam, pazarlama veya üçüncü taraf izleme (analytics) çerezi kullanılmaz</b>.</p>
        <h4>Kullanılan Zorunlu Yerel Depolama Anahtarları (<code>localStorage</code>)</h4>
        <ul>
          <li><code>bilgiarenasi:settings</code> — Ses efekti ve titreşim tercihleriniz.</li>
          <li><code>bilgiarenasi:guestProgress</code> — Misafir modundaki yerel XP ve başarım ilerlemeniz.</li>
          <li><code>bilgiarenasi:seenPassaparola</code>, <code>seenMillionaire</code>, <code>seenHangman</code> — Aynı soruların peş peşe gelmemesi için oturum geçmişi.</li>
          <li><code>bilgiarenasi:token</code> — Yalnızca üye girişi yaptığınızda aktif oturum anahtarı.</li>
          <li><code>bilgiarenasi:legalAck</code> — Alt bilgi çubuğunun kapatıldığını hatırlayan onay kaydı.</li>
        </ul>
        <h4>Çevrimdışı Önbellek (PWA Service Worker)</h4>
        <p>Oyunun hızlı açılması ve çevrimdışı çalışabilmesi için statik arayüz dosyaları tarayıcınızın <i>Cache Storage</i> alanında saklanır; <b>Ayarlar → Önbelleği Temizle ve Yenile</b> ile sıfırlanabilir.</p>`,
    },
    copyright: {
      tab: 'Telif & Sorumluluk',
      title: 'Telif Hakları ve Sorumluluk Reddi',
      updated: 'Son güncelleme: Aralık 2026',
      html: `
        <h4>1. Bilgi İçeriği ve Sorumluluk Reddi</h4>
        <ul>
          <li>Soru bankalarındaki tüm bilgiler eğlence ve genel kültür amaçlıdır; tıbbi, hukuki, finansal veya resmi sınav danışmanlığı yerine geçmez.</li>
          <li>Veri setlerinin doğruluğu özenle kontrol edilse de olası yazım veya bilgi hatalarından doğabilecek doğrudan ya da dolaylı zararlardan sorumluluk kabul edilmez.</li>
        </ul>
        <h4>2. Marka Bağımsızlığı</h4>
        <p>Uygulamadaki yarışma formatları (örn. bilgi yarışması, kelime bulmacası, sayı bulmacası) özgün bir eğitim ve eğlence uyarlamasıdır; televizyon programları veya ticari markalarla resmi bir bağı yoktur.</p>
        <h4>3. Açık Kaynak Lisans Bildirimleri</h4>
        <ul>
          <li><b>Geist</b> ve <b>Geist Mono</b> yazı tipleri SIL Open Font License (OFL 1.1) lisansı ile kullanılmaktadır.</li>
          <li>Arayüz çizgi ikonları ISC lisanslı Lucide simge setinden uyarlanmıştır.</li>
        </ul>`,
    },
  };

  function open(initialKey = 'privacy') {
    const existing = document.querySelector('.modal[data-legal-modal]');
    if (existing) existing.remove();

    let cur = DOCS[initialKey] ? initialKey : 'privacy';
    const m = document.createElement('div');
    m.className = 'modal';
    m.setAttribute('data-legal-modal', '1');

    function renderDoc() {
      const doc = DOCS[cur];
      m.innerHTML = `
        <div class="modal-box modal-legal" role="dialog" aria-modal="true" aria-label="${U.esc(doc.title)}">
          <div class="legal-head">
            <div>
              <h3>${U.esc(doc.title)}</h3>
              <span class="small muted">${U.esc(doc.updated)}</span>
            </div>
            <button type="button" class="icon-btn" data-lclose aria-label="Kapat">${Icons.svg('x', 16)}</button>
          </div>
          <div class="tabs legal-tabs">
            ${Object.entries(DOCS).map(([k, v]) => `<button type="button" class="tab ${k === cur ? 'active' : ''}" data-ldoc="${k}">${U.esc(v.tab)}</button>`).join('')}
          </div>
          <div class="legal-body">${doc.html}</div>
          <div class="row" style="margin-top:14px">
            <button type="button" class="btn primary" data-lclose>Kapat</button>
          </div>
        </div>`;

      m.querySelectorAll('[data-ldoc]').forEach((b) => b.addEventListener('click', () => {
        Sound.click();
        cur = b.dataset.ldoc;
        renderDoc();
      }));
      m.querySelectorAll('[data-lclose]').forEach((b) => b.addEventListener('click', close));
    }

    function onKey(e) {
      if (e.key === 'Escape') close();
    }

    function close() {
      Sound.click();
      document.removeEventListener('keydown', onKey);
      m.remove();
    }

    m.addEventListener('click', (e) => {
      if (e.target === m) close();
    });
    document.addEventListener('keydown', onKey);
    renderDoc();
    document.body.appendChild(m);
  }

  function footerHtml() {
    return `
      <footer class="legal-foot">
        <span>© 2026 Bilgi Arenası</span>
        <nav class="legal-links" aria-label="Yasal bağlantılar">
          <button type="button" class="legal-link" data-legal="privacy">Gizlilik &amp; KVKK</button>
          <button type="button" class="legal-link" data-legal="terms">Kullanım Koşulları</button>
          <button type="button" class="legal-link" data-legal="cookies">Çerez &amp; Depolama</button>
          <button type="button" class="legal-link" data-legal="copyright">Telif &amp; Sorumluluk</button>
        </nav>
      </footer>`;
  }

  function bind(rootEl) {
    if (!rootEl) return;
    rootEl.querySelectorAll('[data-legal]').forEach((b) => b.addEventListener('click', () => {
      Sound.click();
      open(b.dataset.legal);
    }));
  }

  function mountConsent() {
    if (Store.get('legalAck', false)) return;
    if (document.querySelector('.consent-bar')) return;

    const bar = document.createElement('aside');
    bar.className = 'consent-bar';
    bar.setAttribute('aria-label', 'Yerel depolama bildirimi');
    bar.innerHTML = `
      <p>Bu site reklam çerezi kullanmaz; tercihler ve ilerleme yalnızca tarayıcı belleğinde (<code>localStorage</code>) tutulur.</p>
      <div class="consent-actions">
        <button type="button" class="btn ghost small" id="cinfo">Detaylar</button>
        <button type="button" class="btn primary small" id="cok">Anladım</button>
      </div>`;

    document.body.appendChild(bar);
    bar.querySelector('#cinfo').addEventListener('click', () => {
      Sound.click();
      open('cookies');
    });
    bar.querySelector('#cok').addEventListener('click', () => {
      Sound.click();
      Store.set('legalAck', true);
      bar.remove();
    });
  }

  window.Legal = { DOCS, open, footerHtml, bind, mountConsent };
})();
