/* =========================================================
   🥯 베이글 & 🧁 매그놀리아 컵케이크 — bakery.js (v2.0)
   커다란 베이글·컵케이크 · 토핑 고르기 → 베이글/컵케이크를 직접 톡·쓱 눌러 올리기
   → 😋 냠냠 먹기: 접시는 그대로, 음식만 8번 한입! 밝고 귀여운 냠냠냠~ + 웃는 얼굴 😊😋
   ========================================================= */
(function(){
  'use strict';
  const LP = window.LP;
  const W = 900, H = 700;
  const BITES = 8, BITE_MS = 400;
  const BITE_ANGLES = [ // 8방향 한입 (위에서 시작해 시계 방향)
    -Math.PI / 2, -Math.PI / 4, 0, Math.PI / 4, Math.PI / 2, Math.PI * 3 / 4, Math.PI, -Math.PI * 3 / 4
  ];

  const FROST_FILTER = {
    pink: '',
    lavender: 'hue-rotate(-62deg) saturate(.72) brightness(1.06)',
    mint: 'hue-rotate(168deg) saturate(.68) brightness(1.05)'
  };
  const BAGEL_TOOL_NAME = { cream: '크림치즈', salmon: '훈제연어', avocado: '아보카도', berry: '베리', honey: '꿀 듬뿍' };
  const CUPCAKE_TOOL_NAME = { frosting: '버터크림', sprinkles: '스프링클', cherry: '체리', flower: '꽃', star: '골드스타' };

  /* ---------- 무대 배치 (커진 베이글 · 컵케이크가 접시 위 주인공!) ---------- */
  const BG = {
    plate: { x: 450, y: 432, rx: 345, ry: 238 },
    cx: 450, cy: 404, maxW: 574, maxH: 492, R: 300,
    hit: { x: 450, y: 420, rx: 326, ry: 274 },
    slots: {
      cream:   { x: 450, y: 392, w: 264, h: 226, rot: 0 },
      salmon:  { x: 450, y: 341, w: 322, h: 256, rot: -0.08 },
      avocado: { x: 324, y: 434, w: 252, h: 210, rot: -0.12 },
      berry:   { x: 585, y: 410, w: 225, h: 195, rot: 0.06 }
    },
    face: { x: 748, y: 186, r: 46 },
    twinkles: [[178, 250], [236, 610], [700, 606], [772, 330], [604, 152], [300, 140]]
  };
  const CG = {
    plate: { x: 450, y: 626, rx: 300, ry: 76 },
    cx: 450, cy: 473, maxW: 336, maxH: 303, R: 350, carve: { x: 450, y: 392 },
    hit: { x: 450, y: 386, rx: 300, ry: 304 },
    layers: [ { dy: -101, w: 271, h: 217 }, { dy: -181, w: 233, h: 194 }, { dy: -248, w: 194, h: 171 } ],
    slots: {
      sprinkles: { x: 450, y: 177, w: 230, h: 194, rot: 0 },
      cherry:    { x: 450, y: 123, w: 96,  h: 120, rot: 0.12 },
      flower:    { x: 574, y: 242, w: 119, h: 116, rot: -0.2 },
      star:      { x: 318, y: 203, w: 108, h: 111, rot: 0.15 }
    },
    face: { x: 736, y: 172, r: 46 },
    twinkles: [[150, 560], [760, 520], [232, 330], [690, 320], [600, 210], [300, 200]]
  };

  const B = {
    kind: 'plain', tool: null,
    tops: { cream: false, salmon: false, avocado: false, berry: false, honey: false },
    topAt: {}, dropPos: {},
    eating: false, eatStart: 0, bites: 0, eaten: false, bitePulse: 0
  };
  const C = {
    color: 'pink', tool: null, frosting: 0, frostAt: [],
    tops: { sprinkles: false, cherry: false, flower: false, star: false },
    topAt: {}, dropPos: {},
    eating: false, eatStart: 0, bites: 0, eaten: false, bitePulse: 0
  };
  const S = { tab: 'bagel' };

  let canvas, ctx, fx, active = false, raf = 0, lastTs = 0, inited = false;
  let IMG = {}, crumbs = [];
  let hintB, hintC, bagelPanel, cupcakePanel, tabBtns;
  let foodLayer, dragging = false, lastDragAt = 0;

  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  const mod = (v, m) => ((v % m) + m) % m;

  function loadAll(){
    const keys = ['bagel-plain', 'bagel-everything', 'cream-cheese', 'topping-salmon', 'topping-avocado', 'topping-berry',
      'cupcake-base', 'cupcake-frosting', 'cupcake-cherry', 'cupcake-flower', 'cupcake-star', 'cupcake-sprinkles'];
    return Promise.all(keys.map(k => LP.loadImg(LP.ASSETS[k]).then(im => { IMG[k] = im; }).catch(() => {})));
  }

  /* ---------- helpers ---------- */
  function drawFit(c, key, cx, cy, maxW, maxH, rot, opt){
    const im = IMG[key];
    if(!im) return;
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    const s = Math.min(maxW / iw, maxH / ih);
    const w = iw * s, h = ih * s;
    c.save();
    if(opt){
      if(opt.filter) c.filter = opt.filter;
      if(opt.alpha != null) c.globalAlpha = opt.alpha;
      if(opt.scale != null && opt.scale !== 1){
        c.translate(cx, cy); c.scale(opt.scale, opt.scale); c.translate(-cx, -cy);
      }
    }
    c.translate(cx, cy);
    if(rot) c.rotate(rot);
    c.drawImage(im, -w / 2, -h / 2, w, h);
    c.restore();
  }
  function roundRect(c, x, y, w, h, r){
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function pill(c, text, y){
    c.save();
    c.font = '700 27px Jua, "Apple SD Gothic Neo", sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const tw = c.measureText(text).width + 54;
    c.fillStyle = 'rgba(255,252,244,.94)';
    roundRect(c, 450 - tw / 2, y, tw, 46, 23); c.fill();
    c.strokeStyle = 'rgba(217,154,58,.85)'; c.lineWidth = 3; roundRect(c, 450 - tw / 2, y, tw, 46, 23); c.stroke();
    c.fillStyle = '#5a3a22'; c.fillText(text, 450, y + 24);
    c.restore();
  }
  function twinkle(c, x, y, r){
    c.beginPath();
    c.moveTo(x, y - r);
    c.quadraticCurveTo(x + r * 0.2, y - r * 0.2, x + r, y);
    c.quadraticCurveTo(x + r * 0.2, y + r * 0.2, x, y + r);
    c.quadraticCurveTo(x - r * 0.2, y + r * 0.2, x - r, y);
    c.quadraticCurveTo(x - r * 0.2, y - r * 0.2, x, y - r);
    c.fill();
  }
  function fxSparks(lx, ly, count, emojis){
    if(!fx) return;
    const w = fx.clientWidth || 300, h = fx.clientHeight || 233;
    LP.sparks(fx, lx / W * w, ly / H * h, count, emojis);
  }

  /* ---------- table & plate (접시는 언제나 100% 그대로!) ---------- */
  function drawTable(c){
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#d7ae7f'); g.addColorStop(.55, '#c79666'); g.addColorStop(1, '#a97648');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.save();
    for(let i = 0; i < 7; i++){
      const y = 80 + i * 92;
      c.strokeStyle = 'rgba(120,76,40,' + (i % 2 ? .12 : .08) + ')';
      c.lineWidth = 3 + (i % 3);
      c.beginPath();
      c.moveTo(0, y);
      c.bezierCurveTo(220, y - 14, 520, y + 16, W, y - 6);
      c.stroke();
    }
    c.restore();
    const lg = c.createRadialGradient(450, 150, 40, 450, 200, 520);
    lg.addColorStop(0, 'rgba(255,240,205,.55)'); lg.addColorStop(.6, 'rgba(255,236,196,.16)'); lg.addColorStop(1, 'rgba(255,236,196,0)');
    c.fillStyle = lg; c.fillRect(0, 0, W, H);
    // 빈티지 종이 도일리
    c.save();
    c.fillStyle = 'rgba(255,250,238,.92)';
    c.beginPath(); c.ellipse(450, 424, 372, 270, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(200,170,130,.5)'; c.lineWidth = 3;
    c.setLineDash([4, 10]);
    c.beginPath(); c.ellipse(450, 424, 344, 246, 0, 0, Math.PI * 2); c.stroke();
    c.setLineDash([]);
    c.restore();
  }
  function drawPlate(c, cx, cy, rx, ry){
    c.save();
    c.fillStyle = 'rgba(70,45,25,.22)';
    c.beginPath(); c.ellipse(cx, cy + 10, rx * 1.02, ry * 1.04, 0, 0, Math.PI * 2); c.fill();
    const g = c.createLinearGradient(0, cy - ry, 0, cy + ry);
    g.addColorStop(0, '#fffdf8'); g.addColorStop(.7, '#f6ecdb'); g.addColorStop(1, '#e6d5bc');
    c.fillStyle = g;
    c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(129,216,208,.75)'; c.lineWidth = 4;
    c.beginPath(); c.ellipse(cx, cy, rx * .9, ry * .86, 0, 0, Math.PI * 2); c.stroke();
    c.restore();
  }

  /* ---------- 한입 자국 (음식 레이어만 8조각으로 냠냠, 접시는 안 건드려요) ---------- */
  function carveBites(lc, cx, cy, k, R){
    if(k <= 0) return;
    lc.save();
    lc.globalCompositeOperation = 'destination-out';
    lc.fillStyle = '#000';
    for(let i = 0; i < k; i++){
      const a0 = -Math.PI / 2 + i * Math.PI / 4;
      const a1 = a0 + Math.PI / 4;
      // 1) 한 조각(1/8) 동강
      lc.beginPath();
      lc.moveTo(cx, cy);
      lc.lineTo(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R);
      lc.lineTo(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R);
      lc.closePath();
      lc.fill();
      // 2) 마지막으로 냠 한 조각의 경계(남은 음식 쪽)에 작은 동그란 한입 자국 3개
      if(i === k - 1){
        [[0.97, 0.125, 0.02], [0.68, 0.15, 0.04], [0.34, 0.13, 0.035]].forEach(h => {
          const rad = h[0] * R, cr = h[1] * R, ang = a1 + h[2];
          lc.beginPath();
          lc.arc(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad, cr, 0, Math.PI * 2);
          lc.fill();
        });
      }
    }
    lc.restore();
  }
  function drawCarved(c, paint, cx, cy, k, R, pulse, shrink){
    if(!foodLayer) return;
    const lc = foodLayer.getContext('2d');
    lc.setTransform(1, 0, 0, 1, 0, 0);
    lc.clearRect(0, 0, W, H);
    paint(lc);
    if(k > 0) carveBites(lc, cx, cy, k, R);
    c.save();
    if(pulse > 0.001){
      c.translate(cx, cy);
      c.rotate(Math.sin(pulse * 9) * 0.03 * pulse);
      c.scale(1 + 0.035 * pulse, 1 - 0.03 * pulse);
      c.translate(-cx, -cy);
    }
    if(shrink && shrink !== 1){
      c.translate(cx, cy); c.scale(shrink, shrink); c.translate(-cx, -cy);
    }
    c.drawImage(foodLayer, 0, 0);
    c.restore();
  }

  /* ---------- 토핑 팝인 (누른 자리에서 스르륵 제자리로) ---------- */
  function popState(st, slot, now, dur){
    const t0 = st.topAt ? st.topAt[slot.key] : 0;
    if(!t0) return { p: 1, x: slot.x, y: slot.y, scale: 1 };
    const p = LP.clamp((now - t0) / (dur || 380), 0, 1);
    if(p >= 1) return { p: 1, x: slot.x, y: slot.y, scale: 1 };
    const from = (st.dropPos && st.dropPos[slot.key]) || slot;
    const e = easeOut(p), eb = easeBack(p);
    return { p: p, x: slot.x + (from.x - slot.x) * (1 - e), y: slot.y + (from.y - slot.y) * (1 - e), scale: 0.32 + 0.68 * eb };
  }

  /* ---------- 베이글 ---------- */
  function drawHoney(c, cx, cy, p){
    c.save();
    c.globalAlpha = Math.min(1, 0.25 + p * 0.85);
    const sc = 0.42 + 0.58 * easeOut(p);
    c.translate(cx, cy); c.scale(sc, sc); c.translate(-cx, -cy);
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(255,196,64,.92)'; c.lineWidth = 21;
    c.shadowColor = 'rgba(160,95,10,.35)'; c.shadowBlur = 8;
    [
      [cx - 180, cy - 75, cx, cy - 165, cx + 180, cy - 60],
      [cx - 150, cy - 15, cx, cy - 90, cx + 165, cy - 8],
      [cx - 165, cy - 112, cx, cy - 192, cx + 165, cy - 108]
    ].forEach(q => {
      c.beginPath(); c.moveTo(q[0], q[1]); c.quadraticCurveTo(q[2], q[3], q[4], q[5]); c.stroke();
    });
    c.fillStyle = 'rgba(255,222,120,.95)';
    c.beginPath(); c.ellipse(cx, cy - 57, 39, 18, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  function drawBagel(c, ts){
    const eating = B.eating, eaten = B.eaten && !B.eating;
    drawPlate(c, BG.plate.x, BG.plate.y, BG.plate.rx, BG.plate.ry);
    if(eaten){
      drawCrumbsLeft(c, 'bagel');
      drawYumFace(c, BG.face.x, BG.face.y, BG.face.r, 'yum', ts, B.bitePulse);
      drawTwinkles(c, BG.twinkles, ts, true);
      return;
    }
    const bob = eating ? 0 : Math.sin(ts / 700) * 3;
    const cy = BG.cy + bob;
    const now = performance.now();
    const paint = (lc) => {
      lc.save(); lc.fillStyle = 'rgba(90,55,25,.22)';
      lc.beginPath(); lc.ellipse(BG.cx, cy + 182, 268, 44, 0, 0, Math.PI * 2); lc.fill(); lc.restore();
      drawFit(lc, B.kind === 'everything' ? 'bagel-everything' : 'bagel-plain', BG.cx, cy, BG.maxW, BG.maxH, 0);
      if(B.tops.cream){
        const s = popState(B, Object.assign({ key: 'cream' }, BG.slots.cream), now);
        drawFit(lc, 'cream-cheese', s.x, s.y + (cy - BG.cy), BG.slots.cream.w, BG.slots.cream.h, 0, { scale: s.scale });
      }
      if(B.tops.honey){
        const p = B.topAt.honey ? LP.clamp((now - B.topAt.honey) / 420, 0, 1) : 1;
        drawHoney(lc, BG.cx, cy, p);
      }
      if(B.tops.salmon){
        const s = popState(B, Object.assign({ key: 'salmon' }, BG.slots.salmon), now);
        drawFit(lc, 'topping-salmon', s.x, s.y + (cy - BG.cy), BG.slots.salmon.w, BG.slots.salmon.h, BG.slots.salmon.rot, { scale: s.scale });
      }
      if(B.tops.avocado){
        const s = popState(B, Object.assign({ key: 'avocado' }, BG.slots.avocado), now);
        drawFit(lc, 'topping-avocado', s.x, s.y + (cy - BG.cy), BG.slots.avocado.w, BG.slots.avocado.h, BG.slots.avocado.rot, { scale: s.scale });
      }
      if(B.tops.berry){
        const s = popState(B, Object.assign({ key: 'berry' }, BG.slots.berry), now);
        drawFit(lc, 'topping-berry', s.x, s.y + (cy - BG.cy), BG.slots.berry.w, BG.slots.berry.h, BG.slots.berry.rot, { scale: s.scale });
      }
    };
    if(B.bites > 0) drawCarved(c, paint, BG.cx, BG.cy, B.bites, BG.R, B.bitePulse, 1 - 0.028 * B.bites);
    else paint(c);
    if(eating || eaten){
      drawYumFace(c, BG.face.x, BG.face.y, BG.face.r, B.bites < 4 ? 'happy' : 'yum', ts, B.bitePulse);
      drawTwinkles(c, BG.twinkles, ts, true);
    }
  }
  function drawCrumbsLeft(c, kind){
    c.save();
    const pts = kind === 'bagel'
      ? [[400, 452], [452, 470], [508, 440], [470, 492], [420, 490], [534, 478]]
      : [[408, 616], [462, 630], [518, 612], [442, 606], [540, 626]];
    const cols = kind === 'bagel' ? ['#c98c4a', '#e4b06f', '#b97b3c'] : ['#f6c7d3', '#e2b06d', '#fff3dc'];
    pts.forEach((p, i) => {
      c.fillStyle = cols[i % 3];
      c.beginPath(); c.arc(p[0], p[1], 6 + (i % 3) * 2, 0, Math.PI * 2); c.fill();
    });
    c.restore();
  }

  /* ---------- 컵케이크 ---------- */
  function drawCupcake(c, ts){
    const eating = C.eating, eaten = C.eaten && !C.eating;
    drawPlate(c, CG.plate.x, CG.plate.y, CG.plate.rx, CG.plate.ry);
    if(eaten){
      drawCrumbsLeft(c, 'cupcake');
      drawYumFace(c, CG.face.x, CG.face.y, CG.face.r, 'yum', ts, C.bitePulse);
      drawTwinkles(c, CG.twinkles, ts, true);
      return;
    }
    const bob = eating ? 0 : Math.sin(ts / 700) * 3;
    const cy = CG.cy + bob;
    const now = performance.now();
    const filt = FROST_FILTER[C.color] || '';
    const paint = (lc) => {
      lc.save(); lc.fillStyle = 'rgba(90,55,25,.22)';
      lc.beginPath(); lc.ellipse(CG.cx, cy + 158, 158, 28, 0, 0, Math.PI * 2); lc.fill(); lc.restore();
      drawFit(lc, 'cupcake-base', CG.cx, cy, CG.maxW, CG.maxH, 0);
      for(let i = 0; i < Math.min(C.frosting, 3); i++){
        const L = CG.layers[i];
        const t0 = C.frostAt[i] || 0;
        const p = t0 ? LP.clamp((now - t0) / 300, 0, 1) : 1;
        const sc = p >= 1 ? 1 : 0.45 + 0.55 * easeBack(p);
        drawFit(lc, 'cupcake-frosting', CG.cx, cy + L.dy + (1 - easeOut(p)) * 18, L.w, L.h, 0, { filter: filt, scale: sc });
      }
      ['sprinkles', 'flower', 'star', 'cherry'].forEach(k => {
        if(!C.tops[k]) return;
        const slot = CG.slots[k];
        const s = popState(C, Object.assign({ key: k }, slot), now);
        drawFit(lc, 'cupcake-' + k, s.x, s.y + (cy - CG.cy), slot.w, slot.h, slot.rot, { filter: k === 'sprinkles' ? '' : filt, scale: s.scale });
      });
    };
    if(C.bites > 0) drawCarved(c, paint, CG.carve.x, CG.carve.y, C.bites, CG.R, C.bitePulse, 1 - 0.028 * C.bites);
    else paint(c);
    if(eating || eaten){
      drawYumFace(c, CG.face.x, CG.face.y, CG.face.r, C.bites < 4 ? 'happy' : 'yum', ts, C.bitePulse);
      drawTwinkles(c, CG.twinkles, ts, true);
    }
  }

  /* ---------- 귀여운 웃는 얼굴 😊 / 😋 + 반짝이 ---------- */
  function drawYumFace(c, x, y, r, mood, ts, pulse){
    const bob = Math.sin(ts / 300) * 3;
    const sc = 1 + pulse * 0.14;
    c.save();
    c.translate(x, y + bob);
    c.scale(sc, sc);
    // 얼굴
    const g = c.createRadialGradient(0, -r * 0.2, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#fffaf0'); g.addColorStop(.8, '#ffe9c2'); g.addColorStop(1, '#ffd79a');
    c.fillStyle = g;
    c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#e0a051'; c.lineWidth = 4; c.stroke();
    // 볼터치
    c.fillStyle = 'rgba(255,150,140,.55)';
    c.beginPath(); c.ellipse(-r * 0.52, r * 0.16, r * 0.19, r * 0.13, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(r * 0.52, r * 0.16, r * 0.19, r * 0.13, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#5a3318'; c.fillStyle = '#5a3318'; c.lineCap = 'round'; c.lineJoin = 'round';
    if(mood === 'happy'){
      // 😊 동그란 눈 + 방긋 미소
      c.beginPath(); c.arc(-r * 0.33, -r * 0.08, r * 0.115, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(r * 0.33, -r * 0.08, r * 0.115, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,.9)';
      c.beginPath(); c.arc(-r * 0.30, -r * 0.12, r * 0.04, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(r * 0.36, -r * 0.12, r * 0.04, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#5a3318'; c.lineWidth = r * 0.085;
      c.beginPath(); c.moveTo(-r * 0.24, r * 0.2); c.quadraticCurveTo(0, r * 0.46, r * 0.24, r * 0.2); c.stroke();
    } else {
      // 😋 눈웃음 + 냠냠 입(혀까지)
      c.lineWidth = r * 0.1;
      c.beginPath(); c.moveTo(-r * 0.46, -r * 0.04); c.quadraticCurveTo(-r * 0.32, -r * 0.24, -r * 0.18, -r * 0.04); c.stroke();
      c.beginPath(); c.moveTo(r * 0.18, -r * 0.04); c.quadraticCurveTo(r * 0.32, -r * 0.24, r * 0.46, -r * 0.04); c.stroke();
      c.fillStyle = '#8f3a28';
      c.beginPath();
      c.moveTo(-r * 0.3, r * 0.14);
      c.quadraticCurveTo(0, r * 0.16, r * 0.3, r * 0.14);
      c.quadraticCurveTo(r * 0.28, r * 0.62, 0, r * 0.64);
      c.quadraticCurveTo(-r * 0.28, r * 0.62, -r * 0.3, r * 0.14);
      c.closePath(); c.fill();
      c.fillStyle = '#ff8f8f';
      c.beginPath(); c.ellipse(0, r * 0.48, r * 0.2, r * 0.14, 0, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }
  function drawTwinkles(c, pts, ts, on){
    if(!on) return;
    c.save();
    pts.forEach((p, i) => {
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(ts / 520 + i * 1.4));
      c.globalAlpha = tw * 0.9;
      c.fillStyle = i % 2 ? '#fff3c2' : '#bff2ed';
      twinkle(c, p[0], p[1], 12 + (i % 3) * 5);
    });
    c.restore();
  }

  /* ---------- crumbs (한입 부스러기) ---------- */
  function spawnFoodCrumbs(cx, cy, angle, rad, colors, n){
    for(let i = 0; i < n; i++){
      const a = angle + LP.rand(-0.5, 0.5);
      const r0 = rad * LP.rand(0.35, 0.8);
      crumbs.push({
        x: cx + Math.cos(a) * r0, y: cy + Math.sin(a) * r0,
        vx: Math.cos(a) * LP.rand(50, 170) + LP.rand(-40, 40), vy: Math.sin(a) * LP.rand(50, 170) - LP.rand(70, 170),
        life: 1, r: LP.rand(4, 9), col: LP.pick(colors)
      });
    }
    if(crumbs.length > 80) crumbs.splice(0, crumbs.length - 80);
  }
  function drawCrumbs(c, dt){
    if(!crumbs.length) return;
    c.save();
    crumbs.forEach(p => {
      p.life -= dt / 1100; p.x += p.vx * dt / 1000; p.y += p.vy * dt / 1000; p.vy += 520 * dt / 1000;
      if(p.life > 0){
        c.globalAlpha = Math.min(1, p.life * 1.6);
        c.fillStyle = p.col;
        c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill();
      }
    });
    c.restore();
    crumbs = crumbs.filter(p => p.life > 0);
  }

  /* ---------- 냠냠 8번 한입 ---------- */
  function advanceEat(st, ts, kind){
    if(!st.eating) return;
    const el = ts - st.eatStart;
    const target = Math.min(BITES, Math.floor(el / BITE_MS) + 1);
    while(st.bites < target){
      const idx = st.bites; st.bites++;
      st.bitePulse = 1;
      LP.sfx.chomp(idx);
      const ang = -Math.PI / 2 + (idx + 0.5) * Math.PI / 4;
      if(kind === 'bagel'){
        spawnFoodCrumbs(BG.cx, BG.cy, ang, 200, ['#e4b06f', '#c98c4a', '#f2d39a', '#b97b3c'], 9);
        fxSparks(450 + Math.cos(ang) * 170, 404 + Math.sin(ang) * 150, 5, ['✨', '😋', '🥯']);
      } else {
        spawnFoodCrumbs(450, 400, ang, 170, ['#f6c7d3', '#e2b06d', '#fff3dc', '#f7b5c6'], 9);
        fxSparks(450 + Math.cos(ang) * 140, 400 + Math.sin(ang) * 130, 5, ['✨', '😋', '🧁']);
      }
    }
    if(el >= BITES * BITE_MS + 260){
      st.eating = false; st.eaten = true; st.bites = BITES;
      if(kind === 'bagel'){
        LP.host.cheer('bakery', '냠냠! 뉴욕 베이글 다 먹었어요 😋');
        LP.toast('😋 냠냠냠~ 접시가 반짝반짝! 다 먹었어요 ✨', 1900);
      } else {
        LP.host.cheer('bakery', '냠냠! 매그놀리아 컵케이크 다 먹었어요 😋');
        LP.toast('😋 냠냠냠~ 접시가 반짝반짝! 다 먹었어요 ✨', 1900);
      }
      syncChips(); updateHints();
    }
  }

  function frame(ts){
    if(!active) return;
    const dt = lastTs ? Math.min(64, ts - lastTs) : 16;
    lastTs = ts;
    if(S.tab === 'bagel') advanceEat(B, ts, 'bagel'); else advanceEat(C, ts, 'cupcake');
    B.bitePulse = Math.max(0, B.bitePulse - dt / 240);
    C.bitePulse = Math.max(0, C.bitePulse - dt / 240);
    if(ctx){
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      drawTable(ctx);
      if(S.tab === 'bagel'){
        pill(ctx, '🥯 뉴욕 베이글', 8);
        drawBagel(ctx, ts);
      } else {
        pill(ctx, '🧁 매그놀리아 컵케이크', 8);
        drawCupcake(ctx, ts);
      }
      drawCrumbs(ctx, dt);
    }
    raf = requestAnimationFrame(frame);
  }

  /* ---------- 버튼/힌트 ---------- */
  function syncChips(){
    document.querySelectorAll('#bagel-kind .chip').forEach(c => c.classList.toggle('on', c.dataset.kind === B.kind));
    document.querySelectorAll('#bagel-tools .tool').forEach(c => {
      const k = c.dataset.ftop;
      c.classList.toggle('sel', B.tool === k);
      c.classList.toggle('done', !!B.tops[k]);
      c.setAttribute('aria-pressed', String(B.tool === k));
    });
    document.querySelectorAll('#cupcake-color .chip').forEach(c => c.classList.toggle('on', c.dataset.fcolor === C.color));
    document.querySelectorAll('#cupcake-tools .tool').forEach(c => {
      const k = c.dataset.ctop;
      c.classList.toggle('sel', C.tool === k);
      c.classList.toggle('done', k === 'frosting' ? C.frosting >= 3 : !!C.tops[k]);
      c.setAttribute('aria-pressed', String(C.tool === k));
    });
  }
  function updateHints(){
    if(hintB){
      if(B.eating) hintB.textContent = '냠냠냠~ 냠냠 먹는 중! 😋';
      else if(B.eaten) hintB.textContent = '냠냠! 다 먹었어요. 🧹 새로 만들기로 또 만들어요';
      else if(B.tool) hintB.textContent = '베이글을 톡 눌러 ' + BAGEL_TOOL_NAME[B.tool] + ' 올려요!';
      else if(Object.values(B.tops).some(v => v)) hintB.textContent = '냠냠 먹거나 토핑을 더 올려도 좋아요 😋';
      else hintB.textContent = '토핑을 고르고, 베이글을 톡 눌러 발라요!';
    }
    if(hintC){
      const done = ['sprinkles', 'cherry', 'flower', 'star'].filter(k => C.tops[k]).length;
      if(C.eating) hintC.textContent = '냠냠냠~ 냠냠 먹는 중! 😋';
      else if(C.eaten) hintC.textContent = '냠냠! 다 먹었어요. 🧹 새로 만들기로 또 만들어요';
      else if(C.tool) hintC.textContent = '컵케이크를 톡 눌러 ' + CUPCAKE_TOOL_NAME[C.tool] + (C.tool === 'frosting' ? ' 짜요!' : ' 올려요!');
      else if(C.frosting >= 3 && done >= 3) hintC.textContent = '🍰 완벽한 매그놀리아 컵케이크! 냠냠 먹어 볼까요?';
      else if(C.frosting === 0 && done === 0) hintC.textContent = '토핑을 고르고, 컵케이크를 톡 눌러 올려요!';
      else hintC.textContent = '버터크림 ' + C.frosting + '층! 토핑을 더 올려도 좋아요 ✨';
    }
  }
  function setTab(tab){
    S.tab = tab;
    tabBtns.forEach(t => t.classList.toggle('on', t.dataset.btab2 === tab));
    if(bagelPanel) bagelPanel.hidden = tab !== 'bagel';
    if(cupcakePanel) cupcakePanel.hidden = tab !== 'cupcake';
    LP.sfx.tick();
  }

  /* ---------- 베이글 조작 ---------- */
  function bagelKind(k){
    B.kind = k;
    if(B.eaten || B.eating){ B.eaten = false; B.eating = false; B.bites = 0; }
    syncChips(); updateHints();
    LP.sfx.popSoft();
  }
  function pickBagelTool(k){
    if(B.eating) return;
    if(B.eaten){ LP.toast('냠냠 다 먹었어요! 🧹 새로 만들기로 또 만들어요'); return; }
    B.tool = B.tool === k ? null : k;
    LP.sfx.tick();
    syncChips(); updateHints();
  }
  function hitBagel(x, y){
    const dx = (x - BG.hit.x) / BG.hit.rx, dy = (y - BG.hit.y) / BG.hit.ry;
    return dx * dx + dy * dy <= 1;
  }
  function placeBagel(x, y){
    if(B.eating) return false;
    if(B.eaten){ LP.toast('냠냠 다 먹었어요! 🧹 새로 만들기로 또 만들어요', 1600); return false; }
    if(!hitBagel(x, y)) return false;
    if(!B.tool){
      LP.toast('아래에서 토핑을 먼저 골라요 👇', 1400);
      LP.sfx.tick();
      return false;
    }
    const k = B.tool;
    if(B.tops[k]){ LP.sfx.tick(); return false; }
    B.tops[k] = true;
    B.topAt[k] = performance.now();
    B.dropPos[k] = { x: x, y: y };
    if(k === 'cream') LP.sfx.squeeze();
    else if(k === 'honey') LP.sfx.drizzle();
    else LP.sfx.plop();
    const sl = k === 'honey' ? { x: BG.cx, y: BG.cy } : BG.slots[k];
    fxSparks(sl.x, sl.y, 7, k === 'honey' ? ['✨', '🍯'] : ['✨', '🥯', '🍓', '🥑', '🐟', '🧀']);
    if(Object.values(B.tops).length && Object.values(B.tops).every(v => v)) LP.host.cheer('bakery', '와, 토핑 가득! 정말 맛있어 보여 😋');
    syncChips(); updateHints();
    return true;
  }
  function bagelYum(){
    if(B.eating) return;
    if(B.eaten){ LP.toast('냠냠! 이미 다 먹었어요 😋 🧹 새로 만들기!'); LP.sfx.tick(); return; }
    B.eating = true; B.eatStart = performance.now(); B.bites = 0; B.bitePulse = 0; B.eaten = false;
    LP.host.cheer('bakery', '냠냠냠~ 뉴욕 베이글 최고야 😋');
    LP.toast('😋 냠냠냠~ 뉴욕 베이글을 한입!', 1700);
    LP.sparks(fx, 50, 45, 8, ['😋', '✨', '🥯', '💛']);
    syncChips(); updateHints();
  }
  function bagelReset(){
    B.kind = 'plain'; B.tool = null; B.eaten = false; B.eating = false; B.bites = 0; B.bitePulse = 0;
    Object.keys(B.tops).forEach(k => { B.tops[k] = false; });
    B.topAt = {}; B.dropPos = {};
    crumbs = [];
    LP.sfx.popSoft();
    syncChips(); updateHints();
  }

  /* ---------- 컵케이크 조작 ---------- */
  function cupcakeColor(col){
    C.color = col;
    if(C.eaten || C.eating){ C.eaten = false; C.eating = false; C.bites = 0; }
    syncChips(); updateHints();
    LP.sfx.tick();
  }
  function pickCupcakeTool(k){
    if(C.eating) return;
    if(C.eaten){ LP.toast('냠냠 다 먹었어요! 🧹 새로 만들기로 또 만들어요'); return; }
    C.tool = C.tool === k ? null : k;
    LP.sfx.tick();
    syncChips(); updateHints();
  }
  function hitCupcake(x, y){
    const dx = (x - CG.hit.x) / CG.hit.rx, dy = (y - CG.hit.y) / CG.hit.ry;
    return dx * dx + dy * dy <= 1;
  }
  function placeCupcake(x, y){
    if(C.eating) return false;
    if(C.eaten){ LP.toast('냠냠 다 먹었어요! 🧹 새로 만들기로 또 만들어요', 1600); return false; }
    if(!hitCupcake(x, y)) return false;
    if(!C.tool){
      LP.toast('아래에서 토핑을 먼저 골라요 👇', 1400);
      LP.sfx.tick();
      return false;
    }
    const k = C.tool, now = performance.now();
    if(k === 'frosting'){
      if(C.frosting >= 3){ LP.toast('버터크림이 벌써 3층! 토핑을 골라 올려요 🍒', 1500); LP.sfx.tick(); return false; }
      C.frosting++;
      C.frostAt[C.frosting - 1] = now;
      LP.sfx.squeeze();
      fxSparks(450, CG.cy + CG.layers[C.frosting - 1].dy, 7, ['🍦', '✨', '🌸']);
    } else {
      if(C.tops[k]){ LP.sfx.tick(); return false; }
      C.tops[k] = true; C.topAt[k] = now; C.dropPos[k] = { x: x, y: y };
      if(k === 'sprinkles') LP.sfx.sprinkle(); else LP.sfx.plop();
      const sl = CG.slots[k];
      fxSparks(sl.x, sl.y, 7, ['✨', '🍒', '🌸', '⭐', '🌈']);
    }
    syncChips(); updateHints();
    return true;
  }
  function cupcakeYum(){
    if(C.eating) return;
    if(C.eaten){ LP.toast('냠냠! 이미 다 먹었어요 😋 🧹 새로 만들기!'); LP.sfx.tick(); return; }
    C.eating = true; C.eatStart = performance.now(); C.bites = 0; C.bitePulse = 0; C.eaten = false;
    LP.host.cheer('bakery', '냠냠냠~ 매그놀리아 컵케이크 최고야 😋');
    LP.toast('😋 냠냠냠~ 달콤한 버터크림 컵케이크 한입!', 1700);
    LP.sparks(fx, 50, 45, 8, ['😋', '✨', '🧁', '💛']);
    syncChips(); updateHints();
  }
  function cupcakeReset(){
    C.color = 'pink'; C.tool = null; C.frosting = 0; C.frostAt = [];
    C.eaten = false; C.eating = false; C.bites = 0; C.bitePulse = 0;
    Object.keys(C.tops).forEach(k => { C.tops[k] = false; });
    C.topAt = {}; C.dropPos = {};
    crumbs = [];
    LP.sfx.popSoft();
    syncChips(); updateHints();
  }

  /* ---------- 캔버스 직접 터치 (톡 · 쓱) ---------- */
  function canvasPos(e){
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
  }
  function placeAt(x, y){
    if(S.tab === 'bagel') return placeBagel(x, y);
    return placeCupcake(x, y);
  }
  function onDown(e){
    if(e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    const p = canvasPos(e);
    dragging = true; lastDragAt = performance.now();
    placeAt(p.x, p.y);
    try{ canvas.setPointerCapture(e.pointerId); }catch(err){}
  }
  function onMove(e){
    if(!dragging) return;
    if(e.pointerType === 'mouse' && e.buttons === 0){ dragging = false; return; }
    const now = performance.now();
    if(now - lastDragAt < 200) return;
    const p = canvasPos(e);
    // 쓱— 문지르면: 버터크림은 한 층씩 차곡차곡, 아직 안 올린 토핑은 지나가다 톡 놓기
    if(S.tab === 'bagel'){
      if(B.tool && !B.tops[B.tool]) placeBagel(p.x, p.y);
    } else if(C.tool){
      if(C.tool === 'frosting'){ if(C.frosting < 3) placeCupcake(p.x, p.y); }
      else if(!C.tops[C.tool]) placeCupcake(p.x, p.y);
    }
    lastDragAt = now;
  }
  function onUp(){ dragging = false; }

  function init(){
    if(inited) return; inited = true;
    canvas = LP.$('bakery-canvas');
    if(!canvas) return;
    ctx = canvas.getContext('2d');
    fx = LP.$('bakery-fx');
    foodLayer = document.createElement('canvas');
    foodLayer.width = W; foodLayer.height = H;
    hintB = LP.$('bagel-hint'); hintC = LP.$('cupcake-hint');
    bagelPanel = LP.$('bagel-panel'); cupcakePanel = LP.$('cupcake-panel');
    tabBtns = Array.prototype.slice.call(document.querySelectorAll('#bakery-tabs .tab'));

    tabBtns.forEach(t => LP.tap(t, () => setTab(t.dataset.btab2)));
    document.querySelectorAll('#bagel-kind .chip').forEach(b => LP.tap(b, () => bagelKind(b.dataset.kind)));
    document.querySelectorAll('#bagel-tools .tool').forEach(b => LP.tap(b, () => pickBagelTool(b.dataset.ftop)));
    document.querySelectorAll('#cupcake-color .chip').forEach(b => LP.tap(b, () => cupcakeColor(b.dataset.fcolor)));
    document.querySelectorAll('#cupcake-tools .tool').forEach(b => LP.tap(b, () => pickCupcakeTool(b.dataset.ctop)));
    LP.tap(LP.$('bagel-yum'), bagelYum);
    LP.tap(LP.$('bagel-reset'), bagelReset);
    LP.tap(LP.$('cupcake-yum'), cupcakeYum);
    LP.tap(LP.$('cupcake-reset'), cupcakeReset);

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('lostpointercapture', onUp);

    loadAll().then(() => { syncChips(); updateHints(); });
  }

  LP.rooms.bakery = {
    enter(){
      active = true; lastTs = 0;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    },
    leave(){ active = false; dragging = false; cancelAnimationFrame(raf); },
    state: S,
    debug: { setTab, bagelKind, pickBagelTool, placeBagel, bagelTop: pickBagelTool, bagelYum, bagelReset,
      cupcakeColor, pickCupcakeTool, placeCupcake, cupcakeTop: pickCupcakeTool, cupcakeYum, cupcakeReset,
      placeAt, B, C, BG, CG, BITES, BITE_MS }
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
