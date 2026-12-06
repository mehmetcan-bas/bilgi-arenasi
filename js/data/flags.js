/*
 * Bayrak & Başkent veri bankası.
 * Her bayrak çevrimdışı ve tüm işletim sistemlerinde (Windows dahil) net görünmesi için SVG olarak üretilir.
 */
window.GameData = window.GameData || {};

(function () {
  function h3(a, b, c) {
    return `<rect width="90" height="20" fill="${a}"/><rect y="20" width="90" height="20" fill="${b}"/><rect y="40" width="90" height="20" fill="${c}"/>`;
  }
  function v3(a, b, c) {
    return `<rect width="30" height="60" fill="${a}"/><rect x="30" width="30" height="60" fill="${b}"/><rect x="60" width="30" height="60" fill="${c}"/>`;
  }
  function h2(a, b) {
    return `<rect width="90" height="30" fill="${a}"/><rect y="30" width="90" height="30" fill="${b}"/>`;
  }
  function nordic(bg, cross, border) {
    return `<rect width="90" height="60" fill="${bg}"/>` +
      (border ? `<rect x="24" width="16" height="60" fill="${border}"/><rect y="22" width="90" height="16" fill="${border}"/>` : '') +
      `<rect x="27" width="10" height="60" fill="${cross}"/><rect y="25" width="90" height="10" fill="${cross}"/>`;
  }
  const star5 = (cx, cy, r, fill) => {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const ang = (-90 + i * 36) * Math.PI / 180;
      const rad = i % 2 === 0 ? r : r * 0.4;
      pts.push(`${(cx + rad * Math.cos(ang)).toFixed(1)},${(cy + rad * Math.sin(ang)).toFixed(1)}`);
    }
    return `<polygon points="${pts.join(' ')}" fill="${fill}"/>`;
  };
  const wrap = (inner) => `<svg viewBox="0 0 90 60" class="flag-svg" aria-hidden="true">${inner}</svg>`;

  GameData.flags = [
    { name: 'Türkiye', capital: 'Ankara', svg: wrap(`<rect width="90" height="60" fill="#e30a17"/><circle cx="36" cy="30" r="14" fill="#fff"/><circle cx="39.5" cy="30" r="11.2" fill="#e30a17"/>${star5(54, 30, 7, '#fff')}`) },
    { name: 'Almanya', capital: 'Berlin', svg: wrap(h3('#111', '#dd0000', '#ffce00')) },
    { name: 'Fransa', capital: 'Paris', svg: wrap(v3('#002395', '#fff', '#ed2939')) },
    { name: 'İtalya', capital: 'Roma', svg: wrap(v3('#009246', '#fff', '#ce2b37')) },
    { name: 'Hollanda', capital: 'Amsterdam', svg: wrap(h3('#ae1c28', '#fff', '#21468b')) },
    { name: 'Belçika', capital: 'Brüksel', svg: wrap(v3('#111', '#fae042', '#ed2939')) },
    { name: 'İspanya', capital: 'Madrid', svg: wrap(`<rect width="90" height="60" fill="#aa151b"/><rect y="15" width="90" height="30" fill="#f1bf00"/><rect x="20" y="22" width="10" height="16" rx="2" fill="#aa151b"/>`) },
    { name: 'Japonya', capital: 'Tokyo', svg: wrap(`<rect width="90" height="60" fill="#fff"/><circle cx="45" cy="30" r="16" fill="#bc002d"/>`) },
    { name: 'Rusya', capital: 'Moskova', svg: wrap(h3('#fff', '#0039a6', '#d52b1e')) },
    { name: 'Ukrayna', capital: 'Kiev', svg: wrap(h2('#005bbb', '#ffd500')) },
    { name: 'Polonya', capital: 'Varşova', svg: wrap(h2('#fff', '#dc143c')) },
    { name: 'Avusturya', capital: 'Viyana', svg: wrap(h3('#ed2939', '#fff', '#ed2939')) },
    { name: 'Macaristan', capital: 'Budapeşte', svg: wrap(h3('#ce2939', '#fff', '#477050')) },
    { name: 'Bulgaristan', capital: 'Sofya', svg: wrap(h3('#fff', '#00966e', '#d62612')) },
    { name: 'Romanya', capital: 'Bükreş', svg: wrap(v3('#002b7f', '#fcd116', '#ce1126')) },
    { name: 'İrlanda', capital: 'Dublin', svg: wrap(v3('#169b62', '#fff', '#ff883e')) },
    { name: 'İsveç', capital: 'Stockholm', svg: wrap(nordic('#006aa7', '#fecc00')) },
    { name: 'Norveç', capital: 'Oslo', svg: wrap(nordic('#ba0c2f', '#00205b', '#fff')) },
    { name: 'Finlandiya', capital: 'Helsinki', svg: wrap(nordic('#fff', '#003580')) },
    { name: 'Danimarka', capital: 'Kopenhag', svg: wrap(nordic('#c60c30', '#fff')) },
    { name: 'İsviçre', capital: 'Bern', svg: wrap(`<rect width="90" height="60" fill="#d52b1e"/><rect x="39" y="14" width="12" height="32" fill="#fff"/><rect x="29" y="24" width="32" height="12" fill="#fff"/>`) },
    { name: 'Yunanistan', capital: 'Atina', svg: wrap(`<rect width="90" height="60" fill="#0d5eaf"/>${[1,3,5,7].map(i=>`<rect y="${(i*60/9).toFixed(1)}" width="90" height="${(60/9).toFixed(1)}" fill="#fff"/>`).join('')}<rect width="34" height="33.3" fill="#0d5eaf"/><rect x="14" width="6" height="33.3" fill="#fff"/><rect y="13.5" width="34" height="6" fill="#fff"/>`) },
    { name: 'Azerbaycan', capital: 'Bakü', svg: wrap(h3('#00b5e2', '#ef3340', '#509e2f') + `<circle cx="43" cy="30" r="7" fill="#fff"/><circle cx="45" cy="30" r="5.5" fill="#ef3340"/>${star5(51, 30, 3.2, '#fff')}`) },
    { name: 'Brezilya', capital: 'Brazilya', svg: wrap(`<rect width="90" height="60" fill="#009c3b"/><polygon points="45,8 80,30 45,52 10,30" fill="#ffdf00"/><circle cx="45" cy="30" r="11" fill="#002776"/><path d="M35 28 Q45 24 55 32" stroke="#fff" stroke-width="2" fill="none"/>`) },
    { name: 'Arjantin', capital: 'Buenos Aires', svg: wrap(h3('#74acdf', '#fff', '#74acdf') + `<circle cx="45" cy="30" r="6" fill="#f6b40e"/>`) },
    { name: 'Kolombiya', capital: 'Bogota', svg: wrap(`<rect width="90" height="30" fill="#fcd116"/><rect y="30" width="90" height="15" fill="#003893"/><rect y="45" width="90" height="15" fill="#ce1126"/>`) },
    { name: 'Meksika', capital: 'Meksiko', svg: wrap(v3('#006847', '#fff', '#ce1126') + `<circle cx="45" cy="30" r="6" fill="#8b5a2b"/>`) },
    { name: 'Kanada', capital: 'Ottawa', svg: wrap(`<rect width="22" height="60" fill="#d80621"/><rect x="22" width="46" height="60" fill="#fff"/><rect x="68" width="22" height="60" fill="#d80621"/><polygon points="45,16 49,26 57,25 51,32 54,39 46,37 46,45 44,45 44,37 36,39 39,32 33,25 41,26" fill="#d80621"/>`) },
    { name: 'ABD', capital: 'Washington', svg: wrap(`<rect width="90" height="60" fill="#fff"/>${[0,2,4,6,8,10,12].map(i=>`<rect y="${(i*60/13).toFixed(1)}" width="90" height="${(60/13).toFixed(1)}" fill="#b22234"/>`).join('')}<rect width="38" height="32.3" fill="#3c3b6e"/>${[6,14,22,30].flatMap(x=>[6,16,26].map(y=>`<circle cx="${x}" cy="${y}" r="1.4" fill="#fff"/>`)).join('')}`) },
    { name: 'Birleşik Krallık', capital: 'Londra', svg: wrap(`<rect width="90" height="60" fill="#012169"/><path d="M0,0 L90,60 M90,0 L0,60" stroke="#fff" stroke-width="10"/><path d="M0,0 L90,60 M90,0 L0,60" stroke="#c8102e" stroke-width="5"/><rect x="37" width="16" height="60" fill="#fff"/><rect y="22" width="90" height="16" fill="#fff"/><rect x="40" width="10" height="60" fill="#c8102e"/><rect y="25" width="90" height="10" fill="#c8102e"/>`) },
    { name: 'Hindistan', capital: 'Yeni Delhi', svg: wrap(h3('#ff9933', '#fff', '#138808') + `<circle cx="45" cy="30" r="7" fill="none" stroke="#000080" stroke-width="1.8"/><circle cx="45" cy="30" r="1.8" fill="#000080"/>`) },
    { name: 'Çin', capital: 'Pekin', svg: wrap(`<rect width="90" height="60" fill="#de2910"/>${star5(18, 18, 8, '#ffde00')}${star5(32, 10, 2.6, '#ffde00')}${star5(36, 17, 2.6, '#ffde00')}${star5(36, 25, 2.6, '#ffde00')}${star5(31, 31, 2.6, '#ffde00')}`) },
    { name: 'Güney Kore', capital: 'Seul', svg: wrap(`<rect width="90" height="60" fill="#fff"/><circle cx="45" cy="30" r="13" fill="#0047a0"/><path d="M32,30 A13,13 0 0,1 58,30 A6.5,6.5 0 0,1 45,30 A6.5,6.5 0 0,0 32,30 Z" fill="#cd2e3a"/><rect x="14" y="12" width="12" height="3" transform="rotate(-35 20 14)" fill="#111"/><rect x="64" y="12" width="12" height="3" transform="rotate(35 70 14)" fill="#111"/><rect x="14" y="44" width="12" height="3" transform="rotate(35 20 46)" fill="#111"/><rect x="64" y="44" width="12" height="3" transform="rotate(-35 70 46)" fill="#111"/>`) },
    { name: 'Mısır', capital: 'Kahire', svg: wrap(h3('#ce1126', '#fff', '#111') + `<polygon points="45,23 50,36 40,36" fill="#c09300"/>`) },
    { name: 'Fas', capital: 'Rabat', svg: wrap(`<rect width="90" height="60" fill="#c1272d"/>${star5(45, 30, 12, '#006233')}`) },
    { name: 'Çekya', capital: 'Prag', svg: wrap(h2('#fff', '#d7141a') + `<polygon points="0,0 42,30 0,60" fill="#11457e"/>`) },
    { name: 'Portekiz', capital: 'Lizbon', svg: wrap(`<rect width="36" height="60" fill="#006600"/><rect x="36" width="54" height="60" fill="#ff0000"/><circle cx="36" cy="30" r="11" fill="#ffdf00"/><rect x="32" y="25" width="8" height="10" rx="1" fill="#fff"/>`) },
    { name: 'Şili', capital: 'Santiago', svg: wrap(h2('#fff', '#d52b1e') + `<rect width="30" height="30" fill="#0039a6"/>${star5(15, 15, 7, '#fff')}`) },
    { name: 'Endonezya', capital: 'Cakarta', svg: wrap(h2('#ce1126', '#fff')) },
    { name: 'İran', capital: 'Tahran', svg: wrap(h3('#239f40', '#fff', '#da0000') + `<circle cx="45" cy="30" r="5" fill="#da0000"/>`) },
    { name: 'İzlanda', capital: 'Reykjavik', svg: wrap(nordic('#02529c', '#dc1e35', '#fff')) },
    { name: 'Estonya', capital: 'Tallinn', svg: wrap(h3('#0072ce', '#111', '#fff')) },
    { name: 'Letonya', capital: 'Riga', svg: wrap(`<rect width="90" height="60" fill="#9e3039"/><rect y="24" width="90" height="12" fill="#fff"/>`) },
    { name: 'Litvanya', capital: 'Vilnius', svg: wrap(h3('#fdb913', '#006a44', '#c1272d')) },
    { name: 'Nijerya', capital: 'Abuja', svg: wrap(v3('#008751', '#fff', '#008751')) },
    { name: 'Cezayir', capital: 'Cezayir', svg: wrap(`<rect width="45" height="60" fill="#006233"/><rect x="45" width="45" height="60" fill="#fff"/><circle cx="46" cy="30" r="13" fill="#d21034"/><circle cx="50" cy="30" r="10.5" fill="#fff"/>${star5(53, 30, 5.5, '#d21034')}`) },
    { name: 'Tunus', capital: 'Tunus', svg: wrap(`<rect width="90" height="60" fill="#e70013"/><circle cx="45" cy="30" r="15" fill="#fff"/><circle cx="45" cy="30" r="11" fill="#e70013"/><circle cx="48" cy="30" r="9" fill="#fff"/>${star5(51, 30, 5, '#e70013')}`) },
    { name: 'Tayland', capital: 'Bangkok', svg: wrap(`<rect width="90" height="60" fill="#a51931"/><rect y="10" width="90" height="40" fill="#f4f5f8"/><rect y="20" width="90" height="20" fill="#2d2a4a"/>`) },
    { name: 'Küba', capital: 'Havana', svg: wrap(`<rect width="90" height="60" fill="#002a8f"/><rect y="12" width="90" height="12" fill="#fff"/><rect y="36" width="90" height="12" fill="#fff"/><polygon points="0,0 44,30 0,60" fill="#cf142b"/>${star5(16, 30, 8, '#fff')}`) },
    { name: 'Peru', capital: 'Lima', svg: wrap(v3('#d91023', '#fff', '#d91023')) },
    { name: 'Pakistan', capital: 'İslamabad', svg: wrap(`<rect width="24" height="60" fill="#fff"/><rect x="24" width="66" height="60" fill="#01411c"/><circle cx="57" cy="30" r="14" fill="#fff"/><circle cx="61" cy="27" r="12" fill="#01411c"/>${star5(63, 25, 5, '#fff')}`) },
    { name: 'Güney Afrika', capital: 'Pretoria', svg: wrap(`<rect width="90" height="20" fill="#e03c31"/><rect y="40" width="90" height="20" fill="#001489"/><rect y="20" width="90" height="20" fill="#fff"/><polygon points="0,0 38,30 0,60" fill="#ffb81c"/><polygon points="0,6 31,30 0,54" fill="#111"/><path d="M0,10 L32,30 L90,30 M0,50 L32,30" stroke="#007749" stroke-width="10" fill="none"/>`) },
    { name: 'Avustralya', capital: 'Kanberra', svg: wrap(`<rect width="90" height="60" fill="#00008b"/><rect width="38" height="28" fill="#012169"/><path d="M0,0 L38,28 M38,0 L0,28" stroke="#fff" stroke-width="4.5"/><path d="M0,0 L38,28 M38,0 L0,28" stroke="#c8102e" stroke-width="2.2"/><rect x="16" width="6" height="28" fill="#fff"/><rect y="11" width="38" height="6" fill="#fff"/><rect x="17.5" width="3" height="28" fill="#c8102e"/><rect y="12.5" width="38" height="3" fill="#c8102e"/>${star5(19, 44, 6.5, '#fff')}${star5(66, 15, 3.5, '#fff')}${star5(56, 28, 3.5, '#fff')}${star5(75, 25, 3.5, '#fff')}${star5(66, 46, 3.5, '#fff')}`) },
    { name: 'Yeni Zelanda', capital: 'Wellington', svg: wrap(`<rect width="90" height="60" fill="#00247d"/><rect width="38" height="28" fill="#012169"/><path d="M0,0 L38,28 M38,0 L0,28" stroke="#fff" stroke-width="4.5"/><path d="M0,0 L38,28 M38,0 L0,28" stroke="#c8102e" stroke-width="2.2"/><rect x="16" width="6" height="28" fill="#fff"/><rect y="11" width="38" height="6" fill="#fff"/><rect x="17.5" width="3" height="28" fill="#c8102e"/><rect y="12.5" width="38" height="3" fill="#c8102e"/>${star5(65, 14, 4, '#cc142b')}${star5(55, 27, 3.5, '#cc142b')}${star5(75, 25, 3.5, '#cc142b')}${star5(65, 45, 4.5, '#cc142b')}`) },
    { name: 'Suudi Arabistan', capital: 'Riyad', svg: wrap(`<rect width="90" height="60" fill="#006c35"/><rect x="22" y="18" width="46" height="9" rx="3" fill="#fff"/><rect x="24" y="34" width="42" height="4" rx="2" fill="#fff"/>`) },
    { name: 'Birleşik Arap Emirlikleri', capital: 'Abu Dabi', svg: wrap(`<rect x="22" width="68" height="20" fill="#00732f"/><rect x="22" y="20" width="68" height="20" fill="#fff"/><rect x="22" y="40" width="68" height="20" fill="#111"/><rect width="22" height="60" fill="#ff0000"/>`) },
    { name: 'Katar', capital: 'Doha', svg: wrap(`<rect width="90" height="60" fill="#8d1b3d"/><polygon points="0,0 28,0 34,6 28,12 34,18 28,24 34,30 28,36 34,42 28,48 34,54 28,60 0,60" fill="#fff"/>`) },
    { name: 'Irak', capital: 'Bağdat', svg: wrap(h3('#ce1126', '#fff', '#111') + `<rect x="30" y="27" width="30" height="6" rx="2" fill="#007a3d"/>`) },
    { name: 'Suriye', capital: 'Şam', svg: wrap(h3('#ce1126', '#fff', '#111') + `${star5(33, 30, 5.5, '#007a3d')}${star5(57, 30, 5.5, '#007a3d')}`) },
    { name: 'Ürdün', capital: 'Amman', svg: wrap(h3('#111', '#fff', '#007a3d') + `<polygon points="0,0 44,30 0,60" fill="#ce1126"/>${star5(15, 30, 5.5, '#fff')}`) },
    { name: 'Lübnan', capital: 'Beyrut', svg: wrap(`<rect width="90" height="15" fill="#ee161f"/><rect y="15" width="90" height="30" fill="#fff"/><rect y="45" width="90" height="15" fill="#ee161f"/><polygon points="45,18 55,38 35,38" fill="#00a651"/><rect x="43" y="38" width="4" height="5" fill="#00a651"/>`) },
    { name: 'Gürcistan', capital: 'Tiflis', svg: wrap(`<rect width="90" height="60" fill="#fff"/><rect x="39" width="12" height="60" fill="#ff0000"/><rect y="24" width="90" height="12" fill="#ff0000"/><rect x="16" y="7" width="4" height="10" fill="#ff0000"/><rect x="13" y="10" width="10" height="4" fill="#ff0000"/><rect x="70" y="7" width="4" height="10" fill="#ff0000"/><rect x="67" y="10" width="10" height="4" fill="#ff0000"/><rect x="16" y="43" width="4" height="10" fill="#ff0000"/><rect x="13" y="46" width="10" height="4" fill="#ff0000"/><rect x="70" y="43" width="4" height="10" fill="#ff0000"/><rect x="67" y="46" width="10" height="4" fill="#ff0000"/>`) },
    { name: 'Kazakistan', capital: 'Astana', svg: wrap(`<rect width="90" height="60" fill="#00afca"/><circle cx="48" cy="27" r="10" fill="#fec50c"/><path d="M32 39 Q48 47 64 39" stroke="#fec50c" stroke-width="3" fill="none"/><rect x="7" y="6" width="5" height="48" fill="#fec50c"/>`) },
    { name: 'Özbekistan', capital: 'Taşkent', svg: wrap(`<rect width="90" height="19" fill="#0099b5"/><rect y="19" width="90" height="2" fill="#ce1126"/><rect y="21" width="90" height="18" fill="#fff"/><rect y="39" width="90" height="2" fill="#ce1126"/><rect y="41" width="90" height="19" fill="#1eb53a"/><circle cx="15" cy="10" r="6" fill="#fff"/><circle cx="17.5" cy="10" r="5" fill="#0099b5"/>${star5(28, 7, 2.2, '#fff')}${star5(35, 7, 2.2, '#fff')}${star5(28, 13, 2.2, '#fff')}${star5(35, 13, 2.2, '#fff')}`) },
    { name: 'Türkmenistan', capital: 'Aşkabat', svg: wrap(`<rect width="90" height="60" fill="#00843d"/><rect x="12" width="13" height="60" fill="#d22630"/><circle cx="18.5" cy="12" r="3" fill="#ffd100"/><circle cx="18.5" cy="24" r="3" fill="#ffd100"/><circle cx="18.5" cy="36" r="3" fill="#ffd100"/><circle cx="18.5" cy="48" r="3" fill="#ffd100"/><circle cx="42" cy="20" r="7" fill="#fff"/><circle cx="44" cy="18" r="6" fill="#00843d"/>${star5(32, 16, 2, '#fff')}${star5(32, 23, 2, '#fff')}`) },
    { name: 'Kırgızistan', capital: 'Bişkek', svg: wrap(`<rect width="90" height="60" fill="#e8112d"/><circle cx="45" cy="30" r="14" fill="#ffef00"/><circle cx="45" cy="30" r="9" fill="#e8112d"/><path d="M38 25 L52 35 M52 25 L38 35" stroke="#ffef00" stroke-width="2"/>`) },
    { name: 'Moğolistan', capital: 'Ulan Batur', svg: wrap(v3('#da2032', '#0066b3', '#da2032') + `<circle cx="15" cy="26" r="5" fill="#ffd900"/><rect x="11" y="33" width="8" height="10" fill="#ffd900"/>`) },
    { name: 'Vietnam', capital: 'Hanoi', svg: wrap(`<rect width="90" height="60" fill="#da251d"/>${star5(45, 30, 14, '#ffff00')}`) },
    { name: 'Malezya', capital: 'Kuala Lumpur', svg: wrap(`<rect width="90" height="60" fill="#fff"/>${[0,2,4,6,8,10,12].map(i=>`<rect y="${(i*60/14).toFixed(1)}" width="90" height="${(60/14).toFixed(1)}" fill="#cc0001"/>`).join('')}<rect width="42" height="32" fill="#010066"/><circle cx="18" cy="16" r="9" fill="#ffcc00"/><circle cx="21" cy="16" r="7.5" fill="#010066"/>${star5(28, 16, 6, '#ffcc00')}`) },
    { name: 'Singapur', capital: 'Singapur', svg: wrap(h2('#ef3340', '#fff') + `<circle cx="20" cy="15" r="9" fill="#fff"/><circle cx="23" cy="15" r="7.5" fill="#ef3340"/>${star5(30, 10, 2.2, '#fff')}${star5(34, 15, 2.2, '#fff')}${star5(29, 20, 2.2, '#fff')}`) },
    { name: 'Filipinler', capital: 'Manila', svg: wrap(h2('#0038a8', '#ce1126') + `<polygon points="0,0 40,30 0,60" fill="#fff"/><circle cx="16" cy="30" r="6" fill="#fcd116"/>${star5(7, 13, 3, '#fcd116')}${star5(7, 47, 3, '#fcd116')}${star5(31, 30, 3, '#fcd116')}`) },
    { name: 'Sırbistan', capital: 'Belgrad', svg: wrap(h3('#c6363c', '#0c4076', '#fff') + `<rect x="22" y="18" width="12" height="18" rx="4" fill="#fff" stroke="#edb92e" stroke-width="2"/>`) },
    { name: 'Hırvatistan', capital: 'Zagreb', svg: wrap(h3('#ff0000', '#fff', '#171796') + `<rect x="38" y="18" width="14" height="18" rx="3" fill="#ff0000" stroke="#fff" stroke-width="1.5"/>`) },
    { name: 'Bosna-Hersek', capital: 'Saraybosna', svg: wrap(`<rect width="90" height="60" fill="#002395"/><polygon points="22,0 74,0 74,60" fill="#fecb00"/>${[8,18,28,38,48].map((y,idx)=>star5(22+idx*9, y, 4.2, '#fff')).join('')}`) },
    { name: 'Arnavutluk', capital: 'Tiran', svg: wrap(`<rect width="90" height="60" fill="#e41e20"/><polygon points="45,14 55,28 50,45 40,45 35,28" fill="#111"/><polygon points="32,22 45,28 58,22 54,32 45,35 36,32" fill="#111"/>`) },
    { name: 'Kuzey Makedonya', capital: 'Üsküp', svg: wrap(`<rect width="90" height="60" fill="#d20000"/><polygon points="0,0 14,0 45,30" fill="#ffe600"/><polygon points="76,0 90,0 45,30" fill="#ffe600"/><polygon points="0,60 14,60 45,30" fill="#ffe600"/><polygon points="76,60 90,60 45,30" fill="#ffe600"/><rect x="41" width="8" height="60" fill="#ffe600"/><rect y="26" width="90" height="8" fill="#ffe600"/><circle cx="45" cy="30" r="10" fill="#ffe600" stroke="#d20000" stroke-width="2"/>`) },
    { name: 'Slovakya', capital: 'Bratislava', svg: wrap(h3('#fff', '#0b4ea2', '#ee1c25') + `<rect x="20" y="18" width="14" height="18" rx="5" fill="#ee1c25" stroke="#fff" stroke-width="1.5"/><rect x="25.5" y="21" width="3" height="12" fill="#fff"/><rect x="23" y="24" width="8" height="2.5" fill="#fff"/>`) },
    { name: 'Slovenya', capital: 'Ljubljana', svg: wrap(h3('#fff', '#005da4', '#ed1c24') + `<rect x="18" y="12" width="12" height="14" rx="4" fill="#005da4" stroke="#ed1c24" stroke-width="1.5"/><polygon points="19,24 24,18 29,24" fill="#fff"/>`) },
    { name: 'Venezuela', capital: 'Caracas', svg: wrap(h3('#ffcc00', '#00247d', '#cf142b') + `${[32,38,45,52,58].map((x,k)=>star5(x, 30 - Math.sin(k*0.78)*4, 2.3, '#fff')).join('')}`) },
    { name: 'Uruguay', capital: 'Montevideo', svg: wrap(`<rect width="90" height="60" fill="#fff"/>${[1,3,5,7].map(i=>`<rect y="${(i*60/9).toFixed(1)}" width="90" height="${(60/9).toFixed(1)}" fill="#0038a8"/>`).join('')}<rect width="34" height="33.3" fill="#fff"/><circle cx="17" cy="17" r="7" fill="#fcd116"/>`) },
  ];
})();
