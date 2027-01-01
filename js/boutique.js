/* =========================================================
   💎 티파니 & 루이비통 부티크 — boutique.js (MAIN)
   8가지 랜덤 보석/소품(기본 수채화 실루엣 × 티파니 블루·골드·펄·로즈 tints)
   → 티파니 블루 기프트 박스 포장: 티슈 접기 → 뚜껑 닫기 → 하얀 리본 묶기 🎀
   ========================================================= */
(function(){
  'use strict';
  const LP = window.LP;
  const W = 900, H = 700;

  const BASES = [
    { id: 'ring',      name: '다이아몬드 링', img: 'jewel-ring',     fit: 0.74 },
    { id: 'necklace',  name: '진주 목걸이',   img: 'jewel-necklace', fit: 0.90 },
    { id: 'bracelet',  name: '하트 참 팔찌',  img: 'jewel-bracelet', fit: 0.90 },
    { id: 'earrings',  name: '진주 이어링',   img: 'jewel-earrings', fit: 0.80 },
    { id: 'pendant',   name: '골드 키 펜던트', img: 'jewel-pendant',  fit: 0.86 },
    { id: 'bangle',    name: '스타 참 뱅글',  img: 'jewel-bangle',   fit: 0.80 },
    { id: 'trunk',     name: '트래블 트렁크', img: 'lv-trunk',       fit: 0.84, lv: true },
    { id: 'bag',       name: '레더 토핸들 백', img: 'lv-bag',         fit: 0.78, lv: true }
  ];
  const TINTS = [
    { id: 'classic', short: '클래식',  filter: '' },
    { id: 'tiffany', short: '티파니 블루', filter: 'hue-rotate(128deg) saturate(1.5) brightness(1.06)' },
    { id: 'rose',    short: '로즈골드', filter: 'hue-rotate(-26deg) saturate(1.3) brightness(1.04)' },
    { id: 'pearl',   short: '펄 화이트', filter: 'saturate(.3) brightness(1.18)' },
    { id: 'gold',    short: '샴페인 골드', filter: 'saturate(1.25) sepia(.22) brightness(1.03)' }
  ];
  const WRAP_HINTS = [
    '① 화이트 티슈를 사르르 접어요',
    '② 블루 뚜껑을 사뿐히 닫아요',
    '🎀 이제 하얀 리본을 묶어요!',
    '🎀 완성! 티파니 블루 기프트 박스 ✨'
  ];

  const S = {
    mode: 'pick', pieces: [], sel: -1,
    wrapStep: 0, lidT: 1, bowT: 1, celebrated: false,
    imgLoaded: false
  };
  let canvas, ctx, fx, active = false, raf = 0, lastTs = 0, inited = false;
  let IMG = {};
  let piecesBox, hintEl, wrapBtn, resetBtn, wrapPanel, pickPanel, hintWrap, keepsake, keepsakeName;
  let tabBtns, stepBtns, wrapBackBtn;
  let keepsakeTimer = null, keepsakeOutTimer = null;
  const KEEPSAKE_MS = 1800; // 완성 팝업은 1.8초 뒤 스르륵 사라져요 (톡 누르면 바로 사라짐)

  function hideKeepsake(){
    if(keepsakeTimer){ clearTimeout(keepsakeTimer); keepsakeTimer = null; }
    if(!keepsake || keepsake.hidden) return;
    keepsake.classList.add('out');
    clearTimeout(keepsakeOutTimer);
    keepsakeOutTimer = setTimeout(() => {
      if(keepsake) keepsake.hidden = true;
      if(keepsake) keepsake.classList.remove('out');
    }, 220);
  }
  function showKeepsake(name){
    if(!keepsake) return;
    clearTimeout(keepsakeOutTimer);
    if(keepsakeName) keepsakeName.textContent = name || '';
    keepsake.classList.remove('out');
    keepsake.hidden = false;
    if(keepsakeTimer) clearTimeout(keepsakeTimer);
    keepsakeTimer = setTimeout(hideKeepsake, KEEPSAKE_MS);
  }

  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

  function loadAll(){
    const keys = BASES.map(b => b.img).concat(['box-open', 'box-lid', 'box-bow']);
    return Promise.all(keys.map(k => LP.loadImg(LP.ASSETS[k]).then(im => { IMG[k] = im; }).catch(() => {}))).then(() => {
      S.imgLoaded = true;
    });
  }

  /* ---------- tints ---------- */
  function drawTinted(c, key, tintId, cx, cy, maxW, maxH, rot){
    const im = IMG[key];
    if(!im) return false;
    const tint = TINTS.find(t => t.id === tintId) || TINTS[0];
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    const s = Math.min(maxW / iw, maxH / ih);
    const w = iw * s, h = ih * s;
    c.save();
    if(tint.filter) c.filter = tint.filter;
    c.translate(cx, cy);
    if(rot) c.rotate(rot);
    c.drawImage(im, -w / 2, -h / 2, w, h);
    c.restore();
    return true;
  }
  function makeThumb(piece){
    const cv = document.createElement('canvas');
    cv.width = 144; cv.height = 144;
    const c = cv.getContext('2d');
    drawTinted(c, piece.base.img, piece.tint.id, 72, 72, 128, 116, 0);
    return cv.toDataURL('image/png');
  }

  function shuffle(arr){
    const a = arr.slice();
    for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function makePieces(){
    const bases = shuffle(BASES);
    S.pieces = bases.map(b => {
      let tint = TINTS[0];
      if(!b.lv){
        // 루이비통 소품은 클래식 가죽 그대로, 보석은 티파니 블루/골드/펄/로즈 tints 로 물들여요
        tint = LP.pick(TINTS.slice(1));
      }
      return { base: b, tint: tint, label: b.name, full: (b.lv ? b.name : tint.short + ' ' + b.name) };
    });
    S.sel = -1;
    renderPieces();
  }
  function renderPieces(){
    if(!piecesBox) return;
    piecesBox.innerHTML = '';
    S.pieces.forEach((p, i) => {
      const b = document.createElement('button');
      b.className = 'chip piece' + (i === S.sel ? ' on' : '');
      b.type = 'button';
      b.dataset.piece = String(i);
      b.innerHTML = '<img class="pc-img" src="' + makeThumb(p) + '" alt=""><span class="pc-name">' + p.label + '</span>';
      LP.tap(b, () => selectPiece(i));
      piecesBox.appendChild(b);
    });
  }

  function selectPiece(i){
    if(S.mode !== 'pick') return;
    hideKeepsake();
    S.sel = i;
    const p = S.pieces[i];
    if(!p) return;
    document.querySelectorAll('#boutique-pieces .piece').forEach((el, k) => el.classList.toggle('on', k === i));
    if(wrapBtn) wrapBtn.disabled = false;
    if(hintEl) hintEl.textContent = '✨ ' + p.full + ' — 마음에 들어요?';
    LP.sfx.popSoft();
    LP.sfx.sparkle();
    LP.sparks(fx, 50, 44, 8, ['✨','💎','🩵','⭐']);
    if(i % 2 === 0) LP.host.say('boutique', '와, ' + p.full + ' 정말 예뻐! ✨', { ms: 2200 });
  }

  /* ---------- mode / panels ---------- */
  function setMode(mode){
    if(mode === 'wrap' && S.sel < 0){
      LP.toast('먼저 마음에 드는 보석을 골라 주세요 ✨');
      return;
    }
    S.mode = mode;
    hideKeepsake();
    if(mode === 'wrap'){
      S.wrapStep = 0; S.lidT = 1; S.bowT = 1; S.celebrated = false;
    }
    tabBtns.forEach(t => t.classList.toggle('on', t.dataset.btab === mode));
    if(pickPanel) pickPanel.hidden = mode !== 'pick';
    if(wrapPanel) wrapPanel.hidden = mode !== 'wrap';
    if(mode === 'wrap'){ updateWrapUI(); LP.sfx.swoosh(); }
    else { LP.sfx.tick(); }
  }
  function updateWrapUI(){
    const st = S.wrapStep;
    if(hintWrap) hintWrap.textContent = WRAP_HINTS[st];
    stepBtns.forEach(b => {
      const k = b.dataset.wstep;
      const done = (k === 'tissue' && st > 0) || (k === 'lid' && st > 1) || (k === 'ribbon' && st > 2);
      const cur = (k === 'tissue' && st === 0) || (k === 'lid' && st === 1) || (k === 'ribbon' && st === 2);
      b.classList.toggle('done', done);
      b.classList.toggle('cur', cur);
      b.classList.toggle('ribbon', k === 'ribbon');
      b.disabled = !cur;
    });
    if(wrapBackBtn) wrapBackBtn.disabled = false;
  }
  function doWrapStep(kind){
    if(S.wrapStep !== ({ tissue: 0, lid: 1, ribbon: 2 })[kind]) return;
    if(kind === 'tissue'){
      S.wrapStep = 1;
      LP.sfx.paperFold();
      LP.toast('🤍 티슈를 사르르 접었어요!', 1500);
    } else if(kind === 'lid'){
      S.wrapStep = 2; S.lidT = 0;
      setTimeout(() => LP.sfx.knock(), 260);
      LP.toast('🟦 뚜껑을 사뿐히 닫았어요!', 1500);
    } else if(kind === 'ribbon'){
      S.wrapStep = 3; S.bowT = 0;
      LP.sfx.ribbon();
      const p = S.pieces[S.sel];
      LP.sparks(fx, 50, 48, 14, ['🎀','✨','🩵','🤍','⭐']);
      setTimeout(() => { if(S.wrapStep === 3){ LP.sfx.ding(); showKeepsake(p && p.full); LP.host.cheer('boutique'); } }, 420);
      LP.toast('🎀 하얀 리본까지 완벽한 티파니 블루 박스!', 2200);
    }
    updateWrapUI();
  }
  function resetShowcase(){
    hideKeepsake();
    S.mode = 'pick'; S.wrapStep = 0;
    makePieces();
    if(wrapBtn) wrapBtn.disabled = true;
    if(hintEl) hintEl.textContent = '✨ 오늘의 쇼케이스 8가지! 마음에 드는 보석을 골라요';
    tabBtns.forEach(t => t.classList.toggle('on', t.dataset.btab === 'pick'));
    if(pickPanel) pickPanel.hidden = false;
    if(wrapPanel) wrapPanel.hidden = true;
    LP.sfx.popSoft();
  }

  /* ---------- canvas drawing ---------- */
  function drawBase(c){
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#fdf7ea'); g.addColorStop(.55, '#f6e8d0'); g.addColorStop(1, '#e8d2b1');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // 은은한 수채화 종이 결
    c.save();
    for(let i = 0; i < 14; i++){
      const x = (i * 197 + 60) % W, y = (i * 131 + 40) % H, r = 90 + (i % 4) * 40;
      const rg = c.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, i % 2 ? 'rgba(255,255,255,.35)' : 'rgba(225,196,150,.20)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = rg; c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    c.restore();
    // 바닥 에스프레소 원목
    const fg = c.createLinearGradient(0, 560, 0, H);
    fg.addColorStop(0, '#b98a5e'); fg.addColorStop(1, '#8a5f3c');
    c.fillStyle = fg; c.fillRect(0, 590, W, H - 590);
    c.fillStyle = 'rgba(255,240,215,.35)'; c.fillRect(0, 590, W, 3);
    // 쇼케이스 원형 받침대
    c.save();
    c.fillStyle = 'rgba(90,55,30,.28)';
    c.beginPath(); c.ellipse(450, 600, 250, 46, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fbf3e3';
    c.beginPath(); c.ellipse(450, 578, 236, 44, 0, 0, Math.PI * 2); c.fill();
    const tg = c.createLinearGradient(0, 520, 0, 590);
    tg.addColorStop(0, '#fffaf0'); tg.addColorStop(1, '#e6cfae');
    c.fillStyle = tg;
    c.beginPath(); c.moveTo(214, 578); c.lineTo(230, 555); c.ellipse(450, 552, 220, 40, 0, Math.PI, 0, true);
    c.lineTo(686, 578); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(150,110,70,.35)'; c.lineWidth = 2.5;
    c.beginPath(); c.ellipse(450, 552, 220, 40, 0, 0, Math.PI * 2); c.stroke();
    c.restore();
    // 티파니 블루 벨벳 쿠션
    c.save();
    const vg = c.createLinearGradient(0, 500, 0, 590);
    vg.addColorStop(0, '#c9f1ec'); vg.addColorStop(.55, '#8fdfd7'); vg.addColorStop(1, '#66c4bc');
    c.fillStyle = vg;
    c.beginPath(); c.ellipse(450, 548, 186, 34, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(60,150,142,.5)'; c.lineWidth = 3;
    c.beginPath(); c.ellipse(450, 548, 186, 34, 0, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 2;
    c.setLineDash([7, 9]);
    c.beginPath(); c.ellipse(450, 548, 174, 28, 0, 0, Math.PI * 2); c.stroke();
    c.setLineDash([]);
    c.restore();
  }

  function drawSparkles(c, t){
    c.save();
    const pts = [[250,150],[640,170],[700,300],[200,330],[450,120],[330,250],[590,260]];
    pts.forEach((p, i) => {
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(t / 900 + i * 1.7));
      c.globalAlpha = tw * 0.85;
      c.fillStyle = i % 2 ? '#bfeee9' : '#ffe7a8';
      star(c, p[0], p[1], 9 + (i % 3) * 3);
    });
    c.restore();
  }
  function star(c, x, y, r){
    c.beginPath();
    for(let i = 0; i < 8; i++){
      const a = i * Math.PI / 4;
      const rr = i % 2 ? r * 0.32 : r;
      c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    c.closePath(); c.fill();
  }

  function drawPick(c, t){
    const p = S.pieces[S.sel];
    drawSparkles(c, t);
    if(!p || !IMG[p.base.img]){
      // 빈 쇼케이스 — 티파니 블루 기프트 박스 미리보기
      if(IMG['box-open']) drawDraw(c, IMG['box-open'], 450, 405 + Math.sin(t / 700) * 3, 330, 260);
      return;
    }
    const bob = Math.sin(t / 640) * 5;
    // 그림자
    c.save();
    c.fillStyle = 'rgba(70,45,25,.20)';
    c.beginPath(); c.ellipse(450, 392 + bob * .3, 150, 22, 0, 0, Math.PI * 2); c.fill();
    c.restore();
    // 부드러운 후광
    const hg = c.createRadialGradient(450, 320, 20, 450, 320, 300);
    hg.addColorStop(0, 'rgba(255,250,225,.85)'); hg.addColorStop(.5, 'rgba(255,244,214,.25)'); hg.addColorStop(1, 'rgba(255,244,214,0)');
    c.fillStyle = hg; c.fillRect(100, 20, 700, 600);
    const maxW = 480 * p.base.fit, maxH = 380 * p.base.fit;
    drawTinted(c, p.base.img, p.tint.id, 450, 330 + bob, maxW, maxH, 0);
    // 하트 반짝
    c.save(); c.globalAlpha = .9; c.fillStyle = '#81d8d0';
    star(c, 450 - 190, 180, 12); star(c, 450 + 200, 235, 10); c.restore();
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

  function drawBox(c, t){
    drawSparkles(c, t);
    const cx = 450, baseCy = 440;
    const lidImg = IMG['box-lid'], openImg = IMG['box-open'], bowImg = IMG['box-bow'];
    const st = S.wrapStep;

    // 받침 그림자
    c.save();
    c.fillStyle = 'rgba(60,38,20,.24)';
    c.beginPath(); c.ellipse(cx, 512, 210, 34, 0, 0, Math.PI * 2); c.fill();
    c.restore();

    if(st === 0 && openImg){
      // 열린 블루 박스 + 티슈 활짝
      drawDraw(c, openImg, cx, baseCy + Math.sin(t / 700) * 3, 400, 300);
    } else if(st === 1 && openImg){
      // 티슈 접힘 — 열린 박스에 살짝 눌린 티슈와 접힌 흰 천
      drawDraw(c, openImg, cx, baseCy + 12, 400, 240);
      c.save();
      const tg = c.createLinearGradient(0, baseCy - 120, 0, baseCy + 20);
      tg.addColorStop(0, '#fffdf8'); tg.addColorStop(1, '#efe6d6');
      c.fillStyle = tg;
      c.shadowColor = 'rgba(70,45,25,.25)'; c.shadowBlur = 10; c.shadowOffsetY = 4;
      c.beginPath();
      c.moveTo(cx - 158, baseCy - 52);
      c.quadraticCurveTo(cx - 80, baseCy - 92, cx, baseCy - 58);
      c.quadraticCurveTo(cx + 86, baseCy - 96, cx + 158, baseCy - 50);
      c.quadraticCurveTo(cx + 120, baseCy + 30, cx, baseCy + 36);
      c.quadraticCurveTo(cx - 120, baseCy + 30, cx - 158, baseCy - 52);
      c.closePath(); c.fill();
      c.restore();
      c.save();
      c.strokeStyle = 'rgba(190,170,140,.6)'; c.lineWidth = 3; c.lineCap = 'round';
      c.beginPath(); c.moveTo(cx - 90, baseCy - 48); c.quadraticCurveTo(cx - 20, baseCy - 20, cx + 30, baseCy - 40); c.stroke();
      c.restore();
    } else if(lidImg){
      // 닫힌 블루 박스 (뚜껑이 스르륵 내려앉아요)
      let y = baseCy;
      if(st === 2 && S.lidT < 1){
        const e = easeOut(S.lidT);
        y = baseCy - 90 * (1 - e);
      }
      // 살짝 통통 튀는 착지
      let squish = 1;
      if(st === 2 && S.lidT >= 1 && S.lidT < 1.35){ squish = 1 + Math.sin((S.lidT - 1) / 0.35 * Math.PI) * 0.035; }
      c.save();
      c.translate(cx, y + 110); c.scale(1 / squish, squish); c.translate(-cx, -(y + 110));
      drawDraw(c, lidImg, cx, y, 400, 338);
      c.restore();

      if(st === 3){
        // 하얀 새틴 리본 띠 + 활
        const bt = LP.clamp(S.bowT, 0, 1);
        const bandK = easeOut(LP.clamp(bt * 1.7, 0, 1));
        c.save();
        c.globalAlpha = bandK;
        const rx = cx - 150, ry = y - 108, rw = 300, rh = 250;
        // 세로 띠
        let g = c.createLinearGradient(cx - 24, 0, cx + 24, 0);
        g.addColorStop(0, '#e9e2d4'); g.addColorStop(.35, '#ffffff'); g.addColorStop(.65, '#fffdf8'); g.addColorStop(1, '#ded6c6');
        c.fillStyle = g;
        roundRect(c, cx - 22, ry, 44, rh, 8); c.fill();
        // 가로 띠
        g = c.createLinearGradient(0, ry + rh / 2 - 22, 0, ry + rh / 2 + 22);
        g.addColorStop(0, '#efe9dd'); g.addColorStop(.4, '#ffffff'); g.addColorStop(.7, '#fbf7ef'); g.addColorStop(1, '#d9d0bf');
        c.fillStyle = g;
        roundRect(c, rx, ry + rh / 2 - 21, rw, 42, 8); c.fill();
        c.strokeStyle = 'rgba(150,135,110,.45)'; c.lineWidth = 2;
        roundRect(c, cx - 22, ry, 44, rh, 8); c.stroke();
        roundRect(c, rx, ry + rh / 2 - 21, rw, 42, 8); c.stroke();
        c.restore();

        if(bowImg){
          const bs = bt <= 0 ? 0 : (bt < 1 ? easeBack(bt) : 1);
          if(bs > 0.02){
            const bw = 250 * bs, bh = bw * (bowImg.naturalHeight / bowImg.naturalWidth || 1.2);
            c.save();
            c.shadowColor = 'rgba(70,45,25,.3)'; c.shadowBlur = 12; c.shadowOffsetY = 6;
            c.drawImage(bowImg, cx - bw / 2, y - 150 - bh / 2 + 40, bw, bh);
            c.restore();
          }
        }
      }
    }
    // 상단 이름 라벨 (완성되면 기념 카드가 대신 보여 줘요)
    const p = S.pieces[S.sel];
    if(p && st < 3){
      const label = '🎁 ' + p.full;
      c.save();
      c.font = '700 30px Jua, "Apple SD Gothic Neo", sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      const tw = c.measureText(label).width + 56;
      c.fillStyle = 'rgba(255,252,244,.92)';
      roundRect(c, cx - tw / 2, 40, tw, 54, 27); c.fill();
      c.strokeStyle = 'rgba(129,216,208,.9)'; c.lineWidth = 3; roundRect(c, cx - tw / 2, 40, tw, 54, 27); c.stroke();
      c.fillStyle = '#5a3a22';
      c.fillText(label, cx, 68);
      c.restore();
    }
  }
  function drawDraw(c, im, cx, cy, maxW, maxH){
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    const s = Math.min(maxW / iw, maxH / ih);
    const w = iw * s, h = ih * s;
    c.drawImage(im, cx - w / 2, cy - h / 2, w, h);
  }

  function frame(ts){
    if(!active) return;
    const dt = lastTs ? Math.min(64, ts - lastTs) : 16;
    lastTs = ts;
    // 오믈렛 트윈
    if(S.mode === 'wrap'){
      if(S.wrapStep === 2 && S.lidT < 1.35) S.lidT = Math.min(1.35, S.lidT + dt / 420);
      if(S.wrapStep === 3 && S.bowT < 1) S.bowT = Math.min(1, S.bowT + dt / 520);
    }
    if(ctx){
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      drawBase(ctx);
      if(S.mode === 'pick') drawPick(ctx, ts);
      else drawBox(ctx, ts);
    }
    raf = requestAnimationFrame(frame);
  }

  function init(){
    if(inited) return; inited = true;
    canvas = LP.$('boutique-canvas');
    if(!canvas) return;
    ctx = canvas.getContext('2d');
    fx = LP.$('boutique-fx');
    piecesBox = LP.$('boutique-pieces');
    hintEl = LP.$('boutique-hint');
    wrapBtn = LP.$('boutique-wrap');
    resetBtn = LP.$('boutique-reset');
    wrapPanel = LP.$('boutique-wrap-panel');
    pickPanel = LP.$('boutique-pick-panel');
    hintWrap = LP.$('wrap-hint');
    keepsake = LP.$('boutique-keepsake');
    keepsakeName = LP.$('boutique-keepsake-name');
    tabBtns = Array.prototype.slice.call(document.querySelectorAll('#boutique-tabs .tab'));
    stepBtns = Array.prototype.slice.call(document.querySelectorAll('#wrap-steps .wstep'));
    wrapBackBtn = LP.$('wrap-back');

    tabBtns.forEach(t => LP.tap(t, () => setMode(t.dataset.btab)));
    stepBtns.forEach(b => LP.tap(b, () => doWrapStep(b.dataset.wstep)));
    LP.tap(wrapBtn, () => { if(S.sel < 0){ LP.toast('먼저 보석을 골라 주세요 ✨'); return; } setMode('wrap'); });
    LP.tap(resetBtn, resetShowcase);
    LP.tap(wrapBackBtn, () => { setMode('pick'); });
    LP.tap(keepsake, () => { hideKeepsake(); LP.sparks(fx, 50, 48, 6, ['🎀','✨','🩵']); LP.sfx.tick(); });

    loadAll().then(() => {
      makePieces();
      updateWrapUI();
    });
  }

  LP.rooms.boutique = {
    enter(){
      active = true; lastTs = 0;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    },
    leave(){ active = false; cancelAnimationFrame(raf); },
    state: S,
    debug: { selectPiece, setMode, doWrapStep, resetShowcase, makePieces, hideKeepsake, showKeepsake }
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
