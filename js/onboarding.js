// onboarding: install, letter, sorting
(function () {
  'use strict';
  const BG = window.BG;
  const esc = BG.esc;

  /* ───────────── shared bits ───────────── */
  let timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

  // Dev-only preview of inner states: #…&obstep=<step> (applied once per page load, harmless otherwise).
  let devUsed = false;
  const devStep = () => {
    if (devUsed) return null;
    const s = new URLSearchParams(location.hash.slice(1)).get('obstep');
    if (s) devUsed = true;
    return s;
  };

  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // Floating Great-Hall candles (decorative)
  const CANDLES = [
    { x: 6, y: 34, s: 0.9, d: 0 }, { x: 19, y: 88, s: 0.7, d: -2.1 }, { x: 29, y: 14, s: 0.6, d: -4.2 },
    { x: 71, y: 74, s: 0.75, d: -1.2 }, { x: 83, y: 22, s: 0.95, d: -3.3 }, { x: 94, y: 100, s: 0.65, d: -5 },
  ];
  const candlesHTML = () => `<div class="ob-candles" aria-hidden="true">${CANDLES.map((c) =>
    `<span class="ob-candle" style="--x:${c.x}%;--y:${c.y}px;--s:${c.s};--d:${c.d}s"></span>`).join('')}</div>`;

  /* ═════════════════════ 1. INSTALL ═════════════════════ */
  const SHARE_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 9.5H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1.5"/><path d="M12 15V2.5"/><path d="M8.2 6.2 12 2.5l3.8 3.7"/></svg>`;
  const PLUS_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>`;

  BG.views.install = {
    render() {
      return `<div class="ins-wrap">
        ${candlesHTML()}
        <header class="ins-hero">
          <div class="ins-icon"><img src="icon-180.png" alt="Befo Gymo" width="92" height="92"></div>
          <h1 class="title xl">Befo Gymo</h1>
          <p class="ins-tag">Sana özel büyülü bir antrenman defteri 💛</p>
        </header>

        <section class="card ins-card">
          <div class="ins-head"><span>✦</span> Büyüyü başlatmak için <span>✦</span></div>
          <ol class="ins-steps">
            <li>
              <div class="ins-ill ins-ill-bar" aria-hidden="true">
                <i class="n">1</i>
                <div class="ins-url"><b></b></div>
                <div class="ins-bar"><span>‹</span><span class="share">${SHARE_SVG}</span><span class="dots">•••</span></div>
              </div>
              <div class="ins-txt"><b>Paylaş düğmesine dokun</b>
                <span>Safari’nin alt çubuğunda, kare ve yukarı ok. Görmüyorsan önce <b>•••</b> düğmesine bas.</span></div>
            </li>
            <li>
              <div class="ins-ill ins-ill-sheet" aria-hidden="true">
                <i class="n">2</i>
                <div class="r dim"><span>Yer İşareti Ekle</span><em>☆</em></div>
                <div class="r hl"><span>Ana Ekrana Ekle</span>${PLUS_SVG}</div>
              </div>
              <div class="ins-txt"><b>“Ana Ekrana Ekle”yi seç</b>
                <span>Listeyi biraz kaydır, sonra sağ üstteki <b>Ekle</b>’ye dokun.</span></div>
            </li>
            <li>
              <div class="ins-ill ins-ill-home" aria-hidden="true">
                <i class="n">3</i>
                <div class="app"><img src="icon-180.png" alt=""><span>Befo Gymo</span></div>
              </div>
              <div class="ins-txt"><b>Ana ekrandan aç</b>
                <span>Befo Gymo ikonuna dokun, şatonun kapısı açılsın ✨</span></div>
            </li>
          </ol>
        </section>

        <p class="ins-why"><span class="w">🔮</span><span><b>Neden?</b> iPhone, Safari ile ana ekrandaki uygulamanın verilerini ayrı tutar. Büyü ana ekrandan başlar ve ilerlemen orada saklanır.</span></p>

        <div class="ins-skip"><button type="button" class="btn-link" data-action="ob-skip-install">Yine de tarayıcıda devam et</button></div>
      </div>`;
    },
  };

  BG.actions['ob-skip-install'] = () => {
    try { sessionStorage.setItem('bg-skip-install', '1'); } catch (e) {}
    BG.go(BG.startView() === 'install' ? 'letter' : BG.startView());
  };

  /* ═════════════════════ 2. LETTER ═════════════════════ */
  let letterOpened = false;

  const CREST_SVG = `<svg viewBox="0 0 48 56" aria-hidden="true">
    <defs><clipPath id="obShield"><path d="M24 3 44 9v17c0 13-9 22-20 27C13 48 4 39 4 26V9Z"/></clipPath></defs>
    <g clip-path="url(#obShield)">
      <rect x="0" y="0" width="24" height="28" fill="#740001"/><rect x="24" y="0" width="24" height="28" fill="#1a472a"/>
      <rect x="0" y="28" width="24" height="30" fill="#ecb939"/><rect x="24" y="28" width="24" height="30" fill="#0e1a40"/>
      <path d="M24 0v58M0 28h48" stroke="#c9a14a" stroke-width="3"/>
    </g>
    <path d="M24 3 44 9v17c0 13-9 22-20 27C13 48 4 39 4 26V9Z" fill="none" stroke="#b98a2e" stroke-width="2.4"/>
    <circle cx="24" cy="28" r="9" fill="#f3e6c6" stroke="#b98a2e" stroke-width="1.6"/>
    <path d="M24 33.5s-5.2-3.2-5.2-6.6a2.9 2.9 0 0 1 5.2-1.8 2.9 2.9 0 0 1 5.2 1.8c0 3.4-5.2 6.6-5.2 6.6Z" fill="#c0283c"/>
  </svg>`;

  const sealHTML = (cls) => `<span class="ob-seal ${cls || ''}" aria-hidden="true"><span class="h l"><i>♥</i></span><span class="h r"><i>♥</i></span></span>`;

  function letterHTML() {
    const L = BG.LETTER;
    const name = BG.name();
    const fill = (s) => esc(String(s || '').replace(/\{name\}/g, name));
    return `<article class="lt-letter">
      <div class="lt-crest">${CREST_SVG}</div>
      <div class="lt-school">${fill(L.school)}</div>
      <div class="lt-orn" aria-hidden="true"><i></i><span>✦ ♥ ✦</span><i></i></div>
      <p class="lt-greet">${fill(L.greeting)}</p>
      ${(L.body || []).map((p) => `<p class="lt-p">${fill(p)}</p>`).join('')}
      <div class="lt-sign">
        <p class="lt-closing">${fill(L.closing)}</p>
        <p class="lt-signer">${fill(L.signer)}</p>
        <svg class="lt-flourish" viewBox="0 0 160 20" aria-hidden="true"><path d="M4 14c22-10 40 6 60-2s28-10 44-4 24 6 48-6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
      </div>
      ${sealHTML('lt-mini')}
    </article>
    <div class="lt-actions"><button type="button" class="btn block big" data-action="ob-letter-done">Şapkayı Tak 🎩</button></div>`;
  }

  BG.views.letter = {
    render() {
      letterOpened = false;
      const name = esc(BG.name());
      return `<div class="lt-scene">
        ${candlesHTML()}
        <div class="lt-stage">
          <p class="lt-kicker">Bir baykuş sana mektup getirdi 🦉</p>
          <div class="lt-glow" aria-hidden="true"></div>
          <div class="lt-env" data-action="ob-open-seal" role="button" aria-label="Mührü kır ve mektubu aç">
            <div class="lt-env-back"></div>
            <div class="lt-env-paper"><i></i><i></i><i></i></div>
            <div class="lt-env-front"><span class="lt-addr">Sayın ${name}<br><small>Spor Çantasının Yanındaki Oda</small></span></div>
            <div class="lt-env-flap"></div>
            ${sealHTML('lt-seal')}
          </div>
          <p class="lt-hint"><span>Mühre dokun</span></p>
        </div>
        <div class="lt-out"></div>
      </div>`;
    },
    mount(root) {
      const d = devStep();
      if (d === 'open') { letterOpened = true; showLetter(root, true); }
      else if (d === 'opening') { letterOpened = true; root.querySelector('.lt-scene').classList.add('is-opening'); }
    },
    unmount() { clearTimers(); },
  };

  function showLetter(root, instant) {
    const scene = root.querySelector('.lt-scene');
    if (!scene) return;
    scene.querySelector('.lt-out').innerHTML = letterHTML();
    scene.classList.add('is-open');
    if (instant) scene.classList.add('instant');
  }

  BG.actions['ob-open-seal'] = () => {
    if (letterOpened) return;
    letterOpened = true;
    const root = document.getElementById('app');
    const scene = root.querySelector('.lt-scene');
    const seal = scene.querySelector('.lt-seal');
    BG.chime('tap');
    BG.burst(seal, 'hearts');
    later(() => BG.burst(seal, 'sparkles'), 160);
    scene.classList.add('is-opening');
    later(() => { if (BG.view === 'letter') { showLetter(root); window.scrollTo(0, 0); } }, 1150);
  };

  BG.actions['ob-letter-done'] = () => {
    BG.S.letterSeen = true;
    BG.save();
    BG.go(BG.S.profile ? 'home' : 'sorting');
  };

  /* ═════════════════════ 3. SORTING ═════════════════════ */
  const QUESTIONS = [
    { q: 'Spor salonuna adım attın. İlk ne yaparsın?', a: [
      { h: 'gryffindor', e: '🔥', t: 'Kimsenin yaklaşmaya cesaret edemediği en ağır bara yürürüm' },
      { h: 'slytherin', e: '😏', t: 'Aynada kendime bakar, bugün kıracağım rekoru seçerim' },
      { h: 'ravenclaw', e: '📜', t: 'Programımı açar, setleri ve kiloları tek tek planlarım' },
      { h: 'hufflepuff', e: '🤗', t: 'Herkese selam verir, antrenman arkadaşımın suyunu da doldururum' },
    ] },
    { q: 'Hangi büyülü yaratık antrenman partnerin olsun?', a: [
      { h: 'gryffindor', e: '🪶', t: 'Bir hipogrif: gururlu, korkusuz, gökyüzüne meydan okur' },
      { h: 'slytherin', e: '🐉', t: 'Bir ejderha: güçlü, ihtişamlı, hazinesini kimseye kaptırmaz' },
      { h: 'ravenclaw', e: '🦉', t: 'Bilge bir baykuş: her şeyi bilir, yolunu asla kaybetmez' },
      { h: 'hufflepuff', e: '🌿', t: 'Bir Bowtruckle: minicik ama dostuna ömür boyu sadık' },
    ] },
    { q: 'Antrenmandan önce hangi iksiri içerdin?', a: [
      { h: 'gryffindor', e: '🍀', t: 'Felix Felicis: şansı yanıma alır, en zor seti denerim' },
      { h: 'slytherin', e: '🧪', t: 'Çok Özlü İksir: salonun en güçlüsünün yerine geçer, tahtını alırım' },
      { h: 'ravenclaw', e: '🧠', t: 'Akıl Bileyici İksir: her hareketin bilimini çözerim' },
      { h: 'hufflepuff', e: '🍺', t: 'Kaymaklı Birra: herkese birer bardak ısmarlarım, birlikte içeriz' },
    ] },
    { q: 'Barbell iyice ağırlaştı, son tekrar kaldı. Ne yaparsın?', a: [
      { h: 'gryffindor', e: '💥', t: 'Dişimi sıkar, “Bir tane daha!” diye bağırır ve kaldırırım' },
      { h: 'slytherin', e: '👑', t: 'Bırakmam. Bugün rekor kıracağım ve herkes görecek' },
      { h: 'ravenclaw', e: '📐', t: 'Formumu analiz eder, kiloyu akıllıca ayarlayıp tekniği mükemmelleştiririm' },
      { h: 'hufflepuff', e: '🤝', t: 'Antrenman arkadaşıma bakarım; birlikte kaldırırız, kimse geride kalmaz' },
    ] },
  ];

  const TRAIT = {
    gryffindor: ['Cesaret var', 'cesaret de'],
    slytherin: ['Hırs var', 'hırs da'],
    ravenclaw: ['Kafa var', 'kafa da'],
    hufflepuff: ['Sadakat var', 'sadakat de'],
  };
  const TAGLINE = {
    gryffindor: 'Cesur yürekliler buraya! Bar ne kadar ağır olursa olsun, sen bir aslansın.',
    slytherin: 'Hırslı, kararlı, durdurulamaz. Her set seni zirveye bir adım daha yaklaştırıyor.',
    ravenclaw: 'Bilge ve meraklı. Senin elinde her hareket kusursuz bir büyüye dönüşür.',
    hufflepuff: 'Sadık, çalışkan ve tatlı. Asla pes etmezsin, yanındakini de bırakmazsın.',
  };

  // quiz state (module-level so the name input never loses its value)
  const Q = { step: 'name', i: 0, name: '', answers: [], order: [], house: null, picking: false, busy: false };
  let root = null;

  const HAT_SVG = `<svg viewBox="0 0 200 172" class="so-hat-svg" aria-hidden="true">
    <defs>
      <linearGradient id="soHatG" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#94693c"/><stop offset=".5" stop-color="#644222"/><stop offset="1" stop-color="#3a2512"/></linearGradient>
      <linearGradient id="soBrimG" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#6f4b28"/><stop offset="1" stop-color="#2c1b0c"/></linearGradient>
      <radialGradient id="soShade" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse cx="100" cy="150" rx="92" ry="17" fill="url(#soBrimG)"/>
    <g class="so-cone">
      <path d="M40 150C48 120 60 96 74 74 86 54 94 36 106 24 118 12 136 8 156 16 142 20 130 28 126 42 122 58 128 92 138 114 144 128 154 140 162 150Z" fill="url(#soHatG)"/>
      <path d="M40 150C48 120 60 96 74 74 86 54 94 36 106 24 118 12 136 8 156 16 142 20 130 28 126 42 122 58 128 92 138 114 144 128 154 140 162 150Z" fill="url(#soShade)"/>
      <path d="M126 42c-2-12 10-22 30-26" stroke="#24160a" stroke-width="2" fill="none" opacity=".55"/>
      <path d="M96 40c6 4 14 4 20 0M84 62c8 5 22 5 32-1" stroke="#24160a" stroke-width="2" fill="none" opacity=".35" stroke-linecap="round"/>
      <path d="M84 50l18 3-3 15-17-4Z" fill="#7a5530" stroke="#d8b878" stroke-width="1" stroke-dasharray="2 2" opacity=".9"/>
      <path class="so-brow" d="M62 98Q76 86 92 95" stroke="#21130a" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path class="so-brow r" d="M110 93Q126 84 140 96" stroke="#21130a" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M68 105Q79 100 90 104M113 102Q124 98 135 104" stroke="#1a0f06" stroke-width="3.2" fill="none" stroke-linecap="round"/>
      <path class="so-mouth" d="M66 124Q100 142 140 120Q104 128 66 124Z" fill="#160c04" stroke="#160c04" stroke-width="2" stroke-linejoin="round"/>
      <path d="M48 136C80 146 126 146 156 136" stroke="#24160a" stroke-width="3" fill="none" opacity=".4"/>
    </g>
    <path d="M8 150Q100 182 192 150Q100 164 8 150Z" fill="#2a190b" opacity=".85"/>
  </svg>`;

  function resetQuiz() {
    clearTimers();
    Object.assign(Q, { step: 'name', i: 0, name: (BG.S.profile && BG.S.profile.name) || BG.DEFAULT_NAME, answers: [], house: null, picking: false, busy: false });
    Q.order = QUESTIONS.map((q) => shuffle(q.a));
  }

  function bubbleText() {
    if (Q.step === 'name') return 'Hmm... yeni bir öğrenci! Söyle bakalım, adın ne?';
    if (Q.step === 'q') return esc(QUESTIONS[Q.i].q);
    return '';
  }

  function stageHTML() {
    if (Q.step === 'name') {
      return `<form class="card so-name" autocomplete="off">
        <label class="lbl" for="so-name-in">Adın, genç büyücü</label>
        <input id="so-name-in" class="so-input" type="text" maxlength="24" value="${esc(Q.name)}" data-input="ob-name" enterkeyhint="go" autocapitalize="words" spellcheck="false">
        <button type="submit" class="btn block" data-action="ob-name-go">Hazırım ✨</button>
      </form>`;
    }
    if (Q.step === 'q') {
      const dots = QUESTIONS.map((_, k) => `<i class="${k < Q.i ? 'done' : k === Q.i ? 'cur' : ''}"></i>`).join('');
      return `<div class="so-prog"><div class="so-dots">${dots}</div><span>Soru ${Q.i + 1} / ${QUESTIONS.length}</span></div>
        <div class="so-answers">${Q.order[Q.i].map((a, k) =>
          `<button type="button" class="so-ans" data-action="ob-answer" data-house="${a.h}" style="--k:${k}"><span class="e">${a.e}</span><span class="t">${esc(a.t)}</span></button>`).join('')}</div>`;
    }
    if (Q.step === 'think') return `<div class="so-think" aria-live="polite"></div>`;
    // reveal
    const h = BG.HOUSES[Q.house];
    return `<div class="so-reveal">
      <div class="so-crest" style="--hp:${h.primary};--ha:${h.accent}"><span>${h.crest}</span></div>
      <div class="so-shout">${esc(h.name.toUpperCase())}!</div>
      <div class="so-trait">✦ ${esc(h.trait)} ✦</div>
      <p class="so-tag">${esc(TAGLINE[h.key])}</p>
      <button type="button" class="btn block big so-ok" data-action="ob-confirm">Bu benim binam!</button>
      ${Q.picking
        ? `<div class="so-pick"><p class="so-pick-hint">Hangi binaya ait olduğunu en iyi sen bilirsin 💛</p><div class="houses">${BG.houseButtonsHTML(Q.house, 'ob-pick')}</div></div>`
        : `<div class="so-other"><button type="button" class="btn-link" data-action="ob-other">Başka bir bina istiyorum</button></div>`}
    </div>`;
  }

  function el(sel) { return root && root.querySelector(sel); }

  function setBubble(html, cls) {
    const b = el('.so-bubble');
    if (!b) return;
    b.className = 'so-bubble' + (cls ? ' ' + cls : '') + (html ? '' : ' gone');
    b.innerHTML = html ? `<span>${html}</span>` : '';
    void b.offsetWidth; b.classList.add('pop');
    talk();
  }
  function talk(ms) {
    const hat = el('.so-hat'); if (!hat) return;
    hat.classList.add('talk');
    clearTimeout(talk._t); talk._t = setTimeout(() => hat.classList.remove('talk'), ms || 1100);
  }
  function setHat(mode) { const hat = el('.so-hat'); if (hat) hat.dataset.mode = mode || ''; }

  // Swap the stage content with a small slide transition.
  function renderStage(animate) {
    const st = el('.so-stage'); if (!st) return;
    const put = () => {
      st.innerHTML = stageHTML();
      st.classList.remove('out');
      if (animate) { st.classList.remove('in'); void st.offsetWidth; st.classList.add('in'); }
      root.className = root.className.replace(/\s*so-step-\w+/g, '') + ' so-step-' + Q.step;
    };
    if (animate) { st.classList.add('out'); later(put, 200); } else put();
  }

  function pickWinner() {
    const c = {}; BG.HOUSE_ORDER.forEach((k) => (c[k] = 0));
    Q.answers.forEach((h) => c[h]++);
    const max = Math.max(...Object.values(c));
    const tied = BG.HOUSE_ORDER.filter((k) => c[k] === max);
    const ranked = BG.HOUSE_ORDER.slice().sort((a, b) => c[b] - c[a] || Math.random() - 0.5);
    return { winner: tied[Math.floor(Math.random() * tied.length)], ranked };
  }

  function startThinking() {
    Q.step = 'think';
    const { winner, ranked } = pickWinner();
    Q.house = winner;
    const second = ranked.find((k) => k !== winner);
    const lines = [
      'Hmm... zor... çok zor...',
      `${TRAIT[winner][0]}, ${TRAIT[second][1]} var...`,
      'Ve kocaman bir kalp... 💛',
      'Peki... seni nereye koysam?',
    ];
    setBubble('');
    setHat('think');
    renderStage(true);
    lines.forEach((t, k) => later(() => {
      const box = el('.so-think'); if (!box) return;
      box.insertAdjacentHTML('beforeend', `<p>${esc(t)}</p>`);
      talk(500);
    }, 320 + k * 620));
    later(reveal, 2900);
  }

  function reveal(instant) {
    Q.step = 'reveal'; Q.busy = false;
    BG.applyTheme(Q.house);
    setHat('shout');
    setBubble(`${esc(BG.HOUSES[Q.house].name.toUpperCase())}!`, 'shout');
    renderStage(!instant);
    if (instant) return;
    later(() => {
      const c = el('.so-crest'); if (!c) return;
      BG.burst(c, 'mix'); BG.chime('win');
      later(() => { const s = el('.so-shout'); if (s) BG.burst(s, 'hearts'); }, 260);
      later(() => { const c2 = el('.so-crest'); if (c2) BG.burst(c2, 'sparkles'); }, 520);
    }, 260);
  }

  BG.views.sorting = {
    render(params) {
      if (!params.keepScroll || !Q.order.length) resetQuiz();
      return `<div class="so-wrap">
        ${candlesHTML()}
        <div class="so-head">
          <div class="so-hat" data-mode="">${HAT_SVG}<span class="so-hat-glow"></span></div>
          <div class="so-bubble"><span>${bubbleText()}</span></div>
        </div>
        <div class="so-stage">${stageHTML()}</div>
      </div>`;
    },
    mount(r) {
      root = r;
      r.classList.add('so-step-' + Q.step);
      const form = r.querySelector('form.so-name');
      if (form) form.addEventListener('submit', (e) => e.preventDefault());
      // dev preview: obstep=q | q3 | think | reveal | pick
      const d = devStep();
      if (d) {
        Q.answers = ['gryffindor', 'ravenclaw', 'gryffindor', 'hufflepuff'];
        if (d[0] === 'q') { Q.step = 'q'; Q.i = Math.max(0, (parseInt(d.slice(1), 10) || 1) - 1); Q.answers = Q.answers.slice(0, Q.i); setBubble(bubbleText()); renderStage(false); }
        else if (d === 'think') { Q.busy = true; later(startThinking, 2200); }
        else if (d === 'reveal' || d === 'pick') { Q.house = 'gryffindor'; Q.picking = d === 'pick'; reveal(true); }
      }
    },
    unmount() { clearTimers(); root = null; },
  };

  BG.inputs['ob-name'] = (input) => { Q.name = input.value; };

  BG.actions['ob-name-go'] = (btn) => {
    if (Q.step !== 'name' || Q.busy) return;
    const input = el('.so-input');
    if (input) { Q.name = input.value; input.blur(); }
    if (!Q.name.trim()) Q.name = BG.DEFAULT_NAME;
    BG.chime('tap');
    Q.step = 'q'; Q.i = 0;
    setBubble(`Memnun oldum, ${esc(Q.name.trim())}! ` + bubbleText());
    renderStage(true);
  };

  BG.actions['ob-answer'] = (btn) => {
    if (Q.step !== 'q' || Q.busy) return;
    Q.busy = true;
    btn.classList.add('chosen');
    BG.chime('tap');
    BG.burst(btn.querySelector('.e') || btn, 'sparkles');
    Q.answers[Q.i] = btn.dataset.house;
    later(() => {
      Q.busy = false;
      if (Q.i < QUESTIONS.length - 1) {
        Q.i++;
        setBubble(bubbleText());
        renderStage(true);
      } else {
        Q.busy = true;
        startThinking();
      }
    }, 330);
  };

  BG.actions['ob-other'] = () => {
    Q.picking = true;
    renderStage(false);
    const p = el('.so-pick');
    if (p) p.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  BG.actions['ob-pick'] = (btn) => {
    const k = btn.dataset.house;
    if (!BG.HOUSES[k] || Q.step !== 'reveal') return;
    Q.house = k;
    BG.applyTheme(k);
    BG.chime('tap');
    setBubble(`${esc(BG.HOUSES[k].name.toUpperCase())}!`, 'shout');
    renderStage(false);
    const c = el('.so-crest');
    if (c) { c.classList.add('swap'); BG.burst(c, 'sparkles'); }
  };

  BG.actions['ob-confirm'] = () => {
    if (Q.step !== 'reveal' || !Q.house) return;
    const name = (Q.name || '').trim() || BG.DEFAULT_NAME;
    const h = BG.HOUSES[Q.house];
    const prev = BG.S.profile;
    BG.S.profile = { name, house: h.key, joined: (prev && prev.joined) || Date.now() };
    BG.S.letterSeen = true;
    BG.save();
    BG.go(BG.views.home ? 'home' : BG.startView());
    BG.toast(`${h.crest} ${h.name} binasına hoş geldin, ${esc(name)}! 💛`, 3400);
  };
})();
