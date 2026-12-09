/* Admin accounts + Audit log pages (Owner only). Talks to /api/admin/admins and /api/admin/audit. */
(function(){
const A=window.ADM;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ROLES=[['owner','Owner'],['admin','Admin'],['order_manager','Order Manager'],['product_manager','Product Manager']];
const when=t=>{const d=new Date(t);return isNaN(d)?'':d.toLocaleString('en-IN',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})};
const st={list:[],loaded:false,loading:false,err:'',note:'',me:'',aud:[],audNext:null,audLoaded:false,audLoading:false,audErr:''};

async function load(paint){
  if(st.loading)return;st.loading=true;st.err='';
  try{
    const [m,l]=await Promise.all([A.call('/admin/me'),A.call('/admin/admins')]);
    st.me=((m.admin||{}).email||'').toLowerCase();st.list=l.admins||[];
  }catch(e){st.err=e.message}
  st.loaded=true;st.loading=false;paint();
}
async function act(paint,fn){st.note='';st.err='';try{await fn();const l=await A.call('/admin/admins');st.list=l.admins||[]}catch(e){st.err=e.message}paint()}

RVX.admins={
 html:()=>{
  const rows=st.list.map(a=>{const me=a.email.toLowerCase()===st.me;
   return `<tr><td>${esc(a.name)}${me?' <small>(you)</small>':''}</td><td>${esc(a.email)}</td>
   <td>${me?esc(a.roleLabel||a.role):`<select data-ar="${esc(a.id)}">${ROLES.map(r=>`<option value="${r[0]}"${r[0]==a.role?' selected':''}>${r[1]}</option>`).join('')}</select>`}</td>
   <td>${a.active?'Active':'<b style="color:#a11">Disabled</b>'}${a.mustChange?'<br><small>must set new password</small>':''}</td>
   <td>${when(a.createdAt)}</td>
   <td>${me?'':`<button class="bt" data-aa="${esc(a.id)}" data-on="${a.active?0:1}">${a.active?'Disable':'Enable'}</button> <button class="bt" data-ap="${esc(a.id)}">Reset password</button>`}</td></tr>`}).join('');
  return `<div class="hd2"><div><h2>Admins</h2><p>Add staff and choose what each person may do. Only Owners can see this page.</p></div></div>
  ${st.err?`<div class="nt" style="color:#a11;margin-bottom:10px">${esc(st.err)}</div>`:''}${st.note?`<div class="nt" style="margin-bottom:10px">${esc(st.note)}</div>`:''}
  <form id="adf" class="tw" style="padding:16px;margin-bottom:16px;display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));align-items:end">
   <label>Name<input name="name" required maxlength="80" style="width:100%"></label>
   <label>Email<input name="email" type="email" required maxlength="120" style="width:100%"></label>
   <label>Role<select name="role" style="width:100%">${ROLES.map(r=>`<option value="${r[0]}"${r[0]=='admin'?' selected':''}>${r[1]}</option>`).join('')}</select></label>
   <label>Temporary password (min 8)<input name="password" type="text" required minlength="8" maxlength="200" autocomplete="off" style="width:100%"></label>
   <button class="bt pr">Add admin</button></form>
  <p style="font-size:13px;color:#7a6f6a;margin-bottom:10px">No email is sent. Give the temporary password to the person yourself. They must choose their own password at first sign-in.</p>
  <div class="tw" style="overflow-x:auto">${!st.loaded?'<div class="em">Loading…</div>':st.list.length?`<table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Added</th><th></th></tr></thead><tbody>${rows}</tbody></table>`:'<div class="em">No admins found.</div>'}</div>`},
 bind:(el,paint)=>{
  if(!st.loaded)load(paint);
  const f=el.querySelector('#adf');
  if(f)f.onsubmit=e=>{e.preventDefault();const d=new FormData(f);
    act(paint,async()=>{await A.call('/admin/admins',{method:'POST',body:{name:d.get('name'),email:d.get('email'),role:d.get('role'),password:d.get('password')}});st.note='Admin added. Give them the temporary password you chose.'})};
  el.querySelectorAll('select[data-ar]').forEach(s=>s.onchange=()=>{
    if(!confirm('Change this admin\u2019s role? They will be signed out everywhere.')){paint();return}
    act(paint,async()=>{await A.call('/admin/admins/'+s.dataset.ar,{method:'PATCH',body:{role:s.value}});st.note='Role updated.'})});
  el.querySelectorAll('[data-aa]').forEach(b=>b.onclick=()=>{
    const on=b.dataset.on=='1';if(!on&&!confirm('Disable this admin? They will be signed out and cannot sign in.'))return;
    act(paint,async()=>{await A.call('/admin/admins/'+b.dataset.aa,{method:'PATCH',body:{active:on}});st.note=on?'Admin enabled.':'Admin disabled.'})});
  el.querySelectorAll('[data-ap]').forEach(b=>b.onclick=()=>{
    const pw=prompt('Type a new temporary password (min 8 characters). They must change it at next sign-in.');if(!pw)return;
    act(paint,async()=>{await A.call('/admin/admins/'+b.dataset.ap+'/password',{method:'POST',body:{password:pw}});st.note='Temporary password set. Give it to the admin yourself.'})});
 }
};

async function loadAudit(paint,more){
  if(st.audLoading)return;st.audLoading=true;st.audErr='';
  try{const r=await A.call('/admin/audit?limit=50'+(more&&st.audNext?'&before='+st.audNext:''));st.aud=more?st.aud.concat(r.entries||[]):(r.entries||[]);st.audNext=r.nextBefore}
  catch(e){st.audErr=e.message}
  st.audLoaded=true;st.audLoading=false;paint();
}
RVX.audit={
 html:()=>{
  const rows=st.aud.map(x=>`<tr><td>${when(x.at)}</td><td>${esc(x.action)}</td><td>${esc((x.actor||{}).email)}</td><td>${esc((x.target||{}).email)}</td><td><small>${esc(Object.keys(x.detail||{}).length?JSON.stringify(x.detail):'')}</small></td></tr>`).join('');
  return `<div class="hd2"><div><h2>Audit log</h2><p>Who added, changed or disabled admin accounts. Newest first.</p></div><button class="bt" id="alr">Refresh</button></div>
  ${st.audErr?`<div class="nt" style="color:#a11;margin-bottom:10px">${esc(st.audErr)}</div>`:''}
  <div class="tw" style="overflow-x:auto">${!st.audLoaded?'<div class="em">Loading…</div>':st.aud.length?`<table><thead><tr><th>When</th><th>Action</th><th>By</th><th>Admin affected</th><th>Details</th></tr></thead><tbody>${rows}</tbody></table>`:'<div class="em">Nothing recorded yet.</div>'}</div>
  ${st.audNext?'<p style="margin-top:12px"><button class="bt" id="alm">Load more</button></p>':''}`},
 bind:(el,paint)=>{
  if(!st.audLoaded)loadAudit(paint,false);
  const r=el.querySelector('#alr');if(r)r.onclick=()=>loadAudit(paint,false);
  const m=el.querySelector('#alm');if(m)m.onclick=()=>loadAudit(paint,true)}
};
})();
