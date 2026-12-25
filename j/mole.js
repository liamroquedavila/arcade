(() => {
  const {clamp, lerp, ease, mix, lighten, darken, alpha, text, rr, box, dot, poly, vgrad, sprite, TAU} = Arcade;
  const ell = (c,x,y,rx,ry,f,rot=0) => { c.beginPath(); c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),rot,0,TAU); c.fillStyle = f; c.fill() };
  const line = (c,pts,w,col) => { c.beginPath(); pts.forEach((p,i) => i ? c.lineTo(p[0],p[1]) : c.moveTo(p[0],p[1])); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke() };
  const hash = n => { const s = Math.sin(n*127.1+311.7)*43758.5453; return s-Math.floor(s) };

  const NAMES = ['Primeros brotes','Cascos de obra','La visita de la abuela','Mecha corta','Topos con prisa','Polvareda','El cambiazo','Hora punta','Fiebre del oro','El Rey Topo'];
  const HOLES = {5:[0,2,4,6,8], 7:[0,2,3,4,5,6,8], 8:[0,1,2,3,5,6,7,8], 9:[0,1,2,3,4,5,6,7,8]};
  const TIME = 30;
  // Pesos de aparición por nivel
  function mixFor(L){
    if (L === 1) return {normal:10, gold:1};
    if (L === 2) return {normal:7, helmet:4, gold:1};
    if (L === 3) return {normal:7, helmet:2, gold:1, granny:2, rabbit:1.4};
    if (L === 4) return {normal:7, helmet:2, gold:1, rabbit:1.2, bomb:3};
    if (L === 5) return {normal:4, fast:6, helmet:1.5, gold:1, granny:1, bomb:1.4};
    if (L === 6) return {normal:7, fast:2, helmet:2, gold:1.2, rabbit:1.6, bomb:1.4};
    if (L === 7) return {normal:7, fast:1.5, helmet:2, gold:1.4, granny:2, bomb:1.6};
    if (L === 8) return {normal:9, fast:2.5, helmet:2, gold:1.2, rabbit:1.5, granny:1, bomb:1.6};
    if (L === 9) return {normal:2, fast:2, helmet:1, gold:7, rabbit:1.6, granny:1.4, bomb:3.4};
    return {normal:6, fast:3, helmet:3, gold:1.6, rabbit:1.6, granny:1.6, bomb:2.6};
  }
  const TARGET = [160,240,300,340,380,410,440,580,700,680];
  const BAD = {bomb:1, rabbit:1, granny:1}, PTS = {normal:10, gold:30, helmet:20, fast:20, king:100};
  const FUR = {
    normal:[['#7d4a36','#a2664a','#552d22'],['#6d4640','#92635a','#472a27'],['#8a5638','#b0744e','#5f3722']],
    helmet:[['#7a4a3a','#9f6751','#532d24']], fast:[['#4f5668','#727b92','#333847']],
    gold:[['#f4b01f','#ffd65c','#c47d0c']], granny:[['#a79a9c','#cbbfc0','#7a6d72']], king:[['#5c3550','#80506f','#3b2036']]
  };

  /* ---------- Personajes: origen en el centro del agujero, hacia arriba es negativo ---------- */
  function eyes(c, y, o){
    const gap = 13, m = o.mood, r = 9;
    for (const s of [-1,1]){
      const x = s*gap;
      if (m === 'hit'){
        dot(c,x,y,r+.5,'#fff'); c.beginPath(); for (let i=0;i<=22;i++){ const a = i*.52 + o.t*9*s, q = i*.34; c.lineTo(x+Math.cos(a)*q, y+Math.sin(a)*q) } c.lineWidth = 2; c.strokeStyle = '#3a2130'; c.lineCap = 'round'; c.stroke(); continue }
      if (m === 'taunt'){ c.lineCap = 'round'; c.lineWidth = 3.6; c.strokeStyle = '#2b1720'; c.beginPath(); c.arc(x,y+4,7,Math.PI*1.12,Math.PI*1.88); c.stroke(); continue }
      const open = o.blink ? .12 : m === 'scared' ? 1.14 : 1;
      ell(c,x,y,r*(m==='scared'?1.12:1),r*open*1.08,'#fff');
      if (open > .3){ const pr = m==='scared' ? 3 : 5; const px = x+o.lx*3, py = y+1+o.ly*3; dot(c,px,py,pr,'#2b1720'); dot(c,px-1.7,py-1.9,pr*.38,'#fff') }
      if (o.lid && !o.blink && m !== 'scared'){ c.save(); c.beginPath(); c.ellipse(x,y,r+.6,r*1.08+.6,0,0,TAU); c.clip(); c.fillStyle = o.lid; c.save(); c.translate(x,y-3); c.rotate(s*(o.lidA||0)); c.fillRect(-14,-16,28,13.5); c.restore(); c.restore() }
    }
  }
  function paw(c,x,y,s,base,dark){
    c.save(); c.translate(x,y); c.scale(s,1); ell(c,0,1.5,12,8.5,dark); ell(c,0,0,12,8,base);
    for (let i=-1;i<2;i++){ ell(c,i*6.4,5.4,2.6,4.2,'#fff3e2',i*-.15) } ell(c,-3,-3,4,2,alpha('#ffffff',.35),-.3); c.restore();
  }
  function bodyPath(c){ c.beginPath(); c.moveTo(-35,30); c.bezierCurveTo(-39,-22,-34,-80,0,-80); c.bezierCurveTo(34,-80,39,-22,35,30); c.closePath() }
  function moleBody(c, f, o, type){
    const [b,l,d] = f;
    // orejas
    for (const s of [-1,1]){ ell(c,s*27,-62,8,8.5,d); ell(c,s*26.4,-62,4.6,5,'#e58f8f') }
    bodyPath(c); c.fillStyle = b; c.fill();
    c.save(); bodyPath(c); c.clip();
    c.fillStyle = d; c.beginPath(); c.moveTo(40,-90); c.bezierCurveTo(16,-60,34,-20,17,34); c.lineTo(60,34); c.lineTo(60,-90); c.fill();
    c.fillStyle = l; c.beginPath(); c.moveTo(-34,-10); c.bezierCurveTo(-36,-52,-24,-74,-2,-79); c.bezierCurveTo(-20,-66,-28,-46,-27,-10); c.closePath(); c.fill();
    ell(c,0,20,23,32,type==='gold' ? '#ffeaa3' : type==='granny' ? '#e9dfdf' : '#d9a681');
    c.restore();
    c.lineCap = 'round'; c.lineWidth = 3; c.strokeStyle = b; c.beginPath(); c.moveTo(-3,-79); c.quadraticCurveTo(-7,-86,-12,-86); c.moveTo(1,-79); c.quadraticCurveTo(2,-88,-1,-90); c.moveTo(4,-78); c.quadraticCurveTo(9,-85,8,-88); if (type==='normal'||type==='gold') c.stroke();
    // hocico
    const mz = type==='gold' ? '#fff0ba' : type==='granny' ? '#f3ebea' : type==='fast' ? '#c3c8d6' : '#e8bd98';
    ell(c,0,-31,21,14.5,darken(mz,.14)); ell(c,-1,-32.5,19.5,13.2,mz);
    // boca
    if (o.mood === 'taunt'){ c.fillStyle = '#5b1b2a'; c.beginPath(); c.moveTo(-12,-29); c.quadraticCurveTo(0,-25,12,-29); c.quadraticCurveTo(10,-13,0,-13); c.quadraticCurveTo(-10,-13,-12,-29); c.fill();
      c.fillStyle = '#ff6f86'; rr(c,-6,-22,12,17+Math.sin(o.t*26)*2.5,6); c.fill(); line(c,[[0,-20],[0,-12]],1.6,'#d94862') }
    else if (o.mood === 'hit'){ c.fillStyle = '#5b1b2a'; c.beginPath(); c.moveTo(-10,-22); c.bezierCurveTo(-6,-29,-2,-18,2,-25); c.bezierCurveTo(6,-30,9,-20,11,-24); c.lineTo(9,-17); c.lineTo(-8,-17); c.closePath(); c.fill() }
    else if (o.mood === 'scared') ell(c,0,-22,6,5.5,'#5b1b2a');
    else { line(c,[[-9,-26],[-4,-22],[0,-24],[4,-22],[9,-26]],2.4,'#6b3527'); if (type!=='granny'){ box(c,-5.4,-23,5.2,7.5,1.6,'#fffdf2'); box(c,.3,-23,5.2,7.5,1.6,type==='gold'?'#ffd23e':'#f1ead6') } }
    // bigotes
    c.lineWidth = 1.6; c.strokeStyle = alpha('#2b1720',.45); c.beginPath(); for (const s of [-1,1]) for (const k of [-1,1]){ c.moveTo(s*17,-31+k*3); c.lineTo(s*31,-33+k*6) } c.stroke();
    ell(c,0,-41,9.5,7,'#d9506a'); ell(c,-.8,-42,8.4,5.8,'#ff8095'); ell(c,-3.4,-44.2,2.8,1.7,'#ffd3da',-.3);
    if (type!=='fast'){ ell(c,-24,-38,4.6,3,alpha('#ff6f6f',.4)); ell(c,24,-38,4.6,3,alpha('#ff6f6f',.4)) }
  }
  const brow = (c,y,a,col,w=4) => { for (const s of [-1,1]) line(c,[[s*7,y+a*4],[s*19,y-a*3]],w,col) };
  function helmet(c, crack){
    c.fillStyle = '#d98a00'; c.beginPath(); c.ellipse(0,-65,35,8,0,0,TAU); c.fill();
    c.beginPath(); c.moveTo(-29,-66); c.bezierCurveTo(-30,-102,30,-102,29,-66); c.closePath(); c.fillStyle = '#ffc21a'; c.fill();
    c.beginPath(); c.moveTo(29,-66); c.bezierCurveTo(29,-88,17,-93,8,-93); c.bezierCurveTo(18,-84,18,-74,17,-66); c.closePath(); c.fillStyle = '#eda200'; c.fill();
    ell(c,-15,-81,4,7.5,'#ffe48a',.5); box(c,-5.5,-96,11,29,5,'#ffd75a');
    ell(c,-1,-66.5,34,6,'#ffcf3f'); dot(c,0,-76,7.5,'#8a5a10'); dot(c,0,-76,5.5,'#fff7cf');
    if (crack) line(c,[[9,-93],[14,-84],[8,-79],[15,-70]],2.4,'#8a5200');
  }
  function crown(c){
    poly(c,[[-24,-70],[-28,-97],[-13,-84],[0,-103],[13,-84],[28,-97],[24,-70]],'#ffc21a'); poly(c,[[24,-70],[28,-97],[13,-84],[9,-70]],'#e09a00');
    box(c,-25,-75,50,9,4,'#ffda5c'); dot(c,0,-70.5,3.6,'#e2384d'); dot(c,-14,-70.5,2.8,'#2f8fe0'); dot(c,14,-70.5,2.8,'#2f8fe0'); for (const [x,y] of [[-28,-98],[0,-104],[28,-98]]) dot(c,x,y,3.8,'#fff0b0');
  }
  function critter(c, type, o){
    if (type === 'bomb'){ c.translate(0,13);
      dot(c,0,-34,34,'#17151f'); dot(c,-1.5,-36,32,'#35323f'); ell(c,-14,-52,8,5,'#7b7787',-.7); dot(c,-22,-41,2.6,'#7b7787');
      box(c,-9,-76,18,13,4,'#55505f'); box(c,-9,-76,8,13,4,'#77717f');
      c.lineCap = 'round'; c.lineWidth = 4.5; c.strokeStyle = '#d9b07a'; c.beginPath(); c.moveTo(0,-76); c.quadraticCurveTo(3,-92,16,-90); c.stroke();
      const s = 1+Math.sin(o.t*40)*.25; c.save(); c.translate(17,-90); c.rotate(o.t*7); c.beginPath(); for (let i=0;i<16;i++){ const q = (i%2?4:11)*s, a = i*TAU/16; c.lineTo(Math.cos(a)*q,Math.sin(a)*q) } c.fillStyle = '#ff8a1f'; c.fill(); dot(c,0,0,4.5,'#fff2a8'); c.restore();
      for (const s2 of [-1,1]){ poly(c,[[s2*5,-37],[s2*20,-46],[s2*20,-33],[s2*9,-31]],'#ff5a3c'); dot(c,s2*12+o.lx*2,-37,2.4,'#fff4c2') }
      c.fillStyle = '#ff5a3c'; c.beginPath(); c.moveTo(-15,-22); for (let i=0;i<=6;i++) c.lineTo(-15+i*5,-22+(i%2?5:0)); c.lineTo(11,-12); c.lineTo(-11,-12); c.closePath(); c.fill(); return;
    }
    if (type === 'rabbit'){
      const w = Math.sin(o.t*5)*.06;
      for (const s of [-1,1]){ c.save(); c.translate(s*13,-66); c.rotate(s*(.16+w)+(o.mood==='scared'?s*.35:0)); ell(c,0,-22,10,27,'#d8ccd2'); ell(c,-1,-22,8.8,26,'#fffafa'); ell(c,0,-20,4.6,19,'#ffb3c0'); c.restore() }
      c.save(); c.scale(.95,.94); bodyPath(c); c.fillStyle = '#fffafa'; c.fill(); c.clip(); c.fillStyle = '#e3d8de'; c.beginPath(); c.moveTo(40,-90); c.bezierCurveTo(18,-60,34,-20,20,34); c.lineTo(60,34); c.lineTo(60,-90); c.fill(); c.restore();
      eyes(c,-51,Object.assign({},o,{lid:null})); ell(c,-23,-37,5.5,3.6,'#ffc2cb'); ell(c,23,-37,5.5,3.6,'#ffc2cb'); ell(c,0,-39,5,3.8,'#ff7d94');
      if (o.mood === 'scared' || o.mood === 'hit') ell(c,0,-28,4.5,5,'#7c2b3d'); else { line(c,[[-7,-33],[-3,-30],[0,-34],[3,-30],[7,-33]],2.2,'#a86a78'); box(c,-4,-30,8,7,2,'#fff'); line(c,[[0,-30],[0,-24]],1,'#d8ccd2') }
      // zanahoria abrazada
      c.save(); c.translate(1,-8); c.rotate(.5); ell(c,-17,-2,9,3.5,'#5aa845',.4); ell(c,-17,3,9,3.5,'#3f8a36',-.3); c.beginPath(); c.moveTo(-12,-8); c.quadraticCurveTo(12,-7,27,1); c.quadraticCurveTo(10,9,-12,8); c.quadraticCurveTo(-16,0,-12,-8); c.fillStyle = '#ff8a2a'; c.fill(); line(c,[[-4,-6],[-2,-1]],2,'#d9660f'); line(c,[[6,5],[7,1]],2,'#d9660f'); c.restore();
      ell(c,-13,-4,9,7,'#fffafa'); ell(c,14,-2,9,7,'#e9dfe4'); return;
    }
    const f = FUR[type][(o.v||0)%FUR[type].length];
    if (type === 'king'){ c.fillStyle = '#c22a3f'; c.beginPath(); c.moveTo(-43,34); c.quadraticCurveTo(-42,-26,-18,-32); c.lineTo(18,-32); c.quadraticCurveTo(42,-26,43,34); c.fill() }
    moleBody(c,f,o,type);
    if (type === 'king'){ c.fillStyle = '#fff6ea'; for (let i=0;i<6;i++) dot(c,-32+i*12.8,-6+Math.abs(i-2.5)*-3,7,'#fff6ea'); for (let i=0;i<5;i++) dot(c,-25+i*12.8,-6,1.8,'#3b2036'); eyes(c,-54,Object.assign({},o,{lid:f[2],lidA:.35}));
      if (o.mood!=='hit') brow(c,-66,1,'#2b1424',5); for (const s of [-1,1]){ c.fillStyle = '#2b1424'; c.beginPath(); c.moveTo(0,-35); c.quadraticCurveTo(s*14,-40,s*27,-28); c.quadraticCurveTo(s*30,-36,s*25,-39); c.quadraticCurveTo(s*35,-24,s*19,-24); c.quadraticCurveTo(s*8,-25,0,-31); c.fill() } crown(c) }
    else if (type === 'granny'){
      dot(c,0,-88,12,'#dcd4da'); dot(c,-2,-90,9.5,'#fff'); c.beginPath(); c.moveTo(-31,-56); c.bezierCurveTo(-32,-86,32,-86,31,-56); c.bezierCurveTo(20,-72,6,-73,0,-66); c.bezierCurveTo(-6,-73,-20,-72,-31,-56); c.fillStyle = '#f6f1f4'; c.fill();
      line(c,[[-8,-97],[10,-82]],2.6,'#e0568a'); dot(c,-9,-98,3,'#e0568a');
      eyes(c,-53,Object.assign({},o,{lid:null})); c.lineWidth = 2.8; c.strokeStyle = '#b8336a'; for (const s of [-1,1]){ c.beginPath(); c.arc(s*13,-53,11.4,0,TAU); c.stroke() } line(c,[[-2,-54],[2,-54]],2.8,'#b8336a');
      c.fillStyle = '#c95a9c'; c.beginPath(); c.moveTo(-37,0); c.quadraticCurveTo(-30,-22,-13,-18); c.lineTo(0,-6); c.lineTo(13,-18); c.quadraticCurveTo(30,-22,37,0); c.lineTo(37,34); c.lineTo(-37,34); c.fill(); for (const [x,y] of [[-24,-6],[-10,2],[10,2],[24,-6]]){ dot(c,x,y,3.6,'#ffd9ec'); dot(c,x,y,1.4,'#ffb21a') } dot(c,0,-6,4.6,'#ffd23e');
    } else {
      eyes(c,-54,Object.assign({},o,{lid:type==='gold'?null:type==='fast'?f[2]:f[0], lidA:type==='fast'?.45:.06}));
      if (type === 'fast'){ // cinta de corredor
        c.fillStyle = '#e8402f'; c.beginPath(); c.moveTo(-31,-60); c.quadraticCurveTo(0,-74,31,-60); c.lineTo(28,-71); c.quadraticCurveTo(0,-84,-28,-71); c.closePath(); c.fill();
        const q = Math.sin(o.t*22)*4; c.fillStyle = '#c42a1c'; c.beginPath(); c.moveTo(28,-68); c.quadraticCurveTo(42,-76+q,54,-68+q); c.lineTo(50,-60+q); c.quadraticCurveTo(40,-66+q,29,-62); c.fill(); poly(c,[[-6,-78],[3,-78],[-1,-73],[5,-73],[-5,-64],[-2,-70],[-8,-70]],'#ffd23e') }
      if (type === 'helmet' && o.hp > 1) helmet(c,false);
      if (type === 'gold' && o.mood !== 'hit') for (let i=0;i<3;i++){ const k = (o.t*1.1+i/3)%1, a = i*2.4+1, s = Math.sin(k*Math.PI)*6; c.save(); c.translate(Math.cos(a)*36,-46+Math.sin(a*2)*28); poly(c,[[0,-s],[s*.28,-s*.28],[s,0],[s*.28,s*.28],[0,s],[-s*.28,s*.28],[-s,0],[-s*.28,-s*.28]],'#fff8d2'); c.restore() }
    }
    if (o.mood === 'hit' && type !== 'king'){ ell(c,8,-82,9,9,'#ff8a80'); ell(c,6,-85,4,3,'#ffc2bb'); c.save(); c.translate(9,-80); c.rotate(.5); box(c,-9,-2.6,18,5.4,2.6,'#ffe3bd'); c.restore() }
  }

  /* ---------- Paisaje ---------- */
  const SKY = [['#79c4e6','#c9e6da','#ffe9b0'],['#6fb1dd','#f3d9b4','#ffcf87'],['#7a8fcf','#f2a78a','#ffc56e'],['#4f5fa8','#d97f87','#ffb067']];
  const toneOf = L => L < 4 ? 0 : L < 7 ? 1 : L < 10 ? 2 : 3;
  function flowerHead(c, r){ for (let k=0;k<2;k++) for (let i=0;i<11;i++){ const a = i*TAU/11+k*.28; ell(c,Math.cos(a)*r*.8,Math.sin(a)*r*.8,r*.42,r*.2,k?'#ffc628':'#ee9a0e',a) } dot(c,0,0,r*.56,'#6b3a1c'); dot(c,-r*.1,-r*.12,r*.4,'#8a5128') }
  function scenery(c, W, H, hz, tone, K, rows){
    const s = SKY[tone]; c.fillStyle = vgrad(c,-10,hz,s[0],s[1],s[2]); c.fillRect(-10,-10,W+20,hz+20);
    const sx = W*.63, sy = hz+(-52+tone*7)*K; for (const [r,a] of [[78,.16],[56,.22],[38,.35]]) dot(c,sx,sy,r*K,alpha('#fff3c4',a)); dot(c,sx,sy,24*K,'#fff6cf');
    const tall = H > 640, cl = tall ? [[86,96,1.35],[330,64,1.1],[214,36,.7],[150,154,.75],[372,148,.7]] : [[70,24,1],[330,34,.8],[208,13,.6]]; for (const [x,y,k] of cl){ c.fillStyle = alpha('#ffffff',.75); c.beginPath(); c.ellipse(x,y,30*k,8*k,0,0,TAU); c.ellipse(x-10*k,y-6*k,14*k,10*k,0,0,TAU); c.ellipse(x+9*k,y-8*k,16*k,12*k,0,0,TAU); c.fill() }
    c.save(); c.translate(0,hz); c.scale(1,K); c.translate(0,-hz);
    const hill = (y,a,f,col,ph) => { c.beginPath(); c.moveTo(-10,hz+30); for (let x=-10;x<=W+10;x+=10) c.lineTo(x, y-Math.sin(x*f+ph)*a-Math.sin(x*f*2.3+ph*2)*a*.35); c.lineTo(W+10,hz+30); c.fillStyle = col; c.fill() };
    const warm = ['#ffdf9a','#ffc98a','#f0a184','#c98290'][tone];
    hill(hz-34,11,.013,mix('#8fb98a',warm,.45),.4); hill(hz-20,9,.018,mix('#7fae5a',warm,.28),2.1);
    for (let i=0;i<13;i++){ const x = 176+i*19+hash(i)*8, y = hz-22+Math.sin(x*.018+2.1)*-8; ell(c,x,y,8+hash(i+9)*4,9+hash(i+5)*4,mix('#4f8a4a',warm,.22)); ell(c,x-2,y-3,5,5,mix('#74a955',warm,.3)) }
    hill(hz-6,5,.021,mix('#9bbf4f',warm,.18),4);
    c.restore(); c.save(); c.translate(0,hz); c.scale(K,K); c.translate(0,-hz);
    // granero y silo
    const gx = 34, gy = hz-4; c.fillStyle = '#c9c2b4'; c.fillRect(gx+76,gy-52,22,54); c.fillStyle = '#a59c8d'; c.fillRect(gx+90,gy-52,8,54); c.beginPath(); c.arc(gx+87,gy-52,11,Math.PI,0); c.fillStyle = '#d9705a'; c.fill(); for (let i=0;i<4;i++){ c.fillStyle = alpha('#6b6257',.35); c.fillRect(gx+76,gy-42+i*12,22,2) }
    poly(c,[[gx,gy+4],[gx,gy-34],[gx+34,gy-60],[gx+68,gy-34],[gx+68,gy+4]],'#c8402f'); poly(c,[[gx+46,gy+4],[gx+46,gy-51],[gx+68,gy-34],[gx+68,gy+4]],'#a53024');
    for (let i=1;i<6;i++){ c.fillStyle = alpha('#7d1f16',.25); c.fillRect(gx+i*11,gy-40,1.5,44) }
    line(c,[[gx-5,gy-31],[gx+34,gy-61],[gx+73,gy-31]],7,'#6b3a2c'); line(c,[[gx-5,gy-33],[gx+34,gy-63]],2.5,'#96604a');
    box(c,gx+22,gy-24,24,28,1,'#fff1dc'); box(c,gx+24.5,gy-21.5,19,25,1,'#a53024'); line(c,[[gx+25,gy-21],[gx+43,gy+3]],2.6,'#fff1dc'); line(c,[[gx+43,gy-21],[gx+25,gy+3]],2.6,'#fff1dc'); box(c,gx+28,gy-44,12,11,1,'#fff1dc'); box(c,gx+30,gy-42,8,7,1,'#ffd76b');
    c.restore(); c.save(); c.translate(W-52,hz); c.scale(K,K); c.translate(52-W,-hz);
    // torre del molino (aspas animadas aparte)
    const mx = W-52; poly(c,[[mx-13,hz+2],[mx-8,hz-50],[mx+8,hz-50],[mx+13,hz+2]],'#f1e3c8'); poly(c,[[mx+3,hz+2],[mx+2,hz-50],[mx+8,hz-50],[mx+13,hz+2]],'#d1bd9c'); c.beginPath(); c.arc(mx,hz-50,9.5,Math.PI,0); c.fillStyle = '#8a5038'; c.fill(); box(c,mx-4,hz-14,8,16,3,'#8a5038'); box(c,mx-3,hz-34,6,8,2,'#7fb7c9');
    c.restore();
    // hierba tras la valla
    c.fillStyle = vgrad(c,hz,hz+34,'#a3bf4a','#7e9e38'); c.fillRect(-10,hz,W+20,40);
    // tierra labrada
    const y0 = hz+30; c.fillStyle = vgrad(c,y0,H,'#a5623a','#bf7543','#b0673a'); c.fillRect(-10,y0,W+20,H-y0+10);
    for (let i=0;i<14;i++){ const k = i/13, y = y0+6+(H-y0)*Math.pow(k,1.35), th = 5+k*11;
      c.beginPath(); c.moveTo(-10,y); for (let x=-10;x<=W+10;x+=14) c.lineTo(x,y+Math.sin(x*.05+i*1.7)*1.6); for (let x=W+10;x>=-10;x-=14) c.lineTo(x,y+th+Math.sin(x*.045+i)*1.8); c.fillStyle = alpha('#8a4a29',.32); c.fill();
      c.beginPath(); for (let x=-10;x<=W+10;x+=14) c.lineTo(x,y-1+Math.sin(x*.05+i*1.7)*1.6); c.lineWidth = 2.4; c.strokeStyle = alpha('#dc9a60',.38); c.stroke() }
    for (let i=0;i<60;i++){ const x = hash(i)*W, y = y0+10+hash(i+100)*(H-y0-14), r = 1.4+hash(i+50)*2.4; ell(c,x+1,y+1.4,r*1.3,r*.8,alpha('#5f3019',.5)); ell(c,x,y,r*1.2,r*.8,i%3?'#d08a55':'#e8c79b') }
    // borde de hierba
    for (let x=-6;x<W+10;x+=7){ const h = 6+hash(x)*7; poly(c,[[x-4,y0+4],[x+(hash(x+3)-.5)*8,y0-h],[x+4,y0+4]],x%2?'#8fb142':'#6f9434') }
    // valla
    const fy = hz+4; for (const y of [fy-3,fy+13]){ c.fillStyle = '#c9b596'; c.fillRect(-10,y+4,W+20,3); c.fillStyle = '#f5e8d0'; c.fillRect(-10,y,W+20,5) }
    for (let x=6;x<W+10;x+=21){ poly(c,[[x+2,fy+28],[x+2,fy-10],[x+7,fy-16],[x+12,fy-10],[x+12,fy+28]],'#cdb997'); poly(c,[[x,fy+28],[x,fy-10],[x+5,fy-16],[x+10,fy-10],[x+10,fy+28]],'#fff5e0') }
    for (let x=-6;x<W+10;x+=9){ const h = 5+hash(x*3)*7; poly(c,[[x-4,fy+31],[x+(hash(x+8)-.5)*6,fy+27-h],[x+4,fy+31]],'#83a63b') }
  }
  // cultivos entre filas y primer plano (solo en pantallas altas)
  function crops(c, W, H, rows){
    for (let r=0;r<2;r++){ const y = (rows[r]+rows[r+1])/2+6; [76,210,344].forEach((x,i) => { for (let k=-1;k<2;k++){ const X = x+k*21+(r?8:-8), q = .8+hash(i*3+k+r*7)*.3; ell(c,X+2,y+2,10*q,3.4,alpha('#5a2c17',.35)); for (let j=-1;j<2;j++) ell(c,X+j*5*q,y-6*q+Math.abs(j)*2,3.4*q,8*q,j?'#5f9e3f':'#8cc653',j*.55) } }) }
    const g = H-6; c.fillStyle = '#7d4526'; c.beginPath(); c.moveTo(-10,H+12); c.lineTo(-10,g-22); for (let x=-10;x<=W+10;x+=20) c.quadraticCurveTo(x+10,g-34-hash(x)*5,x+20,g-22); c.lineTo(W+20,H+12); c.fill();
    [[36,0,1.75],[112,2,1.5],[190,1,1.7],[268,0,1.55],[338,2,1.5],[398,1,1.7]].forEach(([x,k,z]) => { c.save(); c.translate(x,g-10); c.scale(z,z); veggie(c,k); c.restore() });
  }
  function veggie(c, k){ // tapa los agujeros aún cerrados
    ell(c,3,6,30,9,alpha('#5a2c17',.45));
    if (k%3 === 0){ for (let i=0;i<7;i++){ const a = Math.PI+i*Math.PI/6; ell(c,Math.cos(a)*17,-6+Math.sin(a)*13,12,10,i%2?'#5f9e3f':'#4c8a35',a) } ell(c,0,-9,18,15,'#8cc653'); ell(c,-4,-13,11,8,'#b5df7a'); c.lineWidth = 2; c.strokeStyle = '#5f9e3f'; c.beginPath(); c.moveTo(0,5); c.quadraticCurveTo(1,-10,-3,-22); c.moveTo(0,-4); c.quadraticCurveTo(8,-8,12,-15); c.moveTo(-1,-6); c.quadraticCurveTo(-8,-8,-13,-13); c.stroke() }
    else if (k%3 === 1){ for (const x of [-13,0,13]) ell(c,x,-6,x?12:13,14,x?'#e0701c':'#ff9130'); ell(c,-6,-12,5,6,'#ffb866'); c.lineWidth = 5; c.strokeStyle = '#5b7f2c'; c.lineCap = 'round'; c.beginPath(); c.moveTo(0,-19); c.quadraticCurveTo(1,-27,8,-28); c.stroke(); ell(c,-12,-21,9,5,'#76a83c',-.4) }
    else { for (const x of [-17,2,19]){ for (let i=-2;i<3;i++) line(c,[[x,0],[x+i*5,-20+Math.abs(i)*4]],3.4,i%2?'#4c8a35':'#79b548'); ell(c,x,2,6.5,4.5,'#ff8a2a'); ell(c,x-1.5,1,3,2,'#ffb469') } }
  }
  const holeBack = c => { ell(c,3,5,60,20,alpha('#5a2c17',.4)); ell(c,0,-1,57,19,'#8b4a28'); ell(c,-2,-4,54,17,'#cc8450'); ell(c,-6,-8,40,10,'#e0a06a'); ell(c,0,0,45,13.5,'#2a120c'); ell(c,0,3,40,10,'#190905') };
  const holeFront = c => { c.beginPath(); c.moveTo(-57,1); c.quadraticCurveTo(-52,-4,-45,0); c.ellipse(0,0,45,13.5,0,Math.PI,0,true); c.quadraticCurveTo(52,-4,57,1); c.bezierCurveTo(54,27,-54,27,-57,1); c.fillStyle = '#b86d3e'; c.fill();
    c.beginPath(); c.moveTo(-50,2); c.ellipse(0,1.5,46,14.5,0,Math.PI,0,true); c.lineWidth = 4; c.strokeStyle = '#e0a06a'; c.lineCap = 'round'; c.stroke(); for (const [x,y,r] of [[-34,13,4],[-12,18,3],[17,17,4.4],[38,10,3.2],[4,20,2.4]]){ ell(c,x+1,y+1.5,r*1.3,r,'#8b4a28'); ell(c,x,y,r*1.2,r*.9,'#d9945c') } };

  Arcade.add({
    id:'mole', name:'Atrapa el Topo', w:420, h:460, color:'#c9783f', world:'#8f5230', levels:'libre',
    tagline:'Mazo en mano, defiende el huerto. ¡Y cuidado con la abuela!',
    how:[['Toque / clic','Golpear con el mazo'],['1 a 9','Golpear cada agujero'],['Conejo y abuela','No se tocan'],['Aciertos seguidos','Multiplican los puntos']],
    levelNames:n => n <= 10 ? NAMES[n-1] : `${NAMES[(n-1)%10]} ${'I'.repeat(Math.min(3,1+Math.floor((n-1)/10)))}`,
    trophies:[
      {id:'chichon',name:'Primer chichón',desc:'Golpea 10 topos en una ronda'},
      {id:'cascos',name:'Rompecascos',desc:'Rompe 6 cascos en una partida'},
      {id:'x4',name:'Mano caliente',desc:'Llega al multiplicador x4'},
      {id:'vecino',name:'Buen vecino',desc:'Supera el nivel 4 o posterior sin un solo fallo ni golpe prohibido'},
      {id:'rey',name:'Abajo la corona',desc:'Derrota al Rey Topo'}],
    song:{bpm:126, swing:.18, tracks:[
      {w:'square',v:.05,lp:2100,len:.7,seq:[
        'G4 . B4 . D5 . B4 . E5 - D5 . B4 . . .','C5 . E5 . G5 . E5 . D5 - B4 . G4 . . .','A4 . C5 . E5 . C5 . B4 . D5 . G5 - - .','F#5 . E5 . D5 . C5 . B4 . A4 . D4 . . .',
        'G4 . B4 . D5 . B4 . E5 - D5 . B4 . D5 .','C5 . E5 . G5 . A5 . G5 - E5 . C5 . . .','A4 B4 C5 . D5 . F#5 . A5 - F#5 . D5 . . .','G5 . D5 . B4 . D5 . G4 - - - . . . .',
        'E5 - . E5 F#5 . G5 . B4 - . . E5 . . .','A4 - . A4 B4 . C5 . E5 - . . A4 . . .','D5 - . D5 E5 . F#5 . A5 . F#5 . D5 . C5 .','B4 . D5 . G5 - - . F#5 . G5 . D5 . . .',
        'E5 . G5 . B5 . G5 . E5 - D#5 . E5 . . .','C5 . E5 . A5 . E5 . C5 - B4 . A4 . . .','D5 . C5 . B4 . A4 . F#4 . A4 . C5 . D5 .','G4 . B4 . D5 . G5 . G5 . . . . . . .']},
      {w:'triangle',v:.2,len:.6,seq:[
        'G2 . . . D3 . . . G2 . . . D3 . . .','C3 . . . G2 . . . G2 . . . D3 . . .','A2 . . . E3 . . . G2 . . . D3 . . .','D3 . . . A2 . . . D3 . C3 . B2 . A2 .',
        'G2 . . . D3 . . . G2 . . . D3 . . .','C3 . . . G2 . . . C3 . . . G2 . . .','D3 . . . A2 . . . D3 . . . F#2 . . .','G2 . . . D3 . . . G2 . D3 . G2 . . .',
        'E2 . . . B2 . . . E2 . . . B2 . . .','A2 . . . E2 . . . A2 . . . E2 . . .','D3 . . . A2 . . . D3 . . . A2 . . .','G2 . . . D3 . . . B2 . . . G2 . . .',
        'E2 . . . B2 . . . E2 . . . B2 . . .','A2 . . . E3 . . . A2 . . . E3 . . .','D3 . . . A2 . . . D3 . . . D3 . E3 F#3','G2 . . . D3 . . . G2 . . . . . . .']},
      {w:'triangle',v:.1,len:.4,lp:2600,seq:[
        '. . G3+B3+D4 . . . G3+B3+D4 . . . G3+B3+D4 . . . G3+B3+D4 .','. . G3+C4+E4 . . . G3+C4+E4 . . . G3+B3+D4 . . . G3+B3+D4 .','. . A3+C4+E4 . . . A3+C4+E4 . . . G3+B3+D4 . . . G3+B3+D4 .','. . F#3+A3+D4 . . . F#3+A3+D4 . . . F#3+A3+C4 . . . F#3+A3+C4 .',
        '. . G3+B3+D4 . . . G3+B3+D4 . . . G3+B3+D4 . . . G3+B3+D4 .','. . G3+C4+E4 . . . G3+C4+E4 . . . G3+C4+E4 . . . G3+C4+E4 .','. . F#3+A3+D4 . . . F#3+A3+D4 . . . F#3+A3+C4 . . . F#3+A3+C4 .','. . G3+B3+D4 . . . G3+B3+D4 . . . G3+B3+D4 . . . . .',
        '. . G3+B3+E4 . . . G3+B3+E4 . . . G3+B3+E4 . . . G3+B3+E4 .','. . A3+C4+E4 . . . A3+C4+E4 . . . A3+C4+E4 . . . A3+C4+E4 .','. . F#3+A3+D4 . . . F#3+A3+D4 . . . F#3+A3+D4 . . . F#3+A3+D4 .','. . G3+B3+D4 . . . G3+B3+D4 . . . G3+B3+D4 . . . G3+B3+D4 .',
        '. . G3+B3+E4 . . . G3+B3+E4 . . . G3+B3+E4 . . . G3+B3+E4 .','. . A3+C4+E4 . . . A3+C4+E4 . . . A3+C4+E4 . . . A3+C4+E4 .','. . F#3+A3+C4 . . . F#3+A3+C4 . . . F#3+A3+C4 . . . F#3+A3+C4 .','. . G3+B3+D4 . . . G3+B3+D4 . G4 . D4 . G3 . . .']}],
      drums:{k:'x.......x.......',s:'....x.......x.x.',h:'..x...x...x...x.'}},
    demoLevel:3,
    view:a => ({w:420, h:Math.round(clamp(420/a,460,914))}),
    create(h, A){
      const fx = h.fx;
      return {
        start(L, carry){
          if (!carry) Object.assign(this,{casks:0});
          Object.assign(this,{T:0, left:TIME, got:0, hits:0, streak:0, best:0, bad:0, miss:0, spawnT:.45, occ:[], casq:[], sw:9, pend:null, mx:210, my:this.H*.62, tx:210, ty:this.H*.62, flip:1, thump:[], kb:0, ending:0, swapT:4, kingAt:L%10===0 ? [22,10] : [], b:{cd:.5,t:null,react:.2}, signP:0, last:0});
          this.target = L <= 10 ? TARGET[L-1] : 680+(L-10)*20;
          this.open = HOLES[L===1?5 : L===2?7 : L<5?8 : 9];
          this.clouds = (L%10===6 || L>10) ? [{x:-60,y:0,v:38,s:1.1},{x:300,y:1,v:-30,s:1.25}] : L > 7 ? [{x:-90,y:1,v:34,s:1}] : [];
          this.swaps = L%10===7 || L > 8;
        },
        mult(){ return this.streak >= 18 ? 4 : this.streak >= 10 ? 3 : this.streak >= 4 ? 2 : 1 },
        hz(){ return Math.round(112+(this.H-460)*.32) },
        get Z(){ return 1+.12*Math.min(1,(this.H-460)/300) },
        get K(){ return 1+Math.min(.45,(this.H-460)/1000) },
        pos(i){ const r = i/3|0, k = i%3-1, ex = this.H-460, f = Math.min(1,ex/300), s = [.9+.2*f,1+.15*f,1.1+.1*f][r], hz = this.hz(), a = hz+112+f*22, b = this.H-34-ex*.17; return {x:210+k*[122+f*6,130+f*3,137][r], y:lerp(a,b,r/2), s} },
        at(i){ return this.occ.find(o => o.i===i) },
        rise(o){ return o.st==='up' ? (o.t < .16 ? ease.back(o.t/.16) : 1) : o.st==='down' ? 1-ease.in(clamp(o.t/.14,0,1)) : o.st==='hit' ? (o.t < .42 ? 1 : 1-ease.in(clamp((o.t-.42)/.2,0,1))) : o.st==='pre' ? 0 : 0 },
        free(){ return this.open.filter(i => !this.occ.some(o => o.i===i || o.to===i)) },
        spawn(type){
          const f = this.free(); if (!f.length) return; const L = this.level, el = TIME-this.left; const g = f.filter(i => i !== this.last); const i = h.pick(g.length?g:f); this.last = i;
          if (!type){ const m = mixFor(L), ks = Object.keys(m); let r = h.rnd()*ks.reduce((a,k) => a+m[k],0); type = ks.find(k => (r -= m[k]) < 0) || 'normal'; if (BAD[type] && this.occ.filter(o => BAD[o.type]).length > 1) type = 'normal' }
          const base = Math.max(.72, 1.42-(L-1)*.06-el*.011);
          this.occ.push({i, type, st:'pre', t:0, dur:base*(type==='fast'?.62:type==='gold'?.8:type==='helmet'?1.25:type==='king'?2.1:1), hp:type==='helmet'?2:type==='king'?4:1, v:h.ri(0,2), bl:h.rnd()*3, sq:0});
          h.noise({f:420,to:240,d:.09,v:.07});
        },
        aim(i){ const p = this.pos(i), o = this.at(i); return {x:p.x, y:p.y-(o ? 86*this.Z*p.s*this.rise(o) : 6)} },
        strike(i){ // golpe a un agujero
          if (this.ending || this.pend) return; const a = this.aim(i); this.tx = this.mx = a.x; this.ty = this.my = a.y; this.sw = 0; this.pend = {i,t:.04}; h.noise({f:1100,to:500,d:.07,v:.12});
        },
        swat(x,y){ if (this.ending || this.pend) return; this.tx = this.mx = x; this.ty = this.my = y; this.sw = 0; this.soft = 1; h.sfx('drop',{pitch:1.4}); fx.burst(x,y+4,{n:6,colors:['#d9945c','#8b4a28'],speed:90,size:5,shape:'dot',angle:-Math.PI/2,spread:2}) },
        land(i){
          const p = this.pos(i), o = this.at(i), L = this.level; this.my = this.aim(i).y; const y = this.my;
          this.soft = !o || o.hp > 1 || this.rise(o) < .25;
          if (!o || o.st==='pre' || o.st==='hit' || o.st==='travel' || this.rise(o) < .25){
            if (o && (o.st==='hit' || o.st==='pre' || o.st==='travel')){ h.sfx('drop',{pitch:1.2}); return }
            this.miss++; if (this.streak >= 4) fx.text(p.x,p.y-34,'Racha rota',{color:'#ffe9d2',size:13,stroke:'#5a2c17'}); this.streak = 0; h.sfx('drop',{pitch:1.1}); this.thump.push({i,t:0});
            fx.burst(p.x,p.y,{n:9,colors:['#d9945c','#8b4a28','#e8c79b'],speed:150,size:6,shape:'dot',angle:-Math.PI/2,spread:2}); return }
          fx.shake(o.type==='bomb'?11:3.5); fx.stop(o.type==='bomb'?90:45); h.buzz(o.type==='bomb'?80:18);
          if (BAD[o.type]){
            const pen = o.type==='bomb' ? 30 : 20; this.bad++; this.streak = 0; this.score = Math.max(0,this.score-pen); this.got = Math.max(0,this.got-pen);
            fx.text(p.x,y-26,'-'+pen,{color:'#ff5a4a',size:22,stroke:'#fff4e4'});
            if (o.type==='bomb'){ h.sfx('explode'); fx.flash('#ff8a3a',.45); fx.ring(p.x,y+30,{color:'#ffd27a',r:90,width:12}); fx.burst(p.x,y+30,{n:30,colors:['#ff8a1f','#ffd23e','#3a3540','#6b6470'],speed:330,size:12,shape:'dot',life:.7}); this.occ.splice(this.occ.indexOf(o),1); this.spawnT = Math.max(this.spawnT,.5) }
            else { h.sfx('error'); fx.flash('#ff6a5a',.22); o.st = 'hit'; o.t = 0; o.sq = 1 } return }
          this.streak++; this.best = Math.max(this.best,this.streak); this.signP = 1; const m = this.mult(); if (this.streak===18) h.trophy('x4');
          if ([4,10,18].includes(this.streak)){ h.sfx('power'); fx.text(210,this.hz()+46,`¡Racha x${m}!`,{color:'#ffd23e',size:23,stroke:'#5a2c17',life:1.1}) }
          o.hp--; o.sq = 1;
          fx.ring(p.x,y+6,{color:'#fff3d0',r:46*p.s,width:7}); fx.burst(p.x,y,{n:8,colors:['#fff3b0','#ffd23e'],shape:'star',speed:210,size:8,life:.5});
          if (o.hp > 0){ const pts = 5*m; this.score += pts; this.got += pts; fx.text(p.x,y-26,'+'+pts,{color:'#fff',size:15,stroke:'#5a2c17'}); h.sfx('metal'); o.dur = Math.max(o.dur,o.t+.75);
            if (o.type==='helmet'){ this.casks++; if (this.casks===6) h.trophy('cascos'); this.casq.push({x:p.x,y:y+20,vx:(h.rnd()<.5?-1:1)*130,vy:-330,r:0,s:p.s}); o.scare = 1 }
            else { fx.burst(p.x,y,{n:8,colors:['#ffc21a'],speed:200,size:6,shape:'dot'}); if (o.type==='king') o.st = 'down', o.t = 0, o.again = 1 } return }
          const pts = PTS[o.type]*m; this.score += pts; this.got += pts; this.hits++; if (this.hits===10) h.trophy('chichon'); o.st = 'hit'; o.t = 0;
          h.sfx('hit',{pitch:.9+Math.min(12,this.streak)*.05}); h.tone({f:520+Math.min(12,this.streak)*45,to:240,d:.16,w:'sine',v:.2,at:.03});
          fx.text(p.x,y-28,'+'+pts,{color:o.type==='gold'||o.type==='king'?'#ffd23e':'#fff',size:o.type==='normal'?18:23,stroke:'#5a2c17'});
          if (o.type==='gold'){ h.sfx('coin'); fx.burst(p.x,y+10,{n:18,colors:['#ffd23e','#ffe98f','#f4a81f'],shape:'dot',speed:280,size:8}) }
          if (o.type==='king'){ h.trophy('rey'); h.sfx('levelup'); fx.shake(9); fx.burst(p.x,y,{n:36,colors:['#ffd23e','#e2384d','#2f8fe0','#fff'],shape:'confetti',speed:320,size:9,life:1.3}); this.casq.push({x:p.x,y,vx:120,vy:-380,r:0,s:p.s*1.1,crown:1}) }
        },
        pointer(e){
          if (e.type==='move' && !e.touch){ this.tx = e.x; this.ty = e.y; return }
          if (e.type!=='down') return; let b = -1, bd = 1e9;
          for (const i of this.open){ const p = this.pos(i), o = this.at(i), up = o ? this.rise(o) : 0, dx = Math.abs(e.x-p.x)/p.s, top = p.y-(20+84*this.Z*up)*p.s, bot = p.y+24*p.s;
            if (dx < 58 && e.y > top-8 && e.y < bot+4){ const d = dx + Math.abs(e.y-(top+bot)/2)*.5 - (up>.3 ? 60 : 0); if (d < bd){ bd = d; b = i } } }
          if (b >= 0) this.strike(b); else this.swat(e.x,e.y);
        },
        input(a){ const m = /^n(\d)$/.exec(a); if (m){ this.kb = 1; const i = +m[1]-1; if (this.open.includes(i)) this.strike(i) } },
        bot(dt){
          const b = this.b; b.cd -= dt; if (this.ending) return;
          const ok = o => o && this.occ.includes(o) && !BAD[o.type] && o.st==='up' && o.t < o.dur-.05;
          if (!ok(b.t)){ let best = null, bs = -1e9; for (const o of this.occ){ if (!ok(o) || o.t < b.react) continue; const a = this.aim(o.i), d = Math.hypot(a.x-this.mx,a.y-this.my), s = PTS[o.type]*2 - d*.12 - (o.dur-o.t)*22; if (o.dur-o.t < d/900+.05) continue; if (s > bs){ bs = s; best = o } } b.t = best; if (best) b.react = .16+h.rnd()*.16 }
          if (b.t){ const a = this.aim(b.t.i); this.tx = a.x; this.ty = a.y-4; if (Math.hypot(this.mx-a.x,this.my-a.y) < 26 && b.cd <= 0 && b.t.t > .17){ this.strike(b.t.i); b.cd = .24+h.rnd()*.08 } }
          else { this.tx = 210+Math.sin(this.T*.9)*60; this.ty = this.H*.6+Math.cos(this.T*1.3)*24 }
        },
        anim(dt){
          this.T += dt; this.sw += dt; this.signP = Math.max(0,this.signP-dt*4);
          for (const q of this.casq){ q.vy += 900*dt; q.x += q.vx*dt; q.y += q.vy*dt; q.r += q.vx*.05*dt } this.casq = this.casq.filter(q => q.y < this.H+60);
          for (const q of this.thump) q.t += dt; this.thump = this.thump.filter(q => q.t < .3);
          if (this.sw > .16){ const k = Math.min(1,dt*(h.demo?11:26)); this.mx += (this.tx-this.mx)*k; this.my += (this.ty-this.my)*k }
          const f = this.mx > 262 ? -1 : this.mx < 236 ? 1 : this.flip < 0 ? -1 : 1; this.flip += (f-this.flip)*Math.min(1,dt*16);
          for (const c of this.clouds){ c.x += c.v*dt; if (c.x > 520) c.x = -100; if (c.x < -100) c.x = 520 }
          for (const o of this.occ){ o.t += dt; o.sq = Math.max(0,o.sq-dt*4.5) }
        },
        update(dt){
          this.anim(dt); if (this.pend && (this.pend.t -= dt) <= 0){ const i = this.pend.i; this.pend = null; this.land(i) }
          const L = this.level;
          for (const o of this.occ){
            if (o.st==='pre' && o.t > .14){ o.st = 'up'; o.t = 0; const p = this.pos(o.i); h.sfx('pop',{pitch:o.type==='bomb'?.6:.8+h.rnd()*.4}); fx.burst(p.x,p.y-2,{n:6,colors:['#d9945c','#8b4a28'],speed:150,size:6,shape:'dot',angle:-Math.PI/2,spread:1.6,life:.45}) }
            else if (o.st==='up' && o.t > o.dur){ o.st = 'down'; o.t = 0 }
            else if (o.st==='down' && o.t > .15){ if (o.to !== undefined){ o.st = 'travel'; o.t = 0 } else if (o.again){ const f = this.free(); o.again = 0; if (f.length){ o.to = h.pick(f); o.st = 'travel'; o.t = 0; o.dur = 1.9 } else { o.st = 'pre'; o.t = 0 } } else o.dead = 1 }
            else if (o.st==='travel' && o.t > .42){ o.i = o.to; o.to = undefined; o.st = 'pre'; o.t = .06; if (o.swapDur) o.dur = o.swapDur }
            else if (o.st==='hit' && o.t > .62) o.dead = 1;
          }
          this.occ = this.occ.filter(o => !o.dead);
          if (this.ending) return;
          this.left -= dt; if (this.left < 5 && Math.ceil(this.left) !== this.tickS){ this.tickS = Math.ceil(this.left); h.sfx('tick',{pitch:this.tickS%2?1:.8}) }
          if (this.left <= 0){ this.left = 0; const ok = this.got >= this.target; this.occ = []; this.pend = null; this.endWin = ok;
            const st = [['Topos',this.hits],['Mejor racha',this.best],['Puntos de ronda',`${this.got} / ${this.target}`]];
            if (ok){ if (L>=4 && !this.bad && !this.miss) h.trophy('vecino'); h.win({title:'¡Huerto a salvo!',text:this.bad?'Aunque alguna disculpa vas a tener que pedir.':'Los topos se retiran con chichones.',stats:st}) }
            else { h.sfx('lose'); h.over({title:'Se han comido la cosecha',text:`Te faltaron ${this.target-this.got} puntos para salvar el huerto.`,stats:st}) } return }
          if (this.kingAt.length && this.left < this.kingAt[0]){ this.kingAt.shift(); this.spawn('king') }
          if (this.swaps && (this.swapT -= dt) <= 0){ const u = this.occ.filter(o => o.st==='up' && o.t > .3 && o.type!=='king' && o.dur-o.t > .2); this.swapT = .4;
            if (u.length){ const a = h.pick(u), f = this.free(), o2 = u.find(q => q !== a); const go = (o,to) => { o.to = to; o.st = 'down'; o.t = 0; o.swapDur = Math.max(.8,o.dur) };
              if (o2){ const ia = a.i; go(a,o2.i); go(o2,ia); this.swapT = 2.6 } else if (f.length){ go(a,h.pick(f)); this.swapT = 2.6 } h.noise({f:300,to:180,d:.35,v:.14,type:'lowpass'}) } }
          this.spawnT -= dt; if (this.spawnT <= 0){ this.spawn(); if (L%10===8 && h.rnd() < .55) this.spawn(); const el = TIME-this.left; this.spawnT = Math.max(.2,.5-(L-1)*.025-el*.005)+h.rnd()*.32 }
        },
        after(dt){ // fin de ronda: salen todos, a reírse o a rendirse
          this.anim(dt); this.tx = 380; this.ty = -110;
          this.outT = this.occ.length ? this.outT+dt : 0; if (!this.occ.length) this.occ = this.open.map((i,k) => ({i,type:'normal',st:'pre',t:-k*.07,dur:99,hp:1,v:k,bl:k,sq:0,end:this.endWin?'white':'taunt'}));
          for (const o of this.occ) if (o.st==='pre' && o.t > .1){ o.st = 'up'; o.t = 0 }
        },
        hud(){ return [{k:'Tiempo',v:Math.ceil(this.left)},{k:'Meta',p:clamp(this.got/this.target,0,1)}] },
        drawOcc(c,o,p){
          const k = this.rise(o), L = this.level; if (k <= 0.01) return;
          const near = !h.demo && Math.hypot(this.mx-p.x,this.my-(p.y-50)) < 46 && this.sw > .3;
          const late = o.st==='up' && o.t > o.dur*.58 && !o.scare; const mood = o.st==='hit' ? (BAD[o.type]?'scared':'hit') : o.end==='white' ? 'hit' : o.end ? 'taunt' : o.scare ? 'scared' : BAD[o.type] ? '' : late ? 'taunt' : near ? 'scared' : '';
          const a = o.t, sq = o.st==='hit' ? Math.max(0,1-a/.16)*.5 + .1 : o.sq*.35, pop = o.st==='up' && a < .3 ? Math.sin(a*21)*.12*(1-a/.3) : 0, br = Math.sin(this.T*6+o.i)*.015;
          const sy = 1-sq+pop+br, sx = 1+sq*.6-pop*.6-br; const lk = clamp((this.mx-p.x)/90,-1,1), ly = clamp((this.my-(p.y-54*p.s))/90,-1,1);
          c.save(); c.translate(p.x,p.y); c.scale(p.s,p.s);
          c.save(); c.beginPath(); c.moveTo(-60,-160); c.lineTo(-60,0); c.lineTo(-45,0); c.ellipse(0,0,45,13.5,0,Math.PI,0,true); c.lineTo(60,0); c.lineTo(60,-160); c.closePath(); c.clip();
          c.translate(0,(1-k)*122); c.rotate(mood==='taunt' ? Math.sin(this.T*13+o.i)*.07 : o.st==='hit' ? Math.sin(a*16)*.07 : 0); const z = o.type==='king'?1.2:1.1*this.Z; c.scale(sx*z,sy*z);
          critter(c,o.type,{t:this.T+o.bl,mood,blink:((this.T+o.bl)%2.6)<.1,lx:lk,ly,hp:o.hp,v:o.v}); c.restore();
          // manos en el borde
          if (k > .7 && FUR[o.type]){ const y = 3+(1-k)*20; for (const s of [-1,1]) paw(c,s*40,y+(mood==='taunt'?Math.max(0,Math.sin(this.T*13+s))*-8:0),s,'#f0a08d','#b8614f') }
          if (o.end==='white' && o.i%2===0){ const w = Math.sin(this.T*7+o.i)*.25; c.save(); c.translate(38,-4); c.rotate(.2+w); line(c,[[0,0],[0,-52]],4,'#8a5a34'); c.beginPath(); c.moveTo(1,-52); c.quadraticCurveTo(14,-58,28,-50); c.lineTo(28,-30); c.quadraticCurveTo(14,-37,1,-31); c.fillStyle = '#fffaf0'; c.fill(); c.restore() }
          if (mood==='hit') for (let i=0;i<4;i++){ const q = this.T*5+i*TAU/4, x = Math.cos(q)*34, y = -106*this.Z*sy+Math.sin(q)*8; c.save(); c.translate(x,y); c.rotate(q); c.beginPath(); for (let j=0;j<10;j++){ const r = j%2?2.6:6.4; c.lineTo(Math.cos(j*.628)*r,Math.sin(j*.628)*r) } c.fillStyle = Math.sin(q)>0?'#ffd23e':'#e8a51c'; c.fill(); c.restore() }
          c.restore();
        },
        draw(c){
          const W = this.W, H = this.H, hz = this.hz(), tone = toneOf(this.level), T = this.T;
          const K = this.K; sprite(c,`mole-bg${H}-${tone}`,W+20,H+20,q => { q.translate(10,10); scenery(q,W,H,hz,tone,K); if (H > 640) crops(q,W,H,[0,3,6].map(i => this.pos(i).y)) },-10,-10);
          // aspas del molino
          c.save(); c.translate(W-52,hz-50*K); c.scale(K,K); c.rotate(T*.7); for (let i=0;i<4;i++){ c.rotate(Math.PI/2); c.fillStyle = '#8a5038'; c.fillRect(-1.2,0,2.4,29); c.fillStyle = '#fffaf0'; c.fillRect(1,7,8,21); c.fillStyle = '#e2d4ba'; c.fillRect(1,17,8,1.6) } dot(c,0,0,3.5,'#6b3a2c'); c.restore();
          // girasoles
          [[136,.95],[160,1.15],[262,1.05],[287,.86],[404,1.1],[12,1.05]].forEach(([x,s0],i) => { const s = +(s0*(1+(K-1)*.7)).toFixed(3), w = Math.sin(T*1.4+i*1.3)*.05; c.save(); c.translate(x,hz+31); c.rotate(w); c.lineWidth = 4*s; c.strokeStyle = '#5b8a2e'; c.lineCap = 'round'; c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(4,-26*s,0,-46*s); c.stroke(); ell(c,8*s,-19*s,9*s,4*s,'#79a93a',-.5); ell(c,-8*s,-27*s,8*s,3.6*s,'#5b8a2e',.5); sprite(c,'mole-sun'+s,60,60,q => { q.translate(30,30); flowerHead(q,15*s) },-30,-46*s-30); c.restore() });
          // mariposa
          { const x = (T*24)%(W+60)-30, y = hz+8+Math.sin(T*2.1)*13, w = Math.abs(Math.sin(T*13)); for (const s of [-1,1]) ell(c,x+s*4*w,y,5*w+.5,6,'#fff4e0',s*.4); ell(c,x,y,1.3,4.6,'#5a2c17') }
          // cartel de la racha en la valla
          { const m = this.mult(), n = this.streak, lo = [0,0,4,10,18][m]||0, hi = [0,4,10,18,18][m], k = m===4 ? 1 : (n-lo)/(hi-lo), z = 1+this.signP*.12, cols = ['#8a5a34','#5f9e3f','#e8892a','#d9402f'];
            c.save(); c.translate(210,hz+10); c.scale(z,z); c.rotate(-.025); box(c,-3,8,7,24,2,'#6b3f22'); box(c,-34,-17,70,31,6,'#5f361d'); box(c,-36,-19,70,31,6,cols[m-1]); box(c,-36,-19,70,5,3,alpha('#ffffff',.22)); text(c,'x'+m,-17,-4,{size:16}); for (let i=0;i<4;i++) dot(c,5+i*7.4,-3,2.9,i < Math.ceil(k*4-.001) ? '#ffe27a' : alpha('#000000',.28)); c.restore() }
          { const done = this.got >= this.target; c.save(); c.translate(334,hz+11); c.rotate(.02); box(c,-3,8,7,22,2,'#6b3f22'); box(c,-38,-13,78,25,6,'#5f361d'); box(c,-40,-15,78,25,6,done?'#5f9e3f':'#a9713f'); box(c,-40,-15,78,4.5,3,alpha('#ffffff',.22)); text(c,`${this.got}/${this.target}`,-1,-1,{size:12,max:70}); c.restore() }
          for (let i=0;i<9;i++){ const p = this.pos(i);
            if (!this.open.includes(i)){ sprite(c,'mole-veg'+i%3,90,60,q => { q.translate(45,40); veggie(q,i) },p.x-45*p.s*1.1,p.y-44*p.s); continue }
            const o = this.at(i), pre = o && o.st==='pre' ? Math.sin(o.t*70)*1.6 : 0, th = this.thump.find(q => q.i===i), ty = th ? Math.sin(th.t/.3*Math.PI)*3 : 0, w = 130*p.s, hh = 60*p.s;
            sprite(c,'mole-hb'+(i/3|0),w,hh,q => { q.scale(p.s,p.s); q.translate(65,30); holeBack(q) },p.x-w/2+pre,p.y-hh/2+ty) ;
            sprite(c,'mole-hf'+(i/3|0),w,hh,q => { q.scale(p.s,p.s); q.translate(65,30); holeFront(q) },p.x-w/2+pre,p.y-hh/2+ty);
            if (o) this.drawOcc(c,o,p);
            if (this.kb){ c.save(); c.translate(p.x-52*p.s,p.y+20*p.s); box(c,-9,-9,18,17,4,'#5f361d'); box(c,-9,-10,18,17,4,'#f5e0b8'); text(c,String(i+1),0,-1,{size:11,color:'#5f361d'}); c.restore() }
          }
          // topos en túnel
          for (const o of this.occ) if (o.st==='travel'){ const a = this.pos(o.i), b = this.pos(o.to), k = ease.io(clamp(o.t/.42,0,1)), x = lerp(a.x,b.x,k), y = lerp(a.y,b.y,k)+6; ell(c,x+3,y+5,28,10,alpha('#5a2c17',.4)); ell(c,x,y,26,11,'#8b4a28'); ell(c,x-2,y-4,21,9,'#d9945c'); for (let i=0;i<4;i++) dot(c,x-16+i*11,y-9-Math.abs(Math.sin(this.T*24+i*2))*9,3,'#b86d3e') }
          for (const q of this.casq){ c.save(); c.translate(q.x,q.y); c.rotate(q.r); c.scale(q.s,q.s); c.translate(0,80); if (q.crown) crown(c); else helmet(c,true); c.restore() }
          for (const q of this.clouds){ const p = this.pos(q.y*3+1), y = p.y-42+Math.sin(T*1.7+q.y)*7; c.save(); c.globalAlpha = .96; sprite(c,'mole-dust'+q.s,200,110,g => { g.translate(100,55); g.scale(q.s*.78,q.s*.78); for (const [x,yy,r,k] of [[-52,12,30,'#d9ab78'],[46,14,34,'#d9ab78'],[0,18,38,'#d9ab78'],[-26,-10,33,'#ecc89a'],[24,-13,37,'#ecc89a'],[-58,4,22,'#ecc89a'],[60,4,22,'#ecc89a'],[-10,-18,27,'#f8dfba'],[-40,-6,15,'#f8dfba'],[34,-22,17,'#f8dfba']]) dot(g,x,yy,r,k) },q.x-100,y-55); c.restore() }
          fx.draw(c); this.drawMallet(c);
          if (this.left < 5 && this.left > 0){ c.globalAlpha = .16+.1*Math.sin(T*9); c.lineWidth = 16; c.strokeStyle = '#e8402f'; c.strokeRect(0,0,W,H); c.globalAlpha = 1 }
        },
        drawMallet(c){
          const s = this.sw, up = 62; const a = s < .04 ? lerp(up,0,s/.04) : s < .1 ? 0 : lerp(0,up,ease.back(clamp((s-.1)/.2,0,1))), z = 1+.06*Math.sin(this.T*2.4);
          const dn = s > .035 && s < .26 && !this.soft ? Math.sin((s-.035)/.225*Math.PI)*30 : 0;
          c.save(); c.translate(this.mx,this.my+dn); c.scale(this.flip,1); c.translate(76,-24); c.rotate(a*Math.PI/180*z);
          c.lineCap = 'round'; line(c,[[24,3],[-70,3]],11,alpha('#3a1c0e',.35)); line(c,[[24,0],[-70,0]],10,'#a9682f'); line(c,[[22,-2.4],[-66,-2.4]],3.4,'#dba05c'); line(c,[[24,0],[4,0]],12,'#b8342a'); line(c,[[22,-3],[6,-3]],3,'#e87062');
          const q = s > .035 && s < .11 ? 1 : 0; c.translate(-76,0); c.scale(1+q*.14,1-q*.12);
          box(c,-20,-28,42,58,9,'#6b3a1a'); box(c,-22,-30,42,58,9,'#c98242'); box(c,-22,-30,15,58,8,'#e6a765'); box(c,-22,-22,42,8,0,'#f2c23e'); box(c,-22,12,42,8,0,'#f2c23e'); box(c,6,-22,14,8,0,'#c48e18'); box(c,6,12,14,8,0,'#c48e18'); box(c,-18,-26,5,46,3,alpha('#ffffff',.25)); c.restore();
        }
      };
    }
  });
})();
