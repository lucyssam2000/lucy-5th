/* =========================================================
   🥟 차이나타운 딤섬 레스토랑 — dimsum.js
   김 모락모락 나는 대나무 찜통 3개 → 뚜껑 '탁!' 열기 → 딤섬을 접시에 쏙
   → 간장·생강채 콕! → 😋 냠냠 먹기 → 🧺 새 찜통
   ========================================================= */
(function(){
  'use strict';
  const LP = window.LP;
  const W = 900, H = 700;
  const DISHES = [
    { id: 'xlb',        name: '샤오롱바오', key: 'dimsum-xlb' },
    { id: 'hargow',     name: '하가우 새우', key: 'dimsum-hargow' },
    { id: 'siumai',     name: '슈마이',     key: 'dimsum-siumai' },
    { id: 'charisubao', name: '차슈바오',   key: 'dimsum-charisubao' },
    { id: 'eggtart',    name: '에그타르트', key: 'dimsum-eggtart' },
    { id: 'chive',      name: '부추만두',   key: 'dimsum-chive' }
  ];
  const STEAMERS = [
    { x: 190, y: 212 },
    { x: 450, y: 176 },
    { x: 710, y: 212 }
  ];
  const SLOTS = [
    [0, -44], [-76, -14], [-58, 46], [10, 66], [78, 34], [62, -24]
  ];
  const PLATE = { x: 450, y: 560 };

  const S = {
    steamers: [ { open: false, dish: null, lidT: 0 }, { open: false, dish: null, lidT: 0 }, { open: false, dish: null, lidT: 0 } ],
    plate: [], soy: false, eaten: false,
    eatStart: 0, eating: false
  };
  let canvas, ctx, fx, active = false, raf = 0, lastTs = 0, inited = false;
  let IMG = {}, puffs = [], pops = [], soyFlashUntil = 0, munchTimer = null;
  let hintEl, statusEl, yumBtn, soyBtn, resetBtn;

  function loadAll(){
    const keys = DISHES.map(d => d.key).concat(['steamer-basket', 'steamer-lid', 'dimsum-plate', 'soy-dish']);
    return Promise.all(keys.map(k => LP.loadImg(LP.ASSETS[k]).then(im => { IMG[k] = im; }).catch(() => {})));
  }
  function drawFit(c, key, cx, cy, maxW, maxH, rot, alpha){
    const im = IMG[key];
    if(!im) return;
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    const s = Math.min(maxW / iw, maxH / ih);
    const w = iw * s, h = ih * s;
    c.save();
    if(alpha != null) c.globalAlpha = alpha;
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
  const easeOut = t => 1 - Math.pow(1 - t, 3);

  function drawTable(c){
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#9a3f34'); g.addColorStop(.5, '#87352c'); g.addColorStop(1, '#6e2a23');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // 붉은 식탁보 결
    c.save();
    c.strokeStyle = 'rgba(255,214,160,.07)'; c.lineWidth = 2;
    for(let i = 0; i < 9; i++){
      c.beginPath(); c.moveTo(0, 60 + i * 84); c.lineTo(W, 60 + i * 84); c.stroke();
    }
    for(let i = 0; i < 12; i++){
      c.beginPath(); c.moveTo(i * 84, 0); c.lineTo(i * 84, H); c.stroke();
    }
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
    c.font = '700 30px Jua, "Apple SD Gothic Neo", sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const tw = c.measureText(text).width + 58;
    c.fillStyle = 'rgba(255,250,240,.94)';
    roundRect(c, 450 - tw / 2, y, tw, 54, 27); c.fill();
    c.strokeStyle = 'rgba(217,154,58,.85)'; c.lineWidth = 3; roundRect(c, 450 - tw / 2, y, tw, 54, 27); c.stroke();
    c.fillStyle = '#5a3a22'; c.fillText(text, 450, y + 28);
    c.restore();
  }

  function drawSteamers(c, ts, dt){
    STEAMERS.forEach((st, i) => {
      const s = S.steamers[i];
      if(s.open && s.lidT < 1) s.lidT = Math.min(1, s.lidT + dt / 280);
      if(!s.open && s.lidT > 0) s.lidT = Math.max(0, s.lidT - dt / 220);
      const e = easeOut(s.lidT);
      // 그림자
      c.save(); c.fillStyle = 'rgba(40,14,8,.34)';
      c.beginPath(); c.ellipse(st.x, st.y + 98, 112, 26, 0, 0, Math.PI * 2); c.fill(); c.restore();
      // 바구니
      drawFit(c, 'steamer-basket', st.x, st.y + 14, 224, 200, 0);
      // 안에 든 딤섬
      if(s.dish){
        const bob = Math.sin(ts / 500 + i) * 1.5;
        drawFit(c, s.dish.key, st.x, st.y + 4 + bob, 104, 96, 0);
      } else if(s.open && s.lidT > 0.8){
        // 빈 찜통 — 바닥 살짝 보이게
        c.save(); c.globalAlpha = .25; c.fillStyle = '#5a3a1e';
        c.beginPath(); c.ellipse(st.x, st.y + 22, 62, 24, 0, 0, Math.PI * 2); c.fill(); c.restore();
      }
      // 뚜껑 (닫힘 → 옆으로 스르륵)
      const lx = st.x + 122 * e, ly = st.y - 4 - 20 * e;
      drawFit(c, 'steamer-lid', lx, ly, 222 * (1 - 0.24 * e), 222 * (1 - 0.24 * e), 0.42 * e, 1 - 0.08 * e);
      // 김 모락모락
      const rate = s.open ? 9 : 5;
      if(Math.random() < rate * dt / 1000){
        puffs.push({ x: st.x + LP.rand(-50, 50), y: st.y - 18, r: LP.rand(16, 26), life: 1, vy: LP.rand(26, 44), swing: LP.rand(0, 6.28) });
      }
    });
    // 김 그리기
    c.save();
    puffs.forEach(p => {
      const rg = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      rg.addColorStop(0, 'rgba(255,252,244,' + (p.life * .52).toFixed(3) + ')');
      rg.addColorStop(.6, 'rgba(255,248,236,' + (p.life * .22).toFixed(3) + ')');
      rg.addColorStop(1, 'rgba(255,246,232,0)');
      c.fillStyle = rg;
      c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill();
    });
    c.restore();
  }
  function updatePuffs(dt){
    puffs.forEach(p => {
      p.y -= p.vy * dt / 1000; p.r += 15 * dt / 1000; p.life -= dt / 1700;
      p.x += Math.sin((p.swing += dt / 500)) * 12 * dt / 1000;
    });
    puffs = puffs.filter(p => p.life > 0);
    if(puffs.length > 90) puffs.splice(0, puffs.length - 90);
  }

  function drawPlate(c, ts){
    // 접시 그림자 + 접시
    c.save(); c.fillStyle = 'rgba(30,10,6,.35)';
    c.beginPath(); c.ellipse(PLATE.x, PLATE.y + 78, 214, 48, 0, 0, Math.PI * 2); c.fill(); c.restore();
    drawFit(c, 'dimsum-plate', PLATE.x, PLATE.y + 10, 360, 300, 0);

    if(S.eaten && !S.eating) return;
    const n = S.plate.length;
    // 먹는 중이면 일정 시간마다 하나씩 사라져요
    let visible = n;
    if(S.eating){
      const elapsed = ts - S.eatStart;
      visible = Math.max(0, n - Math.floor(elapsed / 230));
    }
    for(let i = 0; i < visible; i++){
      const p = S.plate[i];
      const sl = SLOTS[i % SLOTS.length];
      const bob = Math.sin(ts / 640 + i * 1.3) * 2;
      drawFit(c, p.key, PLATE.x + sl[0], PLATE.y + sl[1] + bob, 92, 88, 0);
      if(S.soy){
        // 간장 콕 + 생강채
        c.save();
        c.fillStyle = 'rgba(92,48,16,.55)';
        c.beginPath(); c.ellipse(PLATE.x + sl[0] - 8, PLATE.y + sl[1] - 4 + bob, 22, 12, -0.2, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#f3d48a'; c.lineWidth = 3.5; c.lineCap = 'round';
        [[-26, -14], [-18, -22], [-30, -2]].forEach((g, k) => {
          c.beginPath();
          c.moveTo(PLATE.x + sl[0] + g[0] + k * 4, PLATE.y + sl[1] + g[1] + bob);
          c.lineTo(PLATE.x + sl[0] + g[0] + 12 + k * 2, PLATE.y + sl[1] + g[1] - 6 + bob);
          c.stroke();
        });
        c.restore();
      }
    }
  }

  function drawSoy(c, ts){
    const hot = ts < soyFlashUntil ? 1.1 : 1;
    const rot = Math.sin(ts / 1400) * 0.04;
    drawFit(c, 'soy-dish', 790, 600, 176 * hot, 150 * hot, rot);
    if(S.soy){
      c.save();
      c.fillStyle = '#7fc9a0'; c.beginPath(); c.arc(858, 528, 17, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(851, 528); c.lineTo(856, 534); c.lineTo(866, 521); c.stroke();
      c.restore();
    }
  }

  function drawPops(c, dt){
    c.save();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    pops.forEach(p => {
      p.y -= 54 * dt / 1000; p.life -= dt / 900;
      c.globalAlpha = Math.max(0, Math.min(1, p.life * 1.4));
      c.font = '700 44px Jua, "Apple SD Gothic Neo", sans-serif';
      c.lineWidth = 8; c.strokeStyle = 'rgba(90,40,20,.75)';
      c.strokeText(p.text, p.x, p.y);
      c.fillStyle = '#fff0c2'; c.fillText(p.text, p.x, p.y);
    });
    c.restore();
    pops = pops.filter(p => p.life > 0);
  }

  function frame(ts){
    if(!active) return;
    const dt = lastTs ? Math.min(64, ts - lastTs) : 16;
    lastTs = ts;
    updatePuffs(dt);
    // 냠냠 먹는 중 진행
    if(S.eating){
      const total = S.plate.length * 230;
      if(ts - S.eatStart > total + 150){
        S.eating = false; S.eaten = true; S.plate = [];
        updateStatus();
      }
    }
    if(ctx){
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      drawTable(ctx);
      pill(ctx, '🥟 차이나타운 딤섬 레스토랑', 26);
      drawSteamers(ctx, ts, dt);
      drawPlate(ctx, ts);
      drawSoy(ctx, ts);
      drawPops(ctx, dt);
    }
    raf = requestAnimationFrame(frame);
  }

  /* ---------- state helpers ---------- */
  function updateStatus(){
    if(statusEl){
      statusEl.textContent = '🥟 접시에 담은 딤섬: ' + S.plate.length + '개' + (S.soy ? ' · 간장 콕! 🥢' : '');
    }
  }
  function updateHint(){
    if(!hintEl) return;
    if(S.eating || S.eaten) hintEl.textContent = '😋 냠냠! 다 먹었어요. 🧺 새 찜통으로 또 담아요';
    else if(S.plate.length >= 6) hintEl.textContent = '접시가 가득! 간장 콕 → 냠냠 먹어 볼까요? 😋';
    else if(S.plate.length > 0) hintEl.textContent = S.soy ? '🥢 간장 콕! 이제 😋 냠냠 먹어 볼까요?' : '맛있어 보여요! 🥢 간장·생강채 콕! 눌러 볼까요?';
    else hintEl.textContent = '김 나는 찜통 뚜껑을 톡! 열고, 딤섬을 톡 눌러 접시에 담아요';
  }
  function assignDishes(){
    const pool = DISHES.slice();
    for(let i = pool.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); const t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
    S.steamers.forEach((s, i) => { s.open = false; s.lidT = 0; s.dish = pool[i % pool.length]; });
  }
  function newSteamers(){
    assignDishes();
    S.plate = []; S.soy = false; S.eaten = false; S.eating = false;
    puffs = []; pops = [];
    updateStatus(); updateHint();
    if(yumBtn) yumBtn.disabled = false;
  }

  /* ---------- interactions ---------- */
  function openSteamer(i){
    const s = S.steamers[i];
    if(s.open) return false;
    s.open = true;
    LP.sfx.lidClack();
    setTimeout(() => LP.sfx.steamPuff(), 90);
    pops.push({ x: STEAMERS[i].x, y: STEAMERS[i].y - 66, text: '탁!', life: 1 });
    for(let k = 0; k < 10; k++) puffs.push({ x: STEAMERS[i].x + LP.rand(-54, 54), y: STEAMERS[i].y - 16, r: LP.rand(20, 34), life: 1, vy: LP.rand(46, 80), swing: LP.rand(0, 6.28) });
    LP.sparks(fx, (STEAMERS[i].x / W) * 100, (STEAMERS[i].y / H) * 100, 6, ['💨','✨','🥟']);
    if(s.dish) LP.toast('🎋 뚜껑 탁! ' + s.dish.name + ' 발견! 톡 눌러 접시에 담아요', 1800);
    return true;
  }
  function takeDish(i){
    const s = S.steamers[i];
    if(!s.open || !s.dish) return false;
    if(S.eating) return false;
    if(S.eaten){ S.eaten = false; }
    if(S.plate.length >= 6){
      LP.toast('접시가 가득 찼어요! 😋 냠냠 먹거나 🧺 새 찜통을 눌러요', 1900);
      LP.sfx.tick();
      return false;
    }
    const dish = s.dish;
    s.dish = null;
    S.plate.push(dish);
    LP.sfx.plop();
    LP.sparks(fx, 50, 76, 6, ['🥟','✨','🥢']);
    LP.toast('🥟 ' + dish.name + ' 접시에 쏙!', 1400);
    if(S.plate.length === 6) LP.host.cheer('dimsum', '와, 접시 가득! 정말 맛있어 보여 😋');
    updateStatus(); updateHint();
    return true;
  }
  function tapAt(x, y){
    for(let i = 0; i < STEAMERS.length; i++){
      const st = STEAMERS[i];
      const dx = x - st.x, dy = y - (st.y + 10);
      if(dx * dx + dy * dy <= 128 * 128){
        const s = S.steamers[i];
        if(!s.open) openSteamer(i);
        else if(s.dish) takeDish(i);
        else { LP.toast('이 찜통은 비었어요 🎋 다른 찜통을 열어 봐요'); LP.sfx.tick(); }
        return true;
      }
    }
    // 간장 종지 톡
    const sx = x - 790, sy = y - 600;
    if(sx * sx + sy * sy <= 100 * 100){ dipSoy(); return true; }
    // 접시 톡 → 냠냠
    const px = x - PLATE.x, py = y - (PLATE.y + 20);
    if(px * px / (200 * 200) + py * py / (120 * 120) <= 1){ if(S.plate.length) yum(); }
    return false;
  }
  function dipSoy(){
    if(S.eating) return;
    if(S.plate.length === 0){
      LP.toast('먼저 딤섬을 접시에 담아 주세요 🥟');
      LP.sfx.tick();
      return;
    }
    if(S.soy){ LP.sfx.tick(); LP.toast('벌써 간장 콕! 했어요 🥢'); return; }
    S.soy = true;
    soyFlashUntil = performance.now() + 500;
    LP.sfx.soyDip();
    LP.sparks(fx, 85, 82, 7, ['🥢','✨','🫙']);
    LP.toast('🥢 간장·생강채 콕! 이제 냠냠 먹어 볼까요?', 1800);
    updateStatus(); updateHint();
  }
  function yum(){
    if(S.eating) return;
    if(S.eaten && S.plate.length === 0){
      LP.toast('냠냠! 이미 다 먹었어요 😋 🧺 새 찜통으로 또 담아요');
      LP.sfx.tick();
      return;
    }
    if(S.plate.length === 0){
      LP.toast('먼저 딤섬을 접시에 담아 주세요 🥟');
      LP.sfx.tick();
      return;
    }
    S.eating = true; S.eatStart = performance.now();
    LP.sfx.nom();
    LP.host.cheer('dimsum', '냠냠! 딤섬 최고야 😋');
    LP.toast('😋 냠냠! 김 모락모락 딤섬 정말 맛있어요!', 1800);
    // 먹는 동안 몇 번 더 냠냠 소리
    clearInterval(munchTimer);
    munchTimer = setInterval(() => { if(S.eating) LP.sfx.nom(); else clearInterval(munchTimer); }, Math.max(300, 230 * 2));
    updateHint();
  }
  function reset(){
    clearInterval(munchTimer);
    newSteamers();
    LP.sfx.swoosh(); LP.sfx.popSoft();
    LP.toast('🧺 새 찜통이 김 모락모락~', 1400);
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

    assignDishes();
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
      active = false; clearInterval(munchTimer);
      cancelAnimationFrame(raf);
    },
    state: S,
    debug: { openSteamer, takeDish, dipSoy, yum, reset, newSteamers, tapAt, STEAMERS, DISHES }
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
