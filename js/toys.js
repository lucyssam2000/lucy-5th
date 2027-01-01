/* =========================================================
   🎹 FAO 슈와츠 장난감 가게 — toys.js
   거대한 바닥 피아노(도~높은 도, 8 하얀 건반 + 5 검은 건반 · 톡/쓱 드래그 연주)
   + 반짝반짝 작은 별 · 메리 양 미니 송 가이드
   + 수채화 장난감 선반(테디 · 병정 · 목마 · 북) 톡톡 놀이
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
  const TOY_MSG = {
    teddy: '🧸 테디: "루시, 안아 줘!"',
    soldier: '💂 병정: "따라단! 경례!"',
    horse: '🐴 목마: "다그닥 다그닥~"',
    drum: '🥁 북: "둥둥! 두구둥!"'
  };

  const S = { heldWhite: {}, heldBlack: {}, flash: {}, song: null, songStart: 0, songIdx: 0, toyMsgTimer: null };
  let canvas, ctx, active = false, raf = 0, inited = false, lastTs = 0;
  let IMG = {}, ivoryPat = null, ebonyPat = null;
  let songBtn, songBtn2, sayEl, noteEl;
  let pointerDown = false, curWhite = -1, curBlack = -1;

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

  function frame(ts){
    if(!active) return;
    const dt = lastTs ? Math.min(64, ts - lastTs) : 16;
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
    if(ctx){
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      drawKeyboard(ctx, ts);
    }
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
    const up = function(e){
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
      if(t === 'teddy') LP.sfx.toySqueak();
      else if(t === 'soldier') LP.sfx.toyTrumpet();
      else if(t === 'horse') LP.sfx.toyClop();
      else if(t === 'drum') LP.sfx.toyDrum();
      if(sayEl){
        sayEl.textContent = TOY_MSG[t] || '';
        sayEl.classList.remove('show'); void sayEl.offsetWidth; sayEl.classList.add('show');
        clearTimeout(S.toyMsgTimer);
        S.toyMsgTimer = setTimeout(() => sayEl.classList.remove('show'), 1700);
      }
    }));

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
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    },
    leave(){
      active = false; pointerDown = false; releaseKeys(); stopSong(false);
      cancelAnimationFrame(raf);
    },
    state: S,
    debug: { playWhite, playBlack, startSong, stopSong, hitTest, WHITE_FREQ, BLACKS, SONGS }
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
