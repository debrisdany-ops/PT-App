/* Muscle map: front and back body drawings, worked muscles coloured. */
const BODY=(()=>{
 const m=(x)=>[x,100-x];/* mirror a left x to the right side */
 const E2=(cx,cy,rx,ry)=>m(cx).map(x=>`<ellipse cx="${x}" cy="${cy}" rx="${rx}" ry="${ry}"/>`).join('');
 const FRONT={shoulders:E2(31,41,7,6),chest:E2(42,49,8,6.5),biceps:E2(26,58,4,9),forearms:E2(22,84,3.5,11),
  abdominals:'<rect x="43" y="58" width="14" height="36" rx="5"/>',traps:E2(42,34,5,2.5),quadriceps:E2(41.5,126,6.5,17),
  adductors:E2(47,113,2.3,9),abductors:E2(35,106,3,6),calves:E2(42,164,3.5,10),neck:'<rect x="46" y="26" width="8" height="7" rx="2"/>',
  'pelvic floor':'<ellipse cx="50" cy="104" rx="4.5" ry="3.5"/>'};
 const BACK={traps:'<path d="M50 28 L63 38 L50 62 L37 38 Z"/>',shoulders:E2(31,41,7,6),triceps:E2(26,58,4,9),lats:E2(40,66,6,12),
  'middle back':E2(45.5,52,4,6),'lower back':E2(46,86,3.5,8),glutes:E2(43,106,8,8),hamstrings:E2(42,132,6,15),calves:E2(42,163,5,11),forearms:E2(22,84,3.5,11),neck:'<rect x="46" y="26" width="8" height="7" rx="2"/>'};
 const sil=`<circle cx="50" cy="16" r="10"/><rect x="45" y="24" width="10" height="9" rx="3"/><path d="M29 37 Q50 30 71 37 L68 60 Q64 80 63 96 L67 108 L33 108 L37 96 Q36 80 32 60 Z"/>`+
  [31,69].map(x=>{const s=x<50?-1:1;return `<path d="M${x} 40 L${x+6*s} 72 L${x+10*s} 100" fill="none" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`}).join('')+
  [42,58].map(x=>`<path d="M${x} 106 L${x} 146 L${x} 186" fill="none" stroke-width="13" stroke-linecap="round"/>`).join('');
 const fig=(map,prim,sec,dx,label)=>`<g transform="translate(${dx} 0)"><g class="bsil">${sil}</g>${Object.entries(map).map(([n,s])=>`<g class="${prim.includes(n)?'bp':sec.includes(n)?'bs':'bn'}">${s}</g>`).join('')}<text x="50" y="199" text-anchor="middle">${label}</text></g>`;
 return (prim,sec)=>`<svg class="body" viewBox="0 0 210 202" role="img" aria-label="Muscles worked: ${prim.concat(sec).join(', ')}">${fig(FRONT,prim,sec,0,'Front')}${fig(BACK,prim,sec,108,'Back')}</svg>`;
})();
const musc=k=>{const e=E[k];return (MU[e.i]||[[],[]])};
const muscText=k=>{const[p,s]=musc(k);return (p.length?'Main: '+p.join(', '):'')+(s.length?'. Also: '+s.join(', '):'')};
