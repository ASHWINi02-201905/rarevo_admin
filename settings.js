/* Settings page: payment methods shown at store checkout + payment gateway status. Talks to /api/admin/settings. */
(function(){
const A=window.ADM;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const st={d:null,loading:false,err:'',note:''};
const INFO={'UPI':'Google Pay, PhonePe, Paytm, BHIM and any UPI app','Credit / debit card':'Visa, Mastercard, RuPay and Amex','Net banking':'All major Indian banks','Cash on delivery':'Customer pays when the order arrives'};
async function load(paint){if(st.loading)return;st.loading=true;st.err='';try{st.d=await A.call('/admin/settings')}catch(e){st.err=e.message}st.loading=false;paint()}
RVX.settings={
 html:()=>{
  const head=`<div class="hd2"><div><h2>Settings</h2><p>Choose which payment options customers see at checkout</p></div></div>`;
  if(!st.d)return head+(st.err?`<div class="nt er">${esc(st.err)}</div>`:'<div class="em">Loading…</div>');
  const p=st.d.payments,g=p.gateway;
  const gw=`<div class="cd"><div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap"><div style="flex:1;min-width:220px"><h3 style="margin:0 0 4px">Payment gateway · ${esc(g.provider)}</h3><p style="color:#6a5f5a;margin:0;font-size:14px">${g.connected?`Connected in <b>${g.mode=='live'?'LIVE':'TEST'}</b> mode · key ${esc(g.keyHint)}`:'Not connected yet. UPI, card and net banking stay hidden until it is connected.'}</p></div><span class="bdg ${g.connected?'gr':'or'}" style="background:${g.connected?'#e6f4ea;color:#1a7f37':'#fff3df;color:#9a5b00'}">${g.connected?'Connected':'Not connected'}</span></div>${g.connected?'':`<div class="nt" style="margin-top:14px;font-size:13px;line-height:1.6">To connect: create a Razorpay account, open <b>Settings → API Keys</b>, generate a key, and send the Key ID and Key Secret to your developer. They go into the server settings (<code>RAZORPAY_KEY_ID</code>, <code>RAZORPAY_KEY_SECRET</code>), never into this page.</div>`}</div>`;
  const rows=p.all.map(m=>{const on=p.enabled.includes(m),live=p.showing.includes(m),online=m!='Cash on delivery';
    return `<label class="pmr"><input type="checkbox" data-pm="${esc(m)}"${on?' checked':''}><div style="flex:1"><b>${esc(m)}</b><small>${esc(INFO[m]||'')}</small></div><span class="bdg" style="background:${live?'#e6f4ea;color:#1a7f37':'#f1eee8;color:#7a716c'}">${live?'Showing in store':on&&online&&!g.connected?'Waiting for gateway':'Hidden'}</span></label>`}).join('');
  return head+gw+`<div class="cd" style="margin-top:16px"><h3 style="margin:0 0 4px">Payment methods at checkout</h3><p style="color:#6a5f5a;margin:0 0 12px;font-size:14px">Tick what customers may use. At least one must stay on.</p>${rows}<div style="display:flex;gap:10px;align-items:center;margin-top:14px"><button class="bt pr" id="pms">Save payment methods</button>${st.note?`<span style="color:#1a7f37">${esc(st.note)}</span>`:''}${st.err?`<span style="color:#a11">${esc(st.err)}</span>`:''}</div></div>`;
 },
 bind:(el,paint)=>{
  if(!st.d&&!st.loading&&!st.err)load(paint);
  const b=el.querySelector('#pms');if(b)b.onclick=async()=>{const en=[...el.querySelectorAll('[data-pm]')].filter(i=>i.checked).map(i=>i.dataset.pm);st.note='';st.err='';b.disabled=true;
    try{st.d=await A.call('/admin/settings',{method:'PUT',body:{payments:{enabled:en}}});st.note='✓ Saved. The store shows the new options now.'}catch(e){st.err=e.message}paint()};
 }
};
})();
