/* Gancho: una marmota de rescate cruza la sierra colgada del teleférico viejo, de argolla en argolla. */
(() => {
  const {clamp, lerp, ease, rng, mix, lighten, darken, alpha, text, rr, box, dot, poly, vgrad, sprite, TAU, STEP} = Arcade;
  const GR = 1050, R = 15, REACH = 268, LEDGE = 400, BED = 482, ABYSS = 610, CABLE = 40, SPR = 170, DAMP = 9, TOPV = 800;

  /* ---------- Horas de la sierra ---------- */
  const TH = [
    {n:'Alba', sky:['#5f9fd0','#f3c3b8','#ffe9c0'], sun:[.72,190,34,'#fff4cf','#ffdf9a'], far:['#a9b4d2','#e9d3dc'], mid:['#7690b4','#f2e6ea'], hill:'#4f7f86', pine:['#2f6670','#3f8580'], fog:'#f0d9cf', cloud:'#fff3ea'},
    {n:'Mañana', sky:['#2f8fdc','#8cc9f0','#e4f5f2'], sun:[.3,92,30,'#fffbe0','#fff2b0'], far:['#93b7da','#f4fafd'], mid:['#6a93bd','#ffffff'], hill:'#4c8f6e', pine:['#266a58','#3c8f68'], fog:'#d3ecf0', cloud:'#ffffff'},
    {n:'Otoño', sky:['#3f7f9c','#e8b87c','#ffe2a0'], sun:[.6,230,46,'#fff0b8','#ffc765'], far:['#a88a94','#f5dcc0'], mid:['#7f6676','#ffeed8'], hill:'#a8683c', pine:['#8f4a2c','#d0843a'], fog:'#f2cd98', cloud:'#ffe3bd'},
    {n:'Noche', sky:['#0f2140','#25476e','#5f8fa4'], moon:[.7,104,32], stars:1, far:['#3a5a80','#a9c4da'], mid:['#28456a','#c9dcea'], hill:'#1c3f50', pine:['#12303f','#20505a'], fog:'#4c7a90', cloud:'#6d92ac', night:1}
  ];
  const theme = n => TH[(n-1)%4];
  const NAMES = ['La pradera','El arroyo','Los cencerros','Paso del pastor','La cantera','El nevero','Collado ventoso','La aguja','Las tres hermanas','El glaciar','Garganta honda','La cumbre'];
  const el = (c,x,y,a,b,k,r=0) => { c.beginPath(); c.ellipse(x,y,Math.max(0,a),Math.max(0,b),r,0,TAU); c.fillStyle = k; c.fill() };
  const line = (c,w,k,...p) => { c.strokeStyle = k; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); for (let i=0;i<p.length;i+=2) c.lineTo(p[i],p[i+1]); c.stroke() };
  const halo = (c,x,y,r,col,a) => { const g0 = c.globalAlpha; c.globalAlpha = g0*a; c.save(); c.translate(x-r,y-r); c.scale(r/30,r/30); sprite(c,'gan-gl-'+col,60,60,q => { const g = q.createRadialGradient(30,30,2,30,30,30); g.addColorStop(0,alpha(col,1)); g.addColorStop(.4,alpha(col,.4)); g.addColorStop(1,alpha(col,0)); q.fillStyle = g; q.fillRect(0,0,60,60) },0,0); c.restore(); c.globalAlpha = g0 };

  /* ---------- Recorridos ----------
     Cada nivel sale siempre igual de su número. Los niveles 1 a 60 están comprobados con el robot; a partir de ahí se repiten los 30 últimos. */
  function build(level){
    const n0 = level <= 60 ? level : 31+(level-61)%30, r = rng(n0*7919+31), d = Math.min(1,(n0-1)/14), A = [], B = [], L = [], O = [], F = [];
    let x = 170; L.push({x0:-60, x1:x, y:LEDGE, cp:1}); const total = Math.min(28, 9+n0*2), group = n0 < 4 ? 4 : 5; let k = 0;
    while (k < total){
      let m = Math.min(group+Math.floor(r()*2), total-k); if (total-k-m === 1) m++; let px = x+40, py = 238;
      for (let i=0;i<m;i++){
        if (i){ px += 178+d*44+r()*(18+d*18); py = 128+r()*(74+d*24) }
        const mv = i && n0 > 4 && r() < .12+d*.2; A.push({x:px, y:py, amp:mv?22+r()*20:0, sp:1+r()*.6, ph:r()*TAU, i:A.length});
        const gap = 96+d*22; if (i < m-1){
          const bed = r() < Math.max(.2,1.05-n0*.13); if (bed) B.push({x:px+gap+14, y:BED, w:n0 < 4 ? 58 : 48, hit:9});
          const q = r(); if (n0 > 2 && i && q < .2+d*.34){ const low = r() < .7 && !bed, mo = n0 > 5 && r() < .4; O.push({x:px+gap, y:low ? 436 : 78, r:low?21:19, amp:mo?26:0, sp:1.3+r()*.7, ph:r()*TAU}) }
          const c = 1+Math.floor(r()*3); for (let f=0;f<c;f++) F.push({x:px+gap-24+f*30-(c-1)*15+14, y:262+Math.abs(f-(c-1)/2)*16+r()*34, got:0});
        }
      }
      k += m; x = px+172+d*14; const w = k >= total ? 520 : 156-d*34; L.push({x0:x, x1:x+w, y:LEDGE, cp:1, end:k >= total}); if (k < total) x += w;
    }
    return {A, B, L, O, F, goal:x+110, len:x+110};
  }
  const AX = (a,t) => a.amp ? a.x+Math.sin(t*a.sp+a.ph)*a.amp : a.x;
  const OY = (o,t) => o.amp ? o.y+Math.sin(t*o.sp+o.ph)*o.amp : o.y;

  /* ---------- Física ---------- (pura: el robot usa esta misma función para mirar hacia delante) */
  function choose(M,s){
    let b = null, bs = 1e9; for (const a of M.A){ if (a.x < s.x-130 || a.x > s.x+REACH+50) continue; const x = AX(a,s.t), dx = x-s.x, dy = a.y-s.y; if (dy > -18 || dx < -70 || dx*dx+dy*dy > REACH*REACH || (a.i===s.last && s.air < .45)) continue; const q = Math.abs(dx-120)+Math.abs(dy+130)*.25; if (q < bs){ bs = q; b = a } } return b;
  }
  function step(M,s,dt,hold){
    s.t += dt; s.ev = 0; if (s.rope < 0) s.air += dt;
    if (!hold && s.rope >= 0){ s.last = s.rope; s.rope = -1; s.air = 0; s.ev |= 2 }
    if (hold && s.rope < 0){ const a = choose(M,s); if (a){ s.rope = a.i; s.L = Math.max(70,Math.hypot(AX(a,s.t)-s.x,a.y-s.y)*.98); s.L1 = Math.max(78,s.L*.74); s.ground = -1; s.ev |= 1 } }
    if (s.ground >= 0){ s.vx = s.vy = 0; return }
    const y0 = s.y; s.vy += GR*dt;
    if (s.rope >= 0){
      const a = M.A[s.rope]; let dx = s.x-AX(a,s.t), dy = s.y-a.y, d = Math.hypot(dx,dy)||1; dx /= d; dy /= d; if (s.L > s.L1) s.L = Math.max(s.L1,s.L-95*dt);
      if (d > s.L){ const vr = s.vx*dx+s.vy*dy, f = (SPR*(d-s.L)+DAMP*vr)*dt; s.vx -= dx*f; s.vy -= dy*f }                 // muelle amortiguado, solo tira
      if (dy > .25){ const v = s.vx*dy-s.vy*dx, sg = v < -24 ? -1 : 1; if (Math.abs(v) < 520){ s.vx += dy*sg*330*dt; s.vy -= dx*sg*330*dt } }  // empujoncito: nunca se queda colgada quieta
    }
    const v = Math.hypot(s.vx,s.vy); if (v > TOPV){ s.vx *= TOPV/v; s.vy *= TOPV/v }
    s.x += s.vx*dt; s.y += s.vy*dt; if (s.y < -150){ s.y = -150; s.vy = Math.max(0,s.vy) } if (s.x < 18){ s.x = 18; s.vx = Math.abs(s.vx)*.3 }
    if (s.x > M.goal && s.y < LEDGE+4){ s.ev |= 32; s.won = true; return }
    if (s.vy > 0) for (const l of M.L) if (s.x > l.x0-9 && s.x < l.x1+9 && y0+R <= l.y+3 && s.y+R >= l.y){ if (s.rope >= 0){ s.y = l.y-R; s.vy = 0; continue } s.air = 9; s.y = l.y-R; s.x = clamp(s.x,l.x0+16,l.x1-14); s.vx = s.vy = 0; s.ground = M.L.indexOf(l); s.ev |= 4; if (l.end){ s.ev |= 32; s.won = true } return }
    if (s.vy > 0) for (const b of M.B) if (Math.abs(s.x-b.x) < b.w+8 && y0+R <= b.y+4 && s.y+R >= b.y){ s.y = b.y-R; s.vy = -835; s.vx = clamp(s.vx*.8,110,330); s.ev |= 8; s.bed = b; s.last = -1 }
    for (const l of M.L) if (s.y+R > l.y+10 && s.x+R > l.x0 && s.x < l.x0+20 && s.vx > 0){ s.x = l.x0-R; s.vx *= -.25 }
    for (const o of M.O){ const dx = o.x-s.x; if (dx < 50 && dx > -50 && dx*dx+(OY(o,s.t)-s.y)**2 < (o.r+R-4)**2){ s.dead = 1; s.ev |= 16; return } }
    if (s.y > ABYSS){ s.dead = 2; s.ev |= 16 }
  }
  const copy = s => Object.assign({},s);

  /* ---------- Paisaje ---------- */
  function peaks(c,W,H,col,snow,seed,step,amp){ // cordillera que casa por los lados
    const r = rng(seed), n = Math.round(W/step), P = []; for (let i=0;i<n;i++) P.push([i*step+r()*step*.3, H*.12+r()*amp, i]); const all = [[P[n-1][0]-W,P[n-1][1]],...P,[P[0][0]+W,P[0][1]]];
    c.fillStyle = darken(col,.1); c.beginPath(); c.moveTo(0,H); for (let i=0;i<all.length;i++){ const [x,y] = all[i]; c.lineTo(x,y); if (all[i+1]) c.lineTo((x+all[i+1][0])/2,Math.max(y,all[i+1][1])+step*.42) } c.lineTo(W,H); c.fill();
    for (let i=0;i<all.length;i++){ const [x,y] = all[i], lx = i ? (all[i-1][0]+x)/2 : x-step/2, ly = i ? Math.max(all[i-1][1],y)+step*.42 : y+step*.42, rx = all[i+1] ? (x+all[i+1][0])/2 : x+step/2, ry = all[i+1] ? Math.max(y,all[i+1][1])+step*.42 : y+step*.42;
      poly(c,[[x,y],[lx,ly],[lx-20,H],[x+step*.1,H],[x+step*.05,y+step*.36],[x-step*.04,y+step*.2]],col); const k = .56, a = [lerp(x,lx,k),lerp(y,ly,k)], b = [lerp(x,rx,k),lerp(y,ry,k)];
      poly(c,[[x,y],a,[lerp(a[0],x,.35),a[1]-step*.05],[lerp(a[0],x,.62),a[1]+step*.06],[x,a[1]-step*.06],[lerp(b[0],x,.6),b[1]+step*.05],[lerp(b[0],x,.3),b[1]-step*.05],b],mix(snow,col,.34)); poly(c,[[x,y],a,[lerp(a[0],x,.35),a[1]-step*.05],[lerp(a[0],x,.62),a[1]+step*.06],[x-step*.01,a[1]-step*.06],[x+step*.04,y+step*.14]],snow) }
  }
  function pine(c,x,y,s,a,b){ box(c,x-2.4*s,y-10*s,4.8*s,12*s,1,darken(a,.35)); for (let i=0;i<3;i++){ const w = (19-i*4.6)*s, yy = y-(6+i*13)*s; poly(c,[[x-w,yy],[x,yy-22*s],[x+w,yy]],a); poly(c,[[x-w,yy],[x,yy-22*s],[x+w*.12,yy-3*s],[x-w*.3,yy-1.5*s]],b) } }
  function forest(c,S,W,H,seed,s,n){ const r = rng(seed); c.fillStyle = S.hill; c.beginPath(); c.moveTo(0,H); for (let x=0;x<=W;x+=10) c.lineTo(x,H*.52+Math.sin(TAU*x/W+seed)*H*.13+Math.sin(TAU*3*x/W)*H*.05); c.lineTo(W,H); c.fill(); const T = []; for (let i=0;i<n;i++) T.push([i*W/n+r()*20, r()]); T.sort((a,b) => a[1]-b[1]); for (const [x,q] of T){ const y = H*.52+Math.sin(TAU*x/W+seed)*H*.13+q*H*.4+12, z = s*(.7+q*.5); for (const o of x < 30 ? [0,W] : x > W-30 ? [0,-W] : [0]) pine(c,x+o,y,z,S.pine[0],S.pine[1]) } }
  function cloud(c,k,v){ const b = [[[34,34,15],[58,24,20],[84,30,16],[104,37,11]],[[28,36,12],[50,28,17],[78,22,20],[102,35,13]]][v]; c.save(); c.beginPath(); c.rect(0,0,140,48); c.clip(); for (const [x,y,r] of b) dot(c,x,y+5,r,darken(k,.12)); for (const [x,y,r] of b) dot(c,x,y,r*.95,k); c.restore() }
  function gondola(c){ line(c,3,'#4a3a48',30,0,30,14); box(c,4,13,52,36,9,'#8a2434'); box(c,4,12,52,33,9,'#e24a4a'); box(c,4,12,52,8,4,'#ff8a74'); for (const x of [9,34]){ box(c,x,21,17,13,3,'#d6f2f4'); poly(c,[[x+3,34],[x+10,21],[x+14,21],[x+7,34]],'#fff') } box(c,4,37,52,4,1,'#ffe6b0') }
  function rock(c,w,end,S){ // repisa de roca y hierba: w x 260, con el suelo en y=20
    const r = rng(Math.round(w)*3+1), a = mix('#8a7f92',S.hill,.25), b = darken(a,.22), g = S===TH[2] ? '#d99a3c' : S.night ? '#3f8a78' : '#74b84e';
    poly(c,[[6,22],[w-6,22],[w-14,90],[w-30,130],[w-34,200],[w*.62,262],[w*.4,262],[34,190],[24,120],[12,80]],b); poly(c,[[6,22],[w*.62,22],[w*.55,80],[w*.6,150],[w*.45,240],[34,190],[24,120],[12,80]],a); poly(c,[[12,30],[w*.34,30],[w*.26,78],[w*.3,120],[30,116],[18,78]],lighten(a,.18)); for (let i=0;i<w/26;i++) box(c,16+r()*(w-60),46+r()*110,12+r()*14,5,2.5,i%2?b:lighten(a,.12));
    box(c,0,14,w,20,10,darken(g,.32)); box(c,0,12,w,17,8,g); box(c,4,13,w-14,5,2.5,lighten(g,.35)); for (let i=0;i<w/19;i++) dot(c,10+i*19,29,7,g); for (let i=0;i<w/34;i++){ const x = 14+i*34+r()*12; for (const q of [-1,0,1]) line(c,3,i%2?lighten(g,.3):darken(g,.12),x,14,x+q*5,4+Math.abs(q)*3) }
  }
  const edel = c => { for (let i=0;i<7;i++){ c.save(); c.translate(14,14); c.rotate(i*TAU/7); el(c,0,-7.4,3.7,6.4,'#cfd8e6'); el(c,-.5,-7.6,2.7,5.6,'#ffffff'); c.restore() } dot(c,14,14,4.7,'#d8921c'); for (let i=0;i<5;i++) dot(c,14+Math.cos(i*TAU/5)*2.3,14+Math.sin(i*TAU/5)*2.3,1.7,'#ffd84a') };
  const spiky = c => { for (let i=0;i<12;i++){ const a = i*TAU/12, q = i%2 ? 29 : 34; poly(c,[[36+Math.cos(a-.2)*17,36+Math.sin(a-.2)*17],[36+Math.cos(a)*q,36+Math.sin(a)*q],[36+Math.cos(a+.2)*17,36+Math.sin(a+.2)*17]],i%2?'#7a2f6a':'#a8468c') } dot(c,36,36,21,'#5a1f50'); dot(c,36,35.4,19.4,'#b84f96'); dot(c,31,30,11,'#dc7fb8'); for (const x of [29,43]){ dot(c,x,34,5.4,'#fff6ee'); dot(c,x+(x<36?1.2:-1.2),35.4,2.6,'#2c1028') } line(c,3,'#4a1840',23,27,33,31); line(c,3,'#4a1840',49,27,39,31); line(c,2.4,'#4a1840',31,46,34,43,37,46,40,43) };

  /* ---------- La marmota ---------- */
  function marmot(c,o){ // x,y, rot, face, rope:[dx,dy] ángulo al anclaje o null, sq, mood, t, vy
    c.save(); c.translate(o.x,o.y); c.scale(1.06,1.06); const D = '#5e4030', B = '#a9774e', Li = '#d0a072', up = clamp(-o.vy/600,-1,1);
    if (o.rope !== null){ const a = o.rope; for (const s of [-1,1]){ const sx = s*8, ex = Math.cos(a)*24+s*3, ey = Math.sin(a)*24; line(c,8,D,sx,-2,ex,ey); line(c,5.4,B,sx,-2,ex,ey) } }
    c.rotate(o.rot); c.scale(o.face*(1-o.sq),1+o.sq);
    // bufanda al viento, cola y patas
    const f = Math.sin(o.t*13)*2.4; line(c,8,'#1f4f9c',-8,5,-18,4+f*.4,-29,7+f-up*8); line(c,5.4,'#4f8ff0',-8,4.6,-18,3.6+f*.4,-29,6.6+f-up*8); line(c,10,D,-9,11,-17,15+up*3); line(c,6.6,B,-9,11,-16.5,14.6+up*3); for (const s of [-1,1]){ const lx = s*6, k = o.rope!==null ? Math.sin(o.t*6+s)*3 : up*4; line(c,8.4,D,lx,11,lx+s*2-k*.5,18+k*.4); el(c,lx+s*2-k*.5+2,19+k*.4,5.4,3.6,'#7a2434'); el(c,lx+s*2-k*.5+2,18.2+k*.4,4.2,2.4,'#e24a4a') }
    el(c,0,1,15.4,16.6,D); el(c,-.3,.4,14,15.2,B); el(c,3,5,9.4,10,'#f0d9b4'); line(c,6.6,'#1f4f9c',-12,5,0,9.6,13,5); line(c,4.4,'#4f8ff0',-12,4.6,0,9.2,13,4.6);
    // cabeza con casco
    dot(c,-10,-13,4.6,D); dot(c,-10,-13,3.2,Li); el(c,2,-8.4,14,11.6,D); el(c,1.8,-8.9,12.7,10.3,B); el(c,-1,-12,7,4.6,Li,-.3); el(c,9.4,-4.6,7.6,5.6,'#f0d9b4'); el(c,14.6,-7,3,2.3,'#2f1c1a'); box(c,10.6,-1.9,4.6,4.4,1.2,'#fff'); line(c,1,'#c9b49a',12.9,-1.6,12.9,2);
    const wow = o.mood < 0; for (const [x,r] of [[4,4.3],[10.6,3.6]]){ if (o.mood > .5){ c.strokeStyle = '#2f1c1a'; c.lineWidth = 2.2; c.beginPath(); c.arc(x,-9,2.8,Math.PI*1.1,Math.PI*1.9); c.stroke() } else { dot(c,x,-10,r,'#fff'); dot(c,x+1.1,-9.6+clamp(o.vy/600,-1,1),wow?1.5:2.3,'#2f1c1a'); dot(c,x+.4,-10.7,.8,'#fff') } }
    if (o.mood > .2 || wow) el(c,8,.2,2.6,wow?3:2.2,'#7a2434'); el(c,2.4,-3.6,2.6,1.7,'#f0907a');
    c.beginPath(); c.arc(0,-13,13.4,Math.PI*1.02,Math.PI*1.98); c.quadraticCurveTo(8,-14.4,0,-13.6); c.quadraticCurveTo(-8,-13.4,-13.4,-12.4); c.fillStyle = '#b86a0c'; c.fill(); c.beginPath(); c.arc(0,-14,12,Math.PI,0); c.closePath(); c.fillStyle = '#ffb21f'; c.fill(); el(c,-4.4,-20.6,5.4,2.6,'#ffe08a',-.4); box(c,-14,-15.6,29,3.8,1.9,'#d98612'); dot(c,10,-18.6,4,'#6b4a34'); dot(c,10.6,-18.8,2.8,'#fff8d0');
    if (o.rope === null) for (const s of [-1,1]){ const ay = o.stand ? 9 : -6-up*9; line(c,7.6,D,s*11,3,s*18,ay); line(c,5,B,s*11,3,s*18,ay) } c.restore();
  }

  /* ---------- Música: tirolesa en re ---------- */
  const song = {bpm:134, swing:.1, tracks:[
    {w:'triangle', v:.18, len:.8, seq:`A4 - D5 - F#5 - D5 - A5 - - - F#5 - . . | G5 - F#5 - E5 - C#5 - A4 - - - . . A4 . | B4 - D5 - G5 - D5 - B5 - - - G5 - . . | A5 - G5 - E5 - F#5 - D5 - - - . . . .
      | F#5 . F#5 A5 F#5 - D5 - B4 - D5 - F#5 - . . | E5 . E5 G5 E5 - C#5 - A4 - C#5 - E5 - . . | D5 - B4 - G4 - B4 - D5 - G5 - F#5 - E5 - | D5 - A4 - F#4 - A4 - D5 - - - . . . .`.replace(/\|/g,' ')},
    {w:'square', v:.03, len:.4, lp:1400, seq:`. . F#3+A3+D4 . . . F#3+A3+D4 . . . F#3+A3+D4 . . . F#3+A3+D4 . . . G3+A3+C#4 . . . G3+A3+C#4 . . . G3+A3+C#4 . . . G3+A3+C#4 . . . G3+B3+D4 . . . G3+B3+D4 . . . G3+B3+D4 . . . G3+B3+D4 . . . G3+A3+C#4 . . . G3+A3+C#4 . . . F#3+A3+D4 . . . F#3+A3+D4 .`},
    {w:'triangle', v:.24, len:.7, seq:'D3 - . . A2 - . . D3 - . . A2 - . . E3 - . . A2 - . . E3 - . . A2 - . . G2 - . . D3 - . . G2 - . . D3 - . . A2 - . . E3 - . . D3 - . . A2 - . .'}
  ], drums:{k:'x...x...x...x...', h:'..x...x...x..xx.', s:'............x...|................'}};

  Arcade.add({
    id:'gancho', name:'Gancho', cat:'habilidad', w:820, h:540, color:'#4d6bff', world:'#31506a',
    tagline:'Cuélgate del teleférico viejo, columpia a la marmota y suéltala en el momento justo.',
    how:[['Mantén Espacio o el dedo','Engancharte a la argolla marcada'],['Suelta','Salir volando'],['Camas elásticas','Te devuelven al aire'],['Repisas','Si caes, sigues desde la última']],
    levels:'libre', levelNames:n => `${NAMES[(n-1)%12]}${n > 12 ? ' '+Math.ceil(n/12) : ''}`, scoreName:'Puntos',
    trophies:[
      {id:'bautizo', name:'Bautizo de aire', desc:'Completa el primer nivel'},
      {id:'flores', name:'Ramo de altura', desc:'Coge 15 flores en una partida'},
      {id:'limpio', name:'Ni un resbalón', desc:'Completa del nivel 3 en adelante sin caerte'},
      {id:'racha', name:'Sin pisar el suelo', desc:'Encadena 8 argollas sin tocar suelo ni cama'},
      {id:'aguja', name:'Guía de montaña', desc:'Completa el nivel 8'}],
    song, demoLevel:3,
    view:a => a < .85 ? {w:430, h:Math.round(clamp(430/a,540,935))} : {w:Math.round(clamp(540*a,460,920)), h:540},
    create(h){
      const fx = h.fx;
      return {
        W:820, H:540,
        get oy(){ return Math.round((this.H-540)*.52) },
        start(level, carry){
          this.M = build(level); const keep = carry && this.lives;
          Object.assign(this, {lives:keep ? Math.max(3,Math.min(4,this.lives)) : 3, flowers:keep ? this.flowers : 0, S:null, cp:0, t:0, n:0, falls:0, streak:0, bestStreak:0, hooked:new Set(), time:0, down:0, tap:0, rot:0, face:1, sq:0, sqv:0, mood:0, trail:[], tgt:null, thr:1, plan:null, won:0, bounces:0, ringT:0, dieT:0, camx:0, camy:0, far:84, end:false, tip:level===1});
          this.place(true);
        },
        place(first){ const l = this.M.L[this.cp], x = first ? 84 : (l.x0+l.x1)/2-12, t = this.S ? this.S.t : 0; this.S = {x, y:l.y-R, vx:0, vy:0, t, rope:-1, L:0, L1:0, last:-1, air:9, ground:this.cp, dead:0, won:false, ev:0, bed:null}; this.plan = null; this.trail = []; this.rot = 0; this.need = true; if (first) this.camx = this.camAim(); },
        camAim(){ const s = this.S; return clamp(s.x-this.W*(this.W < 500 ? .27 : .33)+clamp(s.vx*.1,-30,50), -40, this.M.goal+250-this.W) },
        pressing(){ const H = h.held; return this.tap > 0 || H.has('action') || H.has('ptr') || H.has('up') || H.has('rot') },
        input(a){ if (a==='action'||a==='up'||a==='rot') this.press() },
        pointer(e){ if (e.type==='down') this.press() },
        press(){ this.tap = .05; this.need = false },
        update(dt){
          this.t += dt; this.n++; this.anim(dt); const s = this.S;
          if (s.dead){ this.dieT += dt; s.vy += GR*dt; s.x += s.vx*dt; s.y += s.vy*dt; this.rot += dt*9; if (this.dieT > .75){ if (this.lives <= 0){ this.over(); return } this.dieT = 0; this.place(false); h.sfx('flag') } this.cam(dt); return }
          this.tap = Math.max(0,this.tap-dt); const hold = !this.need && this.pressing(); if (this.need && !this.pressing()) this.need = false;   // tras caer hay que volver a pulsar
          step(this.M,s,dt,h.demo ? h.held.has('action') : hold); this.events(s);
          if (s.dead || s.won) return; this.far = Math.max(this.far,s.x); this.tgt = s.rope < 0 ? choose(this.M,s) : null;
          for (const f of this.M.F) if (!f.got && Math.abs(f.x-s.x) < 30 && Math.abs(f.y-s.y) < 32){ f.got = 1; this.flowers++; this.score += 5; h.sfx('coin',{pitch:.95+(this.flowers%6)*.05}); fx.text(f.x,f.y-14,'+5',{color:'#fff6c8',size:15,stroke:'#28415a'}); fx.burst(f.x,f.y,{n:9,colors:['#ffffff','#ffd84a'],speed:140,size:6,life:.5,shape:'dot'}); if (this.flowers===15) h.trophy('flores') }
          this.cam(dt);
        },
        events(s){
          const e = s.ev; if (!e) return;
          if (e & 1){ const a = this.M.A[s.rope]; this.thr = 0; this.ringT = 1; this.tip = false; h.sfx('metal',{pitch:1+(this.streak%8)*.06}); h.noise({f:1800,to:700,d:.1,v:.12}); h.buzz(8); if (!this.hooked.has(a.i)){ this.hooked.add(a.i); this.score += 10; this.streak++; this.bestStreak = Math.max(this.bestStreak,this.streak); if (this.streak===8) h.trophy('racha'); if (this.streak > 2){ fx.text(AX(a,s.t),a.y-24,`x${this.streak}`,{color:'#ffe08a',size:15+Math.min(6,this.streak*.5),stroke:'#28415a'}); this.score += Math.min(10,this.streak) } } }
          if (e & 2){ this.sqv = 3; const v = Math.hypot(s.vx,s.vy); h.sfx('flap',{pitch:.8+v/1500}); if (v > 420){ this.mood = 1; h.noise({f:700,to:1900,d:.25,v:.12}) } }
          if (e & 4){ this.streak = 0; this.sq = -.24; h.sfx('drop'); fx.burst(s.x,s.y+R,{n:8,colors:['#e9e0d0','#bcd89a'],speed:110,size:7,life:.4,gravity:-20,shape:'dot',angle:-Math.PI/2,spread:2.6}); if (s.ground > this.cp){ this.cp = s.ground; if (!s.won){ this.score += 25; h.sfx('flag'); fx.text(s.x,s.y-46,'¡A salvo!',{color:'#d8ffd0',size:17,stroke:'#234a3a'}) } } }
          if (e & 8){ this.streak = 0; this.bounces++; s.bed.hit = 0; this.sq = -.3; this.sqv = 4; this.mood = 1; h.sfx('jump',{pitch:.75}); h.tone({f:190,to:640,d:.24,w:'sine',v:.24}); fx.ring(s.x,s.y+R,{color:'#ffe08a',r:44,width:6}); h.buzz(18) }
          if (e & 16){ this.falls++; this.lives--; this.streak = 0; this.mood = -1; this.dieT = 0; h.buzz(90); if (s.dead===1){ h.sfx('hit'); fx.stop(90); fx.shake(8); s.vx *= -.3; s.vy = -330; s.rope = -1; fx.burst(s.x,s.y,{n:16,colors:['#dc7fb8','#fff6ee','#ffb21f'],speed:240,size:7,life:.6,shape:'star'}) } else { h.noise({f:900,to:200,d:.5,v:.3}); fx.shake(4); fx.burst(s.x,560,{n:18,colors:['#ffffff',theme(this.level).fog],speed:220,size:16,life:.9,gravity:-20,shape:'dot',angle:-Math.PI/2,spread:2}) } }
          if (e & 32) this.finish();
        },
        finish(){
          if (this.end) return; this.end = true; const n = this.level, tb = Math.max(0,Math.round((25+this.M.A.length*2.6-this.t)*4)), b = 100+n*10+tb+(this.falls ? 0 : 50); this.score += b; this.mood = 1; this.won = .01; h.sfx('levelup'); for (const x of [-60,60]) fx.burst(this.M.goal+x,300,{n:26,colors:['#ffb21f','#4d6bff','#e24a4a','#ffffff','#74b84e'],speed:330,size:8,life:1.6,shape:'confetti',angle:-Math.PI/2,spread:1.6});
          if (n===1) h.trophy('bautizo'); if (n >= 3 && !this.falls) h.trophy('limpio'); if (n===8) h.trophy('aguja'); const q = Math.round(this.t); h.win({title:this.falls ? '¡Llegaste al refugio!' : '¡Travesía perfecta!', text:this.falls ? 'La sopa ya está en la mesa.' : 'Ni un solo resbalón en todo el camino.', stats:[['Tiempo',`${Math.floor(q/60)}:${String(q%60).padStart(2,'0')}`],['Mejor racha',this.bestStreak],['Caídas',this.falls],['Bonus','+'+b]]});
        },
        over(){ if (this.end) return; this.end = true; h.sfx('lose'); h.over({title:'¡Niebla abajo!', text:'Se han acabado los intentos en esta travesía.', stats:[['Recorrido',Math.round(this.prog()*100)+' %'],['Argollas',this.hooked.size],['Flores',this.flowers]]}) },
        prog(){ return clamp((this.far-84)/(this.M.goal-84),0,1) },
        cam(dt){ this.camx += (this.camAim()-this.camx)*Math.min(1,dt*5); const y = this.S.dead ? 0 : Math.min(0,this.S.y+this.oy-70); this.camy += (y-this.camy)*Math.min(1,dt*6) },
        anim(dt){
          const s = this.S; this.sqv += (-this.sq*260-this.sqv*13)*dt; this.sq = clamp(this.sq+this.sqv*dt,-.32,.32); this.mood *= Math.exp(-1.3*dt); this.thr = Math.min(1,this.thr+dt*9); this.ringT = Math.max(0,this.ringT-dt*2.5); for (const b of this.M.B) b.hit += dt; if (this.won) this.won += dt;
          if (!s.dead){ if (s.ground < 0 && Math.abs(s.vx) > 50) this.face = s.vx < 0 ? -1 : 1; if (s.ground >= 0) this.face = 1; const a = s.ground >= 0 ? 0 : s.rope >= 0 ? Math.atan2(s.y-this.M.A[s.rope].y,s.x-AX(this.M.A[s.rope],s.t))-Math.PI/2 : clamp(s.vx/900,-.5,.5); this.rot += (clamp(a,-1.3,1.3)-this.rot)*Math.min(1,dt*12) }
          this.trail.push(s.x,s.y); if (this.trail.length > 36) this.trail.splice(0,2);
        },
        after(dt){
          this.t += dt; this.anim(dt); const s = this.S; s.t += dt; if (s.won){ const l = this.M.L[this.M.L.length-1]; s.rope = -1; if (s.y+R < l.y){ s.vy += GR*dt; s.x = Math.min(s.x+s.vx*dt*.7,l.x1-120); s.y = Math.min(l.y-R,s.y+s.vy*dt) } else { s.y = l.y-R; s.ground = this.M.L.length-1; s.vx = 0; s.vy = 0; this.mood = 1; if (Math.sin(this.won*9) > .96) this.sqv = 3 } } else { s.vy += GR*dt; s.y += s.vy*dt } this.cam(dt);
        },
        hud(){ return [{k:'Intentos',v:Math.max(0,this.lives)},{k:'Progreso',p:this.end && this.S.won ? 1 : this.prog()}] },

        /* ---------- Robot: prueba sueltas y enganches con la física real y ejecuta la mejor ---------- */
        bot(){
          const s = this.S; if (s.dead || s.won){ h.hold('action',false); return } let P = this.plan;
          if (!P){ P = this.plan = {n0:this.n, base:copy(s), at:0, i:0, best:null, bs:-1e9, wait:s.ground >= 0 ? 18+Math.floor(h.rnd()*26) : 0, near:this.near(s.x)} }
          const k = this.n-P.n0;                                              // pasos desde la foto
          if (!P.done){ this.think(P); }
          if (P.best){ const [a,b] = P.best; if (P.done && k >= b && s.rope >= 0){ this.plan = null; h.hold('action',true); return } if (P.done && k > b+70){ this.plan = null; return } h.hold('action', k >= P.wait && (k < a || k >= b)) }
          else { h.hold('action', k >= P.wait); if (P.done && k > P.wait+44) this.plan = null }
        },
        near(x){ const M = this.M, f = o => o.x > x-200 && o.x < x+980; return {A:M.A, B:M.B.filter(f), L:M.L.filter(l => l.x1 > x-300 && l.x0 < x+980), O:M.O.filter(f), goal:M.goal} },
        think(P){
          const N = P.near; if (!P.run) P.run = copy(P.base); const first = P.wait+38; while (P.at < first+P.i*7){ if (P.at < P.wait) step(N,P.run,STEP,false); else step(N,P.run,STEP,true); P.at++; if (P.run.dead){ P.done = true; return } if (P.run.won){ P.best = [1e9,1e9]; P.done = true; return } }
          const a = P.at, f = copy(P.run); let e = 0; for (const w of [5,12,20,30,42,56,74]){ let bad = false; while (e < w){ step(N,f,STEP,false); e++; if (f.dead || f.won || f.ground >= 0){ bad = true; break } } if (f.dead) break;
            if (bad){ const q = f.won ? 5000 : f.ground >= 0 && f.x > P.base.x+60 ? 260 : -1e9; const v = q+f.x-(a+e)*.8; if (q > -1e8 && v > P.bs){ P.bs = v; P.best = [a,f.won ? 1e9 : a+e+30] } break }
            const g = copy(f); let hooked = -1; for (let i=0;i<120;i++){ step(N,g,STEP,true); if (g.rope >= 0 && hooked < 0) hooked = i; if (g.dead || g.won || g.ground >= 0) break } if (g.dead) continue; const fwd = g.rope > P.base.last && g.rope > (P.run.rope); if (!g.won && !fwd && g.ground < 0) continue;
            const v = g.won ? 4000-a : this.M.A[Math.max(0,g.rope)].x*(g.rope >= 0 ? 1 : 0)+(g.rope < 0 ? g.x : 0)-a*1.5-Math.max(0,hooked)*.5+h.rnd()*20; if (v > P.bs){ P.bs = v; P.best = [a,a+w] } }
          P.i++; if (P.i > 34) P.done = true;
        },

        /* ---------- Dibujo ---------- */
        draw(c){
          const W = this.W, H = this.H, s = this.S, t = this.t, S = theme(this.level), id = (this.level-1)%4, oy = this.oy-this.camy, X = this.camx; fx.cam.x = X; fx.cam.y = -oy;
          c.fillStyle = vgrad(c,0,H*.9,...S.sky); c.fillRect(-10,-10,W+20,H+20);
          if (S.stars) for (let i=0;i<80;i++){ const x = (i*.61803%1)*W, y = (i*.75488%1)*H*.7; c.globalAlpha = .3+.6*Math.abs(Math.sin(t*1.2+i*2)); dot(c,x,y,i%9===0?2:1.1,'#fff6d8') } c.globalAlpha = 1;
          const sy = this.oy; if (S.sun){ const [fx0,y,r,a,g] = S.sun; halo(c,W*fx0,y+sy,r*4.4,g,.85); dot(c,W*fx0,y+sy,r,g); dot(c,W*fx0-r*.08,y+sy-r*.08,r*.88,a) } else { const [fx0,y,r] = S.moon; halo(c,W*fx0,y+sy*.6,r*3.8,'#d8ecff',.6); dot(c,W*fx0,y+sy*.6,r,'#f8efcf'); dot(c,W*fx0-9,y+sy*.6-7,6,'#e2d3a4'); dot(c,W*fx0+10,y+sy*.6+8,8,'#e2d3a4') }
          const n = Math.ceil(W/150)+2+(H > 700 ? 3 : 0); for (let i=0;i<n;i++){ const z = .7+(i%3)*.28, x = ((i*197-X*(.05+i%3*.03)+t*(3+i%3*2))%(W+200)+W+200)%(W+200)-170, y = 24+(i*83)%(150+sy*1.1); c.save(); c.translate(x,y); c.scale(z,z); c.globalAlpha = .85; sprite(c,`gan-cl-${id}-${i%2}`,140,48,q => cloud(q,S.cloud,i%2),0,0); c.restore() } c.globalAlpha = 1;
          const tile = (key,w,hh,y,par,f) => { const o = ((X*par)%w+w)%w; for (let x=-o;x<W;x+=w-.5) sprite(c,`gan-${key}-${id}`,w,hh,f,x,y) };
          tile('far',720,300,sy+196-this.camy*.1,.08,q => peaks(q,720,300,S.far[0],S.far[1],5,120,70)); c.fillStyle = S.far[0]; 
          const gx = ((W*.8-X*.12+t*14)%(W+500)+W+500)%(W+500)-80; line(c,1.8,alpha('#3a3448',.5),-10,sy+212,W+10,sy+250); c.save(); c.translate(gx,sy+212+38*gx/W); c.scale(.72,.72); sprite(c,'gan-go',60,52,gondola,-30,0); c.restore();
          tile('mid',840,330,sy+258-this.camy*.2,.17,q => peaks(q,840,330,S.mid[0],S.mid[1],12,168,84)); tile('fo1',620,240,sy+380-this.camy*.35,.3,q => forest(q,{hill:mix(S.hill,S.mid[0],.5),pine:S.pine.map(k => mix(k,S.mid[0],.45))},620,240,3,.95,26)); tile('fo2',760,300,sy+432-this.camy*.5,.5,q => forest(q,S,760,300,8,1.5,22));
          const fy = 500+oy; c.fillStyle = vgrad(c,fy-90,fy+110,alpha(S.fog,0),alpha(S.fog,.9)); c.fillRect(-10,fy-90,W+20,201); c.fillStyle = alpha(S.fog,.9); if (H > fy+110) c.fillRect(-10,fy+110,W+20,H-fy);
          c.save(); c.translate(-X,oy); this.world(c,S,X,W,t,s); if (s.dead!==2 || this.dieT < .25) this.hero(c,s,t); else if (s.y < 760) this.hero(c,s,t);
          c.restore(); // mar de niebla por delante
          for (let j=0;j<3;j++){ const y = 556+oy+j*34, w = 120+j*26, o = ((X*(1.05+j*.12)+t*(10+j*7))%w+w)%w; c.fillStyle = alpha(j===2 ? mix(S.fog,'#31506a',.35) : lighten(S.fog,.12-j*.06),.72); c.beginPath(); c.moveTo(-10,H+10); for (let x=-o-w;x<W+w;x+=w){ c.lineTo(x,y+16); c.arc(x+w*.3,y+10,w*.3,Math.PI,0); c.arc(x+w*.8,y+14,w*.2,Math.PI,0) } c.lineTo(W+10,H+10); c.fill() } if (H-600-oy > 60){ c.fillStyle = vgrad(c,H-120,H,alpha('#31506a',0),'#31506a'); c.fillRect(-10,H-120,W+20,130) }
        },
        world(c,S,X,W,t,s){
          const M = this.M, on = (x,m) => x > X-m && x < X+W+m, wd = S.night ? '#4a4a5c' : '#7a5440', wl = lighten(wd,.22);
          // postes y cable
          for (let i=Math.floor(X/480);i<=(X+W)/480+1;i++){ const x = i*480+20; if (!on(x,60) || x > M.goal+60) continue; box(c,x-7,CABLE-12,14,620,2,darken(wd,.25)); box(c,x-7,CABLE-12,8,620,2,wd); box(c,x-34,CABLE-9,68,11,4,darken(wd,.25)); box(c,x-34,CABLE-10,68,8,4,wl); line(c,5,wd,x-24,CABLE,x,CABLE+32,x+24,CABLE); for (const q of [-28,28]){ dot(c,x+q,CABLE,5,'#37303e'); dot(c,x+q,CABLE,2.2,'#c9c2cf') } }
          const Y = x => { const u = (((x-20)%480)+480)%480/480; return CABLE+Math.sin(u*Math.PI)*13 }; const cb = []; for (let x=X-20;x<=X+W+30;x+=20) cb.push(x,Y(x)); line(c,5,'#37303e',...cb); line(c,1.8,'#9a93a4',...cb.map((v,i) => i%2 ? v-1.2 : v));
          for (const l of M.L) if (l.x1 > X-20 && l.x0 < X+W+20){ const w = Math.round(l.x1-l.x0); sprite(c,`gan-le-${w}-${TH.indexOf(S)}`,w,264,q => rock(q,w,l.end,S),l.x0,l.y-14); if (l.end) this.hut(c,l,S,t); else if (l.x0 > 0) this.flag(c,l.x1-22,l.y,M.L.indexOf(l) <= this.cp,t); else { this.sign(c,24,l.y) } }
          for (const b of M.B) if (on(b.x,90)) this.bed(c,b,wd);
          for (const f of M.F) if (!f.got && on(f.x,20)){ c.save(); c.translate(f.x,f.y+Math.sin(t*3+f.x)*3); c.rotate(Math.sin(t*1.6+f.x)*.25); sprite(c,'gan-ed',28,28,edel,-14,-14); c.restore() }
          for (const o of M.O) if (on(o.x,50)){ const y = OY(o,s.t); if (o.y < 200) line(c,3,'#37303e',o.x,Y(o.x),o.x,y); else { line(c,3,'#37303e',o.x,y,o.x,590) } halo(c,o.x,y,52,'#ff6a9a',.35); c.save(); c.translate(o.x,y); c.rotate(Math.sin(t*2+o.ph)*.2); const z = o.r/21; c.scale(z,z); sprite(c,'gan-sp',72,72,spiky,-36,-36); c.restore() }
          for (const a of M.A){ const x = AX(a,s.t); if (!on(x,40)) continue; const hot = this.tgt===a && !this.end, used = s.rope===a.i, y = a.y+(used ? 2 : 0), top = Y(x); if (a.amp){ box(c,a.x-a.amp-12,top-3,a.amp*2+24,6,3,'#37303e'); box(c,x-11,top-7,22,14,5,'#b86a0c'); box(c,x-11,top-8,22,11,5,'#ffb21f') } line(c,3.4,'#37303e',x,top,x,y-14); if (S.night) halo(c,x,y,46,'#ffe08a',.5);
            if (hot){ const p = .5+.5*Math.sin(t*8); halo(c,x,y,44+p*8,'#fff2a8',.9); c.strokeStyle = '#ffffff'; c.lineWidth = 3.4; c.lineCap = 'round'; for (let i=0;i<4;i++){ const q = t*1.8+i*TAU/4; c.beginPath(); c.arc(x,y,24+p*3,q,q+.85); c.stroke() } }
            const k = used ? '#ffe08a' : hot ? '#ffd23c' : a.i < s.rope || this.hooked.has(a.i) ? '#9fb6c4' : '#ff7a4a'; box(c,x-6,y-17,12,9,3,'#37303e'); c.lineWidth = 9; c.strokeStyle = '#37303e'; c.beginPath(); c.arc(x,y,11,0,TAU); c.stroke(); c.lineWidth = 5.4; c.strokeStyle = k; c.stroke(); c.lineWidth = 2; c.strokeStyle = lighten(k,.55); c.beginPath(); c.arc(x-.6,y-.8,11.4,Math.PI*1.05,Math.PI*1.6); c.stroke() }
          if (this.tgt && !this.end && !s.dead){ const a = this.tgt, x = AX(a,s.t); c.save(); c.globalAlpha = .5; c.setLineDash([3,10]); line(c,3,'#ffffff',s.x,s.y-10,x,a.y+16); c.restore() }
          if (this.tip && s.ground===0){ const p = Math.sin(t*4)*3; box(c,14,264+p,212,34,12,'#28415a'); box(c,14,262+p,212,33,12,'#fff6e4'); text(c,'Mantén y suelta',120,279+p,{size:14,color:'#28415a'}); poly(c,[[88,294+p],[104,294+p],[93,308+p]],'#fff6e4') }
        },
        sign(c,x,y){ box(c,x-3,y-44,7,46,2,'#5a3c2e'); box(c,x-3,y-44,3.4,46,2,'#8f6448'); poly(c,[[x-20,y-52],[x+20,y-52],[x+32,y-41],[x+20,y-30],[x-20,y-30]],'#5a3c2e'); poly(c,[[x-19,y-52],[x+19.4,y-52],[x+30,y-42],[x+19.4,y-33],[x-19,y-33]],'#d9a066'); line(c,3,'#5a3c2e',x-12,y-42.5,x+14,y-42.5,x+8,y-47); line(c,3,'#5a3c2e',x+14,y-42.5,x+8,y-38) },
        flag(c,x,y,on,t){ box(c,x-2.4,y-62,5,64,2,'#5a3c2e'); box(c,x-2.4,y-62,2.4,64,1,'#b98a62'); const k = on ? '#4fc07a' : '#c9ced8', f = i => Math.sin(t*6+i)*(on?2.4:1), z = on ? 0 : 1; c.beginPath(); c.moveTo(x+2,y-60); c.quadraticCurveTo(x+16,y-64+f(0),x+32-z*8,y-54+f(1)+z*16); c.lineTo(x+30-z*10,y-38+f(1)+z*16); c.quadraticCurveTo(x+14,y-44+f(0),x+2,y-38); c.closePath(); c.fillStyle = k; c.fill(); c.beginPath(); c.moveTo(x+2,y-60); c.quadraticCurveTo(x+16,y-64+f(0),x+32-z*8,y-54+f(1)+z*16); c.lineTo(x+31-z*8,y-49+f(1)+z*16); c.quadraticCurveTo(x+16,y-57+f(0),x+2,y-53); c.closePath(); c.fillStyle = lighten(k,.4); c.fill() },
        bed(c,b,wd){ // cama elástica entre dos estacas
          const k = b.hit < .5 ? Math.sin(b.hit*24)*(.5-b.hit)*44 : 0, x0 = b.x-b.w, x1 = b.x+b.w, y = b.y; for (const x of [x0,x1]){ box(c,x-5,y-10,10,140,3,darken(wd,.25)); box(c,x-5,y-10,6,140,3,wd); dot(c,x,y-9,6.5,'#b8303a'); dot(c,x-1,y-10,4.4,'#ff6a5a') } c.lineCap = 'round'; for (const [w,q,o] of [[13,'#1f4f9c',2],[9,'#4f8ff0',0],[3,'#c4dcff',-3]]){ c.strokeStyle = q; c.lineWidth = w; c.beginPath(); c.moveTo(x0+6,y+o); c.quadraticCurveTo(b.x,y+o+9+k,x1-6,y+o); c.stroke() } for (let i=0;i<3;i++){ const u = (i+1)/4, x = lerp(x0,x1,u), yy = y+(9+k)*2*u*(1-u)-1; poly(c,[[x-6,yy+4],[x,yy-3],[x+6,yy+4]],'#fff6e4') } },
        hut(c,l,S,t){ // refugio con chimenea, campana y arco de meta
          const x = l.x0+290, y = l.y; el(c,x+4,y+4,86,7,'rgba(30,30,50,.25)'); box(c,x-66,y-66,132,68,4,'#5a3426'); box(c,x-64,y-66,128,66,4,'#c07a48'); for (let i=0;i<4;i++) box(c,x-64,y-52+i*15,128,3,1,'#93562f'); box(c,x+24,y-66,40,66,3,'rgba(70,30,30,.22)'); box(c,x-14,y-46,28,48,5,'#5a3426'); box(c,x-11,y-43,22,45,4,'#e24a4a'); dot(c,x+6,y-20,2.4,'#ffe08a'); for (const q of [-44,38]){ box(c,x+q-13,y-47,28,24,4,'#5a3426'); box(c,x+q-10,y-44,22,18,2,'#ffe08a'); box(c,x+q-.4,y-44,3,18,0,'#5a3426'); box(c,x+q-14,y-24,30,6,2,'#74b84e') }
          box(c,x+30,y-126,18,40,2,'#8a7f92'); box(c,x+30,y-126,8,40,2,'#b3a9ba'); for (let i=0;i<4;i++){ const u = (t*.35+i*.25)%1; c.globalAlpha = (1-u)*.6; dot(c,x+39+Math.sin(u*5+i)*8,y-130-u*52,6+u*10,'#ffffff') } c.globalAlpha = 1; poly(c,[[x-84,y-60],[x,y-116],[x+84,y-60],[x+76,y-52],[x,y-102],[x-76,y-52]],'#5a3426'); poly(c,[[x-84,y-62],[x,y-118],[x+84,y-62],[x+60,y-62],[x,y-100],[x-60,y-62]],'#eef6fa'); poly(c,[[x,y-118],[x+84,y-62],[x+60,y-62],[x,y-100]],'#c9dbe6');
          const g = l.x0+110; for (const q of [-46,46]){ box(c,g+q-5,y-168,10,170,3,'#5a3426'); box(c,g+q-5,y-168,5,170,3,'#b98a62'); dot(c,g+q,y-170,7,'#ffb21f') } c.strokeStyle = '#5a3426'; c.lineWidth = 3; c.beginPath(); c.moveTo(g-46,y-160); c.quadraticCurveTo(g,y-132,g+46,y-160); c.stroke(); for (let i=0;i<6;i++){ const u = (i+.5)/6, a = g-46+92*u, b = y-160+56*u*(1-u); poly(c,[[a-7,b],[a+7,b],[a+Math.sin(t*4+i)*2,b+15]],['#e24a4a','#ffb21f','#4d6bff','#74b84e'][i%4]) } },
        hero(c,s,t){
          const T = this.trail, v = Math.hypot(s.vx,s.vy); if (s.rope < 0 && v > 330 && !s.dead) for (let i=0;i<T.length;i+=4){ const k = i/T.length; c.globalAlpha = k*.35; dot(c,T[i],T[i+1],3+k*8,'#ffffff') } c.globalAlpha = 1;
          let ang = null; if (s.rope >= 0){ const a = this.M.A[s.rope], ax = AX(a,s.t), ay = a.y+11, k = ease.out(this.thr); ang = Math.atan2(a.y-s.y,ax-s.x); const hx = s.x+Math.cos(ang)*25, hy = s.y+Math.sin(ang)*25, ex = lerp(hx,ax,k), ey = lerp(hy,ay,k), d = Math.hypot(ax-s.x,a.y-s.y), sl = Math.max(0,s.L-d)*.8+Math.sin(this.ringT*22)*this.ringT*9, st = clamp((d-s.L)/40,0,1), mx = (hx+ex)/2-Math.sin(ang)*sl, my = (hy+ey)/2+Math.cos(ang)*sl*.4+Math.max(0,s.L-d)*.5; c.lineCap = 'round'; for (const [w,q] of [[7-st*2.2,'#8f2f1c'],[4.2-st*1.6,mix('#ff8a4a','#ffd23c',st)]]){ c.strokeStyle = q; c.lineWidth = w; c.beginPath(); c.moveTo(hx,hy); c.quadraticCurveTo(mx,my,ex,ey); c.stroke() } dot(c,ex,ey,5,'#37303e'); dot(c,ex-1,ey-1,2.4,'#e6e0ea') }
          if (s.ground >= 0) el(c,s.x,s.y+R+2,16,4,'rgba(20,30,40,.28)'); marmot(c,{x:s.x, y:s.y-(s.ground >= 0 ? 3 : 0), rot:this.rot, face:this.face, rope:ang, sq:clamp(this.sq+(s.rope < 0 && s.ground < 0 ? Math.min(.1,v/7000) : 0),-.3,.3), mood:s.dead ? -1 : this.mood, t, vy:s.vy, stand:s.ground >= 0});
        }
      };
    }
  });
})();
