/* Rebanada: en el puesto del mercado nocturno la compra salta por los aires y hay que cortarla al vuelo. */
(() => {
  const {clamp, lerp, ease, rng, mix, lighten, darken, alpha, text, rr, box, dot, poly, vgrad, sprite, TAU} = Arcade;
  const G = 760, SZ = 110;   // SZ: lado del dibujo de cada alimento, centrado
  const el = (c,x,y,a,b,k,r=0) => { c.beginPath(); c.ellipse(x,y,Math.max(0,a),Math.max(0,b),r,0,TAU); c.fillStyle = k; c.fill() };
  const inside = (c,f,g) => { c.save(); c.beginPath(); f(); c.clip(); g(); c.restore() };
  const halo = (c,x,y,r,col,a) => { const g0 = c.globalAlpha; c.globalAlpha = g0*a; c.save(); c.translate(x-r,y-r); c.scale(r/30,r/30); sprite(c,'reb-gl-'+col,60,60,q => { const g = q.createRadialGradient(30,30,2,30,30,30); g.addColorStop(0,alpha(col,1)); g.addColorStop(.4,alpha(col,.4)); g.addColorStop(1,alpha(col,0)); q.fillStyle = g; q.fillRect(0,0,60,60) },0,0); c.restore(); c.globalAlpha = g0 };

  /* ---------- La compra ---------- */
  // a,b: radios · p: piel, borde y pulpa del corte · j: color del jugo · d: dibujo por fuera · s: dibujo del corte (elipse de radios 40 x 15)
  const ball = (c,a,b,k,dk) => { el(c,0,1.5,a,b,dk); inside(c,() => c.ellipse(0,1.5,a,b,0,0,TAU),() => { el(c,-a*.1,-b*.12,a*.98,b*.98,k); el(c,-a*.3,-b*.38,a*.52,b*.44,lighten(k,.16)); }) };
  const shine = (c,x,y,a,b,r=-.5) => el(c,x,y,a,b,'rgba(255,255,255,.7)',r);
  const leaf = (c,x,y,l,w,r,k) => { c.save(); c.translate(x,y); c.rotate(r); c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(l*.5,-w,l,0); c.quadraticCurveTo(l*.5,w,0,0); c.fillStyle = darken(k,.25); c.fill(); c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(l*.5,-w,l,0); c.quadraticCurveTo(l*.5,-w*.1,0,0); c.fillStyle = k; c.fill(); c.restore() };
  const FOOD = {
    sandia:{n:'Sandía', a:45, b:41, pts:10, j:'#ff4d5e', p:['#2f8f4e','#eaf7c8','#ff5a68'],
      d(c){ ball(c,45,41,'#5fbf5a','#1f6b3c'); inside(c,() => c.ellipse(0,1.5,45,41,0,0,TAU),() => { c.strokeStyle = '#2b8648'; c.lineCap = 'round'; c.lineWidth = 7; for (const x of [-34,-14,8,28]){ c.beginPath(); for (let y=-42;y<=44;y+=7) c.lineTo(x*Math.sqrt(Math.max(.05,1-(y/48)**2))+(y/7%2 ? 3 : -3),y); c.stroke() } }); shine(c,-19,-22,9,4.6); box(c,-3,-46,6,9,2.6,'#8a6a3c') },
      s(c){ for (const [x,y] of [[-20,-2],[-9,5],[2,-4],[13,4],[23,-1],[-1,9]]) el(c,x,y,2.6,1.5,'#3a1c22') }},
    naranja:{n:'Naranja', a:33, b:33, pts:10, j:'#ffa226', p:['#ff9420','#fff0cf','#ffab35'],
      d(c){ ball(c,33,33,'#ff9d24','#d2600e'); for (const [x,y] of [[8,10],[16,-4],[-4,18],[20,14],[2,-2],[-14,8],[10,24]]) dot(c,x,y,1.3,'#d9700f'); shine(c,-14,-16,7,3.8); leaf(c,2,-31,20,8,-.35,'#5fb04e'); dot(c,0,-31,3.6,'#4a7f3c') },
      s(c){ c.strokeStyle = '#fff0cf'; c.lineWidth = 2; for (let i=0;i<5;i++){ const a = i*Math.PI/5; c.beginPath(); c.moveTo(-Math.cos(a)*34,-Math.sin(a)*12); c.lineTo(Math.cos(a)*34,Math.sin(a)*12); c.stroke() } }},
    kiwi:{n:'Kiwi', a:31, b:26, pts:12, j:'#a4d63c', p:['#8a6338','#cfe88a','#9fd23a'],
      d(c){ ball(c,31,26,'#a87c48','#64431f'); c.strokeStyle = '#7d5830'; c.lineWidth = 1.8; c.lineCap = 'round'; for (let i=0;i<14;i++){ const x = -22+(i*17%45), y = -14+(i*11%31); if (x*x/800+y*y/520 < 1){ c.beginPath(); c.moveTo(x,y); c.lineTo(x+3,y+3.6); c.stroke() } } shine(c,-12,-12,6,2.8); el(c,30,1,3,4.6,'#4f3418') },
      s(c){ el(c,0,0,11,4.4,'#f4f8d4'); for (let i=0;i<14;i++){ const a = i*TAU/14; el(c,Math.cos(a)*18,Math.sin(a)*7,2.2,1.3,'#2c2a1c') } }},
    tomate:{n:'Tomate', a:34, b:30, pts:10, j:'#ff4a35', p:['#e23a2c','#ff7d62','#ff5a44'],
      d(c){ ball(c,34,30,'#ee4434','#a51d20'); el(c,14,8,9,14,'#e03a2e',-.4); shine(c,-15,-14,8,4); for (let i=0;i<5;i++) leaf(c,0,-26,17,5,i*TAU/5+.3,'#57a84c'); box(c,-2.4,-37,5,11,2.4,'#3f7d3a') },
      s(c){ for (const [x,y,a,b] of [[-17,0,10,5.6],[17,0,10,5.6],[0,-6,8,3.6],[0,7,8,3.6]]){ el(c,x,y,a,b,'#ffb14a'); for (const d of [-3.6,0,3.6]) el(c,x+d,y,1.5,1.1,'#fff0c0') } }},
    aguacate:{n:'Aguacate', a:29, b:37, pts:12, j:'#b9d85a', p:['#3f5c2e','#a8c94e','#eef0a2'],
      d(c){ const f = (k,q) => { c.beginPath(); c.moveTo(0,-39*q); c.bezierCurveTo(17*q,-39*q,16*q,-14*q,26*q,2*q); c.bezierCurveTo(38*q,26*q,18*q,39*q,0,39*q); c.bezierCurveTo(-18*q,39*q,-38*q,26*q,-26*q,2*q); c.bezierCurveTo(-16*q,-14*q,-17*q,-39*q,0,-39*q); c.fillStyle = k; c.fill() }; f('#263d20',1); c.save(); c.translate(-1.4,-1.4); f('#4b7038',.93); c.translate(-4,-3); f('#5f8a45',.66); c.restore(); for (const [x,y] of [[8,8],[14,20],[-2,24],[4,-12],[-12,28],[18,6]]) dot(c,x,y,1.6,'#34522a'); shine(c,-12,-2,3.8,9,.35); box(c,-2.6,-43,5.4,7,2.4,'#8a6a3c') },
      s(c){ el(c,0,1,14,6.4,'#8a4f22'); el(c,-2,-.6,11,4.6,'#b8733a'); el(c,-5,-2,4,1.4,'#e0a568') }},
    limon:{n:'Limón', a:35, b:26, pts:10, j:'#ffe23c', p:['#ffd92e','#fffbd8','#fff07a'],
      d(c){ el(c,33,1,8,6.4,'#c99a10'); el(c,-33,1,8,6.4,'#e6b916'); ball(c,33,26,'#ffdd35','#cf9f12'); for (const [x,y] of [[8,10],[16,2],[-4,14],[2,2],[-16,8],[20,10]]) dot(c,x,y,1.2,'#dcae1a'); shine(c,-14,-13,8,3.4); leaf(c,-34,-3,18,7,-1.9,'#6cb84e') },
      s(c){ c.strokeStyle = '#fffbd8'; c.lineWidth = 2; for (let i=0;i<4;i++){ const a = i*Math.PI/4+.3; c.beginPath(); c.moveTo(-Math.cos(a)*34,-Math.sin(a)*12); c.lineTo(Math.cos(a)*34,Math.sin(a)*12); c.stroke() } }},
    berenjena:{n:'Berenjena', a:27, b:42, pts:12, j:'#d9c9f0', p:['#5a2c72','#d9c48c','#f6eccc'],
      d(c){ c.save(); c.translate(0,4); ball(c,27,37,'#74408f','#3f1d55'); c.restore(); shine(c,-12,2,4.4,14,.15); for (let i=0;i<5;i++) leaf(c,0,-30,20,7,.1+i*.74,'#5fa650'); box(c,-4,-46,8,16,3.6,'#4a8640'); box(c,-4,-46,3.4,14,1.7,'#7cc268') },
      s(c){ for (let i=0;i<9;i++) el(c,-24+i*6,(i%3-1)*4.6,1.6,1,'#b99a58') }},
    cebolla:{n:'Cebolla', a:32, b:30, pts:10, j:'#f7d8ea', p:['#a83a6c','#e7a7c6','#fdf0f6'],
      d(c){ poly(c,[[-7,-26],[-2,-43],[2,-36],[6,-44],[8,-26]],'#c9a068'); ball(c,32,30,'#c04a80','#7c2550'); inside(c,() => c.ellipse(0,1.5,32,30,0,0,TAU),() => { c.strokeStyle = '#96345f'; c.lineWidth = 2; for (const x of [-22,-9,9,22]){ c.beginPath(); c.moveTo(0,-32); c.quadraticCurveTo(x*1.5,2,0,34); c.stroke() } }); shine(c,-14,-12,5,8,.5); c.strokeStyle = '#d8c096'; c.lineWidth = 2; c.lineCap = 'round'; for (const x of [-5,0,5]){ c.beginPath(); c.moveTo(x*.5,31); c.lineTo(x*1.3,39); c.stroke() } },
      s(c){ for (const [a,b] of [[30,11],[21,7.6],[12,4.4]]){ c.strokeStyle = '#d77fa8'; c.lineWidth = 2.2; c.beginPath(); c.ellipse(0,0,a,b,0,0,TAU); c.stroke() } }},
    pan:{n:'Hogaza', a:42, b:29, pts:12, j:'#f2cf94', p:['#a8622c','#e2a75e','#fdeccb'],
      d(c){ ball(c,42,29,'#d8893e','#8a4a1c'); c.lineCap = 'round'; for (const x of [-20,0,20]){ c.strokeStyle = '#9a5522'; c.lineWidth = 7; c.beginPath(); c.moveTo(x-7,-14); c.quadraticCurveTo(x+3,-2,x+5,12); c.stroke(); c.strokeStyle = '#fbdca2'; c.lineWidth = 4; c.beginPath(); c.moveTo(x-6,-13); c.quadraticCurveTo(x+4,-2,x+5.6,11); c.stroke() } for (const [x,y] of [[-30,6],[30,-6],[-10,18],[12,20],[33,8]]) el(c,x,y,2,1.4,'#fff4da') },
      s(c){ for (const [x,y,r] of [[-22,1,2.6],[-10,-4,1.8],[-5,5,2.8],[8,-2,2.4],[18,4,1.8],[25,-1,2.4]]) el(c,x,y,r,r*.6,'#e5c08a') }},
    queso:{n:'Queso de bola', a:34, b:32, pts:14, j:'#ffd76a', p:['#d4342f','#ffe9a0','#ffcf52'],
      d(c){ ball(c,34,32,'#e8443a','#97191f'); inside(c,() => c.ellipse(0,1.5,34,32,0,0,TAU),() => { box(c,-40,-4,80,15,0,'#fff2d2'); box(c,-40,-4,80,3,0,'#ffffff'); for (let i=0;i<9;i++) poly(c,[[-36+i*9,8],[-31.5+i*9,1],[-27+i*9,8]],i%2?'#e8443a':'#3f8f6a') }); shine(c,-14,-17,8,3.8) },
      s(c){ for (const [x,y,r] of [[-19,1,4.6],[-5,-4,3],[5,4,5],[19,-1,3.8],[-7,7,2.4]]){ el(c,x,y,r,r*.55,'#e2a42c'); el(c,x+.4,y+.8,r*.76,r*.36,'#f2ba3e') } }}
  };
  const KEYS = Object.keys(FOOD);
  // Cosas que no se tocan y ayudas
  const pot = c => { // olla de hierro enfadada
    el(c,0,31,28,7,'#20232e'); for (const s of [-1,1]){ c.strokeStyle = '#20232e'; c.lineWidth = 8; c.beginPath(); c.arc(s*34,2,8.6,0,TAU); c.stroke(); c.strokeStyle = '#6d7690'; c.lineWidth = 4; c.beginPath(); c.arc(s*34,1.4,8.6,0,TAU); c.stroke() }
    box(c,-34,-18,68,52,16,'#20232e'); box(c,-32,-18,64,48,14,'#4b5268'); box(c,-32,-18,20,46,12,'#6a738c'); box(c,-37,-23,74,11,5.5,'#20232e'); box(c,-36,-24,72,8.6,4.3,'#7d88a4'); box(c,-30,-23,36,2.8,1.4,'#b9c4d8'); c.beginPath(); c.arc(0,-23,27,Math.PI,0); c.closePath(); c.fillStyle = '#20232e'; c.fill(); c.beginPath(); c.arc(0,-24,24,Math.PI,0); c.closePath(); c.fillStyle = '#59617a'; c.fill(); el(c,-9,-36,9,4,'#8a94b0',-.4); box(c,-7,-54,14,9,4,'#20232e'); box(c,-6,-54,12,6,3,'#ff5b3a');
    for (const x of [-11,11]){ dot(c,x,2,7,'#fff6e6'); dot(c,x*.86,3.6,3.4,'#20232e') } c.strokeStyle = '#20232e'; c.lineWidth = 4.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-19,-8); c.lineTo(-5,-3); c.moveTo(19,-8); c.lineTo(5,-3); c.stroke(); c.lineWidth = 3.4; c.beginPath(); c.arc(0,20,7,Math.PI*1.15,Math.PI*1.85); c.stroke() };
  const cactus = c => { // cactus en maceta
    box(c,-20,14,40,26,6,'#7a3a22'); box(c,-19,14,38,22,6,'#d0683a'); box(c,-19,14,12,22,5,'#ee8f5c'); box(c,-24,10,48,10,4,'#7a3a22'); box(c,-23,9,46,8,4,'#e07b48'); for (const [x,y,w,hh] of [[-34,-20,14,26],[20,-28,14,26]]){ box(c,x,y,w,hh,7,'#1f6a4c'); box(c,x+1,y,w-4,hh-3,5,'#3fae72'); } box(c,-30,-4,20,11,5,'#2c8a5e'); box(c,10,-10,18,11,5,'#2c8a5e'); box(c,-17,-46,34,58,17,'#1f6a4c'); box(c,-16,-46,30,56,15,'#3fae72'); box(c,-13,-42,9,48,4.5,'#74d59a');
    c.strokeStyle = '#fff6d8'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); for (const [x,y] of [[-15,-30],[14,-34],[-15,-2],[14,2],[0,-42],[4,-4],[-4,6],[-32,-12],[30,-20],[10,-20]]){ c.moveTo(x-3,y-3); c.lineTo(x+3,y+3); c.moveTo(x+3,y-3); c.lineTo(x-3,y+3) } c.stroke(); for (const x of [-7,7]){ dot(c,x,-20,5.4,'#fffaf0'); dot(c,x*.8,-18.6,2.7,'#1c2a22') } c.strokeStyle = '#1c4a34'; c.lineWidth = 3; c.beginPath(); c.moveTo(-12,-28); c.lineTo(-3,-24); c.moveTo(12,-28); c.lineTo(3,-24); c.moveTo(-4,-8); c.quadraticCurveTo(0,-12,4,-8); c.stroke(); for (let i=0;i<5;i++) dot(c,Math.cos(i*TAU/5)*5,-48+Math.sin(i*TAU/5)*4,4,'#ff6fa0'); dot(c,0,-48,3.4,'#ffd84a') };
  const ice = c => { poly(c,[[-26,-16],[0,-30],[28,-16],[28,16],[0,32],[-26,16]],'#3f93bf'); poly(c,[[-26,-16],[0,-3],[0,32],[-26,16]],'#8fdcf2'); poly(c,[[0,-3],[28,-16],[28,16],[0,32]],'#5bb8de'); poly(c,[[-26,-16],[0,-30],[28,-16],[0,-3]],'#dcf8ff'); poly(c,[[-21,-8],[-12,-4],[-12,17],[-21,12]],'#c8f2fc'); for (const x of [-13,-3]) dot(c,x-2,10,2.4,'#1c4a68'); c.strokeStyle = '#1c4a68'; c.lineWidth = 2; c.beginPath(); c.arc(-10,14,3,.4,2.8); c.stroke() };
  const pepper = c => { c.lineCap = 'round'; for (const [w,k] of [[25,'#8f1420'],[20,'#f03a2c']]){ c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(-16,-18); c.quadraticCurveTo(20,-16,20,14); c.stroke(); c.lineWidth = w*.5; c.beginPath(); c.moveTo(20,14); c.quadraticCurveTo(20,30,8,36); c.stroke() } c.strokeStyle = '#ff8a70'; c.lineWidth = 5; c.beginPath(); c.moveTo(-14,-23); c.quadraticCurveTo(12,-24,20,-6); c.stroke(); box(c,-31,-26,14,18,6,'#3f8a3c'); box(c,-31,-26,8,16,5,'#74c25a'); c.strokeStyle = '#3f8a3c'; c.lineWidth = 6; c.beginPath(); c.moveTo(-28,-22); c.quadraticCurveTo(-38,-28,-36,-38); c.stroke(); for (const x of [2,14]){ dot(c,x,-10,4.6,'#fff'); dot(c,x+1,-9,2.4,'#2a0f12') } };
  const EXTRA = {olla:{a:36,b:38,d:pot,bad:1}, cactus:{a:30,b:42,d:cactus,bad:1}, hielo:{a:28,b:30,d:ice,aid:'hielo'}, guindilla:{a:28,b:32,d:pepper,aid:'guindilla'}};
  const def = k => FOOD[k] || EXTRA[k];

  /* ---------- El puesto ---------- */
  function stall(c,W,H){
    c.fillStyle = vgrad(c,0,H,'#5a1b33','#7c2a3c','#a34a3f'); c.fillRect(0,0,W,H); const r = rng(11);
    // calle al fondo con puestos lejanos
    for (let i=0;i<Math.ceil(W/96)+1;i++){ const x = i*96-30, y = H*.5+(i%2)*14, k = ['#8f3344','#7a2c48','#9c4040'][i%3]; c.fillStyle = k; c.fillRect(x,y,82,H*.5); for (let s=0;s<6;s++){ c.fillStyle = s%2 ? '#c9705a' : '#8f3344'; c.beginPath(); c.moveTo(x-5+s*15.4,y-20); c.lineTo(x+10.4+s*15.4,y-20); c.lineTo(x+10.4+s*15.4,y); c.arc(x+2.7+s*15.4,y,7.7,0,Math.PI); c.fill() } box(c,x+8,y+22,66,34,5,'#e8935a'); box(c,x+8,y+22,66,12,5,'#f7b872'); for (let q=0;q<5;q++) dot(c,x+17+q*12,y+52,7,['#b8433e','#c9703c','#8f8a40'][(q+i)%3]) }
    c.fillStyle = 'rgba(90,27,51,.45)'; c.fillRect(0,0,W,H);
    // estanterías con tarros a los lados, para no distraer en el centro
    for (const sx of W > 560 ? [0,W-126] : [-62,W-64]) for (let row=0;row<3;row++){ const y = 170+row*104; box(c,sx-6,y+44,138,10,3,'#4a1c26'); box(c,sx-6,y+43,138,6,3,'#b4643c'); for (let i=0;i<4;i++){ const x = sx+5+i*31, hh = 26+((i*7+row*5)%4)*4, k = ['#d99a3c','#8fa648','#c45a4a','#d8b48a','#a85a78'][(i+row*2)%5]; box(c,x,y+43-hh,25,hh,6,darken(k,.32)); box(c,x+1,y+43-hh,22,hh-1,6,mix(k,'#7c2a3c',.22)); box(c,x+4,y+48-hh,4,hh-12,2,'rgba(255,240,215,.45)'); box(c,x+2,y+37-hh,21,8,3,'#e8c48f'); box(c,x+6,y+43-hh*.62,13,hh*.32,2,'#fbeed4') } }
    const g = c.createRadialGradient(W/2,H*.42,20,W/2,H*.42,Math.max(W,H)*.62); g.addColorStop(0,'rgba(255,190,110,.34)'); g.addColorStop(1,'rgba(255,170,90,0)'); c.fillStyle = g; c.fillRect(0,0,W,H);
  }
  function awning(c,W){ // toldo a rayas, W x 74
    const n = Math.round(W/38), w = W/n; for (let i=0;i<n;i++){ const k = i%2 ? '#fff0d8' : '#e8323c'; c.fillStyle = darken(k,.25); c.beginPath(); c.rect(i*w,0,w+.5,46); c.fill(); c.beginPath(); c.arc(i*w+w/2,49,w/2,0,Math.PI); c.fill(); c.fillStyle = k; c.beginPath(); c.rect(i*w,0,w+.5,43); c.fill(); c.beginPath(); c.arc(i*w+w/2,43,w/2,0,Math.PI); c.fill(); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(i*w+3,0,5,42) } c.fillStyle = 'rgba(60,10,30,.22)'; c.fillRect(0,34,W,9);
  }
  function counter(c,W){ // mostrador con cajas, W x 96
    c.fillStyle = '#5c2618'; c.fillRect(0,30,W,28);
    for (let i=0;i<Math.ceil(W/118)+1;i++){ const x = i*118-28; for (let q=0;q<7;q++){ const k = [['#ff9d24','#d2600e'],['#ee4434','#a51d20'],['#5fbf5a','#1f6b3c'],['#ffdd35','#cf9f12']][i%4]; dot(c,x+14+q*13.6,24+(q%2)*4,11,k[1]); dot(c,x+13+q*13.6,22.6+(q%2)*4,9.6,k[0]); dot(c,x+10+q*13.6,19+(q%2)*4,3,'rgba(255,255,255,.5)') } box(c,x,28,110,38,4,'#6e3420'); for (let q=0;q<2;q++){ box(c,x,29+q*17,110,15,3,'#c97a42'); box(c,x+2,30+q*17,106,4,2,'#eaa566'); dot(c,x+7,37+q*17,1.8,'#6e3420'); dot(c,x+103,37+q*17,1.8,'#6e3420') } }
    c.fillStyle = '#4a1420'; c.fillRect(0,56,W,44); c.fillStyle = '#b5523a'; c.fillRect(0,56,W,15); c.fillStyle = '#e08a56'; c.fillRect(0,56,W,5); c.fillStyle = '#5a1b28'; c.fillRect(0,72,W,30); c.fillStyle = '#6f2632'; for (let x=6;x<W;x+=58) rr(c,x,76,50,30,4), c.fill();
  }

  /* ---------- Música: rumba del mercado en la menor ---------- */
  const song = {bpm:112, swing:.08, tracks:[
    {w:'triangle', v:.17, len:.75, seq:`E5 . . D5 C5 . B4 . C5 - . A4 . . B4 C5 | D5 . . C5 B4 . A4 . B4 - . G4 . . A4 B4 | C5 . . B4 A4 . G4 . A4 - . F4 . . G4 A4 | G#4 . B4 . E5 . D5 . C5 . B4 . G#4 . . .
      | A4 . C5 . E5 . . E5 F5 . E5 . C5 . . . | B4 . D5 . G5 . . G5 F5 . E5 . D5 . . . | A4 . C5 . F5 . . E5 D5 . C5 . A4 . . . | B4 . . C5 B4 . G#4 . A4 - - . . . . .`.replace(/\|/g,' ')},
    {w:'square', v:.032, len:.35, lp:1700, seq:`A3+C4+E4 . . A3+C4+E4 . . A3+C4+E4 . . . A3+C4+E4 . A3+C4+E4 . A3+C4+E4 . G3+B3+D4 . . G3+B3+D4 . . G3+B3+D4 . . . G3+B3+D4 . G3+B3+D4 . G3+B3+D4 .
      F3+A3+C4 . . F3+A3+C4 . . F3+A3+C4 . . . F3+A3+C4 . F3+A3+C4 . F3+A3+C4 . E3+G#3+B3 . . E3+G#3+B3 . . E3+G#3+B3 . . . E3+G#3+B3 . E3+G#3+B3 . E3+G#3+B3 .`},
    {w:'triangle', v:.22, len:.8, seq:'A2 - . . . . E3 . A2 - . . C3 . . . G2 - . . . . D3 . G2 - . . B2 . . . F2 - . . . . C3 . F2 - . . A2 . . . E2 - . . . . B2 . E2 - . . G#2 . . .'}
  ], drums:{k:'x.....x...x.....', s:'...x......x..x..', h:'x.xxx.xxx.xxx.xx'}};

  Arcade.add({
    id:'rebanada', name:'Rebanada', cat:'habilidad', w:420, h:540, color:'#e8323c', world:'#5a1b28',
    tagline:'La compra sale volando del mostrador: córtala al vuelo y esquiva las ollas.',
    how:[['Dedo o ratón','Mantén pulsado y desliza para cortar'],['Flechas + Espacio','Mueve el cuchillo y corta; mantén Espacio para seguir cortando'],['Tres o más de un tajo','Combo con premio'],['Ollas y cactus','Ni rozarlos']],
    levels:'libre', levelNames:n => ['Desayuno','Aperitivo','Comida','Merienda','Cena','Verbena','Banquete','Fiesta mayor'][Math.min(7,n-1)], scoreName:'Puntos',
    options:[{id:'modo',label:'Modo',choices:[{id:'normal',label:'Normal'},{id:'crono',label:'60 segundos'},{id:'zen',label:'Zen'}]}],
    trophies:[
      {id:'pinche', name:'Pinche de cocina', desc:'Corta 25 alimentos en una partida'},
      {id:'trio', name:'Brocheta', desc:'Corta 4 alimentos de un solo tajo'},
      {id:'medio', name:'Justo por la mitad', desc:'Haz 5 cortes centrados en una partida'},
      {id:'prisa', name:'Hora punta', desc:'Consigue 600 puntos en 60 segundos'},
      {id:'maestro', name:'Cuchillo de oro', desc:'Llega al nivel 6 en modo Normal'}],
    song, demoLevel:3,
    view:a => a < 420/540 ? {w:420, h:Math.round(Math.min(914,420/a))} : {w:Math.round(clamp(540*a,420,900)), h:540},
    create(h){
      const fx = h.fx, R = (a,b) => a+h.rnd()*(b-a);
      return {
        W:420, H:540,
        start(level){
          Object.assign(this, {modo:h.opt('modo'), t:0, items:[], halves:[], drops:[], splats:[], q:[], wait:.5, lives:3, cuts:0, inLevel:0, level, tr:{}, sw:null, swings:0, best:0, center:0, slow:0, hot:0, safe:0, clock:60, combo:null, kx:this.W/2, ky:this.H*.5, kOn:false, kd:[1,-.35], kcool:0, kstr:null, bt:.4, plan:null, last:null, hurt:0, bag:[], over:false, sinceBad:0, sinceAid:0, rec:false, best0:h.best});
        },
        need(){ return 14+this.level*2 },
        diff(){ return this.modo==='crono' ? 2+(60-this.clock)/12 : this.modo==='zen' ? Math.min(3,this.level) : this.level },
        next(){ if (!this.bag.length){ this.bag = KEYS.slice(); for (let i=this.bag.length-1;i>0;i--){ const j = Math.floor(h.rnd()*(i+1)); [this.bag[i],this.bag[j]] = [this.bag[j],this.bag[i]] } } return this.bag.pop() },
        /* Una tanda: varias piezas con lanzamientos desfasados. Las ollas nunca salen pegadas a la comida: caen en otra franja. */
        wave(){
          const D = this.diff(), n = Math.min(6, 1+Math.floor(h.rnd()*Math.min(4.6,1+D*.55))+(D > 5 ? 1 : 0)), f = h.rnd() < .5, lanes = []; for (let i=0;i<8;i++) lanes.push(i); for (let i=7;i>0;i--){ const j = Math.floor(h.rnd()*(i+1)); [lanes[i],lanes[j]] = [lanes[j],lanes[i]] }
          let at = 0; for (let i=0;i<n;i++){ this.q.push({k:this.next(), at, lane:lanes[i]}); at += f ? R(.02,.09) : R(.18,.42)/(1+D*.05) }
          if (this.modo!=='zen'){ this.sinceBad++; if (D > 1 && h.rnd() < Math.min(.72,.1+D*.09)+(this.sinceBad>3?.3:0)){ this.sinceBad = 0; const m = D > 6 && h.rnd()<.4 ? 2 : 1; for (let i=0;i<m;i++) this.q.push({k:h.rnd()<.6?'olla':'cactus', at:R(0,at), lane:lanes[7-i]}) } }
          this.sinceAid++; if (this.sinceAid > 5 && h.rnd() < .3){ this.sinceAid = 0; this.q.push({k:h.rnd()<.5?'hielo':'guindilla', at:R(0,at), lane:lanes[6]}) }
          this.wait = at+Math.max(.75, 1.75-D*.09)+(n > 3 ? .35 : 0);
        },
        toss(o){
          const F = def(o.k), W = this.W, H = this.H, m = Math.min(70,W*.13), x = m+(W-2*m)*(o.lane+.5)/8, y = H+50; let vx = 0, vy = 0, sep = -1;
          // de varias trayectorias posibles se queda con la que más separa la comida de lo que no se toca
          for (let i=0;i<9 && sep < 105;i++){ const v = -Math.sqrt(2*G*(y-R(H*.2+20,H*.46))), T = -2*v/G, u = (clamp(x+R(-1,1)*Math.min(150,W*.26),m,W-m)-x)/T; let q = 999; for (const b of this.items) if (!!b.bad !== !!F.bad) for (let t=.3;t<T;t+=.1) q = Math.min(q,Math.hypot(x+u*t-b.x-b.vx*t, y+v*t-b.y-b.vy*t)); if (q > sep){ sep = q; vx = u; vy = v } }
          this.items.push({k:o.k, F, x, y, vx, vy, r:R(0,TAU), w:R(-1,1)*2.6, bad:!!F.bad, aid:F.aid, t:0, s:Math.random()*9}); if (F.bad){ const it = this.items[this.items.length-1]; it.r = R(-.3,.3); it.w = R(-.7,.7); h.tone({f:150,to:210,d:.22,w:'sawtooth',v:.07,lp:900}) } else h.noise({f:420+h.rnd()*200,to:900,d:.16,v:.09});
        },
        input(a){
          if (['left','right','up','down'].includes(a)) this.kOn = true;
          if (a==='action'){ this.kOn = true; if (this.kcool > 0) return; this.kcool = .16; const L = 82, [dx,dy] = this.kd; this.kstr = {t:0, x0:this.kx-dx*L, y0:this.ky-dy*L, x1:this.kx+dx*L, y1:this.ky+dy*L}; this.begin('k',this.kstr.x0,this.kstr.y0) }
        },
        pointer(e){
          const id = 'p'+(e.id||0); if (e.type==='down'){ this.kOn = false; this.begin(id,e.x,e.y) } else if (e.type==='move'){ if (this.tr[id] && this.tr[id].on){ if (!h.held.has('ptr')) this.tr[id].on = false; else this.slide(id,e.x,e.y) } } else if (e.type==='up' && this.tr[id]) this.tr[id].on = false;
        },
        begin(id,x,y){ this.tr[id] = {on:true, p:[{x,y,t:this.t}], n:0, hits:[], acc:0, sound:0} },
        // Segmento nuevo del tajo: corta todo lo que toque
        slide(id,x,y){
          const s = this.tr[id]; if (!s) return; const a = s.p[s.p.length-1], d = Math.hypot(x-a.x,y-a.y); if (d < 3) return; s.p.push({x,y,t:this.t}); if (s.p.length > 26) s.p.shift();
          s.acc += d; if (s.acc > 70 && this.t-s.sound > .16){ s.sound = this.t; s.acc = 0; h.noise({f:2600,to:5200,d:.09,v:.1}) }
          const b0 = s.p[Math.max(0,s.p.length-4)], ang = Math.atan2(y-b0.y,x-b0.x); if (this.t-b0.t > .22 && Math.hypot(x-b0.x,y-b0.y) < 14) return;
          for (const it of this.items.slice()){ if (it.gone || it.y > this.H+20 || (it.bad && this.safe > 0)) continue; const ux = x-a.x, uy = y-a.y, k = clamp(((it.x-a.x)*ux+(it.y-a.y)*uy)/(d*d),0,1), q = Math.hypot(a.x+ux*k-it.x,a.y+uy*k-it.y), rad = Math.min(it.F.a,it.F.b)*(it.bad ? .72 : 1)+(it.bad ? 0 : 5); if (q >= rad) continue; this.touch(it,ang,x,y,s); if (this.over || it.bad) return }
        },
        touch(it,ang,x,y,s){
          it.gone = true; this.items.splice(this.items.indexOf(it),1);
          if (it.bad) return this.clonk(it,ang); if (it.aid) return this.aid(it);
          // distancia con signo del corte al centro, medida en perpendicular al tajo
          const off0 = -(it.x-x)*Math.sin(ang)+(it.y-y)*Math.cos(ang), off = clamp(-off0, -it.F.b*.45, it.F.b*.45), F = it.F, col = F.j; this.cuts++; this.inLevel++;
          let pts = F.pts; const mid = Math.abs(off) < 4.5; if (mid){ this.center++; pts += 5; if (this.center===5) h.trophy('medio') } if (this.hot > 0) pts *= 2; this.score += pts;
          for (const side of [-1,1]){ const nx = -Math.sin(ang)*side, ny = Math.cos(ang)*side; this.halves.push({k:it.k, F, x:it.x, y:it.y, vx:it.vx*.6+nx*105+Math.cos(ang)*30, vy:Math.min(it.vy*.45,60)+ny*105-90, r:0, w:side*R(1.6,3.4), a:ang, r0:it.r, off, side, t:0}) }
          const n = 11; for (let i=0;i<n;i++){ const a = ang+(h.rnd()<.5?0:Math.PI)+R(-.8,.8), v = R(70,330); this.drops.push({x:it.x,y:it.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-60,r:R(2.4,6.5),c:i%4 ? col : lighten(col,.4),t:0,l:R(.5,.9)}) } if (this.drops.length > 150) this.drops.splice(0,this.drops.length-150);
          if (this.splats.length > 9) this.splats.shift(); this.splats.push({x:it.x,y:it.y,c:col,r:R(16,28),a:ang,s:Math.floor(R(0,99)),t:0});
          fx.ring(it.x,it.y,{color:'#fff6e4',r:46,width:4,life:.22}); h.noise({f:3600,to:900,d:.1,v:.22}); h.tone({f:300+Math.min(8,s.hits.length)*55,to:130,d:.11,w:'triangle',v:.24}); h.buzz(10);
          if (mid && !s.hits.length) fx.text(it.x,it.y-F.b-12,'¡Al centro!',{color:'#fff6e4',size:14,stroke:'#7c1c2a'});
          s.hits.push(this.t); const c = this.combo && this.combo.s===s && this.t-this.combo.t < .5 ? this.combo : (this.payCombo(), this.combo = {s,n:0,t:0,x:0,y:0}); c.n++; c.t = this.t; c.x = it.x; c.y = it.y; if (c.n >= 3){ fx.stop(35); fx.shake(2.5) }
          if (this.cuts===25) h.trophy('pinche'); if (!this.rec && this.best0 > 100 && this.score > this.best0){ this.rec = true; fx.text(this.W/2,130,'¡Récord!',{color:'#ffe08a',size:22,stroke:'#7c1c2a',life:1.4}); h.sfx('clear') }
          if (this.modo!=='crono' && this.inLevel >= this.need()){ this.inLevel = 0; this.level++; h.levelUp(this.level); h.sfx('levelup'); h.tempo(Math.min(1.22,1+(this.level-1)*.025)); if (this.modo==='normal'){ if (this.lives < 3 && this.level%2){ this.lives++; fx.text(this.W/2,this.H*.32,'+1 vida',{color:'#c9ffd0',size:18,stroke:'#1f5a3c',life:1.2}) } if (this.level >= 6) h.trophy('maestro') } for (const x2 of [.2,.8]) fx.burst(this.W*x2,80,{n:18,colors:['#e8323c','#ffd84a','#fff0d8','#5fbf5a'],speed:220,size:8,life:1.4,shape:'confetti'}) }
          if (this.modo==='crono' && this.score >= 600) h.trophy('prisa');
        },
        payCombo(){
          const c = this.combo; this.combo = null; if (!c) return; this.best = Math.max(this.best,c.n); if (c.n < 3) return; const b = c.n*(c.n-1)*5*(this.hot > 0 ? 2 : 1); this.score += b; if (c.n >= 4) h.trophy('trio');
          fx.text(clamp(c.x,90,this.W-90),clamp(c.y-30,110,this.H-120),['¡Trío!','¡Póquer!','¡De cinco!'][c.n-3]||`¡${c.n} de un tajo!`,{color:'#ffe08a',size:24,stroke:'#7c1c2a',life:1.1}); fx.text(clamp(c.x,90,this.W-90),clamp(c.y-4,136,this.H-94),'+'+b,{color:'#fff6e4',size:17,stroke:'#7c1c2a',life:1.1}); for (let i=0;i<Math.min(6,c.n);i++) h.tone({f:440*2**([0,3,7,12,15,19][i]/12),d:.16,w:'triangle',v:.2,at:i*.05}); h.buzz(25);
        },
        aid(it){
          const cold = it.aid==='hielo'; if (cold) this.slow = 4; else this.hot = 6; h.sfx('power',{pitch:cold?.8:1.2}); if (cold) h.tone({f:1900,to:900,d:.5,w:'sine',v:.12}); fx.ring(it.x,it.y,{color:cold?'#c8f2fc':'#ff8a50',r:110,width:12,life:.6}); fx.burst(it.x,it.y,{n:22,colors:cold?['#dcf8ff','#8fdcf2','#fff']:['#ff5b3a','#ffb03a','#ffe08a'],speed:290,size:8,life:.8,shape:cold?'sq':'star'}); fx.text(it.x,it.y-40,cold?'¡A cámara lenta!':'¡Puntos dobles!',{color:cold?'#dcf8ff':'#ffe08a',size:18,stroke:'#5a1b28',life:1.2});
        },
        clonk(it,ang){
          for (const s of Object.values(this.tr)) s.on = false; this.kstr = null; this.combo = null; this.hurt = 1; this.safe = .8; const pot = it.k==='olla'; h.sfx(pot?'metal':'error',{pitch:pot?.45:1}); h.sfx('hit',{pitch:.7}); h.buzz(90); fx.shake(9); fx.stop(110); fx.burst(it.x,it.y,{n:18,colors:pot?['#ffe08a','#fff6e4','#7d88a4']:['#3fae72','#74d59a','#fff6d8'],speed:300,size:7,life:.6,shape:'star'}); this.halves.push({whole:it, x:it.x, y:it.y, vx:Math.cos(ang)*170, vy:-260, r:it.r, w:7, t:0});
          if (this.modo==='crono'){ this.clock = Math.max(.5,this.clock-4); fx.text(it.x,it.y-40,'−4 s',{color:'#ffb0a0',size:22,stroke:'#5a1b28',life:1.2}) } else { this.lives--; fx.text(it.x,it.y-40,pot?'¡Clonc!':'¡Ay, pincha!',{color:'#ffd0c0',size:20,stroke:'#5a1b28',life:1.2}); if (this.lives <= 0) this.end(pot?'¡Clonc!':'¡Ay, pincha!',pot?'El cuchillo ha dado contra la olla.':'El cactus no estaba en la lista de la compra.') }
        },
        miss(it){ if (it.bad || it.aid || this.modo!=='normal' || this.safe > 0) return; this.safe = .8; this.lives--;   // un solo tropiezo cada vez, aunque caigan varios
          this.hurt = .6; h.sfx('drop'); h.sfx('error',{pitch:1.2}); fx.text(clamp(it.x,60,this.W-60),this.H-104,'¡Se escapa!',{color:'#ffd0c0',size:16,stroke:'#5a1b28',life:1}); fx.shake(3); if (this.lives <= 0) this.end('¡Se ha escapado la compra!','Demasiados alimentos han vuelto al suelo.') },
        end(title,txt){ if (this.over) return; this.payCombo(); this.over = true; h.sfx(title==='¡Tiempo!'||title==='Cocina recogida'?'win':'lose'); const st = [['Cortes',this.cuts],['Mejor tajo',this.best],['Al centro',this.center]]; h.over({title, text:txt, stats:st}) },
        fly(o,dt,g=G){ o.vy += g*dt; o.x += o.vx*dt; o.y += o.vy*dt; o.r += o.w*dt; o.t += dt },
        update(dt0){
          this.t += dt0; this.slow = Math.max(0,this.slow-dt0); this.hot = Math.max(0,this.hot-dt0); this.safe = Math.max(0,this.safe-dt0); this.hurt = Math.max(0,this.hurt-dt0*1.6); this.kcool = Math.max(0,this.kcool-dt0); const D = this.modo==='zen' ? .82 : Math.min(1.2,.86+this.diff()*.03), dt = dt0*D*(this.slow > 0 ? .45 : 1);
          this.keys(dt0); this.age(dt0); if (this.over) return; if (this.combo && this.t-this.combo.t > .34) this.payCombo();
          this.wait -= dt; if (this.wait <= 0 && !this.q.length) this.wave(); for (const o of this.q) o.at -= dt; for (const o of this.q) if (o.at <= 0) this.toss(o); this.q = this.q.filter(o => o.at > 0);
          for (const it of this.items){ this.fly(it,dt); if (it.vx < 0 && it.x < 34 || it.vx > 0 && it.x > this.W-34) it.vx *= -.6; if (it.vy > 0 && it.y > this.H+56){ it.gone = true; this.miss(it); if (this.over) return } } this.items = this.items.filter(i => !i.gone);
          for (const o of this.halves) this.fly(o,dt); if (!this.items.length && !this.q.length) this.wait = Math.min(this.wait,.45);
          if (this.modo==='crono'){ const c0 = this.clock; this.clock -= dt0; if (this.clock < 6 && Math.ceil(c0)!==Math.ceil(this.clock)) h.sfx('tick',{pitch:1.2}); if (this.clock <= 0){ this.clock = 0; this.end('¡Tiempo!','El mercado cierra. ¡Buen servicio!') } }
          else if (this.modo==='zen'){ if (this.t >= 180) this.end('Cocina recogida','Tres minutos de cortes sin prisas.') }
        },
        keys(dt){
          const H = h.held; let dx = (H.has('right')?1:0)-(H.has('left')?1:0), dy = (H.has('down')?1:0)-(H.has('up')?1:0); if (dx || dy){ const q = Math.hypot(dx,dy); dx /= q; dy /= q; this.kd = [dx,dy]; this.kOn = true }
          if (!this.kOn || h.demo) return; const near = !dx && !dy ? null : this.items.filter(i => !i.bad && Math.hypot(i.x-this.kx,i.y-this.ky) < 90)[0]; this.kx += dx*620*dt+(near ? (near.x-this.kx)*2.2*dt : 0); this.ky += dy*620*dt+(near ? (near.y-this.ky)*2.2*dt : 0); this.kx = clamp(this.kx,16,this.W-16); this.ky = clamp(this.ky,70,this.H-70);
          const s = this.kstr; if (s){ s.t += dt; const k = Math.min(1,s.t/.09); if (this.tr.k) this.slide('k',lerp(s.x0,s.x1,k),lerp(s.y0,s.y1,k)); if (k >= 1){ this.kstr = null; if (this.tr.k && !H.has('action')) this.tr.k.on = false } }
          else if (H.has('action') && (dx||dy)){ if (!this.tr.k || !this.tr.k.on) this.begin('k',this.kx,this.ky); else this.slide('k',this.kx,this.ky) } else if (this.tr.k) this.tr.k.on = false;
        },
        age(dt){
          for (const p of this.drops){ p.vy += 620*dt; p.x += p.vx*dt; p.y += p.vy*dt; p.t += dt } this.drops = this.drops.filter(p => p.t < p.l); for (const s of this.splats) s.t += dt; this.splats = this.splats.filter(s => s.t < 5); this.halves = this.halves.filter(o => o.y < this.H+90);
          for (const k in this.tr){ const s = this.tr[k]; while (s.p.length && this.t-s.p[0].t > .16 && (s.p.length > 1 || !s.on)) s.p.shift(); if (!s.p.length && !s.on) delete this.tr[k] }
        },
        after(dt){ this.t += dt; this.age(dt); this.hurt = Math.max(0,this.hurt-dt); for (const o of this.halves) this.fly(o,dt); for (const o of this.items) this.fly(o,dt); this.items = this.items.filter(i => i.y < this.H+90) },
        hud(){ if (this.modo==='crono') return [{k:'Tiempo',v:Math.ceil(this.clock)+' s'},{k:'Cortes',v:this.cuts}]; const p = {k:'Progreso',p:clamp(this.inLevel/this.need(),0,1)}; if (this.modo==='zen'){ const s = Math.max(0,Math.ceil(180-this.t)); return [{k:'Tiempo',v:`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`},p] } return [{k:'Vidas',v:this.lives},p] },

        /* ---------- Robot: junta piezas y las cruza de un tajo sin rozar las ollas ---------- */
        bot(dt){
          const P = this.plan;
          if (P){ P.t += dt; const k = Math.min(1,P.t/P.d), e = k < .5 ? 2*k*k : 1-(2-2*k)**2/2, n = P.pts.length-1, u = e*n, i = Math.min(n-1,Math.floor(u)), A = this.spot(P.pts[i]), B = this.spot(P.pts[i+1]), f = u-i; this.slide('bot',lerp(A.x,B.x,f),lerp(A.y,B.y,f)-Math.sin(f*Math.PI)*P.arc); if (k >= 1 || !this.tr.bot || !this.tr.bot.on){ if (this.tr.bot) this.tr.bot.on = false; this.plan = null; this.bt = R(.06,.17) } return }
          this.bt -= dt; if (this.bt > 0) return; this.bt = .05; const H = this.H, ok = this.items.filter(i => !i.bad && i.y < H-85 && (i.vy > -300 || i.y < H*.4)); if (!ok.length) return; const late = ok.some(i => i.vy > 40), soon = this.items.filter(i => !i.bad).length; if (ok.length < Math.min(this.level > 6 ? 2 : 3,soon) && !late) return;
          let best = null, bs = 0; for (let tr=0;tr<26;tr++){ const ov = tr%3 ? 58 : 38, a = h.pick(ok), g = tr<10 ? [a] : ok.filter(i => Math.abs(i.y-a.y) < 150 || h.rnd()<.4).slice(0,5); g.sort((p,q) => (p.x-q.x)*(tr%2?1:-1)); const ang = g.length > 1 ? Math.atan2(g[1].y-g[0].y,g[1].x-g[0].x) : R(-.9,.9)+(tr%2?Math.PI:0), l = g[g.length-1], an2 = g.length > 1 ? Math.atan2(l.y-g[g.length-2].y,l.x-g[g.length-2].x) : ang, pts = [{it:g[0],dx:-Math.cos(ang)*ov,dy:-Math.sin(ang)*ov},...g.map(i => ({it:i,dx:R(-4,4),dy:R(-4,4)})),{it:l,dx:Math.cos(an2)*ov,dy:Math.sin(an2)*ov}], d = .1+g.length*.07; if (this.risky(pts,d)) continue; const s = g.length+h.rnd()*.3; if (s > bs){ bs = s; best = {pts,d,t:0,arc:R(-6,9)} } }
          if (best){ this.plan = best; const p = this.spot(best.pts[0]); this.begin('bot',p.x,p.y) }
        },
        spot(p){ const i = p.it; if (i.gone && !p.fx){ p.fx = {x:i.x,y:i.y} } const b = p.fx||i; return {x:clamp(b.x+p.dx,6,this.W-6), y:b.y+p.dy} },
        risky(pts,d){ for (const b of this.items) if (b.bad) for (let i=0;i<pts.length-1;i++) for (const T of [0,d*.5,d]){ const A = {x:pts[i].it.x+pts[i].dx+pts[i].it.vx*T,y:pts[i].it.y+pts[i].dy+pts[i].it.vy*T}, B = {x:pts[i+1].it.x+pts[i+1].dx+pts[i+1].it.vx*T,y:pts[i+1].it.y+pts[i+1].dy+pts[i+1].it.vy*T}, bx = b.x+b.vx*T, by = b.y+b.vy*T, ux = B.x-A.x, uy = B.y-A.y, k = clamp(((bx-A.x)*ux+(by-A.y)*uy)/(ux*ux+uy*uy+.01),0,1); if (Math.hypot(A.x+ux*k-bx,A.y+uy*k-by) < 46) return true } return false },

        /* ---------- Dibujo ---------- */
        draw(c){
          const W = this.W, H = this.H, t = this.t; sprite(c,`reb-bg-${W}-${H}`,W+20,H+20,q => { q.translate(10,10); q.save(); q.translate(-10,-10); stall(q,W+20,H+20); q.restore() },-10,-10);
          for (const s of this.splats) this.splat(c,s);
          // bombillas
          c.strokeStyle = '#3c1220'; c.lineWidth = 2.4; const nb = Math.max(3,Math.round(W/120)); for (let i=0;i<nb;i++){ const x = W*(i+.5)/nb, y = 100+(i%2)*26, a = Math.sin(t*1.1+i*1.7)*.07, bx = x+Math.sin(a)*(y-40), on = .85+.15*Math.sin(t*3+i*2); c.beginPath(); c.moveTo(x,30); c.lineTo(bx,y-10); c.stroke(); halo(c,bx,y+4,62,'#ffcf7a',.55*on); box(c,bx-5,y-13,10,9,3,'#3c1220'); dot(c,bx,y+3,9,'#ffd98a'); dot(c,bx-1.6,y+1,5.4,'#fff8df') }
          if (this.slow > 0){ c.globalAlpha = Math.min(1,this.slow)*.24; c.fillStyle = '#9fe4fa'; c.fillRect(-10,-10,W+20,H+20); c.globalAlpha = 1 } if (this.hot > 0){ c.globalAlpha = Math.min(1,this.hot)*(.16+.06*Math.sin(t*9)); c.fillStyle = '#ff7a2c'; c.fillRect(-10,-10,W+20,H+20); c.globalAlpha = 1 }
          for (const o of this.halves) this.half(c,o); for (const it of this.items) this.item(c,it);
          for (const p of this.drops){ const k = 1-p.t/p.l; dot(c,p.x,p.y,p.r*(.35+.65*k),p.c) }
          sprite(c,'reb-ct-'+W,W+20,100,q => counter(q,W+20),-10,H-86); sprite(c,'reb-aw-'+W,W+20,74,q => awning(q,W+20),-10,-10);
          if (this.modo==='normal') this.hearts(c,W); else if (this.modo==='crono') this.timer(c,W);
          for (const k in this.tr) this.blade(c,this.tr[k]); if (this.kOn && !this.over) this.knife(c,t); fx.draw(c);
          if (this.hurt > 0){ c.globalAlpha = this.hurt*.4; const g = c.createRadialGradient(W/2,H/2,Math.min(W,H)*.36,W/2,H/2,Math.max(W,H)*.66); g.addColorStop(0,'rgba(255,60,40,0)'); g.addColorStop(1,'rgba(255,50,40,1)'); c.fillStyle = g; c.fillRect(-10,-10,W+20,H+20); c.globalAlpha = 1 }
        },
        hearts(c,W){ // tres platos colgados del toldo: uno menos por cada despiste
          for (let i=0;i<3;i++){ const x = W/2+(i-1)*34, on = i < this.lives; c.globalAlpha = on ? 1 : .5; dot(c,x,31,14,'#5a1b28'); dot(c,x,30,12.6,on?'#fff6e4':'#8c5a58'); dot(c,x,30,8.4,on?'#f3d9b4':'#7c4a4c'); if (on){ dot(c,x-3,28,1.7,'#5a1b28'); dot(c,x+3,28,1.7,'#5a1b28'); c.strokeStyle = '#5a1b28'; c.lineWidth = 1.8; c.lineCap = 'round'; c.beginPath(); c.arc(x,30.4,3.4,.3,2.84); c.stroke() } else { c.strokeStyle = '#5a1b28'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x-7,22); c.lineTo(x-1,30); c.lineTo(x-4,34); c.lineTo(x+3,41); c.stroke() } } c.globalAlpha = 1 },
        timer(c,W){ const k = this.clock/60, x = W/2; dot(c,x,34,23,'#5a1b28'); dot(c,x,33,20,'#fff6e4'); c.beginPath(); c.moveTo(x,33); c.arc(x,33,17,-Math.PI/2,-Math.PI/2+TAU*k); c.closePath(); c.fillStyle = this.clock < 10 ? '#e8323c' : '#f2a53a'; c.fill(); dot(c,x,33,11,'#fff6e4'); text(c,String(Math.ceil(this.clock)),x,33.6,{size:12,color:'#5a1b28'}) },
        splat(c,s){ const a = s.t < .12 ? ease.out(s.t/.12) : 1, r = rng(s.s); c.save(); c.globalAlpha = clamp((5-s.t)/2.5,0,1)*.5; c.translate(s.x,s.y); c.rotate(s.a); c.scale(a,a); c.fillStyle = s.c; c.beginPath(); for (let i=0;i<11;i++){ const q = i*TAU/11, d = s.r*(.75+r()*.7)*(Math.abs(Math.cos(q))*.7+.6), x = Math.cos(q)*d, y = Math.sin(q)*d*.7; c.moveTo(x+s.r*.42,y); c.arc(x,y,s.r*.42,0,TAU) } c.ellipse(0,0,s.r*1.25,s.r*.8,0,0,TAU); c.fill(); c.restore() },
        face(c,k){ sprite(c,'reb-f-'+k,SZ,SZ,q => { q.translate(SZ/2,SZ/2); def(k).d(q) },-SZ/2,-SZ/2) },
        item(c,it){
          c.save(); c.translate(it.x,it.y); if (it.bad){ const p = .5+.5*Math.sin(this.t*9+it.s); halo(c,0,0,66+p*6,'#ff4a2c',.55+.3*p); c.strokeStyle = '#ffd84a'; c.lineWidth = 3.4; c.lineCap = 'round'; for (let i=0;i<3;i++){ const a = this.t*2.4+i*TAU/3; c.beginPath(); c.arc(0,0,55+p*2,a,a+1.1); c.stroke() } } else if (it.aid) halo(c,0,0,58+Math.sin(this.t*7)*4,it.aid==='hielo'?'#aeefff':'#ffb03a',.85);
          c.rotate(it.r); const s = clamp(it.vy/2600,-.1,.1); c.scale(1-Math.abs(s),1+Math.abs(s)); this.face(c,it.k); c.restore();
        },
        // Media pieza: se recorta el dibujo entero por la recta del tajo y se tapa con la cara del corte
        half(c,o){
          if (o.whole){ c.save(); c.translate(o.x,o.y); c.rotate(o.r); this.face(c,o.whole.k); c.restore(); return }
          const F = o.F, th = o.a-o.r0, ca = Math.cos(th), sa = Math.sin(th), rad = Math.sqrt((F.a*sa)**2+(F.b*ca)**2), off = clamp(o.off,-rad*.6,rad*.6);   // radio de la elipse en perpendicular al corte
          const q = Math.sqrt(Math.max(0,1-(off/rad)**2)), hl = F.a*F.b/rad*q, cx = off*(F.a**2-F.b**2)*sa*ca/(rad*rad)*-1;                                       // semicuerda y su centro
          c.save(); c.translate(o.x,o.y); c.rotate(o.a+o.r); c.save(); c.beginPath(); if (o.side > 0) c.rect(-80,off,160,80); else c.rect(-80,off-80,160,80); c.clip(); c.rotate(-th); this.face(c,o.k); c.restore();
          c.translate(cx,off); c.scale(hl/40,Math.min(1,hl/34)*(.75+.25*Math.sin(Math.min(1.6,o.t*5)))); sprite(c,'reb-s-'+o.k,90,40,g => { g.translate(45,20); el(g,0,0,42,16.4,darken(F.p[0],.2)); el(g,0,-.4,40.6,15,F.p[1]); el(g,0,-.2,36.6,12.6,F.p[2]); el(g,-6,-3.4,24,6,lighten(F.p[2],.18)); F.s(g) },-45,-20); c.restore();
        },
        blade(c,s){
          const p = s.p; if (p.length < 2) return; const n = p.length, L = [], Q = []; for (let i=0;i<n;i++){ const a = p[Math.max(0,i-1)], b = p[Math.min(n-1,i+1)], d = Math.hypot(b.x-a.x,b.y-a.y)||1, k = i/(n-1), w = 8.5*Math.sin(Math.min(1,k*1.12)*Math.PI*.62)*clamp(1-(this.t-p[i].t)/.18,0,1); L.push([p[i].x-(b.y-a.y)/d*w,p[i].y+(b.x-a.x)/d*w]); Q.unshift([p[i].x+(b.y-a.y)/d*w,p[i].y-(b.x-a.x)/d*w]) }
          c.lineJoin = 'round'; const hot = this.hot > 0; poly(c,[...L,...Q]); c.strokeStyle = hot ? 'rgba(255,110,40,.7)' : 'rgba(255,214,140,.6)'; c.lineWidth = 7; c.stroke(); c.fillStyle = hot ? '#fff0b0' : '#fffdf6'; c.fill();
        },
        knife(c,t){ // cuchillo de teclado
          const a = Math.atan2(this.kd[1],this.kd[0]), k = this.kstr, x = k ? lerp(k.x0,k.x1,Math.min(1,k.t/.09)) : this.kx, y = k ? lerp(k.y0,k.y1,Math.min(1,k.t/.09)) : this.ky; c.save(); if (!k){ c.globalAlpha = .55; c.strokeStyle = '#fff6e4'; c.lineWidth = 3; c.lineCap = 'round'; c.setLineDash([2,9]); c.beginPath(); c.moveTo(x-Math.cos(a)*82,y-Math.sin(a)*82); c.lineTo(x+Math.cos(a)*82,y+Math.sin(a)*82); c.stroke(); c.setLineDash([]); c.globalAlpha = 1 } c.translate(x,y+Math.sin(t*5)*1.5); c.rotate(a > Math.PI/2+.01 || a < -Math.PI/2-.01 ? a+Math.PI-.7 : a-.7); sprite(c,'reb-kn',84,30,q => { box(q,2,10,32,12,5,'#5a1b28'); box(q,2,10,32,8,4,'#e8323c'); dot(q,11,15,2,'#ffe08a'); dot(q,24,15,2,'#ffe08a'); q.beginPath(); q.moveTo(34,6); q.lineTo(68,6); q.quadraticCurveTo(82,8,82,14); q.quadraticCurveTo(66,25,34,24); q.closePath(); q.fillStyle = '#8f9bb0'; q.fill(); q.beginPath(); q.moveTo(35,7); q.lineTo(67,7); q.quadraticCurveTo(80,9,81,13); q.quadraticCurveTo(60,17,35,17); q.closePath(); q.fillStyle = '#f2f6fa'; q.fill() },-50,-15); c.restore();
        }
      };
    }
  });
})();
