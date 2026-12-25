/* La torre: una grúa con cara va dejando pisos de colores; cada diez, el barrio queda más abajo. */
(() => {
  const {clamp, lerp, ease, rng, mix, lighten, darken, alpha, text, rr, box, dot, poly, vgrad, sprite, TAU} = Arcade;
  const BH = 46, W0 = 156, WMAX = 172, FACE = 200, PER = 10, GRAV = 2300, GAP = 74;

  /* ---------- El cielo según la altura (un tramo cada diez pisos) ---------- */
  const SKY = [
    {n:'El barrio', c:['#5cc3d6','#bfe9dc','#ffe9c2'], st:0, cl:.55},
    {n:'Sobre los tejados', c:['#46b0dc','#a9e2ea','#fff0cf'], st:0, cl:1},
    {n:'Entre cometas', c:['#3a9be0','#8fd3f2','#e9f7ee'], st:0, cl:1},
    {n:'Tarde de globos', c:['#5a7fc4','#f3a58c','#ffdf9c'], st:0, cl:.9},
    {n:'Último sol', c:['#4b3f7c','#d8607a','#ffb36b'], st:.35, cl:.7},
    {n:'La estratosfera', c:['#0f1f4c','#2c5a94','#8fc6d8'], st:.8, cl:.25},
    {n:'En órbita', c:['#080e26','#101f45','#23497a'], st:1, cl:0},
    {n:'Camino de la Luna', c:['#0a0b20','#1a1838','#3a2c55'], st:1, cl:0},
    {n:'Entre planetas', c:['#0b0a1a','#22142f','#4d2440'], st:1, cl:0}
  ];
  const sky = n => SKY[Math.min(SKY.length,n)-1];
  // Fachadas: pared, sombra, remate, marco, vidrio
  const STY = [
    {k:'tienda', w:'#f6d9a8', r:'#e2574c', f:'#8a4b34', g:'#7cc8d4'}, {k:'balcon', w:'#f2836b', r:'#fff1dc', f:'#a3423a', g:'#8fd6dc'}, {k:'arcos', w:'#2fae9a', r:'#ffe2a6', f:'#1b6e66', g:'#c9f2e4'},
    {k:'jardin', w:'#ffc84f', r:'#6aa84f', f:'#b0702a', g:'#8ed0e0'}, {k:'ladrillo', w:'#c8594a', r:'#f7dfc0', f:'#7e2f2c', g:'#9adbe2'}, {k:'balcon', w:'#7fb7e6', r:'#fff6e4', f:'#3f6d9c', g:'#e2f6fa'},
    {k:'cristal', w:'#58a6b8', r:'#f0f4ee', f:'#2f6c80', g:'#b9ecee'}, {k:'arcos', w:'#e98aa8', r:'#fff1dc', f:'#a04464', g:'#ffe6b8'},
    {k:'modulo', w:'#dfe6ea', r:'#f2933a', f:'#7f90a0', g:'#5fd0e0'}, {k:'modulo', w:'#c3cfe0', r:'#4fc0a8', f:'#6a7a98', g:'#ffd76a'}
  ];
  const el = (c,x,y,a,b,k,r=0) => { c.beginPath(); c.ellipse(x,y,Math.max(0,a),Math.max(0,b),r,0,TAU); c.fillStyle = k; c.fill() };
  const stamp = (c,key,w,h,f,x,y,s=1) => { c.save(); c.translate(x,y); c.scale(s,s); sprite(c,key,w,h,f,0,0); c.restore() };
  const halo = (c,x,y,r,col,a) => { const g0 = c.globalAlpha; c.globalAlpha = g0*a; stamp(c,'tor-gl-'+col,60,60,q => { const g = q.createRadialGradient(30,30,2,30,30,30); g.addColorStop(0,alpha(col,1)); g.addColorStop(.4,alpha(col,.4)); g.addColorStop(1,alpha(col,0)); q.fillStyle = g; q.fillRect(0,0,60,60) },x-r,y-r,r/30); c.globalAlpha = g0 };

  /* ---------- Fachada completa de 200 x 46: luego se recorta al ancho que quede ---------- */
  function facade(c,s,v,lit){
    const S = STY[s], W = FACE, H = BH, sh = darken(S.w,.16), li = lighten(S.w,.22), win = i => lit && (i*7+v*3)%5 < 3 ? '#ffe08a' : lit ? mix(S.g,'#1a2a4c',.62) : S.g;
    c.fillStyle = S.w; c.fillRect(0,0,W,H); c.fillStyle = li; c.fillRect(0,9,W,4); c.fillStyle = sh; c.fillRect(0,H-8,W,8);
    const pane = (x,y,w,h,r,i) => { box(c,x-2.4,y-2.4,w+4.8,h+4.8,r+2,S.f); box(c,x,y,w,h,r,win(i)); c.save(); rr(c,x,y,w,h,r); c.clip(); poly(c,[[x+w*.1,y+h],[x+w*.55,y],[x+w*.85,y],[x+w*.4,y+h]],'rgba(255,255,255,.35)'); c.restore() };
    if (S.k==='ladrillo'){ c.fillStyle = darken(S.w,.12); for (let y=0;y<4;y++) for (let x=0;x<11;x++) box(c,x*20+(y%2)*10-8,14+y*8,13,4,1.5,(x*3+y+v)%4 ? darken(S.w,.1) : lighten(S.w,.13)) }
    if (S.k==='tienda'){ for (let i=0;i<4;i++){ const x = 6+i*50; if (i===2){ box(c,x+8,16,24,34,4,S.f); box(c,x+11,19,18,30,3,'#4a8f7c'); box(c,x+13,21,14,11,2,win(i)); dot(c,x+26,37,1.8,'#ffe3a0') } else { pane(x+2,20,36,17,2,i); dot(c,x+12,34,4,'#f0935a'); dot(c,x+21,33,5,'#5aa86a'); dot(c,x+30,34.5,3.6,'#e8c24a') } }
      for (let i=0;i<20;i++){ c.fillStyle = i%2 ? '#fff6e8' : S.r; c.beginPath(); c.moveTo(i*10,8); c.lineTo(i*10+10,8); c.lineTo(i*10+10,15); c.arc(i*10+5,15,5,0,Math.PI); c.fill() } c.fillStyle = 'rgba(70,30,30,.18)'; c.fillRect(0,8,W,3) }
    else if (S.k==='balcon'){ for (let i=0;i<4;i++){ const x = 12+i*50; pane(x,14,24,26,3,i); c.fillStyle = S.f; c.fillRect(x+10.8,14,2.4,26); if ((i+v)%2){ box(c,x-7,29,38,3.6,1.8,S.r); c.fillStyle = S.r; for (let q=0;q<7;q++) c.fillRect(x-5.4+q*5.6,31,2,11); box(c,x-7,40.4,38,3.6,1.8,darken(S.r,.12)); for (let q=0;q<4;q++) dot(c,x-1+q*8.6,28.4,3.2,q%2?'#e94f64':'#5aa85a') } else { box(c,x-6,38,36,5,2.5,'#a9623a'); for (let q=0;q<5;q++){ dot(c,x-1.6+q*6.7,37.4,3.6,'#5aa85a'); dot(c,x-1.6+q*6.7,35.4,2,q%2?'#ffd34f':'#ff8fa6') } } } }
    else if (S.k==='arcos'){ for (let i=0;i<5;i++){ const x = 8+i*40; box(c,x-2.6,11.4,29.2,38,14.6,S.f); box(c,x,14,24,33,12,win(i)); c.save(); rr(c,x,14,24,33,12); c.clip(); if ((i+v)%3===0){ box(c,x-1,12,9,36,0,S.r); box(c,x+16,12,9,36,0,S.r) } poly(c,[[x+3,46],[x+14,14],[x+20,14],[x+9,46]],'rgba(255,255,255,.3)'); c.restore(); box(c,x+27.6,16,8.8,30,2,lighten(S.w,.3)) } }
    else if (S.k==='jardin'){ for (let i=0;i<4;i++){ const x = 10+i*50; pane(x,16,28,20,10,i) } for (let i=0;i<22;i++){ const x = i*9.4+2, y = 9+((i*5+v)%4)*2.4; dot(c,x,y+1.5,6.4,'#3f7d3c'); dot(c,x-.6,y,5.6,'#6aa84f'); dot(c,x-2,y-1.6,2.6,'#a6d56a') } for (let i=0;i<7;i++){ const x = 38+((i*47+v*13)%160), L = 9+(i%3)*6; c.strokeStyle = '#4f9447'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x,12); c.quadraticCurveTo(x+3,12+L/2,x,14+L); c.stroke(); dot(c,x,15+L,2.8,i%2?'#ff7f9a':'#fff3d0') } }
    else if (S.k==='cristal'){ for (let i=0;i<8;i++){ const x = 3+i*25; box(c,x,12,21,29,2,win(i)); c.save(); rr(c,x,12,21,29,2); c.clip(); poly(c,[[x-2,41],[x+13,12],[x+20,12],[x+5,41]],'rgba(255,255,255,.38)'); c.restore() } }
    else if (S.k==='ladrillo'){ for (let i=0;i<4;i++){ const x = 11+i*50; box(c,x-5,11,36,5,2,S.r); pane(x,17,26,20,2,i); c.fillStyle = S.f; c.fillRect(x+11.8,17,2.4,20); c.fillRect(x,25.8,26,2.4); box(c,x-5,38,36,4.4,2,S.r) } }
    else { for (let i=0;i<4;i++){ const x = 25+i*50; dot(c,x,26,13,S.f); dot(c,x,26,10,win(i)); c.beginPath(); c.arc(x-1.4,24.6,6.4,Math.PI*.95,Math.PI*1.65); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2.6; c.lineCap = 'round'; c.stroke(); for (const d of [-20,20]) for (const y of [15,36]) dot(c,x+d,y,1.7,S.f) } c.fillStyle = S.r; for (let i=0;i<4;i++) c.fillRect(i*50-3,10,6,H-10); }
    box(c,-4,0,W+8,9,0,S.r); c.fillStyle = lighten(S.r,.4); c.fillRect(0,0,W,2.8); c.fillStyle = darken(S.r,.2); c.fillRect(0,7,W,2.4);
  }

  /* ---------- Paisajes de fondo ---------- */
  function hills(c,w){ // colinas y barrio lejano, w x 260
    const g = (y,k,a,f,p) => { c.fillStyle = k; c.beginPath(); c.moveTo(0,260); for (let x=0;x<=w;x+=8) c.lineTo(x,y+Math.sin(x*f+p)*a+Math.sin(x*f*2.7+p*2)*a*.35); c.lineTo(w,260); c.fill() };
    g(96,'#a5d8c8',22,.014,1); g(126,'#84c7ae',18,.02,3); const r = rng(5), cs = ['#f6d9a8','#f2a58b','#ffe6b8','#9fd0dc','#f4bcae','#e9c987'];
    for (let row=0;row<3;row++){ const n = Math.ceil(w/34)+1; for (let i=0;i<n;i++){ const x = i*34-14+r()*10+(row%2)*14, hh = 34+r()*52-row*6, ww = 24+r()*14, y = 158+row*32, k = mix(cs[Math.floor(r()*6)],'#bfe3d4',.42-row*.18), rf = mix('#d9694f','#bfe3d4',.4-row*.18);
      c.fillStyle = k; c.fillRect(x,y-hh,ww,hh+40); c.fillStyle = darken(k,.1); c.fillRect(x+ww*.68,y-hh,ww*.32,hh+40); poly(c,[[x-3,y-hh+1],[x+ww/2,y-hh-12],[x+ww+3,y-hh+1]],rf); for (let q=0;q*13<hh-14;q++) for (const d of [.16,.56]) box(c,x+ww*d,y-hh+9+q*13,ww*.2,7,1.5,mix('#4d8fa0',k,.35)) }
      for (let i=0;i<w/70;i++){ const x = i*70+r()*50, y = 172+row*32; dot(c,x,y,13,mix('#4b9a72','#a5d8c8',.35-row*.12)); dot(c,x-4,y-5,8,mix('#74bb7c','#a5d8c8',.35-row*.12)) } }
  }
  function street(c,w){ // plaza al pie de la torre, w x 120
    c.fillStyle = '#e9c08c'; c.fillRect(0,14,w,110); c.fillStyle = '#fbe0b4'; c.fillRect(0,14,w,7); c.fillStyle = '#c4935f'; c.fillRect(0,40,w,4); for (let x=-10;x<w;x+=34){ c.fillStyle = '#d6a873'; c.fillRect(x,21,2.6,19); c.fillRect(x+17,44,2.6,20); }
    c.fillStyle = '#d9a873'; c.fillRect(0,64,w,60);
    for (const [fx,k] of [[.1,0],[.9,1],[.27,2],[.74,2]]){ const x = w*fx; if (Math.abs(x-w/2) < 104) continue; if (k===2){ el(c,x+4,17,13,3.4,'rgba(90,50,30,.25)'); box(c,x-2,-1,4,18,1,'#4f6a5c'); continue } el(c,x+6,18,24,5,'rgba(90,50,30,.25)'); }
  }
  function tree(c){ el(c,34,86,22,5,'rgba(90,50,30,.22)'); box(c,26,46,9,40,3,'#8a5a3c'); box(c,26,46,4,40,2,'#b17c52'); for (const [d,k,s] of [[3,'#2f7d60',1],[0,'#4ba774',.94]]) for (const [x,y,r] of [[18,34,16],[44,34,16],[31,20,19],[31,42,15]]) dot(c,x+d*.4,y+d,r*s,k); for (const [x,y,r] of [[14,28,7],[28,12,8],[42,28,6]]) dot(c,x,y,r,'#86cf86') }
  function lamp(c){ box(c,10,14,4,58,2,'#3f5f5c'); box(c,5,68,14,5,2,'#3f5f5c'); box(c,4,4,16,14,5,'#ffe6a0'); box(c,4,4,7,14,4,'#fff6d8'); poly(c,[[1,6],[12,-1],[23,6]],'#3f5f5c') }
  function cloud(c,k,s,v){ const b = [[[40,46,20],[70,32,26],[104,38,22],[128,48,15]],[[34,48,15],[60,40,20],[94,28,25],[122,44,18]]][v]; c.save(); c.beginPath(); c.rect(0,0,170,64); c.clip(); for (const [d,q,z] of [[7,s,1],[1,k,.95]]) for (const [x,y,r] of b) dot(c,x,y+d,r*z,q); for (const [x,y,r] of b) dot(c,x-r*.2,y-r*.22,r*.5,lighten(k,.4)); c.restore() }
  function balloon(c,a,b){ c.save(); c.beginPath(); c.moveTo(34,82); c.bezierCurveTo(26,64,4,54,4,32); c.arc(34,32,30,Math.PI,0); c.bezierCurveTo(64,54,42,64,34,82); c.clip(); c.fillStyle = a; c.fillRect(0,0,70,86); c.fillStyle = b; el(c,34,34,18,52,b); el(c,34,34,7,52,a); c.fillStyle = 'rgba(60,20,50,.16)'; c.beginPath(); c.ellipse(62,36,22,56,0,0,TAU); c.fill(); el(c,17,22,5,10,'rgba(255,255,255,.55)',.4); c.restore(); c.strokeStyle = '#7a5238'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(27,74); c.lineTo(28,90); c.moveTo(41,74); c.lineTo(40,90); c.stroke(); box(c,25,88,18,13,3,'#a86a3c'); box(c,25,88,18,4,2,'#d99a5e') }
  function kite(c,a,b){ poly(c,[[24,0],[46,26],[24,60],[2,26]],a); poly(c,[[24,0],[46,26],[24,26]],b); poly(c,[[24,26],[24,60],[2,26]],b); poly(c,[[24,0],[2,26],[24,26]],lighten(a,.25)); c.strokeStyle = '#7a4a3a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(24,0); c.lineTo(24,60); c.moveTo(2,26); c.lineTo(46,26); c.stroke() }
  function plane(c){ el(c,46,24,40,10,'#c8d6dc'); el(c,46,22,40,9,'#fdf8ec'); poly(c,[[8,20],[0,2],[12,2],[22,17]],'#e2574c'); poly(c,[[38,24],[22,42],[34,42],[58,26]],'#e2574c'); poly(c,[[42,16],[34,6],[42,6],[56,16]],'#b93e3c'); for (let i=0;i<5;i++) dot(c,34+i*8,20,2.4,'#4d8fa0'); box(c,74,15,9,6,3,'#4d8fa0') }
  function satel(c){ for (const s of [0,54]) { box(c,2+s,12,30,18,2,'#2f5f9c'); for (let i=0;i<3;i++) box(c,4+s+i*9.4,14,7.6,6.4,1,'#5f9ad8'); for (let i=0;i<3;i++) box(c,4+s+i*9.4,21.6,7.6,6.4,1,'#4a83c4') } box(c,30,18,28,5,1,'#9fb0be'); box(c,33,8,22,27,5,'#c9a24a'); box(c,33,8,14,27,5,'#ffd76a'); dot(c,44,21,5,'#fff6d8'); dot(c,44,21,3,'#e2574c'); c.strokeStyle = '#dfe6ea'; c.lineWidth = 2; c.beginPath(); c.moveTo(44,8); c.lineTo(44,2); c.stroke(); dot(c,44,2.4,2.4,'#fff') }
  function planet(c,k,ring){ dot(c,50,50,30,darken(k,.25)); c.save(); c.beginPath(); c.arc(50,50,30,0,TAU); c.clip(); dot(c,44,44,30,k); el(c,42,36,34,5,lighten(k,.22),-.3); el(c,48,58,34,4,darken(k,.12),-.3); el(c,38,34,9,6,lighten(k,.42),-.6); c.restore(); if (ring){ c.strokeStyle = '#ffd9a0'; c.lineWidth = 5; c.beginPath(); c.ellipse(50,50,46,12,-.3,-.35,Math.PI+.35); c.stroke() } }
  function moon(c){ dot(c,80,80,74,'#c9c3b4'); c.save(); c.beginPath(); c.arc(80,80,74,0,TAU); c.clip(); dot(c,68,68,74,'#f3ecd8'); for (const [x,y,r] of [[48,52,15],[94,40,9],[104,88,19],[58,106,11],[30,86,7],[120,56,6],[86,130,10]]){ dot(c,x,y,r,'#d8d0bc'); dot(c,x+r*.18,y+r*.2,r*.82,'#e6deca') } c.restore() }

  /* ---------- Grúa ---------- */
  function claw(c,happy,look,blink){ // carrito con cara, centro en 0,0
    box(c,-34,-15,68,30,11,'#9c5410'); box(c,-34,-16,68,27,11,'#ffa51f'); box(c,-28,-13,44,6,3,'#ffd27a'); for (let i=0;i<3;i++) poly(c,[[-31+i*9,11],[-26+i*9,11],[-30+i*9,3],[-35+i*9,3]],'#5a3416');
    for (const x of [-9,11]){ dot(c,x,-3,8,'#9c5410'); dot(c,x,-3.4,6.8,'#fffaf0'); if (blink || happy > .3){ c.strokeStyle = '#3a2018'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); if (happy > .3) c.arc(x,-1.4,3.8,Math.PI*1.1,Math.PI*1.9); else { c.moveTo(x-4,-3); c.lineTo(x+4,-3) } c.stroke() } else { dot(c,x+look*2,-1.6,3.8,'#3a2018'); dot(c,x+look*2-1.2,-3.2,1.3,'#fff') } }
    c.strokeStyle = '#3a2018'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); if (happy < -.3) c.arc(1,10,3.4,Math.PI*1.15,Math.PI*1.85); else c.arc(1,4.4,3.6+Math.max(0,happy)*1.6,.3,Math.PI-.3); c.stroke();
  }

  /* ---------- Música: paseo con contrabajo en si bemol ---------- */
  const song = {bpm:100, swing:.34, tracks:[
    {w:'triangle', v:.17, len:.85, seq:`. . D5 . F5 - . D5 . . Bb4 - . . . . | . . D5 . G5 - . F5 . . D5 - . . C5 . | Eb5 - - . D5 . C5 . Bb4 - . G4 - - . . | A4 - . C5 . . F5 - - - Eb5 . D5 . C5 .
      | D5 . F5 . Bb5 - - . A5 . G5 . F5 - . . | D5 . . F5 . . G5 - . F5 . D5 - - . . | Eb5 . G5 . F5 . Eb5 . D5 - . C5 . . Bb4 . | C5 - . D5 . . A4 . Bb4 - - - . . . .`.replace(/\|/g,' ')},
    {w:'triangle', v:.24, len:.8, seq:'Bb2 - . . D3 - . . F3 - . . D3 - . . G2 - . . Bb2 - . . D3 - . . F3 - . . Eb3 - . . D3 - . . C3 - . . G2 - . . F2 - . . A2 - . . C3 - . . Eb3 - . .'},
    {w:'square', v:.028, len:.4, lp:1500, seq:'. . . . Bb3+D4+A4 . . . . . . Bb3+D4+A4 . . . . . . . . Bb3+D4+F4 . . . . . . Bb3+D4+F4 . . . . . . . . G3+Bb3+D4 . . . . . . G3+Bb3+D4 . . . . . . . . A3+C4+Eb4 . . . . . . A3+C4+Eb4 . . . .'}
  ], drums:{h:'x...x..xx...x..x', s:'....x.......x...', k:'x.......x.......'}};

  Arcade.add({
    id:'torre', name:'La torre', cat:'habilidad', w:380, h:560, color:'#ff8fb1', world:'#d9a873',
    tagline:'Suelta cada piso en su sitio y levanta el edificio del barrio hasta la Luna.',
    how:[['Espacio, clic o toque','Soltar el piso'],['Lo que sobresale','Se corta y se pierde'],['Tres perfectos seguidos','El piso se ensancha'],['Casco','Perdona un piso caído fuera']],
    levels:'libre', levelNames:n => sky(n).n, scoreName:'Puntos',
    trophies:[
      {id:'obra', name:'Primera piedra', desc:'Coloca 10 pisos en una partida'},
      {id:'plomada', name:'A plomo', desc:'Encadena 5 encajes perfectos'},
      {id:'ensanche', name:'Con vistas', desc:'Ensancha el piso 3 veces en una partida'},
      {id:'rascacielos', name:'Rascacielos', desc:'Coloca 30 pisos en una partida'},
      {id:'orbita', name:'Vecinos del espacio', desc:'Llega al nivel En órbita'}],
    song, demoLevel:1,
    view:a => a < 380/560 ? {w:380, h:Math.round(Math.min(826,380/a))} : {w:Math.round(clamp(560*a,380,920)), h:560},
    create(h){
      const fx = h.fx, R = (a,b) => a+h.rnd()*(b-a);
      return {
        W:380, H:560,
        // coordenadas del mundo: x=0 es el eje de la torre, y hacia arriba en negativo; el suelo está en y=0
        get ox(){ return this.W/2 },
        start(level){
          const f0 = (level-1)*PER, w = Math.max(120, W0-(level-1)*3);
          Object.assign(this, {t:0, from:level, floors:[], n:0, base:f0, w, x:0, streak:0, bestStreak:0, perf:0, grown:0, helm:1, chips:[], cur:null, wait:.25, squash:9, mood:0, blinkT:2, cam:0, shown:0, bt:0, plan:null, over:false, overT:0, best0:h.best, rec:false, crX:0, puffs:[]});
          for (let i=Math.max(0,f0-16);i<f0;i++) this.floors.push(this.mk(i, 0, w+6-(f0-i)%3*2));
          if (!this.floors.length) this.floors.push(Object.assign(this.mk(-1,0,w+34),{plinth:true}));
          this.lastTop = this.floors[this.floors.length-1]; if (this.lastTop.plinth) this.lastTop.w = w+34; else { this.lastTop.x = 0; this.lastTop.w = w; }
          this.cam = this.shown = this.camAim();
        },
        mk(i,x,w){ const z = Math.floor(Math.max(0,i)/PER), r = rng(i*131+7); let s; if (i%PER===0 && i===0) s = 0; else if (z >= 6) s = 8+Math.floor(r()*2); else if (z >= 4) s = i%2 ? 6 : 1+(i/2)%5; else s = 1+(i*3+Math.floor(i/7))%7; return {i, x, w, s, v:Math.floor(r()*4), cx:x, lit:z >= 4, eye:0} },
        yOf:i => -(i+1)*BH,                           // borde superior del piso i
        camAim(){ return Math.min(92-this.H, this.yOf(this.base+this.n-1)-this.H*.56) },
        diff(){ return this.level-1 },
        // Movimiento del piso que cuelga, en función del tiempo desde que aparece
        path(b,t){
          const u = t*b.sp; if (b.mode===0){ const a = Math.sin(u+b.ph)*b.amp; return {x:a, y:(1-Math.cos(a/230))*150-10, r:a/230*.55} }   // péndulo
          if (b.mode===1){ const q = ((u/TAU+b.ph/TAU)%1+1)%1, tri = q<.5 ? q*4-1 : 3-q*4; return {x:(Math.abs(tri) > .86 ? Math.sign(tri)*(.86+(1-(1-(Math.abs(tri)-.86)/.14)**2)*.07) : tri)*b.amp, y:0, r:0} }                       // carril recto
          return {x:Math.sin(u+b.ph)*b.amp*(.72+.28*Math.sin(u*.37)), y:Math.sin(u*2)*7, r:Math.cos(u+b.ph)*.05};               // racha de viento
        },
        spawn(){
          const L = this.level, k = this.n, mode = L===1 ? (k%4===3?1:0) : L===2 ? (k%2?1:0) : L < 5 ? k%2 : h.pick([0,1,2]);
          const per = Math.max(1.55, 3.9-(L-1)*.27-(k%PER)*.03), b = this.mk(this.base+this.n, 0, this.w); b.mode = mode; b.sp = TAU/per; b.amp = Math.min(this.W/2-68, 112+Math.min(46,L*6)); b.ph = h.rnd()<.5 ? -Math.PI/2 : Math.PI/2; b.t = 0; b.fall = false; b.y0 = this.yOf(b.i)-GAP; b.vy = 0;
          Object.assign(b, this.at(b)); this.cur = b; this.plan = null;
        },
        at(b){ const p = this.path(b,b.t); return {px:p.x+(b.mode===2?0:0), py:b.y0+p.y, r:p.r} },
        input(a){ if (a==='action'||a==='down'||a==='up'||a==='rot') this.drop() },
        pointer(e){ if (e.type==='down') this.drop() },
        drop(){ const b = this.cur; if (!b || b.fall || this.over || b.t < .18) return; b.fall = true; b.vy = 60; b.r0 = b.r; h.sfx('move',{pitch:1.4}); h.noise({f:1800,to:600,d:.12,v:.12}) },
        update(dt){
          this.t += dt; this.anim(dt); const b = this.cur;
          if (!b){ this.wait -= dt; if (this.wait <= 0) this.spawn(); return }
          if (!b.fall){ b.t += dt; Object.assign(b,this.at(b)); this.crX = b.px; return }
          b.vy += GRAV*dt; b.py += b.vy*dt; b.r *= Math.exp(-16*dt); const y = this.yOf(b.i);
          if (!b.out && b.py >= y) this.settle(b,y); else if (b.out && b.py > y+this.H*.75) this.lost();
        },
        settle(b,y){
          const T = this.lastTop, w = b.w, tl = T.plinth ? -this.w/2 : T.x-T.w/2, tr = T.plinth ? this.w/2 : T.x+T.w/2, tx = (tl+tr)/2, d = b.px-tx, tol = Math.max(3.4, 7-(this.level-1)*.45);
          if (Math.abs(d) >= (w+tr-tl)/2-5){ b.out = true; b.spin = Math.sign(d)*2.6; b.vx = Math.sign(d)*70; this.streak = 0; this.mood = -1; h.sfx('error'); return }
          this.cur = null; this.wait = Math.max(.12,.24-this.level*.015); this.squash = 0; b.y = 0; let pts = 10;
          if (Math.abs(d) <= tol){
            b.x = tx; b.cx = tx; this.streak++; this.perf++; this.bestStreak = Math.max(this.bestStreak,this.streak); pts += 10+Math.min(40,this.streak*5); this.mood = 1; b.eye = 1; const s = Math.min(12,this.streak); h.sfx('drop',{pitch:1.1}); h.tone({f:392*2**([0,2,4,7,9,12,14,16,19,21,24,26][s-1]/12),d:.3,w:'triangle',v:.24}); h.tone({f:784*2**([0,2,4,7,9,12,14,16,19,21,24,26][s-1]/12),d:.2,w:'sine',v:.1,at:.05}); h.buzz(18);
            fx.burst(tx-w/2,y+BH,{n:8,colors:['#fff6d8','#ffd34f'],speed:200,size:6,life:.5,shape:'star',angle:Math.PI,spread:1.2,gravity:200}); fx.burst(tx+w/2,y+BH,{n:8,colors:['#fff6d8','#ffd34f'],speed:200,size:6,life:.5,shape:'star',angle:0,spread:1.2,gravity:200});
            b.flash = 1; if (this.streak >= 3 && this.w < WMAX){ b.w = Math.min(WMAX,w+12); b.grow = w; this.grown++; h.sfx('power',{pitch:1.1}); fx.text(tx,y-16,'¡Más ancho!',{color:'#c9ffe4',size:17,stroke:'#0c5a44'}); if (this.grown===3) h.trophy('ensanche') } else fx.text(tx,y-16,this.streak>1?`¡Perfecto x${this.streak}!`:'¡Perfecto!',{color:'#ffe58a',size:17,stroke:'#6b3a14'});
            if (this.streak===5) h.trophy('plomada');
          } else {
            const l = Math.max(tl,b.px-w/2), r = Math.min(tr,b.px+w/2), side = d > 0 ? 1 : -1, cut = w-(r-l); this.chips.push({s:b.s,v:b.v,lit:b.lit,cx:b.px,l:side>0?r:b.px-w/2,w:cut,y,vx:side*(50+cut*.5),vy:-60,r:0,vr:side*(1.4+h.rnd()*1.6),t:0});
            b.cx = b.px; b.x = (l+r)/2; b.w = r-l; this.streak = 0; this.mood = cut > w*.3 ? -.6 : .1; h.sfx('drop'); h.sfx('brick',{pitch:.7}); h.buzz(12); fx.shake(clamp(cut/14,1.5,6)); fx.burst(side>0?r:l,y+BH/2,{n:10,colors:[STY[b.s].w,STY[b.s].r,'#e9dcc8'],speed:160,size:6,life:.6}); if (cut > w*.3) fx.text(b.x,y-14,'¡Uy!',{color:'#fff6e8',size:16,stroke:'#8a3a2a'});
          }
          for (const s of [-1,1]) fx.burst(b.x+s*b.w/2,y+BH,{n:4,colors:['#fff6e8','#f3dfc0'],speed:80,size:9,life:.45,gravity:-30,shape:'dot',angle:s>0?0:Math.PI,spread:.8});
          this.w = b.w; this.floors.push(b); this.lastTop = b; this.n++; this.score += pts; if (this.floors.length > 60) this.floors.splice(0,this.floors.length-60);
          if (this.n===10) h.trophy('obra'); if (this.n===30) h.trophy('rascacielos');
          if (!this.rec && this.best0 > 100 && this.score > this.best0){ this.rec = true; fx.text(b.x,y-46,'¡Récord!',{color:'#fff6e8',size:20,stroke:'#0c5a44',life:1.5}); h.sfx('clear') }
          if (this.w < 13){ this.finish('¡No cabe ni un gato!','El último piso se ha quedado en nada.'); return }
          if (this.n%PER===0) this.rise(b,y);
        },
        rise(b,y){ // cada diez pisos: nivel nuevo, casco nuevo y una cornisa que devuelve algo de ancho
          this.level = this.from+this.n/PER; h.levelUp(this.level); h.sfx('levelup'); h.tempo(Math.min(1.25,1+(this.level-1)*.03)); this.helm = Math.min(2,this.helm+1); if (this.level >= 7) h.trophy('orbita');
          const w = b.w; b.w = Math.min(W0,b.w+24); b.grow = w; b.deck = true; this.w = b.w; this.wait = .5; this.mood = 1; for (const s of [-1,1]) fx.burst(b.x+s*b.w/2,y,{n:20,colors:['#ffd34f','#e2574c','#12b886','#fff6e8','#7fb7e6'],speed:320,size:8,life:1.3,shape:'confetti',angle:-Math.PI/2,spread:1.6});
        },
        lost(){
          const b = this.cur; this.cur = null; this.wait = .4; h.noise({f:500,to:90,d:.35,v:.35,type:'lowpass'}); fx.shake(4); h.buzz(60);
          if (this.helm > 0){ this.helm--; fx.text(this.lastTop.x,this.yOf(b.i)-20,'¡Casco fuera!',{color:'#fff6e8',size:17,stroke:'#8a3a2a',life:1.2}) } else this.finish('¡Piso al suelo!','Ese ha caído fuera de la torre.');
        },
        finish(title,txt){ this.over = true; this.overT = 0; this.mood = -1; h.sfx('lose'); fx.shake(6); h.over({title, text:txt, stats:[['Pisos',this.n],['Perfectos',this.perf],['Mejor racha',this.bestStreak]]}) },
        anim(dt){
          this.squash += dt; this.mood *= Math.exp(-1.1*dt); this.blinkT -= dt; if (this.blinkT < 0) this.blinkT = 1.6+Math.random()*3; const a = this.camAim(); this.cam += (a-this.cam)*Math.min(1,dt*5);
          for (const p of this.chips){ p.t += dt; p.vy += 1300*dt; p.y += p.vy*dt; p.l += p.vx*dt; p.r += p.vr*dt } this.chips = this.chips.filter(p => p.t < 1.6);
          for (const f of this.floors){ if (f.flash) f.flash = Math.max(0,f.flash-dt*2.4); if (f.grow) f.gt = Math.min(1,(f.gt||0)+dt*3) } const b = this.cur; if (b && b.out){ b.r += b.spin*dt; b.px += b.vx*dt }
        },
        after(dt){ // la cámara baja a enseñar toda la obra y vuelve
          this.t += dt; this.anim(dt); this.overT += dt;
        },
        hud(){ return [{k:'Pisos',v:this.n},{k:'Cascos',v:this.helm}] },

        /* ---------- Robot: espera al centro con pulso humano ---------- */
        bot(dt){
          const b = this.cur; if (!b || b.fall) return; const T = this.lastTop, tx = T.plinth ? 0 : T.x;
          if (!this.plan){ const q = h.rnd(), s = 1+Math.min(1,this.level*.07); this.plan = {o:q<.62 ? R(-3,3) : R(-1,1)*(q<.93?10:19)*s, at:R(.35,1.1), px:b.px} }
          const g = tx+this.plan.o, a = this.plan.px-g, z = b.px-g; this.plan.px = b.px; if (b.t > this.plan.at && a*z <= 0 && b.t > .2) h.press('action');
        },

        /* ---------- Dibujo ---------- */
        draw(c){
          const W = this.W, H = this.H, t = this.t, look = this.over ? Math.sin(clamp(this.overT/2.6,0,1)*Math.PI)*Math.min(this.n*BH, 900)*.9 : 0, cam = this.cam+look, X = this.ox; fx.cam.x = -X; fx.cam.y = cam;
          const fl = clamp(-(cam+H*.56)/BH, 0, 1e6), L = 1+Math.floor(fl/PER), k = clamp((fl%PER/PER-.35)/.65,0,1), S = sky(L), N = sky(L+1), q = f => lerp(S[f],N[f],k), M = i => mix(S.c[i],N.c[i],k);
          c.fillStyle = vgrad(c,0,H,M(0),M(1),M(2)); c.fillRect(-10,-10,W+20,H+20);
          const st = q('st'); if (st > .02) for (let i=0;i<Math.min(110,W*.16+40);i++){ const x = (i*.61803%1)*W, y = ((i*.75488%1)*H*1.1-cam*.02)%(H*1.1); c.globalAlpha = st*(.35+.6*Math.abs(Math.sin(t*1.1+i*2))); dot(c,x,y,i%11===0?2.2:1.2,i%5?'#fff6e0':'#bfe6ff') } c.globalAlpha = 1;
          this.far(c,W,H,t,cam,fl,q('cl'),M(1));
          if (cam+H > -150){ const y = -cam; { const p = y-Math.max(0,y-H+92)*.25; sprite(c,'tor-hi-'+W,W,260,q2 => hills(q2,W),0,Math.min(p,y)-205) } sprite(c,'tor-st-'+W,W,124,q2 => street(q2,W),0,y-14); c.fillStyle = '#d9a873'; c.fillRect(-10,y+100,W+20,Math.max(0,H-y));
            for (const [f,s] of [[.07,1.15],[.93,1.05],[.2,.8],[.82,.86],[.33,.95],[.68,.9]]){ const x = W*f; if (Math.abs(x-X) > 122) stamp(c,'tor-tr',66,92,tree,x-33*s,y+4-86*s,s) } for (const f of [.14,.87]) if (Math.abs(W*f-X) > 112) sprite(c,'tor-la',24,74,lamp,W*f-12,y-66) }
          c.save(); c.translate(X,-cam); this.tower(c,cam,H,t); for (const p of this.chips){ const cw = p.w; c.save(); c.translate(p.l+cw/2,p.y+BH/2); c.rotate(p.r); this.slab(c,p,p.cx-(p.l0===undefined?(p.l0=p.l+cw/2):p.l0),0,cw,1); c.restore() }
          if (!this.over) this.crane(c,cam,t); c.restore();
        },
        far(c,W,H,t,cam,fl,cl,tint){ // cosas que uno se encuentra al subir: cada una vive a una altura
          const Y = (f,p) => H*.4+(f-fl)*-BH*p, see = (y,m) => y > -m && y < H+m;
          const sy = Y(8,.12); if (fl < 58){ halo(c,W*.78,sy,120,'#fff3b8',.8); dot(c,W*.78,sy,30,'#ffe9a0'); dot(c,W*.78-2.5,sy-2.5,26,'#fff8d8') }
          if (fl > 44){ const y = Y(72,.35); if (see(y,120)){ halo(c,W*.26,y,150,'#fff6dc',.4); sprite(c,'tor-mo',160,160,moon,W*.26-80,y-80) } for (const [f,x,k,r,s] of [[60,.84,'#e98a5a',0,.8],[84,.8,'#e8b45a',1,1.3],[93,.14,'#5fc0b8',0,.9],[104,.72,'#d8607a',1,1],[118,.2,'#8f9ae0',0,1.2],[132,.8,'#e98a5a',1,1.1]]){ const yy = Y(f,.4); if (see(yy,90)) stamp(c,`tor-pl-${k}-${r}`,100,100,q => planet(q,k,r),W*x-50*s,yy-50*s,s) } }
          if (cl > .02){ const n = Math.ceil(W/110)+3, k = mix('#ffffff',tint,.18), s = mix(tint,'#6a86a8',.28), key = Math.round(fl/4); c.globalAlpha = cl; for (let i=0;i<n;i++){ const p = .14+(i%3)*.1, sc = .62+(i%3)*.32, x = (i*191+t*(5+i%3*4))%(W+230)-200, y = ((i*157-cam*p)%(H+150)+H+150)%(H+150)-90; if (fl < 5 && y > H*.52) continue; for (const [d,q,z] of [[6,s,1],[0,k,.95]]) { c.fillStyle = q; c.beginPath(); for (const [a,b,r] of i%2 ? [[34,48,15],[60,40,20],[94,28,25],[122,44,18]] : [[40,46,20],[70,32,26],[104,38,22],[128,48,15]]){ const X = x+a*sc, Y2 = y+(b+d)*sc; c.moveTo(X+r*z*sc,Y2); c.arc(X,Y2,r*z*sc,0,TAU) } c.fill() } } c.globalAlpha = 1 }
          for (const [f,x,v] of [[5,.14,0],[9,.86,1],[13,.2,2],[17,.84,0]]){ const y = Y(f,.8); if (see(y,30)) for (let i=0;i<3;i++){ const bx = ((W*x+i*20+t*(16+v*5))%(W+60))-30, by = y+i*9*(i%2?1:-1)+Math.sin(t*2+i)*4, w = Math.sin(t*8+i*2+v)*5; c.strokeStyle = '#fffdf4'; c.lineWidth = 3.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx-9,by-w); c.quadraticCurveTo(bx-4,by-3,bx,by); c.quadraticCurveTo(bx+4,by-3,bx+9,by-w); c.stroke() } }
          for (const [f,x,a,b] of [[18,.13,'#e2574c','#ffd34f'],[22,.87,'#12b886','#fff1dc'],[26,.16,'#ffa51f','#e94f8a'],[29,.84,'#3f7fd0','#ffe08a']]){ const y = Y(f,.75); if (!see(y,90)) continue; const X = W*x+Math.sin(t*.9+f)*14; c.save(); c.translate(X,y); c.rotate(.3+Math.sin(t*1.5+f)*.16); c.strokeStyle = b; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(0,34); for (let i=1;i<6;i++) c.lineTo(Math.sin(t*4+i)*6,34+i*11); c.stroke(); sprite(c,'tor-ki-'+a,48,62,q => kite(q,a,b),-24,-28); c.restore() }
          for (const [f,x,a,b,s] of [[31,.13,'#e2574c','#ffe08a',1],[35,.88,'#2f9fb0','#fff1dc',.8],[39,.1,'#ffb52e','#d8607a',.75],[43,.87,'#e94f8a','#ffe6b8',1.1],[12,.9,'#ffb52e','#fff1dc',.55]]){ const y = Y(f,.6); if (see(y,110)) stamp(c,'tor-ba-'+a+b,68,104,q => balloon(q,a,b),W*x-34*s+Math.sin(t*.5+f)*8,y-50*s+Math.sin(t*.8+f)*6,s) }
          { const y = Y(47,.6); if (see(y,40)){ const x = (t*34)%(W+240)-120; c.globalAlpha = .55; box(c,x-150,y-3,150,5,2.5,'#fff6e8'); c.globalAlpha = 1; sprite(c,'tor-av',90,46,plane,x-10,y-24) } }
          for (const [f,x] of [[57,.84],[66,.14],[78,.86],[98,.16]]){ const y = Y(f,.6); if (see(y,40)){ c.save(); c.translate(W*x+Math.sin(t*.3+f)*16,y); c.rotate(-.35+Math.sin(t*.4+f)*.1); sprite(c,'tor-sa',88,40,satel,-44,-20); c.restore() } }
        },
        // Trozo de fachada: dx = desplazamiento de la fachada original respecto al centro del trozo
        slab(c,b,dx,y,w,z=1){
          const S = STY[b.s]; c.save(); rr(c,-w/2,-BH/2+y,w,BH,3); c.clip(); sprite(c,`tor-fa-${b.s}-${b.v}-${b.lit?1:0}`,FACE,BH,q => facade(q,b.s,b.v,b.lit),dx-FACE/2,-BH/2+y); const s = Math.min(18,w*.16); c.fillStyle = 'rgba(64,24,60,.2)'; c.fillRect(w/2-s,-BH/2+y,s,BH); c.fillStyle = 'rgba(64,24,60,.16)'; c.fillRect(w/2-s*.4,-BH/2+y,s,BH); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(-w/2,-BH/2+y,Math.min(4,w*.1),BH); c.restore();
          box(c,-w/2-3,-BH/2+y,w+6,8,3,S.r); box(c,-w/2-1,-BH/2+y+.8,w*.8,2.4,1.2,lighten(S.r,.5)); c.fillStyle = darken(S.r,.22); c.fillRect(-w/2-1,-BH/2+y+6.4,w+2,1.8);
        },
        tower(c,cam,H,t){
          const F = this.floors, n = F.length, sq = this.squash < .32 ? Math.sin(this.squash/.32*Math.PI) : 0;
          if (F[0].plinth || F[0].i > 0){ const b = F[0]; if (!b.plinth){ const y0 = this.yOf(b.i)+BH; if (y0 < cam+H){ box(c,-b.w/2,y0,b.w,Math.min(-y0,H),0,'#b9886a') } } }
          for (let j=0;j<n;j++){ const b = F[j]; if (b.plinth){ const w = b.w; el(c,10,6,w/2+16,7,'rgba(90,50,30,.25)'); box(c,-w/2,-9,w,16,4,'#a3785a'); box(c,-w/2,-10,w,11,4,'#f3dcb8'); box(c,-w/2+4,-9,w*.7,3,1.5,'#fff6e4'); continue }
            const y = this.yOf(b.i); if (y > cam+H+10 || y < cam-60) continue; const depth = n-1-j, s = depth < 4 ? sq*(1-depth*.24) : 0; c.save(); c.translate(b.x,y+BH); const gw = b.grow ? lerp(b.grow,b.w,ease.back(b.gt||0)) : b.w; c.scale(1+s*.035,1-s*.09); c.translate(0,-BH/2+s*depth*1.2);
            this.slab(c,b,b.cx-b.x,0,gw); if (b.flash){ c.globalAlpha = b.flash*.75; box(c,-gw/2,-BH/2,gw,BH,3,'#fffbe0'); c.globalAlpha = 1 }
            if (b.deck){ box(c,-gw/2-9,-BH/2-1,gw+18,10,4,'#0c7a5a'); box(c,-gw/2-9,-BH/2-2,gw+18,8,4,'#2fd3a0'); text(c,String(b.i+1),0,8,{size:15,color:'#fff',stroke:'#0c5a44',sw:5}); }
            if (b.eye && gw > 60){ const wx = clamp(b.cx-b.x+({arcos:[-40,0,40,0],cristal:[-11.5,13.5,-11.5,13.5],tienda:[-24,-24,-24,-24],modulo:[-25,25,-25,25]}[STY[b.s].k]||[-26,24,-26,24])[b.v],-gw/2+14,gw/2-14), bl = Math.sin(t*1.3+b.i*2) > .96; const hy = 9-Math.max(0,Math.sin(t*1.1+b.i))*2; const sk = ['#f2c39a','#c98a5e','#8f5c40'][b.i%3], hr = ['#4a2c22','#e08a3a','#2c2430','#f0d080'][b.i%4]; c.save(); rr(c,wx-10,-6,20,20,STY[b.s].k==='arcos'?8:4); c.fillStyle = b.lit?'#ffe08a':'#4c7f8c'; c.fill(); c.clip(); dot(c,wx,hy-4,8,hr); dot(c,wx,hy-1.4,6.6,sk); box(c,wx-10,hy+5,20,12,6,['#e2574c','#12b886','#ffb52e'][b.i%3]); for (const q of [-2.5,2.5]) if (bl) box(c,wx+q-1.4,hy-2,2.8,1.2,.6,'#2c1a1a'); else dot(c,wx+q,hy-1.6,1.2,'#2c1a1a'); c.strokeStyle = '#7a2f2a'; c.lineWidth = 1.2; c.beginPath(); c.arc(wx,hy+.4,2,.3,2.8); c.stroke(); c.restore() }
            c.restore() }
          // guía: sombra del piso que cuelga sobre la azotea
          const b = this.cur, T = this.lastTop; if (b && !b.fall){ const y = T.plinth ? -9 : this.yOf(T.i), hw = T.w/2, l = Math.max(b.px-b.w/2,T.x-hw), r = Math.min(b.px+b.w/2,T.x+hw); if (r > l) box(c,l,y,r-l,6,2,'rgba(50,20,50,.28)') }
        },
        crane(c,cam,t){
          const b = this.cur, H = this.H, top = cam-6, py = cam+Math.max(26,H*.09), x = b && !b.fall ? (b.mode===0 ? b.px*.35 : b.px) : (this.crS||0); this.crS = x;
          // viga
          const W = this.W; box(c,-W/2-20,py-27,W+40,13,2,'#8f4a10'); box(c,-W/2-20,py-28,W+40,9,2,'#ffa51f'); c.strokeStyle = '#c9700f'; c.lineWidth = 3; c.beginPath(); for (let q=-W/2-20;q<W/2+20;q+=18){ c.moveTo(q,py-19); c.lineTo(q+9,py-28); c.lineTo(q+18,py-19) } c.stroke(); for (const s of [-13,13]){ dot(c,x+s,py-15,5,'#5a3416'); dot(c,x+s,py-15,2.2,'#ffd27a') }
          if (b){ const hx = b.px, hy = b.py+(b.fall?0:0), hold = !b.fall, cx = hold ? hx : x, cy = hold ? hy : Math.min(b.y0-6,hy); const ty = b.fall ? b.y0-22 : hy-22;
            c.save(); c.lineCap = 'round'; for (const [k,w] of [['#5a3416',5],['#e8c9a0',2.4]]){ c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(x,py+10); c.lineTo(cx,ty); c.stroke() }
            const r = hold ? b.r : 0; c.translate(cx,ty+22); c.rotate(r); const w = b.w*(hold?.42:.5); c.strokeStyle = '#5a3416'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-w,2); c.lineTo(0,-20); c.lineTo(w,2); c.stroke(); dot(c,0,-21,6,'#5a3416'); dot(c,-1,-22,3.4,'#ffa51f'); c.restore();
            c.save(); c.translate(hx,b.py+BH/2); c.rotate(b.r); this.slab(c,b,0,0,b.w); c.restore() }
          else { c.strokeStyle = '#5a3416'; c.lineWidth = 4; c.beginPath(); c.moveTo(x,py+10); c.lineTo(x,py+34); c.stroke(); dot(c,x,py+36,6,'#5a3416') }
          c.save(); c.translate(x,py); claw(c,this.mood,b ? clamp((b.px-x)/40,-1,1) : 0,this.blinkT < .12); c.restore();
        }
      };
    }
  });
})();
