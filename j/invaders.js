(() => {
  const {clamp, lerp, ease, mix, lighten, darken, alpha, text, rr, box, dot, poly, vgrad, sprite, rng, TAU} = Arcade;
  /* Coordenadas del mundo: x=0 es el centro de la pantalla, el suelo está siempre en y=GY. Una vista más ancha o alta solo enseña más cielo. */
  const GY = 456, SY = 440, INK = '#12302f';
  const el = (c,x,y,rx,ry,f,r=0) => { c.beginPath(); c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),r,0,TAU); c.fillStyle = f; c.fill() };
  const line = (c,w,col,...p) => { c.beginPath(); c.moveTo(p[0],p[1]); if (p.length===4) c.lineTo(p[2],p[3]); else if (p.length===6) c.quadraticCurveTo(p[2],p[3],p[4],p[5]); else c.bezierCurveTo(p[2],p[3],p[4],p[5],p[6],p[7]); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.stroke() };

  /* ---------- Oleadas ----------  a bulbo · b medusa · d picado · s casco · p gemelos · n francotirador */
  const WAVES = [
    ['Primer contacto', ['.bbbbb.','bbbbbbb','aaaaaaa','aaaaaaa','.aaaaa.']],
    ['Vienen en picado', ['.d.d.d.','bbbbbbb','aaaaaaa','aaaaaaa','a..a..a']],
    ['Cascos puestos', ['bb.d.bb','.bbbbb.','aaaaaaa','sssssss','.a.a.a.']],
    ['Se multiplican', ['.d.p.d.','ppbbbpp','aaaaaaa','.sa.as.']],
    ['La Nodriza', 0],
    ['Ojo avizor', ['n..n..n','bbbbbbb','apa.apa','aasssaa']],
    ['La gran uve', ['d.....d','sd...ds','aas.saa','.baaab.','..bpb..']],
    ['Muralla de latón', ['n.d.d.n','bbpbpbb','aaaaaaa','sssssss']],
    ['Enjambre', ['dadadad','bdbdbdb','ppapapp','.sasas.']],
    ['El Calamar', 0],
    ['Doble ración', ['nn...nn','ppp.ppp','ddd.ddd','sss.sss']],
    ['Tormenta azul', ['ddddddd','.nbbbn.','bdddddb','.sssss.']],
    ['Corazón blindado', ['.bb.bb.','spssspb','ssnpnss','.sdsds.','..sss..']],
    ['Última cosecha', ['nbnbnbn','dpdpdpd','ppppppp','sssssss']],
    ['El Rey Escarabajo', 0]
  ];
  const waveOf = n => WAVES[(n-1)%15], isBoss = n => n%5===0;
  const T = {
    a:{hp:1,pts:10,col:'#ff6f59',r:14}, b:{hp:1,pts:20,col:'#ffd24d',r:14}, d:{hp:1,pts:40,col:'#7fd3f2',r:14},
    s:{hp:2,pts:30,col:'#86dc5c',r:15}, p:{hp:1,pts:30,col:'#ff9dba',r:15}, n:{hp:1,pts:50,col:'#fbe9c8',r:14}, m:{hp:1,pts:15,col:'#ff9dba',r:9}
  };
  const POW = { doble:{n:'Doble',col:'#ffb52e',t:12}, abanico:{n:'Abanico',col:'#ff6f59',t:9}, rapido:{n:'Rápido',col:'#4fc3e8',t:9}, escudo:{n:'Escudo',col:'#7ed957'}, vida:{n:'Vida',col:'#ff5d7a'} };
  const BOSSES = [
    {n:'La Nodriza', col:'#e9e2cf', r:66, ry:30, atk:[['fan','beam'],['fan','beam','mini'],['beam','fan','mini','fan']]},
    {n:'El Calamar', col:'#ff7d5c', r:46, ry:40, atk:[['slam','fan'],['slam','spiral'],['slam','spiral','mini','slam']]},
    {n:'El Rey Escarabajo', col:'#5fc15a', r:56, ry:36, atk:[['fan','charge'],['charge','spiral','fan'],['charge','beam','mini','spiral']]}
  ];
  const SKY = [
    ['#0f3f42','#1b6460','#5f9478','#f0a35e','#ffc877'], ['#0c3340','#17525e','#3f8481','#d98a6a','#ffb27a'], ['#123c38','#2b6a52','#8aa765','#f7b04f','#ffe08a']
  ];

  /* ---------- Personajes ---------- */
  function eye(c,x,y,r,o,lid){
    const b = o.blink||0; dot(c,x,y,r,'#fffaf0');
    if (b < .9){ const lx = (o.lx||0)*r*.38, ly = (o.ly===undefined?.5:o.ly)*r*.38; dot(c,x+lx,y+ly,r*.55,INK); dot(c,x+lx-r*.18,y+ly-r*.22,r*.2,'#fff') }
    if (b > .02 || o.sleepy){ const k = Math.max(b, o.sleepy||0); c.save(); c.beginPath(); c.arc(x,y,r+.5,0,TAU); c.clip(); c.fillStyle = lid; c.fillRect(x-r-1,y-r-1,r*2+2,(r*2+2)*k); c.restore() }
  }
  function mouth(c,x,y,w,o){ if (o.open) el(c,x,y+.5,w*.6,w*.7*o.open,'#5a1f2a'); else if (o.happy){ c.beginPath(); c.arc(x,y-1,w*.75,0,Math.PI); c.fillStyle = '#5a1f2a'; c.fill() } else line(c,1.7,INK,x-w*.6,y,x,y+w*.55,x+w*.6,y) }
  const body = (c,x,y,rx,ry,col,rot=0) => { el(c,x,y,rx,ry,darken(col,.24),rot); el(c,x-rx*.07,y-ry*.11,rx*.9,ry*.87,col,rot); el(c,x-rx*.45,y-ry*.52,rx*.26,ry*.16,lighten(col,.55),-.6) };
  const SHADE = {}; const dk = (col,k=.24) => SHADE[col+k] || (SHADE[col+k] = darken(col,k)), lt = (col,k=.5) => SHADE[col+'l'+k] || (SHADE[col+'l'+k] = lighten(col,k));
  const blob = (c,x,y,rx,ry,col,rot=0) => { el(c,x,y,rx,ry,dk(col),rot); el(c,x-rx*.07,y-ry*.11,rx*.9,ry*.87,col,rot); el(c,x-rx*.45,y-ry*.52,rx*.26,ry*.16,lt(col),-.6) };

  // o: {t fase, foot 0/1, blink, lx, ly, open, happy, hp, aim}
  const DRAW = {
    a(c,o){ const col = T.a.col, w = Math.sin(o.t*3)*2;
      for (const s of [-1,1]){ line(c,2.2,dk(col),s*5,-9,s*7,-13,s*9+w,-15); dot(c,s*9+w,-15.5,2.7,'#ffe08a') }
      for (let i=-1;i<2;i++) el(c,i*8,11.5-((i&1)^o.foot?2.2:0),4.4,3.4,dk(col,.36));
      blob(c,0,0,14.5,12.5,col); eye(c,0,-2,6.8,o,dk(col,.12)); mouth(c,0,7.4,5,o) },
    b(c,o){ const col = T.b.col;
      for (let i=0;i<4;i++){ const x = -9+i*6, q = Math.sin(o.t*4+i*1.3)*3; line(c,3.6,i%2?dk(col,.3):dk(col,.18),x,4,x+q,9,x-q*.7,14) }
      c.beginPath(); c.moveTo(-14,4); c.bezierCurveTo(-15,-18,15,-18,14,4); for (let i=0;i<4;i++) c.quadraticCurveTo(14-i*7-3.5,10,14-(i+1)*7,4); c.closePath(); c.fillStyle = dk(col); c.fill();
      c.beginPath(); c.moveTo(-13.4,2); c.bezierCurveTo(-14,-16.5,11,-17,11.6,2); c.quadraticCurveTo(0,6,-13.4,2); c.fillStyle = col; c.fill();
      el(c,-6.5,-8.5,3.6,1.9,lt(col,.65),-.6); el(c,-10,1,2.2,1.4,'#ff9a6b'); el(c,9.4,1,2.2,1.4,'#ff9a6b');
      eye(c,-4.6,-2.4,4.1,o,dk(col,.1)); eye(c,4.4,-2.4,4.1,o,dk(col,.1)); mouth(c,0,3.2,3.4,o) },
    d(c,o){ const col = T.d.col, f = o.dive ? -.5 : Math.sin(o.t*(o.shake?26:7))*.45;
      for (const s of [-1,1]){ c.save(); c.scale(s,1); c.translate(7,-2); c.rotate(f); c.beginPath(); c.moveTo(-2,-5); c.quadraticCurveTo(9,-14,16,-7); c.quadraticCurveTo(12,-4,13,1); c.quadraticCurveTo(8,-1,7,5); c.quadraticCurveTo(3,2,-2,5); c.closePath(); c.fillStyle = dk(col,.34); c.fill(); c.beginPath(); c.moveTo(-2,-4); c.quadraticCurveTo(8,-12,14,-7); c.quadraticCurveTo(7,-6,-2,1); c.closePath(); c.fillStyle = dk(col,.14); c.fill(); c.restore() }
      line(c,2.4,dk(col,.3),-1,-10,-4,-15,-7,-15); line(c,2.4,dk(col,.3),1,-10,3,-17,6,-18);
      c.beginPath(); c.moveTo(-10,-4); c.bezierCurveTo(-9,-15,9,-15,10,-4); c.bezierCurveTo(10,5,4,9,0,12); c.bezierCurveTo(-4,9,-10,5,-10,-4); c.fillStyle = dk(col); c.fill();
      c.beginPath(); c.moveTo(-9.4,-4.6); c.bezierCurveTo(-8,-14,7,-14.5,8,-5); c.bezierCurveTo(7,3,2,6,-1,9); c.bezierCurveTo(-5,6,-9.6,3,-9.4,-4.6); c.fillStyle = col; c.fill();
      eye(c,-4,-4.4,3.9,o,dk(col,.1)); eye(c,4,-4.4,3.9,o,dk(col,.1)); line(c,2.4,INK,-8.4,-9.6,-1.6,-7); line(c,2.4,INK,8.4,-9.6,1.6,-7);
      poly(c,[[-4,2.4],[4,2.4],[0,10+(o.open||0)*3]],'#ff9a3c'); poly(c,[[-4,2.4],[0,2.4],[0,10+(o.open||0)*3]],'#ffbd62') },
    s(c,o){ const col = T.s.col, two = o.hp > 1;
      for (const s of [-1,1]) for (let i=0;i<3;i++) line(c,2.6,dk(col,.45),s*9,3+i*2.4,s*(15+(i===1)*1.5),4+i*3,s*(15-i*.6),9+i*2-((i&1)^o.foot?2:0));
      blob(c,0,1.5,14,11.5,col); poly(c,[[-5,10],[-1.4,10],[-3,14]],'#fff6df'); poly(c,[[5,10],[1.4,10],[3,14]],'#fff6df');
      eye(c,-4.8,3,4.4,o,dk(col,.1)); eye(c,4.8,3,4.4,o,dk(col,.1)); if (o.open) mouth(c,0,9,3,o);
      if (two){ c.beginPath(); c.arc(0,-1.6,14.6,Math.PI,0); c.closePath(); c.fillStyle = '#8b9a9c'; c.fill(); c.beginPath(); c.arc(-1.2,-2,12.8,Math.PI,-.15); c.closePath(); c.fillStyle = '#c8d3d0'; c.fill(); el(c,-6.5,-9.5,3.6,1.9,'#f6fbf6',-.6);
        box(c,-17,-3.4,34,4.8,2.4,'#6d7d80'); box(c,-16.4,-3.4,32,2.6,1.3,'#a9b7b6'); dot(c,0,-16,2.6,'#ff6f59') }
      else { for (let i=-1;i<2;i++) line(c,2.4,dk(col,.35),i*3,-9,i*4,-13,i*7+1,-15); line(c,1.9,INK,-8,-2.8,-3,-4.4); line(c,1.9,INK,8,-2.8,3,-4.4) } },
    p(c,o){ const col = T.p.col, w = Math.sin(o.t*4)*1.4;
      for (const x of [-9,-3,3,9]) el(c,x,11-((x===-9||x===3)^o.foot?2:0),3.2,3,dk(col,.36));
      line(c,2.4,dk(col,.3),-7,-9,-8,-14,-12,-15+w); dot(c,-12,-15+w,2.4,'#fff1c9'); line(c,2.4,dk(col,.3),7,-9,8,-14,12,-15-w); dot(c,12,-15-w,2.4,'#fff1c9');
      blob(c,7,.5-w*.5,9.4,11,mix(col,'#ff7a90',.45)); blob(c,-7,w*.5,9.4,11,col);
      eye(c,-7,-2+w*.5,4.6,{...o,lx:(o.lx||0)-.4},dk(col,.1)); eye(c,7,-1.5-w*.5,4.6,{...o,lx:(o.lx||0)+.4,blink:o.blink2||0},dk(col,.1)); mouth(c,-7,5.4+w*.5,3.4,{happy:1}); mouth(c,7,6.2-w*.5,3.2,o) },
    m(c,o){ const col = T.m.col; el(c,-3.6,7,2.6,2.2,dk(col,.36)); el(c,3.6,7,2.6,2.2,dk(col,.36)); line(c,1.8,dk(col,.3),0,-7,1,-10,4,-11); dot(c,4,-11,1.9,'#fff1c9'); blob(c,0,0,8.4,7.8,col); eye(c,0,-1.2,4.3,o,dk(col,.1)); mouth(c,0,4.8,2.8,{open:.7}) },
    n(c,o){ const col = T.n.col, q = o.aim ? 2.5+Math.sin(o.t*40)*.5 : Math.sin(o.t*2.4)*1.6;
      line(c,3,'#8a5a44',-5,6,-9,9,-10,14-(o.foot?1.8:0)); line(c,3,'#8a5a44',5,6,9,9,10,14-(o.foot?0:1.8)); line(c,3,'#6d4536',0,6,0,14);
      blob(c,0,4,10.5,8,'#e8a26b'); c.save(); c.translate(0,-6+q*.6);
      box(c,-13,-5,26,11,5.5,'#5b6f70'); box(c,-13,-5,26,6.5,3.2,'#8fa5a2'); dot(c,0,0,10.5,'#4a5c5e'); dot(c,-.5,-.6,9.4,col);
      dot(c,0,.4,7,'#5a1f2a'); dot(c,(o.lx||0)*1.8,.6+(o.ly===undefined?.5:o.ly)*1.6,4.4,o.aim?'#ff3b2e':'#e8553f'); dot(c,(o.lx||0)*1.8-1.2,-.8,1.5,'#ffd9c2');
      if (o.blink > .02){ c.beginPath(); c.arc(0,.4,7.4,0,TAU); c.clip(); c.fillStyle = dk(col,.1); c.fillRect(-8,-8,16,16*o.blink) } c.restore();
      box(c,-9,3.4+q*.3,18,4.4,2.2,'#c8402f'); poly(c,[[5,6],[10,7],[8,13],[4,11]],'#a83225') }
  };
  function ufo(c,t){ // platillo con piloto que saluda
    c.fillStyle = 'rgba(214,247,240,.55)'; c.beginPath(); c.arc(0,-3,12,Math.PI,0); c.fill();
    c.save(); c.translate(0,-5); c.scale(.62,.62); DRAW.a(c,{t,foot:0,lx:Math.sin(t*2),ly:.4,happy:1}); c.restore();
    line(c,3,'#ff6f59',7,-4,11,-9,12,-13+Math.sin(t*12)*3); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(0,-3,12,Math.PI,0); c.arc(0,-3,9.5,0,Math.PI,true); c.fill();
    el(c,0,2,24,7.5,'#b9772e'); el(c,-.6,.6,23,6.2,'#ffc04d'); el(c,-4,-1.4,14,2.2,'#ffe19a'); el(c,0,6.5,10,3,'#8f5a24');
    for (let i=-2;i<3;i++) dot(c,i*8.4,2.6-Math.abs(i)*.7,2.1,(Math.floor(t*6)+i)%3===0?'#fff':'#e8553f');
  }
  function drawBoss(c,b,o){
    const k = b.k, t = b.t, ph = b.ph, hot = b.hurt > 0; const e = {blink:b.blink > 0 ? 1 : 0, lx:b.lx, ly:.7, sleepy:ph===2?.3:ph===1?.18:0};
    if (k===0){ // Nodriza: platillo de hojalata con madre enfadada
      const cl = ph===2?'#f0c9a0':'#efe6d0';
      c.fillStyle = 'rgba(200,245,238,.5)'; c.beginPath(); c.ellipse(0,-14,37,42,0,Math.PI,0); c.fill();
      c.save(); c.translate(0,-24+Math.sin(t*3)*1.5); for (const s of [-1,1]){ line(c,4,'#3f8f48',s*9,-16,s*13,-24,s*17+Math.sin(t*4)*2,-27); dot(c,s*17+Math.sin(t*4)*2,-27,4.4,'#ffe08a') }
      blob(c,0,0,24,20,'#7ed957'); eye(c,-9,-4,7.4,e,'#5fae46'); eye(c,9,-4,7.4,e,'#5fae46'); line(c,3.6,INK,-17,-15+ph,-4,-10+ph*.6); line(c,3.6,INK,17,-15+ph,4,-10+ph*.6);
      if (b.open){ el(c,0,9,8,6*b.open,'#5a1f2a'); poly(c,[[-6,6],[-1,6],[-3.5,10]],'#fff') ; poly(c,[[6,6],[1,6],[3.5,10]],'#fff') } else line(c,2.6,INK,-7,10,0,6,7,10); dot(c,-17,5,3,'#ff9a6b'); dot(c,17,5,3,'#ff9a6b'); c.restore();
      c.beginPath(); c.ellipse(0,-14,37,42,0,Math.PI,0); c.ellipse(0,-14,32,37,0,0,Math.PI,true); c.fillStyle = 'rgba(255,255,255,.4)'; c.fill(); line(c,3.5,'rgba(255,255,255,.75)',-26,-28,-22,-42,-13,-48);
      el(c,0,26,26,8,'#7a4b2b'); el(c,0,24,20,6,b.glow?'#fff3b0':'#ffb84a');
      el(c,0,5,70,22,'#a8977c'); el(c,-1,1,68,19,cl); el(c,-2,-6,52,10,lighten(cl,.45)); el(c,0,-11,38,6.5,'#c9b896');
      for (let i=-3;i<4;i++){ const x = i*18.5, y = 8-Math.abs(i)*Math.abs(i)*1.3, on = (Math.floor(t*(4+ph*3))+i+9)%3===0; dot(c,x,y,5.4,'#8c7a60'); dot(c,x,y,4.1,b.glow?'#fff3b0':on?'#ffdf6b':'#e8553f'); dot(c,x-1.2,y-1.3,1.2,'rgba(255,255,255,.8)') }
      if (ph>0){ line(c,2.4,'#6b5c46',-50,-6,-43,-1,-47,5); line(c,2.4,'#6b5c46',-43,-1,-37,2); poly(c,[[34,-8],[50,-4],[46,6],[36,3]],'#b85c3a'); for (const q of [[36,-6],[47,-3],[45,4],[37,1]]) dot(c,q[0],q[1],1.2,'#5e2d1c') }
      if (ph>1){ line(c,2.4,'#6b5c46',18,-10,12,-3,19,1); box(c,-30,-1,16,9,2,'#4d6d6c'); for (const q of [[-28,1],[-16,1],[-28,6],[-16,6]]) dot(c,q[0],q[1],1.1,'#22393a') }
    } else if (k===1){ // Calamar
      const col = ph===2?'#f2503f':'#ff7d5c';
      for (let i=0;i<8;i++){ const s = i-3.5, x = s*10, a = Math.sin(t*3+i*.9)*8, L = 40+Math.abs(s)*-3+(b.open||0)*8; line(c,9-Math.abs(s)*.6,i%2?dk(col,.3):dk(col,.16),x,20,x+s*4+a,32,x+s*5-a*.6,26+L*.8); if (i%2===0) for (let j=0;j<2;j++) dot(c,x+s*(3+j)+a*(.5-j*.3),32+j*11,1.9,'#ffd9b8') }
      for (const s of [-1,1]){ c.save(); c.scale(s,1); c.rotate(Math.sin(t*2.4)*.08); c.beginPath(); c.moveTo(18,-42); c.quadraticCurveTo(52,-52,46,-20); c.quadraticCurveTo(38,-14,22,-16); c.fillStyle = dk(col,s>0?.3:.14); c.fill(); c.restore() }
      c.beginPath(); c.moveTo(-34,16); c.bezierCurveTo(-42,-20,-18,-60,0,-66); c.bezierCurveTo(18,-60,42,-20,34,16); c.quadraticCurveTo(0,34,-34,16); c.fillStyle = dk(col); c.fill();
      c.beginPath(); c.moveTo(-32,12); c.bezierCurveTo(-39,-20,-18,-56,-2,-62); c.bezierCurveTo(12,-54,33,-20,27,13); c.quadraticCurveTo(-2,26,-32,12); c.fillStyle = col; c.fill(); el(c,-15,-34,5,12,lt(col),.45);
      for (const q of [[8,-44,4],[16,-30,5],[3,-32,3]]) dot(c,q[0],q[1],q[2],dk(col,.14));
      eye(c,-14,-4,12,e,dk(col,.12)); eye(c,14,-4,12,e,dk(col,.12)); line(c,4.6,INK,-26,-21+ph*2,-7,-14+ph); line(c,4.6,INK,26,-21+ph*2,7,-14+ph);
      if (b.open) el(c,0,15,8,6*b.open,'#5a1f2a'); else poly(c,[[-6,11],[6,11],[0,20]],'#ffd24d'); if (ph>0){ box(c,-32,-34,15,6,2,'#fbe9c8'); c.save(); c.translate(-24.5,-31); c.rotate(1.4); box(c,-7.5,-3,15,6,2,'#efd7a8'); c.restore() }
    } else { // Rey Escarabajo
      const col = ph===2?'#c9b13a':'#5fc15a';
      for (const s of [-1,1]) for (let i=0;i<3;i++){ const q = Math.sin(t*6+i*2+s)*3; line(c,7,dk(col,.5),s*36,2+i*8,s*(58+i*2),-2+i*10+q,s*(62-i*6),20+i*9+q) }
      if (b.fly){ for (const s of [-1,1]) el(c,s*46,-24,34,11,'rgba(224,250,240,.55)',s*(-.4+Math.sin(t*50)*.25)) }
      el(c,0,-4,54,38,dk(col,.3)); el(c,-3,-9,50,33,col); el(c,-22,-28,14,6,lt(col,.55),-.5); line(c,3,dk(col,.4),0,-42,0,-10); for (const q of [[-34,-14,6],[30,-22,7],[37,-4,5],[17,-33,4]]) dot(c,q[0],q[1],q[2],dk(col,.2));
      if (ph>0){ line(c,3,INK,24,-34,18,-26,26,-20); line(c,3,INK,26,-20,20,-14) }
      for (const s of [-1,1]){ c.beginPath(); c.moveTo(s*12,24); c.quadraticCurveTo(s*(34+(b.open||0)*8),28,s*(17+(b.open||0)*10),50); c.quadraticCurveTo(s*18,36,s*6,32); c.fillStyle = '#5b3a26'; c.fill() }
      blob(c,0,14,32,21,'#8a6a3e'); eye(c,-13,10,9.4,e,'#6e522d'); eye(c,13,10,9.4,e,'#6e522d'); line(c,4,INK,-24,-3+ph,-6,3+ph); line(c,4,INK,24,-3+ph,6,3+ph); if (b.open) el(c,0,26,8,5*b.open,'#4a1720'); else line(c,3,INK,-7,27,0,23,7,27);
      poly(c,[[-22,-36],[-26,-60],[-12,-49],[0,-66],[12,-49],[26,-60],[22,-36]],'#c98a22'); poly(c,[[-20,-39],[-23,-55],[-12,-46],[-1,-61],[9,-46],[18,-52],[16,-39]],'#ffc93f'); box(c,-23,-41,46,8,3,'#e8a52c'); for (const x of [-13,0,13]) dot(c,x,-37,2.8,x?'#7fd3f2':'#ff5d7a');
    }
  }
  function truck(c,g){ // camioneta vista de frente: los faros son los ojos
    const k = g.kick, sq = g.sq;
    c.save(); c.scale(1+sq*.12,1-sq*.16); c.rotate(clamp(g.vx/2600,-.1,.1));
    box(c,-20,2,9,14,3.5,'#1d2f30'); box(c,11,2,9,14,3.5,'#1d2f30'); box(c,-18.5,3.5,3,10,1.5,'#45595a'); box(c,12.5,3.5,3,10,1.5,'#45595a');
    // cañón
    const n = g.pow.abanico > 0 ? 3 : g.pow.doble > 0 ? 2 : 1;
    for (let i=0;i<n;i++){ const u = i-(n-1)/2; c.save(); c.translate(u*8,-11); c.rotate(n===3?u*.3:0); box(c,-3.6,-15+k*5,7.2,16,2.4,'#5b6f70'); box(c,-2.6,-14.4+k*5,2.6,14,1.3,'#b9c9c4'); box(c,-4.8,-17+k*5,9.6,4.6,2,g.pow.rapido > 0 ? '#4fc3e8' : '#ffb52e'); c.restore() }
    box(c,-14,-12,28,14,5,'#d9c9a4'); box(c,-14,-12.6,26.5,12,5,'#fff0d0'); box(c,-10.5,-8.6,21,8.6,3,'#2d6b70'); poly(c,[[-8,-8],[-1,-8],[-5,-.6],[-10,-.6],[-10,-5]],'#5fb0ab');
    box(c,-19,-3,38,14,5.5,'#a92f28'); box(c,-19,-3.6,36.5,11.6,5.5,'#e8483a'); box(c,-15,-2.4,26,2.4,1.2,'#ff8a72');
    const o = {blink:g.blinkS > 0 ? 1 : 0, lx:clamp(g.vx/200,-1,1), ly:-.6}; dot(c,-11.5,3,5.4,'#8c241f'); dot(c,11.5,3,5.4,'#8c241f'); eye(c,-11.5,3,4.6,o,'#c93a2f'); eye(c,11.5,3,4.6,o,'#c93a2f');
    box(c,-5.4,1.6,10.8,5.4,2,'#5a1a17'); for (let i=-1;i<2;i++) box(c,i*3.2-.8,2.4,1.6,3.8,.8,'#d9c9a4'); box(c,-21,9.6,42,4.4,2.2,'#8fa5a2'); box(c,-21,9.6,42,2,1,'#d5e2dc');
    c.restore();
  }
  function powIcon(c,k){
    const w = '#fff8e6';
    if (k==='doble'){ box(c,-5.4,-5,3.8,10,1.9,w); box(c,1.6,-5,3.8,10,1.9,w) }
    else if (k==='abanico') for (const a of [-.55,0,.55]){ c.save(); c.translate(0,6); c.rotate(a); box(c,-1.7,-12,3.4,9,1.7,w); c.restore() }
    else if (k==='rapido') poly(c,[[1.6,-7],[-5,1],[-.8,1],[-1.8,7],[5,-1.4],[.8,-1.4]],w);
    else if (k==='escudo'){ c.beginPath(); c.moveTo(0,-6.6); c.quadraticCurveTo(3,-4.4,6,-4.6); c.quadraticCurveTo(6,4,0,7); c.quadraticCurveTo(-6,4,-6,-4.6); c.quadraticCurveTo(-3,-4.4,0,-6.6); c.fillStyle = w; c.fill() }
    else { c.beginPath(); c.moveTo(0,6.4); c.bezierCurveTo(-11,-1,-5,-9,0,-3.4); c.bezierCurveTo(5,-9,11,-1,0,6.4); c.fillStyle = w; c.fill() }
  }

  /* ---------- Fondo ---------- */
  function mesa(c,x,y,w,h,top,side,lit){ const s = w*.13; poly(c,[[x-w/2-s*1.6,y],[x-w/2,y-h*.42],[x-w/2+s*.35,y-h],[x+w/2-s*.35,y-h],[x+w/2,y-h*.42],[x+w/2+s*1.6,y]],side); poly(c,[[x-w/2-s*1.6,y],[x-w/2,y-h*.42],[x-w/2+s*.35,y-h],[x-w*.12,y-h],[x-w*.2,y-h*.4],[x-w*.28,y]],lit); poly(c,[[x-w/2+s*.35,y-h],[x+w/2-s*.35,y-h],[x+w/2-s*.2,y-h+4],[x-w/2+s*.2,y-h+4]],top) }
  function cactus(c,x,y,s,col,l){ c.save(); c.translate(x,y); c.scale(s,s); for (const [w,k,d] of [[9,col,0],[3,l,-2]]){ line(c,w,k,d,0,d,-32); line(c,w*.8,k,d-12,-20,d-12,-14,d-8,-11,d,-11); line(c,w*.8,k,d+12,-27,d+12,-19,d+8,-16,d,-16) } c.restore() }
  const MOON = W => [Math.min(W/2-70,170), 268];
  function paintBG(c,W,H,act){
    const s = SKY[act%3], X = W/2, top = GY-H+64, r = rng(11+act); c.translate(X,H-520);
    const y0 = 520-H; c.fillStyle = vgrad(c,y0,GY-40,...s); c.fillRect(-X,y0,W,H);
    for (let i=0;i<70;i++){ const x = (r()-.5)*W, y = y0+r()*(260-y0), q = r(); c.globalAlpha = (.25+q*.6)*clamp(1-(y-y0)/(300-y0),0,1); dot(c,x,y,.6+q*1.1,'#fff3d6') } c.globalAlpha = 1;
    const [mx,my] = MOON(W); for (const [q,a] of [[142,.08],[118,.12]]) dot(c,mx,my,q,alpha('#ffe9b8',a)); dot(c,mx,my,94,'#ffe3a6'); dot(c,mx-3,my-4,89,'#fff0c8');
    for (const [a,b,q] of [[-42,-30,15],[18,-52,10],[34,6,18],[-20,26,11],[-62,14,7],[2,-8,7],[60,-28,8]]){ dot(c,mx+a,my+b,q,'#f0d298'); dot(c,mx+a+1.6,my+b+1.8,q*.84,'#f8e2b2') }
    const cl = (x,y,w,col) => { box(c,x-w/2,y,w,9,4.5,col); box(c,x-w*.3,y-7,w*.5,12,6,col); box(c,x-w*.02,y+5,w*.44,8,4,col) };
    for (const [x,y,w] of [[-150,250,110],[60,322,130],[-300,300,120],[290,214,100],[-60,196,70],[330,330,120]]) cl(x,y,w,alpha(mix(s[3],'#fff0d0',.35),.42));
    const f1 = mix(s[3],'#a8543f',.5), f1l = mix(s[3],'#ffd08a',.35);
    c.fillStyle = f1; c.fillRect(-X,408,W,60); for (const [x,w,h] of [[-320,120,92],[-172,86,70],[-92,40,44],[52,64,50],[262,130,104],[372,60,56]]) mesa(c,x,410,w,h,lighten(f1l,.25),f1,f1l);
    const f2 = '#7d4a43', f2l = '#a8624b'; c.fillStyle = f2; c.beginPath(); c.moveTo(-X,430); for (let x=-X;x<=X+20;x+=20) c.lineTo(x,404+Math.sin(x*.013+1)*7+Math.sin(x*.04)*2); c.lineTo(X,470); c.lineTo(-X,470); c.fill(); mesa(c,-232,414,92,62,'#d58a5c',f2,f2l); mesa(c,196,416,110,48,'#d58a5c',f2,f2l);
    // pueblo al fondo
    const T1 = '#5a4a44', T2 = '#74604f', win = '#ffcf6e';
    const casa = (x,w,h,k,fl) => { box(c,x-w/2,424-h,w,h+8,1,T1); c.fillStyle = T2; c.fillRect(x-w/2,424-h,w*.4,h+8); if (k) poly(c,[[x-w/2-3,424-h],[x,424-h-w*.34],[x+w/2+3,424-h]],'#46393a'); else box(c,x-w/2-2,424-h-5,w+4,6,1,'#46393a'); for (let i=0;i<fl;i++) box(c,x-w/2+5+i*9,424-h+6,5,6.5,1,win) };
    casa(-176,34,24,1,2); casa(-138,28,33,0,2); casa(-103,30,20,1,2); casa(4,30,26,0,2); casa(38,36,20,1,3); casa(74,26,34,0,2); casa(148,32,22,1,2); casa(-262,34,24,0,2); casa(-300,28,32,1,2); casa(252,34,28,1,2); casa(292,30,20,0,2);
    // iglesia
    box(c,-47,382,18,48,1,T1); c.fillStyle = T2; c.fillRect(-47,382,7,48); poly(c,[[-50,383],[-38,360],[-26,383]],'#2f3a38'); line(c,2,'#2f3a38',-38,361,-38,351); line(c,2,'#2f3a38',-41.5,355,-34.5,355); box(c,-41.5,388,7,10,3.5,win);
    // depósito de agua
    c.save(); c.translate(112,426); for (const x of [-13,13]) line(c,3,'#2f3a38',x,4,x*.72,-46); line(c,2,'#2f3a38',-12,-8,10,-28); line(c,2,'#2f3a38',12,-8,-10,-28); box(c,-18,-76,36,32,3,'#8a4a35'); c.fillStyle = '#b5674a'; c.fillRect(-18,-74,13,28); for (const y of [-68,-54]){ c.fillStyle = '#5e3227'; c.fillRect(-18,y,36,2) } poly(c,[[-22,-75],[0,-91],[22,-75]],'#3a4441'); poly(c,[[-22,-75],[0,-91],[-3,-75]],'#5a6156'); c.restore();
    // molino (aspas animadas aparte) y postes
    for (const x of [-7,7]) line(c,2.4,'#2f3a38',-212+x,430,-212+x*.3,362); line(c,1.6,'#2f3a38',-217,410,-208,392); line(c,1.6,'#2f3a38',-207,410,-216,392);
    for (let x=-X-20;x<X+80;x+=88){ line(c,2.6,'#33403d',x,432,x,384); line(c,2.4,'#33403d',x-8,390,x+8,390); line(c,1,'rgba(47,58,56,.7)',x+8,390,x+44,402,x+80,390) }
    // calle
    c.fillStyle = '#6b4236'; c.beginPath(); c.moveTo(-X,424); c.quadraticCurveTo(0,414,X,424); c.lineTo(X,520); c.lineTo(-X,520); c.fill(); c.fillStyle = '#94573f'; c.beginPath(); c.moveTo(-X,430); c.quadraticCurveTo(0,420,X,430); c.lineTo(X,520); c.lineTo(-X,520); c.fill();
    c.fillStyle = '#c27a4e'; c.fillRect(-X,GY-22,W,30); c.fillStyle = '#d9935b'; c.fillRect(-X,GY-22,W,4); for (let i=0;i<W/14;i++) box(c,(r()-.5)*W,GY-14+r()*18,6+r()*14,2,1,r()<.5?'#a9643f':'#e2a56c');
    c.fillStyle = '#7d4636'; c.fillRect(-X,GY+6,W,70); c.fillStyle = '#935540'; c.fillRect(-X,GY+6,W,4);
    // primer término
    for (let x=-X+8;x<X;x+=46){ box(c,x,GY+12,5,26,2,'#4b2c2a'); box(c,x,GY+12,2,26,1,'#6b413a') } c.fillStyle = '#5a3631'; c.fillRect(-X,GY+17,W,3.4); c.fillRect(-X,GY+27,W,3.4);
    c.fillStyle = '#34302f'; c.beginPath(); c.moveTo(-X,520); for (let x=-X;x<=X+16;x+=16) c.lineTo(x,GY+45+Math.sin(x*.05)*5+Math.sin(x*.021+2)*6); c.lineTo(X,520); c.fill();
    cactus(c,-X+26,GY+58,1,'#1f3b36','#33594c'); cactus(c,X-34,GY+60,1.15,'#1f3b36','#33594c'); if (W>560){ cactus(c,-X+96,GY+60,.7,'#1f3b36','#33594c'); cactus(c,X-130,GY+60,.6,'#1f3b36','#33594c') }
    for (const [x,q] of [[-118,9],[-104,6],[72,8],[88,5]]){ el(c,x,GY+52,q*1.4,q,'#262726'); el(c,x-1.5,GY+50,q*1.1,q*.7,'#47413d') }
  }
  /* ---------- Casas que hacen de escudo ---------- */
  const HW = 60, HH = 48, CS = 6, NC = 10, NR = 8;
  const HOUSE = [['#e9a23b','#b8402f'],['#f0dcb4','#3f7f7a'],['#d9694a','#4a3a35'],['#8cc3a8','#a8542f']];
  const solid = (r,q) => r < 3 ? Math.abs(q-4.5) < 2+r*1.4 || (r===1 && q===7) || (r===0 && q===7) : true;
  function paintHouse(c,k){
    const [w,rf] = HOUSE[k]; box(c,41,0,7,16,1,'#7a5142'); c.fillStyle = '#a56f58'; c.fillRect(41,0,3,16); box(c,39.6,0,10,3.4,1,'#5e3c32');
    box(c,3,17,54,31,1.5,darken(w,.22)); c.fillStyle = w; c.fillRect(3,17,40,31); c.fillStyle = darken(w,.12); for (let y=23;y<48;y+=6) c.fillRect(3,y,54,1.2);
    poly(c,[[-1,19],[30,-1],[61,19]],darken(rf,.25)); poly(c,[[-1,19],[30,-1],[36,19]],rf); c.save(); c.beginPath(); c.moveTo(-1,19); c.lineTo(30,-1); c.lineTo(61,19); c.clip(); for (let y=5;y<20;y+=5) { c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(-2,y,64,1.4) } c.restore(); line(c,2.4,lighten(rf,.3),1,18,29,.6); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(3,19,54,2.6);
    const vent = x => { box(c,x-1.6,25.4,13.2,13.2,1.5,'#6b4236'); box(c,x,27,10,10,1,'#ffe08a'); c.fillStyle = '#ffc24d'; c.fillRect(x,32,10,5); c.fillStyle = '#6b4236'; c.fillRect(x+4.3,27,1.4,10); c.fillRect(x,31.3,10,1.4) };
    vent(8); vent(42); box(c,23.5,26,13,22,2,'#5e3c32'); box(c,25,27.5,10,20.5,1.5,k===1?'#d9694a':'#3f7f7a'); dot(c,33,38,1.1,'#ffe08a'); box(c,1,46,58,2,1,'#6b4236'); if (k===2){ box(c,17,20.5,26,5,1.5,'#fbe9c8') } dot(c,30,11,3.6,'#5e3c32'); dot(c,30,11,2.5,'#ffe08a');
  }
  let hp0; const HPATH = () => hp0 || (hp0 = typeof Path2D === 'undefined' ? null : new Path2D('M-1 19L30 -1L39 5L39 0L50 0L50 12L61 19L57 19L57 48L3 48L3 19Z'));
  const jit = (() => { const r = rng(5), a = []; for (let i=0;i<=NR;i++){ a.push([]); for (let j=0;j<=NC;j++) a[i].push([j===0||j===NC?0:(r()-.5)*3.6, i===0||i===NR?0:(r()-.5)*3.6]) } return a })();
  const vx = (r,q) => [q*CS+jit[r][q][0], r*CS+jit[r][q][1]];

  Arcade.add({
    id:'invaders', name:'Invasores', w:400, h:520, color:'#7ed957', world:'#0f3f42', levels:'libre', demoLevel:3,
    tagline:'Defiende el pueblo de unos marcianos con muy malas pulgas.',
    how:[['← → / ratón / dedo','Mover la camioneta'],['Espacio / mantener pulsado','Disparar sin parar'],['Cajas con paracaídas','Doble, abanico, rápido, escudo']],
    levelNames:n => waveOf(n)[0],
    trophies:[
      {id:'primera',name:'Aquí no se aterriza',desc:'Supera la primera oleada'},
      {id:'racha',name:'Dedo caliente',desc:'Encadena 15 derribos seguidos'},
      {id:'tejas',name:'Ni una teja',desc:'Supera una oleada con las cuatro casas casi intactas (90 %)'},
      {id:'nodriza',name:'Vuelva usted mañana',desc:'Derrota a la Nodriza (oleada 5)'},
      {id:'leyenda',name:'Leyenda del desierto',desc:'Derrota al Rey Escarabajo (oleada 15)'}
    ],
    song:{ bpm:116, swing:.12, tracks:[
      {w:'sawtooth',v:.075,lp:1500,len:.8,seq:[
        'E4 . B4 . A4 G4 F#4 G4 E4 - - . . . B3 D4','E4 . G4 . A4 B4 A4 G4 F#4 - - . . . D4 F#4','G4 . C5 . B4 A4 G4 A4 B4 - - . E4 . G4 .','F#4 . A4 . G4 F#4 D#4 F#4 E4 - - - . . . .',
        'E4 . B4 . A4 G4 F#4 G4 E5 - - . D5 . B4 .','C5 . B4 . A4 G4 A4 C5 B4 - - . . . G4 A4','B4 . E5 . D5 C5 B4 A4 G4 - A4 - B4 - C5 -','B4 - F#4 - A4 G4 F#4 D#4 E4 - - - - - . .']},
      {w:'sine',v:.075,len:1,a:.05,seq:[
        '. . . . . . . . . . . . . . . . '.repeat(8),
        'B4 - - - - - E5 - D5 - B4 - G4 - - -','A4 - - - - - C5 - B4 - - - - - - -','C5 - - - - - G5 - F#5 - E5 - D5 - B4 -','D#5 - - - F#5 - - - E5 - - - - - - -',
        'E5 - - - G5 - - - F#5 - E5 - B4 - - -','A4 - - - C5 - E5 - D5 - - - B4 - - -','G5 - F#5 - E5 - D5 - C5 - B4 - A4 - G4 -','F#4 - - - A4 - B4 - E4 - - - - - - -']},
      {w:'triangle',v:.2,len:.75,seq:['E2 . . E2 B2 . E2 . E2 . . E2 B2 . D2 .','D2 . . D2 A2 . D2 . D2 . . D2 A2 . B1 .','C2 . . C2 G2 . C2 . E2 . . E2 B2 . E2 .','B1 . . B1 F#2 . B1 . E2 . . E2 G2 F#2 E2 D2']},
      {w:'square',v:.032,lp:1300,len:.5,seq:['. . E3+G3+B3 . . . E3+G3+B3 .','. . E3+G3+B3 . . . E3+G3+B3 .','. . D3+F#3+A3 . . . D3+F#3+A3 .','. . D3+F#3+A3 . . . D3+F#3+A3 .','. . C3+E3+G3 . . . C3+E3+G3 .','. . E3+G3+B3 . . . E3+G3+B3 .','. . B2+D#3+F#3 . . . B2+D#3+F#3 .','. . E3+G3+B3 . . . E3+G3+B3 .']}
    ], drums:{k:'x.....x.x.......x.....x.x..x....',s:'....x.......x.......x.......x.x.',h:'..x...x...x...x...x...x...x.x.x.'} },
    view:a => a >= 400/520 ? {w:Math.round(clamp(520*a,400,760)), h:520} : {w:400, h:Math.round(clamp(400/a,520,700))},

    create(h){
      const fx = h.fx, R = (a,b) => a+h.rnd()*(b-a);
      const g = {
        get F(){ return Math.min((this.W||400)/2-10, 250) },              // media anchura del campo de juego
        start(level, carry){
          if (!carry){ this.lives = 3; this.pow = {doble:0,abanico:0,rapido:0}; this.shield = false; this.bosses = 0 }
          Object.assign(this, {x:0, vx:0, tx:null, kick:0, sq:0, blinkS:0, cool:.4, inv:1, dead:false, al:[], shots:[], bombs:[], haz:[], drops:[], ufo:null, ufoT:R(9,15), boss:null, combo:0, comboT:0, best:0, fired:0, hits:0, pity:0, clearT:0, t:0, sN:0, over:0, joy:0, laugh:0, puffs:[], diveT:R(4,6), snipeT:R(3,5), fireT:2.2, bt:0, bx:0, notes:0});
          this.hs = [0,1,2,3].map(k => { const m = []; let n = 0; for (let r=0;r<NR;r++) for (let q=0;q<NC;q++){ const s = solid(r,q); m.push(s?1:0); if (s) n++ } return {k, m, n, n0:n, sh:0} });
          this.loop = Math.floor((level-1)/15); this.slow = Math.min(1.8, 1+(level-1)*.045);
          if (isBoss(level)){ const k = (level/5-1)%3, D = BOSSES[k], hp = 34+level*2+this.loop*14; this.boss = {k, D, x:0, y:-90, hp, max:hp, ph:0, t:0, blink:0, bt:2, lx:0, open:0, hurt:0, gap:2, atk:null, i:0, die:0, bx:0, glow:0, fly:0} }
          else { const map = waveOf(level)[1], y0 = 58+Math.min(34,this.loop*12+(level>6?8:0));
            map.forEach((row,r) => [...row].forEach((k,q) => { if (k==='.') return; if (this.loop && (r*3+q*5)%Math.max(2,5-this.loop)===0) k = k==='a' ? 's' : k==='b' ? (r?'p':'n') : k; this.al.push({k, hp:T[k].hp, hx:(q-3)*43, hy:y0+r*36, r, q, x:0, y:-80, st:'in', d:.1+r*.12+Math.abs(q-3)*.05, ph:h.rnd()*9, bt:R(1,5), blink:0, ch:0, sq:0, hop:0, lx:0}) }));
            this.N = this.al.length; this.ox = this.pox = 0; this.oy = this.poy = 0; this.dir = 1; this.stT = 1.5; this.sk = 1 }
        },
        hud(){
          const a = [{k:'Vidas', v:this.lives}], p = Object.keys(this.pow||{}).filter(k => this.pow[k] > 0).sort((x,y) => this.pow[y]-this.pow[x])[0];
          if (this.boss) a.push({k:this.boss.D.n, p:clamp(this.boss.hp/this.boss.max,0,1)}); else if (p) a.push({k:POW[p].n, p:clamp(this.pow[p]/POW[p].t,0,1)}); else a.push({k:'Racha', v:'x'+this.mult()});
          return a;
        },
        mult(){ return Math.min(5, 1+Math.floor((this.combo||0)/5)) },
        hx(i){ return (i-1.5)*this.F*.5 },
        pointer(e){ if (e.type==='down'||e.type==='move'||e.type==='tap') this.tx = e.x-this.W/2; if (e.type==='up' && e.touch) this.tx = null },

        /* ---------- Física y reglas ---------- */
        update(dt){
          this.t += dt; const F = this.F;
          this.ship(dt); this.moveShots(dt); if (this.boss) this.upBoss(dt); else this.formation(dt);
          this.aliens(dt); this.moveBombs(dt); this.hazards(dt); this.upDrops(dt); this.upUfo(dt); this.decor(dt);
          this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
          if (!this.al.length && !this.boss && !this.over){ this.clearT += dt; if (this.clearT > (this.drops.length ? 1.8 : .9)) this.finish() } else this.clearT = 0;
        },
        decor(dt){ this.kick = Math.max(0,this.kick-dt*9); this.sq *= Math.exp(-10*dt); this.blinkS -= dt; if (this.blinkS < -3) this.blinkS = .12; for (const q of this.hs) q.sh = Math.max(0,q.sh-dt*4); for (const p of this.puffs){ p.t += dt } this.puffs = this.puffs.filter(p => p.t < p.d) },
        ship(dt){
          const F = this.F-16, L = h.held.has('left'), Rr = h.held.has('right'); if (L||Rr) this.tx = null;
          const px = this.x;
          if (this.tx !== null){ const d = clamp(this.tx,-F,F)-this.x; this.x += clamp(d*16*dt,-620*dt,620*dt); this.vx = lerp(this.vx,(this.x-px)/dt,.15) }
          else { const v = (Rr-L)*275; this.vx += clamp(v-this.vx,-2600*dt,2600*dt); this.x += this.vx*dt }
          if (Math.abs(this.x) > F){ this.x = clamp(this.x,-F,F); this.vx = 0 }
          if (Math.abs(this.vx) > 120 && h.rnd() < dt*14) this.puffs.push({x:this.x-Math.sign(this.vx)*18, y:GY-2, t:0, d:.5, s:R(3,6)});
          this.inv = Math.max(0,this.inv-dt); this.cool -= dt; for (const k in this.pow) this.pow[k] = Math.max(0,this.pow[k]-dt);
          if ((h.held.has('action')||h.held.has('ptr')) && this.cool <= 0 && this.t > .5){
            const n = this.shots.filter(s => !s.side).length, rap = this.pow.rapido > 0; if (n < (rap?8:3)){
              this.cool = rap ? .17 : .4; this.kick = 1; this.fired++; const id = {hit:false}; const add = (x,vx,side) => this.shots.push({x:this.x+x,y:SY-26,vx,id,side});
              if (this.pow.abanico > 0){ add(0,0); add(-8,-120,1); add(8,120,1) } else if (this.pow.doble > 0){ add(-5,0); add(5,0,1) } else add(0,0);
              h.tone({f:920,to:340,d:.09,w:'triangle',v:.13}); h.noise({f:2600,to:900,d:.05,v:.06}) } }
        },
        moveShots(dt){
          for (const s of this.shots){ s.y -= 560*dt; s.x += (s.vx||0)*dt; if (s.y < Math.min(-10,510-this.H)) s.dead = 1;
            if (!s.dead && s.y < 424 && s.y > 366 && this.hitHouse(s.x,s.y,1)) { s.dead = 1; continue }
            if (this.ufo && Math.abs(s.x-this.ufo.x) < 25 && Math.abs(s.y-this.ufo.y) < 11){ s.dead = 1; this.land(s); this.killUfo(); continue }
            const b = this.boss; if (b && !b.die && b.y > 0){
              if (b.orb) for (const o of b.orb) if (o.hp > 0 && Math.hypot(s.x-o.x,s.y-o.y) < 13){ s.dead = 1; this.land(s); o.hp--; h.sfx('metal',{pitch:1.2}); fx.burst(o.x,o.y,{n:o.hp>0?4:14,colors:['#ffe08a','#c98a22'],speed:120,shape:'dot',life:.35}); break }
              if (!s.dead && ((s.x-b.x)/b.D.r)**2+((s.y-b.y)/b.D.ry)**2 < 1){ s.dead = 1; this.land(s); this.hurtBoss(s); continue } }
            if (!s.dead) for (const a of this.al) if (!a.dead && Math.abs(s.x-a.x) < T[a.k].r+2 && Math.abs(s.y-a.y) < T[a.k].r){ s.dead = 1; this.land(s); this.hitAlien(a); break } }
          this.al = this.al.filter(a => !a.dead); this.shots = this.shots.filter(s => !s.dead);
        },
        land(s){ if (!s.id.hit){ s.id.hit = true; this.hits++ } },
        hitAlien(a){
          if (--a.hp > 0){ a.sq = 1; h.sfx('metal'); fx.burst(a.x,a.y-8,{n:9,colors:['#c8d3d0','#8b9a9c','#fff'],speed:190,life:.45,size:5}); fx.text(a.x,a.y-22,'¡Clonc!',{size:11,color:'#f6fbf6',stroke:INK,life:.55}); return }
          this.kill(a);
        },
        kill(a){
          a.dead = 1; this.combo++; this.comboT = 1.7; this.best = Math.max(this.best,this.combo); if (this.combo>=15) h.trophy('racha'); const m = this.mult(), p = T[a.k].pts*(a.st==='dive'?2:1)*m; this.score += p;
          const col = T[a.k].col; fx.burst(a.x,a.y,{n:16,colors:[col,dk(col),lt(col),'#fff3d6'],speed:210,size:8,shape:'dot',life:.55,gravity:380}); fx.ring(a.x,a.y,{color:'#fff3d6',r:26,width:6,life:.25}); this.puffs.push({x:a.x,y:a.y,t:0,d:.32,s:15,big:1,col});
          fx.text(a.x,a.y-10,'+'+p,{size:m>2?15:12,color:m>1?'#ffe08a':'#fff',stroke:INK,life:.65}); if (this.combo%5===0 && m>1) fx.text(this.x,SY-46,`¡Racha x${m}!`,{size:15,color:'#ffe08a',stroke:INK,life:.9});
          h.sfx('pop',{pitch:1+Math.min(12,this.combo)*.05}); h.noise({f:1100,to:300,d:.12,v:.16}); fx.shake(1.6); fx.stop(18);
          if (a.k==='p') for (const s of [-1,1]) this.al.push({k:'m',hp:1,x:a.x+s*8,y:a.y,vx:s*70,vy:-90,st:'free',ph:h.rnd()*9,bt:2,blink:0,ch:0,sq:0,hop:0,lx:0});
          if (a.k==='m') return; this.pity += .055; if (h.rnd() < .03+this.pity*.08 && this.drops.length < 2){ this.pity = 0; this.drop(a.x,a.y) }
        },
        drop(x,y,k){ const o = ['doble','abanico','rapido','escudo']; if (!k){ do k = h.pick(o); while (k==='escudo' && this.shield); if (h.rnd() < .06 && this.lives < 5) k = 'vida' } this.drops.push({x:clamp(x,-this.F+16,this.F-16),y,k,t:0,g:0}) },
        killUfo(){ const u = this.ufo, p = h.pick([100,150,200,300]); this.score += p; fx.text(u.x,u.y+22,'+'+p,{size:18,color:'#ffc04d',stroke:INK,life:1.2}); fx.burst(u.x,u.y,{n:26,colors:['#ffc04d','#e8553f','#fff3d6','#b9772e'],speed:260,size:8}); fx.shake(4); h.sfx('explode',{pitch:1.4}); h.sfx('coin'); this.drop(u.x,u.y); this.ufo = null; this.ufoT = R(15,24) },
        upUfo(dt){ if (this.boss) return; if (!this.ufo){ this.ufoT -= dt; if (this.ufoT <= 0 && this.al.length > 3){ const d = h.rnd()<.5?1:-1; this.ufo = {x:-d*(this.W/2+30),y:34,d,t:0,n:0} } return }
          const u = this.ufo; u.t += dt; u.x += u.d*78*dt; u.y = 32+Math.sin(u.t*3)*4; if ((u.n -= dt) <= 0){ u.n = .22; h.tone({f:Math.floor(u.t/.22)%2?620:500,d:.12,w:'sine',v:.05}) } if (Math.abs(u.x) > this.W/2+36){ this.ufo = null; this.ufoT = R(12,20) } },
        /* Marcha */
        gap(){ const n = this.al.filter(a => a.st!=='free').length/this.N; return Math.max(.085,lerp(.1,.62,n)/this.slow) },
        march(){ const e = ease.out(clamp(this.sk,0,1)); return [lerp(this.pox,this.ox,e), lerp(this.poy,this.oy,e)] },
        formation(dt){
          this.sk += dt/Math.min(.16,this.gap()); this.stT -= dt; const fm = this.al.filter(a => a.st!=='free'); if (!fm.length) return;
          if (this.stT <= 0){ this.stT = this.gap(); this.pox = this.ox; this.poy = this.oy; this.sk = 0; this.sN++; const F = this.F-18; let lo = 1e9, hi = -1e9; for (const a of fm){ lo = Math.min(lo,a.hx); hi = Math.max(hi,a.hx) }
            if (this.dir > 0 ? hi+this.ox+9 > F : lo+this.ox-9 < -F){ this.dir *= -1; this.oy += 12*Math.max(1,(this.F/190)*.95) } else this.ox += 9*this.dir;
            for (const a of fm) if (a.st==='form') a.hop = 1; h.tone({f:[82.4,73.4,65.4,61.7][this.sN%4],to:[60,54,50,46][this.sN%4],d:.13,w:'triangle',v:.34}); h.noise({f:180,d:.05,v:.12,type:'lowpass'}) }
          // disparos
          this.fireT -= dt; if (this.fireT <= 0){ this.fireT = R(.7,1.5)/(1+Math.min(2.2,this.level*.1)); const cols = {}; for (const a of fm) if (a.st==='form' && a.k!=='n' && (!cols[a.q] || cols[a.q].hy < a.hy)) cols[a.q] = a; const o = Object.values(cols); if (o.length){ const near = o.filter(a => Math.abs(a.x-this.x) < 70); const a = near.length && h.rnd() < .4 ? h.pick(near) : h.pick(o); if (!a.ch) a.ch = .42 } }
          this.diveT -= dt; if (this.diveT <= 0){ this.diveT = R(3,5.4)/(1+Math.min(.8,this.level*.05)); const d = fm.filter(a => a.k==='d' && a.st==='form'); if (d.length && fm.filter(a => a.st==='dive').length < 1+Math.floor(this.level/6)){ const a = h.pick(d); a.st = 'warn'; a.w = .55; h.tone({f:500,to:900,d:.4,w:'sawtooth',v:.05,lp:1800}) } }
          this.snipeT -= dt; if (this.snipeT <= 0){ this.snipeT = R(2.8,4.6)/(1+Math.min(.6,this.level*.03)); const s = fm.filter(a => a.k==='n' && a.st==='form' && !a.aim); if (s.length){ const a = h.pick(s); a.aim = 1.1; h.tone({f:1400,d:.05,w:'square',v:.05}); h.tone({f:1400,d:.05,w:'square',v:.05,at:.15}) } }
        },
        diveAt(a,u){ const [mx,my] = this.boss?[0,0]:this.march(), H = [mx+a.hx,my+a.hy], b = (p,q,r,s,t) => { const m = 1-t; return m*m*m*p+3*m*m*t*q+3*m*t*t*r+t*t*t*s };
          if (u < 1) return [b(a.x0,a.x0+a.s*95,a.tx-a.s*130,a.tx,u), b(a.y0,a.y0-55,418,430,u)]; const v = u-1; return [b(a.tx,a.tx+a.s*120,H[0]+a.s*90,H[0],v), b(430,436,H[1]+40,H[1],v)] },
        aliens(dt){
          const [mx,my] = this.boss?[0,0]:this.march(), F = this.F;
          for (const a of this.al){
            a.bt -= dt; if (a.bt < 0){ a.bt = R(1.6,5.5); a.blink = .14 } a.blink = Math.max(0,a.blink-dt); a.sq = Math.max(0,a.sq-dt*5); a.hop = Math.max(0,a.hop-dt*6); a.lx = lerp(a.lx,clamp((this.x-a.x)/120,-1,1),dt*4);
            const X = mx+a.hx, Y = my+a.hy;
            if (a.st==='in'){ a.d -= dt; if (a.d < 0){ const k = clamp(-a.d/.7,0,1), e = ease.back(k); a.x = X+(1-ease.out(k))*(a.hx>0?1:-1)*60; a.y = lerp(-60,Y,e); if (k>=1){ a.st = 'form'; a.sq = .8 } } }
            else if (a.st==='form'){ a.x = X; a.y = Y }
            else if (a.st==='warn'){ a.x = X+Math.sin(this.t*70)*1.6; a.y = Y-ease.out(1-a.w/.55)*6; if ((a.w -= dt) <= 0){ a.st = 'dive'; a.u = 0; a.x0 = X; a.y0 = Y-6; a.s = X > this.x ? 1 : -1; if (Math.abs(X) > F-60) a.s = -Math.sign(X); a.tx = clamp(this.x,-F+30,F-30); a.shot = 0; h.tone({f:1100,to:260,d:.8,w:'triangle',v:.12}) } }
            else if (a.st==='dive'){ a.u += dt/(a.u<1?1.55:1.25)*Math.min(1.35,.92+this.level*.02); if (a.u >= 2){ a.st = 'form'; a.sq = .7 } else { [a.x,a.y] = this.diveAt(a,a.u); a.x = clamp(a.x,-F+8,F-8); if (!a.shot && a.u > .45 && this.level > 3){ a.shot = 1; this.bomb(a.x,a.y+10,0,190,'a') } } }
            else if (a.st==='free'){ a.vy += (62-a.vy)*Math.min(1,dt*2.4); a.vx += clamp(this.x-a.x,-60,60)*dt*.7; a.x += (a.vx+Math.sin(this.t*4+a.ph)*30)*dt; a.y += a.vy*dt; if (Math.abs(a.x) > F-8){ a.x = clamp(a.x,-F+8,F-8); a.vx *= -1 } if (a.y > GY-8){ a.dead = 1; fx.burst(a.x,a.y,{n:10,colors:[T.m.col,'#fff3d6'],speed:120,shape:'dot'}); h.sfx('pop',{pitch:.7}) } }
            if (a.ch > 0){ a.ch -= dt; if (a.ch <= 0){ a.ch = 0; a.sq = .7; if (a.st==='form') this.bomb(a.x,a.y+14,0,(a.k==='b'?128:150)+Math.min(130,this.level*8),a.k==='b'?'b':a.k==='s'?'s':'a') } }
            if (a.aim > 0){ if (a.aim > .3){ a.ax = this.x } a.aim -= dt; if (a.aim <= 0){ a.aim = 0; if (a.st==='form'){ const dx = a.ax-a.x, dy = SY-a.y, d = Math.hypot(dx,dy); this.bombs.push({x:a.x,y:a.y,vx:dx/d*480,vy:dy/d*480,k:'n',t:0,r:4}); h.sfx('laser',{pitch:.8}); a.sq = 1 } } }
            // contacto con casas, nave y suelo
            if (!a.dead && a.st!=='in' && a.st!=='dive' && a.y > 356) for (const o of [-8,8]) this.hitHouse(a.x+o,a.y+8,1);
            if (!a.dead && this.inv <= 0 && Math.abs(a.x-this.x) < T[a.k].r+13 && Math.abs(a.y-SY) < T[a.k].r+9){ this.kill(a); this.hurt() }
            if (a.st==='form' && a.y > 422 && !this.over){ this.lose('Han llegado hasta la calle mayor.'); return }
          }
          this.al = this.al.filter(a => !a.dead);
        },
        bomb(x,y,vx,vy,k){ if (this.bombs.length > 40) return; this.bombs.push({x,y,vx,vy,k,t:0,x0:x,r:k==='s'?7:5}); h.tone({f:k==='s'?210:330,to:120,d:.14,w:'sine',v:.12}) },
        moveBombs(dt){
          for (const b of this.bombs){ b.t += dt; b.y += b.vy*dt; if (b.k==='b'){ b.x0 += b.vx*dt; b.x = b.x0+Math.sin(b.t*5)*15*Math.min(1,b.t*2) } else b.x += b.vx*dt;
            if (b.y > 368 && b.y < 426 && this.hitHouse(b.x,b.y+4,b.k==='s'?3:2)){ b.dead = 1; h.noise({f:420,d:.12,v:.22}); continue }
            if (Math.abs(b.x-this.x) < 16+b.r*.6 && b.y > SY-12-b.r*.5 && b.y < SY+14 && this.inv <= 0){ b.dead = 1; this.hurt(); continue }
            if (b.y > GY-3){ b.dead = 1; fx.burst(b.x,GY-3,{n:6,colors:['#d8ff6a','#7fb82e'],speed:90,shape:'dot',life:.35,angle:-Math.PI/2,spread:2}); this.puffs.push({x:b.x,y:GY-2,t:0,d:.3,s:6}) }
            if (Math.abs(b.x) > this.W/2+20) b.dead = 1 }
          // disparo contra bomba
          for (const s of this.shots) for (const b of this.bombs) if (!b.dead && !s.dead && b.k!=='n' && Math.abs(s.x-b.x) < b.r+3 && Math.abs(s.y-b.y) < 11){ b.dead = 1; s.dead = 1; this.land(s); this.score += 5; fx.burst(b.x,b.y,{n:8,colors:['#d8ff6a','#fff3d6'],speed:150,shape:'dot',life:.3}); h.sfx('tick',{pitch:1.5}) }
          this.bombs = this.bombs.filter(b => !b.dead); this.shots = this.shots.filter(s => !s.dead);
        },
        hitHouse(x,y,rad){
          for (let i=0;i<4;i++){ const o = this.hs[i], lx = x-(this.hx(i)-HW/2), ly = y-(GY-14-HH-8); if (lx < 0 || lx >= HW || ly < 0 || ly >= HH) continue;
            const q = Math.floor(lx/CS), r = Math.floor(ly/CS); if (!o.m[r*NC+q]) return false; let n = 0;
            for (let a=-2;a<3;a++) for (let b=-2;b<3;b++){ const R0 = r+a, Q = q+b; if (R0<0||R0>=NR||Q<0||Q>=NC||!o.m[R0*NC+Q]) continue; const d = Math.hypot(a,b); if (d < (rad===1?.5:rad===2?1.1:1.6) || (rad>1 && d < rad*.85 && h.rnd() < .3)){ o.m[R0*NC+Q] = 0; o.n--; n++ } }
            o.sh = 1; fx.burst(x,y,{n:4+n*2,colors:[HOUSE[o.k][0],HOUSE[o.k][1],'#6b4236'],speed:110,size:5,life:.5}); h.noise({f:700,to:300,d:.06,v:.12}); return true }
          return false;
        },
        hazards(dt){ // columnas peligrosas con aviso
          for (const z of this.haz){ z.t += dt; if (z.f) z.x = z.f.x; const on = z.t > z.tele && z.t < z.tele+z.dur;
            if (on){ if (!z.on){ z.on = 1; fx.shake(z.k==='beam'?4:7); h.sfx('explode',{pitch:z.k==='beam'?1.8:1.1}); if (z.k!=='beam') fx.burst(z.x,GY-4,{n:16,colors:['#d9935b','#94573f','#ffe08a'],speed:220,angle:-Math.PI/2,spread:2}) }
              if (Math.abs(this.x-z.x) < z.w/2+12 && this.inv <= 0) this.hurt(); z.c = (z.c||0)-dt; if (z.c <= 0){ z.c = .1; for (let q=-1;q<2;q++) this.hitHouse(z.x+q*z.w*.3,376+h.rnd()*44,2) } } }
          this.haz = this.haz.filter(z => z.t < z.tele+z.dur+.3);
        },
        upDrops(dt){
          for (const d of this.drops){ d.t += dt; if (d.y < GY-13){ d.y += 82*dt; d.x += Math.sin(d.t*2.6)*18*dt } else d.g += dt;
            if (Math.abs(d.x-this.x) < 30 && d.y > SY-26){ d.dead = 1; const P = POW[d.k]; if (d.k==='escudo') this.shield = true; else if (d.k==='vida') this.lives = Math.min(5,this.lives+1); else { this.pow[d.k] = P.t; if (d.k==='abanico') this.pow.doble = 0; if (d.k==='doble') this.pow.abanico = 0 }
              this.score += 25; this.sq = 1; h.sfx('power'); h.buzz(20); fx.ring(this.x,SY,{color:P.col,r:52,width:7}); fx.burst(this.x,SY-6,{n:14,colors:[P.col,'#fff3d6'],speed:200,shape:'star',size:6}); fx.text(this.x,SY-40,P.n,{size:15,color:'#fff3d6',stroke:INK}) }
            if (d.g > 4) d.dead = 1 }
          this.drops = this.drops.filter(d => !d.dead);
        },
        hurt(){
          if (this.inv > 0 || this.over) return;
          if (this.shield){ this.shield = false; this.inv = 1.2; h.sfx('metal',{pitch:.7}); fx.ring(this.x,SY,{color:'#d8ff9a',r:60,width:8}); fx.burst(this.x,SY,{n:18,colors:['#d8ff9a','#fff'],speed:240,shape:'dot'}); fx.shake(4); return }
          this.lives--; this.inv = 2.4; this.combo = 0; this.pow = {doble:0,abanico:0,rapido:0}; this.bombs = []; fx.stop(130); fx.shake(11); fx.flash('#ff8a5c',.35); h.buzz(120); h.sfx('explode'); this.puffs.push({x:this.x,y:SY,t:0,d:.5,s:30,big:1,col:'#ffb52e'});
          fx.burst(this.x,SY-4,{n:34,colors:['#e8483a','#ffb52e','#fff0d0','#1d2f30'],speed:320,size:8,life:.9}); if (this.lives <= 0) this.lose('La camioneta no da más de sí.');
        },
        lose(why){ if (this.over) return; this.over = 1; this.dead = this.lives <= 0; h.sfx('lose'); h.over({title:'Pueblo invadido', text:why, stats:[['Oleada',waveOf(this.level)[0]],['Precisión',this.acc()+' %'],['Mejor racha',this.best]]}) },
        acc(){ return this.fired ? Math.min(100,Math.round(this.hits/this.fired*100)) : 0 },
        finish(){
          const n = this.hs.reduce((s,q) => s+q.n,0)/this.hs.reduce((s,q) => s+q.n0,0), ac = this.acc(), bonus = Math.round((ac*3+n*200)*(1+this.level*.1)/10)*10; this.score += bonus; this.joy = .01;
          if (this.level===1) h.trophy('primera'); if (n >= .9) h.trophy('tejas'); this.over = 2;
          h.win({title:isBoss(this.level)?'¡Jefe derrotado!':'¡Oleada rechazada!', text:n>.9?'El pueblo ni se ha enterado.':n>.5?'Habrá que cambiar alguna teja.':'Los vecinos ya sacan los ladrillos.', stats:[['Precisión',ac+' %'],['Casas en pie',Math.round(n*100)+' %'],['Mejor racha',this.best],['Bonus','+'+bonus]]});
        },
        /* ---------- Jefes ---------- */
        hurtBoss(s){ const b = this.boss; b.hp--; b.hurt = .09; this.score += 10; this.combo++; this.comboT = 1.7; this.best = Math.max(this.best,this.combo); h.sfx('hit',{pitch:1.2+(1-b.hp/b.max)*.5}); fx.burst(s.x,s.y,{n:5,colors:['#fff3d6','#ffb52e'],speed:150,life:.3,shape:'dot'});
          const ph = b.hp <= b.max*.33 ? 2 : b.hp <= b.max*.66 ? 1 : 0;
          if (b.hp <= 0){ b.die = .01; b.atk = null; this.haz = []; this.bombs = []; for (const a of this.al) a.hp = 0, a.dead = 1; h.sfx('explode',{pitch:.7}); fx.stop(160); fx.flash('#fff3d6',.5) }
          else if (ph > b.ph){ b.ph = ph; b.gap = 1.2; b.atk = null; this.haz = []; b.open = 0; b.glow = 0; b.fly = 0; b.dy = 0; b.roar = 1; fx.stop(90); fx.shake(9); fx.ring(b.x,b.y,{color:'#fff3d6',r:130,width:10,life:.5}); fx.burst(b.x,b.y,{n:26,colors:[b.D.col,'#ffb52e','#fff3d6'],speed:280,size:9}); h.sfx('explode',{pitch:.9}); h.tone({f:160,to:60,d:.6,w:'sawtooth',v:.2,lp:700}); this.drop(b.x,b.y); if (b.k===2) this.orbs(b) } },
        orbs(b){ b.orb = Array.from({length:4+b.ph},() => ({hp:2,x:0,y:0})) },
        upBoss(dt){
          const b = this.boss, F = this.F; b.t += dt; b.hurt = Math.max(0,b.hurt-dt); b.roar = Math.max(0,(b.roar||0)-dt*1.4); b.blink -= dt; if (b.blink < -3) b.blink = .13; b.lx = lerp(b.lx,clamp((this.x-b.x)/110,-1,1),dt*4);
          if (b.die){ b.die += dt; b.x += Math.sin(b.t*60)*1.4; b.y += 14*dt; if ((b.n = (b.n||0)-dt) <= 0){ b.n = .13; const x = b.x+R(-50,50), y = b.y+R(-34,34); fx.burst(x,y,{n:12,colors:['#ffb52e','#ff6f59','#fff3d6',b.D.col],speed:230,size:8}); this.puffs.push({x,y,t:0,d:.4,s:R(12,24),big:1,col:'#ffb52e'}); h.sfx('explode',{pitch:1+h.rnd()*.6}); fx.shake(5) }
            if (b.die > 1.7){ const p = 500+this.level*100; this.score += p; fx.text(b.x,b.y,'+'+p,{size:26,color:'#ffe08a',stroke:INK,life:1.6}); fx.burst(b.x,b.y,{n:70,colors:[b.D.col,'#ffb52e','#ff6f59','#fff3d6','#7ed957'],speed:420,size:11,life:1.2}); fx.flash('#fff3d6',.6); fx.shake(14); h.sfx('explode',{pitch:.6}); h.sfx('clear'); if (this.lives < 5){ this.lives++; fx.text(this.x,SY-44,'+1 vida',{size:16,color:'#ff9dba',stroke:INK,life:1.4}) } if (b.k===0) h.trophy('nodriza'); if (b.k===2) h.trophy('leyenda'); this.boss = null; this.haz = [] } return }
          if (b.k===2 && !b.orb) this.orbs(b);
          const a = b.atk, still = a && (a.k==='beam'||a.k==='slam'||a.k==='charge'), sp = [.55,.72,.92][b.ph]; if (!still || (a.k==='beam' && b.ph>0 && a.t > 1)) b.bx += dt*sp*(still?.6:1);
          const hx = Math.sin(b.bx)*(F-b.D.r-6), hy = 118+Math.sin(b.t*1.7)*7; if (b.t < 1.6){ b.y = lerp(-90,118,ease.back(clamp(b.t/1.4,0,1))); b.x = 0 } else { b.x = lerp(b.x,a&&a.k==='charge'&&a.t<2.4?a.x:hx,Math.min(1,dt*5)); b.y = hy+(b.dy||0) }
          if (b.orb) b.orb.forEach((o,i) => { const q = b.t*1.5+i*TAU/b.orb.length; o.x = b.x+Math.cos(q)*76; o.y = b.y+Math.sin(q)*48 });
          if (this.inv <= 0 && Math.abs(b.x-this.x) < b.D.r && b.y+b.D.ry > SY-10) this.hurt();
          if (!a){ b.open = Math.max(0,b.open-dt*4); b.glow = 0; b.gap -= dt; if (b.gap <= 0 && b.t > 1.8){ const L = b.D.atk[b.ph], k = L[b.i++%L.length]; b.atk = {k,t:0,n:0,x:clamp(this.x,-F+60,F-60)} } return }
          a.t += dt; const v = 165+Math.min(90,this.level*6), end = (g0=1) => { b.atk = null; b.gap = [1.15,.85,.6][b.ph]*g0; b.open = 0; b.glow = 0; b.fly = 0; b.dy = 0 };
          if (a.k==='fan'){ b.open = clamp(a.t/.6,0,1); b.glow = a.t%.16<.08; const m = 1+(b.ph>0); if (a.t > .7+a.n*.45 && a.n < m){ const N = 5+b.ph, q0 = Math.atan2(this.x-b.x,SY-b.y); for (let i=0;i<N;i++){ const q = q0+(i-(N-1)/2)*.27+(a.n%2)*.13; this.bomb(b.x+Math.sin(q)*30,b.y+34,Math.sin(q)*v,Math.cos(q)*v,'a') } a.n++ } if (a.t > .7+m*.45+.2) end() }
          else if (a.k==='spiral'){ b.open = clamp(a.t/.6,0,1); const N = 16+b.ph*5; if (a.t > .7+a.n*.1 && a.n < N){ const q = Math.sin(a.n*.55)*1.05; this.bomb(b.x+Math.sin(q)*20,b.y+34,Math.sin(q)*v*.95,Math.cos(q)*v*.95,'a'); a.n++ } if (a.t > .9+N*.1) end() }
          else if (a.k==='mini'){ b.open = clamp(a.t/.5,0,1); if (a.t > .6+a.n*.28 && a.n < 2+b.ph){ this.al.push({k:'m',hp:1,x:b.x,y:b.y+30,vx:(a.n-1)*90,vy:-40,st:'free',ph:h.rnd()*9,bt:2,blink:0,ch:0,sq:1,hop:0,lx:0}); h.sfx('pop',{pitch:.8}); a.n++ } if (a.t > 1.7) end() }
          else if (a.k==='beam'){ b.glow = 1; if (!a.n){ a.n = 1; this.haz.push({k:'beam',x:b.x,f:b,w:46,t:0,tele:1.05,dur:b.ph>0?1.7:1.1}); h.tone({f:180,to:900,d:1,w:'sawtooth',v:.07,lp:1600}) } b.open = a.t > 1.05 ? 1 : 0; if (a.t > (b.ph>0?2.9:2.3)) end() }
          else if (a.k==='slam'){ if (!a.n){ a.n = 1; const xs = [clamp(this.x,-F+24,F-24)], N = 2+b.ph; let q = 0; while (xs.length < N && q++ < 40){ const x = R(-F+24,F-24); if (xs.every(p => Math.abs(p-x) > 82)) xs.push(x) } xs.forEach((x,i) => this.haz.push({k:'slam',x,w:34,t:-i*.14,tele:.95,dur:.34,b})); h.tone({f:240,to:480,d:.5,w:'square',v:.05,lp:1200}) } b.open = a.t > .8 ? 1 : 0; if (a.t > 1.9) end() }
          else if (a.k==='charge'){ if (!a.n){ a.n = 1; this.haz.push({k:'mark',x:a.x,w:84,t:0,tele:1.15,dur:.16}); h.tone({f:120,to:300,d:1,w:'sawtooth',v:.1,lp:900}) } b.fly = 1; const D = 268; b.dy = a.t < 1 ? -26*ease.out(clamp(a.t/.8,0,1)) : a.t < 1.16 ? lerp(-26,D,ease.in((a.t-1)/.16)) : a.t < 1.75 ? D : D*(1-ease.io(clamp((a.t-1.75)/.8,0,1))); b.open = a.t > 1 && a.t < 1.8 ? 1 : 0; if (a.t > 2.6) end(.8) }
        },
        after(dt){ this.t += dt; this.decor(dt); if (this.over===2){ this.joy += dt; if (h.rnd() < dt*7) fx.burst(R(-this.F,this.F),R(110,300),{n:20,colors:['#ffb52e','#7ed957','#ff6f59','#fff3d6','#7fd3f2'],speed:170,size:6,shape:'star',life:.9,gravity:160}) } else { this.laugh += dt; for (const a of this.al){ a.hop = Math.abs(Math.sin(this.laugh*8+a.ph)); a.blink = 0 } } for (const s of this.shots) s.y -= 560*dt; this.shots = this.shots.filter(s => s.y > -200) },

        /* ---------- Robot ---------- */
        bot(dt){
          this.bt -= dt; if (this.bt <= 0){ this.bt = .075; this.plan() }
          const d = this.bx-this.x, brake = this.vx*Math.abs(this.vx)/5200, e = d-brake; h.hold('left',e < -4); h.hold('right',e > 4);
        },
        plan(){
          const F = this.F-16, th = [];
          for (const b of this.bombs) if (b.vy > 0){ const t0 = (SY-14-b.y)/b.vy; if (t0 < 1.3) th.push({t0:t0-.03, t1:t0+30/b.vy, x:b.x+b.vx*Math.max(0,t0), r:19+b.r+(b.k==='b'?13:0)}) }
          for (const a of this.al){ if (a.st==='dive'){ for (let u=a.u;u<Math.min(1.35,a.u+.8);u+=.06){ const [x,y] = this.diveAt(a,u); if (y > SY-34) th.push({t0:(u-a.u)*1.5-.05,t1:(u-a.u)*1.5+.12,x,r:32}) } } else if (a.st==='free' && a.y > 300){ const t = (SY-20-a.y)/62; th.push({t0:t-.1,t1:t+.7,x:a.x+a.vx*Math.min(.5,Math.max(0,t)),r:30}) } if (a.aim > 0 && a.aim < .3) th.push({t0:a.aim,t1:a.aim+.95,x:a.ax,r:30}) }
          for (const z of this.haz) th.push({t0:z.tele-z.t-.12,t1:z.tele+z.dur-z.t+.05,x:z.x,r:z.w/2+26});
          // objetivo
          let aim = this.x, best = 1e9; const v = this.boss||!this.al.some(a => a.st!=='free') ? 0 : 9*this.dir/this.gap();
          if (this.boss && !this.boss.die){ const b = this.boss; aim = clamp(b.x,-F,F); best = 0 }
          for (const a of this.al){ if (a.st==='in' && this.t < .8) continue; const tt = Math.max(0,(SY-26-a.y)/560), x = a.x+(a.st==='form'?v*tt:a.st==='free'?a.vx*tt:0); if (Math.abs(x) > F+10 || (a.st==='dive')) continue; const q = Math.abs(x-this.x)+(a===this.tg?-30:0)-(a.y-60)*.16-(a.k==='n'?26:a.k==='d'?18:0)-(a.st==='free'&&a.y>200?60:0)+(this.under(x)?46:0); if (q < best){ best = q; aim = x; this.tg = a } }
          if (this.ufo && Math.abs(this.ufo.x) < F && !this.boss){ const x = this.ufo.x+this.ufo.d*78*.72; if (Math.abs(x-this.x) < 90 && Math.abs(x) < F) aim = x }
          const dr = this.drops.find(d => d.y > 210); if (dr) aim = clamp(dr.x,-F,F);
          this.aimX = aim; let bc = 1e9, bx = this.x;
          for (let X=-F;X<=F+.1;X+=F/14){ for (const c of [X]) { let q = Math.abs(c-aim)*.7+(this.under(c)&&!dr?22:0)+Math.abs(c-this.bx)*.05; for (const z of th){ const m = 262*Math.max(0,z.t0), p = this.x+clamp(c-this.x,-m,m), m1 = 262*Math.max(0,z.t1), p1 = this.x+clamp(c-this.x,-m1,m1), lo = Math.min(p,p1), hi = Math.max(p,p1); if (z.t1 < 0) continue; const d = z.x < lo ? lo-z.x : z.x > hi ? z.x-hi : 0; if (d < z.r) q += 900/(Math.max(0,z.t0)+.35); else if (d < z.r+12) q += 26 } if (q < bc){ bc = q; bx = c } } }
          if (Math.abs(bx-aim) < F/13){ let ok = true; for (const z of th) if (Math.abs(aim-z.x) < z.r+4) ok = false; if (ok) bx = aim }
          this.bx = bx; const near = this.boss ? Math.abs(this.x-this.boss.x) < this.boss.D.r+10 : this.al.some(a => { const tt = (SY-26-a.y)/560; return Math.abs(a.x+(a.st==='form'?v*tt:0)-this.x) < 20 }) || (this.ufo && Math.abs(this.ufo.x+this.ufo.d*56-this.x) < 30);
          h.hold('action', near && (!this.under(this.x) || this.under(this.x)===2));
        },
        under(x){ for (let i=0;i<4;i++){ const lx = x-this.hx(i)+HW/2; if (lx < -2 || lx > HW+2) continue; const q = clamp(Math.floor(lx/CS),0,NC-1); for (let r=0;r<NR;r++) if (this.hs[i].m[r*NC+q]) return 1 } return 0 },

        /* ---------- Dibujo ---------- */
        draw(c){
          const W = this.W, H = this.H, act = Math.floor((this.level-1)/5), t = this.t; fx.cam.x = -W/2; fx.cam.y = 520-H;
          sprite(c,`inv-bg-${W}-${H}-${act%3}`,W,H,q => paintBG(q,W,H,act)); c.save(); c.translate(W/2,H-520);
          this.scenery(c,t,W); this.houses(c);
          for (const z of this.haz) this.drawHaz(c,z);
          for (const d of this.drops) this.drawDrop(c,d);
          // sombras de los que bajan
          for (const a of this.al) if (a.st==='dive'||a.st==='free') el(c,a.x,GY-3,lerp(4,15,clamp(a.y/430,0,1)),3,'rgba(60,28,20,.35)');
          if (this.ufo){ c.save(); c.translate(this.ufo.x,this.ufo.y); c.rotate(Math.sin(this.ufo.t*3)*.08); ufo(c,this.ufo.t); c.restore() }
          for (const a of this.al) if (a.st!=='dive') this.drawAlien(c,a);
          if (this.boss){ const b = this.boss; c.save(); c.translate(b.x,b.y); const j = b.hurt > 0 ? .04 : 0, ro = Math.sin((b.roar||0)*30)*(b.roar||0)*.06; c.rotate(Math.sin(b.t*1.3)*.03+ro); c.scale(1+j,1-j); if (b.k===2 && b.orb) for (const o of b.orb) if (o.hp > 0){ blob(c,o.x-b.x,o.y-b.y,9.5,11,o.hp>1?'#ffc93f':'#e88a3c') } drawBoss(c,b); if (b.hurt > 0){ c.globalAlpha = .4; if (b.k===0) el(c,-1,1,68,19,'#fff'); else if (b.k===1) el(c,-1,-14,28,34,'#fff'); else el(c,-1,-6,48,34,'#fff') } c.restore() }
          this.drawShip(c,t); for (const a of this.al) if (a.st==='dive') this.drawAlien(c,a);
          for (const s of this.shots){ c.save(); c.translate(s.x,s.y); c.rotate((s.vx||0)/560); box(c,-3.6,-9,7.2,19,3.6,'#e8772e'); box(c,-2.6,-8.4,5.2,14,2.6,'#ffd24d'); box(c,-1.5,-7.6,3,8,1.5,'#fffbe6'); c.restore() }
          for (const b of this.bombs) this.drawBomb(c,b);
          for (const p of this.puffs){ const k = p.t/p.d; c.globalAlpha = 1-k; if (p.big){ const q = p.s*ease.out(Math.min(1,k*1.6)); for (let i=0;i<5;i++) dot(c,p.x+Math.cos(i*1.257+.4)*q*.75,p.y+Math.sin(i*1.257+.4)*q*.75,q*.55*(1-k*.6),i%2?'#fff3d6':p.col); dot(c,p.x,p.y,q*.7*(1-k),'#fff') } else dot(c,p.x,p.y-k*9,p.s*(1+k*1.4),'#e2b083') } c.globalAlpha = 1;
          c.restore();
        },
        scenery(c,t,W){
          // aspas, humo, parpadeo de estrellas, coche de rodar
          c.save(); c.translate(-212,360); dot(c,0,0,3,'#2f3a38'); c.rotate(t*.9); for (let i=0;i<8;i++){ c.rotate(TAU/8); poly(c,[[1,-2],[14,-4],[14,2],[1,1]],i%2?'#c9b896':'#8f8468') } c.restore();
          for (let i=0;i<3;i++){ const k = (t*.16+i/3)%1; c.globalAlpha = (1-k)*.35; dot(c,77+Math.sin(k*5+i)*4+k*16,384-k*44,3+k*8,'#fff0d0') } c.globalAlpha = 1;
          for (let i=0;i<8;i++){ const a = .5+.5*Math.sin(t*1.6+i*2.3), x = ((i*.618+.07)%1-.5)*W, y = 18+(i*.387%1)*170; c.globalAlpha = a*.8; poly(c,[[x,y-3.4],[x+.9,y-.9],[x+3.4,y],[x+.9,y+.9],[x,y+3.4],[x-.9,y+.9],[x-3.4,y],[x-.9,y-.9]],'#fff3d6') } c.globalAlpha = 1;
          const x = ((t*22)%(W+240))-W/2-60, b = Math.abs(Math.sin(t*3.2))*9; c.save(); c.translate(x,GY+2-b); c.rotate(t*2.4); c.globalAlpha = .8; c.strokeStyle = '#5a3a2a'; c.lineWidth = 1.6; for (let i=0;i<4;i++){ c.beginPath(); c.ellipse(0,0,9,3.6+i,i*.8,0,TAU); c.stroke() } c.restore();
        },
        houses(c){
          const y = GY-14-HH-8;
          for (let i=0;i<4;i++){ const o = this.hs[i], x = this.hx(i)-HW/2+Math.sin(o.sh*30)*o.sh*1.6; if (!o.n) { el(c,x+HW/2,y+HH-1,26,4,'#5e3227'); continue } c.save(); c.translate(x,y); el(c,HW/2,HH,34,4.4,'rgba(60,28,20,.4)');
            const joy = this.joy ? Math.abs(Math.sin(this.joy*7+i))*4 : 0; if (joy){ c.translate(0,-joy) }
            if (o.n < o.n0){ c.save(); c.beginPath(); for (let r=0;r<NR;r++) for (let q=0;q<NC;q++) if (o.m[r*NC+q]){ const e = q===0?-3:0, f = q===NC-1?3:0, a = vx(r,q), b = vx(r,q+1), d = vx(r+1,q+1), g0 = vx(r+1,q); c.moveTo(a[0]+e,a[1]-(r?0:3)); c.lineTo(b[0]+f,b[1]-(r?0:3)); c.lineTo(d[0]+f,d[1]+(r===NR-1?2:0)); c.lineTo(g0[0]+e,g0[1]+(r===NR-1?2:0)); c.closePath() } c.clip() }
            sprite(c,'inv-house-'+o.k,HW+4,HH+4,q => { q.translate(2,2); paintHouse(q,o.k) },-2,-2);
            if (o.n < o.n0){ c.restore(); c.beginPath(); for (let r=0;r<NR;r++) for (let q=0;q<NC;q++) if (o.m[r*NC+q]){ const D = (a,b) => a>=0&&a<NR&&b>=0&&b<NC&&solid(a,b)&&!o.m[a*NC+b], s = (A,B) => { c.moveTo(A[0],A[1]); c.lineTo(B[0],B[1]) }; if (D(r-1,q)) s(vx(r,q),vx(r,q+1)); if (D(r+1,q)) s(vx(r+1,q),vx(r+1,q+1)); if (D(r,q-1)) s(vx(r,q),vx(r+1,q)); if (D(r,q+1)) s(vx(r,q+1),vx(r+1,q+1)) } c.save(); c.strokeStyle = '#4a2a22'; c.lineWidth = 3; c.lineCap = 'round'; c.clip(HPATH()); c.stroke(); c.restore() }
            c.restore() }
        },
        drawAlien(c,a){
          if (a.st==='in' && a.d > 0) return; const t = this.t+a.ph, hop = Math.sin(a.hop*Math.PI)*4, s = a.sq*.22, w = Math.sin(t*2.6)*.03; c.save(); c.translate(a.x,a.y-hop);
          if (a.st==='dive'){ const [x,y] = this.diveAt(a,Math.min(1.99,a.u+.03)), q = Math.atan2(y-a.y,x-a.x)-Math.PI/2; c.rotate(clamp(Math.atan2(Math.sin(q),Math.cos(q)),-1.1,1.1)*(a.u<1?1:.25)) } else c.rotate(w*2+(a.hop?.06*(this.sN%2?1:-1)*a.hop:0));
          const ch = a.ch > 0 ? 1-a.ch/.42 : 0; c.scale(1+s+ch*.1-hop*.012+w,1-s-ch*.08+hop*.018-w);
          DRAW[a.k](c,{t, foot:this.sN&1, blink:a.blink > 0 ? 1 : 0, blink2:a.blink > .07 ? 1 : 0, lx:a.lx, ly:.6, open:ch, happy:this.laugh > 0, hp:a.hp, aim:a.aim, dive:a.st==='dive', shake:a.st==='warn'}); c.restore();
          if (a.st==='warn') text(c,'!',a.x+15,a.y-17,{size:15,color:'#ffe08a',stroke:INK});
          if (a.aim > 0){ const k = a.aim > .3, tx = a.ax===undefined?this.x:a.ax; c.save(); c.globalAlpha = k ? .55 : 1; c.setLineDash(k?[5,7]:[]); c.lineDashOffset = -this.t*40; c.strokeStyle = '#ff4a35'; c.lineWidth = k?1.8:3; c.beginPath(); c.moveTo(a.x,a.y); c.lineTo(tx,SY-4); c.stroke(); c.setLineDash([]); const r = 13+Math.max(0,a.aim-.3)*16; c.lineWidth = 2.6; c.beginPath(); c.arc(tx,SY-2,r,0,TAU); c.stroke(); c.restore() }
        },
        drawBomb(c,b){
          c.save(); c.translate(b.x,b.y); if (b.k==='n'){ c.rotate(Math.atan2(b.vy,b.vx)); box(c,-14,-3.4,22,6.8,3.4,'#8c1f1a'); box(c,-12,-2.2,19,4.4,2.2,'#ff4a35'); box(c,-2,-1.2,8,2.4,1.2,'#ffe3cf'); c.restore(); return }
          const r = b.r+1, q = Math.sin(b.t*14)*.1; c.rotate(-Math.atan2(b.vx,b.vy)); c.scale(1+q,1-q); const drop = (s,f) => { c.beginPath(); c.moveTo(0,-r*2.3*s); c.quadraticCurveTo(r*1.05*s,-r*.5*s,r*s,r*.25*s); c.arc(0,r*.25*s,r*s,0,Math.PI); c.quadraticCurveTo(-r*1.05*s,-r*.5*s,0,-r*2.3*s); c.fillStyle = f; c.fill() };
          drop(1.32,'#1d4a35'); drop(1,b.k==='b'?'#ffe45c':b.k==='s'?'#a6e84a':'#d8ff6a'); dot(c,-r*.32,0,r*.3,'#fff'); c.restore();
        },
        drawDrop(c,d){
          const P = POW[d.k], land = d.g > 0, k = Math.min(1,d.t*4); if (d.g > 2.8 && Math.floor(d.t*8)%2) return; c.save(); c.translate(d.x,d.y); if (!land) c.rotate(Math.sin(d.t*2.6)*.14); else el(c,0,12,14,3,'rgba(60,28,20,.4)'); c.scale(k,k);
          if (!land){ line(c,1.4,'#a8703f',-9,-9,-14,-25); line(c,1.4,'#a8703f',9,-9,14,-25); c.beginPath(); c.arc(0,-25,16,Math.PI,0); for (let i=0;i<4;i++) c.quadraticCurveTo(16-i*8-4,-29,16-(i+1)*8,-25); c.fillStyle = '#e3b77c'; c.fill(); c.beginPath(); c.moveTo(-8,-25); c.quadraticCurveTo(-8,-38,0,-41); c.quadraticCurveTo(8,-38,8,-25); c.quadraticCurveTo(4,-29,0,-25); c.quadraticCurveTo(-4,-29,-8,-25); c.fillStyle = P.col; c.fill() }
          box(c,-12,-11,24,24,5,darken(P.col,.38)); box(c,-12,-12,24,22,5,P.col); box(c,-10,-10.6,20,3,1.5,lighten(P.col,.45)); c.translate(0,.4); powIcon(c,d.k); c.restore();
        },
        drawHaz(c,z){
          const on = z.t > z.tele, k = clamp(z.t/z.tele,0,1), w = z.w; if (z.t < 0) return;
          if (!on){ c.globalAlpha = .3+.14*Math.sin(z.t*22); c.fillStyle = '#ff4a35'; c.fillRect(z.x-w/2,z.k==='beam'?146:0,w,GY-(z.k==='beam'?146:0)); c.globalAlpha = 1; c.save(); c.setLineDash([7,6]); c.lineDashOffset = -z.t*50; line(c,2,'#ffe08a',z.x-w/2,z.k==='beam'?146:0,z.x-w/2,GY-4); line(c,2,'#ffe08a',z.x+w/2,z.k==='beam'?146:0,z.x+w/2,GY-4); c.restore(); el(c,z.x,GY-3,w*.62*k,6*k,'#ff4a35'); el(c,z.x,GY-3,w*.4*k,3.6*k,'#ffe08a'); return }
          const q = clamp((z.t-z.tele)/z.dur,0,1.3), out = z.t > z.tele+z.dur ? 1-(z.t-z.tele-z.dur)/.3 : 1;
          if (z.k==='beam'){ const ww = w*Math.min(1,q*8)*Math.max(0,out)*(1+Math.sin(z.t*50)*.05); poly(c,[[z.x-ww*.42,140],[z.x+ww*.42,140],[z.x+ww*.62,GY],[z.x-ww*.62,GY]],'rgba(255,184,74,.75)'); poly(c,[[z.x-ww*.28,140],[z.x+ww*.28,140],[z.x+ww*.42,GY],[z.x-ww*.42,GY]],'#ffe08a'); poly(c,[[z.x-ww*.13,140],[z.x+ww*.13,140],[z.x+ww*.2,GY],[z.x-ww*.2,GY]],'#fffbe6'); el(c,z.x,GY-1,ww*.95,7*out,'#ffe08a'); el(c,z.x,GY-1,ww*.6,4*out,'#fffbe6') }
          else if (z.k==='slam'){ const y = lerp(-60,GY-6,ease.out(clamp(q*5,0,1)))-(1-out)*520, col = '#ff7d5c', s = z.x > (z.b?z.b.x:0) ? 1 : -1; line(c,34,dk(col,.3),z.x,-90,z.x+s*16,y*.45,z.x,y-14); line(c,27,col,z.x-3,-90,z.x+s*16-3,y*.45,z.x-3,y-15); for (let i=1;i<7;i++){ const u = i/7.5, yy = lerp(-90,y-14,u); dot(c,z.x+s*32*u*(1-u)+6,yy,4.6,'#ffd9b8'); dot(c,z.x+s*32*u*(1-u)+6,yy,2.2,dk(col,.2)) } }
        },
        drawShip(c,t){
          if (this.dead){ el(c,this.x,GY-3,27,4.4,'rgba(60,28,20,.42)'); c.save(); c.translate(this.x,SY+2); c.rotate(.2); truck(c,{kick:0,sq:.7,vx:0,blinkS:1,pow:{}}); c.restore(); for (let i=0;i<4;i++){ const k = (t*.5+i/4)%1; c.globalAlpha = (1-k)*.7; dot(c,this.x+6+Math.sin(k*6+i)*5,SY-12-k*46,4+k*9,i%2?'#4a4442':'#7a6d66') } c.globalAlpha = 1; return }
          el(c,this.x,GY-2,25,4.4,'rgba(60,28,20,.42)'); if (this.inv > 0 && this.inv < 2.3 && this.t > 1.1 && !this.over && Math.floor(this.inv*11)%2) return;
          const j = this.joy ? Math.abs(Math.sin(this.joy*8))*12 : Math.abs(Math.sin(this.x*.09))*Math.min(1.4,Math.abs(this.vx)/150); c.save(); c.translate(this.x,SY-j); truck(c,this);
          if (this.shield){ c.globalAlpha = .15+.05*Math.sin(t*5); dot(c,0,-3,30,'#d8ff9a'); c.globalAlpha = .9; c.beginPath(); c.arc(0,-3,30,0,TAU); c.strokeStyle = '#7ed957'; c.lineWidth = 3; c.stroke(); c.beginPath(); c.arc(0,-3,24.5,-2.7,-1.8); c.strokeStyle = '#f4ffe0'; c.lineWidth = 4; c.lineCap = 'round'; c.stroke() } c.restore();
        }
      };
      return g;
    }
  });
})();
