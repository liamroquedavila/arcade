/* Saltarín: un lirón con bufanda trepa a botes por el gran roble, del sotobosque a la aurora. */
(() => {
  const {clamp, lerp, ease, rng, mix, lighten, darken, alpha, text, rr, box, dot, poly, vgrad, sprite, TAU} = Arcade;
  const FW = 360, LEN = 2400, GRAV = 1500, JUMP = -700, VMAX = 340, ACC = 2600, FOOT = 17, TH = 600, TW = 430;

  /* ---------- Alturas del roble ---------- */
  // sky: arriba, medio, abajo · far/mid: troncos y ramas · wood/cl/st: cuánto se ven troncos, nubes y estrellas
  const ST = [
    {n:'Sotobosque', sky:['#3c8f86','#86c6a0','#e6f0b2'], far:'#74b795', mid:'#3d8673', leaf:'#5aa36a', wood:1, cl:0, st:0, cloud:'#ffffff', cs:'#cfe6d6'},
    {n:'Claro de los helechos', sky:['#4fa7a4','#a2d9ae','#f8f2b8'], far:'#8fcaa2', mid:'#4c997c', leaf:'#76b45e', wood:1, cl:.15, st:0, cloud:'#fffdf0', cs:'#d2ead2'},
    {n:'Las copas', sky:['#46a9cc','#9adfd9','#f1f7c9'], far:'#96d3bd', mid:'#4a9f8a', leaf:'#8abf4e', wood:.6, cl:.6, st:0, cloud:'#ffffff', cs:'#c5e6e4'},
    {n:'Mar de nubes', sky:['#5aaee6','#b3e0f5','#fff1df'], far:'#a7d3e4', mid:'#5b9fae', leaf:'#79b58a', wood:0, cl:1, st:0, cloud:'#ffffff', cs:'#c9e1f2'},
    {n:'Hora dorada', sky:['#8c5b94','#f08d7e','#ffdb9a'], far:'#d88b86', mid:'#8f5a72', leaf:'#c9694f', wood:0, cl:1, st:.15, cloud:'#ffd0ae', cs:'#e08e84', night:.15},
    {n:'Noche de luciérnagas', sky:['#12264a','#265278','#5b909c'], far:'#2f5f7a', mid:'#1f4a5e', leaf:'#2f6f68', wood:0, cl:.55, st:1, cloud:'#54799c', cs:'#36597f', night:1},
    {n:'La aurora', sky:['#0c1838','#17405c','#3aa08a'], far:'#235a6c', mid:'#173f52', leaf:'#2a6a6a', wood:0, cl:.35, st:1, au:1, cloud:'#4d8c98', cs:'#2c5f78', night:1}
  ];
  const stage = n => ST[n <= 7 ? n-1 : 3+(n-8)%4];
  const el = (c,x,y,a,b,k,r=0) => { c.beginPath(); c.ellipse(x,y,Math.max(0,a),Math.max(0,b),r,0,TAU); c.fillStyle = k; c.fill() };
  const wrap = d => ((d+FW*1.5)%FW+FW)%FW-FW/2;   // distancia más corta, pasando por el borde si conviene
  const glow = (c,x,y,r,col,a) => { const g0 = c.globalAlpha; c.globalAlpha = g0*a; sprite(c,'sal-gl-'+col,60,60,q => { const g = q.createRadialGradient(30,30,2,30,30,30); g.addColorStop(0,alpha(col,1)); g.addColorStop(.4,alpha(col,.4)); g.addColorStop(1,alpha(col,0)); q.fillStyle = g; q.fillRect(0,0,60,60) },x-r,y-r); c.globalAlpha = g0 };
  // sprite() pinta al tamaño pedido: para escalar un dibujo se transforma el lienzo
  const stamp = (c,key,w,h,f,x,y,s=1,sy=s) => { c.save(); c.translate(x,y); c.scale(s,sy); sprite(c,key,w,h,f,0,0); c.restore() };
  const halo = (c,x,y,r,col,a) => { c.save(); c.translate(x,y); c.scale(r/30,r/30); glow(c,0,0,30,col,a); c.restore() };

  /* ---------- Paisaje ---------- */
  function leafy(c,x,y,s,col,r){ // mata de hojas en tres tonos
    const pts = []; for (let i=0;i<7;i++) pts.push([x+(r()-.5)*s*2, y+(r()-.5)*s*.9, s*(.42+r()*.3)]);
    for (const [px,py,q] of pts) dot(c,px+s*.06,py+s*.12,q,darken(col,.2)); for (const [px,py,q] of pts) dot(c,px,py,q*.93,col); for (const [px,py,q] of pts) dot(c,px-q*.2,py-q*.25,q*.55,lighten(col,.16));
  }
  function trunks(c,S,near){ // baldosa de 430 x 600 que se repite hacia arriba
    const r = rng(near?41:17), base = near ? S.mid : S.far, n = near ? 2 : 5;
    for (let i=0;i<n;i++){ const x0 = (i+.5)*TW/n+(r()-.5)*30, w = near ? 34+r()*14 : 14+r()*16, p = r()*TAU, a = 6+r()*8, X = y => x0+Math.sin(TAU*y/TH+p)*a;
      const band = (l,q,k) => { c.fillStyle = k; c.beginPath(); for (let y=0;y<=TH;y+=20) c.lineTo(X(y)-w/2+l*w,y); for (let y=TH;y>=0;y-=20) c.lineTo(X(y)-w/2+q*w,y); c.fill() };
      band(0,1,base); band(.62,1,darken(base,.1)); band(.08,.24,lighten(base,.12));
      for (let b=0;b<(near?2:3);b++){ const y = 80+r()*(TH-170), d = r()<.5?-1:1, L = 40+r()*50; c.strokeStyle = base; c.lineWidth = w*.3; c.lineCap = 'round'; c.beginPath(); c.moveTo(X(y),y); c.quadraticCurveTo(X(y)+d*L*.6,y-4,X(y)+d*L,y-26); c.stroke(); leafy(c,clamp(X(y)+d*L,40,TW-40),y-30,near?26:18,mix(base,S.leaf,near?.5:.28),r) } }
  }
  function boughs(c,S){ // ramas que asoman por los lados, 200 x 150
    const r = rng(7); c.strokeStyle = darken(S.mid,.2); c.lineCap = 'round'; c.lineWidth = 15; c.beginPath(); c.moveTo(-10,96); c.quadraticCurveTo(50,92,122,58); c.stroke(); c.strokeStyle = S.mid; c.lineWidth = 9; c.beginPath(); c.moveTo(-10,92); c.quadraticCurveTo(50,88,122,55); c.stroke();
    for (const [x,y,s] of [[24,70,30],[70,58,28],[118,48,26],[60,104,20]]) leafy(c,x,y,s,S.leaf,r);
  }
  function cloud(c,S,v){ // 180 x 76
    const b = [[[44,48,22],[76,34,27],[108,40,23],[134,50,17]],[[36,50,17],[64,40,22],[98,28,25],[128,46,21]]][v]; c.save(); c.beginPath(); c.rect(0,0,180,68); c.clip();
    for (const [dy,k,s] of [[8,S.cs,1],[2,S.cloud,.95]]) for (const [x,y,r] of b) dot(c,x,y+dy,r*s,k); for (const [x,y,r] of b) dot(c,x-r*.2,y-r*.2,r*.5,lighten(S.cloud,.35)); c.restore();
  }
  function bark(c,w,flip){ // costado del gran roble: w x 600, el borde interior queda a la derecha
    const r = rng(flip?91:53), E = y => w-14+Math.sin(TAU*y/TH)*7+Math.sin(TAU*3*y/TH+1)*3;
    const side = (d,k) => { c.fillStyle = k; c.beginPath(); c.moveTo(-2,0); for (let y=0;y<=TH;y+=10) c.lineTo(E(y)-d,y); c.lineTo(-2,TH); c.fill() };
    side(0,'#17403c'); side(5,'#2d6a5d'); side(18,'#25594f'); side(w*.45,'#1f4d47');
    c.lineCap = 'round'; for (let i=0;i<w/11;i++){ const x = 6+r()*(w-46), y = 30+r()*(TH-150), L = 40+r()*80; c.strokeStyle = i%3 ? '#1a433e' : '#347566'; c.lineWidth = 3+r()*3; c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x+6-r()*12,y+L/2,x,y+L); c.stroke() }
    if (w > 70) for (const [fy,k] of [[150,0],[430,1]]){ const x = w*.5+(k?-8:6), y = fy; // casitas en los nudos
      el(c,x,y,27,33,'#17403c'); el(c,x-1,y-2,24,30,'#8a5a3c'); el(c,x-1,y-1,19,25,'#5c3626'); if (k){ box(c,x-13,y-15,25,33,12,'#ffd27a'); c.fillStyle = '#8a5a3c'; c.fillRect(x-2.5,y-16,4,36); c.fillRect(x-14,y-1,27,4) } else { box(c,x-14,y-17,27,42,13,'#d0568a'); box(c,x-14,y-17,12,42,10,'#ea7fae'); dot(c,x+7,y+4,2.6,'#ffe3a0') }
      box(c,x-20,y+27,40,7,3.5,'#a36f49'); }
    for (let i=0;i<13;i++){ const y = i*TH/13+18, x = E(y)-5, s = 8+r()*5; c.save(); c.translate(x,y); c.rotate((r()-.5)*1.3+.5); el(c,2,2,s,s*.6,'#1f5a45'); el(c,0,0,s,s*.6,['#5fae5c','#7fc05a','#4b9a5e'][i%3]); el(c,-s*.3,-s*.18,s*.45,s*.2,'#a8d878'); c.restore() }
  }

  /* ---------- Plataformas ---------- (centradas en x, el suelo en y=10 dentro del dibujo) */
  function shelf(c,w,h2){ // seta de repisa
    const m = w/2+6, [a,b] = [['#e58ac0','#c25a9c'],['#f2a65e','#d07a3a'],['#8fd0c8','#4f9f9c']][h2]; c.beginPath(); c.moveTo(m-w*.3,16); c.quadraticCurveTo(m,40,m+w*.3,16); c.fillStyle = '#c9a98c'; c.fill(); c.beginPath(); c.moveTo(m-w*.3,16); c.quadraticCurveTo(m-w*.1,34,m,29); c.lineTo(m,16); c.fillStyle = '#e8ceb0'; c.fill();
    c.strokeStyle = '#a98668'; c.lineWidth = 1.6; for (let i=-3;i<=3;i++){ c.beginPath(); c.moveTo(m+i*w*.085,17); c.lineTo(m+i*w*.04,27); c.stroke() }
    box(c,6,6,w,15,7.5,darken(b,.18)); box(c,6,6,w,12,6,b); box(c,6,6,w,8.5,4.2,a); box(c,12,7.4,w*.45,2.8,1.4,lighten(a,.5)); for (let i=0;i<Math.floor(w/17);i++) el(c,17+i*17,13+(i%2)*1.6,3.4-(i%2),2,lighten(a,.55));
  }
  function leafPad(c,w){ // hoja que llevan dos mariquitas
    const m = w/2+14; c.beginPath(); c.moveTo(m-w/2-4,12); c.quadraticCurveTo(m,34,m+w/2+8,10); c.quadraticCurveTo(m,4,m-w/2-4,12); c.fillStyle = '#3f7f3c'; c.fill(); c.beginPath(); c.moveTo(m-w/2-4,11); c.quadraticCurveTo(m,25,m+w/2+8,9); c.quadraticCurveTo(m,3,m-w/2-4,11); c.fillStyle = '#7cc650'; c.fill(); c.strokeStyle = '#d3f08e'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(m-w/2+3,11.5); c.quadraticCurveTo(m,13,m+w/2-2,10.4); c.stroke();
  }
  function twig(c,w,side){ // rama podrida: side -1/1 media rama, 0 entera
    const m = w/2+6; c.save(); if (side){ c.beginPath(); poly(c,side<0 ? [[0,0],[m-3,0],[m+4,9],[m-4,15],[m+2,40],[0,40]] : [[w+12,0],[m-3,0],[m+4,9],[m-4,15],[m+2,40],[w+12,40]]); c.clip() }
    box(c,6,7,w,12,6,'#6e4a3a'); box(c,6,7,w,9,4.5,'#a9785a'); box(c,11,8.2,w*.6,2.4,1.2,'#d8ad86'); for (let i=0;i<4;i++) box(c,13+i*w*.22,10+(i%2)*3,7,1.8,.9,'#7d5542'); el(c,8,13,3.4,5.6,'#d8ad86'); el(c,8,13,1.8,3.2,'#a9785a'); c.lineWidth = 2; c.strokeStyle = '#4a2e25'; c.beginPath(); c.moveTo(m-2,6); c.lineTo(m+4,10); c.lineTo(m-4,14); c.lineTo(m+1,19); c.stroke(); c.restore();
  }
  function dry(c,w){ // hoja seca: aguanta un solo bote
    const m = w/2+6; poly(c,[[6,12],[16,6],[m-6,8],[m+4,5],[w-4,7],[w+7,11],[w-4,16],[m+6,17],[m-4,22],[18,17]],'#a8541f'); poly(c,[[6,11],[16,5.4],[m-6,7.4],[m+4,4.6],[w-4,6.4],[w+7,10],[w-6,12],[m,13.5],[16,12.6]],'#f09a3a'); c.strokeStyle = '#ffd98a'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(13,9.6); c.lineTo(w-2,9.4); c.stroke(); c.strokeStyle = '#a8541f'; c.lineWidth = 1.6; for (let i=1;i<4;i++){ c.beginPath(); c.moveTo(6+i*w/4,9.6); c.lineTo(1+i*w/4,15); c.stroke() }
  }
  function acorn(c){ el(c,12,16.5,7.6,9,'#8a4a1c'); el(c,11.6,16,6.6,8,'#d9893a'); el(c,9.4,14.5,2.2,4,'#ffc67a'); c.beginPath(); c.arc(12,10.5,9,Math.PI,0); c.quadraticCurveTo(12,15,3,10.5); c.fillStyle = '#6b4a34'; c.fill(); c.beginPath(); c.arc(11,9.6,6.8,Math.PI,0); c.fillStyle = '#9a6f4c'; c.fill(); box(c,10.8,0,2.8,5,1.3,'#6b4a34') }
  function puff(c){ // vilano de diente de león, 56 x 70
    c.strokeStyle = '#7fae5a'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(28,28); c.quadraticCurveTo(26,50,30,66); c.stroke(); dot(c,28,26,25,'rgba(255,255,255,.35)');
    for (let i=0;i<18;i++){ const a = i*TAU/18, q = i%2?23:17; c.strokeStyle = '#ffffff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(28,26); c.lineTo(28+Math.cos(a)*q,26+Math.sin(a)*q); c.stroke(); dot(c,28+Math.cos(a)*q,26+Math.sin(a)*q,2.8,i%2?'#ffffff':'#fbe6f3') } dot(c,28,26,6.4,'#a8763e'); dot(c,26.6,24.6,3.4,'#d9a860');
  }
  function helmet(c){ // erizo de castaña que hace de casco, 34 x 26
    for (let i=0;i<11;i++){ const a = Math.PI+i*Math.PI/10; poly(c,[[17+Math.cos(a-.16)*12,21+Math.sin(a-.16)*13],[17+Math.cos(a)*18,21+Math.sin(a)*19],[17+Math.cos(a+.16)*12,21+Math.sin(a+.16)*13]],'#5d8f2c') } c.beginPath(); c.arc(17,21,14,Math.PI,0); c.closePath(); c.fillStyle = '#7fb63a'; c.fill(); c.beginPath(); c.arc(14,20,8.5,Math.PI,0); c.closePath(); c.fillStyle = '#a9d85e'; c.fill(); box(c,2,19.4,30,5,2.5,'#5d8f2c');
  }

  /* ---------- Personajes ---------- */
  function dormouse(c,o){ // x,y (centro), vx, vy, face, sq, t, dead, helm, fly, blink
    c.save(); c.translate(o.x,o.y); c.scale(o.face,1); c.rotate(o.rot||0); c.scale(1-o.sq*.9,1+o.sq); const up = clamp(-o.vy/700,-1,1), D = '#6a4632', B = '#b17c52', L = '#d6a272', K = '#3a241c';
    // cola plumosa con retraso
    c.lineCap = 'round'; const ty = 8+up*13, w = Math.sin(o.t*9)*2; for (const [q,k,d] of [[13,D,0],[10,B,0],[4.5,L,-2]]){ c.strokeStyle = k; c.lineWidth = q; c.beginPath(); c.moveTo(-9,8); c.quadraticCurveTo(-22,10+up*4,-25,ty+d+w); c.stroke() } dot(c,-25,ty+w,6.8,D); dot(c,-25.6,ty-1+w,5.4,'#f3dcc0');
    // patas
    const f = up > 0 ? 6*up : 0, sp = up < 0 ? 4 : 0; for (const x of [-7-sp,7+sp]){ el(c,x,15+f,5.6,3.9,D); el(c,x+.8,14.2+f,4.4,2.7,L) }
    // orejas
    for (const [x,s] of [[-9,1],[9.5,.92]]){ const ey = -16-up*3; dot(c,x*1.05,ey,8.2*s,D); dot(c,x*1.05-.4,ey-.5,6.9*s,B); dot(c,x*1.05+.4,ey+.6,4.4*s,'#f0a9b4') }
    // cuerpo
    el(c,0,0,17.4,17.8,D); el(c,-.3,-.7,16,16.3,B); el(c,-4,-5,10.5,9.5,L,-.5); el(c,3.5,7.5,10.6,8.6,'#f7e6cc');
    // bufanda
    c.strokeStyle = '#8f2f8c'; c.lineWidth = 7; c.beginPath(); c.moveTo(-14,5.5); c.quadraticCurveTo(1,12,15,5); c.stroke(); c.strokeStyle = '#d65fd0'; c.lineWidth = 4.8; c.beginPath(); c.moveTo(-14,5); c.quadraticCurveTo(1,11.2,15,4.6); c.stroke();
    for (const [a,k] of [[3,'#8f2f8c'],[0,'#d65fd0']]){ c.strokeStyle = k; c.lineWidth = 4.8; c.beginPath(); c.moveTo(-12,7); c.quadraticCurveTo(-19,4+a-up*5,-23,1+a-up*12+Math.sin(o.t*14)*2.4); c.stroke() }
    // antifaz y cara
    el(c,8.2,-4,7.4,5.6,K,.12); el(c,-3.4,-4,6.6,5.4,K,-.12); el(c,4.6,2.2,6.2,4.4,'#f7e6cc');
    const ly = clamp(o.vy/500,-1,1)*1.5; if (o.dead){ c.strokeStyle = '#fff'; c.lineWidth = 2; for (const x of [-3,8]){ c.beginPath(); c.moveTo(x-2.6,-6.6); c.lineTo(x+2.6,-1.4); c.moveTo(x+2.6,-6.6); c.lineTo(x-2.6,-1.4); c.stroke() } }
    else for (const x of [-3,8.2]){ if (o.blink){ c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(x,-5,3,.3,2.8); c.stroke() } else { dot(c,x,-4.2,4.3,'#fff'); dot(c,x+1.2,-4.2+ly,2.5,'#1c1210'); dot(c,x+.5,-5.2+ly,.95,'#fff') } }
    el(c,5.4,.2,2.5,1.8,'#e0607a'); c.strokeStyle = K; c.lineWidth = 1.7; if (up > .25 || o.fly || o.dead){ el(c,5,4.1,2.4,o.dead?3:2.1,'#7a2434') } else { c.beginPath(); c.arc(5,2,2.6,.4,2.7); c.stroke() }
    // brazos arriba al subir
    c.strokeStyle = D; c.lineWidth = 6.4; const ay = o.fly ? -15 : 4-up*9; for (const s of [-1,1]){ c.strokeStyle = D; c.lineWidth = 6.4; c.beginPath(); c.moveTo(s*13,5); c.lineTo(s*(o.fly&&s>0?9:18.5),ay); c.stroke(); c.strokeStyle = L; c.lineWidth = 4; c.stroke() }
    if (o.helm){ c.rotate(-.06); sprite(c,'sal-helm',34,26,helmet,-16.5,-32.5) } c.restore();
  }
  function wasp(c,x,y,t,face){ // avispa gruñona
    c.save(); c.translate(x,y); c.scale(face,1); const f = Math.sin(t*46)*.5; for (const s of [-.35,.25]){ c.save(); c.translate(-3,-9); c.rotate(s+f); el(c,0,-10,5.6,12,'#9fc4cf'); el(c,-.6,-10.6,4.2,10.2,'#eefaff'); c.restore() }
    poly(c,[[-15,1],[-25,6],[-15,8]],'#3a2436'); el(c,-3,2,16.6,12.4,'#3a2436'); c.save(); c.beginPath(); c.ellipse(-3,1.6,15,10.9,0,0,TAU); c.clip(); c.fillStyle = '#ffb21f'; c.fillRect(-20,-12,36,26); c.fillStyle = '#ffe07a'; c.fillRect(-20,-12,36,8); c.fillStyle = '#3a2436'; for (const q of [-14,-6]) c.fillRect(q,-12,4.4,28); c.restore();
    dot(c,10,0,9.6,'#3a2436'); dot(c,10,-.4,8.2,'#ffb21f'); el(c,7.6,-4,4,2.6,'#ffe07a'); for (const q of [7.6,14]){ dot(c,q,-.6,3.1,'#fff'); dot(c,q+.9,0,1.6,'#2a1626') } c.strokeStyle = '#3a2436'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(4.4,-4.6); c.lineTo(9.6,-2.8); c.moveTo(17,-4.6); c.lineTo(12.4,-2.8); c.moveTo(9,5.4); c.quadraticCurveTo(11,3.6,13.4,5.4); c.moveTo(8,-8); c.quadraticCurveTo(8,-14,4,-15); c.moveTo(13,-8); c.quadraticCurveTo(15,-13,19,-14); c.stroke(); c.restore();
  }
  function bugs(c,x,y,w,t){ for (const s of [-1,1]){ const bx = x+s*(w/2+3), by = y+5+Math.sin(t*7+s)*1.5, f = Math.sin(t*50+s)*2; el(c,bx-4,by-7+f,5,3,'rgba(240,250,255,.75)',.5); el(c,bx+4,by-7-f,5,3,'rgba(240,250,255,.75)',-.5); dot(c,bx,by,6.4,'#7d1c2c'); dot(c,bx-.5,by-.8,5.2,'#ee4350'); dot(c,bx+s*5,by-1,3.2,'#2c1a26'); dot(c,bx-1.6,by-2.4,1.2,'#2c1a26'); dot(c,bx+1.4,by+1.2,1.2,'#2c1a26'); dot(c,bx+s*6,by-1.6,1,'#fff') } }

  /* ---------- Música: marimba saltarina en fa ---------- */
  const song = {bpm:126, swing:.12, tracks:[
    {w:'triangle', v:.18, len:.7, seq:`F4 . A4 . C5 . . A4 D5 . C5 . A4 . . . | G4 . B4 . D5 . . B4 E5 . D5 . B4 . . . | A4 . C5 . F5 . . E5 D5 . C5 . A4 . G4 . | F4 . . G4 . . A4 . C5 - - . . . . .
      F5 . E5 . C5 . . D5 E5 . C5 . A4 . . . | G5 . F5 . D5 . . E5 F5 . D5 . B4 . . . | C5 . A4 . F4 . . A4 C5 . D5 . E5 . C5 . | A4 . . G4 . . E4 . F4 - - . . . C5 .`.replace(/\|/g,' ')},
    {w:'sine', v:.07, len:.8, seq:'. . A5 . . . C6 . . . A5 . . . . . . . B5 . . . D6 . . . B5 . . . . .'},
    {w:'square', v:.03, len:.5, lp:1300, seq:'. . F3+A3+C4 . . . F3+A3+C4 . . . F3+A3+C4 . . F3+A3+C4 . . . . G3+B3+D4 . . . G3+B3+D4 . . . G3+B3+D4 . . G3+B3+D4 . .'},
    {w:'triangle', v:.2, len:.8, seq:'F2 . . . C3 . . . F2 . . A2 C3 . . . G2 . . . D3 . . . G2 . . B2 D3 . . .'}
  ], drums:{k:'x.......x.x.....', s:'....x.......x...', h:'..x...x...x...xx'}};

  Arcade.add({
    id:'saltarin', name:'Saltarín', cat:'habilidad', w:FW, h:560, color:'#c85fd6', world:'#1f4d47',
    tagline:'Trepa a botes por el gran roble, de seta en seta, hasta la aurora.',
    how:[['← → o ratón','Moverte a los lados'],['Dedo','Mantén pulsado el lado al que quieras ir'],['Bordes','Sales por un lado y entras por el otro'],['Avispas','Písalas desde arriba o esquívalas']],
    levels:'libre', levelNames:n => stage(n).n, scoreName:'Puntos',
    trophies:[
      {id:'brote', name:'Primeros brincos', desc:'Llega al Claro de los helechos'},
      {id:'setas', name:'Culo de muelle', desc:'Rebota en 5 setas saltarinas en una partida'},
      {id:'avispas', name:'Pisada maestra', desc:'Pisa 3 avispas en una partida'},
      {id:'nubes', name:'Por encima de las nubes', desc:'Llega al Mar de nubes'},
      {id:'aurora', name:'Luces del norte', desc:'Llega a La aurora'}],
    song, demoLevel:2,
    view:a => a < FW/560 ? {w:FW, h:Math.round(Math.min(783,FW/a))} : {w:Math.round(clamp(560*a,FW,900)), h:560},
    create(h){
      const fx = h.fx;
      return {
        W:FW, H:560,
        get ox(){ return Math.round((this.W-FW)/2) },
        start(level){
          Object.assign(this, {x:180, y:-FOOT, vx:0, vy:JUMP, t:0, topT:0, on:null, hw:0, base:(level-1)*LEN, top:0, scoreTop:0, cam:-this.H*.72, pl:[], en:[], genY:0, chain:0, lastX:180, lastX2:180, sq:0, sqv:0, face:1, fly:0, helm:false, inv:0, acorns:0, stomps:0, springs:0, dead:false, mx:null, side:0, touchId:null, blinkT:2, tgt:null, bt:0, puffIn:1500, helmIn:2600, from:level, rot:0, best0:h.best, rec:false, trail:0});
          this.pl.push({k:'suelo', x:180, y:0, w:FW+60, t0:0, hit:9});
          this.gen();
        },
        lv(y){ return 1+Math.floor((this.base-y)/LEN) },
        // Posición de una plataforma en el instante t
        X:(p,t) => p.amp ? p.x+Math.sin(t*p.sp+p.ph)*p.amp : p.x,
        Y:(p,t) => p.vamp ? p.y+Math.sin(t*p.sp+p.ph)*p.vamp : p.y,
        EX:(e,t) => e.x+Math.sin(t*e.sp+e.ph)*e.amp,
        EY:(e,t) => e.y+Math.sin(t*2.6+e.ph)*5,
        inWay(ex,a,from,to){ const d = wrap(to-from), e = wrap(ex-from)*(d<0?-1:1), M = 56+a; return e > -M && e < Math.abs(d)+M || Math.abs(d)+M > FW+e },
        /* La cadena principal nunca separa más de 122 px (el bote sube 163) y a ese hueco da tiempo a cruzar media pantalla,
           que es lo más lejos que puede estar algo cuando los bordes se comunican. Las hojas secas rebrotan a los dos segundos,
           así que caer un piso nunca deja sin camino. Todo lo demás es extra. */
        gen(){
          while (this.genY > this.cam-260){
            const L = this.lv(this.genY), easy = this.chain < 4, d = clamp((L-1)/8,0,1), R = h.rnd;
            const gap = easy ? 66 : Math.min(120, lerp(68,98,d)+(R()-.35)*lerp(26,34,d));
            let w = Math.max(54, 82-L*4)+(R()<.2?8:0), kind = 'seta', amp = 0, vamp = 0; const q = R();
            const pm = easy ? 0 : Math.min(.45, .06+L*.06), po = L < 3 ? 0 : Math.min(.26, (L-2)*.06);
            if (q < pm){ kind = 'hoja'; if (L >= 5 && R() < .3) vamp = Math.min(20, 120-gap); else amp = 34+R()*Math.min(70, 26+L*8) } else if (q < pm+po && this.lastK !== 'seca') kind = 'seca';
            const y = this.genY-gap-(vamp||0)*.5, m = w/2+8+amp, x = clamp(easy ? 180+(R()-.5)*190 : m+R()*(FW-2*m), m, FW-m);
            const p = {k:kind, x, y, w, amp, vamp, sp:.9+R()*.5+Math.min(.9,L*.09), ph:R()*TAU, hit:9, v:Math.floor(R()*3), item:null};
            this.lastK = kind; this.pl.push(p); this.chain++;
            this.puffIn -= gap; this.helmIn -= gap;
            if (kind==='seta' && !easy){
              if (this.puffIn < 0 && R() < .4){ p.item = 'vilano'; this.puffIn = 3000+L*220 } else if (this.helmIn < 0 && L > 2 && R() < .4){ p.item = 'casco'; this.helmIn = 4200 }
              else if (R() < .11) p.spring = true; else if (R() < .3) p.item = 'bellota';
            } else if (R() < .22) p.item = 'bellota';
            // apoyo de más en los primeros niveles, y ramas podridas que engañan
            if (R() < Math.max(.08,.55-L*.12) && !amp){ const x2 = x+(x<180?1:-1)*(110+R()*60), w2 = w; if (x2 > w2/2+6 && x2 < FW-w2/2-6) this.pl.push({k:'seta', x:x2, y:y+(R()-.5)*30, w:w2, hit:9, v:Math.floor(R()*3), ph:0, item:R()<.35?'bellota':null}) }
            else if (L > 1 && !amp && R() < .1+Math.min(.22,L*.03)){ const x2 = x+(x<180?1:-1)*(100+R()*70); if (x2 > 38 && x2 < FW-38) this.pl.push({k:'rama', x:x2, y:y-8+R()*34, w:58, hit:9, ph:0}) }
            // avispas: nunca en medio del camino corto de los dos saltos que pasan a su altura
            if (L > 2 && !easy && this.chain-(this.lastE||0) > Math.max(5,12-L) && !amp && R() < .5){ const lo = this.prevA||0, a = 12+Math.min(20,L*2); let bestX = null, bd = 0; for (let i=0;i<9;i++){ const ex = 34+i*36.5, q = Math.min(Math.abs(wrap(ex-x)), Math.abs(wrap(ex-this.lastX))-lo*.6); if (q > bd && ex-a > 20 && ex+a < FW-20 && !this.inWay(ex,a,this.lastX,x) && !this.inWay(ex,a,this.lastX2,this.lastX)){ bd = q; bestX = ex } } if (bd > 84+a*.5){ this.en.push({x:bestX, y:y+gap*.3, amp:a, sp:1.1+Math.min(1,L*.08), ph:R()*TAU, dead:0}); this.lastE = this.chain } }
            this.prevA = amp; this.lastX2 = this.lastX; this.lastX = x; this.genY = y;
          }
          const lim = this.cam+this.H+140; this.pl = this.pl.filter(p => p.y < lim && !(p.gone > 1.2 && p.k==='rama')); this.en = this.en.filter(e => e.y < lim && !(e.dead > 1.2));
        },
        input(a){ if (a==='left'||a==='right') this.mx = null },
        pointer(e){
          if (e.type==='down' && e.touch){ this.touchId = e.id; this.side = e.x < this.W/2 ? -1 : 1; this.mx = null }
          else if (e.type==='move' && e.touch){ if (e.id===this.touchId && this.side) this.side = e.x < this.W/2 ? -1 : 1 }
          else if (e.type==='up' && e.touch){ if (e.id===this.touchId){ this.side = 0; this.touchId = null } }
          else if (!e.touch && (e.type==='move'||e.type==='down')) this.mx = clamp(e.x-this.ox, 0, FW);
        },
        // Sentido de la marcha: teclas, dedo o ratón (el ratón va por el camino más corto)
        dir(){
          const k = (h.held.has('right')?1:0)-(h.held.has('left')?1:0); if (k) return k; if (this.side && (h.demo || h.held.has('ptr'))) return this.side;
          if (this.mx !== null){ const d = wrap(this.mx-this.x); return clamp((d-this.vx*.07)/26,-1,1) } return 0;
        },
        move(dt){
          const d = this.dir(), v = d*VMAX; this.vx += clamp(v-this.vx, -ACC*dt, ACC*dt); this.x += this.vx*dt; if (Math.abs(this.vx) > 40) this.face = this.vx < 0 ? -1 : 1;
          if (this.x < 0) this.x += FW; else if (this.x >= FW) this.x -= FW;
        },
        anim(dt){ this.sqv += (-this.sq*300-this.sqv*14)*dt; this.sq = clamp(this.sq+this.sqv*dt,-.4,.4); this.blinkT -= dt; if (this.blinkT < 0) this.blinkT = 1.4+Math.random()*3;
          for (const p of this.pl){ p.hit += dt; if (p.gone){ p.gone += dt; p.gv = (p.gv||0)+900*dt; p.gy = (p.gy||0)+p.gv*dt; if (p.k==='seca' && p.gone > 2.2){ p.gone = 0; p.gv = 0; p.gy = 0; p.hit = 0; p.born = this.t } } } for (const e of this.en) if (e.dead){ e.dead += dt; e.vy += 1300*dt; e.y += e.vy*dt } },
        update(dt){
          this.t += dt; this.anim(dt); this.inv = Math.max(0,this.inv-dt); this.move(dt); const py = this.y;
          if (this.fly > 0){ this.fly -= dt; this.vy += (-880-this.vy)*Math.min(1,dt*7); this.trail -= dt; if (this.trail < 0){ this.trail = .05; fx.burst(this.x,this.y+20,{n:2,colors:['#ffffff','#fbe6f3'],speed:60,size:6,life:.7,gravity:70,shape:'dot',area:16}) } if (this.fly <= 0) this.vy = -560 }
          else this.vy = Math.min(820, this.vy+GRAV*dt);
          this.y += this.vy*dt;
          if (this.vy > 0) this.land(py, dt);
          for (const p of this.pl) if (p.item){ const x = this.X(p,this.t), y = this.Y(p,this.t)-(p.item==='vilano'?34:20); if (Math.abs(wrap(x-this.x)) < 28 && Math.abs(y-this.y) < 30) this.take(p,x,y) }
          for (const e of this.en) if (!e.dead){ const ex = this.EX(e,this.t), ey = this.EY(e,this.t), dx = Math.abs(wrap(ex-this.x)), dy = ey-this.y; if (dx < 27 && Math.abs(dy) < 26){
            if (this.fly > 0) this.squash(e,ex,ey,false); else if (this.vy > 0 && dy > 5) this.squash(e,ex,ey,true); else if (!this.inv){ if (this.helm) this.guard(); else return this.sting() } } }
          if (this.y < this.top){ this.top = this.y; this.topT = this.t; const s = Math.floor(-this.top/10); if (s > this.scoreTop){ this.score += s-this.scoreTop; this.scoreTop = s } }
          const L = this.lv(this.top); if (L > this.level) this.rise(L);
          if (!this.rec && this.best0 > 60 && this.score > this.best0){ this.rec = true; fx.text(this.x,this.y-44,'¡Récord!',{color:'#ffe58a',size:18,stroke:'#4a1f4e',life:1.4}); h.sfx('clear') }
          const want = this.y-this.H*.42; if (want < this.cam) this.cam += (want-this.cam)*Math.min(1,dt*9); this.gen();
          if (this.y > this.cam+this.H+34) this.fall();
        },
        land(py, dt){
          const f0 = py+FOOT, f1 = this.y+FOOT; let b = null, by = 1e9;
          for (const p of this.pl){ if (p.gone) continue; const y1 = this.Y(p,this.t), y0 = this.Y(p,this.t-dt); if (f0 <= y0+2 && f1 >= y1 && y1 < by && Math.abs(p.k==='suelo'?0:wrap(this.X(p,this.t)-this.x)) < p.w/2+9){ b = p; by = y1 } }
          if (!b) return; b.hit = 0; this.on = b;
          if (b.k==='rama'){ b.gone = .01; h.sfx('brick',{pitch:.6}); h.noise({f:700,to:200,d:.14,v:.22}); fx.burst(b.x,b.y+4,{n:9,colors:['#a9785a','#6e4a3a','#d8ad86'],speed:120,size:6,life:.6}); return }
          this.y = by-FOOT; this.sq = -.26; this.sqv = 3.4;
          if (b.spring){ this.vy = -1130; this.springs++; h.sfx('jump',{pitch:.8}); h.tone({f:240,to:980,d:.32,w:'sine',v:.25}); fx.ring(this.x,by,{color:'#ffe58a',r:46,width:6}); fx.burst(this.x,by,{n:14,colors:['#ffe58a','#ff6f8f','#ffffff'],speed:240,size:7,life:.6,shape:'star',angle:-Math.PI/2,spread:1.8}); h.buzz(15); if (this.springs===5) h.trophy('setas') }
          else { this.vy = JUMP; h.sfx('bounce',{pitch:.86+Math.random()*.24}); fx.burst(this.x,by+2,{n:5,colors:b.k==='hoja'?['#7cc650','#d3f08e']:b.k==='seca'?['#f09a3a','#a8541f']:['#f7e6cc','#e8ceb0'],speed:90,size:5,life:.4,gravity:220,shape:'dot',angle:-Math.PI/2,spread:2.6}) }
          if (b.k==='seca'){ b.gone = .01; h.noise({f:2600,to:900,d:.12,v:.14}) }
        },
        take(p,x,y){
          const k = p.item; p.item = null;
          if (k==='bellota'){ this.acorns++; this.score += 5; h.sfx('coin',{pitch:.9+(this.acorns%6)*.05}); fx.text(x,y-14,'+5',{color:'#ffd98a',size:15,stroke:'#5a2f12'}); fx.burst(x,y,{n:8,colors:['#d9893a','#ffc67a'],speed:140,size:5,life:.4,shape:'dot'}) }
          else if (k==='vilano'){ this.fly = 1.5; h.sfx('power'); h.noise({f:500,to:2600,d:1.3,v:.16}); fx.ring(x,y,{color:'#ffffff',r:70,width:8}); fx.burst(x,y,{n:20,colors:['#ffffff','#fbe6f3'],speed:210,size:7,life:.9,gravity:60,shape:'dot'}); h.buzz(25) }
          else { this.helm = true; h.sfx('power',{pitch:.8}); fx.ring(x,y,{color:'#a9d85e',r:50,width:6}); fx.text(x,y-20,'¡Casco!',{color:'#d8f59a',size:15,stroke:'#2f4a16'}) }
        },
        squash(e,x,y,bounce){
          e.dead = .01; e.vy = -160; e.x = x; e.y = y; e.amp = 0; this.stomps++; this.score += 20; if (bounce){ this.vy = JUMP*1.08; this.sq = -.25; this.sqv = 3; fx.stop(50) } h.sfx('hit',{pitch:1.5}); h.sfx('pop'); fx.text(x,y-20,'+20',{color:'#ffe07a',size:17,stroke:'#3a2436'}); fx.burst(x,y,{n:12,colors:['#ffb21f','#ffe07a','#3a2436'],speed:200,size:6,life:.5,shape:'dot'}); fx.shake(3); if (this.stomps===3) h.trophy('avispas');
        },
        guard(){ this.helm = false; this.inv = 1.4; this.vy = Math.min(this.vy,-420); h.sfx('metal',{pitch:.7}); h.buzz(40); fx.shake(5); fx.stop(60); fx.burst(this.x,this.y-20,{n:14,colors:['#7fb63a','#a9d85e'],speed:230,size:7,life:.6}) },
        rise(L){ this.level = L; h.levelUp(L); h.sfx('levelup'); h.tempo(Math.min(1.22,1+(L-1)*.03)); fx.burst(this.x,this.y,{n:26,colors:['#d65fd0','#ffe58a','#a9d85e','#ffffff'],speed:260,size:8,life:1.1,shape:'confetti'}); if (L===2) h.trophy('brote'); if (L >= 4) h.trophy('nubes'); if (L >= 7) h.trophy('aurora') },
        end(title,txt){ this.dead = true; h.sfx('lose'); h.over({title, text:txt, stats:[['Altura',`${Math.round((this.base-this.top)/20)} m`],['Bellotas',this.acorns],['Avispas',this.stomps]]}) },
        sting(){ this.vy = -380; h.sfx('hit'); h.buzz(110); fx.shake(9); fx.stop(110); fx.burst(this.x,this.y,{n:14,colors:['#ffb21f','#ffffff','#d6a272'],speed:220,size:7,life:.6}); this.end('¡Menudo picotazo!',`Una avispa te ha parado en: ${stage(this.level).n}.`) },
        fall(){ h.noise({f:1400,to:300,d:.45,v:.3}); h.buzz(70); fx.shake(5); const y = this.cam+this.H; fx.burst(this.x,y,{n:26,colors:['#7cc650','#5fae5c','#f09a3a','#d3f08e'],speed:430,size:10,life:1.1,gravity:620,angle:-Math.PI/2,spread:1.3}); this.end('¡Abajo del todo!',`Has caído desde: ${stage(this.level).n}.`) },
        after(dt){ this.t += dt; this.anim(dt); this.vy = Math.min(820,this.vy+GRAV*dt); this.y += this.vy*dt; this.rot += dt*8 },
        hud(){ const a = this.base-this.top; return [{k:'Altura',v:Math.round(a/20)+' m'},{k:'Progreso',p:clamp((a%LEN)/LEN,0,1)}] },

        /* ---------- Robot: elige el apoyo más alto al que llega y simula el vuelo para no rozar avispas ---------- */
        flight(p,wait=0){ // ¿se posa en p yendo hacia él? devuelve el instante o -1
          let x = this.x, y = this.y, vx = this.vx, vy = this.vy, ap = y; const D = 1/60;
          for (let i=1;i<120;i++){ const t = this.t+i*D, tx = this.X(p,t), d = wrap(tx-x), s = i*D < wait || Math.abs(d) < 7+Math.abs(vx)*.05 ? 0 : Math.sign(d); vx += clamp(s*VMAX-vx,-ACC*D,ACC*D); x = ((x+vx*D)%FW+FW)%FW; const y0 = y; vy = Math.min(820,vy+GRAV*D); y += vy*D; ap = Math.min(ap,y);
            for (const e of this.en) if (!e.dead && Math.abs(wrap(this.EX(e,t)-x)) < 33 && Math.abs(this.EY(e,t)-y) < 31 && !(vy > 60 && this.EY(e,t)-y > 12)) return -1;
            const py = this.Y(p,t); if (vy > 0 && ap+FOOT < py-6 && y+FOOT >= py) return Math.abs(wrap(tx-x)) < p.w/2+2 ? i : -1; if (vy > 0){ if (y+FOOT > py+12) return -1; for (const o of this.pl) if (o!==p && !o.gone && o.y > y0+FOOT-24 && o.y < y+FOOT+24){ const oy = this.Y(o,t); if (y0+FOOT <= oy && y+FOOT >= oy && Math.abs(wrap(this.X(o,t)-x)) < o.w/2+9) return -1 } } }
          return -1;
        },
        bot(dt){
          this.bt -= dt; this.hw = Math.max(0,(this.hw||0)-dt); if (this.bt <= 0){ this.bt = .07;
            if (this.fly > 0){ this.tgt = null } else { let b = null, bs = -1e9, bw = 0; for (const w of this.hw > 0 ? [this.hw] : this.vy < -550 ? [0,.2,.38,.55] : [0]) for (const p of this.pl){ if (p.gone || p.k==='rama') continue; const y = this.Y(p,this.t); if (y < this.y-460 || y > this.cam+this.H-10) continue; const n = this.flight(p,w); if (n < 0) continue; const s = -y*1.0+(p===this.on?-60:p.spring?70:0)+(p.item==='vilano'?160:p.item?30:0)-(p.k==='seca'?14:0)-n*.5+(p===this.tgt?26:0)-w*20+(this.t-(this.topT||0) > 5 ? h.rnd()*160 : 0); if (s > bs){ bs = s; b = p; bw = w } } if (b || !this.tgt || this.tgt.gone){ this.tgt = b; this.hw = bw } }
          }
          let s = 0; if (this.tgt && !(this.hw > 0)){ const d = wrap(this.X(this.tgt,this.t)-this.x); s = Math.abs(d) < 7+Math.abs(this.vx)*.05 ? 0 : Math.sign(d) } h.hold('left',s < 0); h.hold('right',s > 0);
        },

        /* ---------- Dibujo ---------- */
        draw(c){
          const W = this.W, HH = this.H, t = this.t, ox = this.ox, cam = this.cam, alt = Math.max(0,this.base-cam-HH*.45), L = 1+Math.floor(alt/LEN), k = clamp((alt%LEN/LEN-.72)/.28,0,1), S = stage(L), N = stage(L+1), M = (a,b) => k ? mix(a,b,k) : a, q = f => lerp(S[f]||0,N[f]||0,k);
          fx.cam.x = -ox; fx.cam.y = cam;
          c.fillStyle = vgrad(c,0,HH,M(S.sky[0],N.sky[0]),M(S.sky[1],N.sky[1]),M(S.sky[2],N.sky[2])); c.fillRect(-10,-10,W+20,HH+20);
          const both = f => { f(S,1); if (k > 0) f(N,k) }, up = -cam+this.base;
          if (q('st') > 0){ const a = q('st'); for (let i=0;i<70;i++){ const x = (i*.61803%1)*W, y = ((i*.75488%1)*HH*1.1+up*.03)%(HH*1.1)-10; c.globalAlpha = a*(.35+.6*Math.abs(Math.sin(t*1.2+i*2))); dot(c,x,y,i%9===0?2.2:1.2,'#fff6d8') } c.globalAlpha = a; const mx = ox+FW*.74, my = 96; halo(c,mx,my,110,'#d8ecff',.55*a); dot(c,mx,my,31,'#f8efcf'); dot(c,mx-10,my-8,6,'#e2d3a4'); dot(c,mx+11,my+6,8,'#e2d3a4'); dot(c,mx-4,my+14,4.4,'#e2d3a4'); c.globalAlpha = 1 }
          else { const a = 1-k*(N.st||0); halo(c,ox+FW*.7,110,150,'#fff6c0',.75*a); if (q('wood') < .9){ c.globalAlpha = a*(1-q('wood')); dot(c,ox+FW*.7,110,34,'#fff3c0'); dot(c,ox+FW*.7-3,107,29,'#fffbe2'); c.globalAlpha = 1 } }
          if (q('au') > 0) for (let j=0;j<3;j++){ c.globalAlpha = q('au')*(.34-j*.07); c.fillStyle = vgrad(c,60+j*46,300+j*40,'rgba(120,255,190,0)',['#6ff0b0','#58d8c8','#d68be0'][j],'rgba(120,255,190,0)'); c.beginPath(); for (let x=-10;x<=W+10;x+=14) c.lineTo(x,120+j*46+Math.sin(x*.011+t*.35+j*2)*38+Math.sin(x*.027-t*.5)*12); for (let x=W+10;x>=-10;x-=14) c.lineTo(x,235+j*46+Math.sin(x*.011+t*.35+j*2)*46); c.fill() } c.globalAlpha = 1;
          // rayos de luz en el bosque
          if (q('wood') > .1){ c.save(); c.globalAlpha = .13*q('wood'); for (let i=0;i<4;i++){ const x = W*(.15+i*.27)+Math.sin(t*.3+i)*12; poly(c,[[x+60,-10],[x+110,-10],[x+10-i*8,HH],[x-90-i*8,HH]],'#fffbd0') } c.restore() }
          both((s,a) => { if (!s.wood) return; c.globalAlpha = a*s.wood*(s===S && k ? 1-k*(1-(N.wood||0)) : 1); for (const [near,par] of [[0,.14],[1,.3]]){ const o = (up*par)%TH; for (let y=o-TH;y<HH;y+=TH-1) for (let x=near?-90:0;x<W;x+=TW-1) sprite(c,`sal-tr-${ST.indexOf(s)}-${near}`,TW,TH,q2 => trunks(q2,s,near),x,y) } c.globalAlpha = 1 });
          both((s,a) => { if (!s.cl) return; c.globalAlpha = s===S ? s.cl*(1-k*.99) : a*s.cl; const n = Math.ceil(W/120)+3; for (let i=0;i<n;i++){ const par = .1+(i%3)*.09, sc = .7+(i%3)*.32, x = ((i*173+t*(4+i%3*3))%(W+220))-190, y = ((i*211+up*par)%(HH+160))-90; stamp(c,`sal-cl-${ST.indexOf(s)}-${i%2}`,180,76,q2 => cloud(q2,s,i%2),x,y,sc) } c.globalAlpha = 1 });
          both((s,a) => { c.globalAlpha = a; for (let i=0;i<4;i++){ const y = ((i*237+up*.5)%(HH+300))-150, r = i%2; c.save(); c.translate(r?W-ox*.6:ox*.6,y); if (r) c.scale(-1,1); c.rotate(Math.sin(t*.8+i)*.02); sprite(c,'sal-bo-'+ST.indexOf(s),200,150,q2 => boughs(q2,s),-34,0); c.restore() } c.globalAlpha = 1 });
          // luciérnagas o polen
          for (let i=0;i<16;i++){ const x = ox+((i*97+Math.sin(t*.6+i)*22)%FW), y = ((i*83+up*.7+Math.sin(t*.8+i*2)*14)%(HH+40))-20, b = .3+.7*Math.abs(Math.sin(t*1.7+i*1.3)); if (q('st') > .4) halo(c,x,y,13,'#e8ff9a',b*.8); c.globalAlpha = b*.8; dot(c,x,y,1.8,'#fffbd8') } c.globalAlpha = 1;
          c.save(); c.beginPath(); c.rect(ox-(ox?10:0),-10,FW+(ox?20:0),HH+20); c.clip(); c.translate(ox,-cam);
          this.marks(c,cam,HH);
          for (const p of this.pl) if (p.y > cam-60 && p.y < cam+HH+60) this.plat(c,p,t);
          for (const p of this.pl) if (p.item && p.y > cam-80) this.item(c,p,t);
          for (const e of this.en) if (e.y > cam-60){ const x = this.EX(e,t); if (e.dead){ c.save(); c.translate(x,e.y); c.rotate(e.dead*7); wasp(c,0,0,0,1); c.restore() } else wasp(c,x,this.EY(e,t),t,Math.cos(t*e.sp+e.ph) < 0 ? -1 : 1) }
          this.hero(c,t); c.restore();
          if (ox > 0) this.frame(c,ox,up);
        },
        marks(c,cam,HH){ // guirnalda en cada cambio de nivel y línea del récord
          for (let L = Math.max(2,this.lv(cam+HH)); L <= this.lv(cam-40)+1; L++){ const y = this.base-(L-1)*LEN; if (y > -60 || y < cam-60 || y > cam+HH+60) continue; c.strokeStyle = '#5b4030'; c.lineWidth = 3; c.beginPath(); c.moveTo(-10,y-26); c.quadraticCurveTo(180,y+18,370,y-26); c.stroke();
            for (let i=0;i<9;i++){ if (i===4) continue; const u = (i+.5)/9, x = -10+380*u, yy = y-26+88*u*(1-u); poly(c,[[x-11,yy],[x+11,yy],[x,yy+19]],['#d65fd0','#ffd23c','#5fc0a8','#ff7f5c'][i%4]); poly(c,[[x-11,yy],[x-3,yy],[x,yy+19]],'rgba(255,255,255,.28)') } box(c,132,y-17,96,28,9,'#5b4030'); box(c,132,y-19,96,27,9,'#f7e6cc'); text(c,'Nivel '+L,180,y-5,{size:14,color:'#7a2f78'}) }
        },
        plat(c,p,t){
          const x = this.X(p,t), y = this.Y(p,t)+(p.gy||0), w = p.w, b = p.hit < .4 ? Math.sin(p.hit/.4*Math.PI)*5*(1-p.hit/.4) : 0;
          if (p.k==='suelo'){ box(c,-40,0,440,300,0,'#2c5c4a'); c.fillStyle = '#6fb35a'; c.fillRect(-40,0,440,13); c.fillStyle = '#a5d973'; c.fillRect(-40,0,440,5); c.fillStyle = '#4b8c4e'; for (let i=0;i<15;i++) dot(c,-20+i*28,14,9,'#6fb35a'); for (let i=0;i<8;i++){ const gx = 14+i*48+(i%3)*7; c.strokeStyle = i%2?'#4b9a5e':'#7cc650'; c.lineWidth = 4; c.lineCap = 'round'; for (const s of [-1,0,1]){ c.beginPath(); c.moveTo(gx,3); c.quadraticCurveTo(gx+s*4,-9,gx+s*10,-14+Math.abs(s)*5); c.stroke() } } for (let i=0;i<6;i++) box(c,20+i*62,44+(i%2)*34,34,10,5,'#24503f'); return }
          for (const s of (x < w/2+20 ? [0,FW] : x > FW-w/2-20 ? [0,-FW] : [0])){ c.save(); c.translate(x+s,y+b);
            if (p.k==='rama'){ if (p.gone){ c.globalAlpha = clamp(1.6-p.gone*1.6,0,1); for (const q of [-1,1]){ c.save(); c.translate(q*w*.2*p.gone,0); c.rotate(q*p.gone*1.6); sprite(c,`sal-tw-${q}`,70,40,q2 => twig(q2,58,q),-35,-10); c.restore() } } else sprite(c,'sal-tw-0',70,40,q2 => twig(q2,58,0),-35,-10) }
            else if (p.k==='seca'){ const W2 = Math.round(w); if (p.gone){ c.globalAlpha = clamp(1.5-p.gone*1.5,0,1); c.translate(Math.sin(p.gone*9)*10,0); c.rotate(Math.sin(p.gone*8)*.5) } else { c.rotate(Math.sin(t*3+p.ph)*.02); const g = p.born ? ease.back(clamp((t-p.born)/.35,0,1)) : 1; c.scale(g,g) } sprite(c,'sal-dr-'+W2,W2+12,26,q2 => dry(q2,W2),-W2/2-6,-8) }
            else if (p.k==='hoja'){ const W2 = Math.round(w); bugs(c,0,0,w,t+p.ph); sprite(c,'sal-lf-'+W2,W2+28,34,q2 => leafPad(q2,W2),-W2/2-14,-8) }
            else { const W2 = Math.round(w); sprite(c,`sal-sh-${W2}-${p.v}`,W2+12,42,q2 => shelf(q2,W2,p.v),-W2/2-6,-7); if (p.spring) this.boing(c,p) }
            c.restore() }
        },
        boing(c,p){ // seta saltarina: se aplasta y se estira
          const s = p.hit < .5 ? Math.sin(p.hit*26)*(.5-p.hit)*1.1 : Math.sin(this.t*4+p.x)*.03; c.save(); c.translate(0,1); c.scale(1-s*.6,1+s); sprite(c,'sal-spr',52,40,q => { box(q,18,18,16,20,6,'#cbb092'); box(q,18,18,9,20,5,'#fff0d6'); el(q,26,19,24,6,'#8f2338'); q.beginPath(); q.moveTo(2,18); q.quadraticCurveTo(4,0,26,0); q.quadraticCurveTo(48,0,50,18); q.quadraticCurveTo(26,26,2,18); q.fillStyle = '#d8324e'; q.fill(); q.beginPath(); q.moveTo(5,15); q.quadraticCurveTo(8,2,25,2); q.quadraticCurveTo(37,2,39,8); q.quadraticCurveTo(22,8,5,15); q.fillStyle = '#ff6b7f'; q.fill(); for (const [x,y,r] of [[15,10,3.8],[28,6.4,3],[39,13,3.6],[27,16.5,2.6]]) el(q,x,y,r*1.2,r,'#fff6e6') },-26,-38); c.restore();
        },
        item(c,p,t){
          const x = this.X(p,t), y = this.Y(p,t), b = Math.sin(t*3.4+p.x)*2.4; if (p.item==='bellota'){ c.save(); c.translate(x,y-20+b); c.rotate(Math.sin(t*2.4+p.x)*.18); sprite(c,'sal-ac',24,28,acorn,-12,-14); c.restore() }
          else if (p.item==='vilano'){ halo(c,x,y-44,44+Math.sin(t*4)*3,'#ffffff',.6); c.save(); c.translate(x,y); c.rotate(Math.sin(t*2)*.1); sprite(c,'sal-pf',56,70,puff,-28,-68); c.restore() }
          else { halo(c,x,y-20,36,'#d8f59a',.7); sprite(c,'sal-helm',34,26,helmet,x-17,y-32+b) }
        },
        hero(c,t){
          if (this.inv > 0 && Math.sin(this.inv*34) > .3) c.globalAlpha = .45; const o = {y:this.y, vx:this.vx, vy:this.vy, face:this.face, sq:clamp(this.sq+clamp(Math.abs(this.vy)/5200,0,.12)*(this.sq > -.05?1:0),-.32,.32), t, dead:this.dead, helm:this.helm, fly:this.fly > 0, blink:this.blinkT < .12, rot:this.dead?this.rot:clamp(this.vx*this.face/1700,-.2,.2)};
          for (const s of (this.x < 34 ? [0,FW] : this.x > FW-34 ? [0,-FW] : [0])){ if (this.fly > 0){ c.save(); c.translate(this.x+s+9*this.face,this.y-14); sprite(c,'sal-pf',56,70,puff,-29,-62); c.restore() } dormouse(c,Object.assign(o,{x:this.x+s})) } c.globalAlpha = 1;
        },
        frame(c,ox,up){ // en horizontal, los dos troncos del gran roble enmarcan la subida
          const w = ox+12, o = up%TH; for (let y=o-TH;y<this.H;y+=TH-1){ if (y+TH < 0) continue; sprite(c,`sal-fr-${ox}-0`,w,TH,q => bark(q,w,0),0,y); c.save(); c.translate(this.W,y); c.scale(-1,1); sprite(c,`sal-fr-${ox}-1`,w,TH,q => bark(q,w,1),0,0); c.restore() }
        }
      };
    }
  });
})();
