/* RAREVO admin panel - talks to the RAREVO backend through api.js */
(function(){
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'₹'+Number(n||0).toLocaleString('en-IN');
const A=window.ADM;
let authView='login',resetTok=(/^#reset=([a-f0-9]{64})$/.exec(location.hash)||[])[1]||'',adminInfo=null,pwOpen=false,rows=[],isAdm=false,ready=false,loadErr='',view='home',tab='all',q='',cat='All',mode='list',sel=new Set(),modal=null,shown=25,note='';
let CATROWS=[],catOpen=false,catNote='',gq='';
let ac=[],acust={},apay='Cash',apaid=true,aq='',anote='';
let negOK=null;   // does the server support negotiated orders yet? (null = not checked)
const ONLINE=['UPI','Credit / debit card','Net banking'];   // these payments need a payment proof before the order can be placed
let aproof={data:'',name:'',err:'',busy:false};   // optional payment proof image for the admin cart
let anp={},aextra='',angnote='',achan='whatsapp';   // negotiation: agreed unit prices, extra discount, note; order channel
async function load(){
  loadErr='';connErr=null;
  if(!A.token()){isAdm=false;ready=true;return}
  try{
    adminInfo=(await A.call('/admin/me')).admin;isAdm=true;
    if(negOK===null&&(adminInfo.permissions||[]).includes('orders.write'))A.call('/admin/push').then(()=>{negOK=true;if(view=='cart')paint()}).catch(e=>{negOK=e.status==404?false:true;if(view=='cart')paint()});
    if(adminInfo.mustChange){ready=true;return}
    const get=async(perm,path,key)=>{if(!can(perm))return [];try{return (await A.call(path))[key]}catch(e){if(e.status==401)throw e;errs.push(key+': '+e.message);return []}};
    const errs=[];stats=null;
    [rows,S.orders,S.users,CATROWS]=await Promise.all([get('products.read','/admin/products','products'),get('orders.read','/admin/orders','orders'),get('customers.read','/admin/customers','customers'),get('categories.read','/admin/categories','categories')]);
    if(can('stats.read'))try{const r=await A.call('/admin/stats');stats=r.stats||r}catch(e){if(e.status==401)throw e;errs.push('statistics: '+e.message)}
    loadErr=errs.join(' · ');
  }catch(e){isAdm=false;loadErr=e.message;if(e.status==401)A.setToken('');else connErr=e}
  ready=true;
}
let stats=null,connErr=null;
const can=p=>!!(adminInfo&&(adminInfo.permissions||[]).includes(p));
const NEED={orders:['orders.read'],cart:['orders.write','products.read'],products:['products.read'],add:['products.write','uploads.write'],inventory:['products.read'],customers:['customers.read'],payments:['orders.read'],analytics:['orders.read'],visitors:['customers.read'],discounts:['discounts.read'],marketing:['discounts.read'],admins:['admins.manage'],audit:['admins.manage'],settings:['settings.manage']};
const allowed=v=>(NEED[v]||[]).every(can);
function dashView(){
  const first=esc(((adminInfo&&adminInfo.name)||'there').split(' ')[0]);
  const ok=S.orders.filter(o=>o.status!='cancelled'&&o.status!='pending_payment'),rev=ok.reduce((a,o)=>a+(+o.total||0),0),tot=S.orders.length;
  const fr=f=>tot?S.orders.filter(f).length/tot:0;
  const ring=(r,p,c)=>{const L=+(2*Math.PI*r).toFixed(1);return `<circle cx="85" cy="85" r="${r}" class="trk"/><circle cx="85" cy="85" r="${r}" class="arc" stroke="${c}" style="--c:${L};--p:${p.toFixed(3)}"/>`};
  const d=fr(o=>o.status=='delivered'),p=fr(o=>['placed','processing','shipped'].includes(o.status)),x=fr(o=>o.status=='cancelled');
  const T=[['Add your first product',rows.length>0,'add'],['Create a category',CATROWS.length>0,'products'],['Connect visitor tracking',!!(window.RVV&&RVV.state.ok),'visitors'],['Get your first customer',S.users.length>0,'customers'],['Receive your first order',S.orders.length>0,'orders']];
  const done=T.filter(t=>t[1]).length,pct=Math.round(done/T.length*100);
  const st=(c,n,l,s,f)=>`<div class="c c3 st ${c}"><b data-count="${n}" data-fmt="${f||''}">0</b><small>${l}</small><span>${s}</span></div>`;
  const rl=(t,a,f,e)=>`<div class="c c6 rl"><h3>${t}</h3>${a.length?a.map(y=>`<p>${f(y)}</p>`).join(''):`<div class="em">${e}</div>`}</div>`;
  let h=`<div class="hello"><div><h1>Hello ${first}</h1><p>Here is your store today</p></div></div><div class="hg">`;
  if(allowed('visitors'))h+=`<div class="c c4 live"><small><i class="dot"></i>Visitors online now</small><b class="big" data-live="online">—</b><div class="stack" data-live="avatars"></div><p data-live="note">Tracker not connected</p><button class="bt" data-v="visitors" style="margin-top:12px">VIEW ALL</button></div>`;
  h+=`<div class="c c4"><h3>Orders</h3><div class="rg"><svg viewBox="0 0 170 170">${ring(74,d,'#8fc9a8')+ring(60,p,'#d3ec74')+ring(46,x,'#e0a3c4')}</svg></div><div class="rc"><b data-count="${tot}">0</b><small>ORDERS</small></div><div class="lg"><span style="--k:#8fc9a8">${Math.round(d*100)}% Delivered</span><span style="--k:#d3ec74">${Math.round(p*100)}% Active</span><span style="--k:#e0a3c4">${Math.round(x*100)}% Cancelled</span></div></div>`;
  h+=`<div class="c c4 tasks"><div class="top"><h3>Setup tasks</h3><b data-count="${pct}">0</b></div><div class="bar"><i style="--w:${pct}%"></i></div>${T.map(t=>`<${allowed(t[2])?'button data-v="'+t[2]+'"':'div'} class="tk${t[1]?' dn':''}">${t[0]}<em>${t[1]?'✓':''}</em></${allowed(t[2])?'button':'div'}>`).join('')}</div>`;
  h+=st('s1',rows.filter(r=>r.status=='published').length,'Products live',rows.length+' in catalogue')+st('s2',S.orders.length,'Orders',S.orders.filter(o=>o.status=='placed').length+' new')+st('s3',rev,'Revenue','Excludes cancelled','money')+st('s4',S.users.length,'Customers','Registered accounts');
  if(can('orders.read'))h+=rl('Recent orders',[...S.orders].sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).slice(0,5),o=>`<span>#${esc(o.id)} · ${esc(o.customerName)}</span><b>${money(o.total)}</b>`,'No orders yet.');
  if(can('products.read'))h+=rl('Stock alerts',rows.filter(r=>r.stock!=null&&r.stock<=5),r=>`<span>${esc(r.name)}</span><b>${r.stock===0?'Out':r.stock+' left'}</b>`,'No products yet. Add one to start selling.');
  return h+'</div><div class="qk">'+NAV.filter(n=>NEED[n[0]]&&allowed(n[0])).map(n=>`<button class="bt" data-v="${n[0]}">${n[1]}</button>`).join('')+'</div>';
}
function invView(){
  const w=can('products.write');
  return `<div class="hd2"><div><h2>Inventory</h2><p>Current stock. A blank value means unlimited (untracked).</p></div></div><div class="tw" style="overflow-x:auto"><table><thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Status</th><th>Stock</th></tr></thead><tbody>${rows.map(r=>`<tr><td><b>${esc(r.name)}</b></td><td>${esc(r.sku||'—')}</td><td>${esc(r.category)}</td><td>${esc(r.status)}</td><td>${w?`<input type="number" min="0" step="1" style="width:90px" data-stock="${esc(r.id)}" value="${r.stock==null?'':r.stock}" placeholder="Unlimited" aria-label="Stock for ${esc(r.name)}"> <button class="bt" data-save="${esc(r.id)}">Save</button>`:r.stock==null?'Unlimited':r.stock} ${r.stock===0?'<span class="bdg os">Out of stock</span>':r.stock>0&&r.stock<=5?'<span class="bdg os">Low</span>':''}</td></tr>`).join('')}</tbody></table>${rows.length?'':'<div class="em">No products yet.</div>'}</div>`;
}
const fmtD=t=>t?new Date(t).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'}):'—';
function model(){
  return rows.map(r=>({k:r.id,id:'RV'+r.id.replace(/\D/g,'').padStart(4,'0'),n:r.name,c:r.category,img:A.img(r.images[0]),p:r.price,mrp:r.mrp||r.price,stock:r.stock,status:r.status,date:fmtD(r.createdAt),oos:r.stock===0,raw:r}));
}
function filtered(){
  const s=q.trim().toLowerCase();
  return model().filter(r=>(tab=='all'||(tab=='active'&&r.status=='published')||(tab=='drafts'&&r.status=='draft')||(tab=='archived'&&r.status=='archived'))&&(cat=='All'||r.c==cat)&&(!s||r.n.toLowerCase().includes(s)||r.id.toLowerCase().includes(s)||String(r.raw.sku||'').toLowerCase().includes(s)));
}
const NAV=[['home','Home'],['visitors','Visitors'],['orders','Orders'],['cart','Cart'],['products','Products'],['inventory','Inventory'],['customers','Customers'],['payments','Payments'],['finances','Finances'],['analytics','Analytics'],['marketing','Marketing'],['discounts','Discounts'],['admins','Admins'],['audit','Audit log'],['settings','Settings']];
const IC=k=>(window.ICO&&ICO[k])||'';
const CH=[['store','Online Store']];
function side(){return `<aside class="sb2"><div class="br"><i></i>RAREVO</div><div class="glb">MAIN</div>${NAV.filter(n=>allowed(n[0])).map(n=>`<button class="nv${view==n[0]||(view=='add'&&n[0]=='products')?' on':''}" data-v="${n[0]}"><span>${IC(n[0])}</span>${n[1]}${n[0]=='orders'&&S.orders.length?`<em>${S.orders.length}</em>`:''}${n[0]=='visitors'?'<em class="lv" data-live="badge" hidden></em>':''}${n[0]=='cart'&&ac.length?`<em>${ac.reduce((a,x)=>a+x.q,0)}</em>`:''}</button>`).join('')}<div class="glb">SALES CHANNELS</div>${CH.map(n=>`<button class="nv" data-v="ch-${n[0]}"><span>${IC('store')}</span>${n[1]}</button>`).join('')}</aside>`}
function kpis(){
  if(!can('stats.read'))return '';
  const m=model(),rev=S.orders.filter(o=>o.status!='cancelled'&&o.status!='pending_payment').reduce((a,o)=>a+(+o.total||0),0);
  return `<div class="kp"><div class="kc"><small>Total products</small><b>${m.length}</b><span>${rows.filter(r=>r.status=='published').length} published</span></div><div class="kc"><small>Total revenue</small><b>${money(rev)}</b><span>Excludes cancelled orders</span></div><div class="kc"><small>Total orders</small><b>${S.orders.length}</b><span>${S.orders.filter(o=>o.status=='placed').length} new</span></div><div class="kc"><small>Customers</small><b>${S.users.length}</b><span>Registered accounts</span></div></div>`;
}
function badge(r){
  if(r.status=='draft')return '<span class="bdg dr">Draft</span>';
  if(r.status=='archived')return '<span class="bdg ar">Archived</span>';
  if(r.oos)return '<span class="bdg os">Out of stock</span>';
  const low=r.stock!=null&&r.stock>0&&r.stock<=5?' <span class="bdg os">Low: '+r.stock+'</span>':'';
  return '<span class="bdg pu">Published</span>'+(r.raw.bestSeller?' <span class="bdg pu">★ Best seller</span>':'')+low;
}
function tableHtml(){
  const f=filtered(),v=f.slice(0,shown);
  if(!f.length)return '<div class="em">No products match your search.</div>';
  let h;
  if(mode=='grid'){
    h='<div class="gd">'+v.map(r=>`<div class="gc"><input class="chk" type="checkbox" data-k="${esc(r.k)}" ${sel.has(r.k)?'checked':''}><img src="${esc(r.img)}" alt="" loading="lazy"><b>${esc(r.n)}</b><small style="color:#8a7f7a">${esc(r.c)} · ${money(r.p)}</small><div style="margin-top:6px">${badge(r)}</div></div>`).join('')+'</div>';
  }else{
    h=`<table><thead><tr><th style="width:40px"><input type="checkbox" id="sa" ${v.length&&v.every(r=>sel.has(r.k))?'checked':''}></th><th>Product name</th><th>ID &amp; create date</th><th>Price</th><th>Stock</th><th>Status</th></tr></thead><tbody>`+v.map(r=>`<tr class="${sel.has(r.k)?'sl2':''}"><td><input type="checkbox" data-k="${esc(r.k)}" ${sel.has(r.k)?'checked':''}></td><td><div class="pn"><img src="${esc(r.img)}" alt="" loading="lazy"><div>${esc(r.n)}<small>${esc(r.c)}</small></div></div></td><td><b>#${esc(r.id)}</b><small>${esc(r.date)}</small></td><td><b>${money(r.mrp||r.p)}</b><small>Sell price ${money(r.p)}</small></td><td>${r.stock==null?'—':Number(r.stock).toLocaleString('en-IN')}</td><td>${badge(r)}</td></tr>`).join('')+'</tbody></table>';
  }
  if(f.length>shown)h+=`<div class="more"><button class="bt" id="mr">Show more (${f.length-shown} left)</button></div>`;
  return h;
}
function bulkHtml(){
  if(!sel.size)return '';
  if(note=='confirm')return `<div class="sn">Delete ${sel.size} product${sel.size>1?'s':''}? This cannot be undone.<button class="bt pr" id="bdy">Yes, delete</button><button class="bt" id="bdn">Cancel</button></div>`;
  const all=filtered(),more=all.length>sel.size&&all.slice(0,shown).every(r=>sel.has(r.k));
  const w=can('products.write');
  return `<div class="sn" style="flex-wrap:wrap;gap:8px"><b>${sel.size} selected</b>${more?`<button class="bt" id="bsa">Select all ${all.length} matching</button>`:''}<button class="bt" id="bex">Export</button>${w?`<button class="bt" id="bed">Edit info</button>
  <span style="display:inline-flex;gap:4px;align-items:center"><select id="bcat" aria-label="New category"><option value="">Change category…</option>${CATOPT('')}</select><button class="bt" id="bca">Apply</button></span>
  <span style="display:inline-flex;gap:4px;align-items:center"><select id="bact" aria-label="Bulk action"><option value="">More actions…</option><option value="st:published">Publish</option><option value="st:draft">Move to draft</option><option value="st:archived">Archive</option><option value="bs:1">★ Mark best seller</option><option value="bs:0">Remove best seller</option><option value="nw:1">Mark new arrival</option><option value="nw:0">Remove new arrival</option><option value="tr:1">Mark trending</option><option value="tr:0">Remove trending</option></select><button class="bt" id="bgo">Apply</button></span>
  <button class="bt" id="bde">Delete</button>`:''}<button class="bt" id="bcl" aria-label="Clear selection">✕</button>${note&&note!='confirm'?`<span style="color:${/^✓/.test(note)?'#1a7f37':'#a11'};font-size:12px">${esc(note)}</span>`:''}</div>`;
}
function modalHtml(){
  if(!modal)return '';
  const r=modal.raw||{},ed=!!modal.raw;
  return `<div class="ov" id="ov"><div class="md"><h3 style="font:700 20px 'DM Sans',sans-serif">${ed?'Edit product':'Add product'}</h3><form id="pf"><label>Product name</label><input name="n" required maxlength="120" value="${esc(r.name||'')}"><div class="g3"><div><label>Category <a href="#" data-newcat style="font-size:12px;margin-left:6px">+ New category</a></label><select name="c">${CATOPT(r.category)}</select></div><div><label>Sale price (₹)</label><input name="p" type="number" min="1" required value="${esc(r.price||'')}"></div><div><label>MRP (₹)</label><input name="mrp" type="number" min="1" value="${esc(r.mrp||'')}"></div></div><div class="g3"><div><label>Stock</label><input name="stock" type="number" min="0" value="${esc(r.stock==null?'':r.stock)}"></div><div><label>Status</label><select name="status"><option value="published"${(r.status||'published')=='published'?' selected':''}>Published</option><option value="draft"${r.status=='draft'?' selected':''}>Draft</option><option value="archived"${r.status=='archived'?' selected':''}>Archived</option></select></div><div><label>“New” tag</label><select name="new"><option value="1"${r.isNew===false?'':' selected'}>Show</option><option value="0"${r.isNew===false?' selected':''}>Hide</option></select></div></div><div class="g3"><div><label>Best seller</label><select name="bs"><option value="0">No</option><option value="1"${r.bestSeller?' selected':''}>Yes — show in Bestsellers</option></select></div><div><label>Trending</label><select name="tr"><option value="0">No</option><option value="1"${r.trending?' selected':''}>Yes — show in Trending</option></select></div><div><label>SKU</label><input name="sku" maxlength="40" value="${esc(r.sku||'')}"></div></div><label>Description</label><textarea name="d" rows="4" maxlength="8000" style="width:100%">${esc((r.description||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim())}</textarea>${ed&&r.images&&r.images.length?`<label>Current photos (tick to remove)</label><div style="display:flex;gap:8px;flex-wrap:wrap">${r.images.map((u,i)=>`<label style="width:72px;font-size:11px"><img src="${esc(A.img(u))}" style="width:72px;height:72px;object-fit:cover;border-radius:6px"><input type="checkbox" name="rm" value="${i}"> remove</label>`).join('')}</div>`:''}<label>${ed?'Replace main photo (optional)':'Product photo'}</label><input name="img" type="file" accept="image/*"${ed?'':' required'}><label>Add more photos (optional, up to 4)</label><input name="more" type="file" accept="image/*" multiple><div class="nt" id="pm"></div><div style="display:flex;gap:10px;justify-content:flex-end;margin-top:14px"><button type="button" class="bt" id="pc">Cancel</button><button class="bt pr" id="ps">${ed?'Save changes':'Add product'}</button></div></form></div></div>`;
}
function pmsg(t,bad){const m=document.getElementById('pm');if(m){m.className='nt '+(bad?'er':'ok');m.textContent=t}}
async function saveProduct(e){
  e.preventDefault();const fd=new FormData(e.target),btn=document.getElementById('ps'),file=fd.get('img'),ed=modal&&modal.raw;
  btn.disabled=true;pmsg('Saving…');
  try{
    let images=ed?ed.images.slice():[];
    const rm=new Set(fd.getAll('rm').map(Number));images=images.filter((u,i)=>!rm.has(i));
    if(file&&file.size)images=[await A.upload(file)].concat(rm.has(0)?images:images.slice(1));
    for(const x of fd.getAll('more').filter(f=>f&&f.size).slice(0,4))images.push(await A.upload(x));
    if(!images.length)throw new Error('A product needs at least one photo');
    const stock=fd.get('stock')===''?null:Number(fd.get('stock'));
    const body={name:String(fd.get('n')).trim(),category:fd.get('c'),price:Number(fd.get('p')),mrp:Number(fd.get('mrp'))||0,stock,status:fd.get('status'),isNew:fd.get('new')=='1',bestSeller:fd.get('bs')=='1',trending:fd.get('tr')=='1',description:String(fd.get('d')||'').trim(),sku:String(fd.get('sku')||'').trim(),images};
    if(ed)await A.call('/admin/products/'+ed.id,{method:'PUT',body});else await A.call('/admin/products',{method:'POST',body});
    modal=null;await load();paint();
  }catch(err){pmsg('Could not save: '+err.message,1);btn.disabled=false}
}
async function csv(list){
  const q2=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
  const t=['ID,Name,Category,MRP,Sell price,Stock,Status'].concat(list.map(r=>[r.id,r.n,r.c,r.mrp,r.p,r.stock==null?'':r.stock,r.status].map(q2).join(','))).join('\n');
  const a=document.createElement('a'),u=URL.createObjectURL(new Blob([t],{type:'text/csv'}));
  a.href=u;a.download='rarevo-products.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);
}
function fill(){
  const t=document.getElementById('tbl'),b=document.getElementById('bulk');if(t)t.innerHTML=tableHtml();if(b)b.innerHTML=bulkHtml();
  document.querySelectorAll('#tbl [data-k]').forEach(c=>c.onchange=()=>{c.checked?sel.add(c.dataset.k):sel.delete(c.dataset.k);note='';fill()});
  const sa=document.getElementById('sa');if(sa)sa.onchange=()=>{filtered().slice(0,shown).forEach(r=>sa.checked?sel.add(r.k):sel.delete(r.k));note='';fill()};
  const mr=document.getElementById('mr');if(mr)mr.onclick=()=>{shown+=25;fill()};
  const g=id=>document.getElementById(id);
  if(g('bcl'))g('bcl').onclick=()=>{sel.clear();note='';fill()};
  if(g('bex'))g('bex').onclick=()=>csv(model().filter(r=>sel.has(r.k)));
  if(g('bed'))g('bed').onclick=()=>{const ks=[...sel];const r=ks.length==1&&rows.find(x=>x.id==ks[0]);if(r){modal={raw:r};paint()}else{note='Select one product to edit.';fill()}};
  // bulk changes: one request for all selected products
  const bulk=async(set,label)=>{const n=sel.size;try{const r=await A.call('/admin/products/bulk',{method:'POST',body:{ids:[...sel],set}});await load();const u=r&&r.updated!=null?r.updated:n;note='✓ '+label+' · '+u+' product'+(u==1?'':'s');paint()}catch(err){note='Update failed: '+err.message;fill()}};
  if(g('bsa'))g('bsa').onclick=()=>{filtered().forEach(r=>sel.add(r.k));note='';fill()};
  if(g('bca'))g('bca').onclick=()=>{const c=g('bcat').value;if(!c){note='Choose a category first.';fill();return}bulk({category:c},'Moved to '+c)};
  if(g('bgo'))g('bgo').onclick=()=>{const v=g('bact').value;if(!v){note='Choose an action first.';fill();return}const [k,x]=v.split(':'),lab=g('bact').selectedOptions[0].textContent;
    bulk(k=='st'?{status:x}:k=='bs'?{bestSeller:x=='1'}:k=='nw'?{isNew:x=='1'}:{trending:x=='1'},lab)};
  if(g('bde'))g('bde').onclick=()=>{note='confirm';fill()};
  if(g('bdn'))g('bdn').onclick=()=>{note='';fill()};
  if(g('bdy'))g('bdy').onclick=async()=>{
    try{await A.call('/admin/products/bulk',{method:'POST',body:{ids:[...sel],delete:true}});sel.clear();await load();note='';paint()}catch(err){note='Delete failed: '+err.message;await load();fill()}
  };
}
function productsView(){
  return `<div class="hd2"><div><h2>Products</h2><p>Manage inventory, pricing and availability across your store</p></div><div style="display:flex;gap:10px"><button class="bt" id="cm">Categories</button><button class="bt" id="ex">⤓ Export</button><button class="bt pr" id="ad">+ Add product</button></div></div>${kpis()}<div class="tl"><input class="sq" id="sq" placeholder="Search by product name, SKU or ID" value="${esc(q)}"><select id="ct"><option value="All">Filter: all categories</option>${(can('categories.read')?CATROWS.map(c=>c.name):[...new Set(rows.map(r=>r.category))]).map(c=>`<option${cat==c?' selected':''}>${esc(c)}</option>`).join('')}</select><div class="vt"><button data-m="grid" class="${mode=='grid'?'on':''}" aria-label="Grid view">${IC('grid')}</button><button data-m="list" class="${mode=='list'?'on':''}" aria-label="List view">${IC('list')}</button></div><div class="tb2">${[['all','All'],['active','Active'],['drafts','Drafts'],['archived','Archived']].map(t=>`<button data-t="${t[0]}" class="${tab==t[0]?'on':''}">${t[1]}</button>`).join('')}</div></div><div class="tw" id="tbl"></div><div id="bulk"></div>`;
}
function ordersView(){
  const o=S.orders,ST=['pending_payment','placed','processing','shipped','delivered','cancelled'],PS=['pending','paid','cod','failed','refunded','refund_due'],lab=t=>t.replace('_',' ').replace(/^./,c=>c.toUpperCase());
  return `<div class="hd2"><div><h2>Orders</h2><p>Every order placed on the store</p></div></div>${kpis()}<div class="tw">${o.length?`<table><thead><tr><th>Order</th><th>Date</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead><tbody>${o.map(x=>`<tr><td><b>#${esc(x.id)}</b></td><td>${fmtD(x.createdAt)}</td><td>${esc(x.customerName)}<small>${esc(x.customerEmail)}</small><small>${esc(x.shipping.phone)} · ${esc(x.shipping.address)}, ${esc(x.shipping.city)} ${esc(x.shipping.pin)}</small></td><td>${x.items.map(i=>esc(i.name)+' ×'+i.qty+(i.size?' ('+esc(i.size)+')':'')).join('<br>')}</td><td><b>${money(x.total)}</b>${x.promo?`<small>${esc(x.promo)} −${money(x.discount)}</small>`:''}</td><td>${esc(x.payment)}<small>${x.source=='admin'?'Admin cart':'Online store'}</small><select data-p="${esc(x.id)}" title="Payment status">${PS.map(s2=>`<option value="${s2}"${s2==x.paymentStatus?' selected':''}>${lab(s2)}</option>`).join('')}</select>${x.hasProof?`<button class="bt" data-proof="${esc(x.id)}" style="margin-top:6px">View payment proof</button>`:''}${x.gatewayPaymentId?`<small>Razorpay ${esc(x.gatewayPaymentId)}</small>`:''}</td><td><select data-o="${esc(x.id)}">${ST.map(s2=>`<option value="${s2}"${s2==x.status?' selected':''}>${lab(s2)}</option>`).join('')}</select><small>${x.courier||x.trackingId?esc((x.courier||'')+' '+(x.trackingId||'')):'No tracking yet'}</small><button class="bt" data-t="${esc(x.id)}" style="margin-top:6px">${x.trackingId?'Edit tracking':'Add tracking'}</button></td></tr>`).join('')}</tbody></table>`:'<div class="em">No orders yet.</div>'}</div>`;
}
/* Agreed (negotiated) unit price for a cart line: the list price unless the admin typed a valid lower one. */
function agreed(l){const v=anp[l.r.id];if(v===undefined||v==='')return{p:l.r.price,bad:false};const n=Number(v);return(Number.isFinite(n)&&n>=0&&n<=l.r.price)?{p:Math.round(n),bad:false}:{p:l.r.price,bad:true}}
function cartTotals(L){const list=L.reduce((a,l)=>a+l.r.price*l.q,0),neg=L.reduce((a,l)=>a+agreed(l).p*l.q,0),bad=L.some(l=>agreed(l).bad);let ex=Math.round(Number(aextra)||0);const exBad=ex<0||ex>neg;if(exBad)ex=0;return{list,neg,ex,final:neg-ex,bad:bad||exBad,saving:list-(neg-ex)}}
function cartLines(){return ac.map(l=>{const r=rows.find(x=>x.id==l.id);return r?{r,q:l.q}:null}).filter(Boolean)}
function cartView(){
  const s=aq.trim().toLowerCase(),L=cartLines(),T=cartTotals(L),sub=T.final;
  const list=rows.filter(r=>r.status=='published'&&r.stock!==0&&(!s||r.name.toLowerCase().includes(s))).slice(0,40);
  const inC=id=>(ac.find(x=>x.id==id)||{q:0}).q,cu=k=>esc(acust[k]||'');
  return `<div class="hd2"><div><h2>Cart</h2><p>Build an order for walk-in, phone or WhatsApp customers. Stock is reduced when you place it.</p></div></div>
  ${anote?`<div class="em" style="padding:10px;color:#b3261e">${esc(anote)}</div>`:''}
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px;align-items:start">
  <div style="display:grid;gap:16px;align-content:start">
  <div class="tw" style="padding:14px"><input id="aq" placeholder="Search products" value="${esc(aq)}" style="width:100%;margin-bottom:10px"><div class="cl">${list.length?list.map(r=>`<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid #eee"><div style="flex:1"><b>${esc(r.name)}</b><small style="display:block">${money(r.price)} · ${r.stock==null?'Unlimited':r.stock+' in stock'}</small></div><button class="bt" data-add="${esc(r.id)}"${r.stock!=null&&inC(r.id)>=r.stock?' disabled':''}>Add</button></div>`).join(''):'<div class="em">No products available. Add products in the Products section.</div>'}</div></div>
  <div class="tw" style="padding:14px"><h3 style="margin-bottom:4px">Payment proof</h3><p style="color:#6a5f5a;font-size:13px;margin:0 0 10px">${ONLINE.includes(apay)?'<b>Required for online payment.</b> ':'Optional. '}Add a screenshot of the payment. It is saved with the order and you can view it on the Orders page.</p>${apay=='Cash on delivery'?'<div class="em" style="padding:6px">Not needed for Cash on delivery.</div>':`<div id="apf" style="display:grid;gap:6px"><input type="file" id="apff" accept="image/*" hidden>${aproof.data?`<div style="display:flex;gap:10px;align-items:center;border:1px solid #ddd;padding:8px"><img src="${aproof.data}" alt="Payment proof preview" style="width:56px;height:56px;object-fit:cover"><div style="flex:1;min-width:0"><b style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(aproof.name||'Payment proof')}</b><small>Will be saved with the order</small></div><button class="bt" id="apfx">Remove</button></div>`:`<button class="bt" id="apfb"${aproof.busy?' disabled':''}>${aproof.busy?'Reading image…':'Upload payment screenshot'}</button>`}${aproof.err?`<div class="em" style="padding:4px;color:#b3261e">${esc(aproof.err)}</div>`:''}</div>`}</div></div>
  <div class="tw" style="padding:14px"><h3 style="margin-bottom:8px">Cart (${L.reduce((a,l)=>a+l.q,0)} items)</h3>${L.length?L.map(l=>`<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid #eee"><span style="flex:1">${esc(l.r.name)}<small style="display:block">List ${money(l.r.price)}</small><span style="display:flex;gap:4px;margin-top:4px;flex-wrap:wrap">${[5,10,15].map(p=>`<button class="bt" data-pct="${esc(l.r.id)}:${p}" style="padding:2px 6px;font-size:12px" title="Take ${p}% off the list price">−${p}%</button>`).join('')}<button class="bt" data-pct="${esc(l.r.id)}:0" style="padding:2px 6px;font-size:12px" title="Back to list price">List</button></span></span><input data-np="${esc(l.r.id)}" type="number" min="0" max="${l.r.price}" inputmode="numeric" placeholder="Agreed ₹" title="Agreed price per item (leave empty for list price)" value="${esc(anp[l.r.id]==null?'':anp[l.r.id])}" style="width:92px${agreed(l).bad?';border-color:#b3261e':''}"><button class="bt" data-q="${esc(l.r.id)}:-1">−</button><b>${l.q}</b><button class="bt" data-q="${esc(l.r.id)}:1"${l.r.stock!=null&&l.q>=l.r.stock?' disabled':''}>+</button><b style="min-width:70px;text-align:right">${money(agreed(l).p*l.q)}</b></div>`).join(''):'<div class="em">Cart is empty.</div>'}
  <div style="display:flex;justify-content:space-between;padding:10px 0 2px;border-top:1px solid #ddd;margin-top:6px"><span>List price total</span><b>${money(T.list)}</b></div>
  <div style="display:grid;gap:8px;margin:8px 0"><label style="display:grid;gap:4px;font-size:13px">Extra discount (₹, optional)<input id="aext" type="number" min="0" inputmode="numeric" placeholder="e.g. 100" value="${esc(aextra)}"${T.bad&&(Number(aextra)||0)>T.neg?' style="border-color:#b3261e"':''}></label><input id="angn" placeholder="Negotiation note, e.g. regular customer, agreed on WhatsApp" maxlength="300" value="${esc(angnote)}"><div style="display:flex;gap:6px;flex-wrap:wrap">${[50,100,200].map(v=>`<button class="bt" data-ex="${v}" title="Add ₹${v} extra discount">−₹${v}</button>`).join('')}<button class="bt" data-ex="round" title="Take off the last digits so the total is a round hundred">Round off</button><button class="bt" data-ex="clear">Clear negotiation</button></div></div>
  ${negOK===false?'<div class="em" style="padding:8px;color:#b3261e">The server has not been updated for negotiated prices yet, so they cannot be saved. Orders at list price still work. This switches on automatically once the backend update is live (refresh the page).</div>':''}
  ${T.bad?'<div class="em" style="padding:6px;color:#b3261e">An agreed price must be between ₹0 and the list price, and the extra discount cannot be more than the order value.</div>':''}
  ${T.saving>0&&!T.bad?`<div style="display:flex;justify-content:space-between;color:#6b1e3a"><span>Customer saves</span><b>−${money(T.saving)} (${T.list?Math.round(T.saving/T.list*1000)/10:0}%)</b></div>`:''}
  <div style="display:flex;justify-content:space-between;padding:6px 0 10px"><span>Final total</span><b>${money(T.final)}</b></div>
  <div style="display:grid;gap:8px"><input data-c="name" placeholder="Customer name *" value="${cu('name')}"><input data-c="phone" placeholder="Phone (10 digits)" value="${cu('phone')}"><input data-c="email" placeholder="Email (optional)" value="${cu('email')}"><input data-c="address" placeholder="Address (optional)" value="${cu('address')}"><input data-c="city" placeholder="City" value="${cu('city')}"><input data-c="pin" placeholder="PIN" value="${cu('pin')}">
  <select id="achan" title="How did this order come in?">${[['whatsapp','Order via WhatsApp'],['phone','Order via phone call'],['walkin','Walk-in']].map(c=>`<option value="${c[0]}"${c[0]==achan?' selected':''}>${c[1]}</option>`).join('')}</select>
  <select id="apay">${['Cash','UPI','Credit / debit card','Net banking','Cash on delivery'].map(m=>`<option${m==apay?' selected':''}>${m}</option>`).join('')}</select>
  ${apay=='Cash on delivery'?'':`<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="apaid"${apaid?' checked':''}> Payment received</label>`}
  ${ONLINE.includes(apay)&&!aproof.data?'<div class="em" style="padding:4px;color:#b3261e;font-size:13px">Add the payment proof screenshot to place this order.</div>':''}<button class="bt" id="aplace" style="padding:12px;background:#6b1e3a;color:#fff"${L.length&&!T.bad&&!(negOK===false&&T.saving>0)&&!(ONLINE.includes(apay)&&!aproof.data)?'':' disabled'}>Place order · ${money(sub)}</button><button class="bt" id="aclear"${L.length?'':' disabled'}>Clear cart</button></div></div></div>`;
}
function proofShrink(file){return new Promise((ok,no)=>{
  const u=URL.createObjectURL(file),im=new Image();
  im.onerror=()=>{URL.revokeObjectURL(u);no(new Error('Could not read that image. Please use a JPG, PNG or WebP screenshot.'))};
  im.onload=()=>{URL.revokeObjectURL(u);
    const go=(max,q)=>{const k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));
      const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/jpeg',q)};
    let d=go(1400,.82);if(d.length>1.3e6)d=go(1000,.7);
    d.length>1.5e6?no(new Error('That image is too large. Please use a smaller screenshot.')):ok(d)};
  im.src=u})}
function bindCart(){
  const el=document.getElementById('adm');
  const g=id=>document.getElementById(id);
  g('aq').oninput=e=>{aq=e.target.value;const p=e.target.selectionStart;paint();const n=g('aq');n.focus();n.setSelectionRange(p,p)};
  el.querySelectorAll('[data-c]').forEach(i=>i.oninput=()=>{acust[i.dataset.c]=i.value});
  el.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{anote='';const id=b.dataset.add,l=ac.find(x=>x.id==id);l?l.q++:ac.push({id,q:1});paint()});
  el.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{anote='';const[id,d]=b.dataset.q.split(':'),l=ac.find(x=>x.id==id);l.q+=+d;if(l.q<1)ac=ac.filter(x=>x!==l);paint()});
  el.querySelectorAll('[data-np]').forEach(i=>i.onchange=()=>{anp[i.dataset.np]=i.value.trim();paint()});
  el.querySelectorAll('[data-pct]').forEach(b=>b.onclick=()=>{const[id,pc]=b.dataset.pct.split(':'),r=rows.find(x=>x.id==id);if(!r)return;if(+pc)anp[id]=String(Math.round(r.price*(100-+pc)/100));else delete anp[id];paint()});
  el.querySelectorAll('[data-ex]').forEach(b=>b.onclick=()=>{const v=b.dataset.ex,cur=Math.round(Number(aextra)||0);if(v=='clear'){anp={};aextra='';angnote=''}else if(v=='round'){const T=cartTotals(cartLines());if(!T.bad)aextra=String(cur+T.final%100)}else aextra=String(cur+Number(v));paint()});
  g('aext').onchange=e=>{aextra=e.target.value.trim();paint()};
  g('angn').oninput=e=>{angnote=e.target.value};
  g('achan').onchange=e=>{achan=e.target.value};
  g('apay').onchange=e=>{apay=e.target.value;paint()};const pd=g('apaid');if(pd)pd.onchange=e=>{apaid=e.target.checked};
  const pfb=g('apfb'),pff=g('apff'),pfx=g('apfx');
  if(pfb&&pff){pfb.onclick=()=>pff.click();
    pff.onchange=async()=>{const f=pff.files[0];pff.value='';if(!f)return;aproof.err='';
      if(!/^image\//.test(f.type)){aproof.err='Please choose an image file.';paint();return}
      if(f.size>20*1048576){aproof.err='That file is too large (max 20 MB).';paint();return}
      aproof.busy=true;paint();
      try{aproof.data=await proofShrink(f);aproof.name=f.name}catch(er){aproof.err=er.message}
      aproof.busy=false;paint()}}
  if(pfx)pfx.onclick=()=>{aproof={data:'',name:'',err:'',busy:false};paint()};
  g('aclear').onclick=()=>{ac=[];aproof={data:'',name:'',err:'',busy:false};paint()};
  g('aplace').onclick=async e=>{if(ONLINE.includes(apay)&&!aproof.data){anote='Add the payment proof for online payments.';paint();return}
    e.target.disabled=true;e.target.textContent='Placing…';
    try{const L=cartLines(),T=cartTotals(L);
      const items=ac.map(l=>{const r=L.find(x=>x.r.id==l.id),a=r?agreed(r):{p:null};return a.p!=null&&a.p<r.r.price?{productId:l.id,qty:l.q,negotiatedPrice:a.p}:{productId:l.id,qty:l.q}});
      const body={items,customer:acust,payment:apay,paid:apaid,noShipping:true,channel:achan};
      if(aproof.data&&apay!='Cash on delivery')body.paymentProof=aproof.data;
      if(T.ex>0||items.some(i=>i.negotiatedPrice!==undefined))body.negotiation={extraDiscount:T.ex,note:angnote};
      const r=await A.call('/admin/orders',{method:'POST',body});
      ac=[];acust={};anp={};aextra='';angnote='';anote='';aproof={data:'',name:'',err:'',busy:false};await load();view='orders';note='Order '+r.order.id+' placed'}catch(er){anote=er.message}paint()};
}
function catModal(){
  return `<div class="ov" id="cov"><div class="md"><h3 style="font:700 20px 'DM Sans',sans-serif">Categories</h3><p style="color:#7a6f6a;font-size:13px;margin:4px 0 10px">Categories appear in the store menu and in the product form.</p>
  ${catNote?`<div class="nt er">${esc(catNote)}</div>`:''}
  ${CATROWS.map(c=>`<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid #eee"><b style="flex:1">${esc(c.name)}</b><small>${c.products} product${c.products==1?'':'s'}</small><button class="bt" data-delcat="${esc(c.name)}">Delete</button></div>`).join('')}
  <div style="display:flex;gap:8px;margin-top:12px"><input id="ncn" placeholder="New category name, e.g. Tops" maxlength="40" style="flex:1"><button class="bt pr" id="nca">Add</button></div>
  <div style="text-align:right;margin-top:14px"><button class="bt" id="ccl">Close</button></div></div></div>`;
}
async function addCategory(name){
  const r=await A.call('/admin/categories',{method:'POST',body:{name}});
  await load();return r;
}
function negStats(os){const c=os.filter(o=>RVNeg.counted(o));const list=c.reduce((a,o)=>a+RVNeg.listOf(o),0),fin=c.reduce((a,o)=>a+(+o.total||0),0);return{n:c.length,list,fin,off:list-fin}}
function customersView(){
  const u=S.users,reg=u.map(x=>({x,st:negStats(S.orders.filter(o=>o.userId==x.id))}));
  const g={};S.orders.filter(o=>o.source=='admin').forEach(o=>{const s2=o.shipping||{},k=(s2.phone||o.customerName||'').toLowerCase().trim()||o.id;(g[k]=g[k]||{name:o.customerName,phone:s2.phone||'',os:[]}).os.push(o)});
  const walk=Object.values(g).map(c=>({...c,st:negStats(c.os),last:Math.max(...c.os.map(o=>+o.createdAt||0)),ch:[...new Set(c.os.map(o=>({whatsapp:'WhatsApp',phone:'Phone',walkin:'Walk-in'}[o.channel]||'Admin')))].join(', ')})).sort((a,b)=>b.last-a.last);
  const off=n=>n.off>0?`<span style="color:#6b1e3a">−${money(n.off)} (${n.list?Math.round(n.off/n.list*1000)/10:0}%)</span>`:'—';
  return `<div class="hd2"><div><h2>Customers</h2><p>Registered accounts, and WhatsApp / phone / walk-in customers from admin orders</p></div></div>${kpis()}
  <div class="tw"><h3 style="padding:12px 14px 0">Registered customers</h3>${u.length?`<table><thead><tr><th>Name</th><th>Email</th><th>Joined</th><th>Orders</th><th>Spent</th><th>Negotiated off</th></tr></thead><tbody>${reg.map(({x,st})=>`<tr><td><b>${esc(x.name)}</b></td><td>${esc(x.email)}</td><td>${fmtD(x.createdAt)}</td><td>${x.orders}</td><td>${money(x.spent)}</td><td>${off(st)}</td></tr>`).join('')}</tbody></table>`:'<div class="em">No customer accounts yet.</div>'}</div>
  <div class="tw" style="margin-top:16px"><h3 style="padding:12px 14px 0">WhatsApp / phone / walk-in customers</h3>${walk.length?`<table><thead><tr><th>Name</th><th>Phone</th><th>Channel</th><th>Orders</th><th>List price</th><th>Agreed (paid)</th><th>Negotiated off</th><th>Last order</th></tr></thead><tbody>${walk.map(c=>`<tr><td><b>${esc(c.name)}</b></td><td>${esc(c.phone||'—')}</td><td>${esc(c.ch)}</td><td>${c.st.n}</td><td>${money(c.st.list)}</td><td><b>${money(c.st.fin)}</b></td><td>${off(c.st)}</td><td>${fmtD(c.last)}</td></tr>`).join('')}</tbody></table>`:'<div class="em">No admin-placed orders yet. Orders you place from the Cart appear here with their negotiated prices.</div>'}</div>`;
}
function soonView(n){return `<div class="hd2"><div><h2>${esc(n)}</h2><p>This section isn’t set up yet.</p></div></div><div class="tw"><div class="em">Coming soon.</div></div>`}
let addTab='single',urls=[];
const CATOPT=(sel)=>CATROWS.map(c=>c.name).map(c=>`<option${c==sel?' selected':''}>${esc(c)}</option>`).join('');
function singleForm(){
  return `<form id="sf"><div class="ag"><div>
<div class="cd"><h4>Product details</h4><label>Title</label><input name="n" required maxlength="120" placeholder="e.g. Quilted Pearl-Handle Mini"><label>Description</label><textarea name="d" rows="5" maxlength="2000" placeholder="Material, size, what makes it special…"></textarea></div>
<div class="cd"><h4>Media</h4><label>Main photo (required)</label><input type="file" name="img" id="fm" accept="image/*" required><label>More photos (optional, up to 4)</label><input type="file" name="more" id="fx" accept="image/*" multiple><div class="pvr" id="pv"></div></div>
<div class="cd"><h4>Pricing</h4><div class="g3"><div><label>Sale price (₹)</label><input name="p" id="fp" type="number" min="1" required></div><div><label>MRP (₹)</label><input name="mrp" id="fr" type="number" min="1"></div><div><label>Discount</label><input id="dc" value="—" disabled></div></div></div>
<div class="cd"><h4>Inventory</h4><div class="g3"><div><label>SKU (optional)</label><input name="sku" maxlength="40"></div><div><label>Stock quantity</label><input name="stock" type="number" min="0" value="1"></div></div></div>
</div><div>
<div class="cd"><h4>Publishing</h4><label>Status</label><select name="status"><option value="published">Published</option><option value="draft">Draft</option><option value="archived">Archived</option></select><label>Category <a href="#" data-newcat style="font-size:12px;margin-left:6px">+ New category</a></label><select name="c">${CATOPT()}</select><label>“New” tag</label><select name="new"><option value="1">Show</option><option value="0">Hide</option></select></div></div><div class="g3"><div><label>Best seller</label><select name="bs"><option value="0">No</option><option value="1">Yes — show in Bestsellers</option></select></div><div><label>Trending</label><select name="tr"><option value="0">No</option><option value="1">Yes — show in Trending</option></select></div><div></div>
<div class="cd"><h4>Preview</h4><div class="pp"><div class="im" id="ppi">No photo yet</div><div class="tx"><b id="ppn">Product title</b><div id="ppp" style="color:#6a5f5a;font-size:13px">₹0</div></div></div></div>
</div></div><div class="nt" id="am2"></div><div class="ac2"><button type="button" class="bt" id="ad1">Discard</button><button type="submit" class="bt" id="sv2" data-mode="another">Save &amp; add another</button><button type="submit" class="bt pr" id="sv1" data-mode="done">Save product</button></div></form>`;
}
function bulkRow(i){return `<tr data-r="${i}"><td><input type="file" accept="image/*" data-f="img"></td><td><input data-f="n" placeholder="Product name" maxlength="120"></td><td><select data-f="c">${CATOPT()}</select></td><td><input data-f="p" type="number" min="1" placeholder="Price"></td><td><input data-f="mrp" type="number" min="1" placeholder="MRP"></td><td><input data-f="stock" type="number" min="0" value="1"></td><td><button type="button" class="bt" data-rm="1" aria-label="Remove row">✕</button></td></tr>`}
function bulkForm(){
  return `<div class="cd"><h4>Add multiple products</h4><p style="color:#7a6f6a;font-size:13px;margin-top:4px">Fill one row per product. Rows without a name are skipped; every named row needs a photo and a price. All are saved as Published.</p><div style="overflow-x:auto;margin-top:12px"><table class="bk" style="min-width:760px"><thead><tr><th>Photo</th><th>Name</th><th>Category</th><th>Price (₹)</th><th>MRP (₹)</th><th>Stock</th><th></th></tr></thead><tbody id="bkb">${[0,1,2,3,4].map(bulkRow).join('')}</tbody></table></div><div class="nt" id="bm"></div><div class="ac2"><button type="button" class="bt" id="bar">+ Add row</button><button type="button" class="bt pr" id="bsa">Save all products</button></div></div>`;
}
function addView(){
  return `<div class="hd2"><div><h2>Add product</h2><p>Create a single product, or add several at once</p></div><button class="bt" id="ab">← Back to products</button></div><div class="tb2" style="margin:0 0 16px;display:inline-flex"><button data-at="single" class="${addTab=='single'?'on':''}">Single product</button><button data-at="bulk" class="${addTab=='bulk'?'on':''}">Multiple products</button></div>${addTab=='single'?singleForm():bulkForm()}`;
}
function backToList(){view='products';paint()}
function bindAdd(){
  const g=id=>document.getElementById(id);
  g('ab').onclick=backToList;
  document.querySelectorAll('[data-at]').forEach(b=>b.onclick=()=>{addTab=b.dataset.at;paint()});
  if(addTab=='single'){
    const f=g('sf');
    const upd=()=>{
      urls.forEach(u=>URL.revokeObjectURL(u));urls=[];
      const files=[g('fm').files[0]].concat([...g('fx').files].slice(0,4)).filter(Boolean);
      g('pv').innerHTML='';
      files.forEach((fl,i)=>{const u=URL.createObjectURL(fl);urls.push(u);const im=document.createElement('img');im.src=u;im.alt='';g('pv').appendChild(im);if(i==0){g('ppi').innerHTML='';const im2=document.createElement('img');im2.src=u;im2.alt='';g('ppi').appendChild(im2)}});
      if(!files.length)g('ppi').textContent='No photo yet';
      g('ppn').textContent=f.n.value||'Product title';
      const p=Number(f.p.value)||0,m=Number(f.mrp.value)||0;
      g('ppp').textContent=money(p)+(m>p?'  (MRP '+money(m)+')':'');
      g('dc').value=m>p&&p?Math.round((m-p)/m*100)+'% off':'—';
    };
    f.addEventListener('input',upd);f.addEventListener('change',upd);
    g('ad1').onclick=backToList;
    f.querySelectorAll('button[type=submit]').forEach(b=>b.onclick=()=>{f.dataset.mode=b.dataset.mode});
    f.onsubmit=saveSingle;
  }else{
    g('bar').onclick=()=>{const t=g('bkb'),i=t.children.length;t.insertAdjacentHTML('beforeend',bulkRow(i));wireRm()};
    const wireRm=()=>document.querySelectorAll('#bkb [data-rm]').forEach(b=>b.onclick=()=>{b.closest('tr').remove()});
    wireRm();
    g('bsa').onclick=saveBulk;
  }
}
async function saveSingle(e){
  e.preventDefault();const f=e.target,fd=new FormData(f),mode=f.dataset.mode||'done',m=document.getElementById('am2');
  const say=(t,bad)=>{m.className='nt '+(bad?'er':'ok');m.textContent=t};
  const main=fd.get('img');if(!main||!main.size){say('Please add a main photo.',1);return}
  const p=Number(fd.get('p')),mrp=Number(fd.get('mrp'))||0;
  if(mrp&&mrp<p){say('MRP should not be lower than the sale price.',1);return}
  f.querySelectorAll('button').forEach(b=>b.disabled=true);say('Uploading photos…');
  try{
    const images=[await A.upload(main)];
    for(const x of [...document.getElementById('fx').files].slice(0,4))images.push(await A.upload(x));
    const stock=fd.get('stock')===''?null:Number(fd.get('stock'));
    await A.call('/admin/products',{method:'POST',body:{name:String(fd.get('n')).trim(),description:String(fd.get('d')||'').trim(),sku:String(fd.get('sku')||'').trim(),category:fd.get('c'),price:p,mrp,stock,status:fd.get('status'),isNew:fd.get('new')=='1',bestSeller:fd.get('bs')=='1',trending:fd.get('tr')=='1',images}});
    await load();
    if(mode=='another'){addTab='single';paint();const mm=document.getElementById('am2');if(mm){mm.className='nt ok';mm.textContent='Saved. Add the next product.'}}
    else{view='products';paint()}
  }catch(err){say('Could not save: '+err.message,1);f.querySelectorAll('button').forEach(b=>b.disabled=false)}
}
async function saveBulk(){
  const m=document.getElementById('bm'),btn=document.getElementById('bsa');
  const say=(t,bad)=>{m.className='nt '+(bad?'er':'ok');m.textContent=t};
  const items=[];
  for(const tr of document.querySelectorAll('#bkb tr')){
    const v=k=>tr.querySelector('[data-f='+k+']');
    const n=v('n').value.trim();if(!n)continue;
    const file=v('img').files[0],p=Number(v('p').value),mrp=Number(v('mrp').value)||0;
    if(!file){say('“'+n+'” needs a photo.',1);return}
    if(!p){say('“'+n+'” needs a price.',1);return}
    if(mrp&&mrp<p){say('“'+n+'”: MRP is lower than the sale price.',1);return}
    items.push({n,file,p,mrp,c:v('c').value,stock:v('stock').value===''?null:Number(v('stock').value)});
  }
  if(!items.length){say('Add at least one product name.',1);return}
  btn.disabled=true;
  try{
    let done=0;
    for(const it of items){
      say('Saving '+(done+1)+' of '+items.length+'…');
      const img=await A.upload(it.file);
      await A.call('/admin/products',{method:'POST',body:{name:it.n,category:it.c,price:it.p,mrp:it.mrp,stock:it.stock,status:'published',isNew:true,images:[img]}});
      done++;
    }
    await load();view='products';paint();
  }catch(err){say('Stopped after saving some products: '+err.message,1);btn.disabled=false;await load()}
}
function authCard(t,sub,body){return `<div class="tw auth"><div class="abr"><i></i>RAREVO<small>ADMIN</small></div><h3 style="font:700 22px 'DM Sans',sans-serif">${t}</h3><p style="color:#7a6f6a;margin:6px 0 16px;font-size:14px">${sub}</p>${body}</div>`}
function bindForgot(){
  const f=document.getElementById('ff'),m=document.getElementById('fm');
  document.getElementById('fb').onclick=()=>{authView='login';paint()};
  f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('button.pr');b.disabled=true;
    try{const r=await A.call('/admin/forgot',{method:'POST',body:{email:new FormData(f).get('id')}});m.className='nt ok';m.textContent=r.message;b.disabled=false}
    catch(er){m.className='nt er';m.textContent=er.message;b.disabled=false}};
}
function bindReset(){
  const f=document.getElementById('rf'),m=document.getElementById('rm');
  f.onsubmit=async e=>{e.preventDefault();const fd=new FormData(f);
    if(fd.get('np')!==fd.get('np2')){m.textContent='The passwords do not match.';return}
    const b=f.querySelector('button');b.disabled=true;
    try{await A.call('/admin/reset',{method:'POST',body:{token:resetTok,password:fd.get('np')}});resetTok='';authView='login';history.replaceState(null,'',location.pathname);paint();const lm=document.getElementById('lm');if(lm){lm.className='nt ok';lm.textContent='Password updated. Sign in with your new password.'}}
    catch(er){m.textContent=er.message;b.disabled=false}};
}
function pwHtml(forced){
  return `<div class="tw" style="max-width:420px;margin:${forced?'40px auto':'0'};padding:32px"><h3 style="font:700 22px 'DM Sans',sans-serif">${forced?'Set a new password':'Change password'}</h3><p style="color:#7a6f6a;margin:6px 0 16px;font-size:14px">${forced?'You are using the default password. Choose a new one to continue.':'Other devices will be signed out.'}</p><form id="pwf"><label>Current password</label><input name="cur" type="password" autocomplete="current-password" required style="width:100%;margin-bottom:12px"><label>New password (min 8 characters)</label><input name="np" type="password" autocomplete="new-password" minlength="8" required style="width:100%;margin-bottom:12px"><label>Repeat new password</label><input name="np2" type="password" autocomplete="new-password" minlength="8" required style="width:100%"><div class="nt er" id="pwm" style="margin-top:10px"></div><div style="display:flex;gap:10px;margin-top:14px"><button class="bt pr" style="flex:1">Save password</button>${forced?'<button type="button" class="bt" id="pwo">Sign out</button>':'<button type="button" class="bt" id="pwc">Cancel</button>'}</div></form></div>`;
}
function bindPw(){
  const f=document.getElementById('pwf');if(!f)return;
  const g=id=>document.getElementById(id);
  if(g('pwc'))g('pwc').onclick=()=>{pwOpen=false;paint()};
  if(g('pwo'))g('pwo').onclick=signOut;
  f.onsubmit=async e=>{e.preventDefault();const fd=new FormData(f),m=g('pwm');
    if(fd.get('np')!==fd.get('np2')){m.textContent='The new passwords do not match.';return}
    const b=f.querySelector('button');b.disabled=true;
    try{await A.call('/admin/password',{method:'POST',body:{current:fd.get('cur'),password:fd.get('np')}});pwOpen=false;ready=false;paint();await load();paint()}
    catch(er){m.textContent=er.message;b.disabled=false}};
}
async function signOut(){try{await A.call('/admin/logout',{method:'POST'})}catch(e){}A.logout();isAdm=false;adminInfo=null;pwOpen=false;rows=[];S.orders=[];S.users=[];CATROWS=[];stats=null;ac=[];acust={};modal=null;catOpen=false;sel.clear();view='home';loadErr='';paint()}
let lastView=null;
/* Update the page in place: the sidebar and top bar stay on screen, only the page area changes. */
function patchPage(el,html){
  const nx=document.createElement('div');nx.innerHTML=html;const nam=nx.firstElementChild,cur=el.querySelector(':scope>.am');
  const changed=lastView!==view;lastView=view;
  const csb=cur&&cur.querySelector(':scope>.sb2'),nsb=nam.querySelector(':scope>.sb2');
  if(!cur||!csb||csb.children.length!==nsb.children.length){el.innerHTML='';el.appendChild(nam);const m=nam.querySelector(':scope>.mn');if(m&&changed)m.classList.add('sw');return}
  const strip=b=>{const c=b.cloneNode(true);c.querySelectorAll('em.lv').forEach(x=>x.remove());return c.innerHTML};
  [...nsb.children].forEach((nb,i)=>{const cb=csb.children[i];
    if(cb.className!==nb.className)cb.className=nb.className;
    if(nb.tagName=='BUTTON'&&strip(cb)!==strip(nb)){const live=cb.querySelector('em.lv');nb.querySelector('em.lv')&&live&&nb.querySelector('em.lv').replaceWith(live);cb.replaceWith(nb)}});
  const nm=nam.querySelector(':scope>.mn');if(changed)nm.classList.add('sw');
  cur.querySelector(':scope>.mn').replaceWith(nm);
  [...cur.children].forEach(c=>{if(c!==csb&&c!==nm)c.remove()});
  [...nam.children].forEach(c=>{if(c!==nsb&&c!==nm)cur.appendChild(c)});
}

function gsFind(){
  const t=gq.trim().toLowerCase();if(!t)return [];
  const has=(...a)=>a.join(' ').toLowerCase().includes(t),out=[];
  NAV.filter(n=>allowed(n[0])&&n[1].toLowerCase().includes(t)).slice(0,3).forEach(n=>out.push({g:'Pages',a:n[1],b:'Open section',v:n[0]}));
  if(can('products.read'))rows.filter(r=>has(r.name,r.id,r.sku,r.category)).slice(0,5).forEach(r=>out.push({g:'Products',a:r.name,b:(r.sku||r.id)+(r.category?' · '+r.category:''),v:'products',pq:r.name}));
  if(can('orders.read'))S.orders.filter(o=>has(o.id,o.customerName,o.customerEmail,(o.shipping&&o.shipping.phone)||'')).slice(0,5).forEach(o=>out.push({g:'Orders',a:'#'+o.id+' · '+(o.customerName||''),b:money(o.total)+' · '+(o.status||''),v:'orders'}));
  if(can('customers.read'))S.users.filter(u=>has(u.name,u.email)).slice(0,5).forEach(u=>out.push({g:'Customers',a:u.name||'',b:u.email||'',v:'customers'}));
  return out;
}
function gsHtml(){
  const r=gsFind();if(!gq.trim())return '';
  if(!r.length)return '<div class="gse">No results for “'+esc(gq.trim())+'”</div>';
  let last='';return r.map((x,i)=>(x.g!=last?(last=x.g,'<div class="gsg">'+x.g+'</div>'):'')+'<button type="button" class="gsi" data-gi="'+i+'"><b>'+esc(x.a)+'</b><small>'+esc(x.b)+'</small></button>').join('');
}
function gsGo(x){if(!x)return;view=x.v;if(x.pq!=null){q=x.pq;tab='all';cat='All';shown=25}sel.clear();note='';gq='';paint()}
function gsBind(el){
  const i=el.querySelector('#gs'),b=el.querySelector('#gsr');if(!i||!b)return;
  const bindItems=()=>b.querySelectorAll('[data-gi]').forEach(x=>x.onclick=()=>gsGo(gsFind()[+x.dataset.gi]));
  bindItems();
  i.oninput=()=>{gq=i.value;b.innerHTML=gsHtml();b.hidden=!gq.trim();bindItems()};
  i.onfocus=()=>{if(gq.trim())b.hidden=false};
  i.onkeydown=e=>{if(e.key=='Enter'){e.preventDefault();gsGo(gsFind()[0])}else if(e.key=='Escape'){gq='';i.value='';b.hidden=true}};
  if(!window.__gsDoc){window.__gsDoc=1;document.addEventListener('click',e=>{const r=document.getElementById('gsr');if(r&&!e.target.closest('.gsw'))r.hidden=true})}
}
function paint(){
  const el=document.getElementById('adm');if(!el)return;
  if(!ready){el.innerHTML='<div class="em">Loading…</div>';return}
  if(connErr){
    el.innerHTML=authCard(connErr.status?'Could not check your session':'Cannot connect to the server',esc(connErr.message),'<p style="margin-bottom:14px;font-size:14px">Your sign-in is saved. Try again when the server is available.</p><button class="bt pr" id="rt">Try again</button> <button class="bt" id="so">Sign out</button>');
    document.getElementById('rt').onclick=async()=>{ready=false;paint();await load();paint()};
    document.getElementById('so').onclick=()=>{connErr=null;signOut()};
    return}
  if(!isAdm){
    if(resetTok){el.innerHTML=authCard('Choose a new password','Enter a new password for your admin account.','<form id="rf"><label>New password (min 8 characters)</label><input name="np" type="password" minlength="8" autocomplete="new-password" required style="width:100%;margin-bottom:12px"><label>Repeat new password</label><input name="np2" type="password" minlength="8" autocomplete="new-password" required style="width:100%"><div class="nt er" id="rm" style="margin-top:10px"></div><button class="bt pr" style="width:100%;margin-top:14px">Save new password</button></form>');bindReset();return}
    if(authView=='forgot'){el.innerHTML=authCard('Forgot password','Enter your admin email and we’ll send a reset link (valid for 30 minutes).','<form id="ff"><label>Admin email</label><input name="id" type="email" autocomplete="username" required style="width:100%"><div class="nt" id="fm" style="margin-top:10px"></div><button class="bt pr" style="width:100%;margin-top:14px">Send reset link</button><button type="button" class="bt" id="fb" style="width:100%;margin-top:8px">Back to sign in</button></form>');bindForgot();return}
    el.innerHTML='<div class="tw auth"><div class="abr"><i></i>RAREVO<small>ADMIN</small></div><h3 style="font:700 22px \'DM Sans\',sans-serif">Admin sign in</h3><p style="color:#7a6f6a;margin:6px 0 16px;font-size:14px">RAREVO store management</p><form id="lf"><label>Admin ID</label><input name="id" type="text" autocomplete="username" required style="width:100%;margin-bottom:12px"><label>Password</label><input name="pw" type="password" autocomplete="current-password" required style="width:100%"><div class="nt" id="bk" style="margin-top:10px;font-size:12px">Checking server…</div><div class="nt er" id="lm" style="margin-top:10px">'+esc(loadErr)+'</div><button class="bt pr" style="width:100%;margin-top:14px">Sign in</button><a href="#" id="fg" style="display:block;text-align:center;margin-top:12px;font-size:13px;color:#6a5f5a;text-decoration:underline">Forgot password?</a></form></div>';
    document.getElementById('fg').onclick=e=>{e.preventDefault();authView='forgot';paint()};
    fetch((window.RV_API||'')+'/api/health').then(r=>r.json()).then(()=>{const b=document.getElementById('bk');if(b){b.style.color='#2a7a3b';b.textContent='Server connected'}}).catch(()=>{const b=document.getElementById('bk');if(b){b.style.color='#a11';b.textContent='Cannot reach the backend at '+(window.RV_API||location.origin)+'. Start it with:  cd backend  then  npm run dev'}});
    document.getElementById('lf').onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target);
      const b=e.target.querySelector('button');b.disabled=true;
      try{await A.login(fd.get('id'),fd.get('pw'));ready=false;paint();await load();paint()}
      catch(er){document.getElementById('lm').textContent=er.message;b.disabled=false}};
    return}
  if(adminInfo&&adminInfo.mustChange){el.innerHTML=pwHtml(true);bindPw();return}
  const name=adminInfo?adminInfo.name:'Store owner';
  let body;
  if(!allowed(view))body='<div class="em">Access denied. Your role does not include this section. Ask an Owner if you need it.</div>';else if(RVX[view])body=RVX[view].html();else if(view=='home')body=dashView();else if(view=='inventory')body=invView();else if(view=='add')body=addView();else if(view=='products')body=productsView();else if(view=='orders')body=ordersView();else if(view=='customers')body=customersView();else if(view=='cart')body=cartView();else{const n=NAV.find(x=>x[0]==view);body=soonView(n?n[1]:view=='ch-pos'?'Point of Sale':'Section')}
  const html=`<div class="am">${side()}<main class="mn"><div class="tp"><div class="gsw"><input placeholder="Search products, orders, customers, pages" id="gs" aria-label="Search" autocomplete="off" value="${esc(gq)}"><div class="gsr" id="gsr"${gq.trim()?'':' hidden'}>${gsHtml()}</div></div><div class="me"><div><b>${esc(name)}</b><small>${esc(adminInfo.roleLabel||'')} · ${esc(adminInfo.email||'')}</small></div><div class="av">A</div><button class="bt" id="nf" style="margin-left:10px">${IC('bell')}<span>Alerts</span></button><button class="bt" id="pw" style="margin-left:10px">${IC('lock')}<span>Password</span></button><button class="bt" id="lo" style="margin-left:6px">${IC('logout')}<span>Sign out</span></button></div></div>${loadErr?`<div class="nt er" role="alert">${esc(loadErr)}</div>`:''}${body}</main>${modalHtml()}${catOpen?catModal():''}${pwOpen?'<div class="ov" id="pov"><div class="md">'+pwHtml(false)+'</div></div>':''}</div>`;
  patchPage(el,html);
  gsBind(el);
  if(pwOpen)bindPw();
  if(RVX[view]&&allowed(view))RVX[view].bind(el,paint);
  const am=el.querySelector('.am');if(window.RVFX)RVFX.after(el);
  if(window.RVN)RVN.bind();
  const lo=document.getElementById('lo');if(lo)lo.onclick=signOut;const pb=document.getElementById('pw');if(pb)pb.onclick=()=>{pwOpen=true;paint()};
  el.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{const v=b.dataset.v;if(v=='ch-store'){go('home');return}view=v;sel.clear();note='';paint()});
  if(!can('products.write'))el.querySelectorAll('#ad,#cm').forEach(x=>x.remove());
  if(!can('orders.write'))el.querySelectorAll('select[data-o],select[data-p]').forEach(x=>x.disabled=true);
  el.querySelectorAll('[data-save]').forEach(b=>b.onclick=async()=>{
    const i=el.querySelector(`[data-stock="${b.dataset.save}"]`),v=i.value,n=Number(v);
    if(i.validity.badInput||(v!==''&&(!Number.isInteger(n)||n<0))){alert('Enter a whole number of 0 or more, or leave blank for unlimited.');return}
    b.disabled=true;
    try{await A.call('/admin/products/'+b.dataset.save,{method:'PUT',body:{stock:v===''?null:n}});await load();paint();alert('Stock saved')}
    catch(e){alert(e.message);if(e.status==401){await load();paint()}else b.disabled=false}});
  if(view=='products'&&allowed(view)){
    const g=id=>document.getElementById(id);
    g('sq').oninput=e=>{q=e.target.value;shown=25;fill()};
    g('ct').onchange=e=>{cat=e.target.value;shown=25;fill()};
    el.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{mode=b.dataset.m;paint()});
    el.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{tab=b.dataset.t;shown=25;paint()});
    if(g('ad'))g('ad').onclick=()=>{addTab='single';view='add';paint()};
    g('ex').onclick=()=>csv(filtered());
    if(g('cm'))g('cm').onclick=()=>{catOpen=true;catNote='';paint()};
    fill();
  }
  el.querySelectorAll('select[data-o]').forEach(sl=>sl.onchange=async()=>{
    if(['cancelled','delivered'].includes(sl.value)&&!confirm('Mark this order as '+sl.value+'?'))return paint();
    sl.disabled=true;try{const r=await A.call('/admin/orders/'+sl.dataset.o,{method:'PATCH',body:{status:sl.value}});const o=S.orders.find(x=>x.id==sl.dataset.o);if(o)o.status=r.order.status;await load()}catch(er){alert(er.message)}paint()});
  const ccl=document.getElementById('ccl');if(ccl){ccl.onclick=()=>{catOpen=false;paint()};document.getElementById('cov').onclick=e=>{if(e.target.id=='cov'){catOpen=false;paint()}};
    document.getElementById('nca').onclick=async()=>{try{await addCategory(document.getElementById('ncn').value);catNote=''}catch(er){catNote=er.message}paint()};
    el.querySelectorAll('[data-delcat]').forEach(b=>b.onclick=async()=>{if(!confirm('Delete category "'+b.dataset.delcat+'"?'))return;try{await A.call('/admin/categories',{method:'DELETE',body:{name:b.dataset.delcat}});catNote='';await load()}catch(er){catNote=er.message}paint()})}
  el.querySelectorAll('[data-newcat]').forEach(a=>a.onclick=async e=>{e.preventDefault();const n=prompt('New category name');if(!n)return;try{await addCategory(n);const nm=n.trim().replace(/\s+/g,' ');const sel=a.closest('form').querySelector('select[name=c]');if(![...sel.options].some(o=>o.value==nm))sel.add(new Option(nm,nm));sel.value=nm}catch(er){alert(er.message)}});
  if(view=='add'&&allowed(view))bindAdd();
  if(view=='cart'&&allowed(view))bindCart();
  el.querySelectorAll('button[data-t]').forEach(bn=>bn.onclick=async()=>{const o=S.orders.find(x=>x.id==bn.dataset.t);if(!o)return;const c=prompt('Courier name (e.g. Delhivery, DTDC)',o.courier||'');if(c===null)return;const t=prompt('Tracking ID / AWB number',o.trackingId||'');if(t===null)return;const u=prompt('Tracking link (optional, https://...)',o.trackingUrl||'');if(u===null)return;bn.disabled=true;try{await A.call('/admin/orders/'+bn.dataset.t,{method:'PATCH',body:{courier:c.trim(),trackingId:t.trim(),trackingUrl:u.trim()}});await load()}catch(er){alert(er.message)}paint()});
  el.querySelectorAll('select[data-p]').forEach(sl=>sl.onchange=async()=>{if(['refunded','refund_due','failed'].includes(sl.value)&&!confirm('Set payment to '+sl.value+'?'))return paint();sl.disabled=true;try{await A.call('/admin/orders/'+sl.dataset.p,{method:'PATCH',body:{paymentStatus:sl.value}});await load()}catch(er){alert(er.message)}paint()});
  if(modal){
    document.getElementById('pf').onsubmit=saveProduct;
    document.getElementById('pc').onclick=()=>{modal=null;paint()};
    document.getElementById('ov').onclick=e=>{if(e.target.id=='ov'){modal=null;paint()}};
  }
}
pages.admin=function(){setTimeout(async()=>{if(!ready)await load();paint()},0);return `<div class="wrap" style="padding:0;max-width:none"><div class="adm" id="adm"><div class="em">Loading…</div></div></div>`};
window.RVAdmin={ready:()=>ready&&isAdm,can,refresh:async()=>{await load();paint()}};
load();
render();
})();
