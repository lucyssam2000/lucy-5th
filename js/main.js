/* 🗽 루시와 뉴욕 5번가 쇼핑해요 — main.js */
(function(){
  'use strict';
  function boot(){
    try{ window.LP.init(); }catch(e){ console.error(e); }
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

/* 📵 롱프레스(길게 누르기) 이미지 저장·복사 메뉴 방지 — 모든 요소·모든 방 (입력칸만 예외) */
(function(){
  'use strict';
  window.addEventListener('contextmenu', function(e){
    var t = e.target;
    if(!t || (t.tagName !== 'INPUT' && t.tagName !== 'TEXTAREA' && !t.isContentEditable)) e.preventDefault();
  }, { capture: true });
  window.addEventListener('dragstart', function(e){
    var t = e.target;
    if(t && t.tagName === 'IMG' && !t.hasAttribute('draggable')) e.preventDefault();
  }, { capture: true });
})();
