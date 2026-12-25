/* Descenso: esquí cenital con cantos, puertas, trampolines y una avalancha detrás. */
(() => {
  const {clamp, lerp, ease, mix, lighten, darken, alpha, text, box, dot, poly, vgrad, sprite, TAU} = Arcade;
  const ell = (c,x,y,rx,ry,f,rot=0) => { c.beginPath(); c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),rot,0,TAU); c.fillStyle = f; c.fill() };
  const line = (c,pts,w,col) => { c.beginPath(); pts.forEach((p,i) => i ? c.lineTo(p[0],p[1]) : c.moveTo(p[0],p[1])); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke() };
  const hash = n => { const s = Math.sin(n*127.1+311.7)*43758.5453; return s-Math.floor(s) };
  const HALF = 168, GAP = 640, SPIN = .4;

  const LUGAR = [
    {n:'Pista de la mañana', snow:'#eef7fc', soft:'#d5e8f3', deep:'#bcd6e8', run:'#fbfeff', cord:'#dcebf4', sh:'#5b86ab', tree:['#4f9a83','#2f7568','#205650'], cap:'#ffffff'},
    {n:'Valle del Lince', snow:'#e6f3f1', soft:'#c8e2df', deep:'#a9cdcc', run:'#f7fdfb', cord:'#d3e8e4', sh:'#3f7d83', tree:['#5d8f54','#3a6c42','#264d35'], cap:'#f7fffc'},
    {n:'Última luz', snow:'#fbe1d3', soft:'#f0c3b7', deep:'#d9a0a3', run:'#fff2e6', cord:'#f5d3c4', sh:'#94586f', tree:['#8b6078','#653f5c','#472b47'], cap:'#ffeadb'},
    {n:'Ventisca', snow:'#d3dfe7', soft:'#b9cad6', deep:'#9bb1c1', run:'#e6eef3', cord:'#c5d4de', sh:'#4c6579', tree:['#5b7c86','#3d5b68','#2a424f'], cap:'#edf4f8', storm:1},
    {n:'Bajada de antorchas', snow:'#5b7fa3', soft:'#4c6d91', deep:'#3a5678', run:'#7899b8', cord:'#678aab', sh:'#132640', tree:['#2f5f6b','#1f4552','#142f3d'], cap:'#a9c6dc', night:1}
  ];
  const lugar = n => LUGAR[(n-1)%LUGAR.length], vmaxOf = L => Math.min(395, 236+L*15), chaseOf = L => vmaxOf(L)*Math.min(.8,.5+L*.03), lenOf = L => Math.min(11500, 4700+L*520);

  /* ---------- Piezas ---------- */
  function tree(c, T, v){
    const k = T.tree; ell(c,16,1,34,9,alpha(T.sh,.32)); box(c,-5,-14,10,16,2,'#6a4a3c'); box(c,1,-14,4,16,2,'#4b322d');
    for (let i=0;i<3;i++){ const w = 34-i*8-(v===1?4:0), y = -10-i*(v===1?25:21), t = y-36; c.beginPath(); c.moveTo(-w,y); c.quadraticCurveTo(-w*.4,y-16,0,t); c.quadraticCurveTo(w*.4,y-16,w,y); c.quadraticCurveTo(w*.5,y+7,0,y+5); c.quadraticCurveTo(-w*.5,y+7,-w,y); c.fillStyle = k[1]; c.fill();
      c.beginPath(); c.moveTo(0,t); c.quadraticCurveTo(w*.4,y-16,w,y); c.quadraticCurveTo(w*.5,y+7,w*.12,y+5); c.quadraticCurveTo(w*.18,y-14,0,t); c.fillStyle = k[2]; c.fill();
      c.beginPath(); c.moveTo(0,t-1); c.quadraticCurveTo(-w*.38,y-17,-w*.92,y-2); c.quadraticCurveTo(-w*.66,y-4,-w*.5,y-8); c.quadraticCurveTo(-w*.32,y-3,-w*.14,y-13); c.quadraticCurveTo(w*.1,y-10,w*.24,y-19); c.quadraticCurveTo(w*.12,y-26,0,t-1); c.fillStyle = T.cap; c.fill() }
  }
  function rock(c, T, v){ ell(c,8,2,30,9,alpha(T.sh,.32)); const k = ['#8a92a3','#697184','#4a5165']; poly(c,[[-26,3],[-22,-14],[-6,-27+v*4],[12,-22],[25,-6],[24,4],[0,8]],k[1]); poly(c,[[12,-22],[25,-6],[24,4],[4,7],[2,-8]],k[2]); poly(c,[[-22,-14],[-6,-27+v*4],[2,-8],[-10,-2]],k[0]); c.beginPath(); c.moveTo(-23,-13); c.lineTo(-6,-29+v*4); c.lineTo(13,-24); c.quadraticCurveTo(12,-14,4,-18); c.quadraticCurveTo(-2,-8,-9,-15); c.quadraticCurveTo(-16,-7,-23,-13); c.fillStyle = T.cap; c.fill() }
  function stump(c, T){ ell(c,8,2,24,8,alpha(T.sh,.32)); box(c,-16,-18,32,21,6,'#7c5340'); box(c,4,-18,12,21,5,'#593a31'); ell(c,0,-18,16,8,'#d9b184'); ell(c,0,-18,10,5,'#b98a5e'); ell(c,0,-18,4.5,2.3,'#d9b184'); ell(c,-6,-21,10,4,T.cap) }
  function snowman(c, T, v){ ell(c,8,2,26,8,alpha(T.sh,.3)); for (const [y,r] of [[-12,18],[-36,13]]){ dot(c,2,y+1,r,T.deep); dot(c,0,y,r,T.soft); dot(c,-2,y-2,r*.84,'#ffffff') } line(c,[[-14,-20],[-28,-32],[-30,-39]],3,'#6a4a3c'); line(c,[[14,-20],[28,-28]],3,'#6a4a3c'); dot(c,-4,-39,1.9,'#28323f'); dot(c,5,-39,1.9,'#28323f'); poly(c,[[0,-36],[14,-32],[0,-31]],'#ff8a2b'); const k = ['#e2445c','#2fa08a','#f0a52a'][v]; box(c,-13,-28,26,7,3,k); box(c,4,-26,7,15,3,darken(k,.18)); box(c,-10,-60,20,13,3,'#3c4658'); box(c,-15,-49,30,5,2,'#2a3241'); box(c,-10,-52,20,3,0,k) }
  function ramp(c, T){ poly(c,[[-46,-30],[46,-30],[52,14],[-52,14]],alpha(T.sh,.25)); poly(c,[[-40,-34],[40,-34],[46,0],[-46,0]],'#ffffff'); poly(c,[[12,-34],[40,-34],[46,0],[16,0]],T.soft); poly(c,[[-46,0],[46,0],[44,12],[-44,12]],T.deep); for (let i=0;i<2;i++) line(c,[[-20,-26+i*12],[0,-16+i*12],[20,-26+i*12]],6,i?'#ff7a3c':'#ffb03c'); box(c,-46,-2,92,5,2,'#ff7a3c') }
  const PIEZA = {tree:[110,120,tree], rock:[80,60,rock], stump:[70,50,stump], snowman:[80,84,snowman], ramp:[120,70,ramp]};
  function put(c, k, v, L){ const [w,h,f] = PIEZA[k], i = (L-1)%5; sprite(c,`es-${k}-${v}-${i}`,w,h,q => { q.save(); q.translate(w/2,h-18); f(q,LUGAR[i],v); q.restore() },-w/2,-h+18) }

  // Tapiz de nieve de 480 px que casa consigo mismo
  function snowTile(c, T){
    c.fillStyle = T.snow; c.fillRect(0,0,480,480);
    for (let i=0;i<16;i++){ const x = hash(i)*480, y = hash(i+50)*480, w = 60+hash(i+9)*90; for (const a of [-480,0,480]) for (const b of [-480,0,480]){ if (x+a+w<0||x+a-w>480||y+b<-40||y+b>520) continue; c.beginPath(); c.moveTo(x+a-w,y+b); c.quadraticCurveTo(x+a,y+b-34,x+a+w,y+b); c.quadraticCurveTo(x+a,y+b-14,x+a-w,y+b); c.fillStyle = i%3?alpha(T.soft,.75):alpha(T.deep,.4); c.fill() } }
    for (let i=0;i<60;i++) dot(c,4+hash(i+200)*472,4+hash(i+300)*472,.8+hash(i)*1.1,i%2?T.cap:T.deep);
  }

  /* ---------- Nieves, la esquiadora (nos mira: baja hacia nosotros) ---------- */
  function skier(c, o){
    const a = o.a, tuck = o.tuck||0; c.save();
    if (o.flip) { const q = Math.cos(o.flip*TAU); c.translate(0,-22); c.scale(1,Math.abs(q)<.15?.15:q); c.translate(0,22) }
    const face = o.spin ? Math.cos(o.spin*TAU) : 1, ang = a+(o.spin||0)*TAU;
    // esquís
    c.save(); c.scale(1,.78); c.rotate(-ang); for (const s of [-1,1]){ c.save(); c.translate(s*(o.fall?13:6.5),o.fall?s*6:0); if (o.fall) c.rotate(s*.6); box(c,-3.4+1.5,-25,7,54,3.5,'#8b1f3a'); box(c,-3.4,-26,6.4,54,3.4,'#ff5470'); box(c,-3.4,16,6.4,6,1,'#fff'); box(c,-3.8,-7,7.2,13,2,'#353b52'); c.restore() } c.restore();
    c.translate(0,-3); c.rotate(clamp(o.lean||0,-.5,.5)); c.scale(1,1-tuck*.16);
    // piernas y tronco
    for (const s of [-1,1]) line(c,[[s*6,-2],[s*8,-11],[s*5,-19]],9,s<0?'#3f5f9c':'#2c4678');
    // bastones y brazos
    for (const s of [-1,1]){ const up = o.air ? -16 : 0, hx = s*(20+(o.air?4:0)), hy = -22+up+Math.sin(o.t*9+s)*1.2; line(c,[[hx,hy],[hx+s*(6-a*4*s),hy+(tuck?-14:24)]],2.4,'#515a70'); line(c,[[s*10,-32],[s*18,-27+up*.6],[hx,hy]],7.5,s<0?'#ffb62e':'#d98611'); dot(c,hx,hy,4.6,'#e33b57') }
    c.beginPath(); c.moveTo(-12,-37); c.quadraticCurveTo(-16,-22,-11,-15); c.quadraticCurveTo(0,-11,11,-15); c.quadraticCurveTo(16,-22,12,-37); c.closePath(); c.fillStyle = '#ffb62e'; c.fill(); c.beginPath(); c.moveTo(4,-37); c.quadraticCurveTo(8,-24,4,-13); c.quadraticCurveTo(8,-13,11,-15); c.quadraticCurveTo(16,-22,12,-37); c.fillStyle = '#e0911a'; c.fill(); box(c,-13,-25,26,4,1.5,'#fff6dc'); 
    // bufanda al viento
    const w = Math.sin(o.t*11)*3; poly(c,[[3,-39],[10,-52+w],[8,-64-w],[17,-62],[18,-48+w],[11,-37]],'#1f9a8c');
    box(c,-11,-42,22,8,4,'#2fc0ac');
    // cabeza
    c.save(); c.translate(0,-51); c.rotate(clamp(a*-.12,-.2,.2)); dot(c,0,0,13.5,'#e8a578'); dot(c,-1.2,-1,12,'#ffc89c');
    if (face > -.1){ box(c,-11.5,-5.5,23,10.5,5,'#fff'); box(c,-10,-4.2,20,8,4,o.fall?'#7a4a8c':'#6a3f8f'); poly(c,[[-7,3.4],[-3,-3.8],[1,-3.8],[-3,3.4]],'#b98ad6'); if (o.fall){ for (const s of [-1,1]){ line(c,[[s*5-2,-2],[s*5+2,2]],1.6,'#fff'); line(c,[[s*5+2,-2],[s*5-2,2]],1.6,'#fff') } ell(c,0,8,3.4,3,'#8c3340') } else { c.beginPath(); c.arc(0,6,4,0,Math.PI); c.fillStyle = '#a2344a'; c.fill() } ell(c,-8.5,6.5,2.4,1.6,'#ff9a86'); ell(c,8.5,6.5,2.4,1.6,'#f58a78') }
    c.beginPath(); c.moveTo(-14,-4); c.bezierCurveTo(-14,-22,14,-22,14,-4); c.quadraticCurveTo(0,-10,-14,-4); c.fillStyle = '#e33b57'; c.fill(); c.beginPath(); c.moveTo(5,-17); c.bezierCurveTo(12,-15,14,-10,14,-4); c.quadraticCurveTo(10,-7,6,-7.6); c.fillStyle = '#b3243f'; c.fill(); line(c,[[-12.5,-6],[0,-9.6],[12.5,-6]],4.4,'#fff1e0'); dot(c,1+w*.4,-20,6,'#e2d3c6'); dot(c,w*.4,-21,5,'#fff8ee'); c.restore();
    c.restore();
  }

  Arcade.add({
    id:'esqui', name:'Descenso', w:480, h:560, color:'#36b3ee', world:'#a9cfe6', cat:'carreras', levels:'libre', demoLevel:2, scoreName:'Puntos',
    tagline:'Clava los cantos, enlaza puertas y no mires atrás: baja la avalancha.',
    how:[['← → o el dedo / ratón','Girar los esquís'],['↓ y ↑','Agacharse para correr · frenar en cuña'],['Toque, espacio o giro en el aire','Hacer un truco'],['Puertas seguidas','Más puntos y más velocidad']],
    levelNames:n => lugar(n).n,
    trophies:[
      {id:'meta',name:'Forfait picado',desc:'Llega a la meta de una bajada'},
      {id:'doble',name:'Doble en el aire',desc:'Haz dos trucos en un mismo salto'},
      {id:'diez',name:'Eslalon fino',desc:'Pasa 10 puertas seguidas'},
      {id:'pleno',name:'Pleno de puertas',desc:'Pasa todas las puertas del nivel 3 o posterior'},
      {id:'limpio',name:'Sin una mancha',desc:'Supera el nivel 5 o posterior sin caerte'}],
    song:{bpm:112, swing:.22, tracks:[
      {w:'sine',v:.13,len:.9,seq:[
        'B5 . G5 . D5 . G5 . A5 - . B5 G5 . . .','E5 . G5 . C6 . B5 . A5 - . G5 E5 . . .','F#5 . A5 . D6 . C6 . B5 - . A5 F#5 . . .','G5 . B5 . D6 - . B5 G5 - - . . . . .',
        'E6 . D6 . B5 . G5 . A5 - . B5 D6 . . .','C6 . B5 . G5 . E5 . G5 - . A5 C6 . . .','A5 . B5 . C6 . D6 . F#6 - . D6 A5 . . .','G6 - . D6 B5 . D6 . G5 - - . . . . .']},
      {w:'triangle',v:.2,len:.75,seq:['G2 . . . B2 . D3 . G2 . . . D3 . B2 .','C3 . . . E3 . G2 . C3 . . . G2 . E2 .','D3 . . . F#3 . A2 . D3 . . . A2 . F#2 .','G2 . . . D3 . . . G2 . F#2 . E2 . D2 .']},
      {w:'triangle',v:.09,len:.5,lp:2200,seq:['. . D4+G4+B4 . . . D4+G4+B4 . . . D4+G4+B4 . . . D4+G4 .','. . E4+G4+C5 . . . E4+G4+C5 . . . E4+G4+C5 . . . E4+G4 .','. . D4+F#4+A4 . . . D4+F#4+A4 . . . D4+F#4+C5 . . . D4+F#4 .','. . D4+G4+B4 . . . D4+G4+B4 . . . D4+G4+B4 . . . . .']}],
      drums:{k:'x.....x.x.......',s:'....x.......x...',h:'x.x.x.x.x.x.x.xx'}},
    view:a => a < .86 ? {w:420, h:Math.round(clamp(420/a,480,915))} : {w:Math.round(clamp(560*a,480,1230)), h:560},
    create(h){
      const fx = h.fx;
      return {
        W:480, H:560,
        line(y){ const q = clamp((y-250)/500,0,1); let x = 0; for (const [A,f,p] of this.wave) x += A*Math.sin(y*f+p)-A*Math.sin(p)*Math.max(0,1-y/1500); return x*q },
        start(level, carry){
          const L = level, len = lenOf(L), lam = Math.max(900, 1330-L*45), f = TAU/lam, A = Math.min(.58, .26+L*.04)/(1.42*f);
          Object.assign(this, {len, x:0, y:0, ang:0, dir:0, v:vmaxOf(L)*.45, z:0, vz:0, t:0, vm:vmaxOf(L), boost:0, ay:-GAP*.9, aim:null, keyT:9, tracks:[], skid:0, fall:0, inv:0, trick:null, jumpN:0, combo:0, best:0, got:0, falls:0, tricks:0, ice:false, end:'', camx:0, look:0, tuck:0, rumble:0, near:false, bt:0, after0:0, danger:0,
            wave:[[A,f,h.rnd()*TAU],[A*.21,f*2,h.rnd()*TAU],[Math.min(175,70+L*22),TAU/3700,h.pick([0,Math.PI])]], objs:[], gates:[]});
          // Puertas y trampolines sobre la línea buena; los obstáculos siempre se apartan de ella
          let y = 620, n = 0; const step = Math.max(215, 300-L*8), hw = Math.max(37, 56-L*2);
          while (y < len-260){ const jump = n%5 === 3; if (jump){ this.objs.push({k:'ramp', x:this.line(y), y, v:0, r:0}); y += 520+Math.min(12,L)*8 } else { this.gates.push({x:this.line(y), y, hw, i:this.gates.length, s:0}); y += step } n++ }
          this.total = this.gates.length;
          const dens = Math.min(.5, .1+L*.045);
          for (let yy=-420;yy<len+900;yy+=46){ const lx = this.line(Math.max(0,yy));
            for (let k=-13;k<=13;k++){ const x = lx+k*62+(h.rnd()-.5)*40, oy = yy+(h.rnd()-.5)*30, d = Math.abs(x-this.line(Math.max(0,oy)));
              if (d > HALF){ if (h.rnd() < (d>HALF+60?.62:.46)) this.objs.push({k:h.rnd()<.9?'tree':'rock', x, y:oy, v:h.ri(0,1), r:13, s:.86+h.rnd()*.36}) }
              else if (d > (L<4?76:63) && yy > 480 && yy < len-160 && h.rnd() < dens*.28 && !this.objs.some(o => o.k==='ramp' && oy > o.y-30 && oy < o.y+600) && !this.gates.some(g => Math.abs(g.y-oy) < 56 && Math.abs(g.x-x) < g.hw+44)) { const q = h.rnd(), kind = q<.34?'snowman':q<.6?'rock':q<.78?'stump':'tree'; this.objs.push({k:kind, x, y:oy, v:h.ri(0,kind==='snowman'?2:1), r:kind==='snowman'?20:14, s:1}) } } }
          if (L > 2) for (let i=0;i<Math.min(9,L);i++){ const oy = 900+h.rnd()*(len-1400); this.objs.push({k:'ice', x:this.line(oy)+(h.rnd()-.5)*110, y:oy, v:0, r:0, w:56+h.rnd()*34}) }
          this.objs.sort((a,b) => a.y-b.y); this.i0 = 0; this.gi = 0;
        },
        input(a){ if (this.end) return; if (a==='left'||a==='right'){ this.keyT = 0; if (!h.demo) this.aim = null } if (this.z > 0){ if (a==='left'||a==='right') this.doTrick('spin',a==='left'?-1:1); else if (a==='action'||a==='up'||a==='rot') this.doTrick('flip',1) } },
        pointer(e){ if (e.type==='down' && this.z > 0){ this.doTrick(Math.abs(e.x-this.sx())>70?'spin':'flip', e.x<this.sx()?-1:1); return } if (e.type==='down'||e.type==='move'){ if (e.touch && !h.held.has('ptr')) return; this.aim = e.x+this.camx-this.W/2; this.keyT = 9 } else if ((e.type==='up'||e.type==='tap') && e.touch) this.aim = null },
        doTrick(k, s){ if (this.z <= 0 || this.fall > 0) return; if (this.trick){ if (this.trick.p > .55) this.trick.next = [k,s]; return } this.trick = {k,s,p:0}; h.sfx('rotate',{pitch:1+this.jumpN*.15}); h.noise({f:700,to:1700,d:.25,v:.08}) },
        sx(){ return this.x-this.camx+this.W/2 }, sy(){ return this.H*(this.H>this.W?.31:.27) },
        update(dt){
          this.t += dt; this.keyT += dt; const L = this.level, H = h.held, air = this.z > 0; this.inv = Math.max(0,this.inv-dt); this.boost *= Math.exp(-1.1*dt);
          const l = H.has('left'), r = H.has('right'); this.tuck += ((H.has('down')&&!air?1:0)-this.tuck)*Math.min(1,dt*9); const brake = H.has('up')&&!air;
          if (this.fall > 0){ this.fall -= dt; this.v *= Math.exp(-3.4*dt); this.ang += (0-this.ang)*Math.min(1,dt*4); this.x += (this.line(this.y)-this.x)*Math.min(1,dt*1.1); if (this.fall <= 0){ this.inv = 1.1; this.v = 80; h.sfx('pop') } }
          else if (!air){
            let want = 0, rate = 1.5; if (l||r){ want = (r?1:0)*1.18-(l?1:0)*1.18; rate = 3.3 } else if (this.aim !== null && this.keyT > .4){ want = clamp(Math.atan2(this.aim-this.x,135),-1.18,1.18); rate = 4.2 }
            rate *= 1-this.tuck*.35; this.ang += clamp(want-this.ang,-rate*dt,rate*dt);
            const grip = this.ice ? 1.5 : 7.5, od = this.dir; this.dir += (this.ang-this.dir)*Math.min(1,dt*grip); this.skid += (Math.min(1,Math.abs(this.ang-od)*2.6)-this.skid)*Math.min(1,dt*10);
            const vt = (this.vm*(1+this.tuck*.17)+this.boost)*Math.pow(Math.cos(this.ang),.62)*(brake?.42:1); this.v += (vt-this.v)*Math.min(1,dt*(vt>this.v?1.15:1.9)); this.v *= 1-this.skid*.22*dt;
            if (this.skid > .28 && this.v > 130){ const s = this.ang > this.dir ? -1 : 1; if (h.rnd() < dt*this.skid*95) fx.burst(this.x+s*8,this.y-4,{n:2,colors:['#ffffff',lugar(L).soft],speed:150*this.skid+40,size:8,life:.45,shape:'dot',gravity:160,angle:-Math.PI/2+s*1,spread:.8}); if (this.t-this.bt > .09){ this.bt = this.t; h.noise({f:2600-this.skid*900,d:.11,v:.05+this.skid*.07,q:.6}) } }
          } else { const w = this.aim !== null && this.keyT > .4 ? clamp(Math.atan2(this.aim-this.x,260),-.7,.7) : 0; this.ang += (w-this.ang)*dt*1.2; this.dir += (w-this.dir)*dt*1.1 }
          const ox = this.x, oy = this.y; this.x += Math.sin(this.dir)*this.v*dt; this.y += Math.cos(this.dir)*this.v*dt;
          // fuera de pista: nieve honda que frena y devuelve
          const off = this.x-this.line(this.y), out = Math.abs(off)-(HALF+38); if (out > 0){ this.x -= Math.sign(off)*out*dt*5; this.v *= 1-dt*(L<3?.9:1.7) }
          if (air){ this.vz -= 640*dt; this.z += this.vz*dt; const k = this.trick; if (k){ k.p += dt/SPIN; if (k.p >= 1){ this.jumpN++; this.tricks++; this.trick = k.next ? {k:k.next[0],s:k.next[1],p:0} : null; const pts = 50*this.jumpN; this.score += pts; fx.text(this.x,this.y-this.z-70,this.jumpN>1?`¡${this.jumpN} trucos! +${pts}`:`+${pts}`,{color:'#ffd23e',stroke:'#7a2b4a',size:15+this.jumpN*2}); h.sfx('coin',{pitch:1+this.jumpN*.12}); if (this.jumpN === 2) h.trophy('doble') } } if (this.z <= 0) this.land() }
          if (!this.tracks.length || Math.hypot(this.x-this.tracks[this.tracks.length-1].x,this.y-this.tracks[this.tracks.length-1].y) > 9){ this.tracks.push({x:this.x,y:this.y,a:this.dir,o:this.z>0||this.fall>0}); if (this.tracks.length > 70) this.tracks.shift() }
          // objetos cercanos
          this.ice = false; while (this.i0 < this.objs.length && this.objs[this.i0].y < this.y-700) this.i0++;
          for (let i=this.i0;i<this.objs.length;i++){ const o = this.objs[i]; if (o.y > this.y+60) break; if (o.gone || o.y < this.y-60) continue; const dx = this.x-o.x, dy = this.y-o.y;
            if (o.k==='ice'){ if (!air && (dx/o.w)**2+(dy/(o.w*.42))**2 < 1) this.ice = true; continue }
            if (o.k==='ramp'){ if (!air && this.fall<=0 && oy <= o.y && this.y >= o.y && Math.abs(dx) < 45) this.launch(); continue }
            if (this.z > (o.k==='tree'?62:26) || this.fall > 0) continue;
            if (Math.abs(dx) < o.r+5 && Math.abs(dy) < 12){ if (o.k==='snowman'){ o.gone = 1; this.score += 15; this.v *= .9; fx.burst(o.x,o.y-20,{n:18,colors:['#fff',lugar(L).soft,'#e2445c','#ff8a2b'],speed:230,size:11,shape:'dot',life:.6}); fx.text(o.x,o.y-50,'+15',{color:'#fff',stroke:'#2b4a6b',size:15}); h.sfx('pop'); h.noise({f:800,d:.12,v:.2}) } else if (this.inv <= 0) this.tumble() } }
          // puertas
          while (this.gi < this.gates.length && this.gates[this.gi].y < this.y){ const g = this.gates[this.gi++], q = (g.y-oy)/Math.max(.001,this.y-oy), xx = lerp(ox,this.x,clamp(q,0,1));
            if (Math.abs(xx-g.x) < g.hw+7){ g.s = 1; g.t = this.t; this.got++; this.combo++; this.best = Math.max(this.best,this.combo); const m = Math.min(5,1+Math.floor(this.combo/3)), p = 20*m; this.score += p; this.boost = Math.min(70,this.boost+26); fx.text(g.x,g.y-46,m>1?`+${p} x${m}`:`+${p}`,{color:'#fff',stroke:g.i%2?'#245fb0':'#c22a45',size:15+m}); h.sfx('flag',{pitch:1+Math.min(10,this.combo)*.05}); fx.burst(g.x,g.y,{n:8,colors:['#fff',g.i%2?'#4f9bff':'#ff5470'],speed:170,size:7,life:.45}); if (this.combo === 10) h.trophy('diez') }
            else { g.s = -1; this.combo = 0; this.ay += 24+L*6; fx.text(g.x,g.y-40,'¡Fuera!',{color:'#ffe1dc',stroke:'#8c2b3a',size:13}); h.sfx('error') } }
          // la avalancha
          this.ay += chaseOf(L)*Math.min(1,.45+this.t*.14)*dt; this.ay = Math.max(this.ay,this.y-GAP); const gap = this.y-this.ay; this.danger = clamp(1-gap/GAP,0,1);
          this.rumble -= dt; if (gap < 330 && this.rumble <= 0){ this.rumble = .22; h.noise({f:150,d:.3,v:.32*(1-gap/360),type:'lowpass'}); if (gap < 170) fx.shake(2.4*(1-gap/200)) }
          this.track(dt);
          if (gap <= 12){ this.end = 'caught'; h.sfx('explode',{pitch:.6}); fx.shake(12); h.sfx('lose'); h.over({title:'¡Te pilló la avalancha!', text:`Faltaban ${Math.max(1,Math.round((this.len-this.y)/10))} metros para la meta.`, stats:[['Puertas',`${this.got} de ${this.total}`],['Trucos',this.tricks],['Caídas',this.falls]]}); return }
          if (this.y >= this.len && this.z <= 0) this.finish();
        },
        track(dt){ this.camx += (this.x*.86+Math.sin(this.dir)*36-this.camx)*Math.min(1,dt*5); fx.cam.x = this.camx-this.W/2; fx.cam.y = this.y-this.sy()-this.z*.5 },
        launch(){ this.z = .1; this.vz = 215+this.v*.36; this.jumpN = 0; this.trick = null; h.sfx('jump',{pitch:.8}); h.noise({f:1200,to:400,d:.25,v:.14}); fx.burst(this.x,this.y,{n:14,colors:['#fff',lugar(this.level).soft],speed:200,size:9,shape:'dot',life:.5}) },
        land(){
          this.z = 0; const k = this.trick, hard = k && k.p > .12 && k.p < (this.level<3?.4:.66); this.trick = null; h.sfx('drop',{pitch:1.2}); fx.burst(this.x,this.y,{n:18,colors:['#fff',lugar(this.level).soft],speed:210,size:10,shape:'dot',life:.5});
          if (hard) return this.tumble(); if (k && k.p >= .12){ this.jumpN++; this.tricks++; this.score += 25; fx.text(this.x,this.y-70,'¡Por los pelos! +25',{color:'#ffd23e',stroke:'#7a2b4a',size:14}) } if (this.jumpN){ this.boost = Math.min(95,this.boost+34*this.jumpN); if (this.jumpN > 1) h.trophy('doble') } fx.shake(3);
        },
        tumble(){ this.fall = 1; this.falls++; this.combo = 0; this.v = Math.min(this.v,150); this.dir = this.ang = 0; this.boost = 0; fx.shake(7); fx.stop(60); h.buzz(50); h.sfx('hit'); h.noise({f:600,d:.3,v:.25}); fx.burst(this.x,this.y-14,{n:22,colors:['#fff',lugar(this.level).soft,'#ffb62e'],speed:240,size:11,shape:'dot',life:.7}) },
        finish(){
          this.end = 'meta'; const bonus = Math.round((this.y-this.ay)/4)+(this.got===this.total?150:0); this.score += bonus; h.trophy('meta'); if (this.got === this.total && this.level >= 3) h.trophy('pleno'); if (!this.falls && this.level >= 5) h.trophy('limpio');
          for (const s of [-1,1]) fx.burst(this.x+s*90,this.len-60,{n:36,colors:['#ff5470','#ffb62e','#2fc0ac','#fff','#4f9bff'],speed:380,size:9,shape:'confetti',life:1.5,angle:-Math.PI/2-s*.3,spread:1.2});
          h.win({title:this.got===this.total?'¡Bajada perfecta!':'¡Has llegado abajo!', stats:[['Puertas',`${this.got} de ${this.total}`],['Trucos',this.tricks],['Caídas',this.falls],['Ventaja sobre la avalancha','+'+bonus]]});
        },
        after(dt){
          this.t += dt; if (this.end === 'meta'){ this.v *= Math.exp(-2*dt); this.ang += (1.15-this.ang)*Math.min(1,dt*4); this.dir += (this.ang*.7-this.dir)*dt*3; this.x += Math.sin(this.dir)*this.v*dt; this.y += Math.cos(this.dir)*this.v*dt; if (this.v > 60 && h.rnd() < dt*70) fx.burst(this.x-6,this.y,{n:2,colors:['#fff'],speed:130,size:9,shape:'dot',life:.4}) } else { this.ay += dt*320*Math.exp(-this.after0); this.after0 += dt*1.4 }
          this.track(dt);
        },
        hud(){ return [{k:'Puertas',v:`${this.got}/${this.total}`},{k:'Avalancha',p:this.end==='caught'?1:this.danger||0}] },
        bot(){ // apunta a la siguiente puerta con algo de anticipación y hace trucos si le da tiempo
          const g = this.gates[this.gi], rp = this.objs.find((o,i) => i>=this.i0 && o.k==='ramp' && o.y>this.y && o.y<this.y+260), ly = this.y+120; let tx = this.line(ly);
          if (rp) tx = lerp(rp.x,tx,.2); else if (g && g.y-this.y < 210) tx = lerp(g.x,this.line(g.y+80),clamp(1-(g.y-this.y)/90,0,.5));
          for (let i=this.i0;i<this.objs.length;i++){ const o = this.objs[i]; if (o.y > this.y+150) break; if (o.y > this.y+8 && o.r && !o.gone && o.k!=='snowman'){ const px = this.x+Math.tan(this.dir)*(o.y-this.y); if (Math.abs(px-o.x) < 30){ tx = o.x+(this.line(o.y)>o.x?64:-64); break } } }
          this.keyT = 9; this.aim = this.x+(tx-this.x)*1.25+Math.sin(this.t*2.1)*5;
          if (this.z > 0 && !this.trick && this.z+this.vz*(SPIN+.05)-320*(SPIN+.05)**2 > 0) h.press(this.jumpN%2?'action':this.x>0?'left':'right');
        },
        /* ---------- Dibujo ---------- */
        draw(c){
          const {W,H} = this, L = this.level, T = lugar(L), i5 = (L-1)%5, X = x => x-this.camx+W/2, y0 = this.y-this.sy()-this.z*.5, g0 = Math.floor((y0-40)/20)*20, Y = y => y-y0;
          const tx = -(((this.camx-W/2)%480)+480)%480, ty = -((y0%480)+480)%480; for (let x=tx-480;x<W+20;x+=480) for (let y=ty-480;y<H+20;y+=480) if (x+480 > -20 && y+480 > -20) sprite(c,'es-tapiz-'+i5,480,480,q => snowTile(q,T),x,y);
          // pista pisada
          const edge = (s,o) => { const p = []; for (let y=g0;y<=y0+H+50;y+=20) p.push([X(this.line(Math.max(0,y))+s*(HALF-14+o+Math.sin(y*.031+s)*9)),Y(y)]); return p };
          const band = (o,col) => poly(c,edge(-1,o).concat(edge(1,o).reverse()),col); band(12,alpha(T.soft,.9)); band(0,T.run);
          for (let k=-5;k<=5;k++){ const p = []; for (let y=g0;y<=y0+H+50;y+=20) p.push([X(this.line(Math.max(0,y))+k*27),Y(y)]); c.beginPath(); p.forEach((q,i) => i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])); c.lineWidth = 7; c.strokeStyle = alpha(T.cord,.5); c.stroke() }
          for (let i=Math.floor((y0-60)/190);i<(y0+H+60)/190;i++){ const yy = i*190+hash(i)*60, xx = this.line(Math.max(0,yy)); c.beginPath(); c.moveTo(X(xx-HALF+18),Y(yy)); c.quadraticCurveTo(X(xx),Y(yy+34),X(xx+HALF-18),Y(yy)); c.quadraticCurveTo(X(xx),Y(yy+56),X(xx-HALF+18),Y(yy)); c.fillStyle = alpha(T.soft,.55); c.fill() }
          // salida y meta
          if (y0 < 60){ this.banner(c,X(0),Y(8),'SALIDA','#2fa08a',118) }
          if (y0+H > this.len-60){ const ly = Y(this.len), lx = X(this.line(this.len)); for (let i=0;i<22;i++) for (let j=0;j<2;j++){ c.fillStyle = (i+j)%2?'#2b3350':'#ffffff'; c.fillRect(lx-154+i*14,ly+j*11-11,14,11) } }
          // huellas
          for (const s of [-5.5,5.5]){ c.beginPath(); let pen = false; for (const p of this.tracks){ if (p.o){ pen = false; continue } const x = X(p.x+Math.cos(p.a)*s), y = Y(p.y-Math.sin(p.a)*s*.7); if (pen) c.lineTo(x,y); else c.moveTo(x,y); pen = true } c.lineWidth = 3.6; c.lineCap = 'butt'; c.lineJoin = 'round'; c.strokeStyle = alpha(T.deep,.8); c.stroke() }
          if (T.night){ c.fillStyle = alpha('#0d1c38',.16); c.fillRect(-20,-20,W+40,H+40); const lx = X(this.x), ly = Y(this.y)-this.z; for (const [r,a] of [[150,.07],[100,.09],[58,.1]]) dot(c,lx+Math.sin(this.ang)*50,ly+58,r,alpha('#ffeab0',a)); }
          const list = []; for (let i=this.i0;i<this.objs.length;i++){ const o = this.objs[i]; if (o.y > y0+H+110) break; if (o.gone || o.y < y0-30 || Math.abs(o.x-this.camx) > W/2+60) continue;
            if (o.k==='ice'){ const x = X(o.x), y = Y(o.y); ell(c,x,y,o.w,o.w*.42,alpha('#7cc4dc',.75)); ell(c,x-3,y-2,o.w*.9,o.w*.35,alpha('#c4eef7',.85)); line(c,[[x-o.w*.5,y-4],[x-o.w*.1,y-9]],3,'#fff'); line(c,[[x+o.w*.1,y+6],[x+o.w*.45,y+1]],2.5,'#fff') } else if (o.k==='ramp'){ c.save(); c.translate(X(o.x),Y(o.y)); put(c,'ramp',0,L); c.restore() } else list.push(o) }
          for (const g of this.gates) if (g.y > y0-80 && g.y < y0+H+80) list.push({k:'g',y:g.y,g});
          list.push({k:'me',y:this.y+.1}); if (y0+H > this.len-200) list.push({k:'meta',y:this.len}); list.sort((a,b) => a.y-b.y);
          for (const o of list){
            if (o.k==='me') this.me(c,X(this.x),Y(this.y),T);
            else if (o.k==='g') this.gate(c,o.g,X(o.g.x),Y(o.g.y),T);
            else if (o.k==='meta') this.banner(c,X(this.line(this.len)),Y(this.len)-6,'META','#e33b57',154);
            else { c.save(); c.translate(X(o.x),Y(o.y)); if (o.s !== 1) c.scale(o.s,o.s); if (o.k==='tree' && Math.abs(o.x-this.x)<34 && o.y>this.y && o.y-this.y<80) c.globalAlpha = .55; put(c,o.k,o.v,L); c.restore() }
          }
          if (T.night) for (const g of this.gates) if (g.y > y0-80 && g.y < y0+H+80) for (const s of [-1,1]){ const x = X(g.x+s*g.hw), y = Y(g.y)-48, f = 1+Math.sin(this.t*13+g.i+s)*.12; dot(c,x,y,34*f,alpha('#ffa23c',.18)); dot(c,x,y,16*f,alpha('#ffc56b',.35)); poly(c,[[x-6,y+4],[x-3,y-5],[x,y-15*f],[x+4,y-5],[x+6,y+4]],'#ff8a2b'); poly(c,[[x-3,y+4],[x,y-7*f],[x+3,y+4]],'#ffe08a') }
          fx.draw(c); this.slide(c,X,Y,T);
          // sombras de nubes y copos por delante
          if (!T.storm && !T.night) for (let i=0;i<3;i++){ const x = ((hash(i)*900+this.t*14-this.camx)%(W+500)+W+500)%(W+500)-250, y = ((i*420-y0*.9)%(H+420)+H+420)%(H+420)-210; c.fillStyle = alpha(T.sh,.09); c.beginPath(); c.ellipse(x,y,130,44,0,0,TAU); c.ellipse(x+70,y+26,90,32,0,0,TAU); c.fill() }
          const n = T.storm?90:26, wind = T.storm?170:22; for (let i=0;i<n;i++){ const d = .5+hash(i)*1, x = ((hash(i+70)*W+this.t*wind*d-this.camx*d*.6)%(W+20)+W+20)%(W+20)-10, y = ((hash(i+30)*H+this.t*50*d-y0*d*.7)%(H+20)+H+20)%(H+20)-10; if (T.storm) line(c,[[x,y],[x-7*d,y-4*d]],2.2*d,alpha('#ffffff',.75)); else dot(c,x,y,2.3*d,alpha('#ffffff',T.night?.6:.9)) }
          // plano de la pista
          const px = W-17, py = H*.3, ph = H*.4; box(c,px-6,py-8,12,ph+16,6,alpha(T.sh,.35)); box(c,px-2.5,py,5,ph,2.5,alpha('#ffffff',.6)); const a = clamp(this.ay/this.len,0,1), m = clamp(this.y/this.len,0,1); box(c,px-2.5,py,5,Math.max(2,ph*a),2.5,'#8fb3cc'); dot(c,px,py+ph,5,'#e33b57'); dot(c,px,py+ph*m,7,'#fff'); dot(c,px,py+ph*m,5,'#ffb62e');
        },
        banner(c,x,y,s,col,w){ for (const q of [-1,1]){ ell(c,x+q*w+6,y+4,16,5,alpha('#2b4a6b',.25)); box(c,x+q*w-5,y-104,10,108,4,q<0?'#ffffff':'#ccd9e6'); for (let i=0;i<4;i++) box(c,x+q*w-5,y-92+i*26,10,12,0,col) } box(c,x-w-12,y-128,w*2+24,42,9,darken(col,.22)); box(c,x-w-12,y-132,w*2+24,40,9,col); box(c,x-w-6,y-128,w*2+12,8,4,lighten(col,.25)); text(c,s,x,y-111,{size:22}) },
        gate(c,g,x,y,T){
          const k = g.i%2 ? ['#7db6ff','#3b82e6','#245fb0'] : ['#ff8a9a','#f0405c','#b3243f'], hit = g.s===1 ? Math.max(0,1-(this.t-g.t)*1.8) : 0, w = Math.sin(this.t*4+g.i)*2, next = this.gates[this.gi]===g;
          if (next) line(c,[[x-g.hw,y],[x+g.hw,y]],3,alpha(k[1],.35+.25*Math.sin(this.t*7)));
          for (const s of [-1,1]){ const X = x+s*g.hw; ell(c,X+6,y+1,11,4,alpha(T.sh,.3)); c.save(); c.translate(X,y); c.rotate(Math.sin(hit*18)*hit*.35*s); box(c,-3,-46,6,48,3,k[2]); box(c,-3,-46,3.4,48,2,k[0]); c.beginPath(); c.moveTo(0,-46); c.quadraticCurveTo(s*14,-50+w,s*28,-44-w); c.lineTo(s*26,-22-w); c.quadraticCurveTo(s*13,-27+w,0,-23); c.closePath(); c.fillStyle = g.s<0?'#a9b4c2':k[1]; c.fill(); c.beginPath(); c.moveTo(s*2,-40); c.quadraticCurveTo(s*14,-44+w,s*27,-38-w); c.lineTo(s*26.5,-33-w); c.quadraticCurveTo(s*14,-39+w,s*2,-35); c.fillStyle = alpha('#ffffff',.75); c.fill(); c.restore() }
        },
        me(c,x,y,T){
          const q = clamp(1-this.z/260,.45,1); ell(c,x+7+this.z*.22,y+2+this.z*.06,21*q,8*q,alpha(T.sh,.4*q)); if (this.inv > 0 && this.fall <= 0 && Math.floor(this.inv*12)%2) return;
          const k = this.trick, s = 1+this.z*.0016; c.save(); c.translate(x,y-this.z); c.scale(s*1.12,s*1.12); if (this.fall > 0){ c.translate(0,-14); c.rotate(this.fall*this.fall*7); c.translate(0,14) } if (this.end === 'caught') c.globalAlpha = Math.max(0,1-this.after0);
          skier(c,{a:this.ang, lean:this.z>0?0:-(this.ang-this.dir)*.55+this.ang*.2, t:this.t, tuck:this.tuck, air:this.z>0||this.end==='meta', fall:this.fall>0||this.end==='caught', spin:k&&k.k==='spin'?ease.io(Math.min(1,k.p))*k.s:0, flip:k&&k.k==='flip'?ease.io(Math.min(1,k.p)):0}); c.restore();
          if (this.ice && this.z <= 0) line(c,[[x-14,y+8],[x-4,y+5]],2,'#fff');
        },
        slide(c,X,Y,T){
          const e = Y(this.ay), g = this.y-this.ay; if (e < -150) { if (g < GAP*.8) for (let i=0;i<5;i++){ const q = (this.t*.7+i*.21)%1; dot(c,hash(i+Math.floor(this.t*.7+i*.21)*7)*this.W,q*60-10,3+hash(i)*5,alpha('#ffffff',1-q)) } return }
          const W = this.W, t = this.t, rows = [[0,T.deep,34],[-26,T.soft,40],[-56,'#ffffff',46]];
          c.fillStyle = alpha(T.sh,.22); c.beginPath(); for (let i=-1;i<W/44+2;i++) c.ellipse(i*44,e+16+Math.sin(i*1.7+t*3)*10,38,22,0,0,TAU); c.fill();
          rows.forEach(([dy,col,r],k) => { c.fillStyle = col; c.beginPath(); c.rect(-20,-60,W+40,Math.max(0,e+dy+60-r*.4)); for (let i=-1;i<W/36+2;i++){ const x = i*36+k*13, y = e+dy-r*.5+Math.sin(i*2.1+k+t*(4+k))*9, q = r*(.75+hash(i+k*20)*.45)+Math.sin(t*6+i*1.3)*3; c.moveTo(x+q,y); c.arc(x,y,q,0,TAU) } c.fill() });
          for (let j=0;j<5;j++){ const y = e-105-j*62; if (y < -40) break; for (let i=-1;i<W/90+1;i++){ const x = i*90+(j%2)*45, q = 1+Math.sin(t*4+i+j)*.08; ell(c,x,y,44*q,15*q,alpha(T.soft,.8)); ell(c,x-3,y-7,43*q,14*q,'#ffffff') } }
          for (let i=0;i<Math.ceil(W/120);i++){ const x = i*120+hash(i)*80, y = e-46+Math.sin(t*5+i*2)*16; c.save(); c.translate(x,y); c.rotate(t*3+i); if (i%2){ box(c,-24,-6,48,12,5,'#7c5340'); box(c,-24,-6,48,5,3,'#a0705a') } else poly(c,[[-13,6],[-8,-12],[8,-11],[14,3],[3,12]],'#697184'); c.restore() }
        }
      };
    }
  });
})();
