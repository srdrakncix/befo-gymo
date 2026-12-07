/* Befo Gymo — core: data, state, helpers, router.
   Every other file plugs into window.BG. See CONTRACT.md for the full API. */
(function () {
  'use strict';
  const BG = (window.BG = {});

  /* ───────────── Config ───────────── */
  BG.DEFAULT_NAME = 'Berfin';

  // Hogwarts-style acceptance letter (edit freely later). {name} is replaced.
  BG.LETTER = {
    school: 'BEFO GYMO BÜYÜCÜLÜK VE FİTNESS OKULU',
    greeting: 'Sayın {name},',
    body: [
      'Befo Gymo Büyücülük ve Fitness Okulu’na kabul edildiğinizi bildirmekten büyük mutluluk duyarız.',
      'Gerekli malzemeler: bir çift spor ayakkabı, bir su matarası ve bolca kararlılık.',
      'Dönem başlamıştır. Baykuşunuzu beklemeyiniz; ilk dersiniz Lower Body Günü’dür.',
    ],
    closing: 'Saygılarımızla,',
    signer: 'Okul Müdürü',
  };

  BG.HOUSES = {
    gryffindor: { key: 'gryffindor', name: 'Gryffindor', crest: '🦁', primary: '#740001', accent: '#d3a625', trait: 'Cesaret' },
    slytherin:  { key: 'slytherin',  name: 'Slytherin',  crest: '🐍', primary: '#1a472a', accent: '#c9ccd1', trait: 'Hırs' },
    ravenclaw:  { key: 'ravenclaw',  name: 'Ravenclaw',  crest: '🦅', primary: '#0e1a40', accent: '#c08a4a', trait: 'Bilgelik' },
    hufflepuff: { key: 'hufflepuff', name: 'Hufflepuff', crest: '🦡', primary: '#3a2f12', accent: '#ecb939', trait: 'Sadakat' },
  };
  BG.HOUSE_ORDER = ['gryffindor', 'slytherin', 'ravenclaw', 'hufflepuff'];

  // The Lower Body day. `sets`/`reps` are shown as guidance only (no per-set tracking).
  // `video` / variant `video` are YouTube IDs.
  BG.PROGRAM = {
    id: 'lower',
    name: 'Lower Body Günü',
    minutes: '80–100',
    items: [
      { id: 'warmup', kind: 'warmup', icon: '🕯️', spell: 'Lumos', name: 'Isınma',
        detail: 'Hafif bisiklet, kalça köprüsü, vücut ağırlığıyla sumo squat, yan adım', dur: '10 dk' },
      { id: 'sumo', num: '1', spell: 'Wingardium Leviosa', name: 'Sumo squat', sets: 3, reps: [8, 12], rest: 120, restLabel: '2 dk',
        target: 'Kalça, iç bacak, ön bacak', note: 'Bench’e, dumbbell ile. Dizi zorlayabilir.', video: 'NGDJPdDqK_k', linkOnly: true },
      { id: 'hipthrust', num: '2', spell: 'Ascendio', name: 'Hip thrust', sets: 3, reps: [8, 12], rest: 120, restLabel: '2 dk',
        target: 'Kalça (popo)', note: 'Bel çukurlaşmasın.',
        variants: [ { key: 'makine', label: 'Makine', video: 'UVucPKyQVLU' }, { key: 'barbell', label: 'Barbell', video: '23nVTEiO8iQ' } ] },
      { id: 'lunge', num: '3', spell: 'Expelliarmus', name: 'Ters hamle', sets: 3, reps: [8, 10], perLeg: true, rest: 90, restLabel: '90 sn',
        target: 'Kalça, tek bacak gücü', note: 'Dizi zorlayabilir.', video: '-Nr6dqEvz3Q' },
      { id: 'legpress', num: '4', spell: 'Depulso', name: 'Leg press', sets: 3, reps: [10, 12], rest: 120, restLabel: '2 dk',
        target: 'Kalça, iç bacak, ön bacak', note: 'Ayaklar geniş ve yüksek. Kalça plakadan kalkmasın. Dizi zorlayabilir.',
        videos: [ { label: 'Geniş ayak', video: 'E4Z34e4giFA' }, { label: 'Yüksek ayak', video: 'qEFgA58loYg' } ] },
      { id: 'kickback', num: '5', spell: 'Flipendo', name: 'Kalça geriye tekmeleme', sets: 3, reps: [10, 12], perLeg: true, rest: 75, restLabel: '60–90 sn',
        target: 'Kalça',
        variants: [ { key: 'makine', label: 'Kickback makinesi', video: 'KI8SfBOlo2M' }, { key: 'kablo', label: 'Kablo ile', video: 'Ag6UMYXRZVU' } ] },
      { id: 'adductor', num: '6a', spell: 'Colloportus', name: 'İç bacak makinesi', sets: 3, reps: [12, 15], rest: 0, restLabel: 'Hemen 6b’ye geç',
        target: 'İç bacak', superset: 'Süperset: 6a ardından 6b = 1 tur', video: '04MfElceEow' },
      { id: 'abductor', num: '6b', spell: 'Alohomora', name: 'Dış bacak makinesi', sets: 3, reps: [12, 15], rest: 70, restLabel: 'Turlar arası 60–75 sn',
        target: 'Kalça yanı', note: 'Öne eğilerek.', video: 'OQC8nso2aPE' },
      { id: 'legcurl', num: '7', spell: 'Accio', name: 'Oturarak bacak kıvırma', sets: 3, reps: [10, 12], rest: 75, restLabel: '60–90 sn',
        target: 'Arka bacak', video: 'Te2CXCfQweY' },
      { id: 'cardio', kind: 'cardio', icon: '🧹', spell: 'Finite Incantatem', name: 'Kardiyo',
        detail: 'Eğimli yürüyüş (%6–8 eğim, 5–5,5 km/s) veya sabit bisiklet/eliptik', dur: '15–20 dk' },
    ],
  };
  BG.EXERCISES = BG.PROGRAM.items.filter((x) => x.sets);
  BG.byId = Object.fromEntries(BG.PROGRAM.items.map((x) => [x.id, x]));

  BG.POINTS = { exercise: 30, warmup: 10, cardio: 20, finish: 50 };

  /* ───────────── State ───────────── */
  const KEY = 'befogymo-v1';
  function fresh() { return { v: 1, profile: null, letterSeen: false, sessions: [], active: null, rest: null }; }
  function load() {
    try { return Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY)) || {}); }
    catch (e) { return fresh(); }
  }
  BG.S = load();
  BG.save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(BG.S)); }
    catch (e) {
      if (!BG._saveWarned && BG.toast) { BG._saveWarned = true; BG.toast('⚠️ Kayıt yapılamıyor. Gizli sekmede olabilirsin, normal Safari’de aç.', 5000); }
    }
  };
  BG.resetAll = () => { BG.S = fresh(); BG.save(); };
  BG.exportData = () => JSON.stringify(BG.S);
  BG.importData = (txt) => {
    const d = JSON.parse(txt);
    if (!d || !Array.isArray(d.sessions)) throw new Error('Geçersiz yedek');
    BG.S = Object.assign(fresh(), d); BG.save();
  };

  /* ───────────── Small helpers ───────────── */
  BG.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  BG.parseNum = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : 0; };
  BG.fmtNum = (n) => (Math.round(n * 10) / 10).toLocaleString('tr-TR');
  BG.fmtKg = (v) => (String(v ?? '').trim() === '' ? '–' : String(v).replace('.', ','));
  BG.fmtSet = (s) => `${BG.fmtKg(s.kg)}×${s.reps}`;
  BG.fmtClock = (sec) => { sec = Math.max(0, Math.floor(sec)); const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
  BG.dateTR = (t, opts) => new Date(t).toLocaleDateString('tr-TR', opts || { weekday: 'long', day: 'numeric', month: 'long' });
  BG.house = () => BG.HOUSES[(BG.S.profile && BG.S.profile.house) || 'gryffindor'];
  BG.name = () => (BG.S.profile && BG.S.profile.name) || BG.DEFAULT_NAME;
  BG.ytEmbed = (id) => `https://www.youtube-nocookie.com/embed/${id}?playsinline=1&rel=0&modestbranding=1`;
  BG.ytWatch = (id) => `https://www.youtube.com/watch?v=${id}`;

  BG.isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  BG.isStandalone = !!(navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches));

  /* ───────────── Theme ───────────── */
  BG.applyTheme = (houseKey) => {
    const h = BG.HOUSES[houseKey || (BG.S.profile && BG.S.profile.house) || 'gryffindor'];
    const r = document.documentElement.style;
    r.setProperty('--primary', h.primary);
    r.setProperty('--accent', h.accent);
    document.documentElement.dataset.house = h.key;
  };

  // Shared 2×2 house picker markup (styles in base.css). Buttons carry data-action + data-house.
  BG.houseButtonsHTML = (selected, action) => BG.HOUSE_ORDER.map((k) => {
    const h = BG.HOUSES[k];
    return `<button type="button" class="house-btn${k === selected ? ' on' : ''}" data-action="${action || 'pick-house'}" data-house="${k}" style="--hp:${h.primary};--ha:${h.accent}">
      <span class="crest">${h.crest}</span><span class="hn">${h.name}</span><span class="ht">${h.trait}</span></button>`;
  }).join('');

  /* ───────────── History queries ───────────── */
  BG.totalPoints = () => BG.S.sessions.reduce((a, s) => a + (s.points || 0), 0);
  const weekIdx = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return Math.round(d.getTime() / 604800000); };
  BG.streakWeeks = () => {
    const set = new Set(BG.S.sessions.map((s) => weekIdx(s.start)));
    let w = weekIdx(Date.now()); if (!set.has(w)) w--;
    let n = 0; while (set.has(w)) { n++; w--; }
    return n;
  };
  BG.lastVariant = (exId) => { for (let i = BG.S.sessions.length - 1; i >= 0; i--) { const e = BG.S.sessions[i].entries[exId]; if (e && e.variant) return e.variant; } return null; };

  /* ───────────── Workout lifecycle ─────────────
     No set tracking: each exercise is simply done / not done; rest is started by a button. */
  BG.startWorkout = () => {
    if (BG.S.active) return BG.S.active;
    const entries = {};
    for (const ex of BG.EXERCISES) entries[ex.id] = { variant: ex.variants ? BG.lastVariant(ex.id) || ex.variants[0].key : null, done: false };
    BG.S.active = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), program: BG.PROGRAM.id, start: Date.now(), warmup: false, cardio: false, entries };
    BG.S.rest = null; BG.save();
    return BG.S.active;
  };
  BG.setVariant = (exId, key) => { BG.S.active.entries[exId].variant = key; BG.save(); };
  BG.workoutProgress = () => {
    const a = BG.S.active; if (!a) return { done: 0, total: 0 };
    let done = (a.warmup ? 1 : 0) + (a.cardio ? 1 : 0), total = 2;
    for (const ex of BG.EXERCISES) { total++; if (a.entries[ex.id].done) done++; }
    return { done, total };
  };
  BG.pendingCount = () => { const p = BG.workoutProgress(); return p.total - p.done; };

  // Saves the active workout as a session and returns it (or null).
  BG.completeWorkout = () => {
    const a = BG.S.active; if (!a) return null;
    const p = BG.workoutProgress();
    const exDone = BG.EXERCISES.filter((ex) => a.entries[ex.id].done).length;
    const P = BG.POINTS;
    const points = exDone * P.exercise + (a.warmup ? P.warmup : 0) + (a.cardio ? P.cardio : 0) + P.finish;
    const session = Object.assign({}, a, { end: Date.now(), points, stats: { done: p.done, total: p.total } });
    BG.S.sessions.push(session); BG.S.active = null; BG.S.rest = null; BG.save();
    return session;
  };
  BG.cancelWorkout = () => { BG.S.active = null; BG.S.rest = null; BG.save(); };
  BG.deleteSession = (id) => { BG.S.sessions = BG.S.sessions.filter((s) => s.id !== id); BG.save(); };

  /* ───────────── UI primitives ───────────── */
  BG.toast = (msg, ms) => {
    const t = document.getElementById('toast');
    t.innerHTML = msg; t.classList.add('show');
    clearTimeout(BG._toastT); BG._toastT = setTimeout(() => t.classList.remove('show'), ms || 2200);
  };
  // opts: { center: bool, onClose: fn, dismissable: bool (default true) }
  BG.modal = (html, opts) => {
    opts = opts || {};
    const m = document.getElementById('modal');
    m.className = opts.center ? 'center' : '';
    m.innerHTML = `<div class="sheet${opts.center ? ' center' : ''}">${html}</div>`;
    m.hidden = false; BG._modalOpts = opts;
    requestAnimationFrame(() => m.classList.add('open'));
    return m;
  };
  BG.closeModal = () => {
    const m = document.getElementById('modal'); if (m.hidden) return;
    m.classList.remove('open'); m.hidden = true; m.innerHTML = '';
    const o = BG._modalOpts; BG._modalOpts = null; if (o && o.onClose) o.onClose();
  };
  // Particle burst from an element. kind: 'hearts' | 'sparkles' | 'mix'
  BG.burst = (el, kind) => {
    const r = el.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const glyphs = kind === 'hearts' ? ['💛', '❤️', '💖'] : kind === 'sparkles' ? ['✦', '✧', '⋆'] : ['💛', '✦', '❤️', '✧'];
    for (let i = 0; i < 10; i++) {
      const p = document.createElement('span'); p.className = 'particle';
      p.textContent = glyphs[i % glyphs.length];
      const a = (Math.PI * 2 * i) / 10 + Math.random() * 0.5, d = 40 + Math.random() * 40;
      p.style.left = cx + 'px'; p.style.top = cy + 'px';
      p.style.setProperty('--dx', Math.cos(a) * d + 'px'); p.style.setProperty('--dy', Math.sin(a) * d - 20 + 'px');
      document.body.appendChild(p); setTimeout(() => p.remove(), 900);
    }
  };

  /* ───────────── Sound / vibration / wake lock ───────────── */
  let ac = null;
  BG.unlockAudio = () => {
    try { if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (C) ac = new C(); } if (ac && ac.state === 'suspended') ac.resume(); } catch (e) {}
  };
  // type: 'rest' (rest over) | 'win' (workout done) | 'tap'
  BG.chime = (type) => {
    if (!ac) return;
    const notes = type === 'win' ? [523, 659, 784, 1047, 1319] : type === 'tap' ? [1319] : [784, 988, 1319];
    const t0 = ac.currentTime;
    notes.forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), t = t0 + i * (type === 'win' ? 0.12 : 0.16);
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(type === 'tap' ? 0.08 : 0.28, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.75);
    });
    if (type !== 'tap' && navigator.vibrate) navigator.vibrate([180, 80, 180]);
  };
  let wl = null;
  BG.keepAwake = async (on) => {
    try {
      if (on && 'wakeLock' in navigator && !wl) { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => (wl = null)); }
      if (!on && wl) { await wl.release(); wl = null; }
    } catch (e) {}
  };

  /* ───────────── Router ───────────── */
  // Each view: BG.views[name] = { render(params) -> html, mount?(root, params), unmount?(), tick?() }
  BG.views = {};
  BG.actions = {};   // data-action="name"  -> (el, event)
  BG.inputs = {};    // data-input="name"   -> (el, event)  (fires on 'input')
  BG.view = null;
  BG.go = (name, params) => {
    const prev = BG.views[BG.view]; if (prev && prev.unmount) prev.unmount();
    BG.view = name; BG._params = params || {};
    BG.applyTheme();
    const root = document.getElementById('app');
    root.className = 'view-' + name;
    root.innerHTML = BG.views[name].render(BG._params);
    if (!BG._params.keepScroll) window.scrollTo(0, 0);
    if (BG.views[name].mount) BG.views[name].mount(root, BG._params);
    BG.keepAwake(name === 'workout');
  };
  BG.rerender = () => { const y = window.scrollY; BG.go(BG.view, Object.assign({}, BG._params, { keepScroll: true })); window.scrollTo(0, y); };

  document.addEventListener('click', (e) => {
    BG.unlockAudio();
    if (e.target.id === 'modal' && (!BG._modalOpts || BG._modalOpts.dismissable !== false)) return BG.closeModal();
    const el = e.target.closest('[data-action]'); if (!el) return;
    const fn = BG.actions[el.dataset.action];
    if (fn) { e.preventDefault(); fn(el, e); }
  });
  document.addEventListener('input', (e) => {
    const el = e.target.closest('[data-input]'); if (!el) return;
    const fn = BG.inputs[el.dataset.input]; if (fn) fn(el, e);
  });
  BG.actions.close = () => BG.closeModal();

  setInterval(() => { const v = BG.views[BG.view]; if (v && v.tick) v.tick(); }, 250);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { BG.keepAwake(BG.view === 'workout'); const v = BG.views[BG.view]; if (v && v.tick) v.tick(); }
  });

  /* ───────────── Boot ───────────── */
  BG.startView = () => {
    if (BG.isIOS && !BG.isStandalone && !sessionStorage.getItem('bg-skip-install') && !BG.S.profile) return 'install';
    if (!BG.S.letterSeen) return 'letter';
    if (!BG.S.profile) return 'sorting';
    return BG.S.active ? 'workout' : 'home';
  };

  // Dev helpers via URL hash (never used by real users):
  //   #reset            → wipe data
  //   #demo             → seed a profile + 3 past sessions
  //   #view=<name>      → open a view directly (workout starts a session if needed)
  //   #house=<key>      → set the house
  function devHash() {
    const h = new URLSearchParams(location.hash.slice(1));
    if (h.has('reset')) BG.resetAll();
    if (h.has('demo') && !BG.S.sessions.length) {
      BG.S.profile = { name: BG.DEFAULT_NAME, house: h.get('house') || 'gryffindor', joined: Date.now() - 20 * 864e5 };
      BG.S.letterSeen = true;
      const day = 864e5;
      [21, 14, 7].forEach((ago, k) => {
        BG.startWorkout(); const a = BG.S.active; a.warmup = true; a.cardio = k > 0;
        BG.EXERCISES.forEach((ex, i) => { a.entries[ex.id].done = k > 0 || i < 5; });
        const s = BG.completeWorkout(); s.start = Date.now() - ago * day; s.end = s.start + (80 + k * 5) * 60000;
      });
      BG.save();
    }
    if (h.get('house') && BG.S.profile) { BG.S.profile.house = h.get('house'); BG.save(); }
    const v = h.get('view');
    if (v === 'workout') BG.startWorkout();
    return v;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const forced = devHash();
    BG.applyTheme();
    BG.go(forced && BG.views[forced] ? forced : BG.startView());
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
    // ask the browser not to evict our data (Safari can clear storage of rarely used sites)
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {}
  });
})();
