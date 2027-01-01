/* =========================================================
   🥟 차이나타운 딤섬 레스토랑 — dimsum.js (v2.1)
   🛒 수채화 2단 목제 딤섬 카트(찜통 3개, 100가지 딤섬 도감) → 찜통을 식탁으로 → 뚜껑 '탁!'
   → 한 찜통에 2~3개(한 트럭에 6~9개!) → 접시에 톡톡 → 간장·생강채는 언제든 또 콕! 🥢
   → 😋 냠냠 먹기 = 한 번에 딤섬 정확히 1개! + 부드러운 '냠!' 블립 + 💗💕
   🧺 새 찜통 (웃는 얼굴 그림 없음)
   ========================================================= */
(function(){
  'use strict';
  const LP = window.LP;
  const W = 900, H = 700;

  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  const dist = (x, y, cx, cy) => Math.hypot(x - cx, y - cy);

  /* ---------- 수채화 실루엣 12종 (기존 6 + 새 6) ---------- */
  const BASES = {
    xlb: 'dimsum-xlb',
    hargow: 'dimsum-hargow',
    siumai: 'dimsum-siumai',
    charisubao: 'dimsum-charisubao',
    eggtart: 'dimsum-eggtart',
    chive: 'dimsum-chive',
    wonton: 'dimsum-wonton',
    riceroll: 'dimsum-riceroll',
    turnipcake: 'dimsum-turnipcake',
    sesameball: 'dimsum-sesameball',
    taropuff: 'dimsum-taropuff',
    lotusrice: 'dimsum-lotusrice'
  };
  /* ---------- 속·소스·유약 색 (tints) ---------- */
  const TINTS = {
    classic: '',
    gold: 'saturate(1.42) sepia(.24) brightness(1.06)',
    ruby: 'hue-rotate(-34deg) saturate(1.5) brightness(1.02)',
    jade: 'hue-rotate(82deg) saturate(1.05) brightness(1.02)',
    rose: 'hue-rotate(318deg) saturate(1.22) brightness(1.08)',
    taro: 'hue-rotate(232deg) saturate(.95) brightness(1.04)',
    ink: 'saturate(.3) brightness(.68) contrast(1.08)',
    pearl: 'saturate(.42) brightness(1.15)',
    amber: 'hue-rotate(-16deg) saturate(1.38) brightness(.95)',
    corn: 'hue-rotate(14deg) saturate(1.55) brightness(1.1)',
    ocean: 'hue-rotate(168deg) saturate(.85) brightness(1.06)'
  };
  /* ---------- 100가지 딤섬 도감 (이름 · 실루엣 · 색 · 고명) ---------- */
  const V_RAW = [
    // 샤오롱바오 (10)
    ['육즙 샤오롱바오', 'xlb', 'classic', 'scallion'],
    ['게살 샤오롱바오', 'xlb', 'gold', 'roe'],
    ['트러플 샤오롱바오', 'xlb', 'ink', 'gold'],
    ['매콤 고추 샤오롱바오', 'xlb', 'ruby', 'chili'],
    ['시금치 샤오롱바오', 'xlb', 'jade', 'sesame'],
    ['옥수수 샤오롱바오', 'xlb', 'corn', 'none'],
    ['비트 샤오롱바오', 'xlb', 'rose', 'sesame'],
    ['단호박 샤오롱바오', 'xlb', 'amber', 'scallion'],
    ['버섯 샤오롱바오', 'xlb', 'pearl', 'sesame'],
    ['참깨 샤오롱바오', 'xlb', 'ink', 'sesame'],
    // 하가우 (10)
    ['하가우 새우만두', 'hargow', 'classic', 'none'],
    ['통새우 하가우', 'hargow', 'pearl', 'roe'],
    ['딜 하가우', 'hargow', 'jade', 'scallion'],
    ['백후추 하가우', 'hargow', 'pearl', 'sesame'],
    ['고추기름 하가우', 'hargow', 'ruby', 'chili'],
    ['트러플 하가우', 'hargow', 'ink', 'gold'],
    ['유자 하가우', 'hargow', 'gold', 'sesame'],
    ['땡초 하가우', 'hargow', 'ruby', 'chili'],
    ['게살 하가우', 'hargow', 'gold', 'roe'],
    ['보라 양배추 하가우', 'hargow', 'taro', 'scallion'],
    // 슈마이 (9)
    ['슈마이 돼지고기', 'siumai', 'classic', 'roe'],
    ['새우 슈마이', 'siumai', 'gold', 'roe'],
    ['게알 슈마이', 'siumai', 'ruby', 'roe'],
    ['김치 슈마이', 'siumai', 'ruby', 'chili'],
    ['시금치 슈마이', 'siumai', 'jade', 'scallion'],
    ['흑임자 슈마이', 'siumai', 'ink', 'sesame'],
    ['트러플 슈마이', 'siumai', 'ink', 'gold'],
    ['타로 슈마이', 'siumai', 'taro', 'sesame'],
    ['호박 슈마이', 'siumai', 'amber', 'scallion'],
    // 바오 (9)
    ['차슈바오', 'charisubao', 'classic', 'scallion'],
    ['달콤 바비큐 바오', 'charisubao', 'amber', 'sesame'],
    ['크림 카스타드 바오', 'charisubao', 'gold', 'sesame'],
    ['흑임자 크림 바오', 'charisubao', 'ink', 'sesame'],
    ['타로 크림 바오', 'charisubao', 'taro', 'gold'],
    ['말차 크림 바오', 'charisubao', 'jade', 'gold'],
    ['딸기 크림 바오', 'charisubao', 'rose', 'pearl'],
    ['블루베리 크림 바오', 'charisubao', 'ocean', 'pearl'],
    ['버터 크림 바오', 'charisubao', 'pearl', 'gold'],
    // 에그타르트 (8)
    ['에그타르트', 'eggtart', 'classic', 'none'],
    ['포르투갈 에그타르트', 'eggtart', 'gold', 'none'],
    ['치즈 에그타르트', 'eggtart', 'corn', 'none'],
    ['흑당 버블 에그타르트', 'eggtart', 'amber', 'pearl'],
    ['말차 에그타르트', 'eggtart', 'jade', 'sesame'],
    ['타로 에그타르트', 'eggtart', 'taro', 'pearl'],
    ['딸기 에그타르트', 'eggtart', 'rose', 'pearl'],
    ['초코 에그타르트', 'eggtart', 'ink', 'sesame'],
    // 군만두 (8)
    ['부추 군만두', 'chive', 'classic', 'scallion'],
    ['김치 군만두', 'chive', 'ruby', 'chili'],
    ['새우 군만두', 'chive', 'gold', 'roe'],
    ['돼지고기 군만두', 'chive', 'amber', 'sesame'],
    ['버섯 군만두', 'chive', 'pearl', 'sesame'],
    ['시금치 군만두', 'chive', 'jade', 'scallion'],
    ['매콤 군만두', 'chive', 'ruby', 'chili'],
    ['참깨 군만두', 'chive', 'ink', 'sesame'],
    // 완탕 (8)
    ['완탕', 'wonton', 'classic', 'scallion'],
    ['새우 완탕', 'wonton', 'gold', 'roe'],
    ['고추기름 완탕', 'wonton', 'ruby', 'chili'],
    ['김치 완탕', 'wonton', 'ruby', 'scallion'],
    ['시금치 완탕', 'wonton', 'jade', 'scallion'],
    ['게살 완탕', 'wonton', 'gold', 'roe'],
    ['버섯 완탕', 'wonton', 'amber', 'sesame'],
    ['유자 완탕', 'wonton', 'corn', 'sesame'],
    // 창펀 (8)
    ['새우 창펀', 'riceroll', 'classic', 'roe'],
    ['차슈 창펀', 'riceroll', 'amber', 'scallion'],
    ['바삭 유샤오 창펀', 'riceroll', 'gold', 'sesame'],
    ['소고기 창펀', 'riceroll', 'ruby', 'chili'],
    ['시금치 창펀', 'riceroll', 'jade', 'scallion'],
    ['버섯 창펀', 'riceroll', 'pearl', 'sesame'],
    ['게살 창펀', 'riceroll', 'gold', 'roe'],
    ['간장 창펀', 'riceroll', 'ink', 'sesame'],
    // 로부고오 (8)
    ['로부고오', 'turnipcake', 'classic', 'scallion'],
    ['바삭 로부고오', 'turnipcake', 'gold', 'scallion'],
    ['새우 로부고오', 'turnipcake', 'gold', 'roe'],
    ['차슈 로부고오', 'turnipcake', 'ruby', 'sesame'],
    ['김치 로부고오', 'turnipcake', 'ruby', 'chili'],
    ['시금치 로부고오', 'turnipcake', 'jade', 'scallion'],
    ['버섯 로부고오', 'turnipcake', 'amber', 'sesame'],
    ['흑임자 로부고오', 'turnipcake', 'ink', 'sesame'],
    // 참깨볼 (8)
    ['참깨볼', 'sesameball', 'classic', 'sesame'],
    ['팥 참깨볼', 'sesameball', 'amber', 'sesame'],
    ['흑임자 참깨볼', 'sesameball', 'ink', 'sesame'],
    ['타로 참깨볼', 'sesameball', 'taro', 'sesame'],
    ['말차 참깨볼', 'sesameball', 'jade', 'sesame'],
    ['코코넛 참깨볼', 'sesameball', 'pearl', 'sesame'],
    ['딸기 참깨볼', 'sesameball', 'rose', 'sesame'],
    ['고구마 참깨볼', 'sesameball', 'gold', 'sesame'],
    // 타로 퍼프 (7)
    ['타로 퍼프', 'taropuff', 'taro', 'sesame'],
    ['보라 고구마 퍼프', 'taropuff', 'taro', 'gold'],
    ['흑임자 퍼프', 'taropuff', 'ink', 'sesame'],
    ['말차 퍼프', 'taropuff', 'jade', 'gold'],
    ['딸기 퍼프', 'taropuff', 'rose', 'pearl'],
    ['망고 퍼프', 'taropuff', 'gold', 'none'],
    ['코코넛 퍼프', 'taropuff', 'pearl', 'sesame'],
    // 연잎 찹쌀밥 (7)
    ['연잎 찹쌀밥', 'lotusrice', 'classic', 'sesame'],
    ['차슈 찹쌀밥', 'lotusrice', 'amber', 'scallion'],
    ['닭고기 찹쌀밥', 'lotusrice', 'gold', 'scallion'],
    ['버섯 찹쌀밥', 'lotusrice', 'amber', 'sesame'],
    ['새우 찹쌀밥', 'lotusrice', 'gold', 'roe'],
    ['흑미 찹쌀밥', 'lotusrice', 'ink', 'sesame'],
    ['타로 찹쌀밥', 'lotusrice', 'taro', 'pearl']
  ];
  const VARIETIES = V_RAW.map((r, i) => ({ id: i, n: r[0], b: r[1], t: r[2], g: r[3], key: BASES[r[1]] }));

  /* ---------- 무대 배치 (v2.1 — 수채화 2단 딤섬 카트가 접시 뒤로 포근히) ---------- */
  const CART_ART = { w: 582, h: 582 * 599 / 654, cx: 450, cy: 326 }; // top ≈ 59, bottom ≈ 593 (접시가 앞을 살짝 가려요)
  const CART_BASKETS = [ { x: 330, y: 176, size: 118 }, { x: 450, y: 170, size: 128 }, { x: 570, y: 168, size: 118 } ];
  const FG = { x: 450, y: 250, size: 236 };
  const PLATE = { x: 450, y: 545, w: 470, h: 380 };
  const SLOT_XY = [ [0, 0], [0, -72], [0, 72], [-88, 0], [88, 0], [-88, -72], [88, -72], [-88, 72], [88, 72] ];
  const PIECE_BASKET = { w: 100, h: 92 };
  const PIECE_PLATE = { w: 92, h: 84 };
  const BASKET_OFF = [ [-50, 4], [50, 12], [0, 32] ];
  const SOY = { x: 805, y: 598 };

  const S = {
    round: [], active: -1, open: false, lidT: 0, basketIn: 0,
    cartPos: 0, cartTarget: 0, lastShift: null,
    plate: [], soy: 0, eaten: false,
    eatFx: [], bitePulse: 0, returnAt: 0, soyPourAt: 0
  };

  let canvas, ctx, fx, active = false, raf = 0, lastTs = 0, inited = false;
  let IMG = {}, puffs = [], pops = [], soyFlashUntil = 0;
  let hintEl, statusEl, yumBtn, soyBtn, resetBtn;

  function loadAll(){
    const keys = Object.keys(BASES).map(k => BASES[k]).concat(['steamer-basket', 'steamer-lid', 'dimsum-plate', 'soy-dish', 'dimsum-cart']);
    return Promise.all(keys.map(k => LP.loadImg(LP.ASSETS[k]).then(im => { IMG[k] = im; }).catch(() => {})));
  }
  function drawFit(c, key, cx, cy, maxW, maxH, rot, opt){
    const im = IMG[key];
    if(!im) return;
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    const s = Math.min(maxW / iw, maxH / ih);
    const w = iw * s, h = ih * s;
    c.save();
    if(opt){
      if(opt.filter) c.filter = opt.filter;
      if(opt.alpha != null) c.globalAlpha = Math.max(0, Math.min(1, opt.alpha));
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

  /* ---------- 테이블 · 간판 · 나무 카트 ---------- */
  function drawTable(c){
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#9a3f34'); g.addColorStop(.5, '#87352c'); g.addColorStop(1, '#6e2a23');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.save();
    c.strokeStyle = 'rgba(255,214,160,.07)'; c.lineWidth = 2;
    for(let i = 0; i < 9; i++){ c.beginPath(); c.moveTo(0, 60 + i * 84); c.lineTo(W, 60 + i * 84); c.stroke(); }
    for(let i = 0; i < 12; i++){ c.beginPath(); c.moveTo(i * 84, 0); c.lineTo(i * 84, H); c.stroke(); }
    c.restore();
    const rg = c.createRadialGradient(450, 180, 30, 450, 260, 560);
    rg.addColorStop(0, 'rgba(255,226,170,.42)'); rg.addColorStop(.55, 'rgba(255,210,150,.12)'); rg.addColorStop(1, 'rgba(255,200,140,0)');
    c.fillStyle = rg; c.fillRect(0, 0, W, H);
    // 둥근 나무 받침 (레스토랑 테이블)
    c.save();
    c.fillStyle = 'rgba(40,14,10,.32)';
    c.beginPath(); c.ellipse(450, 650, 430, 130, 0, 0, Math.PI * 2); c.fill();
    const tg = c.createLinearGradient(0, 380, 0, 700);
    tg.addColorStop(0, '#7a4a2a'); tg.addColorStop(1, '#5a3520');
    c.fillStyle = tg;
    c.beginPath(); c.ellipse(450, 600, 440, 155, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(255,214,160,.30)'; c.lineWidth = 4;
    c.beginPath(); c.ellipse(450, 600, 440, 155, 0, 0, Math.PI * 2); c.stroke();
    c.restore();
  }
  function pill(c, text, y){
    c.save();
    c.font = '700 27px Jua, "Apple SD Gothic Neo", sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const tw = Math.min(W - 40, c.measureText(text).width + 54);
    c.fillStyle = 'rgba(255,250,240,.95)';
    roundRect(c, 450 - tw / 2, y, tw, 46, 23); c.fill();
    c.strokeStyle = 'rgba(217,154,58,.85)'; c.lineWidth = 3; roundRect(c, 450 - tw / 2, y, tw, 46, 23); c.stroke();
    c.fillStyle = '#5a3a22'; c.fillText(text, 450, y + 24, tw - 30);
    c.restore();
  }

  /* ---------- 수채화 2단 딤섬 카트 (v2.1) ---------- */
  function drawCart(c, ts, dt){
    if(S.cartPos > 0.985) { S.lastShift = null; return; }
    const shift = -S.cartPos * 880;
    S.lastShift = shift;
    c.save();
    c.translate(shift, Math.sin(ts / 540) * 1.8);
    // 카트 아래 포근한 그림자
    c.save(); c.fillStyle = 'rgba(30,8,5,.28)';
    c.beginPath(); c.ellipse(450, 560, 252, 28, 0, 0, Math.PI * 2); c.fill(); c.restore();
    // 수채화 2단 목제 딤섬 카트 그림 (랜턴·바퀴·아래 칸 찜통까지 그림에 포함)
    drawFit(c, 'dimsum-cart', CART_ART.cx, CART_ART.cy, CART_ART.w, CART_ART.h, 0);
    // 윗 칸 카운터에 놓인 찜통 3개 (톡 골라 식탁으로!)
    for(let i = 0; i < 3; i++){
      const b = S.round[i];
      const pos = CART_BASKETS[i];
      if(b && remaining(b) > 0 && S.active !== i) drawCoveredBasket(c, pos.x, pos.y, pos.size, ts, i);
      else drawEmptySpot(c, pos.x, pos.y, pos.size);
    }
    c.restore();
  }
  function drawEmptySpot(c, x, y, size){
    c.save();
    c.fillStyle = 'rgba(70,32,12,.24)';
    c.beginPath(); c.ellipse(x, y + (size || 120) * 0.4, (size || 120) * 0.36, (size || 120) * 0.09, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  function drawCoveredBasket(c, x, y, size, ts, i){
    c.save();
    c.fillStyle = 'rgba(40,14,8,.30)';
    c.beginPath(); c.ellipse(x, y + size * 0.48, size * 0.42, size * 0.11, 0, 0, Math.PI * 2); c.fill();
    c.restore();
    drawFit(c, 'steamer-basket', x, y + size * 0.06, size, size * 0.9, 0);
    drawFit(c, 'steamer-lid', x, y - size * 0.02, size, size, 0);
    // 뚜껑 사이로 모락모락
    if(Math.random() < 3 * (1 / 60)){
      puffs.push({ x: x + LP.rand(-34, 34), y: y - size * 0.36, r: LP.rand(10, 17), life: 1, vy: LP.rand(24, 40), swing: LP.rand(0, 6.28) });
    }
  }

  /* ---------- 딤섬 한 점 그리기 ---------- */
  function piecePosInBasket(i){
    const off = BASKET_OFF[i] || BASKET_OFF[0];
    return { x: FG.x + off[0], y: FG.y + off[1] };
  }
  function slotXY(slot){
    const s = SLOT_XY[slot] || SLOT_XY[0];
    return { x: PLATE.x + s[0], y: PLATE.y + s[1] };
  }
  function drawGarnish(c, g, x, y, size, seed){
    if(!g || g === 'none') return;
    const rnd = LP.seededStars(seed * 131 + 17);
    const top = y - size * 0.16;
    c.save();
    if(g === 'roe'){
      c.fillStyle = '#ff8a3c';
      for(let i = 0; i < 5; i++){ const a = rnd() * 6.28, rr = rnd() * size * 0.15; c.beginPath(); c.arc(x + Math.cos(a) * rr, top + Math.sin(a) * rr * 0.5, size * 0.05, 0, 6.28); c.fill(); }
    } else if(g === 'scallion'){
      c.strokeStyle = '#69b04a'; c.lineWidth = Math.max(2, size * 0.035); c.lineCap = 'round';
      for(let i = 0; i < 5; i++){ const px = x + (rnd() - 0.5) * size * 0.4, py = top + (rnd() - 0.5) * size * 0.18; c.beginPath(); c.moveTo(px - size * 0.045, py); c.lineTo(px + size * 0.045, py - size * 0.02); c.stroke(); }
    } else if(g === 'sesame'){
      c.fillStyle = '#fff3d2';
      for(let i = 0; i < 6; i++){ const px = x + (rnd() - 0.5) * size * 0.42, py = top + (rnd() - 0.5) * size * 0.2; c.beginPath(); c.ellipse(px, py, size * 0.032, size * 0.02, rnd() * 3, 0, 6.28); c.fill(); }
    } else if(g === 'chili'){
      c.fillStyle = '#e0472f';
      for(let i = 0; i < 4; i++){ const px = x + (rnd() - 0.5) * size * 0.36, py = top + (rnd() - 0.5) * size * 0.16; c.beginPath(); c.ellipse(px, py, size * 0.048, size * 0.024, rnd() * 3, 0, 6.28); c.fill(); }
    } else if(g === 'gold'){
      c.fillStyle = '#ffd75e';
      for(let i = 0; i < 4; i++){ const px = x + (rnd() - 0.5) * size * 0.36, py = top + (rnd() - 0.5) * size * 0.18; twinkle(c, px, py, size * 0.05); }
    } else if(g === 'pearl'){
      c.fillStyle = '#fff8f0';
      for(let i = 0; i < 4; i++){ const px = x + (rnd() - 0.5) * size * 0.36, py = top + (rnd() - 0.5) * size * 0.16; c.beginPath(); c.arc(px, py, size * 0.036, 0, 6.28); c.fill(); }
    }
    c.restore();
  }
  function drawPiece(c, v, x, y, scale, alpha, rot, size){
    const s = size || PIECE_PLATE;
    const f = TINTS[v.t] || '';
    drawFit(c, v.key, x, y, s.w * scale, s.h * scale, rot || 0, { filter: f || null, alpha: alpha == null ? 1 : alpha });
    if(alpha == null || alpha >= 0.5) drawGarnish(c, v.g, x, y, s.h * scale, v.id + 3);
  }

  /* ---------- 접시 (절대 그대로! 접시는 100% 그대로, 딤섬만 냠냠) ---------- */
  function drawSoyOn(c, x, y, n){
    n = Math.max(1, n || 1);
    c.save();
    // 간장을 콕! 누를 때마다 촉촉하게 한 겹씩 — 여러 번 눌러도 맛있게 보이도록 옅은 간장 줄무늬로
    const layers = Math.min(n, 6);
    for(let k = 0; k < layers; k++){
      const ox = x - 8 + ((k % 3) - 1) * 16 + (k >= 3 ? (k % 2 ? 6 : -6) : 0);
      const oy = y - 4 + (k % 2 ? 5 : -4) + (k >= 3 ? 3 : 0);
      c.fillStyle = 'rgba(96, 50, 16, ' + Math.min(0.6, 0.44 + 0.04 * k).toFixed(2) + ')';
      c.beginPath(); c.ellipse(ox, oy, 17 - (k >= 3 ? 4 : 0), 8.5 - (k >= 3 ? 2 : 0), -0.2 + (k - 1) * 0.22, 0, Math.PI * 2); c.fill();
    }
    // 윤기 나는 간장 하이라이트
    c.fillStyle = 'rgba(255,232,180,.4)';
    c.beginPath(); c.ellipse(x - 12, y - 6, 5, 2.2, -0.3, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#f3d48a'; c.lineWidth = 3.5; c.lineCap = 'round';
    const ging = [[-26, -14], [-18, -22], [-30, -2]];
    for(let k = 0; k < Math.min(3, 1 + (n > 1 ? 1 : 0) + (n > 2 ? 1 : 0)); k++){
      const g = ging[k];
      c.beginPath();
      c.moveTo(x + g[0] + k * 4, y + g[1]);
      c.lineTo(x + g[0] + 12 + k * 2, y + g[1] - 6);
      c.stroke();
    }
    c.restore();
  }
  function drawPlate(c, ts){
    c.save(); c.fillStyle = 'rgba(30,10,6,.35)';
    c.beginPath(); c.ellipse(PLATE.x, PLATE.y + 78, 220, 46, 0, 0, Math.PI * 2); c.fill(); c.restore();
    drawFit(c, 'dimsum-plate', PLATE.x, PLATE.y + 8, PLATE.w, PLATE.h, 0);
    S.plate.forEach(e => {
      const tp = slotXY(e.slot);
      const p = LP.clamp((ts - e.t0) / 380, 0, 1);
      if(p < 1){
        const e2 = easeOut(p);
        const cx = (e.fx + tp.x) / 2, cy = Math.min(e.fy, tp.y) - 120;
        const x = (1 - e2) * (1 - e2) * e.fx + 2 * (1 - e2) * e2 * cx + e2 * e2 * tp.x;
        const y = (1 - e2) * (1 - e2) * e.fy + 2 * (1 - e2) * e2 * cy + e2 * e2 * tp.y;
        drawPiece(c, e.v, x, y, 0.8 + 0.2 * p, 1, -0.3 + 0.3 * p, PIECE_PLATE);
      } else {
        if(!e.landed){ e.landed = true; LP.sfx.plop(); fxSparks(tp.x, tp.y, 5, ['🥟', '✨', '🥢']); }
        const bob = Math.sin(ts / 640 + e.slot * 1.3) * 2;
        const jig = S.bitePulse > 0.02 ? Math.sin(ts / 38 + e.slot) * 3 * S.bitePulse : 0;
        drawPiece(c, e.v, tp.x + jig, tp.y + bob, 1, 1, 0, PIECE_PLATE);
        if(S.soy > 0) drawSoyOn(c, tp.x + jig, tp.y + bob, S.soy);
      }
    });
    // 방금 냠! 한 딤섬 — 살포시 작아지며 사라지고 💗 하트가 톡톡
    S.eatFx.forEach(e => {
      const q = LP.clamp((ts - e.t0) / 300, 0, 1);
      if(q >= 1) return;
      const tp = slotXY(e.slot);
      drawPiece(c, e.v, tp.x + (e.dx || 0) * q, tp.y - 30 * q, 1 - 0.4 * q, 1 - q, 0.25 * q, PIECE_PLATE);
    });
  }

  /* ---------- 앞쪽 찜통 (뚜껑 탁! + 김 모락모락) ---------- */
  function drawForegroundBasket(c, ts, dt){
    if(S.active < 0) return;
    const b = S.round[S.active];
    if(!b) return;
    const sz = FG.size;
    if(S.open && S.lidT < 1) S.lidT = Math.min(1, S.lidT + dt / 240);
    const le = easeOut(S.lidT);
    const eIn = easeOut(S.basketIn);
    const sc = 0.58 + 0.42 * easeBack(S.basketIn);
    const yOff = (1 - eIn) * 48;
    c.save();
    c.translate(FG.x, FG.y + yOff);
    c.scale(sc, sc);
    c.translate(-FG.x, -FG.y);
    // 그림자
    c.save(); c.fillStyle = 'rgba(30,10,6,.32)';
    c.beginPath(); c.ellipse(FG.x, FG.y + 118, 116, 24, 0, 0, Math.PI * 2); c.fill(); c.restore();
    drawFit(c, 'steamer-basket', FG.x, FG.y + 14, sz, sz * 0.9, 0);
    // 안에 든 딤섬 2~3개
    for(let i = 0; i < b.count; i++){
      if(b.taken[i]) continue;
      const pp = piecePosInBasket(i);
      const bob = Math.sin(ts / 520 + i * 1.7) * 1.5;
      drawPiece(c, b.v, pp.x, pp.y + bob, 1, 1, 0, PIECE_BASKET);
    }
    // 뚜껑: 닫힘 → 옆으로 스르륵
    const lx = FG.x + 132 * le, ly = FG.y - 4 - 22 * le;
    drawFit(c, 'steamer-lid', lx, ly, sz * (1 - 0.22 * le), sz * (1 - 0.22 * le), 0.42 * le, { alpha: 1 - 0.06 * le });
    c.restore();
    // 김
    const rate = S.open ? 14 : 5;
    if(Math.random() < rate * dt / 1000){
      puffs.push({ x: FG.x + LP.rand(-62, 62), y: FG.y - 14 + LP.rand(-14, 14), r: LP.rand(18, 30), life: 1, vy: LP.rand(30, 52), swing: LP.rand(0, 6.28) });
    }
  }
  function drawPuffs(c, dt){
    c.save();
    puffs.forEach(p => {
      const rg = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      rg.addColorStop(0, 'rgba(255,252,244,' + (p.life * .5).toFixed(3) + ')');
      rg.addColorStop(.6, 'rgba(255,248,236,' + (p.life * .2).toFixed(3) + ')');
      rg.addColorStop(1, 'rgba(255,246,232,0)');
      c.fillStyle = rg;
      c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill();
    });
    c.restore();
    puffs.forEach(p => {
      p.y -= p.vy * dt / 1000; p.r += 15 * dt / 1000; p.life -= dt / 1700;
      p.x += Math.sin((p.swing += dt / 500)) * 12 * dt / 1000;
    });
    puffs = puffs.filter(p => p.life > 0);
    if(puffs.length > 90) puffs.splice(0, puffs.length - 90);
  }
  function drawPops(c, dt){
    c.save();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '700 44px Jua, "Apple SD Gothic Neo", sans-serif';
    pops.forEach(p => {
      p.y -= 54 * dt / 1000; p.life -= dt / 900;
      c.globalAlpha = Math.max(0, Math.min(1, p.life * 1.4));
      c.lineWidth = 8; c.strokeStyle = 'rgba(90,40,20,.75)';
      c.strokeText(p.text, p.x, p.y);
      c.fillStyle = '#fff0c2'; c.fillText(p.text, p.x, p.y);
    });
    c.restore();
    pops = pops.filter(p => p.life > 0);
  }
  function drawSoy(c, ts){
    const hot = ts < soyFlashUntil ? 1.08 : 1;
    const rot = Math.sin(ts / 1400) * 0.04;
    drawFit(c, 'soy-dish', SOY.x, SOY.y, 172 * hot, 146 * hot, rot);
    // v2.1 — 간장 접시는 잠금 ✓ 없음! 언제든 다시 콕! 콕! 뿌릴 수 있어요
    if(S.soyPourAt){
      const q = (performance.now() - S.soyPourAt) / 420;
      if(q >= 1) S.soyPourAt = 0;
      else {
        const tx = PLATE.x, ty = PLATE.y - 30;
        for(let i = 0; i < 4; i++){
          const qq = LP.clamp(q * 1.3 - i * 0.07, 0, 1);
          if(qq <= 0) continue;
          const e = qq * qq * (3 - 2 * qq);
          const mx = (SOY.x + tx) / 2, my = Math.min(SOY.y, ty) - 160;
          const px = (1 - e) * (1 - e) * SOY.x + 2 * (1 - e) * e * mx + e * e * tx + (i - 1.5) * 20;
          const py = (1 - e) * (1 - e) * SOY.y + 2 * (1 - e) * e * my + e * e * ty;
          c.save(); c.globalAlpha = 0.82 * (1 - qq * 0.35); c.fillStyle = '#5a2c10';
          c.beginPath(); c.ellipse(px, py, 10 - i, 13 - i * 1.2, 0.45, 0, Math.PI * 2); c.fill(); c.restore();
        }
      }
    }
  }

  /* ---------- 반짝이 (접시에 냠냠 하트가 톡톡 퍼질 때) ---------- */
  function drawHeartTwinkles(c, ts, pts){
    c.save();
    pts.forEach((p, i) => {
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(ts / 460 + i * 1.4));
      c.globalAlpha = tw * 0.85;
      c.fillStyle = i % 2 ? '#ffc7da' : '#ffe3ee';
      twinkle(c, p[0], p[1], 11 + (i % 3) * 5);
    });
    c.restore();
  }

  /* ---------- 상태 helpers ---------- */
  function remaining(b){
    if(!b) return 0;
    let n = 0;
    for(let i = 0; i < b.count; i++){ if(!b.taken[i]) n++; }
    return n;
  }
  function pickRound(){
    const arr = VARIETIES.slice();
    for(let i = arr.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
    return arr.slice(0, 3).map(v => ({ v: v, taken: [false, false, false], count: 2 + (Math.random() < 0.62 ? 1 : 0) }));
  }
  const EAT_TWINKLES = [[228, 440], [312, 640], [600, 636], [676, 500], [672, 392], [248, 372]];

  function updateStatus(){
    if(!statusEl) return;
    const n = S.plate.length;
    if(n > 0) statusEl.textContent = '🥟 접시에 담은 딤섬: ' + n + '개' + (S.soy > 0 ? ' · 간장 콕! 🥢' : '');
    else if(S.eaten) statusEl.textContent = '😋 냠냠! 접시가 반짝반짝! 다 먹었어요 ✨';
    else statusEl.textContent = '🥟 접시에 담은 딤섬: 0개';
  }
  function updateHint(){
    if(!hintEl) return;
    if(S.active < 0){
      const leftBaskets = S.round.filter(b => remaining(b) > 0).length;
      hintEl.textContent = '🛒 딤섬 트럭! 남은 찜통 ' + leftBaskets + '개 중 하나를 톡!';
    }
    else if(!S.open) hintEl.textContent = '🎋 찜통 뚜껑을 톡! 눌러서 열어 봐요';
    else if(remaining(S.round[S.active]) === 0) hintEl.textContent = S.plate.length ? '🥢 간장 콕! 이제 😋 냠냠 한입 먹어 볼까요?' : '🧺 이 찜통은 비었어요. 트럭이 다시 와요!';
    else if(S.plate.length > 0 && S.soy > 0) hintEl.textContent = '🥢 간장 또 콕! → 😋 냠냠은 한 번에 한입!';
    else if(S.plate.length > 0) hintEl.textContent = '🥢 간장·생강채 콕! → 😋 냠냠 한입 먹어 볼까요?';
    else hintEl.textContent = '딤섬을 톡 눌러 접시에 담아요 🥟';
  }
  function updateYumBtn(){
    if(!yumBtn) return;
    yumBtn.disabled = false;
  }

  /* ---------- 동작 ---------- */
  function chooseBasket(i){
    if(S.active >= 0) return false;
    const b = S.round[i];
    if(!b || remaining(b) === 0){ LP.sfx.tick(); return false; }
    S.active = i; S.open = false; S.lidT = 0; S.basketIn = 0; S.cartTarget = 1;
    LP.sfx.cartRoll();
    setTimeout(() => { if(S.active === i) LP.sfx.popSoft(); }, 170);
    LP.toast('🎋 찜통을 식탁으로 가져왔어요! 뚜껑을 톡 눌러 봐요', 1600);
    updateHint();
    return true;
  }
  function openBasket(){
    if(S.active < 0 || S.open) return false;
    S.open = true; S.lidT = 0;
    const b = S.round[S.active];
    LP.sfx.lidClack(); setTimeout(() => LP.sfx.steamPuff(), 70); setTimeout(() => LP.sfx.lidPop(), 110);
    pops.push({ x: FG.x, y: FG.y - 66, text: '탁!', life: 1 });
    for(let k = 0; k < 16; k++){
      puffs.push({ x: FG.x + LP.rand(-70, 70), y: FG.y - 12 + LP.rand(-10, 20), r: LP.rand(22, 36), life: 1, vy: LP.rand(46, 86), swing: LP.rand(0, 6.28) });
    }
    fxSparks(FG.x, FG.y - 44, 8, ['💨', '✨', '🥟']);
    LP.toast('🎋 뚜껑 탁! ' + b.v.n + ' ' + b.count + '개 발견!', 1800);
    updateHint();
    return true;
  }
  function takePiece(i){
    if(S.active < 0 || !S.open) return false;
    const b = S.round[S.active];
    if(!b || b.taken[i]) return false;
    if(S.plate.length >= 9){ LP.toast('접시가 가득 찼어요! 😋 냠냠 먹거나 🧺 새 찜통을 눌러요', 1900); LP.sfx.tick(); return false; }
    b.taken[i] = true;
    if(S.eaten){ S.eaten = false; S.soy = 0; }
    const src = piecePosInBasket(i);
    S.plate.push({ v: b.v, slot: S.plate.length, fx: src.x, fy: src.y, t0: performance.now(), landed: false });
    LP.sfx.plop();
    LP.toast('🥟 ' + b.v.n + ' 접시에 쏙!', 1200);
    updateStatus(); updateHint();
    if(remaining(b) === 0){
      S.returnAt = performance.now() + 620;
      if(S.plate.length >= 6) LP.host.cheer('dimsum', '와, 접시 가득! 정말 맛있어 보여 😋');
    }
    return true;
  }
  /* 간장·생강채 콕! — 잠금 없음! 접시에 딤섬이 있으면 언제든 몇 번이든 또 콕! */
  function dipSoy(){
    if(S.plate.length === 0){ LP.toast('먼저 딤섬을 접시에 담아 주세요 🥟'); LP.sfx.tick(); return; }
    S.soy = Math.min(9, (S.soy || 0) + 1);
    soyFlashUntil = performance.now() + 520;
    S.soyPourAt = performance.now();
    LP.sfx.soyDip();
    fxSparks(SOY.x, SOY.y, 7, ['🥢', '✨', '🫙']);
    LP.toast(S.soy > 1 ? '🥢 간장·생강채 또 콕! 촉촉 — 또 콕! 눌러도 돼요 🥢' : '🥢 간장·생강채 콕! 이제 😋 냠냠 먹어 볼까요?', 1600);
    updateStatus(); updateHint();
  }
  /* 😋 냠냠 먹기 — 한 번 누를 때 딤섬 정확히 1개씩! */
  function yum(){
    if(S.plate.length === 0){
      if(S.eaten) LP.toast('냠냠! 이미 다 먹었어요 😋 🧺 찜통을 골라 또 담아요');
      else LP.toast('먼저 딤섬을 접시에 담아 주세요 🥟');
      LP.sfx.tick();
      return;
    }
    const e = S.plate.pop();
    const tp = slotXY(e.slot);
    const now = performance.now();
    S.eatFx.push({ v: e.v, slot: e.slot, t0: now, dx: LP.rand(-10, 10) });
    S.bitePulse = 1;
    LP.sfx.chomp(S.eatFx.length); // 가볍고 부드러운 '냠!' 블립
    fxSparks(tp.x, tp.y, 6, ['💗', '💕', '✨', '💖']);
    pops.push({ x: tp.x, y: tp.y - 30, text: '냠!', life: 1 });
    if(S.plate.length === 0){
      S.eaten = true; S.soy = 0;
      LP.host.cheer('dimsum', '냠냠! 딤섬 다 먹었어요 😋');
      LP.toast('😋 냠냠! 딤섬을 다 먹었어요 ✨ 접시가 반짝반짝', 1900);
    } else {
      LP.toast('😋 냠! 한 개 냠냠 (' + S.plate.length + '개 남았어요)', 1100);
    }
    updateStatus(); updateHint();
  }
  function reset(){
    S.round = pickRound();
    S.active = -1; S.open = false; S.lidT = 0; S.basketIn = 0;
    S.plate = []; S.soy = 0; S.eaten = false;
    S.eatFx = []; S.returnAt = 0; S.soyPourAt = 0; S.cartTarget = 0; S.cartPos = 1; S.lastShift = null;
    puffs = []; pops = [];
    LP.sfx.cartRoll();
    LP.toast('🛒 새 딤섬 트럭이 데굴데굴~ 100가지 중 오늘의 3찜통!', 1700);
    updateStatus(); updateHint(); updateYumBtn();
  }
  function restockCart(){
    S.round = pickRound();
    LP.toast('🛒 새 딤섬 트럭 도착! 100가지 중 오늘의 3찜통!', 1700);
  }

  /* ---------- tap 처리 ---------- */
  function tapAt(x, y){
    if(dist(x, y, SOY.x, SOY.y) <= 98){ dipSoy(); return true; }
    // 접시 톡 → 냠냠 한입
    if(Math.pow((x - PLATE.x) / 212, 2) + Math.pow((y - (PLATE.y + 20)) / 142, 2) <= 1){
      if(S.plate.length) yum();
      return true;
    }
    if(S.active < 0){
      for(let i = 0; i < 3; i++){
        const pos = CART_BASKETS[i];
        if(dist(x, y, pos.x, pos.y + 10) <= 58){ chooseBasket(i); return true; }
      }
      return false;
    }
    const b = S.round[S.active];
    if(!S.open){
      if(dist(x, y, FG.x, FG.y + 14) <= 140){ openBasket(); return true; }
      return false;
    }
    // 열린 찜통 안의 딤섬 톡
    let best = -1, bd = 1e9;
    for(let i = 0; i < b.count; i++){
      if(b.taken[i]) continue;
      const pp = piecePosInBasket(i);
      const d = dist(x, y, pp.x, pp.y);
      if(d <= 64 && d < bd){ bd = d; best = i; }
    }
    if(best >= 0){ takePiece(best); return true; }
    if(dist(x, y, FG.x, FG.y + 14) <= 140){
      if(remaining(b) === 0) LP.toast('이 찜통은 비었어요! 잠깐 뒤에 트럭이 다시 와요 🚚', 1500);
      LP.sfx.tick();
      return true;
    }
    return false;
  }

  function frame(ts){
    if(!active) return;
    const dt = lastTs ? Math.min(64, ts - lastTs) : 16;
    lastTs = ts;
    // 카트·찜통 움직임
    S.cartPos += (S.cartTarget - S.cartPos) * Math.min(1, dt / 170);
    if(S.cartTarget === 1 && S.cartPos > 0.995) S.cartPos = 1;
    if(S.cartTarget === 0 && Math.abs(S.cartPos) < 0.004) S.cartPos = 0;
    if(S.active >= 0 && S.basketIn < 1) S.basketIn = Math.min(1, S.basketIn + dt / 300);
    S.bitePulse = Math.max(0, S.bitePulse - dt / 240);
    if(S.eatFx.length) S.eatFx = S.eatFx.filter(e => ts - e.t0 < 330);
    // 빈 찜통 → 잠시 뒤 트럭 복귀
    if(S.active >= 0 && S.open && remaining(S.round[S.active]) === 0 && !S.returnAt) S.returnAt = ts + 650;
    if(S.returnAt && ts >= S.returnAt){
      S.returnAt = 0;
      S.active = -1; S.open = false; S.lidT = 0; S.basketIn = 0;
      S.cartTarget = 0;
      if(S.round.every(b => remaining(b) === 0)) restockCart();
      else LP.sfx.cartRoll();
      updateHint();
    }
    if(ctx){
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      drawTable(ctx);
      drawCart(ctx, ts, dt);
      drawPlate(ctx, ts);
      drawForegroundBasket(ctx, ts, dt);
      drawPuffs(ctx, dt);
      drawSoy(ctx, ts);
      drawPops(ctx, dt);
      if(S.eaten || S.plate.length) drawHeartTwinkles(ctx, ts, EAT_TWINKLES);
      const text = S.active >= 0 ? ('🥟 ' + S.round[S.active].v.n + ' · ' + remaining(S.round[S.active]) + '개') : '🛒 100가지 딤섬 트럭';
      pill(ctx, text, 8);
    }
    raf = requestAnimationFrame(frame);
  }

  function init(){
    if(inited) return; inited = true;
    canvas = LP.$('dimsum-canvas');
    if(!canvas) return;
    ctx = canvas.getContext('2d');
    fx = LP.$('dimsum-fx');
    hintEl = LP.$('dimsum-hint'); statusEl = LP.$('dimsum-status');
    yumBtn = LP.$('dimsum-yum'); soyBtn = LP.$('dimsum-soy'); resetBtn = LP.$('dimsum-reset');

    canvas.addEventListener('pointerdown', function(e){
      if(e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width * W;
      const y = (e.clientY - r.top) / r.height * H;
      tapAt(x, y);
    });
    LP.tap(soyBtn, dipSoy);
    LP.tap(yumBtn, yum);
    LP.tap(resetBtn, reset);

    S.round = pickRound();
    updateStatus(); updateHint();
    loadAll();
  }

  LP.rooms.dimsum = {
    enter(){
      active = true; lastTs = 0;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    },
    leave(){
      active = false;
      cancelAnimationFrame(raf);
    },
    state: S,
    debug: { chooseBasket, openBasket, takePiece, dipSoy, yum, reset, tapAt, remaining, pickRound,
      VARIETIES, BASES, TINTS, CART_BASKETS, CART_ART, FG, PLATE, SOY, SLOT_XY, PIECE_PLATE, PIECE_BASKET }
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
