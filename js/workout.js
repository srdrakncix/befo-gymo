/* Befo Gymo — workout view.
   No set tracking: each card has a big "Dinlen" button that opens a full-screen rest mode,
   and a "Bitti" toggle. State: BG.S.active (done flags), BG.S.rest (rest timer). */
(function () {
  'use strict';
  const BG = window.BG;
  const esc = BG.esc;
  const A = () => BG.S.active;
  const RING = 2 * Math.PI * 92; // ring circumference (r=92)

  const QUOTES = [
    'Derin nefes… Felix Felicis etkisini gösteriyor 🧪',
    'Bir yudum su iç, iksirler susuz olmaz 💧',
    'Bir sonraki sete güç topla, Gryffindor kılıcı gibi ⚔️',
    'Hermione şu an seninle gurur duyuyor 📚',
    'Snitch’i yakalamaya az kaldı ✨',
    'Asanı değil, bacaklarını dinlendir 🪄',
    'Hagrid diyor ki: “Harika gidiyorsun!” 🧡',
    'Omuzları gevşet, Dementor yok burada 🌙',
  ];

  let refs = {};
  let root = null;

  /* ───────────── helpers ───────────── */
  const repRange = (ex) => `${ex.reps[0]}–${ex.reps[1]}`;
  const nextEx = (ex) => BG.EXERCISES[BG.EXERCISES.indexOf(ex) + 1];
  const restTxt = (sec) => (sec % 60 === 0 ? sec / 60 + ' dk' : BG.fmtClock(sec));

  function videosOf(ex, en) {
    if (ex.video) return [{ label: 'Videoyu izle', video: ex.video, linkOnly: ex.linkOnly }];
    if (ex.videos) return ex.videos.map((v) => ({ label: v.label, video: v.video }));
    if (ex.variants) {
      const v = ex.variants.find((x) => x.key === en.variant) || ex.variants[0];
      return v && v.video ? [{ label: 'Videoyu izle', video: v.video }] : [];
    }
    return [];
  }

  /* ───────────── markup ───────────── */
  function simpleCard(item) {
    const k = item.kind; const done = !!A()[k];
    return `<section class="card wo-simple${done ? ' done-seal' : ''}" id="wo-${k}">
      <div class="wo-head">
        <div class="wo-icon" aria-hidden="true">${item.icon}</div>
        <div class="grow">
          <div class="spell">✦ ${esc(item.spell)}</div>
          <h3>${esc(item.name)}</h3>
          <div class="meta">⏳ ${esc(item.dur)}</div>
        </div>
      </div>
      <p class="wo-detail">${esc(item.detail)}</p>
      <button type="button" class="wo-toggle${done ? ' on' : ''}" data-action="wo-toggle" data-k="${k}">${done ? '✓ Tamamlandı' : 'Tamamlandı olarak işaretle'}</button>
    </section>`;
  }

  function exCard(ex) {
    const en = A().entries[ex.id];
    const chips = ex.variants ? `<div class="chips" role="group" aria-label="Çeşit">${ex.variants.map((v) =>
      `<button type="button" class="chip${v.key === en.variant ? ' on' : ''}" data-action="wo-variant" data-ex="${ex.id}" data-key="${v.key}">${esc(v.label)}</button>`).join('')}</div>` : '';
    const vl = videosOf(ex, en);
    const vids = vl.length ? `<div class="wo-vids"><div class="wo-vbtns">${vl.map((v, i) =>
      v.linkOnly
        ? `<a class="wo-vbtn" href="${esc(BG.ytWatch(v.video))}" target="_blank" rel="noopener">▶ YouTube’da izle ↗</a>`
        : `<button type="button" class="wo-vbtn" data-action="wo-video" data-slot="${i}" data-vid="${esc(v.video)}" data-label="${esc(v.label)}">▶ ${esc(v.label)}</button>`).join('')}</div>
      ${vl.map(() => '<div class="wo-vslot"></div>').join('')}</div>` : '';
    const n = nextEx(ex);
    const restBtn = ex.rest > 0
      ? `<button type="button" class="wo-restbtn" data-action="wo-rest" data-ex="${ex.id}">⏳ Dinlen <span>${restTxt(ex.rest)}</span></button>`
      : `<div class="wo-restbtn wo-norest">🔗 Dinlenme yok, hemen ${esc(n ? n.num : '')}’ye geç</div>`;
    return `<section class="card wo-ex${en.done ? ' done-seal' : ''}" id="wo-ex-${ex.id}">
      <div class="wo-head">
        <div class="num-badge">${esc(ex.num)}</div>
        <div class="grow">
          <div class="spell">✦ ${esc(ex.spell)}</div>
          <h3>${esc(ex.name)}</h3>
          <div class="meta">${ex.sets} × ${repRange(ex)}${ex.perLeg ? ', her bacak' : ''} · ${esc(ex.target)}</div>
        </div>
      </div>
      ${ex.superset ? `<div class="wo-superset">🔗 ${esc(ex.superset)}</div>` : ''}
      ${chips}
      ${ex.note ? `<div class="note">${esc(ex.note)}</div>` : ''}
      ${vids}
      <div class="wo-actions">
        ${restBtn}
        <button type="button" class="wo-donebtn${en.done ? ' on' : ''}" data-action="wo-done" data-ex="${ex.id}" aria-pressed="${en.done}">${en.done ? '✓ Bitti' : 'Bitti'}</button>
      </div>
    </section>`;
  }

  function restOverlay() {
    return `<div class="wo-rm" id="wo-rest" aria-live="polite" role="dialog" aria-label="Dinlenme modu">
      <div class="wo-rm-run">
        <div class="wo-rm-kicker">✦ Dinlenme Modu ✦</div>
        <div class="wo-rm-name" id="wo-rest-name"></div>
        <div class="wo-rm-ring">
          <svg viewBox="0 0 200 200" aria-hidden="true">
            <circle class="bg" cx="100" cy="100" r="92"/>
            <circle class="fg" id="wo-rest-ring" cx="100" cy="100" r="92" stroke-dasharray="${RING.toFixed(1)}" stroke-dashoffset="0"/>
          </svg>
          <div class="wo-rm-time" id="wo-rest-time">0:00</div>
          <div class="wo-rm-snitch" aria-hidden="true">💛</div>
        </div>
        <p class="wo-rm-quote" id="wo-rest-quote"></p>
        <div class="wo-rm-adj">
          <button type="button" data-action="wo-rest-adj" data-d="-15" aria-label="15 saniye azalt">−15 sn</button>
          <button type="button" data-action="wo-rest-adj" data-d="15" aria-label="15 saniye ekle">+15 sn</button>
        </div>
        <button type="button" class="btn block wo-rm-skip" data-action="wo-rest-skip">Dinlenmeyi bitir</button>
      </div>
      <button type="button" class="wo-rm-ready" data-action="wo-rest-skip">
        <span class="big">Hazırsın! ⚡</span><span>Sıradaki sete geç, ${esc(BG.name())} 💛</span>
      </button>
    </div>`;
  }

  /* ───────────── live updates ───────────── */
  function updateProgress() {
    if (!refs.bar) return;
    const p = BG.workoutProgress();
    refs.bar.style.width = (p.total ? (p.done / p.total) * 100 : 0) + '%';
    refs.count.textContent = `${p.done} / ${p.total}`;
    refs.finish.classList.toggle('ready', p.total > 0 && p.done === p.total);
  }
  function updateClock() {
    if (refs.clock && A()) refs.clock.textContent = BG.fmtClock((Date.now() - A().start) / 1000);
  }
  function hideRest() {
    if (refs.rest) refs.rest.classList.remove('on', 'ready', 'soon');
    document.documentElement.classList.remove('wo-lock');
  }
  function updateRest() {
    const r = BG.S.rest; const el = refs.rest;
    if (!el) return;
    if (!r) return hideRest();
    const now = Date.now(); const left = (r.end - now) / 1000;
    document.documentElement.classList.add('wo-lock');
    if (left > 0) {
      refs.restName.textContent = r.label || '';
      refs.restQuote.textContent = r.quote || '';
      refs.restTime.textContent = BG.fmtClock(Math.ceil(left));
      refs.ring.setAttribute('stroke-dashoffset', (RING * (1 - Math.min(1, left / (r.total || 1)))).toFixed(1));
      el.classList.add('on'); el.classList.remove('ready');
      el.classList.toggle('soon', left <= 10);
      return;
    }
    // Time is up: fire once. Timers that ran out long ago (app was closed) are just cleared.
    if (!r.fired) {
      if (now - r.end > 60000) { BG.S.rest = null; BG.save(); return hideRest(); }
      r.fired = now; BG.save(); BG.chime('rest');
    }
    if (now - r.fired > 5000) { BG.S.rest = null; BG.save(); return hideRest(); }
    el.classList.add('on', 'ready'); el.classList.remove('soon');
  }
  function startRest(ex) {
    const ae = document.activeElement; if (ae && ae.blur) ae.blur();
    BG.S.rest = { end: Date.now() + ex.rest * 1000, total: ex.rest, label: ex.name, quote: QUOTES[Math.floor(Math.random() * QUOTES.length)], fired: false };
    BG.save(); updateRest();
  }

  /* ───────────── view ───────────── */
  BG.views.workout = {
    render() {
      if (!A()) BG.startWorkout();
      const cards = BG.PROGRAM.items.map((it) => (it.kind ? simpleCard(it) : exCard(it))).join('');
      return `<header class="top sticky wo-top">
          <button type="button" class="icon-btn" data-action="wo-home" aria-label="Ana sayfa">‹</button>
          <div class="grow wo-titlebox">
            <h1 class="title sm wo-title">${esc(BG.PROGRAM.name)}</h1>
            <div class="wo-clock"><span aria-hidden="true">⏱</span> <span id="wo-clock">0:00</span></div>
          </div>
          <button type="button" class="icon-btn wo-x" data-action="wo-cancel" aria-label="Antrenmanı sil">✕</button>
          <div class="wo-prog">
            <div class="wo-progbar"><i id="wo-bar"></i></div>
            <span class="wo-count" id="wo-count">0 / 0</span>
          </div>
        </header>
        <div class="wo-cards">${cards}</div>
        <button type="button" class="btn block big wo-finish" id="wo-finish" data-action="wo-finish">✨ Antrenmanı Bitir</button>
        <p class="wo-foot">Her hareket bir büyü, ${esc(BG.name())} 💛</p>
        <div class="wo-pad"></div>
        ${restOverlay()}`;
    },
    mount(el) {
      root = el;
      const $ = (id) => el.querySelector('#' + id);
      refs = {
        clock: $('wo-clock'), bar: $('wo-bar'), count: $('wo-count'), finish: $('wo-finish'),
        rest: $('wo-rest'), restName: $('wo-rest-name'), restTime: $('wo-rest-time'), restQuote: $('wo-rest-quote'), ring: $('wo-rest-ring'),
      };
      updateClock(); updateProgress(); updateRest();
    },
    unmount() { hideRest(); root = null; refs = {}; },
    tick() { updateClock(); updateRest(); },
  };

  /* ───────────── actions ───────────── */
  BG.actions['wo-home'] = () => BG.go('home');

  BG.actions['wo-cancel'] = () => {
    if (!confirm('Antrenman silinsin mi? Bu seansın kayıtları kaybolacak.')) return;
    BG.cancelWorkout(); BG.go('home');
  };

  function celebrateCard(card, el, item) {
    BG.burst(el, 'mix'); BG.chime('tap');
    card.classList.remove('wo-pop'); void card.offsetWidth; card.classList.add('wo-pop');
    BG.toast(`✨ ${esc(item.spell)}! ${esc(item.name)} tamam`);
  }

  BG.actions['wo-toggle'] = (el) => {
    const k = el.dataset.k; const a = A(); if (!a) return;
    a[k] = !a[k]; BG.save();
    const card = el.closest('.card');
    card.classList.toggle('done-seal', a[k]);
    el.classList.toggle('on', a[k]);
    el.textContent = a[k] ? '✓ Tamamlandı' : 'Tamamlandı olarak işaretle';
    if (a[k]) celebrateCard(card, el, BG.byId[k]);
    updateProgress();
  };

  BG.actions['wo-done'] = (el) => {
    const a = A(); if (!a) return;
    const ex = BG.byId[el.dataset.ex]; const en = a.entries[ex.id];
    en.done = !en.done; BG.save();
    const card = el.closest('.card');
    card.classList.toggle('done-seal', en.done);
    el.classList.toggle('on', en.done);
    el.setAttribute('aria-pressed', en.done);
    el.textContent = en.done ? '✓ Bitti' : 'Bitti';
    if (en.done) celebrateCard(card, el, ex);
    updateProgress();
  };

  BG.actions['wo-rest'] = (el) => { const ex = BG.byId[el.dataset.ex]; if (ex && ex.rest > 0) { BG.chime('tap'); startRest(ex); } };

  BG.actions['wo-variant'] = (el) => {
    const en = A() && A().entries[el.dataset.ex];
    if (!en || en.variant === el.dataset.key) return;
    BG.setVariant(el.dataset.ex, el.dataset.key);
    BG.rerender();
  };

  BG.actions['wo-video'] = (el) => {
    const slot = el.closest('.wo-vids').querySelectorAll('.wo-vslot')[+el.dataset.slot];
    if (slot.firstChild) {              // close: removing the iframe stops playback
      slot.innerHTML = '';
      el.classList.remove('open');
      el.textContent = '▶ ' + el.dataset.label;
      return;
    }
    const id = el.dataset.vid;
    slot.innerHTML = `<div class="video-wrap"><iframe src="${esc(BG.ytEmbed(id))}" title="${esc(el.dataset.label)}"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
      <a class="wo-yt" href="${esc(BG.ytWatch(id))}" target="_blank" rel="noopener">Açılmazsa YouTube’da aç ↗</a>`;
    el.classList.add('open');
    el.textContent = '▲ Videoyu kapat';
  };

  BG.actions['wo-rest-adj'] = (el) => {
    const r = BG.S.rest; if (!r || r.fired) return;
    const d = +el.dataset.d;
    r.end = Math.max(Date.now() + 1000, r.end + d * 1000);
    if (d > 0) r.total += d;
    BG.save(); updateRest();
  };

  BG.actions['wo-rest-skip'] = () => { BG.S.rest = null; BG.save(); hideRest(); };

  BG.actions['wo-finish'] = () => {
    const n = BG.pendingCount();
    if (n > 0 && !confirm(`${n} hareket işaretlenmedi. Yine de bitirelim mi?`)) return;
    const s = BG.completeWorkout();
    BG.go('home');
    if (BG.celebrate) BG.celebrate(s);
  };
})();
