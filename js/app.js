/* PT app. Needs data.js, body.js and music.js first. */
{
const KEYS=['mon','tue','wed','thu','fri','sat','min'],DOW=['sun','mon','tue','wed','thu','fri','sat'],DN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const CHEER=['That is how a habit is built: one session you did not skip.','Done. The person who passes the test is made of nights like this one.','Logged. Your future self just got a little stronger.','Good work. Rest, eat your protein, and come back tomorrow.','Another one in the bank. Consistency beats intensity.'];
const MODES={home:{n:'Normal',d:'Your normal week: six sessions, one rest day.'},
 runs:{n:'Run block',d:'Runs on Tue, Fri and Sat, strength on Mon and Thu, hips routine on Wed.'},
 fast:{n:'Fasting',d:'Same week, one set fewer and one engine round. Eat something light first, sip water between sets.'},
 busy:{n:'Busy or travel',d:'The 15-minute day on every training day. Keeps the streak.'},
 test:{n:'Test week',d:'A lighter week so you test fresh. Test on Saturday.'},
 recovery:{n:'Recovery',d:'Ill or injured: a gentle routine each day. Counts as kept. See a doctor for pain.'}};
const LIGHTS=[['green','#4d6b2e','Green: good to go','Slept reasonably, soreness mild. Train as planned.'],['yellow','#c79a14','Yellow: tired or sore','Poor sleep, very sore, or numbers dropped. One set fewer on every move.'],['red','#b23a2a','Red: run down or ill','The 15-minute day instead. Pain or illness: rest and see a doctor.'],['loui','#7a4fb5','Loui: I just don\'t feel like it','A 5-minute starter. Then you choose: stop with your streak kept, or carry on.']];

/* ---------- helpers ---------- */
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast=m=>{const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),2800)};
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const tday=()=>ymd(new Date());
const pd=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const addD=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ymd(d)};
const dowOf=s=>pd(s).getDay();
const nice=s=>pd(s).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'});
const isLastSat=s=>dowOf(s)===6&&pd(addD(s,7)).getMonth()!==pd(s).getMonth();
const mmss=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const parseT=t=>{t=String(t||'').trim();if(!t)return null;const p=t.split(':').map(Number);if(p.some(isNaN))return null;return p.length===3?p[0]*3600+p[1]*60+p[2]:p.length===2?p[0]*60+p[1]:p[0]*60};
const weekStart=s=>addD(s,-((dowOf(s)+6)%7));
const sum=a=>a.reduce((x,y)=>x+(+y||0),0);

/* ---------- storage ---------- */
const LS='ptapp.v1',LIVE='ptapp.live';
const CFG0={goal:{},rest:0,warm:5,lead:5,beeps:true,vrate:1,days:[1,2,3,4,5,6],bar:false,kgs:[6,8],wu:'in',ru:'km',ov:{},add:{}};
let ST=(()=>{try{return JSON.parse(localStorage.getItem(LS))||{}}catch(e){return{}}})();
ST=Object.assign({log:[],pend:[],del:[],mode:'home'},ST);ST.mode={post:'home',leave:'runs',duty:'busy'}[ST.mode]||ST.mode;if(!MODES[ST.mode])ST.mode='home';ST.cfg=Object.assign({},CFG0,ST.cfg||{});
const C=()=>ST.cfg;
const G=()=>C().goal||{};/* personal goals: set in Settings, never in this public code */
const gRun=()=>G().run||0,gDist=()=>G().dist||3.2187;
const save=()=>{try{localStorage.setItem(LS,JSON.stringify(ST))}catch(e){toast('Phone storage is full. Back up and delete old photos.')}};
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
const byDate=()=>{const m={};for(const x of ST.log)(m[x.d]=m[x.d]||[]).push(x);return m};

/* ---------- backup to the private GitHub repo ---------- */
const GH={repo:'quietdrill-27/pt-log',path:'log.json'};
let syncMsg='Saved on this phone',syncing=false;
const setSync=m=>{syncMsg=m;for(const e of document.querySelectorAll('.syncLine'))e.textContent=m};
const b64e=s=>btoa(unescape(encodeURIComponent(s))),b64d=s=>decodeURIComponent(escape(atob(s.replace(/\n/g,''))));
const sync=async()=>{if(!ST.tok){setSync('Saved on this phone. Add your GitHub key in Settings to back it up.');return}
 if(!navigator.onLine){setSync('Saved on this phone. Backs up when there is signal.');return}
 if(syncing)return;syncing=true;setSync('Backing up...');
 const url=`https://api.github.com/repos/${GH.repo}/contents/${GH.path}`,H={Authorization:'Bearer '+ST.tok,Accept:'application/vnd.github+json'};
 try{for(let tries=0;tries<3;tries++){
   const r=await fetch(url+'?t='+Date.now(),{headers:H,cache:'no-store'});
   let remote={log:[],deleted:[]},sha;
   if(r.status===200){const j=await r.json();sha=j.sha;try{remote=JSON.parse(b64d(j.content))}catch(e){}}
   else if(r.status!==404)throw new Error(r.status===401||r.status===403?'key':'http');
   const rdel=remote.deleted||[],del=new Set([...rdel,...ST.del]),m=new Map();
   /* newer edit wins when the same session exists on both sides */
   for(const s of [...(remote.log||[]),...ST.log])if(s&&s.id&&!del.has(s.id)){const o=m.get(s.id);if(!o||(s.ed||0)>=(o.ed||0))m.set(s.id,s)}
   const log=[...m.values()].sort((a,b)=>a.t0-b.t0);
   const cfgOut=JSON.parse(JSON.stringify(ST.cfg)),changed=!sha||JSON.stringify(log)!==JSON.stringify(remote.log||[])||del.size!==rdel.length||JSON.stringify(remote.cfg||{})!==JSON.stringify(cfgOut)||remote.mode!==ST.mode;
   if(!ST.cfgSeen&&remote.cfg){ST.cfg=Object.assign({},CFG0,remote.cfg);ST.mode=remote.mode||ST.mode}
   ST.cfgSeen=1;
   if(changed){const body={message:'Log '+tday(),content:b64e(JSON.stringify({updated:new Date().toISOString(),mode:ST.mode,cfg:ST.cfg,log,deleted:[...del]},null,1))};if(sha)body.sha=sha;
    const p=await fetch(url,{method:'PUT',headers:H,body:JSON.stringify(body)});
    if(p.status===409||p.status===422)continue;
    if(!p.ok)throw new Error(p.status===401||p.status===403||p.status===404?'key':'http')}
   ST.log=log;ST.pend=[];ST.del=[];save();
   setSync('Saved on this phone and backed up at '+new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}));render();break}
 }catch(e){setSync(e.message==='key'?'Backup failed. Check your GitHub key in Settings.':'Saved on this phone. Backs up when there is signal.')}
 syncing=false};
addEventListener('online',()=>sync());
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')sync()});
const addLog=s=>{s.ed=Date.now();ST.log.push(s);ST.log.sort((a,b)=>a.t0-b.t0);ST.pend.push(s.id);save();sync()};

/* ---------- audio, voice, screen ---------- */
let AC=null;
window.ac=()=>{try{if(navigator.audioSession&&navigator.audioSession.type!=='playback')navigator.audioSession.type='playback';AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state!=='running')AC.resume()}catch(e){}return AC};
/* iPhone: sound must be unlocked by a tap. Every tap keeps audio and voice ready, and plays sound even with the silent switch on. */
let VOX=null,vUnl=false;const pickV=()=>{try{const v=speechSynthesis.getVoices();VOX=v.find(x=>/en[-_]GB/i.test(x.lang)&&x.localService)||v.find(x=>/en[-_]GB/i.test(x.lang))||v.find(x=>/^en/i.test(x.lang))||null}catch(e){}};
if(window.speechSynthesis){pickV();speechSynthesis.onvoiceschanged=pickV}
const unlockAudio=()=>{ac();if(!vUnl&&window.speechSynthesis){vUnl=true;try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u)}catch(e){}}};
document.addEventListener('touchend',unlockAudio,{passive:true});document.addEventListener('click',unlockAudio,true);
const beep=(f=880,d=.12,v=.25)=>{if(!C().beeps)return;const a=ac();if(!a)return;const o=a.createOscillator(),g=a.createGain();o.frequency.value=f;o.connect(g);g.connect(a.destination);g.gain.setValueAtTime(v,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+d);o.start();o.stop(a.currentTime+d+.02)};
let sayT=0;const say=t=>{if(ST.voice===false||!window.speechSynthesis)return;try{const go=()=>{const u=new SpeechSynthesisUtterance(t);if(!VOX)pickV();if(VOX)u.voice=VOX;u.lang=VOX?VOX.lang:'en-GB';u.rate=C().vrate||1;u.volume=1;u.onstart=()=>duck(true);u.onend=u.onerror=()=>duck(false);speechSynthesis.speak(u);if(speechSynthesis.paused)speechSynthesis.resume()};
 clearTimeout(sayT);if(speechSynthesis.speaking||speechSynthesis.pending){speechSynthesis.cancel();sayT=setTimeout(go,120)}else go()}catch(e){}};
const buzz=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
let WL=null;const wake=async on=>{try{if(on&&!WL&&navigator.wakeLock)WL=await navigator.wakeLock.request('screen');if(!on&&WL){await WL.release();WL=null}}catch(e){}};
const secWords=s=>s>=60&&s%60===0?(s/60)+(s===60?' minute':' minutes'):s>=60?Math.floor(s/60)+' minutes '+(s%60)+' seconds':s+' seconds';

/* ---------- sessions, modes, settings ---------- */
const isSets=st=>st&&st.t==='sets';
function getS(key){const c=C(),ov=c.ov[key]||{};let out=[];
 D[key].s.forEach((st,i)=>{if(st===WARM)st=WARMS[c.warm]||WARM;const o=ov[i];if(o&&o.off)return;if(isSets(st)&&o)st={...st,...o,t:'sets'};
  if(isSets(st)&&E[st.k].bar&&!c.bar)return;out.push({...st,_i:i})});
 const add=(c.add[key]||[]).map((a,j)=>({t:'sets',...a,_i:'a'+j}));
 if(add.length){const last=out[out.length-1];if(last&&last.t==='run'&&/Stretch/.test(last.title))out.splice(out.length-1,0,...add);else out.push(...add)}
 return out}
const kegelDays=()=>new Set(ST.log.filter(x=>x.kind==='routine'&&x.r==='kegel').map(x=>x.d)).size;
const kegelHold=()=>Math.min(10,3+Math.floor(kegelDays()/5));
function sessDef(k){if(D[k])return{...D[k],s:getS(k)};if(RT[k])return{...RT[k],s:k==='kegel'?kegelSteps(kegelHold()):RT[k].s,rt:1};return null}
function planFor(d){const dow=dowOf(d),m=ST.mode;
 if(m==='recovery')return{type:'routine',key:['sleep','back','hips','shoulders','full','back','hips'][dow]};
 if(!C().days.includes(dow))return{type:'rest'};
 if(m==='busy')return{type:'sess',key:'min'};
 if(m==='runs'){const L={1:'s:mon',2:'r:int',3:'o:hips',4:'s:thu',5:'r:tempo',6:'r:easy',0:'o:full'}[dow];const[t,k]=L.split(':');return{type:t==='s'?'sess':t==='r'?'run':'routine',key:k}}
 if((m==='test'&&dow===6)||(isLastSat(d)&&m!=='fast'))return{type:'test'};
 return{type:'sess',key:dow===0?'wed':DOW[dow]}}
const light=()=>W&&W.light;
function SS(){const def=sessDef(W.day);let s=def.s;const red=W.light==='yellow'||['fast','test'].includes(W.mode);
 s=s.map(st=>{st={...st};if(isSets(st)){if(red)st.sets=Math.max(1,st.sets-1);st.rest=Math.max(15,st.rest+(C().rest||0))}if(st.t==='run'&&st.rounds>1&&(red||W.mode==='fast'))st.rounds=st.rounds-1;return st});return s}

/* ---------- stats ---------- */
const kept=x=>['full','min','test','run','loui'].includes(x.kind)||(x.kind==='routine'&&x.keep);
const keptDates=()=>{const s=new Set();for(const x of ST.log)if(kept(x))s.add(x.d);return s};
const isRestDay=d=>!C().days.includes(dowOf(d))&&ST.mode!=='recovery';
const streak=()=>{const k=keptDates();let d=tday(),n=0,i=0;if(!k.has(d))d=addD(d,-1);
 while(i++<1000){if(k.has(d)){n++;d=addD(d,-1)}else if(isRestDay(d)){d=addD(d,-1)}else break}return n};
const best=()=>{const k=keptDates();if(!k.size)return 0;let d=[...k].sort()[0],end=tday(),b=0,c=0;
 while(d<=end){if(k.has(d)){c++;b=Math.max(b,c)}else if(!isRestDay(d)&&d!==end)c=0;d=addD(d,1)}return b};
const wkCount=(ws=weekStart(tday()))=>{const k=keptDates();let n=0;for(let i=0;i<7;i++)if(k.has(addD(ws,i)))n++;return n};
const target=()=>C().days.length;
const lastFor=k=>{for(let i=ST.log.length-1;i>=0;i--){const x=ST.log[i];if(x.ex&&x.ex[k]&&x.ex[k].some(v=>v>0))return x}return null};
const lastTest=f=>{for(let i=ST.log.length-1;i>=0;i--){const x=ST.log[i];if(x.kind==='test'&&x.test&&x.test[f]!=null)return[x.test[f],x.d]}return[null,'']};
/* push-up and crunch sets start at 60% of the last test, never above the plan */
const ladTop=()=>{const[v]=lastTest('pu');return v==null?4:Math.max(2,Math.min(8,Math.round(v/2)))};
const lo=st=>{const k=st.k;if(k==='ladder'){const n=ladTop();return n*(n+1)/2}if(k!=='pushup'&&k!=='crunch')return st.lo;const[v]=lastTest(k==='pushup'?'pu':'cr');return v==null?(k==='pushup'?5:15):Math.min(st.lo,Math.max(k==='pushup'?3:5,Math.round(v*.6)))};
/* Smart coach: aims go up when you hit them, hold when you miss, and ease off after two misses. */
const AW={};const lastN=(k,n)=>{const o=[];for(let i=ST.log.length-1;i>=0&&o.length<n;i--){const x=ST.log[i];if(x.ex&&x.ex[k]&&x.ex[k].some(v=>v>0))o.push(x)}return o};
const aim=(st,k)=>{const[x,y]=lastN(k,2),L=lo(st),e=E[k],t=e.u==='s',cap=k==='ladder'?L:e.cap||(t?60:25),top=Math.max(cap,L),up=t?5:1;
 const harder=(e.alt||[]).find(q=>E[q]&&(E[q].cap||0)<=(e.cap||99)&&/Decline|Close|Push-ups$|Sit-ups|Split|Single/.test(E[q].n)),easier=(e.alt||[])[0];
 if(!x){AW[k]='First time: the aim is a starting point. Log what you really do.';return Array(st.sets).fill(L)}
 const last=x.ex[k],full=a=>a.length>=st.sets&&a.every(v=>v>=L),hit=full(last),atTop=last.every(v=>v>=top);
 if(atTop&&y&&y.ex[k].every(v=>v>=top)){AW[k]='Top of the range two sessions running. Level up: '+(e.kg?'use a heavier dumbbell, or ':'')+'lower each rep over 4 seconds'+(harder?', or swap to '+E[harder].n+' in Plan':'')+'.';return Array(st.sets).fill(top)}
 if(hit){const f=x.feel,st2=f==='Hard'?0:f==='Easy'?2*up:up;AW[k]=f==='Hard'?'You hit every set, but it felt hard. Same numbers today: own them.':'You hit every set last time: '+(f==='Easy'?'it felt easy, so +'+2*up:'+'+up)+(t?' seconds.':' rep'+(st2>1?'s':'')+' each set.');return Array.from({length:st.sets},(_,i)=>Math.min((last[i]??last[last.length-1])+st2,top))}
 if(y&&!full(y.ex[k])){AW[k]='Short of the target two sessions running. 10% easier today, perfect form'+(easier?'. Or swap to '+E[easier].n+' in Plan for a while':'')+'.';return Array.from({length:st.sets},(_,i)=>Math.max(1,Math.round((last[i]??last[last.length-1]??L)*.9)))}
 AW[k]='Some sets came up short last time. Same numbers again: beat them.';return Array.from({length:st.sets},(_,i)=>Math.max(1,last[i]??last[last.length-1]??L))};
const bestSet=k=>{let b=0,d='';for(const x of ST.log)for(const v of (x.ex&&x.ex[k])||[])if(v>b){b=v;d=x.d}return[b,d]};
const testBest=(f,low)=>{let b=null,d='';for(const x of ST.log)if(x.kind==='test'&&x.test&&x.test[f]){const v=x.test[f];if(b===null||(low?v<b:v>b)){b=v;d=x.d}}return[b,d]};
const runs=()=>ST.log.filter(x=>x.kind==='run'&&x.run);
const best2=()=>{let b=null;for(const x of runs())if(x.run.type==='trial'&&x.run.time&&(b===null||x.run.time<b.run.time))b=x;const[t]=testBest('run',1);if(t&&(!b||t<b.run.time))return t;return b?b.run.time:null};
const weeksIn=()=>{if(!ST.log.length)return 1;const f=lastTest('pu')[1]||ST.log.map(x=>x.d).sort()[0];return Math.floor((pd(tday())-pd(weekStart(f)))/(7*864e5))+1};
const mins=x=>x.t1&&x.t0?Math.max(1,Math.round((x.t1-x.t0)/6e4)):0;
const title=x=>x.kind==='test'?'Monthly test':x.kind==='run'?(RUNS[x.run&&x.run.type]||{h:'Run'}).h:x.kind==='routine'?(RT[x.r]||{h:'Routine'}).h:x.kind==='waist'?'Waist':(D[x.day]||{h:''}).h;

/* ---------- pictures ---------- */
const pics=k=>`<div class="pics"><img src="${src(k,0)}" alt="${esc(E[k].n)}, start" loading="lazy"><img src="${src(k,1)}" alt="${esc(E[k].n)}, finish" loading="lazy"></div>`;
const stage=k=>`<div class="stage" data-k="${k}"><img src="${src(k,0)}" alt="${esc(E[k].n)}, start"><img src="${src(k,1)}" alt="${esc(E[k].n)}, finish"><span>Start and finish</span></div>`;
const coachHTML=(k,vid=true)=>{const e=E[k],st=e.st||e.c;return `<div class="coach"><b class="small">Coach</b><ol>${st.map(t=>`<li>${esc(t)}</li>`).join('')}</ol>${e.x&&e.x.length?`<p class="small"><b>Avoid:</b> ${esc(e.x.join(' '))}</p>`:''}${vid?`<p class="small"><a href="${yt(e.q||e.n)}" target="_blank" rel="noopener">Watch a video</a> <span class="soft">(needs signal)</span></p>`:''}</div>`};
const coachSay=k=>{const e=E[k];return C().coachv===false?'':' '+(e.st||e.c).join(' ')};
const mapOf=k=>{const[p,s]=musc(k);return `<div class="mus-row">${BODY(p,s)}<p class="small"><b>Muscles</b><br>${esc(muscText(k))||'Whole body'}</p></div>`};
setInterval(()=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;for(const s of document.querySelectorAll('#player .stage'))s.classList.toggle('b')},1400);
const unit=st=>E[st.k].u==='s'?' s':'';
const tgt=st=>isSets(st)?`${st.sets} x ${lo(st)<st.lo?lo(st)+'+':st.lo===st.hi?st.lo:st.lo+'-'+st.hi}${unit(st)}${E[st.k].each?' each side':''}, rest ${st.rest} s`:st.t==='run'?`${st.items.length} parts${st.rounds>1?' x '+st.rounds+' rounds':''}, ${mmss(sum(st.items.map(i=>i[1]))*st.rounds+st.rest*(st.items.length*st.rounds-1))}`:`${st.rounds} rounds`;
const sessMin=s=>Math.round(sum(s.map(st=>isSets(st)?st.sets*(40+st.rest)/60:st.t==='run'?(sum(st.items.map(i=>i[1]))*st.rounds+st.rest*st.items.length*st.rounds)/60:12)));

/* ---------- routing ---------- */
const VIEWS=['today','plan','run','timer','progress','test','settings'];
let planDay=null,planSeg='week',planEdit=null,histOpen=null,moveFilter='All';
function route(){let h=location.hash.slice(1);
 if(KEYS.includes(h)){planDay=h;planSeg='week';h='plan'}else if(h==='routines'||h==='moves'||h==='sd'){planSeg=h;h='plan'}
 if(!VIEWS.includes(h))h='today';
 for(const v of VIEWS)$('v-'+v).classList.toggle('on',v===h);
 for(const a of document.querySelectorAll('.tabs a'))a.classList.toggle('on',a.dataset.v===h||(h==='test'&&a.dataset.v==='progress'));
 render()}
function render(){const s=streak();$('streakChip').textContent='Streak '+s;
 renderToday();renderPlan();renderRun();renderProg();renderTest();renderSettings();if(!$('timerV').innerHTML)renderTimer()}

/* ---------- today ---------- */
function renderToday(){const d=tday(),m=byDate(),done=(m[d]||[]).filter(kept),s=streak(),ws=weekStart(d),pl=planFor(d),live=getLive();
 const yest=addD(d,-1),missedY=ST.log.length&&!keptDates().has(yest)&&!isRestDay(yest);
 const loui=ST.log.filter(x=>x.light==='loui'&&x.d>=ws).length;
 const line=done.length?`Done for today. That is ${wkCount()} of ${target()} this week.`:loui>=3?'Three Loui days this week. Is something heavier going on? Sleep, food, stress: worth a look on Sunday.':s>=3?s+' days in a row. Keep the chain going.':missedY?'Yesterday slipped. That is fine. The rule is simple: never miss twice.':'One session at a time. Start, and the rest follows.';
 $('hi').textContent=(done.length?'Well done':'Ready')+(ST.name?', '+ST.name:'');
 let h=`<div class="row" style="justify-content:space-between"><p class="soft" style="font-size:18px;margin:0;flex:1 1 260px">${esc(line)}</p><button class="chip" data-act="modes" aria-label="Change mode">Mode: ${esc(MODES[ST.mode].n)}</button></div>`;
 if(ST.modeSheet)h+=`<div class="card pad" style="margin-top:12px"><h3>Choose a mode</h3><p class="small soft">It changes what Today gives you. Your log and streak stay the same.</p><div class="lst">${Object.entries(MODES).map(([k,v])=>`<button data-act="setmode" data-v="${k}" class="${ST.mode===k?'sel':''}"><b>${v.n}</b><br><span class="small soft">${v.d}</span></button>`).join('')}</div></div>`;
 if(live&&sessDef(live.day))h+=`<div class="note" style="margin:12px 0"><b>Workout in progress:</b> ${esc(sessDef(live.day).h)}. <button class="go" data-act="resume" style="margin-left:8px">Carry on</button></div>`;
 if(!ST.log.some(x=>x.kind==='test'))h+=`<div class="note" style="margin:12px 0"><b>First step: a 15-minute baseline test.</b> Push-ups and crunches, 2 minutes each. Then every target fits your real level. <a href="#test">Do the baseline</a></div>`;
 h+='<div style="margin-top:12px">';
 if(pl.type==='rest')h+=`<div class="card pad"><span class="tag">${nice(d)}</span><h2>Rest day</h2><p>Walk, stretch, eat well. Rest days never break your streak.</p><div class="row"><button data-act="start" data-k="full">Full-body stretch, 10 min</button><a href="#routines">All routines</a></div></div>`;
 else if(pl.type==='test')h+=`<div class="card pad"><span class="tag">${nice(d)}</span><h2>Test day</h2><p>Push-ups and crunches, 2 minutes each. Warm up first. This replaces today's session.</p><div class="row"><a class="btn go" href="#test">Open the test</a><button data-act="start" data-k="${DOW[dowOf(d)]==='sun'?'wed':DOW[dowOf(d)]}">Train instead</button></div></div>`;
 else if(pl.type==='run'){const r=RUNS[pl.key];h+=`<div class="card pad"><span class="tag">${nice(d)} · Run block</span><h2>${esc(r.h)}</h2><p>${esc(r.l)}</p><div class="row"><button class="go" data-act="runstart" data-k="${pl.key}">Start run</button><button data-act="start" data-k="ankles">Ankles first, 5 min</button></div></div>`}
 else if(pl.type==='routine'){const r=RT[pl.key];h+=`<div class="card pad"><span class="tag">${nice(d)} · ${esc(MODES[ST.mode].n)}</span><h2>${esc(r.h)}</h2><p>${esc(r.l)}</p><p class="small soft">${ST.mode==='recovery'?'Gentle only. This counts as a kept day.':''}</p><div class="row"><button class="go" data-act="start" data-k="${pl.key}">Start</button><a href="#routines">Pick another</a></div></div>`}
 else{const k=pl.key,x=sessDef(k),fk=(x.s.find(isSets)||{}).k||(x.s[1]&&x.s[1].items?x.s[1].items[0][0]:'pushup');
  h+=`<article class="card hero"><div class="pics"><img src="${src(fk,1)}" alt="${esc(E[fk].n)}"></div><div class="pad"><span class="tag">${nice(d)}${ST.mode!=='home'?' · '+esc(MODES[ST.mode].n):''}</span><h2>${esc(x.h)}</h2><p>${esc(x.l)}</p><p class="soft small">${x.s.length} parts · about ${sessMin(x.s)} min</p><ol class="cue small">${x.s.map(st=>`<li>${esc(isSets(st)?E[st.k].n:st.title)}</li>`).join('')}</ol><div class="row" style="margin-top:12px"><button class="go" data-act="start" data-k="${k}">${done.length?'Train again':'Start workout'}</button>${k!=='min'?'<button data-act="start" data-k="min">15-min day</button>':''}</div></div></article>`}
 h+='</div>';
 const kd=ST.log.some(x=>x.kind==='routine'&&x.r==='kegel'&&x.d===d),kst=(()=>{const ds=new Set(ST.log.filter(x=>x.r==='kegel').map(x=>x.d));let n=0,q=ds.has(d)?d:addD(d,-1);while(ds.has(q)){n++;q=addD(q,-1)}return n})();
 h+=`<div class="grid2" style="margin-top:14px"><div class="card pad"><span class="tag">Daily · 5 min</span><h3>Pelvic floor</h3><p class="small soft">${kd?'Done today. ':''}${kst} day${kst===1?'':'s'} in a row. Holds are ${kegelHold()} s now.</p><button data-act="start" data-k="kegel" ${kd?'':'class="go"'}>${kd?'Again':'Start'}</button></div><div class="card pad"><span class="tag">Stretch</span><h3>Routines</h3><p class="small soft">Before sleep, back, hips, shoulders, ankles.</p><div class="row"><button data-act="start" data-k="sleep">Before sleep</button><a href="#routines">All</a></div></div></div>`;
 h+=`<h3 style="margin-top:22px">This week</h3><div class="week">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((n,i)=>{const dd=addD(ws,i),l=(m[dd]||[]).filter(kept);const c=l.some(x=>x.light==='loui')?'l':l.some(x=>x.kind==='full'||x.kind==='test'||x.kind==='run')?'y':l.length?'m':dd===d?'t':isRestDay(dd)?'r':'';return `<div>${n}<i class="${c}" title="${nice(dd)}"></i></div>`}).join('')}</div>`;
 const[pb]=bestSet('pushup');
 h+=`<div class="stats" style="margin-top:18px"><div class="card"><div class="soft small">Streak</div><div class="big">${s}</div><div class="soft small">best ${best()}</div></div><div class="card"><div class="soft small">This week</div><div class="big">${wkCount()}<small>/${target()}</small></div><div class="soft small">kept days</div></div><div class="card"><div class="soft small">Best push-up set</div><div class="big">${pb}</div><div class="soft small">${G().pu?'goal '+G().pu+' in the test':'set a goal in Settings'}</div></div></div>`;
 h+=`<p class="small soft syncLine" style="margin-top:16px">${esc(syncMsg)}</p>`;
 $('today').innerHTML=h}

/* ---------- plan: week, routines, all moves ---------- */
function renderPlan(){let h=`<div class="seg" role="tablist">${[['week','Week','#'+(planDay||'mon')],['routines','Stretch','#routines'],['sd','Defence','#sd'],['moves','Moves','#moves']].map(([k,n,href])=>`<a href="${href}" class="${planSeg===k?'on':''}">${n}</a>`).join('')}</div>`;
 if(planSeg==='week'){const k=planDay||(()=>{const p=planFor(tday());return p.type==='sess'?p.key:'mon'})();planDay=k;
  h+=`<nav class="days" aria-label="Days">${KEYS.map(x=>`<a href="#${x}" class="${x===k?'on':''}">${D[x].t}</a>`).join('')}</nav>`;
  const x=sessDef(k);h+=`<h3 style="margin:14px 0 4px">${esc(x.h)}</h3><p>${esc(x.l)}</p><div class="row" style="margin:10px 0 16px"><button class="go" data-act="start" data-k="${k}">Start this workout</button><span class="small soft">Tap Change on any move to edit sets, reps, rest, or swap it.</span></div><div class="grid">`;
  let ext='';
  for(const st of x.s){if(isSets(st)){const key=k+':'+st._i,ed=planEdit===key,e=E[st.k];
    h+=`<article class="card">${pics(st.k)}<div class="pad"><span class="tag">${e.g||'Main work'}</span><h3>${esc(e.n)}</h3><div><b>${esc(tgt(st))}</b></div>${coachHTML(st.k,false)}${mapOf(st.k)}<div class="row"><button data-act="pedit" data-key="${key}">${ed?'Close':'Change'}</button><a href="${yt(e.q||e.n)}" target="_blank" rel="noopener">Video</a></div>${ed?editor(k,st):''}</div></article>`}
   else{const ks=st.t==='run'?st.items.map(i=>i[0]):st.items.map(i=>i[0]);const fold=st.t==='run'&&/Warm|Stretch/.test(st.title);let part='';
    for(const kk of [...new Set(ks)])part+=`<article class="card">${pics(kk)}<div class="pad"><span class="tag">${esc(st.title)}</span><h3>${esc(E[kk].n)}</h3><div><b>${st.t==='run'?st.items.find(i=>i[0]===kk)[1]+' s'+(st.rounds>1?', '+st.rounds+' rounds':''):st.items.find(i=>i[0]===kk)[1]+' per round'}</b></div>${coachHTML(kk,false)}${mapOf(kk)}<a href="${yt(E[kk].q||E[kk].n)}" target="_blank" rel="noopener">Video</a></div></article>`;
    if(fold)ext+=`<details class="card pad" style="margin-top:14px"><summary><b>${esc(st.title)}</b> <span class="soft small">${new Set(ks).size} moves, tap to see</span></summary><div class="grid" style="margin-top:12px">${part}</div></details>`;else h+=part}}
  h+='</div>'+ext;
  const addable=Object.keys(E).filter(q=>!['Warm-up','Stretch','Mobility','Recovery','Pelvic floor','Engine','Self-defence'].includes(E[q].g)&&q!=='ladder'&&q!=='kegelr');
  if(k!=='min')h+=`<div class="card pad" style="margin-top:14px"><b>Add a move to ${esc(D[k].t)}</b><div class="row" style="margin-top:8px"><select id="addSel" aria-label="Move to add">${addable.map(q=>`<option value="${q}">${esc(E[q].n)} (${E[q].g})</option>`).join('')}</select><button data-act="padd" data-k="${k}">Add</button>${Object.keys(C().ov[k]||{}).length||(C().add[k]||[]).length?`<button data-act="preset" data-k="${k}">Reset this day</button>`:''}</div></div>`;
  if(k==='wed'||k==='sat')h+=`<div class="note" style="margin-top:16px">Self-defence is solo practice only. From week 3, add elbows and knees, the sprawl, a back breakfall onto a mattress and wrist-grab escapes. From week 5, 2-minute shadow rounds that combine everything.</div>`;
  if(!C().bar)h+=`<p class="small soft" style="margin-top:12px">Chin-up negatives are hidden until you tick "I have a chin-up bar" in Settings.</p>`}
 else if(planSeg==='sd'){const sk=Object.keys(E).filter(q=>E[q].g==='Self-defence');h+=`<p style="margin-top:12px">Learn each move here, slowly, then drill it in the Wed and Sat sessions. Read the steps, try it at half speed in the air, then check the video when you have signal.</p><div class="note small" style="margin:10px 0">Safety: strike the air only. Never practise on a person, and no throws, chokes or sparring without a qualified instructor.</div><div class="row" style="margin:10px 0"><button class="go" data-act="start" data-k="sdl">Start guided practice, 16 min</button></div><div class="grid">${sk.map(q=>`<article class="card">${pics(q)}<div class="pad"><h3>${esc(E[q].n)}</h3>${coachHTML(q)}${mapOf(q)}</div></article>`).join('')}</div>`}
 else if(planSeg==='routines'){h+=`<p style="margin-top:12px">Every routine is guided: pictures, a timer, and the voice tells you when to switch.</p><div class="grid">${Object.entries(RT).map(([k,r])=>{const s=k==='kegel'?kegelSteps(kegelHold()):r.s,fk=k==='kegel'?'kegel':s[0].items[Math.min(2,s[0].items.length-1)][0];return `<article class="card"><div class="pics" style="grid-template-columns:1fr"><img src="${src(fk,1)}" alt="${esc(r.h)}" loading="lazy"></div><div class="pad"><h3>${esc(r.h)}</h3><p class="small">${esc(r.l)}</p><p class="small soft">${k==='kegel'?'About 7 min · holds '+kegelHold()+' s':s[0].items.length+' moves · '+mmss(sum(s[0].items.map(i=>i[1])))+' min'}</p><button class="go" data-act="start" data-k="${k}">Start</button> ${k!=='kegel'?`<details style="margin-top:8px"><summary class="small">See the moves</summary><ol class="cue small">${s[0].items.map(i=>`<li>${esc(E[i[0]].n)}, ${i[1]} s</li>`).join('')}</ol></details>`:''}</div></article>`}).join('')}</div>`;
  h+=`<div class="card pad" style="margin-top:16px"><h3>Pelvic floor: how to do it right</h3><ul class="cue" style="color:var(--ink)"><li><b>Find the muscles:</b> the ones you would use to stop passing urine and to hold in wind. Squeeze and lift them up and in.</li><li><b>Only those muscles.</b> Glutes, thighs and stomach stay soft. Keep breathing normally.</li><li><b>Relax fully</b> after every squeeze, for as long as you held it.</li><li><b>Progress:</b> start lying down. When it feels easy, do it sitting, then standing. The app adds 1 s to the hold every 5 days you do it, up to 10 s.</li><li><b>Never</b> practise while actually passing urine. Pain, or no control at all: see a doctor.</li></ul></div>`}
 else{const groups=['All',...new Set(Object.values(E).map(e=>e.g).filter(Boolean))];
  h+=`<div class="days" style="margin-top:12px">${groups.map(g=>`<a href="#moves" data-act="mf" data-v="${esc(g)}" class="${moveFilter===g?'on':''}">${esc(g)}</a>`).join('')}</div><div class="grid" style="margin-top:12px">${Object.entries(E).filter(([q,e])=>q!=='kegelr'&&(moveFilter==='All'||e.g===moveFilter)).map(([q,e])=>`<article class="card">${pics(q)}<div class="pad"><span class="tag">${esc(e.g||'')}</span><h3>${esc(e.n)}</h3>${coachHTML(q,false)}${mapOf(q)}<a href="${yt(e.q||e.n)}" target="_blank" rel="noopener">Video</a></div></article>`).join('')}</div>`}
 h+=`<p class="small soft" style="margin-top:16px">Stop each set 1 to 2 reps before you fail. Lower each rep over 2 to 3 s. Some photos show a barbell, kettlebell or bench: use your dumbbells, the floor or a chair the same way. Photos: Free Exercise DB (public domain). Drawings: this app. Videos need internet. Sharp pain or pain over 48 h: stop and see a doctor or physio.</p>`;
 $('planDay').innerHTML=h}
function editor(day,st){const e=E[st.k],alts=[...new Set([...(e.alt||[]),...Object.keys(E).filter(q=>E[q].g===e.g&&q!==st.k&&!['ladder','kegelr'].includes(q))])];
 return `<div class="edit" data-day="${day}" data-i="${st._i}"><div class="row small"><label>Sets <input type="number" min="1" max="10" value="${st.sets}" data-f="sets" style="width:64px"></label><label>Reps ${e.u==='s'?'(s)':''} <input type="number" min="1" value="${st.lo}" data-f="lo" style="width:64px"> to <input type="number" min="1" value="${st.hi}" data-f="hi" style="width:64px"></label><label>Rest (s) <input type="number" min="0" step="15" value="${st.rest}" data-f="rest" style="width:72px"></label></div><div class="row small" style="margin-top:8px"><label>Swap for <select data-f="k"><option value="${st.k}">Keep: ${esc(e.n)}</option>${alts.map(q=>`<option value="${q}">${esc(E[q].n)}</option>`).join('')}</select></label></div><div class="row" style="margin-top:10px"><button class="go" data-act="psave">Save</button><button data-act="poff">Remove from this day</button></div></div>`}

/* ---------- workout player ---------- */
let W=null,RT_=null;
const getLive=()=>{try{return JSON.parse(localStorage.getItem(LIVE))}catch(e){return null}};
const putLive=()=>{try{W?localStorage.setItem(LIVE,JSON.stringify(W)):localStorage.removeItem(LIVE)}catch(e){}};
function start(k){ac();if(!sessDef(k))return;W={day:k,mode:ST.mode,i:0,t0:Date.now(),ex:{},kg:{},runs:{},sd:{}};if(RT[k]||k==='min')W.light='green';putLive();openP()}
function openP(){$('player').classList.add('on');document.body.style.overflow='hidden';wake(true);drawP()}
function closeP(){tsKill();$('player').classList.remove('on');document.body.style.overflow='';stopRun();restOff();gpsOff();wake(false);RP=null;if($('tBox'))setTimer(+$('tw').value||40,+$('tr').value||0,+$('tk').value||1);render()}
const pTop=(t,extra='')=>`<div class="ptop"><button data-act="leave">Pause</button><b>${esc(t)}</b><button data-act="music">Music</button></div><div class="mini" id="miniM"></div>${extra}`;
function drawP(){stopRun();const def=sessDef(W.day);
 if(W.light==null){$('player').innerHTML=`<div class="ptop"><button data-act="leave">Close</button><b>${esc(def.h)}</b><span></span></div><div class="band"><div class="wrap" style="max-width:600px"><h2>How are you today?</h2><p class="soft">Be honest. The plan adjusts, and every choice keeps your streak.</p><div class="lst" style="margin-top:14px">${LIGHTS.map(([v,c,t,d])=>`<button data-act="light" data-v="${v}" style="border-left:8px solid ${c}"><b>${t}</b><br><span class="soft small">${d}</span></button>`).join('')}</div></div></div>`;return}
 if(W.cp){$('player').innerHTML=`${pTop(def.h)}<div class="band"><div class="wrap" style="max-width:600px;text-align:center"><span class="tag" style="color:#7a4fb5">Loui day</span><h2 style="margin-top:6px">You started. That was the hard part.</h2><p style="font-size:18px">Stop here and today counts, streak kept. Or carry on: every extra move is a bonus.</p><div class="row" style="justify-content:center;margin-top:16px"><button class="go" data-act="lgo">Carry on</button><button data-act="lstop">Stop and save</button></div></div></div>`;say('You started. That was the hard part. Stop here, or carry on.');return}
 const s=SS(),n=s.length,st=s[W.i];
 let h=`<div class="pbar"><i style="width:${(W.i/n*100).toFixed(0)}%"></i></div>${pTop(def.h+' · '+Math.min(W.i+1,n)+' of '+n)}<div class="band" style="padding-top:6px"><div class="wrap" style="max-width:680px">`;
 if(!st)h+=finishHTML(s);
 else if(isSets(st)){const k=st.k,e=E[k],a=W.ex[k]||aim(st,k),_aw=AW[k]||aim(st,k),lx=lastFor(k),kg=W.kg[k]??(lx&&lx.kg&&lx.kg[k]!=null?lx.kg[k]:(e.kg||0)),un=e.u==='s'?'s':'reps';
  W.ex[k]=a;W.kg[k]=kg;W.sd[k]=W.sd[k]||[];
  h+=stage(k)+`<h2 style="margin-top:14px">${esc(e.n)}</h2><p><b>${esc(tgt(st))}</b></p>${k==='ladder'?`<p class="note small">Your ladder today: 1 to ${ladTop()} (${lo(st)} reps), twice. It grows as your test number grows.</p>`:''}${(k==='pushup'||k==='ladder')&&lastTest('pu')[0]==null?'<p class="note small">No baseline test yet, so the aim is small. Do the test soon and the numbers will fit you.</p>':''}${coachHTML(k,false)}${mapOf(k)}`;
  h+=`<p class="note small"><b>Coach:</b> ${esc(AW[k]||'')}${lx?' Last time ('+nice(lx.d)+'): '+lx.ex[k].join(', ')+' '+un+(lx.kg&&lx.kg[k]?' at '+lx.kg[k]+' kg':'')+'.':''}</p>`;
  if(e.kg)h+=`<div class="row small" style="margin:8px 0">Weight: ${[0,...C().kgs,...(C().kgs.length>1?[sum(C().kgs.slice(-2))]:[])].filter((v,i,a)=>a.indexOf(v)===i).map(v=>`<button data-act="kg" data-v="${v}" class="${kg===v?'go':''}" style="min-height:40px;font-size:15px">${v?v+' kg':'none'}</button>`).join('')}</div>`;
  h+=a.map((v,i)=>`<div class="set ${W.sd[k][i]?'done':''}"><span class="lab">Set ${i+1}</span><button data-act="dn" data-i="${i}" aria-label="One less">-</button><input type="number" inputmode="numeric" min="0" value="${v}" data-i="${i}" aria-label="Set ${i+1} ${un}"><button data-act="up" data-i="${i}" aria-label="One more">+</button><span class="soft small">${un}${e.each?' each':''}</span>${e.u==='s'&&!W.sd[k][i]?`<button class="tick go" data-act="tsgo" data-i="${i}">Start</button>`:`<button class="tick" data-act="tick" data-i="${i}">${W.sd[k][i]?'Done':'Log set'}</button>`}</div>`).join('')+(e.u==='s'?`<div class="card pad" id="tsBox" style="display:none;margin-top:10px;text-align:center"><div class="phase" id="tsPh">Get ready</div><div class="clock" id="tsClk">0:00</div><div class="row" style="justify-content:center"><button data-act="tsstop">Stop and log</button></div></div><p class="small soft">Tap Start: 5 seconds to get in position, then the clock counts down with beeps. ${e.each?'Do one side, then tap Start again for the other side.':''}</p>`:'');
  h+=`<div class="row" style="margin-top:14px"><button data-act="addset">Add a set</button><a href="${yt(e.q||e.n)}" target="_blank" rel="noopener">Watch a video</a></div>`}
 else if(st.t==='run')h+=runHTML(st);
 else if(st.t==='grid'){W.g=W.g||st.items.map(i=>Array(st.rounds).fill(i[1]));W.gd=W.gd||[];
  h+=`<h2>${esc(st.title)}</h2><p class="soft">One set of each move, then the next round. Change any number to what you really did.</p><div class="grid">${st.items.map(([k,r],j)=>`<article class="card">${pics(k)}<div class="pad"><h3>${esc(E[k].n)}</h3><p class="soft small">${r} per round${E[k].each?', each side':''}</p><div class="row">${W.g[j].map((v,i)=>`<input type="number" inputmode="numeric" value="${v}" data-g="${j}" data-i="${i}" style="width:64px;text-align:center" aria-label="Round ${i+1}">`).join('')}</div></div></article>`).join('')}</div><div class="row" style="margin-top:12px">${Array.from({length:st.rounds},(_,i)=>`<button data-act="gtick" data-i="${i}" class="${W.gd[i]?'go':''}">Round ${i+1} ${W.gd[i]?'done':''}</button>`).join('')}</div>`}
 if(st)h+=`<div class="row" style="margin-top:22px;justify-content:space-between"><button data-act="prev" ${W.i?'':'disabled'}>Back</button><button class="go" data-act="next">${W.i===n-1?'Finish':'Next: '+esc(isSets(s[W.i+1])?E[s[W.i+1].k].n:s[W.i+1].title)}</button></div>`;
 h+='</div></div>';$('player').innerHTML=h;$('player').scrollTo(0,0);drawMini();putLive();
 if(st&&st.t==='run')prepRun(st,$('player'));
 if(TS&&$('tsBox')){$('tsBox').style.display='block';tsDraw()}
 if(isSets(st)&&W.sp!==W.i){W.sp=W.i;const a=W.ex[st.k];say(E[st.k].n+'. '+a.length+' sets of '+a[0]+(E[st.k].u==='s'?' seconds':'')+(E[st.k].each?' each side':'')+'.'+coachSay(st.k))}}
function finishHTML(s){const mn=Math.max(1,Math.round((Date.now()-W.t0)/6e4));
 const rows=s.map((st,i)=>isSets(st)?`<tr><td>${esc(E[st.k].n)}</td><td class="n">${(W.sd[st.k]||[]).some(Boolean)?esc((W.ex[st.k]||[]).filter((v,j)=>W.sd[st.k][j]).join(', ')):'skipped'}</td></tr>`:st.t==='grid'?st.items.map(([k],j)=>`<tr><td>${esc(E[k].n)}</td><td class="n">${W.g?esc(W.g[j].filter((v,r)=>W.gd&&W.gd[r]).join(', ')||'skipped'):'skipped'}</td></tr>`).join(''):`<tr><td>${esc(st.title)}</td><td class="n">${W.runs[i]?'done':'not timed'}</td></tr>`).join('');
 return `<h2>Last step: save it</h2><p>${mn} minutes${W.light==='loui'?', on a Loui day':''}. Here is what you did.</p><table><tbody>${rows}</tbody></table><h3 style="margin-top:18px">How did it feel?</h3><div class="row feel">${['Easy','About right','Hard'].map(f=>`<button data-act="feel" data-v="${f}" class="${W.feel===f?'on':''}">${f}</button>`).join('')}</div><h3 style="margin-top:18px">Note (optional)</h3><textarea id="fNote" placeholder="Training notes: sleep, pain, energy.">${esc(W.note||'')}</textarea><div class="row" style="margin-top:16px"><button class="go" data-act="save">Save</button><button data-act="prev">Back</button></div>`}
function collect(s){const ex={},kg={};
 for(const st of s){if(isSets(st)){const v=(W.ex[st.k]||[]).filter((_,j)=>(W.sd[st.k]||[])[j]).map(Number);if(v.length){ex[st.k]=v;if(E[st.k].kg)kg[st.k]=W.kg[st.k]}}
  if(st.t==='grid'&&W.g)st.items.forEach(([k],j)=>{const v=W.g[j].filter((_,r)=>W.gd&&W.gd[r]).map(Number);if(v.length){ex[k]=(ex[k]||[]).concat(v);if(E[k].kg)kg[k]=E[k].kg}})}
 return{ex,kg}}
function saveW(){const s=SS(),{ex,kg}=collect(s),now=Date.now(),rt=!!RT[W.day];
 const before={};for(const k in ex)before[k]=bestSet(k)[0];
 const x={id:'s'+W.t0.toString(36),d:ymd(new Date(W.t0)),day:W.day,kind:rt?'routine':W.light==='loui'?'loui':W.day==='min'?'min':'full',t0:W.t0,t1:now,ex,kg,runs:Object.keys(W.runs).length,feel:W.feel||'',note:($('fNote')||{}).value||'',light:W.light||'',mode:W.mode};
 if(rt){x.r=W.day;x.keep=ST.mode==='recovery'||planFor(x.d).type==='routine'}
 addLog(x);W=null;putLive();
 const rec=Object.keys(ex).filter(k=>Math.max(...ex[k])>before[k]&&before[k]>0).map(k=>E[k].n+': '+Math.max(...ex[k])+(E[k].u==='s'?' s':''));
 const sk=streak();
 $('player').innerHTML=`<div class="band"><div class="wrap" style="max-width:640px;text-align:center"><span class="tag">Saved</span>${kept(x)?`<div class="big" style="font-size:96px">${sk}</div><p><b>${sk===1?'day':'days'} in a row</b> · ${wkCount()} of ${target()} this week</p>`:`<h2 style="margin:10px 0">${esc(title(x))} done</h2>`}${rec.length?`<div class="note" style="text-align:left;margin:12px 0"><b>New record${rec.length>1?'s':''}:</b> ${esc(rec.join('; '))}</div>`:''}<p style="font-size:19px">${esc(x.light==='loui'?'Showing up on a Loui day is the whole game. Well done.':CHEER[Math.floor(Math.random()*CHEER.length)])}</p><p class="soft small">Tick the PT habit in TickTick. To paste your numbers there, copy this line:</p><textarea id="cLine" readonly>${esc(line(x))}</textarea><div class="row" style="justify-content:center;margin-top:10px"><button data-act="copy">Copy line</button><button class="go" data-act="close">Close</button></div></div></div>`;
 say(rec.length?'Saved. New record. Well done.':'Saved. Well done.')}
const line=s=>`PT ${nice(s.d)} ${title(s)}${s.kind==='test'?': ':' '+mins(s)+' min'+(Object.keys(s.ex||{}).length||s.run?'. ':'')}`+Object.entries(s.ex||{}).map(([k,v])=>`${E[k]?E[k].n:k}${s.kg&&s.kg[k]?' '+s.kg[k]+'kg':''} ${v.join(',')}`).join('; ')+(s.test?[['pu','push-ups'],['cr','crunches'],['pull','pull-ups']].filter(([k])=>s.test[k]!=null).map(([k,n])=>s.test[k]+' '+n).join(', ')+(s.test.run?', 2 miles '+mmss(s.test.run):''):'')+(s.run?`${s.run.dist?s.run.dist+' km, ':''}${s.run.time?mmss(s.run.time):''}${s.run.rpe?', effort '+s.run.rpe+'/10':''}`:'')+(s.feel?'. Feel: '+s.feel:'')+(s.light&&s.light!=='green'?'. Day: '+s.light[0].toUpperCase()+s.light.slice(1):'')+(s.note?'. '+s.note:'');

/* ---------- interval runner (warm-ups, circuits, routines, timer tab, tests) ---------- */
let RUN=null,RTm=null;
const runHTML=st=>`<div id="runBox">${stage(st.items[0][0])}<h2 id="rName" style="margin-top:12px;text-align:center">${esc(E[st.items[0][0]].n)}</h2><div class="phase" id="rPh">${esc(st.title)}</div><div class="clock" id="rClk">${mmss(st.items[0][1])}</div><p class="soft" style="text-align:center" id="rNext"></p><div class="row" style="justify-content:center"><button class="go" data-act="rgo" id="rBtn">Start</button><button data-act="rskip">Skip</button></div><div id="rCue"></div>${st.note?`<p class="small soft" style="text-align:center">${esc(st.note)}</p>`:''}</div>`;
function seq(st){const q=[];for(let r=0;r<st.rounds;r++)st.items.forEach(([k,s,lab],i)=>{q.push({k,s,r,lab});if(st.rest&&!(r===st.rounds-1&&i===st.items.length-1))q.push({rest:1,s:st.rest,r,nk:(st.items[i+1]||st.items[0])[0]})});return q}
function prepRun(st,box){RUN={st,q:seq(st),j:0,left:st.items[0][1],go:false,box:box||document};showRun()}
function showRun(){const R=RUN,c=R.q[R.j],B=id=>R.box.querySelector('#'+id);if(!c||!B('rPh'))return;
 const k=c.rest?c.nk:c.k,stg=R.box.querySelector('.stage');
 if(k&&stg&&stg.dataset.k!==k){stg.outerHTML=stage(k)}
 if(B('rName'))B('rName').textContent=c.rest?'Rest. Next: '+E[k].n:(c.lab||(k?E[k].n:'Work'));
 B('rPh').textContent=c.rest?'Rest':(R.st.rounds>1?'Round '+(c.r+1)+' of '+R.st.rounds:c.lab&&!B('rName')?c.lab:R.st.title);B('rPh').className='phase'+(c.rest||(c.k==='kegelr')?' rest':'');
 B('rClk').textContent=mmss(R.left);B('rClk').className='clock'+(c.rest||c.k==='kegelr'?' rest':'');
 const nx=R.q.slice(R.j+1).find(z=>!z.rest);if(B('rNext'))B('rNext').textContent=nx&&nx.k&&nx.k!==c.k?'Then: '+E[nx.k].n:(nx?'':'Last one');
 if(B('rCue')&&B('rCue').dataset.k!==k){B('rCue').dataset.k=k||'';B('rCue').innerHTML=k?coachHTML(k)+mapOf(k):''}
 B('rBtn').textContent=R.go?'Pause':(R.j||R.left<c.s?'Resume':'Start')}
const sayItem=c=>{if(c.rest)say('Rest'+(c.nk?'. Next: '+E[c.nk].n:''));else if(c.lab)say(c.lab);else{const R=RUN,first=c.k&&R&&!(R.said=R.said||{})[c.k];if(first)R.said[c.k]=1;say((c.k?E[c.k].n+'. ':'')+secWords(c.s)+'.'+(first&&c.s>=40?coachSay(c.k):'')+' Go')}};
function tickRun(){const R=RUN;if(!R||!R.go)return;R.left--;
 const cc=R.q[R.j];if(R.left===60&&cc.s>=110)say('One minute left');else if(R.left===30&&cc.s>=110)say('30 seconds');else if(R.left===10&&cc.s>=30&&!cc.lab)say('10 seconds');else if(R.left===Math.floor(cc.s/2)&&cc.s>=40&&!cc.rest&&cc.k&&E[cc.k].g&&/Stretch|Mobility/.test(E[cc.k].g)&&/halfway/.test(E[cc.k].c.join(' ')))say('Switch sides');
 if(R.left<=3&&R.left>0&&cc.s>=10)beep(660,.1);
 if(R.left<=0){R.j++;const c=R.q[R.j];if(!c){beep(990,.5);say(R.st.end||'Done. Well done.');buzz([200,100,200]);R.go=false;clearInterval(RTm);R.done=true;const B=id=>R.box.querySelector('#'+id);
   if(W&&$('player').classList.contains('on')&&R.box===$('player')){W.runs[W.i]=1;putLive();B('rPh').textContent='Done. Well done.';B('rClk').textContent='0:00';B('rBtn').textContent='Again';toast('Part done. Tap Next when ready.')}else{B('rPh').textContent='Done';B('rBtn').textContent='Again'}return}
  R.left=c.s;beep(c.rest||c.k==='kegelr'?520:990,c.s>=10?.35:.15);if(c.s>=10)buzz(150);sayItem(c)}
 showRun()}
function runBtn(){const R=RUN;if(!R)return;ac();if(R.done){prepRun(R.st,R.box);return runBtn()}
 const fresh=!R.j&&R.left===R.q[0].s;R.go=!R.go;clearInterval(RTm);if(R.go){RTm=setInterval(tickRun,1000);beep(990,.2);wake(true);if(fresh)sayItem(R.q[0])}else say('Paused');showRun()}
function stopRun(){clearInterval(RTm);if(RUN)RUN.go=false;RUN=null}
function skipRun(){const R=RUN;if(!R)return;R.left=1;R.go=true;clearInterval(RTm);RTm=setInterval(tickRun,1000);tickRun()}

/* rest between sets */
let RS=null;
let TS=null;
function tsStart(i){tsKill();const st=SS()[W.i],k=st.k,sec=W.ex[k][i];TS={k,i,sec,left:5,go:false,run:0};$('tsBox').style.display='block';say('Get ready. '+E[k].n+', '+secWords(sec));tsDraw();
 TS.h=setInterval(()=>{if(!TS)return;TS.left--;if(!TS.go){if(TS.left<=3&&TS.left>0)beep(660,.12);if(TS.left<=0){TS.go=true;TS.left=sec;beep(990,.35);say('Go')}}else{TS.run++;if(TS.left===Math.floor(sec/2)&&sec>=30)say(E[k].each?'Halfway':'Halfway. Keep breathing');else if(TS.left===10&&sec>=25)say('10 seconds');if(TS.left<=3&&TS.left>0)beep(660,.12);if(TS.left<=0){beep(990,.6);buzz([200,100,200]);tsEnd(false);return}}tsDraw()},1000);$('tsBox').scrollIntoView({block:'center',behavior:'smooth'})}
function tsDraw(){if(!TS||!$('tsClk'))return;$('tsClk').textContent=mmss(TS.left);$('tsPh').textContent=TS.go?'Hold':'Get ready';$('tsPh').className='phase'+(TS.go?'':' rest');$('tsClk').className='clock'+(TS.go?'':' rest')}
const tsKill=()=>{if(TS)clearInterval(TS.h);TS=null};
function tsEnd(early){if(!TS)return;const{k,i,sec,run,go}=TS;tsKill();if(early&&!go){$('tsBox').style.display='none';return}W.ex[k][i]=early?run:sec;W.sd[k][i]=true;putLive();say(early?'Logged '+secWords(run):'Done. Well held.');drawP();
 const left=W.ex[k].filter((_,j)=>!W.sd[k][j]).length;const st=SS()[W.i];if(left)restOn(st.rest,'Set '+(i+2)+' next');else toast('All sets logged. Tap Next.')}
function restOn(sec,label){restOff();RS={left:sec,label};say('Good. Rest '+secWords(sec));$('rest').classList.add('on');drawRest();RS.h=setInterval(()=>{RS.left--;if(RS.left===10)say('10 seconds');if(RS.left<=3&&RS.left>0)beep(660,.1);if(RS.left<=0){beep(990,.5);buzz([200,100,200]);say('Rest over. Next set. Go');restOff();toast('Rest done. Next set.');return}drawRest()},1000)}
function drawRest(){$('rest').innerHTML=`<div class="wrap" style="max-width:680px"><div class="row" style="justify-content:space-between"><b>Rest. ${esc(RS.label)}</b><span class="soft small">Breathe out slowly</span></div><div class="clock">${mmss(RS.left)}</div><div class="row" style="justify-content:center"><button data-act="rm">-15 s</button><button data-act="rp">+15 s</button><button class="go" data-act="rx">Skip rest</button></div></div>`}
function restOff(){if(RS)clearInterval(RS.h);RS=null;$('rest').classList.remove('on')}

/* ---------- running ---------- */
const KM_MI=1.609344;
const paceTxt=(sec,km)=>km>0?`${mmss(sec/km)} /km · ${mmss(sec/(km/KM_MI))} /mile · ${mmss(sec/km*.4)} /400 m`:'';
const predict2=()=>{let b=null;for(const x of runs()){const r=x.run;if(r.dist>=1.5&&r.time){const p=r.time*Math.pow(3.2187/r.dist,1.06);if(!b||p<b.p)b={p,d:x.d}}}return b};
function renderRun(){const b2=best2(),pr=predict2(),rs=runs().slice(-12).reverse();
 let h=`<h2>Running</h2><p class="soft">${esc(RUN_NOTE)}</p>`;const gr=gRun(),gd=gDist();
 h+=`<div class="stats" style="margin-top:12px"><div class="card"><div class="soft small">Goal, 2 miles</div><div class="big">${gr?mmss(gr):'--'}</div><div class="soft small">${gr?mmss(gr/gd*1.6093)+' /mile · '+mmss(gr/gd*.4)+' /400 m':'Set it in Settings'}</div></div><div class="card"><div class="soft small">Best 2 miles</div><div class="big">${b2?mmss(b2):'--'}</div><div class="soft small">${b2?(!gr?'':b2<=gr?'Goal reached':mmss(b2-gr)+' to go'):'Run a time trial'}</div></div><div class="card"><div class="soft small">Predicted now</div><div class="big">${pr?mmss(pr.p):'--'}</div><div class="soft small">from your best run over 1.5 km</div></div></div>`;
 h+=`<h3 style="margin-top:22px">Guided runs</h3><p class="small soft">The voice tells you when to run and walk, and the time left. Screen stays on. GPS distance is optional: iPhone web apps can lose it, so you can always type the distance at the end.</p><div class="grid">${Object.entries(RUNS).map(([k,r])=>`<article class="card pad"><h3>${esc(r.h)}</h3><p class="small">${esc(r.l)}</p><p class="small soft">${mmss(sum(r.ph.map(p=>p[1])))} min${r.ph.some(p=>!p[1])?' plus your run':''}</p><button class="go" data-act="runstart" data-k="${k}">Start</button></article>`).join('')}</div>`;
 h+=`<div class="grid2" style="margin-top:18px"><div class="card pad"><h3>Pace calculator</h3><div class="row small"><label>Distance <select id="pcD"><option value="3.2187">2 miles</option><option value="1.6093">1 mile</option><option value="5">5 km</option><option value="1">1 km</option><option value="0.4">400 m</option></select></label><label>Time <input id="pcT" type="text" placeholder="mm:ss" style="width:90px" inputmode="numeric"></label><button data-act="pace">Work it out</button></div><p id="pcOut" class="small" style="margin-top:8px"></p><table class="small"><thead><tr><th>Split for ${gr?mmss(gr):'your goal'}</th><th class="n">Time</th></tr></thead><tbody>${[['400 m',112.5],['800 m',225],['1 mile',450],['1.5 miles',675],['2 miles',900]].map(([n,t])=>`<tr><td>${n}</td><td class="n">${mmss(t)}</td></tr>`).join('')}</tbody></table></div>
 <div class="card pad"><h3>Log a run by hand</h3><div class="grid" style="grid-template-columns:1fr 1fr;gap:8px">${runForm('m')}</div><div class="row" style="margin-top:10px"><button class="go" data-act="runsave" data-f="m">Save run</button></div></div></div>`;
 h+=`<div class="card pad" style="margin-top:14px"><h3>Run log</h3>${rs.length?`<table><thead><tr><th>Date</th><th>Run</th><th class="n">Distance</th><th class="n">Time</th><th class="n">Pace /km</th></tr></thead><tbody>${rs.map(x=>`<tr><td>${nice(x.d)}</td><td>${esc(title(x))}</td><td class="n">${x.run.dist?x.run.dist+' km':''}</td><td class="n">${x.run.time?mmss(x.run.time):''}</td><td class="n">${x.run.dist&&x.run.time?mmss(x.run.time/x.run.dist):''}</td></tr>`).join('')}</tbody></table>`:'<p class="soft">No runs yet. Your first one will show here.</p>'}</div>`;
 $('runV').innerHTML=h}
const runForm=(p,v={})=>`<label class="small">Run<br><select id="${p}_type">${Object.entries(RUNS).map(([k,r])=>`<option value="${k}" ${v.type===k?'selected':''}>${esc(r.h)}</option>`).join('')}<option value="other" ${v.type==='other'?'selected':''}>Other</option></select></label><label class="small">Distance (km)<br><input id="${p}_dist" type="number" step="0.01" inputmode="decimal" value="${v.dist??''}" style="width:100%"></label><label class="small">Time (mm:ss)<br><input id="${p}_time" type="text" inputmode="numeric" value="${v.time?mmss(v.time):''}" placeholder="mm:ss" style="width:100%"></label><label class="small">Effort 1 to 10<br><input id="${p}_rpe" type="number" min="1" max="10" value="${v.rpe??''}" style="width:100%"></label><label class="small" style="grid-column:1/-1">Note<br><input id="${p}_note" type="text" value="${esc(v.note||'')}" placeholder="Training notes only" style="width:100%"></label>`;
function saveRunForm(p,t0,t1){const g=f=>$(p+'_'+f).value.trim(),time=parseT(g('time')),dist=parseFloat(g('dist'))||null;
 if(!time&&!dist)return toast('Add a time or a distance first'),false;
 const now=Date.now(),x={id:'r'+now.toString(36),d:tday(),kind:'run',t0:t0||now-(time||0)*1000,t1:t1||now,run:{type:g('type'),dist:dist?Math.round(dist*100)/100:null,time,rpe:+g('rpe')||null,gps:!!(RP&&RP.km)},note:g('note')};
 addLog(x);toast('Run saved');return true}
/* run player */
let RP=null,GPS=null;
function runStart(k){ac();RP={k,j:0,left:RUNS[k].ph[0][1],up:0,go:false,t0:Date.now(),km:0,runSec:0,trial:0,gps:ST.gpsOn!==false&&!!navigator.geolocation,last:null,next400:.4};$('player').classList.add('on');document.body.style.overflow='hidden';wake(true);drawRP()}
function drawRP(){const r=RUNS[RP.k],ph=r.ph[RP.j];
 if(!ph){gpsOff();$('player').innerHTML=`${pTop(r.h)}<div class="band"><div class="wrap" style="max-width:600px"><h2>Run done. Save it</h2><div class="grid" style="grid-template-columns:1fr 1fr;gap:8px">${runForm('p',{type:RP.k,dist:RP.km?Math.round(RP.km*100)/100:(RP.k==='trial'?3.22:''),time:RP.k==='trial'?RP.trial:RP.runSec})}</div><p class="small soft">${RP.km?'Distance from GPS. Correct it if it looks wrong.':'Type the distance if you know it.'}</p><div class="row" style="margin-top:12px"><button class="go" data-act="runsave" data-f="p">Save run</button><button data-act="close">Close without saving</button></div></div></div>`;say('Run done. Well done.');return}
 const open=!ph[1];$('player').innerHTML=`<div class="pbar"><i style="width:${(RP.j/r.ph.length*100).toFixed(0)}%"></i></div>${pTop(r.h)}<div class="band"><div class="wrap" style="max-width:600px;text-align:center"><div class="phase ${ph[2]==='walk'?'rest':''}" id="rpPh">${esc(ph[0])}</div><div class="clock ${ph[2]==='walk'?'rest':''}" id="rpClk">${mmss(open?RP.up:RP.left)}</div><p id="rpGps" class="small">${RP.gps?'GPS: waiting for a fix. Keep the screen on.':'GPS off'}</p><div class="row" style="justify-content:center"><button class="go" data-act="rpgo" id="rpBtn">${RP.go?'Pause':'Start'}</button>${open?'<button class="go" data-act="rpfin">Finish</button>':'<button data-act="rpskip">Skip</button>'}</div><label class="row small" style="justify-content:center;margin-top:12px"><input type="checkbox" id="gpsOn" ${RP.gps?'checked':''} style="width:24px;height:24px;min-height:0"> Track distance with GPS</label><ol class="cue small" style="text-align:left;margin-top:16px">${r.ph.map((p,i)=>`<li style="${i===RP.j?'color:var(--acc);font-weight:600':i<RP.j?'opacity:.5':''}">${esc(p[0])}${p[1]?' · '+mmss(p[1]):''}</li>`).join('')}</ol></div></div>`;drawMini()}
function rpTick(){if(!RP||!RP.go)return;const ph=RUNS[RP.k].ph[RP.j];if(!ph)return;if(ph[2]!=='walk')RP.runSec++;
 if(!ph[1]){RP.up++;RP.trial=RP.up}else{RP.left--;if(RP.left===60&&ph[1]>=300)say('One minute left');if(RP.left===Math.floor(ph[1]/2)&&ph[1]>=600)say('Halfway');if(RP.left<=3&&RP.left>0)beep(660,.1);if(RP.left<=0){rpNext();return}}
 const c=$('rpClk');if(c)c.textContent=mmss(ph[1]?RP.left:RP.up)}
function rpNext(){RP.j++;const ph=RUNS[RP.k].ph[RP.j];beep(990,.4);buzz([200,100,200]);if(ph){RP.left=ph[1];RP.up=0;say(ph[0])}else{clearInterval(RP.h);RP.go=false}drawRP()}
function gpsOn(){if(!navigator.geolocation||GPS!==null)return;try{GPS=navigator.geolocation.watchPosition(p=>{if(!RP)return;const c=p.coords,el=$('rpGps');if(c.accuracy>30){if(el)el.textContent='GPS: weak signal ('+Math.round(c.accuracy)+' m)';return}
  if(RP.last&&RP.go){const R=6371,dLa=(c.latitude-RP.last.latitude)*Math.PI/180,dLo=(c.longitude-RP.last.longitude)*Math.PI/180,a=Math.sin(dLa/2)**2+Math.cos(c.latitude*Math.PI/180)*Math.cos(RP.last.latitude*Math.PI/180)*Math.sin(dLo/2)**2,dk=R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));if(dk>.003&&dk<.1){RP.km+=dk;if(RP.km>=RP.next400){say(Math.round(RP.next400*1000)+' metres');RP.next400+=.4}}}
  RP.last=c;if(el)el.textContent=`GPS: ${RP.km.toFixed(2)} km${RP.km>.05&&RP.runSec?' · '+mmss(RP.runSec/RP.km)+' /km':''}`},()=>{const el=$('rpGps');if(el)el.textContent='GPS not available here. Type the distance at the end.'},{enableHighAccuracy:true,maximumAge:2000,timeout:20000})}catch(e){}}
function gpsOff(){try{if(GPS!==null)navigator.geolocation.clearWatch(GPS)}catch(e){}GPS=null}

/* ---------- timer tab and music ---------- */
function renderTimer(){$('timerV').innerHTML=`<h2>Timer</h2><p class="soft">Beeps 3, 2, 1 before every switch, and the voice calls it. Keep the screen on and the silent switch off.</p>
<div class="row" style="margin:12px 0">${[['Rest 60 s',60,0,1],['Rest 90 s',90,0,1],['40 on, 20 off x 10',40,20,10],['Tabata 20/10 x 8',20,10,8],['Plank 45 s x 3',45,45,3],['Round 1 min x 3',60,30,3],['Round 2 min x 3',120,60,3]].map(([n,w,r,k])=>`<button data-act="tp" data-w="${w}" data-r="${r}" data-k="${k}">${n}</button>`).join('')}</div>
<div class="row small">Work <input type="number" id="tw" value="40" style="width:76px"> s · Rest <input type="number" id="tr" value="20" style="width:76px"> s · Rounds <input type="number" id="tk" value="8" style="width:70px"><button data-act="tset">Set</button></div>
<div class="card pad" style="margin-top:14px" id="tBox"></div>
<h2 style="margin-top:28px">Music</h2><div class="card pad" id="musBox"></div>`;setTimer(40,20,8);drawMusic()}
function setTimer(w,r,k){const st={title:'Timer',items:Array(Math.max(1,k)).fill(0).map((_,i)=>[null,Math.max(1,w),'Work, round '+(i+1)]),rounds:1,rest:Math.max(0,r)};
 $('tBox').innerHTML=`<div class="phase" id="rPh">Ready</div><div class="clock" id="rClk">${mmss(w)}</div><p class="soft" style="text-align:center" id="rNext">${k} x ${w} s${r?' with '+r+' s rest':''}</p><div class="row" style="justify-content:center"><button class="go" data-act="rgo" id="rBtn">Start</button><button data-act="rskip">Skip</button></div>`;
 stopRun();prepRun(st,$('tBox'))}
const MU2={el:new Audio(),list:[],i:0};
let MG=null;const route2=el=>{try{const a=ac();if(!a||el._r)return;if(!MG){MG=a.createGain();MG.gain.value=1;MG.connect(a.destination)}a.createMediaElementSource(el).connect(MG);el._r=1}catch(e){}};
const duck=on=>{if(MUSIC.cur&&MUSIC.setVol)try{MUSIC.setVol(on?Math.min(MUSIC.vol,.25):MUSIC.vol,1)}catch(e){}if(!MG||!AC)return;const t=AC.currentTime;MG.gain.cancelScheduledValues(t);MG.gain.setTargetAtTime(on?.25:1,t,.15)};
/* workout tracks: Kevin MacLeod (incompetech.com), CC BY 4.0. Saved for offline in their own cache. */
const TR=[['raving-energy','Raving Energy','warm-up'],['cool-rock','Cool Rock','steady'],['movement-proposition','Movement Proposition','steady'],['eighties-action','Eighties Action','strong'],['edm-detection-mode','EDM Detection Mode','long, steady'],['volatile-reaction','Volatile Reaction','hard'],['exhilarate','Exhilarate','fast, hard']];
const PL={el:new Audio(),i:-1,saved:new Set(),busy:false};const trU=k=>'music/'+k+'.mp3';
PL.el.addEventListener('ended',()=>plPlay(PL.i+1));
const plCheck=async()=>{try{const c=await caches.open('pt-music');for(const[k]of TR)if(await c.match(trU(k)))PL.saved.add(k)}catch(e){}drawMusic()};
function plPlay(i){MUSIC.stop();MU2.el.pause();route2(PL.el);PL.i=(i+TR.length)%TR.length;PL.el.src=trU(TR[PL.i][0]);PL.el.play().then(()=>drawMusic()).catch(()=>toast(navigator.onLine?'Tap play again to start the music':'This track is not saved yet. Save the tracks when you have signal.'));drawMusic()}
const plStop=()=>{PL.el.pause();PL.i=-1;drawMusic()};
async function plSave1(k){for(let t=0;t<3;t++){try{const r=await fetch(trU(k)+'?dl=1',{cache:'no-store'});if(!r.ok)throw 0;const n=+r.headers.get('content-length')||0,rd=r.body.getReader(),parts=[];let got=0;
  for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;if(n){PL.pc=Math.round(got/n*100);const e=$('plPc');if(e)e.textContent=PL.pc+'%'}}
  if(n&&got<n)throw 0;const c=await caches.open('pt-music');await c.put(trU(k),new Response(new Blob(parts,{type:'audio/mpeg'}),{headers:{'Content-Type':'audio/mpeg'}}));PL.saved.add(k);return true}catch(e){await new Promise(z=>setTimeout(z,2000))}}return false}
async function plSaveAll(){if(PL.busy)return;if(!navigator.onLine)return toast('Needs signal. About 7 MB in all.');PL.busy=true;for(const[k,n]of TR){if(PL.saved.has(k))continue;PL.now=n;PL.pc=0;drawMusic();await plSave1(k)}PL.busy=false;PL.now='';drawMusic();toast(PL.saved.size===TR.length?'All tracks saved. They play with no signal now.':'Saved '+PL.saved.size+' of '+TR.length+'. Tap Save again with better signal: it carries on where it stopped.')}
setTimeout(plCheck,500);
MU2.el.addEventListener('ended',()=>playT(MU2.i+1));
const idb=(name,store)=>new Promise((ok,no)=>{try{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>r.result.createObjectStore(store,{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}catch(e){no(e)}});
const idbAll=async(n,s)=>{try{const d=await idb(n,s);return await new Promise(ok=>{const q=d.transaction(s).objectStore(s).getAll();q.onsuccess=()=>ok(q.result||[]);q.onerror=()=>ok([])})}catch(e){return[]}};
const idbPut=async(n,s,x)=>{try{const d=await idb(n,s);d.transaction(s,'readwrite').objectStore(s).put(x)}catch(e){}};
const idbDel=async(n,s,id)=>{try{const d=await idb(n,s);d.transaction(s,'readwrite').objectStore(s).delete(id)}catch(e){}};
idbAll('ptapp-music','t').then(a=>{MU2.list=a.map(t=>({id:t.id,name:t.name,url:URL.createObjectURL(t.blob)}));drawMusic()});
function playT(i){if(!MU2.list.length)return;MUSIC.stop();PL.el.pause();route2(MU2.el);MU2.i=(i+MU2.list.length)%MU2.list.length;MU2.el.src=MU2.list[MU2.i].url;MU2.el.play().catch(()=>toast('Tap play again to start the music'));drawMusic()}
function musicHTML(){const p=!MU2.el.paused,pp=!PL.el.paused;return `<div class="mus"><b>Workout tracks</b><p class="small soft" style="margin:0">${PL.saved.size}/${TR.length} saved on this phone. Saved tracks play with no signal.</p><div class="row"><button class="go" data-act="plplay">${pp?'Pause':'Play'}</button><button data-act="plnext">Next</button>${PL.saved.size<TR.length?`<button data-act="plsave" ${PL.busy?'disabled':''}>${PL.busy?'Saving '+esc(PL.now)+' <span id="plPc">'+(PL.pc||0)+'%</span>':'Save for offline ('+(TR.length-PL.saved.size)+' left, about 1 MB each)'}</button>`:''}</div><ul>${TR.map(([k,n,f],i)=>`<li><span>${i===PL.i&&pp?'<b>Now: </b>':''}${esc(n)} <span class="soft small">${f}${PL.saved.has(k)?' · saved':''}</span></span><button data-act="plone" data-i="${i}" style="min-height:36px">Play</button></li>`).join('')}</ul><p class="small soft" style="margin:0">Music by Kevin MacLeod (incompetech.com), licensed CC BY 4.0.</p>
<b style="margin-top:8px">Built-in music</b><p class="small soft" style="margin:0">Made on the phone as it plays. No files, no internet.</p><div class="row">${Object.entries(MUSIC.STY).map(([k,s])=>`<button data-act="bm" data-v="${k}" class="${MUSIC.cur===k?'go':''}" title="${esc(s.d)}">${s.n}</button>`).join('')}${MUSIC.cur?'<button data-act="bmstop">Stop</button>':''}</div><label class="row small">Volume <input type="range" id="bmVol" min="0" max="1" step="0.05" value="${MUSIC.vol}" style="flex:1;min-height:0"></label>
<b style="margin-top:8px">Your songs</b><p class="small soft" style="margin:0">Songs from this phone stay saved in the app and play offline.</p><div class="row"><label class="btn go">Add songs<input type="file" accept="audio/*" multiple data-act="addm" style="display:none"></label><button data-act="mplay" ${MU2.list.length?'':'disabled'}>${p?'Pause':'Play'}</button><button data-act="mnext" ${MU2.list.length>1?'':'disabled'}>Next</button></div>${MU2.list.length?`<ul>${MU2.list.map((t,i)=>`<li><span>${i===MU2.i&&p?'<b>Now: </b>':''}${esc(t.name)}</span><button data-act="mdel" data-i="${i}" style="min-height:36px">Remove</button></li>`).join('')}</ul>`:''}</div>`}
function drawMusic(){const b=$('musBox');if(b)b.innerHTML=musicHTML();drawMini()}
function drawMini(){const m=$('miniM');if(!m)return;const on=ST.musOpen;m.classList.toggle('on',!!on);if(on)m.innerHTML=musicHTML()}

/* ---------- progress ---------- */
function renderProg(){const m=byDate(),d=tday(),wk=weeksIn(),ws=weekStart(d),K=keptDates();
 let h=`<h2>Your progress</h2><p class="soft">Only one comparison matters: you, against last week.</p>`;
 /* weekly summary */
 const wsum=s=>{const e=addD(s,6),L=ST.log.filter(x=>x.d>=s&&x.d<=e);return{kept:[...K].filter(x=>x>=s&&x<=e).length,min:sum(L.filter(kept).map(mins)),reps:sum(L.flatMap(x=>Object.entries(x.ex||{}).filter(([k])=>E[k]&&E[k].u!=='s').flatMap(([,v])=>v))),km:sum(L.filter(x=>x.run).map(x=>x.run.dist||0))}};
 const a=wsum(ws),b=wsum(addD(ws,-7)),cmp=(x,y)=>x>y?'up':x<y?'down':'same';
 h+=`<div class="card pad" style="margin-top:12px"><h3>This week against last week</h3><table><thead><tr><th></th><th class="n">This week</th><th class="n">Last week</th><th class="n"></th></tr></thead><tbody>${[['Kept days',a.kept,b.kept],['Minutes',a.min,b.min],['Reps',a.reps,b.reps],['Km run',Math.round(a.km*10)/10,Math.round(b.km*10)/10]].map(([n,x,y])=>`<tr><td>${n}</td><td class="n">${x}</td><td class="n">${y}</td><td class="n soft">${cmp(x,y)}</td></tr>`).join('')}</tbody></table></div>`;
 /* calendar */
 const start=addD(ws,-7*9);let cal='';for(let i=0;i<70;i++){const dd=addD(start,i),l=(m[dd]||[]).filter(kept);cal+=`<i class="${l.some(x=>x.light==='loui')?'l':l.some(x=>x.kind==='test')?'t':l.some(x=>x.kind==='run')?'u':l.some(x=>x.kind==='full')?'y':l.length?'m':''}${dd>d?' f':''}" title="${nice(dd)}"></i>`}
 h+=`<div class="grid" style="margin-top:14px"><div class="card pad"><h3>Last 10 weeks</h3><div class="cal">${cal}</div><p class="small soft" style="margin-top:8px"><span class="key y"></span>session <span class="key m"></span>15-min or routine <span class="key u"></span>run <span class="key l"></span>Loui <span class="key t"></span>test</p><p><b>Streak ${streak()}</b> · best ${best()} · this week ${wkCount()} of ${target()}</p></div>`;
 const pg=(lab,v,goal,txt)=>`<div><span>${lab}</span><b><i style="width:${Math.min(100,(v||0)/goal*100).toFixed(0)}%"></i></b><span>${txt}</span></div>`;
 const[tp]=testBest('pu'),[tc]=testBest('cr'),[tq]=testBest('pull'),tr=best2();
 const g=G(),gr=gRun();h+=`<div class="card pad"><h3>Road to ${esc(g.name||'your test')}</h3><p class="small soft">${g.date?'Test date '+nice(g.date)+'. ':''}Best 2-minute test result against your goals.${g.pu?'':' Set your goals in Settings.'}</p><div class="bars">${pg('Push-ups',tp,g.pu||50,(tp??0)+(g.pu?' / '+g.pu:''))}${pg('Crunches',tc,g.cr||50,(tc??0)+(g.cr?' / '+g.cr:''))}${pg('Pull-ups',tq,g.pull||10,(tq??0)+(g.pull?' / '+g.pull:''))}${pg('2 miles',tr&&gr?Math.min(100,gr*100/tr):0,100,tr?mmss(tr)+(gr?' / '+mmss(gr):''):'no run yet')}</div><p class="small"><a href="#test">Log a test</a></p></div></div>`;
 const p0=lo(D.mon.s[1]),c0=lo(D.mon.s[5]),pu=w=>Math.min(30,p0+2*(w-1)),cr=w=>Math.min(40,c0+2*(w-1)),wN=Math.max(6,Math.min(16,Math.ceil((30-p0)/2)+1));
 h+=`<details class="card pad" style="margin-top:14px"><summary><b>Where the plan takes you</b> <span class="small soft">week ${wk}</span></summary><table style="margin-top:8px"><thead><tr><th>Week</th><th class="n">Push-ups</th><th class="n">A session</th><th class="n">Crunches</th></tr></thead><tbody>${Array.from({length:wN},(_,i)=>i+1).map(w=>`<tr${w===Math.min(wk,wN)?' style="background:var(--accs)"':''}><td>${w}${w===Math.min(wk,wN)?' (now)':''}</td><td class="n">5 x ${pu(w)}</td><td class="n">${5*pu(w)}</td><td class="n">4 x ${cr(w)}</td></tr>`).join('')}</tbody></table><p class="small" style="margin-top:8px">Keep ${Math.max(1,target()-1)} of ${target()} sessions a week and by week ${wN} you do ${5*pu(wN)} push-ups a session. Each test resets week 1 to your new level.</p></details>`;
 /* records */
 const recs=Object.keys(E).map(k=>[k,...bestSet(k)]).filter(r=>r[1]>0).sort((x,y)=>E[x[0]].n.localeCompare(E[y[0]].n));
 h+=`<details class="card pad" style="margin-top:14px"><summary><b>Personal records</b> <span class="small soft">${recs.length} moves</span></summary>${recs.length?`<table style="margin-top:8px"><thead><tr><th>Move</th><th class="n">Best set</th><th class="n">Date</th></tr></thead><tbody>${recs.map(([k,v,dd])=>`<tr><td>${esc(E[k].n)}</td><td class="n">${v}${E[k].u==='s'?' s':''}</td><td class="n">${nice(dd)}</td></tr>`).join('')}${tp?`<tr><td>Push-ups, 2-min test</td><td class="n">${tp}</td><td></td></tr>`:''}${tc?`<tr><td>Crunches, 2-min test</td><td class="n">${tc}</td><td></td></tr>`:''}${tr?`<tr><td>2 miles</td><td class="n">${mmss(tr)}</td><td></td></tr>`:''}</tbody></table>`:'<p class="soft">Your records appear after your first logged workout.</p>'}</details>`;
 /* milestones */
 const n=ST.log.filter(kept).length,bs=best(),kd=kegelDays(),MS=[['First session',n>=1],['10 sessions',n>=10],['25 sessions',n>=25],['50 sessions',n>=50],['100 sessions',n>=100],['3 days in a row',bs>=3],['7 days in a row',bs>=7],['14 days in a row',bs>=14],['30 days in a row',bs>=30],['First test',!!tp||!!tc],['20 push-ups in a test',tp>=20],['30 push-ups in a test',tp>=30],['40 push-ups in a test',tp>=40],...(G().pu?[['Push-up goal: '+G().pu,tp>=G().pu]]:[]),...(G().cr?[['Crunch goal: '+G().cr,tc>=G().cr]]:[]),...(gRun()?[['2 miles within 1 min of goal',tr&&tr<=gRun()+60],['2-mile goal: '+mmss(gRun()),tr&&tr<=gRun()]]:[]),['7 days of pelvic floor',kd>=7],['30 days of pelvic floor',kd>=30],['10 runs',runs().length>=10]];
 h+=`<details class="card pad" style="margin-top:14px"><summary><b>Milestones</b> <span class="small soft">${MS.filter(x=>x[1]).length} of ${MS.length}</span></summary><div class="ms">${MS.map(([t,ok])=>`<span class="${ok?'ok':''}">${esc(t)}</span>`).join('')}</div></details>`;
 /* monthly */
 const months=[];{const now=pd(d);for(let i=0;i<6;i++){const y=now.getFullYear(),mo=now.getMonth()-i,f=new Date(y,mo,1),l=new Date(y,mo+1,0);months.push([ymd(f),ymd(l),f.toLocaleDateString('en-GB',{month:'short',year:'numeric'})])}}
 h+=`<details class="card pad" style="margin-top:14px"><summary><b>Monthly report</b></summary><table style="margin-top:8px"><thead><tr><th>Month</th><th class="n">Kept</th><th class="n">Planned</th><th class="n">Loui</th><th class="n">Runs</th><th class="n">Hours</th></tr></thead><tbody>${months.map(([f,l,nm])=>{let pl=0;for(let q=f;q<=l&&q<=d;q=addD(q,1))if(!isRestDay(q))pl++;const L=ST.log.filter(x=>x.d>=f&&x.d<=l);const kp=[...K].filter(x=>x>=f&&x<=l).length;return `<tr><td>${nm}</td><td class="n">${kp}</td><td class="n">${pl}</td><td class="n">${L.filter(x=>x.light==='loui').length}</td><td class="n">${L.filter(x=>x.kind==='run').length}</td><td class="n">${(sum(L.filter(kept).map(mins))/60).toFixed(1)}</td></tr>`}).join('')}</tbody></table></details>`;
 /* one move over time */
 const opts=Object.keys(E).filter(k=>ST.log.some(x=>x.ex&&x.ex[k]));const sel=ST.hk&&opts.includes(ST.hk)?ST.hk:opts[0];
 h+=`<div class="card pad" style="margin-top:14px"><h3>One move over time</h3>`;
 if(!opts.length)h+='<p class="soft">Your first logged workout will show here.</p>';
 else{const rows=ST.log.filter(x=>x.ex&&x.ex[sel]).slice(-12),mx=Math.max(...rows.map(x=>sum(x.ex[sel])),1);const[bs2,bd]=bestSet(sel);
  h+=`<div class="row"><select id="hk" aria-label="Move">${opts.map(k=>`<option value="${k}" ${k===sel?'selected':''}>${esc(E[k].n)}</option>`).join('')}</select><span class="small">Best set <b>${bs2}</b>${bd?' on '+nice(bd):''}</span></div><p class="small soft">Total ${E[sel].u==='s'?'seconds':'reps'} per session.</p><div class="hist">${rows.map(x=>{const t=sum(x.ex[sel]);return `<div><span>${t}</span><i style="height:${(t/mx*100).toFixed(0)}%"></i></div>`}).join('')}</div><div class="hist lab">${rows.map(x=>`<div class="soft">${pd(x.d).getDate()}/${pd(x.d).getMonth()+1}</div>`).join('')}</div>`}
 h+='</div>';
 /* body: waist + photos */
 const wl=ST.log.filter(x=>x.kind==='waist').slice(-10),wmax=Math.max(...wl.map(x=>x.waist),1),wmin=Math.min(...wl.map(x=>x.waist),wmax);
 h+=`<div class="grid2" style="margin-top:14px"><div class="card pad"><h3>Waist</h3><p class="small soft">Sunday, tape at the navel, relaxed, same time.</p><div class="row small"><input id="wIn" type="number" step="0.1" inputmode="decimal" style="width:100px" aria-label="Waist"><select id="wU"><option ${C().wu==='in'?'selected':''}>in</option><option ${C().wu==='cm'?'selected':''}>cm</option></select><button data-act="wsave">Save</button></div>${wl.length?`<div class="hist" style="height:110px">${wl.map(x=>`<div><span>${x.waist}</span><i style="height:${(20+80*(x.waist-wmin+.01)/(wmax-wmin+.01)).toFixed(0)}%"></i></div>`).join('')}</div><p class="small soft">${wl.length>1?'Change: '+(Math.round((wl[wl.length-1].waist-wl[0].waist)*10)/10)+' '+(wl[0].u||C().wu)+' since '+nice(wl[0].d):''}</p>`:'<p class="soft small">No entries yet.</p>'}</div>
 <div class="card pad"><h3>Progress photos</h3><p class="small soft">Kept on this phone only. Never backed up, never shared. Same light, same spot, once a month.</p><div class="row"><label class="btn">Add photo<input type="file" accept="image/*" data-act="addph" style="display:none"></label></div><div id="phBox" class="phs"></div></div></div>`;
 /* history */
 const hist=ST.log.slice(-40).reverse();
 h+=`<div class="card pad" style="margin-top:14px"><h3>History</h3>${hist.length?hist.map(x=>`<div class="hrow"><button data-act="hopen" data-id="${esc(x.id)}" class="hbtn"><span>${nice(x.d)}</span><span>${esc(title(x))}${x.light==='loui'?' · Loui':x.light==='yellow'?' · yellow':''}${x.feel?' · '+esc(x.feel):''}</span><span class="soft">${x.kind==='waist'?x.waist+' '+(x.u||''):mins(x)?mins(x)+' min':''}</span></button>${histOpen===x.id?histEdit(x):''}</div>`).join(''):'<p class="soft">Nothing yet. Your first session will show here.</p>'}<p class="small soft syncLine">${esc(syncMsg)}</p></div>`;
 $('prog').innerHTML=h;drawPhotos()}
function histEdit(x){let f='';
 if(x.ex)f+=Object.entries(x.ex).map(([k,v])=>`<label class="small" style="display:block;margin-top:6px">${esc(E[k]?E[k].n:k)} (${E[k]&&E[k].u==='s'?'seconds':'reps'}, commas)<input type="text" data-hk="${k}" value="${v.join(', ')}" style="width:100%"></label>`).join('');
 if(x.test)f+=['pu','cr','pull'].map(k=>`<label class="small">${{pu:'Push-ups',cr:'Crunches',pull:'Pull-ups'}[k]} <input type="number" data-ht="${k}" value="${x.test[k]??''}" style="width:80px"></label> `).join('');
 if(x.run)f+=`<label class="small">Km <input type="number" step="0.01" data-hr="dist" value="${x.run.dist??''}" style="width:90px"></label> <label class="small">Time <input type="text" data-hr="time" value="${x.run.time?mmss(x.run.time):''}" style="width:90px"></label>`;
 if(x.kind==='waist')f+=`<label class="small">Waist <input type="number" step="0.1" data-hw="1" value="${x.waist}" style="width:90px"></label>`;
 return `<div class="edit" data-id="${esc(x.id)}">${f}<label class="small" style="display:block;margin-top:6px">Note<input type="text" data-hn="1" value="${esc(x.note||'')}" style="width:100%"></label><div class="row" style="margin-top:10px"><button class="go" data-act="hsave">Save changes</button><button data-act="cp" data-id="${esc(x.id)}">Copy line</button><button data-act="del" data-id="${esc(x.id)}">${ST.delAsk===x.id?'Sure? Tap again':'Delete'}</button></div></div>`}
async function drawPhotos(){const b=$('phBox');if(!b)return;const a=(await idbAll('ptapp-photos','p')).sort((x,y)=>x.t-y.t);
 b.innerHTML=a.length?(a.length>1?`<p class="small"><b>First and latest</b></p><div class="pics">${[a[0],a[a.length-1]].map(p=>`<figure><img src="${URL.createObjectURL(p.blob)}" alt="Progress photo ${esc(nice(p.d))}"><figcaption class="small">${esc(nice(p.d))}</figcaption></figure>`).join('')}</div>`:'')+`<div class="row" style="margin-top:8px">${a.map(p=>`<span class="small">${esc(nice(p.d))} <button data-act="phdel" data-id="${esc(p.id)}" style="min-height:32px">Remove</button></span>`).join('')}</div>`:'<p class="soft small">No photos yet.</p>'}

/* ---------- test ---------- */
function renderTest(){const tv=$('testV');if(tv.dataset.n===String(ST.log.length))return;tv.dataset.n=ST.log.length;const first=!ST.log.some(x=>x.kind==='test');
 tv.innerHTML=`<h2>${first?'Baseline test':'Test'}</h2>${first?'<p>About 15 minutes, once, before your first session. It is not a pass or fail. It only tells the app where you start, so every target fits you.</p>':'<p class="soft">Last Saturday of the month, or Saturday of a test week.</p>'}
<p class="small"><b>Format:</b> 2 minutes of push-ups, rest 3 minutes, 2 minutes of crunches. The timer counts you in, calls out time left and tells you when to stop.</p>
<ol class="cue" style="color:var(--ink)"><li>Warm up for 5 minutes.</li>
<li><b>Push-ups, 2 minutes.</b> Hands shoulder-width, fingers forward. One straight line from shoulders to ankles, no sagging or piked hips. At the bottom, upper arms parallel to the floor, chest a fist from the ground. Arms fully straight at the top. Rest only in the up position, never on the floor. A rep that misses the standard does not count.</li>
<li><b>Rest 3 minutes.</b></li><li><b>Crunches, 2 minutes.</b> Hands crossed on chest, back flat, elbows touch the thighs, shoulders back down every rep.</li><li>Pull-ups only once you have the bar. Run only on safe, even ground.</li></ol>
<div class="row" style="margin:12px 0"><button class="go" data-act="t2" data-w="pu">Push-ups, 2 min</button><button data-act="t2" data-w="rest">Rest 3 min</button><button class="go" data-act="t2" data-w="cr">Crunches, 2 min</button></div>
<div class="card pad" id="tRun" style="max-width:520px;margin-bottom:14px;display:none"><div class="phase" id="rPh">Ready</div><div class="clock" id="rClk">2:00</div><div class="row" style="justify-content:center"><button class="go" data-act="rgo" id="rBtn">Start</button><button data-act="rskip">Skip</button></div></div>
<p class="small soft">Pace yourself: start steady, not flat out. Low numbers are fine. The next test will show the change.</p>
<div class="card pad" style="max-width:520px"><div class="grid" style="grid-template-columns:1fr 1fr;gap:10px">${[['pu','Push-ups in 2 min'],['cr','Crunches in 2 min'],['pull','Pull-ups or chin-ups'],['run','2 miles (mm:ss)']].map(([k,l])=>`<label class="small"><b>${l}</b><br><input ${k==='run'?'type="text" placeholder="mm:ss"':'type="number" inputmode="numeric"'} id="t_${k}" style="width:100%"></label>`).join('')}</div><label class="small" style="display:block;margin-top:10px"><b>Note</b><textarea id="t_note" placeholder="Training notes only. Sleep, pain, energy."></textarea></label><div class="row" style="margin-top:12px"><button class="go" data-act="tsave">Save test</button><a href="#progress">Back to progress</a></div></div>`}
function saveTest(){const g=k=>$('t_'+k).value.trim(),t={};for(const k of ['pu','cr','pull']){const v=parseInt(g(k));if(v>=0)t[k]=v}
 const r=parseT(g('run'));if(r)t.run=r;
 if(!Object.keys(t).length)return toast('Write at least one number first');
 const now=Date.now();addLog({id:'t'+now.toString(36),d:tday(),kind:'test',t0:now,t1:now,ex:{},test:t,note:g('note')});toast('Test saved. Well done.');location.hash='progress'}

/* ---------- settings ---------- */
function renderSettings(){const c=C(),sv=$('setV');if(sv.contains(document.activeElement)&&document.activeElement.tagName!=='BUTTON')return;
 sv.innerHTML=`<h2>Settings</h2><p class="soft">Change anything. It saves at once on this phone and backs up with your log.</p>
<div class="grid2" style="margin-top:12px"><div class="card pad"><h3>Workouts</h3>
<label class="small blk"><b>Training days</b> (other days are rest and never break the streak)</label><div class="row">${[1,2,3,4,5,6,0].map(i=>`<button data-act="day" data-v="${i}" class="${c.days.includes(i)?'go':''}" style="min-width:52px">${DN[i]}</button>`).join('')}</div>
<label class="small blk"><b>Warm-up length</b></label><div class="row">${[3,5,8].map(v=>`<button data-act="cfg" data-f="warm" data-v="${v}" class="${c.warm===v?'go':''}">${v} min</button>`).join('')}</div>
<label class="small blk"><b>Rest between sets</b></label><div class="row">${[[-15,'Shorter'],[0,'As planned'],[15,'+15 s'],[30,'+30 s']].map(([v,n])=>`<button data-act="cfg" data-f="rest" data-v="${v}" class="${c.rest===v?'go':''}">${n}</button>`).join('')}</div>
<label class="small blk"><b>Dumbbells you have</b> (kg, commas)</label><input type="text" id="sKgs" value="${c.kgs.join(', ')}" style="width:100%">
<label class="row small blk"><input type="checkbox" id="sBar" ${c.bar?'checked':''} class="cb"> I have a chin-up bar</label>
<p class="small soft">To change sets, reps or a move, open Plan, then Week, and tap Change.</p></div>
<div class="card pad"><h3>Goals</h3><p class="small soft">Private: kept on this phone and in your private log, never in the public app.</p>
<div class="grid" style="grid-template-columns:1fr 1fr;gap:10px">${[['name','Test name','text',''],['date','Test date','date',''],['pu','Push-ups in 2 min','number',''],['cr','Crunches in 2 min','number',''],['pull','Pull-ups','number',''],['run','2 miles (mm:ss)','text','mm:ss']].map(([k,l,t,ph])=>`<label class="small"><b>${l}</b><br><input type="${t}" data-g="${k}" value="${esc(k==='run'?(G().run?mmss(G().run):''):(G()[k]??''))}" placeholder="${ph}" ${t==='number'?'inputmode="numeric"':''} style="width:100%"></label>`).join('')}</div><div class="row" style="margin-top:10px"><button class="go" data-act="gsave">Save goals</button></div></div>
<div class="card pad"><h3>Coach</h3>
<label class="row small blk"><input type="checkbox" id="setVoice" ${ST.voice!==false?'checked':''} class="cb"> <b>Voice coach</b> (moves, rests, time left)</label>
<div class="row" style="margin:8px 0"><button data-act="sndtest">Test voice and beeps</button></div><p class="small soft" style="margin:0">No sound? Turn the volume up. The app plays even with the silent switch on, after you tap once.</p>
<label class="row small blk"><input type="checkbox" id="sCoachv" ${c.coachv!==false?'checked':''} class="cb"> Coach reads the steps of each new move</label>
<label class="small blk"><b>Voice speed</b></label><div class="row">${[[.85,'Slow'],[1,'Normal'],[1.15,'Fast']].map(([v,n])=>`<button data-act="cfg" data-f="vrate" data-v="${v}" class="${c.vrate===v?'go':''}">${n}</button>`).join('')}</div>
<label class="row small blk"><input type="checkbox" id="sBeeps" ${c.beeps?'checked':''} class="cb"> Countdown beeps</label>
<label class="small blk"><b>Waist unit</b></label><div class="row">${['in','cm'].map(v=>`<button data-act="cfg" data-f="wu" data-v="${v}" class="${c.wu===v?'go':''}">${v}</button>`).join('')}</div>
<label class="row small blk"><input type="checkbox" id="sGps" ${ST.gpsOn!==false?'checked':''} class="cb"> GPS on runs</label></div>
<div class="card pad"><h3>You and backup</h3><p class="small syncLine" style="font-weight:600">${esc(syncMsg)}</p>
<label class="small blk"><b>Your name</b> (for the greeting)</label><input type="text" id="setName" value="${esc(ST.name||'')}" autocomplete="off" style="width:100%">
<label class="small blk"><b>GitHub key</b> for your private pt-log repository</label><input type="password" id="setTok" value="${ST.tok?'saved':''}" placeholder="github_pat_..." autocomplete="off" style="width:100%">
<div class="row" style="margin-top:10px"><button class="go" data-act="setsave">Save</button><button data-act="syncnow">Back up now</button><button data-act="syncnow">Get my log from GitHub</button></div>
<p class="small soft">The key stays on this phone only. Your log saves on the phone the moment you tap, with or without signal, and copies to GitHub whenever there is signal. If you ever delete the app, add the key again and tap "Get my log from GitHub".</p></div>
<div class="card pad"><h3>Copy or restore by hand</h3><p class="small">Copy all data, then paste it into another copy of the app and tap Restore. Sessions are merged, nothing is lost.</p><div class="row"><button data-act="bk">Copy all data</button></div><textarea id="bkT" placeholder="Paste backup text here" style="margin-top:10px"></textarea><div class="row" style="margin-top:8px"><button data-act="rs">Restore</button></div><p class="small soft">App version 10 Dec v3.2.</p></div></div>`}

/* ---------- events ---------- */
const plnSave=(day,i,patch)=>{const c=C();if(String(i).startsWith('a')){const j=+String(i).slice(1),arr=c.add[day]||[];if(patch.off)arr.splice(j,1);else arr[j]={...arr[j],...patch};c.add[day]=arr}else{c.ov[day]=c.ov[day]||{};c.ov[day][i]={...(c.ov[day][i]||{}),...patch}}save();ST.pend.push('cfg');sync()};
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;
 if(a==='start'){start(b.dataset.k)}
 else if(a==='resume'){W=getLive();if(W&&sessDef(W.day))openP()}
 else if(a==='leave'){if(RP){if(!confirmLeave())return;closeP();return}putLive();closeP();toast('Paused. Carry on from Today.')}
 else if(a==='modes'){ST.modeSheet=!ST.modeSheet;renderToday()}
 else if(a==='setmode'){ST.mode=b.dataset.v;ST.modeSheet=false;save();sync();render();toast('Mode: '+MODES[ST.mode].n)}
 else if(a==='light'){ac();const v=b.dataset.v;W.light=v;if(v==='red'){W.day='min';W.i=0;W.ex={};W.sd={};say('Red day. Fifteen minutes, then rest.')}else say(v==='green'?'Green. Train as planned.':v==='yellow'?'Yellow. One set fewer today.':'Loui day. Just five minutes. Let\'s start.');putLive();drawP()}
 else if(a==='lgo'){W.cp=0;W.lk=1;W.i++;drawP()}
 else if(a==='lstop'){W.cp=0;W.i=SS().length;drawP()}
 else if(a==='next'){tsKill();const s=SS();if(W.light==='loui'&&!W.lk&&W.i===1&&s.length>3){W.cp=1;drawP();return}W.i++;drawP()}
 else if(a==='prev'){tsKill();W.i=Math.max(0,W.i-1);drawP()}
 else if(a==='up'||a==='dn'){const st=SS()[W.i],i=+b.dataset.i;W.ex[st.k][i]=Math.max(0,(+W.ex[st.k][i]||0)+(a==='up'?1:-1));b.parentNode.querySelector('input').value=W.ex[st.k][i];putLive()}
 else if(a==='sndtest'){ac();beep(660,.15);setTimeout(()=>beep(990,.3),300);setTimeout(()=>{if(ST.voice===false){toast('Voice coach is off. Tick it above.');return}if(!window.speechSynthesis){toast('This phone gives the app no voice.');return}say('Coach voice is working. Let us train.')},700)}
 else if(a==='tsgo'){ac();tsStart(+b.dataset.i)}
 else if(a==='tsstop'){tsEnd(true)}
 else if(a==='tick'){const st=SS()[W.i],i=+b.dataset.i;ac();W.sd[st.k][i]=!W.sd[st.k][i];b.closest('.set').classList.toggle('done',W.sd[st.k][i]);b.textContent=W.sd[st.k][i]?'Done':'Log set';putLive();
  if(W.sd[st.k][i]){const left=W.ex[st.k].filter((_,j)=>!W.sd[st.k][j]).length;if(left)restOn(st.rest,'Set '+(i+2)+' next');else{toast('All sets logged. Tap Next.');say('All sets done. Tap next when ready')}}}
 else if(a==='addset'){const st=SS()[W.i];W.ex[st.k].push(W.ex[st.k][W.ex[st.k].length-1]||st.lo);drawP()}
 else if(a==='kg'){W.kg[SS()[W.i].k]=+b.dataset.v;drawP()}
 else if(a==='gtick'){ac();const i=+b.dataset.i;W.gd[i]=!W.gd[i];putLive();drawP();if(W.gd[i]){beep(990,.2);say('Round '+(i+1)+' done')}}
 else if(a==='feel'){W.feel=b.dataset.v;for(const x of b.parentNode.children)x.classList.toggle('on',x===b);putLive()}
 else if(a==='save'){W.note=($('fNote')||{}).value||'';saveW()}
 else if(a==='close'){closeP()}
 else if(a==='copy'||a==='cp'){const txt=a==='copy'?$('cLine').value:line(ST.log.find(x=>x.id===b.dataset.id));try{await navigator.clipboard.writeText(txt);toast('Copied. Paste it in TickTick.')}catch(err){if(a==='copy'){$('cLine').select();toast('Selected. Copy it from the menu.')}else toast(txt)}}
 else if(a==='del'){const id=b.dataset.id;if(ST.delAsk!==id){ST.delAsk=id;renderProg();return}ST.log=ST.log.filter(x=>x.id!==id);ST.del.push(id);ST.delAsk=null;histOpen=null;save();sync();render();toast('Deleted')}
 else if(a==='hopen'){histOpen=histOpen===b.dataset.id?null:b.dataset.id;renderProg()}
 else if(a==='hsave'){const box=b.closest('.edit'),x=ST.log.find(y=>y.id===box.dataset.id);if(!x)return;
  for(const i of box.querySelectorAll('[data-hk]')){const v=i.value.split(',').map(s=>parseInt(s)).filter(n=>n>=0);if(v.length)x.ex[i.dataset.hk]=v;else delete x.ex[i.dataset.hk]}
  for(const i of box.querySelectorAll('[data-ht]')){const v=parseInt(i.value);if(v>=0)x.test[i.dataset.ht]=v;else delete x.test[i.dataset.ht]}
  for(const i of box.querySelectorAll('[data-hr]')){if(i.dataset.hr==='dist')x.run.dist=parseFloat(i.value)||null;else x.run.time=parseT(i.value)}
  for(const i of box.querySelectorAll('[data-hw]'))x.waist=parseFloat(i.value)||x.waist;
  x.note=box.querySelector('[data-hn]').value;x.ed=Date.now();ST.pend.push(x.id);save();sync();histOpen=null;render();toast('Changes saved')}
 else if(a==='rgo'){runBtn()}else if(a==='rskip'){skipRun()}
 else if(a==='rm'){RS.left=Math.max(1,RS.left-15);drawRest()}else if(a==='rp'){RS.left+=15;drawRest()}else if(a==='rx'){restOff();say('Go')}
 else if(a==='tp'){setTimer(+b.dataset.w,+b.dataset.r,+b.dataset.k)}
 else if(a==='tset'){setTimer(+$('tw').value||40,+$('tr').value||0,+$('tk').value||1)}
 else if(a==='tsave'){saveTest()}
 else if(a==='t2'){ac();const w=b.dataset.w,box=$('tRun');box.style.display='block';const T={pu:{title:'Push-ups',items:[[null,5,'Get ready'],[null,120,'Push-ups. Go']],end:'Stop. Write down your push-ups.'},cr:{title:'Crunches',items:[[null,5,'Get ready'],[null,120,'Crunches. Go']],end:'Stop. Write down your crunches.'},rest:{title:'Rest',items:[[null,180,'Rest 3 minutes']],end:'Rest over. Get ready for crunches.'}}[w];stopRun();prepRun({...T,rounds:1,rest:0},box);box.scrollIntoView({block:'center'});runBtn()}
 else if(a==='setsave'){ST.name=$('setName').value.trim().slice(0,30);const t=$('setTok').value.trim();if(t&&t!=='saved')ST.tok=t;if(!t){delete ST.tok;save();lock();return}const kg=$('sKgs').value.split(',').map(s=>parseFloat(s)).filter(n=>n>0);if(kg.length)C().kgs=kg;save();document.activeElement.blur();render();toast('Saved');sync()}
 else if(a==='syncnow'){ST.cfgSeen=0;sync()}
 else if(a==='gsave'){const g={};for(const i of document.querySelectorAll('[data-g]')){const k=i.dataset.g,v=i.value.trim();if(!v)continue;if(k==='run'){const t=parseT(v);if(t)g.run=t}else if(['pu','cr','pull'].includes(k)){const n=parseInt(v);if(n>0)g[k]=n}else g[k]=v.slice(0,40)}C().goal=g;save();ST.pend.push('cfg');sync();document.activeElement.blur();render();toast('Goals saved')}
 else if(a==='cfg'){const f=b.dataset.f,v=b.dataset.v;C()[f]=isNaN(+v)?v:+v;save();sync();document.activeElement.blur();renderSettings();toast('Saved')}
 else if(a==='day'){const v=+b.dataset.v,c=C();c.days=c.days.includes(v)?c.days.filter(x=>x!==v):[...c.days,v].sort();if(!c.days.length)c.days=[v];save();sync();document.activeElement.blur();render()}
 else if(a==='bk'){const t=JSON.stringify({ptapp:2,mode:ST.mode,cfg:ST.cfg,log:ST.log});try{await navigator.clipboard.writeText(t);toast('Copied all data')}catch(err){$('bkT').value=t;$('bkT').select();toast('Selected. Copy it from the menu.')}}
 else if(a==='rs'){try{const o=JSON.parse($('bkT').value);let n=0;for(const x of o.log||[])if(x&&x.id&&x.d&&!ST.log.some(y=>y.id===x.id)){ST.log.push(x);ST.pend.push(x.id);n++}if(o.cfg&&!ST.log.length)ST.cfg=Object.assign({},CFG0,o.cfg);ST.log.sort((a,b)=>a.t0-b.t0);save();sync();render();toast(n+' sessions restored')}catch(err){toast('That text is not a backup')}}
 else if(a==='pedit'){planEdit=planEdit===b.dataset.key?null:b.dataset.key;renderPlan()}
 else if(a==='psave'||a==='poff'){const box=b.closest('.edit'),day=box.dataset.day,i=box.dataset.i;let patch={off:a==='poff'};if(a==='psave'){patch={};for(const f of box.querySelectorAll('[data-f]'))patch[f.dataset.f]=f.dataset.f==='k'?f.value:Math.max(f.dataset.f==='rest'?0:1,+f.value||0);if(patch.hi<patch.lo)patch.hi=patch.lo}plnSave(day,i,patch);planEdit=null;renderPlan();toast(a==='poff'?'Removed from this day':'Saved')}
 else if(a==='padd'){const k=$('addSel').value,c=C(),day=b.dataset.k;c.add[day]=c.add[day]||[];c.add[day].push({k,sets:3,lo:E[k].u==='s'?30:10,hi:E[k].u==='s'?45:12,rest:60});save();sync();renderPlan();toast(E[k].n+' added')}
 else if(a==='preset'){const c=C(),day=b.dataset.k;delete c.ov[day];delete c.add[day];save();sync();renderPlan();toast('Day reset to the plan')}
 else if(a==='mf'){e.preventDefault();moveFilter=b.dataset.v;renderPlan()}
 else if(a==='runstart'){runStart(b.dataset.k)}
 else if(a==='rpgo'){ac();RP.go=!RP.go;clearInterval(RP.h);if(RP.go){RP.h=setInterval(rpTick,1000);if(RP.gps)gpsOn();if(RP.j===0&&RP.left===RUNS[RP.k].ph[0][1])say(RUNS[RP.k].ph[0][0])}else say('Paused');drawRP()}
 else if(a==='rpskip'){rpNext()}
 else if(a==='rpfin'){say('Finished. '+secWords(RP.up));rpNext()}
 else if(a==='runsave'){const f=b.dataset.f;if(saveRunForm(f,RP&&RP.t0,Date.now())){if(f==='p')closeP();else renderRun()}}
 else if(a==='pace'){const km=+$('pcD').value,t=parseT($('pcT').value);$('pcOut').textContent=t?paceTxt(t,km):'Type a time like 16:30'}
 else if(a==='wsave'){const v=parseFloat($('wIn').value);if(!(v>0))return toast('Type your waist first');C().wu=$('wU').value;const now=Date.now();addLog({id:'w'+now.toString(36),d:tday(),kind:'waist',t0:now,t1:now,waist:v,u:$('wU').value});render();toast('Waist saved')}
 else if(a==='phdel'){await idbDel('ptapp-photos','p',b.dataset.id);drawPhotos()}
 else if(a==='music'){ST.musOpen=!ST.musOpen;drawMini()}
 else if(a==='plplay'){if(PL.i>=0&&!PL.el.paused){PL.el.pause();drawMusic()}else if(PL.i>=0){PL.el.play().catch(()=>{});drawMusic()}else plPlay(0)}
 else if(a==='plnext'){plPlay(PL.i+1)}
 else if(a==='plone'){plPlay(+b.dataset.i)}
 else if(a==='plsave'){plSaveAll()}
 else if(a==='bm'){ac();MU2.el.pause();PL.el.pause();MUSIC.play(b.dataset.v);drawMusic()}
 else if(a==='bmstop'){MUSIC.stop();drawMusic()}
 else if(a==='mplay'){ac();MUSIC.stop();if(MU2.el.src&&!MU2.el.paused){MU2.el.pause();drawMusic()}else if(MU2.el.src){MU2.el.play().catch(()=>{});drawMusic()}else playT(0)}
 else if(a==='mnext'){playT(MU2.i+1)}
 else if(a==='mdel'){const t=MU2.list.splice(+b.dataset.i,1)[0];if(t){idbDel('ptapp-music','t',t.id);if(MU2.el.src===t.url){MU2.el.pause();MU2.el.removeAttribute('src')}}drawMusic()}
});
const confirmLeave=()=>{if(RP.leaveAsk||(!RP.go&&!RP.up))return true;RP.leaveAsk=1;toast('Tap Pause again to stop this run without saving');setTimeout(()=>{if(RP)RP.leaveAsk=0},3000);return false};
document.addEventListener('change',async e=>{const t=e.target;
 if(t.dataset.act==='addm'){for(const f of t.files){const id='m'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),name=f.name.replace(/\.[^.]+$/,'');MU2.list.push({id,name,url:URL.createObjectURL(f)});idbPut('ptapp-music','t',{id,name,blob:f})}drawMusic();toast('Songs added')}
 else if(t.dataset.act==='addph'){const f=t.files[0];if(!f)return;const id='p'+Date.now().toString(36);await idbPut('ptapp-photos','p',{id,d:tday(),t:Date.now(),blob:f});toast('Photo saved on this phone');setTimeout(drawPhotos,300)}
 else if(t.id==='bmVol'){MUSIC.setVol(+t.value)}
 else if(t.id==='setVoice'){ST.voice=t.checked;save();if(t.checked){ac();say('Voice coach on')}}
 else if(t.id==='sCoachv'){C().coachv=t.checked;save();sync()}
 else if(t.id==='sBeeps'){C().beeps=t.checked;save();sync()}
 else if(t.id==='sBar'){C().bar=t.checked;save();sync();render()}
 else if(t.id==='sGps'){ST.gpsOn=t.checked;save()}
 else if(t.id==='gpsOn'&&RP){RP.gps=t.checked;if(t.checked&&RP.go)gpsOn();if(!t.checked)gpsOff()}
 else if(t.id==='hk'){ST.hk=t.value;save();renderProg()}
 else if(W&&t.closest('#player')&&t.dataset.i!=null){const st=SS()[W.i],i=+t.dataset.i;if(t.dataset.g!=null)W.g[+t.dataset.g][i]=Math.max(0,+t.value||0);else if(st&&st.k)W.ex[st.k][i]=Math.max(0,+t.value||0);putLive()}});

let UNL=true;
const lock=()=>window.ptLock&&window.ptLock();
addEventListener('hashchange',()=>{if(!UNL)return;route();scrollTo(0,0)});
window.sync=sync;
delete ST.pinH;delete ST.pinSalt;delete ST.pinBad;save();
route();sync();
/* offline app: every file is kept on the phone */
if('serviceWorker' in navigator){navigator.serviceWorker.register('sw.js').catch(()=>{});let had=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)toast('App updated. Close and reopen to see the new version.');had=true})}
}
