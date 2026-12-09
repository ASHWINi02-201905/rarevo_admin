/* Add to your STORE website (not the admin):  <script src="https://YOUR-ADMIN-URL/tracker.js"></script>
   Optional, when a customer signs in:  RVTrack.identify({name:'Aanya Sharma', email:'aanya@example.com'}); on logout: RVTrack.identify(null) */
(function(){
  var API=window.RV_API||'http://localhost:4000',K='rv_vid',U='rv_vuser';
  function g(k){try{return localStorage.getItem(k)}catch(e){return null}}function s(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}
  var vid=g(K);if(!vid){vid='v_'+Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-3);s(K,vid)}
  function user(){try{return (window.RV_TRACK_USER&&window.RV_TRACK_USER())||JSON.parse(g(U)||'null')}catch(e){return null}}
  function ping(){if(document.hidden)return;var u=user()||{};
    fetch(API+'/api/track/ping',{method:'POST',headers:{'Content-Type':'application/json'},keepalive:true,body:JSON.stringify({vid:vid,page:location.pathname+location.hash.slice(0,40),name:u.name||'',email:u.email||''})}).catch(function(){})}
  ['pushState','replaceState'].forEach(function(f){var o=history[f];history[f]=function(){var r=o.apply(this,arguments);setTimeout(ping,50);return r}});
  addEventListener('popstate',ping);addEventListener('hashchange',ping);document.addEventListener('visibilitychange',ping);
  window.RVTrack={identify:function(u){s(U,u?JSON.stringify({name:u.name,email:u.email}):null);ping()}};
  ping();setInterval(ping,20000);
})();
