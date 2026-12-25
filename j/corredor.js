/* Corredor: Canela, una zorra mensajera, reparte por cinco comarcas. Tres carriles, perspectiva propia (sin 3D real). */
(() => {
  const {clamp, lerp, ease, mix, lighten, darken, alpha, text, box, dot, poly, vgrad, sprite, TAU} = Arcade;
  const ell = (c,x,y,rx,ry,f,rot=0) => { c.beginPath(); c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),rot,0,TAU); c.fillStyle = f; c.fill() };
  const line = (c,pts,w,col) => { c.beginPath(); pts.forEach((p,i) => i ? c.lineTo(p[0],p[1]) : c.moveTo(p[0],p[1])); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke() };
  const hash = n => { const s = Math.sin(n*127.1+311.7)*43758.5453; return s-Math.floor(s) };
  const FAR = 46, D = 4, JT = .6, JH = 1.3, JV = 4*JH/JT, JG = 2*JV/JT, DUCK = .62, SEG = 1.5;

  const ZONES = [
    {n:'Pueblo blanco', sky:['#38a9c9','#8fd6d3','#fdeecb'], far:'#7fbcc0', mid:'#d9c9a4', near:'#c2a873', ground:['#e2b872','#dbae66'], path:['#f6e6c6','#efdab2'], edge:['#fffaf0','#c9a26b'], acc:['#ff8a66','#e8563a','#b0381f'], cloth:['#2f8fc4','#fff6e4'], decor:['casa','ciprés','maceta','casa','ciprés']},
    {n:'Los limonares', sky:['#57b7a5','#b9e0a6','#fff3b8'], far:'#86c19a', mid:'#6aa964', near:'#4d8f47', ground:['#86bd4c','#7cb343'], path:['#e9c98d','#dfbb7a'], edge:['#f7e4b4','#a97c43'], acc:['#ffe066','#f5b81c','#c2820a'], cloth:['#e5533d','#fff3d0'], decor:['limonero','limonero','seto','molino','limonero']},
    {n:'Bosque de setas', sky:['#173f4c','#2c7370','#a5cf9a'], far:'#2e6c69', mid:'#1f5450', near:'#173f3d', ground:['#2f6b4e','#2a6147'], path:['#b98f6b','#ad8260'], edge:['#d9b48c','#6e4a34'], acc:['#ff9d8c','#d9483f','#96272c'], cloth:['#f0b64a','#7a3b2a'], decor:['seta','seta','helecho','pino','setita']},
    {n:'Las salinas', sky:['#e8728a','#f7a99a','#ffe2c0'], far:'#c97a8f', mid:'#e7a3a1', near:'#c9808a', ground:['#f3b9b4','#edaca9'], path:['#fff3ea','#f9e4da'], edge:['#ffffff','#cf8d92'], acc:['#7fd8d0','#2fa9a6','#187577'], cloth:['#8a3f64','#ffe9d8'], decor:['sal','flamenco','sal','bomba','flamenco']},
    {n:'Feria de farolillos', sky:['#2a1a3a','#6b2f4a','#f08a4b'], far:'#4a2742', mid:'#5c2f44', near:'#3c2036', ground:['#4f3a45','#47333e'], path:['#c98a5a','#bd7d4f'], edge:['#ffcf7a','#7a4230'], acc:['#ffd76b','#f2952c','#b85d16'], cloth:['#d83a4a','#ffe3a6'], decor:['carpa','farol','puesto','farol','carpa']}
  ];
  const zoneOf = L => ZONES[(L-1)%ZONES.length], speedOf = L => Math.min(14.2, 7.2+(L-1)*.72), gapOf = L => Math.max(.82, 1.55-L*.075);

  /* ---------- Decorado (100 px = un carril; base en y=0, centro x=0) ---------- */
  const DECO = {
    casa:[250,270,(c,v) => { const h = 150+v*34, k = ['#fffdf6','#fff2df','#f4fbff'][v]; box(c,-100,-h,200,h,4,k); c.fillStyle = '#dccdb4'; c.fillRect(48,-h,52,h);
      poly(c,[[-114,-h+4],[-96,-h-34],[96,-h-34],[114,-h+4]],'#d9653f'); poly(c,[[46,-h+4],[40,-h-34],[96,-h-34],[114,-h+4]],'#b04a2b'); for (let i=0;i<9;i++) line(c,[[-94+i*23,-h-28],[-104+i*25.5,-h]],3,'#c25430');
      box(c,-30,-74,44,74,20,'#2f7fae'); box(c,-26,-70,18,70,9,'#4a9fcc'); dot(c,6,-34,3.5,'#ffe08a'); for (const x of [-76,52]){ box(c,x-4,-h+30,38,46,4,'#fff'); box(c,x,-h+34,30,38,3,'#27607f'); box(c,x,-h+34,30,12,3,'#3a86ab'); box(c,x-8,-h+76,46,10,3,'#b76a3d'); for (let i=0;i<4;i++) dot(c,x-1+i*11,-h+74,7,i%2?'#e8436a':'#ff7f98') } }],
    'ciprés':[80,290,(c,v) => { box(c,-5,-30,10,30,2,'#6d4a33'); c.beginPath(); c.moveTo(0,-275+v*30); c.bezierCurveTo(44,-150,38,-30,0,-18); c.bezierCurveTo(-38,-30,-44,-150,0,-275+v*30); c.fillStyle = '#2f7a56'; c.fill(); c.beginPath(); c.moveTo(0,-275+v*30); c.bezierCurveTo(44,-150,38,-30,0,-18); c.bezierCurveTo(20,-90,16,-170,0,-275+v*30); c.fillStyle = '#1f5b44'; c.fill(); ell(c,-14,-110,6,42,'#4c9c6b',.08) }],
    maceta:[110,120,(c,v) => { for (let i=0;i<9;i++){ const a = Math.PI+i*Math.PI/8; ell(c,Math.cos(a)*26,-58+Math.sin(a)*30,16,14,i%2?'#4c9a4a':'#377a3c') } for (let i=0;i<8;i++) dot(c,-32+hash(i+v)*64,-92+hash(i+9)*34,8,i%2?'#ff5f7e':'#ffa0b2'); poly(c,[[-34,-46],[34,-46],[24,0],[-24,0]],'#d06a3e'); poly(c,[[10,-46],[34,-46],[24,0],[8,0]],'#a84c28'); box(c,-39,-54,78,14,4,'#e58455') }],
    limonero:[210,240,(c,v) => { line(c,[[0,0],[-3,-60],[-26,-104]],15,'#7b5434'); line(c,[[-2,-56],[26,-100]],11,'#64422a'); for (const [x,y,r] of [[-48,-118,44],[46,-116,46],[0,-160,54],[0,-112,50]]) dot(c,x+6,y+6,r,'#35793a'); for (const [x,y,r] of [[-50,-124,40],[40,-122,40],[-6,-168,48],[-4,-122,42]]) dot(c,x,y,r,'#4f9d41'); for (const [x,y,r] of [[-62,-136,18],[-22,-184,24],[26,-138,16]]) dot(c,x,y,r,'#79bd52'); for (let i=0;i<9;i++){ const x = -76+hash(i+v*7)*150, y = -188+hash(i*3+v)*104; ell(c,x+2,y+2,10,12,'#d9a514',.3); ell(c,x,y,9,11,'#ffe14d',.3); dot(c,x-3,y-4,3,'#fff7b8') } }],
    seto:[210,100,(c,v) => { box(c,-96,-64,192,64,22,'#3c8240'); box(c,-96,-68,180,44,22,'#5aa648'); for (let i=0;i<12;i++) dot(c,-84+i*15,-64+hash(i)*20,11,i%2?'#74bb52':'#5aa648'); for (let i=0;i<6;i++) dot(c,-74+i*30,-44+hash(i+v)*22,5,'#fff6d8') }],
    molino:[240,330,(c,v) => { poly(c,[[-52,0],[-36,-190],[36,-190],[52,0]],'#fff6e2'); poly(c,[[14,0],[10,-190],[36,-190],[52,0]],'#dcc9a4'); poly(c,[[-44,-186],[0,-240],[44,-186]],'#cf6038'); poly(c,[[10,-186],[0,-240],[44,-186]],'#a54524'); box(c,-14,-54,28,54,13,'#7d5236'); box(c,-10,-128,20,26,9,'#5c93a0'); c.save(); c.translate(0,-184); c.rotate(.4+v*.3); for (let i=0;i<4;i++){ c.rotate(TAU/4); box(c,-3,-110,6,110,2,'#7d5236'); box(c,3,-106,26,78,3,'#fffdf4'); box(c,3,-70,26,4,0,'#e3d3b2') } c.restore(); dot(c,0,-184,9,'#7d5236') }],
    seta:[230,290,(c,v) => { const k = [['#ff9c86','#dd4c43','#9d2b33'],['#ffd68a','#e8953a','#a95c1d'],['#a9e3c8','#3fa58d','#22695f']][v]; c.beginPath(); c.moveTo(-30,0); c.quadraticCurveTo(-14,-90,-24,-160); c.lineTo(24,-160); c.quadraticCurveTo(16,-80,34,0); c.fillStyle = '#f4e2c4'; c.fill(); c.beginPath(); c.moveTo(8,0); c.quadraticCurveTo(8,-80,6,-160); c.lineTo(24,-160); c.quadraticCurveTo(16,-80,34,0); c.fillStyle = '#cdb28d'; c.fill();
      ell(c,0,-150,98,24,k[2]); for (let i=-4;i<5;i++) line(c,[[i*6,-148],[i*20,-146]],2.5,alpha('#ffe9cf',.35)); c.beginPath(); c.moveTo(-108,-152); c.bezierCurveTo(-104,-300,104,-300,108,-152); c.quadraticCurveTo(0,-128,-108,-152); c.fillStyle = k[1]; c.fill(); c.beginPath(); c.moveTo(-98,-164); c.bezierCurveTo(-86,-276,-10,-276,10,-262); c.bezierCurveTo(-50,-250,-70,-206,-70,-158); c.closePath(); c.fillStyle = k[0]; c.fill(); for (const [x,y,r] of [[-44,-206,15],[18,-232,18],[60,-186,14],[6,-176,10],[-78,-172,8]]) ell(c,x,y,r,r*.8,'#fff4df') }],
    setita:[150,110,(c,v) => { for (const [x,s,k] of [[-34,.8,'#ffb765'],[10,1.1,'#ff7f6e'],[44,.6,'#ffd98f']]){ box(c,x-7*s,-46*s,14*s,46*s,5,'#f0dcbc'); c.beginPath(); c.moveTo(x-30*s,-42*s); c.bezierCurveTo(x-28*s,-92*s,x+28*s,-92*s,x+30*s,-42*s); c.closePath(); c.fillStyle = k; c.fill(); dot(c,x-8*s,-64*s,5*s,'#fff4df'); dot(c,x+10*s,-56*s,4*s,'#fff4df') } }],
    helecho:[180,110,(c,v) => { for (let i=-4;i<5;i++){ const x = i*18, y = -76+Math.abs(i)*12; c.beginPath(); c.moveTo(-5,0); c.quadraticCurveTo(x*.4,y*1.2,x,y); c.quadraticCurveTo(x*.6,y*.7,6,0); c.fillStyle = i%2?'#4f9a68':'#3a7f58'; c.fill() } }],
    pino:[180,330,(c,v) => { box(c,-9,-60,18,60,3,'#4b3530'); for (let i=0;i<4;i++){ const w = 82-i*16, y = -40-i*62; poly(c,[[-w,y],[0,y-96],[w,y],[0,y+12]],i%2?'#1d5a50':'#1a5149'); poly(c,[[-w,y],[0,y-96],[-w*.15,y+6]],'#2f7a66') } }],
    sal:[230,130,(c,v) => { poly(c,[[-104,0],[-20,-104],[8,-112],[34,-96],[106,0]],'#fffaf6'); poly(c,[[8,-112],[34,-96],[106,0],[30,0],[18,-60]],'#ecc4c4'); poly(c,[[-104,0],[-20,-104],[-34,-40],[-60,0]],'#ffffff'); ell(c,0,0,108,8,'#f3cfcb') }],
    flamenco:[120,220,(c,v) => { line(c,[[0,-90],[4,-46],[-2,0]],5,'#d9577b'); line(c,[[10,-90],[22,-60],[6,-52]],5,'#c0456a'); ell(c,4,-106,40,25,'#ff8fa9',-.12); ell(c,16,-104,28,18,'#e8668a',.1); c.beginPath(); c.moveTo(-28,-112); c.bezierCurveTo(-62,-140,-6,-168,-32,-186); c.lineWidth = 12; c.strokeStyle = '#ff8fa9'; c.lineCap = 'round'; c.stroke(); dot(c,-32,-188,12,'#ffa3b8'); poly(c,[[-42,-192],[-62,-178],[-56,-170],[-38,-180]],'#fff1e6'); poly(c,[[-62,-178],[-56,-170],[-50,-176]],'#44263a'); dot(c,-35,-190,2.6,'#44263a') }],
    bomba:[180,330,(c,v) => { for (const s of [-1,1]) line(c,[[s*40,0],[s*10,-230]],8,s<0?'#a8637a':'#7f4460'); for (let i=1;i<5;i++) line(c,[[-40+i*6,-i*46],[40-i*6,-i*46]],5,'#94546d'); c.save(); c.translate(0,-240); c.rotate(v*.3); for (let i=0;i<10;i++){ c.rotate(TAU/10); poly(c,[[-5,-14],[-15,-72],[13,-72],[5,-14]],i%2?'#fff4ea':'#eec3bd') } c.restore(); dot(c,0,-240,14,'#8a3f64') }],
    carpa:[270,280,(c,v) => { const k = ['#d83a4a','#2f8f8a','#e58a25'][v]; for (let i=0;i<6;i++){ poly(c,[[-110+i*36.7,-130],[-73.3+i*36.7,-130],[-80+i*32,0],[-112+i*37,0]],i%2?'#ffe9c4':k); poly(c,[[0,-240],[-118+i*39.4,-128],[-78.6+i*39.4,-128]],i%2?'#fff3d8':lighten(k,.1)) } poly(c,[[40,-130],[110,-130],[112,0],[46,0]],alpha('#3b1a2c',.28)); for (let i=0;i<6;i++){ c.beginPath(); c.arc(-98.4+i*39.4,-128,19.7,0,Math.PI); c.fillStyle = i%2?darken(k,.12):'#ffd98a'; c.fill() } c.beginPath(); c.moveTo(-26,0); c.quadraticCurveTo(-16,-70,0,-90); c.quadraticCurveTo(16,-70,26,0); c.fillStyle = '#3b1a2c'; c.fill(); line(c,[[0,-238],[0,-268]],4,'#ffd98a'); poly(c,[[0,-268],[30,-259],[0,-250]],'#ffd76b') }],
    farol:[150,290,(c,v) => { ell(c,0,-206,64,64,alpha('#ffc45e',.16)); ell(c,0,-206,44,44,alpha('#ffd98a',.22)); line(c,[[0,0],[0,-250],[0,-252]],8,'#5a3446'); box(c,-16,-10,32,10,3,'#5a3446'); for (const [x,k] of [[0,['#ff8a4c','#ffb06b','#ffe7ad'][v]]]){ ell(c,x,-206,28,34,darken(k,.12)); ell(c,x-3,-208,22,31,k); ell(c,x-7,-212,10,24,lighten(k,.45)); box(c,x-13,-246,26,9,3,'#8a3a3a'); box(c,x-13,-174,26,8,3,'#8a3a3a') } }],
    puesto:[230,220,(c,v) => { box(c,-88,-76,176,76,5,'#a4603c'); box(c,28,-76,60,76,5,'#7f4530'); for (let i=0;i<4;i++) line(c,[[-84,-14-i*18],[84,-14-i*18]],2,alpha('#5a2c22',.4)); for (const s of [-84,84]) line(c,[[s,-60],[s,-160]],8,'#7f4530'); for (let i=0;i<9;i++) dot(c,-70+i*17.5,-84,11,['#ff7058','#ffd05a','#9ed36a'][(i+v)%3]); for (let i=0;i<7;i++) poly(c,[[-88+i*25,-196],[-63+i*25,-196],[-73+i*29,-146],[-102+i*29,-146]],i%2?'#fff0cf':'#d83a4a'); }]
  };
  function putDeco(c, k, v){ const [w,h,f] = DECO[k]; sprite(c, `cr-${k}-${v}`, w, h, q => { q.save(); q.translate(w/2,h-6); if (typeof document === 'undefined') q.translate(0,0); ell(q,0,0,w*.42,6,alpha('#2b1c2a',.22)); f(q,v); q.restore() }, -w/2, -h+6) }

  /* ---------- Cielo y paisaje lejano ---------- */
  function sky(c, W, hz, zi){
    const Z = ZONES[zi], s = Z.sky, H = hz+60; c.fillStyle = vgrad(c,0,hz+6,s[0],s[1],s[2]); c.fillRect(0,0,W,H);
    const sx = W*(zi===3?.5:zi===4?.7:.28), sy = hz*(zi===3?.74:zi===4?.4:.5), r = zi===4?24:zi===2?22:32;
    for (const [q,a] of [[3.6,.1],[2.4,.14],[1.6,.22]]) dot(c,sx,sy,r*q,alpha('#fff4cf',a)); dot(c,sx,sy,r,'#fff8df'); if (zi===4||zi===2) for (const [x,y,q] of [[-7,-4,5],[6,6,4],[5,-9,3]]) dot(c,sx+x,sy+y,q,'#ecdcb4');
    if (zi===2||zi===4) for (let i=0;i<46;i++) dot(c,hash(i)*W,hash(i+70)*hz*.62,.8+hash(i+9)*1.3,alpha('#fff4d8',.35+hash(i+5)*.5));
    else for (let i=0;i<Math.ceil(W/120)+2;i++){ const x = i*130+hash(i+zi)*70-20, y = hz*(.12+hash(i*3+zi)*.42), k = .7+hash(i+30)*.7, q = alpha('#ffffff',zi===3?.5:.8); ell(c,x,y,40*k,8*k,q); ell(c,x-12*k,y-7*k,17*k,12*k,q); ell(c,x+10*k,y-10*k,20*k,15*k,q) }
    const ridge = (y,a,f,p,col) => { c.beginPath(); c.moveTo(0,H); for (let x=0;x<=W+8;x+=8) c.lineTo(x,y-Math.abs(Math.sin(x*f+p))*a-Math.sin(x*f*2.7+p)*a*.22); c.lineTo(W+8,H); c.fillStyle = col; c.fill() };
    ridge(hz-12,hz*.24,.0085,1.2+zi,mix(Z.far,s[1],.45)); ridge(hz-6,hz*.17,.013,3+zi*2,Z.far);
    const n = Math.ceil(W/34)+1;
    for (let i=0;i<n;i++){ const x = i*34+hash(i+zi*9)*16, h = 14+hash(i*5+zi)*26, y = hz+2;
      if (zi===0){ const w = 24+hash(i)*14; c.fillStyle = mix('#fff6e4',Z.mid,.25); c.fillRect(x-w/2,y-h,w,h+4); c.fillStyle = mix('#cdb891',Z.mid,.3); c.fillRect(x+w*.2,y-h,w*.3,h+4); poly(c,[[x-w/2-3,y-h],[x,y-h-9],[x+w/2+3,y-h]],'#dd8a62'); c.fillStyle = '#6fa5b5'; c.fillRect(x-w*.28,y-h+7,5,7); if (i%7===3){ c.fillStyle = '#fff6e4'; c.fillRect(x-7,y-h-34,14,36); poly(c,[[x-9,y-h-34],[x,y-h-54],[x+9,y-h-34]],'#4a9fbf') } }
      else if (zi===1){ dot(c,x,y-h*.4,13+hash(i)*7,mix(Z.mid,'#a7d07a',hash(i+3)*.4)); }
      else if (zi===2){ poly(c,[[x-18,y+4],[x,y-h*2.2],[x+18,y+4]],hash(i)>.5?Z.mid:mix(Z.mid,Z.far,.5)); if (i%4===1){ c.fillStyle = '#7fa899'; c.fillRect(x-3,y-h-6,6,h+8); c.beginPath(); c.arc(x,y-h-4,17,Math.PI,0); c.fillStyle = '#c2705f'; c.fill() } }
      else if (zi===3){ poly(c,[[x-26,y+4],[x-4,y-h*.8],[x+4,y-h*.8],[x+26,y+4]],i%2?'#ffe6dc':'#f9d0c8') }
      else { if (i%6===2){ const R = 34; c.strokeStyle = '#8a4350'; c.lineWidth = 4; c.beginPath(); c.arc(x,y-R-14,R,0,TAU); c.stroke(); for (let j=0;j<8;j++){ const a = j*TAU/8; line(c,[[x,y-R-14],[x+Math.cos(a)*R,y-R-14+Math.sin(a)*R]],2,'#8a4350'); dot(c,x+Math.cos(a)*R,y-R-14+Math.sin(a)*R,5,j%2?'#ffd76b':'#ff8a5c') } line(c,[[x-20,y],[x,y-R-14],[x+20,y]],4,'#6e3446') } else { poly(c,[[x-20,y-h*.5],[x,y-h-14],[x+20,y-h*.5]],i%2?'#a33a48':'#c26a3a'); c.fillStyle = i%2?'#7d2f42':'#8f4a38'; c.fillRect(x-17,y-h*.5,34,h*.5+4); dot(c,x,y-h*.3,2.6,'#ffd98a') } } }
    c.fillStyle = vgrad(c,hz,hz+22,Z.near,Z.ground[0]); c.fillRect(0,hz,W,60);
  }

  /* ---------- Canela, vista por detrás ---------- */
  function fox(c, o){
    const F = ['#ffa35c','#f0762b','#b94c17'], J = ['#4fb7c9','#1f8ba4','#12607a'], ph = o.ph, run = o.air||o.duck||o.dead ? 0 : 1, sw = Math.sin(ph), bob = run*Math.abs(Math.cos(ph))*5;
    c.save(); c.rotate(o.lean||0); if (o.duck) c.scale(1.16,.6); else if (o.sq) c.scale(1+o.sq*.16,1-o.sq*.2);
    // piernas
    for (const s of [-1,1]){ const q = run ? Math.max(0,Math.sin(ph*1+(s>0?Math.PI:0))) : o.air ? (s>0?.95:.45) : .1, x = s*13, y = -q*20; line(c,[[x*.8,-40-bob],[x*1.15,-22+y*.6],[x,-7+y]],13,s>0?F[2]:F[1]); ell(c,x,-5+y,10,7+q*3,'#4a2b2e'); ell(c,x-1,-7+y-q*2,6.5,3.5,'#71474a') }
    c.translate(0,-bob);
    // brazos
    for (const s of [-1,1]){ const q = run ? Math.sin(ph+(s<0?Math.PI:0)) : 0, up = o.air; line(c,[[s*21,-74],[s*(up?39:33),up?-88:-62+q*4],[s*(up?44:30),up?-106:-52-q*14]],11,s>0?J[2]:J[1]); dot(c,s*(up?45:29),up?-110:-51-q*15,6.5,F[1]) }
    // cuerpo con chaqueta
    c.beginPath(); c.moveTo(-23,-82); c.quadraticCurveTo(-30,-50,-24,-34); c.quadraticCurveTo(0,-26,24,-34); c.quadraticCurveTo(30,-50,23,-82); c.quadraticCurveTo(0,-92,-23,-82); c.fillStyle = J[1]; c.fill();
    c.beginPath(); c.moveTo(8,-86); c.quadraticCurveTo(16,-55,10,-31); c.quadraticCurveTo(20,-32,24,-34); c.quadraticCurveTo(30,-50,23,-82); c.fillStyle = J[2]; c.fill(); ell(c,-17,-62,4,15,J[0],.08);
    // cartera
    line(c,[[-20,-82],[18,-50]],6,'#7a3f22'); c.save(); c.translate(11,-49); c.rotate(.08+sw*.08*run); box(c,-15,-11,33,27,5,'#8d4a26'); box(c,-15,-13,31,24,5,'#c0703a'); box(c,-15,-13,31,13,5,'#d98d50'); box(c,-4,-4,9,8,2,'#ffe08a'); box(c,-11,-19,17,9,1,'#fffaf0'); c.restore();
    // cola
    const t = Math.sin(ph*.5)*.35+(o.lean||0)*-1.4; c.save(); c.translate(-2,-36); c.rotate(-.55+t+(o.air?-.35:0)); c.beginPath(); c.moveTo(-6,4); c.bezierCurveTo(-34,-14,-34,-50,-8,-76); c.bezierCurveTo(22,-54,24,-18,7,4); c.fillStyle = F[1]; c.fill(); c.beginPath(); c.moveTo(7,4); c.bezierCurveTo(24,-18,22,-54,-8,-76); c.bezierCurveTo(10,-48,8,-20,-2,4); c.fillStyle = F[2]; c.fill(); c.beginPath(); c.moveTo(-8,-76); c.bezierCurveTo(-20,-66,-25,-56,-25.5,-46); c.lineTo(-14,-52); c.lineTo(-6,-44); c.lineTo(2,-52); c.lineTo(14,-46); c.bezierCurveTo(13,-58,2,-70,-8,-76); c.fillStyle = '#fff4e2'; c.fill(); c.restore();
    // pañuelo
    const w = Math.sin(ph*1.3)*6; poly(c,[[4,-86],[34,-84+w],[52,-92-w],[46,-78-w],[26,-74+w]],'#d9354a'); box(c,-22,-93,44,14,7,'#ff5a62');
    // cabeza
    c.save(); c.translate(0,-112); c.rotate((o.lean||0)*-.6+(o.look||0)*.1); for (const s of [-1,1]){ poly(c,[[s*6,-20],[s*27,-48],[s*31,-8]],s>0?F[2]:F[1]); poly(c,[[s*22,-37],[s*27,-48],[s*29.5,-28]],'#4a2b2e') }
    ell(c,0,-2,31,27,F[1]); c.beginPath(); c.ellipse(0,-2,31,27,0,-1.1,1.5); c.quadraticCurveTo(18,0,14,-26); c.fillStyle = F[2]; c.fill(); ell(c,-12,-13,11,7,F[0],-.5); for (const s of [-1,1]) poly(c,[[s*24,8],[s*37,12],[s*22,19]],'#fff4e2');
    line(c,[[-29,-8],[0,-15],[29,-8]],6,'#5b3340'); box(c,-6,-18,12,8,3,'#ffd05a');
    if (o.dead) for (let i=0;i<3;i++){ const a = o.t*5+i*TAU/3; c.save(); c.translate(Math.cos(a)*34,-42+Math.sin(a)*9); c.rotate(a); c.beginPath(); for (let j=0;j<10;j++){ const q = j%2?3.2:8, b = j*Math.PI/5; c.lineTo(Math.cos(b)*q,Math.sin(b)*q) } c.fillStyle = '#ffe14d'; c.fill(); c.restore() }
    c.restore(); c.restore();
  }
  const coinArt = (c,p) => { const w = Math.max(.16,Math.abs(Math.cos(p))); ell(c,2*w,2,17*w,17,'#b8720c'); ell(c,0,0,17*w,17,'#ffc62e'); ell(c,-1.5*w,-1.5,12*w,12,'#ffe27a'); if (w > .35){ c.save(); c.scale(w,1); poly(c,[[-7,-5],[7,-5],[7,6],[-7,6]],'#e09a16'); line(c,[[-7,-5],[0,1],[7,-5]],2.2,'#fff3bd'); c.restore() } };
  function powerArt(c, k, t){
    dot(c,0,0,31+Math.sin(t*5)*2,alpha('#ffffff',.28)); dot(c,0,0,25,k==='m'?'#fff1dc':'#e6fbff');
    if (k === 'm'){ c.save(); c.rotate(.5); c.lineCap = 'butt'; c.lineWidth = 10; c.strokeStyle = '#a3202f'; c.beginPath(); c.arc(1,1,11,Math.PI,0); c.lineTo(12,12); c.moveTo(-10,1); c.lineTo(-10,12); c.stroke(); c.strokeStyle = '#ea4150'; c.beginPath(); c.arc(0,0,11,Math.PI,0); c.lineTo(11,11); c.moveTo(-11,0); c.lineTo(-11,11); c.stroke(); c.fillStyle = '#dfe6ea'; c.fillRect(-16,9,10,6); c.fillRect(6,9,10,6); c.restore() }
    else { c.beginPath(); c.moveTo(0,-17); c.quadraticCurveTo(8,-12,15,-12); c.quadraticCurveTo(16,9,0,18); c.quadraticCurveTo(-16,9,-15,-12); c.quadraticCurveTo(-8,-12,0,-17); c.fillStyle = '#27a6b8'; c.fill(); c.beginPath(); c.moveTo(0,-17); c.quadraticCurveTo(8,-12,15,-12); c.quadraticCurveTo(16,9,0,18); c.fillStyle = '#167488'; c.fill(); poly(c,[[-7,-1],[-2,5],[8,-6],[8,0],[-2,11],[-7,5]],'#fff') }
  }

  Arcade.add({
    id:'corredor', name:'Corredor', w:480, h:480, color:'#f0562b', world:'#c98a55', cat:'carreras', levels:'libre', demoLevel:1, scoreName:'Puntos',
    tagline:'Una zorra mensajera, tres carriles y cinco comarcas por cruzar a la carrera.',
    how:[['← → o deslizar','Cambiar de carril'],['↑, espacio o deslizar arriba','Saltar vallas'],['↓ o deslizar abajo','Agacharse bajo las mantas'],['Imán y escudo','Atrae monedas · perdona un choque']],
    levelNames:n => zoneOf(n).n,
    trophies:[
      {id:'reparto',name:'Primer reparto',desc:'Llega a la segunda comarca'},
      {id:'hucha',name:'Cartera llena',desc:'Coge 100 monedas en una carrera'},
      {id:'iman',name:'Atracción total',desc:'Coge 25 monedas con un solo imán'},
      {id:'gimnasta',name:'Ni una rozadura',desc:'Salta o esquiva por debajo 25 obstáculos en una carrera'},
      {id:'vuelta',name:'Vuelta completa',desc:'Llega al nivel 6 corriendo'}],
    song:{bpm:138, tracks:[
      {w:'square',v:.045,lp:2400,len:.7,seq:[
        'D5 . . F#5 . . A5 . G5 . F#5 . E5 . . .','C5 . . E5 . . G5 . F#5 . E5 . D5 . . .','B4 . . D5 . . G5 . F#5 . D5 . B4 . . .','C5 . D5 . E5 . G5 . A5 - - . . . . .',
        'D5 . . F#5 . . A5 . C6 . B5 . A5 . . .','G5 . . E5 . . C5 . E5 . G5 . E5 . . .','B4 . D5 . G5 . B5 . A5 . G5 . F#5 . E5 .','D5 - - . A4 . C5 . D5 - - . . . . .']},
      {w:'triangle',v:.21,len:.7,seq:['D2 . . D3 . . D2 . D3 . D2 . A2 . D3 .','C2 . . C3 . . C2 . C3 . C2 . G2 . C3 .','G2 . . G3 . . G2 . G3 . G2 . D3 . G2 .','A2 . . A3 . . A2 . C3 . C3 . E3 . A2 .']},
      {w:'sawtooth',v:.045,lp:1500,len:.35,seq:['. . D4+F#4+A4 . . . D4+F#4+A4 . . . D4+F#4+A4 . D4+F#4+A4 . . .','. . C4+E4+G4 . . . C4+E4+G4 . . . C4+E4+G4 . C4+E4+G4 . . .','. . B3+D4+G4 . . . B3+D4+G4 . . . B3+D4+G4 . B3+D4+G4 . . .','. . C4+E4+A4 . . . C4+E4+A4 . . . C4+E4+G4 . C4+E4+G4 . . .']}],
      drums:{k:'x...x...x...x...',s:'....x.......x..x',h:'..x...x...x...x.',o:'..............x.'}},
    view:a => a < 1 ? {w:420, h:Math.round(clamp(420/a,420,915))} : {w:Math.round(clamp(480*a,480,1060)), h:480},
    create(h){
      const fx = h.fx;
      return {
        W:480, H:480,
        start(level){
          Object.assign(this, {d:0, v:speedOf(level)*.55, lane:1, x:0, y:0, vy:0, duck:0, buf:0, dbuf:0, ph:0, t:0, sq:0, lean:0, coins:0, jumped:0, shield:level<3, inv:0, mag:0, magN:0, dead:false, deadT:0, objs:[], rows:[], deco:[], zones:[{z:0, L:level}], gz:8+speedOf(level)*1.25, dz:-2, path:1, sincePow:0, bt:0, zi:(level-1)%5, zp:0, zf:0, steps:0, combo:0, comboT:0, near:0});
          this.zones.push({z:speedOf(level)*26, L:level+1}); this.gen();
        },
        zone(z){ let r = this.zones[0]; for (const q of this.zones) if (z >= q.z) r = q; return r },
        gen(){
          const last = () => this.zones[this.zones.length-1];
          while (this.gz < this.d+FAR+4){
            let z = this.gz; if (z > last().z-8 && z < last().z+3) z = last().z+4; if (z > last().z){ const q = last(); this.zones.push({z:q.z+speedOf(q.L)*26, L:q.L+1}) }
            const L = this.zone(z).L, gap = speedOf(L)*gapOf(L)*(.94+h.rnd()*.2), pp = this.path;
            // El carril «path» siempre queda libre, saltable o agachable, y nunca se mueve más de un carril por fila
            const p = clamp(pp+h.pick([-1,0,1,h.rnd()<.5?-1:1]),0,2), kinds = [0,0,0], act = Math.min(.55, .1+L*.06);
            if (h.rnd() < act) kinds[p] = h.rnd() < .56 ? 'l' : 'h';
            const others = [0,1,2].filter(i => i!==p), n = L===1 ? (h.rnd()<.8?1:0) : h.rnd() < Math.min(.85,.25+L*.09) ? 2 : 1;
            if (h.rnd() < .5) others.reverse();
            for (let i=0;i<n;i++) kinds[others[i]] = h.rnd() < .5 ? 'b' : h.rnd() < .55 ? 'l' : 'h';
            const row = {z, path:p, kinds, hit:false}; this.rows.push(row);
            // carro que se balancea entre dos carriles contiguos, siempre lejos del carril seguro
            if (L > 3 && p !== 1 && h.rnd() < .3){ const a = p === 0 ? 1 : 0; kinds[a] = kinds[a+1] = 0; row.sway = {k:'s', z, x:a-.5, a, ph:h.rnd()*TAU, row, i:h.ri(0,2)}; this.objs.push(row.sway) }
            kinds.forEach((k,i) => { if (k) this.objs.push({k, z, x:i-1, row, i:h.ri(0,2)}) });
            // monedas por el carril seguro
            if (h.rnd() < .72){ const cl = p-1; for (let i=-3;i<=3;i++){ const zz = z+i*.95; if (zz < 6) continue; const y = kinds[p] === 'l' ? Math.max(.4,.4+1.05*(1-(i*.95/2.6)**2)) : .4; this.objs.push({k:'c', z:zz, x:cl, y, s:h.rnd()*3}) } }
            if (++this.sincePow > 5 && h.rnd() < .5){ this.sincePow = 0; this.objs.push({k:'p', z:z+gap*.5, x:p-1, y:.62, p:h.rnd()<.6?'m':'e'}) }
            this.path = p; this.gz = z+gap;
          }
          while (this.dz < this.d+FAR+4){ const z = this.dz, Z = zoneOf(this.zone(z).L); for (const s of [-1,1]){ const k = Z.decor[h.ri(0,Z.decor.length-1)], big = DECO[k][0]*.005; this.deco.push({k, v:h.ri(0,2), x:s*(2.25+big+h.rnd()*1.1), z:z+h.rnd()*1.2}); if (h.rnd() < .5){ const q = Z.decor[h.ri(0,Z.decor.length-1)]; this.deco.push({k:q, v:h.ri(0,2), x:s*(5+h.rnd()*3), z:z+1+h.rnd()}) } } this.dz += 3.1 }
        },
        move(s){ const n = clamp(this.lane+s,0,2); if (n === this.lane){ this.lean = s*.12; h.sfx('tick',{pitch:.6}); return } this.lane = n; h.sfx('move',{pitch:1.3}); h.noise({f:1400,to:700,d:.09,v:.06}) },
        jump(){ if (this.y > 0){ this.buf = .16; return } this.vy = JV; this.y = .001; this.duck = 0; this.sq = -.8; this.buf = 0; h.sfx('jump') },
        crouch(){ if (this.y > 0){ this.vy = Math.min(this.vy,-11); this.dbuf = .3; return } this.duck = DUCK; h.noise({f:900,to:300,d:.2,v:.12}) },
        input(a){ if (this.dead) return; if (a==='left') this.move(-1); else if (a==='right') this.move(1); else if (a==='up'||a==='action') this.jump(); else if (a==='down') this.crouch() },
        pointer(e){ if (e.type==='swipe') this.input(e.dir); else if (e.type==='tap'){ const x = this.px(this.x,0), w = this.S*.6; this.input(e.x < x-w ? 'left' : e.x > x+w ? 'right' : 'action') } },
        update(dt){
          this.t += dt; const L = this.level; this.v += (speedOf(L)-this.v)*Math.min(1,dt*.9); this.d += this.v*dt; this.ph += dt*(8+this.v*.75);
          const tx = this.lane-1, ox = this.x; this.x += clamp(tx-this.x,-dt*7.2,dt*7.2); this.lean += ((this.x-ox)/dt*.035-this.lean)*Math.min(1,dt*16);
          if (this.y > 0){ this.vy -= JG*dt; this.y += this.vy*dt; if (this.y <= 0){ this.y = 0; this.vy = 0; this.sq = 1; h.sfx('drop',{pitch:1.7}); const [X,Y] = this.pr(this.x,0,0); fx.burst(X,Y,{n:6,colors:[zoneOf(L).path[1],zoneOf(L).edge[1]],speed:90,size:6,life:.35,shape:'dot',gravity:-20}); if (this.dbuf > 0) this.crouch(); else if (this.buf > 0) this.jump() } }
          else { this.duck = Math.max(0,this.duck-dt); const st = Math.floor(this.ph/Math.PI); if (st !== this.steps){ this.steps = st; h.noise({f:st%2?620:520,d:.03,v:.045}) } }
          this.buf -= dt; this.dbuf -= dt; this.sq *= Math.exp(-11*dt); this.inv = Math.max(0,this.inv-dt); this.zf = Math.max(0,this.zf-dt/1.4); this.comboT -= dt; if (this.comboT < 0) this.combo = 0;
          if (this.mag > 0){ this.mag -= dt; if (this.mag <= 0) this.magN = 0 }
          this.score = Math.floor(this.d)+this.coins*5;
          const mid = this.y+(this.duck?.32:.6);
          for (const o of this.objs){
            if (o.k === 's'){ o.x = o.a-.5+Math.sin(this.t*1.7+o.ph)*.5; }
            const dz = o.z-this.d; if (dz > 10) continue;
            if (o.k === 'c'){
              if (this.mag > 0 && dz < 8 && dz > -.6){ const q = Math.min(1,dt*9); o.x += (this.x-o.x)*q; o.y += (mid-o.y)*q; o.z += (this.d-o.z)*Math.min(1,dt*4) }
              if (Math.abs(dz) < .55 && Math.abs(o.x-this.x) < .55 && Math.abs(o.y-mid) < .75){ o.off = 1; this.coins++; this.combo++; this.comboT = .8; h.sfx('coin',{pitch:1+Math.min(8,this.combo)*.05}); const [X,Y] = this.pr(o.x,o.y,.2); fx.burst(X,Y,{n:5,colors:['#ffe27a','#ffc62e','#fff7cf'],speed:120,size:7,life:.35,shape:'star',gravity:150});
                if (this.mag > 0 && ++this.magN >= 25) h.trophy('iman'); if (this.coins === 100) h.trophy('hucha') }
            } else if (o.k === 'p'){ if (Math.abs(dz) < .55 && Math.abs(o.x-this.x) < .6 && this.y < 1.1){ o.off = 1; h.sfx('power'); const [X,Y] = this.pr(o.x,.7,0); fx.ring(X,Y,{color:'#fff',r:70}); if (o.p === 'm'){ this.mag = 8; this.magN = 0; fx.text(X,Y-70,'¡Imán!',{color:'#fff',stroke:'#a3202f',size:20}) } else { this.shield = true; fx.text(X,Y-70,'¡Escudo!',{color:'#fff',stroke:'#167488',size:20}) } } }
            else if (!o.done && dz < -.45){ o.done = 1; if (Math.abs(o.x-this.x) < .5 && (o.k==='l'||o.k==='h')){ this.jumped++; if (this.jumped === 25) h.trophy('gimnasta') } }
            else if (!o.done && this.inv <= 0 && Math.abs(dz) < (o.k==='b'||o.k==='s'?.5:.3) && Math.abs(o.x-this.x) < (o.k==='s'?.74:.66)){
              if (o.k==='l' ? this.y < .42 : o.k==='h' ? !this.duck : true){ if (this.crash(o)) return }
            }
          }
          this.objs = this.objs.filter(o => !o.off && o.z > this.d-2.4); this.deco = this.deco.filter(o => o.z > this.d-2.6); this.rows = this.rows.filter(r => r.z > this.d-2);
          const nx = this.zones.find(q => q.z > this.d), cur = this.zone(this.d); this.zp = nx ? clamp((this.d-cur.z)/(nx.z-cur.z),0,1) : 0;
          if (cur.L > this.level){ this.level = cur.L; this.pz = this.zi; this.zi = (cur.L-1)%5; this.zf = 1; h.levelUp(cur.L); h.tempo(Math.min(1.28,1+(cur.L-1)*.025)); fx.burst(this.W/2,this.H*.35,{n:40,colors:['#ff5a62','#ffd05a','#4fb7c9','#fff'],speed:320,size:9,shape:'confetti',area:this.W*.6,life:1.4}); if (cur.L >= 2) h.trophy('reparto'); if (cur.L >= 6 && this.zones[0].L < 6) h.trophy('vuelta') }
          this.gen();
        },
        crash(o){
          const [X,Y] = this.pr(this.x,this.y+.6,0); o.done = 1; fx.shake(9); h.buzz(60); fx.burst(X,Y,{n:18,colors:['#fff','#ffd05a',zoneOf(this.level).acc[1]],speed:280,size:9,life:.6}); h.sfx('explode',{pitch:1.3});
          if (this.shield){ this.shield = false; this.inv = 1.6; this.v *= .72; for (const q of this.objs) if (q.row === o.row) q.done = 1; o.off = o.k !== 'h'; fx.stop(70); fx.ring(X,Y,{color:'#aef2ff',r:110,width:9}); fx.text(X,Y-80,'¡Te salvó el escudo!',{color:'#fff',stroke:'#167488',size:15}); return false }
          this.dead = true; this.deadT = 0; fx.stop(110); fx.flash('#fff',.35); this.duck = 0; h.sfx('lose');
          h.over({title:'¡Vaya tropezón!', text:`Canela llegó hasta ${zoneOf(this.level).n}.`, stats:[['Distancia',Math.floor(this.d)+' m'],['Monedas',this.coins],['Obstáculos superados',this.jumped]]}); return true;
        },
        after(dt){ this.t += dt; this.deadT += dt; this.d -= Math.max(0,.5-this.deadT)*dt*6; this.y = Math.max(0,Math.sin(Math.min(1,this.deadT/.5)*Math.PI)*.7); this.lean = 0 },
        hud(){ return [{k:'Monedas',v:this.coins},{k:'Comarca',p:this.zp}] },
        bot(){
          const r = this.rows.find(r => r.z > this.d-.55); if (!r) return; const tt = (r.z-this.d)/this.v;
          if (this.lane !== r.path){ if (this.t-this.bt > .17 && tt < 1.25){ this.bt = this.t; h.press(r.path < this.lane ? 'left' : 'right') } return }
          const k = r.kinds[r.path]; if (tt <= .27 && tt > 0 && k==='l' && this.y <= 0) h.press('up'); else if (tt <= .2 && tt > 0 && k==='h' && !this.duck && this.y <= 0) h.press('down');
        },
        /* ---------- Proyección ---------- */
        setup(){ const p = this.H > this.W; this.S = Math.min(this.W*.275,this.H*.225); this.hz = Math.round(this.H*(p?.33:.36)); this.py = this.H*(p?.83:.88); this.cam = this.x*.62; this.bend = Math.sin(this.d*.021)*.55 },
        px(x,z){ this.setup(); return this.pr(x,0,z)[0] },
        pr(X,Y,z){ if (!this.S) this.setup(); const k = D/(Math.max(-2.9,z)+D), zz = Math.max(0,z); return [this.W/2+(X-this.cam)*this.S*k+this.bend*zz*zz*k*this.S*.0065, this.hz+(this.py-this.hz)*k-Y*this.S*k, k] },
        quad(c,x0,x1,y,za,zb,col){ const a = this.pr(x0,y,za), b = this.pr(x1,y,za), e = this.pr(x1,y,zb), f = this.pr(x0,y,zb); c.beginPath(); c.moveTo(a[0],a[1]+.6); c.lineTo(b[0],b[1]+.6); c.lineTo(e[0],e[1]); c.lineTo(f[0],f[1]); c.fillStyle = col; c.fill() },
        // Caja con frente, tapa y el costado que se ve; cols = [tapa, frente, costado]
        cube(c,x0,x1,y0,y1,za,zb,cols){
          const s = (x0+x1)/2 > this.cam ? x0 : x1; if ((x0 > this.cam) || (x1 < this.cam)){ const a = this.pr(s,y0,za), b = this.pr(s,y1,za), e = this.pr(s,y1,zb), f = this.pr(s,y0,zb); poly(c,[a,b,e,f],cols[2]) }
          this.quad(c,x0,x1,y1,za,zb,cols[0]); const a = this.pr(x0,y1,za), b = this.pr(x1,y0,za); c.fillStyle = cols[1]; c.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);
        },
        local(c,x,y,z,f){ const [X,Y,k] = this.pr(x,y,z); c.save(); c.translate(X,Y); const s = k*this.S/100; c.scale(s,s); f(); c.restore() },
        obstacle(c,o,z){
          const Z = zoneOf(this.zone(o.z).L), A = Z.acc, x = o.x;
          this.quad(c,x-.48,x+.52,.0,z-.45,z+.5,alpha('#2b1c2a',.24));
          if (o.k === 'l'){ // valla baja con macetas
            this.cube(c,x-.46,x+.46,0,.4,z-.16,z+.16,[lighten(A[0],.25),A[1],A[2]]);
            this.local(c,x,0,z-.16,() => { for (let i=0;i<5;i++) poly(c,[[-46+i*23,-40],[-34+i*23,-40],[-46+i*23,-3],[-46+Math.max(0,i*23-12),-3]],alpha('#fff6e4',.9)); box(c,-49,-45,98,9,3,'#fff6e4'); box(c,-49,-6,98,6,2,A[2]); for (const s of [-1,1]){ box(c,s*46-6,-54,12,54,3,s<0?A[0]:A[2]); dot(c,s*46,-56,7,'#ffe08a') } });
          } else if (o.k === 'h'){ // mantas tendidas: hay que pasar por debajo
            this.local(c,x,0,z,() => { for (const s of [-1,1]){ box(c,s*50-5,-200,10,200,4,s<0?'#9a623c':'#744326'); dot(c,s*50,-202,8,'#ffe08a') } box(c,-52,-192,104,7,3,'#744326');
              const w = Math.sin(this.t*3+o.z)*3; c.beginPath(); c.moveTo(-44,-188); c.lineTo(44,-188); c.lineTo(43,-84+w); c.quadraticCurveTo(22,-76,0,-84+w); c.quadraticCurveTo(-22,-92,-43,-84-w); c.closePath(); c.fillStyle = Z.cloth[0]; c.fill(); c.fillStyle = Z.cloth[1]; c.fillRect(-44,-168,88,15); c.fillRect(-44,-128,88,15); poly(c,[[24,-188],[44,-188],[43,-84+w],[24,-80]],alpha('#20121f',.2)); for (let i=0;i<7;i++) line(c,[[-39+i*13,-84],[-39+i*13,-73+w*.5]],3.5,Z.cloth[1]); for (const q of [-30,0,30]) box(c,q-3,-196,6,13,2,'#ffd98a') });
          } else { // carro de barriles
            const w = .44, wb = o.k==='s'; this.cube(c,x-w,x+w,.2,.72,z-.42,z+.42,['#c98a54','#a9683a','#7d4526']);
            this.local(c,x,0,z-.42,() => { for (let i=0;i<3;i++) line(c,[[-42,-34-i*15],[42,-34-i*15]],2.5,'#7d4526'); box(c,-46,-76,92,9,3,'#d99c63'); for (const s of [-1,1]){ dot(c,s*31,-19,20,'#4e2b20'); dot(c,s*31,-20,15,'#b77a45'); dot(c,s*31,-20,5,'#4e2b20'); const a = wb ? this.t*4 : .5; for (let j=0;j<3;j++) line(c,[[s*31-Math.cos(a+j*1.05)*14,-20-Math.sin(a+j*1.05)*14],[s*31+Math.cos(a+j*1.05)*14,-20+Math.sin(a+j*1.05)*14]],2.6,'#4e2b20') }
              const top = (X,Y,q) => { if (o.i === 0){ ell(c,X+2,Y,20*q,24*q,A[2]); ell(c,X-1,Y,18*q,24*q,A[1]); ell(c,X-7,Y-3,5*q,17*q,A[0]); line(c,[[X-18*q,Y-10],[X+18*q,Y-10]],4,'#5c3322'); line(c,[[X-18*q,Y+10],[X+18*q,Y+10]],4,'#5c3322') } else if (o.i === 1){ ell(c,X,Y+3,23*q,20*q,'#c79a53'); ell(c,X-2,Y,21*q,18*q,'#ecc981'); line(c,[[X-6,Y-19],[X+7,Y-19]],6,A[1]); poly(c,[[X-9,Y-28],[X+9,Y-28],[X+4,Y-18],[X-4,Y-18]],'#ecc981') } else { box(c,X-20*q,Y-20*q,40*q,42*q,4,A[2]); box(c,X-20*q,Y-20*q,36*q,38*q,4,A[1]); line(c,[[X-14*q,Y-14*q],[X+10*q,Y+12*q]],5,A[0]); line(c,[[X+10*q,Y-14*q],[X-14*q,Y+12*q]],5,A[0]) } };
              top(-22,-97,1); top(22,-97,1); top(0,-134,1) });
          }
        },
        draw(c){
          this.setup(); const {W,H,S,hz} = this, Zc = ZONES[this.zi], wide = W+140;
          const put = i => sprite(c,`cr-sky-${i}-${wide}-${hz}`,wide,hz+60,q => sky(q,wide,hz,i),-70-this.bend*60-this.cam*8,0);
          put(this.zi); if (this.zf > 0 && this.pz !== undefined){ c.save(); c.globalAlpha = this.zf; put(this.pz); c.restore() }
          // suelo por franjas, de lejos a cerca; cada franja usa los colores de su comarca
          c.fillStyle = zoneOf(this.zone(this.d+FAR).L).ground[0]; c.fillRect(-20,this.pr(0,0,FAR)[1]-1,W+40,H);
          const i0 = Math.floor((this.d-2.9)/SEG), i1 = Math.ceil((this.d+FAR)/SEG), wx = 40;
          for (let i=i1;i>=i0;i--){
            const za = i*SEG-this.d, zb = za+SEG, Z = zoneOf(this.zone(i*SEG).L), o = i&1, a = this.pr(0,0,za), b = this.pr(0,0,zb);
            c.fillStyle = Z.ground[o]; c.fillRect(-20,b[1],W+40,a[1]-b[1]+1);
            this.quad(c,-1.95,1.95,0,za,zb,Z.edge[1]); this.quad(c,-1.9,-1.62,.1,za,zb,Z.edge[0]); this.quad(c,1.62,1.9,.1,za,zb,Z.edge[0]); this.quad(c,-1.6,1.6,0,za,zb,Z.path[o]);
            if (za < 26){ if (o) for (const x of [-.5,.5]) this.quad(c,x-.025,x+.025,0,za,zb-.2,Z.edge[1]); for (let j=0;j<2;j++){ const q = hash(i*7+j)*2.8-1.4; this.quad(c,q-.12,q+.12,0,za+.4+j*.5,za+.62+j*.5,alpha(Z.edge[1],.32)) } for (const s of [-1,1]){ const q = s*(2.2+hash(i*3+s)*4); this.local(c,q,0,za+.5,() => { ell(c,0,0,18,5,alpha(darken(Z.ground[1],.35),.35)); ell(c,-3,-3,9,4,Z.ground[1]) }) } }
          }
          // calima del horizonte
          const yy = this.pr(0,0,FAR)[1]; c.fillStyle = vgrad(c,yy-16,yy+S*.32,alpha(Zc.sky[2],0),alpha(Zc.sky[2],.75),alpha(Zc.sky[2],0)); c.fillRect(-20,yy-16,W+40,S*.32+16);
          // todo lo que tiene bulto, de lejos a cerca
          const all = []; for (const o of this.deco) if (o.z < this.d+FAR) all.push(o); for (const o of this.objs) if (o.z < this.d+FAR) all.push(o); for (const q of this.zones) if (q.z > this.d-2 && q.z < this.d+FAR && q.z > 0) all.push({k:'arch', z:q.z, L:q.L}); all.push({k:'me', z:this.d+.02}); all.sort((a,b) => b.z-a.z);
          for (const o of all){
            const z = o.z-this.d, f = clamp((FAR-z)/7,0,1); if (o.k === 'me'){ this.hero(c); continue } c.globalAlpha = z < -1.5 ? clamp((z+2.4)/.9,0,1) : f;
            if (DECO[o.k]){ this.local(c,o.x,0,z,() => putDeco(c,o.k,o.v)) }
            else if (o.k === 'c'){ this.local(c,o.x,0,z,() => ell(c,0,0,14,4,alpha('#2b1c2a',.22))); this.local(c,o.x,o.y,z,() => coinArt(c,this.t*4+o.s)) }
            else if (o.k === 'p') this.local(c,o.x,o.y+Math.sin(this.t*4)*.06,z,() => powerArt(c,o.p,this.t));
            else if (o.k === 'arch') this.local(c,0,0,z,() => { const Z = zoneOf(o.L); for (const s of [-1,1]){ box(c,s*196-19,-330,38,330,5,s<0?Z.edge[0]:darken(Z.edge[0],.16)); box(c,s*196-25,-34,50,34,5,Z.edge[1]); box(c,s*196-25,-344,50,20,5,Z.acc[1]) } box(c,-216,-402,432,66,14,Z.acc[2]); box(c,-216,-408,432,64,14,Z.acc[1]); box(c,-206,-400,412,14,7,Z.acc[0]); text(c,Z.n,0,-370,{size:28,color:'#fff',max:390}); for (let i=0;i<9;i++) poly(c,[[-180+i*42,-338],[-150+i*42,-338],[-165+i*42,-306]],i%2?Z.cloth[0]:'#ffd76b') });
            else this.obstacle(c,o,z);
          }
          c.globalAlpha = 1;
          if (this.zi === 2 || this.zi === 4) for (let i=0;i<14;i++){ const x = (hash(i)*W+Math.sin(this.t*.7+i)*26), y = hz*.6+((hash(i+40)*H*.6-this.t*12*(this.zi===4?1:.3))%(H*.6)+H*.6)%(H*.6); dot(c,x,y,5,alpha(this.zi===4?'#ffb45e':'#d8f59a',.18)); dot(c,x,y,2,this.zi===4?'#ffd98a':'#eaffb0') }
        },
        hero(c){
          const sh = clamp(1-this.y*.35,.4,1); this.local(c,this.x,0,0,() => ell(c,0,0,36*sh,9*sh,alpha('#2b1c2a',.32)));
          if (this.inv > 0 && Math.floor(this.inv*12)%2) return;
          this.local(c,this.x,this.y,0,() => { if (this.dead){ c.translate(0,-10); c.rotate(-Math.min(1,this.deadT/.45)*.35) } fox(c,{ph:this.ph,air:this.y>0&&!this.dead,duck:this.duck>0,sq:this.sq,lean:this.lean,dead:this.dead,t:this.t,look:this.lane-1-this.x});
            if (this.shield){ const q = 1+Math.sin(this.t*5)*.03; c.beginPath(); c.ellipse(0,-66,62*q,80*q,0,0,TAU); c.fillStyle = alpha('#9ff0ff',.08); c.fill(); c.lineWidth = 4; c.strokeStyle = alpha('#c9f8ff',.7); c.stroke(); c.beginPath(); c.ellipse(0,-66,52*q,69*q,0,3.5,4.4); c.lineWidth = 6; c.strokeStyle = alpha('#ffffff',.8); c.stroke() }
            if (this.mag > 0 && (this.mag > 2 || Math.floor(this.mag*8)%2)){ c.save(); c.translate(-50,-120+Math.sin(this.t*5)*5); c.scale(.62,.62); powerArt(c,'m',this.t); c.restore(); for (let i=0;i<2;i++){ const k = (this.t*1.2+i/2)%1; c.beginPath(); c.arc(0,-60,30+(1-k)*90,-2.4,-.7); c.lineWidth = 4*k; c.strokeStyle = alpha('#ff7f88',.6*k); c.stroke() } } });
        }
      };
    }
  });
})();
