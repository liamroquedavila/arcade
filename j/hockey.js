(() => {
  const {clamp, lerp, ease, mix, lighten, darken, alpha, text, rr, box, dot, poly, vgrad, sprite, TAU} = Arcade;
  const ell = (c,x,y,rx,ry,f,rot=0) => { c.beginPath(); c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),rot,0,TAU); c.fillStyle = f; c.fill() };
  const line = (c,pts,w,col) => { c.beginPath(); pts.forEach((p,i) => i ? c.lineTo(p[0],p[1]) : c.moveTo(p[0],p[1])); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke() };
  const curve = (c,a,w,col,fill) => { c.beginPath(); c.moveTo(a[0],a[1]); for (let i=2;i<a.length;i+=4) c.quadraticCurveTo(a[i],a[i+1],a[i+2],a[i+3]); if (fill){ c.closePath(); c.fillStyle = col; c.fill() } else { c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.stroke() } };
  const hash = n => { const s = Math.sin(n*113.3+71.9)*43758.5453; return s-Math.floor(s) };
  // Mesa en coordenadas propias: x = largo (0 portería propia .. LEN), y = ancho. En vertical solo gira el dibujo.
  const LEN = 500, WID = 260, MID = 130, GW = 124, RC = 46, R = 13, RM = 23, WIN = 7, INK = '#17364d';
  /* v velocidad, rt reacción (s), err puntería (px), home posición de guardia, reach hasta dónde sale (0..1 de su campo),
     bank ganas de tirar a la banda, pow fuerza del golpe, rm tamaño del mazo, zig vaivén, feint amago */
  const RIV = [
    {n:'Lana Orejas', k:'conejo', col:'#ff8fb1', fur:'#f6efe8', v:190, rt:.34, err:52, home:44, reach:.42, bank:0, pow:330, say:'Se queda pegada a su portería'},
    {n:'Bigotón', k:'morsa', col:'#b0683c', fur:'#a9785a', v:170, rt:.32, err:40, home:60, reach:.62, bank:0, pow:640, rm:26, say:'Lento, pero vaya mazazos'},
    {n:'Flora Aleta', k:'foca', col:'#7a8ea6', fur:'#9fb2c6', v:290, rt:.26, err:44, home:80, reach:.6, bank:.1, pow:480, zig:1, say:'No para quieta'},
    {n:'Búho Benito', k:'buho', col:'#c98a2c', fur:'#b98a5c', v:300, rt:.14, err:30, home:42, reach:.5, bank:.3, pow:500, say:'Lo ve venir todo'},
    {n:'Cuerno Loco', k:'carnero', col:'#e8b93a', fur:'#efe3cc', v:430, rt:.22, err:42, home:120, reach:1, bank:0, pow:780, say:'Embiste y deja la puerta abierta'},
    {n:'Rita Rebote', k:'zorra', col:'#ff7b2e', fur:'#f2813a', v:360, rt:.18, err:20, home:66, reach:.75, bank:.8, pow:640, say:'Siempre tira a la banda'},
    {n:'Capitán Frac', k:'pinguino', col:'#3c4a66', fur:'#2d3850', v:520, rt:.13, err:30, home:70, reach:.8, bank:.25, pow:700, say:'El más rápido del polo'},
    {n:'Osa Ursina', k:'oso', col:'#7fd0c0', fur:'#f4f1ea', v:340, rt:.13, err:20, home:40, reach:.6, bank:.3, pow:760, rm:30, say:'Una muralla con zarpas'},
    {n:'Renata Reno', k:'reno', col:'#d8413a', fur:'#a86a44', v:520, rt:.1, err:17, home:84, reach:.95, bank:.45, pow:840, feint:.4, say:'Amaga antes de pegar'},
    {n:'Gran Yeti', k:'yeti', col:'#8a5cf0', fur:'#dff1fa', v:560, rt:.08, err:12, home:62, reach:1, bank:.45, pow:950, rm:27, say:'La leyenda del lago'}];
  const YOU = {n:'Tú', k:'nutria', col:'#ff5a4e', fur:'#9a6844'}, TWO = {n:'Jugador 2', k:'mapache', col:'#ffc02e', fur:'#8d98a6'};
  const rivOf = L => RIV[(L-1)%10];

  /* ---------- Caras: centro en 0,0, unos 40 px de alto ---------- */
  function face(c, f, mood, t, look, blink){
    const hop = mood==='happy' ? -Math.abs(Math.sin(t*10))*5 : mood==='sad' ? 3 : Math.sin(t*2)*.7, F = f.fur, D = darken(F,.18), Lx = lighten(F,.3), k = f.k; c.save(); c.translate(0,hop); c.rotate(mood==='happy' ? Math.sin(t*10)*.08 : 0);
    // bufanda del color del mazo
    box(c,-15,13,30,10,5,darken(f.col,.18)); box(c,-15,12,30,7,3.5,f.col); box(c,6,16,8,15,3,darken(f.col,.1));
    if (k==='conejo') for (const s of [-1,1]){ c.save(); c.translate(s*7,-10); c.rotate(s*(.16+(mood==='sad'?.7:0))+Math.sin(t*3+s)*.05); ell(c,0,-13,5.4,14,D); ell(c,-.6,-13.4,4.6,13,F); ell(c,0,-12,2.4,9,'#ffb3c4'); c.restore() }
    if (k==='oso'||k==='yeti'||k==='nutria'||k==='mapache') for (const s of [-1,1]){ dot(c,s*12,-11,5.6,D); dot(c,s*12-.6,-11.4,4.6,F); dot(c,s*12,-10.6,2.6,k==='nutria' ? '#d8a37a' : '#e3a9a0') }
    if (k==='zorra') for (const s of [-1,1]){ poly(c,[[s*4,-12],[s*13,-26],[s*17,-5]],D); poly(c,[[s*7,-12],[s*12.6,-21],[s*14.6,-8]],'#4a2a24') }
    if (k==='reno'){ for (const s of [-1,1]){ line(c,[[s*7,-13],[s*12,-24],[s*10,-31]],3.4,'#6b4630'); line(c,[[s*11,-22],[s*18,-27]],3,'#6b4630'); ell(c,s*16,-7,6,3.4,D,s*-.4) } }
    if (k==='carnero') for (const s of [-1,1]){ ell(c,s*16,-3,8.4,9,'#b98d54'); ell(c,s*16.4,-3,5.6,6.2,'#e0b878'); ell(c,s*16.8,-2.6,2.8,3.2,'#b98d54') }
    if (k==='buho') for (const s of [-1,1]) poly(c,[[s*3,-13],[s*14,-24],[s*15,-6]],D);
    if (k==='yeti'){ for (let i=0;i<11;i++){ const a = i/11*TAU; dot(c,Math.cos(a)*14,Math.sin(a)*13,6.2,i%2?D:F) } }
    ell(c,0,0,16.6,16,D); ell(c,-.8,-.8,15.6,15,F); ell(c,-6,-9,5.4,3,alpha('#ffffff',.3),-.5);
    if (k==='carnero') for (let i=0;i<6;i++) dot(c,-9+i*3.6,-13+Math.abs(i-2.5)*1.2,4.4,i%2 ? '#fffaf0' : '#e6d8bd');
    if (k==='pinguino'){ for (const s of [-1,1]) ell(c,s*5.6,1,7.6,10,'#fff') } if (k==='zorra'){ curve(c,[-16,3,-8,3,0,12, 8,3,16,3, 12,16,0,16, -12,16,-16,3],0,'#fff3e2',1) }
    if (k==='buho') for (const s of [-1,1]){ dot(c,s*6.2,-1,8,Lx) } if (k==='mapache') for (const s of [-1,1]) ell(c,s*7,-1,7.4,5.4,'#3f4856',s*.35); if (k==='yeti') ell(c,0,1,12,10.6,'#8fc3e0');
    if (/nutria|mapache|oso|foca|reno|conejo/.test(k)) ell(c,0,7,k==='reno'?8.6:7.6,k==='reno'?7:5.6,k==='conejo' ? '#fff' : Lx);
    // ojos
    const lx = clamp(look[0],-1,1)*1.5, ly = clamp(look[1],-1,1)*1.3, ex = k==='buho' ? 6.2 : 6; for (const s of [-1,1]){ const x = s*ex, y = -2;
      if (mood==='happy') curve(c,[x-3.2,y+1.4,x,y-4,x+3.2,y+1.4],2.3,k==='mapache' ? '#fff' : INK); else { const r = k==='buho' ? 5.2 : 4.2; ell(c,x,y,r*.94,blink ? .6 : r,'#fff'); if (!blink){ dot(c,x+lx,y+ly+(mood==='sad'?1:0),2.3,INK); dot(c,x+lx-.8,y+ly-.9,.8,'#fff') } }
      if (mood!=='happy' && !/buho/.test(k)){ const b = mood==='sad' ? -1.6 : mood==='tense' ? 1.8 : .4; line(c,[[x-s*3.2,-8+b],[x+s*3.2,-8-b]],2,k==='mapache'||k==='pinguino' ? '#e6edf5' : darken(F,.45)) } }
    // hocicos, picos y bigotes
    if (k==='pinguino'||k==='buho'){ poly(c,[[-4.6,3],[4.6,3],[0,mood==='happy'?12:9.6]],'#e88a1a'); poly(c,[[-4.6,3],[1,3],[0,mood==='happy'?12:9.6]],'#ffb23e'); if (k==='pinguino'){ box(c,-11,-20,22,7,3,'#f4f1ea'); box(c,-14,-15,28,4,2,'#ffc62e') } }
    else {
      ell(c,0,k==='reno'?3.6:3.8,k==='reno'?4:2.8,k==='reno'?3.2:2,k==='reno' ? '#ff4d3d' : k==='conejo' ? '#ff8fa8' : '#3a2a30'); if (k==='reno') dot(c,-1.2,2.6,1,'#fff');
      if (mood==='happy') curve(c,[-4.6,7,0,8,4.6,7,2.6,13.4,0,13.4,-3,13.4,-4.6,7],0,'#7a2230',1); else curve(c,mood==='sad' ? [-3.6,11,0,7.6,3.6,11] : mood==='tense' ? [-3.6,9.4,0,8.6,3.6,9.4] : [-4,8,0,11.4,4,8],1.8,'#5a2a30');
      if (k==='morsa'){ for (const s of [-1,1]){ poly(c,[[s*2.6,9],[s*7,9],[s*4.6,21]],'#fffbea'); ell(c,s*5,6.4,6,4.4,'#c79a7a') } ell(c,0,3.6,3.2,2.2,'#3a2a30') }
      if (/morsa|foca|nutria/.test(k)) for (const s of [-1,1]) for (const q of [-1,1]) line(c,[[s*7,6.6+q],[s*14,6+q*2.8]],1,alpha('#3a2a30',.6));
      if (k==='conejo') box(c,-2.4,8.6,4.8,4.4,1.2,'#fff'); if (k==='yeti') for (const s of [-1,1]) poly(c,[[s*2,8.6],[s*5,8.4],[s*3.6,4.8]],'#fff') }
    if (k==='nutria'){ box(c,-14.6,-15,29,6,3,'#ff5a4e'); box(c,-14.6,-15,13,6,3,'#ff8578'); dot(c,0,-19,4.4,'#fff') } if (k==='foca') box(c,-9,-18,18,5,2.4,f.col);
    if (mood==='tense'){ const q = (t*1.1)%1; c.globalAlpha = 1-q; curve(c,[17,-12+q*9,21,-6+q*9,17,-5+q*9,13,-6+q*9,17,-12+q*9],0,'#a5e6ff',1); c.globalAlpha = 1 } c.restore();
  }

  Arcade.add({
    id:'hockey', name:'Hockey de mesa', w:560, h:380, color:'#5ad1ff', world:'#123f5c', cat:'deportes', levels:'libre', demoLevel:3,
    tagline:'Mazo, disco y hielo: diez rivales peludos esperan en el lago helado.',
    how:[['Ratón / dedo','Mover el mazo'],['Flechas o W A S D','Mover con teclado'],['Dos jugadores','Cada uno arrastra en su campo'],['Teclas para dos','W S y D · ↑ ↓ y ←']],
    levelNames:n => rivOf(n).n+(n > 10 ? ' '+['','II','III','IV','V'][Math.min(4,Math.floor((n-1)/10))] : ''),
    options:[{id:'rival',label:'Rival',choices:[{id:'cpu',label:'CPU'},{id:'dos',label:'2 jugadores'}]}],
    trophies:[
      {id:'banda',name:'De rebote',desc:'Marca un gol después de tocar la banda'},
      {id:'misil',name:'Mazazo polar',desc:'Marca un gol a toda velocidad'},
      {id:'remonta',name:'Deshielo',desc:'Gana un partido tras ir perdiendo por 3'},
      {id:'cero',name:'Portería congelada',desc:'Gana un partido 7 a 0'},
      {id:'yeti',name:'Amigo del Yeti',desc:'Vence al Gran Yeti'}],
    song:{bpm:148, tracks:[
      {w:'square',v:.036,lp:2600,len:.6,seq:['A4 . C5 D5 . . E5 . D5 . C5 . A4 . . .','G4 . A4 C5 . . D5 . C5 . A4 . G4 . . .','F4 . A4 C5 . . D5 . E5 . D5 . C5 . . .','E5 . . D5 . . C5 . B4 . G4 . B4 . . .',
        'A4 . C5 D5 . . E5 . G5 . E5 . D5 . . .','C5 . D5 E5 . . G5 . A5 . G5 . E5 . . .','F5 . E5 D5 . . C5 . D5 . . C5 . A4 . .','G4 . . B4 . . D5 . E5 - - - . . . .']},
      {w:'triangle',v:.2,len:.6,seq:['A2 . A2 . . A2 . . A2 . E3 . G3 . E3 .','G2 . G2 . . G2 . . G2 . D3 . F3 . D3 .','F2 . F2 . . F2 . . F2 . C3 . E3 . C3 .','E2 . E2 . . E2 . . G2 . G2 . B2 . D3 .','A2 . A2 . . A2 . . A2 . E3 . G3 . E3 .','C3 . C3 . . C3 . . C3 . G2 . E3 . G2 .','D3 . D3 . . D3 . . F2 . F2 . A2 . C3 .','G2 . G2 . . G2 . . E2 . E2 . G#2 . B2 .']},
      {w:'sine',v:.07,len:.4,seq:['E6 . . . C6 . . . . . A5 . . . . .','D6 . . . B5 . . . . . G5 . . . . .','C6 . . . A5 . . . . . F5 . . . . .','B5 . . . G5 . . . . . . . D6 . . .']}],
      drums:{k:'x...x...x...x.x.',s:'....x.......x...',h:'..x...x...x...x.',o:'..............x.'}},
    view:a => a < .85 ? {w:320, h:Math.round(clamp(320/a,618,700))} : {w:560, h:380},
    create(h, A){
      const fx = h.fx;
      return {
        get por(){ return this.W < this.H }, get oy(){ return this.por ? Math.round((this.H-618)*.6) : 0 },
        scr(x,y){ return this.por ? [y+30, this.oy+594-x] : [x+30, y+96] }, tab(X,Y){ return this.por ? [this.oy+594-Y, X-30] : [X-30, Y-96] },
        start(L){
          this.two = h.opt('rival')==='dos'; this.riv = this.two ? TWO : rivOf(L); this.pt = [0,0]; this.shown = [0,0]; this.flip = [1,1]; this.T = 0; this.worst = 0; this.top = 0; this.crowd = 0; this.fing = {};
          const mk = (x,rm) => ({x,y:MID,vx:0,vy:0,rm,tx:null,ty:null,ax:0,ay:0,mood:'',mt:0,hit:0,kb:0,ox:x,oy:MID}); this.m = [mk(70,RM), mk(LEN-70,this.riv.rm||RM)];
          this.ai = [0,1].map(() => ({t:0,x:70,y:MID,e:0,bank:0,fe:0,v:300})); this.trail = []; this.serve(h.rnd()<.5||L<3 ? 0 : 1);
        },
        serve(s){ this.b = {x:s ? LEN*.7 : LEN*.3, y:MID, vx:0, vy:0, r:0, wall:0, last:-1}; this.phase = 'serve'; this.t0 = .75; this.side = s; this.hold = 0; this.trail = [] },
        get vmax(){ return this.two ? 900 : 640+Math.min(this.level,16)*24 },

        /* ---------- Física: varios subpasos por tictac, el mazo se mueve en línea recta dentro de cada uno ---------- */
        limit(m, s){ const r = m.rm; m.x = clamp(m.x,s ? LEN/2+r : r,s ? LEN-r : LEN/2-r); m.y = clamp(m.y,r,WID-r); const cx = s ? LEN-RC : RC, cy = m.y < MID ? RC : WID-RC, dx = m.x-cx, dy = m.y-cy, q = RC-r; if ((s ? dx > 0 : dx < 0) && (m.y < MID ? dy < 0 : dy > 0)){ const d = Math.hypot(dx,dy); if (d > q){ m.x = cx+dx/d*q; m.y = cy+dy/d*q } } },
        bounce(nx, ny, e){ const b = this.b, v = b.vx*nx+b.vy*ny; if (v >= 0) return; b.vx -= (1+e)*v*nx; b.vy -= (1+e)*v*ny; if (-v > 50){ b.wall++; const [X,Y] = this.scr(b.x-nx*R,b.y-ny*R); h.sfx('bounce',{pitch:.8+Math.min(.6,-v/1200)}); h.noise({f:3200,d:.03,v:.1}); fx.burst(X,Y,{n:4+Math.min(8,-v/110|0),colors:['#fff','#bfefff','#8fdcff'],speed:60-v*.15,size:4,shape:'dot',life:.35}) } },
        walls(){
          const b = this.b, L = b.x < LEN/2, dx = L ? b.x : LEN-b.x, n = L ? 1 : -1, my = b.y-MID;
          if (dx < R && Math.abs(my) < GW/2){ if (dx < 0){ const q = GW/2-R; if (Math.abs(my) > q){ b.y = MID+Math.sign(my)*q; this.bounce(0,-Math.sign(my),.5) } return } for (const s of [-1,1]){ const px = L ? 0 : LEN, py = MID+s*GW/2, ex = b.x-px, ey = b.y-py, d = Math.hypot(ex,ey)||1; if (d < R){ b.x = px+ex/d*R; b.y = py+ey/d*R; this.bounce(ex/d,ey/d,.9) } } return }
          const cx = L ? RC : LEN-RC, cy = b.y < MID ? RC : WID-RC, ex = b.x-cx, ey = b.y-cy, q = RC-R; if ((L ? ex < 0 : ex > 0) && (b.y < MID ? ey < 0 : ey > 0)){ const d = Math.hypot(ex,ey); if (d > q){ b.x = cx+ex/d*q; b.y = cy+ey/d*q; this.bounce(-ex/d,-ey/d,.92) } return }
          if (dx < R){ b.x = L ? R : LEN-R; this.bounce(n,0,.92) } if (b.y < R){ b.y = R; this.bounce(0,1,.92) } else if (b.y > WID-R){ b.y = WID-R; this.bounce(0,-1,.92) }
        },
        smack(s, mx, my, mvx, mvy){
          const b = this.b, m = this.m[s], D = m.rm+R; let dx = b.x-mx, dy = b.y-my, d = Math.hypot(dx,dy); if (d >= D) return; if (d < .01){ dx = s ? -1 : 1; dy = .1; d = 1 } const nx = dx/d, ny = dy/d; b.x = mx+nx*D; b.y = my+ny*D; const v = (b.vx-mvx)*nx+(b.vy-mvy)*ny;
          if (v < 0){ b.vx -= 1.86*v*nx; b.vy -= 1.86*v*ny; if (-v > 40 && this.T-(m.last||-1) > .05){ m.last = this.T; b.wall = 0; b.last = s; const p = Math.min(1,-v/900), [X,Y] = this.scr(mx+nx*m.rm,my+ny*m.rm); m.hit = 1; h.sfx('hit',{pitch:1.5-p*.5}); h.tone({f:900-p*300,to:300,d:.07,w:'triangle',v:.12+p*.2}); fx.burst(X,Y,{n:4+p*12|0,colors:['#fff','#ffe680',(s ? this.riv : YOU).col],speed:90+p*230,size:4+p*3,shape:p > .6 ? 'star' : 'dot',life:.4}); if (p > .6){ fx.ring(X,Y,{color:'#fff',r:36,width:6}); fx.shake(p*5); fx.stop(26); if (!s||this.two) h.buzz(18) } } }
          // si el disco queda entre el mazo y la banda, cede el mazo: el disco nunca atraviesa nada
          this.walls(); const qx = b.x-mx, qy = b.y-my, q = Math.hypot(qx,qy)||1; if (q < D-.01){ const k = D-q; m.x -= qx/q*k; m.y -= qy/q*k; m.pin = m.pin2 = 1 }
        },
        physics(dt){
          const b = this.b, N = 4, M = this.m.map(m => [m.ox,m.oy,m.x-m.ox,m.y-m.oy]);
          for (let i=1;i<=N;i++){ b.x += b.vx*dt/N; b.y += b.vy*dt/N; this.walls(); for (const s of [0,1]){ const q = M[s], m = this.m[s]; if (m.pin) this.smack(s,m.x,m.y,0,0); else this.smack(s,q[0]+q[2]*i/N,q[1]+q[3]*i/N,m.vx,m.vy) } const v = Math.hypot(b.vx,b.vy); if (v > this.vmax){ b.vx *= this.vmax/v; b.vy *= this.vmax/v } if (!Number.isFinite(b.x+b.y+b.vx+b.vy)) return this.serve(0) }
          for (const s of [0,1]){ this.m[s].pin = 0; this.limit(this.m[s],s) } const f = Math.exp(-.26*dt); b.vx *= f; b.vy *= f;
        },

        /* ---------- Rivales (y robot): piensan en su propio marco, con su portería en x = 0 ---------- */
        think(s, st, dt){
          const o = this.ai[s], b = this.b, m = this.m[s], F = x => s ? LEN-x : x, bx = F(b.x), by = b.y, vx = s ? -b.vx : b.vx, vy = b.vy, mx = F(m.x), D = m.rm+R; o.t -= dt; o.w = o.go===1 ? (o.w||0)+dt : 0; const hot = o.t <= 0, inc = vx < -30; if (inc && !o.inc){ o.d = (h.rnd()+h.rnd()-1)*(st.err*1.7+24); o.t = Math.max(o.t,st.rt) } o.inc = inc;
          if (hot){
            o.t = st.rt*(.8+h.rnd()*.4); const sp = Math.hypot(vx,vy), lim = sp < 70 ? LEN/2+8 : LEN/2*(.35+st.reach*.65); o.v = st.v;
            if (this.phase==='serve' && this.side!==s || this.phase==='goal'){ o.x = st.home; o.y = MID+Math.sin(this.T*2+s)*18; o.v = st.v*.6; o.go = 0; return }
            if (this.phase==='serve'){ o.x = bx-D-22; o.y = MID+Math.sin(this.T*5)*14; o.v = st.v*.6; o.go = 1; return }
            if (bx < mx-6 && bx < LEN/2){ // se le ha colado: rodear el disco para no meterlo en propia puerta
              o.x = Math.max(m.rm,bx-D); o.y = Math.abs(by-m.y) < D*.8 && mx > bx ? by+(by > MID ? -1 : 1)*(D+5) : by; o.go = 0; o.v = st.v*1.15 }
            else if (bx < lim && (vx < 150 || bx > mx+30) && vx > -Math.max(260,st.v*1.1)){
              if (!o.go){ o.bank = h.rnd() < st.bank ? (h.rnd()<.5?-1:1) : 0; o.e = (h.rnd()+h.rnd()-1)*st.err*1.5; o.fe = st.feint && h.rnd() < st.feint ? 1 : 0 }
              const foe = this.m[1-s], ay = o.bank ? (o.bank < 0 ? -MID : WID+MID) : MID+(foe.y > MID ? -1 : 1)*GW*.26, tx = LEN, d = Math.hypot(tx-bx,ay-by), nx = (tx-bx)/d, ny = (ay-by)/d, rel = (bx-mx)*nx+(by-m.y)*ny, off = Math.abs((bx-mx)*ny-(by-m.y)*nx);
              if (rel > 0 && off < 9+st.err*.16 && rel < 130 || o.go===2 || o.w > .7){ if (o.fe){ o.fe = 0; o.x = mx-14; o.y = m.y+26*(h.rnd()<.5?-1:1); o.t = .16; o.go = 1; return } o.go = rel < -4 ? 0 : 2; o.ty = clamp(ay+o.e*2.2,o.bank ? -999 : MID-GW,o.bank ? 999 : MID+GW); o.v = st.pow }
              else { o.go = 1; o.x = bx-nx*(D+16)+vx*.12; o.y = by-ny*(D+16)+vy*.12+o.e*.08 } }
            else { o.go = 0; let y = MID+(by-MID)*.42; if (vx < -30 && bx > st.home){ const t = (bx-st.home)/-vx; let q = by+vy*t-R; const w = WID-2*R; q = ((q%(2*w))+2*w)%(2*w); q = (q > w ? 2*w-q : q)+R; const k = clamp(1.2-t*.7,.25,1); y = lerp(y,q,k)+(o.d||0) }
              o.y = clamp(y,MID-GW*.62,MID+GW*.62)+(st.zig ? Math.sin(this.T*5)*24 : 0); o.x = st.home+(vx > 0 || bx > LEN*.6 ? 16 : 0)+Math.sin(this.T*1.7)*4 }
          }
          if (o.go===2){ // golpe: corre por la línea disco-objetivo corrigiendo el desvío
            const d = Math.hypot(LEN-bx,o.ty-by), nx = (LEN-bx)/d, ny = (o.ty-by)/d, rx = bx-mx, ry = by-m.y, rel = rx*nx+ry*ny, off = rx*-ny+ry*nx; if (rel < 0 || rel > 190){ o.go = 0; o.t = 0 } else { const t = clamp((rel-D)/st.pow,0,.3), k = Math.min(1,dt*18), q = clamp((off+(vx*-ny+vy*nx)*t)*14,-420,420), wx = nx*st.pow-ny*q, wy = ny*st.pow+nx*q; m.ax = lerp(m.ax,F(wx)-F(0),k); m.ay = lerp(m.ay,wy,k); m.x += m.ax*dt; m.y += m.ay*dt; return } }
          const X = F(o.x), dx = X-m.x, dy = o.y-m.y, d = Math.hypot(dx,dy), v = Math.min(o.v,d*14), k = Math.min(1,dt*13); m.ax = lerp(m.ax,d > .5 ? dx/d*v : 0,k); m.ay = lerp(m.ay,d > .5 ? dy/d*v : 0,k); m.x += m.ax*dt; m.y += m.ay*dt;
        },
        cpu(dt){ const cy = Math.floor((this.level-1)/10), k = 1+Math.min(.4,cy*.06), z = cy ? Math.min(.95,.6+cy*.1) : 0, r = {...this.riv}; if (z) for (const q of ['v','rt','err','pow','reach']) r[q] = lerp(r[q],RIV[9][q],z); this.think(1,k > 1 ? {...r,v:r.v*k,rt:r.rt/k,err:r.err/k,pow:r.pow*k} : r,dt) },
        bot(dt){ this.think(0,{v:520,rt:.09,err:15,home:62,reach:.9,bank:.35,pow:860},dt) },
        pointer(e){
          if (e.type!=='move' && e.type!=='down' && e.type!=='up') return; const [x,y] = this.tab(e.x,e.y), id = e.id===undefined ? 'm' : e.id; if (e.type==='up'){ delete this.fing[id]; return } let s = 0;
          if (this.two){ if (e.type==='down') this.fing[id] = x > LEN/2 ? 1 : 0; s = id in this.fing ? this.fing[id] : x > LEN/2 ? 1 : 0; if (e.touch && !(id in this.fing)) return }
          const m = this.m[s]; m.tx = x+(e.touch ? (s ? -26 : 26) : 0); m.ty = y; m.kb = 0;
        },
        input(){},
        control(dt){
          const H = h.held, q = k => H.has(k) ? 1 : 0;
          for (const s of this.two ? [0,1] : [0]){ const m = this.m[s]; let kx, ky;
            if (this.two){ ky = s ? q('down1')-q('up1') : q('down2')-q('up2'); const g = s ? q('left') : q('right'); kx = g ? (s ? -1 : 1) : 0; if (ky||kx) m.kb = 1; if (m.kb && !kx){ const hx = s ? LEN-64 : 64; kx = clamp((hx-m.x)/40,-1,1) } }
            else { const a = q('right')-q('left'), b = q('down')-q('up'); if (this.por){ kx = -b; ky = a } else { kx = a; ky = b } if (kx||ky) m.kb = 1 }
            if (m.kb){ m.tx = null; const n = Math.max(1,Math.hypot(kx,ky)), k = Math.min(1,dt*16), V = 560; m.ax = lerp(m.ax,kx/n*V,k); m.ay = lerp(m.ay,ky/n*V,k); m.x += m.ax*dt; m.y += m.ay*dt }
            else if (m.tx!==null){ const dx = m.tx-m.x, dy = m.ty-m.y, d = Math.hypot(dx,dy), v = Math.min(d*Math.min(1,dt*38),2000*dt); if (d > .01){ m.x += dx/d*v; m.y += dy/d*v } } }
        },
        goal(s){
          const b = this.b, sp = Math.hypot(b.vx,b.vy), own = s===0||this.two; this.pt[s]++; this.flip[s] = 0; this.phase = 'goal'; this.t0 = Math.max(...this.pt) >= WIN ? 1.3 : 1.05; this.side = 1-s; this.top = Math.max(this.top,sp); this.crowd = 1.4; this.m[s].mood = 'happy'; this.m[1-s].mood = 'sad'; this.m[0].mt = this.m[1].mt = 1.7; this.worst = Math.max(this.worst,this.pt[1]-this.pt[0]);
          const [X,Y] = this.scr(s ? 0 : LEN,MID); h.sfx(own ? 'power' : 'error'); h.noise({f:1300,to:800,d:.7,v:own ? .13 : .06}); fx.shake(9); fx.flash(own ? '#ffffff' : '#0b2a40',.22); fx.ring(X,Y,{color:'#ffe680',r:90,width:12,life:.5}); fx.burst(X,Y,{n:26,colors:['#fff','#bfefff',(s ? this.riv : YOU).col,'#ffe680'],shape:'confetti',speed:330,size:8,life:1.1}); if (own) h.buzz(40);
          if (s===0 && !this.two){ const v = 10+(b.wall && b.last===0 ? 5 : 0)+(sp > 620 ? 5 : 0); this.score += v; const [tx,ty] = this.scr(LEN-92,MID); fx.text(tx,ty,'+'+v,{color:'#ffe680',size:22,stroke:INK}); if (b.last===0){ if (b.wall) h.trophy('banda'); if (sp > 620) h.trophy('misil') } }
        },
        finish(){
          const [a,b] = this.pt, w = a > b, L = this.level, st = [['Marcador',`${a} – ${b}`],['Gol más rápido',Math.round(this.top/10)+' km/h']]; this.phase = 'end';
          if (this.two){ h.sfx('win'); h.over({title:w ? 'Gana el jugador 1' : 'Gana el jugador 2',text:'El hielo pide revancha.',stats:st}); return }
          if (w){ this.score += 50*L+(a-b)*5; if (!b) h.trophy('cero'); if (this.worst >= 3) h.trophy('remonta'); if (L >= 10) h.trophy('yeti'); fx.burst(this.W/2,this.H*.35,{n:60,colors:['#ffe680','#ff5a4e','#5ad1ff','#fff'],shape:'confetti',speed:380,size:9,life:1.6}); h.win({title:`Has ganado a ${this.riv.n}`,text:b ? 'Siguiente rival al hielo.' : 'Ni un gol encajado. Vaya muralla.',stats:st}) }
          else { h.sfx('lose'); h.over({title:`Gana ${this.riv.n}`,text:`${this.riv.say}. Busca por ahí su punto flaco.`,stats:st}) }
        },
        anim(dt){ this.T += dt; this.crowd = Math.max(0,this.crowd-dt*.8); for (const i of [0,1]){ const m = this.m[i]; m.hit = Math.max(0,m.hit-dt*6); m.mt = Math.max(0,m.mt-dt); if (!m.mt && this.phase!=='end') m.mood = this.pt[1-i]===WIN-1 && this.pt[i] < WIN-1 ? 'tense' : ''; this.flip[i] = Math.min(1,this.flip[i]+dt*2.8); if (this.flip[i] > .5) this.shown[i] = this.pt[i] } },
        update(dt){
          this.anim(dt); const b = this.b; if (!h.demo) this.control(dt); if (!this.two) this.cpu(dt);
          for (const s of [0,1]){ const m = this.m[s]; this.limit(m,s); const k = Math.min(1,dt*60); m.vx = clamp(lerp(m.vx,(m.x-m.ox)/dt,k),-1100,1100); m.vy = clamp(lerp(m.vy,(m.y-m.oy)/dt,k),-1100,1100) }
          const old = this.m.map(m => [m.x,m.y]); this.step(dt); this.m.forEach((m,i) => { if (this.phase==='serve'){ m.ox = m.x; m.oy = m.y } else { m.ox = m.pin2 ? m.x : old[i][0]; m.oy = m.pin2 ? m.y : old[i][1] } m.pin2 = 0 });
        },
        step(dt){
          const b = this.b; if (this.phase==='end') return;
          if (this.phase==='serve'){ this.t0 -= dt; for (const s of [0,1]){ const m = this.m[s], dx = m.x-b.x, dy = m.y-b.y, d = Math.hypot(dx,dy)||1, D = m.rm+R+3; if (d < D){ m.x = b.x+dx/d*D; m.y = b.y+dy/d*D } } if (this.t0 <= 0){ this.phase = 'play'; h.sfx('drop'); const [X,Y] = this.scr(b.x,b.y); fx.ring(X,Y,{color:'#5ad1ff',r:34,width:4}) } return }
          if (this.phase==='goal'){ this.t0 -= dt; if (this.b.x > -40 && this.b.x < LEN+40){ b.x += b.vx*dt*.5; b.vx *= Math.exp(-3*dt) } if (this.trail.length) this.trail.shift(); if (this.t0 <= 0){ if (Math.max(...this.pt) >= WIN) this.finish(); else this.serve(this.side) } return }
          this.physics(dt); if (this.phase!=='play') return; b.r += dt*(2+Math.hypot(b.vx,b.vy)*.006); this.tt = (this.tt||0)+dt; if (this.tt > .011){ this.tt = 0; this.trail.push([b.x,b.y]); if (this.trail.length > 13) this.trail.shift() }
          if (b.x < -R) return this.goal(1); if (b.x > LEN+R) return this.goal(0);
          // nadie puede dormirse con el disco: a los 7 s cambia de campo
          const s = b.x > LEN/2 ? 1 : 0; if (s===this.side) this.hold += dt; else { this.side = s; this.hold = 0 } if (this.hold > 7){ h.sfx('flag'); fx.text(this.W/2,this.por ? this.oy+344 : 226,'¡Cambio de saque!',{color:'#fff',size:16,stroke:INK,life:1.2}); this.serve(1-s) }
        },
        after(dt){ this.anim(dt); for (const i of [0,1]) this.m[i].mood = this.pt[i] >= WIN ? 'happy' : 'sad'; if (this.two||this.pt[0] >= WIN) this.crowd = 1 },
        hud(){ return [{k:'Marcador',v:`${this.pt[0]} – ${this.pt[1]}`}] },

        /* ---------- Dibujo ---------- */
        scene(c){ // cielo con aurora, montes y lago; la mesa va encima
          const W = this.W, H = this.H, hy = (this.por ? this.oy : 0)+58; c.fillStyle = vgrad(c,0,hy+20,'#0b2b47','#175a78','#4fa9b8'); c.fillRect(0,0,W,H);
          for (let i=0;i<26;i++) dot(c,hash(i)*W,hash(i+50)*(hy-24),.8+hash(i+9),alpha('#ffffff',.7)); for (const [y,col,a] of [[hy*.34,'#7dffc4',.34],[hy*.5,'#5be8d8',.3]]){ c.beginPath(); c.moveTo(-10,y); for (let x=0;x<=W+20;x+=16) c.lineTo(x,y+Math.sin(x*.021+a*20)*9); for (let x=W+20;x>=-10;x-=16) c.lineTo(x,y+22+Math.sin(x*.026+a*9)*8); c.closePath(); c.fillStyle = vgrad(c,y-9,y+30,alpha(col,0),alpha(col,a),alpha(col,0)); c.fill() }
          for (let i=0;i<W/52+1;i++){ const x = i*56-14, q = 24+hash(i+3)*22; poly(c,[[x-44,hy+4],[x,hy-q],[x+44,hy+4]],'#2f7590'); poly(c,[[x-44,hy+4],[x,hy-q],[x-4,hy+4]],'#3d8ba4'); poly(c,[[x-13,hy-q*.68],[x,hy-q],[x+13,hy-q*.68],[x+4,hy-q*.56],[x-3,hy-q*.7],[x-8,hy-q*.54]],'#eefbff') }
          c.fillStyle = '#d5f1fa'; c.fillRect(0,hy,W,H); for (let i=0;i<W/38+1;i++) ell(c,i*40,hy+3,30,8+hash(i)*5,i%2 ? '#eefbff' : '#e2f7fd'); c.fillStyle = vgrad(c,hy+8,H,'#c9ecf7','#8fcfe4'); c.fillRect(0,hy+12,W,H); for (let i=0;i<26;i++){ const x = hash(i+4)*W, y = hy+20+hash(i+31)*(H-hy); ell(c,x,y,16+hash(i)*26,3+hash(i+2)*4,alpha('#ffffff',.32)) }
        },
        table(c){ // en coordenadas de mesa
          const por = this.por, ring = (g,r,f) => { rr(c,-g,-g,LEN+g*2,WID+g*2,r); c.fillStyle = f; c.fill() }, sh = por ? [-8,5] : [5,8]; c.save(); c.translate(sh[0],sh[1]); ring(21,RC+20,alpha('#0b3a55',.38)); c.restore(); ring(21,RC+20,'#164766'); c.save(); if (por) c.translate(2,-2); else c.translate(-1,-2); ring(18,RC+18,'#2a76a0'); ring(13,RC+13,'#3c93c0'); c.restore(); ring(6,RC+6,'#0f3a56');
          // boca de las porterías
          for (const s of [0,1]){ box(c,s ? LEN-4 : -20,MID-GW/2,24,GW,5,'#07202f'); for (let i=0;i<7;i++) c.fillStyle = alpha('#5ad1ff',.18), c.fillRect(s ? LEN+2 : -17,MID-GW/2+12+i*16,14,2) }
          c.save(); rr(c,0,0,LEN,WID,RC); c.clip(); c.fillStyle = '#e6f9ff'; c.fillRect(0,0,LEN,WID); const g = c.createLinearGradient(0,0,LEN,WID); g.addColorStop(0,'#f7feff'); g.addColorStop(.6,'#dcf5fd'); g.addColorStop(1,'#c2e9f6'); c.fillStyle = g; c.fillRect(0,0,LEN,WID); for (const [a,w] of [[60,34],[120,12],[300,52],[390,16]]) poly(c,[[a,0],[a+w,0],[a+w-90,WID],[a-90,WID]],alpha('#ffffff',.5));
          for (let i=0;i<20;i++){ const x = hash(i)*LEN, y = hash(i+20)*WID, a = hash(i+40)*3; c.beginPath(); c.arc(x,y,20+hash(i+60)*50,a,a+.6); c.lineWidth = 1.2; c.strokeStyle = alpha('#8fcfe4',.55); c.stroke() } c.fillStyle = alpha('#9fd6e8',.55); for (let x=24;x<LEN;x+=26) for (let y=25;y<WID;y+=26) c.fillRect(x,y,1.8,1.8);
          c.lineWidth = 5; c.strokeStyle = alpha('#ff5a4e',.62); c.beginPath(); c.moveTo(LEN/2,0); c.lineTo(LEN/2,WID); c.stroke(); c.strokeStyle = alpha('#2f8fd0',.5); c.lineWidth = 4; c.beginPath(); c.arc(LEN/2,MID,46,0,TAU); c.stroke(); dot(c,LEN/2,MID,6,alpha('#ff5a4e',.8)); for (const s of [0,1]){ const x = s*LEN; c.beginPath(); c.arc(x,MID,GW*.66,0,TAU); c.fillStyle = alpha(s ? '#5ad1ff' : '#ff5a4e',.13); c.fill(); c.strokeStyle = alpha('#ff5a4e',.5); c.lineWidth = 3; c.stroke() }
          c.restore(); c.fillStyle = alpha('#ff5a4e',.8); for (const s of [0,1]) c.fillRect(s ? LEN-3 : 0,MID-GW/2,3,GW); for (const s of [0,1]) for (const q of [-1,1]){ dot(c,s*LEN,MID+q*(GW/2+3),6.5,'#c23a30'); dot(c,s*LEN,MID+q*(GW/2+3),4.4,'#ff7468') }
        },
        snow(c){ // nieve sobre los bordes, en pantalla
          const P = this.por ? [[12,this.oy+70,40],[300,this.oy+74,34],[10,this.oy+600,36],[306,this.oy+607,44]] : [[14,80,44],[540,82,40],[18,372,40],[536,372,48]]; for (const [x,y,r] of P){ ell(c,x+2,y+4,r,11,alpha('#0b3a55',.25)); ell(c,x,y,r,11,'#cfeef8'); ell(c,x-3,y-3,r*.86,9,'#fff') } },
        mallet(c, s){
          const m = this.m[s], [X,Y] = this.scr(m.x,m.y), col = s ? this.riv.col : YOU.col, r = m.rm, k = 1+Math.sin(m.hit*Math.PI)*.08; ell(c,X+5,Y+8,r*1.02,r*.98,alpha('#0b3a55',.32)); c.save(); c.translate(X,Y); c.scale(k,k); dot(c,0,1.5,r,darken(col,.34)); dot(c,0,0,r-.6,darken(col,.1)); dot(c,-1.2,-1.6,r-3.4,col); c.beginPath(); c.arc(-1,-1.4,r-5.5,Math.PI*.95,Math.PI*1.6); c.lineWidth = 3; c.strokeStyle = lighten(col,.5); c.lineCap = 'round'; c.stroke();
          dot(c,1.5,3,r*.56,alpha('#0b2030',.28)); dot(c,0,0,r*.54,darken(col,.26)); dot(c,-.8,-1.4,r*.46,lighten(col,.16)); ell(c,-r*.17,-r*.22,r*.17,r*.11,alpha('#ffffff',.75),-.6); c.restore();
        },
        puck(c){
          const b = this.b, n = this.trail.length, sp = Math.hypot(b.vx,b.vy), hot = sp > 560; this.trail.forEach((q,i) => { const [x,y] = this.scr(q[0],q[1]), k = i/n; c.globalAlpha = k*(hot ? .75 : .28); dot(c,x,y,R*(.2+k*.7),hot ? (i%2 ? '#ff9a3e' : '#ffd84a') : '#7fd3ef') }); c.globalAlpha = 1; if (this.phase==='goal' && (b.x < -34||b.x > LEN+34)) return;
          let [X,Y] = this.scr(b.x,b.y), z = 1; if (this.phase==='serve'){ const q = clamp(1-this.t0/.75,0,1); z = lerp(2,1,ease.bounce(q)); c.globalAlpha = Math.min(1,q*4); const p = (this.T*2)%1; c.globalAlpha *= 1-p; c.beginPath(); c.arc(X,Y,R+p*18,0,TAU); c.lineWidth = 3; c.strokeStyle = '#2f8fd0'; c.stroke(); c.globalAlpha = Math.min(1,q*4) } ell(c,X+3+(z-1)*20,Y+5+(z-1)*30,R,R*.96,alpha('#0b3a55',.35)); c.save(); c.translate(X,Y-(z-1)*30); c.scale(z,z); dot(c,0,1.2,R,'#101f2c'); dot(c,0,0,R-.4,'#263f54'); dot(c,-.7,-.9,R-3,'#35566f'); c.save(); c.rotate(b.r); for (let i=0;i<3;i++){ c.rotate(TAU/3); box(c,3,-1.5,5.6,3,1.5,'#ffd84a') } c.restore(); dot(c,0,0,2.8,'#ffd84a'); ell(c,-4,-6,3.6,1.8,alpha('#ffffff',.5),-.6); c.restore(); c.globalAlpha = 1;
        },
        head(c){
          const W = this.W, T = this.T, y0 = this.por ? this.oy : 0; // gorros del público asomando tras la nieve
          const cols = ['#ff5a4e','#ffc02e','#46c08a','#f7f3ea','#ff8fb1','#3c93c0']; for (let i=0;i<W/21+1;i++){ if (hash(i+77) < .16) continue; const x = 6+i*21, j = this.crowd > 0 ? -Math.abs(Math.sin(T*9+hash(i)*7))*8*Math.min(1,this.crowd*1.6) : Math.sin(T*1.7+i)*.8, y = y0+56+j, k = cols[(hash(i+5)*6)|0], q = ['#f2c39c','#c98a5e','#8f5a3c'][(hash(i+15)*3)|0]; dot(c,x,y,7,q); const e = clamp((this.scr(this.b.x,this.b.y)[0]-x)/200,-1,1)*1.5; c.fillStyle = INK; c.fillRect(x-3+e,y-1,1.7,2.2); c.fillRect(x+1.4+e,y-1,1.7,2.2); c.beginPath(); c.arc(x,y-3,7.6,Math.PI,TAU); c.fillStyle = k; c.fill(); box(c,x-8.4,y-5,16.8,4,2,lighten(k,.4)); dot(c,x,y-11.6,3,lighten(k,.4)) }
          for (let i=0;i<W/30+1;i++) ell(c,i*32+4,y0+67,22,7,'#eefbff'); c.fillStyle = '#eefbff'; if (!this.por) c.fillRect(0,y0+66,W,5);
          [[33,YOU,0],[W-33,this.riv,1]].forEach(([x,f,s]) => { const y = y0+36, m = this.m[s].mood, bg = m==='happy' ? '#ffe680' : m==='sad' ? '#7f9fb5' : '#a9e4fa'; dot(c,x+1,y+4,28,alpha('#0b2030',.35)); dot(c,x,y,28,'#8a5630'); dot(c,x,y-1,27,'#c08650'); dot(c,x,y,23.5,bg); c.save(); c.beginPath(); c.arc(x,y,23.5,0,TAU); c.clip(); if (m==='happy'){ c.save(); c.translate(x,y); c.rotate(T); for (let i=0;i<7;i++){ c.rotate(TAU/7); poly(c,[[0,0],[40,-7],[40,7]],alpha('#ffffff',.5)) } c.restore() } c.translate(x,y+5); c.scale(.86,.86); const q = this.scr(this.b.x,this.b.y); face(c,f,m,T+s,[(q[0]-x)/140,(q[1]-y)/140],(T+s*1.3)%3.3 < .12); c.restore() });
          // marcador de madera colgado de dos cuerdas
          const cx = W/2, sw = Math.sin(T*1.3)*.012+(this.crowd > 0 ? Math.sin(T*12)*.02*this.crowd : 0); c.save(); c.translate(cx,y0-8); c.rotate(sw); line(c,[[-36,-60],[-36,14]],2.4,'#d9c29a'); line(c,[[36,-60],[36,14]],2.4,'#d9c29a'); box(c,-53,15,108,54,10,alpha('#0b2030',.35)); box(c,-54,11,108,54,10,'#6b4128'); box(c,-54,11,108,50,10,'#a06a40'); box(c,-49,14,98,3,1.5,'#cf9a68');
          for (const s of [0,1]){ const x = s ? 6 : -44, f = this.flip[s], k = f < .5 ? 1-f*2 : ease.out(f*2-1); box(c,x,19,38,29,6,'#0f3a56'); c.save(); c.translate(x+19,33.5); c.scale(1,Math.max(.05,k)); text(c,String(this.shown[s]),0,1,{size:20,color:s ? lighten(this.riv.col,this.riv.k==='pinguino' ? .7 : .35) : '#ff9a90'}); c.restore(); for (let i=0;i<WIN;i++) dot(c,x+3+i*5.4,55,2.2,i < this.pt[s] ? '#ffe680' : alpha('#2b1408',.5)) } c.restore();
        },
        draw(c){
          const W = this.W, H = this.H; sprite(c,`hockey-${W}-${H}`,W+20,H+20,q => { q.translate(10,10); q.save(); this.scene(q); q.restore(); q.save(); if (this.por){ q.translate(30,this.oy+594); q.transform(0,-1,1,0,0,0) } else q.translate(30,96); this.table(q); q.restore(); this.snow(q) },-10,-10);
          this.puck(c); this.mallet(c,0); this.mallet(c,1); this.head(c);
          for (let i=0;i<16;i++){ const v = 14+hash(i)*20, y = (hash(i+8)*H+this.T*v)%H, x = (hash(i+3)*W+Math.sin(this.T*.8+i)*14+W)%W; dot(c,x,y,1.1+hash(i+6)*1.4,alpha('#ffffff',.75)) }
        }
      };
    }
  });
})();
