/* Discounts + Marketing pages. Talks to /api/admin/discounts (create, turn on/off, delete discount codes). */
(function(){
const A=window.ADM;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'₹'+Number(n||0).toLocaleString('en-IN');
const dt=t=>t==null?'No expiry':new Date(t).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'});
const st={list:[],loaded:false,loading:false,err:'',note:'',open:false};
const canManage=()=>!!(window.RVAdmin&&window.RVAdmin.can('discounts.manage'));
const status=d=>!d.active?['Off','#6a5f5a']:(d.expiresAt!=null&&d.expiresAt<Date.now())?['Expired','#a11']:(d.maxUses!=null&&d.used>=d.maxUses)?['Used up','#a11']:['Active','#1b7a3d'];
const msg=d=>`Use code ${d.code} at checkout to get ${d.percent}% off at RAREVO${d.minOrder?' (on orders of '+money(d.minOrder)+' or more)':''}.${window.RV_STORE_URL?' Shop now: '+window.RV_STORE_URL:''}`;

async function load(paint){
  if(st.loading)return;st.loading=true;st.err='';
  try{st.list=(await A.call('/admin/discounts')).discounts||[]}catch(e){st.err=e.message}
  st.loaded=true;st.loading=false;paint();
}
async function act(paint,fn){st.note='';st.err='';try{const r=await fn();if(r&&r.discounts)st.list=r.discounts}catch(e){st.err=e.message}paint()}
const head=(t,p,btn)=>`<div class="hd2"><div><h2>${t}</h2><p>${p}</p></div>${btn||''}</div>`;
const msgs=()=>`${st.err?`<div class="nt er" role="alert" style="margin-bottom:10px">${esc(st.err)}</div>`:''}${st.note?`<div class="nt" style="margin-bottom:10px">${esc(st.note)}</div>`:''}`;

function form(){
  return `<div class="ov" id="dov"><div class="md"><h3 style="font:700 20px 'DM Sans',sans-serif">Add discount</h3>
  <p style="color:#6a5f5a;font-size:13px;margin:4px 0 6px">Customers type this code in their cart to get the discount.</p>
  <form id="dfm"><label>Code</label><input name="code" required minlength="3" maxlength="20" placeholder="e.g. FESTIVE20" style="text-transform:uppercase" autocomplete="off">
  <label>Discount (%)</label><input name="percent" type="number" min="1" max="90" step="1" required placeholder="e.g. 10">
  <label>Minimum order (₹, optional)</label><input name="minOrder" type="number" min="0" step="1" placeholder="e.g. 999">
  <label>Usage limit (optional)</label><input name="maxUses" type="number" min="1" step="1" placeholder="Leave blank for unlimited">
  <label>Expires on (optional)</label><input name="expires" type="date">
  <div id="dme" class="nt er" style="margin-top:10px" hidden></div>
  <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px"><button type="button" class="bt" id="dcx">Cancel</button><button class="bt pr">Create discount</button></div></form></div></div>`;
}

RVX.discounts={
 html:()=>{
  const rows=st.list.map(d=>{const s=status(d);return `<tr><td><b>${esc(d.code)}</b></td><td>${d.percent}%</td><td>${d.minOrder?money(d.minOrder):'—'}</td><td>${d.used}${d.maxUses!=null?' / '+d.maxUses:''}</td><td>${money(d.discountGiven)}</td><td>${dt(d.expiresAt)}</td><td><b style="color:${s[1]}">${s[0]}</b></td><td>${canManage()?`<button class="bt" data-dt="${esc(d.code)}" data-on="${d.active?0:1}">${d.active?'Turn off':'Turn on'}</button> <button class="bt" data-dd="${esc(d.code)}">Delete</button>`:''}</td></tr>`}).join('');
  return head('Discounts','Create and manage discount codes for your store',canManage()?'<button class="bt pr" id="dad">+ Add discount</button>':'')+msgs()+
  `<div class="tw" style="overflow-x:auto">${!st.loaded?'<div class="em">Loading…</div>':st.list.length?`<table><thead><tr><th>Code</th><th>Discount</th><th>Min order</th><th>Used</th><th>Given off</th><th>Expires</th><th>Status</th><th></th></tr></thead><tbody>${rows}</tbody></table>`:'<div class="em">No discount codes yet. Click “Add discount” to create your first one.</div>'}</div>`+(st.open?form():'');
 },
 bind:(el,paint)=>{
  if(!st.loaded)load(paint);
  const g=id=>el.querySelector('#'+id);
  if(g('dad'))g('dad').onclick=()=>{st.open=true;st.err='';paint()};
  if(st.open){
    const close=()=>{st.open=false;paint()};
    g('dcx').onclick=close;g('dov').onclick=e=>{if(e.target.id=='dov')close()};
    g('dfm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),b=e.target.querySelector('button.pr'),me=g('dme');
      const ex=f.get('expires');b.disabled=true;me.hidden=true;
      try{const r=await A.call('/admin/discounts',{method:'POST',body:{code:f.get('code'),percent:f.get('percent'),minOrder:f.get('minOrder'),maxUses:f.get('maxUses'),expiresAt:ex?new Date(ex+'T23:59:59').getTime():null}});
        st.list=r.discounts||[];st.open=false;st.note='Discount “'+String(f.get('code')).toUpperCase().trim()+'” created.';paint()}
      catch(er){me.textContent=er.message;me.hidden=false;b.disabled=false}};
  }
  el.querySelectorAll('[data-dt]').forEach(b=>b.onclick=()=>act(paint,()=>A.call('/admin/discounts',{method:'PATCH',body:{code:b.dataset.dt,active:b.dataset.on=='1'}})));
  el.querySelectorAll('[data-dd]').forEach(b=>b.onclick=()=>{if(!confirm('Delete discount code "'+b.dataset.dd+'"? Past orders keep their record.'))return;act(paint,()=>A.call('/admin/discounts',{method:'DELETE',body:{code:b.dataset.dd}}))});
 }
};

RVX.marketing={
 html:()=>{
  const L=st.list,used=L.reduce((a,d)=>a+d.used,0),given=L.reduce((a,d)=>a+d.discountGiven,0),rev=L.reduce((a,d)=>a+d.revenue,0),live=L.filter(d=>status(d)[0]=='Active');
  const total=(typeof S!=='undefined'&&S.orders&&S.orders.length)||0,share=total?Math.round(used/total*100)+'%':'—';
  const kp=[['Active codes',live.length],['Orders using a code',used+(total?' ('+share+')':'')],['Discount given',money(given)],['Revenue from code orders',money(rev)]];
  const top=[...L].sort((a,b)=>b.used-a.used);
  return head('Marketing','See how your discount codes perform and share them with customers',canManage()?'<button class="bt pr" data-v="discounts">+ Add discount</button>':'')+msgs()+
  `<div class="kp">${kp.map(k=>`<div class="kc"><small>${k[0]}</small><b>${k[1]}</b></div>`).join('')}</div>`+
  `<div class="tw" style="padding:14px;margin-bottom:16px"><h3>Share a code</h3><p style="color:#6a5f5a;font-size:13px;margin:4px 0 10px">Copy a ready-made message and send it on WhatsApp, Instagram or SMS.</p>${!st.loaded?'<div class="em">Loading…</div>':live.length?live.map(d=>`<div style="display:flex;gap:10px;align-items:center;border-top:1px solid #eee;padding:10px 0;flex-wrap:wrap"><div style="flex:1;min-width:220px"><b>${esc(d.code)}</b> · ${d.percent}% off<small style="display:block;color:#6a5f5a">${esc(msg(d))}</small></div><button class="bt" data-cp="${esc(d.code)}">Copy message</button></div>`).join(''):'<div class="em">No active codes. Add a discount to start a campaign.</div>'}</div>`+
  `<div class="tw" style="overflow-x:auto"><h3 style="padding:12px 14px 0">Code performance</h3>${top.length?`<table><thead><tr><th>Code</th><th>Discount</th><th>Orders</th><th>Given off</th><th>Revenue</th><th>Status</th></tr></thead><tbody>${top.map(d=>{const s=status(d);return `<tr><td><b>${esc(d.code)}</b></td><td>${d.percent}%</td><td>${d.used}</td><td>${money(d.discountGiven)}</td><td>${money(d.revenue)}</td><td><b style="color:${s[1]}">${s[0]}</b></td></tr>`}).join('')}</tbody></table>`:'<div class="em">No data yet.</div>'}</div>`;
 },
 bind:(el,paint)=>{
  if(!st.loaded)load(paint);
  el.querySelectorAll('[data-cp]').forEach(b=>b.onclick=async()=>{
    const d=st.list.find(x=>x.code==b.dataset.cp);if(!d)return;
    try{await navigator.clipboard.writeText(msg(d));b.textContent='Copied ✓'}catch(e){prompt('Copy this message:',msg(d))}
    setTimeout(()=>{b.textContent='Copy message'},1800)});
 }
};
})();
