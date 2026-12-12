/*
 * Tek tip çizgi ikon seti (Lucide tabanlı, ISC lisansı, 24x24, stroke).
 * Arayüzde emoji yerine kullanılır; renk `currentColor` ile metinden gelir.
 */
(function () {
  const P = {
    games: '<line x1="6" x2="10" y1="11" y2="11"/><line x1="8" x2="8" y1="9" y2="13"/><line x1="15" x2="15.01" y1="12" y2="12"/><line x1="18" x2="18.01" y1="10" y2="10"/><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z"/>',
    trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    sliders: '<line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    back: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    next: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    pause: '<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>',
    hint: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/>',
    reset: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    reload: '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
    skip: '<polygon points="5 4 15 12 5 20 5 4"/><line x1="19" x2="19" y1="5" y2="19"/>',
    shuffle: '<path d="m18 14 4 4-4 4"/><path d="m18 2 4 4-4 4"/><path d="M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22"/><path d="M2 6h1.972a4 4 0 0 1 3.6 2.2"/><path d="M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
    home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
    flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    calc: '<rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="16" x2="16" y1="14" y2="18"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/>',
    gem: '<path d="M6 3h12l4 6-10 13L2 9Z"/><path d="M11 3 8 9l4 13 4-13-3-6"/><path d="M2 9h20"/>',
    wheel: '<path d="M10.1 2.182a10 10 0 0 1 3.8 0"/><path d="M13.9 21.818a10 10 0 0 1-3.8 0"/><path d="M17.609 3.721a10 10 0 0 1 2.69 2.7"/><path d="M2.182 13.9a10 10 0 0 1 0-3.8"/><path d="M20.279 17.609a10 10 0 0 1-2.7 2.69"/><path d="M21.818 10.1a10 10 0 0 1 0 3.8"/><path d="M3.721 6.391a10 10 0 0 1 2.7-2.69"/><path d="M6.391 20.279a10 10 0 0 1-2.69-2.7"/><path d="M9.5 16 12 8l2.5 8"/><path d="M10.3 13.5h3.4"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    gallows: '<path d="M3 22h10"/><path d="M6 22V3h10v3"/><circle cx="16" cy="9" r="3"/><path d="M16 12v5"/><path d="m13.5 15 2.5-1.5 2.5 1.5"/>',
    grid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
    ban: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
    hourglass: '<path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/>',
    toggle: '<rect width="20" height="12" x="2" y="6" rx="6" ry="6"/><circle cx="8" cy="12" r="2"/>',
    puzzle: '<path d="M15.39 4.39a1 1 0 0 0 1.68-.474 2.5 2.5 0 1 1 3.014 3.015 1 1 0 0 0-.474 1.68l1.683 1.682a2.414 2.414 0 0 1 0 3.414L19.61 15.39a1 1 0 0 1-1.68-.474 2.5 2.5 0 1 0-3.014 3.015 1 1 0 0 1 .474 1.68l-1.683 1.682a2.414 2.414 0 0 1-3.414 0L8.61 19.61a1 1 0 0 0-1.68.474 2.5 2.5 0 1 1-3.014-3.015 1 1 0 0 0 .474-1.68l-1.683-1.682a2.414 2.414 0 0 1 0-3.414L4.39 8.61a1 1 0 0 1 1.68.474 2.5 2.5 0 1 0 3.014-3.015 1 1 0 0 1-.474-1.68l1.683-1.682a2.414 2.414 0 0 1 3.414 0z"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
    star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
    crown: '<path d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z"/><path d="M5 21h14"/>',
    zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
    buoy: '<circle cx="12" cy="12" r="10"/><path d="m4.93 4.93 4.24 4.24"/><path d="m14.83 9.17 4.24-4.24"/><path d="m14.83 14.83 4.24 4.24"/><path d="m9.17 14.83-4.24 4.24"/><circle cx="12" cy="12" r="4"/>',
    coins: '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/><path d="m16.71 13.88.7.71-2.82 2.82"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    pencil: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>',
    eraser: '<path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>',
    mathdoku: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 12h18"/><path d="M12 3v18"/><path d="M7.5 6v3"/><path d="M6 7.5h3"/><path d="M15 16.5h3"/>',
    swords: '<polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" x2="19" y1="19" y2="13"/><line x1="16" x2="20" y1="16" y2="20"/><line x1="19" x2="21" y1="21" y2="19"/><polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5"/><line x1="5" x2="9" y1="14" y2="18"/><line x1="7" x2="4" y1="17" y2="20"/><line x1="3" x2="5" y1="19" y2="21"/>',
    castle: '<path d="M22 20v-9H2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2Z"/><path d="M18 11V4H6v7"/><path d="M15 22v-4a3 3 0 0 0-3-3a3 3 0 0 0-3 3v4"/><path d="M22 11V9"/><path d="M2 11V9"/><path d="M6 4V2"/><path d="M18 4V2"/><path d="M10 4V2"/><path d="M14 4V2"/>',
    wifi: '<path d="M12 20h.01"/><path d="M2 8.82a15 15 0 0 1 20 0"/><path d="M5 12.859a10 10 0 0 1 14 0"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    chess: '<path d="M12 2v4"/><path d="M10 4h4"/><path d="M8 9c0-2 1.8-3 4-3s4 1 4 3c0 1.4-.9 2.4-1.5 3.2L16 17H8l1.5-4.8C8.9 11.4 8 10.4 8 9z"/><path d="M6 21h12"/><path d="M7 17h10l1 4H6l1-4z"/>',
    dice: '<rect width="18" height="18" x="3" y="3" rx="3"/><circle cx="8.5" cy="8.5" r="1" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1" fill="currentColor"/>',
    palette: '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  };

  const GAME = {
    passaparola: 'wheel', quiz: 'help', millionaire: 'gem', truefalse: 'toggle', wordgame: 'puzzle', wordchain: 'link',
    flags: 'globe', hangman: 'gallows', wordle: 'grid', math: 'calc', mathdoku: 'mathdoku', taboo: 'ban', timeline: 'hourglass',
    conquer: 'castle', chess: 'chess', backgammon: 'dice', drawguess: 'palette',
    trivia_duel: 'swords', math_duel: 'calc', flags_duel: 'globe', hangman_duel: 'gallows', passaparola_duel: 'wheel',
  };

  const ACH = {
    member_club: 'shield', first_game: 'target', games_10: 'games', games_25: 'flame', explorer: 'compass',
    all_games: 'star', win_streak_3: 'zap', score_1000: 'gem', score_5000: 'crown', pp_master: 'wheel',
    quiz_ace: 'help', millionaire_safe: 'buoy', millionaire_win: 'coins', wordle_fast: 'grid', math_wiz: 'calc',
    mathdoku_pro: 'mathdoku', flags_pro: 'flag', chess_win: 'chess', backgammon_win: 'dice', board_master: 'trophy',
  };

  function svg(name, size = 20, sw = 1.75) {
    const body = P[name] || P.star;
    return `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  const GAME_SVG = {
    passaparola: `
      <g class="gi-spin">
        <circle cx="24" cy="24" r="17" stroke="currentColor" stroke-width="2" stroke-opacity=".35" stroke-dasharray="3 3"/>
        <circle cx="24" cy="7" r="3.4" fill="#C7FF4D"/>
        <circle cx="36" cy="12" r="3" fill="#3DD68C"/>
        <circle cx="41" cy="24" r="3" fill="#F59E0B"/>
        <circle cx="36" cy="36" r="3" fill="#38BDF8"/>
        <circle cx="24" cy="41" r="3" fill="#A855F7"/>
        <circle cx="12" cy="36" r="3" fill="#FF5A6A"/>
        <circle cx="7" cy="24" r="3" fill="#F59E0B"/>
        <circle cx="12" cy="12" r="3" fill="#3DD68C"/>
      </g>
      <circle cx="24" cy="24" r="10.5" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="2"/>
      <path d="M20.5 29 24 19l3.5 10M21.8 26h4.4" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      <polygon points="24,1.5 21.5,5.5 26.5,5.5" fill="#F59E0B"/>`,

    quiz: `
      <rect x="6" y="7" width="32" height="27" rx="8" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="2.2"/>
      <path d="M14 34v7l7-7" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>
      <g class="gi-pulse">
        <path d="M18.5 17.2a4.3 4.3 0 0 1 8.4 1.3c0 2.6-4.1 3.3-4.1 5.6" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="22.8" cy="28.3" r="1.7" fill="#C7FF4D"/>
        <path d="m39 8 1 2.2L42.2 11l-2.2 1-1 2.2-1-2.2-2.2-1 2.2-.8Z" fill="#F5B544"/>
      </g>`,

    millionaire: `
      <g class="gi-pulse">
        <polygon points="14,10 34,10 42,20 24,40 6,20" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M6 20h36M14 10l4 10 6 20 6-20 4-10" stroke="#FFFFFF" stroke-opacity=".55" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M21 20h6M21 24h5M23 16v13" stroke="#FDE047" stroke-width="2.3" stroke-linecap="round"/>
      </g>
      <circle cx="9" cy="10" r="1.8" fill="#FDE047"/>
      <circle cx="39" cy="10" r="1.8" fill="#38BDF8"/>`,

    truefalse: `
      <rect x="5" y="10" width="17" height="24" rx="5" fill="#3DD68C" fill-opacity=".24" stroke="#3DD68C" stroke-width="2"/>
      <path d="m10 22.5 2.7 2.8 5.3-5.6" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="26" y="14" width="17" height="24" rx="5" fill="#FF5A6A" fill-opacity=".24" stroke="#FF5A6A" stroke-width="2"/>
      <path d="m31.5 22.5 6 6m0-6-6 6" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>
      <g class="gi-swing">
        <path d="M25.5 6 20 18h5.5L22.5 30l9-13.5h-5.5Z" fill="#FDE047" stroke="#0B0E17" stroke-width="1.2" stroke-linejoin="round"/>
      </g>`,

    wordgame: `
      <g class="gi-float">
        <rect x="5" y="15" width="13" height="15" rx="3.5" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="2"/>
        <path d="M9.5 19.5v6M13.5 19.5l-3.5 3 3.5 3" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
      <rect x="17.5" y="9" width="13" height="15" rx="3.5" fill="#C7FF4D" fill-opacity=".28" stroke="#C7FF4D" stroke-width="2"/>
      <path d="M26 13.5h-4v6h4M22 16.5h3.2" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <g class="gi-float">
        <rect x="30" y="18" width="13" height="15" rx="3.5" fill="#38BDF8" fill-opacity=".25" stroke="#38BDF8" stroke-width="2"/>
        <path d="M34.5 22.5v6h4.2" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
      <path d="M10 38h28" stroke="currentColor" stroke-opacity=".45" stroke-width="2.2" stroke-linecap="round"/>`,

    wordchain: `
      <g class="gi-swing">
        <rect x="5" y="17" width="17" height="11" rx="5.5" transform="rotate(-24 13.5 22.5)" fill="currentColor" fill-opacity=".2" stroke="#38BDF8" stroke-width="2.6"/>
        <rect x="26" y="20" width="17" height="11" rx="5.5" transform="rotate(-24 34.5 25.5)" fill="#C7FF4D" fill-opacity=".22" stroke="#C7FF4D" stroke-width="2.6"/>
        <path d="M18 26.5 30 21.5" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="round"/>
      </g>
      <circle cx="10" cy="11" r="4.5" fill="#38BDF8"/>
      <circle cx="38" cy="37" r="4.5" fill="#C7FF4D"/>`,

    flags: `
      <circle cx="17" cy="31" r="10" fill="#38BDF8" fill-opacity=".2" stroke="#38BDF8" stroke-width="2"/>
      <path d="M17 21a14 14 0 0 1 0 20M17 21a14 14 0 0 0 0 20M7.5 31h19" stroke="#38BDF8" stroke-opacity=".7" stroke-width="1.5"/>
      <line x1="21" y1="7" x2="21" y2="39" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>
      <g class="gi-wave">
        <path d="M21 8.5c5.5-2.5 10.5 2.5 17 0v14c-6.5 2.5-11.5-2.5-17 0Z" fill="#EF4444" stroke="#FCA5A5" stroke-width="1.6" stroke-linejoin="round"/>
        <circle cx="29" cy="15.5" r="2.6" fill="#FFFFFF"/>
      </g>`,

    hangman: `
      <path d="M8 41h16M14 41V8h18v5" stroke="#94A3B8" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      <g class="gi-swing" style="transform-origin:32px 13px">
        <line x1="32" y1="13" x2="32" y2="17.5" stroke="#F5B544" stroke-width="2"/>
        <circle cx="32" cy="21" r="3.6" fill="currentColor" fill-opacity=".25" stroke="#FFFFFF" stroke-width="2.2"/>
        <path d="M32 24.6v7.4m0-5.4-4 3m4-3 4 3m-4 2.4-3.2 4.5m3.2-4.5 3.2 4.5" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>
      </g>
      <path d="M22 41h4M29 41h4M36 41h4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>`,

    wordle: `
      <rect x="6" y="6" width="10.5" height="10.5" rx="2.5" fill="#2F9E5B"/>
      <rect x="18.7" y="6" width="10.5" height="10.5" rx="2.5" fill="#334155"/>
      <rect x="31.5" y="6" width="10.5" height="10.5" rx="2.5" fill="#C9A227"/>
      <rect x="6" y="18.7" width="10.5" height="10.5" rx="2.5" fill="#C9A227"/>
      <g class="gi-flip">
        <rect x="18.7" y="18.7" width="10.5" height="10.5" rx="2.5" fill="#2F9E5B" stroke="#C7FF4D" stroke-width="1.6"/>
        <path d="M22 26.5 24 21l2 5.5M22.7 24.6h2.6" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
      <rect x="31.5" y="18.7" width="10.5" height="10.5" rx="2.5" fill="#2F9E5B"/>
      <rect x="6" y="31.5" width="10.5" height="10.5" rx="2.5" fill="#2F9E5B"/>
      <rect x="18.7" y="31.5" width="10.5" height="10.5" rx="2.5" fill="#2F9E5B"/>
      <rect x="31.5" y="31.5" width="10.5" height="10.5" rx="2.5" fill="#334155"/>`,

    math: `
      <rect x="6" y="6" width="16.5" height="16.5" rx="4.5" fill="#38BDF8" fill-opacity=".24" stroke="#38BDF8" stroke-width="2"/>
      <rect x="25.5" y="6" width="16.5" height="16.5" rx="4.5" fill="#A855F7" fill-opacity=".24" stroke="#A855F7" stroke-width="2"/>
      <rect x="6" y="25.5" width="16.5" height="16.5" rx="4.5" fill="#F59E0B" fill-opacity=".24" stroke="#F59E0B" stroke-width="2"/>
      <rect x="25.5" y="25.5" width="16.5" height="16.5" rx="4.5" fill="#3DD68C" fill-opacity=".24" stroke="#3DD68C" stroke-width="2"/>
      <g class="gi-pulse">
        <path d="M14.2 10.5v7.5M10.5 14.2h7.5" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M30 14.2h7.5" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>
        <path d="m11.2 30.8 6 6m0-6-6 6" stroke="#FFFFFF" stroke-width="2.3" stroke-linecap="round"/>
        <path d="M30 33.8h7.5" stroke="#FFFFFF" stroke-width="2.3" stroke-linecap="round"/>
        <circle cx="33.8" cy="30.2" r="1.4" fill="#FFFFFF"/>
        <circle cx="33.8" cy="37.4" r="1.4" fill="#FFFFFF"/>
      </g>`,

    mathdoku: `
      <rect x="6" y="6" width="36" height="36" rx="5" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-width="2.2"/>
      <path d="M18 6v36M30 6v36M6 18h36M6 30h36" stroke="#FFFFFF" stroke-opacity=".32" stroke-width="1.3"/>
      <path d="M6 18h12v12H6M18 6v12h24" stroke="#C7FF4D" stroke-width="2.4" stroke-linejoin="round"/>
      <g class="gi-pulse">
        <rect x="19.5" y="19.5" width="9" height="9" rx="2" fill="#C7FF4D" fill-opacity=".35"/>
        <path d="M24 21v6M21 24h6" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>
      </g>
      <circle cx="11.5" cy="11.5" r="2.2" fill="#38BDF8"/>
      <circle cx="36" cy="36" r="2.2" fill="#F59E0B"/>`,

    taboo: `
      <rect x="7" y="8" width="26" height="22" rx="6" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="2"/>
      <path d="M13 15h14M13 20h10" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
      <g class="gi-swing">
        <circle cx="31" cy="29" r="11" fill="#0B0E17" stroke="#FF5A6A" stroke-width="3"/>
        <line x1="23.5" y1="21.5" x2="38.5" y2="36.5" stroke="#FF5A6A" stroke-width="3" stroke-linecap="round"/>
      </g>`,

    timeline: `
      <path d="M13 7h22M13 35h22" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M16 7c0 8 8 10 8 14s-8 6-8 14h16c0-8-8-10-8-14s8-6 8-14Z" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>
      <g class="gi-pulse">
        <path d="M19 32.5h10l-5-5Z" fill="#F5B544"/>
        <line x1="24" y1="21" x2="24" y2="27" stroke="#F5B544" stroke-width="2" stroke-linecap="round"/>
      </g>
      <path d="M8 42h32" stroke="#38BDF8" stroke-width="2" stroke-linecap="round"/>
      <circle cx="14" cy="42" r="2.3" fill="#C7FF4D"/>
      <circle cx="24" cy="42" r="2.3" fill="#38BDF8"/>
      <circle cx="34" cy="42" r="2.3" fill="#F5B544"/>`,

    conquer: `
      <circle cx="24" cy="27" r="14" fill="#0EA5E9" fill-opacity=".22" stroke="#38BDF8" stroke-width="2.2"/>
      <path d="M14 23c3-2 7-1 8 2s-2 5 1 7 5 1 8-2M26 15c2 2 5 3 7 1" stroke="#3DD68C" stroke-width="3" stroke-linecap="round"/>
      <g class="gi-float">
        <line x1="24" y1="6" x2="24" y2="24" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M24 7.5 36.5 11.5 24 16Z" fill="#F5B544" stroke="#FDE047" stroke-width="1.3" stroke-linejoin="round"/>
        <circle cx="24" cy="25" r="2.4" fill="#C7FF4D"/>
      </g>`,

    drawguess: `
      <path d="M23 8C13.5 8 7 14.5 7 23.5c0 8.2 6.2 14.5 14.2 14.5 1.8 0 3-.9 3-2.5 0-1.1-.6-1.9-.6-3 0-1.5 1.2-2.6 2.8-2.6h3.2c5.4 0 9.4-3.7 9.4-8.8C39 13.6 32 8 23 8Z" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="2.2"/>
      <circle cx="14.5" cy="19.5" r="2.4" fill="#FF5A6A"/>
      <circle cx="19" cy="14" r="2.4" fill="#F5B544"/>
      <circle cx="26.5" cy="14" r="2.4" fill="#38BDF8"/>
      <circle cx="15" cy="27" r="2.4" fill="#3DD68C"/>
      <g class="gi-draw">
        <path d="m28 38 11.5-11.5a2.4 2.4 0 0 0-3.4-3.4L24.6 34.6 23 39.5Z" fill="#FDE047" stroke="#0B0E17" stroke-width="1.4" stroke-linejoin="round"/>
      </g>`,

    chess: `
      <rect x="8" y="34" width="32" height="6" rx="2.5" fill="currentColor" fill-opacity=".28" stroke="currentColor" stroke-width="2"/>
      <g class="gi-float">
        <path d="M15 34c1-6 4.5-9.5 6.5-12-3 .5-5.5 2-7.5 1-1.5-.8-1-3 .5-4.5l4-3.5 1.5-4 4 2c4.5.8 8 4.2 8.5 9 .5 4.8-1.5 9-3.5 12Z" fill="#F8FAFC" stroke="#1E293B" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="20.5" cy="16.5" r="1.3" fill="#0F172A"/>
        <circle cx="34" cy="10" r="2.5" fill="#C7FF4D"/>
      </g>`,

    backgammon: `
      <rect x="6" y="7" width="36" height="34" rx="5" fill="#78350F" fill-opacity=".42" stroke="#F59E0B" stroke-width="2"/>
      <polygon points="10,9 15,21 20,9" fill="#F59E0B" fill-opacity=".55"/>
      <polygon points="28,9 33,21 38,9" fill="#FDE68A" fill-opacity=".45"/>
      <circle cx="15" cy="34" r="4" fill="#F8FAFC" stroke="#1E293B" stroke-width="1.5"/>
      <g class="gi-swing">
        <rect x="14" y="15" width="13.5" height="13.5" rx="3.2" transform="rotate(-12 20.7 21.7)" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.6"/>
        <circle cx="18" cy="19" r="1.2" fill="#0F172A"/>
        <circle cx="23.5" cy="24.5" r="1.2" fill="#0F172A"/>
        <circle cx="20.7" cy="21.7" r="1.2" fill="#0F172A"/>
        <rect x="24" y="21" width="13.5" height="13.5" rx="3.2" transform="rotate(14 30.7 27.7)" fill="#FDE68A" stroke="#78350F" stroke-width="1.6"/>
        <circle cx="28" cy="25" r="1.2" fill="#78350F"/>
        <circle cx="33.5" cy="25" r="1.2" fill="#78350F"/>
        <circle cx="28" cy="30.5" r="1.2" fill="#78350F"/>
        <circle cx="33.5" cy="30.5" r="1.2" fill="#78350F"/>
      </g>`,
  };

  GAME_SVG.trivia_duel = GAME_SVG.quiz;
  GAME_SVG.math_duel = GAME_SVG.math;
  GAME_SVG.flags_duel = GAME_SVG.flags;
  GAME_SVG.hangman_duel = GAME_SVG.hangman;
  GAME_SVG.passaparola_duel = GAME_SVG.passaparola;

  window.Icons = {
    svg,
    game: (id, size = 38) => {
      const body = GAME_SVG[id];
      if (!body) return svg(GAME[id] || 'games', size);
      return `<svg class="ic game-emblem" width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" aria-hidden="true">${body}</svg>`;
    },
    ach: (id, size) => svg(ACH[id] || 'award', size),
  };
})();
