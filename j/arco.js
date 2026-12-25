(() => {
  const {clamp, lerp, ease, mix, lighten, darken, alpha, text, rr, box, dot, poly, vgrad, sprite, TAU} = Arcade;
  const ell = (c,x,y,rx,ry,f,rot=0) => { c.beginPath(); c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),rot,0,TAU); c.fillStyle = f; c.fill() };
  const line = (c,pts,w,col) => { c.beginPath(); pts.forEach((p,i) => i ? c.lineTo(p[0],p[1]) : c.moveTo(p[0],p[1])); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke() };
  const hash = n => { const s = Math.sin(n*91.7+47.3)*43758.5453; return s-Math.floor(s) };
  const G = 430, VMIN = 210, VMAX = 830, PULL = 120, INK = '#3a2547';
  /* Luz del día: cielo (3), sol, montes (2), tierra clara/oscura, lavanda (3), hierba de primer plano */
  const DAY = [
    {sky:['#ffe3ae','#fff1cf','#ffe9d2'], sun:'#fffaf0', far:'#d9b8c9', mid:'#b79ac4', soil:'#e8c9a0', lav:['#a785dc','#8560c4','#6a48a6'], fg:'#4a3270', leaf:'#7da06a'},
    {sky:['#ff9f7a','#ffc79a','#ffe3b8'], sun:'#fff0c4', far:'#dd8f94', mid:'#a873a6', soil:'#dfa47c', lav:['#9a6fd0','#7a4fb4','#5e3994'], fg:'#40265f', leaf:'#6f8a5c'},
    {sky:['#5a3f78','#b7678c','#ffb08a'], sun:'#ffd9a0', far:'#8d5684', mid:'#6a4379', soil:'#a86f78', lav:['#7f5cc0','#6243a0','#4b3184'], fg:'#2f1d4a', leaf:'#4f6e5c'}];
  const NAMES = ['Primeras flechas','Brisa suave','La frutería','Diana en marcha','Fiesta de globos','Sube y baja','Ventolera','Macedonia al vuelo','Dianas aerostáticas','Gran fiesta'];
  const nameOf = n => NAMES[(n-1)%10]+(n > 10 ? ' '+(['','II','III','IV','V'][Math.floor((n-1)/10)]||'VI') : '');
  const FRUIT = {manzana:{r:15,c:'#e8412f',in:'#fff0cf',pts:25}, naranja:{r:14,c:'#ff9320',in:'#ffd27a',pts:25}, pera:{r:15,c:'#b9cf3a',in:'#fbf6d0',pts:25}, sandia:{r:20,c:'#2f9e58',in:'#ff5a5f',pts:20}};
  const BALL = ['#ff5d5d','#1fb5a6','#ff9d2e','#3f8fe0'];
  /* Qué blancos salen en cada nivel (se repite con más dificultad a partir del 11) */
  const PLAN = [
    ['caballete','caballete','fruta'], ['caballete','poste','globo'], ['fruta','fruta','poste','fruta'], ['carro','poste','fruta'], ['globo','globo','globo','globo','oro'],
    ['rail','rail','fruta'], ['poste','rail','carro','globo'], ['lanza','lanza','fruta','poste'], ['aero','aero','fruta','globo'], ['globo','globo','globo','aero','oro','globo']];

  function flecha(c, len=34, col='#e8412f'){ // punta en 0,0 mirando a la derecha
    line(c,[[-len,0],[-5,0]],2.6,'#7a4a26'); line(c,[[-len,-.7],[-5,-.7]],1,'#c98d55'); poly(c,[[1,0],[-8,-3.8],[-6,0],[-8,3.8]],'#5b6675'); poly(c,[[1,0],[-8,-3.8],[-6,0]],'#aab6c2');
    poly(c,[[-len+9,0],[-len+4,-5],[-len-4,-5],[-len,0]],col); poly(c,[[-len+9,0],[-len+4,5],[-len-4,5],[-len,0]],darken(col,.22));
  }
  function fruta(c, k, r){
    if (k==='sandia'){ dot(c,0,0,r,'#1f7a42'); dot(c,-1.5,-1.5,r-1.8,'#2f9e58'); c.save(); c.beginPath(); c.arc(0,0,r-1,0,TAU); c.clip(); for (const q of [-13,-4,6,15]) line(c,[[q,-r],[q-3,-r/3],[q+2,r/3],[q-1,r]],3,'#1c6a3a'); c.restore(); ell(c,-7,-9,5,3,alpha('#ffffff',.4),-.6); return }
    const f = FRUIT[k].c; if (k==='pera'){ dot(c,0,3,r*.92,darken(f,.18)); ell(c,0,-8,r*.55,r*.72,darken(f,.18)); dot(c,-1.5,2,r*.84,f); ell(c,-1.2,-8.5,r*.47,r*.66,f) } else { dot(c,0,0,r,darken(f,.2)); dot(c,-1.6,-1.6,r-2,f) }
    ell(c,-6,-6,4,2.6,alpha('#ffffff',.5),-.6); line(c,[[0,-r+2],[2,-r-6]],2.6,'#6b4226'); ell(c,7,-r-3,6,3,'#5fae4a',-.4); if (k==='naranja') for (let i=0;i<5;i++) dot(c,-3+hash(i)*11,1+hash(i+8)*9,.9,'#d9700c');
  }

  Arcade.add({
    id:'arco', name:'Tiro con arco', w:560, h:400, color:'#a06be8', world:'#6a48a6', cat:'deportes', levels:'libre', demoLevel:2,
    tagline:'Tensa, mide el viento y suelta: dianas, fruta y globos entre campos de lavanda.',
    how:[['Arrastra hacia atrás','Tensar y apuntar'],['Suelta','Disparar'],['↑ ↓ y mantener Espacio','Apuntar y tensar con teclado'],['El molino y la manga','Dicen cuánto viento hace']],
    levelNames:nameOf,
    trophies:[
      {id:'centro',name:'En todo el centro',desc:'Clava una flecha en el centro de una diana'},
      {id:'racha',name:'Pulso de hierro',desc:'Acierta 6 flechas seguidas'},
      {id:'brocheta',name:'Brocheta',desc:'Atraviesa dos blancos con la misma flecha'},
      {id:'sobra',name:'Carcaj medio lleno',desc:'Supera un nivel con 5 flechas o más sin usar'},
      {id:'fiesta',name:'Alma de la fiesta',desc:'Supera el nivel 10'}],
    song:{bpm:104, swing:.16, tracks:[
      {w:'triangle',v:.13,len:.8,seq:['D5 . F#5 A5 - F#5','E5 . G5 B5 - A5','F#5 - E5 D5 . A4','B4 . D5 E5 - .','D5 . F#5 A5 - B5','A5 . F#5 G5 - E5','F#5 . D5 E5 . C#5','D5 - - - . .',
        'B5 - A5 F#5 . D5','G5 - F#5 E5 . B4','A5 - G5 F#5 . E5','C#5 . E5 A4 - .','B4 . D5 F#5 - E5','G5 . F#5 E5 - D5','C#5 . E5 G5 . F#5','D5 - - - . .']},
      {w:'sine',v:.2,len:.9,seq:['D3 - . A3 - .','E3 - . B3 - .','D3 - . F#3 - .','G2 - . D3 - .','D3 - . A3 - .','B2 - . E3 - .','A2 - . E3 - .','D3 - . A2 - .','G2 - . D3 - .','E3 - . B2 - .','F#2 - . D3 - .','A2 - . E3 - .','B2 - . F#3 - .','E2 - . B2 - .','A2 - . C#3 - .','D3 - . A2 - .']},
      {w:'sawtooth',v:.022,len:.35,lp:1700,seq:['. . D4+F#4 . . D4+F#4','. . E4+G4 . . E4+G4','. . D4+F#4 . . A3+D4','. . B3+D4 . . B3+D4','. . D4+F#4 . . D4+F#4','. . E4+G4 . . E4+G4','. . C#4+E4 . . C#4+G4','. . D4+F#4 . . .']}],
      drums:{k:'x.....x.....',h:'..x..x..x..x',s:'......x.....'}},
    view:a => a < .85 ? {w:360, h:Math.round(clamp(360/a,560,790))} : {w:Math.round(clamp(400*a,480,760)), h:400},
    create(h, A){
      const fx = h.fx;
      return {
        get por(){ return this.W < this.H }, get gy(){ return this.H-(this.por ? Math.round(this.H*.17) : 58) }, get ax(){ return this.por ? 50 : 66 }, get ay(){ return this.gy-86 }, get top(){ return this.por ? 160 : 98 },
        start(L, carry){
          this.T = this.T||0; this.ar = []; this.tg = []; this.halves = []; this.pts = 0; this.combo = 0; this.bestC = carry ? this.bestC||0 : 0; this.shots = 0; this.hits = 0; this.a = .35; this.p = 0; this.aim = null; this.cool = 0; this.end = null; this.kick = 0; this.mood = 0; this.blink = 2; this.plan = null; this.wait = .5; this.shown = 0;
          const cyc = Math.floor((L-1)/10); this.hard = clamp((L-1)/14,0,1); this.day = DAY[Math.floor((L-1)/3)%3]; this.dk = Math.floor((L-1)/3)%3; this.left = 10+(L%5===0 ? 2 : 0); this.goal = Math.round(this.left*Math.min(36,L===1 ? 11 : L===2 ? 14 : 14+L*1.6)/5)*5;
          const list = [...PLAN[(L-1)%10]]; if (cyc > 0) list.push(h.pick(['rail','fruta','lanza','aero'])); this.n = list.length; list.forEach((m,i) => this.tg.push(this.make(m,i,i*.12)));
          this.wind = 0; this.windT = 0; this.newWind(); this.wind = this.windT; this.sway = 0;
        },
        newWind(){ const L = this.level, m = L===1 ? 0 : Math.min(150,24+L*11); this.windT = m ? (h.rnd()<.5?-1:1)*m*(.3+h.rnd()*.7) : 0 },
        make(m, i, late=0){
          const L = this.level, diana = !/fruta|lanza|globo|oro/.test(m), u = clamp((i+.5)/this.n+(h.rnd()-.5)*.55/this.n,.04,.97), T = this.T||0;
          const t = {m, i, k:diana ? 'diana' : m==='globo'||m==='oro' ? 'globo' : 'fruta', u, v:0, amp:0, per:4, ph:h.rnd()*TAU, r:diana ? lerp(33,22,this.hard) : 15, n:0, born:T+late, dead:0, wob:0};
          if (m==='poste') t.v = .12+h.rnd()*(.25+this.hard*.25);
          if (m==='fruta'){ t.v = .06+h.rnd()*.38; t.f = h.pick(['manzana','naranja','pera']) }
          if (m==='rail'){ t.v = .3+h.rnd()*.08; t.amp = .2; t.per = lerp(5.4,3.2,this.hard) }
          if (m==='carro'){ t.amp = .13; t.per = lerp(6.4,3.8,this.hard) }
          if (m==='aero'){ t.v = .34+h.rnd()*.2; t.amp = .06; t.per = 6 }
          if (m==='lanza'){ t.f = h.pick(['sandia','naranja','manzana']); t.per = lerp(3.3,2.7,this.hard); t.v = .4+h.rnd()*.25; t.born += h.rnd()*1.2 }
          if (t.k==='globo'){ t.per = lerp(9.5,6.2,this.hard)*(.85+h.rnd()*.35); t.r = m==='oro' ? 16 : 18; t.col = m==='oro' ? '#ffc62e' : BALL[(i+L)%4]; t.born += h.rnd()*2.4 }
          if (t.f) t.r = FRUIT[t.f].r; return t;
        },
        // Posición de un blanco en el instante T (el robot también la usa para adelantarse)
        at(t, T){
          const x0 = this.por ? 160 : 220, x1 = this.W-38, gy = this.gy, room = Math.min(470,gy-this.top); let x = lerp(x0,x1,t.u), y = gy-t.r-14-t.v*room, on = T >= t.born; const w = Math.sin(T*TAU/t.per+t.ph);
          if (t.m==='rail') y -= w*t.amp*room; if (t.m==='carro') x = clamp(x+w*t.amp*(x1-x0),x0,x1); if (t.m==='aero'){ x = clamp(x+w*t.amp*(x1-x0),x0,x1); y += Math.sin(T*1.7+t.ph)*7 }
          if (t.k==='globo'){ const q = (T-t.born)/t.per; y = gy+26-q*(gy+10); x += Math.sin(T*1.4+t.ph)*9; on = q > 0 && q < 1 }
          if (t.m==='lanza'){ const q = ((T-t.born)%t.per)/2.1; on = T >= t.born && q < 1; y = gy+16-4*q*(1-q)*t.v*room*1.25; x += (q-.5)*46 }
          return [x,y,on];
        },
        muzzle(a){ return [this.ax+Math.cos(a)*34, this.ay-Math.sin(a)*34] },
        vel(a, p){ const v = lerp(VMIN,VMAX,p); return [Math.cos(a)*v,-Math.sin(a)*v] },

        /* ---------- Disparo y mandos ---------- */
        fire(){
          const p = this.p; this.aim = null; if (p < .1 || this.left <= 0 || this.cool > 0 || this.end){ this.p = 0; return } const [x,y] = this.muzzle(this.a), [vx,vy] = this.vel(this.a,p); this.ar.push({x,y,vx,vy,a:-this.a,got:0,wob:0,tr:[]}); this.left--; this.shots++; this.p = 0; this.cool = .42; this.kick = 1;
          h.noise({f:900,to:3200,d:.16,v:.22}); h.tone({f:180+p*120,to:90,d:.16,w:'triangle',v:.3}); h.buzz(12);
        },
        pointer(e){
          if (e.type==='down'){ if (!this.aim && !this.end && this.left > 0) this.aim = {id:e.id, x0:e.x, y0:e.y, x:e.x, y:e.y} }
          else if (this.aim && !this.aim.key && e.id===this.aim.id){ if (e.type==='move') this.drag(e.x,e.y); else if (e.type==='up'){ this.drag(e.x,e.y); this.fire() } }
        },
        drag(x, y){ const m = this.aim, dx = m.x0-x, dy = y-m.y0, d = Math.hypot(dx,dy), o = this.p; m.x = x; m.y = y; if (d > 6) this.a = clamp(Math.atan2(dy,Math.max(dx,.01)),-.35,1.48); this.p = clamp((d-8)/PULL,0,1); if (Math.floor(o*7)!==Math.floor(this.p*7)) h.sfx('tick',{pitch:.4+this.p*.4}) },
        input(a){ if (a==='action' && !this.aim && !this.end && this.left > 0) this.aim = {key:1} },
        keys(dt){
          const H = h.held, k = (H.has('up')||H.has('left')?1:0)-(H.has('down')||H.has('right')?1:0); this.kv = k ? Math.min(1,(this.kv||0)+dt*1.6) : 0; if (k) this.a = clamp(this.a+k*dt*lerp(.25,1.3,this.kv),-.35,1.48);
          if (this.aim){ if (this.aim.key){ if (H.has('action')) this.p = Math.min(1,this.p+dt*.75); else this.fire() } else if (!H.has('ptr')){ this.aim = null; this.p = 0 } }
        },
        bot(dt){
          if (this.end || this.left <= 0) return; if (this.ar.some(a => !a.stuck)){ this.plan = null; this.wait = .25; return } this.wait -= dt; if (this.wait > 0) return;
          if (!this.plan){ // busca el blanco más seguro para dentro de 0,8 s
            let best = null; const D = .8, wind = this.windT; for (const p of [.62,.8,.96]) for (let a=-.1;a<1.3;a+=.022){ let [x,y] = this.muzzle(a), [vx,vy] = this.vel(a,p), t = 0; for (;t<2.4 && y<this.gy && x<this.W+20;t+=.02){ const px = x, py = y; vx += wind*.02; vy += G*.02; x += vx*.02; y += vy*.02;
              for (const g of this.tg){ if (g.dead) continue; const [gx,gy,on] = this.at(g,this.T+D+t+.01); if (!on || gy > this.gy) continue; const val = g.k==='diana' ? 40 : g.m==='oro' ? 45 : 25; let q = 9; if (g.k==='diana'){ if (px <= gx && x > gx) q = Math.abs(py+(y-py)*(gx-px)/(x-px)-gy)/g.r } else q = Math.hypot(x-gx,y-gy)/g.r; if (q < .8){ const s = val*(1-q*.7)-t*4; if (!best || s > best.s) best = {s,a,p} } } } }
            if (!best){ this.wait = .2; return } const e = (h.rnd()+h.rnd()-1)*.024; this.plan = {a:best.a+e, p:best.p, a0:this.a, t:0, D} }
          const m = this.plan; m.t += dt; const q = clamp(m.t/(m.D-.15),0,1); this.aim = this.aim||{key:2}; this.a = lerp(m.a0,m.a,ease.io(q)); this.p = m.p*ease.out(q); if (m.t >= m.D){ this.a = m.a; this.p = m.p; this.plan = null; this.wait = .35; this.fire() }
        },

        /* ---------- Aciertos ---------- */
        gain(n, x, y, a, big){
          this.combo++; this.bestC = Math.max(this.bestC,this.combo); a.got++; const b = Math.min(20,(this.combo-1)*5), v = n+b; this.pts += v; this.score += v; this.hits++; this.mood = 1; fx.text(clamp(x,40,this.W-40),y-26,'+'+v,{color:big ? '#ffe25a' : '#fff',size:big ? 24 : 18,stroke:INK}); if (this.combo===6) h.trophy('racha'); if (a.got===2){ h.trophy('brocheta'); fx.text(this.W/2,this.top,'¡Brocheta!',{color:'#ffe25a',size:22,stroke:INK,life:1.2}) }
          if (this.combo > 1) h.tone({f:520*1.06**Math.min(12,this.combo*2),d:.12,w:'triangle',v:.14,at:.06});
        },
        strike(t, a, x, y, d){
          const [tx,ty] = this.at(t,this.T);
          if (t.k==='diana'){ const pts = d < .27 ? 50 : d < .62 ? 30 : 15; a.stuck = t; a.dx = -1.5; a.dy = y-ty; a.wob = 1; t.n++; t.wob = 1; t.hy = (y-ty)/t.r; this.gain(pts,x,y,a,pts===50); h.sfx('drop',{pitch:1.5}); h.noise({f:700,d:.08,v:.3}); fx.burst(x,y,{n:8,colors:['#f2d38a','#d9ad5a','#fff3cf'],speed:130,size:5,angle:Math.PI,spread:1.8});
            if (pts===50){ h.trophy('centro'); fx.ring(x,y,{color:'#ffe25a',r:44,width:7}); fx.shake(4); fx.stop(60); h.sfx('coin'); h.buzz(25) } if (t.n >= 2) t.dead = this.T+.5; return }
          a.vx *= .96; if (t.k==='globo'){ const gold = t.m==='oro'; this.gain(gold ? 40 : 25,tx,ty,a,gold); h.sfx('pop',{pitch:gold ? 1.4 : 1}); h.noise({f:2600,d:.07,v:.3}); fx.burst(tx,ty,{n:14,colors:[t.col,lighten(t.col,.35),darken(t.col,.2)],speed:230,size:8,life:.5}); fx.ring(tx,ty,{color:'#fff',r:32,width:4}); if (gold){ this.left++; h.sfx('power'); fx.text(tx,ty+10,'+1 flecha',{color:'#fff',size:13,stroke:INK,life:1.2}) } }
          else { const f = FRUIT[t.f]; this.gain(f.pts,tx,ty,a); h.sfx('eat'); h.noise({f:1200,to:500,d:.12,v:.3}); fx.burst(tx,ty,{n:14,colors:[f.in,f.c,lighten(f.c,.3)],speed:200,size:6,shape:'dot'}); for (const s of [-1,1]) this.halves.push({x:tx,y:ty,vx:a.vx*.12+s*60,vy:-150-s*30,r:f.r,s,c:f.c,i:f.in,w:s*5,a:0}) }
          t.dead = this.T; t.gone = 1;
        },
        anim(dt){
          this.T += dt; const T = this.T; this.wind = lerp(this.wind,this.windT,Math.min(1,dt*2.4)); this.sway += dt*(1+this.wind/60); this.blades = (this.blades||0)+dt*(this.wind/38+(Math.abs(this.wind) < 5 ? .12 : 0)); this.kick = Math.max(0,this.kick-dt*4); this.mood *= Math.exp(-1.1*dt); this.cool = Math.max(0,this.cool-dt); this.blink -= dt; if (this.blink < -.12) this.blink = 1.6+hash(T)*3; this.shown = lerp(this.shown,this.pts,Math.min(1,dt*8));
          for (const q of this.halves){ q.vy += 620*dt; q.x += q.vx*dt; q.y += q.vy*dt; q.a += q.w*dt } this.halves = this.halves.filter(q => q.y < this.H+40);
          for (const t of this.tg) t.wob = Math.max(0,t.wob-dt*1.6);
          for (const a of this.ar){ a.wob = Math.max(0,a.wob-dt*2.2); if (a.stuck) continue; const px = a.x, py = a.y; a.vx += this.wind*dt; a.vy += G*dt; a.x += a.vx*dt; a.y += a.vy*dt; a.a = Math.atan2(a.vy,a.vx); a.tr.push([a.x,a.y]); if (a.tr.length > 16) a.tr.shift();
            for (const t of this.tg){ if (t.dead || a.stuck) continue; const [x,y,on] = this.at(t,T); if (!on) continue; if (t.k==='diana'){ if (px <= x+2 && a.x >= x-2 && a.vx > 0){ const yy = a.x===px ? a.y : clamp(py+(a.y-py)*(x-px)/(a.x-px),Math.min(py,a.y),Math.max(py,a.y)), d = Math.abs(yy-y)/t.r; if (d <= 1.02) this.strike(t,a,x,yy,d) } }
              else { const l2 = (a.x-px)**2+(a.y-py)**2||1, q = clamp(((x-px)*(a.x-px)+(y-py)*(a.y-py))/l2,0,1); if (Math.hypot(px+(a.x-px)*q-x,py+(a.y-py)*q-y) < t.r+3) this.strike(t,a,x,y,0) } }
            if (!a.stuck && a.y > this.gy+4+hash(Math.floor(a.x))*10 && a.vy > 0){ a.stuck = 'suelo'; a.wob = 1; a.tr.length = 0; h.sfx('drop',{pitch:.9}); fx.burst(a.x,a.y,{n:7,colors:[this.day.lav[0],this.day.soil,this.day.lav[2]],speed:110,size:5,angle:-Math.PI/2,spread:1.6}); this.miss(a) }
            else if (!a.stuck && (a.x > this.W+70 || a.x < -70)){ a.out = 1; this.miss(a) } }
          this.ar = this.ar.filter(a => !a.out && !(a.stuck && a.stuck.k && a.stuck.drop)); const g = this.ar.filter(a => a.stuck==='suelo'); if (g.length > 12) g[0].out = 1;
          this.tg = this.tg.map(t => { if (t.k==='globo' && !t.dead && T > t.born+t.per) return this.make(t.m,t.i,.3); if (t.dead && T > t.dead+(t.gone ? .9 : .55)){ t.drop = 1; const m = t.m==='oro' && this.level%5 ? 'globo' : t.m; return this.make(m,t.i,.25) } return t });
          this.ar = this.ar.filter(a => !(a.stuck && a.stuck.drop));
        },
        miss(a){ if (a.got) return; this.combo = 0; h.sfx('move',{pitch:.7}) },
        update(dt){
          if (!h.demo) this.keys(dt); const fly = this.ar.length ? this.ar.some(a => !a.stuck) : false; this.anim(dt); const now = this.ar.some(a => !a.stuck); if (fly && !now) this.newWind();
          if (!this.end && this.pts >= this.goal){ this.end = {w:1,t:.85}; this.aim = null; this.p = 0; h.sfx('clear'); fx.burst(this.W/2,this.H*.3,{n:50,colors:[...BALL,'#ffe25a','#fff'],shape:'confetti',speed:360,size:9,life:1.5}) }
          else if (!this.end && this.left <= 0 && !now) this.end = {w:0,t:.8};
          if (this.end){ if (!this.end.w && this.pts >= this.goal){ this.end = null; return } this.end.t -= dt; if (this.end.t <= 0) this.finish() }
        },
        finish(){
          const st = [['Puntos del nivel',`${this.pts} de ${this.goal}`],['Aciertos',`${this.hits} de ${this.shots}`],['Mejor racha',this.bestC]];
          if (this.end.w){ const b = this.left*10; this.score += b; if (this.left >= 5) h.trophy('sobra'); if (this.level >= 10) h.trophy('fiesta'); h.win({title:'¡Buen pulso!',text:b ? `Te sobran flechas: +${b} puntos.` : 'Con la última flecha, por los pelos.',stats:st}) }
          else { h.sfx('lose'); h.over({title:'Carcaj vacío',text:`Te han faltado ${this.goal-this.pts} puntos. Fíjate en el molino antes de soltar.`,stats:st}) }
        },
        after(dt){ this.anim(dt) },
        hud(){ return [{k:'Flechas',v:this.left},{k:'Objetivo',v:`${this.pts}/${this.goal}`}] },

        /* ---------- Dibujo ---------- */
        backdrop(c){
          const W = this.W, H = this.H, d = this.day, gy = this.gy, hy = gy-(this.por ? 120 : 74); c.fillStyle = vgrad(c,0,hy,...d.sky); c.fillRect(0,0,W,H);
          const sx = W*.74, sy = hy-(this.por ? 170 : 104); for (const [r,a] of [[92,.16],[66,.24]]) dot(c,sx,sy,r,alpha(d.sun,a)); dot(c,sx,sy,42,d.sun);
          const ridge = (y,amp,s,col,lt) => { const p = [[0,H]], q = []; for (let x=0;x<=W+20;x+=20){ const v = y-Math.abs(Math.sin(x*.011+s))*amp-Math.sin(x*.037+s*2)*amp*.16; p.push([x,v]); q.push([x,v]) } p.push([W+20,H]); poly(c,p,col); c.save(); poly(c,p); c.clip(); c.translate(-9,9); poly(c,[...q,[W+40,H],[0,H]],lt); c.restore() };
          ridge(hy-8,this.por ? 110 : 64,1.2,lighten(d.far,.2),d.far); ridge(hy+2,this.por ? 58 : 34,3.4,lighten(d.mid,.16),d.mid);
          // pueblo en la loma
          for (let i=0;i<6;i++){ const x = W*.36+i*15, w = 14, q = 12+hash(i+3)*10, y = hy-3-(i===2 ? 14 : 0); c.fillStyle = mix('#fff0d8',d.mid,.28); c.fillRect(x,y-q,w,q+18); c.fillStyle = mix('#e0b890',d.mid,.4); c.fillRect(x+w*.65,y-q,w*.35,q+18); poly(c,[[x-2,y-q],[x+w/2,y-q-(i===2?17:7)],[x+w+2,y-q]],mix('#d8603f',d.mid,.3)); c.fillStyle = mix('#6b4a6e',d.mid,.2); c.fillRect(x+4,y-q+5,3,4) }
          // campo de lavanda en hileras que huyen hacia el horizonte
          c.fillStyle = d.soil; c.fillRect(0,hy+6,W,H); const vx = W*.56, rows = 13; for (let i=-rows;i<=rows;i++){ const bx = vx+i*66, bw = 44; poly(c,[[vx+i*9-1.5,hy+6],[vx+i*9+3.5,hy+6],[bx+bw,gy+40],[bx,gy+40]],d.lav[1]); poly(c,[[vx+i*9-1.5,hy+6],[vx+i*9+1,hy+6],[bx+bw*.42,gy+40],[bx,gy+40]],d.lav[0]);
            for (let k=0;k<13;k++){ const z = (k/12)**1.7, y = lerp(hy+8,gy+34,z), x = lerp(vx+i*9,bx+bw/2,(y-hy-6)/(gy+34-hy)), r = 1.4+z*10; if (x < -20 || x > W+20) continue; ell(c,x-r*.7,y,r*.8,r*.62,d.lav[0]); ell(c,x+r*.8,y+1,r*.8,r*.6,d.lav[2]); ell(c,x,y-r*.3,r*.8,r*.6,d.lav[1]) } }
          for (const [x,s] of [[W*.12,1],[W*.17,.8],[W*.94,1.1]]){ const y = hy+14; ell(c,x+6,y,13*s,3*s,alpha(d.lav[2],.5)); c.beginPath(); c.moveTo(x-7*s,y); c.quadraticCurveTo(x-11*s,y-34*s,x,y-64*s); c.quadraticCurveTo(x+11*s,y-34*s,x+7*s,y); c.fillStyle = mix(d.leaf,'#2e4a4a',.45); c.fill(); c.beginPath(); c.moveTo(x-6*s,y-2); c.quadraticCurveTo(x-9*s,y-34*s,x,y-62*s); c.quadraticCurveTo(x+2,y-30*s,x,y-2); c.fillStyle = mix(d.leaf,'#4b7a5c',.3); c.fill() }
          c.fillStyle = mix(d.lav[2],d.fg,.35); c.fillRect(0,gy+18,W,H); for (let y=gy+26,l=0;y<H+10;y+=11,l++) for (let x=-6;x<W+12;x+=12){ const q = x+(l%2)*6, f = mix(d.lav[2],d.fg,clamp(.1+l*.06,0,.6)); for (let k=0;k<3;k++) ell(c,q+hash(x+l*7)*3,y-k*4.6+hash(x*3+l)*4,4.6-k*.8,3.6,k%2 ? f : lighten(f,.1)) } c.fillStyle = mix(d.soil,d.lav[2],.25); rr(c,-20,gy-3,W+40,26,10); c.fill(); c.fillStyle = mix(d.soil,'#ffffff',.22); c.fillRect(0,gy-3,W,5); for (let i=0;i<W/17;i++) ell(c,hash(i)*W,gy+6+hash(i+40)*12,3+hash(i+9)*5,1.6,mix(d.soil,d.lav[2],.5));
        },
        mill(c){ const x = this.W*(this.por ? .2 : .29), y = this.gy-(this.por ? 104 : 64), d = this.day, w = mix('#fff4e0',d.mid,.12); ell(c,x+8,y+4,28,5,alpha(d.lav[2],.5)); poly(c,[[x-15,y+4],[x-10,y-44],[x+10,y-44],[x+15,y+4]],w); poly(c,[[x+3,y+4],[x+2,y-44],[x+10,y-44],[x+15,y+4]],mix(w,d.mid,.4)); poly(c,[[x-13,y-43],[x,y-60],[x+13,y-43]],'#d8553c'); poly(c,[[x+1,y-43],[x,y-60],[x+13,y-43]],'#a83d30'); box(c,x-4,y-9,8,13,4,'#6b4a6e'); dot(c,x-1,y-27,3.4,'#6b4a6e');
          c.save(); c.translate(x,y-43); c.rotate(this.blades||0); for (let i=0;i<4;i++){ c.rotate(TAU/4); line(c,[[0,0],[0,-37]],2.2,'#7a4a36'); box(c,1,-37,9,26,1.5,'#fffaf0'); c.fillStyle = '#e5cdb2'; c.fillRect(1,-24,9,1.6); c.fillRect(1,-31,9,1.6) } dot(c,0,0,3.6,'#7a4a36'); c.restore() },
        sock(c){ // manga de viento con cartel
          const x = this.W/2, y = this.por ? 60 : 34, k = clamp(Math.abs(this.wind)/150,0,1), s = this.wind < 0 ? -1 : 1, lv = Math.abs(this.windT) < 12 ? 0 : Math.ceil(Math.abs(this.windT)/50); box(c,x-52,y-17,104,40,11,alpha(INK,.3)); box(c,x-52,y-20,104,40,11,'#fff6e2'); box(c,x-52,y+13,104,7,5,'#e6d2b0');
          line(c,[[x,y-13],[x,y+11]],3,'#7a4a36'); dot(c,x,y-13,2.8,'#d8553c'); let px = x, py = y-9, ang = lerp(1.35,.06,Math.min(1,k*1.5)); for (let i=0;i<5;i++){ const a = ang+Math.sin(this.T*(5+k*8)-i*.9)*.12*(1+k), L = 7.2, nx = px+Math.cos(a)*L*s, ny = py+Math.sin(a)*L, w = 5.4-i*.55; poly(c,[[px-Math.sin(a)*w*s,py+Math.cos(a)*w],[px+Math.sin(a)*w*s,py-Math.cos(a)*w],[nx+Math.sin(a)*(w-.5)*s,ny-Math.cos(a)*(w-.5)],[nx-Math.sin(a)*(w-.5)*s,ny+Math.cos(a)*(w-.5)]],i%2 ? '#ffcf9a' : '#ff7a3a'); px = nx; py = ny }
          text(c,lv ? 'Viento' : 'Calma',x-s*28,y-7,{size:11,color:INK,body:true,weight:800}); for (let i=0;i<3;i++){ const q = x-s*28+(i-1)*11*s; poly(c,[[q-3*s,y+1],[q+4*s,y+6],[q-3*s,y+11]],i < lv ? '#ff7a3a' : '#e0cfb4') }
        },
        target(c, t){
          let [x,y,on] = this.at(t,this.T); if (!on && t.m!=='lanza') return; const T = this.T, gy = this.gy, age = clamp((T-t.born)/.4,0,1), gone = t.dead && T > t.dead, q = gone ? clamp((T-t.dead)/.5,0,1) : 0;
          if (t.m==='lanza'){ const bx = lerp(this.por?160:220,this.W-38,t.u)-23, k = clamp(1-((T-t.born)%t.per)/.3,0,1); box(c,bx-17,gy-14,34,18,4,'#8a5630'); box(c,bx-17,gy-14,34,7,3,'#b67a45'); c.save(); c.translate(bx,gy-14); c.rotate(-.5+k*.9); box(c,-20,-4,26,5,2.5,'#6b4226'); c.restore(); if (!on || gone) return; c.save(); c.translate(x,y); c.rotate(T*2); fruta(c,t.f,t.r); c.restore(); return }
          if (t.k==='globo'){ if (gone) return; const s = Math.sin(T*2+t.ph)*2; c.beginPath(); c.moveTo(x,y+t.r+4); c.quadraticCurveTo(x+6+s,y+t.r+16,x-2+s,y+t.r+30); c.lineWidth = 1.6; c.strokeStyle = alpha(INK,.6); c.stroke(); poly(c,[[x-4,y+t.r+6],[x,y+t.r-2],[x+4,y+t.r+6]],darken(t.col,.25)); ell(c,x,y,t.r*.92,t.r*1.1,darken(t.col,.2)); ell(c,x-1.6,y-1.8,t.r*.8,t.r*.97,t.col); ell(c,x-6,y-8,3.4,5.4,alpha('#ffffff',.55),.5); if (t.m==='oro'){ c.save(); c.translate(x,y); c.beginPath(); for (let i=0;i<10;i++){ const a = i*Math.PI/5-Math.PI/2, r = i%2?3.2:7.4; c.lineTo(Math.cos(a)*r,Math.sin(a)*r) } c.fillStyle = '#fff6cf'; c.fill(); c.restore() } return }
          const up = ease.back(age), post = (h0,w=7) => { ell(c,x+6,gy+4,15,3.4,alpha(this.day.fg,.35)); box(c,x-w/2,y+h0,w,Math.max(2,gy-y-h0+4),2,'#7a4a2c'); box(c,x-w/2,y+h0,w*.45,Math.max(2,gy-y-h0+2),1.5,'#b57a48') };
          if (t.k==='fruta'){ post(t.r-1,8); box(c,x-13,y+t.r-3,26,6,3,'#8a5630'); box(c,x-13,y+t.r-3,26,3,1.5,'#c08a55'); if (gone) return; c.save(); c.translate(x,y+t.r-2); c.scale(up,up); c.translate(0,-t.r+2); fruta(c,t.f,t.r); c.restore(); return }
          // dianas: soporte según el tipo y disco de paja visto de medio lado
          const r = t.r, drop = q*q*(gy-y+30); if (t.m==='caballete'){ ell(c,x+8,gy+4,26,4,alpha(this.day.fg,.35)); line(c,[[x+7,y-r*.7],[x+22,gy+3]],5,'#6b4226'); line(c,[[x-1,y-r*.5],[x-10,gy+3]],5,'#9a6236'); line(c,[[x+4,y-r*.5],[x+6,gy+3]],5,'#7a4a2c') }
          else if (t.m==='poste') post(4,8); else if (t.m==='rail'){ const [,y0] = this.at({...t,amp:0},T), room = Math.min(470,gy-this.top), a = t.amp*room+8; ell(c,x+12,gy+4,18,3.6,alpha(this.day.fg,.35)); box(c,x+4,y0-a,9,gy-y0+a+4,3,'#6b4226'); box(c,x+4,y0-a,4,gy-y0+a+2,2,'#a86e40'); for (const s of [-1,1]) box(c,x,y0+s*a-3,17,6,3,'#4a3040'); box(c,x+1,y-8,15,16,4,'#e8a030'); box(c,x+1,y-8,15,6,3,'#ffc862') }
          else if (t.m==='carro'){ ell(c,x+3,gy+5,27,4,alpha(this.day.fg,.4)); box(c,x-22,gy-14,46,10,4,'#a8402f'); box(c,x-22,gy-14,46,5,3,'#dc6248'); for (const s of [-13,15]){ dot(c,x+s,gy-2,7,'#4a3040'); dot(c,x+s,gy-2,3,'#e8c088'); const a = x*.14; line(c,[[x+s-Math.cos(a)*5,gy-2-Math.sin(a)*5],[x+s+Math.cos(a)*5,gy-2+Math.sin(a)*5]],1.4,'#e8c088') } }
          else if (t.m==='aero'){ const by = y-r-46; line(c,[[x-8,by+20],[x-2,y-r+4]],1.8,'#6b4226'); line(c,[[x+12,by+20],[x+6,y-r+4]],1.8,'#6b4226'); ell(c,x+2,by,25,28,'#c8472f'); c.save(); c.beginPath(); c.ellipse(x+2,by,25,28,0,0,TAU); c.clip(); for (let i=-2;i<3;i++) ell(c,x+2+i*13,by-2,6.4,34,i%2 ? '#ff9d2e' : '#ff6a4a'); ell(c,x-9,by-12,7,10,alpha('#ffffff',.3),.5); c.restore(); box(c,x-6,by+24,16,5,2,'#8a5630') }
          c.save(); c.translate(x,y+drop); c.rotate(Math.sin(t.wob*18)*t.wob*.07+(gone ? q*.9 : 0)); c.scale(up*(1-q*.3),up*(1-q*.3)); const w = .42;
          ell(c,7,0,r*w,r,'#a5793a'); c.fillStyle = '#a5793a'; c.fillRect(0,-r,7,r*2); for (let i=-3;i<4;i++) line(c,[[r*w*.8+1,i*r*.25],[r*w*.8+5,i*r*.25]],1.2,'#7e5a28'); ell(c,0,0,r*w,r,'#e9c987'); for (const [k,f] of [[.9,'#fff8e8'],[.62,'#3f8fe0'],[.44,'#fff8e8'],[.27,'#e8412f']]) ell(c,0,0,r*w*k,r*k,f); ell(c,-r*w*.4,-r*.55,r*.09,r*.18,alpha('#ffffff',.6),.3); c.restore();
        },
        arrows(c, front){ for (const a of this.ar){ let x = a.x, y = a.y, k = a.a; if (a.stuck && a.stuck.k){ const [tx,ty] = this.at(a.stuck,this.T); if (this.T > (a.stuck.dead||1e9)) continue; x = tx+a.dx+5; y = ty+a.dy } if (a.tr.length > 1 && !a.stuck){ const n = a.tr.length; for (let i=1;i<n;i++) line(c,[a.tr[i-1],a.tr[i]],1+i/n*3,alpha('#ffffff',.42*i/n)) } c.save(); c.translate(x,y); c.rotate(k+Math.sin(a.wob*34)*a.wob*.1); flecha(c); c.restore() } },
        archer(c){
          const x = this.ax, gy = this.gy, py = gy-44, sy = this.ay, a = this.a, p = this.p, T = this.T, br = Math.sin(T*2.2)*.8, w = this.wind/150, hop = this.mood > .5 ? -Math.abs(Math.sin(T*10))*4*this.mood : 0;
          // tarima
          ell(c,x+6,gy+5,46,6,alpha(this.day.fg,.4)); for (const s of [-26,22]){ box(c,x+s,py+6,8,48,2,'#6b4226'); box(c,x+s,py+6,3.4,46,1.5,'#a86e40') } line(c,[[x-22,gy],[x+26,py+12]],4,'#7e4f2e'); box(c,x-36,py,72,10,4,'#7e4f2e'); box(c,x-36,py,72,6,3,'#c08a55'); for (const s of [-18,2,20]) c.fillStyle = alpha('#6b4226',.4), c.fillRect(x+s,py,1.6,6);
          c.save(); c.translate(x,hop);
          for (const [s,f] of [[-9,'#4a2c52'],[5,'#5e3a66']]){ box(c,s,py-22,8,20,3,f); box(c,s-1,py-7,13,8,3.4,'#8a3f2c'); box(c,s-1,py-7,13,4,2,'#b85a3c') }
          // carcaj
          c.save(); c.translate(-11,sy+10); c.rotate(-.35); for (let i=0;i<Math.min(5,this.left);i++){ const q = -5+i*2.7; line(c,[[q,-14],[q,-24]],1.6,'#c98d55'); poly(c,[[q-2.4,-22],[q,-27],[q+2.4,-22],[q+2.4,-17],[q-2.4,-17]],i%2 ? '#e8412f' : '#ffc62e') } box(c,-7.5,-16,15,30,5,'#8a4a2c'); box(c,-7.5,-16,7,30,4,'#b86a40'); box(c,-8.5,-17,17,5,2,'#f2c46a'); c.restore();
          c.beginPath(); c.moveTo(-11,sy-2+br); c.quadraticCurveTo(0,sy-9+br,10,sy-2+br); c.lineTo(14,py-15); c.quadraticCurveTo(0,py-10,-15,py-15); c.closePath(); c.fillStyle = '#146e68'; c.fill(); c.beginPath(); c.moveTo(-10,sy-1+br); c.quadraticCurveTo(-2,sy-8+br,4,sy-4+br); c.lineTo(5,py-13); c.quadraticCurveTo(-6,py-12,-14,py-16); c.closePath(); c.fillStyle = '#22a097'; c.fill(); box(c,-14,py-25,28,5,2,'#f2c46a');
          // pañuelo al viento
          c.beginPath(); c.moveTo(-4,sy-6); for (let i=1;i<=5;i++) c.lineTo(-4+(w*30-4)*i/5,sy-5+i*3.6*(1-Math.abs(w)*.8)+Math.sin(T*8-i)*2); for (let i=5;i>=1;i--) c.lineTo(-4+(w*30-4)*i/5,sy+1+i*3.6*(1-Math.abs(w)*.8)+Math.sin(T*8-i)*2); c.closePath(); c.fillStyle = '#e8412f'; c.fill(); box(c,-9,sy-9+br,18,7,3,'#ff6a4a');
          const sk = '#e2a273', back = p*17, A = -a, kick = this.kick*4, bx = Math.cos(A), by = Math.sin(A), hx = -3+bx*(11-back), hy = sy+by*(11-back);
          // brazo que tensa (detrás)
          line(c,[[-6,sy+2],[-10-back*.5-bx*2,sy+3-by*8+4],[hx,hy]],6.6,'#146e68'); dot(c,hx,hy,4,sk);
          // cabeza
          c.save(); c.translate(1,sy-21+br); c.rotate(clamp(-a*.28,-.3,.15)); ell(c,-6,3,9,10,'#8a3f1e'); c.beginPath(); c.moveTo(-10,2); c.quadraticCurveTo(-24,8+Math.sin(T*3)*2,-20-w*8,20); c.quadraticCurveTo(-10,18,-5,9); c.fillStyle = '#8a3f1e'; c.fill(); dot(c,0,0,11.6,darken(sk,.14)); dot(c,.6,-.8,10.6,sk); ell(c,5,4,3,2,alpha('#e8412f',.35)); dot(c,-6,2,3,darken(sk,.14));
          if (this.mood > .4){ for (const q of [2.4,8.4]){ c.beginPath(); c.arc(q,-.4,2.2,Math.PI*1.1,Math.PI*1.9); c.lineWidth = 1.9; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke() } ell(c,5.4,5.6,3,2.4,'#7a1f2a') }
          else { const cl = this.blink < 0; if (p > .12) line(c,[[.6,-1],[4.4,-1.4]],1.9,INK); else ell(c,2.6,-1,2.6,cl?.5:3.2,'#fff'); ell(c,8.3,-1,2.4,cl?.5:3.2,'#fff'); if (!cl){ if (p <= .12) dot(c,3.4,-.6,1.6,INK); dot(c,9,-.6,1.6,INK) } line(c,p > .12 ? [[3.6,5.8],[7,5.4]] : [[3,5],[5.4,6.2],[7.6,5]],1.7,'#7a1f2a'); line(c,[[6.4,-5.6],[10.6,p > .12 ? -4.4 : -5.8]],1.8,'#8a3f1e') }
          c.beginPath(); c.moveTo(-13,-4); c.quadraticCurveTo(-11,-17,2,-16); c.quadraticCurveTo(11,-14,18,-5); c.quadraticCurveTo(2,-8.4,-13,-4); c.fillStyle = '#d98a1a'; c.fill(); c.beginPath(); c.moveTo(-11,-6); c.quadraticCurveTo(-9,-16,1,-15.4); c.quadraticCurveTo(6,-14,8,-9); c.quadraticCurveTo(-2,-9.4,-11,-6); c.fillStyle = '#ffc62e'; c.fill();
          c.save(); c.translate(-6,-11); c.rotate(-1.1+w*.6+Math.sin(T*4)*.07); c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(12,-10,27,-3); c.quadraticCurveTo(13,5,0,0); c.fillStyle = '#e8412f'; c.fill(); line(c,[[2,-.6],[22,-3.2]],1.2,'#ffd0b8'); c.restore(); c.restore();
          // arco y brazo que lo sostiene
          line(c,[[5,sy+1],[bx*(28-kick),sy+by*(28-kick)]],7,'#22a097'); c.save(); c.translate(0,sy); c.rotate(A); c.translate(-kick,0); const f = p*7; c.beginPath(); c.moveTo(18-f,-31); c.quadraticCurveTo(39,-19,34,0); c.quadraticCurveTo(39,19,18-f,31); c.lineWidth = 5; c.strokeStyle = '#6b3520'; c.lineCap = 'round'; c.stroke(); c.lineWidth = 2; c.strokeStyle = '#c47a48'; c.stroke(); const s = this.kick > .02 ? Math.sin(this.kick*40)*this.kick*4 : 0, sx = this.aim ? 8-back : 18-f+s; line(c,[[18-f,-31],[sx,0],[18-f,31]],1.5,'#fff6e2'); box(c,31,-6,6,12,2.6,'#e8412f'); if (this.left > 0 && this.cool <= .12){ c.save(); c.translate(this.aim ? 44-back : 44,0); flecha(c); c.restore() } dot(c,32,0,4.4,sk); c.restore(); c.restore();
        },
        guide(c){ if (!this.aim || this.p < .06) return; const L = this.level; let [x,y] = this.muzzle(this.a), [vx,vy] = this.vel(this.a,this.p); const D = L < 3 ? .75 : lerp(.55,.26,this.hard); let n = 0; for (let t=0;t<D;t+=.0125){ vx += this.wind*.0125; vy += G*.0125; x += vx*.0125; y += vy*.0125; if (++n%4===0){ const k = 1-t/D; dot(c,x,y,1.6+k*2.4,alpha(INK,.35*k+.1)); dot(c,x,y,.9+k*2,alpha('#ffffff',.4+.6*k)) } }
          const m = this.aim; if (m.x0!==undefined){ line(c,[[m.x0,m.y0],[m.x,m.y]],3,alpha('#ffffff',.5)); dot(c,m.x0,m.y0,6,alpha('#ffffff',.6)); dot(c,m.x,m.y,12,alpha('#ffffff',.35)) }
          const gx = this.ax-30, y0 = this.ay+24, hh = 56; box(c,gx-13,y0-hh,8,hh,4,alpha(INK,.45)); const g = hh*this.p; box(c,gx-13,y0-g,8,g,4,this.p > .98 ? '#ff5d3a' : '#ffc62e') },
        draw(c){
          const W = this.W, H = this.H, T = this.T, d = this.day, gy = this.gy; sprite(c,`arco-bg${this.dk}-${W}-${H}`,W,H,q => this.backdrop(q));
          for (let i=0;i<4;i++){ const s = .7+hash(i+2)*.6, x = ((hash(i)*W+T*6*s+this.sway*5*s)%(W+160)+W+160)%(W+160)-80, y = (this.por ? 118 : 30)+hash(i+7)*(this.por ? 190 : 80), f = alpha('#ffffff',this.dk===2 ? .28 : .7); box(c,x-34*s,y,68*s,13*s,7*s,f); box(c,x-16*s,y-8*s,36*s,14*s,7*s,f) }
          this.mill(c); for (const t of this.tg) this.target(c,t);
          for (const q of this.halves){ c.save(); c.translate(q.x,q.y); c.rotate(q.a); c.beginPath(); c.arc(0,0,q.r,q.s<0?Math.PI/2:-Math.PI/2,q.s<0?Math.PI*1.5:Math.PI/2); c.fillStyle = q.c; c.fill(); c.beginPath(); c.ellipse(0,0,q.r*.3,q.r*.9,0,0,TAU); c.fillStyle = q.i; c.fill(); c.restore() }
          this.archer(c); this.arrows(c);
          // matas de lavanda en primer plano, mecidas por el viento
          const y0 = H+4, n = Math.ceil(W/17)+1; for (let l=0;l<2;l++) for (let i=0;i<n;i++){ const x = i*17+l*8-4, hh = (this.por ? 52 : 26)+hash(i+l*30)*18-l*10, b = Math.sin(T*2+i*.7)*2.4+this.wind*.07, f = l ? d.lav[1] : mix(d.lav[2],d.fg,.3); line(c,[[x,y0],[x+b*.5,y0-hh*.6],[x+b,y0-hh]],2,l ? d.leaf : darken(d.leaf,.3)); for (let k=0;k<4;k++) ell(c,x+b-b*k*.12,y0-hh+k*5,4.2-Math.abs(k-1.6)*.6,3.4,k%2 ? f : lighten(f,.14)) }
          this.guide(c); this.sock(c);
          // barra del objetivo
          const bw = Math.min(180,W*.5), bx = W/2-bw/2, by = this.por ? 92 : 64, k = clamp(this.shown/this.goal,0,1); box(c,bx,by,bw,9,4.5,alpha(INK,.35)); if (k > .02){ box(c,bx,by,Math.max(9,bw*k),9,4.5,k >= 1 ? '#37c98b' : '#ffc62e'); box(c,bx+3,by+1.6,Math.max(3,bw*k-6),2.6,1.3,alpha('#ffffff',.5)) }
        }
      };
    }
  });
})();
