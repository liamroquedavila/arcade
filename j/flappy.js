/* Flappy: un pajarillo marinero vuela junto a la costa mediterránea entre faros y ristras de boyas. */
(() => {
  const {clamp, lerp, ease, rng, mix, lighten, darken, alpha, box, dot, poly, vgrad, sprite, TAU} = Arcade;
  const H = 540, SEA = 500, COAST = 432, R = 12, GRAV = 1300, FLAP = -360, HALF = 27, TILE = 760, SL = 658;

  /* ---------- Lugares y horas ---------- */
  // sky: arriba, medio, horizonte · tint: color de la luz y cuánto tiñe el pueblo · tw: torre (0 faro, 1 chimenea, 2 campanario) · top: 0 boyas, 1 farolillos
  const ST = [
    {n:'Cala Blanca', sky:['#4db4e6','#94d8f0','#e2f5ec'], sun:[.76,96,30,'#fff6cf','#fff0b0'], cloud:'#ffffff', cs:'#cfe8f2', far:['#a4cfdd','#8dbfcf'], hill:['#a6c98a','#86b274'], tint:['#cfeaf2',.2], sea:['#4fb9d3','#1f8db4'], foam:'#eafcff', tw:0, top:0, tc:['#e8473f','#fff7ea'], feat:'iglesia', dens:.55, seed:3},
    {n:'El puerto', sky:['#2a94dc','#6cc3ee','#cdeefa'], sun:[.6,70,26,'#fffbe6','#fff6c8'], cloud:'#ffffff', cs:'#c4e2f3', far:['#8dbfd9','#76adcb'], hill:['#b9c47e','#98ab68'], tint:['#d8f0fa',.14], sea:['#2fa5cf','#1272a8'], foam:'#f0fdff', tw:1, top:0, tc:['#c9603a','#ffeed8'], feat:'castillo', dens:.95, seed:12},
    {n:'Atardecer en el cabo', sky:['#5a5fa8','#f08a6c','#ffd98c'], sun:[.68,296,48,'#fff0b8','#ffc46a'], cloud:'#ffc7a0', cs:'#dd7f7c', far:['#b9708a','#a05f82'], hill:['#8d6a62','#74555c'], tint:['#f3905e',.36], sea:['#e58f70','#6c5088'], foam:'#ffe9c4', tw:2, top:0, tc:['#1f7f9e','#fff1dc'], feat:'molino', dens:.6, seed:21, glint:'#ffe7a0'},
    {n:'Noche en el pueblo', sky:['#0e1b3e','#1f3a68','#4a6d93'], moon:[.72,92,28], stars:1, cloud:'#4d6b95', cs:'#35517c', far:['#2c4a73','#233e64'], hill:['#24435a','#1b3549'], tint:['#1c3560',.62], sea:['#24507a','#0e2748'], foam:'#a9cfe6', night:1, tw:0, top:1, tc:['#d8483f','#e9e3dc'], feat:'iglesia', dens:1, seed:33, glint:'#e9f3ff'},
    {n:'Temporal', sky:['#36454f','#5d717c','#9fb0b2'], cloud:'#74868f', cs:'#4e5f69', far:['#728891','#627a84'], hill:['#5f7763','#4c6454'], tint:['#64798a',.42], sea:['#4a7480','#23454f'], foam:'#dfeef0', night:.6, rain:1, tw:0, top:0, tc:['#f0a11f','#f3efe6'], feat:'castillo', dens:.6, seed:44},
    {n:'Alba en las salinas', sky:['#86a9d8','#f3bcc4','#ffe9cf'], sun:[.3,306,36,'#fffbe6','#ffe3b8'], cloud:'#fff1ee', cs:'#efb9c2', far:['#c9a9c6','#b697ba'], hill:['#a9ab8f','#8f957f'], tint:['#f5bfc4',.3], sea:['#e6b4bd','#7793b8'], foam:'#fff6f0', tw:1, top:0, tc:['#d9677a','#fff4ec'], feat:'molino', dens:.4, seed:52, glint:'#fff4da'},
    {n:'Islas del mediodía', sky:['#1a86c8','#57c0dc','#d6f6e4'], sun:[.5,64,28,'#fffdf0','#fdf7c4'], cloud:'#ffffff', cs:'#bfe5e6', far:['#77b9b9','#62a5a9'], hill:['#d0b67c','#b3985f'], tint:['#e2f7ee',.12], sea:['#25b8b8','#0c7f98'], foam:'#f0fffb', tw:2, top:0, tc:['#2467b8','#ffffff'], feat:'iglesia', dens:.8, seed:63},
    {n:'La verbena', sky:['#1c1440','#4b2a63','#c25a6b'], moon:[.24,84,22], stars:1, cloud:'#6d4676','cs':'#50305f', far:['#4c3262','#3e2855'], hill:['#3b3350','#2c2742'], tint:['#4a2a5e',.55], sea:['#7a3d68','#241a46'], foam:'#f5c6c0', night:1, fair:1, tw:0, top:1, tc:['#ef5a4a','#f4e6d8'], feat:'castillo', dens:1, seed:74, glint:'#ffc98a'}
  ];
  const stage = n => ST[(n-1) % ST.length];
  // Medio ancho y alto del remate de cada torre (más estrecho que el cuerpo)
  const CAP = [[16,34],[28,0],[22,28]];

  /* ---------- Decorado ---------- */
  const rr0 = Arcade.rr;
  // resplandor suave guardado como imagen
  const glow = (c,x,y,r,col,a) => { const g0 = c.globalAlpha; c.globalAlpha = g0*a; c.save(); c.translate(x-r,y-r); c.scale(r/50,r/50); sprite(c,'fl-glow-'+col,100,100,q => { const g = q.createRadialGradient(50,50,4,50,50,50); g.addColorStop(0,alpha(col,1)); g.addColorStop(.35,alpha(col,.45)); g.addColorStop(1,alpha(col,0)); q.fillStyle = g; q.fillRect(0,0,100,100) },0,0); c.restore(); c.globalAlpha = g0 };
  const wave = (x, s) => 74 + 40*Math.sin(TAU*x/TILE + s) + 20*Math.sin(TAU*2*x/TILE + s*2.3) + 8*Math.sin(TAU*5*x/TILE + s);
  function farTile(c, S){ // islas y montes lejanos, 380 x 90
    for (const [k,col,b,a] of [[0,S.far[0],30,20],[1,S.far[1],14,14]]){
      c.fillStyle = col; c.beginPath(); c.moveTo(0,90);
      for (let x=0;x<=380;x+=4) c.lineTo(x, 90 - Math.max(0, b + a*Math.sin(TAU*x/380 + S.seed + k*2) + a*.6*Math.sin(TAU*3*x/380 + S.seed*2 + k) + 3*Math.sin(TAU*9*x/380)));
      c.lineTo(380,90); c.fill();
    }
  }
  function village(c, S){ // 760 x 270, la orilla está en y=250
    const r = rng(S.seed*977), T = (k,x=0) => mix(k, S.tint[0], Math.min(1, S.tint[1]+x)), Y = 250, items = [];
    const lit = S.night ? '#ffd676' : null, wood = ['#3d8fc4','#2f9f97','#d9694a','#4a74b8'];
    c.fillStyle = S.hill[1]; c.beginPath(); c.moveTo(0,Y); for (let x=0;x<=TILE;x+=5) c.lineTo(x, Y-wave(x,S.seed)-16); c.lineTo(TILE,Y); c.fill();
    c.fillStyle = S.hill[0]; c.beginPath(); c.moveTo(0,Y); for (let x=0;x<=TILE;x+=5) c.lineTo(x, Y-wave(x,S.seed)*.86-6+3*Math.sin(x*TAU*8/TILE)); c.lineTo(TILE,Y); c.fill();
    // bancales
    c.strokeStyle = alpha(S.hill[1],.7); c.lineWidth = 2.5; for (const f of [.3,.5,.7]){ c.beginPath(); for (let x=0;x<=TILE;x+=6) c.lineTo(x, Y-wave(x,S.seed)*f); c.stroke() }
    const add = (x,w,f) => items.push([x,w,f]);
    const tree = (x,y,s) => add(x-14*s,28*s,(c,x) => { x += 14*s; const g = T('#4d7a4c',.05), d = T('#345c43',.05);
      if (s*10%2 < 1){ c.fillStyle = d; c.beginPath(); c.ellipse(x,y-17*s,6*s,19*s,0,0,TAU); c.fill(); c.fillStyle = g; c.beginPath(); c.ellipse(x-1.6*s,y-18*s,3.6*s,16*s,0,0,TAU); c.fill() }
      else { c.fillStyle = T('#7b5a44'); c.fillRect(x-1.5*s,y-14*s,3*s,15*s); dot(c,x,y-19*s,10*s,d); dot(c,x-6*s,y-16*s,7*s,d); dot(c,x-2*s,y-21*s,8*s,g) } });
    const house = (x,y,w,h,kind) => add(x,w+4,(c,x) => { const wall = T(kind===2 ? '#f6dfb8' : '#fdf9f0'), sh = T(kind===2 ? '#dbb98c' : '#d3dbe2'), roof = T('#d8764f'), rd = T('#b65a40'), sW = w*.26;
      c.fillStyle = wall; c.fillRect(x,y-h,w,h+4); c.fillStyle = sh; c.fillRect(x+w-sW,y-h,sW,h+4);
      if (kind){ poly(c,[[x-3,y-h+1],[x+5,y-h-8],[x+w-5,y-h-8],[x+w+3,y-h+1]],roof); poly(c,[[x+w-sW,y-h+1],[x+w-sW-2,y-h-8],[x+w-5,y-h-8],[x+w+3,y-h+1]],rd) }
      else { c.fillStyle = lighten(wall,.4); c.fillRect(x-1.5,y-h-3,w+3,4.5); c.fillStyle = sh; c.fillRect(x+w-sW,y-h-3,sW+1.5,4.5) }
      const col = T(wood[Math.floor(w*7+h)%4]), n = w > 34 ? 2 : 1;
      for (let row=0; row*17+20 < h; row++) for (let i=0;i<n;i++){ const wx = x+6+i*13, wy = y-h+7+row*17, on = lit && (Math.floor(x*3+y+i*5+row*7)%5) < 3;
        if (on){ c.fillStyle = alpha(lit,.28); c.fillRect(wx-2.5,wy-2.5,11,13) }
        c.fillStyle = on ? lit : col; c.fillRect(wx,wy,6,8); if (!on){ c.fillStyle = darken(col,.25); c.fillRect(wx+3,wy,3,8) } }
      if (h > 24){ box(c, x+w*.42, y-11, 8, 14, 3, on2(x) ? lit : darken(col,.12)) } });
    const on2 = x => lit && Math.floor(x)%3===0;
    const hy = (x,f) => Y - wave(x,S.seed)*f;
    // edificio principal en lo alto
    let top = 0; for (let x=60;x<700;x+=10) if (wave(x,S.seed) > wave(top,S.seed)) top = x;
    for (let i=0;i<9;i++){ const x = r()*TILE; tree(x, hy(x,.95), .8+r()*.5) }
    add(top-40,90,(c,x) => { x += 40; const y = hy(top,.92), wl = T('#fdf9f0'), sh = T('#d0d9e2'), bl = T('#2f7fc0'), st = T('#dcc39b'), sd = T('#b99a74');
      if (S.feat==='iglesia'){ c.fillStyle = wl; c.fillRect(x-24,y-32,44,40); c.fillStyle = sh; c.fillRect(x+6,y-32,14,40); c.beginPath(); c.arc(x-2,y-31,18,Math.PI,0); c.fillStyle = bl; c.fill(); c.fillStyle = lighten(bl,.3); c.beginPath(); c.arc(x-6,y-34,9,Math.PI*.9,Math.PI*1.6); c.lineTo(x-6,y-34); c.fill(); c.fillStyle = wl; c.fillRect(x-24,y-32,44,5); c.fillRect(x-3.5,y-56,3,10);
        c.fillStyle = wl; c.fillRect(x+20,y-58,16,66); c.fillStyle = sh; c.fillRect(x+30,y-58,6,66); box(c,x+24,y-52,7,13,3.5,lit||T('#5b7f96')); c.beginPath(); c.arc(x+28,y-58,8,Math.PI,0); c.fillStyle = bl; c.fill(); box(c,x-12,y-14,10,20,5,lit||bl) }
      else if (S.feat==='castillo'){ c.fillStyle = st; c.fillRect(x-34,y-34,70,42); c.fillStyle = sd; c.fillRect(x+14,y-34,22,42); for (let i=0;i<6;i++){ c.fillStyle = i>3?sd:st; c.fillRect(x-34+i*12.4,y-41,8,8) }
        c.fillStyle = st; c.fillRect(x-8,y-64,24,70); c.fillStyle = sd; c.fillRect(x+7,y-64,9,70); for (let i=0;i<3;i++){ c.fillStyle = i>1?sd:st; c.fillRect(x-10+i*10,y-71,7,8) } box(c,x-2,y-54,6,11,3,lit||T('#6b5344')); box(c,x-24,y-20,6,11,3,lit||T('#6b5344')); c.fillStyle = T('#7b5a44'); c.fillRect(x+3,y-90,2,20); poly(c,[[x+5,y-90],[x+20,y-85],[x+5,y-80]],T('#e8473f')) }
      else { c.fillStyle = wl; poly(c,[[x-15,y+6],[x-11,y-42],[x+11,y-42],[x+15,y+6]],wl); poly(c,[[x+4,y+6],[x+4,y-42],[x+11,y-42],[x+15,y+6]],sh); poly(c,[[x-14,y-41],[x,y-60],[x+14,y-41]],T('#a8684a')); box(c,x-5,y-10,9,16,4,lit||bl); box(c,x-4,y-32,6,8,3,lit||bl);
        c.save(); c.translate(x,y-42); c.rotate(.5); for (let i=0;i<4;i++){ c.rotate(TAU/4); c.fillStyle = T('#8a6248'); c.fillRect(-1.2,0,2.4,36); c.fillStyle = T('#fff3dc'); c.fillRect(1.5,8,8,27); c.fillStyle = T('#d9c8ae'); c.fillRect(1.5,17,8,1.5); c.fillRect(1.5,26,8,1.5) } c.restore(); dot(c,x,y-42,3,T('#5e4436')) } });
    for (const f of [.74,.52,.3,.1]) for (let x = r()*24; x < TILE-14;){ const w = 22+r()*20;
      if (r() < S.dens*(f===.1 ? 1 : .86)) house(x, hy(x+w/2,f)+2, w, 22+r()*20, r()<.42?1:r()<.3?2:0); else if (r()<.6) tree(x+w/2, hy(x+w/2,f)+4, .7+r()*.5);
      x += w+2+r()*8 }
    for (const [x,w,f] of items){ f(c,x); if (x+w > TILE) f(c,x-TILE); if (x < 0) f(c,x+TILE) }
    // muelle
    c.fillStyle = T('#e9d6b0'); c.fillRect(0,Y-7,TILE,9); c.fillStyle = T('#b79a78'); c.fillRect(0,Y+1,TILE,9);
    c.fillStyle = T('#8f7860'); for (let x=8;x<TILE;x+=38) c.fillRect(x,Y+1,5,12);
    for (let i=0;i<7;i++){ const x = 40+i*104+r()*40, k = T(['#e8473f','#2f7fc0','#ffc13b','#2f9f97'][i%4]);
      c.fillStyle = T('#7b5a44'); c.fillRect(x+15,Y-26,2,32); c.beginPath(); c.moveTo(x,Y+3); c.quadraticCurveTo(x+17,Y+8,x+36,Y+1); c.quadraticCurveTo(x+33,Y+15,x+18,Y+15); c.quadraticCurveTo(x+4,Y+15,x,Y+3); c.fillStyle = k; c.fill(); c.strokeStyle = T('#fff7ea'); c.lineWidth = 2; c.beginPath(); c.moveTo(x+1,Y+4); c.quadraticCurveTo(x+17,Y+9,x+35,Y+2); c.stroke() }
    if (S.fair) for (let i=0;i<4;i++){ const x0 = i*190, cs = ['#ffd45e','#ff7d5c','#7fe0c8','#fff0c0']; c.strokeStyle = '#2c2742'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x0,Y-62); c.quadraticCurveTo(x0+95,Y-20,x0+190,Y-62); c.stroke(); for (let k=0;k<11;k++){ const t = (k+.5)/11, y = Y-62+84*t*(1-t); dot(c,x0+190*t,y+3,6,alpha(cs[k%4],.25)); dot(c,x0+190*t,y+3,3,cs[k%4]) } }
  }
  function cloud(c, S, v){ // 170 x 70
    const b = [[[40,44,20],[70,32,26],[102,36,22],[128,46,16]],[[34,46,16],[60,38,20],[92,26,24],[122,42,20]],[[46,46,16],[78,38,22],[112,44,18]]][v];
    const lay = (dy,k,s) => { c.fillStyle = k; for (const [x,y,r] of b) { c.beginPath(); c.arc(x,y+dy+6,r*s,0,TAU); c.fill() } };
    c.save(); c.beginPath(); c.rect(0,0,170,64); c.clip(); lay(0,S.cs,1); lay(-5,S.cloud,.93); c.restore();
  }
  function boat(c, S){ // 70 x 80
    const T = k => mix(k, S.tint[0], S.tint[1]*.7);
    c.fillStyle = T('#7b5a44'); c.fillRect(33,6,3,58); poly(c,[[37,8],[62,52],[37,54]],T('#fffaf0')); poly(c,[[37,30],[50,31],[62,52],[37,54]],T('#e4e6e2')); poly(c,[[31,14],[31,54],[12,54]],T('#ff8a5c'));
    c.beginPath(); c.moveTo(6,58); c.lineTo(66,58); c.quadraticCurveTo(60,74,48,74); c.lineTo(20,74); c.quadraticCurveTo(10,72,6,58); c.fillStyle = T('#24608f'); c.fill(); c.fillStyle = T('#fffaf0'); c.fillRect(6,57,60,4);
  }

  /* ---------- Obstáculos (100 x 470, centro x=50) ---------- */
  function cyl(c, y, h, w0, w1, col){ // tramo de torre con luz a la izquierda y sombra a la derecha
    const q = (a,b,k) => poly(c,[[50-w0+2*w0*a,y],[50-w0+2*w0*b,y],[50-w1+2*w1*b,y+h],[50-w1+2*w1*a,y+h]],k);
    q(0,1,col); q(.68,1,mix(col,'#2a2350',.24)); q(.88,1,mix(col,'#2a2350',.38)); q(.08,.2,lighten(col,.45));
  }
  function tower(c, S, L){
    const [a,b] = S.tc, n = S.night, k = x => n===1 ? mix(x,'#1c2550',.22) : n ? mix(x,'#4a5b68',.15) : x, A = k(a), B = k(b), dk = k('#34405c'), win = n ? '#ffd676' : '#3c5b78';
    if (S.tw===0){
      for (let i=0;i<10;i++) cyl(c, 44+i*44, 45, 23+i*.6, 23.6+i*.6, i%2 ? B : A);
      for (const y of [104,192,280]){ box(c,44,y,11,17,5.5,darken(A,.35)); box(c,45.5,y+2,8,14,4,win) }
      box(c,34,12,32,26,3,n?'#fff0b0':'#bfe6ef'); c.fillStyle = n?'#ffd257':'#e9fbff'; c.fillRect(38,14,7,22); c.fillStyle = dk; for (const x of [34,48.5,63]) c.fillRect(x,12,3,26);
      c.beginPath(); c.moveTo(31,14); c.quadraticCurveTo(50,-10,69,14); c.closePath(); c.fillStyle = A; c.fill(); c.beginPath(); c.moveTo(50,2); c.quadraticCurveTo(62,4,69,14); c.lineTo(56,14); c.closePath(); c.fillStyle = darken(A,.25); c.fill(); dot(c,50,2.5,3.5,dk);
      c.fillStyle = dk; c.fillRect(20,28,60,3); for (let x=20;x<=78;x+=9.5) c.fillRect(x,28,2.4,12); box(c,18,37,64,8,3,B); c.fillStyle = mix(B,'#2a2350',.25); c.fillRect(60,37,20,8); poly(c,[[24,45],[76,45],[71,53],[29,53]],mix(A,'#2a2350',.45));
    } else if (S.tw===1){
      cyl(c,12,458,23,29,A);
      c.strokeStyle = alpha(darken(A,.45),.4); c.lineWidth = 1.5; for (let i=0;i<30;i++){ const y = 26+i*15, w = 23+(y-12)*.013; c.beginPath(); c.moveTo(50-w,y); c.lineTo(50+w,y); for (let j=0;j<4;j++){ const x = 50-w+((i%2?.12:.25)+j*.25)*2*w; if (x < 49+w){ c.moveTo(x,y); c.lineTo(x,y+15) } } c.stroke() }
      for (const y of [42,130,218,306,394]) cyl(c,y,30,23.4+y*.013,23.8+y*.013,B);
      box(c,22,0,56,17,5,B); c.save(); rr0(c,22,0,56,17,5); c.clip(); c.fillStyle = mix(B,'#2a2350',.28); c.fillRect(61,0,20,17); c.restore(); c.fillStyle = darken(A,.6); c.fillRect(29,3,42,5); box(c,25,16,50,7,2,mix(A,'#2a2350',.3));
    } else {
      cyl(c,28,442,23,25,B);
      c.beginPath(); c.moveTo(27,30); c.bezierCurveTo(27,8,42,6,50,0); c.bezierCurveTo(58,6,73,8,73,30); c.fillStyle = A; c.fill(); c.beginPath(); c.moveTo(56,30); c.bezierCurveTo(62,14,54,6,50,0); c.bezierCurveTo(58,6,73,8,73,30); c.fillStyle = darken(A,.26); c.fill(); c.strokeStyle = lighten(A,.45); c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(33,25); c.quadraticCurveTo(35,14,43,10); c.stroke();
      box(c,20,28,60,8,3,B); c.fillStyle = mix(B,'#2a2350',.25); c.fillRect(60,28,18,8); box(c,38,44,24,38,12,mix(A,'#1a2340',.55)); c.beginPath(); c.moveTo(42,72); c.quadraticCurveTo(44,54,50,54); c.quadraticCurveTo(56,54,58,72); c.fillStyle = '#e8b04a'; c.fill(); dot(c,50,73,3,'#a9742a'); box(c,22,92,56,7,2,A);
      for (const y of [190,290,390]) cyl(c,y,10,25,25,A); for (const y of [124,226,326]){ box(c,43,y,14,24,7,A); box(c,45,y+3,10,20,5,win) }
    }
  }
  function strand(c, S){ // cuelga: el final está en y=SL
    const [a,b] = S.tc, n = S.night, k = x => n===1 && !S.top ? mix(x,'#1c2550',.22) : x, A = k(a), B = k(b);
    c.fillStyle = '#6d4f3a'; c.fillRect(46.5,0,7,SL-30); c.fillStyle = '#a58058'; c.fillRect(46.5,0,2.5,SL-30);
    if (S.top){ const cs = [a,'#ffc13b','#2f9f97','#f4e6d8'];
      for (let i=0;i<13;i++){ const y = SL-52*(i+1), col = cs[i%4]; box(c,40,y+1,20,7,2,'#4a2f3a'); box(c,40,y+44,20,7,2,'#4a2f3a');
        c.save(); c.beginPath(); c.ellipse(50,y+26,25.5,21,0,0,TAU); c.clip(); c.fillStyle = col; c.fillRect(20,y,60,52); c.fillStyle = mix(col,'#2a2350',.28); c.fillRect(66,y,14,52); c.fillStyle = alpha('#fff3b8',.75); c.beginPath(); c.ellipse(45,y+27,12,15,0,0,TAU); c.fill(); c.strokeStyle = alpha(darken(col,.5),.35); c.lineWidth = 1.6; for (const d of [-13,-6.5,0,6.5,13]){ c.beginPath(); c.moveTo(22,y+26+d); c.quadraticCurveTo(50,y+30+d,78,y+26+d); c.stroke() } c.restore() }
    } else for (let i=0;i<14;i++){ const y = SL-47*(i+1)+(i?-3:0), hh = i?44:50, col = i%2 ? B : A;
      c.save(); c.beginPath(); if (i) { Arcade.rr(c,24.5,y,51,hh,13) } else { c.moveTo(24,y+14); c.quadraticCurveTo(24,y,38,y); c.lineTo(62,y); c.quadraticCurveTo(76,y,76,y+14); c.quadraticCurveTo(76,y+31,65,y+42); c.quadraticCurveTo(57,y+hh,50,y+hh); c.quadraticCurveTo(43,y+hh,35,y+42); c.quadraticCurveTo(24,y+31,24,y+14) } c.clip();
      c.fillStyle = col; c.fillRect(20,y,60,hh); c.fillStyle = mix(col,'#2a2350',.22); c.fillRect(61,y,20,hh); c.fillStyle = mix(col,'#2a2350',.36); c.fillRect(71,y,10,hh); box(c,29,y+7,6,hh-(i?16:26),3,lighten(col,.55));
      c.fillStyle = i%2 ? A : B; c.fillRect(20,y+hh/2-4,60,8); c.fillStyle = alpha('#2a2350',.24); c.fillRect(61,y+hh/2-4,20,8); c.restore() }
  }
  function orange(c){ dot(c,16,18,11.5,'#c95a10'); dot(c,16,17.6,10.6,'#f58a1f'); dot(c,14.4,15.8,7.8,'#ffab3d'); c.fillStyle = '#ffe0a0'; c.beginPath(); c.ellipse(11.5,12.6,3.2,2,-.7,0,TAU); c.fill(); c.fillStyle = '#2f8a4a'; c.beginPath(); c.ellipse(21,6.5,7,3.2,-.5,0,TAU); c.fill(); c.fillStyle = '#56b45e'; c.beginPath(); c.ellipse(20,5.8,5.4,1.8,-.5,0,TAU); c.fill(); c.fillStyle = '#6b4a2c'; c.fillRect(15,4.5,2.4,4) }
  function ringArc(c, rx, ry, w, a0, a1){ // flotador en perspectiva
    c.lineCap = 'butt'; c.lineWidth = w+2.4; c.strokeStyle = '#8f2430'; c.beginPath(); c.ellipse(0,0,rx,ry,0,a0,a1); c.stroke();
    for (let i=0;i<8;i++){ const s = i*TAU/8, e = s+TAU/8+.02; const p = Math.max(s,a0), q = Math.min(e,a1); if (q<=p) continue; c.lineWidth = w; c.strokeStyle = i%2 ? '#fff7ea' : '#ee4d45'; c.beginPath(); c.ellipse(0,0,rx,ry,0,p,q); c.stroke() }
    c.lineWidth = w*.22; c.strokeStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(0,-w*.22,rx,ry,0,a0,a1); c.stroke();
  }

  /* ---------- El pájaro ---------- */
  function wingShape(c, back){
    c.beginPath(); c.moveTo(5,-4); c.bezierCurveTo(-2,-10,-16,-9,-23,-3); c.quadraticCurveTo(-22,1,-17,1.5); c.quadraticCurveTo(-18,5,-12,5.5); c.quadraticCurveTo(-11,9,-5,8); c.bezierCurveTo(3,8,8,2,5,-4);
    c.fillStyle = back ? '#c97f0c' : '#b9690a'; c.fill(); if (back) return;
    c.save(); c.translate(-.4,-.9); c.scale(.88,.84); c.beginPath(); c.moveTo(5,-4); c.bezierCurveTo(-2,-10,-16,-9,-23,-3); c.quadraticCurveTo(-22,1,-17,1.5); c.quadraticCurveTo(-18,5,-12,5.5); c.quadraticCurveTo(-11,9,-5,8); c.bezierCurveTo(3,8,8,2,5,-4); c.fillStyle = '#ffe58a'; c.fill();
    c.strokeStyle = '#eeb02c'; c.lineWidth = 1.8; c.lineCap = 'round'; c.beginPath(); c.moveTo(-15,-1.5); c.lineTo(-6,-1.5); c.moveTo(-10,3); c.lineTo(-3,2); c.stroke(); c.restore();
  }
  function bird(c, b){ // b: x,y,ang,wing,sx,sy,blink,dead,look,t,ring,mouth
    c.save(); c.translate(b.x,b.y); c.rotate(b.ang); c.scale(b.sx*1.08,b.sy*1.08); c.lineJoin = 'round';
    if (b.ring){ c.save(); c.translate(-1,11.5); ringArc(c,21.5,7.5,7,Math.PI,TAU); c.restore() }
    // cola
    for (const [a,k] of [[.32,'#c97f0c'],[-.02,'#e39a12'],[-.36,'#f7b81f']]){ c.save(); c.translate(-13,3); c.rotate(a+Math.sin(b.t*9)*.05); c.fillStyle = k; c.beginPath(); c.ellipse(-8,0,9,3.6,0,0,TAU); c.fill(); c.restore() }
    c.save(); c.translate(-1,-1); c.rotate(b.wing*.9+.15); c.scale(.9,.9); wingShape(c,true); c.restore();
    // pañuelo al viento
    const f = i => Math.sin(b.t*15-i*1.1)*(1+i*.9);
    for (const [o,k] of [[4,'#b8302f'],[0,'#e8473f']]){ c.strokeStyle = k; c.lineWidth = 5.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(-12,10); c.quadraticCurveTo(-19,10+o+f(1),-25,9+o*1.3+f(2)); c.quadraticCurveTo(-29,8+o*1.5+f(3),-33,10+o*1.8+f(3.6)); c.stroke() }
    // penacho
    for (const [x,a,l] of [[-5,-.95,8],[-1,-.5,11],[3,-.05,8.5]]){ c.save(); c.translate(x,-14); c.rotate(a+clamp(b.look*.25,-.3,.3)+Math.sin(b.t*12+x)*.06); c.fillStyle = '#c97f0c'; c.beginPath(); c.ellipse(0,-l*.45,3.6,l*.72,0,0,TAU); c.fill(); c.fillStyle = '#ffd549'; c.beginPath(); c.ellipse(-.4,-l*.42,2.3,l*.58,0,0,TAU); c.fill(); c.restore() }
    // cuerpo
    dot(c,0,0,18.2,'#b9690a'); dot(c,0,0,16.8,'#f2a312');
    c.save(); c.beginPath(); c.arc(0,0,16.8,0,TAU); c.clip(); dot(c,-1.8,-3,16.6,'#ffc928'); c.fillStyle = '#fff0c4'; c.beginPath(); c.ellipse(9,10,13,9.5,-.35,0,TAU); c.fill(); c.fillStyle = '#ffe37a'; c.beginPath(); c.ellipse(-6,-10.5,6.5,3.2,-.55,0,TAU); c.fill();
    c.strokeStyle = '#b8302f'; c.lineWidth = 7; c.beginPath(); c.moveTo(-18,8.5); c.quadraticCurveTo(-2,17,18,10.5); c.stroke(); c.strokeStyle = '#ee5148'; c.lineWidth = 4.6; c.beginPath(); c.moveTo(-18,8); c.quadraticCurveTo(-2,16.3,18,10); c.stroke(); c.fillStyle = '#fff3e0'; for (const [x,y] of [[-9.5,10.6],[-1.5,13],[7,12.7]]) dot(c,x,y,1.25,'#fff3e0'); c.restore();
    dot(c,-13.2,9.2,3.7,'#e8473f'); dot(c,-13.9,8.4,1.6,'#ff8a7a');
    // pico
    const m = b.mouth; if (m > .05){ poly(c,[[14,3],[24,5+m*2],[16,9+m*3]],'#8f2430') }
    c.beginPath(); c.moveTo(13,4.5); c.quadraticCurveTo(21,5.5+m*4,23,5.6+m*5); c.quadraticCurveTo(18,11+m*4,13,8.6); c.closePath(); c.fillStyle = '#d4581c'; c.fill();
    c.beginPath(); c.moveTo(12.6,-1.5); c.quadraticCurveTo(23,-2,28,5-m*1.5); c.quadraticCurveTo(20,7-m,12.8,5.6); c.closePath(); c.fillStyle = '#ff8b2e'; c.fill(); c.strokeStyle = '#ffc07a'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(15.5,.6); c.quadraticCurveTo(20,.6,23,2.6); c.stroke();
    dot(c,1.5,5,3.1,'rgba(255,110,90,.55)');
    // ojos
    const lx = 1.7, ly = clamp(b.look*2.2,-2,2.2);
    if (b.dead){ for (const [x,r] of [[13.2,4.9],[5,6.5]]){ dot(c,x,-5,r+1,'#b9690a'); dot(c,x,-5,r,'#fff') } c.strokeStyle = '#3a2413'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); for (const [x,s] of [[5,2.8],[14.4,1.7]]){ c.moveTo(x-s,-5-s); c.lineTo(x+s,-5+s); c.moveTo(x+s,-5-s); c.lineTo(x-s,-5+s) } c.stroke() }
    else { for (const [x,y,r,p] of [[13.2,-5.2,4.9,2.7],[5,-5,6.5,3.7]]){ dot(c,x,y,r+1,'#b9690a'); dot(c,x,y,r,'#fff'); if (b.blink < .5){ dot(c,x+lx*r/6.5,y+ly*r/6.5,p,'#2b1a10'); dot(c,x+lx*r/6.5-p*.35,y+ly*r/6.5-p*.4,p*.38,'#fff') }
        if (b.blink > .05){ c.save(); c.beginPath(); c.arc(x,y,r+.4,0,TAU); c.clip(); c.fillStyle = '#ffc928'; c.fillRect(x-r-1,y-r-1,r*2+2,(r*2+2)*b.blink); c.restore(); if (b.blink > .8){ c.strokeStyle = '#8a4d08'; c.lineWidth = 1.8; c.beginPath(); c.arc(x,y-1,r*.75,.4,2.7); c.stroke() } } } }
    c.save(); c.translate(-4,3); c.rotate(b.wing); wingShape(c,false); c.restore();
    if (b.ring){ c.save(); c.translate(-1,11.5); ringArc(c,21.5,7.5,7,0,Math.PI); c.restore() }
    c.restore();
  }

  /* ---------- Música: paseo marinero en sol ---------- */
  const E = s => s.replace(/\|/g,' ').trim().split(/\s+/).map(n => n==='.' ? '. .' : n==='-' ? '- -' : n+' -').join(' ');
  const CH = {G:'G3+B3+D4',Em:'G3+B3+E4',C:'G3+C4+E4',D:'F#3+A3+D4',Am:'A3+C4+E4',Bm:'F#3+B3+D4'}, BS = {G:['G2','D3'],Em:['E2','B2'],C:['C3','G2'],D:['D3','A2'],Am:['A2','E3'],Bm:['B2','F#3']}, AR = {G:'G4 B4 D5',Em:'E4 G4 B4',C:'E4 G4 C5',D:'F#4 A4 D5',Am:'E4 A4 C5',Bm:'F#4 B4 D5'};
  const PRG = 'G Em C D G Em Am D C D Bm Em Am D G G'.split(' ');
  const song = {bpm:112, swing:.14, tracks:[
    {w:'triangle', v:.17, len:.9, seq:E(`B4 . D5 B4 G4 - A4 B4 | G4 - E4 . G4 B4 A4 G4 | E4 . G4 C5 E5 - D5 C5 | D5 - A4 - F#4 . A4 . | B4 . D5 G5 F#5 - D5 B4 | E5 - B4 . G4 B4 E5 . | C5 . E5 C5 A4 - B4 C5 | A4 - - . D5 E5 F#5 . |
      G5 - E5 . C5 . E5 G5 | F#5 - D5 . A4 . D5 F#5 | D5 . B4 . F#5 - E5 D5 | E5 - - - B4 . E5 . | C5 B4 A4 . E5 - C5 A4 | B4 A4 F#4 . D5 - C5 A4 | G4 - B4 - D5 - B4 - | G4 - - . . . D5 .`)},
    {w:'square', v:.035, len:.5, lp:1500, seq:E(PRG.map(k => `. ${CH[k]} . ${CH[k]} . ${CH[k]} ${CH[k]} .`).join(' '))},
    {w:'triangle', v:.2, len:.8, seq:E(PRG.map(k => `${BS[k][0]} - . ${BS[k][0]} ${BS[k][1]} - . .`).join(' '))},
    {w:'sine', v:.055, len:1.6, seq:PRG.map(k => { const [a,b,d] = AR[k].split(' '); return `${a} . ${b} . ${d} . ${b} . ${a} . ${b} . ${d} . ${b} .` }).join(' ')}
  ], drums:{k:'x.....x.x.......|x.....x.x..x....', s:'....x.......x...|....x.......x..x', h:'x.xxx.x.x.xxx.x.'}};

  Arcade.add({
    id:'flappy', name:'Flappy', w:360, h:H, color:'#ffc928', world:'#1f8db4',
    tagline:'Aletea entre faros y boyas por toda la costa, llueva o haga sol.',
    how:[['Espacio, ↑ o toque','Aletear'],['Naranjas','+2 puntos cada una'],['Flotador','Perdona un choque'],['Cada 10 torres','Sube el nivel y cambia el lugar']],
    levels:'libre', levelNames:n => stage(n).n, scoreName:'Puntos',
    trophies:[
      {id:'grumete', name:'Grumete', desc:'Pasa 10 torres en una partida'},
      {id:'cesta', name:'Zumo del bueno', desc:'Coge 10 naranjas en una partida'},
      {id:'flotador', name:'Salvado por el flotador', desc:'Choca con el flotador puesto y pasa 5 torres más'},
      {id:'tormenta', name:'Lobo de mar', desc:'Pasa 40 torres en una partida'},
      {id:'capitan', name:'Vuelta a la costa', desc:'Pasa 80 torres en una partida'}],
    song, demoLevel:1,
    // en vertical el campo de juego sigue midiendo 540: lo que sobra es cielo arriba y mar abajo
    view:a => a < 360/H ? {w:360, h:Math.round(Math.min(783, 360/a))} : {w:Math.round(clamp(H*a, 360, 860)), h:H},
    create(h){
      const fx = h.fx, rr = Arcade.rr;
      return {
        W:360, H,
        get oy(){ return Math.round((this.H-H)*.6) },
        get bx(){ return Math.round(clamp(this.W*.27, 96, 220)) },
        start(level){
          Object.assign(this, {y:236, v:0, t:0, scroll:0, towers:[], made:0, passed:0, from:level, sp:this.speed(level), fruits:0, ring:false, safe:0, savedAt:-1, dead:false, hover:1.3, flapT:9, sq:0, sqv:0, blinkT:2, blink:0, ang:0, wind:null, nextWind:0, prevStage:null, fade:1, near:0, splash:false, boltT:3, bolt:0, bt:0, lastFlap:1, mouth:0, best0:h.best, beaten:false, sinceRing:0});
          this.fill();
        },
        speed:L => Math.min(262, 150+(L-1)*12),
        gapTop(p,t=this.t){ return p.gy + (p.amp ? Math.sin(t*1.55+p.ph)*p.amp : 0) - this.br(p,t)/2 },
        gapBot(p,t=this.t){ return p.gy + (p.amp ? Math.sin(t*1.55+p.ph)*p.amp : 0) + p.gap + this.br(p,t)/2 },
        br:(p,t) => p.br ? Math.sin(t*2+p.ph)*p.br : 0,
        fill(){
          for (;;){
            const T = this.towers, last = T[T.length-1], n = this.made, L = this.from + Math.floor(n/10);
            if (last && last.x > this.W+80) return;
            const sp = this.speed(L), iv = Math.max(1.14, 1.5-(L-1)*.05), twin = L >= 7 && n%5===3 && last;
            const gap = n===0 ? 200 : Math.max(118, 160-(L-1)*6) + (n<3 ? 22-n*7 : 0) + (L>5 && h.rnd()<.2 ? 14 : 0);
            const amp = twin || L < 3 ? 0 : h.rnd() < .35+L*.05 ? Math.min(46, 12+(L-2)*8) : 0, br = !amp && !twin && L >= 6 && h.rnd()<.4 ? 13 : 0;
            const x = last ? last.x + (twin ? 128 : sp*iv) : this.bx + (this.W > 600 ? 360 : 330);
            const lo = 58+amp, hi = SEA-74-gap-amp, prev = last ? last.gy+last.gap/2 : 246;
            let mid = n===0 ? 246 : lo+h.rnd()*(hi-lo)+gap/2;
            const reach = twin ? 40 : n<4 ? 90 : 185; mid = clamp(clamp(mid, prev-reach, prev+reach), lo+gap/2, hi+gap/2);
            const p = {x, gy:mid-gap/2, gap, amp, br, ph:h.rnd()*TAU, n, L, S:stage(L), done:false, item:null, in:0};
            this.sinceRing++;
            if (n > 1 && !twin){
              const gx = x-(last ? (x-last.x)/2 : 100);
              if (this.sinceRing > 13 && h.rnd()<.4){ p.item = {k:'ring', x:gx, y:clamp((prev+mid)/2+(h.rnd()-.5)*60, 90, 400)}; this.sinceRing = 0 }
              else if (h.rnd() < .4+Math.min(.2,L*.03)){ const up = h.rnd()<.5, risk = L > 1 && h.rnd()<.55;
                p.item = risk ? {k:'fruit', x, tower:true, up} : {k:'fruit', x:gx, y:clamp((prev+mid)/2+(up?-1:1)*(30+h.rnd()*45), 60, 420)} }
            }
            T.push(p); this.made++;
          }
        },
        itemY(p,t=this.t){ const i = p.item; return i.tower ? (i.up ? this.gapTop(p,t)+27 : this.gapBot(p,t)-27) : i.y + Math.sin(t*3+p.ph)*4 },
        gust(t=this.t){ const w = this.wind; if (!w) return 0; const u = t-w.at-1; return u < 0 || u > w.dur ? 0 : w.dir*340*Math.min(1, u*4, (w.dur-u)*4) },
        input(a){ if (a==='action'||a==='up'||a==='rot') this.flap() },
        pointer(e){ if (e.type==='down') this.flap() },
        flap(){
          if (this.dead) return; this.hover = 0; this.v = FLAP; this.flapT = 0; this.sqv = 5.5; this.lastFlap = 0;
          h.sfx('flap',{pitch:.94+Math.random()*.12});
          fx.burst(this.bx-10, this.y+12, {n:3, colors:['#ffffff','#fff3c4'], speed:70, size:5, life:.35, gravity:60, shape:'dot', angle:Math.PI*.7, spread:.8});
        },
        anim(dt){ // detalles que no afectan a las reglas
          this.flapT += dt; this.sqv += (-this.sq*260-this.sqv*15)*dt; this.sq += this.sqv*dt;
          this.blinkT -= dt; if (this.blinkT < 0){ this.blinkT = 1.6+Math.random()*2.8 } this.blink = this.blinkT < .14 ? Math.sin(this.blinkT/.14*Math.PI) : 0;
          this.mouth = Math.max(0, this.mouth-dt*3); if (this.fade < 1) this.fade = Math.min(1, this.fade+dt/1.8);
        },
        update(dt){
          this.t += dt; this.anim(dt); this.safe = Math.max(0, this.safe-dt); this.lastFlap += dt;
          this.sp += (this.speed(this.level)-this.sp)*Math.min(1,dt*1.5); const mv = this.sp*dt; this.scroll += mv;
          if (this.hover > 0){ this.hover -= dt; this.y = 236+Math.sin(this.t*4.5)*7; this.v = Math.cos(this.t*4.5)*30; if (this.flapT > .42) this.flapT = 0; if (this.hover <= 0) this.v = -170 }
          else { this.v = Math.min(560, this.v+(GRAV+this.gust())*dt); this.y += this.v*dt }
          if (this.y < 6){ this.y = 6; this.v = Math.max(this.v, 0) }
          this.ang += (clamp(this.v/620,-.42,1.05)-this.ang)*Math.min(1,dt*(this.v<0?18:9));
          // viento: avisa un segundo antes de soplar
          if (this.level >= 5){ if (!this.nextWind) this.nextWind = this.t+4; if (!this.wind && this.t > this.nextWind){ this.wind = {at:this.t, dur:1.5, dir:h.rnd()<.5?-1:1}; h.noise({f:500,to:1300,d:1.1,v:.1}) }
            if (this.wind && this.t > this.wind.at+1+this.wind.dur){ this.wind = null; this.nextWind = this.t+4+h.rnd()*4 } }
          if (stage(this.level).rain){ this.boltT -= dt; this.bolt = Math.max(0,this.bolt-dt*2.4); if (this.boltT < 0){ this.boltT = 5+Math.random()*5; this.bolt = 1; h.noise({f:300,to:70,d:1.2,v:.25,type:'lowpass',at:.35}) } } else this.bolt = 0;
          if (stage(this.level).fair && Math.random() < dt*.8) fx.burst(this.W*(.2+Math.random()*.75), 50+Math.random()*120, {n:22, colors:[['#ffd45e','#fff0c0'],['#ff7d5c','#ffd45e'],['#7fe0c8','#e6fff6']][Math.floor(Math.random()*3)], speed:105, size:4.5, life:1, gravity:60, shape:'dot'});
          const X = this.bx; this.near = 0;
          for (const p of this.towers){
            p.x -= mv; const it = p.item;
            if (it){ it.x -= mv; const iy = this.itemY(p); if (Math.hypot(it.x-X, iy-this.y) < (it.k==='ring' ? 32 : 28)) this.take(p, iy) }
            if (!p.done && p.x+HALF < X-R){ p.done = true; this.pass(p) }
          }
          while (this.towers.length && this.towers[0].x < -70) this.towers.shift();
          this.fill();
          if (this.y+R > SEA){ if (this.saved()) { this.y = SEA-R; this.v = -520; this.splashAt(X) } else return this.die(true) }
          if (!this.safe) for (const p of this.towers) if (this.touch(p, X, this.y, this.t, R)){ if (this.saved()) this.v = -260; else return this.die(false); break }
        },
        touch(p, X, y, t, r, px=p.x){
          const dx = Math.abs(px-X); if (dx > HALF+r) return false;
          const a = this.gapTop(p,t), b = this.gapBot(p,t), hitR = (hw,y0,y1) => { const ex = Math.max(0,dx-hw), ey = y < y0 ? y0-y : y > y1 ? y-y1 : 0; return ex*ex+ey*ey < r*r };
          const [cw,ch] = CAP[p.S.tw];
          return hitR(24,-200,a-14) || hitR(15,a-14,a-2) || (ch && hitR(cw,b+4,b+ch)) || hitR(HALF-1, b+ch+(ch?2:1), 900);
        },
        pass(p){
          this.passed++; this.score++; h.sfx('tick',{pitch:.8+(this.passed%10)*.06}); h.tone({f:520+(this.passed%10)*45,d:.09,w:'triangle',v:.13});
          const c = this.passed; if (c===10) h.trophy('grumete'); if (c===40) h.trophy('tormenta'); if (c===80) h.trophy('capitan'); if (this.savedAt >= 0 && c-this.savedAt===5) h.trophy('flotador');
          if (!this.beaten && this.best0 > 5 && this.score > this.best0){ this.beaten = true; fx.text(this.bx+30, this.y-40, '¡Récord!', {color:'#ffc928',size:18,stroke:'#5a2a10',life:1.4}); h.sfx('clear') }
          if (c%10===0){ const n = this.from+c/10; this.prevStage = stage(this.level); this.fade = 0; this.level = n; h.levelUp(n); h.sfx('levelup'); h.tempo(Math.min(1.25, 1+(n-1)*.025)); this.mouth = 1;
            fx.burst(this.bx, this.y, {n:26, colors:['#ffc928','#ee5148','#fff7ea','#2f9f97'], speed:260, size:7, life:1.1, shape:'confetti'}) }
        },
        take(p, y){
          const it = p.item, x = it.x; p.item = null; this.mouth = 1;
          if (it.k==='fruit'){ this.score += 2; this.fruits++; h.sfx('coin'); fx.text(x, y-16, '+2', {color:'#ffb43d',size:17,stroke:'#6b2f0a'}); fx.burst(x,y,{n:10,colors:['#ffab3d','#ffe0a0','#56b45e'],speed:170,size:6,life:.5,shape:'dot'}); if (this.fruits===10) h.trophy('cesta') }
          else { this.ring = true; h.sfx('power'); h.buzz(20); fx.ring(x,y,{color:'#fff7ea',r:50,width:7}); fx.burst(x,y,{n:12,colors:['#ee4d45','#fff7ea'],speed:190,size:6,life:.5,shape:'dot'}) }
        },
        saved(){
          if (this.safe > 0) return true; if (!this.ring) return false;
          this.ring = false; this.safe = 1.7; this.savedAt = this.passed; h.sfx('pop'); h.sfx('hit'); h.buzz(60); fx.shake(6); fx.stop(70); fx.ring(this.bx,this.y,{color:'#ee4d45',r:60,width:8}); fx.burst(this.bx,this.y,{n:18,colors:['#ee4d45','#fff7ea'],speed:260,size:8,life:.7}); return true;
        },
        splashAt(x){ const S = stage(this.level); fx.burst(x, SEA+2, {n:26, colors:[S.foam, lighten(S.sea[0],.3)], speed:330, size:9, life:.8, gravity:900, shape:'dot', angle:-Math.PI/2, spread:1.3}); h.noise({f:1200,to:260,d:.4,v:.4}) },
        die(water){
          this.dead = true; this.wind = null; h.sfx('hit'); h.sfx('lose'); h.buzz(120); fx.shake(9); fx.stop(110);
          if (water){ this.splash = true; this.splashAt(this.bx) } else { this.v = -240; fx.burst(this.bx,this.y,{n:14,colors:['#ffc928','#ffe58a','#fff7ea'],speed:210,size:9,life:1,gravity:140,shape:'dot'}); fx.ring(this.bx,this.y,{color:'#fff7ea',r:44}) }
          h.over({title:water ? '¡Al agua!' : '¡Menudo golpe!', text:`Has llegado a ${stage(this.level).n}`, stats:[['Torres',this.passed],['Naranjas',this.fruits]]});
        },
        after(dt){
          this.t += dt; this.anim(dt);
          if (!this.splash){ this.v += GRAV*dt; this.y += this.v*dt; this.ang += dt*7; if (this.y > SEA+4){ this.splash = true; this.splashAt(this.bx) } }
          else { this.y = lerp(this.y, SEA-5+Math.sin(this.t*3)*3, Math.min(1,dt*5)); this.ang = lerp(this.ang%TAU, -.25+Math.sin(this.t*2.2)*.1, Math.min(1,dt*6)) }
        },
        hud(){ return [{k:'Torres',v:this.passed},{k:'Progreso',p:(this.passed%10)/10}] },

        /* ---------- Robot: busca un camino seguro simulando aleteos ---------- */
        bot(dt){
          this.bt -= dt; if (this.bt > 0) return; this.bt = .05;
          if (this.hover > .25) return;
          const X = this.bx, sp = this.sp, T = this.towers.filter(p => p.x+HALF+R+8 > X).slice(0,3), fail = new Set(), N = 30, D = .05, d = Arcade.STEP; let budget = 1500;
          const aim = t => { let tgt = 250; const px = sp*t;
            for (const p of T){ const x = p.x-px; if (x+HALF+4 < X) continue; const t2 = this.t+t+Math.max(0,(x-X)/sp); tgt = (this.gapTop(p,t2)+this.gapBot(p,t2))/2+15; const it = p.item;
              if (it){ const ix = it.x-px; if (ix > X-8 && (it.tower ? ix-X < 95 : ix-X < 150)) tgt = this.itemY(p,t2)+(it.tower ? (it.up ? 22 : 4) : 12) } break }
            return tgt };
          const ok = (y,v,i,since) => {
            if (i >= N) return true; if (--budget < 0) return true;
            const key = i*1e6+Math.round(y/3)*200+Math.round(v/30)+40; if (fail.has(key)) return false;
            const t = i*D, first = y > aim(t) && v > -90 && since > 1;
            for (const f of [first, !first]){ if (f && since < 2) continue; if (step(y,v,i,f,since)) { if (i===0) pick = f; return true } }
            fail.add(key); return false };
          let pick = false;
          const step = (y,v,i,f,since) => { if (f) v = FLAP; const a = GRAV+this.gust(this.t+i*D), ny = clamp(y+6*d*v+a*d*d*21, 6, 999), nv = Math.min(560, v+a*6*d), t = (i+1)*D;
            if (ny+R+6 > SEA) return false; const my = (y+ny)/2, mt = t-D/2;
            if (!this.safe || t > this.safe) for (const p of T) if (this.touch(p,X,ny,this.t+t,R+4,p.x-sp*t) || this.touch(p,X,my,this.t+mt,R+4,p.x-sp*mt)) return false;
            return ok(ny,nv,i+1,f?0:since+1) };
          if (!ok(this.y,this.v,0,this.lastFlap/D+.5)) pick = this.y > aim(0) && this.lastFlap > .1;
          if (pick) h.press('action');
        },

        /* ---------- Dibujo ---------- */
        layer(c, fn){ // funde la capa del lugar anterior con la del nuevo
          const S = stage(this.level), k = this.fade, a = c.globalAlpha;
          if (k < 1 && this.prevStage){ c.globalAlpha = a*Math.min(1,2-2*k); fn(this.prevStage); c.globalAlpha = a*Math.min(1,2*k); fn(S); c.globalAlpha = a } else fn(S);
        },
        draw(c){
          const W = this.W, t = this.t, X = this.bx, sc = this.scroll, S = stage(this.level), k = this.fade, o = this.prevStage || S, OY = this.oy, BOT = this.H-OY, MX = (a,b) => k < 1 ? mix(a,b,k) : b;
          fx.cam.y = -OY; c.save(); c.translate(0,OY);
          c.fillStyle = vgrad(c,-OY,410,MX(o.sky[0],S.sky[0]),MX(o.sky[1],S.sky[1]),MX(o.sky[2],S.sky[2])); c.fillRect(-10,-OY-10,W+20,this.H+20);
          this.layer(c, S => {
            const a0 = c.globalAlpha;
            if (S.stars){ c.fillStyle = '#fff6d8'; for (let i=0;i<46+OY*.2;i++){ const x = (i*.61803%1)*W, y = (i*.75488%1)*(255+OY)-OY; c.globalAlpha = a0*(.35+.5*Math.abs(Math.sin(t*1.3+i*2))); c.beginPath(); c.arc(x,y,i%7===0?1.9:1.1,0,TAU); c.fill() } c.globalAlpha = a0 }
            if (S.sun){ const [fx0,y,r,a,g] = S.sun, x = W*fx0; glow(c,x,y,r*4.6,g,.85); c.globalAlpha = a0*.4; dot(c,x,y,r*1.35+Math.sin(t*1.2)*1.5,g); c.globalAlpha = a0; dot(c,x,y,r,a) }
            if (S.moon){ const x = W*S.moon[0], [,y,r] = S.moon; glow(c,x,y,r*4,'#cfe0ff',.6); dot(c,x,y,r,'#fdf3d2'); dot(c,x-r*.3,y-r*.25,r*.2,'#e8d9ae'); dot(c,x+r*.32,y+r*.2,r*.26,'#e8d9ae'); dot(c,x-r*.15,y+r*.5,r*.14,'#e8d9ae') }
          });
          if (this.bolt > .5 && !h.calm()){ const x = W*(.35+(Math.floor(this.boltT*7)%5)*.13); c.save(); c.globalAlpha = (this.bolt-.5)*2; poly(c,[[x,60],[x+20,60],[x+8,130],[x+26,130],[x-14,250],[x-2,158],[x-18,158]],'#fff6cf'); c.restore() }
          this.layer(c, S => { if (S.rain) for (const [col,y,len,par,sp] of [['#64777f',104,150,.05,5],['#4b5c66',72,124,.09,9],['#34434d',38,170,.14,14]]){ // techo de nubarrones
              const o = (sc*par+t*sp)%len; c.fillStyle = col; c.fillRect(-10,-OY-10,W+20,OY+y+10); for (let x=-o-len;x<W+len;x+=len) for (const [dx,r0] of [[0,.3],[.34,.24],[.66,.34]]){ c.beginPath(); c.arc(x+dx*len,y-6,len*r0,0,TAU); c.fill() } }
            const n = S.rain ? 0 : 6, up = OY > 40 ? Math.round(OY/45) : 0, span = Math.max(W+190,720);
            for (let i=0;i<n+(n?up:0);i++){ const s = (S.rain?1.25:.62)+(i*37%5)*.13, x = (((i*span/n+(i*53%40)-sc*(.05+(i%3)*.025)-t*4)%span)+span)%span-180, y = i < n ? 26+(i*67)%180 : 12-OY+((i-n)*61)%(OY*.85); c.save(); c.translate(x,y); c.scale(s,s); sprite(c,`fl-cl-${S.seed}-${i%3}`,170,70,q => cloud(q,S,i%3)); c.restore() } });
          // lejanía y mar del fondo
          this.layer(c, S => { c.save(); const x0 = -((sc*.1)%760); for (let x=x0;x<W;x+=760){ c.save(); c.translate(x,404-180); c.scale(2,2); sprite(c,`fl-far-${S.seed}`,380,90,q => farTile(q,S)); c.restore() } c.restore() });
          c.fillStyle = vgrad(c,400,H,MX(o.sea[0],S.sea[0]),MX(o.sea[1],S.sea[1])); c.fillRect(-10,403,W+20,BOT-390);
          // gaviotas lejanas
          c.lineCap = 'round'; for (let i=0;i<4;i++){ if (S.rain) break; const x = ((i*260+90-t*(14+i*3)-sc*.12)%(W+120)+W+120)%(W+120)-60, y = 120+i*46+Math.sin(t+i*2)*10, f = Math.sin(t*6+i*2)*5; c.strokeStyle = S.night ? '#8fa9c8' : '#ffffff'; c.lineWidth = 3; c.beginPath(); c.moveTo(x-11,y-f); c.quadraticCurveTo(x-5,y-4-f*.3,x,y); c.quadraticCurveTo(x+5,y-4-f*.3,x+11,y-f); c.stroke() }
          this.layer(c, S => { const x0 = -((sc*.3)%TILE); for (let x=x0;x<W;x+=TILE-.5) sprite(c,`fl-vi-${S.seed}`,TILE,270,q => village(q,S),x,COAST-250) });
          // reflejos
          const gl = S.glint || S.foam; c.fillStyle = gl;
          const lx = S.sun ? W*S.sun[0] : S.moon ? W*S.moon[0] : -99; if (lx > 0) for (let i=0;i<8;i++){ const y = COAST+18+i*8, w = (12+i*5)*(1+.3*Math.sin(t*2.2+i*1.7)); c.globalAlpha = .5-i*.03; rr(c,lx-w/2+Math.sin(t*1.5+i)*4,y,w,2.6,1.3); c.fill() }
          c.globalAlpha = .3; c.fillStyle = S.foam; for (let i=0;i<16;i++){ const z = i%4, x = ((i*113-sc*(.36+z*.12))%(W+80)+W+80)%(W+80)-40, y = COAST+16+z*13+(i%3)*3, w = 14+z*7+Math.sin(t*2+i)*4; rr(c,x,y,w,2+z*.3,1.2); c.fill() } c.globalAlpha = 1;
          // velero
          { const span = W+500, x = ((W*.9-sc*.45)%span+span)%span-90; c.save(); c.translate(x+35,COAST+34+Math.sin(t*1.8)*2); c.rotate(Math.sin(t*1.4)*.05); this.layer(c, S => sprite(c,`fl-bo-${S.seed}`,70,80,q => boat(q,S),-35,-72)); c.restore() }
          const off = [Math.sin(t*1.3)*3, Math.sin(t*1.7+1)*3], front = MX(o.sea[1],S.sea[1]), back = MX(o.sea[0],S.sea[0]);
          this.waves(c, SEA-22+off[1], 1, 46, 5, mix(back,front,.45), S.foam, .35);
          for (const p of this.towers) this.drawTower(c,p);
          for (const p of this.towers) if (p.item) this.drawItem(c,p);
          this.drawWind(c);
          this.drawBird(c);
          this.waves(c, SEA+1+off[0], 1.12, 58, 6, front, S.foam, .75);
          this.waves(c, SEA+20-off[1], 1.35, 74, 6, mix(front,'#081a30',.22), S.foam, .22);
          for (let i=0, y=SEA+46; y<BOT; i++, y+=28+i*5) this.waves(c, y+off[i%2]*1.3, 1.6+i*.28, 92+i*18, 7+i, mix(front,'#081a30',Math.min(.6,.32+i*.09)), S.foam, .2-i*.03);
          if (S.rain || (k<1 && o.rain)){ c.strokeStyle = '#e4f1f4'; c.globalAlpha = .38*(S.rain?k:1-k); c.lineWidth = 2; c.beginPath(); for (let i=0, n=Math.round(W*this.H/3240);i<n;i++){ const sp = 640+(i*37%7)*50, u = (i*.7549+t*sp/(this.H+40)), y = (u%1)*(this.H+40)-20-OY, q = i*.5698+Math.floor(u)*.381, x = ((q%1)*(W+300)-(y+OY)*.32); c.moveTo(x,y); c.lineTo(x-6.4,y+20) } c.stroke(); c.globalAlpha = 1 }
          c.restore();
        },
        waves(c, y, par, len, amp, col, foam, fa){
          const W = this.W, o = (this.scroll*par)%len; c.beginPath(); c.moveTo(-10,this.H-this.oy+10);
          for (let x=-o-len;x<W+len;x+=len){ c.lineTo(x,y); c.quadraticCurveTo(x+len*.5,y+amp*2,x+len,y) } c.lineTo(W+20,this.H-this.oy+10); c.closePath(); c.fillStyle = col; c.fill();
          c.globalAlpha = fa; c.strokeStyle = foam; c.lineWidth = 3; c.lineJoin = 'round'; c.lineCap = 'round'; c.beginPath(); for (let x=-o-len;x<W+len;x+=len){ c.moveTo(x+4,y+2.5); c.quadraticCurveTo(x+len*.5,y+amp*2+1.5,x+len-4,y+2.5) } c.stroke(); c.globalAlpha = 1;
        },
        drawTower(c, p){
          const S = p.S, t = this.t, a = this.gapTop(p), b = this.gapBot(p), x = p.x, id = S.seed;
          if (x > this.W+60) return;
          if (S.night && S.tw===0){ // haz del faro
            const s = Math.sin(t*.9+p.ph), L = 230, y = b+24; c.save(); c.globalAlpha = .12+.2*Math.abs(s); const g = c.createLinearGradient(x,0,x+Math.sign(s)*Math.max(8,L*Math.abs(s)),0); g.addColorStop(0,'rgba(255,236,160,1)'); g.addColorStop(1,'rgba(255,236,160,0)'); const e = L*Math.abs(s)*Math.sign(s); poly(c,[[x,y-6],[x+e,y-34],[x+e,y+26],[x,y+6]],g); c.restore(); glow(c,x,y,60,'#ffe08a',.7) }
          c.fillStyle = alpha('#10203c',.2); c.beginPath(); c.ellipse(x+8,SEA-4,44,8,0,0,TAU); c.fill();
          sprite(c,`fl-tw-${id}`,100,470,q => tower(q,S),x-50,b);
          if (S.top) for (let i=0;i<12;i++) if (a-26-i*52 > -this.oy-40) glow(c,x,a-26-i*52,62,'#ffc56e',.55);
          const sw = Math.sin(t*1.8+p.ph)*.012; c.save(); c.translate(x,-60); c.rotate(sw); sprite(c,`fl-st-${id}`,100,SL,q => strand(q,S),-50,a+60-SL); c.restore();
          
          // espuma en la base
          c.fillStyle = S.foam; for (let i=0;i<7;i++){ const u = i-3; c.beginPath(); c.arc(x+u*11.5+Math.sin(t*2+i)*1.5, SEA+7+Math.sin(t*3.4+i*1.9+p.ph)*2, 10-Math.abs(u)*1.6, 0, TAU); c.fill() }
        },
        drawItem(c, p){
          const it = p.item, y = this.itemY(p), t = this.t; if (it.x > this.W+40) return;
          if (it.k==='fruit'){ glow(c,it.x,y,30+Math.sin(t*5)*2,'#fff3c4',.9); c.save(); c.translate(it.x,y); c.rotate(Math.sin(t*3+p.ph)*.16); sprite(c,'fl-or',32,32,orange,-16,-17); c.restore() }
          else { c.save(); c.translate(it.x,y); glow(c,0,0,42+Math.sin(t*5)*3,'#fff7ea',.9); c.rotate(Math.sin(t*2)*.25); ringArc(c,15,15,9,0,TAU); c.restore() }
        },
        drawWind(c){
          const w = this.wind; if (!w) return; const u = this.t-w.at, warn = u < 1, a = warn ? .3+.25*Math.sin(u*18) : Math.min(.85,(1+w.dur-u)*3), X = this.bx, W = this.W; c.save(); c.lineCap = 'round'; c.strokeStyle = '#fbffff';
          for (let i=0;i<9;i++){ const sp = warn ? 70 : 330, q = ((i*97+u*sp)%300)/300, x = X-70+(i*61)%Math.min(W-X+60,330), y0 = w.dir>0 ? 60+q*330 : 430-q*330; c.globalAlpha = Math.max(0,a)*Math.sin(q*Math.PI)*.9; c.lineWidth = 3.4;
            c.beginPath(); c.moveTo(x,y0); c.bezierCurveTo(x+9,y0-w.dir*16,x-9,y0-w.dir*32,x,y0-w.dir*50); c.moveTo(x-7,y0-w.dir*8); c.lineTo(x,y0); c.lineTo(x+7,y0-w.dir*8); c.stroke() }
          c.restore();
        },
        drawBird(c){
          if (this.safe > 0 && Math.sin(this.safe*32) > .35) c.globalAlpha = .45;
          const f = this.flapT, wing = this.dead ? .5 : f < .07 ? lerp(.55,1.15,f/.07) : f < .2 ? lerp(1.15,-1,ease.out((f-.07)/.13)) : f < .4 ? lerp(-1,.25,ease.io((f-.2)/.2)) : .25+clamp(this.v/900,0,.55)+Math.sin(this.t*10)*.06;
          const s = clamp(this.sq,-.3,.3)*.9;
          bird(c,{x:this.bx, y:this.y, ang:this.ang, wing, sx:1-s, sy:1+s, blink:this.blink, dead:this.dead, look:clamp(this.v/300,-1,1), t:this.t, ring:this.ring, mouth:Math.max(this.mouth, f<.16 ? .5 : 0)});
          c.globalAlpha = 1;
        }
      };
    }
  });
})();
