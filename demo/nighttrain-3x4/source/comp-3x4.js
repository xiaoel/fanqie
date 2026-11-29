// NightTrain · 3:4 (1080x1440) · 22.5s · every value is a pure function of t
(function () {
  const { clamp, lerp, seg, ssstep, ease: E } = OM;
  const $ = id => document.getElementById(id);
  const DUR = 22.5, FPS = 30;
  window.__meta = { dur: DUR, fps: FPS, w: 1080, h: 1440 };

  const CARD = { x: 35, y: 460, w: 1010, h: 568 };
  const IRIS_D = 0.50;
  const SC = [
    { tIn: 2.45, tOut: 5.55, cx: 854, cy: 209, n: '星夜近郊', s: '萤火西站', d: '25 分钟', img: 's1' },
    { tIn: 5.55, tOut: 7.65, cx: 420, cy: 236, n: '月夜麦田', s: '麦浪站', d: '45 分钟', img: 's2' },
    { tIn: 7.65, tOut: 9.75, cx: 426, cy: 238, n: '雪山隧道', s: '松雪站', d: '90 分钟', img: 's3' },
    { tIn: 9.75, tOut: 11.45, cx: 444, cy: 256, n: '海上日出', s: '灯塔长堤', d: '120 分钟', img: 's4' }
  ];
  const FEAT = [
    { tIn: 11.95, tOut: 14.35, n: '皮肤市场', s: '12 套手绘窗景', el: 'f1' },
    { tIn: 14.35, tOut: 16.35, n: '手账足迹', s: '里程 · 路线 · 印章', el: 'f2' },
    { tIn: 16.35, tOut: 18.15, n: '轻声工坊', s: '雨声 · 炉火 · 钟摆', el: 'f3' }
  ];
  const SAY = ['专注时长，决定窗外的风景', '专注越久，车窗外走得越远', '没有排行榜，也完全免费',
               '每一程，到站都盖一枚火漆印', '12 套手绘窗景，随时换一扇',
               '走过的每一程，都留在手账里', '雨声、炉火、钟摆，自己调'];
  const PILLS = SC.map(x => ({ tIn: x.tIn, tOut: x.tOut, n: x.n, sub: x.s + ' · ' + x.d, k: 'NOW PASSING' }))
    .concat(FEAT.map(x => ({ tIn: x.tIn, tOut: x.tOut, n: x.n, sub: x.s, k: 'NOW OPEN' })));

  const P0 = 3.12, P1 = 11.45;
  const VEIL = [18.15, 18.75], VEIL_C = [CARD.x + 444, CARD.y + 256];
  const END_FREE = 19.05, END_MARK = 19.26, END_EN = 19.96, END_TAG = 20.46, END_FEAT = 20.96, END_FOOT = 21.16;
  const L1 = 0.62, L2 = 1.00, RULE = 1.38, CAP = 1.46;

  const desk = $('desk'), deskcard = $('deskcard'), ticket = $('ticket');
  const stub = $('stub'), tmain = $('main');
  const eyebrow = $('eyebrow'), titleEl = $('title'), l1 = $('l1'), l2 = $('l2'), rule = $('rule'), cap = $('cap');
  const scEls = SC.map(s => $(s.img));
  const fEls = FEAT.map(f => $(f.el));
  const tin = $('tin'), tnum = $('tnum');
  const say = $('say'), saySpan = say.querySelector('span');
  const stn = $('stn'), stnK = $('stnK'), stnN = $('stnN'), stnS = $('stnS');
  const rail = $('rail'), railfill = $('railfill'), mark = $('mark');
  const veil = $('veil'), end = $('end'), free = $('free'), freej = $('freej');
  const mark2 = $('mark2'), en2 = $('en2'), tag2 = $('tag2'), foot2 = $('foot2');
  const feats = [...document.querySelectorAll('#feats span')];
  const hud = $('hud');

  const MARK = [...'夜行慢车'].map(ch => { const s = document.createElement('span'); s.textContent = ch; mark2.appendChild(s); return s; });

  const ring = document.createElement('div');
  ring.style.cssText = 'position:absolute;z-index:35;left:0;top:0;border-radius:50%;pointer-events:none;' +
    'border:2.5px solid rgba(200,90,66,.5);box-shadow:0 0 40px 6px rgba(200,90,66,.2);transform-origin:0 0;opacity:0';
  $('stage').appendChild(ring);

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

  const fmt = s => { s = Math.max(0, Math.floor(s)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
  let activePill = -2, sayIdx = -2;

  function seek(t) {
    t = clamp(t, 0, DUR);

    // ── opening copy ──
    const dim = 1 - E.smooth(seg(t, 2.02, 2.30));
    stub.style.opacity = String(1 - E.smooth(seg(t, 2.42, 2.62)));
    tmain.style.opacity = String(1 - E.smooth(seg(t, 2.42, 2.62)));
    const we = OM.wordRise(t, 0.20, { dist: 18 }); eyebrow.style.opacity = we.op * .92 * dim;
    const wt = OM.wordRise(t, 0.28, { dist: 30, omega: 18 }); titleEl.style.opacity = wt.op * dim; titleEl.style.transform = `translateY(${wt.y.toFixed(2)}px)`;
    const w1 = OM.wordRise(t, L1, { dist: 22 }); l1.style.opacity = w1.op * dim; l1.style.transform = `translateY(${w1.y.toFixed(2)}px)`;
    const w2 = OM.wordRise(t, L2, { dist: 36, omega: 19 }); l2.style.opacity = w2.op * dim; l2.style.transform = `translateY(${w2.y.toFixed(2)}px) scale(${w2.s})`;
    rule.style.transform = `scaleX(${E.expoOut(seg(t, RULE, RULE + .55))})`; rule.style.opacity = dim;
    const wc = OM.wordRise(t, CAP, { dist: 16 }); cap.style.opacity = wc.op * dim; cap.style.transform = `translateY(${wc.y.toFixed(2)}px)`;

    // ── the card: push into the seal, the world opens inside the card ──
    const ds = 1 + 0.55 * E.cubicInOut(seg(t, 2.02, 2.84));
    deskcard.style.transform = ds > 1.0001 ? `scale(${ds.toFixed(5)})` : 'none';
    ticket.style.transform = 'rotate(-2.4deg)';

    let ringShown = false;
    for (let i = 0; i < SC.length; i++) {
      const s = SC[i], el = scEls[i];
      if (t < s.tIn - 0.01) { el.style.opacity = 0; el.style.clipPath = 'circle(0px at 50% 50%)'; continue; }
      el.style.opacity = 1;
      const ir = OM.iris(t, s.tIn, s.tIn + IRIS_D, s.cx, s.cy, { W: CARD.w, H: CARD.h });
      el.style.clipPath = `circle(${ir.r.toFixed(1)}px at ${s.cx}px ${s.cy}px)`;
      if (!ir.covered && t >= s.tIn) {
        ringShown = true;
        ring.style.opacity = String(0.8 * Math.pow(1 - ir.k, 0.55));
        ring.style.width = ring.style.height = (ir.r * 2).toFixed(1) + 'px';
        ring.style.transform = 'translate(-50%,-50%)';
        ring.style.left = (CARD.x + s.cx) + 'px'; ring.style.top = (CARD.y + s.cy) + 'px';
      }
      const dk = OM.drift(t, s.tIn + 0.12, s.tIn + 0.78, 0.055);
      const tx = -30 * ((dk - 1) / 0.055);
      el.querySelector('img').style.transform = `scale(${(1.05 * dk).toFixed(5)}) translate(${tx.toFixed(2)}px, ${(tx * .18).toFixed(2)}px)`;
    }
    if (!ringShown || t > 12.4) ring.style.opacity = 0;
    deskcard.style.opacity = t >= 2.95 ? 0 : 1;

    // ── feature pages: the first opens from the sun, the next two slide in ──
    const f1 = OM.iris(t, FEAT[0].tIn, FEAT[0].tIn + IRIS_D, 444, 256, { W: CARD.w, H: CARD.h });
    fEls[0].style.opacity = t >= FEAT[0].tIn ? 1 : 0;
    fEls[0].style.clipPath = `circle(${f1.r.toFixed(1)}px at 444px 256px)`;
    const k2 = E.cubicInOut(seg(t, FEAT[1].tIn, FEAT[1].tIn + .45));
    const k3 = E.cubicInOut(seg(t, FEAT[2].tIn, FEAT[2].tIn + .45));
    const ZOOM = [{ s: 1.72, o: '26% 26%' }, { s: 1.32, o: '50% 54%' }, { s: 1.85, o: '24% 30%' }];
    fEls.forEach((el, i) => {
      const im = el.querySelector('img');
      im.style.transformOrigin = ZOOM[i].o;
      const grow = 1 + 0.05 * E.smooth(seg(t, FEAT[i].tIn, FEAT[i].tOut));
      im.style.transform = `scale(${(ZOOM[i].s * grow).toFixed(4)})`;
    });
    fEls[0].style.transform = `translateX(${(-k2 * 190).toFixed(1)}px)`;
    fEls[1].style.opacity = t >= FEAT[1].tIn ? 1 : 0;
    fEls[1].style.transform = `translateX(${((1 - k2) * 1010 - k3 * 190).toFixed(1)}px)`;
    fEls[2].style.opacity = t >= FEAT[2].tIn ? 1 : 0;
    fEls[2].style.transform = `translateX(${((1 - k3) * 1010).toFixed(1)}px)`;

    // ── timer ──
    const tinK = OM.popIn(t, P0, { rise: 24, s0: .93, omega: 17 });
    const tinOut = ssstep(11.34, 11.54, t);
    tin.style.opacity = String(tinK.op * (1 - tinOut));
    tin.style.transform = `translateY(${tinK.dy.toFixed(2)}px)`;
    const legIdx = t < P1 ? Math.max(0, SC.filter(s => t >= s.tIn).length - 1) : 0;
    const legT = t < P1 ? SC[legIdx].tIn : P0;
    const rem = t >= P1 ? 0 : 25 * 60 * (1 - clamp((legT - P0) / (P1 - P0), 0, 1));
    tnum.textContent = fmt(rem);

    // ── one caption + one pill for every section (journey legs, then the three pages) ──
    let pi = -1; for (let i = 0; i < PILLS.length; i++) if (t >= PILLS[i].tIn) pi = i;
    if (pi !== activePill) {
      activePill = pi;
      if (pi >= 0) { stnK.textContent = PILLS[pi].k; stnN.textContent = PILLS[pi].n; stnS.textContent = PILLS[pi].sub; }
    }
    if (pi < 0) { stn.style.opacity = 0; say.style.opacity = 0; }
    else {
      const p = PILLS[pi];
      const mr = OM.maskRise(t, p.tIn + .06, 0, { dist: 1, stagger: 0 });
      const out = ssstep(p.tOut - .16, p.tOut, t);
      stn.style.opacity = String(clamp(mr.k, 0, 1) * (1 - out));
      stn.style.transform = `translateY(${(mr.y * 30 + out * -22).toFixed(2)}px) scale(${(0.97 + 0.03 * mr.k).toFixed(3)})`;

      if (sayIdx !== pi) { sayIdx = pi; saySpan.textContent = SAY[pi]; }
      const sr = OM.wordRise(t, p.tIn + .16, { dist: 18, omega: 20 });
      say.style.opacity = String(clamp(sr.op, 0, 1) * (1 - out));
      say.style.transform = `translateY(${(sr.y - out * 10).toFixed(2)}px)`;
    }

    // ── rail: the four stations only ──
    const railOut = ssstep(11.34, 11.54, t);
    rail.style.opacity = OM.popIn(t, P0 + .18, { rise: 14 }).op * (1 - railOut);
    if (pi >= 0 && pi < 4) {
      const from = Math.max(0, pi - 1) / 3, to = pi / 3;
      const k = E.cubicOut(seg(t, PILLS[pi].tIn - .06, PILLS[pi].tIn + .34));
      const pr = lerp(from, to, k);
      mark.style.left = (pr * 100).toFixed(2) + '%';
      railfill.style.transform = `scaleX(${pr.toFixed(4)})`;
      rail.querySelectorAll('.node').forEach((n, j) => n.classList.toggle('on', j <= pi));
    }

    // ── free badge ──
    const fj = OM.popIn(t, 1.46, { rise: 16, s0: .92, omega: 18 });
    freej.style.opacity = String(fj.op * (1 - ssstep(VEIL[0] - .18, VEIL[0], t)));
    freej.style.transform = `translateY(${fj.dy.toFixed(2)}px) scale(${fj.s.toFixed(3)})`;

    // ── the sun becomes the brand card ──
    const v = OM.iris(t, VEIL[0], VEIL[1], VEIL_C[0], VEIL_C[1], { W: 1080, H: 1440, curve: E.expoInOut, r0: 64 });
    veil.style.clipPath = t < VEIL[0] ? `circle(0px at ${VEIL_C[0]}px ${VEIL_C[1]}px)`
      : `circle(${v.r.toFixed(1)}px at ${VEIL_C[0]}px ${VEIL_C[1]}px)`;

    // ── end card ──
    end.style.opacity = t >= VEIL[1] - .02 ? 1 : 0;
    const fp = OM.popIn(t, END_FREE, { rise: 18, s0: .9, omega: 20 });
    free.style.opacity = fp.op; free.style.transform = `translateY(${fp.dy.toFixed(2)}px) scale(${fp.s.toFixed(3)})`;
    MARK.forEach((el, i) => {
      const d = OM.letterDrop(t, END_MARK, i, { stagger: .085, dist: 58, omega: 22, zeta: .52 });
      el.style.opacity = d.op; el.style.transform = `translateY(${d.y.toFixed(2)}px) scale(${d.sx.toFixed(3)},${d.sy.toFixed(3)})`;
    });
    const e2 = OM.wordRise(t, END_EN, { dist: 14, fade: 1.2 }); en2.style.opacity = e2.op; en2.style.transform = `translateY(${e2.y.toFixed(2)}px)`;
    const tg = OM.wordRise(t, END_TAG, { dist: 20, fade: 1.2 }); tag2.style.opacity = tg.op; tag2.style.transform = `translateY(${tg.y.toFixed(2)}px)`;
    feats.forEach((el, i) => { const f = OM.wordRise(t, END_FEAT + i * .09, { dist: 12, fade: 1.2 }); el.style.opacity = f.op; el.style.transform = `translateY(${f.y.toFixed(2)}px)`; });
    const ft = OM.wordRise(t, END_FOOT, { dist: 12, fade: 1.2 }); foot2.style.opacity = ft.op * .9; foot2.style.transform = `translateY(${ft.y.toFixed(2)}px)`;

    if (hud.style.display !== 'none') hud.textContent = 't=' + t.toFixed(2);
    return Promise.resolve(true);
  }

  window.__motion = function (t0, t1) {
    let m = 0;
    for (const s of SC) if (t1 > s.tIn && t0 < s.tIn + IRIS_D) m = Math.max(m, 1160 * (t1 - t0) / IRIS_D);
    if (t1 > FEAT[0].tIn && t0 < FEAT[0].tIn + IRIS_D) m = Math.max(m, 1160 * (t1 - t0) / IRIS_D);
    for (const f of FEAT.slice(1)) if (t1 > f.tIn && t0 < f.tIn + .45) m = Math.max(m, 1010 * (t1 - t0) / .45);
    if (t1 > VEIL[0] && t0 < VEIL[1]) m = Math.max(m, 1100 * (t1 - t0) / (VEIL[1] - VEIL[0]));
    if (t1 > END_MARK && t0 < END_MARK + .6) m = Math.max(m, 200 * (t1 - t0) / .6);
    return m;
  };

  window.__ready = (async function () {
    try { await document.fonts.load('400 68px WenKai'); await document.fonts.load('400 60px WenKai'); } catch (e) { }
    await document.fonts.ready;
    await Promise.all([...document.images].map(i => new Promise(r => {
      if (i.complete && i.naturalWidth > 0) return r();
      i.onload = i.onerror = r;
    })));
    deskcard.style.transformOrigin = SC[0].cx + 'px ' + SC[0].cy + 'px';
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
