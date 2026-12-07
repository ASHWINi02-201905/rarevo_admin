/* Small host for admin.js: shared state (orders, customers), navigation and re-render. */
(function(){
  window.S={orders:[],users:[]};
  window.pages={};
  window.go=()=>{location.href=window.RV_STORE_URL||'/'};
  window.render=()=>{const a=document.getElementById('app');if(a)a.innerHTML=pages.admin()};
})();
