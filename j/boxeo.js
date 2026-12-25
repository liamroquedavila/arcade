(() => {
  const {clamp, lerp, ease, mix, lighten, darken, alpha, text, rr, box, dot, poly, vgrad, sprite, TAU} = Arcade;
  const ell = (c,x,y,rx,ry,f,rot=0) => { c.beginPath(); c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),rot,0,TAU); c.fillStyle = f; c.fill() };
  const line = (c,pts,w,col) => { c.beginPath(); pts.forEach((p,i) => i ? c.lineTo(p[0],p[1]) : c.moveTo(p[0],p[1])); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke() };
  const hash = n => { const s = Math.sin(n*131.7+17.9)*43758.5453; return s-Math.floor(s) };
  const INK = '#3a1626', ROUND = 90;
  /* Golpes: R recto (carril del centro) · I mazazo por la izquierda (izquierda y centro) · D por la derecha (derecha y centro) · B barrido (todo: hay que cubrirse).
     En minúscula, amago. Cada combinación termina con el rival descolocado: ese es el momento de pegar. */
  const RIV = [
    {n:'Tomás Tomate', k:'tomate', col:'#e8412f', glv:'#2f9e8f', hp:80, tell:1.05, next:.8, idle:1.2, open:1.9, cap:6, dmg:8, seq:['R','R','I','R','D'], say:'Solo tira rectos y mazazos muy lentos'},
    {n:'Don Ajo', k:'ajo', col:'#f3ead9', glv:'#8a4fae', hp:96, tell:.95, next:.75, idle:1.1, open:1.75, cap:6, dmg:9, seq:['I','D','I','D','ID'], say:'Siempre alterna: izquierda, derecha'},
    {n:'Berta Berenjena', k:'berenjena', col:'#6d3a8f', glv:'#ffb52e', hp:112, tell:.86, next:.62, idle:1, open:1.6, cap:6, dmg:10, seq:['RR','I','RR','D'], say:'Sus rectos vienen de dos en dos'},
    {n:'Calabazón', k:'calabaza', col:'#f28a1e', glv:'#3f7f4a', hp:130, tell:.95, next:.72, idle:1, open:1.7, cap:7, dmg:14, seq:['B','R','B','ID'], say:'Cuando abre los brazos, cúbrete'},
    {n:'Guindi', k:'guindilla', col:'#d92b2b', glv:'#f4efe2', hp:128, tell:.56, next:.5, idle:.7, open:1.25, cap:5, dmg:9, seq:['I','RR','D','RI','RD'], say:'Muy rápida, pero pega flojo'},
    {n:'Brocolazo', k:'brocoli', col:'#4c9f45', glv:'#e8412f', hp:150, tell:.72, next:.56, idle:.9, open:1.4, cap:6, dmg:12, seq:['B','rI','ID','rD','BR'], say:'Amaga un recto y suelta el mazazo'},
    {n:'Lola Lágrimas', k:'cebolla', col:'#d99a4e', glv:'#4f8fd6', hp:160, tell:.66, next:.53, idle:.85, open:1.3, cap:6, dmg:12, seq:['rRI','B','dI','iD','RB'], say:'Finge que llora y ataca por el otro lado'},
    {n:'Max Mazorca', k:'maiz', col:'#ffc933', glv:'#5b3a8a', hp:172, tell:.6, next:.47, idle:.75, open:1.3, cap:6, dmg:11, seq:['RRR','IDI','B','DID','RRB'], say:'Todo lo hace de tres en tres'},
    {n:'Pimentón Bravo', k:'pimiento', col:'#2f8f4e', glv:'#ff8a2a', hp:188, tell:.54, next:.46, idle:.7, open:1.2, cap:6, dmg:14, seq:['DID','bR','RB','IRD','bbB'], say:'Abre los brazos para asustar'},
    {n:'Reina Alcachofa', k:'alcachofa', col:'#7fa352', glv:'#c2368a', hp:210, tell:.5, next:.44, idle:.6, open:1.15, cap:6, dmg:15, seq:['RID','bRB','dIR','IDB','rrD','RRIB'], say:'Mezcla todos los trucos de la huerta'}];
  const rivOf = L => RIV[(L-1)%10], HITS = {R:[0], I:[-1,0], D:[0,1], B:[-1,0,1]};

  /* ---------- Hortalizas: centro en 0,0; pies en y = 74 ---------- */
  const form = (c, tw, mw, bw, top, bot, f, dx=0) => { c.beginPath(); c.moveTo(dx,top); c.bezierCurveTo(dx+tw,top,mw,top*.45,mw,(top+bot)*.42); c.bezierCurveTo(mw,bot*.7,bw,bot,0,bot); c.bezierCurveTo(-bw,bot,-mw,bot*.7,-mw,(top+bot)*.42); c.bezierCurveTo(-mw,top*.45,dx-tw,top,dx,top); c.closePath(); if (f){ c.fillStyle = f; c.fill() } };
  const chile = (c, f) => { c.beginPath(); c.moveTo(0,-70); c.bezierCurveTo(36,-70,45,-42,41,-8); c.bezierCurveTo(37,28,30,48,52,64); c.bezierCurveTo(10,78,-34,44,-41,-8); c.bezierCurveTo(-45,-42,-36,-70,0,-70); c.closePath(); if (f){ c.fillStyle = f; c.fill() } };
  const SH = {tomate:[44,64,48,-52,56], ajo:[10,60,46,-66,56], berenjena:[24,54,54,-76,58], calabaza:[62,78,58,-50,56], guindilla:[34,42,16,-70,62], brocoli:[34,40,36,-40,58], cebolla:[16,63,40,-58,56], maiz:[24,44,40,-80,58], pimiento:[52,56,36,-58,56], alcachofa:[16,60,44,-66,56]};
  function cuerpo(c, r, T){
    const s = SH[r.k], F = r.col, D = darken(F,.2), Li = lighten(F,.22), k = r.k, sil = f => k==='guindilla' ? chile(c,f) : form(c,...s,f), G = '#4f9a3e', GD = '#37752f';
    if (k==='brocoli'){ for (const [x,y,q] of [[-38,-42,24],[38,-42,24],[-20,-66,26],[20,-66,26],[0,-78,24]]) dot(c,x,y,q,darken(F,.32)) } if (k==='maiz') for (const q of [-1,1]){ c.beginPath(); c.moveTo(q*14,58); c.bezierCurveTo(q*64,52,q*66,-10,q*50,-46); c.bezierCurveTo(q*44,-6,q*30,20,q*14,58); c.fillStyle = GD; c.fill() }
    if (k==='alcachofa'){ for (const q of [-1,1]) for (const [x,y,a] of [[52,-22,.7],[58,6,1]]) { c.save(); c.translate(q*x,y); c.rotate(q*a); poly(c,[[-13,14],[0,-24],[13,14]],darken(F,.3)); c.restore() } }
    if (k==='cebolla'||k==='ajo') for (const q of [-1,0,1]) line(c,[[q*3,-54],[q*5,-74],[q*(12+Math.sin(T*2)*2),-90]],6,k==='ajo' ? '#e0d2b4' : '#8fb85a');
    sil(D); c.save(); sil(); c.clip(); c.translate(-4,-5); sil(F); c.translate(4,5);
    if (k==='calabaza'){ for (const q of [-46,-24,24,46]){ c.beginPath(); c.ellipse(0,4,Math.abs(q),62,0,q<0 ? Math.PI/2 : -Math.PI/2,q<0 ? Math.PI*1.5 : Math.PI/2); c.lineWidth = 4; c.strokeStyle = alpha('#b85a10',.55); c.stroke() } } if (k==='ajo') for (const q of [-38,-20,20,38]){ c.beginPath(); c.moveTo(q*.1,-66); c.quadraticCurveTo(q*1.4,0,q*.7,58); c.lineWidth = 3; c.strokeStyle = alpha('#b48ac6',.6); c.stroke() }
    if (k==='cebolla') for (const q of [-44,-26,26,44]){ c.beginPath(); c.moveTo(q*.15,-60); c.quadraticCurveTo(q*1.35,0,q*.5,58); c.lineWidth = 3; c.strokeStyle = alpha('#a8682a',.6); c.stroke() } if (k==='maiz') for (let y=-78;y<60;y+=11) for (let x=-44;x<46;x+=11){ box(c,x+(((y+78)/11)%2)*2,y,9.4,9.4,4,(x*7+y*3)%5===0 ? '#ffe27a' : lighten(F,.12)) }
    if (k==='brocoli'){ c.fillStyle = '#b9d98a'; c.fillRect(-60,-14,120,90); c.fillStyle = '#9cc46c'; c.fillRect(24,-14,40,90) } if (k==='pimiento') for (const q of [-20,20]){ c.beginPath(); c.moveTo(q*.6,-60); c.quadraticCurveTo(q*1.5,0,q*.8,58); c.lineWidth = 4; c.strokeStyle = alpha('#1c6638',.6); c.stroke() }
    if (k==='alcachofa') for (let j=0;j<5;j++) for (let i=-3;i<4;i++){ const x = i*26+(j%2)*13, y = -44+j*24; c.beginPath(); c.moveTo(x-15,y+22); c.quadraticCurveTo(x-13,y-2,x,y-13); c.quadraticCurveTo(x+13,y-2,x+15,y+22); c.closePath(); c.fillStyle = (i+j)%2 ? Li : F; c.fill(); c.lineWidth = 2; c.strokeStyle = alpha('#4c6b34',.6); c.stroke(); dot(c,x,y-8,2.6,'#b05a94') }
    ell(c,-s[1]*.56,(s[3]+s[4])*.5-12,s[1]*.15,17,alpha('#ffffff',k==='ajo' ? .75 : .34),.25); c.restore();
    // remates
    if (k==='tomate'||k==='pimiento'||k==='berenjena'||k==='guindilla'){ const y = s[3]+4, w = k==='berenjena' ? 30 : k==='guindilla' ? 26 : 34; line(c,[[0,y],[4,y-18]],8,GD); for (let i=0;i<5;i++){ const a = -2+i; poly(c,[[a*5-6,y-4],[a*w*.52,y+13+(i%2)*7],[a*5+7,y-4]],i%2 ? G : GD) } ell(c,0,y-1,w*.6,7,G) } if (k==='calabaza'){ line(c,[[0,-48],[-3,-62],[8,-72]],11,GD); line(c,[[-2,-50],[-5,-62],[5,-71]],5,G) }
    if (k==='brocoli'){ for (const [x,y,q] of [[-42,-36,17],[42,-36,17],[-28,-56,20],[28,-56,20],[0,-64,23],[-13,-42,15],[13,-42,15]]){ dot(c,x,y,q,F); dot(c,x-3,y-4,q*.66,Li); for (let i=0;i<4;i++) dot(c,x+Math.cos(i*1.7)*q*.6,y+Math.sin(i*1.7)*q*.6,2.2,D) } } if (k==='maiz'){ for (let i=0;i<7;i++) line(c,[[-9+i*3,-76],[-20+i*6.4+Math.sin(T*2+i)*2,-96-(i%2)*5]],3,i%2 ? '#b0652a' : '#d98a3a'); for (const q of [-1,1]){ c.beginPath(); c.moveTo(q*4,60); c.bezierCurveTo(q*52,60,q*56,24,q*46,-4); c.bezierCurveTo(q*36,28,q*22,40,q*4,60); c.fillStyle = q<0 ? '#7cc054' : G; c.fill() } }
    if (k==='alcachofa'){ poly(c,[[-27,-52],[-31,-80],[-14,-66],[0,-88],[14,-66],[31,-80],[27,-52]],'#d99a1e'); poly(c,[[-27,-54],[-31,-80],[-14,-66],[0,-88],[3,-54]],'#ffcf3f'); for (const [x,y] of [[-31,-81],[0,-89],[31,-81]]) dot(c,x,y,4,'#ff6fae') }
  }
  function cara(c, r, m, T, lk){ // m: '', tell, hit, open, hurt, happy, ko
    const y = {brocoli:4,berenjena:-14,maiz:-22,guindilla:-24,alcachofa:-6}[r.k]||-8, dark = r.k==='berenjena', bl = T%3.2 < .12, br = dark ? '#d9b0ea' : darken(r.k==='ajo' ? '#a58a6a' : r.col,.5); c.save(); c.translate(0,y); c.scale(r.k==='guindilla' ? .84 : 1,r.k==='guindilla' ? .84 : 1); if (r.k==='alcachofa') ell(c,0,4,34,26,'#cfe0a0'); if (r.k==='maiz') ell(c,0,4,33,26,'#ffe487');
    for (const s of [-1,1]) ell(c,s*24,10,7,4.6,alpha('#ff5a5a',.35)); for (const s of [-1,1]){ const x = s*13;
      if (m==='ko'){ line(c,[[x-6,-6],[x+6,5]],3.4,dark ? '#fff' : INK); line(c,[[x+6,-6],[x-6,5]],3.4,dark ? '#fff' : INK) } else if (m==='happy'||m==='hurt'){ if (m==='hurt') line(c,[[x+s*6,-6],[x-s*5,0],[x+s*6,5]],3.4,dark ? '#fff' : INK); else { c.beginPath(); c.arc(x,3,7,Math.PI*1.1,Math.PI*1.9); c.lineWidth = 3.6; c.strokeStyle = dark ? '#fff' : INK; c.lineCap = 'round'; c.stroke() } }
      else { ell(c,x,0,9,bl && m!=='open' ? 1 : m==='tell' ? 7.4 : 10.4,'#fff'); if (m==='open'){ c.beginPath(); for (let i=0;i<22;i++){ const a = i*.55+T*7*s, q = i*.32; c.lineTo(x+Math.cos(a)*q,Math.sin(a)*q) } c.lineWidth = 2; c.strokeStyle = INK; c.stroke() } else if (!bl){ dot(c,x+lk*3,1.4,4.6,INK); dot(c,x+lk*3-1.6,-.6,1.6,'#fff') } }
      const a = m==='tell'||m==='hit' ? 5 : m==='open'||m==='hurt'||m==='ko' ? -4 : 1.6; line(c,[[x+s*9,-14-a],[x-s*7,-14+a*.8]],4.6,br) }
    if (m==='hit'||m==='tell'){ box(c,-12,15,24,10,4,INK); box(c,-10,16.6,20,6.6,2,'#fff'); for (const q of [-4,2]) c.fillStyle = INK, c.fillRect(q,16.6,1.6,6.6) } else if (m==='happy'){ c.beginPath(); c.arc(0,13,11,0,Math.PI); c.closePath(); c.fillStyle = '#7a1b30'; c.fill(); ell(c,0,20,5,3,'#ff7f8f') } else if (m==='open'||m==='hurt'||m==='ko') ell(c,0,20,m==='open' ? 6 : 8,m==='open' ? 5+Math.sin(T*5)*1.5 : 6,'#7a1b30'); else { c.beginPath(); c.arc(0,10,10,.35,Math.PI-.35); c.lineWidth = 3.4; c.strokeStyle = dark ? '#fff' : INK; c.lineCap = 'round'; c.stroke() }
    if (r.k==='cebolla' && m!=='happy') for (const s of [-1,1]){ const q = (T*.9+(s+1)*.25)%1; c.globalAlpha = 1-q; ell(c,s*19,8+q*20,3,4.4,'#8fdcf7'); c.globalAlpha = 1 } if (r.k==='ajo'){ for (const s of [-1,1]){ c.beginPath(); c.moveTo(0,11); c.quadraticCurveTo(s*12,6,s*20,14); c.quadraticCurveTo(s*10,17,0,14); c.fillStyle = '#8d6f9c'; c.fill() } } c.restore();
  }
  function guante(c, x, y, s, col, side, rot=0, glow=0){ c.save(); c.translate(x,y); if (glow){ dot(c,0,0,25*s,alpha('#ffe27a',.35*glow)); dot(c,0,0,21*s,alpha('#fff3b0',.5*glow)) } c.rotate(rot); c.scale(s*side,s); const D = darken(col,.24), L = lighten(col,.32); box(c,-10,10,20,13,4,'#fff3df'); box(c,-10,15,20,4,1,D); ell(c,0,0,18,17,D); ell(c,-1.4,-1.6,16,15,col); ell(c,-12,4,6.6,8.6,D,.3); ell(c,-12.4,3,5.2,7,mix(col,'#ffffff',.1),.3); ell(c,3,-8,7,4,L,.3); c.beginPath(); c.arc(2,2,11,.2,1.7); c.lineWidth = 1.8; c.strokeStyle = D; c.stroke(); c.restore() }

  Arcade.add({
    id:'boxeo', name:'Boxeo', w:560, h:400, color:'#ff4a2e', world:'#5b2436', cat:'deportes', levels:'libre', demoLevel:3,
    tagline:'Una zanahoria con guantes contra toda la huerta: mira, esquiva y responde.',
    how:[['← →','Esquivar'],['↓','Cubrirse'],['Espacio','Golpear'],['Dedo / ratón','Toca: golpe · desliza: esquiva · mantén: cubrirse']],
    levelNames:n => rivOf(n).n+(n > 10 ? ' '+['','II','III','IV','V'][Math.min(4,Math.floor((n-1)/10))] : ''),
    pad:[{a:'left',label:'◀',area:'l',name:'Esquivar a la izquierda'},{a:'right',label:'▶',area:'r',name:'Esquivar a la derecha'},{a:'down',label:'Cubrir',hold:true},{a:'action',label:'Golpe'}],
    trophies:[
      {id:'gancho',name:'Ganchazo',desc:'Conecta un gancho cargado con tres estrellas'},
      {id:'reflejos',name:'Pies de conejo',desc:'Esquiva 5 golpes en el último instante en un combate'},
      {id:'rapido',name:'Vuelta y vuelta',desc:'Gana un combate en menos de 40 segundos'},
      {id:'intacta',name:'Recién lavada',desc:'Gana un combate sin recibir ningún golpe'},
      {id:'reina',name:'Corona de la huerta',desc:'Vence a la Reina Alcachofa'}],
    song:{bpm:132, tracks:[
      {w:'sawtooth',v:.04,lp:2300,len:.6,seq:['D4 . . F4 . . A4 . G4 . F4 . D4 . . .','C4 . . E4 . . G4 . Bb4 . A4 . G4 . . .','D4 . . F4 . . A4 . D5 . C5 . A4 . . .','Bb4 . A4 . G4 . E4 . A4 - - . . . . .','F4 . . A4 . . C5 . D5 . C5 . A4 . . .','G4 . . Bb4 . . D5 . F5 . D5 . Bb4 . . .','A4 . A4 . C#5 . E5 . G5 . E5 . C#5 . A4 .','D5 - . A4 . . D4 . D5 . . . . . . .']},
      {w:'triangle',v:.23,len:.55,seq:['D2 . D2 . D3 . D2 . . D2 . . F2 . A2 .','C2 . C2 . C3 . C2 . . C2 . . E2 . G2 .','D2 . D2 . D3 . D2 . . D2 . . F2 . A2 .','G2 . G2 . G3 . G2 . A2 . A2 . A3 . A2 .','F2 . F2 . F3 . F2 . . F2 . . A2 . C3 .','G2 . G2 . G3 . G2 . . G2 . . Bb2 . D3 .','A2 . A2 . A3 . A2 . . A2 . . C#3 . E3 .','D2 . D2 . D3 . A2 . D2 . . . A2 . C3 .']},
      {w:'square',v:.024,len:.3,lp:1800,seq:['. . . . F4+A4 . . . . . . . F4+A4 . . .','. . . . E4+G4 . . . . . . . E4+Bb4 . . .']}],
      drums:{k:'x..x..x.x..x....',s:'....x.......x..x',h:'x.x.x.x.x.x.x.x.'}},
    view:a => a < .85 ? {w:360, h:Math.round(clamp(360/a,540,780))} : {w:Math.round(clamp(400*a,500,700)), h:400},
    create(h, A){
      const fx = h.fx;
      return {
        get por(){ return this.W < this.H }, get fy(){ return this.por ? Math.round(this.H*.56) : 268 }, get rs(){ return this.por ? 1.3 : 1 }, get ry(){ return this.fy-76*this.rs }, get by(){ return this.por ? Math.round(this.H*.865) : 418 },
        start(L){
          const b0 = rivOf(L), cy = Math.floor((L-1)/10), q = .94**cy, z = cy ? Math.min(.95,.6+cy*.1) : 0, top = RIV[9], b = {...b0}; for (const k of ['tell','next','idle','open','hp','dmg']) b[k] = lerp(b0[k],top[k],z); this.r = {...b, tell:Math.max(.42,b.tell*q), next:Math.max(.42,b.next*q), idle:b.idle*q, hp:Math.round(b.hp*1.45*(1+cy*.2)), dmg:b.dmg*(L > 3 ? 1.35 : 1.1)*(1+cy*.12)}; this.T = 0; this.ph = 'intro'; this.pt = 1.15; this.clock = ROUND; this.hp = 100; this.en = 100; this.tired = false; this.stars = 0; this.rh = this.r.hp; this.shp = 1; this.srh = 1; this.lost = 0; this.perf = 0; this.hits = 0; this.falls = 0; this.rises = 0; this.seqI = 0; this.crowd = 1; this.buf = null; this.ptr = null; this.mash = 0; this.who = 0; this.res = null; this.bt = {};
          this.pl = {st:'idle',t:0,dir:0,hand:1,x:0,cov:0,bad:0,g:[[-36,-74,1],[36,-74,1]],dx:0,sq:0}; this.rv = {st:'idle',t:.4,q:'',i:0,code:'',n:0,x:0,y:0,sq:0,hurt:0,dir:1,g:[[-56,14,1],[56,14,1]],rot:0,fall:0,alert:0};
        },
        lane(){ const p = this.pl; return p.st==='dodge' && p.t > .055 && p.t < p.end-.07 ? p.dir : 0 },
        get cover(){ return this.pl.st==='cover' && this.pl.t > .04 },
        want(){ const H = h.held; return H.has('down')||H.has('flag')||!!(this.ptr && this.ptr.cov) },

        /* ---------- Mandos ---------- */
        input(a){
          if (this.ph==='count' && this.who===0){ if (a==='action'||a==='left'||a==='right'||a==='up'||a==='rot') this.pump(); return } if (this.ph!=='fight') return;
          if (a==='left'||a==='right') this.act('dodge',a==='left' ? -1 : 1); else if (a==='action'||a==='up'||a==='rot') this.act('punch');
        },
        pointer(e){
          if (e.type==='down'){ if (this.ph==='count' && this.who===0){ this.pump(); return } if (!this.ptr) this.ptr = {id:e.id,x:e.x,y:e.y,t:0,use:0,cov:0} } const p = this.ptr; if (!p || e.id!==p.id) return;
          if (e.type==='move' && !p.use){ const dx = e.x-p.x, dy = e.y-p.y; if (Math.abs(dx) > 22 && Math.abs(dx) > Math.abs(dy)){ p.use = 1; p.cov = 0; this.act('dodge',dx<0 ? -1 : 1) } else if (dy > 26){ p.use = 1; p.cov = 1 } }
          else if (e.type==='up'){ if (!p.use && !p.cov) this.act('punch'); this.ptr = null }
        },
        act(k, dir){
          if (this.ph!=='fight') return; const p = this.pl; if (k==='punch' && this.tired){ h.sfx('error',{pitch:1.3}); p.bad = .3; return }
          if (p.st==='hurt' || p.st==='punch' && p.t < .19 || p.st==='dodge' && (k==='punch' ? p.t < p.end-.1 : p.t < .3)){ this.buf = {k,dir,t:.22}; return } this.buf = null;
          if (k==='dodge'){ p.st = 'dodge'; p.t = 0; p.end = .56; p.dir = dir; h.noise({f:700,to:1500,d:.12,v:.16}); h.sfx('move',{pitch:1.4}) } else { p.st = 'punch'; p.t = 0; p.hand = -p.hand; p.done = 0; p.big = this.stars >= 3 && this.rv.st==='open'; this.en -= 6; if (this.en <= 0){ this.en = 0; this.tired = true } h.noise({f:500,to:1200,d:.08,v:.14}) }
        },
        pump(){ this.mash++; h.sfx('jump',{pitch:.8+this.mash*.06}); h.buzz(8); fx.burst(this.W/2,this.by-50,{n:4,colors:['#ffe27a','#fff'],speed:120,size:5,shape:'star',life:.35}); if (this.mash >= 9 && this.pt > .2){ this.falls++; this.hp = 45; this.en = 100; this.tired = false; this.pl.st = 'idle'; this.resume(1); h.sfx('power') } },
        resume(t=.9){ this.ph = 'fight'; this.ptr = null; this.buf = null; const r = this.rv; r.st = 'idle'; r.t = t; r.q = ''; r.hurt = 0 },

        /* ---------- Golpes que van y vienen ---------- */
        land(){
          const p = this.pl, r = this.rv, X = this.W/2+p.hand*10, Y = this.ry-12; p.done = 1; if (r.st==='fall') return;
          if (r.st==='open' && r.n < this.r.cap){ const big = p.big, d = big ? 34 : 8; r.n++; this.rh -= d; this.hits++; r.hurt = big ? .5 : .2; r.dir = p.hand; this.score += big ? 50 : 10; h.sfx('hit',{pitch:big ? .8 : 1.1+r.n*.06}); h.sfx('drop',{pitch:big ? .8 : 1.4}); fx.burst(X,Y,{n:big ? 26 : 9,colors:[this.r.col,'#ffe27a','#fff'],speed:big ? 380 : 210,size:big ? 9 : 6,shape:'star',life:.5}); fx.ring(X,Y,{color:'#fff3b0',r:big ? 100 : 40,width:big ? 14 : 7}); fx.shake(big ? 13 : 4); fx.stop(big ? 130 : 34); h.buzz(big ? 45 : 12);
            if (big){ this.stars = 0; h.trophy('gancho'); h.sfx('explode'); fx.flash('#fff3b0',.45); if (this.rh > 0) fx.text(X,Y-50,'¡Gancho!',{color:'#ffe27a',size:28,stroke:INK,life:1.1}); r.t = Math.max(r.t,.6) } else fx.text(X+p.hand*34,Y-24,'+10',{color:'#fff',size:14,stroke:INK,life:.55});
            if (this.rh <= 0) return this.drop(1); if (r.n >= this.r.cap){ r.st = 'back'; r.t = .35 } }
          else { const soft = this.level < 3; r.guard = .28; if (r.st==='idle' && this.level > 3) r.t -= .3; this.rh = Math.max(1,this.rh-(soft ? 2 : .7)); this.en = Math.max(0,this.en-(soft ? 0 : 5)); if (this.en <= 0) this.tired = true; h.sfx('bounce',{pitch:.6}); h.noise({f:600,d:.05,v:.16}); fx.burst(X,Y+14,{n:4,colors:['#fff3df','#d9c2a8'],speed:110,size:4,shape:'dot',life:.3}) }
        },
        impact(code){
          const p = this.pl, r = this.r, ln = this.lane(), X = this.W/2+p.x, Y = this.by-96, hit = HITS[code].includes(ln); if (!hit){ const last = p.t < .24; h.noise({f:400,to:1600,d:.16,v:.24}); if (last){ this.perf++; this.stars = Math.min(3,this.stars+1); this.en = Math.min(100,this.en+16); this.score += 15; h.sfx('coin',{pitch:1+this.stars*.12}); fx.text(clamp(X,60,this.W-60),Y-26,'¡Justo!',{color:'#ffe27a',size:17,stroke:INK}); if (this.perf===5) h.trophy('reflejos') } else { this.score += 5; this.en = Math.min(100,this.en+8) } return }
          let d = r.dmg; if (this.cover){ d *= code==='B' ? .1 : code==='R' ? .18 : .4; this.en = Math.max(0,this.en-(code==='B' ? 10 : 14)); if (this.en <= 0) this.tired = true; h.sfx('drop'); h.sfx('bounce',{pitch:.7}); fx.shake(4); fx.burst(X,Y,{n:8,colors:['#fff','#ffd0a0'],speed:170,size:5,shape:'dot'}); this.pl.sq = .5 }
          else { p.st = 'hurt'; p.t = 0; p.dir = code==='I' ? 1 : code==='D' ? -1 : (h.rnd()<.5?-1:1); this.buf = null; this.stars = Math.max(0,this.stars-1); h.sfx('hit',{pitch:.6}); h.sfx('drop',{pitch:.7}); fx.shake(11); fx.flash('#ff6a4a',.3); fx.stop(70); h.buzz(50); fx.burst(X,Y,{n:14,colors:['#ff9a3a','#ffe27a','#fff'],speed:260,size:7,shape:'star'}); fx.ring(X,Y,{color:'#fff',r:60,width:9}) }
          this.hp -= d; this.lost += d; if (this.hp <= 0) this.drop(0);
        },
        drop(who){ // cae alguien: cuenta de diez
          this.who = who; this.ph = 'count'; this.pt = who ? 2.6 : 5; this.mash = 0; this.ptr = null; this.crowd = 1.6; if (who){ this.pl.st = 'idle'; this.rh = 0; this.rv.st = 'fall'; this.rv.up = this.level > 2 && !this.rises; if (!this.rv.up) this.pt = 2; fx.shake(14); h.sfx('explode',{pitch:.8}); h.sfx('clear') } else { this.rv.st = 'idle'; this.hp = 0; this.pl.st = 'fall'; this.pl.t = 0; if (this.falls){ this.pt = 1.8 } h.sfx('explode',{pitch:.6}) }
        },
        finish(w, how){
          if (this.ph==='end') return; this.ph = 'end'; this.res = w; const L = this.level, s = ROUND-this.clock, st = [['Tiempo',`${Math.round(s)} s`],['Golpes conectados',this.hits],['Esquivas justas',this.perf]];
          if (w){ this.score += 100*L+Math.round(this.hp)*2; if (!this.lost) h.trophy('intacta'); if (s < 40) h.trophy('rapido'); if (L >= 10) h.trophy('reina'); fx.burst(this.W/2,this.H*.3,{n:60,colors:['#ff4a2e','#ffe27a','#5fbf6a','#fff'],shape:'confetti',speed:390,size:9,life:1.7}); h.win({title:`Has ganado a ${this.r.n}`,text:how==='puntos' ? 'Victoria a los puntos: el jurado lo tiene claro.' : this.lost ? 'A la cesta. El siguiente ya se está calentando.' : 'Ni un rasguño. Impecable.',stats:st}) }
          else { h.sfx('lose'); h.over({title:`Gana ${this.r.n}`,text:`${this.r.say}.`,stats:st}) }
        },

        /* ---------- Rival ---------- */
        brain(dt){
          const r = this.rv, d = this.r; r.t -= dt; r.guard = Math.max(0,(r.guard||0)-dt); r.hurt = Math.max(0,r.hurt-dt); r.alert = Math.max(0,r.alert-dt*3);
          if (r.st==='idle'){ if (r.t <= 0){ r.q = d.seq[this.seqI++%d.seq.length]; r.i = 0; this.wind() } }
          else if (r.st==='tell'){ if (r.t <= 0){ const low = r.code!==r.raw; if (low){ r.i++; this.wind(); return } r.st = 'hit'; r.t = .34; r.done = 0; h.noise({f:300,to:900,d:.14,v:.2}) } }
          else if (r.st==='hit'){ if (!r.done && r.t < .23){ r.done = 1; this.impact(r.code); if (this.ph!=='fight') return } if (r.t <= 0){ r.i++; if (r.i < r.q.length) this.wind(); else { r.st = 'open'; r.t = d.open; r.n = 0; h.sfx('pop',{pitch:.7}) } } }
          else if (r.st==='open'){ if (r.t <= 0){ r.st = 'back'; r.t = .3 } } else if (r.st==='back' && r.t <= 0){ r.st = 'idle'; r.t = d.idle*(.75+h.rnd()*.5)*(this.rh < d.hp*.35 ? .7 : 1) }
        },
        wind(){ const r = this.rv, d = this.r; r.raw = r.q[r.i]; r.code = r.raw.toUpperCase(); r.st = 'tell'; r.len = r.raw!==r.code ? Math.max(.36,d.next*.8) : r.i ? d.next : d.tell; r.t = r.len; r.alert = 1; const p = {R:1,I:.8,D:1.2,B:.6}[r.code]; h.tone({f:330*p,to:520*p,d:.12,w:'triangle',v:.2}) },
        pose(dt){ // coloca guantes y cuerpos según el estado
          const r = this.rv, T = this.T, bob = Math.sin(T*4.4), k = r.st==='tell' ? clamp(1-r.t/r.len,0,1) : 0, q = Math.min(1,dt*(r.st==='hit' ? 34 : r.st==='tell' ? 11 : 13)), py = (this.by-104-this.ry)/this.rs; let L = [-54,16+bob*3,1], R = [54,16-bob*3,1], x = Math.sin(T*2.2)*9, y = bob*2.4, sq = bob*.02, rot = Math.sin(T*2.2)*.03;
          if (r.st==='tell'){ const sh = k > .72 ? Math.sin(T*70)*2 : 0; if (r.code==='R'){ L = [-32,-2,1]; R = [74+sh,4,.86]; rot = .12; y = 3 } if (r.code==='I'){ L = [-78+sh,-72,1.24]; R = [46,18,1]; rot = -.14; x = 8 } if (r.code==='D'){ R = [78+sh,-72,1.24]; L = [-46,18,1]; rot = .14; x = -8 } if (r.code==='B'){ L = [-104+sh,-2,1.16]; R = [104-sh,-2,1.16]; y = 5; sq = .06 } sq += k*.05 }
          if (r.st==='hit'){ const go = r.t > .13; if (r.code==='R'){ if (go) R = [4,py,2.1]; rot = -.08; y = 10 } if (r.code==='I'){ if (go) L = [-34,py+6,2.1]; rot = .16; x = 14 } if (r.code==='D'){ if (go) R = [34,py+6,2.1]; rot = -.16; x = -14 } if (r.code==='B'){ if (go){ L = [30,py,1.9]; R = [-30,py+8,1.9] } y = 10 } sq = -.05 }
          if (r.st==='open'){ L = [-60,50+Math.sin(T*3)*4,.95]; R = [60,50+Math.cos(T*3)*4,.95]; x = Math.sin(T*3.4)*7; rot = Math.sin(T*3.4)*.1; y = 5; sq = .03 } if (r.guard > 0 && (r.st==='idle'||r.st==='back')){ L = [-17,-10,1.1]; R = [17,-10,1.1] } if (r.hurt > 0){ x += r.dir*20; rot = r.dir*.2; sq = -.09 }
          if (this.ph==='end' && this.res===false || this.ph==='count' && !this.who){ L = [-58,-66-Math.abs(bob)*14,1]; R = [58,-66-Math.abs(bob)*14,1]; y = -Math.abs(bob)*10 } const f = r.st==='fall'; r.fall = clamp(r.fall+(f ? dt*2.6 : -dt*2.4),0,1); if (f){ L = [-76,34,.95]; R = [76,34,.95]; x = -r.dir*14 }
          const st = (a,b) => { for (let i=0;i<3;i++) a[i] = lerp(a[i],b[i],q) }; st(r.g[0],L); st(r.g[1],R); const m = Math.min(1,dt*15); r.x = lerp(r.x,x,m); r.y = lerp(r.y,y,m); r.sq = lerp(r.sq,sq,m); r.rot = lerp(r.rot,rot,m);
          const p = this.pl, w = this.por ? 82 : 92; let tx = 0, a = [-35,-72+bob*2,1], b = [35,-72-bob*2,1], u = Math.min(1,dt*20); if (p.st==='dodge') tx = p.t < p.end-.08 ? p.dir*w : p.dir*w*.35; if (p.st==='hurt') tx = p.dir*26; if (p.st==='cover'){ a = [-21,-116,1.2]; b = [21,-116,1.2] }
          if (p.st==='punch' && p.t < .13){ const o = p.hand < 0 ? a : b; o[0] = this.W/2-(this.W/2+p.x)+p.hand*8+r.x*.6; o[1] = this.ry-this.by-4; o[2] = p.big ? 1.15 : .8; u = Math.min(1,dt*42) } if (this.ph==='end' && this.res){ a = [-40,-130-Math.abs(bob)*12,1]; b = [40,-130-Math.abs(bob)*12,1] } for (let i=0;i<3;i++){ p.g[0][i] = lerp(p.g[0][i],a[i],u); p.g[1][i] = lerp(p.g[1][i],b[i],u) } p.x = lerp(p.x,tx,Math.min(1,dt*19)); p.sq *= Math.exp(-8*dt); p.bad = Math.max(0,p.bad-dt); p.fall = clamp((p.fall||0)+(p.st==='fall' ? dt*2.4 : -dt*3),0,1);
        },
        anim(dt){ this.T += dt; this.crowd = Math.max(0,this.crowd-dt*.5); this.shp = lerp(this.shp,Math.max(0,this.hp)/100,Math.min(1,dt*7)); this.pose(dt) },
        bot(dt){
          const r = this.rv, p = this.pl, B = this.bt; if (this.ph==='count'){ if (!this.who && (B.m = (B.m||0)-dt) <= 0){ B.m = .13+h.rnd()*.08; h.press('action') } return } if (this.ph!=='fight') return; B.c = (B.c||0)-dt;
          if (r.st==='tell'){ const id = this.seqI+'-'+r.i; if (B.id!==id){ B.id = id; B.done = 0; B.at = .02+h.rnd()*.11; B.err = h.rnd() < .06+Math.min(.07,this.level*.004) } if (!B.done && r.t < B.at){ B.done = 1; if (r.raw!==r.code) return; if (B.err) return; if (r.code==='B'){ h.hold('down',true); B.rel = .42 } else h.press(r.code==='I' ? 'right' : r.code==='D' ? 'left' : h.rnd()<.5 ? 'left' : 'right') } }
          if (B.rel > 0 && (B.rel -= dt) <= 0) h.hold('down',false); if (r.st==='open' && r.n < this.r.cap && !this.tired && B.c <= 0 && p.st!=='hurt' && p.st!=='dodge'){ B.c = .22+h.rnd()*.09; h.press('action') } else if (r.st==='idle' && r.t > .5 && B.c <= 0 && this.en > 80 && h.rnd() < .3){ B.c = .9; h.press('action') }
        },
        update(dt){
          if (this.ptr){ if (!h.held.has('ptr')) this.ptr = null; else { this.ptr.t += dt; if (this.ptr.t > .2 && !this.ptr.use) this.ptr.cov = 1 } } this.anim(dt);
          if (this.ph==='intro'){ this.pt -= dt; if (this.pt <= 0){ this.ph = 'fight'; h.sfx('metal'); h.sfx('metal',{pitch:1.2}) } return }
          if (this.ph==='count'){ const o = Math.ceil(this.pt/.5); this.pt -= dt; if (Math.ceil(this.pt/.5)!==o) h.sfx('tick'); if (this.who){ if (this.rv.up && this.pt <= .3){ this.rises++; this.rh = Math.round(this.r.hp*.32); this.resume(1); h.sfx('jump',{pitch:.6}); fx.text(this.W/2,this.ry-90*this.rs,'¡Se levanta!',{color:'#fff',size:18,stroke:INK,life:1.2}) } else if (this.pt <= 0) this.finish(true) } else if (this.pt <= 0) this.finish(false); return }
          if (this.ph!=='fight') return; this.clock -= dt; if (this.clock <= 0){ this.clock = 0; return this.finish(this.hp/100 >= this.rh/this.r.hp,'puntos') }
          const p = this.pl; p.t += dt; const cov = this.want(); if (p.st==='punch'){ if (!p.done && p.t > .075){ this.land(); if (this.ph!=='fight') return } if (p.t > .24) p.st = 'idle' } else if (p.st==='dodge'){ if ((h.held.has('left') && p.dir < 0 || h.held.has('right') && p.dir > 0) && p.end < .85) p.end = Math.min(.85,Math.max(p.end,p.t+.1)); if (p.t > p.end) p.st = 'idle' } else if (p.st==='hurt'){ if (p.t > .36) p.st = 'idle' }
          if (this.buf){ this.buf.t -= dt; const b = this.buf; if (b.t <= 0) this.buf = null; else { const can = !(p.st==='hurt' || p.st==='punch' && p.t < .19 || p.st==='dodge' && (b.k==='punch' ? p.t < p.end-.1 : p.t < .3)); if (can) this.act(b.k,b.dir) } }
          if (p.st==='idle' && cov){ p.st = 'cover'; p.t = 0 } else if (p.st==='cover' && !cov) p.st = 'idle';
          this.en = clamp(this.en+dt*(p.st==='cover' ? -3 : this.tired ? 26 : 15),0,100); if (this.tired && this.en > 38) this.tired = false; this.brain(dt);
        },
        after(dt){ this.anim(dt); if (this.res) this.crowd = 1 },
        hud(){ return [{k:'Tú',p:clamp(this.hp/100,0,1)},{k:this.r.n,p:clamp(this.rh/this.r.hp,0,1)}] },

        /* ---------- Dibujo ---------- */
        hall(c){ // mercado de abastos de noche y cuadrilátero de lona
          const W = this.W, H = this.H, fy = this.fy, hy = fy-58, cx = W/2; c.fillStyle = vgrad(c,0,hy,'#3b1830','#7a2f46','#d9694a'); c.fillRect(0,0,W,hy+4);
          // bóveda de hierro y cristal
          const R0 = W*.62, top = Math.max(16,hy-(this.por ? 330 : 196)); for (let i=0;i<4;i++){ c.beginPath(); c.ellipse(cx,hy,R0-i*W*.12,hy-top-i*(this.por ? 50 : 30),0,Math.PI,TAU); c.lineWidth = 5-i*.8; c.strokeStyle = alpha('#2a1022',.7); c.stroke() } for (let i=-4;i<=4;i++) line(c,[[cx+i*W*.03,hy-30],[cx+i*W*.155,Math.max(-10,top-20+i*i*5)]],2.4,alpha('#2a1022',.55)); dot(c,cx,hy-20,W*.17,alpha('#ffb36a',.25));
          // puestos con toldo
          const aw = [['#e8412f','#fff0d8'],['#2f9e8f','#fff0d8'],['#ffb52e','#fff6e2'],['#5f8f3a','#fff0d8']], n = Math.ceil(W/118); for (let i=0;i<n;i++){ const x = i*118-14+(this.por ? 4 : 0), y = hy-92, [a,b] = aw[i%4]; c.fillStyle = '#4a1c2c'; c.fillRect(x+4,y+20,104,80); c.fillStyle = '#6b2c34'; c.fillRect(x+4,y+20,104,8); for (const q of [2,104]) box(c,x+q,y+6,6,92,1,'#8a4a34'); for (let j=0;j<7;j++){ const u = x-4+j*17.2; poly(c,[[u+5,y],[u+17,y],[u+17.2,y+22],[u,y+22]],j%2 ? b : a); c.beginPath(); c.arc(u+8.6,y+22,8.6,0,Math.PI); c.fillStyle = j%2 ? darken(b,.1) : darken(a,.14); c.fill() } for (let j=0;j<8;j++) dot(c,x+14+j*12,y+48+(j%2)*4,7,['#ff8a2a','#ffd23e','#c8372d','#7cc054'][(i+j)%4]) }
          // lona y faldón
          const y0 = hy; poly(c,[[cx-W*.44,y0],[cx+W*.44,y0],[W+W*.42,H+20],[-W*.42,H+20]],'#f0d3a6'); c.save(); poly(c,[[cx-W*.44,y0],[cx+W*.44,y0],[W+W*.42,H+20],[-W*.42,H+20]]); c.clip(); c.fillStyle = vgrad(c,y0,H,'#dcb381','#f3d9ae','#ecca98'); c.fillRect(0,y0,W,H); for (let i=-6;i<=6;i++) line(c,[[cx+i*W*.075,y0],[cx+i*W*.2,H]],1.4,alpha('#c0905c',.35)); ell(c,cx,fy+34,W*.27,(H-fy)*.23,alpha('#e8412f',.24)); ell(c,cx,fy+34,W*.235,(H-fy)*.195,'#efd2a4'); ell(c,cx,fy+34,W*.2,(H-fy)*.165,alpha('#ff8a2a',.22)); c.restore();
          poly(c,[[0,y0],[cx-W*.44,y0],[-W*.42,H+20],[0,H+20]],'#8f2a36'); poly(c,[[W,y0],[cx+W*.44,y0],[W+W*.42,H+20],[W,H+20]],'#8f2a36'); c.fillStyle = vgrad(c,H-70,H,alpha('#5b2436',0),alpha('#5b2436',.4)); c.fillRect(0,H-70,W,70);
        },
        ropes(c){ const W = this.W, cx = W/2, y0 = this.fy-58; for (let i=0;i<3;i++){ const y = y0-50+i*17, b = Math.sin(this.T*3+i)*.8; line(c,[[cx-W*.44,y],[cx,y+3+b],[cx+W*.44,y]],5,['#c8372d','#e8dcc8','#2a7f76'][i]); line(c,[[cx-W*.44,y-1.4],[cx,y+1.6+b],[cx+W*.44,y-1.4]],1.8,['#ff7a62','#ffffff','#5fc2b4'][i]) } for (const s of [-1,1]){ const x = cx+s*W*.44; box(c,x-6,y0-62,12,70,4,'#4a2230'); box(c,x-6,y0-62,5,68,3,'#8a4a54'); for (let i=0;i<3;i++) box(c,x-9,y0-56+i*17,18,13,5,s<0 ? '#ff4a2e' : '#ffc42e'); dot(c,x,y0-64,7,'#ffcf3f') } },
        publico(c){ const W = this.W, T = this.T, y0 = this.fy-58, cs = ['#e8412f','#7cc054','#ffb52e','#8a4fae','#ff8a2a','#f3ead9']; for (let l=0;l<2;l++) for (let i=0;i<W/30+1;i++){ const n = l*40+i; if (hash(n) < .1) continue; const x = i*30+l*15-4, a = this.crowd > 0 ? Math.min(1,this.crowd*1.5) : 0, y = y0-24+l*16-(a ? Math.abs(Math.sin(T*8+hash(n)*7))*11*a : Math.sin(T*1.8+n)*1.2), f = cs[(hash(n+7)*6)|0]; ell(c,x,y,12.5,12,darken(f,.38)); ell(c,x-1,y-1,11,10.6,mix(f,'#5b2436',.24-l*.14)); poly(c,[[x-5,y-10],[x,y-19],[x+5,y-10]],mix('#4f9a3e','#5b2436',.2)); for (const s of [-1,1]) dot(c,x+s*4,y-1,2.6,'#fff'), dot(c,x+s*4+clamp((W/2-x)/140,-1,1),y-.6,1.4,INK); if (a > .2) ell(c,x,y+5,2.6,2.4,'#5a1020') } },
        focos(c){ const W = this.W, T = this.T, y = this.por ? 92 : 30; for (let r=0;r<(this.por ? 2 : 1);r++){ const yy = y+r*74, sag = 20; c.beginPath(); c.moveTo(-5,yy-10); c.quadraticCurveTo(W/2,yy+sag*2,W+5,yy-10); c.lineWidth = 2; c.strokeStyle = '#2a1022'; c.stroke(); for (let i=0;i<9;i++){ const u = (i+.5)/9, x = u*W, q = lerp(lerp(yy-10,yy+sag*2,u),lerp(yy+sag*2,yy-10,u),u)+6, on = .75+.25*Math.sin(T*3+i*2); dot(c,x,q+5,13,alpha('#ffd98a',.16*on)); box(c,x-2.6,q-5,5.2,6,1,'#2a1022'); ell(c,x,q+5,5,6,'#ffcf5a'); ell(c,x-1,q+4,2.6,3.4,'#fff6d0') } } },
        rival(c){
          const r = this.rv, d = this.r, T = this.T, S = this.rs, X = this.W/2+r.x, f = ease.in(r.fall), Y = this.ry+r.y+f*34*S, m = this.ph==='end' && this.res===false || this.ph==='count' && !this.who ? 'happy' : r.st==='fall' ? 'ko' : r.hurt > 0 ? 'hurt' : r.st==='tell' ? 'tell' : r.st==='hit' ? 'hit' : r.st==='open' ? 'open' : '', back = s => (s ? r.g[1] : r.g[0]);
          ell(c,X,this.fy+2+f*14,(64+f*26)*S,11*S,alpha(INK,.32)); c.save(); c.translate(X,Y); c.scale(S,S); c.translate(0,40); c.rotate(r.dir*f*1.25); c.translate(0,-40);
          for (const s of [-1,1]){ line(c,[[s*19,44],[s*23,66]],13,darken(d.col,.34)); c.save(); c.translate(s*26,70); c.rotate(s*f*.5); box(c,-13,-8,26,15,6,darken(d.glv,.25)); box(c,-13,-8,26,8,5,d.glv); c.restore() }
          const sh = {guindilla:34,maiz:40,brocoli:34,berenjena:44}[d.k]||52, arm = (s) => { const g = back(s), q = s ? 1 : -1, a = darken(d.col,.26); c.beginPath(); c.moveTo(q*sh+r.rot*20,6); c.quadraticCurveTo(q*(sh+18)+(g[0]-q*sh)*.2,g[1]*.5+22,g[0]-r.x*.2,g[1]+10); c.lineWidth = 11; c.strokeStyle = a; c.lineCap = 'round'; c.stroke(); c.lineWidth = 6; c.strokeStyle = lighten(a,.16); c.stroke() }, front = s => back(s)[2] > 1.3 || back(s)[1] < 40 && Math.abs(back(s)[0]) < 48;
          for (const s of [0,1]) if (!front(s)) arm(s); c.save(); c.translate(0,58); c.rotate(r.rot); c.scale(1+r.sq,1-r.sq); c.translate(0,-58); cuerpo(c,d,T); cara(c,d,m,T,clamp(this.pl.x/70,-1,1)); c.restore(); for (const s of [0,1]) if (front(s)) arm(s);
          for (const s of [0,1]){ const g = back(s), hot = this.ph==='fight' && r.st==='tell' && (r.code==='B' || r.code==='I' && !s || (r.code==='D'||r.code==='R') && s), gl = hot ? .5+.5*Math.sin(T*22) : 0; guante(c,g[0],g[1],g[2],d.glv,s ? 1 : -1,(s ? 1 : -1)*(g[1] < -30 ? .4 : .12),gl) }
          if ((r.st==='open' || r.st==='fall') && r.hurt <= 0) for (let i=0;i<4;i++){ const a = T*4+i*TAU/4, x = Math.cos(a)*46, y = SH[d.k][3]-14+Math.sin(a)*10; c.save(); c.translate(x,y); c.rotate(T*3); c.beginPath(); for (let j=0;j<10;j++){ const q = j%2 ? 3.6 : 8; c.lineTo(Math.cos(j*Math.PI/5)*q,Math.sin(j*Math.PI/5)*q) } c.fillStyle = i%2 ? '#ffe27a' : '#fff6d0'; c.fill(); c.restore() } c.restore();
          if (r.st==='tell' && this.ph==='fight'){ const k = ease.back(clamp((r.len-r.t)/.14,0,1)), y = Math.max(64,this.ry-112*S), x = X+(r.code==='I' ? -62 : r.code==='D' ? 62 : 0)*S; c.save(); c.translate(x,y); c.scale(k,k); dot(c,0,1.6,15,alpha(INK,.5)); dot(c,0,0,15,r.code==='B' ? '#ffc42e' : '#ff4a2e'); box(c,-2.6,-9,5.2,11,2.4,'#fff'); dot(c,0,6.6,2.9,'#fff'); c.restore() }
        },
        carriles(c){ // ayuda de los primeros niveles: zona de peligro en la lona
          const r = this.rv; if (this.level > 3 || this.ph!=='fight' || r.st!=='tell' && !(r.st==='hit' && r.t > .2)) return; const w = this.por ? 82 : 92, a = .35+.2*Math.sin(this.T*16); for (const l of HITS[r.code]) ell(c,this.W/2+l*w,this.por ? this.by+78 : this.H-22,w*.46,17,alpha('#ff3a1e',a)) },
        zanahoria(c, sec){ // sec 0: guantes (más lejos), 1: cuerpo
          const p = this.pl, T = this.T, X = this.W/2+p.x, f = ease.io(p.fall||0), Y = this.by+f*70, rot = p.x/92*.2+(p.st==='hurt' ? p.dir*.16 : 0), tr = this.tired; c.save(); c.translate(X,Y); if (!sec){ for (const s of [0,1]){ const g = p.g[s], q = s ? 1 : -1; if (f < .6){ const far = clamp((-60-g[1])/120,0,1), mx = (q*24+g[0])/2+q*16, my = (-46+g[1])/2+8; for (const [w0,w1,cl] of [[8,4.6,'#c9601a'],[5,2.4,'#f07f28']]){ c.beginPath(); c.moveTo(q*24-w0,-44); c.quadraticCurveTo(mx-w0,my,g[0]-w1-(1-far)*2,g[1]+10); c.lineTo(g[0]+w1+(1-far)*2,g[1]+10); c.quadraticCurveTo(mx+w0,my,q*24+w0,-44); c.closePath(); c.fillStyle = cl; c.fill() } guante(c,g[0],g[1],g[2],'#2f6fe0',q,q*.1,p.big && p.st==='punch' ? 1 : 0) } } c.restore(); return }
          c.rotate(rot+f*.25*(p.dir||1)); const sq = p.sq*.14+Math.sin(T*4.4)*.012; c.scale(1+sq,1-sq); const O = tr ? '#f0a86a' : '#ff8a2a', D = darken(O,.18), L = lighten(O,.25);
          for (let i=0;i<7;i++){ const a = (i-3)*.24+Math.sin(T*3+i)*.05-p.x*.002, len = 42-Math.abs(i-3)*5; c.save(); c.translate((i-3)*3.4,-92); c.rotate(a+(tr ? (i-3)*.2 : 0)); line(c,[[0,0],[0,-len]],4,'#3f8a34'); for (let j=0;j<4;j++){ const y = -len+j*9; ell(c,-4,y,6-j*.4,4,i%2 ? '#58ab42' : '#4c9a3a',.5); ell(c,4,y,6-j*.4,4,i%2 ? '#7cc85c' : '#66b84c',-.5) } c.restore() }
          if (this.por) for (const s of [-1,1]){ line(c,[[s*8,52],[s*11,68]],8,'#c9601a'); box(c,s*13-12,64,24,14,6,'#2558b8'); box(c,s*13-12,64,24,7,5,'#2f6fe0') } const shp = q => { c.beginPath(); c.moveTo(-33+q,-70+q); c.bezierCurveTo(-34+q,-98+q,34-q,-98+q,33-q,-70+q); c.bezierCurveTo(33-q,-30,24-q,20,14-q,60); c.lineTo(-14+q,60); c.bezierCurveTo(-24+q,20,-33+q,-30,-33+q,-70+q); c.closePath() }; shp(0); c.fillStyle = D; c.fill(); c.save(); shp(0); c.clip(); c.translate(-6,-3); shp(0); c.fillStyle = O; c.fill(); c.restore(); ell(c,-17,-70,5,13,alpha(L,.9),.12); for (const [x,y,w] of [[-22,-38,15],[8,-46,17],[-12,-20,12],[4,-4,13]]) line(c,[[x,y],[x+w,y+1]],2.6,alpha('#c9601a',.7));
          box(c,-34,-74,68,11,4,'#2f6fe0'); box(c,-34,-74,44,5,3,'#6d9cf2'); const w = Math.sin(T*5)*4; poly(c,[[-3,-70],[-15+w,-46],[-6+w,-44],[2,-66]],'#2558b8'); poly(c,[[2,-70],[10+w,-42],[19+w,-47],[7,-68]],'#2f6fe0'); box(c,-5,-75,11,12,4,'#6d9cf2'); poly(c,[[-27,-14],[27,-14],[22,14],[-22,14]],'#fff3df'); poly(c,[[-27,-14],[27,-14],[26,-6],[-26,-6]],'#2f6fe0');
          if (p.st==='cover'){ c.globalAlpha = .5+.3*Math.sin(T*10); c.beginPath(); c.arc(0,-74,54,Math.PI*1.12,Math.PI*1.88); c.lineWidth = 6; c.strokeStyle = '#fff3df'; c.lineCap = 'round'; c.stroke(); c.globalAlpha = 1 } if (tr) for (const s of [-1,1]){ const q = (T*1.6+(s+1)*.25)%1; c.globalAlpha = 1-q; ell(c,s*40,-84+q*16,3.6,5.6,'#a5e0f7'); c.globalAlpha = 1 } c.restore();
        },
        panel(c){
          const W = this.W, T = this.T, por = this.por, y = por ? 14 : 8, cx = W/2, s = Math.ceil(this.clock), lo = s <= 10 && this.ph==='fight'; box(c,cx-41,y+3,82,40,9,alpha(INK,.45)); box(c,cx-41,y,82,40,9,'#8a5630'); box(c,cx-36,y+5,72,30,6,'#274038'); text(c,`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`,cx,y+21,{size:lo ? 19+Math.sin(T*14) : 18,color:lo ? '#ff9a7a' : '#fff6e2'});
          // energía y estrellas, junto al jugador
          const x = 12, h0 = 92, yb = por ? this.by+18 : this.H-18, k = this.en/100; box(c,x,yb-h0,20,h0,10,alpha(INK,.62)); if (k > .04) box(c,x+3.5,yb-3.5-(h0-7)*k,13,Math.max(8,(h0-7)*k),6.5,this.tired ? (Math.sin(T*18) > 0 ? '#ff6a4a' : '#ffb09a') : '#ffc42e'); poly(c,[[x+12,yb-h0-20],[x+4,yb-h0-9],[x+9,yb-h0-9],[x+7,yb-h0-1],[x+16,yb-h0-13],[x+11,yb-h0-13]],'#ffc42e');
          for (let i=0;i<3;i++){ const on = i < this.stars, px = W-24, py = yb-16-i*28, q = on ? 11+(this.stars===3 ? Math.sin(T*8)*1.4 : 0) : 8; dot(c,px,py,14,alpha(INK,.62)); c.save(); c.translate(px,py); c.beginPath(); for (let j=0;j<10;j++){ const a = j*Math.PI/5-Math.PI/2, r = j%2 ? q*.45 : q; c.lineTo(Math.cos(a)*r,Math.sin(a)*r) } c.closePath(); c.fillStyle = on ? '#ffe27a' : alpha('#ffffff',.18); c.fill(); c.restore() }
          const msg = (s1, yy, z, col) => text(c,s1,cx,yy,{size:z,color:col,stroke:INK,sw:7,max:W-24}); if (this.ph==='intro'){ const q = ease.back(clamp((1.15-this.pt)/.3,0,1)); c.save(); c.translate(cx,this.ry-(por ? 130 : 0)+(por ? 0 : 96)); c.scale(q,q); text(c,this.r.n,0,0,{size:26,color:'#ffe27a',stroke:INK,sw:8,max:W-30}); c.restore() }
          if (this.tired && this.ph==='fight') text(c,'Sin fuerzas: esquiva y respira',cx,por ? this.by-168 : 62,{size:14,body:true,color:'#fff',stroke:INK,sw:5});
          if (this.ph==='count'){ const tot = this.who ? (this.rv.up ? 2.6 : 2) : this.falls ? 1.8 : 5, q = (tot-this.pt)/tot, n = clamp(Math.ceil(q*10),1,10), z = (q*10)%1; msg(String(this.who && this.rv.up ? Math.min(8,n) : n),this.ry-(por ? 120 : 20),46+(1-z)*14,'#fff'); if (!this.who && !this.falls){ msg('¡Golpea sin parar para levantarte!',por ? this.by-190 : this.H-128,14,'#ffe27a'); const w = 160; box(c,cx-w/2,(por ? this.by-172 : this.H-110),w,13,6.5,alpha(INK,.75)); box(c,cx-w/2+2,(por ? this.by-170 : this.H-108),Math.max(9,(w-4)*clamp(this.mash/9,0,1)),9,4.5,'#ffc42e') } }
        },
        draw(c){
          const W = this.W, H = this.H; sprite(c,`boxeo-${W}-${H}`,W+20,H+20,q => { q.translate(10,10); this.hall(q) },-10,-10); this.focos(c); this.publico(c); this.ropes(c); this.carriles(c);
          const far = this.rv.st==='hit' && this.rv.t > .08; ell(c,W/2+this.pl.x,this.por ? this.by+78 : H-8,this.por ? 46 : 40,10,alpha(INK,.25)); if (far){ this.zanahoria(c,0); this.zanahoria(c,1); this.rival(c) } else { this.rival(c); this.zanahoria(c,0); this.zanahoria(c,1) } this.panel(c);
        }
      };
    }
  });
})();
