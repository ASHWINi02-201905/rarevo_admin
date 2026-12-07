/* Admin panel <-> backend */
(function(){
  const API=window.RV_API||'',TK='rv_admin_token';
  const tok=()=>{try{return localStorage.getItem(TK)||''}catch(e){return ''}};
  window.ADM={
    token:tok,
    setToken(t){try{t?localStorage.setItem(TK,t):localStorage.removeItem(TK)}catch(e){}},
    img:p=>!p?'':/^(https?:|data:)/.test(p)?p:API+p,
    async call(path,opt){
      opt=opt||{};const h={};if(opt.body)h['Content-Type']='application/json';
      if(tok())h.Authorization='Bearer '+tok();
      let r;try{r=await fetch(API+'/api'+path,{method:opt.method||'GET',headers:h,body:opt.body?JSON.stringify(opt.body):undefined})}
      catch(e){throw new Error('Cannot reach the backend at '+(API||location.origin)+'. Is it running?')}
      let j={};try{j=await r.json()}catch(e){}
      if(!r.ok){const er=new Error(j.error||'Request failed');er.status=r.status;throw er}
      return j;
    },
    async login(id,pw){const r=await this.call('/admin/login',{method:'POST',body:{email:id,password:pw}});this.setToken(r.token);return r},
    logout(){this.setToken('')},
    /* shrink the photo in the browser, upload it, return the stored file name */
    upload(file){return new Promise((res,rej)=>{
      const fr=new FileReader();fr.onerror=()=>rej(new Error('Could not read image'));
      fr.onload=()=>{const im=new Image();im.onerror=()=>rej(new Error('Not a valid image'));
        im.onload=async()=>{const M=1400,k=Math.min(1,M/Math.max(im.width,im.height)),c=document.createElement('canvas');
          c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
          try{res((await ADM.call('/admin/uploads',{method:'POST',body:{data:c.toDataURL('image/jpeg',.85)}})).file)}catch(e){rej(e)}};
        im.src=fr.result};
      fr.readAsDataURL(file)})}
  };
})();
