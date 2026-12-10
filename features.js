/* Orders filters, Payments and Analytics. Uses only data already returned by GET /admin/orders. */
(function(){
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'₹'+Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:2});
const day=t=>{const d=new Date(t);return isNaN(d)?'':new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const lab=s=>String(s||'—').replace(/_/g,' ').replace(/^./,c=>c.toUpperCase());
const ST=['pending_payment','placed','processing','shipped','delivered','cancelled'],PS=['pending','paid','cod','failed','refunded','refund_due'];
/* Negotiation: list price vs agreed price. Shared by Orders, Payments and Customers (window.RVNeg). */
const nd=o=>+o.negotiationDiscount||0;
const listOf=o=>o.listTotal!=null?+o.listTotal:(+o.total||0)+nd(o);
const pctOf=o=>{const l=listOf(o);return l>0?Math.round(nd(o)/l*1000)/10:0};
const counted=o=>o.status!='cancelled'&&o.status!='pending_payment';
window.RVNeg={nd,listOf,pctOf,counted};
const priceHtml=o=>nd(o)>0?`<s style="color:#8a7f7a">${money(listOf(o))}</s> <b>${money(o.total)}</b><small style="color:#6b1e3a">Negotiated −${money(nd(o))} (${pctOf(o)}% off)</small>`:money(o.total);
const itemHtml=i=>esc(i.name)+' ×'+esc(i.qty)+(i.size?' ('+esc(i.size)+')':'')+(i.listPrice&&+i.listPrice!=+i.price?` <span style="color:#6b1e3a">${money(i.listPrice)} → ${money(i.price)}</span>`:'');
const f={q:'',st:'',ps:'',from:'',to:'',min:'',max:'',neg:''};
const list=()=>S.orders.filter(o=>{const d=day(o.createdAt),t=+o.total||0,q=f.q.trim().toLowerCase();
  return(!q||[o.id,o.customerName,o.customerEmail,o.gatewayPaymentId].join(' ').toLowerCase().includes(q))&&(!f.st||o.status==f.st)&&(!f.ps||o.paymentStatus==f.ps)&&(!f.from||d>=f.from)&&(!f.to||d<=f.to)&&(f.min===''||t>=+f.min)&&(f.max===''||t<=+f.max)&&(!f.neg||nd(o)>0)});
function csv(name,rows){
  const cell=v=>{let s=String(v==null?'':v);if(/^[=+\-@\t\r]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'};
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\n')],{type:'text/csv'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
const exportOrders=n=>csv(n,[['Order','Date','Customer','Email','Total','Payment method','Payment status','Order status','Gateway reference','Source','List total','Negotiated discount','Negotiation note']].concat(list().map(o=>[o.id,day(o.createdAt),o.customerName,o.customerEmail,o.total,o.payment,o.paymentStatus,o.status,o.gatewayPaymentId,o.source=='admin'?(o.channel||'admin'):'website',o.listTotal==null?'':o.listTotal,o.negotiationDiscount||0,o.negotiationNote||''])));
function print(o,slip){
  const w=window.open('','_blank');if(!w)return alert('Allow pop-ups to print.');
  const s=o.shipping||{};
  w.document.write(`<title>${slip?'Packing slip':'Order summary'} ${esc(o.id)}</title><body style="font:14px sans-serif;padding:24px"><h2>RAREVO ${slip?'packing slip':'order summary'}</h2><p>Order ${esc(o.id)}, ${day(o.createdAt)}</p><p>${esc(o.customerName)}<br>${esc(s.address)} ${esc(s.city)} ${esc(s.pin)}<br>${esc(s.phone)}</p><table border="1" cellpadding="6" style="border-collapse:collapse;width:100%"><tr><th>Item</th><th>Size</th><th>Qty</th></tr>${(o.items||[]).map(i=>`<tr><td>${esc(i.name)}</td><td>${esc(i.size)}</td><td>${esc(i.qty)}</td></tr>`).join('')}</table>${slip?'':`<p>Discount: ${money(o.discount)}${o.negotiationDiscount>0?' (includes negotiated discount '+money(o.negotiationDiscount)+')':''}<br><b>Total: ${money(o.total)}</b><br>Payment: ${esc(o.payment)} (${esc(lab(o.paymentStatus))})</p>`}`);
  w.document.close();w.print();
}
const opts=(a,v,all)=>`<option value="">${all}</option>`+a.map(x=>`<option value="${x}"${x==v?' selected':''}>${lab(x)}</option>`).join('');
const head=(t,p)=>`<div class="hd2"><div><h2>${t}</h2><p>${p}</p></div><button class="bt" id="xx">Export CSV</button></div>`;
const inp=(k,type,l)=>`<label>${l}<input data-f="${k}" type="${type}" value="${esc(f[k])}"></label>`;
const RG=[['1','Today'],['7','7 days'],['30','30 days'],['90','90 days'],['','All time']];
const ymd=d=>{const z=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate())};
const rgOf=n=>{const d=new Date();d.setDate(d.getDate()-(+n-1));return ymd(d)};
const curRg=()=>f.to?'x':(RG.find(r=>(r[0]?rgOf(r[0]):'')==f.from)||['x'])[0];
const rgHtml=()=>`<div class="rgs">${RG.map(r=>`<button class="rg${curRg()==r[0]?' on':''}" data-rg="${r[0]}">${r[1]}</button>`).join('')}</div>`;
const filters=()=>`${rgHtml()}<div class="fx">${inp('q','search','Search')}<label>Payment<select data-f="ps">${opts(PS,f.ps,'All')}</select></label>${inp('from','date','From')}${inp('to','date','To')}${inp('min','number','Min ₹')}${inp('max','number','Max ₹')}<label>Negotiated<select data-f="neg"><option value="">All orders</option><option value="1"${f.neg?' selected':''}>Negotiated only</option></select></label><button class="bt" id="clr">Clear</button></div>`;
const select=(attr,o,a,v)=>`<select ${attr}="${esc(o.id)}">${a.map(s=>`<option value="${s}"${s==v?' selected':''}>${lab(s)}</option>`).join('')}</select>`;
const table=(h,rows)=>`<div class="tw" style="overflow-x:auto">${rows.length?`<table><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`:'<div class="em">Nothing matches these filters.</div>'}</div>`;
const negStrip=()=>{const L=list().filter(counted),n=L.filter(o=>nd(o)>0);if(!n.length)return'';const off=n.reduce((a,o)=>a+nd(o),0);return`<div class="kp"><div class="kc"><small>Negotiated orders in this view</small><b>${n.length}</b><span>of ${L.length} orders</span></div><div class="kc"><small>Given off through negotiation</small><b>−${money(off)}</b><span>${money(L.reduce((a,o)=>a+listOf(o),0))} at list price</span></div></div>`};
function bind(el,paint,name){
  el.querySelectorAll('[data-f]').forEach(i=>i.onchange=()=>{f[i.dataset.f]=i.value;paint()});
  el.querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>{f.st=b.dataset.st;paint()});
  el.querySelectorAll('[data-rg]').forEach(b=>b.onclick=()=>{f.from=b.dataset.rg?rgOf(b.dataset.rg):'';f.to='';paint()});
  el.querySelectorAll('[data-print]').forEach(b=>b.onclick=()=>print(S.orders.find(o=>String(o.id)==b.dataset.print),b.dataset.slip=='1'));
  const c=el.querySelector('#clr');if(c)c.onclick=()=>{for(const k in f)f[k]='';paint()};
  el.querySelector('#xx').onclick=()=>exportOrders(name);
}
window.RVX={
 orders:{html:()=>head('Orders','Filter, update and print orders')+`<div class="tb2" style="flex-wrap:wrap">${['',...ST].map(s=>`<button data-st="${s}" class="${f.st==s?'on':''}">${s?lab(s):'All'}</button>`).join('')}</div>`+filters()+negStrip()+table(['Order','Customer','Items','Total','Payment','Status','Print'],list().map(o=>{const s=o.shipping||{};return`<tr><td><b>#${esc(o.id)}</b><small>${day(o.createdAt)}</small><small>${o.source=='admin'?({whatsapp:'WhatsApp order',phone:'Phone order',walkin:'Walk-in'}[o.channel]||'Admin cart'):'Website'}</small></td><td>${esc(o.customerName)}<small>${esc(o.customerEmail)}</small><small>${esc(s.phone)} ${esc(s.address)} ${esc(s.city)} ${esc(s.pin)}</small></td><td>${(o.items||[]).map(itemHtml).join('<br>')}</td><td>${priceHtml(o)}${nd(o)>0?`${o.negotiationNote?`<small>“${esc(o.negotiationNote)}”</small>`:''}${o.negotiatedBy?`<small>agreed by ${esc(o.negotiatedBy)}</small>`:''}`:''}</td><td>${esc(o.payment)}${select('data-p',o,PS,o.paymentStatus)}${o.hasProof?`<button class="bt" data-proof="${esc(o.id)}" style="margin-top:6px">View payment proof</button>`:''}</td><td>${select('data-o',o,ST,o.status)}</td><td><button class="bt" data-print="${esc(o.id)}">Summary</button> <button class="bt" data-print="${esc(o.id)}" data-slip="1">Packing slip</button></td></tr>`})),bind:(e,p)=>bind(e,p,'rarevo-orders.csv')},
 payments:{html:()=>{f.st='';const L=list().filter(counted),sl=L.reduce((a,o)=>a+listOf(o),0),sf=L.reduce((a,o)=>a+(+o.total||0),0);
   return head('Payments','Payment status recorded on each order')+filters()+`<div class="kp">${[['Value at list price',money(sl)],['Negotiated off','−'+money(sl-sf)],['Amount after negotiation',money(sf)]].map(k=>`<div class="kc"><small>${k[0]}</small><b>${k[1]}</b></div>`).join('')}</div>`+table(['Order','Date','Customer','Method','List price','Negotiated','Amount','Status','Gateway reference'],list().map(o=>`<tr><td>#${esc(o.id)}</td><td>${day(o.createdAt)}</td><td>${esc(o.customerName)}</td><td>${esc(o.payment)}</td><td>${money(listOf(o))}</td><td>${nd(o)>0?`<span style="color:#6b1e3a">−${money(nd(o))} (${pctOf(o)}%)</span>${o.negotiationNote?`<small>“${esc(o.negotiationNote)}”</small>`:''}`:'—'}</td><td><b>${money(o.total)}</b></td><td>${esc(lab(o.paymentStatus))}</td><td>${esc(o.gatewayPaymentId||'—')}</td></tr>`))},bind:(e,p)=>bind(e,p,'rarevo-payments.csv')},
 analytics:{html:()=>{
   f.st=f.ps=f.q=f.min=f.max=f.neg='';
   const o=list().filter(x=>x.status!='cancelled'&&x.status!='pending_payment'),total=o.reduce((a,x)=>a+(+x.total||0),0),days={},items={};
   o.forEach(x=>{const d=day(x.createdAt);days[d]=(days[d]||0)+(+x.total||0);(x.items||[]).forEach(i=>items[i.name]=(items[i.name]||0)+(+i.qty||0))});
   const d=Object.keys(days).sort().slice(-30),max=Math.max(1,...d.map(k=>days[k]));
   return head('Analytics','Order value excludes cancelled and unpaid-checkout orders')+rgHtml()+`<div class="fx">${inp('from','date','From')}${inp('to','date','To')}<button class="bt" id="clr">Clear</button></div><div class="kp">${[['Order value',money(total)],['Orders',o.length],['Average order value',money(o.length?total/o.length:0)]].map(k=>`<div class="kc"><small>${k[0]}</small><b>${k[1]}</b></div>`).join('')}</div><div class="tw" style="padding:14px;margin-bottom:16px"><h3>Daily order value (last 30 days with orders)</h3>${d.length?`<div class="bars">${d.map(k=>`<i style="height:${days[k]/max*100}%" title="${k}: ${money(days[k])}"></i>`).join('')}</div><small>${d[0]} to ${d[d.length-1]}</small>`:'<div class="em">No orders in this range.</div>'}</div>`+table(['Top products','Units'],Object.entries(items).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([n,q])=>`<tr><td>${esc(n)}</td><td>${q}</td></tr>`))},bind:(e,p)=>bind(e,p,'rarevo-analytics-orders.csv')}
};
/* Payment proof viewer: loads the customer's uploaded screenshot (staff only) and shows it in an overlay. */
document.addEventListener('click',async e=>{
  const b=e.target.closest&&e.target.closest('[data-proof]');if(!b)return;
  const id=b.dataset.proof,txt=b.textContent;b.disabled=true;b.textContent='Loading…';
  try{
    const r=await ADM.call('/admin/orders/'+encodeURIComponent(id)+'/proof');
    const o=(typeof S!=='undefined'&&S.orders||[]).find(x=>String(x.id)==id)||{};
    const ov=document.createElement('div');
    ov.style.cssText='position:fixed;inset:0;background:rgba(20,12,16,.78);z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px';
    ov.innerHTML=`<div style="background:#fff;border-radius:12px;max-width:560px;width:100%;max-height:92vh;display:flex;flex-direction:column;overflow:hidden"><div style="padding:14px 18px;border-bottom:1px solid #e5ddd0;display:flex;justify-content:space-between;gap:12px;align-items:center"><div><b>Payment proof · #${esc(id)}</b><div style="font-size:13px;color:#6b5b5f">${esc(o.customerName||'')}${o.total!=null?' · '+money(o.total):''}${o.paymentStatus?' · payment '+esc(lab(o.paymentStatus)).toLowerCase():''}</div></div><button class="bt" id="pvx">Close</button></div><div style="overflow:auto;padding:12px;background:#f4efe7;text-align:center"><img alt="Payment proof" style="max-width:100%;border-radius:6px"></div><div style="padding:12px 18px;border-top:1px solid #e5ddd0;font-size:13px;color:#6b5b5f;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><span>Check the amount and reference, then set Payment to Paid on the order.</span><a id="pvd" download="payment-proof-${esc(id)}.jpg" style="color:#6b1e3a;text-decoration:underline">Download</a></div></div>`;
    ov.querySelector('img').src=r.proof;ov.querySelector('#pvd').href=r.proof;
    const close=()=>ov.remove();
    ov.onclick=ev=>{if(ev.target===ov)close()};ov.querySelector('#pvx').onclick=close;
    document.body.appendChild(ov);
  }catch(er){alert(er.message)}
  b.disabled=false;b.textContent=txt;
});
})();
