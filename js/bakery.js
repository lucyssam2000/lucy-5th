/* =========================================================
   🥯 베이글 & 🧁 매그놀리아 컵케이크 — bakery.js
   한 방에서 두 탭: 뉴욕 베이글(크림치즈·연어·아보카도·베리·꿀)
   / 매그놀리아 컵케이크(파스텔 버터크림 스월·스프링클·체리·꽃·골드스타)
   ========================================================= */
(function(){
  'use strict';
  const LP = window.LP;
  const W = 900, H = 700;

  const FROST_FILTER = {
    pink: '',
    lavender: 'hue-rotate(-62deg) saturate(.72) brightness(1.06)',
    mint: 'hue-rotate(168deg) saturate(.68) brightness(1.05)'
  };
  const B = { kind: 'plain', tops: { cream: false, salmon: false, avocado: false, berry: false, honey: false }, eaten: false };
  const C = { color: 'pink', frosting: 0, tops: { sprinkles: false, cherry: false, flower: false, star: false }, eaten: false };
  const S = { tab: 'bagel' };

  let canvas, ctx, fx, active = false, raf = 0, lastTs = 0, inited = false;
  let IMG = {}, crumbs = [];
  let hintB, hintC, bagelPanel, cupcakePanel, tabBtns;

  const BAGEL_HINTS = {
    none: '베이글에 크림치즈를 듬뿍! 토핑을 골라 쏙쏙 올려요',
    top: '냠냠 먹기 전에 토핑을 더 올려도 좋아요 😋',
    eaten: '냠냠! 다 먹었어요. 🧹 새로 만들기로 또 만들어요'
  };

  function loadAll(){
    const keys = ['bagel-plain', 'bagel-everything', 'cream-cheese', 'topping-salmon', 'topping-avocado', 'topping-berry',
      'cupcake-base', 'cupcake-frosting', 'cupcake-cherry', 'cupcake-flower', 'cupcake-star', 'cupcake-sprinkles'];
    return Promise.all(keys.map(k => LP.loadImg(LP.ASSETS[k]).then(im => { IMG[k] = im; }).catch(() => {})));
  }

  /* ---------- helpers ---------- */
  function drawFit(c, key, cx, cy, maxW, maxH, rot, filter){
    const im = IMG[key];
    if(!im) return;
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    const s = Math.min(maxW / iw, maxH / ih);
    const w = iw * s, h = ih * s;
    c.save();
    if(filter) c.filter = filter;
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
    c.font = '700 30px Jua, "Apple SD Gothic Neo", sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const tw = c.measureText(text).width + 58;
    c.fillStyle = 'rgba(255,252,244,.93)';
    roundRect(c, 450 - tw / 2, y, tw, 54, 27); c.fill();
    c.strokeStyle = 'rgba(217,154,58,.85)'; c.lineWidth = 3; roundRect(c, 450 - tw / 2, y, tw, 54, 27); c.stroke();
    c.fillStyle = '#5a3a22'; c.fillText(text, 450, y + 28);
    c.restore();
  }

  /* ---------- table base ---------- */
  function drawTable(c){
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#d7ae7f'); g.addColorStop(.55, '#c79666'); g.addColorStop(1, '#a97648');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // 나뭇결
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
    // 부드러운 빛
    const lg = c.createRadialGradient(450, 150, 40, 450, 200, 520);
    lg.addColorStop(0, 'rgba(255,240,205,.55)'); lg.addColorStop(.6, 'rgba(255,236,196,.16)'); lg.addColorStop(1, 'rgba(255,236,196,0)');
    c.fillStyle = lg; c.fillRect(0, 0, W, H);
    // 빈티지 종이 도일리
    c.save();
    c.fillStyle = 'rgba(255,250,238,.92)';
    c.beginPath(); c.ellipse(450, 420, 330, 250, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(200,170,130,.5)'; c.lineWidth = 3;
    c.setLineDash([4, 10]);
    c.beginPath(); c.ellipse(450, 420, 300, 222, 0, 0, Math.PI * 2); c.stroke();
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

  /* ---------- bagel ---------- */
  function drawBagel(c, t){
    const bob = B.eaten ? 0 : Math.sin(t / 700) * 3;
    drawPlate(c, 450, 430, 290, 190);
    if(B.eaten){
      // 부스러기만 살짝
      c.save();
      [[400,430],[450,450],[505,420],[470,470],[420,470],[530,455]].forEach((p, i) => {
        c.fillStyle = ['#c98c4a','#e4b06f','#b97b3c'][i % 3];
        c.beginPath(); c.arc(p[0], p[1], 6 + (i % 3) * 2, 0, Math.PI * 2); c.fill();
      });
      c.restore();
      return;
    }
    const cy = 410 + bob;
    // 그림자
    c.save(); c.fillStyle = 'rgba(90,55,25,.22)';
    c.beginPath(); c.ellipse(450, cy + 118, 176, 28, 0, 0, Math.PI * 2); c.fill(); c.restore();
    drawFit(c, B.kind === 'everything' ? 'bagel-everything' : 'bagel-plain', 450, cy, 380, 320, 0);
    if(B.tops.cream){
      drawFit(c, 'cream-cheese', 450, cy - 8, 176, 150, 0);
    }
    if(B.tops.honey){
      c.save();
      c.lineCap = 'round';
      c.strokeStyle = 'rgba(255,196,64,.92)'; c.lineWidth = 14;
      c.shadowColor = 'rgba(160,95,10,.35)'; c.shadowBlur = 6;
      [[330, 360, 450, 300, 570, 370], [350, 400, 450, 350, 560, 405], [340, 335, 450, 282, 560, 338]].forEach(p => {
        c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[2], p[3], p[4], p[5]); c.stroke();
      });
      c.fillStyle = 'rgba(255,222,120,.95)';
      c.beginPath(); c.ellipse(450, 372, 26, 12, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    }
    if(B.tops.salmon) drawFit(c, 'topping-salmon', 450, cy - 42, 215, 170, -0.08);
    if(B.tops.avocado) drawFit(c, 'topping-avocado', 366, cy + 20, 168, 140, -0.12);
    if(B.tops.berry) drawFit(c, 'topping-berry', 540, cy + 4, 150, 130, 0.06);
  }

  /* ---------- cupcake ---------- */
  function drawCupcake(c, t){
    const bob = C.eaten ? 0 : Math.sin(t / 700) * 3;
    drawPlate(c, 450, 602, 220, 56);
    if(C.eaten){
      c.save();
      [[400,590],[460,605],[520,585],[440,580],[540,600]].forEach((p, i) => {
        c.fillStyle = ['#f6c7d3','#e2b06d','#fff3dc'][i % 3];
        c.beginPath(); c.arc(p[0], p[1], 7 + (i % 2) * 2, 0, Math.PI * 2); c.fill();
      });
      c.restore();
      return;
    }
    const cy = 478 + bob;
    c.save(); c.fillStyle = 'rgba(90,55,25,.22)';
    c.beginPath(); c.ellipse(450, cy + 122, 130, 24, 0, 0, Math.PI * 2); c.fill(); c.restore();
    drawFit(c, 'cupcake-base', 450, cy, 260, 240, 0);
    const f = C.frosting;
    const filt = FROST_FILTER[C.color] || '';
    // 버터크림 스월: 한 번 짤 때마다 한 층씩 포근하게 쌓여요
    const layers = [
      { y: cy - 78, h: 168, w: 210 },
      { y: cy - 140, h: 150, w: 180 },
      { y: cy - 192, h: 132, w: 150 }
    ];
    for(let i = 0; i < Math.min(f, 3); i++){
      const L = layers[i];
      drawFit(c, 'cupcake-frosting', 450, L.y, L.w, L.h, 0, filt);
    }
    const topY = f === 0 ? cy - 92 : layers[Math.min(f, 3) - 1].y - layers[Math.min(f, 3) - 1].h * 0.34;
    if(C.tops.sprinkles) drawFit(c, 'cupcake-sprinkles', 450, topY + 10, 178, 150, 0);
    if(C.tops.cherry) drawFit(c, 'cupcake-cherry', 450, topY - 34, 92, 104, 0.12);
    if(C.tops.flower) drawFit(c, 'cupcake-flower', 450 + 96, topY + 58, 92, 90, -0.2);
    if(C.tops.star) drawFit(c, 'cupcake-star', 450 - 102, topY + 28, 84, 86, 0.15);
  }

  /* ---------- crumbs (냠냠) ---------- */
  function spawnCrumbs(){
    crumbs = [];
    for(let i = 0; i < 18; i++){
      crumbs.push({ x: 450 + LP.rand(-150, 150), y: 390 + LP.rand(-70, 70), vx: LP.rand(-90, 90), vy: LP.rand(-200, -60), life: 1, r: LP.rand(4, 9), col: LP.pick(['#e4b06f', '#c98c4a', '#f6c7d3', '#fff3dc']) });
    }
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
    if(ctx){
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      drawTable(ctx);
      if(S.tab === 'bagel'){
        pill(ctx, '🥯 뉴욕 베이글', 34);
        drawBagel(ctx, ts);
      } else {
        pill(ctx, '🧁 매그놀리아 컵케이크', 34);
        drawCupcake(ctx, ts);
      }
      drawCrumbs(ctx, dt);
    }
    raf = requestAnimationFrame(frame);
  }

  /* ---------- interactions ---------- */
  function syncBagelChips(){
    document.querySelectorAll('#bagel-kind .chip').forEach(c => c.classList.toggle('on', c.dataset.kind === B.kind));
    document.querySelectorAll('#bagel-tools .tool').forEach(c => {
      const k = c.dataset.ftop;
      c.classList.toggle('done', !!B.tops[k]);
    });
  }
  function syncCupcakeChips(){
    document.querySelectorAll('#cupcake-color .chip').forEach(c => c.classList.toggle('on', c.dataset.fcolor === C.color));
    document.querySelectorAll('#cupcake-tools .tool').forEach(c => {
      const k = c.dataset.ctop;
      if(k === 'frosting') c.classList.toggle('done', C.frosting >= 3);
      else c.classList.toggle('done', !!C.tops[k]);
    });
  }
  function updateHints(){
    if(hintB) hintB.textContent = B.eaten ? BAGEL_HINTS.eaten : (Object.values(B.tops).some(v => v) ? BAGEL_HINTS.top : BAGEL_HINTS.none);
    if(hintC){
      let done = 0;
      Object.values(C.tops).forEach(v => { if(v) done++; });
      if(C.eaten) hintC.textContent = '냠냠! 다 먹었어요. 🧹 새로 만들기로 또 만들어요';
      else if(C.frosting >= 3 && done >= 3) hintC.textContent = '🍰 완벽한 매그놀리아 컵케이크! 냠냠 먹어 볼까요?';
      else if(C.frosting === 0) hintC.textContent = '버터크림을 높이높이 짜고 토핑을 올려요!';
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

  function bagelKind(k){
    if(B.eaten){ B.eaten = false; }
    B.kind = k;
    syncBagelChips();
    LP.sfx.popSoft();
  }
  function bagelTop(k){
    if(B.eaten){ LP.toast('냠냠 다 먹었어요! 🧹 새로 만들기로 또 만들어요'); return; }
    B.tops[k] = !B.tops[k];
    if(B.tops[k]){
      if(k === 'cream') LP.sfx.squeeze();
      else if(k === 'honey') LP.sfx.drizzle();
      else LP.sfx.plop();
      LP.sparks(fx, 50, 40, 7, ['✨','🥯','🍓','🥑','🐟']);
    } else LP.sfx.tick();
    syncBagelChips(); updateHints();
  }
  function bagelYum(){
    if(B.eaten){ LP.toast('냠냠! 이미 다 먹었어요 😋 🧹 새로 만들기!'); return; }
    B.eaten = true;
    spawnCrumbs();
    LP.sfx.nom();
    LP.sparks(fx, 50, 45, 10, ['😋','✨','🥯','💛']);
    LP.host.cheer('bakery', '냠냠! 뉴욕 베이글 최고야 😋');
    LP.toast('😋 냠냠! 크림치즈 베이글 정말 맛있어요!', 1900);
    syncBagelChips(); updateHints();
  }
  function bagelReset(){
    B.kind = 'plain'; B.eaten = false;
    Object.keys(B.tops).forEach(k => { B.tops[k] = false; });
    crumbs = [];
    LP.sfx.popSoft();
    syncBagelChips(); updateHints();
  }

  function cupcakeColor(col){
    C.color = col;
    syncCupcakeChips();
    LP.sfx.tick();
  }
  function cupcakeTop(k){
    if(C.eaten){ LP.toast('냠냠 다 먹었어요! 🧹 새로 만들기로 또 만들어요'); return; }
    if(k === 'frosting'){
      if(C.frosting < 3){
        C.frosting++;
        LP.sfx.squeeze();
        LP.sparks(fx, 50, 36, 6, ['🍦','✨','🌸']);
      } else {
        LP.toast('버터크림이 벌써 3층! 토핑을 올려요 🍒');
        LP.sfx.tick();
      }
    } else {
      C.tops[k] = !C.tops[k];
      if(C.tops[k]){
        if(k === 'sprinkles') LP.sfx.sprinkle();
        else LP.sfx.plop();
        LP.sparks(fx, 50, 34, 7, ['✨','🍒','🌸','⭐','🌈']);
      } else LP.sfx.tick();
    }
    syncCupcakeChips(); updateHints();
  }
  function cupcakeYum(){
    if(C.eaten){ LP.toast('냠냠! 이미 다 먹었어요 😋 🧹 새로 만들기!'); return; }
    C.eaten = true;
    spawnCrumbs();
    LP.sfx.nom();
    LP.sparks(fx, 50, 45, 10, ['😋','✨','🧁','💛']);
    LP.host.cheer('bakery', '냠냠! 매그놀리아 컵케이크 최고야 😋');
    LP.toast('😋 냠냠! 달콤한 버터크림 컵케이크!', 1900);
    syncCupcakeChips(); updateHints();
  }
  function cupcakeReset(){
    C.color = 'pink'; C.frosting = 0; C.eaten = false;
    Object.keys(C.tops).forEach(k => { C.tops[k] = false; });
    crumbs = [];
    LP.sfx.popSoft();
    syncCupcakeChips(); updateHints();
  }

  function init(){
    if(inited) return; inited = true;
    canvas = LP.$('bakery-canvas');
    if(!canvas) return;
    ctx = canvas.getContext('2d');
    fx = LP.$('bakery-fx');
    hintB = LP.$('bagel-hint'); hintC = LP.$('cupcake-hint');
    bagelPanel = LP.$('bagel-panel'); cupcakePanel = LP.$('cupcake-panel');
    tabBtns = Array.prototype.slice.call(document.querySelectorAll('#bakery-tabs .tab'));

    tabBtns.forEach(t => LP.tap(t, () => setTab(t.dataset.btab2)));
    document.querySelectorAll('#bagel-kind .chip').forEach(b => LP.tap(b, () => bagelKind(b.dataset.kind)));
    document.querySelectorAll('#bagel-tools .tool').forEach(b => LP.tap(b, () => bagelTop(b.dataset.ftop)));
    document.querySelectorAll('#cupcake-color .chip').forEach(b => LP.tap(b, () => cupcakeColor(b.dataset.fcolor)));
    document.querySelectorAll('#cupcake-tools .tool').forEach(b => LP.tap(b, () => cupcakeTop(b.dataset.ctop)));
    LP.tap(LP.$('bagel-yum'), bagelYum);
    LP.tap(LP.$('bagel-reset'), bagelReset);
    LP.tap(LP.$('cupcake-yum'), cupcakeYum);
    LP.tap(LP.$('cupcake-reset'), cupcakeReset);

    loadAll().then(() => { syncBagelChips(); syncCupcakeChips(); updateHints(); });
  }

  LP.rooms.bakery = {
    enter(){
      active = true; lastTs = 0;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    },
    leave(){ active = false; cancelAnimationFrame(raf); },
    state: S,
    debug: { setTab, bagelKind, bagelTop, bagelYum, bagelReset, cupcakeColor, cupcakeTop, cupcakeYum, cupcakeReset, B, C }
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
