/* Befo Gymo — 8-bit pixel scenes for the rest mode.
   The rest timer drives each scene's story: progress p goes 0 → 1 and at 1 the player wins.
   API: BG.Scenes.start(canvas, capEl, idx) · .setProgress(p) · .stop() · .list[i].title */
(function () {
  'use strict';
  const BG = window.BG;
  const W = 128, H = 84;
  let ctx = null, raf = 0, scene = null, capEl = null, progress = 0, parts = [], last = 0, t0 = 0, st = {};

  /* ───────────── pixel helpers ───────────── */
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[(Math.random() * a.length) | 0];
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  function R(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }
  function P(x, y, c) { R(x, y, 1, 1, c); }
  // sprites are drawn at 2× so characters read well on a phone
  function spr(map, pal, x, y, flip, sc) {
    sc = sc || 2; x = Math.round(x); y = Math.round(y);
    for (let j = 0; j < map.length; j++) {
      const row = map[j];
      for (let i = 0; i < row.length; i++) {
        const c = pal[row[i]]; if (!c) continue;
        R(x + (flip ? row.length - 1 - i : i) * sc, y + j * sc, sc, sc, c);
      }
    }
  }
  function line(x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1, dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1; let err = dx + dy;
    for (let n = 0; n < 400; n++) { P(x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; } }
  }
  function disc(cx, cy, r, c) { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r) P(cx + x, cy + y, c); }
  function ring(cx, cy, r, c) { for (let a = 0; a < 6.283; a += 0.5 / r) P(cx + Math.cos(a) * r, cy + Math.sin(a) * r, c); }
  function sky(top, bottom, y0, y1) { const n = 7, h = (y1 - y0) / n; for (let i = 0; i < n; i++) R(0, y0 + i * h, W, Math.ceil(h) + 1, mix(top, bottom, i / (n - 1))); }
  const STARS = Array.from({ length: 46 }, (_, i) => ({ x: (i * 37 + 11) % W, y: (i * 53 + 7) % 52, s: i % 3 }));
  function stars(t, maxY, bright) { for (const s of STARS) if (s.y < maxY && Math.sin(t * 2 + s.x * 1.7) > -0.7) P(s.x, s.y, bright || (s.s ? '#ffffff' : '#9fb3ff')); }
  function moon(x, y, r) { disc(x, y, r, '#f6efc9'); disc(x + 2, y - 1, r - 2, '#fffbe6'); P(x - 2, y + 1, '#e1d8ad'); P(x + 1, y + 3, '#e1d8ad'); }
  function spawn(x, y, vx, vy, life, c, g) { if (parts.length < 400) parts.push({ x, y, vx, vy, life, max: life, c, g: g || 0 }); }
  function burst(x, y, n, cols, sp, g) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = rnd(sp * 0.3, sp); spawn(x, y, Math.cos(a) * v, Math.sin(a) * v, rnd(0.4, 1), pick(cols), g); } }
  function stepParts(dt) {
    parts = parts.filter((p) => (p.life -= dt) > 0);
    for (const p of parts) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; P(p.x, p.y, p.c); }
  }
  function beam(x0, y0, x1, y1, c, core, t, wob) {
    const n = Math.max(1, Math.hypot(x1 - x0, y1 - y0) | 0);
    for (let i = 0; i <= n; i++) {
      const k = i / n, x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k + Math.sin(k * 18 - t * 28) * (wob == null ? 0.8 : wob);
      P(x, y - 1, c); P(x, y + 1, c); P(x, y, core);
    }
  }
  function castle(col, win, t) {
    const towers = [[4, 30, 8], [18, 22, 10], [38, 34, 7], [56, 16, 12], [78, 28, 8], [94, 22, 10], [114, 32, 9]];
    R(0, 48, W, 24, col);
    for (let x = 0; x < W; x += 4) R(x, 46, 2, 2, col);
    for (const [x, top, w] of towers) {
      R(x, top, w, 50 - top, col);
      for (let i = 0; i < Math.ceil(w / 2) + 3; i++) R(x - 1 + i, top - i - 1, Math.max(1, w + 2 - 2 * i), 1, col);
      for (let y = top + 4; y < 66; y += 6) if ((x + y) % 3) P(x + (w >> 1), y, Math.sin(t * 2 + x + y) > -0.85 ? win : col);
    }
  }

  /* ───────────── sprites ───────────── */
  const HARRY = ['..kkk...', '.kkkkk..', '.kssss..', '.kgsgs..', '..ssss..', '..ryry..', '.bbrbbb.', '.bbbbbbs', '.bbbbbb.', '.bbbbbb.', '.bbbbbb.', '.bb..bb.', '.kk..kk.'];
  const HP = { k: '#1b1b1b', s: '#f2c48d', g: '#46464e', r: '#a3171c', y: '#d3a625', b: '#2a2840' };
  const VOLD = ['..pppp..', '.pppppp.', '.prpprp.', '.pppppp.', '..pppp..', '.kkkkkk.', 'kkkkkkkk', 'pkkkkkkk', '.kkkkkk.', '.kkkkkk.', 'kkkkkkkk', 'kkkkkkkk', 'kkkkkkkk', 'kk.kk.kk'];
  const VP = { p: '#dfe8e1', r: '#e0122a', k: '#16121c' };
  const WHITE = { p: '#fff', r: '#fff', k: '#fff' };
  const STU = ['.hh..', 'hssh.', '.ss..', 'brbbs', 'bbbb.', 'bbbb.', 'b..b.'];
  const DE = ['.kkk.', 'kmmmk', '.mmm.', 'skkkk', 'kkkkk', 'kkkkk', 'kkkkk', 'k.k.k'];
  const DEP = { k: '#0e0b12', m: '#c9ccd1', s: '#e9e3da' };
  const BROOM = ['....kkk...', '...kssk...', '....ss....', '..rbbsss..', '..bbbb....', 'yywwwwwwww', '....bb....'];
  const BP = { k: '#1b1b1b', s: '#f2c48d', r: '#d3a625', b: '#8e1b1b', w: '#8b5a2b', y: '#d9b25f' };
  const DEM = ['..kkk..', '.kkkkk.', '.kvvvk.', 'kkvvvkk', 'kkkkkkk', '.kkkkk.', '.kkkkk.', '.k.k.k.', 'k..k..k'];
  const STAG = ['.......w.w..', '........ww..', '.......www..', '......wwwww.', 'wwwwwwwww...', 'wwwwwwwww...', '.wwwwwww....', '.w.w..w.w...', '.w.w..w.w...'];
  const STAG2 = ['.......w.w..', '........ww..', '.......www..', '......wwwww.', 'wwwwwwwww...', 'wwwwwwwww...', '.wwwwwww....', 'w..w.w..w...', 'w...w...w...'];

  /* ───────────── scenes ───────────── */
  const SCENES = [
    { // 1 — the final duel
      title: 'Son Düello', cap: 'Expelliarmus! ⚡ Avada Kedavra!', win: 'Voldemort yenildi! ⚡ Hogwarts kurtuldu',
      draw(t, dt, p) {
        sky('#070920', '#3a1830', 0, 72); stars(t, 40); moon(104, 12, 6);
        castle('#100d1f', '#f5c542', t);
        if (Math.random() < 0.12) spawn(rnd(10, 120), 47, rnd(-3, 3), rnd(-14, -6), rnd(0.8, 1.6), pick(['#ff7a1a', '#ffb000', '#ff3d00']));
        R(0, 70, W, 14, '#2b2a33'); for (let i = 0; i < W; i += 6) R(i + ((i / 6) % 2) * 3, 72 + ((i / 6) % 3), 3, 1, '#3d3c48');
        const hx = 8, hy = 45, vx = 104, vy = 43;
        const hw = { x: hx + 23, y: hy + 11 }, vw = { x: vx - 7, y: vy + 11 };
        spr(HARRY, HP, hx, hy); line(hx + 16, hy + 15, hw.x, hw.y, '#8b5a2b'); line(hx + 16, hy + 16, hw.x, hw.y + 1, '#6b4420');
        if (p < 1) {
          spr(VOLD, VP, vx, vy); line(vx - 1, vy + 15, vw.x, vw.y, '#e8e4d8'); line(vx - 1, vy + 16, vw.x, vw.y + 1, '#bdb8aa');
          const k = 0.28 + 0.5 * p + Math.sin(t * 3.1) * 0.03 + Math.sin(t * 7.3) * 0.012;
          const cx = hw.x + (vw.x - hw.x) * k, cy = hw.y + Math.sin(t * 5) * 1.2;
          beam(hw.x, hw.y, cx, cy, '#ff3b3b', '#ffd6d6', t); beam(cx, cy, vw.x, vw.y, '#2bff6a', '#d6ffe0', t);
          const r = 3 + ((t * 12) | 0) % 2; disc(cx, cy, r + 1, '#fff2a8'); disc(cx, cy, r - 1, '#ffffff');
          if (Math.random() < 0.7) spawn(cx, cy, rnd(-35, 35), rnd(-35, 15), rnd(0.2, 0.5), pick(['#ffe066', '#ffffff', '#ff6b6b', '#7dffa0']), 40);
          st.dead = 0;
        } else {
          st.dead = (st.dead || 0) + dt;
          if (st.dead < 0.7) { beam(hw.x, hw.y, vx + 6, vy + 12, '#ff3b3b', '#ffd6d6', t); spr(VOLD, ((t * 14) | 0) % 2 ? WHITE : VP, vx, vy); }
          else if (st.dead < 2.2) { for (let i = 0; i < 5; i++) spawn(vx + rnd(0, 16), vy + rnd(0, 28), rnd(4, 16), rnd(-18, -4), rnd(0.8, 1.6), pick(['#16121c', '#3a3346', '#dfe8e1'])); }
          if (st.dead > 0.8 && Math.random() < 0.08) burst(rnd(20, 110), rnd(8, 30), 18, ['#ffd700', '#ff3b3b', '#ffffff', '#ffe066'], 26, 8);
        }
      },
    },
    { // 2 — battle of Hogwarts, tiny armies
      title: 'Hogwarts Savaşı', cap: 'Stupefy! Protego! Ölüm Yiyenler saldırıyor!', win: 'Ölüm Yiyenler kaçtı! 🏰💛',
      init() {
        const hair = ['#1b1b1b', '#7a3b12', '#e0b050', '#c0392b', '#3b2412'], scarf = ['#a3171c', '#1a6b3a', '#1d3f8a', '#e0b020', '#a3171c'];
        st.good = [2, 14, 26, 38, 50].map((x, i) => ({ x, y: 54 + (i % 2) * 3, cd: rnd(0.2, 1.4), pal: { h: hair[i], s: '#f2c48d', r: scarf[i], b: '#2a2840' }, shield: 0 }));
        st.bad = [70, 82, 94, 106, 117].map((x, i) => ({ x, y: 52 + ((i + 1) % 2) * 3, cd: rnd(0.2, 1.4), down: false, thr: (i + 1) / 6 }));
        st.shots = []; st.fw = 0;
      },
      draw(t, dt, p) {
        sky('#0a0b26', '#28204a', 0, 72); stars(t, 44); moon(18, 10, 5);
        castle('#141130', '#ffcf4a', t);
        R(0, 68, W, 16, '#26303a'); for (let i = 0; i < W; i += 5) P(i + 2, 72 + (i % 3) * 3, '#34424e');
        const goodAlive = st.good, badAlive = st.bad.filter((b) => !b.down);
        for (const b of st.bad) if (!b.down && p >= b.thr) { b.down = true; burst(b.x + 5, b.y + 8, 26, ['#7a7a7a', '#b0b0b0', '#3bff6a', '#ffffff'], 22, -6); }
        const fire = (from, to, col, side) => st.shots.push({ x: from.x + (side ? 11 : -2), y: from.y + 6, tx: to.x + 5, ty: to.y + 7, col, side, target: to });
        for (const g of goodAlive) { g.cd -= dt; if (g.cd <= 0 && badAlive.length) { fire(g, pick(badAlive), pick(['#ff4d4d', '#4da6ff', '#ffd23d', '#ff4d4d']), 1); g.cd = rnd(0.7, 1.6); } }
        for (const b of badAlive) { b.cd -= dt; if (b.cd <= 0) { fire(b, pick(goodAlive), '#2bff6a', 0); b.cd = rnd(0.9, 1.9); } }
        st.shots = st.shots.filter((s) => {
          const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy), v = 95 * dt;
          if (d <= v) { if (s.side) burst(s.tx, s.ty, 6, [s.col, '#ffffff'], 18); else s.target.shield = 0.4; return false; }
          s.x += (dx / d) * v; s.y += (dy / d) * v; P(s.x - Math.sign(dx), s.y, s.col); P(s.x, s.y, '#ffffff'); P(s.x + Math.sign(dx), s.y, s.col);
          return true;
        });
        const win = p >= 1;
        for (const g of st.good) {
          const jy = win ? -Math.abs(Math.sin(t * 9 + g.x)) * 4 : 0;
          spr(STU, g.pal, g.x, g.y + jy); R(g.x + 10, g.y + 5 + jy, 2, 1, '#8b5a2b');
          if (g.shield > 0) { g.shield -= dt; ring(g.x + 5, g.y + 7 + jy, 9, '#9fd8ff'); }
        }
        for (const b of st.bad) {
          if (!b.down) { spr(DE, DEP, b.x, b.y); R(b.x - 2, b.y + 6, 2, 1, '#e8e4d8'); }
          else { R(b.x - 2, b.y + 14, 14, 2, '#0e0b12'); R(b.x - 2, b.y + 12, 3, 2, '#c9ccd1'); }
        }
        if (win) { st.fw -= dt; if (st.fw <= 0) { st.fw = 0.35; burst(rnd(15, 113), rnd(8, 32), 26, pick([['#ff4d4d', '#ffd23d'], ['#2e9e5a', '#c9ccd1'], ['#4da6ff', '#c08a4a'], ['#ffd23d', '#ffffff']]), 30, 10); } }
      },
    },
    { // 3 — quidditch, catch the snitch
      title: 'Quidditch Finali', cap: 'Snitch’in peşinde… Daha hızlı! 🧹', win: 'Snitch yakalandı! 🏆 +150 puan',
      init() { st.clouds = Array.from({ length: 6 }, (_, i) => ({ x: i * 26, y: rnd(6, 34), w: rnd(10, 18) })); },
      draw(t, dt, p) {
        sky('#24306e', '#f0a25a', 0, 70);
        disc(108, 58, 7, '#ffcf6b');
        for (const c of st.clouds) { c.x -= dt * (p < 1 ? 22 : 6); if (c.x < -20) { c.x = W + 4; c.y = rnd(6, 34); } R(c.x, c.y, c.w, 3, '#fff1df'); R(c.x + 3, c.y - 2, c.w - 6, 2, '#fff1df'); }
        for (const hx of [96, 106, 116]) { R(hx, 44, 1, 26, '#c9a227'); ring(hx, 40, 4, '#e8c547'); }
        R(0, 66, W, 18, '#3a2a4a');
        const cols = ['#a3171c', '#1a6b3a', '#1d3f8a', '#e0b020'];
        for (let i = 0; i < 8; i++) R(i * 16, 64, 16, 4, cols[i % 4]);
        for (let i = 0; i < 70; i++) P((i * 23) % W, 70 + ((i * 7) % 12), Math.sin(t * 6 + i) > 0 ? pick(['#f2c48d', '#ffd23d', '#ffffff']) : '#3a2a4a');
        const hx = 6 + 64 * Math.min(1, p) + Math.sin(t * 1.3) * 3, hy = 22 + Math.sin(t * 2.1) * 8 * (p < 1 ? 1 : 0.3);
        spr(BROOM, BP, hx, hy);
        let sx, sy;
        if (p < 1) { sx = hx + 26 + (1 - p) * 24 + Math.sin(t * 5.2) * 5; sy = hy + 5 + Math.cos(t * 4.3) * 10 * (1 - p * 0.6); if (Math.random() < 0.3) spawn(sx, sy, rnd(-8, 8), rnd(-8, 8), 0.4, '#ffe680'); }
        else { sx = hx + 17; sy = hy + 6; if (Math.random() < 0.4) burst(sx, sy, 4, ['#ffd700', '#ffffff'], 24); }
        disc(sx, sy, 2, '#ffd23d'); P(sx - 1, sy - 1, '#fff6b0');
        const flap = ((t * 18) | 0) % 2; R(sx - 6, sy - 2 - flap, 3, 1, '#ffffff'); R(sx + 4, sy - 2 - flap, 3, 1, '#ffffff'); R(sx - 5, sy - 1 + flap, 2, 1, '#e8e8e8'); R(sx + 4, sy - 1 + flap, 2, 1, '#e8e8e8');
      },
    },
    { // 4 — Expecto Patronum
      title: 'Dementor Saldırısı', cap: 'Expecto Patronum! 🦌', win: 'Dementorlar kaçtı! Gümüş geyik kazandı ✨',
      init() { st.dem = [0, 1, 2, 3].map((i) => ({ bx: 60 + i * 16, by: 6 + (i % 2) * 14, ph: i * 1.7 })); },
      draw(t, dt, p) {
        const light = Math.min(1, p * 1.2);
        sky(mix('#04060f', '#0d1a3a', light), mix('#0a1020', '#1c3358', light), 0, 64); stars(t, 50); moon(20, 12, 5);
        for (let x = 0; x < W; x += 7) { const h = 10 + ((x * 13) % 9); R(x, 56 - h, 5, h, '#05080c'); R(x + 1, 54 - h, 3, 2, '#05080c'); }
        R(0, 56, W, 28, '#0a1a33'); for (let i = 0; i < 18; i++) P((i * 29 + t * 8) % W, 60 + (i * 5) % 20, '#2c4d7a');
        R(18, 63 + Math.sin(t * 2), 5, 1, '#f6efc9');
        R(0, 68, 34, 16, '#0d1410');
        const hx = 4, hy = 42; spr(HARRY, HP, hx, hy); line(hx + 16, hy + 15, hx + 22, hy + 9, '#8b5a2b');
        const sx = 26 + p * 76, sy = 46 + Math.sin(t * 9) * 1.5;
        ctx.globalAlpha = 0.18 + 0.12 * Math.sin(t * 4); disc(sx + 12, sy + 9, (14 + p * 10) | 0, '#bfe8ff'); ctx.globalAlpha = 1;
        beam(hx + 22, hy + 9, sx + 2, sy + 10, '#9fd8ff', '#ffffff', t, 0.5);
        spr(((t * 8) | 0) % 2 ? STAG : STAG2, { w: '#e6f7ff' }, sx, sy);
        if (Math.random() < 0.6) spawn(sx + rnd(0, 22), sy + rnd(0, 16), rnd(-14, -4), rnd(-6, 6), rnd(0.4, 0.9), pick(['#bfe8ff', '#ffffff']));
        for (const d of st.dem) {
          const push = Math.max(0, sx + 28 - d.bx) * (p < 1 ? 1 : 2.5);
          const x = d.bx + push + Math.sin(t * 1.4 + d.ph) * 4, y = d.by + Math.sin(t * 2 + d.ph) * 3 - push * 0.2;
          ctx.globalAlpha = Math.max(0, 1 - push / 40); spr(DEM, { k: '#25222e', v: '#000000' }, x, y); ctx.globalAlpha = 1;
          if (push < 30 && Math.random() < 0.1) spawn(x + 7, y + 18, rnd(-3, 3), rnd(2, 6), 0.8, '#1a1822');
        }
      },
    },
    { // 5 — the dragon task
      title: 'Ejderha Görevi', cap: 'Ateşten kaç, yumurtayı kap! 🔥', win: 'Altın yumurta senin! 🥚✨',
      init() { st.breath = 0; st.next = 1.2; },
      draw(t, dt, p) {
        sky('#2a1a3a', '#c0603a', 0, 66);
        for (let x = 0; x < W; x += 9) R(x, 30 + ((x * 7) % 10), 9, 40, '#3a2a30');
        R(0, 64, W, 20, '#5a4434'); for (let i = 0; i < 16; i++) R((i * 31) % W, 66 + (i * 3) % 14, 3, 2, '#6e5643');
        const won = p >= 1;
        const hx = 10 + Math.sin(t * 0.9) * 10 + p * 26, hy = 16 + Math.sin(t * 1.8) * 10 * (won ? 0.3 : 1);
        const headX = 74, headY = 34 + Math.max(-6, Math.min(6, (hy - 22) * 0.3)) + (won ? Math.sin(t * 20) : 0);
        const flap = Math.sin(t * 4) * 4;
        for (let i = 0; i < 12; i++) R(92 + i, 40 - i + flap * (i / 12), 1, 10 + i, '#2c3a2a');
        R(86, 46, 30, 14, '#1f2a22'); R(88, 54, 26, 5, '#36493a');
        for (let i = 0; i < 6; i++) P(88 + i * 5, 45, '#b0813a');
        R(88, 59, 4, 6, '#1f2a22'); R(108, 59, 4, 6, '#1f2a22');
        for (let i = 0; i < 12; i++) { R(116 + i, 50 + Math.sin(t * 3 + i * 0.5) * 2, 2, 2, '#1f2a22'); if (i % 3 === 0) P(117 + i, 49 + Math.sin(t * 3 + i * 0.5) * 2, '#b0813a'); }
        line(86, 48, headX + 6, headY + 3, '#1f2a22'); line(87, 49, headX + 7, headY + 4, '#1f2a22'); line(88, 50, headX + 8, headY + 5, '#1f2a22');
        R(headX, headY, 9, 5, '#1f2a22'); R(headX - 3, headY + 2, 4, 3, '#1f2a22');
        P(headX + 3, headY + 1, '#ffd000'); P(headX + 6, headY - 1, '#b0813a'); P(headX + 7, headY - 2, '#b0813a'); P(headX + 8, headY - 1, '#b0813a');
        st.next -= dt;
        if (st.next <= 0) { st.breath = 0.9; st.next = rnd(1.6, 2.6); }
        if (st.breath > 0 || won) {
          st.breath -= dt;
          const ang = won ? -1.9 : Math.atan2(hy + 30 - (headY + 3), hx + 6 - (headX - 3));
          for (let i = 0; i < 6; i++) { const a = ang + rnd(-0.18, 0.18), v = rnd(40, 70); spawn(headX - 3, headY + 3, Math.cos(a) * v, Math.sin(a) * v, rnd(0.3, 0.7), pick(['#ff4500', '#ffa500', '#ffd700', '#ff2200'])); }
        }
        let ex = 82, ey = 59;
        if (won) { ex = hx + 17; ey = hy + 8; if (Math.random() < 0.4) burst(ex, ey, 4, ['#ffd700', '#ffffff'], 22); }
        R(ex - 1, ey - 2, 3, 5, '#e8c547'); R(ex - 2, ey - 1, 5, 3, '#e8c547'); P(ex - 1, ey - 1, '#fff6b0');
        spr(BROOM, BP, hx, hy);
      },
    },
  ];

  /* ───────────── loop ───────────── */
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    ctx.globalAlpha = 1;
    scene.draw((now - t0) / 1000, dt, progress);
    stepParts(dt);
    if (capEl) { const txt = progress >= 1 ? scene.win : scene.cap; if (capEl.textContent !== txt) capEl.textContent = txt; }
  }

  BG.Scenes = {
    list: SCENES,
    running: () => !!raf,
    start(canvas, cap, idx) {
      this.stop();
      ctx = canvas.getContext('2d'); ctx.imageSmoothingEnabled = false;
      capEl = cap; scene = SCENES[((idx % SCENES.length) + SCENES.length) % SCENES.length];
      parts = []; st = {}; progress = 0;
      if (scene.init) scene.init();
      last = t0 = performance.now(); raf = requestAnimationFrame(frame);
      return scene;
    },
    setProgress(p) { progress = Math.max(0, Math.min(1, p)); },
    stop() { if (raf) cancelAnimationFrame(raf); raf = 0; },
  };
})();
