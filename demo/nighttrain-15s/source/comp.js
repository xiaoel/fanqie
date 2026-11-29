// NightTrain · 车票穿过四季 — 15s · everything is a pure function of t
// Contract: window.__seek(t), window.__ready, window.__meta, window.__track, window.__motion
(function () {
  const { clamp, lerp, seg, sstep, ssstep, ease: E } = OM;
  const $ = id => document.getElementById(id);
  const DUR = 15, FPS = 30;

  window.__meta = { dur: DUR, fps: FPS, w: 1920, h: 1080 };

  // ── timeline ───────────────────────────────────────────────────────────
  const T_TICKET = 0.18;
  const L1 = 0.55, L2 = 0.92, RULE = 1.30, CAP = 1.82;
  const IRIS0 = [2.35, 2.95];          // desk → journey, opens from the wax seal
  const SC = [
    { tIn: 2.45, tOut: 5.55, cx: 762, cy: 452, n: '星夜近郊', s: '萤火西站', d: '25 分钟', img: 's1' },
    { tIn: 5.55, tOut: 7.65, cx: 830, cy: 448, n: '月夜麦田', s: '麦浪站', d: '45 分钟', img: 's2' },
    { tIn: 7.65, tOut: 9.75, cx: 842, cy: 450, n: '雪山隧道', s: '松雪站', d: '90 分钟', img: 's3' },
    { tIn: 9.75, tOut: 11.45, cx: 828, cy: 470, n: '海上日出', s: '灯塔长堤', d: '120 分钟', img: 's4' },
  ];
  const IRIS_D = 0.50;
  const P0 = 3.12, P1 = 11.45;         // timer runs 25:00 → 00:00
  const VEIL = [11.45, 12.05];
  const END_MARK = 12.12, END_EN = 12.86, END_TAG = 13.38, END_FOOT = 13.96;

  // ── DOM ────────────────────────────────────────────────────────────────
  const desk = $('desk'), ticket = $('ticket'), seal = $('seal'), stub = $('stub'), tmain = $('main');
  const l1 = $('l1'), l2 = $('l2'), rule = $('rule'), cap = $('cap'), eyebrow = $('eyebrow');
  const journey = $('journey'), scEls = SC.map(s => $(s.img));
  const tin = $('tin'), tnum = $('tnum');
  const stn = $('stn'), stnN = $('stnN'), stnS = $('stnS');
  const railfill = $('railfill'), mark = $('mark');
  const veil = $('veil'), end = $('end');
  const mark2 = $('mark2'), en2 = $('en2'), tag2 = $('tag2'), foot2 = $('foot2');
  const hud = $('hud');
  const titleEl = $('title'), say = $('say'), saySpan = say.querySelector('span');
  const feats = [...document.querySelectorAll('#feats span')];
  const SAY = ['专注时长，决定窗外的风景', '专注越久，车窗外走得越远',
               '没有排行榜，只有一扇窗和一只猫', '每一程，到站都盖一枚火漆印'];

  // wordmark letters
  const MARK = [...'夜行慢车'].map(ch => { const s = document.createElement('span'); s.textContent = ch; mark2.appendChild(s); return s; });

  // iris edge — the wax ring that spreads into the next scene
  const ring = document.createElement('div');
  ring.style.cssText = 'position:absolute;z-index:35;left:0;top:0;border-radius:50%;pointer-events:none;' +
    'border:2.5px solid rgba(200,90,66,.55);box-shadow:0 0 40px 6px rgba(200,90,66,.22);transform-origin:0 0;opacity:0';
  $('stage').appendChild(ring);
  ring.style.left = seal.getBoundingClientRect().left + 'px';
  ring.style.top = seal.getBoundingClientRect().top + 'px';

  // paper grain — fixed, so holds stay byte-identical
  (function grain() {
    const c = document.createElement('canvas'); c.width = c.height = 180;
    const g = c.getContext('2d'), im = g.createImageData(180, 180);
    let s = 20261129;
    const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
    for (let i = 0; i < im.data.length; i += 4) {
      const v = rnd() > .5 ? 255 : 0; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 26;
    }
    g.putImageData(im, 0, 0);
    $('grain').style.background = 'url(' + c.toDataURL() + ')';
  })();

  const fmt = s => {
    s = Math.max(0, Math.floor(s));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  };

  let activeScene = -2, sayIdx = -2;

  function sceneOpacity(t, i) {
    const s = SC[i];
    if (t < s.tIn) return 0;
    return 1;
  }

  function seek(t) {
    t = clamp(t, 0, DUR);

    // ── desk: a push-in centred on the wax seal (the world stays put under the origin) ──
    const ds = 1 + 0.55 * E.cubicInOut(seg(t, 2.02, 2.84));
    desk.style.transform = ds > 1.0001 ? `scale(${ds.toFixed(5)})` : 'none';
    ticket.style.transform = 'rotate(-3.1deg)';
    // the card stays (it is the thing the camera pushes through); only its print fades, so no ghost type
    const fadePrint = String(1 - E.smooth(seg(t, 2.42, 2.62)));

    stub.style.opacity = fadePrint; tmain.style.opacity = fadePrint;
    const dim = 1 - E.smooth(seg(t, 2.00, 2.30));
    const wt = OM.wordRise(t, 0.24, { dist: 34, omega: 18 });
    titleEl.style.opacity = wt.op * dim; titleEl.style.transform = `translateY(${wt.y.toFixed(2)}px)`;
    const w1 = OM.wordRise(t, L1, { dist: 22 }); eyebrow.style.opacity = w1.op * .9 * dim;
    const w1b = OM.wordRise(t, L1 + .08, { dist: 26 }); l1.style.opacity = w1b.op * dim; l1.style.transform = `translateY(${w1b.y}px)`;
    const w2 = OM.wordRise(t, L2, { dist: 40, omega: 19 }); l2.style.opacity = w2.op * dim; l2.style.transform = `translateY(${w2.y}px) scale(${w2.s})`;
    const rk = E.expoOut(seg(t, RULE, RULE + .55));
    rule.style.transform = `scaleX(${rk})`; rule.style.opacity = dim;
    const wc = OM.wordRise(t, CAP, { dist: 18 }); cap.style.opacity = wc.op * dim; cap.style.transform = `translateY(${wc.y}px)`;

    // ── journey scenes (each opens from the previous scene's light) ──
    let ringShown = false;
    for (let i = 0; i < SC.length; i++) {
      const s = SC[i], el = scEls[i];
      if (t < s.tIn - 0.01) { el.style.opacity = 0; el.style.clipPath = 'circle(0px at 50% 50%)'; continue; }
      el.style.opacity = 1;
      const ir = OM.iris(t, s.tIn, s.tIn + IRIS_D, s.cx, s.cy);
      el.style.clipPath = `circle(${ir.r.toFixed(1)}px at ${s.cx}px ${s.cy}px)`;
      if (!ir.covered && t >= s.tIn) {
        ringShown = true;
        ring.style.opacity = String(0.8 * Math.pow(1 - ir.k, 0.55));
        ring.style.width = ring.style.height = (ir.r * 2).toFixed(1) + 'px';
        ring.style.transform = `translate(-50%,-50%)`;
        ring.style.left = s.cx + 'px'; ring.style.top = s.cy + 'px';
      }
      // slow drift then a true hold
      const dk = OM.drift(t, s.tIn + 0.12, s.tIn + 0.78, 0.055);
      const tx = -34 * ((dk - 1) / 0.055);
      el.querySelector('img').style.transform = `scale(${(1.055 * dk).toFixed(5)}) translate(${tx.toFixed(2)}px, ${(tx * .18).toFixed(2)}px)`;
    }
    if (!ringShown) ring.style.opacity = 0;

    journey.style.opacity = t >= IRIS0[0] ? 1 : 0;
    desk.style.zIndex = 10;

    // ── scene index ──
    let idx = -1; for (let i = 0; i < SC.length; i++) if (t >= SC[i].tIn) idx = i;
    if (idx !== activeScene) {
      activeScene = idx;
      if (idx >= 0) { stnN.textContent = SC[idx].n; stnS.textContent = SC[idx].s + ' · ' + SC[idx].d; }
    }

    // ── timer chip ──
    const tinK = OM.popIn(t, P0, { rise: 26, s0: .92, omega: 17 });
    tin.style.opacity = tinK.op; tin.style.transform = `translateY(${tinK.dy}px)`;
    // one value per leg: at 180× speed a per-frame clock blends two digits inside the shutter
    const legT = idx >= 0 ? SC[idx].tIn : P0;
    const rem = t >= P1 ? 0 : 25 * 60 * (1 - clamp((legT - P0) / (P1 - P0), 0, 1));
    tnum.textContent = fmt(rem);

    // ── station pill ──
    if (idx < 0) { stn.style.opacity = 0; }
    else {
      const s = SC[idx];
      const mr = OM.maskRise(t, s.tIn + .06, 0, { dist: 1, stagger: 0 });
      const out = ssstep(s.tOut - .16, s.tOut, t);
      stn.style.opacity = String(clamp(mr.k, 0, 1) * (1 - out));
      stn.style.transform = `translateY(${(mr.y * 34 + out * -26).toFixed(2)}px) scale(${(0.96 + 0.04 * mr.k).toFixed(3)})`;
    }

    // ── narration: one explainer line per leg ──
    if (idx < 0) { say.style.opacity = 0; }
    else {
      if (sayIdx !== idx) { sayIdx = idx; saySpan.textContent = SAY[idx]; }
      const sr = OM.wordRise(t, SC[idx].tIn + 0.16, { dist: 20, omega: 20 });
      const so = ssstep(SC[idx].tOut - 0.22, SC[idx].tOut, t);
      say.style.opacity = String(clamp(sr.op, 0, 1) * (1 - so));
      say.style.transform = `translateY(${(sr.y - so * 12).toFixed(2)}px)`;
    }

    // ── rail: steps to each station, then holds ──
    const railA = OM.popIn(t, P0 + .18, { rise: 16 });
    $('rail').style.opacity = railA.op;
    if (idx >= 0) {
      const from = Math.max(0, idx - 1) / 3, to = idx / 3;
      const k = E.expoOut(seg(t, SC[idx].tIn - .06, SC[idx].tIn + .26));
      const p = lerp(from, to, k);
      mark.style.left = (p * 100).toFixed(2) + '%';
      railfill.style.transform = `scaleX(${p.toFixed(4)})`;
      const nodes = $('rail').querySelectorAll('.node');
      nodes.forEach((n, j) => n.classList.toggle('on', j <= idx));
    }

    // ── veil: the sun blooms into the brand card ──
    const v = OM.iris(t, VEIL[0], VEIL[1], SC[3].cx, SC[3].cy, { curve: E.expoInOut, r0: 78 });
    veil.style.clipPath = t < VEIL[0] ? 'circle(0px at 828px 470px)'
      : `circle(${v.r.toFixed(1)}px at ${SC[3].cx}px ${SC[3].cy}px)`;

    // ── end card ──
    end.style.opacity = t >= VEIL[1] - .02 ? 1 : 0;
    MARK.forEach((el, i) => {
      const d = OM.letterDrop(t, END_MARK, i, { stagger: .085, dist: 64, omega: 22, zeta: .52 });
      el.style.opacity = d.op;
      el.style.transform = `translateY(${d.y.toFixed(2)}px) scale(${d.sx.toFixed(3)},${d.sy.toFixed(3)})`;
    });
    const e2 = OM.wordRise(t, END_EN, { dist: 16, fade: 1.2 }); en2.style.opacity = e2.op; en2.style.transform = `translateY(${e2.y}px)`;
    const tg = OM.wordRise(t, END_TAG, { dist: 22, fade: 1.2 }); tag2.style.opacity = tg.op; tag2.style.transform = `translateY(${tg.y}px)`;
    const ft = OM.wordRise(t, END_FOOT, { dist: 14, fade: 1.2 }); foot2.style.opacity = ft.op; foot2.style.transform = `translateY(${ft.y}px)`;
    feats.forEach((el, i) => {
      const f = OM.wordRise(t, 13.92 + i * 0.09, { dist: 14, fade: 1.2 });
      el.style.opacity = f.op; el.style.transform = `translateY(${f.y.toFixed(2)}px)`;
    });

    if (hud.style.display !== 'none') hud.textContent = 't=' + t.toFixed(2);
    return Promise.resolve(true);
  }

  // ── optional track (probe follows these instead of auto-tracking) ──
  window.__trackUnused = function (t) {
    const tk = ticket.getBoundingClientRect(), st = stn.getBoundingClientRect();
    return {
      hand: [960, 540],
      seal: { x: SC[0].cx, y: SC[0].cy, w: 0, h: 0, op: t > VEIL[0] ? 1 : 0 },
      pill: { x: st.left, y: st.top, w: st.width, h: st.height, op: parseFloat(stn.style.opacity || 0) },
    };
  };

  // ── shutter sizing ──
  window.__motion = function (t0, t1) {
    let m = 0;
    for (const s of SC) if (t1 > s.tIn && t0 < s.tIn + IRIS_D) m = Math.max(m, 1340 * (t1 - t0) / IRIS_D);
    if (t1 > VEIL[0] && t0 < VEIL[1]) m = Math.max(m, 1340 * (t1 - t0) / (VEIL[1] - VEIL[0]));
    if (t1 > T_TICKET && t0 < T_TICKET + .5) m = Math.max(m, 260 * (t1 - t0) / .5);
    if (t1 > END_MARK && t0 < END_MARK + .6) m = Math.max(m, 220 * (t1 - t0) / .6);
    return m;
  };

  // ── ready ──
  window.__ready = (async function () {
    try { await document.fonts.load('400 104px WenKai'); await document.fonts.load('400 58px WenKai'); } catch (e) { }
    await document.fonts.ready;
    // static art is already fetched by the load event; decode() hangs on file:// in headless Chromium
    await Promise.all([...document.images].map(i => new Promise(r => {
      if (i.complete && i.naturalWidth > 0) return r();
      i.onload = i.onerror = r;
    })));
    // re-place the ring after layout settles
    const r0 = seal.getBoundingClientRect();
    SC[0].cx = r0.left + r0.width / 2; SC[0].cy = r0.top + r0.height / 2;
    desk.style.transformOrigin = SC[0].cx + 'px ' + SC[0].cy + 'px';
    ring.style.left = SC[0].cx + 'px';
    ring.style.top = SC[0].cy + 'px';
    await seek(0);
    if (location.search.includes('play')) {
      const t0 = performance.now();
      const loop = () => { seek(((performance.now() - t0) / 1000) % DUR); requestAnimationFrame(loop); };
      loop();
    }
    return true;
  })();

  window.__seek = seek;

  const q = new URLSearchParams(location.search);
  if (q.has('t')) { hud.style.display = q.has('hud') ? 'block' : 'none'; window.__ready.then(() => seek(parseFloat(q.get('t')))); }
})();