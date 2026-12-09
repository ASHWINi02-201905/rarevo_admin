/* Animations: count-up numbers, called after every paint */
window.RVFX={after(el){
  el.querySelectorAll('[data-count]').forEach(e=>{const to=+e.dataset.count||0,m=e.dataset.fmt=='money',t0=performance.now(),f=v=>m?'₹'+Math.round(v).toLocaleString('en-IN'):Math.round(v).toLocaleString('en-IN');
    const step=t=>{const p=Math.min(1,(t-t0)/1000),v=to*(1-Math.pow(1-p,3));e.textContent=f(v);if(p<1)requestAnimationFrame(step)};requestAnimationFrame(step)});
  if(window.RVV&&el.querySelector('[data-live],.am'))RVV.start();if(window.RVV)RVV.render()}};
