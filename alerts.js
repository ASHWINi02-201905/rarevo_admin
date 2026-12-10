/* New-order alerts in the admin panel.
   1) Push: the server sends a notification to this browser when a website order arrives (works with the panel closed).
   2) Fallback: while the panel is open it checks for new orders every 30 seconds, plays a sound and refreshes the list. */
(function(){
const A=window.ADM;
const PUSH=('serviceWorker' in navigator)&&('PushManager' in window)&&('Notification' in window);
let state='off',busy=false;   // off | on | blocked | unsupported | unavailable

const b64=s=>{const p='='.repeat((4-s.length%4)%4),r=(s+p).replace(/-/g,'+').replace(/_/g,'/'),w=atob(r);return Uint8Array.from([...w].map(c=>c.charCodeAt(0)))};
const label={off:'Enable alerts',on:'Alerts on',blocked:'Alerts blocked',unsupported:'Alerts (not supported here)',unavailable:'Alerts (not set up)'};
const bellIc=()=>(window.ICO&&(state=='blocked'?ICO.belloff:ICO.bell))||'';
function paintBtn(){const b=document.getElementById('nf');if(!b)return;b.innerHTML=busy?'…':bellIc()+'<span>'+label[state]+'</span>';b.disabled=busy;b.title=state=='on'?'Click to turn off alerts on this device':state=='blocked'?'Allow notifications for this site in your browser settings':state=='unavailable'?'The server has no push keys yet (VAPID keys)':state=='unsupported'?'On iPhone, add this page to the Home Screen first':'Get a notification on this device for every new order'}

async function reg(){return navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready)}
async function current(){try{const r=await reg();return {r,sub:await r.pushManager.getSubscription()}}catch(e){return {r:null,sub:null}}}

async function detect(){
  if(!PUSH){state='unsupported';return}
  if(Notification.permission=='denied'){state='blocked';return}
  const {sub}=await current();
  state=sub&&Notification.permission=='granted'?'on':'off';
  if(sub&&A.token())A.call('/admin/push',{method:'POST',body:{subscription:sub.toJSON()}}).catch(()=>{});   // keep the server's copy fresh
}

async function enable(){
  const cfg=await A.call('/admin/push');
  if(!cfg.enabled||!cfg.publicKey){state='unavailable';return alert('Push alerts are not set up on the server yet (VAPID keys missing). The panel will still check for new orders while it is open.')}
  const perm=await Notification.requestPermission();
  if(perm!='granted'){state=perm=='denied'?'blocked':'off';return}
  const {r}=await current();if(!r)throw new Error('Could not start the notification service on this device.');
  let sub=await r.pushManager.getSubscription();
  if(!sub)sub=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(cfg.publicKey)});
  await A.call('/admin/push',{method:'POST',body:{subscription:sub.toJSON()}});
  state='on';
}
async function disable(){
  const {sub}=await current();
  if(sub){await A.call('/admin/push',{method:'DELETE',body:{endpoint:sub.endpoint}}).catch(()=>{});await sub.unsubscribe()}
  state='off';
}

/* ---- sound + banner for orders found by the fallback check ---- */
function beep(){try{const c=new (window.AudioContext||window.webkitAudioContext)(),t=c.currentTime;[880,1175].forEach((f,i)=>{const o=c.createOscillator(),g=c.createGain();o.frequency.value=f;o.connect(g);g.connect(c.destination);g.gain.setValueAtTime(.2,t+i*.18);g.gain.exponentialRampToValueAtTime(.001,t+i*.18+.4);o.start(t+i*.18);o.stop(t+i*.18+.45)})}catch(e){}}
const baseTitle=document.title;let flash=0;
function toast(msg){const t=document.getElementById('t');if(t){t.textContent=msg;t.style.display='block';clearTimeout(toast.h);toast.h=setTimeout(()=>t.style.display='none',8000)}
  if(document.hidden){clearInterval(flash);let on=false;flash=setInterval(()=>{document.title=(on=!on)?'● New order!':baseTitle;if(!document.hidden){clearInterval(flash);document.title=baseTitle}},1000)}}

let seen=null,since=0;
const stamp=o=>Math.max(Number(o.createdAt)||0,Number(o.paidAt)||0);
async function poll(){
  try{
    if(!A.token()||!window.RVAdmin||!RVAdmin.ready()||!RVAdmin.can('orders.read'))return;
    if(!seen){seen=new Set(S.orders.map(o=>o.id));since=S.orders.reduce((m,o)=>Math.max(m,stamp(o)),0);return}
    const r=await A.call('/admin/orders?since='+(since-1000));
    const fresh=(r.orders||[]).filter(o=>!seen.has(o.id)&&o.source=='store'&&o.status!='pending_payment'&&o.status!='cancelled');
    (r.orders||[]).forEach(o=>{if(o.status!='pending_payment')seen.add(o.id);since=Math.max(since,stamp(o))});
    if(fresh.length){beep();toast(fresh.length==1?`New order #${fresh[0].id} · ₹${Number(fresh[0].total).toLocaleString('en-IN')}`:`${fresh.length} new orders`);await RVAdmin.refresh()}
  }catch(e){/* offline or signed out: try again next time */}
}
setInterval(poll,30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){document.title=baseTitle;poll()}});

window.RVN={
  bind(){
    const b=document.getElementById('nf');if(!b)return;
    paintBtn();
    if(!RVN.done){RVN.done=true;detect().then(paintBtn)}
    b.onclick=async()=>{if(busy||state=='unsupported')return state=='unsupported'?alert('This browser cannot show push notifications here. On iPhone, open the panel from the Home Screen (Share → Add to Home Screen). The panel still checks for new orders while it is open.'):0;
      busy=true;paintBtn();
      try{state=='on'?await disable():await enable()}catch(e){alert(e.message||'Could not change alerts')}
      busy=false;paintBtn()};
  }
};
})();
