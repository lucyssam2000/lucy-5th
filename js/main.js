/* 🗽 루시와 뉴욕 5번가 쇼핑해요 — main.js */
(function(){
  'use strict';
  function boot(){
    try{ window.LP.init(); }catch(e){ console.error(e); }
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
