/* Starts the app. The plan lives in a private repository: it loads only with the owner's access key. */
(()=>{
const REPO='quietdrill-27/pt-log',PLAN='plan.js',KEY='ptapp.plan',LS='ptapp.v1';
const $=id=>document.getElementById(id);
const st=()=>{try{return JSON.parse(localStorage.getItem(LS))||{}}catch(e){return{}}};
const get=tok=>fetch(`https://api.github.com/repos/${REPO}/contents/${PLAN}`,{cache:'no-store',headers:{Authorization:'Bearer '+tok,Accept:'application/vnd.github.raw'}});
const load=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.body.appendChild(s)});
async function start(code){const u=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));await load(u);for(const f of ['js/body.js','js/music.js','js/app.js'])await load(f)}
function lockUI(msg){document.body.classList.add('locked');let L=$('lock');if(!L){L=document.createElement('div');L.id='lock';document.body.appendChild(L)}
 L.innerHTML=`<div class="wrap" style="max-width:420px;text-align:center"><img src="icons/icon-192.png" alt="" style="width:72px;border-radius:16px"><h2 style="margin:12px 0 10px">Locked</h2><p class="soft">Enter your access key. It needs signal this one time.</p><input type="password" id="lkKey" placeholder="github_pat_..." autocomplete="off" style="width:100%"><div class="row" style="justify-content:center;margin-top:12px"><button class="go" id="lkGo">Unlock</button></div><p class="small" id="lkMsg" style="min-height:1.5em;color:var(--acc)">${msg||''}</p></div>`;
 L.classList.add('on');const go=async()=>{const k=$('lkKey').value.trim(),m=$('lkMsg');if(!k){m.textContent='Enter the key first';return}m.textContent='Checking...';
  try{const r=await get(k);if(!r.ok){m.textContent='That key does not open your app. Check it and try again.';return}const code=await r.text();
   const S=st();S.tok=k;localStorage.setItem(LS,JSON.stringify(S));localStorage.setItem(KEY,code);L.classList.remove('on');L.innerHTML='';document.body.classList.remove('locked');start(code)}
  catch(e){m.textContent='Could not reach GitHub. Try again with signal.'}};
 $('lkGo').onclick=go;$('lkKey').onkeydown=e=>{if(e.key==='Enter')go()};setTimeout(()=>$('lkKey').focus(),50)}
const tok=st().tok,code=localStorage.getItem(KEY);
if(tok&&code){start(code);
 /* refresh the saved plan in the background for next time */
 get(tok).then(r=>r.ok?r.text():null).then(t=>{if(t&&t!==code)localStorage.setItem(KEY,t)}).catch(()=>{})}
else if(tok){get(tok).then(r=>{if(!r.ok)throw 0;return r.text()}).then(t=>{localStorage.setItem(KEY,t);start(t)}).catch(()=>lockUI('Needs signal once to load your plan.'))}
else lockUI();
window.ptLock=()=>{localStorage.removeItem(KEY);location.reload()};
})();
