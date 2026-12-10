/* Built-in music, made on the phone by the Web Audio engine: no files, no internet, no licences.
   Plus your own songs, kept on this phone in IndexedDB. Needs ac() and the AudioContext from app.js. */
const MUSIC=(()=>{
 const STY={
  drive:{n:'Drive',d:'Strength work, 124 beats a minute',bpm:124,k:'x...x...x...x...',s:'....x.......x...',h:'..x...x...x...x.',b:'x..x..x.x..x..x.',pad:.05},
  run:{n:'Run',d:'Running and circuits, 160',bpm:160,k:'x...x...x...x...',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.',b:'x.x.x.x.x.x.x.x.',pad:.035},
  march:{n:'March',d:'Steady drum, 116',bpm:116,k:'x.......x.......',s:'....x..x....x.x.',h:'x...x...x...x...',b:'x.......x.......',pad:0},
  calm:{n:'Calm',d:'Stretching and cool-down, 70',bpm:70,k:'................',s:'................',h:'................',b:'x...............',pad:.09}};
 const CH=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]];/* A minor, F, C, G */
 const hz=n=>440*Math.pow(2,(n-69)/12);
 let cur=null,step=0,next=0,timer=null,gain=null,noise=null,vol=.6,bar=0;
 const mkNoise=a=>{const b=a.createBuffer(1,a.sampleRate*.5,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b};
 function hit(a,t,type){const st=STY[cur];
  if(type==='k'){const o=a.createOscillator(),g=a.createGain();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(45,t+.12);g.gain.setValueAtTime(.9,t);g.gain.exponentialRampToValueAtTime(.001,t+.25);o.connect(g);g.connect(gain);o.start(t);o.stop(t+.26)}
  if(type==='s'||type==='h'){const n=a.createBufferSource();n.buffer=noise;const f=a.createBiquadFilter(),g=a.createGain();f.type=type==='h'?'highpass':'bandpass';f.frequency.value=type==='h'?7000:1800;g.gain.setValueAtTime(type==='h'?.12:.35,t);g.gain.exponentialRampToValueAtTime(.001,t+(type==='h'?.04:.16));n.connect(f);f.connect(g);g.connect(gain);n.start(t);n.stop(t+.2)}
  if(type==='b'){const o=a.createOscillator(),f=a.createBiquadFilter(),g=a.createGain();o.type='sawtooth';o.frequency.value=hz(CH[bar%4][0]-24);f.type='lowpass';f.frequency.value=420;g.gain.setValueAtTime(.32,t);g.gain.exponentialRampToValueAtTime(.001,t+60/st.bpm*.45);o.connect(f);f.connect(g);g.connect(gain);o.start(t);o.stop(t+.5)}
  if(type==='p'&&st.pad){const len=60/st.bpm*4;for(const n of CH[bar%4])for(const det of [-4,4]){const o=a.createOscillator(),g=a.createGain();o.type='triangle';o.frequency.value=hz(n);o.detune.value=det;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(st.pad,t+len*.3);g.gain.linearRampToValueAtTime(.0001,t+len);o.connect(g);g.connect(gain);o.start(t);o.stop(t+len+.05)}}}
 function tick(){const a=ac();if(!a||!cur)return;const st=STY[cur],dt=60/st.bpm/4;
  while(next<a.currentTime+.15){const i=step%16;if(i===0){bar=Math.floor(step/16);hit(a,next,'p')}
   for(const t of ['k','s','h','b'])if(st[t][i]==='x')hit(a,next,t);next+=dt;step++}}
 function play(s){const a=ac();if(!a)return;stop();cur=s;step=0;next=a.currentTime+.05;gain=a.createGain();gain.gain.value=vol*.5;gain.connect(a.destination);noise=noise||mkNoise(a);timer=setInterval(tick,25);tick()}
 function stop(){clearInterval(timer);timer=null;if(gain){try{gain.disconnect()}catch(e){}}gain=null;cur=null}
 function setVol(v,tmp){if(!tmp)vol=v;if(gain)gain.gain.value=v*.5}
 return{STY,play,stop,setVol,get cur(){return cur},get vol(){return vol}};
})();
