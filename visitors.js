/* Live visitors: polls GET /api/admin/visitors, updates the sidebar badge, Home card and Visitors page in place. */
(function(){
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const COL=['#c9a24a','#7a2e3a','#2f5d62','#5b4a8a','#a8553a','#3b6b4a'];
const st={list:[],today:0,ok:false,tab:'all',seen:new Set(),first:true};let timer=null;
const nm=v=>v.name||v.email||'Guest '+String(v.id).slice(-4);
const ini=v=>(v.name||v.email||'G')[0].toUpperCase();
const col=v=>COL[[...String(v.id)].reduce((a,c)=>a+c.charCodeAt(0),0)%6];
const ago=t=>{const s=Math.max(0,Math.round((Date.now()-new Date(t))/1e3));return s<60?s+'s':s<3600?Math.round(s/60)+'m':Math.round(s/3600)+'h'};
const isIn=v=>!!(v.name||v.email);
function set(k,val,root){(root||document).querySelectorAll('[data-live="'+k+'"]').forEach(e=>{if(e.textContent!=val){e.textContent=val;e.classList.remove('bump');void e.offsetWidth;e.classList.add('bump')}})}
function rows(){const l=st.list.filter(v=>st.tab=='all'||(st.tab=='in')==isIn(v)).sort((a,b)=>new Date(b.lastSeen)-new Date(a.lastSeen));
  if(!l.length)return `<tr><td colspan="6"><div class="em">${st.ok?'No visitors on the store right now.':'Tracker not connected yet. See README → Live visitors.'}</div></td></tr>`;
  return l.map(v=>`<tr data-id="${esc(v.id)}" class="${st.seen.has(v.id)||st.first?'':'fresh'}"><td><div class="vtn"><i style="background:${col(v)}">${esc(ini(v))}</i><div>${esc(nm(v))}<small>${esc(v.email||'ID '+v.id)}</small></div></div></td><td><span class="vst ${isIn(v)?'si':'gu'}">${isIn(v)?'Signed in':'Guest'}</span></td><td>${esc(v.page||'/')}</td><td>${esc(v.device||'—')}<small>${esc(v.city||'')}</small></td><td>${ago(v.firstSeen)}<small>${v.views||1} pages</small></td><td><span class="dot" style="width:7px;height:7px"></span> ${ago(v.lastSeen)} ago</td></tr>`).join('')}
function render(){
  const n=st.list.length,si=st.list.filter(isIn).length;
  document.querySelectorAll('[data-live="badge"]').forEach(e=>{e.hidden=!n;e.textContent=n});
  set('online',st.ok?n:'—');set('signed',st.ok?si:'—');set('guests',st.ok?n-si:'—');set('today',st.ok?st.today:'—');
  set('note',st.ok?si+' signed in · '+(n-si)+' guests':'Tracker not connected');
  document.querySelectorAll('[data-live="avatars"]').forEach(e=>e.innerHTML=st.list.slice(0,7).map(v=>`<i style="background:${col(v)}" title="${esc(nm(v))}">${esc(ini(v))}</i>`).join(''));
  const b=document.getElementById('vt-body');if(b){b.innerHTML=rows();st.list.forEach(v=>st.seen.add(v.id));st.first=false}
}
async function poll(){try{const r=await ADM.call('/admin/visitors');st.list=r.visitors||[];st.today=r.today==null?st.list.length:r.today;st.ok=true}
  catch(e){st.ok=false;st.list=[];if(e.status==404||e.status==403||e.status==401)stop()}render()}
function stop(){clearInterval(timer);timer=null}
function start(force){if(force)stop();if(timer)return;poll();timer=setInterval(()=>{if(!document.querySelector('.am'))return stop();poll()},5000)}
window.RVV={state:st,start,render,count:()=>st.list.length};
RVX.visitors={
 html:()=>`<div class="hd2"><div><h2>Live visitors</h2><p>Everyone currently browsing your store, with their account if signed in. Updates every 5 seconds.</p></div><button class="bt" id="vr">Refresh</button></div>
 <div class="kp"><div class="kc"><small>Online now</small><b data-live="online">—</b><span><i class="dot" style="width:7px;height:7px;background:#5aa02c"></i> live</span></div><div class="kc"><small>Signed in</small><b data-live="signed">—</b><span>Customer accounts</span></div><div class="kc"><small>Guests</small><b data-live="guests">—</b><span>Not signed in</span></div><div class="kc"><small>Today</small><b data-live="today">—</b><span>Unique visitors</span></div></div>
 <div class="tl"><div class="tb2" style="margin-left:0">${[['all','All'],['in','Signed in'],['gu','Guests']].map(t=>`<button data-vt="${t[0]}" class="${st.tab==t[0]?'on':''}">${t[1]}</button>`).join('')}</div></div>
 <div class="tw"><table><thead><tr><th>Visitor</th><th>Status</th><th>Viewing</th><th>Device / city</th><th>On site</th><th>Last seen</th></tr></thead><tbody id="vt-body">${rows()}</tbody></table></div>`,
 bind:el=>{start(true);el.querySelectorAll('[data-vt]').forEach(b=>b.onclick=()=>{st.tab=b.dataset.vt;el.querySelectorAll('[data-vt]').forEach(x=>x.classList.toggle('on',x==b));st.first=true;render()});
  el.querySelector('#vr').onclick=()=>start(true);render()}
};
})();
