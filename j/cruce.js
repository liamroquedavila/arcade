/* Cruza la calle: un capibara avanza casilla a casilla. Todo lo que se mueve es función pura del tiempo,
   así el robot puede mirar el futuro y el camino siempre se puede comprobar. */
(() => {
  const {clamp, lerp, ease, mix, lighten, darken, alpha, text, box, dot, poly, vgrad, sprite, TAU} = Arcade;
  const ell = (c,x,y,rx,ry,f,rot=0) => { c.beginPath(); c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),rot,0,TAU); c.fillStyle = f; c.fill() };
  const line = (c,pts,w,col) => { c.beginPath(); pts.forEach((p,i) => i ? c.lineTo(p[0],p[1]) : c.moveTo(p[0],p[1])); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke() };
  const hash = n => { const s = Math.sin(n*127.1+311.7)*43758.5453; return s-Math.floor(s) };
  // Vista oblicua: a = una casilla a la derecha, b = una fila hacia delante, Z = una unidad de altura
  const U = 44, AX = .96*U, AY = .2*U, BX = .276*U, BY = -.69*U, Z = 34, SPAN = 36, HOP = .135, STAGE = 20, EDGE = 4;
  const P = (x,r,z=0) => [x*AX+r*BX, x*AY+r*BY-z*Z];
  const wrap = x => ((x+SPAN/2)%SPAN+SPAN)%SPAN-SPAN/2;
  const quad = (c,x0,x1,r0,r1,z,col) => poly(c,[P(x0,r0,z),P(x1,r0,z),P(x1,r1,z),P(x0,r1,z)],col);
  // Caja con tapa, frente y costado derecho
  function cube(c,x0,x1,r0,r1,z0,z1,k){ poly(c,[P(x1,r0,z0),P(x1,r1,z0),P(x1,r1,z1),P(x1,r0,z1)],k[2]); poly(c,[P(x0,r0,z0),P(x1,r0,z0),P(x1,r0,z1),P(x0,r0,z1)],k[1]); quad(c,x0,x1,r0,r1,z1,k[0]) }
  const front = (c,x0,x1,r,z0,z1,col) => poly(c,[P(x0,r,z0),P(x1,r,z0),P(x1,r,z1),P(x0,r,z1)],col);
  const side = (c,x,r0,r1,z0,z1,col) => poly(c,[P(x,r0,z0),P(x,r1,z0),P(x,r1,z1),P(x,r0,z1)],col);
  const tri = col => [lighten(col,.28),col,darken(col,.24)];

  const TIERRA = [
    {n:'Campos de lavanda', grass:['#a9d27a','#9cc86e'], face:'#7ba656', out:'#8fbb64', road:['#7d7593','#746c8a'], dash:'#e8def5', water:['#62c3d3','#54b5c8'], foam:'#e2fbfb', tree:0, cars:['#ff7a59','#ffc93c','#4fb3a5','#f2efe6','#c867b8']},
    {n:'Pueblo de otoño', grass:['#e6b85c','#dcad50'], face:'#b5803a', out:'#cf9c45', road:['#6d6470','#645b68'], dash:'#ffe9bf', water:['#4fa3a0','#449693'], foam:'#e6f7e8', tree:1, cars:['#d9483b','#3f8f8a','#f4e3c1','#f08a2c','#7a5a8c']},
    {n:'Aldea nevada', grass:['#eef5fa','#e2edf5'], face:'#b6cbdc', out:'#d3e2ee', road:['#66758a','#5d6c81'], dash:'#eaf4ff', water:['#3f86b5','#377ba9'], foam:'#f5fcff', tree:2, cars:['#e8415a','#ffc23d','#3fa66b','#f39ab5','#4f7fd6']},
    {n:'Costa al atardecer', grass:['#f4d79a','#eccd8d'], face:'#c99a62', out:'#dfbb7a', road:['#8a5f6d','#805664'], dash:'#ffe4c9', water:['#f0907c','#e58372'], foam:'#fff0dd', tree:3, cars:['#2fa39b','#fff0d6','#ffb52e','#d6486b','#5b6fb8']}
  ];
  const tierra = L => TIERRA[(L-1)%TIERRA.length];
  const ALTO = {g:.24, r:0, v:.05, w:-.2};

  /* ---------- Animales: [nombre, higos para que se una, pelajes, rasgos] ---------- */
  const BICHOS = [
    {n:'Capi', need:0, f:['#c98f5c','#a86d40','#7d4c2b'], b:'#e0b388', ear:'mini', hat:'naranja'},
    {n:'Nube', need:15, f:['#ffffff','#efe6dc','#c9bbb0'], b:'#5b4a55', ear:'caida', lana:1},
    {n:'Rubí', need:40, f:['#f08a4a','#d1602a','#983d1b'], b:'#fff1dd', ear:'punta', cola:1},
    {n:'Pipo', need:80, f:['#5c7396','#3a4c6d','#263450'], b:'#ffffff', ear:'', pico:1},
    {n:'Calma', need:140, f:['#a9d06a','#7fae45','#567c2c'], b:'#e7dca0', ear:'', concha:1},
    {n:'Lola', need:220, f:['#ffc2d2','#ff9ab5','#d96a8c'], b:'#ffe4ea', ear:'ramas'}];
  // d: 0 delante (de espaldas), 1 derecha, 2 hacia nosotros, 3 izquierda
  function bicho(c, k, o){
    const [a,b,d] = k.f, dir = o.d||0, s = dir===3?-1:1, lado = dir===1||dir===3, back = dir===0, t = o.t||0;
    c.save(); c.scale(s,1); if (o.sq) c.scale(1+o.sq*.22,1-o.sq*.26); if (o.up) c.scale(.94,1.08);
    // patas
    for (const x of lado?[-10,9]:[-9,9]) box(c,x-4.5,-8+(o.up?3:0),9,9,3.5,d);
    if (k.cola){ c.save(); c.translate(lado?-15:back?0:10,-14); c.rotate(lado?-.7:back?-.2+Math.sin(t*4)*.12:.8); box(c,-6,-26,12,28,6,b); for (let i=0;i<3;i++) box(c,-6,-23+i*9,12,4,1,'#ffe0bd'); c.restore() }
    // cuerpo
    const w = lado?20:17; ell(c,0,-16,w,14.5,d); ell(c,-1,-17.5,w-1.2,13.6,b); ell(c,-5,-22,w*.55,7,a);
    if (!lado && !back) ell(c,0,-13,10,9,k.b); if (k.pico && lado) ell(c,7,-13,9,9,k.b);
    if (k.lana) for (let i=0;i<9;i++){ const q = i*TAU/9; dot(c,Math.cos(q)*(w-4),-17+Math.sin(q)*9.5,6.8,i>1&&i<5?b:a) }
    if (k.concha){ c.beginPath(); c.ellipse(lado?-2:0,-19,w+1,15,0,Math.PI,0); c.closePath(); c.fillStyle = '#a7643a'; c.fill(); c.beginPath(); c.ellipse(lado?-3:-1,-20,w-2,13,0,Math.PI,0); c.closePath(); c.fillStyle = '#cf8a50'; c.fill(); for (const x of [-8,1,10]) ell(c,x-1,-25+Math.abs(x)*.25,3.4,3,'#a7643a') }
    if (k.hat==='naranja'){ line(c,lado?[[4,-24],[10,-12]]:[[-13,-23],[0,-20],[13,-23]],5,'#e2445c') }
    // cabeza
    c.translate(lado?10:0,-31+(o.nod||0)); const fur = k.lana ? '#5b4a55' : b, fl = k.lana ? '#77636f' : a, fd = k.lana ? '#41343d' : d;
    if (k.ear==='mini') for (const q of [-1,1]){ dot(c,q*10-(lado?3:0),-9,4.4,d); dot(c,q*10-(lado?3:0),-8.4,2.4,'#e6a78c') } if (k.ear==='punta') for (const q of [-1,1]){ poly(c,[[q*5-(lado?2:0),-9],[q*14-(lado?2:0),-20],[q*15-(lado?2:0),-4]],q<0?a:d); poly(c,[[q*8-(lado?2:0),-9],[q*12.6-(lado?2:0),-16],[q*13-(lado?2:0),-6]],'#fff1dd') }
    if (k.ear==='ramas') for (const q of [-1,1]) for (let i=-1;i<2;i++) line(c,[[q*10,-2+i*3],[q*20,-6+i*8+Math.sin(t*5+i)*1.5]],3.6,i?'#e2557c':'#ff7c9e');
    ell(c,0,0,14.5,12.5,fd); ell(c,-1,-1,13.4,11.6,fur); ell(c,-4,-5.5,7,4,fl); if (k.lana) for (const x of [-7,0,7]) dot(c,x,-10,5.5,x>3?b:a); if (k.ear==='caida') for (const q of [-1,1]) ell(c,q*15-(lado?4:0),-1,5.5,3.4,'#41343d',q*.5);
    const ojo = (x,y) => { if (o.ko){ line(c,[[x-2,y-2],[x+2,y+2]],1.7,'#2b1e28'); line(c,[[x+2,y-2],[x-2,y+2]],1.7,'#2b1e28') } else if (o.blink) line(c,[[x-2,y],[x+2,y]],1.7,'#2b1e28'); else { ell(c,x,y,3.5,4,'#fff'); ell(c,x+(lado?.9:0),y+.4,2.1,2.8,'#2b1e28'); dot(c,x-.4,y-.7,.9,'#fff') } };
    if (lado){ if (k.pico) poly(c,[[10,-2],[22,2],[10,6]],'#ffb02e'); else if (!k.lana){ ell(c,10,3,8,6.4,k.b==='#ffffff'?b:k.b); ell(c,15.6,.6,2.4,2,'#4a2b2e') } ojo(4,-3); ell(c,3,4.5,2.8,1.8,alpha('#ff6f6f',.45)) }
    else if (!back){ if (k.pico) poly(c,[[-5,2],[5,2],[0,8]],'#ffb02e'); else { ell(c,0,4,9,6.4,k.lana?'#77636f':k.b); ell(c,0,1,3,2.2,'#4a2b2e'); line(c,[[0,3],[0,5.5]],1.4,'#4a2b2e') } ojo(-7,-3); ojo(7,-3) }
    if (k.hat==='naranja'){ dot(c,0,-15,6.4,'#d9701a'); dot(c,-.8,-15.8,5.5,'#ff9b2f'); dot(c,-2.6,-17.6,1.7,'#ffd08a'); ell(c,4,-21,4.4,2.3,'#6fae3f',-.5) }
    c.restore();
  }

  /* ---------- Vehículos (centrados en su casilla) ---------- */
  const COCHES = {
    coche:{l:1.5, f(c,k,d){ const C = tri(k), q = d>0?1:-1; for (const x of [-.45,.45]) cube(c,x-.16,x+.16,-.36,.36,0,.26,['#3a3546','#2a2633','#1d1a25']); cube(c,-.72,.72,-.33,.33,.14,.5,C); const m = -.08*q; cube(c,m-.38,m+.38,-.29,.29,.5,.88,[lighten(k,.42),'#bfe6ee','#7fb4c6']); front(c,m-.06,m+.02,-.29,.5,.88,k); quad(c,m-.38,m+.38,-.29,.29,.9,lighten(k,.4)); front(c,-.72,.72,-.33,.27,.33,lighten(k,.55)); for (const r of [-.22,.22]) if (d>0) side(c,.72,r-.08,r+.08,.26,.4,'#fff3b0'); front(c,(q>0?.6:-.72),(q>0?.72:-.6),-.33,.34,.44,'#fff3b0') }},
    furgo:{l:1.95, f(c,k,d){ const q = d>0?1:-1, C = tri(k); for (const x of [-.6,.6]) cube(c,x-.17,x+.17,-.37,.37,0,.28,['#3a3546','#2a2633','#1d1a25']); cube(c,-.95,.95,-.35,.35,.15,.62,C); cube(c,q>0?-.95:-.55,q>0?.55:.95,-.35,.35,.62,1.12,['#fffaf0','#f3eadc','#cdbfb2']); const x0 = q>0?.55:-.88, x1 = q>0?.88:-.55; cube(c,x0,x1,-.31,.31,.62,.98,[lighten(k,.3),'#bfe6ee','#7fb4c6']); front(c,q>0?-.8:-.4,q>0?.4:.8,-.35,.74,.86,k); front(c,q>0?-.8:-.4,q>0?.1:.5,-.35,.94,1.02,k); front(c,q>0?.82:-.95,q>0?.95:-.82,-.35,.36,.48,'#fff3b0') }},
    tractor:{l:1.55, f(c,k,d){ const q = d>0?1:-1, C = tri(k); cube(c,q*-.42-.3,q*-.42+.3,-.4,.38,0,.62,['#4a4356','#332d3d','#211d29']); front(c,q*-.42-.13,q*-.42+.13,-.4,.18,.44,'#ffd76b'); cube(c,q*.45-.17,q*.45+.17,-.36,.34,0,.34,['#4a4356','#332d3d','#211d29']); front(c,q*.45-.07,q*.45+.07,-.36,.1,.24,'#ffd76b'); cube(c,q>0?-.1:-.72,q>0?.72:.1,-.24,.24,.3,.68,C); cube(c,q*-.36-.3,q*-.36+.3,-.27,.27,.6,1.16,[C[1],'#d8f0ee','#8fbcc4']); cube(c,q*-.36-.36,q*-.36+.36,-.31,.31,1.16,1.26,C); cube(c,q*.42-.05,q*.42+.05,-.05,.05,.68,1,['#6d6470','#4a4356','#332d3d']) }},
    camion:{l:2.9, f(c,k,d){ const q = d>0?1:-1, C = tri(k); for (const x of [-1.05,-.4,.95]) cube(c,q*x-.18,q*x+.18,-.38,.38,0,.3,['#3a3546','#2a2633','#1d1a25']); cube(c,-1.42,1.42,-.34,.34,.18,.36,['#6d6470','#574f5e','#3f3946']); const a = q>0?.62:-1.42, b = q>0?1.42:-.62; cube(c,a,b,-.35,.35,.36,1.12,C); front(c,q>0?.98:-1.32,q>0?1.32:-.98,-.35,.7,1.02,'#bfe6ee'); front(c,q>0?1.28:-1.42,q>0?1.42:-1.28,-.35,.42,.54,'#fff3b0'); const e = q>0?-1.42:-.5, f = q>0?.5:1.42; cube(c,e,f,-.36,.36,.36,.72,['#c98f5c','#a86d40','#7d4c2b']); for (let i=0;i<3;i++) front(c,e+.08+i*.62,e+.14+i*.62,-.36,.36,.72,'#7d4c2b'); for (let r=1;r>=-1;r--) for (let i=0;i<7;i++){ const [x,y] = P(e+.2+i*.255,r*.2,.82+hash(i+r*7)*.12); dot(c,x+1,y+1,6.4,i%2?'#d9701a':'#b93a4a'); dot(c,x,y,5.4,i%2?'#ff9b2f':'#ec5a66') } }},
    tranvia:{l:3, f(c,k,d){ const C = tri(k); cube(c,-1.46,1.46,-.36,.36,.05,.3,['#4a4356','#3a3546','#262230']); cube(c,-1.47,1.47,-.38,.38,.26,1.3,C); cube(c,-1.38,1.38,-.28,.28,1.3,1.42,['#fff6e4','#e9dcc4','#c4b49c']); front(c,-1.47,1.47,-.38,.52,.6,'#fff6e4'); for (let i=0;i<5;i++) front(c,-1.32+i*.55,-.92+i*.55,-.38,.72,1.14,i===2?C[2]:'#ffe9a3'); side(c,1.47,-.28,.28,.68,1.14,'#d8f0ee') }}
  };
  function vehiculo(c, k, col, d){ const w = COCHES[k].l*U+90, h = 130; sprite(c,`cz-${k}-${col}-${d}`,w,h,q => { q.save(); q.translate(w/2,h-48); const l = COCHES[k].l/2; quad(q,-l-.04,l+.16,-.44,.42,0,alpha('#241a30',.28)); COCHES[k].f(q,col,d); q.restore() },-w/2,-h+48) }
  function tronco(c, l, v){ const w = l*U+90, h = 90; sprite(c,`cz-tronco-${l}-${v}`,w,h,q => { q.save(); q.translate(w/2,h-40); const L = l/2-.06; quad(q,-L-.08,L+.1,-.44,.44,-.2,alpha('#ffffff',.4)); cube(q,-L,L,-.33,.33,-.22,.1,['#c58d5a','#93603a','#e8c391']); quad(q,-L,L,.02,.33,.1,'#b07a4a'); for (let i=0;i<l*2;i++) quad(q,-L+.15+i*.46,-L+.42+i*.46,-.2+(i%3)*.17,-.15+(i%3)*.17,.101,'#93603a'); const [x,y] = P(L,0,-.06); ell(q,x,y,4,7,'#c58d5a',-.4); if (v){ const [a,b] = P(-L+.3,.2,.1); ell(q,a,b-3,8,4,'#7fb04a',-.3); ell(q,a+7,b-1,6,3,'#5f9038',.4) } q.restore() },-w/2,-h+40) }
  function nenufar(c, T){ sprite(c,'cz-hoja-'+T.tree,80,60,q => { q.save(); q.translate(40,32); const e = (r,z,col) => { q.beginPath(); for (let i=2;i<=22;i++){ const a = i/24*TAU, p = P(Math.cos(a)*r,Math.sin(a)*r,z); q.lineTo(p[0],p[1]) } q.lineTo(...P(0,0,z)); q.closePath(); q.fillStyle = col; q.fill() }; e(.5,-.2,alpha('#1b3b4a',.3)); e(.45,-.17,'#3f7d45'); e(.45,-.09,'#6cb35a'); e(.3,-.088,'#86c86a'); const [x,y] = P(-.2,.2,-.05); for (let i=0;i<5;i++) ell(q,x+Math.cos(i*1.26)*4,y+Math.sin(i*1.26)*2.6,3.4,2.4,'#ffd3e4'); dot(q,x,y,2.4,'#ffd34a'); q.restore() },-40,-32) }

  /* ---------- Plantas y adornos: 0..2 estorban ---------- */
  function planta(c, T, v){ const w = 90, h = 110; sprite(c,`cz-planta-${T.tree}-${v}`,w,h,q => { q.save(); q.translate(w/2,h-22); ell(q,8,2,22,8,alpha('#241a30',.24));
      if (v === 2){ const k = ['#a59bb0','#b09a86','#9fb2c4','#c98f7c'][T.tree]; cube(q,-.32,.32,-.26,.28,0,.42,tri(k)); cube(q,-.2,.12,-.1,.22,.42,.62,tri(lighten(k,.1))); if (T.tree===2) quad(q,-.32,.32,-.26,.28,.43,'#ffffff') }
      else if (T.tree === 0){ if (v){ box(q,-5,-26,10,28,3,'#8a5b45'); box(q,1,-26,4,28,2,'#644033'); dot(q,3,-44,23,'#4f8f55'); dot(q,-2,-48,21,'#6fb164'); dot(q,-9,-55,10,'#98cf7c') } else for (let i=-2;i<3;i++) for (let j=0;j<2;j++){ const x = i*8+j*4, y = j*7-4; line(q,[[x*.6,y],[x,y-24]],2.6,'#5f9a5a'); ell(q,x+1,y-31,4.6,11,'#7d57b5',i*.1); ell(q,x-.5,y-32,3.4,10,'#a67fdb',i*.1); dot(q,x-1.5,y-37,1.8,'#d3b9f5') } }
      else if (T.tree === 1){ if (v){ box(q,-5,-30,10,32,3,'#6d4434'); box(q,1,-30,4,32,2,'#4c2d25'); for (const [x,y,r,k] of [[4,-44,22,'#b8461f'],[-3,-50,20,'#e06a2a'],[-9,-58,10,'#ffa24a'],[13,-56,9,'#e06a2a']]) dot(q,x,y,r,k) } else { for (const x of [-13,0,13]) ell(q,x,-12,x?11:13,14,x>0?'#c9561b':x?'#e8792a':'#ff9a3d'); ell(q,-5,-18,4,6,'#ffc07a'); line(q,[[0,-25],[4,-33]],4.5,'#5f7d35') } }
      else if (T.tree === 2){ if (v){ box(q,-4,-12,8,14,2,'#6d4a3c'); for (let i=0;i<3;i++){ const r = 25-i*6, y = -12-i*17; poly(q,[[-r,y],[0,y-29],[r,y],[0,y+6]],'#3b7d6d'); poly(q,[[0,y-29],[r,y],[0,y+6]],'#29594f'); poly(q,[[0,y-29],[-r*.62,y-9],[-r*.2,y-13],[r*.15,y-8],[r*.5,y-12]],'#ffffff') } } else { dot(q,2,-9,14,'#c4d6e4'); dot(q,0,-11,13,'#ffffff'); dot(q,0,-29,9.5,'#ffffff'); ell(q,4,-28,5,8,'#dbe7f0'); dot(q,-3,-31,1.6,'#2b3240'); dot(q,3,-31,1.6,'#2b3240'); poly(q,[[-1,-28],[9,-26],[-1,-25]],'#ff8a2b'); box(q,-9,-23,18,5,2,'#e8415a') } }
      else { if (v){ line(q,[[0,0],[4,-26],[1,-52]],9,'#a5704a'); line(q,[[3,-2],[7,-26],[3,-50]],3.5,'#7d5036'); for (let i=0;i<7;i++){ const a = Math.PI*.95+i*Math.PI*1.1/6; q.beginPath(); q.moveTo(1,-54); q.quadraticCurveTo(1+Math.cos(a)*20,-66+Math.sin(a)*12,1+Math.cos(a)*34,-46+Math.sin(a)*14); q.quadraticCurveTo(1+Math.cos(a)*18,-55+Math.sin(a)*8,1,-50); q.fillStyle = i%2?'#3f8f6a':'#62b27c'; q.fill() } dot(q,-2,-49,4,'#8a5335'); dot(q,6,-48,4,'#6d4029') } else { ell(q,2,-6,20,9,'#c4596a'); for (const [x,y,r] of [[-10,-14,8],[2,-20,10],[13,-13,8]]){ dot(q,x+1,y+1,r,'#c23a5a'); dot(q,x,y,r*.85,'#ff7f8f') } } }
      q.restore() },-w/2,-h+22) }
  function higo(c,t){ ell(c,2,1,9,4,alpha('#241a30',.25)); const y = -13+Math.sin(t*4)*2.5; c.beginPath(); c.moveTo(0,y-13); c.bezierCurveTo(4,y-6,12,y-2,10,y+6); c.bezierCurveTo(7,y+13,-7,y+13,-10,y+6); c.bezierCurveTo(-12,y-2,-4,y-6,0,y-13); c.fillStyle = '#6d2f73'; c.fill(); c.beginPath(); c.moveTo(-1,y-11); c.bezierCurveTo(-3,y-5,-10,y-1,-8,y+5); c.bezierCurveTo(-5,y+10,2,y+10,4,y+3); c.bezierCurveTo(4,y-3,0,y-5,-1,y-11); c.fillStyle = '#a14ea3'; c.fill(); ell(c,-4,y+1,2.2,3.6,'#e3a5e0',.4); line(c,[[0,y-13],[2,y-18]],3,'#6fae3f') }

  Arcade.add({
    id:'cruce', name:'Cruza la calle', w:480, h:480, color:'#a45cff', world:'#7ea85c', cat:'habilidad', levels:'libre', demoLevel:1, scoreName:'Puntos', repeat:true,
    tagline:'Un capibara con prisa cero y muchas calles por delante.',
    how:[['Toque o ↑','Saltar hacia delante'],['Deslizar o flechas','Moverse a los lados y atrás'],['Higos','Se guardan: con ellos se unen amigos'],['Amigos del principio','Salta contra uno para jugar con él']],
    levelNames:n => tierra(n).n,
    trophies:[
      {id:'acera',name:'La otra acera',desc:'Avanza 20 filas en una partida'},
      {id:'higuera',name:'Bolsillos llenos',desc:'Coge 10 higos en una partida'},
      {id:'troncos',name:'Pies secos',desc:'Cruza 10 filas de agua en una partida'},
      {id:'amigo',name:'Compañía',desc:'Consigue que se una un amigo'},
      {id:'cien',name:'Capibara centenario',desc:'Avanza 100 filas en una partida'}],
    song:{bpm:98, swing:.28, tracks:[
      {w:'triangle',v:.15,len:.45,seq:[
        'F4 . A4 . C5 . A4 . D5 . C5 . A4 . . .','G4 . Bb4 . D5 . Bb4 . C5 . . . G4 . . .','A4 . C5 . F5 . E5 . D5 . C5 . A4 . F4 .','G4 . . A4 Bb4 . G4 . C5 . . . . . . .',
        'F4 . A4 . C5 . F5 . D5 . F5 . C5 . . .','Bb4 . D5 . F5 . D5 . C5 . A4 . F4 . . .','G4 . Bb4 . A4 . G4 . E4 . G4 . C5 . E4 .','F4 . . C5 . . A4 . F4 . . . . . . .']},
      {w:'sine',v:.3,len:.8,seq:['F2 . . . C3 . . . D3 . . . A2 . . .','G2 . . . D3 . . . C3 . . . E2 . . .','F2 . . . A2 . . . Bb2 . . . F2 . . .','G2 . . . Bb2 . . . C3 . . . C2 . E2 .']},
      {w:'square',v:.028,lp:1500,len:.25,seq:['. . F3+A3+C4 . . . F3+A3+C4 . . . F3+A3+D4 . . . F3+A3+D4 .','. . G3+Bb3+D4 . . . G3+Bb3+D4 . . . G3+Bb3+C4 . . . E3+Bb3+C4 .','. . F3+A3+C4 . . . F3+A3+C4 . . . F3+Bb3+D4 . . . F3+Bb3+D4 .','. . G3+Bb3+D4 . . . G3+Bb3+D4 . . . G3+C4+E4 . . . Bb3+C4+E4 .']}],
      drums:{k:'x.......x..x....',s:'........x.......',h:'..x...x...x...x.'}},
    view:a => a < 1 ? {w:400, h:Math.round(clamp(400/a,400,870))} : {w:Math.round(clamp(480*a,480,1060)), h:480},
    create(h){
      const fx = h.fx;
      return {
        W:480, H:480,
        start(level){
          const tot = h.load('higos',0), who = h.demo ? (h.rnd()<.6?0:h.ri(1,5)) : clamp(h.load('quien',0),0,5);
          Object.assign(this, {wt:h.rnd()*40, t:0, L0:level, rows:new Map(), top:-9, p:0, x:0, r:0, fx0:0, fr:0, tx:0, tr:0, hop:1, d:0, on:null, off:0, next:null, camr:0, camx:0, moving:false, max:0, higos:0, agua:0, dead:'', deadT:0, sq:0, blink:0, total:tot, who:BICHOS[who].need<=tot||h.demo?who:0, friends:[], bt:0, plan:'', bell:0, idle:0, stage:0});
          this.gen(40); const spots = [[-2,1],[2,1],[-3,2],[3,2],[4,0]]; BICHOS.forEach((b,i) => { if (i !== this.who){ const s = spots[this.friends.length]; this.friends.push({i, x:s[0], r:s[1]}) } });
        },
        lv(r){ return this.L0+Math.floor(Math.max(0,r)/STAGE) },
        row(r){ return this.rows.get(r) },
        gen(to){
          while (this.top < to){
            const r = this.top; if (r < 3){ this.add(r,'g',{calm:1}); continue } const L = this.lv(r), q = h.rnd();
            // Tramo de peligro y después siempre una o dos filas de hierba
            if (q < .54){ const n = h.ri(1,Math.min(5,2+Math.floor(L/2))); for (let i=0;i<n;i++) this.add(this.top,'r') }
            else if (q < .74 && L+r/STAGE > 1.3){ this.add(this.top,'v'); if (L > 4 && h.rnd()<.5) this.add(this.top,'v') }
            else { const n = h.ri(1,Math.min(4,1+Math.floor((L+1)/2))); for (let i=0;i<n;i++) this.add(this.top,'w',{pads:h.rnd()<.3}) }
            const k = L < 3 ? h.ri(1,3) : h.ri(1,2); for (let i=0;i<k;i++) this.add(this.top,'g');
          }
        },
        add(r,t,o={}){
          this.top = r+1; const L = this.lv(r), pr = this.rows.get(r-1), R = {t, L, r, v:0, it:[], tree:{}, higo:null, s:h.rnd()*99}; this.rows.set(r,R); const dir = pr && pr.v ? (h.rnd()<.75?-Math.sign(pr.v):Math.sign(pr.v)) : h.rnd()<.5?-1:1;
          if (t === 'r'){
            R.v = dir*Math.min(5.2,1.1+L*.24+h.rnd()*(.6+L*.1)); const min = Math.max(2.3,4.2-L*.17)+Math.abs(R.v)*.28, T = tierra(L); let x = -SPAN/2, kinds = Math.abs(R.v) > 3.4 ? ['coche','coche','furgo'] : ['coche','furgo','tractor','camion'];
            while (true){ const k = h.pick(kinds), l = COCHES[k].l, g = min+h.rnd()*2.6; if (x+g+l > SPAN/2) break; R.it.push({k, l, x:x+g/2+l/2, c:h.pick(T.cars)}); x += g+l }
          } else if (t === 'v'){ R.v = dir*(19+Math.min(6,L*.6)); R.per = Math.max(5,9-L*.3)+h.rnd()*2; R.ph = h.rnd()*R.per }
          else if (t === 'w'){
            if (o.pads && pr && pr.t !== 'w'){ R.pads = {[this.p]:1}; for (let x=-EDGE;x<=EDGE;x++) if (h.rnd() < .34) R.pads[x] = 1 }
            else { R.logs = 1; R.v = dir*Math.min(2.7,.75+L*.11+h.rnd()*.6); let x = -SPAN/2; while (true){ const l = h.ri(2,L<3?4:3), g = 1.1+h.rnd()*Math.min(2.1,.8+L*.16); if (x+g+l > SPAN/2) break; R.it.push({l, x:x+g/2+l/2, k:h.ri(0,1)}); x += g+l } }
          } else {
            const p0 = this.p, p1 = o.calm ? 0 : clamp(p0+h.ri(-2,2),-3,3), lo = Math.min(p0,p1), hi = Math.max(p0,p1), dens = o.calm ? 0 : pr && pr.logs ? 0 : Math.min(.5,.2+L*.035);
            for (let x=-EDGE;x<=EDGE;x++) if ((x < lo || x > hi) && h.rnd() < dens) R.tree[x] = 1+h.ri(0,2); this.p = p1;
          }
          if (r > 3 && (t==='g'||t==='r') && h.rnd() < .3){ const x = h.rnd()<.55 ? this.p : h.ri(-3,3); if (!R.tree[x]) R.higo = x }
        },
        /* Futuro de cada fila */
        at(R,it,t){ return wrap(it.x+R.v*t) },
        train(R,t){ const q = ((t+R.ph)%R.per+R.per)%R.per, s = Math.sign(R.v), head = s*(-22+Math.abs(R.v)*q); return {head, tail:head-s*12, q, warn:R.per-q < 1.35 || Math.abs(R.v)*q < 26, s} },
        hits(R,x,t,m){ if (R.t==='r'){ for (const i of R.it) if (Math.abs(this.at(R,i,t)-x) < i.l/2+m) return i } else if (R.t==='v'){ const q = this.train(R,t); if (x > Math.min(q.head,q.tail)-m && x < Math.max(q.head,q.tail)+m) return q } return null },
        log(R,x,t,m){ for (const i of R.it) if (Math.abs(this.at(R,i,t)-x) < i.l/2-m) return i; return null },
        friend(x,r){ return this.friends.find(f => f.x === x && f.r === r) },
        blocked(x,r){ const R = this.row(r); return !R || Math.abs(x) > EDGE+.4 || r < -3 || !!R.tree[Math.round(x)] || !!this.friend(Math.round(x),r) },
        input(a){ const d = {up:0,action:0,right:1,down:2,left:3}[a]; if (d === undefined || this.dead) return; if (this.hop < 1){ this.next = d; return } this.go(d) },
        pointer(e){
          if (this.dead) return; if (e.type==='swipe') return this.input(e.dir); if (e.type!=='tap') return;
          const s = this.scr(this.x,this.r,0), dx = e.x-s[0], dy = e.y-s[1]; for (const f of this.friends){ const q = this.scr(f.x,f.r,0); if (this.max < 3 && Math.hypot(e.x-q[0],e.y-q[1]+16) < 24) return this.meet(f) }
          this.input(!e.touch && Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy)*1.6 ? (dx>0?'right':'left') : !e.touch && dy > 60 ? 'down' : 'up');
        },
        go(d){
          this.d = d; const dr = d===0?1:d===2?-1:0, dx = d===1?1:d===3?-1:0, R = this.row(this.r+dr); let nx = this.x+dx; if (R && !R.logs) nx = Math.round(nx); this.next = null;
          if (this.blocked(nx,this.r+dr)){ this.sq = .8; h.sfx('tick',{pitch:.7}); const f = this.friend(Math.round(nx),this.r+dr); if (f) this.meet(f); return }
          this.fx0 = this.x; this.fr = this.r; this.tx = nx; this.tr = this.r+dr; this.hop = 0; this.from = this.on; this.on = null; this.moving = true; this.idle = 0; h.sfx('jump',{pitch:1.25+(this.max%5)*.05});
        },
        meet(f){
          const b = BICHOS[f.i], s = this.wpos(f.x,f.r,.24); if (this.total < b.need){ fx.text(s[0],s[1]-52,`${b.n}: ${b.need} higos`,{color:'#fff',stroke:'#4d2a63',size:14}); h.sfx('error'); return }
          const old = this.who; this.who = f.i; f.i = old; h.save('quien',this.who); if (this.who) h.trophy('amigo'); h.sfx('power'); this.sq = 1; const m = this.wpos(this.x,this.r,.24); for (const q of [s,m]) fx.burst(q[0],q[1]-20,{n:14,colors:['#fff','#ffd34a','#c79aff'],speed:170,size:8,shape:'star',life:.5,gravity:120}); fx.text(m[0],m[1]-56,`¡Vamos, ${b.n}!`,{color:'#fff',stroke:'#4d2a63',size:15});
        },
        update(dt){
          this.t += dt; this.wt += dt; this.sq *= Math.exp(-13*dt); this.idle += dt; const w = this.wt;
          if (this.hop < 1){
            this.hop = Math.min(1,this.hop+dt/HOP); const k = this.hop; this.x = lerp(this.fx0,this.tx,k); this.r = k < .45 ? this.fr : this.tr; this.vr = lerp(this.fr,this.tr,ease.io(k));
            if (k >= 1){ this.r = this.tr; this.vr = this.r; this.x = this.tx; this.sq = 1; this.landed(); if (this.dead) return; if (this.next !== null) this.go(this.next) }
          } else { this.vr = this.r; if (this.on){ const R = this.row(this.r); this.x = this.at(R,this.on,w)+this.off; if (Math.abs(this.x) > EDGE+1.1) return this.die('corriente') } }
          const R = this.row(this.r), hit = this.hits(R,this.x,w,.24); if (hit) return this.die(R.t==='v'?'tranvia':'coche',R);
          // cámara que empuja
          const push = this.moving ? Math.min(1.35,.36+.075*this.lv(this.r)) : 0; this.camr = Math.max(this.camr+push*dt, lerp(this.camr,this.vr,Math.min(1,dt*3.2))); this.camx = lerp(this.camx,this.x*.45,Math.min(1,dt*3)); this.cam();
          if (this.vr < this.camr-4.7) return this.die('fuera');
          for (let r=this.r-2;r<this.r+7;r++){ const q = this.row(r); if (q && q.t==='v'){ const s = this.train(q,w); if (s.warn && w-this.bell > .34){ this.bell = w; h.tone({f:1180,d:.09,w:'triangle',v:.07}); h.tone({f:930,d:.09,w:'triangle',v:.06,at:.16}) } if (!q.went && s.q < .1 && this.t > 1){ q.went = 1; h.noise({f:300,d:.9,v:.16,type:'lowpass'}) } if (s.q > 1) q.went = 0 } }
          this.gen(Math.floor(this.camr)+42); for (const r of this.rows.keys()){ if (r < this.camr-14) this.rows.delete(r); else break }
        },
        landed(){
          const R = this.row(this.r), w = this.wt; h.sfx('move',{pitch:.8});
          if (R.t==='w'){ if (R.pads){ const c = Math.round(this.x); if (!R.pads[c]) return this.die('agua'); this.x = c; R.dip = this.t } else { const i = this.log(R,this.x,w,-.22); if (!i) return this.die('agua'); this.on = i; const X = this.at(R,i,w), n = clamp(Math.round(this.x-X+(i.l-1)/2),0,i.l-1)-(i.l-1)/2; this.off = n; i.dip = this.t } const s = this.wpos(this.x,this.r,-.1); fx.burst(s[0],s[1]+4,{n:6,colors:[tierra(R.L).foam],speed:100,size:6,shape:'dot',life:.35}) }
          if (R.higo !== null && Math.round(this.x) === R.higo){ R.higo = null; this.higos++; this.total++; this.score += 3; h.save('higos',this.total); const s = this.wpos(this.x,this.r,.3); fx.burst(s[0],s[1]-14,{n:12,colors:['#a14ea3','#e3a5e0','#fff'],speed:180,size:7,life:.45,shape:'dot'}); fx.text(s[0],s[1]-46,'+3',{color:'#fff',stroke:'#4d2a63',size:16}); h.sfx('eat'); if (this.higos === 10) h.trophy('higuera'); const b = BICHOS.find(q => q.need === this.total); if (b && b.need){ fx.text(s[0],s[1]-74,`¡${b.n} se une!`,{color:'#ffe27a',stroke:'#4d2a63',size:16,life:1.6}); h.sfx('trophy'); h.trophy('amigo') } }
          if (this.r > this.max){
            const n = this.r-this.max; this.max = this.r; this.score += n; if (R.t==='w' && ++this.agua === 10) h.trophy('troncos'); if (this.max === 20) h.trophy('acera'); if (this.max === 100) h.trophy('cien');
            const L = this.lv(this.max); if (L > this.level){ this.level = L; h.levelUp(L); h.tempo(Math.min(1.3,1+(L-1)*.03)); const s = this.wpos(this.x,this.r,1); fx.burst(s[0],s[1],{n:36,colors:['#c79aff','#ffd34a','#7fd69a','#fff'],speed:300,size:8,shape:'confetti',life:1.2}) }
          }
        },
        die(k,R){
          this.dead = k; this.deadT = 0; this.hop = 1; const s = this.wpos(this.x,this.r,.2), T = tierra(this.lv(this.r)); fx.stop(k==='fuera'?0:90); h.buzz(60);
          if (k==='agua'||k==='corriente'){ fx.burst(s[0],s[1],{n:26,colors:[T.foam,T.water[0],'#fff'],speed:260,size:10,shape:'dot',life:.7,gravity:620,angle:-Math.PI/2,spread:1.9}); fx.ring(s[0],s[1],{color:T.foam,r:60}); h.noise({f:700,to:200,d:.45,v:.35}); h.sfx('drop') } else if (k!=='fuera'){ this.kv = Math.sign(R.v); fx.shake(k==='tranvia'?13:9); fx.burst(s[0],s[1]-14,{n:22,colors:['#fff','#ffd34a',BICHOS[this.who].f[0]],speed:290,size:9,life:.6,shape:'star'}); h.sfx('explode',{pitch:1.2}) } h.sfx('lose');
          const M = {agua:['¡Al agua!','Ahí no había tronco.'],corriente:['¡Te llevó la corriente!','Salta del tronco antes de que salga de la orilla.'],coche:['¡Menudo susto!','Un vistazo a los dos lados y a por otra.'],tranvia:['¡Pasaba el tranvía!','Cuando parpadea la señal, mejor esperar.'],fuera:['¡Te quedaste atrás!','La vista no para de avanzar: no te duermas.']}[k];
          h.over({title:M[0],text:M[1],stats:[['Filas',this.max],['Higos',this.higos],['Higos guardados',this.total]]});
        },
        after(dt){ this.wt += dt; this.t += dt; this.deadT += dt; this.cam() },
        hud(){ return [{k:'Higos',v:this.higos},{k:'Etapa',p:(this.max%STAGE)/STAGE}] },
        // Busca en el espacio y el tiempo una ruta segura unas cuantas jugadas por delante
        think(){
          const S = .16, w = this.wt, N = 13, seen = new Set(), okAt = (r,x,t,m) => { const R = this.row(r); return R && !this.hits(R,x,t,m) }; let q = [{r:this.r,x:this.x,on:this.on,off:this.off,f:'',s:0}], best = null;
          for (let i=0;i<N && q.length;i++){ const nq = []; for (const n of q){ const t = w+i*S;
              for (const a of ['up','','left','right','down']){ let r = n.r, x = n.x, on = n.on, off = n.off; const R0 = this.row(r);
                if (!a){ if (on) x = this.at(R0,on,t+S)+off; if (Math.abs(x) > EDGE+.55 || !okAt(r,x,t+S/2,.42) || !okAt(r,x,t+S,.42)) continue }
                else { r += a==='up'?1:a==='down'?-1:0; const R = this.row(r); if (!R) continue; x += a==='right'?1:a==='left'?-1:0; if (!R.logs) x = Math.round(x); if (this.blocked(x,r)) continue; if (!okAt(n.r,n.x,t+S*.3,.36) || !okAt(r,x,t+S*.45,.4) || !okAt(r,x,t+S,.42)) continue; on = null; if (R.t==='w'){ if (R.pads){ if (!R.pads[x]) continue } else { const l = this.log(R,x,t+HOP,.02); if (!l) continue; on = l; off = clamp(Math.round(x-this.at(R,l,t+HOP)+(l.l-1)/2),0,l.l-1)-(l.l-1)/2; x = this.at(R,l,t+S)+off; if (Math.abs(x) > EDGE+.5) continue } } }
                const key = r+'|'+Math.round(x*3)+'|'+(a?0:1); if (seen.has(i+key)) continue; seen.add(i+key); const R = this.row(r), s = n.s+(a&&a!=='up'?-.12:0)-(a==='down'?.6:0)+(R.higo===x&&a?1.4:0)-(on?Math.max(0,Math.abs(x)-2.5)*.15:0), m = {r,x,on,off,f:n.f||(a||'wait'),s}; m.v = r*1.5+s-(R.t==='g'?0:.5); nq.push(m) } }
            nq.sort((a,b) => b.v-a.v); if (nq.length) best = nq[0]; q = nq.length > 130 ? nq.slice(0,90).concat(nq.slice(-40)) : nq }
          return best ? best.f : 'wait';
        },
        bot(dt){ if (this.hop < 1 || this.dead) return; this.bt -= dt; if (this.bt > 0) return; this.bt = .05; if (this.t < .5) return; const f = this.think(); if (f !== 'wait'){ h.press(f); this.bt = .02 } },
        /* ---------- Dibujo ---------- */
        cam(){ const p = P(this.camx,this.camr); this.ox = this.W/2-p[0]; this.oy = this.H-5.1*30-22-p[1]; fx.cam.x = -this.ox; fx.cam.y = -this.oy },
        wpos(x,r,z){ return P(x,r,z) }, scr(x,r,z){ const p = P(x,r,z); return [p[0]+this.ox,p[1]+this.oy] },
        draw(c){
          this.cam(); const {W,H,t} = this, w = this.wt, nc = Math.ceil(W/2/AX), up = Math.ceil((this.oy+P(this.camx,this.camr)[1]+nc*AY)/-BY)+2; c.fillStyle = tierra(this.lv(this.camr)).out; c.fillRect(-20,-20,W+40,H+40); c.save(); c.translate(this.ox,this.oy);
          const r1 = Math.floor(this.camr)+up, r0 = Math.floor(this.camr)-7-Math.ceil(nc*AY/-BY), base = Math.min(this.fr,this.tr), pr = this.hop<1 ? base : this.r;
          for (let r=r1;r>=r0;r--){
            const R = this.row(r)||{t:'g',L:this.L0,r,it:[],tree:{},higo:null,s:0,v:0}, T = tierra(R.L), z = ALTO[R.t], cx = this.camx-(r-this.camr)*BX/AX, x0 = Math.floor(cx-nc-1.5), x1 = Math.ceil(cx+nc+1.5), lo = this.row(r-1), zl = lo ? ALTO[lo.t] : z, odd = r&1;
            const vis = (x,l=0) => x > x0-1.5-l && x < x1+1.5+l;
            if (R.t==='g'){
              if (zl < z) front(c,x0,x1,r-.5,zl,z,T.face); quad(c,x0,x1,r-.5,r+.5,z,T.out); quad(c,-EDGE-.5,EDGE+.5,r-.5,r+.5,z,T.grass[odd]); if (zl < z) quad(c,x0,x1,r-.5,r-.42,z,lighten(T.grass[0],.3));
              for (let i=0;i<4;i++){ const x = Math.round(hash(R.s+i)*8-4)+(hash(R.s+i+9)-.5)*.6, p = P(x,r+(hash(i+R.s)-.5)*.6,z); line(c,[[p[0]-3,p[1]-4],[p[0]-1,p[1]],[p[0]+2,p[1]-5]],2,T.face); if (i===0){ dot(c,p[0]+9,p[1]-2,2.6,['#fff','#ff9a5c','#cfe2f0','#fff3d0'][T.tree]) } }
            } else if (R.t==='r'){
              quad(c,x0,x1,r-.5,r+.5,z,T.road[odd]); if (lo && lo.t==='r') for (let x=Math.floor(x0/2)*2;x<x1;x+=2) quad(c,x-.35,x+.55,r-.54,r-.46,z,T.dash); else quad(c,x0,x1,r-.5,r-.43,z,alpha(T.dash,.7)); const hi = this.row(r+1); if (!hi || hi.t!=='r') quad(c,x0,x1,r+.42,r+.48,z,alpha(T.dash,.7));
            } else if (R.t==='v'){
              quad(c,x0,x1,r-.5,r+.5,z,mix(T.road[0],'#c9a57a',.55)); for (let x=Math.floor(x0);x<x1;x+=.75) quad(c,x-.13,x+.13,r-.38,r+.38,z,'#6d4a3c'); for (const q of [-.24,.2]){ quad(c,x0,x1,r+q-.035,r+q+.06,z+.05,'#5a5366'); quad(c,x0,x1,r+q,r+q+.06,z+.1,'#dcd6e2') }
            } else {
              quad(c,x0,x1,r-.5,r+.5,z,T.water[odd]); for (let i=0;i<nc+2;i++){ const x = x0+(((hash(R.s+i)*(x1-x0)+w*R.v*.6)%(x1-x0))+(x1-x0))%(x1-x0), q = (hash(i+R.s*3)-.5)*.7, l = .25+hash(i*7+R.s)*.5; quad(c,x-l,x+l,r+q-.025,r+q+.035,z,alpha(T.foam,.42)) } const hi = this.row(r+1); if (hi && hi.t!=='w') quad(c,x0,x1,r+.4+Math.sin(t*2)*.02,r+.5,z,alpha(T.foam,.6));
            }
            if (R.L !== (lo?lo.L:R.L) && r > 0) for (let x=-EDGE;x<=EDGE;x++) if (R.t!=='w') quad(c,x-.42,x+.02,r-.46,r-.3,z,alpha('#ffffff',.55));
            // objetos de la fila, de izquierda a derecha
            const L = []; const put = (x,f,l) => { if (vis(x,l)) L.push([x,f]) };
            if (R.t==='g'){ for (let x=x0;x<=x1;x++){ const out = Math.abs(x) > EDGE, v = out ? (hash(r*17+x*5+R.s) < .46 ? 1+Math.floor(hash(r+x*3)*2.4) : 0) : R.tree[x]; if (v) put(x,() => { c.save(); const p = P(x,r,z); c.translate(p[0],p[1]); planta(c,T,(v-1)===2?2:(v-1)?0:1); c.restore() }) } if (r < 4) for (const f of this.friends) if (f.r === r) put(f.x,() => this.amigo(c,f,z)) }
            else if (R.t==='r') for (const i of R.it){ const x = this.at(R,i,w); put(x,() => { c.save(); const p = P(x,r,z); c.translate(p[0],p[1]+Math.sin(w*22+i.x)*.5); vehiculo(c,i.k,i.c,Math.sign(R.v)); c.restore() },i.l/2) }
            else if (R.t==='w'){ if (R.pads) for (const k in R.pads) put(+k,() => { const p = P(+k,r,-Math.max(0,.1-(t-(R.dip||-9))*.3)*(Math.round(this.x)===+k)); c.save(); c.translate(p[0],p[1]+Math.sin(t*2+ +k)*1); nenufar(c,T); c.restore() }); else for (const i of R.it){ const x = this.at(R,i,w); put(x,() => { const p = P(x,r,-Math.max(0,.14-(t-(i.dip||-9))*.6)); c.save(); c.translate(p[0],p[1]+Math.sin(t*2+i.x)*.8); tronco(c,i.l,i.k); c.restore() },i.l/2) } }
            else { const q = this.train(R,w); for (let i=0;i<4;i++){ const x = q.head-q.s*(1.5+i*3); put(x,() => { c.save(); const p = P(x,r,z); c.translate(p[0],p[1]); vehiculo(c,'tranvia',['#e2445c','#2f9c95','#f0a52a','#e2445c'][T.tree],q.s); c.restore() },1.6) } for (const x of [-EDGE-.7,EDGE+.7]) put(x,() => this.signal(c,x,r+.42,q.warn)) }
            if (R.higo !== null) put(R.higo,() => { c.save(); const p = P(R.higo,r,z); c.translate(p[0],p[1]); higo(c,t+r); c.restore() });
            if (r === pr) L.push([this.x+.01,() => this.me(c)]); L.sort((a,b) => a[0]-b[0]); for (const o of L) o[1]();
          }
          c.restore(); fx.draw(c); this.air(c,tierra(this.lv(this.camr)));
          if (this.moving && !this.dead && this.vr < this.camr-2.6){ const k = clamp((this.camr-2.6-this.vr)/2,0,1); c.fillStyle = vgrad(c,H-90,H,alpha('#4d2a63',0),alpha('#4d2a63',.75*k)); c.fillRect(-20,H-90,W+40,100) }
        },
        air(c,T){ const {W,H,t} = this; for (let i=0;i<20;i++){ const s = .6+hash(i)*.8, x = ((hash(i+7)*W+t*14*s+this.ox*.9)%(W+30)+W+30)%(W+30)-15, y = ((hash(i+50)*H+t*(T.tree===2?34:16)*s+this.oy*.9)%(H+30)+H+30)%(H+30)-15; if (T.tree===2) dot(c,x,y,2.4*s,alpha('#ffffff',.9)); else if (T.tree===1) ell(c,x,y,4.6*s,2.4*s,i%2?'#e06a2a':'#ffb54a',t*2+i); else if (i%2) ell(c,x,y,3*s,1.7*s,T.tree?alpha('#fff0dd',.6):'#c9a8f0',t+i) }
          for (let i=0;i<2;i++){ const x = ((i*520+t*11+this.ox*.8)%(W+420)+W+420)%(W+420)-210, y = ((i*380+this.oy*.8)%(H+300)+H+300)%(H+300)-150; c.fillStyle = alpha('#241a30',.06); c.beginPath(); c.ellipse(x,y,110,40,0,0,TAU); c.ellipse(x+60,y+24,80,30,0,0,TAU); c.fill() } },
        signal(c,x,r,on){ const p = P(x,r,.05); c.save(); c.translate(p[0],p[1]); ell(c,3,1,9,3.5,alpha('#241a30',.25)); box(c,-2.5,-44,5,45,2,'#f4eee2'); box(c,-2.5,-30,5,8,0,'#e2445c'); box(c,-2.5,-14,5,8,0,'#e2445c'); box(c,-13,-56,26,14,6,'#3a3546'); const k = Math.floor(this.t*6)%2; for (const s of [0,1]){ const f = on && k===s; if (f) dot(c,s?6:-6,-49,10,alpha('#ff5a4a',.35)); dot(c,s?6:-6,-49,4.6,f?'#ff5a4a':'#7a4450') } c.restore() },
        amigo(c,f,z){ const b = BICHOS[f.i], ok = this.total >= b.need, p = P(f.x,f.r,z), y = ok ? Math.abs(Math.sin(this.t*4+f.x))*-4 : 0; c.save(); c.translate(p[0],p[1]); ell(c,3,1,18,7,alpha('#241a30',.25)); c.translate(0,y);
          if (ok) bicho(c,b,{d:2,t:this.t,blink:Math.sin(this.t*1.7+f.x)>.96}); else { bicho(c,Object.assign({},b,{f:['#b9b2c4','#9d95aa','#7d758c'],b:'#c9c3d2',hat:''}),{d:2,t:0,blink:1}); box(c,-22,-62,44,18,9,'#4d2a63'); c.save(); c.translate(-11,-48); c.scale(.55,.55); higo(c,0); c.restore(); text(c,String(b.need),6,-52.5,{size:11.5}) } c.restore() },
        me(c){
          const b = BICHOS[this.who], R = this.row(this.r), k = this.hop, z0 = lerp(ALTO[(this.row(this.fr)||R).t]+(((this.row(this.fr)||R).t==='w')?.28:0), ALTO[(this.row(this.tr)||R).t]+(((this.row(this.tr)||R).t==='w')?.28:0), k<1?k:1), vr = this.vr===undefined?this.r:this.vr, hop = k<1 ? Math.sin(k*Math.PI)*.62 : 0, p = P(this.x,vr,z0); c.save(); c.translate(p[0],p[1]);
          if (this.dead==='agua'||this.dead==='corriente'){ const q = Math.min(1,this.deadT/.5); if (q < 1){ c.beginPath(); c.rect(-60,-120,120,124); c.clip(); c.translate(0,q*60); c.rotate(q*.6); bicho(c,b,{d:this.d,ko:1,t:this.t}) } c.restore(); return }
          ell(c,3,1,17*(1-hop*.3),6.5*(1-hop*.3),alpha('#241a30',.3));
          if (this.dead && this.dead!=='fuera'){ const q = Math.min(1,this.deadT/.55); c.translate(this.kv*ease.out(q)*54,-Math.sin(q*Math.PI)*52); c.rotate(this.kv*ease.out(q)*TAU*1.0); if (q >= 1) c.scale(1.12,.86); bicho(c,b,{d:2,ko:1,t:this.t}); c.restore(); if (q >= 1) for (let i=0;i<3;i++){ const a = this.t*5+i*TAU/3; dot(c,p[0]+this.kv*54+Math.cos(a)*20,p[1]-50+Math.sin(a)*6,3.4,'#ffd34a') } return }
          c.translate(0,-hop*Z); bicho(c,b,{d:this.d,t:this.t,sq:k<1?0:this.sq,up:k<.6,blink:Math.sin(this.t*2.3)>.97,nod:k>=1?Math.sin(this.t*3)*.7:0}); c.restore();
        }
      };
    }
  });
})();
