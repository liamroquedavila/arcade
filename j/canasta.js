/* Canastas: tiros a canasta en una azotea. Se estira hacia atrás y se suelta; aro, tablero y red con física. */
(() => {
  const {clamp, lerp, ease, rng, mix, lighten, darken, alpha, text, rr, box, dot, poly, vgrad, sprite, TAU} = Arcade;
  const ell = (c,x,y,rx,ry,f,rot=0) => { c.beginPath(); c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),rot,0,TAU); c.fillStyle = f; c.fill() };
  const line = (c,pts,w,col) => { c.beginPath(); pts.forEach((p,i) => i ? c.lineTo(p[0],p[1]) : c.moveTo(p[0],p[1])); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke() };
  const G = 1000, R = 13, RIM = 25, VMAX = 1050, PULL = 3.7, INK = '#33204a';
  /* need canastas con balls balones · d distancia (0 cerca, 1 lejos) · hi altura extra del aro · mv vertical, mh horizontal (px)
     w velocidad del movimiento · wind fuerza del viento · def defensor */
  const LV = [
    {n:'Calentamiento', need:4, balls:9, d:[.05,.3]},
    {n:'Paso atrás', need:5, balls:9, d:[.05,.6]},
    {n:'Aro alto', need:5, balls:9, d:[.2,.75], hi:42},
    {n:'Ascensor', need:5, balls:8, d:[.1,.6], mv:34, w:1.1},
    {n:'Viento de levante', need:6, balls:9, d:[.2,.8], wind:110},
    {n:'Aro viajero', need:6, balls:9, d:[.15,.7], mh:36, w:1.2},
    {n:'Con defensa', need:6, balls:9, d:[.35,.85], def:1},
    {n:'Ascensor con viento', need:7, balls:10, d:[.3,.9], mv:46, w:1.5, wind:130},
    {n:'La noria', need:7, balls:10, d:[.3,.9], mv:38, mh:30, w:1.6, def:1},
    {n:'La gran final', need:8, balls:12, d:[.4,1], mv:44, mh:26, w:1.8, wind:120, def:1, hi:20}];
  const spec = n => { if (n <= 10) return LV[n-1]; const r = rng(n*733+5), k = Math.min(1,(n-10)/20), t = Math.floor(r()*4); return {n:['Azotea sur','Mareo','Nudo de viento','Muro alto'][t]+' '+(n-9), need:8+Math.floor(k*2), balls:12+(k>.6?1:0), d:[.35,1], hi:r()*45, mv:t===2?0:26+r()*34, mh:t===0?0:16+r()*26, w:1.3+k*.9+r()*.3, wind:t===2||r()<.5?90+r()*90:0, def:t===3||r()<.45?1:0} };
  const TH = [
    {sky:['#ffc45c','#ffe7b0'], sun:'#fff6d8', b:['#e6b3a8','#b97fb8','#7e4fa3'], win:'#ffe9b8', fl:['#ef8f5a','#e07c49'], key:'#8d49c9', ln:'#fff3dc', cl:'#fff4da'},
    {sky:['#ff8a6a','#ffcf8e'], sun:'#ffeec0', b:['#e59a93','#a9609e','#6a3d8c'], win:'#ffd98a', fl:['#d9694f','#c95b43'], key:'#5b3a94', ln:'#ffe9cf', cl:'#ffc3a0'},
    {sky:['#281c4e','#8a4f8f'], moon:1, b:['#5e3f7f','#442c68','#2f1e4e'], win:'#ffd36a', fl:['#7d4a86','#6f3f79'], key:'#e08a3c', ln:'#ffe3c4', cl:'#6f4887', night:1},
    {sky:['#7fd0cf','#eaf4d2'], sun:'#fffbe2', b:['#a8c9d6','#8a8fca','#6b57a8'], win:'#f8f3d6', fl:['#4fb3a5','#43a294'], key:'#f0a13a', ln:'#fffbe8', cl:'#ffffff'}];

  /* ---------- Decorado ---------- */
  function city(q, W, H, FL, S, seed){
    const r = rng(seed); q.fillStyle = vgrad(q,0,FL,...S.sky); q.fillRect(-12,-12,W+24,H+24);
    const sx = W*.3, sy = Math.max(64,FL*.24); if (S.moon){ for (let i=0;i<46;i++) dot(q,r()*W,r()*FL*.6,.7+r()*1.1,alpha('#fff3d6',.35+r()*.6)); dot(q,sx,sy,30,'#fff0cf'); dot(q,sx+11,sy-7,25,mix(S.sky[0],S.sky[1],.2)) } else { dot(q,sx,sy,66,alpha(S.sun,.28)); dot(q,sx,sy,48,alpha(S.sun,.45)); dot(q,sx,sy,33,S.sun) }
    // tres filas de edificios
    for (const L of [0,1,2]){ const col = S.b[L], base = FL-8, hh = [150,112,64][L]; let x = -20-r()*20; while (x < W+20){ const w = [34,46,64][L]*(.75+r()*.7), h = hh*(.62+r()*.75), y = base-h; q.fillStyle = col; q.fillRect(x,y,w,h+10); q.fillStyle = darken(col,.13); q.fillRect(x+w*.7,y,w*.3+.5,h+10); q.fillStyle = lighten(col,.18); q.fillRect(x-1.5,y-3,w+3,4);
        const cw = L===2?9:6, gap = L===2?17:12; for (let yy=y+10;yy<base-14;yy+=gap+3) for (let xx=x+7;xx<x+w-cw-3;xx+=gap){ const on = r() < (S.night?.55:.3); q.fillStyle = on ? alpha(S.win,S.night?.95:.75) : darken(col,.16); q.fillRect(xx,yy,cw,cw*1.25) }
        const t = r(); if (L > 0 && t < .3){ const k = L===2?1.2:.85, cx = x+w*.4; for (const s of [-8,8]) line(q,[[cx+s*k,y],[cx+s*.8*k,y-14*k]],2*k,darken(col,.3)); box(q,cx-12*k,y-34*k,24*k,22*k,3,'#b0673f'); box(q,cx-12*k,y-34*k,9*k,22*k,3,'#cf8250'); poly(q,[[cx-14*k,y-33*k],[cx,y-44*k],[cx+14*k,y-33*k]],'#7f4530') } else if (L > 0 && t < .55){ const cx = x+w*.5; line(q,[[cx,y],[cx,y-26]],2,darken(col,.35)); for (const j of [0,1,2]) line(q,[[cx-9+j*2,y-24+j*6],[cx+9-j*2,y-24+j*6]],1.7,darken(col,.35)) }
        x += w+(L===0?0:r()*10) } }
    // cuerda con ropa entre dos edificios
    const y0 = FL-128, cs = ['#fff3dc','#ee5a4a','#f5b93a','#4fb3a5','#9b4de0','#fff3dc']; q.lineWidth = 1.6; q.strokeStyle = alpha(INK,.7); q.beginPath(); q.moveTo(-5,y0-8); q.quadraticCurveTo(W*.28,y0+26,W*.6,y0-14); q.stroke(); for (let i=0;i<6;i++){ const t = .1+i*.145, x = (1-t)**2*-5+2*t*(1-t)*W*.28+t*t*W*.6, y = (1-t)**2*(y0-8)+2*t*(1-t)*(y0+26)+t*t*(y0-14); if (i%3===1){ poly(q,[[x-9,y],[x+9,y],[x+13,y+7],[x+8,y+9],[x+8,y+23],[x-8,y+23],[x-8,y+9],[x-13,y+7]],cs[i]); q.fillStyle = alpha('#000',.1); q.fillRect(x+2,y,6,23) } else { q.fillStyle = cs[i]; q.fillRect(x-9,y,18,i%2?16:25); q.fillStyle = alpha('#000',.1); q.fillRect(x+3,y,6,i%2?16:25) } }
    // pretil y valla de la azotea
    const v = FL-74; q.lineWidth = 1.2; q.strokeStyle = alpha(S.night?'#d9c4e6':INK,.3); q.beginPath(); for (let x=-90;x<W+90;x+=13){ q.moveTo(x,v); q.lineTo(x+62,FL-12); q.moveTo(x+62,v); q.lineTo(x,FL-12) } q.stroke(); for (let x=14;x<W+40;x+=Math.max(86,W/6)){ box(q,x-3,v-6,6,70,2,darken(S.b[2],.35)); box(q,x-3,v-6,2.4,70,1,lighten(S.b[2],.2)) } box(q,-12,v-4,W+24,5,2,darken(S.b[2],.25)); box(q,-12,v-4,W+24,2,1,lighten(S.b[2],.25));
    box(q,-12,FL-26,W+24,20,0,darken(S.b[2],.12)); box(q,-12,FL-30,W+24,7,2,lighten(S.b[2],.22)); for (let x=0;x<W;x+=46){ q.fillStyle = alpha('#000',.12); q.fillRect(x+((x/46)%2)*8,FL-23,2,17) }
    // pista
    q.fillStyle = vgrad(q,FL-8,H,S.fl[0],S.fl[1]); q.fillRect(-12,FL-8,W+24,H-FL+20); q.fillStyle = alpha('#2a1238',.2); q.fillRect(-12,FL-8,W+24,5); const hx = W-84; poly(q,[[hx-118,FL-2],[W+20,FL-2],[W+20,FL+34],[hx-146,FL+34]],S.key); line(q,[[-12,FL+34],[W+12,FL+34]],4,S.ln); line(q,[[hx-118,FL-1],[hx-146,FL+34]],4,S.ln); q.lineWidth = 4; q.strokeStyle = S.ln; q.beginPath(); q.ellipse(W*.12,FL+14,58,13,0,0,TAU); q.stroke(); for (let i=0;i<26;i++){ q.fillStyle = alpha(i%2?'#fff':'#2a1238',.1); q.fillRect(r()*W,FL+r()*(H-FL),6+r()*22,1.6) }
    if (H-FL > 74){ // primer plano: jardineras
      const y = H-26; for (let i=0;i<4;i++){ const x = W*(.08+i*.29); for (let j=0;j<7;j++) ell(q,x-16+j*8,y-6-((j*5+i)%3)*4,5,12,j%2?'#3f8f6a':'#57ab7c',(j-3)*.22); for (let j=0;j<3;j++) dot(q,x-12+j*12,y-15-((i+j)%2)*4,3.6,['#ffd23e','#ff7a8a','#fff3dc'][(i+j)%3]); poly(q,[[x-30,y-2],[x+30,y-2],[x+25,y+30],[x-25,y+30]],'#a5563c'); box(q,x-33,y-5,66,8,3,'#c97050') } }
  }
  function basket(c, x, y, r, rot, hot){
    if (hot) for (let i=0;i<6;i++){ const a = rot*.4+i*1.05; dot(c,x+Math.cos(a)*r*.75,y+Math.sin(a)*r*.75,r*.62,i%2?alpha('#ff5a2a',.75):alpha('#ffc02e',.8)) }
    dot(c,x,y,r+1,'#7d3415'); dot(c,x,y,r,'#d9691f'); c.save(); c.beginPath(); c.arc(x,y,r,0,TAU); c.clip(); dot(c,x-r*.2,y-r*.22,r*.92,'#f28a34'); dot(c,x-r*.36,y-r*.42,r*.48,'#ffa95a'); c.translate(x,y); c.rotate(rot); c.lineWidth = Math.max(1.2,r*.12); c.strokeStyle = '#5e2612'; c.beginPath(); c.moveTo(-r,0); c.lineTo(r,0); c.moveTo(0,-r); c.lineTo(0,r); c.moveTo(-r*.8,-r); c.quadraticCurveTo(-r*.12,0,-r*.8,r); c.moveTo(r*.8,-r); c.quadraticCurveTo(r*.12,0,r*.8,r); c.stroke(); c.restore();
  }

  Arcade.add({
    id:'canasta', name:'Canastas', cat:'deportes', w:640, h:400, color:'#9b4de0', world:'#6b4192', levels:'libre',
    tagline:'Tiros desde una azotea con viento, vecinos y un aro que no se está quieto.',
    how:[['Arrastrar hacia atrás','Apuntar y dar fuerza'],['Soltar','Lanzar'],['← → y ↑ ↓','Con teclado: ángulo y fuerza'],['Espacio','Lanzar']],
    levelNames:n => spec(n).n, 
    trophies:[
      {id:'limpia',name:'Solo red',desc:'Encesta sin tocar aro ni tablero'},
      {id:'tablero',name:'A tabla',desc:'Encesta usando el tablero'},
      {id:'racha',name:'Mano caliente',desc:'Encadena cinco canastas'},
      {id:'viento',name:'Contra el viento',desc:'Supera el nivel Viento de levante'},
      {id:'final',name:'La azotea es tuya',desc:'Gana la gran final'}],
    song:{bpm:98, swing:.22, tracks:[
      {w:'square',v:.04,lp:2100,len:.6,seq:[
        'E5 . . G5 . . A5 . B5 . . A5 G5 . E5 .','. . D5 . E5 . . . . . G5 . E5 . D5 .','C#5 . . E5 . . G5 . A5 . . G5 E5 . C#5 .','. . E5 . G5 . A5 . . . . . . . . .',
        'B5 . . D6 . . B5 . A5 . . G5 A5 . . .','G5 . . E5 . . D5 . E5 - - . . . B4 D5','C5 . E5 . G5 . . E5 F#5 . D#5 . B4 . . .','E5 - - . . . D5 . E5 . . . . . . .']},
      {w:'triangle',v:.26,len:.6,seq:[
        'E2 . . E2 . . . D3 E3 . . E2 . G2 . A2','E2 . . E2 . . . B2 D3 . . B2 . G2 . F#2','A2 . . A2 . . . G2 A2 . . C#3 . E3 . G3','A2 . . A2 . . . E3 A3 . . G3 . E3 . D3',
        'E2 . . E2 . . . D3 E3 . . E2 . G2 . A2','E2 . . E2 . . . B2 D3 . . B2 . G2 . B2','C3 . . C3 . . G2 . B2 . . B2 . . D#3 .','E2 . . E2 . B2 . D3 E3 . . . E2 . . .']},
      {w:'sawtooth',v:.034,len:.35,lp:1700,seq:[
        '. . . . G3+B3+D4 . . . . . . . G3+B3+D4 . . G3+B3+D4','. . . . G3+B3+D4 . . . . . G3+B3+D4 . . . . .','. . . . G3+C#4+E4 . . . . . . . G3+C#4+E4 . . G3+C#4+E4','. . . . G3+C#4+E4 . . . . . G3+C#4+E4 . . . . .',
        '. . . . G3+B3+D4 . . . . . . . G3+B3+D4 . . G3+B3+D4','. . . . G3+B3+D4 . . . . . G3+B3+D4 . . . . .','. . . . G3+C4+E4 . . . . . . . A3+B3+D#4 . . A3+B3+D#4','. . . . G3+B3+E4 . . . . . . . . . . .']}],
      drums:{k:'x..x......x..x..x..x......x.....',s:'....x.......x..x....x.......x...',h:'x.xxx.x.x.xxx.x.',o:'......x.........'}},
    demoLevel:4,
    view:a => a < .85 ? {w:360, h:Math.round(clamp(360/a,600,790))} : {w:640, h:400},
    create(h, A){
      const fx = h.fx;
      return {
        start(L, carry){
          this.sp = spec(L); this.S = TH[(L-1)%4]; this.balls = this.sp.balls; this.made = 0; this.streak = carry ? this.streak||0 : 0; this.best = 0; this.clean = 0; this.T = 0; this.old = []; this.cheer = 0; this.sad = 0; this.shake = 0; this.jump = 0; this.jv = 0; this.wind = 0; this.leaves = Array.from({length:14},(_,i) => [i*.071,(i*.37)%1,i]);
          this.pos = this.pick(); this.px = this.pos; this.drag = null; this.a = 1.08; this.v = 0; this.key = 0; this.ph = 'aim'; this.pt = 0; this.b = null; this.bo = null; this.net = null; this.newWind(); this.a = this.good(); this.v = this.ideal(this.a); this.mesh();
        },
        /* ---------- Medidas ---------- */
        get por(){ return this.W < this.H }, get FL(){ return this.por ? Math.round(this.H*.845) : 346 },
        X(p){ return this.por ? lerp(128,34,p) : lerp(372,74,p) },
        get ox(){ return this.X(this.px)+9 }, get oy(){ return this.FL-93 },
        hoop(t){ const s = this.sp, w = s.w||1; return [this.W-86-(s.mh ? (.5+.5*Math.sin(t*w*.83+1))*s.mh : 0), this.FL-(this.por?176:196)-(s.hi||0)-(s.mv||0)*Math.sin(t*w)] },
        defX(){ return lerp(this.ox,this.hoop(this.T)[0],.46) }, defY(t){ return Math.max(0,Math.sin(t*2.6))**1.5*46 },
        pick(){ const [a,b] = this.sp.d; let p; do p = a+h.rnd()*(b-a); while (this.pos!==undefined && b-a > .2 && Math.abs(p-this.pos) < (b-a)*.18); return p },
        newWind(){ if (this.sp.wind) this.wind = (h.rnd()<.5?-1:1)*this.sp.wind*(.45+h.rnd()*.55)*(this.por?1.2:1) },
        // ángulo cómodo: el de mínimo esfuerzo, un poco más alto para que entre desde arriba
        good(){ const [hx,hy] = this.hoop(this.T), k = (this.oy-hy)/Math.max(40,hx-this.ox); return clamp(Math.atan(k+Math.sqrt(1+k*k))+.05,.8,1.3) },
        ideal(a){ const [hx,hy] = this.hoop(this.T), dx = hx-this.ox, dy = this.oy-hy, q = dx*Math.tan(a)-dy; return q > 0 ? clamp(Math.sqrt(G*dx*dx/(2*Math.cos(a)**2*q)),200,VMAX) : 600 },
        /* ---------- Física: la misma para jugar y para que el robot calcule ---------- */
        step(b, t, dt, ev){
          b.vy += G*dt; b.vx += this.wind*dt; b.x += b.vx*dt; b.y += b.vy*dt; b.r += b.w*dt; const [hx,hy] = this.hoop(t), FL = this.FL;
          const pt = (x,y,e) => { const dx = b.x-x, dy = b.y-y, d = Math.hypot(dx,dy); if (d < R+2.5 && d > 0){ const nx = dx/d, ny = dy/d, vn = b.vx*nx+b.vy*ny; b.x = x+nx*(R+2.5); b.y = y+ny*(R+2.5); if (vn < 0){ b.vx -= vn*(1+e)*nx; b.vy -= vn*(1+e)*ny; b.w += (b.vx*ny-b.vy*nx)*.01; return -vn } } return 0 };
          let k = pt(hx-RIM,hy,.55) || pt(hx+RIM,hy,.55); if (k > 25){ b.rim = 1; if (ev) ev('rim',k) }
          // tablero
          const bx = hx+RIM+9, y0 = hy-72, y1 = hy+10; if (b.x+R > bx && b.x-R < bx+8 && b.y > y0-R && b.y < y1+R){ if (b.y < y0){ const v = pt(clamp(b.x,bx,bx+8),y0,.5); if (v && ev) ev('board',v) } else if (b.y > y1) pt(clamp(b.x,bx,bx+8),y1,.4); else { const s = b.x < bx+4 ? -1 : 1; b.x = s < 0 ? bx-R : bx+8+R; if (b.vx*s < 0){ if (ev) ev('board',Math.abs(b.vx)); b.vx *= -.62; if (s < 0) b.brd = 1 } } }
          if (!b.in && b.py < hy && b.y >= hy && Math.abs(b.x-hx) < RIM-2 && b.vy > 0){ b.in = 1; if (ev) ev('in') }
          if (b.in===1){ if (b.y < hy+48){ b.vx *= 1-6*dt; b.vy -= Math.max(0,b.vy-190)*7*dt; b.x += (hx-b.x)*3*dt } else b.in = 2 }
          if (this.sp.def && !b.in){ const x = this.defX(), top = FL-104-this.defY(t); if (b.y > top-R && Math.abs(b.x-x) < 16+R){ if (b.y < top+8){ const v = pt(clamp(b.x,x-12,x+12),top+2.5,.6); if (v && ev) ev('def',v) } else { const s = b.x < x ? -1 : 1; b.x = x+s*(16+R); if (b.vx*s < 0){ b.vx *= -.5; if (ev) ev('def',99) } } } }
          if (b.y > FL-R+8){ b.y = FL-R+8; if (b.vy > 0){ if (ev && b.vy > 60) ev('floor',b.vy); b.vy *= -.62; b.vx *= .82; b.w = b.vx/R; b.fl = (b.fl||0)+1 } } b.py = b.y;
        },
        shotBall(a,v){ return {x:this.ox,y:this.oy,py:this.oy,vx:Math.cos(a)*v,vy:-Math.sin(a)*v,r:0,w:-5,in:0,fl:0,rim:0,brd:0} },
        tryShot(a,v,t0,dt=1/120){ const b = this.shotBall(a,v); for (let i=0;i<330;i++){ this.step(b,t0+i*dt,dt); if (b.in) return i*dt; if (b.fl || b.x > this.W+40 || b.x < -30) return 0 } return 0 },
        // busca una velocidad que entre con margen para ese ángulo; 0 si no hay
        solve(a,t0){ const v0 = this.ideal(a); let best = 0, run = [], len = 0; for (let i=-22;i<=22;i++){ const v = v0*(1+i*.011); if (v < VMAX && this.tryShot(a,v,t0,1/60)) run.push(v); else { if (run.length > len){ len = run.length; best = run[Math.floor(run.length/2)] } run = [] } } if (run.length > len) best = run[Math.floor(run.length/2)]; return best },
        /* ---------- Lanzar ---------- */
        // ayuda discreta en los primeros niveles: si casi está, acaba de estar
        assist(a,v){ const k = [.13,.1,.07,0,0,0,.03][this.level-1]||0; if (!k) return v; const i = this.ideal(a); return Math.abs(v/i-1) < k ? lerp(v,i,.8) : v },
        fire(){ if (this.ph!=='aim' || this.balls < 1 || this.v < 160) return; const v = h.demo ? this.v : this.assist(this.a,this.v); this.b = this.shotBall(this.a,v); this.balls--; this.ph = 'fly'; this.pt = 0; this.drag = null; this.jv = 215; this.trail = []; h.sfx('jump'); h.noise({f:1400,to:700,d:.12,v:.1}) },
        pointer(e){
          if (e.type==='down'){ if (this.ph==='aim') this.drag = {x:e.x,y:e.y,on:0}; return }
          const D = this.drag; if (!D) return; const dx = D.x-e.x, dy = e.y-D.y, l = Math.hypot(dx,dy);
          if (e.type==='move' || e.type==='up'){ if (l > 14){ D.on = 1; this.a = clamp(Math.atan2(dy,dx),.12,1.5); if (dx < 0 && dy > 0) this.a = 1.5; if (dy < 0) this.a = .12; this.v = clamp(l*PULL,180,VMAX) } else D.on = 0 }
          if (e.type==='up'){ this.drag = null; if (D.on && l > 26) this.fire() } },
        input(a){ if (a==='action') this.fire() },
        control(dt){ const H = h.held, l = (H.has('left')?1:0)-(H.has('right')?1:0), u = (H.has('up')?1:0)-(H.has('down')?1:0); if (this.drag && !H.has('ptr')) this.drag = null; if (this.ph!=='aim' || this.drag) return; if (l || u) this.key = Math.min(1,this.key+dt*2.2); else this.key = .25; this.a = clamp(this.a+l*this.key*.8*dt,.12,1.5); this.v = clamp(this.v+u*this.key*330*dt,180,VMAX) },
        bot(dt){
          if (this.ph!=='aim' || this.pt < .25) return; if (!this.bo){ const o = this.bo = {a:this.good()-.05+h.rnd()*.16,v:0,w:.75+h.rnd()*.5,n:0}; for (const da of [0,.1,-.14,.2,.28]){ const v = this.solve(o.a+da,this.T+o.w); if (v){ o.a += da; o.v = v; break } } if (!o.v) o.v = this.ideal(o.a) } const o = this.bo, k = Math.min(1,dt*7); this.a = lerp(this.a,o.a,k); this.v = lerp(this.v,o.v,k); this.show = 1;
          if (this.pt > o.w+.25){ const v = this.solve(o.a,this.T); if (!v && o.n++ < 40){ this.pt -= .1; return } this.a = o.a; this.v = (v||o.v)*(1+(h.rnd()+h.rnd()-1)*.022); this.show = 0; this.fire() } },
        ev(k,v){
          const [hx,hy] = this.hoop(this.T), b = this.b||{x:hx,y:hy}; if (k==='rim'){ h.sfx('metal',{pitch:.75}); this.shake = Math.min(1,v/320); fx.burst(b.x,b.y+R,{n:4,colors:['#ffd9a0','#fff'],speed:90,size:4,shape:'dot',life:.3}) } else if (k==='board'){ h.sfx('drop',{pitch:1.7}); this.bshk = Math.min(1,v/400) } else if (k==='def'){ h.sfx('bounce',{pitch:.7}); this.dhit = .4 } else if (k==='floor') h.sfx('bounce',{pitch:.55+Math.min(.3,v/2500)});
          else if (k==='in') this.score_() },
        score_(){
          const b = this.b, [hx,hy] = this.hoop(this.T), sw = !b.rim && !b.brd; this.made++; this.streak++; this.best = Math.max(this.best,this.streak); const hot = this.streak >= 3, pts = (sw?30:b.brd?25:20)*(hot?2:1); this.score += pts; this.cheer = 1.4; h.noise({f:3200,to:1400,d:.18,v:.28}); h.sfx('coin',{pitch:1+Math.min(8,this.streak)*.05}); h.buzz(25);
          fx.text(hx-8,hy-96,sw?'¡Limpia!':b.brd?'¡A tabla!':'¡Canasta!',{color:'#ffe27a',size:20,stroke:INK,life:1.1}); fx.text(hx-52,hy-20,'+'+pts,{color:'#fff',size:17,stroke:INK}); if (hot) fx.text(this.W/2,this.FL-250,`Racha de ${this.streak}: puntos dobles`,{color:'#ff9a4a',size:this.por?13:15,stroke:INK,life:1.2});
          fx.burst(hx,hy+30,{n:sw?18:10,colors:['#ffe27a','#9b4de0','#fff3dc','#ff8a4a'],speed:210,size:7,shape:sw?'star':'confetti',life:.8}); if (sw){ this.clean++; h.trophy('limpia'); this.balls++; fx.text(this.X(this.px),this.FL-128,'+1 balón',{color:'#ffd9a0',size:14,stroke:INK,life:1.2}) } if (b.brd) h.trophy('tablero'); if (this.streak===5) h.trophy('racha') },
        next(){ // decide qué pasa tras el tiro
          const s = this.sp, st = [['Canastas',`${this.made} de ${s.need}`],['Limpias',this.clean],['Mejor racha',this.best]], L = this.level;
          if (this.made >= s.need){ this.score += this.balls*10+L*10; this.ph = 'end'; if (L===5) h.trophy('viento'); if (L===10) h.trophy('final'); fx.burst(this.W/2,this.H*.3,{n:60,colors:['#ffe27a','#9b4de0','#fff3dc','#ff8a4a'],shape:'confetti',speed:380,size:9,life:1.6}); h.win({title:'¡Nivel superado!',text:this.balls ? `Te sobraban ${this.balls} ${this.balls===1?'balón':'balones'}. El público pide más.` : 'Con el último balón. ¡Qué nervios!',stats:st}); return }
          if (this.balls < 1){ this.ph = 'end'; h.sfx('lose'); h.over({title:'Sin balones',text:`Te ha${s.need-this.made===1?'':'n'} faltado ${s.need-this.made} ${s.need-this.made===1?'canasta':'canastas'}.`,stats:st}); return }
          this.pos = this.pick(); this.from = this.px; this.ph = 'walk'; this.pt = 0; this.newWind() },
        /* ---------- Red: puntos con memoria ---------- */
        mesh(){ const [hx,hy] = this.hoop(this.T); this.net = []; for (let j=0;j<6;j++) for (let i=0;i<7;i++){ const k = 1-Math.min(1,j/4)*.42, x = hx+(i-3)/3*(RIM-1)*k, y = hy+j*8.5; this.net.push({x,y,px:x,py:y,i,j,k}) } },
        netStep(dt){ const [hx,hy] = this.hoop(this.T), N = this.net, bs = this.b ? [this.b,...this.old] : this.old; for (const p of N){ if (!p.j){ p.x = p.px = hx+(p.i-3)/3*(RIM-1); p.y = p.py = hy; continue } const rx = hx+(p.i-3)/3*(RIM-1)*p.k, ry = hy+p.j*8.5, vx = (p.x-p.px)*.965, vy = (p.y-p.py)*.965; p.px = p.x; p.py = p.y; p.x += vx+(rx-p.x)*.016+this.wind*.00002; p.y += vy+(ry-p.y)*.02; for (const b of bs){ if (b.in && b.y < hy+75){ const dy = p.y-b.y; if (Math.abs(dy) < R+3){ const w = Math.sqrt((R+3)**2-dy*dy), dx = p.x-b.x, s = (p.i-3)||(.01); if (Math.abs(dx) < w) p.x = lerp(p.x,b.x+Math.sign(s)*w*Math.min(1,Math.abs(s)/2),.5); p.y += b.vy*dt*.35 } } } }
          for (let q=0;q<2;q++) for (const p of N){ if (!p.j) continue; const u = N[(p.j-1)*7+p.i], dx = p.x-u.x, dy = p.y-u.y, d = Math.hypot(dx,dy)||1, m = 13; if (d > m){ const k = (d-m)/d*(u.j?.5:1); p.x -= dx*k; p.y -= dy*k; if (u.j){ u.x += dx*k; u.y += dy*k } } } },
        anim(dt){
          this.T += dt; this.cheer = Math.max(0,this.cheer-dt); this.sad = Math.max(0,this.sad-dt); this.shake = Math.max(0,this.shake-dt*2.6); this.bshk = Math.max(0,(this.bshk||0)-dt*3); this.dhit = Math.max(0,(this.dhit||0)-dt); if (this.jump > 0 || this.jv > 0){ this.jump += this.jv*dt; this.jv -= 900*dt; if (this.jump <= 0){ this.jump = 0; this.jv = 0; this.land = 1 } } this.land = Math.max(0,(this.land||0)-dt*5);
          for (const o of this.old) this.step(o,this.T,dt); this.old = this.old.filter(o => o.fl < 7 && o.x > -40 && o.x < this.W+40); this.netStep(dt) },
        update(dt){
          this.pt += dt; if (!h.demo) this.control(dt); const b = this.b;
          if (this.ph==='walk'){ const k = Math.min(1,this.pt/.45); this.px = lerp(this.from,this.pos,ease.io(k)); if (k >= 1){ this.ph = 'aim'; this.pt = 0; this.bo = null; this.a = this.good(); this.v = this.ideal(this.a)*(.86+h.rnd()*.28); this.key = .25 } }
          if (this.ph==='fly'){ this.step(b,this.T,dt,(k,v) => this.ev(k,v)); this.trail.push([b.x,b.y]); if (this.trail.length > 18) this.trail.shift(); const out = b.x > this.W+40 || b.x < -40 || this.pt > 5; if (b.in===2 || b.fl > 1 || out || (b.fl && !b.in)){ if (!b.in){ if (this.streak >= 3) h.sfx('error'); this.streak = 0; this.sad = 1; h.sfx('move',{pitch:.6}) } if (!out) this.old.push(b); if (this.old.length > 3) this.old.shift(); this.b = null; this.ph = 'done'; this.pt = 0; this.trail = [] } }
          else if (this.ph==='done' && this.pt > (this.cheer?.45:.3)) this.next(); this.anim(dt) },
        after(dt){ this.anim(dt); if (this.made >= this.sp.need) this.cheer = 1 },
        hud(){ return [{k:'Canastas',v:`${this.made} de ${this.sp.need}`},{k:'Balones',v:this.balls}] },

        /* ---------- Dibujo ---------- */
        kid(c){
          const x = this.X(this.px), y = this.FL+8-this.jump, T = this.T, aim = this.ph==='aim', walk = this.ph==='walk', pull = aim && (this.drag&&this.drag.on || this.show) ? clamp(this.v/VMAX,0,1) : 0, sq = 1-pull*.13-this.land*.12+(this.jump>0?.05:0)+Math.sin(T*3)*.008, up = aim || this.ph==='fly' && this.pt < .5, hap = this.cheer > 0, sk = '#c98a5e', sd = '#a96d46', V = '#9b4de0', Vd = '#7a35bb', st = walk ? Math.sin(this.pt*26) : 0, dir = walk && this.pos > this.from ? -1 : 1;
          ell(c,x,this.FL+9,22-this.jump*.12,5,alpha('#2a1238',.35)); c.save(); c.translate(x,y); c.scale((2-sq)*dir,sq);
          const air = this.jump > 4 ? 5 : 0; for (const s of [-1,1]){ const f = s*8+st*s*8, kn = pull*7; line(c,[[s*6,-34],[s*8+kn,-18],[f-air,-4-Math.max(0,st*s)*6]],8,s<0?sd:sk); box(c,f-7-air,-8-Math.max(0,st*s)*6,18,8,4,'#fff3dc'); box(c,f-7-air,-3-Math.max(0,st*s)*6,18,3,1.5,'#ee5a4a') }
          poly(c,[[-13,-44],[13,-44],[15,-24],[2,-23],[0,-30],[-2,-23],[-15,-24]],'#ffd23e'); poly(c,[[5,-44],[13,-44],[15,-24],[6,-24]],'#e0ab22'); c.beginPath(); c.moveTo(-14,-68); c.quadraticCurveTo(0,-74,14,-68); c.lineTo(13,-41); c.quadraticCurveTo(0,-38,-13,-41); c.closePath(); c.fillStyle = V; c.fill(); poly(c,[[6,-71],[14,-68],[13,-41],[6,-40]],Vd); box(c,-10,-66,4,22,2,'#bb7cf0'); text(c,'7',0,-55,{size:13,color:'#fff3dc'});
          // cabeza con cinta y moño
          c.save(); c.translate(1,-83); c.rotate(this.sad > 0 ? .1 : up ? -.12 : 0); dot(c,-11,-12,7.5,'#2c1a2a'); dot(c,-12,-14,3,'#54354d'); dot(c,0,0,15.5,sd); dot(c,-.8,-.8,14.6,sk); c.beginPath(); c.moveTo(-15.5,1); c.bezierCurveTo(-17,-21,17,-21,15,-3); c.quadraticCurveTo(6,-10,-8,-8); c.quadraticCurveTo(-11,-4,-11,3); c.closePath(); c.fillStyle = '#2c1a2a'; c.fill(); c.save(); c.rotate(-.06); box(c,-15.4,-9.6,31,5,2.4,'#ffd23e'); c.restore(); ell(c,-11,3,2.6,3.6,sd); ell(c,8,5.4,3,2,alpha('#e8503f',.35));
          if (hap){ c.lineWidth = 2; c.lineCap = 'round'; c.strokeStyle = '#2b1a20'; for (const q of [2,10]){ c.beginPath(); c.arc(q,1.5,2.8,Math.PI*1.1,Math.PI*1.9); c.stroke() } c.beginPath(); c.arc(6,5.4,4.4,0,Math.PI); c.fillStyle = '#7a1f2c'; c.fill() } else { for (const q of [2,10]){ ell(c,q,0,3,3.7,'#fff'); dot(c,q+1.1,-.9+(this.sad > 0 ? 2 : 0),1.8,'#2b1a20') } line(c,this.sad > 0 ? [[3,9],[6,7.6],[9,9]] : pull ? [[3,8],[9,7.4]] : [[3,7.4],[6,8.8],[9,7.4]],1.8,'#7a2a2c') } c.restore();
          const hx = 9/(2-sq), by = -(101-this.jump*0)/sq; if (hap){ for (const s of [-1,1]) line(c,[[s*12,-65],[s*20,-82],[s*17+Math.sin(T*14)*3,-99]],7,s<0?sd:sk) } else if (up) for (const s of [0,1]) line(c,[[s?11:-9,-64],[s?21:-3,-80],[hx+(s?9:-9),by+(this.ph==='fly'?-8:7)]],7,s?sk:sd); else for (const s of [-1,1]) line(c,[[s*12,-65],[s*18,-53],[s*16+st*5,-42]],7,s<0?sd:sk);
          c.restore(); if (aim && this.balls > 0) basket(c,this.ox,this.oy+(1-sq)*60,R,this.T*.2,this.streak>=3) },
        guard(c){ // defensor: un vecino con los brazos en alto
          const x = this.defX(), j = this.defY(this.T), y = this.FL+8-j, w = Math.sin(this.T*9)*2, q = this.dhit > 0; ell(c,x,this.FL+9,20-j*.12,5,alpha('#2a1238',.35)); c.save(); c.translate(x,y); for (const s of [-1,1]){ line(c,[[s*6,-30],[s*8,-6+(j>3?-3:0)]],8,'#8f5a3c'); box(c,s*8-8,-8+(j>3?-2:0),16,8,4,'#4fb3a5') } box(c,-14,-42,28,17,5,'#2f3a5c'); box(c,-15,-72,30,35,9,'#ee5a4a'); box(c,5,-72,10,35,6,'#c94537'); for (const s of [-1,1]){ line(c,[[s*12,-66],[s*17,-86],[s*11+w,-107]],7.5,'#8f5a3c'); dot(c,s*11+w,-108,5.5,'#a86b45') } dot(c,0,-83,14.5,'#7a4a30'); dot(c,-.8,-84,13.6,'#8f5a3c'); c.beginPath(); c.arc(0,-86,14.6,Math.PI,TAU); c.fillStyle = '#4fb3a5'; c.fill(); box(c,-20,-88,22,4.6,2,'#3a9285'); for (const s of [-1,1]){ ell(c,-3+s*4.5,-81,3,q?1:3.6,'#fff'); dot(c,-4+s*4.5,-81.6,q?.8:1.8,'#2b1a20') } line(c,[[-7,-74.5],[-1,q?-76:-74]],1.8,'#5a1f20'); c.restore() },
        rack(c, front){
          const [hx,hy] = this.hoop(this.T), FL = this.FL, tilt = Math.sin(this.T*46)*this.shake*.05, bx = hx+RIM+9, px = this.W-22;
          if (!front){ // poste, brazo y tablero
            ell(c,px+4,FL+9,30,6,alpha('#2a1238',.35)); box(c,px-9,FL-2,34,11,4,'#4a2f63'); box(c,px-5,hy-26,12,FL-hy+30,4,'#5a3a78'); box(c,px-5,hy-26,5,FL-hy+30,3,'#8260a6'); line(c,[[px,hy-6],[bx+8,hy-12]],7,'#5a3a78'); line(c,[[px,hy+26],[bx+8,hy-4]],5,'#4a2f63');
            c.save(); c.translate(bx+4,hy-31); c.rotate(this.bshk*Math.sin(this.T*50)*.03); box(c,-4,-41,12,82,3,'#c9b6dc'); box(c,-4,-41,7,82,3,'#fffaf0'); box(c,-4,-14,3.4,30,1,'#ee5a4a'); box(c,-4,-41,12,5,2,'#9b4de0'); box(c,-4,36,12,5,2,'#9b4de0'); c.restore();
            c.save(); c.translate(hx+RIM,hy); c.rotate(tilt); c.lineWidth = 4.5; c.strokeStyle = '#b3371f'; c.beginPath(); c.ellipse(-RIM,0,RIM,6.5,0,Math.PI,TAU); c.stroke(); line(c,[[0,0],[10,0]],6,'#b3371f'); c.restore() }
          else { const N = this.net; c.lineCap = 'round'; c.lineWidth = 1.9; c.strokeStyle = 'rgba(255,250,240,.95)'; c.beginPath(); for (let j=0;j<5;j++) for (let i=0;i<7;i++){ const p = N[j*7+i]; for (const s of [-1,1]){ const q = N[(j+1)*7+i+s]; if (q && i+s >= 0 && i+s < 7 && (i+j)%2===0){ c.moveTo(p.x,p.y+(j?0:5*Math.sqrt(Math.max(0,1-((i-3)/3)**2)))); c.lineTo(q.x,q.y) } } } c.stroke();
            c.save(); c.translate(hx+RIM,hy); c.rotate(tilt); c.lineWidth = 5; c.strokeStyle = '#ee5a2f'; c.beginPath(); c.ellipse(-RIM,0,RIM,6.5,0,0,Math.PI); c.stroke(); c.lineWidth = 1.6; c.strokeStyle = '#ffab7a'; c.beginPath(); c.ellipse(-RIM,-1.2,RIM,6.3,0,Math.PI*.55,Math.PI*.98); c.stroke(); c.restore() } },
        sock(c){ if (!this.sp.wind) return; const x = this.W-22, y = this.hoop(0)[1]-(this.sp.mv||0)-58, w = this.wind/160, s = Math.sign(w)||1, k = Math.abs(w); line(c,[[x+1,y+50],[x+1,y-8]],3.4,'#4a2f63'); const L = this.por?9:11; let px = x+1, py = y-4; for (let i=0;i<5;i++){ const a = lerp(1.35,.12,Math.min(1,k*1.1))+Math.sin(this.T*7-i*.9)*.14, nx = px-0+s*Math.cos(a)*L*(s>0?.5:1), ny = py+Math.sin(a)*L; line(c,[[px,py],[nx,ny]],10-i*1.3,i%2?'#fff3dc':'#ee5a4a'); px = nx; py = ny } },
        cat(c){ const x = this.por ? this.W*.52 : this.W*.44, y = this.FL-78, b = this.b, lx = b ? clamp((b.x-x)/120,-1,1) : .6, ly = b ? clamp((b.y-y)/120,-1,1) : -.2, j = this.cheer > 0 ? -Math.abs(Math.sin(this.T*10))*5 : 0, k = this.S.night ? '#f0a45a' : '#3d2650', kd = darken(k,.2); c.save(); c.translate(x,y+j); c.beginPath(); c.moveTo(10,0); c.quadraticCurveTo(26,8+Math.sin(this.T*2)*3,19,24); c.lineWidth = 4.5; c.strokeStyle = kd; c.lineCap = 'round'; c.stroke(); ell(c,1,-9,12,11,kd); ell(c,0,-10,11,10,k); poly(c,[[-13,-25],[-11,-36],[-4,-29]],k); poly(c,[[10,-25],[8,-36],[1,-29]],kd); dot(c,-2,-21,10.5,k); for (const s of [-1,1]){ if (this.cheer > 0){ c.lineWidth = 1.7; c.strokeStyle = '#ffe27a'; c.beginPath(); c.arc(-2+s*4.4,-20,2.5,Math.PI*1.1,Math.PI*1.9); c.stroke() } else { ell(c,-2+s*4.4,-21.5,3,3.4,'#ffe27a'); dot(c,-2+s*4.4+lx*1.2,-21.5+ly*1.3,1.6,'#1c1024') } } dot(c,-2,-17,1.3,'#ff9aa8'); c.restore() },
        guide(c){
          const D = this.drag, on = D && D.on || !D; if (!on) return; const v = h.demo ? this.v : this.assist(this.a,this.v), b = this.shotBall(this.a,v), n = Math.round(lerp(92,34,clamp((this.level-1)/9,0,1))), T = this.T; for (let i=0;i<n;i++){ this.step(b,T+i/60,1/60); if (b.rim || b.brd || b.fl) break; if (i%4===3){ const k = i/n; c.globalAlpha = 1-k*.75; dot(c,b.x,b.y,4.6-k*2+.9,alpha(INK,.55)); dot(c,b.x,b.y,4.6-k*2,'#fffaf0') } } c.globalAlpha = 1;
          const p = clamp((this.v-180)/(VMAX-180),0,1), x = this.ox-46, y = this.oy-8; if (x > 14 || this.por){ const X = Math.max(9,x), Y = y; box(c,X-5,Y-4,13,66,6,INK); box(c,X-2,Y-1,7,60,3.5,'#5b3f78'); box(c,X-2,Y-1+60*(1-p),7,60*p,3.5,p > .8 ? '#ff6a3c' : '#ffd23e') }
          if (D && D.on){ const l = Math.min(this.v/PULL,300); line(c,[[D.x,D.y],[D.x-Math.cos(this.a)*l,D.y+Math.sin(this.a)*l]],5,alpha('#fffaf0',.45)); dot(c,D.x,D.y,8,alpha('#fffaf0',.7)); dot(c,D.x-Math.cos(this.a)*l,D.y+Math.sin(this.a)*l,12,alpha('#ffd23e',.85)) } },
        draw(c){
          const W = this.W, H = this.H, FL = this.FL, S = this.S, id = TH.indexOf(S), T = this.T; sprite(c,`can-bg-${W}-${H}-${id}`,W+24,H+24,q => { q.translate(12,12); city(q,W,H,FL,S,id*17+3) },-12,-12);
          for (let i=0;i<3;i++){ const w = this.wind*.05+7, x = ((i*W*.42+T*(w+i*2))%(W+160)+W+160)%(W+160)-80, y = FL*(.1+i*.12)+20; c.globalAlpha = S.night?.45:.85; for (const [a,b,r] of [[-24,4,12],[-8,-4,17],[12,0,15],[28,5,10]]) dot(c,x+a,y+b,r,S.cl); c.fillStyle = S.cl; c.fillRect(x-30,y+5,64,10) } c.globalAlpha = 1;
          if (this.por){ const x = W*.2+Math.sin(T*.13)*22, y = FL*.5+Math.sin(T*.5)*6; ell(c,x,y,25,29,'#ee5a4a'); ell(c,x,y,15,29,'#fff3dc'); ell(c,x,y,6,29,'#9b4de0'); c.save(); c.beginPath(); c.ellipse(x,y,25,29,0,0,TAU); c.clip(); c.fillStyle = alpha(INK,.14); c.fillRect(x+9,y-30,20,60); c.restore(); line(c,[[x-13,y+24],[x-6,y+42]],1.4,INK); line(c,[[x+13,y+24],[x+6,y+42]],1.4,INK); box(c,x-7.5,y+41,15,11,3,'#a5563c'); box(c,x-7.5,y+41,15,3.5,1.5,'#cf8250') }
          this.cat(c); this.rack(c,false); this.sock(c);
          if (this.sp.wind){ const w = this.wind/110; for (const [a,b,i] of this.leaves){ const x = (((a*W*1.3+T*w*(120+i*9))%(W+40))+W+40)%(W+40)-20, y = b*FL*.95+Math.sin(T*2.4+i)*16; ell(c,x,y,5.5,2.3,i%2?'#ffd23e':'#ff8a4a',Math.sin(T*3+i)*1.2) } }
          if (this.sp.def) this.guard(c); const b = this.b; for (const o of this.old){ ell(c,o.x,FL+9,R*.9*clamp(1-(FL-o.y)/420,.35,1),4,alpha('#2a1238',.3)); basket(c,o.x,o.y,R,o.r,false) }
          if (b){ const hot = this.streak >= 3; ell(c,b.x,FL+9,R*clamp(1-(FL-b.y)/420,.35,1),4,alpha('#2a1238',.3)); const n = this.trail.length; this.trail.forEach((p,i) => { c.globalAlpha = i/n*(hot?.6:.28); dot(c,p[0],p[1],R*(.25+.6*i/n),hot?(i%2?'#ff5a2a':'#ffc02e'):'#fff3dc') }); c.globalAlpha = 1; basket(c,b.x,b.y,R,b.r,hot) }
          this.kid(c); this.rack(c,true); if (this.ph==='aim' && (!h.demo || this.show)) this.guide(c);
          if (this.balls && !h.demo && this.ph==='aim' && this.level===1 && !this.made && !(this.drag&&this.drag.on)){ const k = (T*.6)%1, x = this.por?W*.5:W*.42, y = this.por?FL-150:FL-120, e = ease.io(Math.min(1,k*1.3)); c.globalAlpha = Math.min(1,(1-k)*3); line(c,[[x,y],[x-46*e,y+64*e]],5,alpha('#fffaf0',.6)); dot(c,x-46*e,y+64*e,13,'#ffd23e'); dot(c,x-46*e,y+64*e,7,'#fffaf0'); c.globalAlpha = 1 }
        }
      };
    }
  });
})();
