/* Moto loca: chasis rígido con dos ruedas de suspensión sobre un terreno de alturas. El terreno de cada nivel sale de una semilla fija,
   sin paredes de las que no se pueda salir: el robot lo ha recorrido entero nivel por nivel. */
(() => {
  const {clamp, lerp, ease, rng, mix, lighten, darken, alpha, text, box, dot, poly, vgrad, sprite, TAU} = Arcade;
  const ST = 8, G = 690, R = 13, WX = 25, WY = 8, LMAX = 18, TRAVEL = 15, K = 82, D = 10, HARD = 950, INERT = 760;
  const TOP = 480, PUSH = 600;                       // velocidad máxima y empuje del motor (px/s, px/s²)
  const lenOf = l => Math.min(4000 + l*650, 12500);
  const clock = s => { s = Math.max(0,Math.ceil(s)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0') };

  const THEMES = [
    {id:'lavanda', n:['Campos de lavanda','Los molinos','La era'], sky:['#f6a58c','#fbd0a0','#fff0c4'], sun:'#fffbe6', far:'#c9a3cc', mid:'#9c7ac2', near:'#7a59a6', soil:['#5b3d66','#4c3158','#3f284b'], top:'#8fbf3f', top2:'#b6dc5c', tuft:['#b592ec','#8f6bd6'], stone:'#7a5a86', deco:'molino'},
    {id:'cantera', n:['La cantera','Tierra suelta','El barranco'], sky:['#7cc7d6','#c3e6df','#fdf1d2'], sun:'#ffffff', far:'#e9c893', mid:'#d5a263', near:'#b87f47', soil:['#8f5b3b','#7b4c31','#683f29'], top:'#e3b45a', top2:'#f6d585', tuft:['#7f9a48','#9fb85c'], stone:'#b07b53', deco:'grua'},
    {id:'helechos', n:['Los helechos','El aserradero','Barro y raíces'], sky:['#8fc9b4','#cde8bd','#f5f4cf'], sun:'#ffffee', far:'#9cc9a4', mid:'#62a283', near:'#3c7c69', soil:['#3f4c43','#344038','#2a342e'], top:'#6fb04a', top2:'#9ed264', tuft:['#4d9a55','#79c268'], stone:'#5f6f62', deco:'pino'},
    {id:'volcan', n:['Ceniza caliente','El cráter','Ríos de lava'], sky:['#3c2140','#8f3548','#f0854a'], sun:'#ffd08a', far:'#6b2d46', mid:'#4d2139', near:'#38182c', soil:['#33202c','#291923','#20131b'], top:'#e8642f', top2:'#ffae52', tuft:['#6b4650','#8a5b5c'], stone:'#54343f', deco:'cono'}
  ];
  const themeOf = l => THEMES[Math.floor((l-1)/2)%THEMES.length];

  /* ================= TERRENO ================= (y crece hacia abajo; 0 = nivel del suelo de salida) */
  const maps = new Map();
  function build(level){
    if (maps.has(level)) return maps.get(level);
    // A partir del 18 se repiten recorridos ya comprobados con menos tiempo
    const lv = level > 18 ? 11+(level-11)%8 : level, rnd = rng(lv*5417+29), ln = lenOf(lv), d = clamp((lv-1)/13,0,1), h = [], stars = [], flags = []; let y = 0;
    const X = () => h.length*ST, r = (a,b) => a+rnd()*(b-a);
    const to = (len,ny,f=t => (1-Math.cos(t*Math.PI))/2) => { const n = Math.max(1,Math.round(len/ST)), y0 = y; for (let i=1;i<=n;i++) h.push(y0+(ny-y0)*f(i/n)); y = ny };
    const flat = len => to(len,y), q = t => t*t, arc = (x0,y0,x1,peak,n) => { for (let i=0;i<n;i++){ const t = (i+.5)/n; stars.push([x0+(x1-x0)*t, y0-peak*4*t*(1-t)]) } };
    const base = k => clamp(k,-190,150);              // que el recorrido no se vaya ni al cielo ni al fondo
    const C = {
      loma(){ const a = r(34,62+d*70), w = a*r(3.2,3.8), y0 = y, x0 = X(); to(w,y0-a); if (rnd()<.5) stars.push([X(),y-44]); to(w,base(y0+r(-20,30))) },
      olas(){ const n = 3+Math.floor(rnd()*3), a = r(9,13+d*9), w = Math.max(r(110,135),a*8.6); for (let i=0;i<n;i++){ to(w/2,y-a); if (i===1) stars.push([X(),y-42]); to(w/2,y+a) } },
      mesa(){ const a = r(38,54+d*26), y0 = y; to(a*2.7,y0-a,q); const x0 = X(), m = r(90,150+d*130); flat(m); arc(x0,y-52,x0+m,14,3); to(a*2.8,y0) },
      salto(){ const a = r(40,52+d*24), y0 = y, x0 = X(); to(a*2.8,y0-a,q); const lip = X(), g = r(100,150+d*150), dp = r(20,30+d*30); to(24,y0-a+18,t=>t); to(Math.max(g*.42,(a+dp)*1.5),y0+dp); to(Math.max(g*.42,(dp+a*.45)*2.5),y0-a*.45); arc(lip+10,y0-a-34,X()+10,26,3); to(a*2.4,y0) },
      escalon(){ const n = 2+Math.floor(rnd()*2); for (let i=0;i<n;i++){ const dn = y > 60 ? -1 : 1; if (dn>0){ flat(r(70,110)); to(26,y+r(16,24+d*14),t=>t) } else to(r(130,170),y-r(30,48)) } flat(60) },
      troncos(){ const n = 2+Math.floor(rnd()*2); for (let i=0;i<n;i++){ const y0 = y; to(24,y0-r(6,9+d*4)); to(24,y0); flat(r(64,110)) } },
      cuesta(){ const a = r(80,120+d*70); to(a*r(2.7,3.1),base(y-a)); stars.push([X()+20,y-42]); flat(60); to(a*r(2,2.8),base(y+a*r(.7,1.1))) },
      vuelo(){ const y0 = y, a = r(140,170+d*40); to(170,y0-a*.5); flat(50); to(a*2.4,y0+a*.5); to(a*1.55,y0+a*.5-a*.62,q); const lip = X(), y1 = y; to(24,y1+22,t=>t); to(230,y0+a*.62); arc(lip+20,y1-60,lip+300+d*60,60,5); flat(r(150,220)); to(150,y0) }
    };
    flat(420); let last = '', nf = 1; const pool = lv < 2 ? ['loma','olas','mesa','loma'] : lv < 4 ? ['loma','olas','mesa','salto','cuesta','escalon'] : ['loma','olas','mesa','salto','salto','cuesta','escalon','troncos','vuelo'];
    while (X() < ln-500){
      if (X() > ln*nf/4 && nf < 4){ flat(110); flags.push({x:X()-60}); flat(60); nf++ }
      let k; do k = pool[Math.floor(rnd()*pool.length)]; while (k===last); last = k; C[k](); if (y > 130) to(260,y-90); if (y < -170) to(260,y+90); flat(r(50,150-d*70));
    }
    flat(300); const goal = X(); flat(900);
    const M = {h, len:X(), goal, flags, stars:stars.map((s,i) => ({x:s[0],y:s[1],i})), lv, time:Math.round(goal/clamp(150+level*9,150,280))+8}; maps.set(level,M); return M;
  }
  const at = (M,x) => { const u = clamp(x/ST,0,M.h.length-1.001), i = Math.floor(u); return lerp(M.h[i],M.h[i+1],u-i) };
  const slope = (M,x) => (at(M,x+10)-at(M,x-10))/20;
  // Punto del terreno más cercano a un círculo: devuelve [penetración, nx, ny]
  function touch(M,x,y,r){
    const i0 = Math.max(0,Math.floor((x-r)/ST)), i1 = Math.min(M.h.length-2,Math.floor((x+r)/ST)); let best = 1e9, nx = 0, ny = -1;
    for (let i=i0;i<=i1;i++){ const ax = i*ST, ay = M.h[i], bx = ST, by = M.h[i+1]-ay, t = clamp(((x-ax)*bx+(y-ay)*by)/(bx*bx+by*by),0,1), dx = x-ax-bx*t, dy = y-ay-by*t, q = dx*dx+dy*dy; if (q < best){ best = q; const s = Math.sqrt(q)||1; nx = dx/s; ny = dy/s } }
    const d = Math.sqrt(best); if (y > at(M,x)){ return [r+d, -nx||0, Math.min(-.2,-ny)] } return [r-d,nx,ny];
  }

  const E = s => s.replace(/\|/g,' ').trim().split(/\s+/).map(n => n+' .').join(' ');
  const song = {bpm:148, swing:.12, tracks:[ // aire de banjo y tambora, en re mixolidio
    {w:'sawtooth', v:.045, len:.6, lp:2400, seq:E(`D4 F#4 A4 D5 C5 A4 F#4 A4 | G4 B4 D5 G5 F#5 D5 B4 G4 | C5 E5 G5 E5 C5 G4 E4 G4 | D5 - A4 F#4 D4 - . . |
      F#4 A4 D5 F#5 E5 D5 A4 F#4 | G4 B4 E5 D5 B4 G4 E4 G4 | E5 C5 G4 C5 E5 G5 E5 C5 | D5 . D5 E5 F#5 - A5 . | B5 - G5 D5 B4 D5 G5 . | A5 - F#5 D5 A4 D5 F#5 . | G5 E5 C5 G4 C5 E5 G5 . | F#5 D5 A4 F#4 A4 - . . |
      B4 D5 G5 D5 B5 G5 D5 B4 | A4 D5 F#5 D5 A5 F#5 D5 A4 | C5 G4 E4 G4 C5 E5 D5 C5 | D5 - - . D4 . . .`)},
    {w:'square', v:.03, len:.35, lp:1700, seq:E('D G C D D Em C D G D C D G D C D'.split(' ').map(k => { const c = {D:'F#3+A3+D4',G:'G3+B3+D4',C:'G3+C4+E4',Em:'G3+B3+E4'}[k]; return `. ${c} . ${c} . ${c} ${c} ${c}` }).join(' '))},
    {w:'triangle', v:.23, len:.75, seq:E('D2 G2 C3 D2 D2 E2 C3 D2 G2 D2 C3 D2 G2 D2 C3 D2'.split(' ').map(b => { const f = {D2:'A2',G2:'D3',C3:'G2',E2:'B2'}[b]; return `${b} - . ${b} ${f} - ${b} .` }).join(' '))}
  ], drums:{k:'x...x...x...x.x.', s:'....x.......x...', h:'x.x.x.xxx.x.x.x.'}};

  Arcade.add({
    id:'moto', name:'Moto loca', w:640, h:380, color:'#a8d51c', world:'#5b3d66', cat:'carreras',
    tagline:'Salta, da la voltereta y cae sobre las ruedas, nunca sobre el casco.',
    how:[['↑ o espacio','Acelerar'],['↓','Frenar y dar marcha atrás'],['← →','Inclinarte en el aire'],['Ratón o dedo','Derecha acelera, izquierda frena; en el aire, giras']],
    levels:'libre', levelNames:n => { const t = themeOf(n); return t.n[Math.floor((n-1)/8)%3===0 ? (n-1)%2 : 2] }, scoreName:'Puntos',
    trophies:[
      {id:'meta', name:'Rodada', desc:'Llega a la meta de un nivel'},
      {id:'voltereta', name:'Mundo al revés', desc:'Haz una voltereta y cae de pie'},
      {id:'entero', name:'Casco reluciente', desc:'Termina un nivel desde el 3 sin caerte'},
      {id:'tres', name:'Tiovivo', desc:'Haz 3 volteretas en un mismo nivel'},
      {id:'crater', name:'Piloto de volcán', desc:'Supera el nivel 8'}],
    song, demoLevel:3,
    pad:[{a:'left',label:'↶',name:'Inclinarse atrás',area:'l',hold:true},{a:'right',label:'↷',name:'Inclinarse adelante',area:'r',hold:true},{a:'down',label:'Freno',area:'m',hold:true},{a:'up',label:'Gas',area:'m',hold:true}],
    view:a => a >= 1 ? {w:Math.round(clamp(380*a,400,860)), h:380} : {w:440, h:Math.round(clamp(440/a,440,956))},
    create(h){
      const fx = h.fx;
      return {
        W:640, H:380,
        start(level, carry){
          const M = build(level); Object.assign(this,{M, T:themeOf(level), lives:3, got:new Set(), nstar:0, flips:0, falls:0, left:M.time, flag:0, flagT:0, t:0, done:0, doneT:0, dead:0, ptr:null, camx:0, camy:0, zoom:1, shown:0, warn:0, parts:null, crashT:0, runT:0, dust:0});
          this.place(150); this.camx = this.x; this.camy = this.y;
        },
        place(x){ Object.assign(this,{x, y:at(this.M,x)-R-WY-LMAX+6, a:0, vx:0, vy:0, w:0, air:0, spun:0, lean:0, gas:0, wr:[0,0], comp:[6,6], on:[1,1], stuck:0, blink:.9, peakAir:0, parts:null, boing:0}) },
        axes(){ const c = Math.cos(this.a), s = Math.sin(this.a); return [c,s] },
        wp(x,y){ const c = Math.cos(this.a), s = Math.sin(this.a); return [this.x+x*c-y*s, this.y+x*s+y*c] },

        input(a){ if (a==='up'||a==='action') this.rev() },
        rev(){ if (!this.crashT) h.tone({f:90,to:170,d:.16,w:'sawtooth',v:.05,lp:700}) },
        pointer(e){ // media pantalla derecha: gas; izquierda: freno. Si se pulsa ya en el aire, gira hacia ese lado
          if (e.type==='down'){ this.ptr = {id:e.id, side:e.x > this.W/2 ? 1 : -1, air:this.air > .08}; if (this.ptr.side > 0) this.rev() }
          else if (e.type==='move' && this.ptr && this.ptr.id===e.id && h.held.has('ptr')){ const s = e.x > this.W/2 ? 1 : -1; if (s!==this.ptr.side && Math.abs(e.x-this.W/2) > 16){ this.ptr.side = s; this.ptr.air = this.air > .08 } }
          else if (e.type==='up' && this.ptr && this.ptr.id===e.id) this.ptr = null;
        },
        controls(){
          const H = h.held; let gas = H.has('up')||H.has('action') ? 1 : 0, brake = H.has('down') ? 1 : 0, lean = (H.has('right')?1:0)-(H.has('left')?1:0);
          if (this.ptr && !H.has('ptr')) this.ptr = null;
          if (this.ptr){ if (this.air > .08 && this.ptr.air) lean = lean || -this.ptr.side; else if (this.ptr.side > 0) gas = 1; else brake = 1; if (this.air < .02) this.ptr.air = false }
          return {gas, brake, lean};
        },
        update(dt){
          this.t += dt; this.flagT = Math.max(0,this.flagT-dt); this.blink = Math.max(0,this.blink-dt);
          if (this.crashT > 0){ this.crashT -= dt; this.ragdoll(dt); this.camera(dt); if (this.crashT <= 0){ this.crashT = 0; this.place(this.flag ? this.M.flags[this.flag-1].x : 150) } return }
          const u = this.controls(); this.phys(dt/2,u); if (this.crashT > 0) return; this.phys(dt/2,u); if (this.crashT > 0) return;
          this.left -= dt; this.runT += dt; this.rules(dt,u); this.camera(dt);
          if (this.h.fx && this.left <= 10 && this.left > 0 && (this.warn -= dt) <= 0){ this.warn = 1; h.sfx('tick') }
          if (!this.done && this.left <= 0){ this.left = 0; this.dead = 1; h.sfx('lose'); h.over({title:'Se acabó el tiempo', text:`Te faltaban ${Math.ceil((this.M.goal-this.x)/22)} metros. Las banderas guardan tu avance, no hace falta ir al límite.`, stats:this.stats()}) }
        },
        stats(){ return [['Estrellas',`${this.got.size} de ${this.M.stars.length}`],['Volteretas',this.flips],['Caídas',this.falls]] },

        /* ----- Física ----- */
        push(fx_,fy,px,py,dt,tq=1){ this.vx += fx_*dt; this.vy += fy*dt; this.w += ((px-this.x)*fy-(py-this.y)*fx_)/INERT*dt*tq },
        phys(dt,u){
          const M = this.M, c = Math.cos(this.a), s = Math.sin(this.a); this.vy += G*dt; let ground = 0; this.gas = lerp(this.gas,u.gas,1-Math.exp(-14*dt));
          for (let i=0;i<2;i++){
            const lx = i ? WX : -WX, [px,py] = this.wp(lx,WY+LMAX), [pen,nx,ny] = touch(M,px,py,R); let L = 0; this.on[i] = pen > 0 ? 1 : 0;
            if (pen > 0){
              ground++; const ax = -(-s*nx+c*ny), need = pen/Math.max(.45,ax); L = Math.min(need,TRAVEL); const cx = px-nx*R, cy = py-ny*R, rx = cx-this.x, ry = cy-this.y, vx = this.vx-this.w*ry, vy = this.vy+this.w*rx, vn = vx*nx+vy*ny;
              const N = Math.max(0,K*L - D*vn + (need > TRAVEL ? HARD*(need-TRAVEL) - 14*Math.min(0,vn) : 0)); if (vn < -330 && !this.boing){ this.boing = .25; h.sfx('drop',{pitch:1.2}); fx.shake(Math.min(5,-vn/130)); this.puff(cx,cy,8) }
              this.push(nx*N,ny*N,cx,cy,dt);
              // tangente hacia delante
              const tx = -ny, ty = nx, vt = vx*tx+vy*ty; let F = 0; const grip = 1.35*Math.max(N,150);
              if (u.gas && i===0) F = clamp(PUSH*clamp((TOP-vt)/120,0,1),0,grip);
              if (u.brake) F = vt > 25 ? -Math.min(grip*.62,430) : i===0 && vt > -130 ? -240 : 0;
              if (!u.gas && !u.brake) F -= vt*.22;
              this.push(tx*F,ty*F,cx,cy,dt,.42); this.wr[i] += (vt/R+(u.gas && i===0 && vt < 160 ? 9 : 0))*dt;
              if (i===0 && u.gas && vt < 260 && this.dust <= 0){ this.dust = .035; this.puff(cx,cy,1) }
            } else this.wr[i] += (i===0 && u.gas ? 34 : Math.max(this.vx,60)/R)*dt;
            this.comp[i] = lerp(this.comp[i],L,1-Math.exp(-(pen>0?90:22)*dt));
          }
          // bajos y manillar rozando
          for (const [bx,by] of [[4,16],[-24,-4],[21,-12]]){ const [px,py] = this.wp(bx,by), [pen,nx,ny] = touch(M,px,py,4); if (pen <= 0) continue; const cx = px-nx*4, cy = py-ny*4, vx = this.vx-this.w*(cy-this.y), vy = this.vy+this.w*(cx-this.x), vn = vx*nx+vy*ny, N = Math.max(0,700*Math.min(pen,14)-16*vn), tx = -ny, ty = nx, vt = vx*tx+vy*ty; this.push(nx*N-tx*clamp(vt*6,-N*.3,N*.3),ny*N-ty*clamp(vt*6,-N*.3,N*.3),cx,cy,dt) }
          this.dust -= dt; this.boing = Math.max(0,this.boing-dt);
          this.air = ground ? 0 : this.air+dt; const inAir = this.air > .05;
          this.w += u.lean*(inAir ? 33 : 11)*dt; if (inAir){ if (u.gas) this.w -= 1.1*dt; if (u.brake) this.w += 1.6*dt; this.w *= Math.exp(-(u.lean?.9:3.2)*dt) } else this.w *= Math.exp(-2.6*dt); this.w = clamp(this.w,-9,9);
          this.lean = lerp(this.lean,u.lean||(inAir?0:u.gas*.35-u.brake*.5),1-Math.exp(-11*dt));
          const sp = Math.hypot(this.vx,this.vy); if (sp > 900){ this.vx *= 900/sp; this.vy *= 900/sp }
          this.x += this.vx*dt; this.y += this.vy*dt; this.a += this.w*dt; if (inAir) this.spun += this.w*dt;
          if (this.x < 40){ this.x = 40; this.vx = Math.max(0,this.vx) }
          const [hx,hy] = this.wp(-2+this.lean*5,-37); if (!this.done && touch(M,hx,hy,8)[0] > 0) return this.crash(hx,hy);
          if (ground){ this.a = angd(this.a,0); if (Math.abs(this.spun) > .01) this.land() }
        },
        land(){
          const n = Math.floor((Math.abs(this.spun)+1.1)/TAU); this.spun = 0; if (!n || this.done > 1) return; this.flips += n; const pts = 250*n*n; this.score += pts; h.trophy('voltereta'); if (this.flips >= 3) h.trophy('tres'); h.sfx('power'); h.buzz(25);
          fx.text(this.x,this.y-74,n > 1 ? '¡Doble voltereta!' : '¡Voltereta!',{color:'#fffbe0',size:18,stroke:'#3a2546',life:1.2}); fx.text(this.x,this.y-50,'+'+pts,{color:'#d8f45a',size:16,stroke:'#3a2546',life:1.2}); fx.burst(this.x,this.y+20,{n:18,colors:['#d8f45a','#fffbe0','#ff9a3d'],shape:'star',speed:230,size:8,life:.7,gravity:300});
        },
        puff(x,y,n){ fx.burst(x,y-2,{n,colors:[this.T.top2,this.T.soil[0],alpha(this.T.stone,1)],shape:'dot',speed:90+n*8,size:10,life:.45,gravity:120,angle:-Math.PI*.8,spread:1.6}) },
        crash(x,y){
          this.falls++; this.lives--; this.crashT = 1.35; this.ptr = null; const p = this.wp(-4,-18); this.parts = {x:p[0],y:p[1],vx:this.vx*.55+(h.rnd()-.5)*60,vy:-250-Math.abs(this.vy)*.25,a:this.a,w:(this.vx<0?-1:1)*7,b:0}; this.vy = -110; this.vx *= .4; this.w *= .6;
          h.sfx('explode',{pitch:1.4}); h.sfx('metal',{pitch:.7}); h.buzz(60); fx.stop(70); fx.shake(9); fx.ring(x,y,{color:'#fffbe0',r:60,width:7}); fx.burst(x,y,{n:18,colors:['#a8d51c','#ff7a3d','#fffbe0',this.T.soil[0]],speed:280,size:8,life:.8});
          if (this.lives <= 0){ this.dead = 1; h.sfx('lose'); h.over({title:'Casco abollado', text:`Has llegado al ${Math.round(this.x/this.M.goal*100)} % del recorrido.`, stats:this.stats()}) }
        },
        ragdoll(dt){ // la persona sale volando y rebota; la moto da tumbos
          const p = this.parts, M = this.M; if (!p) return; p.vy += G*dt; p.x += p.vx*dt; p.y += p.vy*dt; p.a += p.w*dt; const g = at(M,p.x)-11; if (p.y > g){ p.y = g; if (p.vy > 90){ p.vy *= -.42; p.w *= .6; if (p.b++ < 2) h.sfx('bounce',{pitch:.7}) } else { p.vy = 0; p.w *= Math.exp(-9*dt) } p.vx *= Math.exp(-3.4*dt) }
          this.vy += G*dt; this.x += this.vx*dt; this.y += this.vy*dt; this.a += this.w*dt; const q = at(M,this.x)-20; if (this.y > q){ this.y = q; this.vy *= -.3; this.vx *= Math.exp(-5*dt); const want = Math.atan(slope(M,this.x))+Math.round((this.a-1.45)/Math.PI)*0+(Math.sin(this.a)>=0?1.42:-1.42); this.w = angd(want,this.a)*7 }
          this.comp[0] = lerp(this.comp[0],0,.1); this.comp[1] = lerp(this.comp[1],0,.1);
        },
        rules(dt,u){
          const M = this.M;
          for (const s of M.stars) if (!this.got.has(s.i) && Math.abs(s.x-this.x) < 34 && Math.hypot(s.x-this.x,s.y-this.y+12) < 37){ this.got.add(s.i); this.nstar++; this.score += 25; h.sfx('coin',{pitch:1+(this.nstar%6)*.06}); fx.burst(s.x,s.y,{n:8,colors:['#ffe25a','#fff8cf'],shape:'star',speed:150,size:6,life:.45,gravity:120}) }
          const f = M.flags[this.flag]; if (f && this.x > f.x){ this.flag++; this.flagT = 1; this.left += 6; this.score += 100; h.sfx('flag'); fx.text(f.x,at(M,f.x)-92,'+6 s',{color:'#fffbe0',size:17,stroke:'#3a2546'}); fx.burst(f.x,at(M,f.x)-60,{n:14,colors:['#a8d51c','#fffbe0'],shape:'confetti',speed:180,size:8,life:.9}) }
          const v = Math.hypot(this.vx,this.vy); if (v < 10 && this.on[0]+this.on[1] < 2) this.stuck += dt; else this.stuck = 0; if (this.stuck > 2.4) return this.crash(this.x,this.y);
          if (this.x > M.goal){
            this.done = 1; const tb = Math.round(this.left)*10, bonus = 300+tb+(this.falls?0:200); this.score += bonus; h.trophy('meta'); if (!this.falls && this.level >= 3) h.trophy('entero'); if (this.level >= 8) h.trophy('crater');
            const gx = M.goal, gy = at(M,gx); for (const s of [-1,1]) fx.burst(gx+s*70,gy-90,{n:26,colors:['#a8d51c','#ff7a3d','#fffbe0','#8f6bd6'],shape:'confetti',speed:300,size:10,life:1.6,gravity:220});
            h.win({title:'¡Meta!', text:this.falls ? 'Con algún revolcón, pero entera.' : 'Y sin besar el suelo.', stats:[...this.stats(),['Tiempo sobrante','+'+tb]]});
          }
        },
        after(dt){ this.t += dt; if (this.done){ this.doneT += dt; this.phys(dt/2,{gas:0,brake:this.vx>40?1:0,lean:0}); this.phys(dt/2,{gas:0,brake:this.vx>40?1:0,lean:0}); if (this.x > this.M.len-60) this.x = this.M.len-60 } else if (this.parts) this.ragdoll(dt); else this.phys(dt,{gas:0,brake:1,lean:0}); this.camera(dt) },
        camera(dt){ const v = clamp(this.vx,-200,520), g = at(this.M,this.x+120), up = clamp((g-this.y)/320,0,1), tz = 1-.22*up; this.zoom = lerp(this.zoom,tz,1-Math.exp(-2.6*dt)); this.camx = lerp(this.camx,this.x+v*.24,1-Math.exp(-7*dt)); this.camy = lerp(this.camy,lerp(this.y,g-30,.4),1-Math.exp(-6*dt)); fx.cam.x = 0; fx.cam.y = 0 },
        hud(){ return [{k:'Tiempo',v:clock(this.left)},{k:'Meta',p:clamp(this.x/this.M.goal,0,1)}] },

        /* ----- Robot: prevé dónde cae y coloca la moto paralela al suelo ----- */
        bot(dt){
          if (this.crashT > 0){ for (const k of ['up','down','left','right']) h.hold(k,false); return }
          const M = this.M; let want = 0, lean = 0, gas = 1, brake = 0;
          if (this.air > .06){
            let x = this.x, y = this.y+26, vy = this.vy, t = 0; while (y < at(M,x)-4 && t < 3){ t += .02; vy += G*.02; y += vy*.02; x += this.vx*.02 } want = Math.atan(slope(M,x+10)); this.fall = t;
            if (this.air < .16 && !this.plan && t > .86 && this.level > 1 && this.a < .3){ this.plan = 1 }
            let e; if (this.plan===1){ const rest = -TAU-(this.spun); e = want-this.a0-TAU-(this.a-this.a0); if (this.spun < -4.3) this.plan = 2; lean = -1 } if (this.plan!==1){ e = angd(want,this.a); const c = e*7-this.w*1.5; lean = c > .75 ? 1 : c < -.75 ? -1 : 0 } gas = 0;
          } else {
            this.plan = 0; this.a0 = this.a; const s = Math.atan(slope(M,this.x)), e = angd(s,this.a); if (e < -.35 || e > .35) lean = Math.sign(e); if (this.a-s < -.3) gas = 0;
            const cap = this.capAt(this.x+90); if (this.vx > cap+30){ gas = 0; brake = this.vx > cap+90 ? 1 : 0 } else if (this.vx > cap) gas = 0;
          }
          this.press = (this.press||0)-dt; if (this.press <= 0){ this.press = .035; h.hold('up',!!gas); h.hold('down',!!brake); h.hold('left',lean<0); h.hold('right',lean>0) }
        },
        capAt(x){ let m = 0; for (let i=0;i<14;i++) m = Math.max(m,Math.abs(slope(this.M,x+i*20+10)-slope(this.M,x+i*20-10))); return m > .5 ? 330 : 400 },

        /* ----- Dibujo ----- */
        layer(c,key,col,W,amp,base,par,extra){ // colinas periódicas guardadas como imagen
          const P = 900, H = amp*2+360, off = ((this.camx*par)%P+P)%P; for (let x=-Math.round(off);x<W;x+=P) sprite(c,`mo-${key}-${this.T.id}`,P+2,H,q => { const f = x => amp+130+amp*.62*Math.sin(x/P*TAU*2+par*20)+amp*.32*Math.sin(x/P*TAU*5+par*50); q.beginPath(); q.moveTo(0,H); for (let i=0;i<=P+10;i+=10) q.lineTo(i,f(i)); q.lineTo(P+10,H); q.fillStyle = col; q.fill(); if (extra) extra(q,f,P) },x,base-amp-100);
        },
        deco(q,f,P,big){
          const T = this.T, R = rng(big?5:3);
          if (T.id==='lavanda'){ q.save(); q.clip(); q.strokeStyle = alpha(big?'#b592ec':'#b99ad8',.55); q.lineWidth = big?7:4; for (let i=-6;i<34;i++){ q.beginPath(); q.moveTo(i*34,f((i*34+P)%P)-4); q.quadraticCurveTo(i*34+40,f((i*34+P)%P)+60,i*46-60,f(0)+260); q.stroke() } q.restore(); if (!big) for (const x of [160,540]){ const y = f(x)+4; poly(q,[[x-9,y],[x-6,y-34],[x+6,y-34],[x+9,y]],'#fff3dc'); poly(q,[[x+1,y],[x+1,y-34],[x+6,y-34],[x+9,y]],'#e3cdbd'); poly(q,[[x-8,y-33],[x,y-44],[x+8,y-33]],'#d9604a'); q.strokeStyle = '#7d5a86'; q.lineWidth = 2.6; for (let k=0;k<4;k++){ const a = .4+k*Math.PI/2; q.beginPath(); q.moveTo(x,y-33); q.lineTo(x+Math.cos(a)*20,y-33+Math.sin(a)*20); q.stroke() } } }
          if (T.id==='cantera'){ for (const [x,s] of big?[[240,1]]:[[430,.8]]){ const y = f(x); q.strokeStyle = big?'#8a5a34':'#a8743f'; q.lineWidth = 5*s; q.beginPath(); q.moveTo(x,y+4); q.lineTo(x,y-80*s); q.moveTo(x-24*s,y-72*s); q.lineTo(x+70*s,y-72*s); q.moveTo(x,y-88*s); q.lineTo(x+66*s,y-73*s); q.moveTo(x+56*s,y-72*s); q.lineTo(x+56*s,y-40*s); q.stroke(); box(q,x+48*s,y-42*s,16*s,12*s,2,'#e8b04a'); box(q,x-28*s,y-74*s,16*s,15*s,2,'#7a4c2c') } q.fillStyle = 'rgba(90,50,20,.12)'; for (let i=1;i<5;i++) { q.beginPath(); for (let x=0;x<=P;x+=30) q.lineTo(x,f(x)+i*30); for (let x=P;x>=0;x-=30) q.lineTo(x,f(x)+i*30+9); q.fill() } }
          if (T.id==='helechos') for (let i=0;i<(big?16:26);i++){ const x = clamp((i+.5)*P/(big?16:26)+R()*14,24,P-24), y = f(x)+8, s = (big?1.3:.75)*(.7+R()*.6), k = big?'#2f6a5a':'#4f8f74'; box(q,x-2*s,y-14*s,4*s,16*s,1,'#4a5a4a'); for (const [d,w] of [[10,15],[26,12],[40,8]]) poly(q,[[x-w*s,y-d*s],[x,y-(d+24)*s],[x+w*s,y-d*s]],k) }
          if (T.id==='volcan' && !big){ q.globalCompositeOperation = 'destination-over'; for (const x of [260,690]){ const y = f(x)+20; poly(q,[[x-22,y-84],[x+22,y-84],[x+13,y-66],[x+3,y-44],[x-4,y-70],[x-13,y-52]],'#ff9a4a'); poly(q,[[x-150,y+86],[x-22,y-84],[x+22,y-84],[x+150,y+86]],'#592740') } }
        },
        draw(c){
          const W = this.W, H = this.H, T = this.T, M = this.M, port = H > W;
          sprite(c,`mo-cielo-${T.id}-${W}-${H}`,W,H,q => { q.fillStyle = vgrad(q,0,H*.75,...T.sky); q.fillRect(0,0,W,H); const x = W*.74, y = H*(port?.2:.24), r = port?46:34; dot(q,x,y,r*2,alpha(T.sun,.16)); dot(q,x,y,r*1.45,alpha(T.sun,.3)); dot(q,x,y,r,T.sun) });
          for (let i=0;i<4;i++){ const w = 90+i*22, x = ((i*271+this.t*(4+i*2)-this.camx*.03*(i+1))%(W+260)+W+260)%(W+260)-140; sprite(c,'mo-nube'+i+T.id,w,40,q => { q.fillStyle = T.id==='volcan'?'rgba(80,36,60,.55)':'rgba(255,252,240,.8)'; q.beginPath(); for (const [a,b,r] of [[.17,29,9],[.38,21,16],[.6,17,17],[.82,28,10]]){ q.moveTo(w*a+r,b); q.arc(w*a,b,r,0,TAU) } q.rect(w*.17,28,w*.65,10); q.fill() },x,H*(.07+i*.085)) }
          const hy = H*(port?.5:.52), sh = clamp(-this.camy*.08,-20,20); this.layer(c,'far',T.far,W,34,hy-26+sh,.08,(q,f,P) => this.deco(q,f,P,0)); this.layer(c,'mid',T.mid,W,38,hy+28+sh*1.6,.18,(q,f,P) => this.deco(q,f,P,1)); this.layer(c,'near',T.near,W,30,hy+92+sh*2.4,.34); c.fillStyle = T.near; c.fillRect(0,hy+240,W,H);
          const z = this.zoom, ox = port ? .36 : .37, oy = port ? .6 : .6; c.save(); c.translate(W*ox,H*oy); c.scale(z,z); c.translate(-this.camx,-this.camy);
          const x0 = this.camx-W*ox/z-20, x1 = this.camx+W*(1-ox)/z+20, yb = this.camy+H*(1-oy)/z+20; this.ground(c,x0,x1,yb); this.things(c,x0,x1);
          if (this.parts){ this.bike(c,0); this.rider(c,1) } else if (!(this.blink > 0 && this.runT > .5 && Math.floor(this.blink*10)%2)) { this.shadow(c); this.bike(c,1) }
          fx.draw(c); c.restore(); this.lifes(c);
        },
        ground(c,x0,x1,yb){
          const M = this.M, T = this.T, a = Math.max(0,Math.floor(x0/ST)), b = Math.min(M.h.length-1,Math.ceil(x1/ST)), P0 = Math.min(x0,a*ST), P1 = Math.max(x1,b*ST);
          const band = (d,col,wob) => { c.beginPath(); c.moveTo(P0,yb); c.lineTo(P0,M.h[a]+d); for (let i=a;i<=b;i++) c.lineTo(i*ST,M.h[i]+d+(wob?Math.sin(i*.31+d)*wob:0)); c.lineTo(P1,M.h[b]+d); c.lineTo(P1,yb); c.fillStyle = col; c.fill() };
          // matas detrás
          for (let i=Math.floor(x0/34);i<x1/34;i++){ const u = Math.sin(i*91.7)*43758.5, r = u-Math.floor(u), x = i*34+r*20; if (r < .3 || x < 0) continue; const y = at(M,x), s = .7+r*.6; c.save(); c.translate(x,y+4); c.rotate(Math.sin(this.t*1.6+i)*.06); c.scale(s,s); sprite(c,`mo-mata-${T.id}-${Math.floor(r*10)%2}`,30,40,q => { const [k,k2] = T.tuft; if (T.id==='lavanda') for (const [p,l] of [[8,24],[15,32],[22,26]]){ q.strokeStyle = '#6f9a3a'; q.lineWidth = 2; q.beginPath(); q.moveTo(15,40); q.lineTo(p,40-l+6); q.stroke(); for (let j=0;j<4;j++) dot(q,p,40-l+j*4,3.4-j*.2+(j?0:-1),j%2?k:k2) } else for (const [p,l,o] of [[4,18,-5],[11,28,-2],[19,27,3],[26,17,6]]) poly(q,[[11,40],[p,40-l],[19,40]],o%2?k:k2) },-15,-39); c.restore() }
          band(0,T.soil[0]); band(46,T.soil[1],4); band(104,T.soil[2],6);
          for (let i=Math.floor(x0/58);i<x1/58;i++){ const u = Math.sin(i*57.3+3)*9871.3, r = u-Math.floor(u), x = i*58+r*30, y = at(M,x)+34+r*120; if (x < 0 || y > yb) continue; const s = 4+((r*37)%1)*8; poly(c,[[x-s,y+s*.3],[x-s*.5,y-s*.6],[x+s*.6,y-s*.5],[x+s,y+s*.2],[x+s*.2,y+s*.7]],alpha(T.stone,.75)); poly(c,[[x-s,y+s*.3],[x-s*.5,y-s*.6],[x+s*.6,y-s*.5],[x-s*.1,y]],alpha(lighten(T.stone,.2),.75)) }
          const line = (d,w,col) => { c.beginPath(); for (let i=a;i<=b;i++) c.lineTo(i*ST,M.h[i]+d); c.lineWidth = w; c.strokeStyle = col; c.lineJoin = 'round'; c.stroke() }; line(6,13,darken(T.top,.24)); line(4,10,T.top); line(1.4,4,T.top2);
        },
        things(c,x0,x1){
          const M = this.M;
          M.flags.forEach((f,i) => { if (f.x < x0-40 || f.x > x1+40) return; const y = at(M,f.x), on = i < this.flag, k = on ? (i===this.flag-1 && this.flagT > 0 ? ease.back(1-this.flagT) : 1) : 0, col = on ? '#a8d51c' : '#f4ead2'; box(c,f.x-2.5,y-74,5,76,2,'#6a4a3a'); dot(c,f.x,y-75,4.5,'#ffd25a'); const w = Math.sin(this.t*5+i)*3; c.save(); c.translate(f.x+2,y-70+(1-k)*14); poly(c,[[0,0],[34,8+w],[0,22]],darken(col,.18)); poly(c,[[0,0],[34,8+w],[0,14]],col); c.restore() });
          for (const s of M.stars){ if (this.got.has(s.i) || s.x < x0 || s.x > x1) continue; c.save(); c.translate(s.x,s.y+Math.sin(this.t*3+s.i)*3); c.rotate(Math.sin(this.t*2+s.i)*.18); sprite(c,'mo-estrella',34,34,q => { const st = (r,k,y) => { q.beginPath(); for (let i=0;i<10;i++){ const a = -Math.PI/2+i*Math.PI/5, z = i%2?r*.5:r; q.lineTo(17+Math.cos(a)*z,17+y+Math.sin(a)*z) } q.closePath(); q.fillStyle = k; q.lineJoin = 'round'; q.lineWidth = 4; q.strokeStyle = k; q.stroke(); q.fill() }; st(11,'#b97a16',2); st(11,'#ffcf3a',0); st(5.5,'#fff0a8',-1) },-17,-17); c.restore() }
          if (M.goal > x0-120 && M.goal < x1+120){ const x = M.goal, y = at(M,x); for (const s of [-1,1]){ box(c,x+s*66-5,y-118,10,120,3,s<0?'#fff6e0':'#dccbb4'); for (let i=0;i<4;i++) box(c,x+s*66-5,y-108+i*28,10,13,0,'#ff7a3d') } box(c,x-78,y-146,156,38,8,'#3a2546'); box(c,x-78,y-150,156,38,8,'#a8d51c'); for (let i=0;i<12;i++) for (let j=0;j<2;j++) if ((i+j)%2) box(c,x-72+i*12,y-120+j*6-2,12,6,0,'#3a2546'); text(c,'META',x,y-134,{size:18,color:'#3a2546'}) }
          else if (x0 < 260){ const y = at(M,96); box(c,93,y-60,6,62,2,'#6a4a3a'); box(c,62,y-78,70,26,5,'#3a2546'); box(c,62,y-81,70,26,5,'#fff6e0'); text(c,'SALIDA',97,y-67,{size:13,color:'#3a2546'}) }
        },
        shadow(c){ const g = at(this.M,this.x), d = clamp((g-this.y)/260,0,1); c.save(); c.translate(this.x,g+5); c.rotate(Math.atan(slope(this.M,this.x))); c.fillStyle = `rgba(20,10,24,${.38*(1-d*.75)})`; c.beginPath(); c.ellipse(0,0,40-d*18,5,0,0,TAU); c.fill(); c.restore() },
        wheel(c,x,y,r){ c.save(); c.translate(x,y); c.rotate(r); sprite(c,'mo-rueda',34,34,q => { q.translate(17,17); for (let i=0;i<14;i++){ q.rotate(TAU/14); box(q,-2.4,-15,4.8,6,1,'#1d1722') } dot(q,0,0,12.8,'#2c2433'); dot(q,0,0,8.6,'#e9e2d0'); dot(q,0,0,7,'#5a4a66'); q.strokeStyle = '#e9e2d0'; q.lineWidth = 1.5; for (let i=0;i<6;i++){ q.rotate(TAU/6); q.beginPath(); q.moveTo(0,0); q.lineTo(0,8); q.stroke() } dot(q,0,0,3,'#ff7a3d') },-17,-17); c.restore() },
        bike(c,withRider){
          c.save(); c.translate(this.x,this.y); c.rotate(this.a); const r = LMAX+WY-this.comp[0], f = LMAX+WY-this.comp[1], ln = (pts,w,k) => { c.beginPath(); pts.forEach(p => c.lineTo(p[0],p[1])); c.lineWidth = w; c.strokeStyle = k; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke() };
          ln([[2,10],[-WX,r]],6.5,'#8d8398'); ln([[2,9],[-WX,r-1]],2.4,'#c9c1d2'); this.wheel(c,-WX,r,this.wr[0]);
          this.wheel(c,WX,f,this.wr[1]); ln([[14,-14],[WX,f]],5.5,'#8d8398'); ln([[13,-14],[WX-1.4,f-4]],2,'#e4deea');
          ln([[-9,-3],[-16,r-10]],4,'#ff7a3d'); // amortiguador
          box(c,-8,-1,19,17,5,'#4a3f55'); box(c,-6,1,15,4,2,'#75687f'); box(c,-6,7,15,3,1.5,'#75687f'); ln([[4,14],[-10,14],[-27,6]],5,'#b9b1c2'); ln([[-20,9],[-28,5]],6.5,'#6d6278');
          poly(c,[[-30,-14],[-10,-7],[8,-6],[16,-15],[8,-17],[-8,-11]],'#7da512'); c.beginPath(); c.moveTo(-34,-17); c.quadraticCurveTo(-18,-14,-6,-12); c.lineTo(3,-19); c.quadraticCurveTo(12,-21,18,-15); c.lineTo(11,-3); c.lineTo(-4,-3); c.quadraticCurveTo(-16,-8,-34,-13); c.closePath(); c.fillStyle = '#a8d51c'; c.fill(); poly(c,[[-2,-14],[4,-18],[12,-17],[6,-11]],'#d4f060'); ln([[-24,-15],[-6,-13]],4.6,'#33283d'); box(c,2,-10,9,7,2,'#fffbe0');
          c.beginPath(); c.moveTo(14,f-17); c.quadraticCurveTo(WX+2,f-21,WX+15,f-9); c.lineTo(WX+6,f-13); c.closePath(); c.fillStyle = '#a8d51c'; c.fill(); poly(c,[[13,-24],[21,-21],[20,-10],[14,-12]],'#fffbe0'); dot(c,20,-16,2.8,'#ffd25a'); ln([[13,-15],[10,-25],[6,-26]],3.4,'#33283d');
          c.restore(); if (withRider) this.rider(c,0);
        },
        rider(c,loose){
          const p = this.parts, L = loose ? Math.sin(this.t*16)*.6 : clamp(this.lean,-1,1), sq = loose ? 0 : (this.comp[0]+this.comp[1])*.16-1.5+(this.air>.1?-3:0); c.save(); if (loose){ c.translate(p.x,p.y); c.rotate(p.a); c.translate(4,18) } else { c.translate(this.x,this.y); c.rotate(this.a) }
          const ln = (pts,w,k) => { c.beginPath(); c.moveTo(pts[0][0],pts[0][1]); if (pts.length===3) c.quadraticCurveTo(pts[1][0],pts[1][1],pts[2][0],pts[2][1]); else c.lineTo(pts[1][0],pts[1][1]); c.lineWidth = w; c.strokeStyle = k; c.lineCap = 'round'; c.stroke() };
          const hip = [-10+L*3,-19+sq], sho = [-3+L*8,-36+sq-Math.abs(L)*.5], hd = [1+L*8.5,-47+sq], ft = loose ? [2-L*12,8] : [-1,9], hnd = loose ? [18+L*6,-44] : [8,-26];
          ln([hip,[8,-14],ft],8.4,'#4d3f86'); box(c,ft[0]-4,ft[1]-3,12,6.5,3,'#2c2433'); ln([hip,sho],13.5,'#ff7a3d'); ln([[hip[0]-2,hip[1]],[sho[0]-3,sho[1]]],5,'#ffa56b'); ln([sho,[(sho[0]+hnd[0])/2+1,sho[1]+13],hnd],6.4,'#e2602a'); dot(c,hnd[0],hnd[1],3.9,'#2c2433');
          c.save(); c.translate(hd[0],hd[1]); c.rotate(-(loose?0:this.a)*.25*(Math.abs(this.a)<1.2?1:0)+L*.12); dot(c,0,.8,11.2,'#c9bda6'); dot(c,0,0,11,'#fffbe0'); c.beginPath(); c.arc(0,0,11,-2.75,-.55); c.closePath(); c.fillStyle = '#ff7a3d'; c.fill(); box(c,0,-5,11.5,8.6,3.4,'#33283d');
          if (loose){ c.strokeStyle = '#fff'; c.lineWidth = 1.6; for (const x of [3.4,8]){ c.beginPath(); c.moveTo(x-1.4,-2.4); c.lineTo(x+1.4,.4); c.moveTo(x+1.4,-2.4); c.lineTo(x-1.4,.4); c.stroke() } } else { const b = this.t%3.4 < .12 ? .2 : 1; for (const x of [3.6,8.2]){ c.beginPath(); c.ellipse(x,-.8,1.8,2.5*b,0,0,TAU); c.fillStyle = '#fff'; c.fill(); if (b > .5) dot(c,x+.6,-.6,1,'#1d1722') } }
          poly(c,[[3,-9],[16,-8.5],[13,-5.5],[2,-5.5]],'#e2602a'); c.restore(); c.restore();
        },
        lifes(c){ for (let i=0;i<3;i++){ const on = i < this.lives; c.save(); c.translate(24+i*30,26); c.globalAlpha = on ? 1 : .4; dot(c,0,1.4,11,'rgba(40,20,50,.45)'); dot(c,0,0,10.5,on?'#fffbe0':'#8c7f92'); if (on){ c.beginPath(); c.arc(0,0,10.5,-2.75,-.55); c.closePath(); c.fillStyle = '#ff7a3d'; c.fill() } box(c,.5,-3.6,10.5,7.4,3,'#33283d'); poly(c,[[2,-8.5],[16,-8],[13,-4.6],[1,-4.6]],on?'#e2602a':'#6f6476'); box(c,-7,7,13,4,2,on?'#d9cdb4':'#6f6476'); c.restore() } }
      };
    }
  });
  function angd(a,b){ let d = (a-b)%TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d }
})();
