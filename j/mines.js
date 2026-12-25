(() => {
  const {clamp, lerp, ease, mix, lighten, darken, alpha, text, rr, box, dot, poly, vgrad, sprite, TAU} = Arcade;
  const ell = (c,x,y,rx,ry,f,rot=0) => { c.beginPath(); c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),rot,0,TAU); c.fillStyle = f; c.fill() };
  const line = (c,pts,w,col) => { c.beginPath(); pts.forEach((p,i) => i ? c.lineTo(p[0],p[1]) : c.moveTo(p[0],p[1])); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke() };
  const hash = n => { const s = Math.sin(n*127.1+311.7)*43758.5453; return s-Math.floor(s) };
  const LV = [{n:9,m:10},{n:10,m:15},{n:12,m:24},{n:14,m:36},{n:16,m:50}];
  const NAMES = ['Cala Tranquila','Bahía del Coral','Estrecho del Faro','Mar de Fondo','Aguas Negras','Fosa del Pulpo','Paso de los Náufragos','Triángulo Perdido','Golfo de Hierro','Fin del Mapa'];
  const cfgOf = L => L <= 5 ? LV[L-1] : {n:16, m:Math.min(56,50+(L-5))};
  const NUM = [null,'#1450d2','#087a35','#d3201c','#6a1cb4','#a34400','#00717c','#1d2430','#b3126b'];
  // Mar por nivel: [fondo, losa, luz, sombra]
  const SEA = [['#0f8fa6','#22b8c9','#6fe0e3','#0b7f97'],['#0c83a3','#1aa7c6','#62d5e6','#086f90'],['#0b7597','#1996bd','#5bc7e2','#075f82'],['#0c6388','#1d83ad','#5ab6d8','#084f72'],['#0d4f74','#1c6f9b','#549fc8','#083d5e']];
  const seaOf = L => SEA[Math.min(L,5)-1];
  const fmt = s => { s = Math.floor(s); return `${s/60|0}:${String(s%60).padStart(2,'0')}` };

  /* ---------- Lógica: deducción sin adivinar ---------- */
  const NB = {};
  function nbs(N){ if (NB[N]) return NB[N]; const out = []; for (let i=0;i<N*N;i++){ const x = i%N, y = i/N|0, l = []; for (let dy=-1;dy<2;dy++) for (let dx=-1;dx<2;dx++){ const X = x+dx, Y = y+dy; if ((dx||dy) && X>=0 && Y>=0 && X<N && Y<N) l.push(Y*N+X) } out.push(l) } return NB[N] = out }
  // know: 0 desconocida, 1 abierta, 2 mina segura. Devuelve {safe:[], mines:[]} deducibles ahora.
  function deduce(N, M, num, know, full){
    const nb = nbs(N), safe = new Set(), mines = new Set(), cons = [], at = new Map();
    for (let i=0;i<N*N;i++){ if (know[i] !== 1 || !num[i]) continue; const u = []; let k = num[i]; for (const j of nb[i]){ if (know[j] === 2) k--; else if (!know[j]) u.push(j) } if (!u.length) continue;
      if (k === 0) u.forEach(j => safe.add(j)); else if (k === u.length) u.forEach(j => mines.add(j)); else { const q = {u,k,s:new Set(u)}; cons.push(q); for (const j of u){ if (!at.has(j)) at.set(j,[]); at.get(j).push(q) } } }
    if ((safe.size || mines.size) && !full) return {safe:[...safe],mines:[...mines]};
    for (const a of cons){ const seen = new Set(); for (const j of a.u) for (const b of at.get(j)){ if (b === a || seen.has(b)) continue; seen.add(b);
      const only = b.u.filter(x => !a.s.has(x)), left = a.u.length-(b.u.length-only.length); // casillas de b fuera de a; de a fuera de b
      if (!only.length) continue;
      if (left === 0 && b.k === a.k) only.forEach(x => safe.add(x));
      if (b.k-a.k === only.length){ only.forEach(x => mines.add(x)); a.u.forEach(x => { if (!b.s.has(x)) safe.add(x) }) } } }
    if (!safe.size && !mines.size){ let un = [], mk = 0; for (let i=0;i<N*N;i++){ if (know[i] === 2) mk++; else if (!know[i]) un.push(i) } if (un.length){ if (mk === M) un.forEach(i => safe.add(i)); else if (M-mk === un.length) un.forEach(i => mines.add(i)) } }
    return {safe:[...safe],mines:[...mines]};
  }
  function solvable(N, M, mine, num, first){
    const nb = nbs(N), know = new Uint8Array(N*N); let left = N*N-M;
    const open = i => { const st = [i]; while (st.length){ const k = st.pop(); if (know[k]) continue; know[k] = 1; left--; if (!num[k]) for (const j of nb[k]) if (!know[j]) st.push(j) } };
    open(first); for (let g=0;g<400 && left>0;g++){ const d = deduce(N,M,num,know,true); if (!d.safe.length && !d.mines.length) return false; d.mines.forEach(i => { if (!know[i]) know[i] = 2 }); d.safe.forEach(i => { if (!know[i]) open(i) }) }
    return left === 0;
  }

  /* ---------- Dibujos ---------- */
  function mineArt(c, r, hot){ // mina naval vista desde arriba
    ell(c,r*.16,r*.24,r*1.02,r*.98,alpha('#123',.3));
    for (let i=0;i<8;i++){ const a = i*TAU/8+.39; c.save(); c.rotate(a); box(c,r*.72,-r*.13,r*.34,r*.26,r*.06,hot?'#8a1f12':'#20262f'); dot(c,r*1.1,0,r*.16,hot?'#ffd23e':'#e2402f'); dot(c,r*1.07,-r*.05,r*.06,'#fff0dc'); c.restore() }
    dot(c,0,0,r*.84,hot?'#a32416':'#222a35'); dot(c,-r*.06,-r*.07,r*.74,hot?'#d63d27':'#3b4656'); c.save(); c.beginPath(); c.arc(-r*.06,-r*.07,r*.74,0,TAU); c.clip(); dot(c,-r*.2,-r*.24,r*.6,hot?'#ee6548':'#526174'); c.restore();
    ell(c,-r*.32,-r*.4,r*.17,r*.1,'#c9d6e2',-.7); dot(c,0,0,r*.22,hot?'#7d180d':'#222a35'); dot(c,-r*.03,-r*.03,r*.13,hot?'#ffd23e':'#8c9bac');
  }
  function buoy(c, s, t, bad){ // boya con banderín; s = casilla
    const k = s/40; c.save(); c.scale(k,k); c.rotate(Math.sin(t*2.2)*.06);
    ell(c,1,12.5,13,5,alpha('#043b4a',.35)); ell(c,0,11,14.5,5.4,alpha('#ffffff',.6)); ell(c,0,10,11.5,4.4,'#b3261a');
    c.beginPath(); c.moveTo(-11,9); c.quadraticCurveTo(-10,-2,-4,-5); c.lineTo(4,-5); c.quadraticCurveTo(10,-2,11,9); c.quadraticCurveTo(0,15,-11,9); c.fillStyle = '#ee3f2c'; c.fill();
    c.save(); c.clip(); c.fillStyle = '#fff6e6'; c.fillRect(-14,.5,28,5.6); c.fillStyle = alpha('#5a0a10',.24); c.fillRect(4,-8,12,26); c.restore(); line(c,[[0,-5],[0,-17]],2.6,'#5b3a24');
    const w = Math.sin(t*5)*1.4; c.beginPath(); c.moveTo(0,-18); c.quadraticCurveTo(7,-20+w,15,-13.5+w); c.quadraticCurveTo(7,-9+w*.5,0,-8.5); c.closePath(); c.fillStyle = '#ffc91f'; c.fill(); c.beginPath(); c.moveTo(0,-13); c.quadraticCurveTo(7,-13+w,15,-13.5+w); c.quadraticCurveTo(7,-9+w*.5,0,-8.5); c.fillStyle = '#eb9d0b'; c.fill();
    if (bad){ line(c,[[-13,-14],[13,14]],5,'#2b0d10'); line(c,[[13,-14],[-13,14]],5,'#2b0d10') } c.restore();
  }
  function boat(c, t){ // proa a la derecha
    ell(c,-2,5,24,11,alpha('#033',.25)); c.beginPath(); c.moveTo(-21,-9); c.lineTo(6,-10); c.quadraticCurveTo(20,-7,26,0); c.quadraticCurveTo(20,7,6,10); c.lineTo(-21,9); c.quadraticCurveTo(-24,0,-21,-9); c.fillStyle = '#c23426'; c.fill();
    c.beginPath(); c.moveTo(-19,-7); c.lineTo(5,-8); c.quadraticCurveTo(17,-5.5,22,0); c.quadraticCurveTo(17,5.5,5,7.5); c.lineTo(-19,7); c.closePath(); c.fillStyle = '#f0503c'; c.fill();
    c.beginPath(); c.moveTo(-17,-5.4); c.lineTo(5,-6); c.quadraticCurveTo(13,-4,17,0); c.quadraticCurveTo(13,4,5,6); c.lineTo(-17,5.4); c.closePath(); c.fillStyle = '#e8c08a'; c.fill(); for (const y of [-2,2]) line(c,[[-16,y],[13,y]],.8,'#c4935a');
    box(c,-9,-4.6,14,10.4,2,'#c9d6da'); box(c,-10,-5.8,14,10.4,2,'#fffaf0'); box(c,1,-4.4,3,7.6,1,'#4aa8c4'); dot(c,-13.5,0,3.2,'#2c3440'); dot(c,-14,-.6,2,'#59667a');
  }
  function fish(c, t, col, s){ c.save(); c.scale(s,s); const w = Math.sin(t*9)*.35; ell(c,1,4,9,3.6,alpha('#7a5a20',.22)); c.save(); c.translate(-7,0); c.rotate(w); poly(c,[[1,0],[-7,-5],[-5,0],[-7,5]],darken(col,.18)); c.restore(); ell(c,0,0,9,4.4,col); ell(c,-1,-1.4,6,1.8,lighten(col,.35)); c.fillStyle = '#fff'; c.fillRect(1.5,-4,2.2,8); dot(c,6,-1.6,1,'#1d2430'); dot(c,6,1.6,1,'#1d2430'); c.restore() }
  function decor(c, k, s){ // vida del fondo en casillas vacías
    const u = s/40; c.save(); c.scale(u,u);
    if (k===0){ c.rotate(.3); c.beginPath(); for (let i=0;i<10;i++){ const r = i%2?4.6:11.5, a = i*TAU/10-Math.PI/2; c.lineTo(Math.cos(a)*r+1,Math.sin(a)*r+1.6) } c.closePath(); c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = c.fillStyle = alpha('#a5712c',.4); c.stroke(); c.fill(); c.beginPath(); for (let i=0;i<10;i++){ const r = i%2?4.6:11.5, a = i*TAU/10-Math.PI/2; c.lineTo(Math.cos(a)*r,Math.sin(a)*r) } c.closePath(); c.strokeStyle = c.fillStyle = '#ff8a5c'; c.stroke(); c.fill(); for (let i=0;i<5;i++){ const a = i*TAU/5-Math.PI/2; dot(c,Math.cos(a)*6,Math.sin(a)*6,1.3,'#ffd0ad') } dot(c,0,0,1.6,'#ffd0ad') }
    else if (k===1){ for (const [x,y,r] of [[-6,3,7],[5,-4,8],[6,7,5]]){ dot(c,x+1.2,y+1.8,r,alpha('#a5712c',.35)); dot(c,x,y,r,'#ef5f86'); dot(c,x-r*.2,y-r*.25,r*.68,'#ff8fae'); for (let i=0;i<4;i++) dot(c,x+Math.cos(i*1.6)*r*.42,y+Math.sin(i*1.6)*r*.42,1.1,'#ffd6e0') } }
    else if (k===2){ ell(c,1.5,2,9,7.4,alpha('#a5712c',.35)); c.beginPath(); c.moveTo(0,8); c.bezierCurveTo(-15,2,-9,-10,0,-9); c.bezierCurveTo(9,-10,15,2,0,8); c.fillStyle = '#fff3e4'; c.fill(); for (const a of [-7,-3.4,0,3.4,7]) line(c,[[0,7],[a,-6+Math.abs(a)*.5]],1.1,'#e2a99a') }
    else { for (let i=0;i<4;i++){ const x = -7+i*5; c.lineWidth = 3.4; c.lineCap = 'round'; c.strokeStyle = i%2?'#2f9e74':'#4fbd8b'; c.beginPath(); c.moveTo(x,9); c.bezierCurveTo(x-5,3,x+5,-2,x+(i-1.5)*1.5,-9+(i%2)*3); c.stroke() } }
    c.restore();
  }
  function tileArt(c, s, sea, v){ // losa de agua
    const r = s*.2; box(c,.7,1.2,s-1.4,s-1.5,r,sea[3]); box(c,.7,.7,s-1.4,s-3.4,r,sea[2]); box(c,1.4,2,s-2.2,s-4.8,r*.9,sea[1]);
    c.save(); rr(c,1.4,2,s-2.2,s-4.8,r*.9); c.clip(); c.lineWidth = Math.max(1.2,s*.055); c.lineCap = 'round'; c.strokeStyle = alpha(sea[2],.5); c.beginPath();
    for (const [x,y,w] of [[[.2,.36,.24],[.52,.68,.28]],[[.46,.3,.3],[.18,.64,.22]],[[.24,.52,.3],[.62,.32,.18]]][v]){ c.moveTo(s*x,s*y); c.quadraticCurveTo(s*(x+w*.25),s*(y-.07),s*(x+w*.5),s*y); c.quadraticCurveTo(s*(x+w*.75),s*(y+.07),s*(x+w),s*y) } c.stroke(); c.restore();
  }
  function sand(c, N, S, seed){
    c.fillStyle = '#f7e2b2'; c.fillRect(0,0,N*S,N*S);
    for (let i=0;i<N*N;i++) if ((i%N+(i/N|0))%2){ c.fillStyle = '#f0d69e'; c.fillRect((i%N)*S,(i/N|0)*S,S,S) }
    for (let i=0;i<N*N;i++){ const x = (i%N)*S, y = (i/N|0)*S; for (let k=0;k<3;k++) dot(c,x+hash(i*3+k+seed)*S,y+hash(i*5+k+seed)*S,.8,alpha('#b98a45',.35)) }
  }
  function island(c, kind){
    ell(c,0,4,34,15,alpha('#ffffff',.35)); ell(c,0,2,29,12,'#e0bd78'); ell(c,-1,0,27,10.5,'#f7dfa6');
    if (kind){ // faro
      for (const [x,y,r] of [[-13,3,6],[12,4,7],[4,6,5]]){ dot(c,x,y,r,'#6c7480'); dot(c,x-1.5,y-2,r*.65,'#98a1ac') }
      poly(c,[[-7,3],[-4.6,-27],[4.6,-27],[7,3]],'#fffaf0'); poly(c,[[-6.3,-6],[-5.5,-16],[5.5,-16],[6.3,-6]],'#e2402f'); poly(c,[[2,3],[1.4,-27],[4.6,-27],[7,3]],alpha('#3a1c2a',.16)); box(c,-6.5,-30,13,4,1.5,'#4a3a44'); box(c,-4,-37,8,8,1,'#ffe27a'); poly(c,[[-6,-36],[0,-43],[6,-36]],'#b3261a') }
    else { for (const [x,h,b] of [[-7,24,-6],[6,19,6]]){ c.lineWidth = 3.6; c.lineCap = 'round'; c.strokeStyle = '#a06a35'; c.beginPath(); c.moveTo(x,1); c.quadraticCurveTo(x+b*.2,-h*.6,x+b,-h); c.stroke(); for (let i=0;i<6;i++){ const a = i*TAU/6+.3; ell(c,x+b+Math.cos(a)*7,-h+Math.sin(a)*4.4,8,3,i%2?'#3f9e4d':'#62bd5a',a*.8) } dot(c,x+b,-h,2.4,'#7a4a22') } }
  }
  function reef(c, sea){ // bajío con coral visto a través del agua
    ell(c,0,0,64,27,alpha(sea[1],.55)); ell(c,-6,-2,48,19,alpha(sea[2],.38)); for (const [x,y,r,k] of [[-26,-2,9,'#e8628a'],[-12,6,7,'#f08a5c'],[8,-5,10,'#c86ab0'],[24,5,7,'#e8628a']]){ dot(c,x,y,r,alpha(k,.6)); dot(c,x-r*.25,y-r*.3,r*.55,alpha(lighten(k,.3),.6)) } }
  function whale(c, t){ // ballena vista desde arriba, mirando a la izquierda
    ell(c,6,12,52,17,alpha('#03222c',.22)); const w = Math.sin(t*2)*.16; c.save(); c.translate(40,0); c.rotate(w); for (const s of [-1,1]) ell(c,17,s*9,13,5.5,'#2c5b86',s*.7); c.restore();
    for (const s of [-1,1]) ell(c,-8,s*17,14,5.5,'#2c5b86',s*(-.9+w)); c.beginPath(); c.moveTo(-46,0); c.bezierCurveTo(-44,-24,8,-22,46,-3); c.lineTo(46,3); c.bezierCurveTo(8,22,-44,24,-46,0); c.fillStyle = '#3f79ab'; c.fill(); c.beginPath(); c.moveTo(-42,-3); c.bezierCurveTo(-38,-19,6,-17,36,-3); c.bezierCurveTo(6,-9,-24,-10,-42,-3); c.fillStyle = '#6fa8d2'; c.fill();
    for (const s of [-1,1]){ dot(c,-31,s*11,2.6,'#fff'); dot(c,-32,s*11,1.5,'#14202e') } ell(c,-16,0,3.4,2,'#1d3d5c'); const k = (t*.32)%1; if (k < .5) for (let i=0;i<9;i++){ const a = i*TAU/9, r = k*46; c.globalAlpha = 1-k*2; dot(c,-16+Math.cos(a)*r,Math.sin(a)*r,4.5*(1-k),'#ffffff') } c.globalAlpha = 1 }
  function sail(c){ // velero desde arriba
    ell(c,3,7,24,10,alpha('#03222c',.25)); c.beginPath(); c.moveTo(-22,-7); c.lineTo(6,-8); c.quadraticCurveTo(18,-5,25,0); c.quadraticCurveTo(18,5,6,8); c.lineTo(-22,7); c.fillStyle = '#8a5530'; c.fill(); c.beginPath(); c.moveTo(-19,-4.5); c.lineTo(5,-5.4); c.quadraticCurveTo(14,-3,19,0); c.quadraticCurveTo(14,3,5,5.4); c.lineTo(-19,4.5); c.fillStyle = '#e8c08a'; c.fill();
    c.beginPath(); c.moveTo(12,-1); c.quadraticCurveTo(-4,-22,-19,-13); c.lineTo(5,1); c.fillStyle = '#fffaf0'; c.fill(); c.beginPath(); c.moveTo(12,-1); c.quadraticCurveTo(0,-9,-19,-13); c.lineTo(5,1); c.fillStyle = '#d9e2e4'; c.fill(); dot(c,7,0,2.2,'#5b3a24') }
  function gull(c, t){ const w = Math.sin(t*4)*3; ell(c,9,22,9,3,alpha('#03222c',.18)); line(c,[[-15,-3-w],[-6,-3],[0,0],[6,-3],[15,-3-w]],4.4,'#ffffff'); line(c,[[-16,-3-w],[-13,-3-w*.8]],4,'#59667a'); line(c,[[16,-3-w],[13,-3-w*.8]],4,'#59667a'); ell(c,0,1,3.6,7,'#fffaf0'); poly(c,[[-1.6,7],[1.6,7],[0,11]],'#f2a01e') }
  function hand(c, down){ c.save(); c.scale(1.05*(down?.92:1),1.05*(down?.92:1)); c.beginPath(); const p = () => { c.beginPath(); c.moveTo(-3.6,2); c.quadraticCurveTo(-4,-3,0,-3); c.quadraticCurveTo(4,-3,4,2); c.lineTo(4,11); c.quadraticCurveTo(8,8,9.6,12); c.quadraticCurveTo(13.4,10,14.6,14); c.quadraticCurveTo(18.6,13,19,18); c.lineTo(18,27); c.quadraticCurveTo(16,33,8,33); c.quadraticCurveTo(0,33,-4,26); c.lineTo(-10,18); c.quadraticCurveTo(-10,13,-4,16); c.closePath() };
    c.translate(1.5,2.5); p(); c.fillStyle = alpha('#03222c',.35); c.fill(); c.translate(-1.5,-2.5); p(); c.lineJoin = 'round'; c.lineWidth = 3.4; c.strokeStyle = '#23303d'; c.stroke(); c.fillStyle = '#fffaf0'; c.fill(); line(c,[[4,12],[4,18]],1.5,'#cfc6ba'); line(c,[[9.6,13],[9.6,19]],1.5,'#cfc6ba'); line(c,[[14.4,15],[14.4,20]],1.5,'#cfc6ba'); c.restore() }

  Arcade.add({
    id:'mines', name:'Buscaminas', w:420, h:480, color:'#12a5b8', world:'#0b6f86', levels:'libre', repeat:true,
    tagline:'Un mar en calma con minas debajo. Piensa antes de mojarte.',
    how:[['Toque / clic','Abrir agua'],['Mantener / clic derecho / F','Poner una boya'],['Tocar un número completo','Abrir sus vecinas'],['Flechas + Espacio','Jugar con teclado']],
    levelNames:n => n <= 10 ? NAMES[n-1] : `${NAMES[5+(n-6)%5]} ${2+Math.floor((n-11)/5)}`,
    options:[{id:'red',label:'Salvavidas',choices:[{id:'no',label:'Sin red'},{id:'uno',label:'1 por tablero'}]}],
    trophies:[
      {id:'calma',name:'Mar en calma',desc:'Despeja tu primer tablero'},
      {id:'marea',name:'Golpe de marea',desc:'Abre 5 casillas o más tocando un solo número'},
      {id:'crono',name:'Contrarreloj',desc:'Despeja la Cala Tranquila en menos de 45 segundos'},
      {id:'sinboyas',name:'De memoria',desc:'Despeja el nivel 3 o posterior sin poner ninguna boya'},
      {id:'abismo',name:'Aguas Negras',desc:'Despeja un tablero de 16 × 16 sin salvavidas'}],
    song:{bpm:92, swing:.06, tracks:[
      {w:'triangle',v:.11,len:.95,seq:[
        'A4 - - - C5 - E5 - D5 - - - C5 - . .','G4 - - - B4 - D5 - C5 - - - . . . .','F4 - - - A4 - C5 - E5 - D5 - C5 - A4 -','B4 - - - - - G4 - E4 - - - . . . .',
        'A4 - - - C5 - E5 - G5 - - - E5 - . .','D5 - - - E5 - D5 - C5 - - - G4 - . .','F4 - A4 - C5 - D5 - E5 - - - D5 - C5 -','A4 - - - - - - - . . . . E5 - G5 -',
        'A5 - - - G5 - E5 - D5 - - - E5 - . .','C5 - - - D5 - E5 - G4 - - - . . G4 -','A4 - C5 - F5 - - - E5 - D5 - C5 - D5 -','E5 - - - - - B4 - G#4 - - - . . . .',
        'A4 - - - E5 - D5 - C5 - - - A4 - . .','F4 - - - C5 - B4 - A4 - - - G4 - . .','F4 - A4 - D5 - C5 - B4 - G#4 - E4 - G#4 -','A4 - - - - - - - . . . . . . . .']},
      {w:'sine',v:.24,len:.9,seq:[
        'A2 - - - . . E3 - A2 - - - . . . .','G2 - - - . . D3 - C3 - - - . . . .','F2 - - - . . C3 - F2 - - - . . A2 -','E2 - - - . . B2 - E2 - - - . . . .',
        'A2 - - - . . E3 - A2 - - - . . . .','G2 - - - . . D3 - C3 - - - . . B2 -','F2 - - - . . C3 - G2 - - - . . D3 -','A2 - - - . . E3 - A2 - - - . . . .',
        'A2 - - - . . E3 - G2 - - - . . D3 -','C3 - - - . . G2 - E2 - - - . . . .','F2 - - - . . C3 - D2 - - - . . A2 -','E2 - - - . . B2 - E2 - - - G#2 - B2 -',
        'A2 - - - . . E3 - A2 - - - . . . .','F2 - - - . . C3 - G2 - - - . . . .','D2 - - - . . A2 - E2 - - - . . B2 -','A2 - - - . . E3 - A2 - - - . . . .']},
      {w:'triangle',v:.05,len:1.6,lp:1900,seq:[
        'A3 C4 E4 A4 E4 C4 A3 C4 E4 A4 E4 C4 A3 C4 E4 C4','G3 B3 D4 G4 D4 B3 G3 C4 E4 G4 E4 C4 G3 C4 E4 C4','F3 A3 C4 F4 C4 A3 F3 A3 C4 F4 C4 A3 F3 A3 C4 A3','E3 G3 B3 E4 B3 G3 E3 G3 B3 E4 B3 G3 E3 G3 B3 G3',
        'A3 C4 E4 A4 E4 C4 A3 C4 E4 A4 E4 C4 A3 C4 E4 C4','G3 B3 D4 G4 D4 B3 G3 C4 E4 G4 E4 C4 G3 C4 E4 C4','F3 A3 C4 F4 C4 A3 G3 B3 D4 G4 D4 B3 G3 B3 D4 B3','A3 C4 E4 A4 E4 C4 A3 C4 E4 A4 E4 C4 A3 C4 E4 C4',
        'A3 C4 E4 A4 E4 C4 G3 B3 D4 G4 D4 B3 G3 B3 D4 B3','C4 E4 G4 C5 G4 E4 E3 G3 B3 E4 B3 G3 E3 G3 B3 G3','F3 A3 C4 F4 C4 A3 D3 F3 A3 D4 A3 F3 D3 F3 A3 F3','E3 G#3 B3 E4 B3 G#3 E3 G#3 B3 E4 B3 G#3 E3 G#3 B3 G#3',
        'A3 C4 E4 A4 E4 C4 A3 C4 E4 A4 E4 C4 A3 C4 E4 C4','F3 A3 C4 F4 C4 A3 G3 B3 D4 G4 D4 B3 G3 B3 D4 B3','D3 F3 A3 D4 A3 F3 E3 G#3 B3 E4 B3 G#3 E3 G#3 B3 G#3','A3 C4 E4 A4 E4 C4 A3 C4 E4 A4 E4 . . . . .']}],
      drums:{k:'x.........x.....',h:'....x.......x.x.'}},
    demoLevel:2,
    view:a => ({w:420, h:Math.round(clamp(420/a,480,914))}),
    create(h, A){
      const fx = h.fx;
      return {
        start(L, carry){
          const d = cfgOf(L), n = d.n; Object.assign(this,{N:n, M:d.m, T:0, secs:0, placed:false, opened:0, flags:0, everFlag:false, flagMode:carry?!!this.flagMode:false, kb:false, end:null, press:-1, ate:false, waves:[], net:h.opt('red')==='uno', bx:-40, bdir:1, tog:this.flagMode&&carry?1:0, sure:false, shakeI:-1, shakeT:0, start0:this.score});
          this.cells = Array.from({length:n*n},() => ({m:0,n:0,o:0,f:0,at:0,ft:0,boom:0,bad:0})); this.cx = n>>1; this.cy = n>>1; this.b = {x:210,y:420,q:[],wait:.5,down:0};
          this.fishes = Array.from({length:4},(_,i) => ({x:hash(L*7+i)*400, y:hash(L*13+i*3), v:(i%2?-1:1)*(20+i*7), col:['#ff7a3d','#ffb21f','#3f7fe0','#e8508a'][i], s:.95+hash(i+3)*.3}));
        },
        get S(){ return 396/this.N }, get OX(){ return 12 },
        get OY(){ return Math.round((this.H-480)*.5)+40 },
        nb(i){ return nbs(this.N)[i] },
        cellAt(x,y){ const S = this.S, cx = Math.floor((x-this.OX)/S), cy = Math.floor((y-this.OY)/S); return cx<0||cy<0||cx>=this.N||cy>=this.N ? -1 : cy*this.N+cx },
        mid(i){ return [this.OX+(i%this.N+.5)*this.S, this.OY+((i/this.N|0)+.5)*this.S] },
        place(first){
          const n2 = this.N*this.N, ban = new Set([first,...this.nb(first)]), t0 = Date.now(), cand = []; for (let i=0;i<n2;i++) if (!ban.has(i)) cand.push(i); let mine, num, tries = 0;
          do { mine = new Uint8Array(n2); for (let k=0;k<this.M;k++){ const j = k+Math.floor(h.rnd()*(cand.length-k)), q = cand[k]; cand[k] = cand[j]; cand[j] = q; mine[cand[k]] = 1 }
            num = new Uint8Array(n2); for (let i=0;i<n2;i++) if (!mine[i]) for (const j of this.nb(i)) num[i] += mine[j]; tries++;
            this.sure = solvable(this.N,this.M,mine,num,first) } while (!this.sure && tries < 600 && Date.now()-t0 < 140);
          this.tries = tries; this.cells.forEach((q,i) => { q.m = mine[i]; q.n = num[i] }); this.placed = true;
        },
        bfs(list){ // abre en onda desde list
          const from = list.slice(), dist = new Map(from.map(i => [i,0])); let n = 0, far = 0; for (let k=0;k<from.length;k++){ const i = from[k], q = this.cells[i]; if (q.o || q.f) continue; const d = dist.get(i); q.o = 1; q.at = this.T+d*.034; far = Math.max(far,d); this.opened++; n++; if (!q.n && !q.m) for (const j of this.nb(i)) if (!this.cells[j].o && !dist.has(j)){ dist.set(j,d+1); from.push(j) } }
          this.score += n; return [n,far];
        },
        open(i, chord){
          if (this.end) return; const q = this.cells[i]; if (q.f){ this.shakeI = i; this.shakeT = .3; h.sfx('tick',{pitch:.6}); return } if (q.o){ if (!chord) this.chord(i); return }
          if (!this.placed) this.place(i);
          if (q.m){ this.hitMine(i); return }
          const [n,far] = this.bfs([i]), [x,y] = this.mid(i); this.splash(x,y,n,far); this.check(); return n;
        },
        splash(x,y,n,far){
          fx.burst(x,y,{n:n>6?14:5,colors:['#ffffff','#bff3f2','#6fe0e3'],shape:'dot',speed:n>6?190:110,size:6,life:.45}); h.sfx('pop',{pitch:n>6?.75:1+h.rnd()*.25});
          if (n > 6){ this.waves.push({x,y,t:0,r:(far+1.5)*this.S*1.15,v:this.S/.034}); h.noise({f:700,to:2200,d:.35,v:.16}); for (let k=0;k<Math.min(5,far);k++) h.tone({f:420*1.19**k,d:.12,w:'sine',v:.12,at:k*.06}) }
        },
        chord(i){
          const q = this.cells[i]; if (!q.o || !q.n || this.end) return 0; const nb = this.nb(i), f = nb.filter(j => this.cells[j].f || (this.cells[j].m && this.cells[j].o)).length, u = nb.filter(j => !this.cells[j].o && !this.cells[j].f);
          if (!u.length) return 0; if (f !== q.n){ this.hint = {i,t:.25}; h.sfx('tick',{pitch:.8}); return 0 }
          const bad = u.find(j => this.cells[j].m); if (bad !== undefined){ this.hitMine(bad); return 0 }
          const [n,far] = this.bfs(u), [x,y] = this.mid(i); if (n >= 5) h.trophy('marea'); this.splash(x,y,Math.max(n,7),Math.max(1,far)); this.check(); return n;
        },
        hitMine(i){
          const q = this.cells[i], [x,y] = this.mid(i); h.buzz(90);
          if (this.net){ this.net = false; q.f = 1; q.ft = this.T; this.flags++; h.sfx('error'); h.sfx('power'); fx.ring(x,y,{color:'#fff',r:50,width:8}); fx.text(clamp(x,90,330),y-20,'¡Salvado!',{color:'#fff',size:18,stroke:'#b3261a'}); fx.shake(5); return }
          q.boom = 1; q.o = 1; q.at = this.T; const [mx,my] = [x,y], L = [i,...this.cells.map((_,j) => j).filter(j => j!==i && this.cells[j].m && !this.cells[j].f)].map(j => { const [a,b] = this.mid(j); return [j,Math.hypot(a-mx,b-my)] }).sort((a,b) => a[1]-b[1]);
          this.cells.forEach(p => { if (p.f && !p.m) p.bad = 1 }); const span = Math.min(1.5,.35+L.length*.035); this.end = {win:false, t:0, q:L.map(([j,d],k) => [j, k ? .22+span*k/L.length : 0]), done:0, dur:span+.75}; h.tempo(.6);
        },
        flag(i){ const q = this.cells[i]; if (q.o || this.end) return; q.f ^= 1; q.ft = this.T; this.flags += q.f?1:-1; const [x,y] = this.mid(i); h.buzz(12);
          if (q.f){ this.everFlag = true; h.sfx('flag'); fx.ring(x,y+4,{color:'#ffffff',r:this.S*.8,width:4}); fx.burst(x,y+5,{n:7,colors:['#fff','#bff3f2'],shape:'dot',speed:110,size:5,life:.4}) } else h.sfx('flap') },
        check(){ if (this.opened < this.N*this.N-this.M || this.end) return;
          const L = this.level, s = this.secs; this.score += 100*L; const par = this.N*this.N*.9, bon = Math.max(0,Math.round((par-s)/2)); this.score += bon; const key = 't'+L, prev = h.load(key,0), rec = !prev || s < prev; if (rec) h.save(key,Math.round(s*10)/10);
          h.trophy('calma'); if (L===1 && s < 45) h.trophy('crono'); if (L>=3 && !this.everFlag) h.trophy('sinboyas'); if (this.N===16 && h.opt('red')==='no') h.trophy('abismo');
          const q = this.cells.map((c,i) => i).filter(i => this.cells[i].m && !this.cells[i].f); this.end = {win:true,t:0,q:q.map((i,k) => [i,.35+k*Math.min(.07,.9/q.length)]),done:0,dur:.35+Math.min(.9,q.length*.07)+.6,info:{title:'¡Mar despejado!',text:rec&&prev?`Nuevo récord: antes ${fmt(prev)}.`:`${NAMES[Math.min(L,10)-1]} ya es navegable.`,stats:[['Tiempo',fmt(s)],['Mejor tiempo',fmt(rec?s:prev)],['Extra por rapidez','+'+bon]]}} },
        act(i, alt){ if (i < 0 || this.end) return; this.cx = i%this.N; this.cy = i/this.N|0; const q = this.cells[i]; if (q.o) this.chord(i); else if (alt) this.flag(i); else this.open(i) },
        inToggle(x,y){ const ty = this.OY+396+9; return x > 100 && x < 320 && y > ty-6 && y < ty+34 },
        pointer(e){
          if (this.end) return; const i = this.cellAt(e.x,e.y);
          if (e.type==='down'){ this.kb = false; this.ate = false; this.press = -1; if (this.inToggle(e.x,e.y)){ this.input('flagmode'); this.ate = true; return } if (e.right){ this.act(i,true); this.ate = true; return } this.press = i }
          else if (e.type==='move'){ if (h.held.has('ptr') && this.press !== i) this.press = -1; this.hover = e.touch ? -1 : i }
          else if (e.type==='long'){ if (this.ate || this.press < 0 || i !== this.press) return; this.act(i,!this.flagMode); this.ate = true; this.press = -1 }
          else if (e.type==='up'){ if (!this.ate && this.press >= 0 && i === this.press) this.act(i,this.flagMode); this.press = -1; this.ate = true }
        },
        input(a){
          if (this.end) return; const D = {left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]}[a];
          if (D){ if (this.kb){ this.cx = clamp(this.cx+D[0],0,this.N-1); this.cy = clamp(this.cy+D[1],0,this.N-1) } this.kb = true; h.sfx('tick') }
          if (a==='action'){ this.kb = true; this.act(this.cy*this.N+this.cx,this.flagMode) }
          if (a==='flag'){ this.kb = true; this.flag(this.cy*this.N+this.cx) }
          if (a==='flagmode'){ this.flagMode = !this.flagMode; h.sfx('rotate',{pitch:this.flagMode?1.2:.9}) }
        },
        // Robot: solo usa lo que se ve en el tablero
        think(){
          const N = this.N, C = this.cells, know = C.map(q => q.o ? 1 : q.f ? 2 : 0), num = C.map(q => q.o ? q.n : 0);
          if (!this.placed) return {i:(N>>1)*N+(N>>1), a:'open'};
          const {x,y} = this.b, near = l => l.map(i => { const [a,b] = this.mid(i); return [i,Math.hypot(a-x,b-y)] }).sort((a,b) => a[1]-b[1])[0];
          const d = deduce(N,this.M,num,know,true); let best = null, bs = 1e9;
          for (let i=0;i<N*N;i++){ const q = C[i]; if (!q.o || !q.n) continue; const nb = this.nb(i); let f = 0, u = 0; for (const j of nb){ if (C[j].f) f++; else if (!C[j].o) u++ } if (f === q.n && u > 1){ const [a,b] = this.mid(i), s = Math.hypot(a-x,b-y)-u*22; if (s < bs){ bs = s; best = {i,a:'chord'} } } }
          const s = near(d.safe), m = near(d.mines); if (s && s[1] < bs){ bs = s[1]; best = {i:s[0],a:'open'} } if (m && m[1]*1.15+6 < bs) best = {i:m[0],a:'flag'};
          if (best) return best;
          // sin deducción: la casilla menos peligrosa
          const un = know.map((k,i) => k ? -1 : i).filter(i => i >= 0), base = (this.M-this.flags)/Math.max(1,un.length); let bi = un[0], bp = 9; for (const i of un){ let p = -1; for (const j of this.nb(i)) if (C[j].o && C[j].n){ let f = 0, u = 0; for (const k of this.nb(j)){ if (C[k].f) f++; else if (!C[k].o) u++ } p = Math.max(p,(C[j].n-f)/u) } if (p < 0) p = base+.01; p += h.rnd()*.001; if (p < bp){ bp = p; bi = i } } return {i:bi,a:'open',slow:1};
        },
        bot(dt){
          const b = this.b; if (this.end) return; b.down = Math.max(0,b.down-dt); if (b.wait > 0){ b.wait -= dt; return }
          if (!b.go){ b.go = this.think(); if (b.go.slow) b.wait = .5; const [tx,ty] = this.mid(b.go.i); b.sx = b.x; b.sy = b.y; b.tx = tx+(h.rnd()-.5)*this.S*.2; b.ty = ty+(h.rnd()-.5)*this.S*.2; b.k = 0; b.dur = .13+Math.hypot(tx-b.x,ty-b.y)/900; return }
          b.k += dt/b.dur; const k = ease.io(clamp(b.k,0,1)); b.x = lerp(b.sx,b.tx,k); b.y = lerp(b.sy,b.ty,k)-Math.sin(k*Math.PI)*8;
          if (b.k >= 1){ const g = b.go; b.go = null; b.down = .12; b.wait = .1+h.rnd()*.16+(g.a==='chord'?.12:0); this.cx = g.i%this.N; this.cy = g.i/this.N|0; if (g.a==='flag'){ if (!this.cells[g.i].f) this.flag(g.i) } else if (g.a==='chord') this.chord(g.i); else this.open(g.i) }
        },
        anim(dt){
          this.T += dt; this.shakeT = Math.max(0,this.shakeT-dt); if (this.hint && (this.hint.t -= dt) <= 0) this.hint = null; this.tog += ((this.flagMode?1:0)-this.tog)*Math.min(1,dt*16);
          for (const w of this.waves) w.t += dt; this.waves = this.waves.filter(w => w.t*w.v < w.r+60);
          for (const f of this.fishes){ f.x += f.v*dt; if (f.x > 430) f.x = -30; if (f.x < -30) f.x = 430 }
          this.bx += dt*15*this.bdir; if (this.bx > 470) this.bdir = -1; if (this.bx < -50) this.bdir = 1;
        },
        update(dt){
          this.anim(dt); const e = this.end; if (!e){ if (this.placed) this.secs += dt; return }
          e.t += dt; while (e.done < e.q.length && e.q[e.done][1] <= e.t){ const i = e.q[e.done++][0], q = this.cells[i], [x,y] = this.mid(i);
            if (e.win){ q.f = 1; q.ft = this.T; h.sfx('coin',{pitch:.8+e.done*.03}); fx.burst(x,y,{n:6,colors:['#ffd23e','#fff','#6fe0e3'],shape:'star',speed:130,size:6,life:.6}) }
            else { q.o = 1; q.boom = Math.max(1,q.boom); q.at = this.T; h.sfx('explode',{pitch:e.done===1?.8:.9+h.rnd()*.5}); fx.shake(e.done===1?13:5); if (e.done===1){ fx.flash('#fff3d0',.6); fx.stop(90) }
              fx.ring(x,y,{color:'#ffffff',r:this.S*(e.done===1?2.6:1.4),width:9}); fx.burst(x,y,{n:e.done===1?34:9,colors:['#ffffff','#9be8ee','#ff8a1f','#ffd23e','#2f3947'],shape:'dot',speed:e.done===1?330:190,size:e.done===1?12:8,life:.6}) } }
          if (e.t >= e.dur && !e.sent){ e.sent = 1; h.tempo(1); if (e.win) h.win(e.info); else { h.sfx('lose'); const tot = this.N*this.N-this.M; h.over({title:'¡Agua va!',text:'Había una mina debajo. Prueba otra vez el mismo mar.',stats:[['Despejado',Math.round(this.opened/tot*100)+' %'],['Tiempo',fmt(this.secs)],['Minas marcadas',`${this.cells.filter(q => q.f && q.m).length} / ${this.M}`]]}) } }
        },
        after(dt){ this.anim(dt) },
        hud(){ return [{k:'Minas',v:Math.max(0,this.M-this.flags)},{k:'Tiempo',v:fmt(this.secs)}] },
        draw(c){
          const W = this.W, H = this.H, N = this.N, S = this.S, OX = this.OX, OY = this.OY, T = this.T, L = this.level, li = Math.min(L,5), sea = seaOf(L), B = N*S;
          // mar abierto
          sprite(c,`mines-sea${H}-${li}`,W+20,H+20,q => { q.translate(10,10); q.fillStyle = vgrad(q,0,H,lighten(sea[0],.08),darken(sea[0],.12)); q.fillRect(-10,-10,W+20,H+20);
            for (let i=0;i<70;i++){ const x = hash(i+L)*W, y = hash(i*3+L)*H, w = 9+hash(i+7)*13; q.lineWidth = 2; q.lineCap = 'round'; q.strokeStyle = alpha(i%3?sea[1]:sea[2],i%3?.55:.3); q.beginPath(); q.moveTo(x,y); q.quadraticCurveTo(x+w*.25,y-3,x+w*.5,y); q.quadraticCurveTo(x+w*.75,y+3,x+w,y); q.stroke() }
            if (H <= 540){ q.save(); q.translate(46,OY+B+33); q.scale(.64,.64); island(q,true); q.restore(); q.save(); q.translate(382,OY+B+30); q.scale(.72,.72); island(q,false); q.restore() }
            if (H > 540){ const ex = (H-480)/2, put = (x,y,z,f) => { q.save(); q.translate(x,y); q.scale(z,z); f(q); q.restore() }, by = OY+B+44;
              if (ex < 130){ put(92,OY-58,1.1,g => island(g,false)); put(330,by+ex*.5,Math.min(1.1,.6+ex/160),g => island(g,true)) }
              else { put(300,60,1,g => reef(g,sea)); put(96,ex*.62,1.45,g => island(g,false)); put(80,by+ex*.72,1,g => reef(g,sea)); put(322,by+ex*.62,1.45,g => island(g,true)) } }
            box(q,OX-5,OY-3,B+10,B+11,12,alpha('#02222e',.35)); box(q,OX-5,OY-5,B+10,B+10,12,lighten(sea[0],.72)); box(q,OX-2.5,OY-2.5,B+5,B+5,9,sea[3]) },-10,-10);
          // barquito con estela
          { const y = OY-19+Math.sin(T*1.6)*1.5, x = this.bx, d = this.bdir; c.save(); c.translate(x,y); c.scale(d,1); for (let i=0;i<5;i++){ const k = ((T*.9+i/5)%1); c.globalAlpha = (1-k)*.65; ell(c,-22-k*46,0,5+k*7,3+k*6,'#ffffff') } c.globalAlpha = 1; c.rotate(Math.sin(T*1.6)*.04); c.scale(.92,.92); boat(c,T); c.restore() }
          { const ex = (H-480)/2; if (ex >= 130){ const by = OY+B+44; c.save(); c.translate(300+Math.sin(T*.16)*46,ex*.66+Math.sin(T*.9)*3); c.scale(.95,.95); whale(c,T); c.restore();
              c.save(); c.translate(128+Math.sin(T*.12+1)*60,by+ex*.34+Math.sin(T*1.2)*2); c.scale(1.15,1.15); c.rotate(Math.sin(T*1.2)*.05); sail(c); c.restore();
              c.save(); c.translate(((T*22+180)%560)-70,34+Math.sin(T*.7)*14); gull(c,T); c.restore(); c.save(); c.translate(((T*17+420)%580)-80,by+ex*.86+Math.sin(T*.6)*9); gull(c,T+1); c.restore() } }
          // fondo de arena, fauna
          c.save(); rr(c,OX,OY,B,B,7); c.clip(); sprite(c,'mines-sand'+N,B,B,q => sand(q,N,S,N),OX,OY);
          for (let i=0;i<N*N;i++){ const q = this.cells[i]; if (!q.o || q.n || q.m || q.at > T) continue; const v = hash(i*17+N*3+L); if (v < .2){ const k = Math.floor(v*20), [x,y] = this.mid(i); sprite(c,`mines-dec${k}-${N}`,S*1.2,S*1.2,g => { g.translate(S*.6,S*.6); decor(g,k,S) },x-S*.6,y-S*.6) } }
          for (const f of this.fishes){ c.save(); c.globalAlpha = .8; c.translate(f.x,OY+20+f.y*(B-40)+Math.sin(T*1.1+f.y*9)*9); c.scale(f.v>0?1:-1,1); fish(c,T+f.y*5,f.col,f.s*clamp(S/36,.72,1)); c.restore() }
          // reflejos del agua sobre la arena
          c.lineWidth = 2.2; c.strokeStyle = alpha('#ffffff',.3); c.beginPath(); for (let k=0;k<7;k++){ const y = OY+((k*61+T*9)%(B+40))-20; c.moveTo(OX,y); for (let x=0;x<=B;x+=33) c.quadraticCurveTo(OX+x+16,y+Math.sin(T+k+x*.03)*11,OX+x+33,y+Math.sin(T*.7+k*2+x*.05)*5) } c.stroke();
          // casillas
          const shut = i => { const q = this.cells[i]; return !q.o || q.at > T };
          const ns = clamp(S*.62,13,24);
          for (let i=0;i<N*N;i++){ const q = this.cells[i], gx = i%N, gy = i/N|0, x = OX+gx*S, y = OY+gy*S; if (shut(i)) continue;
            // orilla: sombra y espuma junto al agua cerrada
            const u = gy>0 && shut(i-N), l = gx>0 && shut(i-1), r = gx<N-1 && shut(i+1), d = gy<N-1 && shut(i+N), w = 1.6+Math.sin(T*2+i)*.5;
            if (u){ c.fillStyle = alpha('#8a6a2c',.26); c.fillRect(x,y,S,S*.11) } if (l){ c.fillStyle = alpha('#8a6a2c',.16); c.fillRect(x,y,S*.07,S) }
            c.fillStyle = '#ffffff'; if (u) c.fillRect(x,y-1,S,w); if (l) c.fillRect(x-1,y,w,S); if (r) c.fillRect(x+S-w+1,y,w,S); if (d) c.fillRect(x,y+S-w+1,S,w);
            if (q.m && (q.boom || q.o)){ if (q.boom){ ell(c,x+S/2,y+S/2,S*.52,S*.5,'#c79a55'); ell(c,x+S/2,y+S/2+1,S*.42,S*.4,'#5a3b28') } const k = clamp((T-q.at)/.18,0,1); sprite(c,`mines-m${N}-${i===(this.end&&this.end.q[0]&&this.end.q[0][0])?1:0}`,S*1.1,S*1.1,g => { g.translate(S*.55,S*.55); mineArt(g,S*.33,i===(this.end&&this.end.q[0]&&this.end.q[0][0])) },x+S/2-S*.55,y+S/2-S*.55); if (k < 1){ c.globalAlpha = 1-k; dot(c,x+S/2,y+S/2,S*(.4+k*.5),'#fff3d0'); c.globalAlpha = 1 } continue }
            if (q.n){ const a = clamp((T-q.at)/.2,0,1), z = a < 1 ? Math.max(.01,ease.back(a)) : 1, w2 = S*z, hi = this.hint && this.nb(this.hint.i).includes(i);
              const f = q.n; sprite(c,`mines-n${f}-${N}`,S,S,g => { text(g,String(f),S/2,S/2+S*.035,{size:ns,color:NUM[f],stroke:'#fff8e6',sw:Math.max(2.4,S*.09)}) },x+(S-w2)/2,y+(S-w2)/2) }
          }
          for (let i=0;i<N*N;i++){ const q = this.cells[i]; const op = q.o ? (T-q.at)/.2 : -1; if (op >= 1) continue; const x = OX+(i%N)*S, y = OY+(i/N|0)*S;
            const pr = i === this.press || (this.hint && this.nb(this.hint.i).includes(i) && !q.f), ho = !pr && i === this.hover && !this.end && !h.demo; const v = (i*7+(i/N|0)*3)%3;
            if (op <= 0){ c.fillStyle = sea[3]; c.fillRect(x-.3,y-.3,S+.6,S+.6) }
            c.save(); if (op > 0){ const k = clamp(op,0,1); c.globalAlpha = 1-k; c.translate(x+S/2,y+S/2); c.scale(1-k*.55,1-k*.55); c.translate(-S/2,-S/2) } else c.translate(x+(i===this.shakeI?Math.sin(this.shakeT*60)*this.shakeT*9:0),y+Math.sin(T*1.5+(i%N)*.7+(i/N|0)*.5)*.5+(pr?1.5:0));
            sprite(c,`mines-t${N}-${li}-${v}`,S,S,g => tileArt(g,S,sea,v)); if (pr){ rr(c,1,1.5,S-2,S-3,S*.2); c.fillStyle = alpha('#03303c',.3); c.fill() } else if (ho){ rr(c,1,1.5,S-2,S-3,S*.2); c.fillStyle = alpha('#ffffff',.22); c.fill() } c.restore() }
          for (const w of this.waves){ const r = w.t*w.v, k = clamp(1-r/(w.r+50),0,1); c.globalAlpha = k*.75; c.lineWidth = S*.3; c.strokeStyle = '#ffffff'; c.beginPath(); c.arc(w.x,w.y,r,0,TAU); c.stroke(); c.globalAlpha = k*.35; c.lineWidth = S*.55; c.beginPath(); c.arc(w.x,w.y,Math.max(0,r-S*.55),0,TAU); c.stroke(); c.globalAlpha = 1 }
          c.restore();
          for (let i=0;i<N*N;i++){ const q = this.cells[i]; const a = T-q.ft; if (!q.f && !(q.ft && a < .22 && !q.o)) continue; const [x,y] = this.mid(i);
            c.save(); c.translate(x,y+(q.f&&a<.35?-Math.sin(clamp(a/.35,0,1)*Math.PI)*S*.35:0)+Math.sin(T*1.5+i)*.7); const z = q.f ? (a < .3 ? Math.max(.05,ease.back(a/.3)) : 1) : Math.max(.01,1-a/.22); c.scale(z*(q.f&&a<.35?1-.15*Math.sin(a*30)*(1-a/.35):1),z); buoy(c,S*.94,T+i*.4,q.bad&&this.end); c.restore() }
          if (this.kb && !this.end){ const x = OX+this.cx*S, y = OY+this.cy*S, k = 1+Math.sin(T*6)*.8; c.lineWidth = 6; c.strokeStyle = '#4a1c08'; rr(c,x-k,y-k,S+k*2,S+k*2,S*.22); c.stroke(); c.lineWidth = 3.2; c.strokeStyle = '#ffd23e'; c.stroke() }
          this.drawToggle(c,OY+B+9);
          if (this.net){ c.save(); c.translate(334,OY+B+25); c.rotate(Math.sin(T*1.5)*.1); dot(c,1,2,13,alpha('#022',.3)); c.lineWidth = 7.5; for (let i=0;i<8;i++){ c.strokeStyle = i%2?'#fffaf0':'#ee3f2c'; c.beginPath(); c.arc(0,0,9.5,i*TAU/8,(i+1)*TAU/8+.02); c.stroke() } c.restore() }
          fx.draw(c);
          if (h.demo && !this.end){ c.save(); c.translate(this.b.x,this.b.y+(this.b.down>0?2:0)); c.scale(1.1,1.1); hand(c,this.b.down>0); c.restore() }
        },
        drawToggle(c,y){
          const x = 110, w = 200, k = this.tog; box(c,x,y+3,w,29,14.5,alpha('#02222e',.45)); box(c,x,y,w,29,14.5,'#fff3da'); box(c,x+3+k*(w/2-1),y+3,w/2-4,23,11.5,mix('#12a5b8','#ee3f2c',clamp(k,0,1))); box(c,x+8+k*(w/2-1),y+4.6,w/2-14,4,2,alpha('#ffffff',.28));
          const on = mix('#ffffff','#7a5a3a',clamp(k,0,1)), of = mix('#7a5a3a','#ffffff',clamp(k,0,1)); text(c,'Abrir',x+59,y+15,{size:12,color:on}); text(c,'Boya',x+w-41,y+15,{size:12,color:of});
          c.save(); c.translate(x+25,y+15); c.lineWidth = 2.6; c.lineCap = 'round'; c.strokeStyle = on; c.beginPath(); for (const yy of [-3.6,2.6]){ c.moveTo(-7,yy); c.quadraticCurveTo(-3.5,yy-4,0,yy); c.quadraticCurveTo(3.5,yy+4,7,yy) } c.stroke(); c.restore(); c.save(); c.translate(x+w/2+19,y+16); buoy(c,24,0); c.restore();
        }
      };
    }
  });
})();
