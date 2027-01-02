/* =========================================================
   🗽 루시와 뉴욕 5번가 쇼핑해요 — core.js
   상태 · 저장 · 소리(부드러운 효과음 + 가을 바람) · 내비 · 테마 · 호스트 루시 · 저작권
   ========================================================= */
(function(){
  'use strict';
  const LP = window.LP = window.LP || {};
  LP.rooms = LP.rooms || {};
  LP.YEAR = new Date().getFullYear();

  /* ---------- 저장소 ---------- */
  LP.store = {
    get(key, def){
      try{
        const raw = localStorage.getItem('lucy5th.' + key + '.v1');
        return raw == null ? def : JSON.parse(raw);
      }catch(e){ return def; }
    },
    set(key, val){
      try{ localStorage.setItem('lucy5th.' + key + '.v1', JSON.stringify(val)); return true; }
      catch(e){ return false; }
    }
  };

  LP.$ = function(id){ return document.getElementById(id); };
  LP.rand = function(min, max){ return min + Math.random() * (max - min); };
  LP.pick = function(arr){ return arr[Math.floor(Math.random() * arr.length)]; };
  LP.clamp = function(v, a, b){ return Math.max(a, Math.min(b, v)); };
  LP.fileStamp = function(d){
    d = d || new Date();
    const p = n => String(n).padStart(2, '0');
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '_' + p(d.getHours()) + p(d.getMinutes());
  };
  LP.seededStars = function(seed){
    let s = seed;
    return function(){ s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  };
  // 무대 카드가 방 안에서 잘리지 않고 딱 맞게 들어가도록 남은 높이에 맞춰 최대 너비를 계산
  LP.fitStage = function(col, card, capMobile, capDesktop, aspect){
    if(!col || !card) return;
    aspect = aspect || (900 / 700);
    const cs = getComputedStyle(col);
    const gap = parseFloat(cs.rowGap || cs.gap) || 0;
    let used = 0;
    Array.prototype.forEach.call(col.children, ch => {
      if(ch === card || ch.hidden) return;
      const d = getComputedStyle(ch);
      if(d.display === 'none' || d.position === 'absolute') return;
      used += ch.offsetHeight + gap;
    });
    const avail = col.clientHeight - used;
    if(avail < 40) return;
    const cap = window.innerWidth >= 900 ? (capDesktop || 640) : (capMobile || 480);
    const w = Math.max(150, Math.min(cap, avail * aspect));
    card.style.maxWidth = w.toFixed(1) + 'px';
  };

  /* ---------- 토스트 ---------- */
  let toastTimer = null;
  LP.toast = function(msg, ms){
    const el = LP.$('toast');
    if(!el) return;
    el.textContent = msg;
    let bottom = '';
    const act = document.querySelector('.screen.active');
    if(act && act.id !== 'screen-entry' && act.id !== 'screen-hub' && act.id !== 'screen-walk' && act.id !== 'screen-toys'){
      const panel = act.querySelector('.ctrl-panel:not([hidden])');
      if(panel){
        const pr = panel.getBoundingClientRect();
        bottom = Math.max(14, Math.round(window.innerHeight - pr.top + 8)) + 'px';
      }
    }
    el.style.bottom = bottom;
    el.hidden = false;
    clearTimeout(toastTimer);
    requestAnimationFrame(() => el.classList.add('show'));
    toastTimer = setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => { el.hidden = true; }, 240);
    }, ms || 2000);
  };

  /* ---------- 즉시 반응 탭 (스크롤 오터치 방지) ---------- */
  LP.tap = function(el, fn){
    if(!el) return;
    let last = 0;
    el.addEventListener('pointerdown', function(e){
      if(e.pointerType === 'mouse' && e.button !== 0) return;
      if(e.cancelable) e.preventDefault();
      const now = performance.now();
      if(now - last < 60) return;
      last = now;
      el.classList.add('pressed');
      setTimeout(() => el.classList.remove('pressed'), 140);
      try{ fn(e); }catch(err){ console.error(err); }
    });
    el.addEventListener('keydown', function(e){
      if(e.key === 'Enter' || e.key === ' '){
        e.preventDefault();
        try{ fn(e); }catch(err){ console.error(err); }
      }
    });
  };

  /* ---------- 이미지 미리 불러오기 ---------- */
  const imgCache = {};
  LP.loadImg = function(src){
    if(imgCache[src]) return imgCache[src];
    imgCache[src] = new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error('image load failed: ' + src));
      im.src = src;
    });
    return imgCache[src];
  };
  LP.ASSETS = {
    entry: 'assets/nyc-entry.webp',
    hub: 'assets/nyc-hub-map.webp',
    boutique: 'assets/room-boutique.webp',
    walk1: 'assets/room-walk-1.webp',
    walk2: 'assets/room-walk-2.webp',
    walk3: 'assets/room-walk-3.webp',
    walk4: 'assets/room-walk-4.webp',
    'walk-pano': 'assets/walk-pano.webp',
    bakery: 'assets/room-bakery.webp',
    toys: 'assets/room-toys.webp',
    dimsum: 'assets/room-dimsum.webp',
    'bg-park': 'assets/bg-park.webp',
    'bg-plaza': 'assets/bg-plaza.webp',
    'bg-tiffany': 'assets/bg-tiffany.webp',
    'bg-timesquare': 'assets/bg-timesquare.webp',
    'bg-apple': 'assets/bg-apple.webp',
    'avatar-lucy': 'assets/avatar-lucy-autumn.webp',
    'lucy-face': 'assets/avatar-lucy-autumn-face.webp',
    // 💎 보석 & 소품
    'jewel-ring': 'assets/jewel-ring.webp',
    'jewel-necklace': 'assets/jewel-necklace.webp',
    'jewel-bracelet': 'assets/jewel-bracelet.webp',
    'jewel-earrings': 'assets/jewel-earrings.webp',
    'jewel-pendant': 'assets/jewel-pendant.webp',
    'jewel-bangle': 'assets/jewel-bangle.webp',
    'lv-trunk': 'assets/lv-trunk.webp',
    'lv-bag': 'assets/lv-bag.webp',
    'box-open': 'assets/box-open.webp',
    'box-lid': 'assets/box-lid.webp',
    'box-bow': 'assets/box-bow.webp',
    // 🥯 베이글 & 컵케이크
    'bagel-plain': 'assets/bagel-plain.webp',
    'bagel-everything': 'assets/bagel-everything.webp',
    'cream-cheese': 'assets/cream-cheese.webp',
    'topping-salmon': 'assets/topping-salmon.webp',
    'topping-avocado': 'assets/topping-avocado.webp',
    'topping-berry': 'assets/topping-berry.webp',
    'cupcake-base': 'assets/cupcake-base.webp',
    'cupcake-frosting': 'assets/cupcake-frosting.webp',
    'cupcake-cherry': 'assets/cupcake-cherry.webp',
    'cupcake-flower': 'assets/cupcake-flower.webp',
    'cupcake-star': 'assets/cupcake-star.webp',
    'cupcake-sprinkles': 'assets/cupcake-sprinkles.webp',
    // 🥟 딤섬
    'dimsum-xlb': 'assets/dimsum-xlb.webp',
    'dimsum-hargow': 'assets/dimsum-hargow.webp',
    'dimsum-siumai': 'assets/dimsum-siumai.webp',
    'dimsum-charisubao': 'assets/dimsum-charisubao.webp',
    'dimsum-eggtart': 'assets/dimsum-eggtart.webp',
    'dimsum-chive': 'assets/dimsum-chive.webp',
    'dimsum-wonton': 'assets/dimsum-wonton.webp',
    'dimsum-riceroll': 'assets/dimsum-riceroll.webp',
    'dimsum-turnipcake': 'assets/dimsum-turnipcake.webp',
    'dimsum-sesameball': 'assets/dimsum-sesameball.webp',
    'dimsum-taropuff': 'assets/dimsum-taropuff.webp',
    'dimsum-lotusrice': 'assets/dimsum-lotusrice.webp',
    'steamer-basket': 'assets/steamer-basket.webp',
    'steamer-lid': 'assets/steamer-lid.webp',
    'dimsum-plate': 'assets/dimsum-plate.webp',
    'soy-dish': 'assets/soy-dish.webp',
    'dimsum-cart': 'assets/dimsum-cart.webp',
    // 🎹 장난감 & 피아노 질감
    'toy-teddy': 'assets/toy-teddy.webp',
    'toy-soldier': 'assets/toy-soldier.webp',
    'toy-horse': 'assets/toy-horse.webp',
    'toy-drum': 'assets/toy-drum.webp',
    'piano-ivory': 'assets/piano-texture-ivory.webp',
    'piano-ebony': 'assets/piano-texture-ebony.webp'
  };
  LP.preload = function(){
    Object.values(LP.ASSETS).forEach(src => { LP.loadImg(src).catch(() => {}); });
  };

  /* ---------- 캔버스 저장 ---------- */
  LP.downloadCanvas = function(canvas, filename){
    try{
      canvas.toBlob(function(blob){
        if(!blob){ LP.toast('저장에 실패했어요 😢'); return; }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = filename;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
        LP.toast('💾 ' + filename + ' 으로 저장했어요!');
      }, 'image/png');
    }catch(e){
      console.error(e);
      LP.toast('저장에 실패했어요 😢');
    }
  };

  /* ---------- 저작권 서명 워터마크 ---------- */
  LP.WATERMARK = '@lucy_ssam_2000';
  LP.COPYRIGHT_LINE = '© ' + LP.YEAR + ' 루시쌤 (@lucy_ssam_2000)';
  LP.DM_NOTICE = '유료 강의·기관 사용은 인스타 DM 문의';
  LP.drawWatermark = function(c, w, h, opts){
    opts = opts || {};
    c.save();
    const size = opts.size || Math.max(16, Math.round(Math.min(w, h) * 0.030));
    c.font = '800 ' + size + 'px Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    try{ c.letterSpacing = '0.08em'; }catch(e){}
    c.translate(w / 2, h / 2); c.rotate(-24 * Math.PI / 180);
    c.fillStyle = opts.color || 'rgba(164,132,222,.20)';
    const label = LP.WATERMARK;
    const stepY = size * 4.6;
    for(let r = -2; r <= 2; r++){
      c.fillText(label, 0, r * stepY);
      c.fillText(label, -w * 0.55, r * stepY + stepY / 2);
      c.fillText(label, w * 0.55, r * stepY - stepY / 2);
    }
    c.restore();
  };
  LP.drawCopyrightFooter = function(c, w, h, opts){
    opts = opts || {};
    c.save();
    const size = opts.size || Math.max(13, Math.round(Math.min(w, h) * 0.0145));
    c.font = '700 ' + size + 'px Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillStyle = opts.color || 'rgba(110,78,52,.86)';
    c.fillText(LP.COPYRIGHT_LINE + ' · ' + LP.DM_NOTICE, w / 2, h - (opts.pad == null ? Math.round(size * 0.55) : opts.pad));
    c.restore();
  };

  /* ---------- 반짝이(무음 · 시각 효과만) ---------- */
  LP.sparks = function(container, x, y, count, emojis){
    if(!container) return;
    count = count || 10;
    emojis = emojis || ['✨','🍂','⭐','💛','🩵'];
    for(let i = 0; i < count; i++){
      const s = document.createElement('span');
      s.className = 'spark';
      s.textContent = LP.pick(emojis);
      const ang = Math.random() * Math.PI * 2;
      const dist = LP.rand(40, 110);
      s.style.left = x + 'px';
      s.style.top = y + 'px';
      s.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(1) + 'px');
      s.style.setProperty('--dy', (Math.sin(ang) * dist - 24).toFixed(1) + 'px');
      s.style.setProperty('--rot', Math.round(LP.rand(-90, 90)) + 'deg');
      s.style.animationDelay = (Math.random() * 0.12).toFixed(2) + 's';
      container.appendChild(s);
      setTimeout(() => s.remove(), 1300);
    }
  };
  LP.sparksAtPointer = function(container, emojis, count){
    if(!container) return;
    const r = container.getBoundingClientRect();
    LP.sparks(container, r.width * 0.5, r.height * 0.5, count || 8, emojis);
  };

  /* ---------- 갤럭시 안드로이드 햅틱 (조용히 안전하게) ---------- */
  LP.haptic = function(pattern){
    try{
      if(typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'){
        return navigator.vibrate(pattern);
      }
    }catch(e){}
    return false;
  };

  /* =========================================================
     사운드 — v2.1 힐링 사운드 대청소
     · 물방울 '톡' · 부드러운 나무/물/피아노 소리만
     · 챙챙/금속 차임·종·트리플벨·드럼·발걸음·낙엽 바스락 금지
     · 호스트 루시 말풍선·박수 100% 무음
     + 가을 바람 앰비언트 (바람만)
     ========================================================= */
  const Sound = LP.sound = {
    // 🔇 v2.2 — 모든 앱은 소리 OFF에서 시작 (사용자가 직접 켤 때만)
    sfxOn: false, breezeOn: false,
    ctx: null, master: null, _noise: null,
    masterBase: 0.9,
    breezeNode: null,
    stoppers: [],
    init(){
      if(this.ctx) return this.ctx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if(!AC) return null;
      try{ this.ctx = new AC(); }catch(e){ return null; }
      this.master = this.ctx.createGain();
      this.master.gain.value = this.masterBase;
      this.master.connect(this.ctx.destination);
      return this.ctx;
    },
    ensure(){
      const c = this.init();
      // 🔇 v2.2 — 소리·바람이 모두 OFF면 깨우지 않는다
      if(c && c.state === 'suspended' && (this.sfxOn || this.breezeOn)) c.resume().catch(() => {});
      return c;
    },
    noiseBuffer(){
      const c = this.ctx;
      if(this._noise) return this._noise;
      const len = Math.floor(c.sampleRate * 2);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for(let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this._noise = buf;
      return buf;
    }
  };
  // 🔇 v2.2 — 이전에 저장된 '켬' 상태는 무시한다. 페이지를 열면 늘 소리 OFF로 시작.
  Sound.sfxOn = false;
  Sound.breezeOn = false;

  /* ---------- 🔇 v2.2 — 모든 소리 즉시 정지 도우미 ---------- */
  Sound.addStopper = function(fn){
    if(typeof fn === 'function' && this.stoppers.indexOf(fn) < 0) this.stoppers.push(fn);
  };
  Sound.stopAllLoops = function(){
    this.stoppers.slice().forEach(fn => { try{ fn(); }catch(e){ console.error(e); } });
  };
  Sound.muteMaster = function(v){
    if(!this.ctx || !this.master) return;
    try{
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setValueAtTime(v, t);
      this.master.gain.value = v;
    }catch(e){}
  };
  // 🔇 앱을 나가거나 숨기거나 닫을 때: 바람·효과음 전부 즉시 정지
  Sound.silenceAll = function(){
    Sound.sfxOn = false; Sound.breezeOn = false;
    document.querySelectorAll('audio').forEach(a => {
      try{ a.pause(); }catch(e){}
      try{ a.currentTime = 0; }catch(e){}
    });
    try{ this.stopAllLoops(); }catch(e){}
    this.muteMaster(0);
    try{ if(this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); }catch(e){}
    document.documentElement.classList.add('breeze-off');
    try{ this.syncButtons(); }catch(e){}
  };
  document.addEventListener('visibilitychange', function(){ if(document.hidden) Sound.silenceAll(); });
  window.addEventListener('pagehide', function(){ Sound.silenceAll(); });
  window.addEventListener('beforeunload', function(){ Sound.silenceAll(); });

  function ctxIfOn(){
    if(!Sound.sfxOn) return null;
    const c = Sound.ensure();
    return (c && c.state !== 'closed') ? c : null;
  }
  function tone(o){
    const c = ctxIfOn(); if(!c) return;
    try{
      const t0 = c.currentTime + (o.delay || 0);
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(Math.max(20, o.f), t0);
      if(o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t0 + o.dur);
      const vol = Math.max(0.0003, o.vol == null ? 0.2 : o.vol);
      const atk = o.attack == null ? 0.006 : o.attack;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + atk);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
      if(o.lp){
        const flt = c.createBiquadFilter();
        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(o.lp, t0);
        if(o.lp2) flt.frequency.exponentialRampToValueAtTime(Math.max(60, o.lp2), t0 + o.dur);
        flt.Q.value = o.q == null ? 0.7 : o.q;
        osc.connect(flt); flt.connect(g);
      } else {
        osc.connect(g);
      }
      g.connect(Sound.master);
      osc.start(t0); osc.stop(t0 + o.dur + 0.06);
    }catch(e){}
  }
  function noise(o){
    const c = ctxIfOn(); if(!c) return;
    try{
      const t0 = c.currentTime + (o.delay || 0);
      const src = c.createBufferSource();
      src.buffer = Sound.noiseBuffer();
      src.loop = true;
      const flt = c.createBiquadFilter();
      flt.type = o.type || 'bandpass';
      flt.Q.value = o.q == null ? 1 : o.q;
      flt.frequency.setValueAtTime(Math.max(30, o.f || 1000), t0);
      if(o.f2) flt.frequency.exponentialRampToValueAtTime(Math.max(30, o.f2), t0 + o.dur);
      const g = c.createGain();
      const vol = Math.max(0.0003, o.vol == null ? 0.12 : o.vol);
      const atk = o.attack == null ? 0.004 : o.attack;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + atk);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
      src.connect(flt); flt.connect(g); g.connect(Sound.master);
      src.start(t0, Math.random() * 1.2); src.stop(t0 + o.dur + 0.06);
    }catch(e){}
  }

  /* ---------- 가을 바람 앰비언트 ---------- */
  Sound.startBreeze = function(){
    if(document.hidden || !this.breezeOn) return;   // 🔇 v2.2 — 숨김·OFF 동안에는 시작 금지
    const c = this.ensure(); if(!c || this.breezeNode) return;
    try{
      const src = c.createBufferSource(); src.buffer = this.noiseBuffer(); src.loop = true;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 1.1;
      const g = c.createGain(); g.gain.value = 0.0001;
      g.gain.exponentialRampToValueAtTime(0.045, c.currentTime + 2.0);
      src.connect(bp); bp.connect(g); g.connect(this.master); src.start();
      const lfo = c.createOscillator(); lfo.frequency.value = 0.11;
      const lg1 = c.createGain(); lg1.gain.value = 180; lfo.connect(lg1); lg1.connect(bp.frequency);
      const lg2 = c.createGain(); lg2.gain.value = 0.018; lfo.connect(lg2); lg2.connect(g.gain);
      lfo.start();
      this.breezeNode = { src: src, bp: bp, g: g, lfo: lfo, lg1: lg1, lg2: lg2 };
    }catch(e){}
    // ※ 바스락 낙엽 소리 없음 — 아주 부드러운 가을 바람만
  };
  Sound.stopBreeze = function(){
    const n = this.breezeNode; if(!n) return; this.breezeNode = null;
    // 🔇 v2.2 — 즉시 정지: 게인 0 + 소스·LFO stop + 연결 해제
    const c = this.ctx;
    try{ n.g.gain.cancelScheduledValues(c.currentTime); n.g.gain.setValueAtTime(0, c.currentTime); }catch(e){}
    try{ n.src.stop(); }catch(e){}
    try{ n.lfo.stop(); }catch(e){}
    try{ n.src.disconnect(); }catch(e){}
    try{ n.lfo.disconnect(); }catch(e){}
    try{ n.g.disconnect(); }catch(e){}
  };
  Sound.addStopper(function(){ Sound.stopBreeze(); });
  Sound.toggleBreeze = function(){
    Sound.breezeOn = !Sound.breezeOn;
    LP.store.set('breeze', Sound.breezeOn);
    if(Sound.breezeOn){ this.ensure(); this.muteMaster(this.masterBase); Sound.startBreeze(); }
    else {
      Sound.stopBreeze();
      if(!Sound.sfxOn){ this.muteMaster(0); try{ if(this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(()=>{}); }catch(e){} }
    }
    document.documentElement.classList.toggle('breeze-off', !Sound.breezeOn);
    Sound.syncButtons();
  };
  Sound.toggleSfx = function(){
    Sound.sfxOn = !Sound.sfxOn;
    LP.store.set('sfx', Sound.sfxOn);
    if(Sound.sfxOn){
      this.ensure();
      this.muteMaster(this.masterBase);
    } else {
      // 🔇 v2.2 — 소리 OFF → 가을 바람까지 즉시 정지, 마스터 0, 컨텍스트 재움
      Sound.breezeOn = false; LP.store.set('breeze', false);
      Sound.stopBreeze();
      document.documentElement.classList.add('breeze-off');
      this.muteMaster(0);
      try{ if(this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(()=>{}); }catch(e){}
    }
    Sound.syncButtons();
    if(Sound.sfxOn) LP.sfx.tick();
  };
  Sound.syncButtons = function(){
    document.querySelectorAll('[data-breeze]').forEach(b => {
      b.textContent = Sound.breezeOn ? '🍂 바람' : '🍂 조용';
      b.classList.toggle('on', Sound.breezeOn); b.classList.toggle('off', !Sound.breezeOn);
      b.setAttribute('aria-pressed', String(Sound.breezeOn));
      b.setAttribute('aria-label', Sound.breezeOn ? '가을 바람 소리 끄기' : '가을 바람 소리 켜기');
    });
    document.querySelectorAll('[data-sfx]').forEach(b => {
      b.textContent = Sound.sfxOn ? '🔊 소리' : '🔇 소리';
      b.classList.toggle('on', Sound.sfxOn); b.classList.toggle('off', !Sound.sfxOn);
      b.setAttribute('aria-pressed', String(Sound.sfxOn));
      b.setAttribute('aria-label', Sound.sfxOn ? '효과음 끄기' : '효과음 켜기');
    });
  };

  /* ---------- 부드러운 효과음 (v2.1 — 금속 차임/종/드럼/발걸음 없음) ---------- */
  LP.sfx = {
    tone: tone, noise: noise,
    tick(){ tone({ f: 520, f2: 420, type: 'sine', dur: .055, vol: .042, attack: .006 }); },
    /* 물방울 '톡' — 순수하고 조용한 사인 드루프 (허브 방 카드 · ← 다른 방으로 · 물방울 톡톡) */
    droplet(){
      tone({ f: 700, f2: 380, type: 'sine', dur: .14, vol: .075, attack: .005 });
      tone({ f: 350, f2: 250, type: 'sine', dur: .12, vol: .02, attack: .01, delay: .02 });
    },
    popSoft(){
      tone({ f: 480, f2: 280, type: 'sine', dur: .085, vol: .12, attack: .006 });
      noise({ dur: .028, vol: .032, type: 'lowpass', f: 900 });
    },
    knock(){
      tone({ f: 330, f2: 190, type: 'triangle', dur: .06, vol: .13, lp: 900 });
      noise({ dur: .025, vol: .04, type: 'bandpass', f: 820, q: 1.2 });
    },
    swoosh(){ noise({ dur: .22, vol: .045, type: 'bandpass', f: 420, f2: 1200, q: 1.2 }); },
    doorbell(){ // 입장 — 아주 부드럽고 낮은 두 음 '톡… 톡' (높은 배음 없음)
      tone({ f: 560, f2: 360, type: 'sine', dur: .17, vol: .062, attack: .008 });
      tone({ f: 470, f2: 310, type: 'sine', dur: .2, vol: .05, attack: .008, delay: .17 });
    },
    sparkle(){ // 반짝임 — 낮고 여린 세 음 (금속 차임 아님)
      [392, 440, 523.25].forEach((f, i) => tone({ f: f, type: 'sine', dur: .3, vol: .022, delay: i * .08, attack: .014 }));
    },
    ding(){ // 완성 — 따뜻하고 낮은 두 음
      tone({ f: 392, type: 'sine', dur: .6, vol: .05, attack: .02 });
      tone({ f: 523.25, type: 'sine', dur: .5, vol: .028, delay: .05, attack: .02 });
    },
    ribbon(){ // 하얀 리본 묶기 — 사르르 낮고 포근한 화음
      [[329.63, 0], [392, .09], [440, .18], [523.25, .27]].forEach(([f, d]) => {
        tone({ f: f, type: 'sine', dur: .7, vol: .052, delay: d, attack: .02 });
      });
      noise({ dur: .2, vol: .022, type: 'bandpass', f: 1400, f2: 1900, q: 1.2, attack: .05 });
    },
    paperFold(){ // 티슈 사르르
      [0, .09, .19].forEach((d, i) => noise({ dur: .12, vol: .05, type: 'bandpass', f: 1700 + i * 320, q: 1.5, delay: d, attack: .03 }));
      this.popSoft();
    },
    lidClack(){ // 대나무 찜통 뚜껑 '탁!'
      tone({ f: 250, f2: 120, type: 'triangle', dur: .085, vol: .22, lp: 720 });
      tone({ f: 540, f2: 300, type: 'sine', dur: .04, vol: .07 });
      noise({ dur: .05, vol: .07, type: 'bandpass', f: 900, q: 1.5 });
    },
    steamPuff(){
      noise({ dur: .5, vol: .045, type: 'bandpass', f: 700, f2: 1700, q: 1.2, attack: .08 });
    },
    plop(){
      tone({ f: 420, f2: 170, type: 'sine', dur: .09, vol: .16 });
      noise({ dur: .035, vol: .04, type: 'lowpass', f: 950 });
    },
    squeeze(){
      noise({ dur: .14, vol: .05, type: 'bandpass', f: 900, f2: 1700, q: 2.6, attack: .03 });
      tone({ f: 420 + Math.random() * 80, f2: 560, type: 'sine', dur: .08, vol: .035 });
    },
    drizzle(){
      noise({ dur: .24, vol: .04, type: 'bandpass', f: 1300, f2: 2800, q: 3.0, attack: .06 });
      tone({ f: 520, f2: 760, type: 'sine', dur: .16, vol: .035, delay: .04 });
    },
    sprinkle(){ noise({ dur: .16, vol: .022, type: 'bandpass', f: 2600, q: 1.2, attack: .04 }); },
    /* 🍬 냠! — 귀엽고 가볍고 부드러운 한입 블립 (높은 금속음 없음) */
    chomp(i){
      const base = [392, 440, 466.16, 523.25][(((i | 0) % 4) + 4) % 4];
      tone({ f: base * 1.18, f2: base * 0.95, type: 'sine', dur: .085, vol: .06, attack: .008 });
      tone({ f: base * 1.5, f2: base * 1.3, type: 'sine', dur: .06, vol: .03, attack: .008, delay: .085 });
    },
    nom(){ this.chomp(0); },
    cartRoll(){ // 딤섬 트럭이 데굴데굴— 부드러운 나무 수레 소리
      noise({ dur: .62, vol: .045, type: 'bandpass', f: 240, f2: 330, q: .9, attack: .14 });
      for(let i = 0; i < 5; i++) tone({ f: 246 + (i % 2) * 34, f2: 196, type: 'triangle', dur: .05, vol: .028, delay: i * .125, lp: 780 });
    },
    lidPop(){ // 찜통 뚜껑 '톡!' — 부드러운 대나무 소리
      tone({ f: 560, f2: 780, type: 'sine', dur: .07, vol: .09, attack: .006 });
      tone({ f: 320, f2: 240, type: 'triangle', dur: .06, vol: .06, lp: 900, delay: .01 });
      noise({ dur: .04, vol: .03, type: 'bandpass', f: 1500, q: 1.5 });
    },
    soyDip(){
      tone({ f: 320, f2: 560, type: 'sine', dur: .12, vol: .09 });
      noise({ dur: .1, vol: .035, type: 'bandpass', f: 1100, q: 2.2, delay: .02 });
    },
    shutter(){
      noise({ dur: .035, vol: .3, type: 'bandpass', f: 3000, q: 1.5 });
      tone({ f: 1300, f2: 380, type: 'square', dur: .028, vol: .05 });
      noise({ dur: .05, vol: .22, type: 'bandpass', f: 2000, q: 1.3, delay: .06 });
      tone({ f: 210, f2: 120, type: 'triangle', dur: .07, vol: .16, delay: .05 });
    },
    stamp(){
      tone({ f: 320, f2: 150, type: 'sine', dur: .085, vol: .22 });
      noise({ dur: .05, vol: .1, type: 'lowpass', f: 1000 });
    },
    /* 🎹 따뜻하고 부드러운 그랜드피아노 한 음 */
    piano(freq, vol){
      const c = ctxIfOn(); if(!c) return;
      try{
        const t0 = c.currentTime;
        const v = vol == null ? 0.22 : vol;
        const dur = 1.9;
        const flt = c.createBiquadFilter(); flt.type = 'lowpass';
        flt.frequency.setValueAtTime(Math.min(5200, freq * 9), t0);
        flt.frequency.exponentialRampToValueAtTime(Math.max(500, freq * 2.4), t0 + dur);
        flt.Q.value = 0.4; flt.connect(Sound.master);
        [[1, 1, .5], [2, .42, .95], [3, .16, 1.2], [4, .07, 1.5]].forEach(([mult, amp, ratio]) => {
          const osc = c.createOscillator();
          osc.type = mult === 1 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(freq * mult, t0);
          const g = c.createGain();
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.exponentialRampToValueAtTime(v * amp, t0 + 0.012);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * ratio);
          osc.connect(g); g.connect(flt);
          osc.start(t0); osc.stop(t0 + dur * ratio + 0.08);
        });
        // 아주 부드러운 해머 노크
        noise({ dur: .03, vol: .03, type: 'lowpass', f: 900 });
      }catch(e){}
    },
    /* 🧸 장난감 소리도 전부 포근하고 낮게 (날카로운 소리·드럼·트럼펫 없음) */
    toySqueak(){ // 테디 — 포근한 보들보들
      tone({ f: 300, f2: 220, type: 'sine', dur: .16, vol: .05, attack: .02, lp: 700 });
      tone({ f: 260, f2: 200, type: 'sine', dur: .14, vol: .032, delay: .14, attack: .02, lp: 620 });
    },
    toyTrumpet(){ // 병정 — 사뿐한 경례 두 번
      [0, .14].forEach(d => tone({ f: 392, f2: 330, type: 'sine', dur: .12, vol: .05, delay: d, attack: .012, lp: 900 }));
    },
    toyClop(){ // 목마 — 살랑살랑 낮은 울림
      [0, .18, .36].forEach((d, i) => tone({ f: 250 - i * 14, f2: 190 - i * 10, type: 'sine', dur: .13, vol: .04, delay: d, attack: .02, lp: 600 }));
    },
    toyDrum(){ // 북 — 둥글고 포근한 한 방 (노이즈 타격 없음)
      tone({ f: 180, f2: 112, type: 'sine', dur: .2, vol: .075, attack: .008, lp: 420 });
    }
  };

  /* ---------- 상단바 소리 버튼 ---------- */
  LP.buildBars = function(){
    document.querySelectorAll('.bar-sounds').forEach(box => {
      box.innerHTML =
        '<button class="sound-btn breeze-btn" data-breeze type="button" aria-label="가을 바람 소리">🍂 바람</button>' +
        '<button class="sound-btn sfx-btn" data-sfx type="button" aria-label="효과음">🔊 소리</button>';
    });
    document.querySelectorAll('[data-breeze]').forEach(b => LP.tap(b, () => Sound.toggleBreeze()));
    document.querySelectorAll('[data-sfx]').forEach(b => LP.tap(b, () => Sound.toggleSfx()));
    document.documentElement.classList.toggle('breeze-off', !Sound.breezeOn);
    Sound.syncButtons();
  };

  /* =========================================================
     호스트 루시 — 6개 방 코너에 상시 동행 (말풍선 + 박수 · 완전 무음!)
     ========================================================= */
  const HOST_LINES = {
    walk: {
      hello: ['같이 5번가를 걸어 볼까? 🍂', '노란 은행잎이 정말 예뻐!'],
      cheer: ['와, 발걸음이 경쾌해!', '정말 잘한다 👏', '5번가가 반짝반짝해! ✨', '티파니가 저기 보여! 💎']
    },
    boutique: {
      hello: ['티파니 블루 박스, 정말 예뻐! 💎', '오늘의 보석을 골라 볼까? ✨'],
      cheer: ['와, 정말 반짝반짝해!', '정말 잘한다 👏', '하얀 리본이 완벽해! 🎀', '티파니에서 산 것 같아! 🩵']
    },
    bakery: {
      hello: ['뉴욕 베이글 냄새가 솔솔~ 🥯', '매그놀리아 컵케이크도 있어! 🧁'],
      cheer: ['와, 정말 맛있어 보여!', '정말 잘한다 👏', '냠냠! 최고야 😋', '뉴욕 베이커리 셰프 같아! 🧑‍🍳']
    },
    toys: {
      hello: ['거대한 바닥 피아노다! 🎹', '장난감 선반도 톡톡 눌러 봐! 🧸'],
      cheer: ['와, 피아노 소리가 너무 좋아!', '정말 잘한다 👏', '연주회에 나와도 되겠어! 🎼', '장난감들이 신났어! ✨']
    },
    dimsum: {
      hello: ['김 모락모락~ 딤섬 먹어 볼까? 🥟', '찜통 뚜껑을 톡! 열어 봐 🎋'],
      cheer: ['와, 정말 맛있어 보여!', '정말 잘한다 👏', '냠냠! 최고야 😋', '차이나타운 셰프 같아! 🥢']
    },
    snap: {
      hello: ['5번가에서 예쁘게 찍어 줄게 📸', '어떤 가을 배경으로 찍을까? 🍂'],
      cheer: ['와, 너무 예뻐!', '정말 잘한다 👏', '뉴욕 화보 표지에 나와도 되겠어! ✨', '5번가 엽서 같아! 💌']
    }
  };
  const HOST_ROOMS = ['walk', 'boutique', 'bakery', 'toys', 'dimsum', 'snap'];
  const hostTimers = {};

  LP.host = {
    el: {},
    build(){
      HOST_ROOMS.forEach(room => {
        const screen = LP.$('screen-' + room);
        const parent = screen ? screen.querySelector('.room-body') : null;
        if(!parent || LP.$('host-' + room)) return;
        const d = document.createElement('div');
        d.className = 'host host-' + room;
        d.id = 'host-' + room;
        d.setAttribute('aria-hidden', 'true');
        d.innerHTML =
          '<div class="host-figure" id="host-figure-' + room + '">' +
            '<span class="host-clap">👏</span>' +
            '<img src="assets/avatar-lucy-autumn-face.webp" alt="" draggable="false">' +
          '</div>' +
          '<div class="host-bubble" id="host-bubble-' + room + '"></div>';
        parent.appendChild(d);
        LP.host.el[room] = d;
      });
    },
    say(room, text, opts){
      opts = opts || {};
      const d = LP.host.el[room] || LP.$('host-' + room);
      if(!d || !text) return;
      LP.host.el[room] = d;
      const bubble = d.querySelector('.host-bubble');
      const fig = d.querySelector('.host-figure');
      bubble.textContent = text;
      bubble.classList.remove('show');
      void bubble.offsetWidth;
      bubble.classList.add('show');
      fig.classList.remove('cheer', 'hop');
      void fig.offsetWidth;
      fig.classList.add(opts.clap ? 'cheer' : 'hop');
      d.classList.add('talking');
      clearTimeout(hostTimers[room]);
      const ms = opts.ms || (opts.clap ? 2900 : 2400);
      hostTimers[room] = setTimeout(() => {
        bubble.classList.remove('show');
        fig.classList.remove('cheer', 'hop');
        d.classList.remove('talking');
      }, ms);
      // ※ 말풍선·박수는 100% 무음! (어떤 차임·종·벨 소리도 넣지 않는다)
    },
    greet(room){
      const L = HOST_LINES[room];
      if(!L) return;
      LP.host.say(room, LP.pick(L.hello), { ms: 2600 });
    },
    cheer(room, text){
      const L = HOST_LINES[room];
      if(!L) return;
      LP.host.say(room, text || LP.pick(L.cheer), { clap: true });
    },
    lines: HOST_LINES
  };

  /* =========================================================
     낮 / 노을 / 밤 자동 테마 — 폰 시계(07~16 낮 · 17~18 노을 · 19~06 밤)
     ========================================================= */
  const THEME_KEY = 'lucy5th.theme.v1';
  const THEME_CYCLE = ['auto', 'day', 'sunset', 'night'];
  const THEME_INFO = { day: { ico: '☀️', label: '낮' }, sunset: { ico: '🌇', label: '노을' }, night: { ico: '🌙', label: '밤' } };

  // 입장 화면 가로등 · 플라자 호텔 창불 · 유리 큐브 불빛 [x, y, r, kind] (%)
  const ENTRY_LAMPS = [
    [86.4, 61.0, 9, 'lamp'],
    [45.3, 63.4, 6, 'lamp'],
    [57.0, 50.0, 24, 'wash'],
    [25.6, 63.0, 15, 'wash']
  ];
  const HUB_LAMPS = [ [50, 46, 30, 'wash'], [26, 26, 16, 'ember'], [74, 62, 16, 'treeglow'] ];

  LP.theme = {
    mode: 'auto',
    theme: 'day',
    frames(){ return [LP.$('entry-scene'), LP.$('hub-scene')].filter(Boolean); },
    auto(h){
      const hh = (h == null) ? new Date().getHours() : h;
      if(hh >= 7 && hh < 17) return 'day';
      if(hh >= 17 && hh < 19) return 'sunset';
      return 'night';
    },
    effective(){ return this.mode === 'auto' ? this.auto() : this.mode; },
    apply(){
      const eff = this.effective();
      this.theme = eff;
      this.frames().forEach(f => f.setAttribute('data-theme', eff));
      const info = THEME_INFO[eff];
      const nextMode = THEME_CYCLE[(THEME_CYCLE.indexOf(this.mode) + 1) % THEME_CYCLE.length];
      const nextEff = nextMode === 'auto' ? this.auto() : nextMode;
      document.querySelectorAll('[data-theme-btn]').forEach(b => {
        b.textContent = info.ico + ' ' + (this.mode === 'auto' ? '자동' : info.label);
        b.setAttribute('aria-label', '배경 테마: ' + (this.mode === 'auto' ? '자동 (' + info.label + ')' : info.label) + ' — 누르면 ' + (nextMode === 'auto' ? '자동' : THEME_INFO[nextMode].label) + '(' + THEME_INFO[nextEff].label + ')');
      });
    },
    set(mode){
      if(THEME_CYCLE.indexOf(mode) < 0) mode = 'auto';
      this.mode = mode;
      try{ localStorage.setItem(THEME_KEY, mode); }catch(e){}
      this.apply();
    },
    cycle(){
      const next = THEME_CYCLE[(THEME_CYCLE.indexOf(this.mode) + 1) % THEME_CYCLE.length];
      this.set(next);
      try{ LP.sfx.tick(); }catch(e){}
    },
    buildLights(){
      const box = LP.$('entry-lights');
      if(box && !box.childElementCount){
        ENTRY_LAMPS.forEach(([x, y, r, kind]) => {
          const s = document.createElement('span');
          s.className = 'lamp-glow ' + (kind || '');
          s.style.cssText = '--x:' + x + '%;--y:' + y + '%;--r:' + r + '%;';
          box.appendChild(s);
        });
      }
      const hbox = LP.$('hub-lights');
      if(hbox && !hbox.childElementCount){
        HUB_LAMPS.forEach(([x, y, r, kind]) => {
          const s = document.createElement('span');
          s.className = 'lamp-glow ' + (kind || '');
          s.style.cssText = '--x:' + x + '%;--y:' + y + '%;--r:' + r + '%;';
          hbox.appendChild(s);
        });
      }
      document.querySelectorAll('.sky-stars').forEach(host => {
        if(host.childElementCount) return;
        const isEntry = host.getAttribute('data-stars') === 'entry';
        const rnd = LP.seededStars(isEntry ? 4242 : 9090);
        const n = isEntry ? 26 : 14;
        for(let i = 0; i < n; i++){
          const s = document.createElement('span');
          s.className = 'sky-star';
          const x = rnd() * 100, y = 0.5 + rnd() * 22;
          const size = 1.8 + rnd() * 2.4;
          s.style.cssText = '--x:' + x.toFixed(2) + '%;--y:' + y.toFixed(2) + '%;--s:' + size.toFixed(2) + 'px;--t:' + (2.4 + rnd() * 3.2).toFixed(2) + 's;--d:' + (rnd() * 4).toFixed(2) + 's;';
          host.appendChild(s);
        }
      });
      // --- 황금빛 가을 낙엽 살랑살랑 ---
      const buildLeaves = (id, seed, n) => {
        const box2 = LP.$(id);
        if(!box2 || box2.childElementCount) return;
        const rnd = LP.seededStars(seed);
        for(let i = 0; i < n; i++){
          const s = document.createElement('span');
          s.className = 'leaf c' + ((i % 5) + 1);
          const sz = 9 + rnd() * 12;
          s.style.cssText = '--x:' + (rnd() * 106 - 3).toFixed(2) + '%;--s:' + sz.toFixed(1) + 'px;--t:' + (7.5 + rnd() * 7).toFixed(2) + 's;--d:' + (-rnd() * 14).toFixed(2) + 's;--sway:' + (26 + rnd() * 46).toFixed(0) + 'px;--drift:' + ((rnd() * 2 - 1) * 9 - 2).toFixed(1) + 'vw;--o:' + (0.55 + rnd() * 0.4).toFixed(2) + ';--rot:' + Math.round(rnd() * 360) + 'deg;';
          box2.appendChild(s);
        }
      };
      buildLeaves('entry-leaves', 2027, 34);
      buildLeaves('hub-leaves', 1010, 18);
      buildLeaves('walk-leaves', 5151, 30);
    },
    init(){
      try{
        const m = localStorage.getItem(THEME_KEY);
        if(m && THEME_CYCLE.indexOf(m) >= 0) this.mode = m;
      }catch(e){}
      this.buildLights();
      this.apply();
      document.querySelectorAll('[data-theme-btn]').forEach(b => LP.tap(b, () => this.cycle()));
      setInterval(() => { if(this.mode === 'auto') this.apply(); }, 30000);
    }
  };

  /* =========================================================
     저작권 3종 — 첫 방문 1회용 「사용 약속」 모달
     ========================================================= */
  LP.promise = {
    init(){
      const el = LP.$('promise-modal');
      if(!el) return;
      if(LP.store.get('promise', false)){ el.hidden = true; return; }
      el.hidden = false;
      requestAnimationFrame(() => el.classList.add('show'));
      const btn = LP.$('promise-ok');
      const close = () => {
        if(el.hidden || el.classList.contains('closing')) return;
        el.classList.add('closing');
        LP.store.set('promise', true);
        el.classList.remove('show');
        setTimeout(() => { el.hidden = true; el.classList.remove('closing'); }, 280);
        try{ LP.sfx.popSoft(); }catch(e){}
      };
      LP.tap(btn, close);
      el.addEventListener('keydown', e => { if(e.key === 'Enter' || e.key === ' ') close(); });
      let coarse = false;
      try{ coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches; }catch(e){}
      if(!coarse) setTimeout(() => { try{ btn.focus({ preventScroll: true }); }catch(e){} }, 80);
    }
  };

  /* ---------- 대각선 워터마크 · 연도 ---------- */
  LP.buildWatermark = function(){
    const row = Array(4).fill(LP.WATERMARK).join('      ');
    let html = '';
    for(let i = 0; i < 9; i++) html += '<span>' + row + '</span>';
    ['watermark'].forEach(id => {
      const wm = LP.$(id);
      if(wm && !wm.childElementCount) wm.innerHTML = html;
    });
    document.querySelectorAll('.js-year').forEach(el => { el.textContent = String(LP.YEAR); });
  };

  /* =========================================================
     화면 이동
     ========================================================= */
  const SCREENS = ['entry', 'hub', 'walk', 'boutique', 'bakery', 'toys', 'dimsum', 'snap'];
  LP.current = 'entry';
  LP.go = function(name, opts){
    if(SCREENS.indexOf(name) < 0) name = 'entry';
    const prev = LP.current;
    if(prev === name) return;
    const pr = LP.rooms[prev];
    if(pr && pr.leave){ try{ pr.leave(); }catch(e){ console.error(e); } }
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.dataset.screen === name));
    document.body.classList.toggle('on-snap', name === 'snap');
    LP.current = name;
    if(!opts || opts.hash !== false){
      try{ history.replaceState(null, '', '#' + name); }catch(e){}
    }
    const nr = LP.rooms[name];
    if(nr && nr.enter){ try{ nr.enter(); }catch(e){ console.error(e); } }
    if(HOST_LINES[name]){
      const d = LP.host.el[name] || LP.$('host-' + name);
      if(d){ try{ LP.host.greet(name); }catch(e){ console.error(e); } }
    }
  };
  LP.initNav = function(){
    // 첫 사용자 제스처 — 🔇 v2.2: 자동으로 바람·소리를 켜지 않는다
    let unlocked = false;
    const unlock = () => {
      if(unlocked) return; unlocked = true;
      if(Sound.sfxOn || Sound.breezeOn) Sound.ensure();
    };
    window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
    window.addEventListener('keydown', unlock, { capture: true });

    // 6개 허브 방 카드 · ← 다른 방으로 — 모두 부드러운 물방울 '톡' 하나만!
    document.querySelectorAll('[data-go]').forEach(b => LP.tap(b, () => {
      LP.sfx.droplet();
      LP.go(b.getAttribute('data-go'));
    }));
    document.querySelectorAll('[data-home]').forEach(b => LP.tap(b, () => {
      LP.sfx.droplet();
      LP.go('hub');
    }));
    const enter = () => { Sound.ensure(); LP.sfx.doorbell(); LP.go('hub'); };
    LP.tap(LP.$('enter-btn'), enter);

    const fromHash = () => {
      const h = (location.hash || '').replace('#', '');
      if(SCREENS.indexOf(h) >= 0 && h !== LP.current) LP.go(h, { hash: false });
    };
    window.addEventListener('hashchange', fromHash);
    fromHash();
  };

  LP.init = function(){
    if(LP._inited) return;
    LP._inited = true;
    LP.buildWatermark();
    LP.buildBars();
    LP.host.build();
    LP.theme.init();
    LP.promise.init();
    LP.preload();
    LP.initNav();
  };
})();
