/* 2048: mesa de merienda. Cada valor es un plato esmaltado con su propio dulce. */
(() => {
  const {clamp, lerp, ease, lighten, darken, alpha, text, rr, box, dot, poly, vgrad, sprite, TAU} = Arcade;
  const WORLD = '#efd6ae', INK = '#4a2417', GOAL = n => 128*2**(n-1), MOVE = .115;
  const SP = {left:0,up:1,right:2,down:3};
  // valor: [nombre, esmalte del plato]
  const DISH = {2:['Galleta','#efe0c2'],4:['Rosquilla','#f6b8b6'],8:['Magdalena','#8fcdc0'],16:['Cruasán','#a9c46c'],32:['Lazo','#f5c451'],64:['Churros','#f0954a'],128:['Tarta','#e8644c'],256:['Flan','#3c9d97'],512:['Ensaimada','#c9507c'],1024:['Roscón','#2f7a55'],2048:['Tarta de fiesta','#e6a51f'],4096:['Copa helada','#a83246'],8192:['Croquembouche','#2d5f8f'],16384:['Bombones','#6b3a2a'],32768:['Corona real','#5a2f55']};
  const dishOf = v => DISH[v] || DISH[32768];

  /* ---------- Dulces (caja de 100x100 centrada en 0,0; ocupan unos 84) ---------- */
  const el = (c,x,y,a,b,f,r=0) => { c.beginPath(); c.ellipse(x,y,a,b,r,0,TAU); c.fillStyle = f; c.fill() };
  const ln = (c,k,w,...p) => { c.strokeStyle = k; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); p.forEach((q,i) => i ? c.lineTo(q[0],q[1]) : c.moveTo(q[0],q[1])); c.stroke() };
  const cherry = (c,x,y,r) => { c.strokeStyle = '#5c7a2e'; c.lineWidth = r*.3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x,y-r*.6); c.quadraticCurveTo(x+r*.2,y-r*2,x+r*1.2,y-r*2.3); c.stroke(); dot(c,x,y,r,'#a81e2c'); dot(c,x-r*.12,y-r*.12,r*.82,'#d9303c'); dot(c,x-r*.35,y-r*.4,r*.24,'#ffb0a8') };
  const FOOD = {
    2(c){ c.beginPath(); for (let i=0;i<40;i++){ const a = i*TAU/40, r = i%2 ? 35 : 38.5; c.lineTo(Math.cos(a)*r,Math.sin(a)*r+3) } c.closePath(); c.fillStyle = '#b57a35'; c.fill(); dot(c,0,0,36,'#dba355'); dot(c,-2,-2,31,'#edbf74'); c.strokeStyle = '#cf9446'; c.lineWidth = 3; c.beginPath(); c.arc(0,0,25,0,TAU); c.stroke(); for (let i=0;i<8;i++){ const a = i*TAU/8+.2; dot(c,Math.cos(a)*16,Math.sin(a)*16,2.8,'#bd8038') } dot(c,0,0,2.8,'#bd8038') },
    4(c){ const ring = (r,w,k,x=0,y=0) => { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.arc(x,y,r,0,TAU); c.stroke() }; ring(25,27,'#a9652c',0,3); ring(25,26,'#d99148'); c.beginPath(); for (let i=0;i<=48;i++){ const a = i*TAU/48, r = 35+Math.sin(a*7)*2.4; c.lineTo(Math.cos(a)*r,Math.sin(a)*r-1) } c.closePath(); c.moveTo(13,-1); c.arc(0,-1,14.5,0,TAU,true); c.fillStyle = '#e0457b'; c.fill('evenodd'); c.strokeStyle = '#ff92b1'; c.lineWidth = 4.5; c.lineCap = 'round'; c.beginPath(); c.arc(0,-1,30,Math.PI*1.08,Math.PI*1.45); c.stroke(); ['#fff3d0','#ffd34d','#8fe0d2','#fff3d0','#ffd34d','#8fe0d2','#fff3d0','#ffd34d','#8fe0d2'].forEach((k,i) => { const a = i*TAU/9+.4; c.save(); c.translate(Math.cos(a)*24,Math.sin(a)*24-1); c.rotate(a*2.3); box(c,-4.5,-1.7,9,3.4,1.7,k); c.restore() }) },
    8(c){ poly(c,[[-27,4],[27,4],[20,39],[-20,39]],'#c9503f'); poly(c,[[8,4],[27,4],[20,39],[6,39]],'#a83a30'); for (const x of [-17,-6,5,16]) ln(c,'#e8806a',2.6,[x,8],[x*.78,37]); el(c,0,3,34,11,'#9a5a28'); c.beginPath(); c.moveTo(-34,2); c.bezierCurveTo(-42,-16,-28,-24,-22,-26); c.bezierCurveTo(-14,-42,14,-42,22,-26); c.bezierCurveTo(28,-24,42,-16,34,2); c.quadraticCurveTo(0,13,-34,2); c.closePath(); c.fillStyle = '#e2a04e'; c.fill(); el(c,-9,-22,13,8,'#f6c981',-.3); for (const [x,y] of [[8,-24],[18,-12],[-20,-8],[0,-10],[-4,-30],[9,0]]) dot(c,x,y,3.4,'#6d3a20') },
    16(c){ const seg = [[-33,14,13,.9],[-22,-3,16,.55],[0,-10,20,0],[22,-3,16,-.55],[33,14,13,-.9]]; for (const i of [0,4,1,3,2]){ const [x,y,r,a] = seg[i]; c.save(); c.translate(x,y); c.rotate(a); el(c,0,3,r*.78,r*1.18,'#8a4a1a'); el(c,0,0,r*.76,r*1.14,'#d98a34'); el(c,-r*.18,-r*.2,r*.36,r*.72,'#f4b963'); c.restore() } ln(c,'#a85f22',3,[-11,-24],[-9,6]); ln(c,'#a85f22',3,[11,-24],[9,6]) },
    32(c){ const p = () => { c.beginPath(); c.moveTo(-18,30); c.bezierCurveTo(4,8,34,4,33,-14); c.bezierCurveTo(32,-34,6,-30,0,-14); c.bezierCurveTo(-6,-30,-32,-34,-33,-14); c.bezierCurveTo(-34,4,-4,8,18,30); c.stroke() }; c.lineCap = 'round'; c.lineJoin = 'round'; c.save(); c.translate(0,4); c.strokeStyle = '#6f3513'; c.lineWidth = 15; p(); c.restore(); c.strokeStyle = '#a8561f'; c.lineWidth = 15; p(); c.save(); c.translate(-1.5,-2.5); c.strokeStyle = '#d17f35'; c.lineWidth = 5.5; p(); c.restore(); for (const [x,y] of [[-31,-8],[-20,-25],[20,-25],[31,-10],[-10,13],[14,10],[0,2],[24,3],[-24,3]]) box(c,x-2.4,y-2.4,4.8,4.8,1,'#fff6e0') },
    64(c){ const stick = (x,y,a,L) => { c.save(); c.translate(x,y); c.rotate(a); box(c,-7,-L/2+3,14,L,7,'#8a4717'); box(c,-7,-L/2,14,L,7,'#d58a35'); ln(c,'#a8621f',2.4,[1.5,-L/2+6],[1.5,L/2-6]); ln(c,'#f3bd6b',3,[-3,-L/2+6],[-3,L/2-6]); c.restore() }; stick(-23,-6,-.38,66); stick(-8,-9,-.12,70); stick(7,-8,.12,68); c.beginPath(); c.moveTo(-6,8); c.lineTo(34,8); c.quadraticCurveTo(34,38,14,38); c.quadraticCurveTo(-6,38,-6,8); c.closePath(); c.fillStyle = '#fff6e4'; c.fill(); c.strokeStyle = '#fff6e4'; c.lineWidth = 5; c.beginPath(); c.arc(35,19,7,-1.4,1.5); c.stroke(); c.save(); c.beginPath(); c.rect(18,8,18,32); c.clip(); c.beginPath(); c.moveTo(-6,8); c.lineTo(34,8); c.quadraticCurveTo(34,38,14,38); c.quadraticCurveTo(-6,38,-6,8); c.fillStyle = '#e6d3b4'; c.fill(); c.restore(); el(c,14,8,20,6.5,'#fffdf6'); el(c,14,8.6,16.5,4.6,'#5a2a18'); el(c,9,7.8,5,1.4,'#8a4a30') },
    128(c){ poly(c,[[-36,-6],[34,-17],[34,23],[-36,32]],'#f3cf92'); poly(c,[[-36,-6],[34,-17],[34,-8],[-36,3]],'#fff1de'); poly(c,[[-36,14],[34,4],[34,11],[-36,21]],'#d9465a'); poly(c,[[-36,-6],[10,-33],[34,-17]],'#fff8ea'); c.fillStyle = '#fff1de'; for (const [x,y,r] of [[-27,4,6],[-12,2,7],[4,0,6],[18,-3,7],[30,-5,4.5]]) { c.beginPath(); c.arc(x,y,r,0,Math.PI); c.fill() } poly(c,[[-36,32],[34,23],[34,27],[-36,37]],'#c98f4a'); c.beginPath(); c.moveTo(4,-16); c.bezierCurveTo(-9,-26,-8,-37,4,-36); c.bezierCurveTo(17,-37,17,-26,4,-16); c.fillStyle = '#c92a3c'; c.fill(); poly(c,[[-5,-37],[4,-31],[13,-37],[7,-41],[1,-41]],'#5b9440'); for (const [x,y] of [[0,-28],[7,-29],[4,-22]]) dot(c,x,y,1.5,'#ffd9a0') },
    256(c){ el(c,0,27,41,11,'#1f6d69'); el(c,0,24,41,11,'#fff6e4'); el(c,0,23,33,8,'#8f3f12'); c.beginPath(); c.moveTo(-31,22); c.bezierCurveTo(-26,4,-24,-8,-21,-21); c.lineTo(21,-21); c.bezierCurveTo(24,-8,26,4,31,22); c.quadraticCurveTo(0,33,-31,22); c.closePath(); c.fillStyle = '#f5c04c'; c.fill(); c.save(); c.clip(); c.fillStyle = '#dd9a2c'; c.beginPath(); c.ellipse(34,4,18,40,0,0,TAU); c.fill(); c.fillStyle = '#a34a14'; c.fillRect(-30,-30,60,12); for (const [x,w,y] of [[-15,10,1],[-1,9,-8],[13,10,5]]) box(c,x-w/2,-24,w,y+24,5,'#a34a14'); c.restore(); el(c,0,-21,21,7,'#c4651f'); el(c,-6,-22.5,9,2.6,'#f0a55a'); ln(c,'#ffe7a8',4,[-20,4],[-22,14]) },
    512(c){ c.lineCap = 'round'; const sp = (k,w,dx,dy) => { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); for (let i=0;i<=70;i++){ const a = i/70*TAU*2.35+.6, r = 3+i/70*30; c.lineTo(Math.cos(a)*r+dx,Math.sin(a)*r*.94+dy) } c.stroke() }; dot(c,0,3,39,'#8f4a1c'); dot(c,0,0,38,'#b5682a'); sp('#e3a04c',11,0,0); sp('#f7cd86',4,-1.5,-2); for (let i=0;i<26;i++){ const a = i*2.4, r = 5+((i*37)%29); dot(c,Math.cos(a)*r,Math.sin(a)*r,1.5+(i%3)*.5,'#fffaf0') } },
    1024(c){ const ring = (r,w,k,y=0) => { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.arc(0,y,r,0,TAU); c.stroke() }; ring(26,25,'#8a4a1a',3); ring(26,24,'#d88f3c'); ring(29,7,'#f2bd68',-1); for (let i=0;i<8;i++){ const a = i*TAU/8+.2, k = ['#d9303c','#5fae4a','#ffb52e','#fff3dc'][i%4]; c.save(); c.translate(Math.cos(a)*26,Math.sin(a)*26); c.rotate(a+Math.PI/2); if (i%4===3){ for (const [x,y] of [[-5,-2],[0,3],[4,-3],[6,4],[-3,6]]) dot(c,x,y,2.5,k) } else { el(c,0,1.5,8,5.2,darken(k,.3)); el(c,0,0,8,5,k); el(c,-2,-1.5,3,1.3,lighten(k,.5)) } c.restore() } },
    2048(c){ const tier = (y,w,hh,k,f) => { box(c,-w/2,y,w,hh,4,k); box(c,w*.2,y,w*.3,hh,4,darken(k,.12)); c.fillStyle = f; box(c,-w/2,y,w,5,2.5,f); for (let i=0;i<w/9-1;i++){ c.beginPath(); c.arc(-w/2+6+i*9,y+4,4.6,0,Math.PI); c.fillStyle = f; c.fill() } }; el(c,0,38,42,5,'#a86d10'); el(c,0,36,42,5,'#fff6e4'); tier(14,72,21,'#f59bb4','#fff8ea'); tier(-5,50,20,'#fff0d6','#d9465a'); tier(-22,30,18,'#8fd0c4','#fff8ea'); cherry(c,0,-28,6.5); for (const [x,k] of [[-24,'#d9303c'],[-8,'#e6a51f'],[8,'#d9303c'],[24,'#e6a51f']]) dot(c,x,28,3,k) },
    4096(c){ ln(c,'#c98f4a',6,[16,-12],[31,-38]); dot(c,-13,-12,14,'#f4a3b8'); dot(c,14,-11,14,'#8a5232'); dot(c,1,-23,15,'#fff0d2'); dot(c,-17,-17,4,'#ffd3dd'); dot(c,-3,-28,4,'#fff'); cherry(c,1,-39,5); c.beginPath(); c.moveTo(-31,-9); c.lineTo(31,-9); c.quadraticCurveTo(27,20,5,21); c.lineTo(5,31); c.lineTo(-5,31); c.lineTo(-5,21); c.quadraticCurveTo(-27,20,-31,-9); c.closePath(); c.fillStyle = '#cfe9e8'; c.fill(); poly(c,[[12,-9],[31,-9],[26,8],[17,17]],'#a5cfd0'); box(c,-33,-12,66,6,3,'#f1fbfa'); el(c,0,34,20,5,'#cfe9e8'); ln(c,'#fff',4,[-22,-1],[-18,9]) },
    8192(c){ el(c,0,36,38,6,'#fff6e4'); [[4,28],[3,14],[3,1],[2,-12],[1,-25]].forEach(([n,y],j) => { for (let i=0;i<n;i++){ const x = (i-(n-1)/2)*(j===1 ? 18 : 17), k = j===2 ? 15 : 17; dot(c,x*(k/17),y+2,10.5,'#8f4f1c'); dot(c,x*(k/17),y,10,'#dd9a48'); dot(c,x*(k/17)-3,y-3,3.6,'#f7cf8c') } }); c.strokeStyle = '#ffe2a0'; c.lineWidth = 2; c.beginPath(); c.moveTo(-30,22); c.quadraticCurveTo(10,18,24,6); c.moveTo(-20,2); c.quadraticCurveTo(6,2,14,-12); c.stroke(); c.save(); c.translate(0,-36); c.fillStyle = '#ffd34d'; c.beginPath(); for (let i=0;i<10;i++){ const r = i%2 ? 3.5 : 8, a = i*Math.PI/5-Math.PI/2; c.lineTo(Math.cos(a)*r,Math.sin(a)*r) } c.fill(); c.restore() },
    16384(c){ box(c,-38,-24,76,58,8,'#a82035'); box(c,-38,-24,76,53,8,'#d9405a'); box(c,-32,-18,64,41,5,'#3a1710'); for (let j=0;j<2;j++) for (let i=0;i<3;i++){ const x = -20+i*20, y = -8+j*20, k = ['#8a4a2c','#f3dcb4','#5c2a18','#f3dcb4','#5c2a18','#8a4a2c'][j*3+i]; dot(c,x,y+1.5,8.5,darken(k,.35)); dot(c,x,y,8,k); ln(c,(i+j)%2 ? '#fff3dc' : '#c9782e',2,[x-4,y+1],[x,y-3],[x+4,y+1]) } },
    32768(c){ poly(c,[[-34,24],[-39,-16],[-18,0],[0,-32],[18,0],[39,-16],[34,24]],'#f2b52c'); poly(c,[[12,24],[18,0],[39,-16],[34,24]],'#cf8c17'); box(c,-35,20,70,13,4,'#ffd766'); for (const [x,y] of [[-39,-18],[0,-34],[39,-18]]) dot(c,x,y,6,'#d9303c'); for (const [x,k] of [[-20,'#2f9d94'],[0,'#d9303c'],[20,'#2f9d94']]) dot(c,x,26.5,4.2,k) }
  };

  /* ---------- Plato con dulce y número ---------- */
  function paintDish(c,v,s){
    const col = dishOf(v)[1], light = v<=4, u = s/100; c.save(); c.scale(u,u);
    box(c,2,5,96,94,21,'rgba(74,30,12,.30)'); box(c,2,2,96,94,21,darken(col,.3)); box(c,2,2,96,89,21,vgrad(c,0,92,lighten(col,.2),col));
    box(c,8,7.5,84,78,16,alpha(darken(col,.28),.34)); box(c,8,9.5,84,76.5,16,lighten(col,light ? .28 : .1));
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(7,30); c.lineTo(7,22); c.quadraticCurveTo(7.5,7.5,22,7); c.lineTo(36,7); c.stroke();
    c.save(); c.translate(50,37); el(c,0,25,29,5,alpha(darken(col,.45),.35)); c.scale(.66,.66); (FOOD[v]||FOOD[32768])(c); c.restore();
    // cartela del número: siempre crema con tinta oscura
    const t = String(v), z = [0,27,26,24,21.5,18.5][t.length]||17, w = Math.max(38,t.length*z*.8+17); box(c,50-w/2,65.5,w,30,12,darken(col,.38)); box(c,50-w/2,64,w,29,12,'#fffaf0'); text(c,t,50,79.4,{size:z,color:INK}); c.restore();
  }
  const dish = (c,v,x,y,s) => sprite(c,`d8-${v}-${s}`,s,s,q => paintDish(q,v,s),x,y);

  /* ---------- Mesa ---------- */
  function table(c,W,H){
    c.fillStyle = WORLD; c.fillRect(0,0,W,H); const n = Math.ceil(H/62);
    for (let i=0;i<n;i++){ const y = i*62; c.fillStyle = i%2 ? '#efd3a6' : '#f3dcb6'; c.fillRect(0,y,W,62); c.fillStyle = 'rgba(150,90,40,.22)'; c.fillRect(0,y+60,W,2.5); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(0,y+1,W,1.6);
      c.strokeStyle = 'rgba(176,112,54,.17)'; c.lineWidth = 1.8; for (let k=0;k<3;k++){ const yy = y+14+k*16, p = (i*97+k*61)%W; c.beginPath(); c.moveTo(p-90,yy); c.bezierCurveTo(p-30,yy-5,p+40,yy+6,p+130,yy); c.stroke() } const jx = (i*173+80)%W; c.fillStyle = 'rgba(150,90,40,.22)'; c.fillRect(jx,y,2.2,60) }
  }
  function gingham(c,x,y,w,h,a){ // servilleta de cuadros
    c.save(); c.translate(x,y); c.rotate(a); box(c,-w/2+3,-h/2+6,w,h,6,'rgba(110,55,20,.22)'); rr(c,-w/2,-h/2,w,h,6); c.fillStyle = '#fff6e6'; c.fill(); c.clip(); c.fillStyle = '#f7bfa9'; for (let i=-w/2+8;i<w/2;i+=26) c.fillRect(i,-h/2,13,h); for (let i=-h/2+8;i<h/2;i+=26) c.fillRect(-w/2,i,w,13); c.fillStyle = '#ec8a72'; for (let i=-w/2+8;i<w/2;i+=26) for (let j=-h/2+8;j<h/2;j+=26) c.fillRect(i,j,13,13); c.restore();
  }
  function fade(c,W,H){ for (const [a,b] of [[0,26],[W,W-26]]){ const g = c.createLinearGradient(a,0,b,0); g.addColorStop(0,WORLD); g.addColorStop(1,alpha(WORLD,0)); c.fillStyle = g; c.fillRect(Math.min(a,b),0,26,H) } for (const [a,b] of [[0,22],[H,H-22]]){ c.fillStyle = vgrad(c,a,b,WORLD,alpha(WORLD,0)); c.fillRect(0,Math.min(a,b),W,22) } }
  function spoon(c,x,y,a,k){ c.save(); c.translate(x,y); c.rotate(a); c.scale(k,k); c.globalAlpha = .2; el(c,3,-33,11,16,'#6e3714'); box(c,0,-20,7,72,3,'#6e3714'); c.globalAlpha = 1; box(c,-3,-22,6,74,3,'#b9bfc0'); box(c,-3,-22,3,74,1.5,'#e6eaea'); el(c,0,-34,11,16,'#c6cccc'); el(c,1,-33,8,12.5,'#a3abac'); el(c,-3,-39,3,5,'#f4f7f7'); c.restore() }
  function cup(c,x,y,k){ c.save(); c.translate(x,y); c.scale(k,k); el(c,3,7,43,43,'rgba(110,55,20,.22)'); dot(c,0,0,42,'#d9e6df'); dot(c,-1,-2,40,'#fffaf0'); c.strokeStyle = '#3c9d97'; c.lineWidth = 3.5; c.beginPath(); c.arc(-1,-2,34,0,TAU); c.stroke(); c.save(); c.rotate(.6); box(c,20,-6,22,12,6,'#e8d9c0'); box(c,20,-7,22,11,5.5,'#fffaf0'); c.restore(); el(c,1,2,26,26,'rgba(110,55,20,.2)'); dot(c,0,-2,25,'#fffaf0'); dot(c,0,-2,20.5,'#7a4324'); dot(c,0,-1,19,'#a8693c'); c.strokeStyle = '#f3dfc0'; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); for (let i=0;i<=30;i++){ const a = i/30*TAU*1.6, r = 2+i*.4; c.lineTo(Math.cos(a)*r,Math.sin(a)*r-2) } c.stroke(); c.restore() }
  function tray(c,x,y,S,n,cell,gap,pad){
    box(c,x-2,y+8,S+6,S+4,26,'rgba(110,55,20,.28)'); box(c,x-1,y-1,S+2,S+7,25,'#7a4122'); box(c,x-1,y-1,S+2,S+1,25,'#c07a43'); box(c,x+3,y+3,S-6,S-7,21,'#d89455'); box(c,x+7,y+7,S-14,S-14,17,'#8a4e2b');
    for (let r=0;r<n;r++) for (let k=0;k<n;k++){ const X = x+pad+k*(cell+gap), Y = y+pad+r*(cell+gap); box(c,X,Y,cell,cell,cell*.2,'#6f3b20'); box(c,X,Y+cell*.045,cell,cell*.955,cell*.2,'#a0623a'); c.strokeStyle = 'rgba(255,210,160,.1)'; c.lineWidth = cell*.05; c.beginPath(); c.arc(X+cell/2,Y+cell/2,cell*.26,0,TAU); c.stroke() }
  }

  /* ---------- Lógica pura ---------- */
  function slide(g,n,d){ // devuelve {g, gain, merges, to} ; to[i] = casilla de destino de la ficha i
    const out = Array(n*n).fill(0), to = Array(n*n).fill(-1), merged = []; let gain = 0, moved = false;
    for (let i=0;i<n;i++){ const at = j => d===0 ? i*n+j : d===2 ? i*n+n-1-j : d===1 ? j*n+i : (n-1-j)*n+i; let w = 0, last = 0;
      for (let j=0;j<n;j++){ const s = at(j), v = g[s]; if (!v) continue; if (last===v){ const t = at(w-1); out[t] = v*2; gain += v*2; to[s] = t; merged.push(t); last = 0; moved = true } else { const t = at(w); out[t] = v; to[s] = t; if (t !== s) moved = true; last = v; w++ } } }
    return {g:out, gain, merged, to, moved};
  }
  const canMove = (g,n) => [0,1].some(d => slide(g,n,d).moved || slide(g,n,d+2).moved);

  /* ---------- Robot: expectimax sobre filas de 16 bits, tablas calculadas bajo demanda ---------- */
  let LT = null, HT = null;
  const rev = r => (r&15)<<12 | (r&240)<<4 | (r>>4&240) | r>>12;
  function rowL(r){ if (!LT){ LT = new Int32Array(65536).fill(-1); HT = new Float64Array(65536).fill(NaN) } let v = LT[r]; if (v >= 0) return v; const a = [r&15,r>>4&15,r>>8&15,r>>12].filter(Boolean), o = []; for (let i=0;i<a.length;i++) if (a[i]===a[i+1] && a[i] < 15){ o.push(a[i]+1); i++ } else o.push(a[i]); v = 0; o.forEach((x,i) => v |= x<<4*i); return LT[r] = v }
  function rowH(r){ if (!HT) rowL(0); let v = HT[r]; if (v===v) return v; const a = [r&15,r>>4&15,r>>8&15,r>>12]; let sum = 0, e = 0, m = 0, prev = 0, cnt = 0, ml = 0, mr = 0; for (const x of a){ sum += x**3.5; if (!x) e++; else { if (prev===x) cnt++; else if (cnt){ m += 1+cnt; cnt = 0 } prev = x } } if (cnt) m += 1+cnt; for (let i=1;i<4;i++) if (a[i-1] > a[i]) ml += a[i-1]**4-a[i]**4; else mr += a[i]**4-a[i-1]**4; return HT[r] = 200000+270*e+700*m-47*Math.min(ml,mr)-11*sum }
  const tr = b => { const o = [0,0,0,0]; for (let i=0;i<4;i++) for (let j=0;j<4;j++) o[j] |= (b[i]>>4*j&15)<<4*i; return o };
  const mvL = (b,right) => b.map(r => right ? rev(rowL(rev(r))) : rowL(r)), same = (a,b) => a[0]===b[0]&&a[1]===b[1]&&a[2]===b[2]&&a[3]===b[3];
  const mv = (b,d) => d===0 ? mvL(b) : d===2 ? mvL(b,true) : tr(mvL(tr(b),d===3));
  const heur = b => { const t = tr(b); let s = 0; for (let i=0;i<4;i++) s += rowH(b[i])+rowH(t[i]); return s };
  const empties = b => { const e = []; for (let i=0;i<4;i++) for (let j=0;j<4;j++) if (!(b[i]>>4*j&15)) e.push([i,j]); return e };
  const setc = (b,[i,j],v) => { const o = b.slice(); o[i] |= v<<4*j; return o };
  function best(b,depth){ let m = 0; for (let d=0;d<4;d++){ const q = mv(b,d); if (same(q,b)) continue; m = Math.max(m,depth ? chance(q,depth-1) : heur(q)) } return m }
  function chance(b,depth){ const e = empties(b); let s = 0, n = 0; const st = Math.max(1,Math.ceil(e.length/5)); for (let i=0;i<e.length;i+=st){ s += best(setc(b,e[i],1),depth); n++ } return n ? s/n : heur(b) }

  /* ---------- Música original: merienda con swing ---------- */
  const e8 = s => s.trim().split(/\s+/).map(n => n==='.' ? '. .' : n==='-' ? '- -' : n+' -').join(' ');
  const CH = {C:['C3','G2','E4+G4+B4'],Am:['A2','E2','E4+G4+C5'],Dm:['D3','A2','F4+A4+C5'],G:['G2','D3','F4+B4+D5'],F:['F2','C3','E4+A4+C5'],E:['E2','B2','D4+G#4+B4'],Fm:['F2','C3','D#4+G#4+C5'],Em:['E2','B2','D4+G4+B4'],A7:['A2','E2','C#4+G4+A4']};
  const PROG = 'C Am Dm G Em A7 Dm G F G Em Am Dm Fm C G'.split(' ');
  const song = {bpm:104, swing:.34, tracks:[
    {w:'triangle', v:.13, len:.85, seq:e8(`G4 . E5 D5 . B4 G4 .  A4 . C5 E5 - D5 C5 .  F5 - D5 A4 . C5 D5 .  B4 - - G4 . A4 B4 .
      G5 . E5 B4 . D5 E5 .  C#5 - E5 G5 - . A5 G5  F5 . D5 F5 . E5 D5 A4  B4 - D5 G4 - - . .
      A4 C5 . F5 - E5 C5 .  D5 . B4 G4 - . B4 D5  E5 - G5 E5 . B4 G4 .  C5 - - A4 . . E4 .
      D5 F5 . A5 - G5 F5 .  G#5 - F5 C5 - . D5 D#5  E5 . G5 . C6 - G5 .  E5 D5 B4 . G4 - . .`)},
    {w:'triangle', v:.2, len:.7, seq:PROG.map(k => { const [a,b] = CH[k]; return e8(`${a} - . . ${b} - . ${a}`) })},
    {w:'square', v:.03, lp:1300, len:.45, seq:PROG.map(k => { const q = CH[k][2]; return `. . . . ${q} . . . . . ${q} . . . ${q} .` })},
    {w:'sine', v:.045, len:2, seq:PROG.map((k,i) => { const p = CH[k][2].split('+').map(n => n.replace(/\d/,d => +d+1)); return i%2 ? `. . . . . . . . ${p[2]} . ${p[1]} . ${p[0]} . . .` : `. . . . . . . . . . . . ${p[1]} . ${p[2]} .` })}
  ], drums:{k:'x.........x.....', h:'x...x.x.x...x.x.', s:'....x.......x...'}};

  Arcade.add({
    id:'2048', name:'2048', w:440, h:548, color:'#ff7a45', world:WORLD,
    tagline:'Junta dulces iguales y convierte una galleta en una tarta de fiesta.',
    how:[['Flechas / deslizar','Mover todos los platos'],['Dos iguales','Se juntan en uno mejor'],['Z / botón','Deshacer (3 por partida)']],
    levels:'libre', levelNames:n => `Ficha ${GOAL(n)}`,
    options:[{id:'tam',label:'Tablero',choices:[{id:'4',label:'4×4'},{id:'5',label:'5×5'},{id:'3',label:'3×3'}]}],
    trophies:[{id:'flan',name:'De postre, flan',desc:'Consigue la ficha 256'},{id:'cuatro',name:'Bandeja revuelta',desc:'Junta 4 parejas en una sola jugada'},{id:'limpio',name:'Sin repetir receta',desc:'Consigue la ficha 512 sin deshacer'},{id:'mil',name:'Roscón entero',desc:'Consigue la ficha 1024'},{id:'fiesta',name:'Tarta de fiesta',desc:'Consigue la ficha 2048'}],
    song, demoLevel:1, pad:[{a:'flag',label:'Deshacer',area:'r'}],
    view:a => a > 1.2 ? {w:660, h:460} : a < .74 ? {w:400, h:Math.round(clamp(400/a,520,640))} : {w:440, h:548},
    create(h,A){ return {
      start(level,carry){
        this.n = +(h.opt('tam')||4); Object.assign(this,{tiles:[],ghosts:[],hist:[],undo:3,used:false,moves:0,stuck:0,joy:0,wow:0,clk:0,blink:2,bump:[0,0],party:0,plan:null,botT:.5,over:false,goalPop:1,last:null}); this._l = null;
        const sv = this.n===4 && !this.started && !carry ? h.load('partida',null) : null; this.started = true;
        if (sv && Array.isArray(sv.g) && sv.g.length===16 && canMove(sv.g,4) && (level===1 || level<=sv.level || level===h.max)){
          this.g = sv.g; this.score = sv.score||0; this.level = sv.level||1; this.undo = sv.undo; this.used = !!sv.used; this.moves = sv.moves||0; this.hist = sv.hist||[]; this.build(); this.resumed = true;
        } else { this.resumed = false; this.g = Array(this.n*this.n).fill(0); if (level>1){ this.g[h.ri(0,this.n*this.n-1)] = GOAL(level-1) } this.build(); this.add(); this.add(); this.keep() }
      },
      keep(){ if (this.n===4) h.save('partida',this.over ? null : {g:this.g,score:this.score,level:this.level,undo:this.undo,used:this.used,moves:this.moves,hist:this.hist.slice(-3)}) },
      make(i,v,o={}){ const x = i%this.n, y = i/this.n|0; return Object.assign({i,v,show:v,x,y,x0:x,y0:y,x1:x,y1:y,t:1,born:0,pop:1,wait:0},o) },
      build(){ this.tiles = []; this.ghosts = []; this.g.forEach((v,i) => { if (v) this.tiles.push(this.make(i,v,{wait:.02*(i%this.n+(i/this.n|0))})) }) },
      add(late){ const e = []; this.g.forEach((v,i) => { if (!v) e.push(i) }); if (!e.length) return; const i = h.pick(e), v = h.rnd()<.9 ? 2 : 4; this.g[i] = v; this.tiles.push(this.make(i,v,{wait:late ? MOVE*.75 : 0})) },
      send(t,i){ t.x0 = t.x; t.y0 = t.y; t.x1 = i%this.n; t.y1 = i/this.n|0; t.i = i; t.t = 0 },
      move(d){
        const r = slide(this.g,this.n,d), dx = [-1,0,1,0][d], dy = [0,-1,0,1][d]; if (!r.moved){ this.bump = [dx*5,dy*5]; h.sfx('tick',{pitch:.5}); return false }
        this.hist.push({g:this.g.slice(),score:this.score,to:r.to}); if (this.hist.length > 3) this.hist.shift();
        // la jugada se resuelve al momento; las fichas solo persiguen su sitio: ningún gesto rápido se pierde
        this.settle(); const by = {}; for (const t of this.tiles) by[t.i] = t; const keep = {}, list = [];
        const from = r.to.map((t,i) => [i,t]).filter(q => q[1] >= 0);
        for (const [i,t] of from){ const q = by[i]; this.send(q,t); if (keep[t]){ q.into = keep[t]; this.ghosts.push(q); keep[t].v = keep[t].show*2; keep[t].due = true } else { keep[t] = q; list.push(q) } }
        this.tiles = list; this.g = r.g; this.score += r.gain; this.moves++; this.bump = [dx*2.5,dy*2.5]; this.add(true); h.sfx('move',{pitch:.8});
        if (r.gain){ const m = Math.max(...r.merged.map(i => r.g[i])), k = Math.log2(m); h.tone({f:262*2**([0,2,4,7,9][k%5]/12+Math.floor(k/5)),d:.16,w:'triangle',v:.2,at:MOVE*.8}); if (r.merged.length > 1) h.tone({f:392*2**([0,2,4,7,9][k%5]/12+Math.floor(k/5)),d:.18,w:'triangle',v:.12,at:MOVE*.8+.05}); h.buzz(10); this.joy = Math.max(this.joy,.35+Math.min(1,k*.07)) }
        if (r.merged.length >= 4) h.trophy('cuatro');
        const top = Math.max(...this.g); if (top>=256) h.trophy('flan'); if (top>=512 && !this.used) h.trophy('limpio'); if (top>=1024) h.trophy('mil'); if (top>=2048) h.trophy('fiesta');
        if (top >= GOAL(this.level)){ while (top >= GOAL(this.level)) this.level++; this.party = MOVE; this.goalPop = 0; h.levelUp(this.level) }
        this.stuck = canMove(this.g,this.n) ? 0 : (this.undo > 0 && !h.demo ? 4 : 1); this.keep(); return true;
      },
      settle(){ for (const t of this.tiles){ if (t.due){ t.show = t.v; t.due = false; t.pop = .6 } t.wait = 0 } this.ghosts = [] },
      back(){
        if (!this.undo || !this.hist.length){ h.sfx('error'); return } const s = this.hist.pop(); this.undo--; this.used = true; this.g = s.g; this.score = s.score; this.stuck = 0; this.ghosts = []; this.tiles = [];
        s.g.forEach((v,i) => { if (!v) return; const q = this.make(i,v,{born:1}); if (s.to && s.to[i]>=0){ q.x = q.x0 = s.to[i]%this.n; q.y = q.y0 = s.to[i]/this.n|0; q.t = 0 } this.tiles.push(q) }); h.sfx('flag',{pitch:.8}); h.buzz(15); this.undoPop = 1; this.keep();
      },
      input(a){ if (this.over) return; if (a==='flag' || a==='rot') this.back(); else if (a in SP && !this.stuck) this.move(SP[a]) },
      pointer(e){
        if (e.type==='down'){ this.gs = {x:e.x,y:e.y}; return }
        const s = this.gs; if (!s) return;
        if (e.type==='move' || e.type==='up'){ if (s.done || s.up) return; s.up = e.type==='up'; const dx = e.x-s.x, dy = e.y-s.y, m = Math.max(Math.abs(dx),Math.abs(dy)); if (m > 24){ s.done = true; this.input(Math.abs(dx)>Math.abs(dy) ? (dx>0?'right':'left') : (dy>0?'down':'up')) } }
        else if (e.type==='tap' && !s.done){ s.done = true; const u = this.lay.undo; if (e.x>u[0]-6 && e.x<u[0]+u[2]+6 && e.y>u[1]-6 && e.y<u[1]+u[3]+6) this.input('flag') }
      },
      update(dt){
        this.anim(dt);
        if (this.stuck > 0){ this.stuck -= dt; if (this.stuck <= 0){ this.over = true; this.keep(); const top = Math.max(...this.g); h.sfx('lose'); h.over({title:'Bandeja llena', text:`Tu mejor dulce: ${dishOf(top)[0].toLowerCase()} de ${top}.`, stats:[['Ficha más alta',top],['Jugadas',this.moves],['Objetivo',GOAL(this.level)]]}) } }
      },
      after(dt){ this.anim(dt) },
      anim(dt){
        this.clk += dt; const l = this.lay, D = dt/MOVE;
        for (const L of [this.tiles,this.ghosts]) for (const t of L){ if (t.t < 1){ t.t = Math.min(1,t.t+D); const k = 1-(1-t.t)**2.4; t.x = lerp(t.x0,t.x1,k); t.y = lerp(t.y0,t.y1,k) } if (t.wait > 0) t.wait -= dt; else if (t.born < 1) t.born = Math.min(1,t.born+dt*6.5); if (t.pop < 1) t.pop = Math.min(1,t.pop+dt*5) }
        for (const t of this.tiles) if (t.due && t.t >= .86){ t.due = false; t.show = t.v; t.pop = 0; const [x,y] = this.at(t.x1,t.y1), col = dishOf(t.v)[1], big = t.v >= 128; if (t.v > 4) h.fx.text(x,y-l.cell*.42,'+'+t.v,{size:big ? 19 : 15,color:'#fff6e0',stroke:INK,life:.6}); h.fx.burst(x,y,{n:big ? 14 : 6,shape:'dot',colors:[col,lighten(col,.5),'#e8b066'],speed:big ? 230 : 140,size:big ? 9 : 6,life:.45,gravity:420,area:l.cell*.5}); if (big){ h.fx.ring(x,y,{color:'#fff6e0',r:l.cell*.8,width:6}); h.fx.shake(2) } }
        if (this.ghosts.length) this.ghosts = this.ghosts.filter(t => t.t < .86);
        if (this.party > 0 && (this.party -= dt) <= 0){ this.wow = 2.2; h.sfx('levelup'); h.fx.stop(60); h.fx.shake(5); h.buzz(50); for (const s of [0,1]) h.fx.burst(l.x+s*l.S,l.y+l.S,{n:36,shape:'confetti',colors:['#e8644c','#f5c451','#3c9d97','#fff6e0','#c9507c'],speed:520,angle:-Math.PI/2+(s ? -.4 : .4),spread:.7,life:1.7,size:9}) }
        this.bump = this.bump.map(v => v*Math.exp(-dt*16)); this.joy = Math.max(0,this.joy-dt); this.wow = Math.max(0,this.wow-dt); this.goalPop = Math.min(1,this.goalPop+dt*2.4); this.undoPop = Math.max(0,(this.undoPop||0)-dt*4); this.blink -= dt; if (this.blink < -.13) this.blink = 1.8+(this.moves*7%5)*.5;
      },

      /* --- Dibujo --- */
      get lay(){ const W = this.W, H = this.H, n = this.n; if (this._l && this._l.W===W && this._l.H===H && this._l.n===n) return this._l; const l = {W,H,n};
        l.wide = W > 600; if (l.wide){ l.S = 432; l.x = 212; l.y = 12; l.pot = [104,196,1.18]; l.card = [22,226,164,128]; l.undo = [22,370,164,58] }
        else { l.S = Math.min(W-24,416); l.x = (W-l.S)/2; const top = Math.min(148,H-l.S-14); l.y = Math.round(Math.max(top,(H-l.S)*.52)); const b = l.y-10; l.pot = W < 420 ? [l.x+47,b-1,.78] : [l.x+54,b-1,.86]; const uw = W < 420 ? 94 : 100, cw = W < 420 ? 164 : 178; l.undo = [l.x+l.S-uw-2,b-98,uw,94]; l.card = [l.undo[0]-cw-8,b-98,cw,94] }
        l.pad = n===5 ? 15 : 17; l.gap = n===5 ? 7 : 9; l.cell = Math.floor((l.S-l.pad*2-l.gap*(n-1))/n*10)/10; return this._l = l },
      at(x,y){ const l = this.lay; return [l.x+l.pad+x*(l.cell+l.gap)+l.cell/2, l.y+l.pad+y*(l.cell+l.gap)+l.cell/2] },
      draw(c){
        const l = this.lay, {W,H} = l;
        sprite(c,`m8-${W}-${H}`,W,H,q => { table(q,W,H);
          if (l.wide){ gingham(q,96,120,210,190,-.1); cup(q,42,38,.62); spoon(q,196,330,.12,.8) } else { gingham(q,l.x+60,l.y-40,190,150,-.1); if (H-l.y-l.S > 60){ cup(q,W-58,H-46,.76); spoon(q,70,H-36,1.45,.9) } }
          for (let i=0;i<16;i++){ const x = (i*131+40)%W, y = (i*83+30)%H; el(q,x,y+1,2.6,1.6,'rgba(110,55,20,.25)'); el(q,x,y,2.4,1.8,i%2 ? '#d99a4c' : '#fff3da',i) } fade(q,W,H) },0,0);
        this.pot(c,...l.pot); this.card(c,l); this.bell(c,l);
        c.save(); c.translate(this.bump[0],this.bump[1]); sprite(c,`t8-${W}-${H}-${l.n}`,W,H,q => tray(q,l.x,l.y,l.S,l.n,l.cell,l.gap,l.pad),0,0);
        const S = l.cell, wob = this.stuck > 0 || this.over;
        const put = (t,k,sx=1,sy=1) => { const [x,y] = this.at(t.x,t.y), v = Math.abs(t.x1-t.x0)>Math.abs(t.y1-t.y0), m = t.t<1 ? Math.sin(t.t*Math.PI)*.07 : 0; c.save(); c.translate(x,y); if (wob) c.rotate(Math.sin(this.clk*22+t.i)*.02*(this.stuck > 0 ? 1 : 0)); c.scale(k*sx*(1+(v?m:-m)),k*sy*(1+(v?-m:m))); dish(c,t.show,-S/2,-S/2,S); c.restore() };
        for (const t of this.ghosts) put(t,1);
        for (const t of this.tiles){ if (t.wait > 0 || t.due || t.pop < 1 && t.show > 4) continue; if (t.born < 1){ c.globalAlpha = Math.min(1,t.born*2.5); put(t,Math.max(.05,ease.back(t.born))); c.globalAlpha = 1 } else put(t,1) }
        for (const t of this.tiles) if (t.wait <= 0 && (t.due || t.pop < 1 && t.show > 4)){ const q = t.pop < 1 ? Math.sin(t.pop*Math.PI)*.17*(1-t.pop*.35) : 0; put(t,1+q,1,1) }
        if (this.over){ c.globalAlpha = .28; box(c,l.x+7,l.y+7,l.S-14,l.S-14,17,'#5a2a16'); c.globalAlpha = 1 }
        c.restore();
      },
      card(c,l){ // comanda con el dulce que toca
        const [x,y,w,hh] = l.card, v = GOAL(this.level), k = this.goalPop; box(c,x+2,y+5,w,hh,10,'rgba(110,55,20,.25)'); box(c,x,y,w,hh,10,'#fffaf0'); box(c,x,y,w,8,4,'#e8644c'); box(c,x,y+5,w,4,0,'#e8644c');
        const s = l.wide ? 76 : 64, sy = y+(l.wide ? 32 : 19), sc = k < 1 ? .4+.6*ease.back(k) : 1; c.save(); c.translate(x+10+s/2,sy+s/2); c.scale(sc,sc); dish(c,v,-s/2,-s/2,s); c.restore();
        const tx = x+s+17, m = w-s-24; text(c,'Consigue',tx,sy+s*.2,{size:13,color:'#9a5a35',align:'left',body:true,weight:700}); text(c,String(v),tx,sy+s*.5,{size:v>9999 ? 16 : v>999 ? 20 : 23,color:INK,align:'left',max:m}); text(c,dishOf(v)[0],tx,sy+s*.8,{size:12,color:'#9a5a35',align:'left',body:true,weight:700,max:m});
      },
      bell(c,l){ // deshacer: tantos terrones de azúcar como intentos
        const [x,y,w,hh] = l.undo, on = this.undo > 0 && this.hist.length > 0, hot = this.stuck > 0 && this.undo > 0, z = 1+(hot ? Math.abs(Math.sin(this.clk*6))*.06 : 0)-(this.undoPop||0)*.06; c.save(); c.translate(x+w/2,y+hh/2); c.scale(z,z); c.translate(-w/2,-hh/2);
        box(c,1,5,w,hh,14,'rgba(110,55,20,.25)'); box(c,0,0,w,hh,14,hot ? '#b84a1e' : '#2a746f'); box(c,0,0,w,hh-5,14,hot ? '#ff7a45' : '#3c9d97');
        const cx = l.wide ? 32 : w/2, cy = l.wide ? hh/2-3 : 27; c.globalAlpha = on ? 1 : .55; c.strokeStyle = '#fffaf0'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.arc(cx+1,cy,10,-Math.PI*.8,Math.PI*.62); c.stroke(); poly(c,[[cx-15,cy-9],[cx-1,cy-13],[cx-7,cy+1]],'#fffaf0');
        text(c,'Deshacer',l.wide ? 60 : w/2,l.wide ? hh/2-13 : 54,{size:13.5,color:'#fffaf0',body:true,weight:800,align:l.wide ? 'left' : 'center'});
        for (let i=0;i<3;i++){ const X = (l.wide ? 60 : w/2-27)+i*19, Y = l.wide ? hh/2-1 : 67; box(c,X,Y,15,15,4,i<this.undo ? '#cdbfa8' : 'rgba(0,0,0,.2)'); if (i<this.undo) box(c,X,Y,15,12.5,4,'#fffaf0') } c.globalAlpha = 1; c.restore();
      },
      pot(c,x,y,k){ // tetera: la anfitriona de la mesa
        const T = this.clk, sad = this.stuck > 0 || this.over, joy = this.joy > 0 || this.wow > 0, hop = this.wow > 0 ? Math.abs(Math.sin(T*10))*9 : 0, sq = this.joy > 0 ? Math.sin(T*22)*.025 : Math.sin(T*2.2)*.012, B = '#ff7a45', D = '#d9562a', L = '#ffa678';
        el(c,x,y,44*k-hop*.8,6*k,'rgba(110,55,20,.28)'); c.save(); c.translate(x,y-hop); c.scale(k*(1+sq),k*(1-sq)); if (this.wow > 0) c.rotate(Math.sin(T*10)*.07);
        c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 5; for (let i=0;i<2;i++){ const u = (T*.5+i*.5)%1; c.globalAlpha = Math.sin(u*Math.PI)*.75; c.beginPath(); const X = 57+i*4, Y = -62-u*26; c.moveTo(X,Y); c.quadraticCurveTo(X+7*Math.sin(T*2+i),Y-8,X,Y-16); c.stroke() } c.globalAlpha = 1;
        c.strokeStyle = D; c.lineWidth = 10; c.beginPath(); c.arc(-39,-36,17,Math.PI*.42,Math.PI*1.62); c.stroke();
        c.beginPath(); c.moveTo(28,-22); c.quadraticCurveTo(46,-24,48,-50); c.lineTo(63,-55); c.quadraticCurveTo(62,-14,30,-8); c.closePath(); c.fillStyle = D; c.fill(); el(c,55.5,-52.5,8,3.4,'#a83e1c',-.3);
        c.beginPath(); c.moveTo(-26,0); c.bezierCurveTo(-52,-14,-48,-66,0,-66); c.bezierCurveTo(48,-66,52,-14,26,0); c.closePath(); c.fillStyle = B; c.fill(); c.save(); c.clip(); el(c,42,-22,22,46,D); el(c,-25,-50,14,8,L,-.6); c.fillStyle = '#fff3dc'; for (let i=-3;i<4;i++){ c.beginPath(); c.arc(i*15,0,8,Math.PI,0); c.fill() } c.restore();
        box(c,-28,-5,56,7,3.5,'#a83e1c'); c.save(); c.translate(0,-65-(this.joy > 0 ? Math.abs(Math.sin(T*20))*4 : 0)); c.beginPath(); c.moveTo(-23,2); c.quadraticCurveTo(0,-17,23,2); c.closePath(); c.fillStyle = '#fff3dc'; c.fill(); box(c,-25,-1,50,6,3,'#e9d2ad'); dot(c,0,-13,6,'#3c9d97'); dot(c,-2,-15,2,'#a9ded6'); c.restore();
        for (const s of [-1,1]){ const X = s*14; if (joy && !sad){ c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(X,-35,6,Math.PI*1.1,Math.PI*1.9); c.stroke() } else if (this.blink < 0) box(c,X-6,-37,12,3,1.5,INK); else { dot(c,X,-37,8,'#fff'); dot(c,X+1.5,-36+(sad ? 2 : 1),4.8,INK); dot(c,X,-38,1.7,'#fff') } if (sad) ln(c,INK,3,[X-s*6,-50],[X+s*6,-46]); el(c,s*26,-25,5.5,3.6,'rgba(214,52,52,.42)') }
        c.strokeStyle = INK; c.lineWidth = 3.2; c.beginPath(); if (joy && !sad){ c.moveTo(-8,-26); c.quadraticCurveTo(0,-9,8,-26); c.closePath(); c.fillStyle = '#8c2320'; c.fill() } else if (sad) c.arc(0,-16,6,Math.PI*1.15,Math.PI*1.85); else c.arc(0,-28,6.5,Math.PI*.15,Math.PI*.85); c.stroke(); c.restore();
      },
      hud(){ const g = GOAL(this.level), top = Math.max(2,...this.g); return [{k:'Objetivo',v:g},{k:'Mejor ficha',v:top}] },

      /* --- Robot --- */
      bot(dt){
        this.botT -= dt; if (this.stuck || this.over || this.n !== 4) return;
        if (!this.plan || this.plan.m !== this.moves){ // repartir el cálculo entre fotogramas
          const b = [0,1,2,3].map(r => [0,1,2,3].reduce((a,k) => a | (this.g[r*4+k] ? Math.log2(this.g[r*4+k]) : 0)<<4*k,0)), jobs = [], v = {}; for (let d=0;d<4;d++){ const q = mv(b,d); if (same(q,b)) continue; v[d] = 0; const e = empties(q); for (const p of e) for (const t of [1,2]) jobs.push([d,q,p,t,(t===1 ? .9 : .1)/e.length]) } this.plan = {m:this.moves,jobs,v,deep:empties(b).length < 4 ? 2 : 1,ready:false};
        }
        const P = this.plan; for (let i=P.deep > 1 ? 1 : 4;i > 0 && P.jobs.length;i--){ const [d,q,p,t,w] = P.jobs.pop(); P.v[d] += w*best(setc(q,p,t),t===1 ? P.deep : P.deep-1) }
        if (P.jobs.length || this.botT > 0) return; let bd = -1; for (const d in P.v) if (bd < 0 || P.v[d] > P.v[bd]) bd = +d; if (bd < 0) return;
        h.press(['left','up','right','down'][bd]); this.botT = this.wow > 0 ? .6 : h.rnd() < .08 ? .55 : .24+h.rnd()*.12;
      }
    } }
  });
})();
