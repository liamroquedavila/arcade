/* Minigolf: visto desde arriba. 18 hoyos dibujados a mano y después recorridos generados sobre un camino siempre abierto. */
(() => {
  const {clamp, lerp, ease, rng, mix, lighten, darken, alpha, text, rr, box, dot, poly, vgrad, sprite, TAU} = Arcade;
  const ell = (c,x,y,rx,ry,f,rot=0) => { c.beginPath(); c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),rot,0,TAU); c.fillStyle = f; c.fill() };
  const line = (c,pts,w,col) => { c.beginPath(); pts.forEach((p,i) => i ? c.lineTo(p[0],p[1]) : c.moveTo(p[0],p[1])); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke() };
  // El campo mide 560 x 330. En vertical solo se gira el dibujo: la física es la misma.
  const LX = 560, LY = 330, R = 6, TH = 4, CUP = 10, VMAX = 740, INK = '#1d3b3f';
  const rect = (x,y,w,h) => [[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
  /* o contornos · b bloques [x,y,w,h] o polígonos · s arena [x,y,rx,ry] · w agua [x,y,rx,ry] · W agua rectangular [x,y,w,h]
     r cuestas [x,y,w,h,ax,ay] · m molinos [x,y,brazo,giro] · t túneles [x,y,x2,y2,ángulo] · c topes [x,y,r]
     g puertas [x,y,w,h,dx,dy,ritmo] · a salida · z hoyo · p par */
  const HO = [
    {n:'Primer golpe', p:2, a:[85,165], z:[465,165], o:[[[45,115],[515,115],[530,130],[530,200],[515,215],[45,215],[30,200],[30,130]]]},
    {n:'La esquina', p:3, a:[85,245], z:[450,75], o:[[[30,195],[400,195],[400,30],[500,30],[500,235],[435,300],[30,300]]]},
    {n:'La playita', p:3, a:[80,165], z:[475,165], o:[rect(30,75,500,180)], s:[[285,165,46,58]]},
    {n:'Dos orillas', p:3, a:[80,165], z:[480,165], o:[rect(30,50,500,230)], w:[[285,165,74,50]]},
    {n:'Zigzag', p:3, a:[90,90], z:[470,245], o:[rect(30,40,500,250)], b:[[178,40,22,160],[350,130,22,160]]},
    {n:'El molino', p:3, a:[80,165], z:[480,165], o:[rect(30,95,500,140)], m:[[285,165,54,1.05]]},
    {n:'Cuesta arriba', p:3, a:[80,165], z:[480,165], o:[rect(30,95,500,140)], r:[[200,95,150,140,-190,0]], c:[[412,165,13]]},
    {n:'El túnel', p:3, a:[80,220], z:[480,110], o:[rect(30,90,215,170),rect(325,60,205,210)], t:[[205,130,365,225,0]], b:[[150,90,16,80]]},
    {n:'Los topes', p:3, a:[80,165], z:[490,165], o:[rect(30,50,500,230)], c:[[210,110,15],[210,220,15],[290,165,17],[370,100,15],[370,230,15],[435,165,13]]},
    {n:'La herradura', p:4, a:[80,80], z:[85,250], o:[[[30,30],[480,30],[530,80],[530,250],[480,300],[30,300],[30,200],[420,200],[420,130],[30,130]]], s:[[260,275,60,24]]},
    {n:'El puentecito', p:3, a:[80,95], z:[480,230], o:[rect(30,55,500,220)], W:[[215,55,130,86],[215,189,130,86]]},
    {n:'Puerta corredera', p:3, a:[80,165], z:[480,120], o:[rect(30,55,500,220)], b:[[268,55,24,54],[268,221,24,54]], g:[[268,141,24,48,0,32,1.3]], s:[[430,235,60,26]]},
    {n:'Doble molino', p:3, a:[75,165], z:[490,165], o:[rect(30,90,500,150)], m:[[210,165,58,1],[365,165,58,-1.25]]},
    {n:'Ladera al río', p:3, a:[80,110], z:[480,100], o:[rect(30,45,500,240)], r:[[180,45,200,190,0,105]], W:[[180,237,200,48]]},
    {n:'El embudo', p:4, a:[75,85], z:[492,165], o:[[[30,40],[190,40],[290,130],[370,130],[370,50],[530,50],[530,280],[370,280],[370,200],[290,200],[190,290],[30,290]]], c:[[430,165,15],[455,105,12],[455,225,12]], s:[[165,75,40,22],[165,255,40,22]]},
    {n:'Dos bocas', p:3, a:[80,165], z:[490,100], o:[rect(30,50,190,230),rect(300,40,230,120),rect(300,190,230,110)], t:[[180,85,335,100,0],[180,245,335,245,0],[500,245,515,140,-1.571]], c:[[130,165,13]], s:[[420,245,34,30]]},
    {n:'La montaña', p:5, a:[80,80], z:[475,80], o:[rect(30,30,500,270)], b:[[180,30,22,180],[355,30,22,180]], r:[[30,130,150,70,0,-60],[202,120,153,90,0,130],[377,130,153,80,0,120]], s:[[280,275,38,18]]},
    {n:'El gran castillo', p:5, a:[75,240], z:[480,85], o:[[[30,190],[200,190],[200,30],[330,30],[330,190],[390,190],[390,30],[530,30],[530,300],[30,300]]], b:[[250,150,30,60]], m:[[295,250,36,1.1]], g:[[390,170,58,16,41,0,1.1]], w:[[262,75,32,24]], c:[[432,130,11]]}];

  // Recorrido generado: camino de celdas vecinas; los obstáculos siempre dejan más sitio que la bola
  function make(n){
    const r = rng(n*2654435+17), C = 100, Q = 90, hard = Math.min(1,(n-18)/30), want = 4+Math.floor(r()*(2+hard*2.4)); let P; for (let t=0;t<200;t++){ P = [[0,Math.floor(r()*3)]]; while (P.length < want+1){ const [x,y] = P[P.length-1], o = [[1,0],[0,1],[0,-1],[-1,0]].map(d => [x+d[0],y+d[1]]).filter(q => q[0]>=0&&q[0]<5&&q[1]>=0&&q[1]<3&&!P.some(k => k[0]===q[0]&&k[1]===q[1])); if (!o.length) break; P.push(o[Math.floor(r()*o.length*.999)]) } if (P.length===want+1 && P[want][0] >= 2) break; P = null } if (!P) P = [[0,1],[1,1],[2,1],[3,1],[4,1]];
    const cen = q => [80+q[0]*C,75+q[1]*Q], o = P.map(q => rect(30+q[0]*C,30+q[1]*Q,C,Q)), segs = [], H = {n:['Recorrido salvaje','Vuelta larga','Camino torcido','Paseo con sustos'][n%4]+' '+(n-18), o, segs, s:[],w:[],r:[],m:[],c:[],g:[],b:[],W:[],t:[], a:cen(P[0]), z:cen(P[want]), gen:1};
    P.forEach((q,i) => { for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const k = [q[0]+dx,q[1]+dy], j = P.findIndex(v => v[0]===k[0]&&v[1]===k[1]); if (Math.abs(j-i)===1 && j >= 0) continue; const x = 30+q[0]*C, y = 30+q[1]*Q; segs.push(dx ? [x+(dx>0?C:0),y,x+(dx>0?C:0),y+Q] : [x,y+(dy>0?Q:0),x+C,y+(dy>0?Q:0)]) }
      if (!i || i===want) return; const u = [q[0]-P[i-1][0],q[1]-P[i-1][1]], v = [P[i+1][0]-q[0],P[i+1][1]-q[1]], [x,y] = cen(q);
      if (u[0]!==v[0] || u[1]!==v[1]){ const sx = u[0]||-v[0], sy = u[1]||-v[1], X = x+sx*C/2, Y = y+sy*Q/2; H.b.push([[X,Y],[X-sx*38,Y],[X,Y-sy*38]]); return }
      const t = r(), vert = u[1]!==0, s = r()<.5?-1:1; if (t < .2) H.s.push([x+(vert?s*20:0),y+(vert?0:s*18),vert?24:32,vert?30:22]); else if (t < .38) H.c.push([x+(vert?s*8:0),y+(vert?0:s*8),13]); else if (t < .56) H.m.push([x,y,vert?33:29,s*(.9+hard*.7)]); else if (t < .72) H.r.push([x-C/2,y-Q/2,C,Q,-u[0]*(110+hard*60),-u[1]*(110+hard*60)]); else if (t < .86) H.w.push([x+(vert?s*30:0),y+(vert?0:s*27),16,14]); else H.g.push(vert ? [x-20,y-6,40,12,28,0,1.1+hard*.7] : [x-6,y-18,12,36,0,25,1.1+hard*.7]) });
    H.p = Math.max(2,Math.round(want*.45)+1+(H.m.length+H.g.length+H.r.length > 1?1:0)); return H }
  const pip = (P,x,y) => { let k = false; for (let i=0,j=P.length-1;i<P.length;j=i++){ const a = P[i], b = P[j]; if ((a[1]>y)!==(b[1]>y) && x < (b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]) k = !k } return k };
  // Prepara un hoyo: paredes como segmentos y listas vacías donde no haya nada
  function build(n){ const d = n <= 18 ? HO[n-1] : make(n), H = Object.assign({s:[],w:[],W:[],r:[],m:[],t:[],c:[],g:[],b:[]},d), S = H.segs ? H.segs.slice() : []; H.bp = H.b.map(b => Array.isArray(b[0]) ? b : rect(...b)); const loop = P => P.forEach((p,i) => { const q = P[(i+1)%P.length]; S.push([p[0],p[1],q[0],q[1]]) }); if (!d.segs) H.o.forEach(loop); H.edge = S.slice(); H.bp.forEach(loop); H.S = S; return H }
  const names = n => n <= 18 ? HO[n-1].n : make(n).n;
  const WO = [
    {g:['#3b9a7c','#348b70'], t:['#b9e25a','#abd84c'], wd:['#d9743f','#a94f2a','#f29a5e'], deco:['bush','flor','seta','bush','flor'], sh:'#1b5a4c', wa:['#3fb6d8','#2795bd']},
    {g:['#f0c987','#e8bd78'], t:['#8fd46a','#80c85c'], wd:['#3f8fa8','#2a6a82','#6cb9cc'], deco:['palma','roca','cactus','roca','palma'], sh:'#b5834a', wa:['#36c0c4','#1f9da8']},
    {g:['#dcecf0','#cfe3ea'], t:['#7fd0a0','#70c493'], wd:['#c2475a','#8f2f42','#e57a86'], deco:['pino','nieve','pino','muneco','nieve'], sh:'#8fb2c2', wa:['#5fc3e6','#3d9fcc']}];

  /* ---------- Adornos (vistos casi desde arriba, siempre derechos) ---------- */
  const DECO = {
    bush:q => { dot(q,24,28,15,'#1f6b52'); for (const [x,y,r] of [[15,25,9],[31,24,10],[23,17,10],[24,29,11]]) dot(q,x,y,r,'#2f8a5f'); for (const [x,y,r] of [[14,22,5.5],[28,19,6],[21,14,5]]) dot(q,x,y,r,'#54ad72') },
    flor:q => { for (const [x,y,k] of [[14,20,'#ff8fa8'],[32,16,'#ffd84a'],[24,34,'#fff6e0']]){ ell(q,x+4,y+7,5,2.6,'#2a7a5c',.6); for (let i=0;i<5;i++) dot(q,x+Math.cos(i*TAU/5)*4.6,y+Math.sin(i*TAU/5)*4.6,3.6,k); dot(q,x,y,2.8,k==='#ffd84a'?'#d9743f':'#ffb53a') } },
    seta:q => { ell(q,24,34,8,4,'#2a7a62'); box(q,20,22,8,13,4,'#fff0d8'); q.beginPath(); q.ellipse(24,22,14,11,0,Math.PI,TAU); q.quadraticCurveTo(24,28,10,22); q.fillStyle = '#e2503f'; q.fill(); for (const [x,y,r] of [[18,17,2.6],[27,14.5,2.2],[31,20,1.9]]) dot(q,x,y,r,'#fff0d8') },
    palma:q => { ell(q,30,36,14,6,'#c99c5c'); line(q,[[25,38],[24,24]],5,'#9a6238'); for (let i=0;i<7;i++){ const a = i*TAU/7+.3; q.beginPath(); q.moveTo(24,20); q.quadraticCurveTo(24+Math.cos(a-.35)*14,20+Math.sin(a-.35)*12,24+Math.cos(a)*20,20+Math.sin(a)*17); q.quadraticCurveTo(24+Math.cos(a+.45)*10,20+Math.sin(a+.45)*9,24,20); q.fillStyle = i%2?'#2f8f62':'#46ad72'; q.fill() } dot(q,22,20,2.6,'#8a5230'); dot(q,27,21,2.4,'#8a5230') },
    roca:q => { ell(q,27,33,15,7,'#cfa263'); poly(q,[[9,30],[14,17],[26,12],[38,21],[39,32],[24,36]],'#b06f4c'); poly(q,[[9,30],[14,17],[26,12],[24,25]],'#d99268'); poly(q,[[24,25],[38,21],[39,32],[24,36]],'#91563b') },
    cactus:q => { ell(q,28,38,12,5,'#cfa263'); line(q,[[24,36],[24,14]],10,'#2f8a68'); line(q,[[24,28],[13,27],[13,20]],6.5,'#2f8a68'); line(q,[[24,24],[35,23],[35,15]],6.5,'#2f8a68'); line(q,[[22,34],[22,14]],2.6,'#5cb88c'); dot(q,24,9,3.4,'#ff7a8a') },
    pino:q => { ell(q,29,39,13,5,'#a9c6d2'); box(q,21,33,6,8,2,'#7d5138'); for (const [y,w] of [[36,17],[26,14],[17,10]]){ poly(q,[[24-w,y],[24,y-17],[24+w,y]],'#1f6f68'); poly(q,[[24-w,y],[24,y-17],[24-1,y]],'#2f8a7c'); poly(q,[[24-w*.42,y-9.5],[24,y-17],[24+w*.42,y-9.5],[24,y-7]],'#ffffff') } },
    nieve:q => { ell(q,26,32,17,7,'#a9c6d2'); ell(q,24,29,16,9,'#ffffff'); ell(q,19,26,7,3.6,'#f1f8fb'); ell(q,31,32,8,4,'#cfe0e8') },
    muneco:q => { ell(q,29,40,13,5,'#a9c6d2'); dot(q,24,31,11,'#e2edf2'); dot(q,22.6,30,9.8,'#ffffff'); dot(q,24,16,8,'#e2edf2'); dot(q,23.2,15.2,7,'#ffffff'); box(q,17,20,14,4,2,'#c2475a'); box(q,28,21,4,9,2,'#c2475a'); dot(q,21,14,1.2,INK); dot(q,26,14,1.2,INK); poly(q,[[23.5,16],[31,18],[23.5,18.2]],'#f08a3c') }};

  Arcade.add({
    id:'minigolf', name:'Minigolf', cat:'deportes', w:640, h:400, color:'#b9dc1f', world:'#2c7566', levels:'libre',
    tagline:'Dieciocho hoyos con molinos, túneles y muy mala idea.',
    how:[['Arrastrar hacia atrás','Apuntar y dar fuerza; suelta para golpear'],['← →','Con teclado: girar'],['↑ ↓','Fuerza'],['Espacio','Golpear']],
    levelNames:n => names(n),
    trophies:[
      {id:'uno',name:'Hoyo en uno',desc:'Emboca de un solo golpe'},
      {id:'bajo',name:'Bajo par',desc:'Termina un hoyo con menos golpes que el par'},
      {id:'billar',name:'Billar',desc:'Emboca tras tres rebotes en el mismo golpe'},
      {id:'nueve',name:'Media vuelta',desc:'Supera el hoyo 9'},
      {id:'dieciocho',name:'Vuelta completa',desc:'Supera el gran castillo, el hoyo 18'}],
    song:{bpm:116, swing:.12, tracks:[
      {w:'triangle',v:.13,len:.7,seq:[
        'G5 . . E5 . . C5 . D5 . E5 . . . G4 .','A4 . . C5 . . E5 . D5 . . . . . . .','F5 . . D5 . . A4 . C5 . D5 . . . F5 .','E5 . . D5 . . B4 . G4 . . . . . . .',
        'G5 . . E5 . . C5 . D5 . E5 . . . A5 .','A5 . . G5 . . E5 . C5 . . . D5 . E5 .','F5 . E5 . D5 . A4 . B4 . D5 . F5 . . .','E5 . D5 . C5 . . . C5 . . . . . . .']},
      {w:'triangle',v:.23,len:.65,seq:[
        'C3 . . . . . G2 . C3 . . . . . E3 .','A2 . . . . . E3 . A2 . . . . . C3 .','D3 . . . . . A2 . D3 . . . . . F3 .','G2 . . . . . D3 . G2 . . . . . B2 .',
        'C3 . . . . . G2 . C3 . . . . . B2 .','A2 . . . . . E3 . A2 . . . . . G2 .','F2 . . . . . C3 . G2 . . . . . D3 .','C3 . . . . . G2 . C3 . . . G2 . . .']},
      {w:'square',v:.026,len:.3,lp:2200,seq:[
        '. . E4+G4+B4 . E4+G4+B4 . . E4+G4+B4 . . E4+G4+B4 . E4+G4+B4 . . .','. . E4+G4+C5 . E4+G4+C5 . . E4+G4+C5 . . E4+G4+C5 . E4+G4+C5 . . .','. . F4+A4+C5 . F4+A4+C5 . . F4+A4+C5 . . F4+A4+C5 . F4+A4+C5 . . .','. . F4+G4+B4 . F4+G4+B4 . . F4+G4+B4 . . F4+G4+B4 . F4+G4+B4 . . .',
        '. . E4+G4+B4 . E4+G4+B4 . . E4+G4+B4 . . E4+G4+B4 . E4+G4+B4 . . .','. . E4+G4+C5 . E4+G4+C5 . . E4+G4+C5 . . E4+G4+C5 . E4+G4+C5 . . .','. . F4+A4+C5 . F4+A4+C5 . . F4+G4+B4 . . F4+G4+B4 . F4+G4+B4 . . .','. . E4+G4+C5 . E4+G4+C5 . . E4+G4+C5 . . . . . . . .']}],
      drums:{k:'x.......x.....x.',h:'x.xxx.x.x.xxx.x.',s:'......x.....x...'}},
    demoLevel:6,
    view:a => a < .85 ? {w:360, h:Math.round(clamp(360/a,600,790))} : {w:640, h:400},
    create(h, A){
      const fx = h.fx;
      return {
        start(L, carry){
          this.F = build(L); this.th = WO[Math.floor((L-1)/6)%3]; this.T = 0; this.hits = 0; this.tot = carry ? this.tot||0 : 0; const [x,y] = this.F.a; this.b = {x,y,vx:0,vy:0,rest:1,q:0}; this.from = [x,y]; this.ph = 'aim'; this.pt = 0; this.drag = null; this.trail = []; this.bo = null; this.field = null; this.pw = .45; this.an = Math.atan2(this.F.z[1]-y,this.F.z[0]-x); if (L===2) this.an = 0; this.kh = 0; this.bn = 0; this.lim = this.F.p+(L<3?7:L<10?5:L<19?4:3); this.club = 0; this.done = 0; this.deco();
        },
        /* ---------- Pantalla <-> campo ---------- */
        get por(){ return this.W < this.H },
        get off(){ return this.por ? [(this.W-LY)/2, (this.H-LX)/2] : [(this.W-LX)/2,(this.H-LY)/2+2] },
        scr(x,y){ const o = this.off; return this.por ? [o[0]+y, o[1]+LX-x] : [o[0]+x, o[1]+y] },
        dir(dx,dy){ return this.por ? [dy,-dx] : [dx,dy] },
        light(k){ return this.por ? [-.8*k,.55*k] : [.55*k,.8*k] },
        /* ---------- Física ---------- */
        gate(g,t){ const s = Math.sin(t*g[6]), v = Math.cos(t*g[6])*g[6]; return [g[0]+g[4]*s,g[1]+g[5]*s,g[4]*v,g[5]*v] },
        // choque con un segmento que puede moverse; devuelve la fuerza del golpe
        seg(b, x1,y1,x2,y2, vf, e=.76, th=TH){ const dx = x2-x1, dy = y2-y1, l = dx*dx+dy*dy, t = l ? clamp(((b.x-x1)*dx+(b.y-y1)*dy)/l,0,1) : 0, px = x1+dx*t, py = y1+dy*t, nx = b.x-px, ny = b.y-py, d = Math.hypot(nx,ny), m = R+th; if (d >= m || d < 1e-6) return 0; const ux = nx/d, uy = ny/d, w = vf ? vf(px,py) : [0,0], vn = (b.vx-w[0])*ux+(b.vy-w[1])*uy; b.x = px+ux*m; b.y = py+uy*m; if (vn < 0){ b.vx -= vn*(1+e)*ux; b.vy -= vn*(1+e)*uy; return -vn } return .001 },
        movers(b, t, ev){ let k = 0; const H = this.F; for (const m of H.m){ const a = t*m[3], w = m[3]; for (let i=0;i<4;i++){ const q = a+i*TAU/4, v = this.seg(b,m[0]+Math.cos(q)*7,m[1]+Math.sin(q)*7,m[0]+Math.cos(q)*m[2],m[1]+Math.sin(q)*m[2],(x,y) => [-(y-m[1])*w,(x-m[0])*w],.55,3.5); if (v){ k = 1; if (ev && v > 15) ev('mill',v) } } }
          for (const g of H.g){ const [x,y,vx,vy] = this.gate(g,t), v = [vx,vy], P = rect(x+2,y+2,g[2]-4,g[3]-4); for (let i=0;i<4;i++){ const p = P[i], q = P[(i+1)%4], f = this.seg(b,p[0],p[1],q[0],q[1],() => v,.6,2); if (f){ k = 1; if (ev && f > 15) ev('wall',f) } } } return k },
        inside(x,y){ return this.F.o.some(P => pip(P,x,y)) },
        step(b, t, dt, ev){
          const H = this.F; if (b.tun){ b.tun -= dt; if (b.tun <= 0){ b.tun = 0; const T = b.tt, v = clamp(b.tv,130,360); b.x = T[2]+Math.cos(T[4])*15; b.y = T[3]+Math.sin(T[4])*15; b.vx = Math.cos(T[4])*v; b.vy = Math.sin(T[4])*v; if (ev) ev('out') } return }
          if (b.rest){ if (H.m.length+H.g.length && this.movers(b,t,ev) && Math.hypot(b.vx,b.vy) > 4){ b.rest = 0; b.q = 0; b.sx = b.x; b.sy = b.y; b.st = 0 } else return }
          let ax = 0, ay = 0, dr = 58, k = .55, slope = 0; for (const r of H.r) if (b.x > r[0] && b.x < r[0]+r[2] && b.y > r[1] && b.y < r[1]+r[3]){ ax += r[4]; ay += r[5]; slope = 1 } for (const s of H.s) if (((b.x-s[0])/s[2])**2+((b.y-s[1])/s[3])**2 < 1){ dr = 300; k = 2.6; if (ev && Math.hypot(b.vx,b.vy) > 60) ev('sand') }
          let v = Math.hypot(b.vx,b.vy); if (v){ const f = Math.max(0,v-(dr+v*k)*dt)/v; b.vx *= f; b.vy *= f } b.vx += ax*dt; b.vy += ay*dt; b.x += b.vx*dt; b.y += b.vy*dt;
          for (const s of H.S){ if (b.x < Math.min(s[0],s[2])-12 || b.x > Math.max(s[0],s[2])+12 || b.y < Math.min(s[1],s[3])-12 || b.y > Math.max(s[1],s[3])+12) continue; const f = this.seg(b,s[0],s[1],s[2],s[3]); if (f > 12){ b.n = (b.n||0)+1; if (ev) ev('wall',f) } }
          for (const c of H.c){ const dx = b.x-c[0], dy = b.y-c[1], d = Math.hypot(dx,dy); if (d < c[2]+R && d > 0){ const ux = dx/d, uy = dy/d, vn = b.vx*ux+b.vy*uy; b.x = c[0]+ux*(c[2]+R); b.y = c[1]+uy*(c[2]+R); if (vn < 0){ const f = Math.max(-vn*1.95,-vn+70); b.vx += ux*f; b.vy += uy*f; b.n = (b.n||0)+1; if (ev) ev('bump',c) } } }
          if (H.m.length || H.g.length) this.movers(b,t,ev); v = Math.hypot(b.vx,b.vy);
          if (!this.inside(b.x,b.y)){ if (b.ok){ b.x = b.ok[0]; b.y = b.ok[1]; b.vx *= -.4; b.vy *= -.4 } } else b.ok = [b.x,b.y];
          const hx = H.z[0]-b.x, hy = H.z[1]-b.y, hd = Math.hypot(hx,hy); if (hd < CUP){ if (v < 330){ b.hole = 1; return } if (!b.lip){ b.lip = 1; const s = (b.vx*hy-b.vy*hx) > 0 ? 1 : -1, a = s*.35*(hd/CUP), c = Math.cos(a), q = Math.sin(a), x = b.vx; b.vx = (x*c-b.vy*q)*.8; b.vy = (x*q+b.vy*c)*.8; if (ev) ev('lip') } } else { b.lip = 0; if (hd < CUP+5 && v < 90){ b.vx += hx/hd*260*dt; b.vy += hy/hd*260*dt } }
          for (const w of H.w) if (((b.x-w[0])/(w[2]-1))**2+((b.y-w[1])/(w[3]-1))**2 < 1){ b.wet = 1; return } for (const w of H.W) if (b.x > w[0]+1 && b.x < w[0]+w[2]-1 && b.y > w[1]+1 && b.y < w[1]+w[3]-1){ b.wet = 1; return }
          for (const q of H.t) if (Math.hypot(b.x-q[0],b.y-q[1]) < 11){ b.tun = .4; b.tt = q; b.tv = v; if (ev) ev('in'); return }
          // parada: casi quieta, o atascada contra algo durante un rato
          b.st = (b.st||0)+dt; b.q += dt; if (!slope && v < 7) this.halt(b); else if (b.st > .45){ if (b.sx!==undefined && Math.hypot(b.x-b.sx,b.y-b.sy) < 3) this.halt(b); b.sx = b.x; b.sy = b.y; b.st = 0 } if (b.q > 15) this.halt(b)
        },
        halt(b){ b.vx = b.vy = 0; b.rest = 1 },
        speed(p){ return 40+(VMAX-40)*Math.pow(p,1.25) },
        /* ---------- Golpe ---------- */
        hit(a, p){ if (this.ph!=='aim' || !this.b.rest) return; const b = this.b, v = this.speed(p); this.from = [b.x,b.y]; b.vx = Math.cos(a)*v; b.vy = Math.sin(a)*v; b.rest = 0; b.q = 0; b.n = 0; b.st = 0; b.sx = undefined; this.hits++; this.ph = 'roll'; this.pt = 0; this.drag = null; this.club = 1; this.ca = a; h.sfx('drop',{pitch:1.6+p*.6}); h.noise({f:2400,d:.04,v:.12+p*.15}); if (p > .7) fx.shake(2.5); const [X,Y] = this.scr(b.x,b.y), d = this.dir(Math.cos(a),Math.sin(a)); fx.burst(X,Y,{n:7,colors:[this.th.t[0],'#fff6e0'],speed:120,size:4,shape:'dot',angle:Math.atan2(d[1],d[0])+Math.PI,spread:1.4,life:.35}) },
        ev(k, v){
          const [X,Y] = this.scr(this.b.x,this.b.y); if (k==='wall'){ h.sfx('bounce',{pitch:.7+Math.min(.5,v/700)}); if (v > 130) fx.burst(X,Y,{n:4,colors:[this.th.wd[2],'#fff6e0'],speed:90,size:4,shape:'dot',life:.3}) } else if (k==='bump'){ this.boing = {c:v,t:1}; h.sfx('pop',{pitch:1.2}); const q = this.scr(v[0],v[1]); fx.ring(q[0],q[1],{color:'#fff6e0',r:30,width:5}) } else if (k==='mill') h.sfx('brick',{pitch:.7}); else if (k==='lip') h.sfx('metal',{pitch:1.3}); else if (k==='in'){ h.tone({f:520,to:180,d:.3,w:'sine',v:.22}); this.trail = [] } else if (k==='out'){ const q = this.b.tt, p = this.scr(q[2],q[3]); h.sfx('jump',{pitch:.8}); fx.burst(p[0],p[1],{n:8,colors:['#fff6e0',this.th.t[0]],speed:110,size:5,shape:'dot',life:.4}) } else if (k==='sand' && this.T-(this.ls||0) > .07){ this.ls = this.T; h.noise({f:3800,d:.06,v:.07}); fx.burst(X,Y,{n:2,colors:['#f6dfa6','#e2bf78'],speed:60,size:4,shape:'dot',life:.3}) } },
        settle(){ if (this.hits >= this.lim){ this.ph = 'end'; h.sfx('lose'); h.over({title:'Demasiados golpes',text:`En este hoyo se permiten ${this.lim}. Prueba con menos fuerza.`,stats:[['Golpes',this.hits],['Par',this.F.p]]}); return } this.ph = 'aim'; this.pt = 0; this.bo = null; this.an = this.aimHint() },
        // al parar la bola, la flecha del teclado mira hacia el hoyo
        aimHint(){ return Math.atan2(this.F.z[1]-this.b.y,this.F.z[0]-this.b.x) },
        finish(){
          const n = this.hits, p = this.F.p, d = n-p, L = this.level; this.ph = 'end'; this.done = 1; this.tot += d; const pts = Math.max(10,(5-d)*20)+(n===1?100:0); this.score += pts; const name = n===1 ? '¡Hoyo en uno!' : d <= -2 ? '¡Dos bajo par!' : d===-1 ? '¡Bajo par!' : d===0 ? 'Par' : d===1 ? 'Uno sobre par' : `${d} sobre par`; if (n===1) h.trophy('uno'); if (d < 0) h.trophy('bajo'); if ((this.b.n||0) >= 3) h.trophy('billar'); if (L===9) h.trophy('nueve'); if (L===18) h.trophy('dieciocho');
          const [X,Y] = this.scr(...this.F.z); fx.text(clamp(X,90,this.W-90),Math.max(40,Y-44),name,{color:'#ffe27a',size:22,stroke:INK,life:1.4}); fx.ring(X,Y,{color:'#ffe27a',r:54,width:8}); fx.burst(X,Y,{n:d<=0?46:20,colors:['#ffe27a','#ff7a8a','#fff6e0','#b9dc1f','#3fb6d8'],shape:'confetti',speed:300,size:8,life:1.4}); h.sfx('coin'); h.buzz(40);
          h.win({title:name,text:n===1?'De los que se cuentan en la cena.':d<0?'Mejor de lo que pide el campo.':d===0?'Justo lo que pide el campo.':'Dentro está, que es lo que cuenta.',stats:[['Golpes',n],['Par',p],['Recorrido',this.rel()]]}) },
        rel(){ return this.tot > 0 ? '+'+this.tot : this.tot===0 ? 'al par' : '−'+(-this.tot) },
        /* ---------- Mandos ---------- */
        pointer(e){
          if (e.type==='down'){ if (this.ph==='aim') this.drag = {x:e.x,y:e.y,cx:e.x,cy:e.y,p:0}; return } const D = this.drag; if (!D || (e.type!=='move' && e.type!=='up')) return; D.cx = e.x; D.cy = e.y; const sx = D.x-e.x, sy = D.y-e.y, l = Math.hypot(sx,sy); if (l > 10){ const a = this.por ? [-sy,sx] : [sx,sy]; this.an = Math.atan2(a[1],a[0]); this.pw = D.p = clamp((l-10)/150,.02,1) } else D.p = 0; if (e.type==='up'){ this.drag = null; if (D.p) this.hit(this.an,D.p) } },
        input(a){ if (a==='action' && this.ph==='aim') this.hit(this.an,this.pw) },
        control(dt){ const H = h.held; if (this.drag && !H.has('ptr')) this.drag = null; if (this.ph!=='aim' || this.drag) return; const l = (H.has('right')?1:0)-(H.has('left')?1:0), u = (H.has('up')?1:0)-(H.has('down')?1:0); this.kh = l||u ? Math.min(1,this.kh+dt*1.4) : .08; this.an += l*this.kh*2.6*dt; this.pw = clamp(this.pw+u*Math.max(.3,this.kh)*.7*dt,.03,1) },
        /* ---------- Robot: distancia real al hoyo por el campo y tiros probados en su cabeza ---------- */
        map(){
          const H = this.F, G = 10, nx = LX/G, ny = LY/G, D = new Array(nx*ny).fill(1e9), ok = (x,y) => { if (!this.inside(x,y)) return false; if (H.bp.some(P => pip(P,x,y))) return false; for (const w of H.w) if (((x-w[0])/(w[2]+5))**2+((y-w[1])/(w[3]+5))**2 < 1) return false; for (const w of H.W) if (x > w[0]-4 && x < w[0]+w[2]+4 && y > w[1]-4 && y < w[1]+w[3]+4) return false; for (const s of H.S){ const dx = s[2]-s[0], dy = s[3]-s[1], l = dx*dx+dy*dy, t = clamp(((x-s[0])*dx+(y-s[1])*dy)/l,0,1); if (Math.hypot(x-s[0]-dx*t,y-s[1]-dy*t) < 8) return false } return true }, W = []; for (let j=0;j<ny;j++) for (let i=0;i<nx;i++) W.push(ok(i*G+5,j*G+5));
          const id = (x,y) => clamp(Math.floor(y/G),0,ny-1)*nx+clamp(Math.floor(x/G),0,nx-1), s = id(...H.z); D[s] = 0; let Q = [s]; const relax = (k,v) => { if (v < D[k]-.01){ D[k] = v; Q.push(k) } }; for (let n=0;n<Q.length && n<40000;n++){ const k = Q[n], i = k%nx, j = (k-i)/nx; for (let dy=-1;dy<2;dy++) for (let dx=-1;dx<2;dx++){ const a = i+dx, b = j+dy; if ((dx||dy) && a>=0 && b>=0 && a<nx && b<ny && W[b*nx+a]) relax(b*nx+a,D[k]+G*Math.hypot(dx,dy)) } for (const t of H.t) if (Math.abs(i*G+5-t[2]-Math.cos(t[4])*25) < 12 && Math.abs(j*G+5-t[3]-Math.sin(t[4])*25) < 12) relax(id(t[0],t[1]),D[k]+30) } this.field = (x,y) => { let m = 1e9; for (const [a,b] of [[0,0],[8,0],[-8,0],[0,8],[0,-8]]) m = Math.min(m,D[id(x+a,y+b)]+Math.abs(a+b)); return m } },
        test(a, p, t0){ const v = this.speed(p), b = {x:this.b.x,y:this.b.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,rest:0,q:0}; let i = 0; while (!b.rest && !b.hole && !b.wet && i < 1000){ this.step(b,t0+i/90,1/90); i++ } return b.hole ? -200+i*.05 : b.wet ? 700 : this.field(b.x,b.y) },
        bot(dt){
          if (this.ph!=='aim' || !this.b.rest) return; if (!this.field) this.map(); let o = this.bo; if (!o) o = this.bo = {i:0,best:1e9,a:this.an,p:.4,t:this.T+1.35+h.rnd()*.4,g:this.an}; const N = 44, PW = [.16,.28,.42,.58,.78], tot = N*PW.length+60;
          for (let k=0;k<4 && o.i<tot && o.best > -100;k++){ let a, p; if (o.i < N*PW.length){ a = (o.i%N)*TAU/N+(Math.floor(o.i/N)%2)*.07+o.g; p = PW[Math.floor(o.i/N)] } else { a = o.a+(h.rnd()-.5)*.22; p = clamp(o.p+(h.rnd()-.5)*.16,.05,1) } o.i++; const s = this.test(a,p,o.t); if (s < o.best){ o.best = s; o.a = a; o.p = p } }
          const df = Math.atan2(Math.sin(o.a-this.an),Math.cos(o.a-this.an)); if (this.pt > .25){ this.an += df*Math.min(1,dt*6); this.pw = lerp(this.pw,o.p,Math.min(1,dt*5)); this.show = 1 } if (this.T >= o.t-dt/2){ if (o.i < tot && o.best > -100){ o.t += .6; o.i = 0; o.best = 1e9; return } this.show = 0; this.hit(o.a+(h.rnd()+h.rnd()-1)*.022,clamp(o.p*(1+(h.rnd()+h.rnd()-1)*.05),.03,1)) } },
        /* ---------- Avance ---------- */
        anim(dt){ this.T += dt; this.club = Math.max(0,this.club-dt*2.6); if (this.boing) this.boing.t = Math.max(0,this.boing.t-dt*3.4) },
        update(dt){
          this.anim(dt); this.pt += dt; if (!h.demo) this.control(dt); const b = this.b;
          if (this.ph==='aim'){ this.step(b,this.T,dt,(k,v) => this.ev(k,v)); if (!b.rest){ this.ph = 'roll'; this.drag = null } }
          else if (this.ph==='roll'){ this.step(b,this.T,dt,(k,v) => this.ev(k,v)); if (!b.tun && (this.tk=(this.tk||0)+1)%2===0){ this.trail.push([b.x,b.y]); if (this.trail.length > 16) this.trail.shift() }
            if (b.hole){ this.ph = 'drop'; this.pt = 0; this.trail = []; h.sfx('pop',{pitch:.7}); h.sfx('metal',{pitch:.5}) } else if (b.wet){ this.ph = 'wet'; this.pt = 0; this.trail = []; this.hits++; h.noise({f:900,to:300,d:.4,v:.35,type:'lowpass'}); const [X,Y] = this.scr(b.x,b.y); fx.ring(X,Y,{color:'#e6fbff',r:30,width:5}); fx.burst(X,Y,{n:14,colors:['#e6fbff',this.th.wa[0],'#fff'],speed:170,size:6,shape:'dot',angle:-Math.PI/2,spread:2,life:.6}); fx.text(X,Y-20,'¡Al agua! +1',{color:'#fff6e0',size:15,stroke:INK}) } else if (b.rest){ this.trail = []; this.settle() } }
          else if (this.ph==='drop'){ b.x = lerp(b.x,this.F.z[0],dt*14); b.y = lerp(b.y,this.F.z[1],dt*14); if (this.pt > .45) this.finish() }
          else if (this.ph==='wet' && this.pt > .8){ this.b = {x:this.from[0],y:this.from[1],vx:0,vy:0,rest:1,q:0}; h.sfx('pop'); this.settle() } },
        after(dt){ this.anim(dt) },
        hud(){ return [{k:'Golpes',v:`${this.hits} · par ${this.F.p}`},{k:'Recorrido',v:this.rel()}] },

        /* ---------- Dibujo ---------- */
        // adornos repartidos por fuera del campo, uno por casilla libre
        deco(){ const r = rng(this.level*51+9), H = this.F, L = []; for (let x=-120;x<700;x+=52) for (let y=-60;y<400;y+=50){ const X = x+(r()-.5)*24, Y = y+(r()-.5)*22, k = this.th.deco[Math.floor(r()*5)]; if (r() < .28) continue; let ok = true; for (const s of H.edge){ const dx = s[2]-s[0], dy = s[3]-s[1], t = clamp(((X-s[0])*dx+(Y-s[1])*dy)/(dx*dx+dy*dy),0,1); if (Math.hypot(X-s[0]-dx*t,Y-s[1]-dy*t) < 33){ ok = false; break } } if (ok && !this.inside(X,Y)) L.push([X,Y,k,.8+r()*.3]) } this.dl = L },
        course(c){
          const H = this.F, t = this.th, T = this.T, [lx,ly] = this.light(1), P = (a,ox=0,oy=0) => { c.beginPath(); for (const p of a){ p.forEach((q,i) => i ? c.lineTo(q[0]+ox,q[1]+oy) : c.moveTo(q[0]+ox,q[1]+oy)); c.closePath() } }, segs = (L,w,col,ox=0,oy=0) => { c.beginPath(); for (const s of L){ c.moveTo(s[0]+ox,s[1]+oy); c.lineTo(s[2]+ox,s[3]+oy) } c.lineWidth = w; c.strokeStyle = col; c.stroke() }; c.lineCap = c.lineJoin = 'round';
          segs(H.edge,15,alpha(t.sh,.55),lx*13,ly*13); P(H.o,lx*13,ly*13); c.fillStyle = alpha(t.sh,.55); c.fill(); segs(H.edge,15,darken(t.wd[1],.2),lx*3.5,ly*3.5); P(H.o); c.fillStyle = t.t[0]; c.fill();
          c.save(); P(H.o); c.clip(); c.fillStyle = t.t[1]; for (let x=0;x<LX;x+=56) c.fillRect(x,0,28,LY);
          for (const r of H.r){ const m = Math.hypot(r[4],r[5]), ux = r[4]/m, uy = r[5]/m, hz = Math.abs(ux) > .5, g = hz ? c.createLinearGradient(ux>0?r[0]:r[0]+r[2],0,ux>0?r[0]+r[2]:r[0],0) : c.createLinearGradient(0,uy>0?r[1]:r[1]+r[3],0,uy>0?r[1]+r[3]:r[1]); g.addColorStop(0,lighten(t.t[0],.42)); g.addColorStop(1,darken(t.t[1],.22)); c.fillStyle = g; c.fillRect(r[0],r[1],r[2],r[3]); c.lineCap = 'round'; c.lineWidth = 3.4; c.strokeStyle = alpha(INK,.24); c.beginPath(); const len = hz?r[2]:r[3], wid = hz?r[3]:r[2], f = (T*m*.16)%26; for (let a=f;a<len-4;a+=26) for (let w=22;w<wid-10;w+=38){ const q = (s,o) => { const A2 = a+s, B = w+o; return hz ? [ux>0?r[0]+A2:r[0]+r[2]-A2,r[1]+B] : [r[0]+B,uy>0?r[1]+A2:r[1]+r[3]-A2] }, p0 = q(0,-6), p1 = q(6,0), p2 = q(0,6); c.moveTo(p0[0],p0[1]); c.lineTo(p1[0],p1[1]); c.lineTo(p2[0],p2[1]) } c.stroke() }
          for (const s of H.s){ ell(c,s[0]+lx*-1.5,s[1]+ly*-1.5,s[2]+3,s[3]+3,darken(t.t[1],.2)); ell(c,s[0],s[1],s[2],s[3],'#dcb872'); ell(c,s[0]+lx*2,s[1]+ly*2,s[2]-2.5,s[3]-2.5,'#f3d99c'); for (let i=0;i<14;i++){ const a = i*2.4, k = Math.sqrt((i+.5)/15)*.82; dot(c,s[0]+Math.cos(a)*s[2]*k,s[1]+Math.sin(a)*s[3]*k,1.3,'#cfa85e') } }
          const wet = (fn,x,y,w,hh) => { fn(3.5,'#fff6e0'); fn(0,t.wa[1]); c.save(); fn(0,null); c.clip(); fn(0,t.wa[0],lx*4,ly*4); c.lineWidth = 2.4; c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineCap = 'round'; c.beginPath(); for (let i=0;i<7;i++){ const X = x+((i*.37+T*.018*(1+i%2))%1)*w, Y = y+((i*.29+.12)%1)*hh, k = 8+Math.sin(T*2+i)*3; c.moveTo(X-k,Y); c.quadraticCurveTo(X,Y-3,X+k,Y) } c.stroke(); c.restore() };
          for (const w of H.w) wet((g,col,ox=0,oy=0) => { c.beginPath(); c.ellipse(w[0]+ox,w[1]+oy,w[2]+g,w[3]+g,0,0,TAU); if (col){ c.fillStyle = col; c.fill() } },w[0]-w[2],w[1]-w[3],w[2]*2,w[3]*2); for (const w of H.W) wet((g,col,ox=0,oy=0) => { rr(c,w[0]-g+ox,w[1]-g+oy,w[2]+g*2,w[3]+g*2,10); if (col){ c.fillStyle = col; c.fill() } },...w);
          box(c,H.a[0]-11,H.a[1]-15,22,30,5,alpha(INK,.16)); box(c,H.a[0]-9,H.a[1]-13,18,26,4,alpha('#fff6e0',.4)); segs(H.S,11,alpha(INK,.22),lx*6,ly*6); c.restore();
          // bloques y bordes de madera
          P(H.bp,lx*5,ly*5); c.fillStyle = alpha(INK,.2); c.save(); c.fill(); c.restore(); P(H.bp); c.fillStyle = t.wd[0]; c.fill(); segs(H.S,10.5,t.wd[1],lx*.8,ly*.8); segs(H.S,8,t.wd[0]); segs(H.S,2.4,t.wd[2],-lx*2,-ly*2);
          for (const q of H.t){ for (const [x,y,o] of [[q[0],q[1],0],[q[2],q[3],1]]){ dot(c,x+lx*2,y+ly*2,15,alpha(INK,.25)); dot(c,x,y,14.5,o?'#fff6e0':t.wd[1]); dot(c,x,y,14.5,o?'#e9dcc0':t.wd[0]); dot(c,x,y,11,'#16282b'); dot(c,x+lx*2.5,y+ly*2.5,8.6,'#27464a'); if (!o){ c.lineWidth = 2; c.strokeStyle = alpha('#fff6e0',.55); c.beginPath(); c.arc(x,y,7,T*3,T*3+2); c.stroke(); c.beginPath(); c.arc(x,y,7,T*3+Math.PI,T*3+Math.PI+2); c.stroke() } } line(c,[[q[2]+Math.cos(q[4])*17,q[3]+Math.sin(q[4])*17],[q[2]+Math.cos(q[4])*23,q[3]+Math.sin(q[4])*23]],4,alpha('#fff6e0',.8)) }
          dot(c,H.z[0],H.z[1],CUP+2.4,'#fff6e0'); dot(c,H.z[0],H.z[1],CUP,'#152427'); ell(c,H.z[0]+lx*2.6,H.z[1]+ly*2.6,CUP-3,CUP-3,'#2c474a');
          for (const k of H.c){ const z = this.boing && this.boing.c===k ? 1+Math.sin(this.boing.t*Math.PI*2)*this.boing.t*.22 : 1, r = k[2]*z; dot(c,k[0]+lx*6,k[1]+ly*6,r,alpha(INK,.28)); dot(c,k[0]+lx*1.6,k[1]+ly*1.6,r,'#b8324a'); dot(c,k[0],k[1],r,'#ff6f7d'); dot(c,k[0],k[1],r*.68,'#fff6e0'); dot(c,k[0],k[1],r*.42,'#ff6f7d'); dot(c,k[0]-lx*r*.4,k[1]-ly*r*.4,r*.16,'#fff') }
        },
        tops(c){ // molinos y puertas, por encima de la bola
          const H = this.F, T = this.T, [lx,ly] = this.light(1); for (const g of H.g){ const [x,y] = this.gate(g,T); box(c,x+lx*6,y+ly*6,g[2],g[3],5,alpha(INK,.28)); box(c,x+lx*1.5,y+ly*1.5,g[2],g[3],5,'#a87a10'); box(c,x,y,g[2],g[3],5,'#ffc93a'); c.save(); rr(c,x,y,g[2],g[3],5); c.clip(); c.fillStyle = INK; const v = g[3] > g[2]; for (let i=-1;i<8;i++) poly(c,v ? [[x,y+i*16],[x+g[2],y+i*16-10],[x+g[2],y+i*16-3],[x,y+i*16+7]] : [[x+i*16,y],[x+i*16-10,y+g[3]],[x+i*16-3,y+g[3]],[x+i*16+7,y]],alpha(INK,.75)); c.restore() }
          const K = ['#ff6f7d','#fff6e0','#3fb6d8','#fff6e0']; for (const m of H.m){ const a = T*m[3]; for (const sh of [1,0]) for (let i=0;i<4;i++){ c.save(); c.translate(m[0]+(sh?lx*8:0),m[1]+(sh?ly*8:0)); c.rotate(a+i*TAU/4); if (sh){ box(c,4,-4,m[2]-1,8,3,alpha(INK,.26)) } else { box(c,10,-6.2,m[2]-9,6.6,2.4,darken(K[i],.12)); box(c,10,-6.2,m[2]-9,4.6,2.2,K[i]); for (let x=18;x<m[2]-4;x+=9){ c.fillStyle = alpha(INK,.18); c.fillRect(x,-6,1.4,6) } box(c,2,-1.8,m[2],4.6,2.2,'#7d4a2c'); box(c,2,-1.8,m[2],2,1,'#a9683f') } c.restore() } dot(c,m[0]+lx*2,m[1]+ly*2,10.5,alpha(INK,.35)); dot(c,m[0],m[1],10,'#8f2f42'); dot(c,m[0],m[1],8.4,'#c2475a'); dot(c,m[0]-lx*2.5,m[1]-ly*2.5,3.6,'#ffe27a') } },
        ballDraw(c){
          const b = this.b, [lx,ly] = this.light(1); if (b.tun || this.ph==='end' && this.done || (this.ph==='wet' && this.pt > .05)) return; const k = this.ph==='drop' ? Math.max(0,1-this.pt*2.6) : this.ph==='aim' ? Math.min(1,.4+this.pt*5) : 1, n = this.trail.length; this.trail.forEach((p,i) => { c.globalAlpha = i/n*.4; dot(c,p[0],p[1],R*(.3+.6*i/n),'#fffdf4') }); c.globalAlpha = 1; dot(c,b.x+lx*4,b.y+ly*4,R*k,alpha(INK,.35)); dot(c,b.x,b.y,(R+.8)*k,'#b9b2a0'); dot(c,b.x,b.y,R*k,'#f1ebdb'); dot(c,b.x-lx*1.2,b.y-ly*1.2,R*.78*k,'#ffffff') },
        aimer(c){
          const b = this.b, D = this.drag, p = D ? D.p : this.pw; if (this.ph!=='aim' || !b.rest) return; const pul = 11+Math.sin(this.T*5)*1.6; c.lineWidth = 2.6; c.strokeStyle = alpha('#fffdf4',.9); c.beginPath(); c.arc(b.x,b.y,pul,0,TAU); c.stroke(); if (D && !p || h.demo && !this.show) return;
          const v = this.speed(p), q = {x:b.x,y:b.y,vx:Math.cos(this.an)*v,vy:Math.sin(this.an)*v,rest:0,q:0}, N = Math.round(lerp(80,30,clamp((this.level-1)/14,0,1))); let ds = 0, lx0 = q.x, ly0 = q.y; for (let i=0;i<N && !q.rest && !q.hole && !q.wet && !q.tun;i++){ this.step(q,this.T+i/70,1/70); ds += Math.hypot(q.x-lx0,q.y-ly0); lx0 = q.x; ly0 = q.y; if (ds > 13){ ds = 0; const k = 1-i/N; c.globalAlpha = .3+.7*k; dot(c,q.x,q.y,2.2+k*1.6+1,alpha(INK,.4)); dot(c,q.x,q.y,2.2+k*1.6,'#fffdf4') } } c.globalAlpha = 1;
          // palo y flecha de fuerza
          const a = this.an, ca = Math.cos(a), sa = Math.sin(a), L = 20+p*46, col = p > .75 ? '#ff5a4a' : p > .4 ? '#ffb53a' : '#fff6e0'; line(c,[[b.x-ca*15,b.y-sa*15],[b.x-ca*(15+L),b.y-sa*(15+L)]],9,alpha(INK,.35)); line(c,[[b.x-ca*15,b.y-sa*15],[b.x-ca*(15+L),b.y-sa*(15+L)]],6,col); poly(c,[[b.x-ca*8,b.y-sa*8],[b.x-ca*19-sa*8,b.y-sa*19+ca*8],[b.x-ca*19+sa*8,b.y-sa*19-ca*8]],col) },
        flag(c){ // bandera, siempre derecha; se levanta cuando llega la bola
          const [X,Y] = this.scr(...this.F.z), b = this.b, near = Math.hypot(b.x-this.F.z[0],b.y-this.F.z[1]), up = this.ph==='drop' || this.done ? 1 : clamp((58-near)/30,0,1); this.fl = lerp(this.fl||0,up,.12); const y = Y-this.fl*16, w = Math.sin(this.T*4)*2; c.globalAlpha = 1-this.fl*.45; ell(c,X+11,Y+7,13,3,alpha(INK,.22),.5); line(c,[[X,y],[X,y-42]],3.4,'#8a8171'); line(c,[[X-.6,y],[X-.6,y-42]],1.8,'#fffdf4'); c.beginPath(); c.moveTo(X+1,y-43); c.quadraticCurveTo(X+12,y-47+w,X+26,y-37+w); c.quadraticCurveTo(X+13,y-33-w*.5,X+1,y-27); c.closePath(); c.fillStyle = '#ff5a4a'; c.fill(); c.beginPath(); c.moveTo(X+1,y-33); c.quadraticCurveTo(X+13,y-35+w,X+26,y-37+w); c.quadraticCurveTo(X+13,y-33-w*.5,X+1,y-27); c.closePath(); c.fillStyle = '#cf3a36'; c.fill(); dot(c,X,y-43,2.6,'#ffe27a'); c.globalAlpha = 1 },
        draw(c){
          const W = this.W, Hh = this.H, t = this.th, id = WO.indexOf(t), o = this.off; sprite(c,`mg-suelo-${W}-${Hh}-${id}`,W+24,Hh+24,q => { q.fillStyle = t.g[0]; q.fillRect(0,0,W+24,Hh+24); const r = rng(id+4); for (let i=0;i<34;i++) ell(q,r()*W,r()*Hh,30+r()*60,16+r()*30,alpha(t.g[1],.7),r()*3); for (let i=0;i<150;i++){ const x = r()*W+12, y = r()*Hh+12; if (id===0) line(q,[[x,y],[x+1.5,y-5]],1.6,alpha(i%2?'#62b98f':'#23705a',.6)); else if (id===1) line(q,[[x,y],[x+9,y-1.5],[x+17,y]],1.4,alpha(i%2?'#fff0c4':'#cf9f5e',.5)); else dot(q,x,y,1+r()*1.6,alpha(i%2?'#ffffff':'#a9c8d6',.8)) } },-12,-12);
          c.save(); if (this.por){ c.translate(o[0],o[1]+LX); c.rotate(-Math.PI/2) } else c.translate(o[0],o[1]); this.course(c); this.ballDraw(c); this.tops(c); this.aimer(c); c.restore();
          for (const [x,y,k,z] of this.dl){ const [X,Y] = this.scr(x,y); if (X > -30 && X < W+30 && Y > -30 && Y < Hh+30) sprite(c,'mg-'+k,48,48,DECO[k],X-24,Y-24) }
          this.flag(c); const D = this.drag; if (D && D.p){ line(c,[[D.x,D.y],[D.cx,D.cy]],4,alpha('#fffdf4',.4)); dot(c,D.x,D.y,6,alpha('#fffdf4',.6)); dot(c,D.cx,D.cy,12,alpha('#ffb53a',.8)) }
          if (!h.demo && this.level===1 && !this.hits && !D && this.ph==='aim'){ const k = (this.T*.55)%1, d = this.dir(-1,0), [X,Y] = this.scr(this.b.x,this.b.y), e = ease.io(Math.min(1,k*1.4))*70, side = this.por ? [44,0] : [0,44]; c.globalAlpha = Math.min(1,(1-k)*3); const x = X+side[0], y = Y+side[1]; line(c,[[x,y],[x+d[0]*e,y+d[1]*e]],5,alpha('#fffdf4',.7)); dot(c,x+d[0]*e,y+d[1]*e,12,'#ffb53a'); dot(c,x+d[0]*e,y+d[1]*e,6,'#fffdf4'); c.globalAlpha = 1 }
        }
      };
    }
  });
})();
