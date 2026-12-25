/* Bolos: bolera de barrio en perspectiva. Se elige sitio, dirección y efecto; los bolos chocan entre sí de verdad. */
(() => {
  const {clamp, lerp, ease, rng, mix, lighten, darken, alpha, text, rr, box, dot, poly, vgrad, sprite, TAU} = Arcade;
  const ell = (c,x,y,rx,ry,f,rot=0) => { c.beginPath(); c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),rot,0,TAU); c.fillStyle = f; c.fill() };
  const line = (c,pts,w,col) => { c.beginPath(); pts.forEach((p,i) => i ? c.lineTo(p[0],p[1]) : c.moveTo(p[0],p[1])); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke() };
  // Medidas: x a los lados (metros), z hacia el fondo; el primer bolo está en z = LEN
  const LEN = 9, HALF = .53, WALL = .79, BR = .108, PR = .06, PH = .4, PIT = 10.35, MB = 6.8, MP = 1.55, INK = '#3b1622';
  const SPOTS = []; for (let r=0;r<4;r++) for (let i=0;i<=r;i++) SPOTS.push([(i-r/2)*.305, LEN+r*.264]);
  /* k 0 partida corta (5 turnos), 1 partida completa (10), 2 reto de rematar con una sola bola
     goal puntos o aciertos que hacen falta · bump barandillas · tilt suelo inclinado · oil parte encerada · duck patito que cruza */
  const LV = [
    {n:'Pista con barandillas', k:0, goal:28, bump:1},
    {n:'Madera de haya', k:0, goal:45},
    {n:'Los que quedan', k:2, goal:3, of:6, hard:0},
    {n:'Noche de liga', k:1, goal:95},
    {n:'Suelo torcido', k:0, goal:54, tilt:.22},
    {n:'Con una sola bola', k:2, goal:4, of:7, hard:1},
    {n:'Pista encerada', k:1, goal:110, oil:.8},
    {n:'Patito suelto', k:0, goal:44, duck:1},
    {n:'Remates torcidos', k:2, goal:4, of:7, hard:1, tilt:-.24},
    {n:'El gran torneo', k:1, goal:135}];
  const spec = n => { if (n <= 10) return LV[n-1]; const r = rng(n*917+3), k = [0,2,1][n%3], q = Math.min(1,(n-10)/20); return {n:['Partida corta','Partida larga','Remates'][k]+' '+(n-9), k, goal:k===2?5:k?Math.round(125+q*25):Math.round(56+q*14)-(n%2?0:4), of:8, hard:1, tilt:r()<.5?(r()<.5?-1:1)*(.15+r()*.18):0, oil:r()<.4?.8:.55, duck:r()<.35?1:0} };
  const SETS = [[[0],[2,5],[1,3],[0,1,2],[4],[5,9],[3,6],[0,2]],[[2,5,9],[1,3,6],[0,1,3],[0,2,5],[4,8],[0,1,2,4],[9],[6],[1,3,4],[2,4,5],[0,2,5,9]]];
  const TH = [
    {wall:['#8c2f42','#5d2032'], pan:'#19c7a3', pan2:'#f6ead0', wood:['#f1c98a','#dda765'], line:'#b87b41', side:['#a8544a','#7c3a38'], lamp:'#ffe2a0', gut:'#4a3340', ap:['#d99a5a','#bf7d43'], ball:'#19c7a3'},
    {wall:['#27405f','#182a44'], pan:'#f08a4a', pan2:'#f8e6c4', wood:['#e5b577','#c98f52'], line:'#a1693a', side:['#365a7a','#26415c'], lamp:'#ffd98a', gut:'#1f2738', ap:['#b8763f','#9a5d30'], ball:'#f0653f'},
    {wall:['#3f6b4d','#294a37'], pan:'#ffcf4a', pan2:'#fff3dc', wood:['#f6d9a8','#e3b97b'], line:'#bf8d50', side:['#c98a52','#9c6338'], lamp:'#fff0bc', gut:'#35423a', ap:['#a5653a','#87502c'], ball:'#e0455a'}];
  // Marcador de bolera: turnos con tiradas y total acumulado (null mientras falten tiradas de premio)
  function tally(rolls, N){
    const F = []; let i = 0, cum = 0, open = false; for (let f=0;f<N;f++){ const last = f===N-1, a = rolls[i], b = rolls[i+1], c = rolls[i+2], fr = {r:[],cum:null,done:false}; if (a===undefined){ F.push(fr); open = true; continue }
      let need; if (last){ need = a===10 || (b!==undefined && a+b===10) ? 3 : 2; fr.r = rolls.slice(i,i+need); fr.done = fr.r.length===need; if (fr.done && !open){ cum += fr.r.reduce((x,y) => x+y,0); fr.cum = cum } else open = true; i += need }
      else if (a===10){ fr.r = [10]; fr.done = true; if (b!==undefined && c!==undefined && !open){ cum += 10+b+c; fr.cum = cum } else open = true; i += 1 }
      else { fr.r = b===undefined ? [a] : [a,b]; fr.done = b!==undefined; const sp = fr.done && a+b===10; if (fr.done && (!sp || c!==undefined) && !open){ cum += a+b+(sp?c:0); fr.cum = cum } else open = true; i += 2 } F.push(fr) } return {F,cum} }
  const marks = (fr, last) => { const o = []; let left = 10; fr.r.forEach((v,i) => { if (v===10 && left===10){ o.push('X'); if (!last) left = 10 } else if (i && v===left && left < 10){ o.push('/'); left = 10 } else { o.push(v ? String(v) : '–'); left = left-v; if (left <= 0) left = 10 } }); return o };

  /* ---------- Física ---------- */
  const mkPins = set => set.map(i => ({i,x:SPOTS[i][0],z:SPOTS[i][1],vx:0,vz:0,a:0,w:0,t:0,dn:0,gone:0,h:0,vh:0,wb:0}));
  const segEnd = p => { const l = PH*Math.sin(p.t)*.95; return [p.x+Math.cos(p.a)*l,p.z+Math.sin(p.a)*l] };
  function near(px,pz,ax,az,bx,bz){ const dx = bx-ax, dz = bz-az, l = dx*dx+dz*dz, t = l ? clamp(((px-ax)*dx+(pz-az)*dz)/l,0,1) : 0; return [ax+dx*t,az+dz*t] }
  function knock(p, hard){ if (!p.dn && Math.hypot(p.vx,p.vz) > .75){ p.dn = 1; p.a = Math.atan2(p.vz,p.vx); p.vh = Math.min(1.9,Math.hypot(p.vx,p.vz)*.3) } else if (!p.dn) p.wb = 1 }
  function push(p, cx, cz, jx, jz){ p.vx += jx/MP; p.vz += jz/MP; if (p.dn){ const [ex,ez] = segEnd(p), mx = (p.x+ex)/2, mz = (p.z+ez)/2; p.w = clamp(p.w+((cx-mx)*jz-(cz-mz)*jx)/(MP*.022),-16,16) } knock(p) }
  // w: {b,p,sp,t,first}; avanza la bola y los bolos
  function step(w, dt, ev){
    const b = w.b, P = w.p, S = w.sp; w.t += dt;
    if (!b.gone){
      if (!b.gut && b.z < LEN+.9){ const oil = LEN*(S.oil||.55); b.vx += (b.s*(b.z < oil ? .22 : 2.1)+(S.tilt||0))*dt }
      b.x += b.vx*dt; b.z += b.vz*dt; b.r += b.vz*dt/BR; if (!b.gut && Math.abs(b.x) > HALF-(S.bump?BR*.8:0) && b.z < LEN+.8){ const s = Math.sign(b.x); if (S.bump){ if (b.vx*s > 0){ b.vx *= -.75; if (ev) ev('bump') } b.x = s*(HALF-BR*.8) } else { b.gut = s; if (ev) ev('gut') } }
      if (b.gut){ b.x = lerp(b.x,b.gut*.655,Math.min(1,dt*16)); b.vx = 0; b.vz *= 1-.12*dt }
      if (S.duck && !w.hitD){ const d = duckAt(w.T0+w.t), dx = b.x-d, dz = b.z-5; if (Math.hypot(dx,dz) < BR+.1){ w.hitD = 1; b.vx += clamp(dx*9,-1,1)+(dx<0?-.25:.25); b.vz *= .93; if (ev) ev('duck') } }
      if (b.z > PIT+.35){ b.gone = 1; if (ev) ev('pit') } }
    const go = w.first || b.z > LEN-.4; if (!go) return;
    for (const p of P){ if (p.gone) continue; if (!b.gone && !b.gut){ const [ex,ez] = segEnd(p), q = near(b.x,b.z,p.x,p.z,ex,ez), dx = q[0]-b.x, dz = q[1]-b.z, d = Math.hypot(dx,dz); if (d < BR+PR && d > 1e-6 && p.h < .16){ const nx = dx/d, nz = dz/d, o = BR+PR-d; p.x += nx*o; p.z += nz*o; const vn = (b.vx-p.vx)*nx+(b.vz-p.vz)*nz; if (vn > 0){ const j = 1.62*vn/(1/MB+1/MP)*(p.dn?.6:1); b.vx -= j/MB*nx; b.vz -= j/MB*nz; push(p,q[0],q[1],j*nx,j*nz); if (!w.first){ w.first = w.t; if (ev) ev('first',vn) } else if (ev) ev('pin',vn) } } } }
    for (let i=0;i<P.length;i++){ const p = P[i]; if (p.gone) continue; for (let k=i+1;k<P.length;k++){ const q = P[k]; if (q.gone || (!p.dn && !q.dn && !p.vx && !q.vx && !p.vz && !q.vz)) continue; if (Math.abs(p.x-q.x) > .9 || Math.abs(p.z-q.z) > .9 || Math.abs(p.h-q.h) > .3) continue;
        const [ax,az] = segEnd(p), [bx,bz] = segEnd(q); let best = 9, A, B; const t = (u,v,s) => { const d = Math.hypot(u[0]-v[0],u[1]-v[1]); if (d < best){ best = d; A = s?v:u; B = s?u:v } }; t([p.x,p.z],near(p.x,p.z,q.x,q.z,bx,bz),0); if (p.dn) t([ax,az],near(ax,az,q.x,q.z,bx,bz),0); t([q.x,q.z],near(q.x,q.z,p.x,p.z,ax,az),1); if (q.dn) t([bx,bz],near(bx,bz,p.x,p.z,ax,az),1);
        const m = PR*2*.94; if (best < m && best > 1e-6){ const nx = (B[0]-A[0])/best, nz = (B[1]-A[1])/best, o = (m-best)/2; p.x -= nx*o; p.z -= nz*o; q.x += nx*o; q.z += nz*o; const pv = p.dn ? [p.vx-p.w*(A[1]-p.z)*.5,p.vz+p.w*(A[0]-p.x)*.5] : [p.vx,p.vz], qv = q.dn ? [q.vx-q.w*(B[1]-q.z)*.5,q.vz+q.w*(B[0]-q.x)*.5] : [q.vx,q.vz], vn = (pv[0]-qv[0])*nx+(pv[1]-qv[1])*nz; if (vn > 0){ const j = clamp(1.45*vn*MP/2,0,14); push(p,A[0],A[1],-j*nx,-j*nz); push(q,B[0],B[1],j*nx,j*nz); if (ev && vn > .6) ev('pin',vn) } } } }
    for (const p of P){ if (p.gone) continue; p.x += p.vx*dt; p.z += p.vz*dt; if (p.dn){ p.t = Math.min(Math.PI/2,p.t+(4.5+Math.hypot(p.vx,p.vz)*1.6)*dt); p.a += p.w*dt; p.vh -= 9*dt; p.h += p.vh*dt; if (p.h < 0){ p.h = 0; p.vh = Math.abs(p.vh) > .5 ? -p.vh*.35 : 0 } const f = Math.exp(-(p.h > .02 ? .5 : 3)*dt); p.vx *= f; p.vz *= f; p.w *= Math.exp(-2.4*dt); const v = Math.hypot(p.vx,p.vz); if (v < .07 && !p.h){ p.vx = p.vz = 0 } } else { const f = Math.exp(-14*dt); p.vx *= f; p.vz *= f; if (Math.abs(p.vx)+Math.abs(p.vz) < .01) p.vx = p.vz = 0; p.wb = Math.max(0,p.wb-dt*1.6) }
      if (Math.abs(p.x) > WALL-PR){ p.x = Math.sign(p.x)*(WALL-PR); p.vx *= -.55; if (!p.dn && p.vx) knock(p) } if (p.dn){ const ex = segEnd(p)[0], o = Math.abs(ex)-(WALL-PR*.6); if (o > 0){ p.x -= Math.sign(ex)*o; p.w *= -.4; if (p.vx*ex > 0) p.vx *= -.4 } } if (p.z > PIT){ p.dn = 1; p.gone = 1 } if (p.z < LEN-1.6) p.vz = Math.abs(p.vz)*.3 }
  }
  const duckAt = t => Math.sin(t*1.5)*.4;
  const settled = w => w.b.gone && (!w.first || w.t-w.first > .9) && (w.p.every(p => p.gone || (Math.abs(p.vx)+Math.abs(p.vz) < .09 && (!p.dn || p.t > 1.5))) || (w.first && w.t-w.first > 3)) || w.t > 9;
  const world = (sp, pins, px, tx, s, v, T0) => { const dz = LEN, l = Math.hypot(tx-px,dz); return {sp,t:0,T0,first:0,p:pins.map(p => ({...p})),b:{x:px,z:0,vx:v*(tx-px)/l,vz:v*dz/l,s,r:0,gone:0,gut:0}} };

  /* ---------- Dibujo de piezas ---------- */
  function pinShape(c){ c.beginPath(); c.moveTo(-.034,0); c.bezierCurveTo(-.075,-.09,-.074,-.17,-.034,-.255); c.bezierCurveTo(-.024,-.285,-.045,-.31,-.045,-.345); c.bezierCurveTo(-.045,-.412,.045,-.412,.045,-.345); c.bezierCurveTo(.045,-.31,.024,-.285,.034,-.255); c.bezierCurveTo(.074,-.17,.075,-.09,.034,0); c.closePath() }
  function pin(c, x, y, s, ang, len, o){ // o: {lx,ly mirada, scare, out}
    c.save(); c.translate(x,y); c.rotate(ang); c.scale(s*1.12,s*1.12*len); pinShape(c); c.fillStyle = '#c9bfc6'; c.fill(); c.save(); c.clip(); ell(c,-.016,-.13,.062,.15,'#fffaf0'); ell(c,-.01,-.345,.041,.06,'#fffaf0'); c.fillStyle = '#e8304a'; c.fillRect(-.06,-.292,.12,.017); c.fillRect(-.06,-.263,.12,.017); c.fillStyle = alpha('#7a1226',.35); c.fillRect(.014,-.3,.06,.06); ell(c,-.036,-.13,.01,.06,'#ffffff'); c.restore();
    if (s*len > 60){ if (o.out){ for (const q of [-1,1]) line(c,[[q*.026-.01,-.17],[q*.026+.01,-.15]],.009,INK), line(c,[[q*.026+.01,-.17],[q*.026-.01,-.15]],.009,INK) } else { for (const q of [-1,1]){ ell(c,q*.024,-.165,.017,o.scare?.024:.02,'#fff'); ell(c,q*.024,-.165,.019,o.scare?.026:.022,alpha(INK,.16)); ell(c,q*.024,-.165,.016,o.scare?.023:.019,'#fff'); dot(c,q*.024+o.lx*.006,-.163+o.ly*.006,.0095,INK) } } if (o.scare||o.out) ell(c,0,-.112,.012,.016,INK); else { c.lineWidth = .008; c.strokeStyle = INK; c.lineCap = 'round'; c.beginPath(); c.arc(0,-.125,.014,.2,Math.PI-.2); c.stroke() } } c.restore() }
  function bowl(c, x, y, r, rot, col){ dot(c,x,y,r,darken(col,.38)); c.save(); c.beginPath(); c.arc(x,y,r,0,TAU); c.clip(); dot(c,x-r*.13,y-r*.15,r*.94,col); dot(c,x-r*.26,y-r*.32,r*.6,lighten(col,.22)); for (let i=0;i<5;i++){ const a = i*1.9, q = rot+i*1.31, k = Math.cos(q); if (k > 0) ell(c,x+Math.cos(a)*r*.55,y+Math.sin(q)*r*.85,r*.19*k+1,r*.07,alpha('#ffffff',.25),a) } const k = Math.cos(rot), f = Math.sin(rot); if (k > .05) for (const [a,b] of [[-.16,-.1],[.14,-.12],[0,.16]]) ell(c,x+a*r,y+(f*.8+b*k)*r,r*.085,r*.085*k,darken(col,.7)); ell(c,x-r*.36,y-r*.46,r*.22,r*.13,alpha('#ffffff',.75),-.6); c.restore() }

  Arcade.add({
    id:'bolos', name:'Bolos', cat:'deportes', w:640, h:400, color:'#19c7a3', world:'#5b2434', levels:'libre',
    tagline:'Elige sitio, dirección y efecto. Los bolos ya están temblando.',
    how:[['Arrastrar la bola a los lados','Elegir sitio'],['Arrastrar por la pista','Apuntar'],['Mando Efecto','Curvar la bola'],['Lanzar, y otro toque','Parar la aguja en el centro'],['↑ ↓, ← → y espacio','Elegir ajuste, cambiarlo y lanzar']],
    levelNames:n => spec(n).n,
    trophies:[
      {id:'pleno',name:'¡Pleno!',desc:'Derriba los diez de una sola bola'},
      {id:'semi',name:'Buen remate',desc:'Remata con la segunda bola'},
      {id:'pavo',name:'Tres seguidos',desc:'Encadena tres plenos'},
      {id:'cien',name:'Pista de honor',desc:'Pasa de 150 puntos en una partida completa'},
      {id:'torneo',name:'El gran torneo',desc:'Gana el gran torneo'}],
    song:{bpm:144, swing:.3, tracks:[
      {w:'square',v:.04,lp:2300,len:.65,seq:[
        'C#5 . E5 . A5 . E5 . F#5 . . . E5 . . .','C#5 . E5 . A5 . . G5 F#5 . E5 . C#5 . A4 .','D5 . F#5 . A5 . F#5 . B5 . . . A5 . . .','C#5 . E5 . A5 . E5 . C#5 . . . . . . .',
        'B4 . . B4 . . D5 . E5 . . D5 . . B4 .','D5 . . D5 . . F#5 . A5 . . F#5 . . D5 .','C#5 . E5 . F#5 . E5 . A5 . . C6 . . A5 .','B5 . . G#5 . . E5 . . . E5 . F#5 . G#5 .']},
      {w:'triangle',v:.25,len:.75,seq:[
        'A2 . . . C#3 . . . E3 . . . F#3 . . .','G3 . . . F#3 . . . E3 . . . C#3 . . .','D3 . . . F#3 . . . A3 . . . B3 . . .','A2 . . . C#3 . . . E3 . . . C#3 . . .',
        'E3 . . . G#3 . . . B3 . . . G#3 . . .','D3 . . . F#3 . . . A3 . . . F#3 . . .','A2 . . . C#3 . . . D3 . . . D#3 . . .','E3 . . . B2 . . . E2 . . . G#2 . . .']},
      {w:'sawtooth',v:.03,len:.3,lp:1600,seq:[
        '. . . . A3+C#4+E4 . . . . . . . A3+C#4+E4 . . .','. . . . A3+C#4+G4 . . . . . . . A3+C#4+G4 . . .','. . . . A3+D4+F#4 . . . . . . . A3+D4+F#4 . . .','. . . . A3+C#4+E4 . . . . . . . A3+C#4+E4 . A3+C#4+E4 .',
        '. . . . G#3+B3+E4 . . . . . . . G#3+D4+E4 . . .','. . . . A3+D4+F#4 . . . . . . . A3+D4+F#4 . . .','. . . . A3+C#4+E4 . . . . . . . A3+D4+F#4 . . .','. . . . G#3+B3+E4 . . . G#3+B3+E4 . . . G#3+B3+E4 . . .']}],
      drums:{k:'x.......x.......',s:'....x.......x..x....x.......x...',h:'x...x..xx...x..x'}},
    demoLevel:4,
    view:a => a < .85 ? {w:360, h:Math.round(clamp(360/a,600,790))} : {w:640, h:400},
    create(h, A){
      const fx = h.fx;
      return {
        start(L, carry){
          this.sp = spec(L); this.S = TH[(L-1)%3]; this.T = 0; this.rolls = []; this.hits = []; this.strk = carry ? this.strk||0 : 0; this.x = 0; this.tx = 0; this.eff = 0; this.sel = 1; this.cam = 0; this.cheer = 0; this.nStr = 0; this.nSp = 0;
          this.N = this.sp.k===0 ? 5 : 10; if (this.sp.k===2){ const pool = SETS[this.sp.hard].slice(); this.sets = []; for (let i=0;i<this.sp.of;i++) this.sets.push(pool.splice(h.ri(0,pool.length-1),1)[0]) } this.rack(true); this.ready();
        },
        get por(){ return this.W < this.H },
        get geo(){ const p = this.por, H = this.H, F = p?H-176:338, P = p?Math.round(H*.37):188, sN = p?218:225, D = 9, sP = sN/2, K = (F-P)/(sN-sP); return {sN,D,K,hor:P-K*sP,F} },
        Q(x,y,z){ const g = this.geo, d = Math.max(.6,g.D+z-this.cam), s = g.sN*g.D/d; return [this.W/2+x*s,g.hor+(g.K-y)*s,s] },
        inv(X,Y){ const g = this.geo, s = Math.max(20,(Y-g.hor)/g.K), z = g.sN*g.D/s-g.D+this.cam; return [(X-this.W/2)/s,z] },
        /* Zonas de control en pantalla */
        get ui(){ const W = this.W, H = this.H; return this.por ? {sl:[20,H-52,W-164,44],bt:[W-126,H-62,112,50],me:[W/2-120,this.geo.F-118]} : {sl:[18,H-62,150,44],bt:[W-138,H-68,120,50],me:[W/2-120,238]} },
        /* ---------- Turnos ---------- */
        rack(full){ const set = this.sp.k===2 ? this.sets[Math.min(this.hits.length,this.sets.length-1)] : [0,1,2,3,4,5,6,7,8,9]; if (full) this.pins = mkPins(set); else this.pins = mkPins(this.pins.filter(p => !p.dn && !p.gone).map(p => p.i)); this.up = this.pins.length },
        ready(){ this.ph = 'set'; this.pt = 0; this.w = null; this.drag = null; this.mt = 0; this.bo = null; this.lift = 0 },
        meter(){ const u = (this.mt/.62)%2; return (u < 1 ? u : 2-u)*2-1 },
        arm(){ if (this.ph!=='set') return; this.ph = 'arm'; this.mt = 0; this.pt = 0; h.sfx('tick',{pitch:.8}) },
        release(e, v){ if (this.ph!=='set' && this.ph!=='arm') return; const off = Math.sign(e)*Math.max(0,Math.abs(e)-.1)**1.4*.34; if (Math.abs(e) < .14) fx.text(this.W/2,this.geo.F-90,'¡En el centro!',{color:'#ffe27a',size:16,stroke:INK}); this.w = world(this.sp,this.pins,this.x,this.tx+off+(h.rnd()-.5)*.012,this.eff,(v||6.4)*(1-Math.abs(e)*.08),this.T); this.pins = this.w.p; this.ph = 'roll'; this.pt = 0; this.drag = null; this.rl = 0; h.sfx('drop',{pitch:.7}); h.noise({f:260,to:180,d:1.2,v:.22,type:'lowpass'}); h.buzz(15) },
        ev(k,v){ if (k==='first'){ h.sfx('explode',{pitch:1.5}); h.sfx('brick',{pitch:.8}); fx.shake(Math.min(7,v)); fx.stop(45); h.buzz(35); const [x,y,s] = this.Q(this.w.b.x,.2,LEN); fx.ring(x,y,{color:'#fff3dc',r:s*.5,width:7}); fx.burst(x,y,{n:12,colors:['#fff3dc','#ffe27a','#e8304a'],shape:'star',speed:260,size:8,life:.5}) } else if (k==='pin'){ if (this.T-(this.lp||0) > .035){ this.lp = this.T; h.sfx('brick',{pitch:.75+h.rnd()*.5}) } } else if (k==='gut'){ h.sfx('drop',{pitch:.6}); const [x,y] = this.Q(this.w.b.x,.1,this.w.b.z); fx.text(x,y-22,'Al canal',{color:'#fff3dc',size:14,stroke:INK}) } else if (k==='bump') h.sfx('bounce',{pitch:.6}); else if (k==='duck'){ h.sfx('pop',{pitch:1.6}); this.quack = .8 } else if (k==='pit') h.noise({f:180,d:.3,v:.3,type:'lowpass'}) },
        count(){ // fin de la tirada
          const n = this.pins.filter(p => p.dn || p.gone).length, all = n===this.up, k = this.sp.k; this.ph = 'show'; this.pt = 0; this.got = n; const Y = this.por ? this.H*.3 : 128, say = (t,c,z=26) => fx.text(this.W/2,Y,t,{color:c,size:z,stroke:INK,life:1.4}); let q = 0;
          if (k===2){ this.hits.push(all); if (all) q = 25; say(all?'¡Rematado!':n?`Quedan ${this.up-n}`:'Ninguno',all?'#ffe27a':'#fff3dc'); this.fresh = true }
          else { const second = this.up < 10, fr = () => tally(this.rolls,this.N); this.rolls.push(n); q = n; if (all && !second){ q += 20; this.strk++; this.nStr++; h.trophy('pleno'); if (this.strk===3) h.trophy('pavo'); say(this.strk > 1 ? `¡${this.strk} plenos seguidos!` : '¡Pleno!','#ffe27a',this.strk > 1 ? 20 : 30) } else { this.strk = 0; if (all){ q += 10; this.nSp++; h.trophy('semi'); say('¡Semipleno!','#ffe27a') } else say(n ? (n===1 ? '1 bolo' : n+' bolos') : 'Ninguno','#fff3dc',22) }
            const F = fr().F, f = F[this.N-1], cur = this.frame(); this.fresh = all || cur!==this.fr0 ; if (cur===this.N-1 && f.r.length && !f.done) this.fresh = all; if (f.done) this.fresh = true }
          this.score += q; if (all){ this.cheer = 1.6; h.sfx('clear'); h.noise({f:1300,to:800,d:.8,v:.14}); h.buzz(40); fx.burst(this.W/2,this.H*.22,{n:40,colors:['#19c7a3','#ffe27a','#fff3dc','#e8304a'],shape:'confetti',speed:300,size:8,area:200,life:1.3}) } else h.sfx(n?'coin':'error') },
        frame(){ const F = tally(this.rolls,this.N).F, i = F.findIndex(f => !f.done); return i < 0 ? this.N-1 : i },
        over(){ return this.sp.k===2 ? this.hits.length >= this.sets.length || this.hits.filter(Boolean).length >= this.sp.goal || this.hits.filter(v => !v).length > this.sets.length-this.sp.goal : tally(this.rolls,this.N).F[this.N-1].done },
        finish(){
          const s = this.sp, L = this.level; this.ph = 'end'; if (s.k===2){ const n = this.hits.filter(Boolean).length, ok = n >= s.goal, st = [['Rematados',`${n} de ${this.hits.length}`],['Hacían falta',s.goal]]; if (ok){ this.score += 30+L*5; h.win({title:'¡Reto superado!',text:'Con una sola bola cada vez. Qué pulso.',stats:st}) } else { h.sfx('lose'); h.over({title:'Se te resisten',text:`Hacían falta ${s.goal} remates.`,stats:st}) } return }
          const t = tally(this.rolls,this.N).cum, st = [['Marcador',t],['Objetivo',s.goal],['Plenos',this.nStr],['Semiplenos',this.nSp]]; if (s.k===1 && t > 150) h.trophy('cien'); if (t >= s.goal){ this.score += t; if (L===10) h.trophy('torneo'); fx.burst(this.W/2,this.H*.3,{n:60,colors:['#19c7a3','#ffe27a','#fff3dc','#e8304a'],shape:'confetti',speed:380,size:9,life:1.6}); h.win({title:'¡Partida ganada!',text:`${t} puntos. Pedían ${s.goal}.`,stats:st}) } else { h.sfx('lose'); h.over({title:'Te has quedado cerca',text:`Pedían ${s.goal} puntos y has hecho ${t}.`,stats:st}) } },
        /* ---------- Mandos ---------- */
        inside(r,x,y,m=0){ return x > r[0]-m && x < r[0]+r[2]+m && y > r[1]-m && y < r[1]+r[3]+m },
        setEff(x){ const r = this.ui.sl, v = clamp((x-r[0]-r[2]/2)/(r[2]/2-14),-1,1), q = Math.abs(v) < .1 ? 0 : v; if (Math.round(q*5)!==Math.round(this.eff*5)) h.sfx('tick',{pitch:1+q*.2}); this.eff = q },
        aimAt(X,Y){ const [x,z] = this.inv(X,Math.min(Y,this.geo.F-24)); this.tx = clamp(this.x+(x-this.x)/clamp(z,.8,LEN)*LEN,-.72,.72) },
        pointer(e){
          const u = this.ui; if (e.type==='down'){ if (this.ph==='arm'){ this.release(this.meter()); return } if (this.ph==='show' && this.pt > .5){ this.pt = 9; return } if (this.ph!=='set') return;
            if (this.inside(u.bt,e.x,e.y,6)){ this.drag = {k:'bt'}; return } if (this.inside(u.sl,e.x,e.y,8)){ this.drag = {k:'sl'}; this.sel = 2; this.setEff(e.x); return } const [bx,by,s] = this.Q(this.x,BR,-.2), on = Math.abs(e.x-bx) < 58 && Math.abs(e.y-by) < 58; this.drag = {k:on || e.y > this.geo.F ? 'ball' : 'aim',x:e.x,y:e.y,x0:this.x,t:this.T}; if (this.drag.k==='aim'){ this.sel = 1; this.aimAt(e.x,e.y) } return }
          const D = this.drag; if (!D || this.ph!=='set') return;
          if (D.k==='sl') this.setEff(e.x); else if (D.k==='aim'){ if (e.y < this.geo.F+20) this.aimAt(e.x,e.y) } else if (D.k==='ball' || D.k==='move' || D.k==='fling'){ const dx = e.x-D.x, dy = e.y-D.y; if (D.k==='ball' && Math.hypot(dx,dy) > 13){ D.k = -dy > Math.abs(dx)*.9 ? 'fling' : 'move'; D.t = this.T } if (D.k==='move'){ this.sel = 0; const nx = clamp(D.x0+dx/this.geo.sN,-.42,.42); this.tx = clamp(this.tx+(nx-this.x),-.72,.72); this.x = nx } if (D.k==='fling' && e.y < this.geo.F-24) this.aimAt(e.x,e.y) }
          if (e.type==='up'){ this.drag = null; if (D.k==='bt'){ if (this.inside(u.bt,e.x,e.y,20)) this.arm() } else if (D.k==='fling' && D.y-e.y > 60){ const v = (D.y-e.y)/Math.max(.06,this.T-D.t)/this.H; this.release((h.rnd()+h.rnd()-1)*.42,clamp(5.2+v*.8,5.2,7.4)) } } },
        input(a){
          if (this.ph==='arm'){ if (a==='action') this.release(this.meter()); return } if (this.ph==='show'){ if (a==='action' && this.pt > .5) this.pt = 9; return } if (this.ph!=='set') return;
          if (a==='up' || a==='down'){ this.sel = (this.sel+(a==='down'?1:2))%3; h.sfx('move') } else if (a==='rot'){ this.eff = this.eff > .1 ? -.6 : this.eff < -.1 ? 0 : .6; this.sel = 2; h.sfx('rotate') } else if (a==='action') this.arm() },
        control(dt){ const H = h.held, d = (H.has('right')?1:0)-(H.has('left')?1:0); if (this.drag && !H.has('ptr')) this.drag = null; if (this.ph!=='set' || !d){ this.kh = 0; return } this.kh = Math.min(1,(this.kh||.2)+dt*2); const m = d*this.kh*dt; if (this.sel===0){ const nx = clamp(this.x+m*.55,-.42,.42); this.tx = clamp(this.tx+nx-this.x,-.72,.72); this.x = nx } else if (this.sel===1) this.tx = clamp(this.tx+m*.55,-.72,.72); else this.eff = clamp(this.eff+m*1.6,-1,1) },
        // prueba tiros en su cabeza y se queda con el mejor
        test(o, T0){ const w = world(this.sp,this.pins,o.x,o.tx,o.s,6.4,T0); let i = 0; while (!settled(w) && i++ < 1600) step(w,w.first?1/200:1/100); return w.p.filter(p => p.dn||p.gone).length },
        guess(){ const live = this.pins.filter(p => !p.dn), m = live.reduce((a,p) => a+p.x,0)/live.length, f = live.length===10; const s = (h.rnd()<.5?-1:1)*h.rnd()*.8, x = clamp((f?-s*.3:-m*.4)+(h.rnd()-.5)*.3,-.42,.42); return {x,s,tx:clamp((f?Math.sign(-s)*.06:m)-s*.33*(this.sp.oil>.7?.35:1)-(this.sp.tilt||0)*.95+(h.rnd()-.5)*.22,-.7,.7)} },
        bot(dt){
          if (this.ph==='set'){ let o = this.bo; if (!o) o = this.bo = {n:0,best:-1,g:this.guess(),w:1+h.rnd()*.5}; if (o.n < 16 && o.best < this.up && (o.tick=(o.tick||0)+1)%3===0){ const g = this.guess(), T0 = this.T+Math.max(.6,o.w-this.pt)+.31; const v = this.test(g,T0); o.n++; if (v > o.best){ o.best = v; o.g = g } }
            const k = Math.min(1,dt*7), g = o.g; if (this.pt > .3){ this.x = lerp(this.x,g.x,k); this.eff = lerp(this.eff,g.s,k); this.tx = lerp(this.tx,g.tx,k) } if (this.pt > o.w && (o.n >= 16 || o.best >= this.up) && Math.abs(this.tx-g.tx) < .004){ this.x = g.x; this.tx = g.tx; this.eff = g.s; o.e = (h.rnd()+h.rnd()-1)*.3; this.arm() } }
          else if (this.ph==='arm' && this.mt > .25 && Math.abs(this.meter()-this.bo.e) < .06) this.release(this.meter()) },
        /* ---------- Avance ---------- */
        anim(dt){ this.T += dt; this.cheer = Math.max(0,this.cheer-dt); this.quack = Math.max(0,(this.quack||0)-dt); const b = this.w && this.w.b, tgt = this.ph==='roll' || (this.ph==='show' && this.pt < 1) ? clamp((b.z-1)*.9,0,5.4) : 0; this.cam += (tgt-this.cam)*Math.min(1,dt*(tgt?3.4:4.5)) },
        update(dt){
          this.pt += dt; if (!h.demo) this.control(dt); if (this.ph==='arm'){ this.mt += dt; if (this.mt > 3.7) this.release(this.meter()) }
          if (this.ph==='set') this.fr0 = this.sp.k===2 ? 0 : this.frame();
          if (this.ph==='roll'){ for (let i=0;i<2;i++) step(this.w,dt/2,(k,v) => this.ev(k,v)); if (settled(this.w)) this.count() } else if (this.ph==='show'){ for (let i=0;i<2;i++) step(this.w,dt/2); if (this.pt > 1.15){ if (this.over()) this.finish(); else { this.ph = 'sweep'; this.pt = 0; this.swp = 0; h.noise({f:400,to:260,d:.5,v:.1,type:'lowpass'}) } } }
          else if (this.ph==='sweep'){ if (!this.swp && this.pt > .42){ this.swp = 1; this.rack(this.fresh) } if (this.pt > .85) this.ready() } this.anim(dt) },
        after(dt){ this.anim(dt); if (this.w) step(this.w,dt) },
        hud(){ if (this.sp.k===2) return [{k:'Rematados',v:`${this.hits.filter(Boolean).length} de ${this.sp.goal}`},{k:'Bola',v:`${Math.min(this.sets.length,this.hits.length+1)} de ${this.sets.length}`}]; return [{k:'Marcador',v:tally(this.rolls,this.N).cum},{k:'Objetivo',v:this.sp.goal}] },

        /* ---------- Dibujo ---------- */
        room(q){ // pared, techo y lámparas: fondo fijo
          const W = this.W, H = this.H, S = this.S; q.fillStyle = vgrad(q,0,H*.5,...S.wall); q.fillRect(-12,-12,W+24,H+24); for (let x=-6;x<W+20;x+=26){ q.fillStyle = alpha('#000',.09); q.fillRect(x,-12,13,H+24) } const y = this.por?96:20; for (let i=0;i<9;i++) line(q,[[W/2,y+90],[W/2+Math.cos(Math.PI+i*Math.PI/8)*W,y+90+Math.sin(Math.PI+i*Math.PI/8)*W]],10,alpha(S.pan,.1));
          for (const [x,l] of this.por ? [[34,70],[W-34,70]] : [[62,34],[W-62,34],[142,16],[W-142,16]]){ const g = q.createRadialGradient(x,l+20,4,x,l+20,96); g.addColorStop(0,alpha(S.lamp,.5)); g.addColorStop(1,alpha(S.lamp,0)); q.fillStyle = g; q.fillRect(x-96,l-76,192,192); line(q,[[x,-12],[x,l]],2.4,'#2b1018'); ell(q,x,l+17,14,8,S.lamp); q.beginPath(); q.moveTo(x-24,l+16); q.quadraticCurveTo(x-20,l-4,x,l-6); q.quadraticCurveTo(x+20,l-4,x+24,l+16); q.closePath(); q.fillStyle = S.pan; q.fill(); q.beginPath(); q.moveTo(x+6,l-5); q.quadraticCurveTo(x+20,l-4,x+24,l+16); q.lineTo(x+13,l+16); q.closePath(); q.fillStyle = darken(S.pan,.2); q.fill() } },
        mask(q, w, hh){ // panel decorado sobre los bolos (200 px por metro/2)
          const S = this.S; box(q,0,0,w,hh,14,darken(S.pan,.45)); box(q,0,0,w,hh-8,14,S.pan2); q.save(); rr(q,8,8,w-16,hh-24,9); q.clip(); q.fillStyle = S.pan; q.fillRect(0,0,w,hh); const cx = w/2, cy = hh*1.02; for (let i=0;i<13;i++){ const a = Math.PI+i*Math.PI/12-.07; poly(q,[[cx,cy],[cx+Math.cos(a)*w,cy+Math.sin(a)*w],[cx+Math.cos(a+.13)*w,cy+Math.sin(a+.13)*w]],i%2?S.pan2:lighten(S.pan,.2)) } dot(q,cx,cy,hh*.62,'#e8304a'); dot(q,cx,cy,hh*.5,'#f4566a');
          for (const s of [-1,1]) for (const j of [0,1,2]){ q.save(); q.translate(cx+s*(w*.17+j*w*.11),hh*.86); q.rotate(s*(.12+j*.13)); q.scale(hh*(1.75-j*.2),hh*(1.75-j*.2)); pinShape(q); q.fillStyle = INK; q.lineWidth = .03; q.strokeStyle = INK; q.stroke(); q.fillStyle = '#fffaf0'; q.fill(); q.fillStyle = '#e8304a'; q.fillRect(-.032,-.29,.064,.016); q.fillRect(-.032,-.262,.064,.016); q.restore() } bowl(q,cx,hh*.6,hh*.27,.2,'#3a2b52'); q.restore() },
        lane(c){
          const S = this.S, W = this.W, H = this.H, z0 = this.cam-this.geo.D+1.2, zE = PIT, sp = this.sp, Q = (x,y,z) => this.Q(x,y,z), quad = (x0,x1,a,b,col,y=0) => { const p = Q(x0,y,a), q = Q(x1,y,a), r = Q(x1,y,b), t = Q(x0,y,b); poly(c,[[p[0],p[1]],[q[0],q[1]],[r[0],r[1]],[t[0],t[1]]],col) };
          const yE = Q(0,0,zE)[1]; c.fillStyle = vgrad(c,yE,H,S.side[1],S.side[0]); c.fillRect(-12,yE,W+24,H-yE+12);
          for (const s of [-1,1]){ quad(s*1.55,s*3.6,z0,zE,vgrad(c,yE,H,darken(S.wood[1],.25),S.wood[1])); quad(s*1.24,s*1.55,z0,zE,S.gut); quad(s*.86,s*.92,z0,zE,alpha('#fff',.13)); for (let z=Math.ceil(z0/1.5)*1.5;z<zE;z+=1.5) quad(s*.84,s*1.24,z,Math.min(zE,z+.05),alpha('#000',.16)) }
          quad(-.84,.84,z0,zE,darken(S.gut,.25)); for (const s of [-1,1]){ quad(s*HALF,s*.8,Math.max(0,z0),zE,vgrad(c,yE,H,darken(S.gut,.15),S.gut)); quad(s*.61,s*.7,Math.max(0,z0),zE,alpha('#000',.28)); quad(s*.72,s*.75,Math.max(0,z0),zE,alpha('#fff',.14)) }
          if (z0 < 0){ quad(-.84,.84,z0,0,S.ap[0]); for (let i=-3;i<=3;i++) quad(i*.24-.006,i*.24+.006,z0,0,S.ap[1]) }
          const za = Math.max(0,z0); quad(-HALF,HALF,za,zE,vgrad(c,yE,Q(0,0,za)[1],S.wood[1],S.wood[0])); for (let i=0;i<10;i++) if (i%3===1) quad(-HALF+i*.106,-HALF+(i+1)*.106,za,zE,alpha(S.line,.16)); for (let i=1;i<10;i++) quad(-HALF+i*.106-.004,-HALF+i*.106+.004,za,zE,alpha(S.line,.45));
          // brillo de la cera, inclinación, flechas y línea de falta
          const oil = LEN*(sp.oil||.55); if (oil > za) quad(-HALF,HALF,za,oil,alpha('#ffffff',sp.oil>.7?.2:.09)); if (za < 1) quad(-HALF,HALF,Math.max(za,-.0),.07,'#e8304a'); for (const i of [-2,-1,0,1,2]){ const z = 3.6+(2-Math.abs(i))*.42; if (z > za+.3){ const a = Q(i*.2-.035,0,z), b = Q(i*.2+.035,0,z), t = Q(i*.2,0,z+.42); poly(c,[[a[0],a[1]],[b[0],b[1]],[t[0],t[1]]],i?'#a5563c':'#e8304a') } }
          if (sp.tilt) for (const z of [1.5,5.6]) if (z > za+.3){ const s = Math.sign(sp.tilt), m = ((this.T*.7)%1)*.2; for (const j of [-1,0,1]){ const x = (j*.22+m)*s; c.globalAlpha = .55; const a = Q(x-.05*s,0,z-.16), b = Q(x+.05*s,0,z), d = Q(x-.05*s,0,z+.16); line(c,[[a[0],a[1]],[b[0],b[1]],[d[0],d[1]]],3.4,'#2f7a8f'); c.globalAlpha = 1 } }
          if (sp.bump) for (const s of [-1,1]){ const a = Q(s*(HALF+.01),0,za), b = Q(s*(HALF+.01),.1,za), d = Q(s*(HALF+.01),.1,LEN), e = Q(s*(HALF+.01),0,LEN); poly(c,[[a[0],a[1]],[b[0],b[1]],[d[0],d[1]],[e[0],e[1]]],darken(S.pan,.2)); poly(c,[[b[0],b[1]],[b[0]+s*a[2]*.05,b[1]],[d[0]+s*e[2]*.05,d[1]],[d[0],d[1]]],lighten(S.pan,.25)) }
        },
        deck(c){ // foso, tabiques y panel
          const [x0,y0,s] = this.Q(-WALL-.03,0,PIT), [x1] = this.Q(WALL+.03,0,PIT), t = y0-s*.8; c.fillStyle = '#1d0c13'; c.fillRect(x0,t-4,x1-x0,y0-t+4); for (let i=0;i<9;i++){ const x = lerp(x0,x1,(i+.5)/9); c.fillStyle = i%2?'#341722':'#29111a'; c.fillRect(x-(x1-x0)/18,t,(x1-x0)/9+.5,y0-t-s*.05) }
          const S = this.S, wall = (a,b) => { const l0 = this.Q(a,0,LEN-.9), l1 = this.Q(a,.8,LEN-.9), r0 = this.Q(b,0,LEN-.9), k0 = this.Q(a,0,PIT), k1 = this.Q(a,.8,PIT); poly(c,[[l0[0],l0[1]],[l1[0],l1[1]],[k1[0],k1[1]],[k0[0],k0[1]]],darken(S.pan,.42)); c.fillStyle = darken(S.pan,.18); c.fillRect(Math.min(l0[0],r0[0]),l1[1],Math.abs(r0[0]-l0[0]),l0[1]-l1[1]); c.fillStyle = S.pan; c.fillRect(Math.min(l0[0],r0[0]),l1[1],Math.abs(r0[0]-l0[0])*.55,l0[1]-l1[1]) }; wall(-WALL-.03,-WALL-.2); wall(WALL+.03,WALL+.2) },
        board(c){
          const W = this.W, p = this.por, k = this.sp.k, n = k===2 ? this.sets.length : this.N, cw = p ? Math.min(33.6,(W-20)/n) : Math.min(42,420/n), lw = n===10?1.5:1, w = k===2 ? n*cw+16 : (n-1)*cw+cw*1.35+14, W1 = Math.min(W-6,w), q = (W1-12)/(k===2?n:n-1+1.35), x0 = W/2-W1/2, y0 = 8, hh = 50; for (const s of [-1,1]) line(c,[[W/2+s*W1*.36,-4],[W/2+s*W1*.36,y0+4]],4,'#2b1018'); box(c,x0+3,y0+4,W1,hh,8,alpha('#1d0c13',.4)); box(c,x0,y0,W1,hh,8,'#2b1420'); box(c,x0+2.5,y0+2.5,W1-5,hh-7,6.5,'#402031');
          if (k===2){ for (let i=0;i<n;i++){ const x = x0+6+q*(i+.5), v = this.hits[i], y = y0+24, cur = i===this.hits.length; box(c,x-q/2+2,y0+6,q-4,hh-15,5,cur?'#5e3247':'#321826'); if (v===undefined) for (const j of this.sets[i]) dot(c,x+SPOTS[j][0]*q*.72,y+10-(SPOTS[j][1]-LEN)*q*.72,2.5,cur?'#ffe27a':'#a87d8e'); else if (v) line(c,[[x-7,y],[x-2,y+6],[x+8,y-6]],4,'#19c7a3'); else { line(c,[[x-6,y-6],[x+6,y+6]],4,'#e8506a'); line(c,[[x+6,y-6],[x-6,y+6]],4,'#e8506a') } } return }
          const {F} = tally(this.rolls,n), cur = this.frame(), end = F[n-1].done; F.forEach((f,i) => { const last = i===n-1, x = x0+6+i*q, bw = q*(last?1.35:1)-2, on = i===cur && !end; box(c,x+1,y0+5,bw,hh-13,4,on?'#6b3850':'#321826'); text(c,String(i+1),x+4,y0+12,{size:11,body:true,weight:700,color:'#b58a9b',align:'left',alpha:p?0:1}); const m = marks(f,last); m.forEach((t,j) => { const slot = last?bw/3:bw/2, X = p ? x+1+slot*(j+.5) : x+bw-(last?3:2)*12+j*12+4, st = t==='X'||t==='/'; text(c,t,!last && t==='X' && p ? x+1+bw*.75 : !last && t==='X' ? x+bw-6 : X,y0+13,{size:12,body:true,weight:800,color:st?'#ffe27a':'#fff3dc'}) }); if (f.cum!==null) text(c,String(f.cum),x+1+bw/2,y0+31,{size:p?13:15,body:true,weight:800,color:'#fff3dc'}) }) },
        controls(c){
          const {sl,bt} = this.ui, set = this.ph==='set', a = set||this.ph==='arm'?1:.45, S = this.S; c.globalAlpha = a; const [x,y,w,hh] = sl, cy = y+hh/2+3; box(c,x-8,y-8,w+16,hh+14,14,alpha('#2b1420',.9)); text(c,'Efecto',x+w/2,y+1,{size:12,body:true,weight:800,color:this.sel===2&&set?'#ffe27a':'#fff3dc'}); box(c,x+4,cy+3,w-8,8,4,'#5e3247'); const kx = x+w/2+this.eff*(w/2-14); box(c,Math.min(x+w/2,kx),cy+3,Math.abs(kx-x-w/2),8,4,S.pan); c.fillStyle = '#fff3dc'; c.fillRect(x+w/2-1,cy,2,14); dot(c,kx,cy+8.5,13.5,'#1d0c13'); bowl(c,kx,cy+7,12.5,-this.eff*1.2,S.ball);
          const [X,Y,w2,h2] = bt, arm = this.ph==='arm', dn = this.drag && this.drag.k==='bt', o = dn?3:0; box(c,X,Y+5,w2,h2-3,15,'#8f1a2e'); box(c,X,Y+o,w2,h2-5,15,'#e8304a'); box(c,X+5,Y+3+o,w2-10,5,2.5,'#ff7a8a'); text(c,arm?'¡Ya!':'Lanzar',X+w2/2,Y+h2/2-1+o,{size:16,color:'#fff'}); c.globalAlpha = 1 },
        guide(c){
          const w = world(this.sp,[],this.x,this.tx,this.eff,6.4,this.T); w.sp = {...this.sp,duck:0}; const far = LEN*lerp(1,.5,clamp((this.level-1)/9,0,1)); let nz = .5; while (w.b.z < far && !w.b.gut){ step(w,1/60); if (w.b.z > nz){ nz += .48; const [x,y,s] = this.Q(w.b.x,0,w.b.z), k = 1-w.b.z/LEN*.35; c.globalAlpha = .9*k; ell(c,x,y,s*.03+1.6,s*.014+1.1,alpha(INK,.6)); ell(c,x,y,s*.03,s*.014,this.sel===1?'#ffe27a':'#fffaf0') } } c.globalAlpha = 1;
          const [bx,by,s] = this.Q(this.x,0,-.2); if (this.ph==='set'){ const o = 34+Math.sin(this.T*5)*2.5, col = this.sel===0?'#ffe27a':'#fffaf0'; for (const q of [-1,1]) poly(c,[[bx+q*o,by-s*.108-8],[bx+q*(o+11),by-s*.108],[bx+q*o,by-s*.108+8]],col) }
          if (this.ph==='arm'){ const [x,y] = this.ui.me, W = 240, e = this.meter(); box(c,x-6,y-4,W+12,38,12,alpha('#1d0c13',.45)); box(c,x-6,y-8,W+12,38,12,'#2b1420'); c.save(); rr(c,x,y-2,W,26,8); c.clip(); c.fillStyle = '#e8506a'; c.fillRect(x,y-2,W,26); c.fillStyle = '#f5b93a'; c.fillRect(x+W*.24,y-2,W*.52,26); c.fillStyle = '#19c7a3'; c.fillRect(x+W*.41,y-2,W*.18,26); c.fillStyle = alpha('#fff',.25); c.fillRect(x,y-2,W,6); c.restore(); const mx = x+W/2+e*W/2; box(c,mx-4,y-12,8,46,4,INK); box(c,mx-2.5,y-10.5,5,43,2.5,'#fffaf0') } },
        duck(c){ const d = this.w ? duckAt(this.w.T0+this.w.t) : duckAt(this.T), [x,y,s] = this.Q(d,0,5), dir = Math.cos((this.w?this.w.T0+this.w.t:this.T)*1.5) > 0 ? 1 : -1, k = s*.0052, hop = this.quack > 0 ? Math.abs(Math.sin(this.T*16))*8 : Math.abs(Math.sin(this.T*7))*2; if (this.Q(0,0,5)[2] > this.geo.sN*2.2) return; ell(c,x,y,17*k,5*k,alpha(INK,.3)); c.save(); c.translate(x,y-hop*k); c.scale(k*dir,k); ell(c,-2,-11,17,11,'#d99a1c'); ell(c,-3,-13,16,10,'#ffcf3e'); poly(c,[[-17,-14],[-25,-22],[-12,-20]],'#ffcf3e'); ell(c,-5,-12,8,5,'#eeb42a',.2); dot(c,10,-26,10,'#ffcf3e'); poly(c,[[18,-28],[29,-24],[18,-21]],'#f0653f'); dot(c,13,-29,3.2,'#fff'); dot(c,14,-29,1.8,INK); c.restore() },
        draw(c){
          const W = this.W, H = this.H, S = this.S, id = TH.indexOf(S); sprite(c,`bol-room-${W}-${H}-${id}`,W+24,H+24,q => { q.translate(12,12); this.room(q) },-12,-12);
          this.lane(c); this.deck(c); const b = this.w ? this.w.b : {x:this.x,z:-.2,r:.5,gone:0,gut:0}, L = [];
          for (const p of this.pins) if (!p.gone) L.push([p.z,p]); if (!b.gone) L.push([b.z,b]); if (this.sp.duck) L.push([5,'d']); L.sort((a,q) => q[0]-a[0]); const lift = this.ph==='sweep' && this.swp ? 1-ease.out(clamp((this.pt-.42)/.4,0,1)) : 0;
          for (const [z,o] of L){ if (o==='d'){ this.duck(c); continue }
            if (o===b){ const [x,y,s] = this.Q(b.x,BR+(b.gut?-.07:0),b.z), g = this.Q(b.x,0,b.z); ell(c,g[0]+s*.02,g[1],s*.12,s*.036,alpha(INK,.4)); if (!b.gut && b.z > 0){ c.globalAlpha = .13; ell(c,g[0],g[1]+s*.1,s*.09,s*.1,S.ball); c.globalAlpha = 1 } bowl(c,x,y,s*BR,b.r,S.ball); continue }
            const p = o, h0 = p.h+lift*.7, [x,y,s] = this.Q(p.x,h0,p.z), g = this.Q(p.x,0,p.z), st = Math.sin(p.t), wob = p.wb ? Math.sin(this.T*24+p.i)*p.wb*.13 : this.cheer <= 0 && b.z > 5 && !p.dn ? Math.sin(this.T*40+p.i*2)*.018 : 0, tp = this.Q(p.x+Math.cos(p.a)*st*PH,h0+Math.cos(p.t)*PH,p.z+Math.sin(p.a)*st*PH), dx = tp[0]-x, dy = tp[1]-y, l = Math.hypot(dx,dy)/(s*PH), ang = p.dn ? Math.atan2(dx,-dy) : wob; if (!lift) ell(c,g[0]+s*.02,g[1],s*.075,s*.024,alpha(INK,.32)); if (!p.dn && !lift){ c.save(); c.globalAlpha = .1; c.translate(x,g[1]); c.scale(1,-.6); pin(c,0,0,s,-ang,1,{lx:0,ly:0}); c.restore(); c.globalAlpha = 1 } const e = b.z > 3.5 && !b.gone; pin(c,x,y,s,ang,p.dn?clamp(l,.42,1):1,{lx:clamp((b.x-p.x)*3,-1,1),ly:e?.6:.2,scare:e&&!p.dn,out:p.dn}) }
          // panel por delante de los bolos y barredora
          const [mx,my,ms] = this.Q(0,.74,LEN-.9), mw = 470, mh = 118, k = ms/200; if (this.ph==='sweep'){ const d = Math.sin(clamp(this.pt/.85,0,1)*Math.PI), [x0,,s] = this.Q(-WALL,0,LEN-.85), [x1] = this.Q(WALL,0,LEN-.85), y = my+(this.Q(0,0,LEN-.85)[1]-my)*Math.min(1,d*1.35); c.fillStyle = '#2b1420'; c.fillRect(x0,my-6,x1-x0,y-my+6); c.fillStyle = S.pan; c.fillRect(x0,y-s*.2,x1-x0,s*.17); for (let i=0;i<8;i++) if (i%2) { c.fillStyle = S.pan2; c.fillRect(lerp(x0,x1,i/8),y-s*.2,(x1-x0)/8,s*.17) } }
          c.save(); c.translate(mx,my); c.scale(k,k); sprite(c,'bol-mask-'+id,mw,mh,q => this.mask(q,mw,mh),-mw/2,-mh); c.restore();
          if (this.ph==='set' || this.ph==='arm') this.guide(c); this.board(c); this.controls(c)
        }
      };
    }
  });
})();
