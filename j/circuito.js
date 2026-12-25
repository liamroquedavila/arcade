/* Circuito: coches de cuerda en pistas de juguete. Cada pista es una curva cerrada muestreada cada 12 px; el avance de cada coche es su muestra
   más cercana, buscada solo alrededor de la anterior, así que no se puede hacer trampa cruzando el suelo salvo por el atajo. */
(() => {
  const {clamp, lerp, ease, rng, mix, lighten, darken, alpha, text, rr, box, dot, poly, sprite, TAU} = Arcade;
  const DS = 12, HW = 50, SW = 27, LAPS = 3, TOP = 335;   // paso de muestreo, media anchura de la pista y del atajo, vueltas, velocidad punta
  const angd = (a,b) => { let d = (a-b)%TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d };

  const TRACKS = [
    {n:'La patata', p:[[2,1.4],[6,.9],[10,1.5],[12,4],[10.6,6.7],[7.6,6.1],[5.2,7.6],[2,7],[.7,4.2]]},
    {n:'La judía', p:[[2,1],[7,.8],[11,1.6],[13,4.6],[11.4,7.8],[8.4,7.4],[7,4.9],[4.9,4.6],[4.2,7.4],[1.6,8],[0,4.8]]},
    {n:'La mariposa', p:[[3,.6],[6.6,2.9],[10,.6],[13.6,1],[14.2,4.2],[12.2,6.2],[13.8,8.8],[10.6,10.4],[7.2,8.2],[4,10.4],[.8,8.8],[2,6.2],[0,4.2],[.4,1.2]]},
    {n:'La herradura', p:[[1,1],[5,.5],[9.4,.8],[13.6,1],[15.4,4.2],[14,7.8],[10.9,7.8],[9.7,5],[7.4,3.9],[5.2,5],[4.4,7.8],[1.4,8.2],[-.4,4.8]]},
    {n:'El lazo', p:[[1,1],[4.4,.8],[6,3.4],[8,5],[10,3.4],[11.6,.8],[15,1],[16.2,4.6],[14.6,8],[11,8.2],[8,9],[5,8.2],[1.4,8],[-.2,4.6]]},
    {n:'La tetera', p:[[2.4,2],[5.4,2.4],[7.4,.6],[10.4,.8],[11.4,3.2],[14.4,3.6],[16,6],[13.8,8.4],[11,7.4],[8.6,9.6],[4.6,9.8],[2.8,7.4],[.2,6],[.2,3.2]]},
    {n:'El peine', p:[[.6,.6],[3.6,.6],[4.2,4],[5.8,5.8],[7.4,4],[8,.6],[11.2,.6],[11.8,4],[13.6,5.4],[15.6,4],[17.8,5.6],[16.8,9],[12.6,9.6],[8,9],[3.8,9.8],[.4,8.4],[-.2,4.6]]},
    {n:'La estrella', p:[[6.4,.1],[8.6,.1],[9.9,2.7],[13.4,2.6],[15,5.2],[12,7],[13,10.6],[10,12],[7.5,9.6],[5,12],[2,10.6],[3,7],[0,5.2],[1.6,2.6],[5.1,2.7]]}
  ];
  const PLACES = [
    {id:'puzle', n:'Suelo de espuma', base:'#f3b562', road:'#4a4668', road2:'#5a5680', curb:['#fff4dc','#8a5cf0'], dirt:'#e07f4f', dirt2:'#c9673c', line:'#fff4dc', toys:['cubo','cera','canica','pato','cubo','peonza']},
    {id:'papel', n:'Mesa de dibujo', base:'#f2ecdc', road:'#3f5a73', road2:'#4d6b86', curb:['#ffffff','#f0592f'], dirt:'#d9c9a0', dirt2:'#c4b184', line:'#ffd64a', toys:['lapiz','goma','cera','clip','lapiz','taza']},
    {id:'arena', n:'El arenero', base:'#ecd08d', road:'#7b5b4b', road2:'#8d6a58', curb:['#fff3d2','#1fa39a'], dirt:'#d3a95e', dirt2:'#bb8f47', line:'#fff3d2', toys:['concha','cubito','estrella','canica','concha','castillo']},
    {id:'mantel', n:'El mantel', base:'#f7efe2', road:'#41506b', road2:'#506180', curb:['#fff8ea','#f2a71b'], dirt:'#c98d5b', dirt2:'#b07444', line:'#fff8ea', toys:['galleta','fresa','taza','galleta','queso','uva']}
  ];
  const trackOf = l => (l-1)%TRACKS.length, placeOf = l => PLACES[(l-1)%PLACES.length];
  const RIV = [{n:'Tuerca',c:'#f0592f'},{n:'Brisa',c:'#26b3d9'},{n:'Moka',c:'#a0673f'},{n:'Pincho',c:'#3fae5a'},{n:'Limón',c:'#f5c81f'}], ME = '#8a5cf0';

  /* ================= PISTAS ================= */
  const maps = new Map();
  function build(ti, flip){
    const key = ti+(flip?'r':''); if (maps.has(key)) return maps.get(key);
    const cp = TRACKS[ti].p.map(p => [p[0]*138, p[1]*138]), n = cp.length, raw = []; if (flip) cp.reverse();
    for (let i=0;i<n;i++){ const a = cp[(i+n-1)%n], b = cp[i], d = cp[(i+1)%n], e = cp[(i+2)%n]; for (let k=0;k<40;k++){ const t = k/40, t2 = t*t, t3 = t2*t; raw.push([0,1].map(j => .5*(2*b[j]+(d[j]-a[j])*t+(2*a[j]-5*b[j]+4*d[j]-e[j])*t2+(3*b[j]-a[j]-3*d[j]+e[j])*t3))) } }
    // muestreo a distancia constante
    let len = 0; const acc = [0]; for (let i=0;i<raw.length;i++){ const a = raw[i], b = raw[(i+1)%raw.length]; len += Math.hypot(b[0]-a[0],b[1]-a[1]); acc.push(len) }
    const N = Math.round(len/DS), P = []; for (let i=0,j=0;i<N;i++){ const s = i*len/N; while (acc[j+1] < s) j++; const a = raw[j], b = raw[(j+1)%raw.length], u = (s-acc[j])/(acc[j+1]-acc[j]||1); P.push({x:lerp(a[0],b[0],u), y:lerp(a[1],b[1],u)}) }
    for (let i=0;i<N;i++){ const a = P[(i+N-1)%N], b = P[(i+1)%N]; P[i].a = Math.atan2(b.y-a.y,b.x-a.x) } for (let i=0;i<N;i++) P[i].k = angd(P[(i+3)%N].a,P[(i+N-3)%N].a)/(6*DS);
    // la salida, en el tramo más recto
    let best = 0, bv = 1e9; for (let i=0;i<N;i++){ let v = 0; for (let k=-26;k<14;k++) v += Math.abs(P[(i+k+N)%N].k); if (v < bv){ bv = v; best = i } } const Q = P.slice(best).concat(P.slice(0,best));
    const T = {N, P:Q, len, ti}; T.sc = shortcut(T,98) || shortcut(T,82) || shortcut(T,68); extras(T); maps.set(key,T); return T;
  }
  // Busca el mejor atajo: una curva que une dos puntos de la pista sin tocarla por el medio
  function shortcut(T, rad){
    const {P,N} = T; let best = null, bs = 0;
    for (let a=14;a<N-50;a+=3) for (let d=30;d<120;d+=3){
      const b = a+d; if (b > N-16) break; const A = P[a], B = P[b], dist = Math.hypot(B.x-A.x,B.y-A.y); if (dist < 190 || dist > d*DS*.72) continue;
      const m = dist*.75, pts = [], M = Math.ceil(dist/9); for (let i=0;i<=M;i++){ const t = i/M, t2 = t*t, t3 = t2*t, h0 = 2*t3-3*t2+1, h1 = t3-2*t2+t, h2 = 3*t2-2*t3, h3 = t3-t2; pts.push({x:h0*A.x+h1*Math.cos(A.a)*m+h2*B.x+h3*Math.cos(B.a)*m, y:h0*A.y+h1*Math.sin(A.a)*m+h2*B.y+h3*Math.sin(B.a)*m}) }
      let L = 0; for (let i=1;i<=M;i++) L += Math.hypot(pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y); const save = d*DS-L*1.2; if (save < 90 || save > 330 || save < bs) continue;
      let out = 0, ok = true; for (let i=2;i<=M && ok;i++){ const p = pts[i-2], q = pts[i-1], w = pts[i]; if (Math.abs(angd(Math.atan2(w.y-q.y,w.x-q.x),Math.atan2(q.y-p.y,q.x-p.x))) > Math.hypot(w.x-q.x,w.y-q.y)/rad) ok = false }
      for (let i=1;i<M && ok;i++){ let q = 1e9; for (let j=0;j<N;j++) q = Math.min(q,Math.hypot(P[j].x-pts[i].x,P[j].y-pts[i].y)); if (q > HW+SW+4) out++; let far = 1e9; for (let j=0;j<N;j++) if (j < a-3 || j > b+3) far = Math.min(far,Math.hypot(P[j].x-pts[i].x,P[j].y-pts[i].y)); if (i > M*.2 && i < M*.8 && far < HW+SW+8) ok = false }
      if (ok && out > M*.28){ bs = save; best = {a,b,pts,L} }
    }
    return best;
  }
  function extras(T){
    const R = rng(T.ti*811+5), {P,N} = T; T.pads = []; T.bats = [];
    let last = -99; for (let i=30;i<N-20;i++){ if (i-last < 90) continue; let v = 0; for (let k=-3;k<16;k++) v += Math.abs(P[(i+k)%N].k); if (v < .02){ T.pads.push({i, o:R()<.5?-20:20}); last = i } }
    for (let k=0;k<5;k++){ const i = Math.round(N*(k+.55)/5.2); T.bats.push({i, o:(R()*2-1)*30}) }
    const xs = P.map(p => p.x), ys = P.map(p => p.y); T.x0 = Math.min(...xs)-330; T.x1 = Math.max(...xs)+330; T.y0 = Math.min(...ys)-330; T.y1 = Math.max(...ys)+330; T.toys = [];
    for (let t=0;t<900 && T.toys.length<64;t++){ const r = 24+R()*26, x = lerp(T.x0,T.x1,R()), y = lerp(T.y0,T.y1,R()); let ok = true; for (let i=0;i<N && ok;i+=2) if (Math.hypot(P[i].x-x,P[i].y-y) < HW+r+16) ok = false; if (ok && T.sc) for (const p of T.sc.pts) if (Math.hypot(p.x-x,p.y-y) < SW+r+8) ok = false; if (ok) for (const o of T.toys) if (Math.hypot(o.x-x,o.y-y) < o.r+r+14) ok = false; if (ok) T.toys.push({x,y,r,a:R()*TAU,k:Math.floor(R()*6),c:Math.floor(R()*5)}) }
  }

  /* ---------- Juguetes del suelo, dibujados en un cuadro de 100x100 ---------- */
  const PAL = ['#ef5f4c','#3fa7d6','#59b36a','#f3c02f','#a77be0'];
  const TOY = {
    cubo(q,k){ box(q,14,14,72,72,10,darken(k,.25)); box(q,14,10,72,70,10,k); box(q,22,18,56,54,7,lighten(k,.25)); text(q,'ABCDE'[PAL.indexOf(k)]||'A',50,47,{size:38,color:darken(k,.12)}) },
    cera(q,k){ box(q,4,38,74,26,5,darken(k,.22)); box(q,4,36,74,22,5,k); box(q,18,36,40,22,0,lighten(k,.35)); poly(q,[[78,38],[96,46],[96,50],[78,58]],darken(k,.1)); box(q,6,39,66,4,2,lighten(k,.45)) },
    canica(q,k){ dot(q,50,50,34,darken(k,.25)); dot(q,48,47,32,lighten(k,.2)); q.save(); q.beginPath(); q.arc(48,47,32,0,TAU); q.clip(); q.lineWidth = 11; q.strokeStyle = k; q.beginPath(); q.arc(20,50,36,-1,1); q.stroke(); q.strokeStyle = '#fff8e6'; q.lineWidth = 6; q.beginPath(); q.arc(34,50,36,-1,1); q.stroke(); q.restore(); dot(q,36,33,7,'rgba(255,255,255,.85)') },
    pato(q){ q.fillStyle = '#d9981c'; q.beginPath(); q.ellipse(46,56,36,28,0,0,TAU); q.fill(); q.fillStyle = '#ffd23f'; q.beginPath(); q.ellipse(45,52,35,27,0,0,TAU); q.fill(); q.fillStyle = '#f0b42a'; q.beginPath(); q.ellipse(36,52,18,13,-.2,0,TAU); q.fill(); dot(q,68,42,20,'#ffdd63'); poly(q,[[84,36],[99,42],[84,50]],'#f0692f'); dot(q,73,36,3.6,'#2b2540') },
    peonza(q,k){ dot(q,50,52,38,darken(k,.3)); dot(q,50,49,37,k); dot(q,50,49,27,'#fff4dc'); dot(q,50,49,18,k); dot(q,50,49,8,'#7a4a2f'); dot(q,48,46,4,'#c98d5b') },
    lapiz(q,k){ box(q,14,42,64,18,1,darken(k,.25)); box(q,14,40,64,17,1,k); box(q,14,45,64,6,0,lighten(k,.3)); poly(q,[[78,40],[96,48.5],[78,57]],'#f1d3a2'); poly(q,[[90,45.6],[97,48.5],[90,51.4]],'#3a3346'); box(q,3,40,10,17,4,'#f08fa0'); box(q,11,40,5,17,0,'#b9b4c4') },
    goma(q){ box(q,16,30,68,46,9,'#c9566a'); box(q,16,26,68,45,9,'#f58a98'); box(q,42,26,42,45,9,'#3f7fc4'); box(q,40,26,20,45,0,'#3f7fc4'); box(q,22,31,16,6,3,'#ffc0c8') },
    clip(q,k){ q.strokeStyle = darken(k,.1); q.lineWidth = 7; q.lineCap = 'round'; q.lineJoin = 'round'; q.beginPath(); q.moveTo(30,66); q.lineTo(74,66); q.arc(74,52,14,Math.PI/2,-Math.PI/2,true); q.lineTo(24,38); q.arc(24,50,12,-Math.PI/2,Math.PI/2,true); q.lineTo(68,54); q.stroke() },
    taza(q,k){ q.strokeStyle = darken(k,.15); q.lineWidth = 9; q.beginPath(); q.arc(84,50,12,-1.5,1.5); q.stroke(); dot(q,48,52,38,darken(k,.28)); dot(q,48,49,37,lighten(k,.1)); dot(q,48,49,29,'#6b4030'); dot(q,48,47,26,'#8a573f'); q.strokeStyle = 'rgba(255,240,215,.55)'; q.lineWidth = 4; q.beginPath(); q.arc(46,46,15,3.4,5.4); q.stroke() },
    concha(q,k){ for (const [o,a,b] of [[4,darken(k,.22),0],[0,lighten(k,.35),0]]){ q.fillStyle = a; q.beginPath(); q.moveTo(42,84+o); q.lineTo(12,46+o); q.lineTo(88,46+o); q.lineTo(58,84+o); q.fill(); box(q,34,76+o,32,12,5,a); for (let i=0;i<5;i++){ const t = Math.PI*(1.04+i*.23); dot(q,50+Math.cos(t)*29,46+o+Math.sin(t)*21,13.5,a) } q.fillRect(26,30+o,48,24) } q.strokeStyle = alpha(k,.85); q.lineWidth = 4; q.lineCap = 'round'; for (let i=-2;i<3;i++){ q.beginPath(); q.moveTo(50+i*4,76); q.lineTo(50+i*13,24+Math.abs(i)*6); q.stroke() } },
    cubito(q,k){ dot(q,50,53,40,darken(k,.3)); dot(q,50,49,39,k); dot(q,50,49,31,darken(k,.4)); dot(q,50,52,28,'#f3dca0'); q.strokeStyle = '#fff4dc'; q.lineWidth = 6; q.beginPath(); q.arc(50,49,40,3.5,5.9); q.stroke() },
    estrella(q){ for (const [o,k] of [[4,'#c4532f'],[0,'#f2794a']]){ q.fillStyle = q.strokeStyle = k; q.lineWidth = 14; q.lineJoin = 'round'; q.beginPath(); for (let i=0;i<10;i++){ const r = i%2?16:35, a = i*Math.PI/5-Math.PI/2; q.lineTo(50+Math.cos(a)*r,50+o+Math.sin(a)*r) } q.closePath(); q.stroke(); q.fill() } for (let i=0;i<5;i++){ const a = i*TAU/5-Math.PI/2; dot(q,50+Math.cos(a)*22,50+Math.sin(a)*22,3.4,'#ffc09a') } dot(q,50,50,4,'#ffc09a') },
    castillo(q){ box(q,12,16,76,76,8,'#c79a50'); box(q,12,12,76,74,8,'#e2b768'); for (const x of [22,78]) for (const y of [24,76]){ dot(q,x,y+3,17,'#c79a50'); dot(q,x,y,16,'#f3d08a'); dot(q,x,y,7,'#d9ab5c') } box(q,34,34,32,30,4,'#d0a254'); poly(q,[[50,50],[72,40],[50,34]],'#ef5f4c') },
    galleta(q){ dot(q,50,53,38,'#9c6233'); dot(q,50,49,37,'#d99a56'); dot(q,46,45,28,'#e7b06d'); for (const [x,y,r] of [[36,36,5],[60,34,6],[48,54,6],[68,56,5],[34,62,5],[56,72,5]]) dot(q,x,y,r,'#5c3524') },
    fresa(q){ q.fillStyle = '#b52a34'; q.beginPath(); q.moveTo(50,96); q.quadraticCurveTo(2,52,28,28); q.quadraticCurveTo(50,18,72,28); q.quadraticCurveTo(98,52,50,96); q.fill(); q.fillStyle = '#ef4a4f'; q.beginPath(); q.moveTo(48,90); q.quadraticCurveTo(6,50,28,28); q.quadraticCurveTo(50,18,70,28); q.quadraticCurveTo(88,52,48,90); q.fill(); for (const [x,y] of [[34,42],[52,40],[66,46],[42,56],[58,60],[48,74]]) dot(q,x,y,2.6,'#ffd98a'); for (let i=0;i<5;i++){ const a = Math.PI+i*Math.PI/4; poly(q,[[42,26],[50+Math.cos(a)*30,24+Math.sin(a)*16],[58,26]],'#4c9a4a') } },
    queso(q){ poly(q,[[8,72],[80,24],[94,72],[94,84],[8,84]],'#d99a1f'); poly(q,[[8,70],[80,22],[94,70]],'#ffd04d'); box(q,8,70,86,9,0,'#f3b52e'); dot(q,62,54,8,'#e0a126'); dot(q,78,42,5,'#e0a126'); dot(q,42,62,5,'#e0a126') },
    uva(q){ for (const [x,y] of [[34,30],[54,28],[72,36],[26,48],[46,48],[66,54],[38,66],[58,70],[48,84]]){ dot(q,x,y+2,12.5,'#5b3a8a'); dot(q,x,y,12,'#8a5fbd'); dot(q,x-4,y-4,3.4,'#c3a5e6') } box(q,50,8,6,16,3,'#7a5a34') }
  };
  function tile(q,id){ // baldosa de 240x240 que se repite
    if (id==='puzle'){ const K = [['#f5bb6b','#7cc4b4'],['#7cc4b4','#f5bb6b']]; for (let i=0;i<2;i++) for (let j=0;j<2;j++) box(q,i*120,j*120,120,120,0,K[i][j]);
      for (let i=0;i<2;i++) for (let j=0;j<2;j++){ const k = K[i][j]; box(q,i*120+38,j*120+38,44,44,12,alpha(darken(k,.12),.45)) } const nub = (x,y,k) => { dot(q,x,y,15,k) }; for (let i=0;i<2;i++) for (let j=0;j<2;j++){ nub(i*120+111,j*120+60,K[i][j]); nub(i*120+60,j*120+111,K[i][j]) } nub(-9,60,K[1][0]); nub(-9,180,K[1][1]) }
    if (id==='papel'){ box(q,0,0,240,240,0,'#f2ecdc'); q.strokeStyle = 'rgba(80,140,190,.24)'; q.lineWidth = 1.6; for (let i=0;i<=240;i+=24){ q.beginPath(); q.moveTo(i,0); q.lineTo(i,240); q.moveTo(0,i); q.lineTo(240,i); q.stroke() } q.strokeStyle = 'rgba(240,89,47,.28)'; q.lineWidth = 4; q.lineCap = 'round'; q.beginPath(); q.arc(60,70,16,0,5.6); q.stroke(); q.strokeStyle = 'rgba(63,167,214,.35)'; q.beginPath(); for (let i=0;i<8;i++) q.lineTo(140+i*9,170+(i%2)*12); q.stroke() }
    if (id==='arena'){ box(q,0,0,240,240,0,'#ecd08d'); const R = rng(4); q.lineCap = 'round'; q.lineWidth = 5; q.strokeStyle = 'rgba(205,165,90,.4)'; for (let i=0;i<6;i++){ q.beginPath(); for (let x=0;x<=240;x+=12) q.lineTo(x,i*40+20+Math.sin(x/240*TAU*2+i*2)*6); q.stroke() } for (let i=0;i<70;i++) dot(q,R()*240,R()*240,1+R()*1.6,R()<.5?'#c99f55':'#fbe8b6') }
    if (id==='mantel'){ box(q,0,0,240,240,0,'#f9f1e4'); q.fillStyle = 'rgba(217,72,72,.42)'; for (let i=0;i<3;i++){ q.fillRect(i*80,0,40,240); q.fillRect(0,i*80,240,40) } q.strokeStyle = 'rgba(255,255,255,.4)'; q.lineWidth = 1.4; for (let i=0;i<6;i++){ q.beginPath(); q.moveTo(i*40+20,0); q.lineTo(i*40+20,240); q.stroke() } }
  }

  const E = s => s.replace(/\|/g,' ').trim().split(/\s+/).map(n => n+' .').join(' ');
  const CH = {F:'A3+C4+F4',Bb:'Bb3+D4+F4',C:'G3+C4+E4',Dm:'A3+D4+F4',Gm:'G3+Bb3+D4'}, BS = {F:['F2','C3'],Bb:['Bb2','F2'],C:['C3','G2'],Dm:['D3','A2'],Gm:['G2','D3']}, PR = 'F F Bb C Dm Bb Gm C F Dm Gm C Bb C F F'.split(' ');
  const song = {bpm:156, tracks:[ // marcha de juguete con silbido
    {w:'triangle', v:.15, len:.75, seq:E(`F5 . C5 F5 A5 - G5 F5 | C6 - A5 . F5 . . . | Bb5 . A5 G5 F5 - D5 F5 | G5 - E5 . C5 . . . | D5 F5 A5 . D6 - C6 A5 | Bb5 . F5 . D5 . F5 . | G5 Bb5 A5 G5 F5 . D5 . | E5 - G5 - C5 . . . |
      A5 . A5 G5 F5 . C5 . | D5 . D5 E5 F5 - A5 . | Bb5 . Bb5 A5 G5 . D5 . | C5 E5 G5 Bb5 A5 - G5 . | F5 D5 Bb4 D5 F5 - Bb5 . | G5 E5 C5 E5 G5 - C6 . | A5 . F5 G5 F5 - C5 . | F5 - - . . . . .`)},
    {w:'square', v:.035, len:.3, lp:2000, seq:E(PR.map(k => `. ${CH[k]} . ${CH[k]} . ${CH[k]} . ${CH[k]}`).join(' '))},
    {w:'triangle', v:.2, len:.6, seq:E(PR.map(k => `${BS[k][0]} . ${BS[k][1]} . ${BS[k][0]} . ${BS[k][1]} .`).join(' '))}
  ], drums:{k:'x.......x.......', s:'....x.......x.x.', h:'..x...x...x...x.'}};

  Arcade.add({
    id:'circuito', name:'Circuito', w:600, h:420, color:ME, world:'#4a4668', cat:'carreras',
    tagline:'Tres vueltas, cinco rivales y un atajo que no todos ven.',
    how:[['← → o apunta con ratón o dedo','Girar; el coche acelera solo'],['Espacio, ↑ o clic','Gastar turbo'],['↓','Frenar'],['Derrapar y pilas','Cargan el turbo']],
    levels:'libre', levelNames:n => TRACKS[trackOf(n)].n+(Math.floor((n-1)/TRACKS.length)%2?' al revés':''), scoreName:'Puntos',
    trophies:[
      {id:'podio', name:'Al cajón', desc:'Termina una carrera entre los tres primeros'},
      {id:'victoria', name:'Primero de la casa', desc:'Gana una carrera'},
      {id:'derrape', name:'Goma quemada', desc:'Aguanta un derrape de un segundo'},
      {id:'atajo', name:'Me lo sé de memoria', desc:'Usa el atajo 3 veces en una carrera'},
      {id:'copa', name:'Copa del pasillo', desc:'Sube al podio en el nivel 8'}],
    song, demoLevel:1,
    pad:[{a:'left',label:'◀',area:'l',hold:true},{a:'right',label:'▶',area:'r',hold:true},{a:'down',label:'Freno',area:'m',hold:true},{a:'action',label:'Turbo',area:'m'}],
    view:a => a >= 1 ? {w:Math.round(clamp(420*a,420,920)), h:420} : {w:420, h:Math.round(clamp(420/a,420,913))},
    create(h){
      const fx = h.fx;
      return {
        W:600, H:420,
        start(level, carry){
          const T = build(trackOf(level), Math.floor((level-1)/TRACKS.length)%2===1); if (!carry) this.wins = 0;
          Object.assign(this,{T, Z:placeOf(level), t:0, wait:2.1, raceT:0, order:[], fin:[], marks:[], mi:0, ptr:null, aim:null, botS:null, camx:0, camy:0, pos:6, cuts:0, bats:T.bats.map(b => ({...b,off:0})), over:0, closing:0, drift:0, driftMax:0, combo:0, endT:0, lights:0, bump:0, posFlash:0});
          const hard = clamp((level-1)/14,0,1); this.cars = [];
          const names = RIV.slice(); for (let i=0;i<6;i++){ const me = i===3, idx = T.N-7-i*4, o = i%2?20:-20, p = this.pt(idx,o), r = me ? null : names.splice(h.ri(0,names.length-1),1)[0];
            this.cars.push({me, n:me?'Tú':r.n, col:me?ME:r.c, x:p.x, y:p.y, a:p.a, vx:0, vy:0, idx, lap:-1, o, lane:o, st:0, tb:me?.34:0, boost:0, pad:0, skill:me?1:lerp(.765,.95,hard)+(4-(i>3?i-1:i))*.021, hop:0, back:0, lift:0, on:0, fin:0, ph:h.rnd()*9, slip:0, stuck:0, dm:0, wob:0}) }
          this.me = this.cars[3]; this.camx = this.me.x; this.camy = this.me.y; this.rank();
        },
        pt(i,o=0){ const P = this.T.P, p = P[((Math.round(i)%P.length)+P.length)%P.length]; return {x:p.x-Math.sin(p.a)*o, y:p.y+Math.cos(p.a)*o, a:p.a, k:p.k} },
        prog(c){ return c.fin ? 1e6-c.fin : c.lap*this.T.N+c.idx },
        rank(){ this.order = this.cars.slice().sort((a,b) => this.prog(b)-this.prog(a)); const p = this.order.indexOf(this.me)+1; if (p!==this.pos){ if (p < this.pos && this.raceT > 2) h.tone({f:620,to:930,d:.09,w:'triangle',v:.14}); this.pos = p; this.posFlash = .5 } },

        input(a){ if (a==='action'||a==='up') this.turbo(this.me); if (a==='left'||a==='right') this.aim = null },
        turbo(c){ if (this.wait > 0 || c.fin || c.tb < .33 || c.boost > .25) return; c.tb = Math.max(0,c.tb-.34); c.boost = 1.05; if (c.me){ h.sfx('laser',{pitch:.6}); h.noise({f:500,to:2400,d:.4,v:.25}); fx.shake(3); h.buzz(20) } },
        pointer(e){ // el coche gira hacia el puntero; con ratón, el clic gasta turbo
          if (e.touch){ if (e.type==='down'){ this.ptr = e.id; this.aim = [e.x,e.y] } else if (e.type==='move' && this.ptr===e.id) this.aim = [e.x,e.y]; else if (e.type==='up' && this.ptr===e.id){ this.ptr = null; this.aim = null } }
          else { if (e.type==='move'||e.type==='down') this.aim = [e.x,e.y]; if (e.type==='down' && !e.right) this.turbo(this.me) }
        },
        steer(){
          const H = h.held, L = H.has('left'), R = H.has('right'), c = this.me; if (this.botS!==null) return this.botS; if (L!==R) return L ? -1 : 1;
          if (this.aim){ const s = this.scr(), dx = this.aim[0]-((c.x-this.camx)*s.z+s.x), dy = this.aim[1]-((c.y-this.camy)*s.z+s.y); if (Math.hypot(dx,dy) > 16) return clamp(angd(Math.atan2(dy,dx),c.a)*2.6,-1,1) } return 0;
        },
        update(dt){
          this.t += dt; this.posFlash = Math.max(0,this.posFlash-dt); this.bump -= dt;
          if (this.wait > 0){ const b = Math.ceil(this.wait/.7); this.wait -= dt; const n = Math.ceil(this.wait/.7); if (n!==b && n > 0) h.sfx('tick',{pitch:.8}); if (this.wait <= 0){ h.sfx('power'); this.lights = .8 } this.camera(dt); return }
          this.lights = Math.max(0,this.lights-dt); this.raceT += dt;
          for (const c of this.cars) this.drive(c,dt); this.collide(); for (const c of this.cars) this.track(c,dt); this.pick(dt); this.rank(); this.camera(dt);
          const m = this.me; if (!m.fin){ const out = this.fin.length; if (out >= 5) this.closing += dt; if (this.closing > 12) return this.lose('Han recogido la pista antes de que llegaras.') }
        },
        ai(c,dt,mine){ // persigue un punto de la trazada; abre o cierra según los coches de delante
          const T = this.T, v = Math.hypot(c.vx,c.vy), look = 5+v*.022, f = this.pt(c.idx+look+7), curve = clamp(f.k*5200,-1,1); let want = curve*24+Math.sin(this.t*.5+c.ph)*9;
          for (const o of this.cars){ if (o===c || o.lift > 0) continue; const dx = o.x-c.x, dy = o.y-c.y, d = dx*Math.cos(c.a)+dy*Math.sin(c.a), s = -dx*Math.sin(c.a)+dy*Math.cos(c.a); if (d > 0 && d < 95 && Math.abs(s) < 30 && Math.hypot(o.vx,o.vy) < v+30) want += (s > 0 ? -1 : 1)*(38-Math.abs(s)*.4) }
          c.lane = lerp(c.lane,clamp(want,-34,34),1-Math.exp(-3.4*dt)); let p = this.pt(c.idx+look,c.lane);
          if (mine && this.useCut && T.sc && c.lap >= 0){ const s = T.sc; if (c.lift > 0 || c.idx > s.b-4 || c.idx < s.a-look) this.cutting = 0; else if (c.idx < s.a) this.cutting = 1; if (this.cutting){ let j = 0, b = 1e9; s.pts.forEach((q,i) => { const d = Math.hypot(q.x-c.x,q.y-c.y); if (d < b){ b = d; j = i } }); if (j < s.pts.length-6) p = s.pts[j+6] } }
          return clamp(angd(Math.atan2(p.y-c.y,p.x-c.x),c.a)*3.4,-1,1);
        },
        drive(c,dt){
          if (c.lift > 0){ c.lift -= dt; const p = this.pt(c.idx); const k = 1-Math.exp(-7*dt); c.x = lerp(c.x,p.x,k); c.y = lerp(c.y,p.y,k); c.a += angd(p.a,c.a)*k; c.vx = c.vy = 0; if (c.lift <= 0 && c.me) h.sfx('drop'); return }
          const human = c.me && !c.fin && !this.over, st = human ? this.steer() : this.ai(c,dt,false); c.st = lerp(c.st,st,1-Math.exp(-(human?16:12)*dt));
          const ca = Math.cos(c.a), sa = Math.sin(c.a); let vf = c.vx*ca+c.vy*sa, vl = -c.vx*sa+c.vy*ca; const brake = human && h.held.has('down');
          c.boost = Math.max(0,c.boost-dt); let top = TOP*c.skill; const off = c.dm > HW+4 && !c.on; if (!c.me && !c.fin){ const gap = this.prog(c)-this.prog(this.me); top *= 1+clamp(-gap/900,-.05,.035) } if (c.fin) top *= .6;
          if (c.on) top *= .9; if (off) top *= .64; if (c.boost > 0) top *= off ? 1.2 : 1.36; if (brake) top = vf > 30 ? 0 : -70; top *= 1-Math.min(.16,Math.abs(c.st)*Math.abs(vl)/900);
          vf += clamp(top-vf, -(brake?620:off?520:230)*dt, (c.boost>0?620:255)*dt);
          c.a += c.st*3.5*clamp(vf/110,-.6,1)*(1-.16*clamp(vf/TOP-1,0,1))*dt;
          const slide = Math.abs(c.st) > .75 && vf > 215, grip = off ? 5 : c.on ? 4.2 : slide ? 3.3 : 7.5; vl *= Math.exp(-grip*dt); const na = Math.cos(c.a), nb = Math.sin(c.a);
          // el giro del morro deja la velocidad cruzada: eso es el derrape
          const wx = ca*vf-sa*vl, wy = sa*vf+ca*vl; c.vx = wx; c.vy = wy; c.x += c.vx*dt; c.y += c.vy*dt; const lat = -c.vx*nb+c.vy*na; c.slip = lat; c.wob = off ? Math.sin(this.t*46+c.ph)*1.3 : 0;
          if (Math.abs(lat) > 62 && vf > 120){ c.sk = (c.sk||0)-dt; if (c.sk <= 0){ c.sk = .022; this.mark(c) }
            if (c.me && human){ this.drift += dt; this.driftMax = Math.max(this.driftMax,this.drift); c.tb = Math.min(1,c.tb+dt*.3); this.score += dt*40; if (this.drift >= 1) h.trophy('derrape'); if (h.rnd() < dt*26) fx.burst(c.x-na*14,c.y-nb*14,{n:1,colors:['#fffaf0','#e9e2d6'],shape:'dot',speed:40,size:12,life:.45,gravity:-20}); if ((this.sq = (this.sq||0)-dt) <= 0){ this.sq = .09; h.noise({f:1700,d:.09,v:.05}) } } }
          else if (c.me && Math.abs(lat) < 34){ if (this.drift > .55 && human){ c.boost = Math.max(c.boost,.38); fx.text(c.x,c.y-30,'¡Derrape!',{color:'#fff4dc',size:14,stroke:'#3b3358'}); h.sfx('jump',{pitch:1.2}) } this.drift = 0 }
          if (c.boost > 0 && h.rnd() < dt*60) fx.burst(c.x-na*18,c.y-nb*18,{n:1,colors:['#ffd64a','#ff8a3a','#fff4dc'],shape:'dot',speed:60,size:9,life:.28,gravity:0,angle:c.a+Math.PI,spread:.7});
        },
        mark(c){ const ca = Math.cos(c.a), sa = Math.sin(c.a), M = this.marks; for (const s of [-1,1]){ const x = c.x-ca*10-sa*s*7, y = c.y-sa*10+ca*s*7, k = s<0?'ml':'mr', q = c[k]; if (q && Math.hypot(q[0]-x,q[1]-y) < 22 && !c.on){ M[this.mi%260] = [q[0],q[1],x,y]; this.mi++ } c[k] = [x,y] } },
        collide(){
          const C = this.cars; for (let i=0;i<6;i++) for (let j=i+1;j<6;j++){ const a = C[i], b = C[j]; if (a.lift > 0 || b.lift > 0) continue; const dx = b.x-a.x, dy = b.y-a.y, d = Math.hypot(dx,dy)||1; if (d > 27) continue; const nx = dx/d, ny = dy/d, p = (27-d)/2; a.x -= nx*p; a.y -= ny*p; b.x += nx*p; b.y += ny*p;
            const rv = (b.vx-a.vx)*nx+(b.vy-a.vy)*ny; if (rv < 0){ const q = -rv*.62; a.vx -= nx*q; a.vy -= ny*q; b.vx += nx*q; b.vy += ny*q; if ((a.me||b.me) && rv < -45 && this.bump <= 0){ this.bump = .22; h.sfx('hit',{pitch:1.5}); fx.shake(3); fx.burst((a.x+b.x)/2,(a.y+b.y)/2,{n:6,colors:['#fff4dc',a.col,b.col],speed:130,size:5,life:.35,gravity:0}) } } }
        },
        track(c,dt){
          const T = this.T, {P,N} = T; if (c.lift > 0) return; let b = 1e9, bi = c.idx; for (let k=-9;k<=9;k++){ const i = (c.idx+k+N)%N, d = (P[i].x-c.x)**2+(P[i].y-c.y)**2; if (d < b){ b = d; bi = i } } c.dm = Math.sqrt(b); const was = c.on; c.on = 0;
          const s = T.sc; if (s && c.me && c.idx > s.a-10 && c.idx < s.b+8 && c.dm > HW*.8){ let q = 1e9, u = 0; for (let i=0;i<s.pts.length;i++){ const d = Math.hypot(s.pts[i].x-c.x,s.pts[i].y-c.y); if (d < q){ q = d; u = i/(s.pts.length-1) } } if (q < SW+10){ c.on = 1; bi = Math.round(lerp(s.a,s.b,u)); c.dm = 0; if (!was) c.cutA = c.cutA===undefined ? u : c.cutA } else if (was && q < 60) bi = Math.round(lerp(s.a,s.b,u)) }
          if (c.me && c.cutA!==undefined && !c.on && c.dm < HW){ if (c.cutA < .5 && c.idx > s.b-24 && !c.fin){ this.cuts++; this.score += 60; fx.text(c.x,c.y-32,'¡Atajo!',{color:'#ffd64a',size:15,stroke:'#3b3358'}); h.sfx('coin'); if (this.cuts >= 3) h.trophy('atajo') } c.cutA = undefined }
          let d = bi-c.idx; if (d < -N/2){ c.lap++; d += N; c.idx = bi; this.crossed(c) } else { if (d > N/2){ c.lap--; d -= N } c.idx = bi }
          // perdido, atascado o en sentido contrario: una mano lo devuelve a la pista
          const p = P[c.idx], fwd = Math.cos(angd(c.a,p.a)), v = Math.hypot(c.vx,c.vy); c.back = fwd < -.35 && !c.on ? c.back+dt : 0; c.stuck = v < 22 && !(c.me && h.held.has('down')) ? c.stuck+dt : 0;
          if (c.dm > HW+150 || c.back > 1.8 || c.stuck > 1.6){ c.lift = .75; c.back = c.stuck = 0; c.on = 0; c.cutA = undefined; c.boost = 0; if (c.me){ this.drift = 0; h.sfx('flap'); fx.text(c.x,c.y-40,'¡A la pista!',{color:'#fff4dc',size:14,stroke:'#3b3358'}) } }
        },
        crossed(c){
          if (c.lap < LAPS){ if (c.me && c.lap > 0){ h.sfx(c.lap===LAPS-1?'power':'flag'); fx.text(c.x,c.y-46,c.lap===LAPS-1?'¡Última vuelta!':`Vuelta ${c.lap+1}`,{color:'#fff4dc',size:18,stroke:'#3b3358',life:1.3}); if (c.lap===LAPS-1) h.tempo(1.1) } return }
          if (c.fin) return; this.fin.push(c); c.fin = this.fin.length; if (c.me) this.finish(c.fin);
        },
        finish(p){
          this.rank(); this.over = p <= 3 ? 1 : 2; h.tempo(1); const pts = [0,1000,700,450,200,100,50][p]; this.score = Math.round(this.score)+pts; fx.burst(this.me.x,this.me.y,{n:44,colors:[ME,'#ffd64a','#26b3d9','#fff4dc','#f0592f'],shape:'confetti',speed:320,size:9,life:1.5,gravity:60});
          const st = [['Puesto',p+'.º'],['Tiempo',this.raceT.toFixed(1).replace('.',',')+' s'],['Mejor derrape',this.driftMax.toFixed(1).replace('.',',')+' s'],['Atajos',this.cuts]];
          if (p <= 3){ h.trophy('podio'); if (p===1) h.trophy('victoria'); if (this.level >= 8) h.trophy('copa'); h.win({title:p===1?'¡Primer puesto!':p===2?'¡Segundo puesto!':'¡Al podio, tercero!', text:p===1?'Nadie te ha visto la matrícula de delante.':'Pasas a la siguiente pista.', stats:st}) }
          else { h.sfx('lose'); h.over({title:`${p}.º puesto`, text:'Hace falta podio para pasar. Derrapa en las curvas para cargar turbo.', stats:st}) }
        },
        lose(t){ this.over = 2; this.score = Math.round(this.score); h.tempo(1); h.sfx('lose'); h.over({title:'Fuera de tiempo', text:t, stats:[['Vueltas',Math.max(0,this.me.lap)]]}) },
        pick(dt){
          for (const b of this.bats){ if (b.off > 0){ b.off -= dt; continue } const p = this.pt(b.i,b.o), m = this.me; if (Math.hypot(p.x-m.x,p.y-m.y) < 30 && !m.fin){ b.off = 7; m.tb = Math.min(1,m.tb+.34); this.score += 20; h.sfx('eat'); fx.burst(p.x,p.y,{n:9,colors:['#ffd64a','#fff4dc',ME],shape:'star',speed:150,size:6,life:.45,gravity:0}); fx.ring(p.x,p.y,{color:'#ffd64a',r:34}) } }
          for (const g of this.T.pads){ const p = this.pt(g.i+2,g.o); for (const c of this.cars){ c.pad = Math.max(0,c.pad-dt/3); if (c.pad <= 0 && Math.hypot(p.x-c.x,p.y-c.y) < 27){ c.pad = .6; c.boost = Math.max(c.boost,.6); if (c.me){ h.sfx('jump',{pitch:.8}); h.noise({f:600,to:2200,d:.25,v:.18}) } } } }
        },
        scr(){ const P = this.H > this.W; return {x:this.W/2, y:this.H*(P?.52:.53), z:P?.94:.92} },
        camera(dt){ const m = this.me, k = 1-Math.exp(-6*dt), s = this.scr(), lx = this.W > this.H ? .34 : .16, ly = this.W > this.H ? .16 : .34; this.camx = lerp(this.camx,m.x+m.vx*lx,k); this.camy = lerp(this.camy,m.y+m.vy*ly,k) },
        after(dt){ this.t += dt; this.raceT += dt; this.endT += dt; this.botS = null; for (const c of this.cars) this.drive(c,dt); this.collide(); for (const c of this.cars) this.track(c,dt); this.camera(dt) },
        hud(){ return [{k:'Puesto',v:this.pos+'.º'},{k:'Vuelta',v:clamp(this.me.lap+1,1,LAPS)+'/'+LAPS}] },
        bot(dt){
          const c = this.me; if (this.wait > 0){ this.botS = 0; this.useCut = true; this.botN = 0; return }
          if ((this.botN -= dt) <= 0){ this.botN = .03; this.botS = this.ai(c,.03,true) }
          let bend = 0; for (let i=2;i<20;i++) bend = Math.max(bend,Math.abs(this.pt(c.idx+i).k)); if (c.tb >= .34 && bend < .0042 && c.boost <= 0 && !c.on && !this.cutting && h.rnd() < dt*5) h.press('action');
        },

        /* ================= DIBUJO ================= */
        // La pista se rellena como un anillo entre sus dos bordes: sin grietas en los cambios de curva
        edge(w){ const E = this.T.E || (this.T.E = {}); if (E[w]) return E[w]; const e = [[],[],[],[]]; for (const p of this.T.P){ const x = -Math.sin(p.a)*w, y = Math.cos(p.a)*w; e[0].push(p.x+x); e[1].push(p.y+y); e[2].push(p.x-x); e[3].push(p.y-y) } return E[w] = e },
        ring(c,w,k){ const e = this.edge(w), n = e[0].length; c.beginPath(); c.moveTo(e[0][0],e[1][0]); for (let i=1;i<n;i++) c.lineTo(e[0][i],e[1][i]); c.closePath(); c.moveTo(e[2][0],e[3][0]); for (let i=1;i<n;i++) c.lineTo(e[2][i],e[3][i]); c.closePath(); c.fillStyle = k; c.fill('evenodd') },
        path(c,pts,close){ c.beginPath(); for (const p of pts) c.lineTo(p.x,p.y); if (close) for (let i=0;i<3;i++) c.lineTo(pts[i].x,pts[i].y) },
        draw(c){
          const s = this.scr(), W = this.W, H = this.H, Z = this.Z, T = this.T, x0 = this.camx-s.x/s.z, y0 = this.camy-s.y/s.z, x1 = x0+W/s.z, y1 = y0+H/s.z; c.fillStyle = Z.base; c.fillRect(0,0,W,H);
          c.save(); c.translate(s.x,s.y); c.scale(s.z,s.z); c.translate(-this.camx,-this.camy);
          for (let i=Math.floor(x0/240);i<=x1/240;i++) for (let j=Math.floor(y0/240);j<=y1/240;j++) sprite(c,'ci-suelo-'+Z.id,240,240,q => tile(q,Z.id),i*240,j*240);
          c.lineJoin = 'miter'; c.lineCap = 'butt'; const S = T.sc, st = (w,k) => { c.lineWidth = w; c.strokeStyle = k; c.stroke() };
          c.save(); c.translate(7,10); this.ring(c,HW+9,'rgba(40,24,50,.2)'); c.restore();
          if (S){ c.lineCap = 'round'; this.path(c,S.pts); st(SW*2+8,Z.dirt2); st(SW*2,Z.dirt); c.setLineDash([3,17]); st(SW*1.1,alpha(Z.dirt2,.55)); c.setLineDash([]); c.lineCap = 'butt' }
          this.ring(c,HW+8,Z.curb[0]); c.beginPath(); for (let i=0;i<T.N-3;i+=4){ const a = this.edge(HW+8), b = i+1, d = i+2; c.moveTo(a[0][i],a[1][i]); c.lineTo(a[0][b],a[1][b]); c.lineTo(a[0][d],a[1][d]); c.lineTo(a[2][d],a[3][d]); c.lineTo(a[2][b],a[3][b]); c.lineTo(a[2][i],a[3][i]); c.closePath() } c.fillStyle = Z.curb[1]; c.fill();
          this.ring(c,HW,Z.road); this.ring(c,HW-11,Z.road2); this.ring(c,HW-14,Z.road);
          if (S){ c.lineCap = 'round'; this.arrow(c,S) }
          this.path(c,T.P,1); c.lineCap = 'round'; c.setLineDash([16,26]); st(4,alpha(Z.line,.75)); c.setLineDash([]);
          this.startLine(c); const see = (p,r) => p.x > x0-r && p.x < x1+r && p.y > y0-r && p.y < y1+r;
          for (const g of T.pads){ const p = this.pt(g.i+2,g.o); if (!see(p,40)) continue; c.save(); c.translate(p.x,p.y); c.rotate(p.a); box(c,-27,-17,54,34,7,darken('#ffb52e',.25)); box(c,-27,-19,54,34,7,'#ffb52e'); const u = (this.t*2.2)%1; for (let i=0;i<3;i++){ const X = -20+((i+u)%3)*15; c.globalAlpha = 1-Math.abs((i+u)%3-1.5)/1.9; poly(c,[[X-5,-12],[X+3,-12],[X+12,-2],[X+3,8],[X-5,8],[X+4,-2]],'#fff4dc') } c.globalAlpha = 1; c.restore() }
          c.lineWidth = 5; c.lineCap = 'round'; c.strokeStyle = 'rgba(24,18,40,.28)'; c.beginPath(); for (const m of this.marks) if (m && m[0] > x0-20 && m[0] < x1+20 && m[1] > y0-20 && m[1] < y1+20){ c.moveTo(m[0],m[1]); c.lineTo(m[2],m[3]) } c.stroke();
          for (const o of T.toys) if (see(o,o.r*1.7)){ const k = Z.toys[o.k], col = PAL[o.c], z = o.r/40, ang = k==='cubo'||k==='castillo' ? (o.a-Math.PI)*.14 : k==='pato'||k==='fresa'||k==='queso' ? (o.a-Math.PI)*.2 : o.a; c.save(); c.translate(o.x+8*z,o.y+11*z); c.rotate(ang); c.scale(z,z); c.fillStyle = 'rgba(40,24,50,.2)'; if (/lapiz|cera/.test(k)) box(c,-46,-9,88,22,8,'rgba(40,24,50,.2)'); else if (k!=='clip'){ if (k==='goma') box(c,-34,-22,68,44,9,'rgba(40,24,50,.2)'); else { c.beginPath(); c.arc(0,0,k==='cubito'?40:35,0,TAU); c.fill() } } c.restore(); c.save(); c.translate(o.x,o.y); c.rotate(ang); c.scale(z,z); sprite(c,`ci-${k}-${o.c}`,100,100,q => TOY[k](q,col),-50,-50); c.restore() }
          for (const b of this.bats){ const p = this.pt(b.i,b.o), k = b.off > 0 ? clamp(1-b.off/.4,0,1) : 1; if (!see(p,30) || k <= 0) continue; const y = Math.sin(this.t*4+b.i)*2.5; c.fillStyle = 'rgba(24,18,40,.3)'; c.beginPath(); c.ellipse(p.x+4,p.y+12,12*k,5*k,0,0,TAU); c.fill(); c.save(); c.translate(p.x,p.y+y); c.rotate(.3); c.scale(k,k); sprite(c,'ci-pila',34,40,q => { box(q,12,1,10,7,2,'#e9e2d6'); box(q,6,6,22,31,5,'#b57b12'); box(q,6,5,22,29,5,'#ffd64a'); box(q,6,21,22,13,5,'#3b3358'); box(q,6,20,22,6,0,'#3b3358'); poly(q,[[18,8],[11,18],[16,18],[14,25],[23,14],[18,14]],'#ffffff'); box(q,8,8,3.4,11,1.7,'#fff3bd') },-17,-20); c.restore() }
          const cs = this.cars.slice().sort((a,b) => (a.lift>0)-(b.lift>0) || a.y-b.y); for (const o of cs) if (see(o,60)) this.car(c,o);
          fx.draw(c); c.restore(); this.board(c); if (this.wait > 0 || this.lights > 0) this.sema(c);
        },
        arrow(c,S){ const p = S.pts, i = Math.round(p.length*.2), a = p[i], b = p[Math.min(p.length-1,i+3)]; c.save(); c.translate(a.x,a.y); c.rotate(Math.atan2(b.y-a.y,b.x-a.x)); for (let k=0;k<2;k++) poly(c,[[k*16-12,-11],[k*16-5,-11],[k*16+5,0],[k*16-5,11],[k*16-12,11],[k*16-3,0]],'#fff8e6'); c.restore() },
        startLine(c){ const p = this.T.P[0]; c.save(); c.translate(p.x,p.y); c.rotate(p.a); for (let i=0;i<10;i++) for (let j=0;j<2;j++) box(c,-10+j*10,-HW+i*10,10,10,0,(i+j)%2?'#2b2540':'#fff8ea'); c.restore();
          for (let i=0;i<6;i++){ const q = this.pt(this.T.N-7-i*4,i%2?20:-20); c.save(); c.translate(q.x,q.y); c.rotate(q.a); c.strokeStyle = 'rgba(255,248,234,.6)'; c.lineWidth = 3; c.beginPath(); c.moveTo(8,-14); c.lineTo(22,-14); c.lineTo(22,14); c.lineTo(8,14); c.stroke(); c.restore() } },
        car(c,o){
          const z = 1+Math.sin(clamp(o.lift/.75,0,1)*Math.PI)*.5, up = (z-1)*60, col = o.col; c.save(); c.translate(o.x+4+up*.7,o.y+6+up); c.rotate(o.a); box(c,-19,-12,39,24,7,'rgba(24,18,40,.3)'); c.restore();
          c.save(); c.translate(o.x,o.y+o.wob-up*.3); c.rotate(o.a); c.scale(z,z); if (o.boost > 0){ const f = 12+Math.sin(this.t*70)*5; for (const s of [-6,6]){ poly(c,[[-18,s-4],[-19-f,s],[-18,s+4]],'#ff8a3a'); poly(c,[[-18,s-2],[-19-f*.55,s],[-18,s+2]],'#fff0a8') } }
          for (const s of [-1,1]){ box(c,-15,s*11-3.5,11,7,2.5,'#221d30'); c.save(); c.translate(11,s*10.5); c.rotate(o.st*.5); box(c,-5.5,-3.3,11,6.6,2.5,'#221d30'); c.restore() }
          sprite(c,'ci-coche-'+col,48,32,q => { q.translate(24,16); const d = darken(col,.24), l = lighten(col,.32); rr(q,-20,-9,40,20,8); q.fillStyle = d; q.fill(); rr(q,-20,-10,40,19,8); q.fillStyle = col; q.fill(); box(q,-17,-8,32,4.5,2.2,l); box(q,4,-7,11,13,5,lighten(col,.14)); box(q,-20,-12,5,23,2,d); box(q,-20,-12.6,5,22,2,l); rr(q,-10,-6.6,14,12.4,5); q.fillStyle = '#2b2540'; q.fill(); box(q,1,-6,4,11,2,'#a9dcec'); dot(q,-3.4,.4,5.2,'#e9b98e'); dot(q,-3.8,-.4,5,'#ffd9b0'); q.beginPath(); q.arc(-4.2,-.4,5,Math.PI*.5,Math.PI*1.5); q.fillStyle = d; q.fill(); dot(q,17,-6,2.1,'#fff6c8'); dot(q,17,5,2.1,'#fff6c8') },-24,-16);
          c.save(); c.translate(-20,0); const k = Math.cos(this.t*9+o.ph); c.lineWidth = 2.6; c.strokeStyle = '#d8d2c4'; c.beginPath(); c.moveTo(2,0); c.lineTo(-4,0); c.stroke(); c.scale(1,k); c.beginPath(); c.arc(-6,-4,3.4,0,TAU); c.moveTo(-2.6,4); c.arc(-6,4,3.4,0,TAU); c.stroke(); c.restore();
          c.restore(); if (o.lift > 0){ const u = clamp(o.lift/.75,0,1); c.save(); c.translate(o.x+10,o.y-up*.3-14-(u>.7?(u-.7)*400:0)); sprite(c,'ci-mano',60,90,q => { box(q,18,0,30,40,4,ME); box(q,18,34,30,8,3,'#fff4dc'); box(q,17,40,32,26,11,'#f0b78c'); for (const x of [16,27,38]) box(q,x,56,10,24,5,'#f0b78c'); box(q,42,44,12,24,6,'#dca077'); box(q,20,43,12,14,6,'#ffd2ab') },-32,-78); c.restore() }
          if (o.me && !this.over){ const y = o.y-30-Math.abs(Math.sin(this.t*4))*4; poly(c,[[o.x-7,y-7],[o.x+7,y-7],[o.x,y+3]],'#3b3358'); poly(c,[[o.x-6,y-8],[o.x+6,y-8],[o.x,y+1]],'#fff4dc') }
        },
        board(c){ // clasificación en directo, turbo y plano de la pista
          const W = this.W, H = this.H, n = 6, g = 38, w = n*g+10, x = W > 560 ? 12 : (W-w)/2, y = 10; box(c,x,y,w,34,17,'rgba(43,37,64,.82)');
          this.cars.forEach(o => { const i = this.order.indexOf(o); o.bx = o.bx===undefined ? i : lerp(o.bx,i,.14); const X = x+5+g*(o.bx+.5), me = o.me; if (me) box(c,X-g/2+1,y+3,g-2,28,14,alpha(ME,.95)); c.save(); c.translate(X+5,y+17); if (me && this.posFlash > 0) c.scale(1+this.posFlash*.4,1+this.posFlash*.4); box(c,-8,-5.5,17,11,4,'#1b1629'); box(c,-8,-6.5,17,11,4,me?'#fff4dc':o.col); box(c,-3,-3.5,6,5,2,'#2b2540'); c.restore() });
          for (let i=0;i<n;i++) text(c,String(i+1),x+5+g*i+9,y+17.5,{size:11,color:i<3?'#ffd64a':'#cfc8e0'});
          const bw = Math.min(170,W*.4), bx = 14, by = H-30, tb = this.me.tb; box(c,bx,by,bw,18,9,'rgba(43,37,64,.82)'); for (let i=0;i<3;i++){ const u = clamp(tb*3/1.02-i,0,1), sw = (bw-12)/3; box(c,bx+4+i*(sw+2),by+4,sw,10,5,'rgba(255,255,255,.14)'); if (u > .06) box(c,bx+4+i*(sw+2),by+4,Math.max(8,sw*u),10,5,u>=.98?(this.me.boost>0?'#ff8a3a':'#ffd64a'):'#b79a4a') } text(c,'Turbo',bx+4,by-9,{size:12,align:'left',color:'#fff8ea',stroke:'rgba(43,37,64,.8)',sw:4});
          const T = this.T, rw = T.x1-T.x0-500, rh = T.y1-T.y0-500, k = Math.min(108/rw,82/rh), mx = W-14-rw*k, my = H-14-rh*k, X = p => mx+(p.x-T.x0-250)*k, Y = p => my+(p.y-T.y0-250)*k; c.lineJoin = 'round'; c.lineCap = 'round'; c.beginPath(); for (let i=0;i<T.N;i+=5) c.lineTo(X(T.P[i]),Y(T.P[i])); c.closePath(); c.lineWidth = 11; c.strokeStyle = 'rgba(43,37,64,.82)'; c.stroke(); c.lineWidth = 5; c.strokeStyle = '#cfc8e0'; c.stroke();
          if (T.sc){ c.beginPath(); for (const p of T.sc.pts) c.lineTo(X(p),Y(p)); c.lineWidth = 2.6; c.strokeStyle = this.Z.dirt; c.stroke() } for (const o of this.cars) if (!o.me) dot(c,X(o),Y(o),3.4,o.col); dot(c,X(this.me),Y(this.me),6,'#fff8ea'); dot(c,X(this.me),Y(this.me),4.2,ME);
        },
        sema(c){ const n = this.wait > 0 ? 3-Math.ceil(this.wait/.7) : 3, x = this.W/2, y = this.H*.27-(this.wait > 0 ? 0 : (1-this.lights/.8)**2*this.H*.5); box(c,x-66,y-22,132,48,18,'#1b1629'); box(c,x-66,y-26,132,48,18,'#2b2540'); for (let i=0;i<3;i++){ const on = this.wait <= 0 || i < n+(this.wait%.7 < .5 ? 1 : 0); dot(c,x-40+i*40,y-2,15,'#17122a'); dot(c,x-40+i*40,y-2,13,this.wait <= 0 ? '#5fd06a' : on ? '#ffb52e' : '#453d62'); if (on) dot(c,x-44+i*40,y-6,3.6,'rgba(255,255,255,.7)') } }
      };
    }
  });
})();
