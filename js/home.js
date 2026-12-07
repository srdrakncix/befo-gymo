/* Befo Gymo — home ("Ortak Salon"), settings sheet, and the Golden Snitch celebration. */
(function () {
  'use strict';
  const BG = window.BG;
  const esc = (s) => BG.esc(s);
  const A2HS_KEY = 'bg-hm-a2hs-off';
  let progOpen = false;      // "Bugünün Büyüleri" expanded state (survives re-renders)

  /* ───────────── helpers ───────────── */
  const minutesOf = (s) => (s.end ? Math.max(1, Math.round((s.end - s.start) / 60000)) : null);
  const durTR = (min) => (min == null ? '–' : min + ' dk');
  const variantLabel = (ex, key) => { const v = ex.variants && ex.variants.find((x) => x.key === key); return v ? v.label : ''; };

  // stats for sessions that may lack them (e.g. imported from an older backup)
  function statsOf(s) {
    if (s.stats) return s.stats;
    let done = (s.warmup ? 1 : 0) + (s.cardio ? 1 : 0), total = 2;
    for (const ex of BG.EXERCISES) { total++; if (s.entries && s.entries[ex.id] && s.entries[ex.id].done) done++; }
    return { done, total };
  }
  // number of distinct moves (6a + 6b = one superset move)
  const moveCount = () => new Set(BG.EXERCISES.map((x) => parseInt(x.num, 10))).size;

  /* ───────────── home view ───────────── */
  function heroHTML() {
    const h = BG.house();
    return `<section class="hm-hero">
      <div class="hm-medal" aria-hidden="true"><span class="hm-crest">${h.crest}</span></div>
      <p class="hm-hello">Hoş geldin, ${esc(BG.name())} 💛</p>
      <p class="hm-house"><span>${esc(h.name)}</span> · <i>${esc(h.trait)}</i></p>
    </section>`;
  }

  function statsHTML() {
    const n = BG.S.sessions.length;
    return `<section class="hm-stats">
      <div class="hm-stat"><span class="hm-si">🏆</span><b>${BG.fmtNum(BG.totalPoints())}</b><span class="hm-sl">bina puanı</span></div>
      <div class="hm-stat"><span class="hm-si">🔥</span><b>${BG.streakWeeks()}<small> hafta</small></b><span class="hm-sl">haftalık seri</span></div>
      <div class="hm-stat"><span class="hm-si">📜</span><b>${n}</b><span class="hm-sl">antrenman</span></div>
    </section>`;
  }

  function ctaHTML() {
    if (BG.S.active) {
      const p = BG.workoutProgress(); const pct = p.total ? Math.round((p.done / p.total) * 100) : 0;
      const min = Math.max(0, Math.round((Date.now() - BG.S.active.start) / 60000));
      return `<section class="hm-cta">
        <button class="btn block big" data-action="home-continue">✨ Antrenmana Devam Et</button>
        <div class="hm-prog-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>
        <p class="hm-cta-sub">${p.done}/${p.total} tamamlandı · %${pct} · ${min ? min + ' dk önce' : 'az önce'} başladın</p>
      </section>`;
    }
    return `<section class="hm-cta">
      <button class="btn block big" data-action="home-start">⚡ Antrenmana Başla</button>
      <p class="hm-cta-sub">${esc(BG.PROGRAM.name)} · ${moveCount()} hareket · ~${esc(BG.PROGRAM.minutes)} dk</p>
    </section>`;
  }

  function a2hsHTML() {
    if (!(BG.isIOS && !BG.isStandalone)) return '';
    try { if (localStorage.getItem(A2HS_KEY)) return ''; } catch (e) {}
    return `<div class="glass hm-a2hs">
      <span class="hm-a2hs-ic" aria-hidden="true">📲</span>
      <p class="small">Uygulama gibi açmak için Safari’de <b>Paylaş</b> <svg class="hm-share-ic" viewBox="0 0 20 24" aria-hidden="true"><path d="M10 2v13M5.5 6.5 10 2l4.5 4.5M6.5 10H4v12h12V10h-2.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg> → <b>Ana Ekrana Ekle</b>’ye dokun.</p>
      <button class="hm-a2hs-x" data-action="home-a2hs-off" aria-label="Kapat">✕</button>
    </div>`;
  }

  const SHOW_FIRST = 4;
  function programHTML() {
    const items = BG.PROGRAM.items;
    const rows = items.map((it, i) => {
      const mark = it.kind ? `<span class="hm-pi">${it.icon}</span>` : `<span class="hm-pn">${esc(it.num)}</span>`;
      return `<li class="${i >= SHOW_FIRST ? 'hm-extra' : ''}">${mark}<span class="hm-ps">${esc(it.spell)}</span><span class="hm-dots"></span><span class="hm-pname">${esc(it.name)}</span></li>`;
    }).join('');
    const more = items.length - SHOW_FIRST;
    return `<h2 class="h2">✨ Bugünün Büyüleri</h2>
      <div class="card hm-prog${progOpen ? ' open' : ''}">
        <p class="hm-prog-head"><b>${esc(BG.PROGRAM.name)}</b><span>~${esc(BG.PROGRAM.minutes)} dk</span></p>
        <ol class="hm-plist">${rows}</ol>
        ${more > 0 ? `<button class="hm-more" data-action="home-prog-toggle" aria-expanded="${progOpen}">${progOpen ? 'Daha az göster ▴' : `Tümünü göster · ${more} büyü daha ▾`}</button>` : ''}
      </div>`;
  }

  function sessionHTML(s) {
    const st = statsOf(s);
    const lines = [];
    if (s.warmup) lines.push(`<li class="hm-ex"><span class="hm-exn">🕯️ Isınma</span><span class="hm-ok">✓</span></li>`);
    for (const ex of BG.EXERCISES) {
      const en = s.entries && s.entries[ex.id]; if (!en || !en.done) continue;
      const vl = en.variant ? variantLabel(ex, en.variant) : '';
      lines.push(`<li class="hm-ex"><span class="hm-exn">${esc(ex.spell)} · ${esc(ex.name)}${vl ? ` <em>(${esc(vl)})</em>` : ''}</span><span class="hm-ok">✓</span></li>`);
    }
    if (s.cardio) lines.push(`<li class="hm-ex"><span class="hm-exn">🧹 Kardiyo</span><span class="hm-ok">✓</span></li>`);
    return `<details class="card hm-sess">
      <summary>
        <span class="hm-sd">${esc(BG.dateTR(s.start))}</span>
        <span class="hm-spts">+${s.points || 0}</span>
        <span class="hm-smeta">⏱ ${durTR(minutesOf(s))} · ${st.done}/${st.total} büyü</span>
        <span class="hm-chev" aria-hidden="true">▾</span>
      </summary>
      <div class="hm-sbody">
        ${lines.length ? `<ul class="hm-exlist">${lines.join('')}</ul>` : '<p class="meta">Bu antrenmanda işaretlenmiş hareket yok.</p>'}
        <button class="btn-ghost danger block hm-del" data-action="home-del" data-id="${esc(s.id)}" data-start="${s.start}">Bu kaydı sil</button>
      </div>
    </details>`;
  }

  function historyHTML() {
    const list = BG.S.sessions.slice().reverse();
    return `<h2 class="h2">📖 Büyü Kitabı</h2>` + (list.length
      ? list.map(sessionHTML).join('')
      : `<div class="card hm-empty"><span aria-hidden="true">🦉</span><p>Henüz büyü yapılmadı. İlk antrenmanın seni bekliyor ✨</p></div>`);
  }

  BG.views.home = {
    render() {
      return `<header class="top">
          <h1 class="title lg grow">Befo Gymo</h1>
          <button class="icon-btn" data-action="home-settings" aria-label="Ayarlar">⚙︎</button>
        </header>
        ${a2hsHTML()}
        ${heroHTML()}
        ${statsHTML()}
        ${ctaHTML()}
        ${programHTML()}
        ${historyHTML()}`;
    },
  };

  /* ───────────── home actions ───────────── */
  BG.actions['home-start'] = () => { BG.startWorkout(); BG.go('workout'); };
  BG.actions['home-continue'] = () => BG.go('workout');
  BG.actions['home-prog-toggle'] = () => { progOpen = !progOpen; BG.rerender(); };
  BG.actions['home-a2hs-off'] = (el) => {
    try { localStorage.setItem(A2HS_KEY, '1'); } catch (e) {}
    const b = el.closest('.hm-a2hs'); if (b) b.remove();
  };
  BG.actions['home-del'] = (el) => {
    if (!confirm('Bu kayıt silinsin mi? Kazandığın puanlar da silinir.')) return;
    const id = el.dataset.id, start = +el.dataset.start;
    if (BG.S.sessions.filter((s) => s.id === id).length > 1) { // duplicate ids (e.g. seeded data): remove just this one
      BG.S.sessions = BG.S.sessions.filter((s) => !(s.id === id && s.start === start)); BG.save();
    } else BG.deleteSession(id);
    BG.rerender(); BG.toast('Kayıt silindi');
  };

  /* ───────────── settings sheet ───────────── */
  let selHouse = null;
  function openSettings() {
    selHouse = BG.house().key;
    BG.modal(`<div class="hm-set">
      <button class="hm-x" data-action="close" aria-label="Kapat">✕</button>
      <h2>⚙︎ Ayarlar</h2>
      <label class="lbl" for="hm-name">Adın</label>
      <input id="hm-name" type="text" maxlength="24" autocomplete="off" autocapitalize="words" value="${esc(BG.name())}">
      <label class="lbl">Binan</label>
      <div class="houses">${BG.houseButtonsHTML(selHouse, 'home-house')}</div>
      <button class="btn block hm-save" data-action="home-save">Kaydet</button>
      <button class="btn-ghost block hm-gap" data-action="home-letter">💌 Mektubu tekrar oku</button>
      <hr>
      <h3 class="hm-h3">🗝️ Yedek</h3>
      <p class="hm-p">Verilerin sadece bu telefonda saklanır, arada bir yedek al.</p>
      <button class="btn-ghost block" data-action="home-share">📤 Yedeği paylaş</button>
      <label class="lbl" for="hm-imp">Yedekten geri yükle</label>
      <textarea id="hm-imp" rows="3" placeholder="Yedek metnini buraya yapıştır…" autocomplete="off" autocorrect="off" spellcheck="false"></textarea>
      <button class="btn-ghost block hm-gap" data-action="home-import">♻️ Yedeği geri yükle</button>
      <hr>
      <button class="btn-ghost danger block" data-action="home-reset">Her şeyi sıfırla</button>
      <p class="hm-foot">Befo Gymo · 💛 ile yapıldı</p>
    </div>`, { onClose: () => BG.applyTheme() });
  }
  BG.actions['home-settings'] = openSettings;
  BG.actions['home-house'] = (el) => {
    selHouse = el.dataset.house;
    document.querySelectorAll('#modal .house-btn').forEach((b) => b.classList.toggle('on', b === el));
    BG.applyTheme(selHouse);
  };
  BG.actions['home-save'] = () => {
    const name = (document.getElementById('hm-name').value || '').trim() || BG.DEFAULT_NAME;
    BG.S.profile = Object.assign({ joined: Date.now() }, BG.S.profile || {}, { name, house: selHouse || BG.house().key });
    BG.save(); BG.closeModal(); BG.rerender();
    BG.toast(`Kaydedildi ${BG.house().crest} 💛`);
  };
  BG.actions['home-letter'] = () => { BG.closeModal(); BG.go('letter'); };
  BG.actions['home-share'] = async () => {
    const text = BG.exportData();
    if (navigator.share) {
      try { await navigator.share({ title: 'Befo Gymo yedeği', text }); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(text); BG.toast('Yedek panoya kopyalandı 📋'); }
    catch (e) {
      const ta = document.getElementById('hm-imp');
      if (ta) { ta.value = text; ta.focus(); ta.select(); }
      BG.toast('Kutudaki metni kopyalayıp sakla 📋', 3000);
    }
  };
  BG.actions['home-import'] = () => {
    const txt = (document.getElementById('hm-imp').value || '').trim();
    if (!txt) return BG.toast('Önce yedek metnini yapıştır');
    if (!confirm('Bu telefondaki veriler yedektekiyle değiştirilecek. Devam edilsin mi?')) return;
    try {
      BG.importData(txt);
      BG.closeModal(); BG.applyTheme();
      if (BG.S.profile) BG.rerender(); else BG.go(BG.startView());
      BG.toast('Yedek geri yüklendi ✨');
    } catch (e) {
      BG.toast('Bu yedek okunamadı 😕 Metni eksiksiz yapıştırdığından emin ol', 3200);
    }
  };
  BG.actions['home-reset'] = () => {
    if (!confirm('Tüm antrenmanlar, puanlar ve ayarlar silinecek. Emin misin?')) return;
    if (!confirm('Gerçekten mi? Bu geri alınamaz.')) return;
    BG.resetAll(); BG.closeModal(); BG.go(BG.startView());
  };

  /* ───────────── celebration: catch the Golden Snitch ───────────── */
  const CLOSERS = [
    'Hermione bile bu kadar çalışmadı 📚',
    'Helal be bacıko! 💪',
    'Dumbledore gurur duyardı ✨',
    'Hagrid şu an mendiliyle gözlerini siliyor 🤧',
    'McGonagall bile “Bina’ya 10 puan!” dedi 💛',
    'Bu tempoyla Quidditch takımı seni istiyor 🧹',
  ];
  const reduceMotion = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  function snitchHTML(cls) {
    return `<div class="hm-snitch ${cls || ''}" aria-hidden="true">
      <span class="hm-wing-w l"><i class="hm-wing"></i></span><span class="hm-wing-w r"><i class="hm-wing"></i></span>
      <span class="hm-ball"></span></div>`;
  }

  BG.celebrate = (session) => {
    if (!session) return;
    if (BG.view !== 'home' && BG.views.home) BG.go('home');
    const h = BG.house(); const st = statsOf(session);
    const closer = CLOSERS[(BG.S.sessions.length + Math.floor(Math.random() * CLOSERS.length)) % CLOSERS.length];
    const opts = { center: true, dismissable: false };
    const m = BG.modal(`<div class="hm-cel is-hunt">
      <div class="hm-cel-medal"><span class="hm-cel-crest">${h.crest}</span><span class="hm-cel-slot"></span></div>
      <div class="hm-hunt-only">
        <h2 class="title lg hm-cel-t">Snitch’i yakala!</h2>
        <p class="hm-cel-p">Altın Snitch salonda uçuşuyor… Yakalamak için ona dokun ✨</p>
      </div>
      <div class="hm-done-only">
        <h2 class="title xl hm-cel-t">Fesat tamamlandı!</h2>
        <p class="hm-cel-how"></p>
        <div class="hm-cel-stats">
          <div><span>⏱</span><b>${durTR(minutesOf(session))}</b><small>süre</small></div>
          <div><span>✨</span><b>${st.done}/${st.total}</b><small>büyü</small></div>
          <div><span>🔥</span><b>${BG.streakWeeks()} hafta</b><small>seri</small></div>
        </div>
        <p class="hm-cel-pts"><b>+<span class="hm-cel-n" data-to="${session.points || 0}">0</span> puan</b><span>— ${esc(h.name)} binasına!</span></p>
        <p class="hm-cel-close">${esc(closer)}</p>
        <button class="btn block" data-action="home-cel-ok">Harika 💛</button>
      </div>
    </div>`, opts);
    m.insertAdjacentHTML('beforeend', snitchHTML('fly'));
    const sn = m.querySelector('.hm-snitch.fly');
    const root = m.querySelector('.hm-cel');

    let x = innerWidth / 2, y = innerHeight * 0.25, phase = Math.random() * 10, last = performance.now(), t0 = last;
    let state = 'fly', landFrom = null, landT = 0, lastTrail = 0;
    const LAND_AFTER = reduceMotion() ? 2500 : 6000, LAND_DUR = 1800;
    const slot = () => { const r = root.querySelector('.hm-cel-slot').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
    const place = (px, py, tilt, sc) => { sn.style.transform = `translate3d(${px}px,${py}px,0) rotate(${tilt || 0}deg) scale(${sc == null ? 1 : sc})`; };

    function pathAt(p) {
      const W = innerWidth, H = innerHeight;
      return {
        x: W / 2 + (W / 2 - 44) * Math.sin(p * 0.83 + 0.4) * Math.cos(p * 0.31),
        y: H * 0.5 + (H / 2 - 90) * Math.sin(p * 1.21 + 1.3) + 22 * Math.sin(p * 5.3),
      };
    }

    function trail(px, py) {
      const s = document.createElement('span'); s.className = 'hm-trail'; s.textContent = Math.random() < 0.25 ? '💛' : '✦';
      s.style.left = px + 'px'; s.style.top = py + 'px'; m.appendChild(s); setTimeout(() => s.remove(), 700);
    }

    function frame(now) {
      if (!sn.isConnected || state === 'done' || state === 'caught') return;
      const dt = Math.min(64, now - last) / 1000; last = now;
      const el = now - t0;
      if (state === 'fly' && el > LAND_AFTER) { state = 'land'; landT = now; }
      let speed = 1;
      if (state === 'land') speed = Math.max(0.15, 1 - (now - landT) / LAND_DUR);
      phase += dt * 1.15 * speed;
      let p = pathAt(phase);
      if (state === 'land') {
        const k = Math.min(1, (now - landT) / LAND_DUR), e = k * k * (3 - 2 * k), s = slot();
        p = { x: p.x + (s.x - p.x) * e, y: p.y + (s.y - p.y) * e };
        if (k >= 1) { place(s.x, s.y, 0, 1); return finish(false); }
      }
      const tilt = Math.max(-25, Math.min(25, (p.x - x) * 2.2));
      x = p.x; y = p.y; place(x, y, tilt);
      if (now - lastTrail > 90) { lastTrail = now; trail(x, y); }
      requestAnimationFrame(frame);
    }

    function catchIt(e) {
      if (state !== 'fly' && state !== 'land') return;
      if (e) { e.preventDefault(); e.stopPropagation(); }
      state = 'caught';
      BG.unlockAudio(); BG.chime('win'); BG.burst(sn, 'mix');
      sn.classList.add('caught');
      const s = slot();
      requestAnimationFrame(() => { sn.style.transition = 'transform .65s cubic-bezier(.5,-.3,.3,1)'; place(s.x, s.y, 0, 0.35); });
      setTimeout(() => finish(true), 680);
    }

    function finish(caught) {
      if (state === 'done') return; state = 'done';
      sn.remove();
      root.classList.remove('is-hunt'); root.classList.add('is-done');
      root.querySelector('.hm-cel-how').textContent = caught ? 'Snitch’i yakaladın! 🏅' : 'Snitch avucuna kondu ✨';
      const medal = root.querySelector('.hm-cel-medal');
      medal.insertAdjacentHTML('beforeend', snitchHTML('perch'));
      if (!caught) BG.chime('win');
      setTimeout(() => { BG.burst(medal, 'hearts'); if (!caught) BG.burst(medal, 'sparkles'); }, 60);
      opts.dismissable = true; opts.onClose = () => BG.go('home');
      // count the points up
      const n = root.querySelector('.hm-cel-n'), to = +n.dataset.to, ts = performance.now();
      (function count(now) {
        const k = Math.min(1, (now - ts) / 1100); n.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
        if (k < 1 && n.isConnected) requestAnimationFrame(count);
      })(ts);
      setTimeout(() => { n.textContent = to; }, 1300); // in case rAF is throttled
    }

    sn.addEventListener('pointerdown', catchIt);
    sn.addEventListener('click', catchIt);
    place(x, y);
    requestAnimationFrame(frame);
  };
  BG.actions['home-cel-ok'] = () => BG.closeModal();
})();
