/* =========================================================
   🎹 FAO 슈와츠 장난감 가게 — toys.js (v2.1)
   · 거대한 바닥 피아노(도~높은 도, 8 하얀 건반 + 5 검은 건반 · 톡/쓱 드래그 연주)
   · 반짝반짝 작은 별 · 메리 양 미니 송 가이드
   · v2.1 센터 무대 장난감: 위에서 테디 · 병정 · 목마 · 북을 톡 고르면
     피아노 바로 위 포근한 무대에 BIG 등장!
     - 쓰담쓰담 누르고 드래그: 말랑 스쿼시&스트레치 + 핑크 하트·반짝이
     - 갤럭시 안드로이드 햅틱(navigator.vibrate, 안전 가드)
       테디: 보들보들 미니 펄스 + 길게 안으면 두근… 두근… 하트비트
       병정: 따라단! 경례 두 번 톡톡
       목마: 살랑살랑 목마 흔들기 + 리듬 진동
       북: 통통 튀는 북 스쿼시 + 진동
   ========================================================= */
(function(){
  'use strict';
  const LP = window.LP;
  const W = 1000, H = 560;
  const LEFT = 26, RIGHT = 26, TOP = 54, BOT = 532;
  const KW = (W - LEFT - RIGHT) / 8;
  const BW = KW * 0.60, BH = (BOT - TOP) * 0.62;
  const WHITE_LABELS = ['도', '레', '미', '파', '솔', '라', '시', '도'];
  const WHITE_SUB = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'];
  const WHITE_FREQ = [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25];
  // 검은 건반: 흰 건반 경계(0~7 사이) → 오른쪽 흰 건반 인덱스 기준, 주파수
  const BLACKS = [
    { after: 0, freq: 277.18, sub: 'C#' },
    { after: 1, freq: 311.13, sub: 'D#' },
    { after: 3, freq: 369.99, sub: 'F#' },
    { after: 4, freq: 415.30, sub: 'G#' },
    { after: 5, freq: 466.16, sub: 'A#' }
  ];
  // 반짝반짝 작은 별 (도~높은 도 흰 건반 인덱스)
  const SONGS = {
    twinkle: {
      name: '반짝반짝 작은 별',
      step: 395,
      notes: [0,0,4,4,5,5,4, 3,3,2,2,1,1,0, 4,4,3,3,2,2,1, 4,4,3,3,2,2,1, 0,0,4,4,5,5,4, 3,3,2,2,1,1,0]
    },
    mary: {
      name: '메리 양',
      step: 385,
      notes: [2,1,0,1,2,2,2, 1,1,1, 2,4,4, 2,1,0,1,2,2,2,2, 1,1,2,1,0]
    }
  };

  /* ---------- 센터 무대 장난감 ---------- */
  const TOY_KEYS = ['teddy', 'soldier', 'horse', 'drum'];
  const TOY_ASSET = { teddy: 'toy-teddy', soldier: 'toy-soldier', horse: 'toy-horse', drum: 'toy-drum' };
  const TOY_FIT = {
    teddy:   { w: 268, h: 262 },
    soldier: { w: 186, h: 286 },
    horse:   { w: 330, h: 236 },
    drum:    { w: 236, h: 236 }
  };
  const TOY_MSG = {
    teddy: '🧸 테디: "쓰담쓰담~ 두근… 두근…"',
    soldier: '💂 병정: "따라단! 경례!"',
    horse: '🐴 목마: "다그닥 다그닥~"',
    drum: '🥁 북: "둥! 둥! 둥!"'
  };
  const TOY_HINT = {
    teddy: '🧸 쓰담쓰담~ 꾹 안고 있으면 두근… 두근…',
    soldier: '💂 톡! 따라단! 경례!',
    horse: '🐴 꾹 누르면 살랑살랑 목마~',
    drum: '🥁 톡! 둥! 둥! 둥!'
  };
  const SW = 600, SH = 420; // 무대 논리 좌표

  const S = { heldWhite: {}, heldBlack: {}, flash: {}, song: null, songStart: 0, songIdx: 0, toyMsgTimer: null };
  // 무대 위 장난감 상태 (스쿼시·스트레치 스프링 + 쓰담쓰담 + 허그)
  const T = {
    toy: 'teddy',
    sx: 1, sy: 1, vsx: 0, vsy: 0,
    rx: 0, ry: 0, vrx: 0, vry: 0,
    rot: 0, rock: 0.2, pop: 0, hit: 0, salute: 0, beatPulse: 0,
    pressed: false, pointerId: null, hug: false,
    pressT: 0, moved: 0,
    dragStartX: 0, dragStartY: 0, lastMoveX: 0, lastMoveY: 0,
    lastRubHaptic: 0, lastHeartAt: 0, lastBeatAt: 0, lastPulseAt: 0
  };

  let canvas, ctx, active = false, raf = 0, inited = false, lastTs = 0;
  let IMG = {}, ivoryPat = null, ebonyPat = null;
  let songBtn, songBtn2, sayEl, noteEl;
  let pointerDown = false, curWhite = -1, curBlack = -1;
  // 무대 요소
  let stageEl, toyCanvas, tctx, fxEl, stageHintEl;
  let stageCss = { w: 600, h: 420 };
  let stageRO = null;

  const easeBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

  function roundRect(c, x, y, w, h, rTop, rBot){
    c.beginPath();
    c.moveTo(x + rTop, y);
    c.lineTo(x + w - rTop, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rTop);
    c.lineTo(x + w, y + h - rBot);
    c.quadraticCurveTo(x + w, y + h, x + w - rBot, y + h);
    c.lineTo(x + rBot, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rBot);
    c.lineTo(x, y + rTop);
    c.quadraticCurveTo(x, y, x + rTop, y);
    c.closePath();
  }

  function whiteRect(i){ return { x: LEFT + i * KW, y: TOP, w: KW, h: BOT - TOP }; }
  function blackRect(bi){
    const b = BLACKS[bi];
    const bx = LEFT + (b.after + 1) * KW - BW / 2;
    return { x: bx, y: TOP, w: BW, h: BH };
  }

  function drawKeyboard(c, ts){
    // 피아노 받침 틀
    c.save();
    c.fillStyle = 'rgba(40,22,8,.35)';
    roundRect(c, LEFT - 12, TOP - 10, W - LEFT - RIGHT + 24, BOT - TOP + 26, 22, 26); c.fill();
    c.fillStyle = '#5a3a20';
    roundRect(c, LEFT - 14, TOP - 18, W - LEFT - RIGHT + 28, BOT - TOP + 28, 22, 26); c.fill();
    c.restore();

    // 흰 건반 8개
    for(let i = 0; i < 8; i++){
      const r = whiteRect(i);
      const pressed = !!S.heldWhite[i] || (S.flash['w' + i] || 0) > ts;
      const dy = pressed ? 6 : 0;
      c.save();
      c.shadowColor = 'rgba(40,22,8,.35)'; c.shadowBlur = 10; c.shadowOffsetY = 5;
      roundRect(c, r.x + 2, r.y + dy, r.w - 4, r.h - 2, 6, 20);
      c.fillStyle = '#fff8e8';
      c.fill();
      c.restore();
      c.save();
      roundRect(c, r.x + 2, r.y + dy, r.w - 4, r.h - 2, 6, 20);
      c.clip();
      if(ivoryPat){
        c.fillStyle = ivoryPat;
        c.fillRect(r.x, r.y + dy, r.w, r.h);
      }
      const g = c.createLinearGradient(0, r.y + dy, 0, r.y + dy + r.h);
      g.addColorStop(0, 'rgba(255,255,250,.55)');
      g.addColorStop(.55, 'rgba(255,247,228,.10)');
      g.addColorStop(1, 'rgba(214,178,128,.34)');
      c.fillStyle = g; c.fillRect(r.x, r.y + dy, r.w, r.h);
      if(pressed){
        const pg = c.createLinearGradient(0, r.y + dy, 0, r.y + dy + r.h);
        pg.addColorStop(0, 'rgba(255,214,120,.55)');
        pg.addColorStop(.6, 'rgba(255,196,88,.32)');
        pg.addColorStop(1, 'rgba(255,170,50,.15)');
        c.fillStyle = pg; c.fillRect(r.x, r.y + dy, r.w, r.h);
      }
      c.restore();
      c.save();
      c.strokeStyle = pressed ? 'rgba(180,118,31,.9)' : 'rgba(96,66,40,.78)';
      c.lineWidth = 3.2; c.lineJoin = 'round';
      roundRect(c, r.x + 2, r.y + dy, r.w - 4, r.h - 2, 6, 20);
      c.stroke();
      // 글자
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = pressed ? '#8a4e10' : '#7a5836';
      c.font = '700 36px Jua, "Apple SD Gothic Neo", sans-serif';
      c.fillText(WHITE_LABELS[i], r.x + r.w / 2, r.y + r.h - 78 + dy);
      c.font = '700 19px Pretendard, sans-serif';
      c.fillStyle = pressed ? 'rgba(138,78,16,.8)' : 'rgba(122,88,54,.62)';
      c.fillText(WHITE_SUB[i], r.x + r.w / 2, r.y + r.h - 42 + dy);
      c.restore();
    }

    // 검은 건반 5개
    for(let bi = 0; bi < BLACKS.length; bi++){
      const r = blackRect(bi);
      const key = 'b' + bi;
      const pressed = !!S.heldBlack[bi] || (S.flash[key] || 0) > ts;
      const dy = pressed ? 5 : 0;
      c.save();
      c.shadowColor = 'rgba(20,10,4,.55)'; c.shadowBlur = 9; c.shadowOffsetY = 5;
      roundRect(c, r.x, r.y + dy, r.w, r.h - 4, 6, 16);
      c.fillStyle = '#2a1d14'; c.fill();
      c.restore();
      c.save();
      roundRect(c, r.x, r.y + dy, r.w, r.h - 4, 6, 16);
      c.clip();
      if(ebonyPat){ c.fillStyle = ebonyPat; c.fillRect(r.x, r.y + dy, r.w, r.h); }
      const g = c.createLinearGradient(r.x, 0, r.x + r.w, 0);
      g.addColorStop(0, 'rgba(255,255,255,.10)');
      g.addColorStop(.35, 'rgba(255,240,215,.26)');
      g.addColorStop(.7, 'rgba(60,40,20,.10)');
      g.addColorStop(1, 'rgba(0,0,0,.24)');
      c.fillStyle = g; c.fillRect(r.x, r.y + dy, r.w, r.h);
      if(pressed){
        c.fillStyle = 'rgba(255,190,90,.42)';
        c.fillRect(r.x, r.y + dy, r.w, r.h);
      }
      c.restore();
      c.save();
      c.strokeStyle = pressed ? 'rgba(255,206,120,.9)' : 'rgba(12,8,5,.85)';
      c.lineWidth = 3;
      roundRect(c, r.x + 1, r.y + dy, r.w - 2, r.h - 6, 6, 16);
      c.stroke();
      c.restore();
    }
  }

  /* =========================================================
     센터 무대 장난감 — 캔버스 그리기
     ========================================================= */
  function fitToyCanvas(){
    if(!toyCanvas || !stageEl) return;
    const r = stageEl.getBoundingClientRect();
    if(r.width < 2 || r.height < 2) return;
    stageCss.w = r.width; stageCss.h = r.height;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr));
    if(toyCanvas.width !== w || toyCanvas.height !== h){ toyCanvas.width = w; toyCanvas.height = h; }
  }
  function logicalToCss(lx, ly){ // lx: 무대 세로 중심 기준 좌우 오프셋, ly: 위→아래 논리 좌표
    const s = Math.max(0.2, stageCss.h / SH);
    return { x: stageCss.w / 2 + lx * s, y: ly * s };
  }
  function stageCssCenter(){
    return logicalToCss(0, SH * 0.44);
  }
  function emitHearts(x, y, n){
    if(!fxEl) return;
    LP.sparks(fxEl, x, y, n || 3, ['💗', '💕', '✨', '💖', '🌸']);
  }
  function emitHeartsCenter(n){
    const c = stageCssCenter();
    emitHearts(c.x, c.y, n || 4);
  }

  function springStep(dt){
    if(dt > 0.05) dt = 0.05;
    const toy = T.toy || 'teddy';
    let tx = T.pressed ? 1.16 : 1;
    let ty = T.pressed ? 0.79 : 1;
    if(T.pressed && toy === 'drum'){ tx = 1.22; ty = 0.74; }
    if(T.pressed && toy === 'soldier'){ tx = 1.07; ty = 0.9; }
    const k = T.pressed ? 175 : 150;
    const c = T.pressed ? 15 : 9.5;
    T.vsx += (-k * (T.sx - tx) - c * T.vsx) * dt;
    T.sx += T.vsx * dt;
    T.vsy += (-k * (T.sy - ty) - c * T.vsy) * dt;
    T.sy += T.vsy * dt;
    // 드래그 오프셋은 손을 떼면 스프링처럼 스르륵 제자리로
    if(!T.pressed){
      T.vrx += (-130 * T.rx - 15 * T.vrx) * dt; T.rx += T.vrx * dt;
      T.vry += (-130 * T.ry - 15 * T.vry) * dt; T.ry += T.vry * dt;
    }
    // 목마 살랑살랑: 누르면 크게, 쉴 때도 아주 살짝 잔잔히
    const rockTarget = toy === 'horse' ? (T.pressed ? 1 : 0.22) : 0;
    T.rock += (rockTarget - T.rock) * Math.min(1, dt * 5.5);
    T.pop = Math.max(0, T.pop - dt / 0.44);
    T.hit = Math.max(0, T.hit - dt * 2.8);
    T.salute = Math.max(0, T.salute - dt * 2.4);
    T.beatPulse = Math.max(0, T.beatPulse - dt * 1.9);
  }

  function drawToyStage(ts){
    if(!tctx || !toyCanvas) return;
    const cw = toyCanvas.width, ch = toyCanvas.height;
    tctx.setTransform(1, 0, 0, 1, 0, 0);
    tctx.clearRect(0, 0, cw, ch);
    if(cw < 2 || ch < 2) return;
    // 세로에 꽉 차게! (무대 가로 폭에 맞춰 중심 x를 계산 → 어떤 화면에서도 장난감이 BIG)
    const s = ch / SH;
    const lw = cw / s;
    const CX = lw / 2;
    tctx.setTransform(s, 0, 0, s, 0, 0);

    // 포근한 무대 조명 + 둥근 러그
    tctx.save();
    const rg = tctx.createRadialGradient(CX, 240, 16, CX, 240, Math.min(290, lw * 0.72));
    rg.addColorStop(0, 'rgba(255,250,230,.95)');
    rg.addColorStop(.55, 'rgba(255,240,206,.42)');
    rg.addColorStop(1, 'rgba(255,240,206,0)');
    tctx.fillStyle = rg; tctx.fillRect(0, 0, lw, SH);
    const rugRx = Math.max(80, Math.min(212, lw / 2 - 18));
    tctx.fillStyle = 'rgba(247,220,182,.62)';
    tctx.beginPath(); tctx.ellipse(CX, 358, rugRx, 40, 0, 0, Math.PI * 2); tctx.fill();
    tctx.strokeStyle = 'rgba(217,154,58,.5)'; tctx.lineWidth = 3; tctx.setLineDash([4, 10]);
    tctx.beginPath(); tctx.ellipse(CX, 358, rugRx - 22, 31, 0, 0, Math.PI * 2); tctx.stroke();
    tctx.setLineDash([]);
    tctx.restore();

    const toy = T.toy;
    if(!toy) return;
    const im = IMG[TOY_ASSET[toy]];
    if(!im) return;

    const popP = T.pop > 0 ? (1 - T.pop) : 1;
    const popS = T.pop > 0 ? (0.55 + 0.45 * easeBack(LP.clamp(popP, 0, 1))) : 1;
    let sx = T.sx * popS, sy = T.sy * popS;
    let rot = 0;
    if(toy === 'horse') rot += Math.sin(ts / 430) * 0.17 * T.rock;
    if(toy === 'soldier' && T.salute > 0){
      const q = 1 - T.salute;
      rot += -Math.sin(q * Math.PI) * 0.13;
      sy *= 1 + 0.13 * Math.sin(q * Math.PI);
      sx *= 1 - 0.05 * Math.sin(q * Math.PI);
    }
    if(toy === 'teddy' && T.beatPulse > 0){
      const b = Math.sin((1 - T.beatPulse) * Math.PI * 2) * 0.035 * T.beatPulse;
      sx *= 1 + b; sy *= 1 - b;
    }
    rot += (T.rx / 30) * 0.05;

    // 바닥 그림자
    const squash = LP.clamp(sy / Math.max(.6, popS), .55, 1.25);
    tctx.save();
    tctx.globalAlpha = .3; tctx.fillStyle = '#5a3414';
    tctx.beginPath(); tctx.ellipse(CX + T.rx, 362, 122 * (1.16 - (1 - squash) * 0.75) * popS, 19 * popS, 0, 0, Math.PI * 2); tctx.fill();
    tctx.restore();

    // 장난감 본체 (아래 중심 고정 → 눌리면 아래로 차분히 찌그러지고 손을 떼면 말랑 되튐)
    const fit = TOY_FIT[toy] || TOY_FIT.teddy;
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    const fw = Math.min(fit.w, lw - 20);
    const sc = Math.min(fw / iw, fit.h / ih);
    const dw = iw * sc, dh = ih * sc;
    tctx.save();
    tctx.translate(CX + T.rx, 356 + T.ry);
    tctx.rotate(rot);
    tctx.scale(sx, sy);
    tctx.drawImage(im, -dw / 2, -dh, dw, dh);
    tctx.restore();

    // 북 — 둥! 하고 퍼지는 둥근 물결
    if(toy === 'drum' && T.hit > 0.02){
      tctx.save();
      tctx.strokeStyle = 'rgba(224,120,60,' + (T.hit * 0.55).toFixed(3) + ')';
      tctx.lineWidth = 6;
      [0, .3, .6].forEach(d => {
        const q = LP.clamp(1 - T.hit + d, 0, 1);
        const rr = 46 + q * 148;
        tctx.globalAlpha = Math.max(0, (1 - q) * T.hit * 1.2);
        tctx.beginPath(); tctx.ellipse(CX + T.rx, 330 + T.ry, rr, rr * 0.42, 0, 0, Math.PI * 2); tctx.stroke();
      });
      tctx.restore();
    }
    // 테디 — 두근… 두근… 하트비트 물결 + 말
    if(toy === 'teddy' && (T.hug || T.beatPulse > 0.02)){
      tctx.save();
      if(T.beatPulse > 0.02){
        const q = 1 - T.beatPulse;
        tctx.strokeStyle = 'rgba(240,120,160,' + (T.beatPulse * 0.55).toFixed(3) + ')';
        tctx.lineWidth = 6;
        tctx.beginPath(); tctx.ellipse(CX + T.rx, 262 + T.ry, 60 + q * 130, 60 + q * 130, 0, 0, Math.PI * 2); tctx.stroke();
      }
      if(T.hug){
        tctx.font = '700 30px Jua, "Apple SD Gothic Neo", sans-serif';
        tctx.textAlign = 'center'; tctx.textBaseline = 'middle';
        tctx.lineWidth = 7; tctx.strokeStyle = 'rgba(255,250,244,.92)';
        tctx.fillStyle = 'rgba(216,84,128,.95)';
        tctx.strokeText('두근… 두근…', CX, 52);
        tctx.fillText('두근… 두근…', CX, 52);
      }
      tctx.restore();
    }
    // 병정 — 따라단! 살짝 반짝
    if(toy === 'soldier' && T.salute > 0.02){
      tctx.save();
      tctx.globalAlpha = Math.min(1, T.salute * 1.4);
      tctx.font = '700 28px Jua, "Apple SD Gothic Neo", sans-serif';
      tctx.textAlign = 'center'; tctx.textBaseline = 'middle';
      tctx.lineWidth = 7; tctx.strokeStyle = 'rgba(255,250,244,.92)';
      tctx.fillStyle = 'rgba(60,90,160,.95)';
      tctx.strokeText('따라단! 🫡', CX, 52);
      tctx.fillText('따라단! 🫡', CX, 52);
      tctx.restore();
    }
  }

  /* ---------- 무대 위 손맛 (쓰담쓰담 + 햅틱) ---------- */
  function playToySound(t){
    if(t === 'teddy') LP.sfx.toySqueak();
    else if(t === 'soldier') LP.sfx.toyTrumpet();
    else if(t === 'horse') LP.sfx.toyClop();
    else if(t === 'drum') LP.sfx.toyDrum();
  }
  function showSay(t){
    if(!sayEl) return;
    sayEl.textContent = TOY_MSG[t] || '';
    sayEl.classList.remove('show'); void sayEl.offsetWidth; sayEl.classList.add('show');
    clearTimeout(S.toyMsgTimer);
    S.toyMsgTimer = setTimeout(() => sayEl.classList.remove('show'), 1700);
  }
  function selectToy(t, opts){
    if(TOY_KEYS.indexOf(t) < 0) return;
    T.toy = t;
    T.pop = 1; T.sx = 1; T.sy = 1; T.vsx = 0; T.vsy = 0;
    T.rx = 0; T.ry = 0; T.vrx = 0; T.vry = 0;
    T.hit = 0; T.salute = 0; T.hug = false; T.beatPulse = 0;
    T.pressed = false; T.pointerId = null; T.moved = 0;
    T.rock = t === 'horse' ? 0.75 : 0;
    document.querySelectorAll('#toy-shelf .toy-btn').forEach(b => b.classList.toggle('on', b.dataset.toy === t));
    if(stageHintEl) stageHintEl.textContent = TOY_HINT[t] || '';
    showSay(t);
    if(opts && opts.fx){ emitHeartsCenter(5); LP.haptic(8); }
  }
  function stagePos(e){
    const r = stageEl.getBoundingClientRect();
    return { cx: e.clientX - r.left, cy: e.clientY - r.top };
  }
  function onStageDown(e){
    if(e.pointerType === 'mouse' && e.button !== 0) return;
    if(!stageEl) return;
    e.preventDefault();
    if(!T.toy) return;
    try{ toyCanvas.setPointerCapture(e.pointerId); }catch(err){}
    const p = stagePos(e);
    T.pressed = true; T.pointerId = e.pointerId;
    T.dragStartX = p.cx; T.dragStartY = p.cy;
    T.lastMoveX = p.cx; T.lastMoveY = p.cy;
    T.rx = 0; T.ry = 0; T.vrx = 0; T.vry = 0;
    T.pressT = performance.now(); T.moved = 0; T.hug = false;
    T.lastRubHaptic = 0; T.lastHeartAt = 0; T.lastBeatAt = 0; T.lastPulseAt = T.pressT;
    const toy = T.toy;
    if(toy === 'teddy'){
      LP.haptic(12);
      LP.sfx.toySqueak();
    } else if(toy === 'soldier'){
      LP.haptic([16, 45, 16]); // 따라단! 경례 두 번 톡톡
      T.salute = 1;
      LP.sfx.toyTrumpet();
    } else if(toy === 'horse'){
      LP.haptic(14);
      T.rock = 1;
      LP.sfx.toyClop();
    } else if(toy === 'drum'){
      LP.haptic(30);
      T.hit = 1; T.vsy -= 2.4; T.vsx += 1.5; // 통통 튀는 북 스쿼시
      LP.sfx.toyDrum();
    }
    showSay(toy);
    emitHearts(p.cx, p.cy, 3);
  }
  function onStageMove(e){
    if(!T.pressed || e.pointerId !== T.pointerId) return;
    e.preventDefault();
    const p = stagePos(e);
    const now = performance.now();
    T.rx = LP.clamp(p.cx - T.dragStartX, -32, 32);
    T.ry = LP.clamp(p.cy - T.dragStartY, -22, 22);
    const d = Math.hypot(p.cx - T.lastMoveX, p.cy - T.lastMoveY);
    if(d > 1.5){ T.moved += d; T.lastMoveX = p.cx; T.lastMoveY = p.cy; }
    const toy = T.toy;
    if(T.moved > 8){
      if(toy === 'teddy' && now - T.lastRubHaptic > 150){
        T.lastRubHaptic = now;
        LP.haptic(10); // 보들보들 미니 펄스
      } else if(toy === 'soldier' && T.moved > 96 && now - T.lastPulseAt > 520){
        T.lastPulseAt = now;
        LP.haptic([16, 45, 16]);
        T.salute = 1;
        LP.sfx.toyTrumpet();
      } else if(toy === 'drum' && now - T.lastPulseAt > 200){
        T.lastPulseAt = now;
        LP.haptic(18);
        T.hit = Math.max(T.hit, .75); T.vsy -= 1.9; T.vsx += 1.2;
        LP.sfx.toyDrum();
      }
      // 목마의 리듬 진동은 frame의 타이머가 계속 살살 흔들며 담당
    }
    if(now - T.lastHeartAt > 210){
      T.lastHeartAt = now;
      emitHearts(p.cx - 10 + Math.random() * 20, p.cy - 10 + Math.random() * 20, 1);
    }
  }
  function onStageUp(e){
    if(!T.pressed) return;
    if(e && e.pointerId !== undefined && T.pointerId !== null && e.pointerId !== T.pointerId) return;
    T.pressed = false; T.pointerId = null; T.hug = false;
    emitHeartsCenter(3);
  }

  /* ---------- 무대 위에서 꾹 누르고 있을 때의 리듬 (햅틱·하트비트) ---------- */
  function pressedTimers(){
    if(!T.pressed) return;
    const now = performance.now();
    const held = now - T.pressT;
    const toy = T.toy;
    if(toy === 'teddy'){
      // 길게 안고 있으면 두근… 두근… 하트비트
      if(held >= 600){
        if(!T.hug){ T.hug = true; T.lastBeatAt = 0; }
        if(now - T.lastBeatAt > 1300){
          T.lastBeatAt = now;
          LP.haptic([30, 90, 30, 360, 30, 90, 30]); // 두근… 두근…
          T.beatPulse = 1;
          emitHeartsCenter(4);
        }
      }
    } else if(toy === 'horse'){
      // 살랑살랑 목마 — 잔잔한 리듬 진동
      if(now - T.lastPulseAt > 420){
        T.lastPulseAt = now;
        LP.haptic(12);
        T.rock = 1;
        if(Math.random() < 0.6) emitHeartsCenter(1);
      }
    } else if(toy === 'drum'){
      // 통통 튀는 북 — 누르고 있으면 둥! 둥! 둥!
      if(held > 220 && now - T.lastPulseAt > 480){
        T.lastPulseAt = now;
        LP.haptic(26);
        T.hit = 1; T.vsy -= 2.1; T.vsx += 1.4;
        LP.sfx.toyDrum();
        emitHeartsCenter(2);
      }
    } else if(toy === 'soldier'){
      // 따라단! 경례 두 번 톡톡
      if(held > 280 && now - T.lastPulseAt > 580){
        T.lastPulseAt = now;
        LP.haptic([16, 45, 16]);
        T.salute = 1;
        LP.sfx.toyTrumpet();
        emitHeartsCenter(2);
      }
    }
  }

  function frame(ts){
    if(!active) return;
    const dtMs = lastTs ? Math.min(64, ts - lastTs) : 16;
    lastTs = ts;
    // 송 가이드 진행
    if(S.song){
      const song = SONGS[S.song];
      const elapsed = ts - S.songStart;
      while(S.songIdx < song.notes.length && elapsed >= S.songIdx * song.step){
        const wi = song.notes[S.songIdx];
        playWhite(wi, 0.2);
        S.flash['w' + wi] = ts + song.step * 0.9;
        S.songIdx++;
      }
      if(S.songIdx >= song.notes.length && elapsed >= song.notes.length * song.step + 200){
        stopSong(true);
      }
    }
    springStep(dtMs / 1000);
    pressedTimers();
    if(ctx){
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      drawKeyboard(ctx, ts);
    }
    drawToyStage(ts);
    raf = requestAnimationFrame(frame);
  }

  /* ---------- 연주 ---------- */
  function playWhite(i, vol){
    LP.sfx.piano(WHITE_FREQ[i], vol || 0.24);
    if(noteEl) noteEl.textContent = '🎵 ' + WHITE_LABELS[i] + ' (' + WHITE_SUB[i] + ')';
  }
  function playBlack(bi){
    LP.sfx.piano(BLACKS[bi].freq, 0.22);
    if(noteEl) noteEl.textContent = '🎵 ' + BLACKS[bi].sub + ' (검은 건반)';
  }
  function stopSong(auto){
    S.song = null;
    if(songBtn){ songBtn.classList.remove('on'); songBtn.setAttribute('aria-pressed', 'false'); songBtn.textContent = '✨ 반짝반짝 작은 별'; }
    if(songBtn2){ songBtn2.classList.remove('on'); songBtn2.setAttribute('aria-pressed', 'false'); songBtn2.textContent = '🐑 메리 양'; }
    if(auto && noteEl) noteEl.textContent = '🎼 짝짝짝! 잘했어요 ✨';
  }
  function startSong(key){
    if(S.song === key){ stopSong(false); LP.sfx.tick(); return; }
    stopSong(false);
    S.song = key; S.songStart = performance.now(); S.songIdx = 0;
    const b = key === 'twinkle' ? songBtn : songBtn2;
    if(b){ b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); b.textContent = '⏹️ 연주 멈추기'; }
    if(noteEl) noteEl.textContent = '🎼 ' + SONGS[key].name + ' 연주 중…';
    LP.host.cheer('toys');
  }

  function canvasPos(e){
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * W;
    const y = (e.clientY - r.top) / r.height * H;
    return { x: x, y: y };
  }
  function hitTest(p){
    for(let bi = 0; bi < BLACKS.length; bi++){
      const r = blackRect(bi);
      if(p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) return { type: 'b', i: bi };
    }
    if(p.y >= TOP && p.y <= BOT && p.x >= LEFT && p.x <= W - RIGHT){
      const i = Math.max(0, Math.min(7, Math.floor((p.x - LEFT) / KW)));
      return { type: 'w', i: i };
    }
    return null;
  }
  function releaseKeys(){
    Object.keys(S.heldWhite).forEach(k => { delete S.heldWhite[k]; });
    Object.keys(S.heldBlack).forEach(k => { delete S.heldBlack[k]; });
    curWhite = -1; curBlack = -1;
  }
  function pressAt(p){
    const h = hitTest(p);
    if(!h){ releaseKeys(); return; }
    if(h.type === 'b'){
      if(curBlack === h.i) return;
      delete S.heldWhite[curWhite];
      curWhite = -1; curBlack = h.i;
      S.heldBlack[h.i] = true;
      if(S.song) stopSong(false);
      playBlack(h.i);
    } else {
      if(curWhite === h.i) return;
      if(curWhite >= 0) delete S.heldWhite[curWhite];
      if(curBlack >= 0){ delete S.heldBlack[curBlack]; curBlack = -1; }
      curWhite = h.i;
      S.heldWhite[h.i] = true;
      if(S.song) stopSong(false);
      playWhite(h.i);
    }
  }

  function init(){
    if(inited) return; inited = true;
    canvas = LP.$('piano-canvas');
    if(!canvas) return;
    ctx = canvas.getContext('2d');
    songBtn = LP.$('toys-song'); songBtn2 = LP.$('toys-song2');
    sayEl = LP.$('toy-say'); noteEl = LP.$('piano-note');

    // 센터 무대
    stageEl = LP.$('toy-stage');
    toyCanvas = LP.$('toy-canvas');
    fxEl = LP.$('toy-stage-fx');
    stageHintEl = LP.$('toy-stage-hint');
    if(toyCanvas) tctx = toyCanvas.getContext('2d');
    if(stageEl && toyCanvas){
      stageEl.addEventListener('pointerdown', onStageDown);
      stageEl.addEventListener('pointermove', onStageMove);
      stageEl.addEventListener('pointerup', onStageUp);
      stageEl.addEventListener('pointercancel', onStageUp);
      stageEl.addEventListener('lostpointercapture', onStageUp);
      if(typeof ResizeObserver === 'function'){
        stageRO = new ResizeObserver(() => fitToyCanvas());
        stageRO.observe(stageEl);
      }
      window.addEventListener('resize', fitToyCanvas);
    }
    fitToyCanvas();

    canvas.addEventListener('pointerdown', function(e){
      e.preventDefault();
      pointerDown = true;
      try{ canvas.setPointerCapture(e.pointerId); }catch(err){}
      pressAt(canvasPos(e));
    });
    canvas.addEventListener('pointermove', function(e){
      if(!pointerDown) return;
      e.preventDefault();
      pressAt(canvasPos(e));
    });
    const up = function(){
      if(!pointerDown) return;
      pointerDown = false;
      releaseKeys();
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('lostpointercapture', function(){ pointerDown = false; releaseKeys(); });

    LP.tap(songBtn, () => startSong('twinkle'));
    LP.tap(songBtn2, () => startSong('mary'));

    document.querySelectorAll('#toy-shelf .toy-btn').forEach(b => LP.tap(b, () => {
      const t = b.dataset.toy;
      b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop');
      playToySound(t);
      selectToy(t, { fx: true });
    }));

    Promise.all(Object.values(TOY_ASSET).map(k => LP.loadImg(LP.ASSETS[k]).then(im => { IMG[k] = im; }).catch(() => {})));
    Promise.all([LP.loadImg(LP.ASSETS['piano-ivory']), LP.loadImg(LP.ASSETS['piano-ebony'])]).then(([iv, eb]) => {
      try{
        ivoryPat = ctx.createPattern(iv, 'repeat');
        ebonyPat = ctx.createPattern(eb, 'repeat');
      }catch(e){}
    }).catch(() => {});
  }

  LP.rooms.toys = {
    enter(){
      active = true; lastTs = 0;
      fitToyCanvas();
      requestAnimationFrame(() => fitToyCanvas());
      selectToy(T.toy || 'teddy');
      document.querySelectorAll('#toy-shelf .toy-btn').forEach(b => b.classList.toggle('on', b.dataset.toy === T.toy));
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    },
    leave(){
      active = false; pointerDown = false; releaseKeys(); stopSong(false);
      T.pressed = false; T.pointerId = null; T.hug = false;
      cancelAnimationFrame(raf);
    },
    state: S,
    stage: T,
    debug: { playWhite, playBlack, startSong, stopSong, hitTest, WHITE_FREQ, BLACKS, SONGS, selectToy, TOY_KEYS, TOY_FIT, T }
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
