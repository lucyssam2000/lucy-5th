/* =========================================================
   🍂 5번가 가을 산책 — walk.js
   1인칭으로 센트럴파크 남쪽(그랜드 아미 플라자) → 플라자 호텔 & 유리 큐브 애플스토어
   → 루이비통(왼쪽) → 티파니 & 코. 플래그십까지 12걸음!
   ========================================================= */
(function(){
  'use strict';
  const LP = window.LP;
  const TOTAL = 12;
  const STAGES = [
    { badge: '🌳 그랜드 아미 플라자 · 센트럴파크', short: '센트럴파크' },
    { badge: '🏨 플라자 호텔 & 🧊 유리 큐브 애플스토어', short: '플라자 · 애플' },
    { badge: '👜 루이비통 (왼쪽)', short: '루이비통' },
    { badge: '💎 티파니 & 코. 도착!', short: '티파니' }
  ];
  const S = { step: 0, auto: false };
  let frames = [], badge, countEl, fillEl, stepBtn, autoBtn, goTif, autoTimer = null, active = false, inited = false;

  function stageOf(){ return Math.min(3, Math.floor(S.step / 3)); }
  function arrived(){ return S.step >= TOTAL; }

  function apply(){
    const st = stageOf();
    const p = arrived() ? 1 : ((S.step % 3) / 3);
    frames.forEach((f, i) => f.classList.toggle('on', i === st));
    const img = frames[st] && frames[st].querySelector('img');
    if(img){
      img.style.transform = 'translateX(' + (3 - p * 6).toFixed(2) + '%) scale(' + (1.26 - p * 0.07).toFixed(3) + ')';
    }
    if(badge){
      badge.textContent = arrived() ? '💎 티파니 & 코. 플라자에 도착했어요!' : STAGES[st].badge;
    }
    if(countEl) countEl.textContent = '걸음 ' + S.step + ' / ' + TOTAL;
    if(fillEl) fillEl.style.width = (S.step / TOTAL * 100).toFixed(1) + '%';
    if(stepBtn){
      stepBtn.disabled = arrived();
      stepBtn.textContent = arrived() ? '💎 티파니에 도착했어요!' : '🚶 한 걸음 걷기';
    }
    if(goTif) goTif.hidden = !arrived();
    if(autoBtn){
      autoBtn.classList.toggle('on', S.auto && !arrived());
      autoBtn.setAttribute('aria-pressed', String(S.auto && !arrived()));
      autoBtn.textContent = S.auto && !arrived() ? '⏸️ 산책 멈추기' : '🚶‍♀️ 자동 산책';
    }
  }

  function pulseBadge(){
    if(!badge) return;
    badge.classList.remove('pop');
    void badge.offsetWidth;
    badge.classList.add('pop');
  }

  function step(){
    if(!active || arrived()) return false;
    const prevStage = stageOf();
    S.step = Math.min(TOTAL, S.step + 1);
    LP.sfx.footstep();
    if(Math.random() < 0.5) LP.sfx.leafRustle();
    apply();
    const st = stageOf();
    if(st !== prevStage || arrived()){
      pulseBadge();
      LP.sfx.sparkle();
      LP.host.cheer('walk');
    }
    if(arrived()){
      stopAuto();
      LP.sfx.ding();
      LP.toast('💎 티파니 & 코. 플라자에 도착했어요!', 2200);
    }
    return true;
  }

  function stopAuto(){
    S.auto = false;
    if(autoTimer){ clearInterval(autoTimer); autoTimer = null; }
    apply();
  }
  function startAuto(){
    if(arrived()){ LP.toast('이미 티파니에 도착했어요 💎'); return; }
    S.auto = true;
    if(autoTimer) clearInterval(autoTimer);
    autoTimer = setInterval(() => { if(!step()) stopAuto(); }, 1350);
    apply();
    LP.sfx.tick();
  }
  function reset(){
    stopAuto();
    S.step = 0;
    apply();
  }
  function arrive(){
    stopAuto();
    S.step = TOTAL;
    apply();
  }

  function init(){
    if(inited) return; inited = true;
    const screen = LP.$('screen-walk');
    if(!screen) return;
    frames = Array.prototype.slice.call(screen.querySelectorAll('.walk-frame'));
    badge = LP.$('walk-badge');
    countEl = LP.$('walk-count');
    fillEl = LP.$('walk-progress-fill');
    stepBtn = LP.$('walk-step');
    autoBtn = LP.$('walk-auto');
    goTif = LP.$('walk-to-tiffany');

    LP.tap(stepBtn, () => { if(!step()) LP.sfx.tick(); });
    LP.tap(autoBtn, () => { if(S.auto) stopAuto(); else startAuto(); });
    LP.tap(goTif, () => { LP.sfx.swoosh(); LP.sfx.popSoft(); LP.go('boutique'); });
    apply();
  }

  LP.rooms.walk = {
    enter(){
      active = true;
      if(!inited) init();
      apply();
      requestAnimationFrame(pulseBadge);
    },
    leave(){
      active = false;
      stopAuto();
    },
    state: S,
    debug: { step: step, reset: reset, arrive: arrive, startAuto: startAuto, stopAuto: stopAuto }
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
