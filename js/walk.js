/* =========================================================
   🍂 5번가 가을 산책 — walk.js (v2.0)
   끊김 없이 스르륵 흐르는 무한 반복 5번가 가을 파노라마!
   센트럴파크(그랜드 아미 플라자) → 플라자 호텔·유리 큐브 애플스토어 → 루이비통 → 티파니
   · 🚶 쭉 걸어가기 / ⏸️ 잠깐 멈추기 (연속 미끄러짐)
   · 🚶‍♀️ 자동 산책 (걸으면서 좌우로 살랑 둘러보기)
   · 손가락으로 좌우로 밀어 둘러보기 (Street View 느낌)
   · 💎 티파니 들어가기 버튼은 언제나 오른쪽 아래에!
   ========================================================= */
(function(){
  'use strict';
  const LP = window.LP;
  // walk-pano.webp: 4장면이 서로 부드럽게 겹쳐 이어지는 한 바퀴(주기) 2608×1344
  const PANO = { P: 2608, H: 1344, W: 756, B: 104 }; // 한 패널 폭 756, 겹침 104 → 걸음 폭 652
  const STRIDE = PANO.W - PANO.B;
  const LOOP_SEC = 36; // 한 바퀴 도는 데 36초 (장면당 약 9초)
  const SPOTS = [
    { badge: '🌳 그랜드 아미 플라자 · 센트럴파크', cheer: '노란 은행잎이 정말 예뻐! 🍂' },
    { badge: '🏨 플라자 호텔 & 🧊 유리 큐브 애플스토어', cheer: '플라자 호텔 지붕이 초록빛이야! ✨' },
    { badge: '👜 루이비통 부티크 (왼쪽)', cheer: '저기 루이비통 쇼윈도가 보여! 👜' },
    { badge: '💎 티파니 & 코. 플래그십', cheer: '티파니가 저기 보여! 💎' }
  ];
  const SPOT_POS = [0, 1, 2, 3].map(i => ((i * STRIDE + PANO.W / 2 - PANO.B) / PANO.P)); // 0.105, 0.355, 0.605, 0.855

  const S = {
    off: 0,            // 앞으로 걸어간 위치 (px)
    look: 0,           // 좌우로 둘러본 위치 (px, 손가락 드래그)
    walking: true,     // 쭉 걸어가기
    autoOn: true,      // 자동 산책(살랑 둘러보기)
    sway: 1, drag: null, stepAcc: 0, steps: 0, spot: -1, spotShown: false
  };
  let stage, track, badge, countEl, fillEl, stepBtn, autoBtn, goTif, tip, active = false, inited = false, raf = 0, lastTs = 0;
  let stripW = 0, viewW = 0, viewH = 0;

  const mod = (v, m) => ((v % m) + m) % m;

  function measure(){
    if(!stage) return;
    const r = stage.getBoundingClientRect();
    if(r.width <= 0 || r.height <= 0) return;
    viewW = r.width; viewH = r.height;
    stripW = viewH * (PANO.P / PANO.H);
  }
  function hideTip(){
    if(tip) tip.classList.add('hide');
    S.spotShown = true;
  }
  function syncButtons(){
    if(stepBtn){
      stepBtn.classList.toggle('on', S.walking);
      stepBtn.textContent = S.walking ? '⏸️ 잠깐 멈추기' : '🚶 쭉 걸어가기';
      stepBtn.setAttribute('aria-pressed', String(S.walking));
    }
    if(autoBtn){
      autoBtn.classList.toggle('on', S.autoOn);
      autoBtn.textContent = '🚶‍♀️ 자동 산책';
      autoBtn.setAttribute('aria-pressed', String(S.autoOn));
    }
  }
  function nearestSpot(centerFrac){
    let best = 0, bd = 9;
    for(let i = 0; i < SPOT_POS.length; i++){
      let d = Math.abs(centerFrac - SPOT_POS[i]);
      d = Math.min(d, 1 - d);
      if(d < bd){ bd = d; best = i; }
    }
    return best;
  }
  function setSpot(i){
    const changed = S.spot !== i;
    S.spot = i;
    if(badge){
      badge.textContent = SPOTS[i].badge;
      badge.classList.remove('pop'); void badge.offsetWidth; badge.classList.add('pop');
    }
    if(changed && S.spotShown){
      LP.sfx.sparkle();
      if(Math.random() < 0.55){
        const lines = LP.host && LP.host.lines && LP.host.lines.walk;
        LP.host.say('walk', SPOTS[i].cheer || (lines && LP.pick(lines.cheer)) || '와, 경치가 정말 좋아! ✨', { ms: 2300 });
      }
    }
  }

  function frame(ts){
    if(!active) return;
    const dt = lastTs ? Math.min(64, ts - lastTs) : 16;
    lastTs = ts;
    if(!stripW) measure();
    const sw = stripW || 1638;
    // 1) 부드러운 앞으로 미끄러짐 (무한 반복)
    if(S.walking && !S.drag){
      S.off = mod(S.off + (sw / LOOP_SEC) * dt / 1000, sw);
      S.stepAcc += (sw / LOOP_SEC) * dt / 1000;
      if(S.stepAcc >= 92){
        S.stepAcc = 0; S.steps++;
        LP.sfx.footstep();
        if(Math.random() < 0.25) LP.sfx.leafRustle();
      }
    }
    // 2) 자동 산책 — 걸으면서 좌우로 살랑살랑 둘러보기
    const targetSway = (S.autoOn && !S.drag) ? 1 : 0;
    S.sway += (targetSway - S.sway) * Math.min(1, dt / 420);
    const swayPx = Math.sin(ts / 5600) * 0.024 * sw * S.sway;
    // 3) 표시 위치 (한 바퀴 = sw 마다 이어 붙어 끊김 없음)
    const dispPx = mod(S.off + S.look + swayPx, sw);
    const f = dispPx / sw;
    // 4) 은은한 원근 줌 + 걷는 리듬 (살짝 출렁)
    const zoom = 1.05 + 0.028 * Math.sin(ts / 9000);
    const bob = Math.sin(ts / 610) * 2.2;
    if(track) track.style.transform = 'scale(' + zoom.toFixed(4) + ') translate3d(' + (-f * 50).toFixed(3) + '%,' + bob.toFixed(2) + 'px,0)';
    // 5) 지금 보이는 거리 이름
    const centerFrac = mod(f + (viewW / 2) / sw, 1);
    setSpot(nearestSpot(centerFrac));
    if(countEl) countEl.textContent = '🚶 걸음 ' + S.steps + ' · 한 바퀴 ' + Math.round(S.off / sw * 100) + '%';
    if(fillEl) fillEl.style.width = (S.off / sw * 100).toFixed(1) + '%';
    raf = requestAnimationFrame(frame);
  }

  function startAuto(){ S.autoOn = true; S.walking = true; syncButtons(); LP.sfx.tick(); }
  function stopAuto(){ S.autoOn = false; S.walking = false; syncButtons(); }
  function setWalking(on){ S.walking = !!on; syncButtons(); }
  function reset(){ S.off = 0; S.look = 0; S.steps = 0; S.stepAcc = 0; S.spot = -1; }
  function setOffset(frac){
    if(!stripW) measure();
    const sw = stripW || 1638;
    S.off = mod(frac, 1) * sw;
  }
  // 디버그: 해당 거리(명소)가 화면 한가운데 오도록 위치 맞추기
  function focusSpot(i){
    if(!stripW) measure();
    const sw = stripW || 1638;
    const half = (viewW / 2) / sw;
    S.off = mod(SPOT_POS[i] - half, 1) * sw;
    S.look = 0;
  }

  function init(){
    if(inited) return; inited = true;
    const screen = LP.$('screen-walk');
    if(!screen) return;
    stage = LP.$('walk-stage');
    track = LP.$('walk-track');
    badge = LP.$('walk-badge');
    countEl = LP.$('walk-count');
    fillEl = LP.$('walk-progress-fill');
    stepBtn = LP.$('walk-step');
    autoBtn = LP.$('walk-auto');
    goTif = LP.$('walk-to-tiffany');
    tip = LP.$('walk-tip');

    LP.tap(stepBtn, () => { S.walking = !S.walking; LP.sfx.tick(); syncButtons(); hideTip(); });
    LP.tap(autoBtn, () => {
      S.autoOn = !S.autoOn;
      if(S.autoOn) S.walking = true;
      LP.sfx.tick(); syncButtons(); hideTip();
    });
    LP.tap(goTif, () => { LP.sfx.swoosh(); LP.sfx.popSoft(); LP.go('boutique'); });

    // 손가락으로 좌우로 밀어 둘러보기
    if(stage){
      stage.addEventListener('pointerdown', function(e){
        if(e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault();
        S.drag = { id: e.pointerId, x: e.clientX, look: S.look };
        try{ stage.setPointerCapture(e.pointerId); }catch(err){}
        hideTip();
      });
      stage.addEventListener('pointermove', function(e){
        if(!S.drag || e.pointerId !== S.drag.id) return;
        S.look = S.drag.look - (e.clientX - S.drag.x);
      });
      const end = e => { if(S.drag && e.pointerId === S.drag.id) S.drag = null; };
      stage.addEventListener('pointerup', end);
      stage.addEventListener('pointercancel', end);
      stage.addEventListener('lostpointercapture', end);
    }
    syncButtons();
    setWalking(S.walking);
  }

  LP.rooms.walk = {
    enter(){
      active = true; lastTs = 0;
      if(!inited) init();
      measure();
      requestAnimationFrame(() => { measure(); });
      if(S.spot >= 0) setSpot(S.spot);
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    },
    leave(){
      active = false; S.drag = null;
      cancelAnimationFrame(raf);
    },
    state: S,
    debug: { setWalking, startAuto, stopAuto, reset, setOffset, focusSpot, measure, SPOTS, SPOT_POS, PANO }
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
