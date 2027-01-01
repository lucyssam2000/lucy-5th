/* =========================================================
   🥯 베이글 & 🧁 매그놀리아 컵케이크 — bakery.js (v2.1)
   · 커다란 베이글·컵케이크 · 토핑 고르기 → 손가락으로 톡·쓱
     "진짜 자유 그리기" — 누른 바로 그 자리(x, y)에 크림치즈·연어·아보카도·베리·꿀 /
     버터크림·스프링클·체리·꽃·골드스타가 그대로 발리고 쌓여요! (자동 스냅·자동 배치 없음)
   · 😋 냠냠 먹기 = 한 번 누르면 부드러운 스캘럽 한입 정확히 1번! (칼로 자른 반원 조각 없음)
     접시는 100% 그대로, 핑크 하트 💗💕 & 반짝이 ✨ (웃는 얼굴 그림 없음)
   · 방을 나갔다 다시 들어오면 언제나 갓 구운 통 베이글 · 새 컵케이크로 자동 리셋!
   ========================================================= */
(function(){
  'use strict';
  const LP = window.LP;
  const W = 900, H = 700;
  const BITES = 8; // 한 번에 한입 × 8번이면 다 먹어요

  const FROST_FILTER = {
    pink: '',
    lavender: 'hue-rotate(-62deg) saturate(.72) brightness(1.06)',
    mint: 'hue-rotate(168deg) saturate(.68) brightness(1.05)'
  };
  const BAGEL_TOOL_NAME = { cream: '크림치즈', salmon: '훈제연어', avocado: '아보카도', berry: '베리', honey: '꿀 듬뿍' };
  const CUPCAKE_TOOL_NAME = { frosting: '버터크림', sprinkles: '스프링클', cherry: '체리', flower: '꽃', star: '골드스타' };
  const BAGEL_TOOLS = ['cream', 'salmon', 'avocado', 'berry', 'honey'];
  const CUPCAKE_TOOLS = ['frosting', 'sprinkles', 'cherry', 'flower', 'star'];
  // 손가락이 지나가는 길에 찍히는 간격 (px)
  const DAB_SPACING = { cream: 44, salmon: 50, avocado: 46, berry: 40, honey: 15, frosting: 30, sprinkles: 20, cherry: 76, flower: 72, star: 72 };

  /* ---------- 무대 배치 (커진 베이글 · 컵케이크가 접시 위 주인공!) ---------- */
  const BG = {
    plate: { x: 450, y: 432, rx: 345, ry: 238 },
    cx: 450, cy: 404, maxW: 574, maxH: 492, R: 300,
    hit: { x: 450, y: 420, rx: 326, ry: 274 },
    twinkles: [[178, 250], [236, 610], [700, 606], [772, 330], [604, 152], [300, 140]]
  };
  const CG = {
    plate: { x: 450, y: 626, rx: 300, ry: 76 },
    cx: 450, cy: 473, maxW: 336, maxH: 303, R: 350, carve: { x: 450, y: 392 },
    hit: { x: 450, y: 386, rx: 300, ry: 304 },
    twinkles: [[150, 560], [760, 520], [232, 330], [690, 320], [600, 210], [300, 200]]
  };
  // 베이글 스캘럽 한입 위치 (링 둘레 8방향 — 접시 안쪽으로 쏙 들어오는 자리에서 시작!)
  const BAGEL_BITE_ANGLES = [-42, 0, 42, 84, 126, 168, 210, 252];
  // 컵케이크 스캘럽 한입 위치 (위쪽 프로스팅·케이크 겉둘레 8곳 — 물린 자리가 가장자리부터 스캘럽으로!)
  const CUPCAKE_BITE_POINTS = [
    [540, 388], [586, 445], [584, 522], [522, 556],
    [378, 556], [316, 522], [314, 445], [360, 388]
  ];

  const B = {
    kind: 'plain', tool: null,
    marks: [], bites: 0, eaten: false, bitePulse: 0, cheered: false
  };
  const C = {
    color: 'pink', tool: null,
    marks: [], bites: 0, eaten: false, bitePulse: 0, cheered: false
  };
  const S = { tab: 'bagel' };

  let canvas, ctx, fx, active = false, raf = 0, lastTs = 0, inited = false;
  let IMG = {}, crumbs = [];
  let hintB, hintC, bagelPanel, cupcakePanel, tabBtns;
  let foodLayer, drag = null, lastSoundAt = 0, lastToastAt = 0;

  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  const hasMark = (st, k) => st.marks.some(m => m.k === k);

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

  /* =========================================================
     자유 그리기 토핑/스프레드 — 손가락 좌표 그대로!
     ========================================================= */
  function addDab(st, k, x, y, px, py){
    if(st.marks.length >= 420) st.marks.shift();
    const m = {
      k: k, x: x, y: y, px: px == null ? null : px, py: py == null ? null : py,
      rot: LP.rand(-0.55, 0.55), sc: LP.rand(0.9, 1.1), seed: Math.floor(Math.random() * 1e6)
    };
    if(k === 'frosting') m.col = C.color;
    st.marks.push(m);
    return m;
  }
  function findLastMark(st, k){
    for(let i = st.marks.length - 1; i >= 0; i--){ if(st.marks[i].k === k) return st.marks[i]; }
    return null;
  }
  function applyDab(st, k, x, y, prev, isDown){
    let px = null, py = null;
    if((k === 'honey' || k === 'frosting') && prev){ px = prev.x; py = prev.y; }
    if(k === 'honey' && !prev){
      const last = findLastMark(st, 'honey');
      if(last && Math.hypot(last.x - x, last.y - y) < 96){ px = last.x; py = last.y; }
    }
    const m = addDab(st, k, x, y, px, py);
    const now = performance.now();
    if(now - lastSoundAt > 110){
      lastSoundAt = now;
      if(k === 'cream' || k === 'frosting') LP.sfx.squeeze();
      else if(k === 'honey') LP.sfx.drizzle();
      else if(k === 'sprinkles') LP.sfx.sprinkle();
      else LP.sfx.plop();
    }
    // 톡 누르는 순간엔 포근한 반짝이, 쓱 문지르는 동안엔 가끔 하트 톡톡
    if(isDown || Math.random() < 0.22){
      const em = k === 'honey' ? ['✨', '🍯'] : k === 'frosting' ? ['✨', '🍦', '💕'] : ['✨', '💕', '💗'];
      fxSparks(x, y, isDown ? 4 : 2, em);
    }
    // 모든 토핑을 하나 이상 올리면 루시가 한 번 박수
    const tools = (st === B) ? BAGEL_TOOLS : CUPCAKE_TOOLS;
    if(!st.cheered && tools.every(tk => hasMark(st, tk))){
      st.cheered = true;
      LP.host.cheer(st === B ? 'bakery' : 'bakery', st === B ? '와, 토핑 가득! 정말 맛있어 보여 😋' : '와, 컵케이크가 반짝반짝! 정말 예뻐 🧁');
    }
    syncChips(); updateHints();
    return m;
  }

  function drawHoneyDab(lc, m, dy){
    const x = m.x, y = m.y + dy;
    lc.save();
    lc.lineCap = 'round'; lc.lineJoin = 'round';
    lc.strokeStyle = 'rgba(255,196,64,.92)';
    lc.shadowColor = 'rgba(160,95,10,.35)'; lc.shadowBlur = 8;
    if(m.px != null && m.py != null){
      lc.lineWidth = 20 * (m.sc || 1);
      lc.beginPath(); lc.moveTo(m.px, m.py + dy); lc.lineTo(x, y); lc.stroke();
    } else {
      lc.fillStyle = 'rgba(255,206,84,.95)';
      lc.beginPath(); lc.ellipse(x, y, 27, 19, m.rot, 0, Math.PI * 2); lc.fill();
    }
    lc.shadowBlur = 0;
    lc.fillStyle = 'rgba(255,248,206,.85)';
    lc.beginPath(); lc.ellipse(x - 4, y - 4, 8, 4, -0.4, 0, Math.PI * 2); lc.fill();
    lc.restore();
  }

  /* ---------- 손가락 자리에 그리는 토핑들 (겹겹이 마음껏 쌓기!) ---------- */
  function drawMarks(lc, st, dy){
    st.marks.forEach(m => {
      const x = m.x, y = m.y + dy;
      const k = m.k;
      if(k === 'cream') drawFit(lc, 'cream-cheese', x, y, 122, 104, m.rot, { scale: m.sc });
      else if(k === 'salmon') drawFit(lc, 'topping-salmon', x, y, 126, 100, m.rot * 1.4, { scale: m.sc });
      else if(k === 'avocado') drawFit(lc, 'topping-avocado', x, y, 104, 88, m.rot, { scale: m.sc });
      else if(k === 'berry') drawFit(lc, 'topping-berry', x, y, 88, 76, m.rot, { scale: m.sc });
      else if(k === 'honey') drawHoneyDab(lc, m, dy);
      else if(k === 'frosting') drawFit(lc, 'cupcake-frosting', x, y, 100, 92, m.rot, { filter: FROST_FILTER[m.col] || '', scale: m.sc });
      else if(k === 'sprinkles') drawFit(lc, 'cupcake-sprinkles', x, y, 92, 78, m.rot, { scale: m.sc });
      else if(k === 'cherry') drawFit(lc, 'cupcake-cherry', x, y, 56, 66, m.rot * 0.6, { scale: m.sc });
      else if(k === 'flower') drawFit(lc, 'cupcake-flower', x, y, 66, 62, m.rot, { scale: m.sc });
      else if(k === 'star') drawFit(lc, 'cupcake-star', x, y, 58, 58, m.rot, { scale: m.sc });
    });
  }

  /* =========================================================
     스캘럽 한입 (부드러운 둥근 한입 자국 — 칼로 자른 조각 아님!)
     접시는 안 건드리고 음식 레이어만 부드럽게 파여요.
     ========================================================= */
  function bagelBiteCircles(i){
    const deg = BAGEL_BITE_ANGLES[i % BAGEL_BITE_ANGLES.length];
    const a = deg * Math.PI / 180;
    const bx = BG.cx + Math.cos(a) * 262, by = BG.cy + Math.sin(a) * 222;
    let dx = BG.cx - bx, dy = BG.cy - by;
    const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
    const nx = -dy, ny = dx;
    return [
      { x: bx, y: by, r: 58 },
      { x: bx + dx * 40 + nx * 22, y: by + dy * 40 + ny * 22, r: 48 },
      { x: bx + dx * 34 - nx * 26, y: by + dy * 34 - ny * 26, r: 40 },
      { x: bx + dx * 82, y: by + dy * 82, r: 30 }
    ];
  }
  function cupcakeBiteCircles(i){
    const p = CUPCAKE_BITE_POINTS[i % CUPCAKE_BITE_POINTS.length];
    let dx = CG.carve.x - p[0], dy = CG.carve.y - p[1];
    const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
    const nx = -dy, ny = dx;
    return [
      { x: p[0], y: p[1], r: 56 },
      { x: p[0] + dx * 38 + nx * 22, y: p[1] + dy * 38 + ny * 22, r: 48 },
      { x: p[0] + dx * 32 - nx * 24, y: p[1] + dy * 32 - ny * 24, r: 40 },
      { x: p[0] + dx * 76, y: p[1] + dy * 76, r: 30 }
    ];
  }
  function carveBites(lc, kind, k){
    if(k <= 0) return;
    lc.save();
    lc.globalCompositeOperation = 'destination-out';
    lc.fillStyle = '#000';
    for(let i = 0; i < k; i++){
      const circles = kind === 'bagel' ? bagelBiteCircles(i) : cupcakeBiteCircles(i);
      circles.forEach(p => { lc.beginPath(); lc.arc(p.x, p.y, p.r, 0, Math.PI * 2); lc.fill(); });
    }
    lc.restore();
  }
  function drawCarved(c, paint, cx, cy, k, R, pulse, shrink, kind){
    if(!foodLayer) return;
    const lc = foodLayer.getContext('2d');
    lc.setTransform(1, 0, 0, 1, 0, 0);
    lc.clearRect(0, 0, W, H);
    paint(lc);
    if(k > 0) carveBites(lc, kind, k);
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

  /* ---------- 베이글 ---------- */
  function drawBagel(c, ts){
    const eaten = B.eaten;
    drawPlate(c, BG.plate.x, BG.plate.y, BG.plate.rx, BG.plate.ry);
    if(eaten){
      drawCrumbsLeft(c, 'bagel');
      drawTwinkles(c, BG.twinkles, ts, true);
      return;
    }
    const bob = Math.sin(ts / 700) * 3;
    const cy = BG.cy + bob;
    const paint = (lc) => {
      lc.save(); lc.fillStyle = 'rgba(90,55,25,.22)';
      lc.beginPath(); lc.ellipse(BG.cx, cy + 182, 268, 44, 0, 0, Math.PI * 2); lc.fill(); lc.restore();
      drawFit(lc, B.kind === 'everything' ? 'bagel-everything' : 'bagel-plain', BG.cx, cy, BG.maxW, BG.maxH, 0);
      drawMarks(lc, B, cy - BG.cy);
    };
    if(B.bites > 0) drawCarved(c, paint, BG.cx, BG.cy, B.bites, BG.R, B.bitePulse, 1 - 0.018 * B.bites, 'bagel');
    else paint(c);
    if(B.bitePulse > 0.06) drawTwinkles(c, BG.twinkles, ts, true);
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
    const eaten = C.eaten;
    drawPlate(c, CG.plate.x, CG.plate.y, CG.plate.rx, CG.plate.ry);
    if(eaten){
      drawCrumbsLeft(c, 'cupcake');
      drawTwinkles(c, CG.twinkles, ts, true);
      return;
    }
    const bob = Math.sin(ts / 700) * 3;
    const cy = CG.cy + bob;
    const paint = (lc) => {
      lc.save(); lc.fillStyle = 'rgba(90,55,25,.22)';
      lc.beginPath(); lc.ellipse(CG.cx, cy + 148, 158, 28, 0, 0, Math.PI * 2); lc.fill(); lc.restore();
      drawFit(lc, 'cupcake-base', CG.cx, cy, CG.maxW, CG.maxH, 0);
      drawMarks(lc, C, cy - CG.cy);
    };
    if(C.bites > 0) drawCarved(c, paint, CG.carve.x, CG.carve.y, C.bites, CG.R, C.bitePulse, 1 - 0.018 * C.bites, 'cupcake');
    else paint(c);
    if(C.bitePulse > 0.06) drawTwinkles(c, CG.twinkles, ts, true);
  }

  /* ---------- 핑크빛 반짝이 ✨ ---------- */
  function drawTwinkles(c, pts, ts, on){
    if(!on) return;
    c.save();
    pts.forEach((p, i) => {
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(ts / 460 + i * 1.4));
      c.globalAlpha = tw * 0.9;
      c.fillStyle = i % 2 ? '#ffd0e0' : '#ffe7c4';
      twinkle(c, p[0], p[1], 12 + (i % 3) * 5);
    });
    c.restore();
  }

  /* ---------- crumbs (한입 부스러기) ---------- */
  function spawnFoodCrumbs(cx, cy, angle, rad, colors, n){
    for(let i = 0; i < n; i++){
      const a = angle + LP.rand(-0.6, 0.6);
      const r0 = rad * LP.rand(0.25, 0.7);
      crumbs.push({
        x: cx + Math.cos(a) * r0, y: cy + Math.sin(a) * r0,
        vx: Math.cos(a) * LP.rand(40, 150) + LP.rand(-40, 40), vy: Math.sin(a) * LP.rand(40, 150) - LP.rand(60, 150),
        life: 1, r: LP.rand(4, 9), col: LP.pick(colors)
      });
    }
    if(crumbs.length > 90) crumbs.splice(0, crumbs.length - 90);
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

  function frame(ts){
    if(!active) return;
    const dt = lastTs ? Math.min(64, ts - lastTs) : 16;
    lastTs = ts;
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
      c.classList.toggle('done', hasMark(B, k));
      c.setAttribute('aria-pressed', String(B.tool === k));
    });
    document.querySelectorAll('#cupcake-color .chip').forEach(c => c.classList.toggle('on', c.dataset.fcolor === C.color));
    document.querySelectorAll('#cupcake-tools .tool').forEach(c => {
      const k = c.dataset.ctop;
      c.classList.toggle('sel', C.tool === k);
      c.classList.toggle('done', hasMark(C, k));
      c.setAttribute('aria-pressed', String(C.tool === k));
    });
  }
  function updateHints(){
    if(hintB){
      if(B.eaten) hintB.textContent = '냠냠! 다 먹었어요. 🧹 새로 만들기로 또 만들어요';
      else if(B.tool) hintB.textContent = BAGEL_TOOL_NAME[B.tool] + ' — 베이글 위를 톡! 쓱쓱 문질러 발라요!';
      else if(B.marks.length && B.bites > 0) hintB.textContent = '냠냠 ' + B.bites + '/' + BITES + ' 한입! 또 누르면 한입 더 😋';
      else if(B.marks.length) hintB.textContent = '베이글 완성! 😋 냠냠 먹기는 한 번에 한입!';
      else hintB.textContent = '토핑을 고르고, 베이글 위에 톡·쓱 문질러 발라요!';
    }
    if(hintC){
      if(C.eaten) hintC.textContent = '냠냠! 다 먹었어요. 🧹 새로 만들기로 또 만들어요';
      else if(C.tool) hintC.textContent = CUPCAKE_TOOL_NAME[C.tool] + ' — 컵케이크 위에 톡! 쓱쓱 ' + (C.tool === 'frosting' ? '짜요!' : '올려요!');
      else if(C.marks.length && C.bites > 0) hintC.textContent = '냠냠 ' + C.bites + '/' + BITES + ' 한입! 또 누르면 한입 더 😋';
      else if(C.marks.length) hintC.textContent = '컵케이크 완성! 😋 냠냠 먹기는 한 번에 한입!';
      else hintC.textContent = '토핑을 고르고, 컵케이크 위에 톡·쓱 짜고 올려요!';
    }
  }
  function setTab(tab, silent){
    S.tab = tab;
    if(tabBtns) tabBtns.forEach(t => t.classList.toggle('on', t.dataset.btab2 === tab));
    if(bagelPanel) bagelPanel.hidden = tab !== 'bagel';
    if(cupcakePanel) cupcakePanel.hidden = tab !== 'cupcake';
    drag = null;
    if(!silent) LP.sfx.tick();
    syncChips(); updateHints();
  }

  /* ---------- 베이글 조작 ---------- */
  function bagelKind(k){
    if(B.kind === k) return;
    B.kind = k;
    B.marks = []; B.bites = 0; B.eaten = false; B.bitePulse = 0; B.cheered = false;
    syncChips(); updateHints();
    LP.sfx.popSoft();
  }
  function pickBagelTool(k){
    if(B.eaten){ toastOnce('냠냠 다 먹었어요! 🧹 새로 만들기로 또 만들어요'); return; }
    B.tool = B.tool === k ? null : k;
    LP.sfx.tick();
    syncChips(); updateHints();
  }
  function hitBagel(x, y){
    const dx = (x - BG.hit.x) / BG.hit.rx, dy = (y - BG.hit.y) / BG.hit.ry;
    return dx * dx + dy * dy <= 1;
  }
  function placeBagel(x, y){
    if(B.eaten){ toastOnce('냠냠 다 먹었어요! 🧹 새로 만들기로 또 만들어요'); return false; }
    if(!B.tool){ toastOnce('아래에서 토핑을 먼저 골라요 👇'); return false; }
    if(!hitBagel(x, y)) return false;
    applyDab(B, B.tool, x, y, null, true);
    return true;
  }
  function bagelBiteFx(i){
    const circles = bagelBiteCircles(i);
    const p = circles[0];
    let dx = BG.cx - p.x, dy = BG.cy - p.y;
    const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
    const ang = Math.atan2(dy, dx);
    spawnFoodCrumbs(p.x, p.y, ang, 70, ['#e4b06f', '#c98c4a', '#f2d39a', '#b97b3c'], 8);
    fxSparks(p.x, p.y, 6, ['💗', '💕', '✨', '🥯']);
  }
  /* 😋 냠냠 먹기 — 한 번 누르면 스캘럽 한입 정확히 1번! */
  function bagelYum(){
    if(B.eaten){ LP.toast('냠냠! 이미 다 먹었어요 😋 🧹 새로 만들기!'); LP.sfx.tick(); return; }
    if(B.bites >= BITES) return;
    const i = B.bites;
    B.bites++;
    B.bitePulse = 1;
    LP.sfx.chomp(i);
    bagelBiteFx(i);
    if(B.bites >= BITES){
      B.eaten = true;
      LP.host.cheer('bakery', '냠냠! 뉴욕 베이글 다 먹었어요 😋');
      LP.toast('😋 냠냠! 뉴욕 베이글을 다 먹었어요 ✨', 1900);
      LP.sparks(fx, 50, 42, 10, ['💗', '💕', '✨', '🥯']);
      syncChips(); updateHints();
    } else {
      LP.toast('😋 냠! 한입 냠냠 (' + (BITES - B.bites) + '한입 남았어요) 💗', 1100);
      updateHints();
    }
  }
  function bagelReset(){
    B.kind = 'plain'; B.tool = null; B.marks = []; B.bites = 0; B.eaten = false; B.bitePulse = 0; B.cheered = false;
    crumbs = []; drag = null;
    LP.sfx.popSoft();
    syncChips(); updateHints();
  }

  /* ---------- 컵케이크 조작 ---------- */
  function cupcakeColor(col){
    C.color = col;
    syncChips(); updateHints();
    LP.sfx.tick();
  }
  function pickCupcakeTool(k){
    if(C.eaten){ toastOnce('냠냠 다 먹었어요! 🧹 새로 만들기로 또 만들어요'); return; }
    C.tool = C.tool === k ? null : k;
    LP.sfx.tick();
    syncChips(); updateHints();
  }
  function hitCupcake(x, y){
    const dx = (x - CG.hit.x) / CG.hit.rx, dy = (y - CG.hit.y) / CG.hit.ry;
    return dx * dx + dy * dy <= 1;
  }
  function placeCupcake(x, y){
    if(C.eaten){ toastOnce('냠냠 다 먹었어요! 🧹 새로 만들기로 또 만들어요'); return false; }
    if(!C.tool){ toastOnce('아래에서 토핑을 먼저 골라요 👇'); return false; }
    if(!hitCupcake(x, y)) return false;
    applyDab(C, C.tool, x, y, null, true);
    return true;
  }
  function cupcakeBiteFx(i){
    const circles = cupcakeBiteCircles(i);
    const p = circles[0];
    let dx = CG.carve.x - p.x, dy = CG.carve.y - p.y;
    const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
    const ang = Math.atan2(dy, dx);
    spawnFoodCrumbs(p.x, p.y, ang, 60, ['#f6c7d3', '#e2b06d', '#fff3dc', '#f7b5c6'], 8);
    fxSparks(p.x, p.y, 6, ['💗', '💕', '✨', '🧁']);
  }
  /* 😋 냠냠 먹기 — 한 번 누르면 스캘럽 한입 정확히 1번! */
  function cupcakeYum(){
    if(C.eaten){ LP.toast('냠냠! 이미 다 먹었어요 😋 🧹 새로 만들기!'); LP.sfx.tick(); return; }
    if(C.bites >= BITES) return;
    const i = C.bites;
    C.bites++;
    C.bitePulse = 1;
    LP.sfx.chomp(i);
    cupcakeBiteFx(i);
    if(C.bites >= BITES){
      C.eaten = true;
      LP.host.cheer('bakery', '냠냠! 매그놀리아 컵케이크 다 먹었어요 😋');
      LP.toast('😋 냠냠! 컵케이크를 다 먹었어요 ✨', 1900);
      LP.sparks(fx, 50, 42, 10, ['💗', '💕', '✨', '🧁']);
      syncChips(); updateHints();
    } else {
      LP.toast('😋 냠! 한입 냠냠 (' + (BITES - C.bites) + '한입 남았어요) 💗', 1100);
      updateHints();
    }
  }
  function cupcakeReset(){
    C.color = 'pink'; C.tool = null; C.marks = []; C.bites = 0; C.eaten = false; C.bitePulse = 0; C.cheered = false;
    crumbs = []; drag = null;
    LP.sfx.popSoft();
    syncChips(); updateHints();
  }

  /* 방에 다시 들어오면 언제나 갓 구운 통 베이글 · 새 컵케이크! */
  function resetFresh(){
    B.kind = 'plain'; B.tool = null; B.marks = []; B.bites = 0; B.eaten = false; B.bitePulse = 0; B.cheered = false;
    C.color = 'pink'; C.tool = null; C.marks = []; C.bites = 0; C.eaten = false; C.bitePulse = 0; C.cheered = false;
    crumbs = []; drag = null;
    setTab('bagel', true);
  }

  function toastOnce(msg){
    const now = performance.now();
    if(now - lastToastAt < 1400) return;
    lastToastAt = now;
    LP.toast(msg, 1500);
  }

  /* ---------- 캔버스 직접 터치 (톡 · 쓱 자유 그리기!) ---------- */
  function canvasPos(e){
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
  }
  function currentState(){ return S.tab === 'bagel' ? B : C; }
  function inFood(x, y){ return S.tab === 'bagel' ? hitBagel(x, y) : hitCupcake(x, y); }
  function onDown(e){
    if(e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    const st = currentState();
    if(st.eaten){ toastOnce('냠냠 다 먹었어요! 🧹 새로 만들기로 또 만들어요'); return; }
    if(!st.tool){ toastOnce('아래에서 토핑을 먼저 골라요 👇'); return; }
    const p = canvasPos(e);
    if(!inFood(p.x, p.y)) return;
    try{ canvas.setPointerCapture(e.pointerId); }catch(err){}
    drag = { id: e.pointerId, lastX: p.x, lastY: p.y, curX: p.x, curY: p.y };
    applyDab(st, st.tool, p.x, p.y, null, true);
  }
  function onMove(e){
    if(!drag || e.pointerId !== drag.id) return;
    if(e.pointerType === 'mouse' && e.buttons === 0){ drag = null; return; }
    const st = currentState();
    const k = st.tool;
    if(!k || st.eaten) return;
    e.preventDefault();
    const p = canvasPos(e);
    drag.curX = p.x; drag.curY = p.y;
    const sp = DAB_SPACING[k] || 44;
    const dx = p.x - drag.lastX, dy = p.y - drag.lastY;
    const d = Math.hypot(dx, dy);
    if(d < sp) return;
    const steps = Math.min(8, Math.ceil(d / sp));
    let prev = { x: drag.lastX, y: drag.lastY };
    for(let i = 1; i <= steps; i++){
      const t = i / steps;
      const x = drag.lastX + (p.x - drag.lastX) * t;
      const y = drag.lastY + (p.y - drag.lastY) * t;
      if(!inFood(x, y)){ prev = { x: x, y: y }; continue; }
      applyDab(st, k, x, y, prev, false);
      prev = { x: x, y: y };
    }
    drag.lastX = p.x; drag.lastY = p.y;
  }
  function finishDrag(){
    if(!drag) return;
    const st = currentState();
    const k = st.tool;
    if(k && !st.eaten && drag.curX != null && inFood(drag.curX, drag.curY)){
      const last = findLastMark(st, k);
      const sp = DAB_SPACING[k] || 44;
      // 손을 떼는 바로 그 자리에도 톡! — 지나간 꼬리가 짧아 남아도 손가락의 마지막 좌표에 정확히 찍어요
      if(!last || Math.hypot(last.x - drag.curX, last.y - drag.curY) > sp * 0.3){
        applyDab(st, k, drag.curX, drag.curY, null, false);
      }
    }
    drag = null;
  }
  function onUp(e){
    if(!drag) return;
    if(e && e.pointerId !== undefined && e.pointerId !== drag.id) return;
    finishDrag();
  }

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
      resetFresh();
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    },
    leave(){ active = false; drag = null; cancelAnimationFrame(raf); },
    state: S,
    debug: { setTab, resetFresh, bagelKind, pickBagelTool, placeBagel, bagelTop: pickBagelTool, bagelYum, bagelReset,
      cupcakeColor, pickCupcakeTool, placeCupcake, cupcakeTop: pickCupcakeTool, cupcakeYum, cupcakeReset,
      hitBagel, hitCupcake, B, C, BG, CG, BITES, DAB_SPACING, BAGEL_TOOLS, CUPCAKE_TOOLS, bagelBiteCircles, cupcakeBiteCircles }
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
