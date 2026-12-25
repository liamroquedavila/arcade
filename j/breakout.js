(() => {
  const {clamp, lerp, ease, mix, lighten, darken, alpha, text, rr, box, dot, poly, vgrad, sprite, rng, TAU} = Arcade;
  /* Campo de juego fijo de 400x520 (postes en x=12 y x=388, viga en y=TOP). Las vistas más anchas o altas enseñan más taller alrededor. */
  const FW = 400, L = 13, RR = 387, TOP = 20, BW = 34, BH = 20, Y0 = 50, PY = 476, BR = 7, INK = '#4a2516';
  const el = (c,x,y,rx,ry,f,r=0) => { c.beginPath(); c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),r,0,TAU); c.fillStyle = f; c.fill() };
  const line = (c,w,col,...p) => { c.beginPath(); c.moveTo(p[0],p[1]); if (p.length===4) c.lineTo(p[2],p[3]); else if (p.length===6) c.quadraticCurveTo(p[2],p[3],p[4],p[5]); else c.bezierCurveTo(p[2],p[3],p[4],p[5],p[6],p[7]); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.stroke() };

  /* ---------- Dibujos ----------
     r fresa · o naranja · y limón · g menta · b chicle · p rosa · w nata · k chocolate; MAYÚSCULA = envuelto en papel dorado (2 golpes)
     # molde de hojalata (irrompible) · * peta-zeta (explota). mv: {fila:[amplitud,velocidad]} filas que se mueven */
  const MAPS = [
    {n:'Corazón', m:['yy.......yy','y..rr.rr..y','..rprrrrr..','..rprrrrr..','...rrrrr...','y...rrr...y','yy...r...yy']},
    {n:'Pez', m:['....ooo..b.','o..ooyyoo.b','oo.oyyyywko','ooooyyyyyoo','oo.oyyyyyo.','o..ooyyoo..','....ooo....']},
    {n:'Helado', m:['....ppp....','...ppppp...','...wpppw...','..ggwpwgg..','..ggggggg..','..OOOOOOO..','...oyoyo...','...yoyoy...','....oyo....','....yoy....','.....o.....']},
    {n:'Carita', m:['...yyyyy...','..yyyyyyy..','.yykyyykyy.','.yykyyykyy.','.y*yyyyy*y.','.yykyyykyy.','..yykkkyy..','...yyyyy...']},
    {n:'Castillo', m:['r....r....r','w.w.www.w.w','www.www.www','wwwwwwwwwww','#w#wwwww#w#','wwwwkkkwwww','WWWkkkkkWWW','WWWkkkkkWWW']},
    {n:'Cohete', m:['y....r.....','....rrr...y','....www....','...wwbww...','...wbbbw...','y..wwbww...','..rwwwwwr..','.rrWWWWWrr.','.rr.o*o.rr.','.....y....y']},
    {n:'Mariposa', m:['pp..k.k..pp','popp.k.ppop','pyopPKPpoyp','ppooPKPoopp','.ppppKpppp.','..bbbKbbb..','.bybb.bbyb.','.bbb...bbb.']},
    {n:'Seta', m:['...rrrrr...','..rwrrrwr..','.rrrrwrrrr.','rrwrrrrrwrr','RRRRRRRRRRR','...wwwww...','...wkwkw...','g..wwwww..g','gg.wwwww.gg']},
    {n:'Piña', m:['..g..g..g..','...ggggg...','....ggg....','...oyoyo...','..oYoYoYo..','..yo*o*oy..','..oYoYoYo..','..yoyoyoy..','...oyoyo...']},
    {n:'Gato', m:['k.........k','kk.......kk','kpk.....kpk','kkkkkkkkkkk','kkgkkkkkgkk','kkgkkpkkgkk','wwkkwkwkkww','.kKKwwwKKk.','..kkkkkkk..']},
    {n:'Velero', m:['.....r.....','....wrr....','...wwrrr...','..wwwrrrr..','.wwwwrrrrr.','.....k.....','KKKKKKKKKKK','.kykykykyk.','..kkkkkkk..','.b.b.b.b.b.'], mv:{9:[14,1.6]}},
    {n:'Robot', m:['.....*.....','..BBBBBBB..','..BwwBwwB..','..BwkBkwB..','..BBBBBBB..','...#rrr#...','.obbbbbbbo.','.o.byyyb.o.','...b*b*b...','..kk...kk..']},
    {n:'Caracol', m:['r.r........','k.k..ooo...','yyy.oYYYo..','yky.oYooYo.','yyy.oYoYYo.','.yy.o*YYoo.','.yyyyooooy.','..yyyyyyyyy','..g..g..g..'], mv:{8:[16,1.3]}},
    {n:'Tarta', m:['..y..y..y..','..r..b..g..','.wwwwwwwww.','.pwpwpwpwp.','.PPPPPPPPP.','kkkkkkkkkkk','k*kkk*kkk*k','OOOOOOOOOOO','...#...#...'], mv:{0:[5,5]}},
    {n:'Globo', m:['...rrrrr...','..rywywyr..','.rRyWyWyRr.','.rRyWyWyRr.','..rywywyr..','...r*y*r...','....k.k....','....KKK....','.ww.....ww.'], mv:{8:[22,1]}},
    {n:'Cofre', m:['#####.#####','kkkkkkkkkkk','kYYYYYYYYYk','KKKKKoKKKKK','kkkkoookkkk','kyr*yoy*ryk','kpybygybypk','KKKKKKKKKKK','#.........#'], mv:{}}
  ];
  const SH = {r:'#a81f2a', o:'#c4560f', y:'#dd8d10', g:'#2f7f3c', b:'#12757f', p:'#cf4376', w:'#c4745f', k:'#4a2213'};
  const COL = {r:'#ef4438', o:'#ff8a1f', y:'#ffc928', g:'#58b947', b:'#25b0bf', p:'#ff7ba6', w:'#fff2dc', k:'#7b4227'};
  const POW = { multi:{n:'Tres bolas',col:'#25b0bf'}, ancha:{n:'Rodillo largo',col:'#58b947',t:14}, miel:{n:'Miel',col:'#e8980c',t:12}, laser:{n:'Mangas pasteleras',col:'#ff7ba6',t:7}, lenta:{n:'A fuego lento',col:'#8a6ad0',t:9}, fuego:{n:'Bola de fuego',col:'#ef4438',t:6}, vida:{n:'Bola extra',col:'#e0365e'} };
  POW.lenta.col = '#3c7fd6';
  const BAG = ['multi','multi','ancha','ancha','miel','laser','laser','lenta','fuego','vida'];

  /* ---------- Caramelos ---------- */
  const CR = [[[8,0],[12,6],[9,10],[14,16]],[[24,1],[20,7],[25,11],[22,17]],[[12,6],[20,7]],[[1,9],[9,10]]];
  function candy(c,k,tough,dmg){ // 32x18.5 en 0,0
    const W = 32, H = 18.6;
    if (k==='#'){ box(c,0,0,W,H,4,'#6d7f86'); box(c,0,0,W,H-3.4,4,'#a9bac0'); box(c,2.4,2,W-4.8,H-7.6,2.6,'#8296a0'); box(c,3,3.2,W-6,H-9,2.2,'#bccbd0'); poly(c,[[8,3.2],[13,3.2],[8,12.8],[3.4,12.8]],'#e4edef'); poly(c,[[16,3.2],[18,3.2],[13,12.8],[11,12.8]],'#e4edef'); for (const x of [2.6,W-2.6]) for (const y of [2.4,H-5.6]) dot(c,x,y,1.1,'#5d6e75'); return }
    if (k==='*'){ box(c,0,0,W,H,6,'#7d1430'); box(c,0,0,W,H-3.4,6,'#d8264f'); box(c,2,1.6,W-4,H-8.4,4.6,'#ee4a6c'); c.save(); c.translate(16,7.4); c.beginPath(); for (let i=0;i<16;i++){ const q = i%2?3.4:7, a = i*Math.PI/8; c.lineTo(Math.cos(a)*q*1.35,Math.sin(a)*q*.95) } c.closePath(); c.fillStyle = '#ffd23c'; c.fill(); dot(c,0,0,2.6,'#fff6d8'); c.restore(); el(c,6,3.6,3,1.2,'rgba(255,255,255,.75)'); return }
    const col = COL[k], x0 = tough?2.6:0, y0 = tough?2:0, w = W-x0*2, hh = H-y0*2-(tough?.6:0);
    if (tough){ box(c,0,0,W,H,5,'#94540c'); box(c,0,0,W,H-3,5,'#eba21f'); poly(c,[[6,0],[10,0],[6,H-3],[2,H-3]],'#ffe08a'); poly(c,[[22,0],[25,0],[20,H-3],[17,H-3]],'#ffe08a') }
    box(c,x0,y0,w,hh,4.6,SH[k]); const th = tough?2.2:3.6; box(c,x0,y0,w,hh-th,4.6,col); c.save(); rr(c,x0,y0,w,hh-th,4.6); c.clip();
    if (k==='w') for (let i=0;i<4;i++) poly(c,[[i*10+3,-1],[i*10+6.6,-1],[i*10-1.4,17],[i*10-5,17]],'#ffb3b8');
    else if (k==='k'){ for (const x of [4,17.6]){ box(c,x,3.4,10.6,7.6,2,'#5d2f1b'); box(c,x,2.8,10.2,6.8,2,'#935334') } }
    else if (k==='y'||k==='o'){ const g = rng(3); for (let i=0;i<13;i++){ const x = 3+g()*26, y = 4+g()*9; c.fillStyle = lighten(col,.55); c.fillRect(x,y,1.5,1.5) } }
    else if (k==='b'){ c.fillStyle = lighten(col,.24); c.fillRect(0,5.4,32,3.6) }
    else if (k==='g'){ for (let i=0;i<3;i++) line(c,1.8,darken(col,.16),6+i*8,12,10+i*8,9,12+i*8,5) }
    else if (k==='p'){ for (const x of [8,16,24]) dot(c,x,8.6,2,lighten(col,.42)) }
    else { el(c,16,13.5,12,3.6,lighten(col,.16)) }
    box(c,x0+2.6,y0+1.5,w-5.2,3,1.5,k==='k'?'rgba(255,220,190,.35)':'rgba(255,255,255,.42)'); box(c,x0+3.6,y0+1.8,8,2.4,1.2,'rgba(255,255,255,.85)'); c.restore();
    if (dmg){ for (let i=0;i<Math.min(4,dmg*2);i++){ for (const [o,q,l] of [[1,'rgba(255,255,255,.75)',1.4],[0,INK,1.7]]){ c.beginPath(); CR[i].forEach((p,j) => j?c.lineTo(p[0]+o,p[1]+o*.6):c.moveTo(p[0]+o,p[1]+o*.6)); c.strokeStyle = q; c.lineWidth = l; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke() } } poly(c,[[0,0],[5,0],[2.4,3.4],[0,5]],'rgba(74,37,22,.6)') }
  }
  const drawCandy = (c,b,x=0,y=0) => { const d = b.max-b.hp; sprite(c,`brk-${b.k}${b.max>1?1:0}${b.k==='#'?0:Math.min(2,d)}`,34,20,q => { q.translate(1,.6); candy(q,b.k,b.max>1&&b.k!=='#'&&b.k!=='*',b.k==='#'?0:Math.min(2,d)) },x-1,y-.6) };
  function icon(c,k){
    const w = '#fff8ea'; c.fillStyle = w;
    if (k==='multi'){ dot(c,-5,2.4,3,w); dot(c,5,2.4,3,w); dot(c,0,-3,3,w) }
    else if (k==='ancha'){ box(c,-4,-1.6,8,3.2,1,w); poly(c,[[-9,0],[-4,-4.6],[-4,4.6]],w); poly(c,[[9,0],[4,-4.6],[4,4.6]],w) }
    else if (k==='miel'){ c.beginPath(); c.moveTo(0,-6.6); c.quadraticCurveTo(5,0,4.6,2.4); c.arc(0,2.2,4.6,0,Math.PI); c.quadraticCurveTo(-5,0,0,-6.6); c.fill() }
    else if (k==='laser') for (const x of [-4,4]){ poly(c,[[x-3,-.6],[x,-6],[x+3,-.6]],w); box(c,x-1.3,-1,2.6,7,1,w) }
    else if (k==='lenta'){ dot(c,0,0,6.2,w); line(c,1.8,POW.lenta.col,0,0,0,-3.8); line(c,1.8,POW.lenta.col,0,0,2.8,1.4) }
    else if (k==='fuego'){ c.beginPath(); c.moveTo(1,-7); c.bezierCurveTo(2,-3,6,-2,5,2.6); c.bezierCurveTo(4,7,-4,7,-5,2.6); c.bezierCurveTo(-5.4,0,-3,-1,-2.6,-3); c.quadraticCurveTo(0,-3,1,-7); c.fill(); el(c,.2,3.4,2.1,2.4,POW.fuego.col) }
    else { c.beginPath(); c.moveTo(0,6); c.bezierCurveTo(-10,-1,-5,-8.4,0,-3.2); c.bezierCurveTo(5,-8.4,10,-1,0,6); c.fill() }
  }

  /* ---------- Taller ---------- */
  function jar(c,x,y,w,hh,col,r){ // tarro con caramelos, base en y
    box(c,x-w/2,y-hh,w,hh,6,'#fff6e2'); c.save(); rr(c,x-w/2+2,y-hh+2,w-4,hh-4,5); c.clip(); c.fillStyle = '#fbe6c0'; c.fillRect(x-w/2,y-hh,w,hh); for (let i=0;i<w*hh/42;i++){ const a = x-w/2+r()*w, b = y-hh*.72+r()*hh*.74, k = col[Math.floor(r()*col.length)]; dot(c,a,b,4,darken(k,.18)); dot(c,a-.6,b-.7,3.3,k); dot(c,a-1.4,b-1.6,.9,'rgba(255,255,255,.7)') } c.restore();
    box(c,x-w/2+3,y-hh+5,4,hh-12,2,'rgba(255,255,255,.6)'); box(c,x-w/2-1.5,y-hh-7,w+3,9,3,'#b9652f'); box(c,x-w/2-1.5,y-hh-7,w+3,4,2,'#d98a4a'); dot(c,x,y-hh-9,3.6,'#b9652f'); dot(c,x-.8,y-hh-10,2,'#eba86a');
  }
  const soft = k => mix(k,'#f7cd92',.42);
  function shelf(c,x,y,w){ box(c,x,y,w,8,2,'#c98146'); box(c,x,y,w,3.4,1.6,'#e6a767'); for (const q of [x+14,x+w-14]) poly(c,[[q-3,y+8],[q+3,y+8],[q+3,y+18],[q-3,y+13]],'#a9652f') }
  function paintBG(c,W,H,act){
    const X = (W-FW)/2, y0 = 520-H, r = rng(4+act), wall = ['#f8cf93','#f3b284','#f0cf7c'][act], wl = lighten(wall,.22), wd = mix(wall,'#c8773a',.16); c.translate(X,-y0);
    c.fillStyle = vgrad(c,y0,470,lighten(wall,.2),wall,mix(wall,'#ef9f5b',.25)); c.fillRect(-X,y0,W,H);
    // papel pintado: rombos y azulejos
    for (let y=y0-20,i=0;y<430;y+=36,i++) for (let x=-X-36+(i%2)*18;x<FW+X+36;x+=36){ poly(c,[[x,y-6],[x+5,y],[x,y+6],[x-5,y]],alpha('#ffffff',.2)); dot(c,x+18,y,1.6,alpha('#c8773a',.16)) }
    // luz de la ventana en diagonal
    c.save(); c.globalAlpha = .34; for (const [a,b] of [[-30,52],[40,122]]) for (const [p,q] of [[0,150],[164,330]]) poly(c,[[a+p*.62+20,64+p],[b+p*.62+20,64+p-8],[b+q*.62+20,64+q-8],[a+q*.62+20,64+q]],'#fff6d6'); c.restore();
    // estante tenue tras los caramelos
    const pal = ['r','o','y','g','b','p'].map(k => COL[k]);
    const side = s => { const x = s<0?-X:FW, w = X; if (w < 60) return; for (const [y,n] of [[150,2],[270,3],[368,2]]){ shelf(c,x+16,y,w-32); for (let i=0;i<n;i++) jar(c,x+20+(w-40)*(i+.5)/n,y,Math.min(38,w/n*.6),34+((i+y)%3)*7,[pal[(i+n+(s>0?3:0))%6],pal[(i*2+y/10|0)%6]],r) } };
    side(-1); side(1);
    if (H > 560){ const y = 520-H+Math.min(96,(H-520)*.72); shelf(c,16,y,FW-32); for (let i=0;i<6;i++) if (H>600) jar(c,54+i*58,y,34,30+(i%3)*6,[pal[i],pal[(i+2)%6]],r) }
    // encimera
    c.fillStyle = '#2a6f6e'; c.fillRect(-X,470,W,60); c.fillStyle = '#3b938d'; c.fillRect(-X,470,W,26); c.fillStyle = '#8fd0c4'; c.fillRect(-X,470,W,4.5); for (let i=0;i<W/26;i++) box(c,-X+r()*W,478+r()*14,20+r()*40,1.6,.8,'#2f827d'); c.fillStyle = '#1f5a5b'; c.fillRect(-X,496,W,4); for (let x=-X+20;x<FW+X;x+=94){ box(c,x,504,74,30,4,'#21605f'); box(c,x+2,506,70,30,3,'#358480'); dot(c,x+37,515,3,'#f2c04a') }
    for (let i=0;i<46;i++){ const x = r()*FW; el(c,x,474+r()*18,1+r()*2.6,.8+r()*.8,'rgba(255,250,235,.75)') } // harina
    if (X > 60){ // cazo de cobre y bastones
      const x = -X/2-4; box(c,x-34,430,68,42,9,'#a9502a'); box(c,x-34,430,56,42,9,'#d97a45'); box(c,x-26,436,9,28,4.5,'#f6b183'); el(c,x,430,34,7,'#8a3c1d'); el(c,x,430.6,30,5,'#ff9d2e'); line(c,6,'#8a3c1d',x+33,442,x+52,438); el(c,x-8,430,8,1.8,'#ffd08a');
      const z = FW+X/2+4; box(c,z-22,424,44,48,6,'#cfe6df'); box(c,z-22,424,16,48,6,'#eef8f2'); c.fillStyle = '#25b0bf'; c.fillRect(z-22,438,44,7); for (const [q,a] of [[-12,-.2],[0,.03],[12,.22]]){ c.save(); c.translate(z+q,424); c.rotate(a); line(c,6.4,'#fff2dc',0,0,0,-34); for (let i=0;i<5;i++) line(c,3,'#ef4438',-2,-5-i*7,2,-8-i*7); c.beginPath(); c.arc(7,-34,7,Math.PI,.3); c.lineWidth = 6.4; c.strokeStyle = '#ef4438'; c.stroke(); c.restore() } box(c,z-22,424,44,5,2.5,'#a9cfc6') }
    // sombra interior del marco
    c.fillStyle = 'rgba(140,72,28,.16)'; c.fillRect(L-1,TOP,8,450); c.fillRect(L,TOP,RR-L,10);
    // postes de bastón de caramelo y viga
    for (const x of [0,FW-12]){ c.save(); rr(c,x,TOP-14,12.6,H-TOP+30,3); c.clip(); c.fillStyle = '#fff5e4'; c.fillRect(x,0,13,520); for (let y=-10;y<540;y+=26) poly(c,[[x-1,y+12],[x+14,y],[x+14,y+13],[x-1,y+25]],'#ef4438'); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x+2.4,0,2.4,520); c.fillStyle = 'rgba(120,40,20,.2)'; c.fillRect(x+9.4,0,3.2,520); c.restore() }
    box(c,-6,2,FW+12,18,5,'#a85f2d'); box(c,-6,2,FW+12,14,5,'#d4894a'); box(c,-2,4,FW+4,3.4,1.7,'#f0b87c'); for (const x of [6,FW-6]){ dot(c,x,10,4.4,'#a85f2d'); dot(c,x-.6,9.4,3.2,'#ffd23c') }
  }

  Arcade.add({
    id:'breakout', name:'Rompeladrillos', w:400, h:520, color:'#ff8a1f', world:'#f9d8a6', levels:'libre', demoLevel:2,
    tagline:'Dale al rodillo y haz añicos dieciséis dibujos de caramelo.',
    how:[['Ratón / dedo / ← →','Mover el rodillo'],['Clic / toque / Espacio','Lanzar la bola'],['Punta del rodillo','Cuanto más al borde, más sesgo'],['Papel dorado / peta-zeta','Dos golpes / explota']],
    levelNames:n => MAPS[(n-1)%MAPS.length].n,
    trophies:[
      {id:'aprendiz',name:'Aprendiz de confitero',desc:'Rompe el primer dibujo entero'},
      {id:'crujiente',name:'Crujiente',desc:'Rompe 12 caramelos sin que la bola toque el rodillo'},
      {id:'firme',name:'Pulso firme',desc:'Supera el Castillo o un nivel posterior sin perder ninguna bola'},
      {id:'malabar',name:'Malabarista',desc:'Ten 5 bolas en juego a la vez'},
      {id:'maestro',name:'Maestro confitero',desc:'Abre el Cofre (nivel 16)'}
    ],
    song:{ bpm:138, tracks:[ // vals de caja de música, 3/4 (12 pasos por compás)
      {w:'triangle',v:.13,len:.9,seq:[
        'G4 - - - C5 - E5 - - - D5 -','C5 - - - A4 - G4 - - - - -','A4 - - - D5 - F5 - - - E5 -','D5 - - - - - B4 - - - - -','G4 - - - C5 - E5 - - - G5 -','A5 - - - F5 - D5 - - - - -','E5 - C5 - A4 - B4 - D5 - B4 -','C5 - - - - - - - - - . .',
        'E5 - F5 - E5 - C5 - - - A4 -','C5 - - - - - E5 - - - - -','D5 - E5 - D5 - B4 - - - G4 -','B4 - - - - - D5 - - - - -','F5 - - - E5 - D5 - - - C5 -','A4 - C5 - F5 - A5 - - - G5 -','E5 - - - D5 - G4 - B4 - D5 -','C5 - - - G4 - C5 - - - . .']},
      {w:'sine',v:.05,len:.6,seq:[
        '. . E6 . . . . . G6 . . .','. . C6 . . . . . E6 . . .','. . F6 . . . . . A6 . . .','. . D6 . . . . . G6 . . .','. . E6 . . . . . C6 . . .','. . F6 . . . . . D6 . . .','. . C6 . . . . . B5 . . .','. . G6 . E6 . C6 . . . . .']},
      {w:'triangle',v:.2,len:.8,seq:['C3 - - . . . . . . . . .','A2 - - . . . . . . . . .','D3 - - . . . . . . . . .','G2 - - . . . . . . . . .','C3 - - . . . . . . . . .','F2 - - . . . . . . . . .','A2 - - . . . G2 - - . . .','C3 - - . . . G2 - - . . .',
        'A2 - - . . . . . . . . .','A2 - - . . . . . . . . .','G2 - - . . . . . . . . .','G2 - - . . . . . . . . .','F2 - - . . . . . . . . .','F2 - - . . . . . . . . .','G2 - - . . . . . . . . .','C3 - - . . . G2 - - . . .']},
      {w:'sawtooth',v:.04,lp:1100,len:.7,a:.02,seq:['. . . . C4+E4+G4 - . . C4+E4+G4 - . .','. . . . C4+E4+A4 - . . C4+E4+A4 - . .','. . . . D4+F4+A4 - . . D4+F4+A4 - . .','. . . . D4+G4+B4 - . . D4+F4+B4 - . .','. . . . C4+E4+G4 - . . C4+E4+G4 - . .','. . . . C4+F4+A4 - . . D4+F4+A4 - . .','. . . . C4+E4+A4 - . . D4+F4+B4 - . .','. . . . C4+E4+G4 - . . C4+E4+G4 - . .',
        '. . . . C4+E4+A4 - . . C4+E4+A4 - . .','. . . . C4+E4+A4 - . . C4+E4+A4 - . .','. . . . B3+D4+G4 - . . B3+D4+G4 - . .','. . . . B3+D4+G4 - . . B3+D4+G4 - . .','. . . . C4+F4+A4 - . . C4+F4+A4 - . .','. . . . C4+F4+A4 - . . C4+F4+A4 - . .','. . . . D4+F4+B4 - . . D4+F4+B4 - . .','. . . . C4+E4+G4 - . . C4+E4+G4 - . .']}
    ], drums:{k:'x...........',h:'....x...x.x.....x...x...',s:'........................................x.......'} },
    view:a => a >= 400/520 ? {w:Math.round(clamp(520*a,400,760)), h:520} : {w:400, h:Math.round(clamp(400/a,520,650))},

    create(h){
      const fx = h.fx, R = (a,b) => a+h.rnd()*(b-a), PENTA = [0,2,4,7,9];
      return {
        start(level, carry){
          if (!carry) this.lives = 3;
          const D = MAPS[(level-1)%16], loop = Math.floor((level-1)/16); this.loop = loop;
          Object.assign(this,{px:200, pv:0, tx:null, pw:78, sq:0, tilt:0, roll:0, blink:2, balls:[], caps:[], shots:[], bits:[], booms:[], pow:{ancha:0,miel:0,laser:0,lenta:0,fuego:0}, combo:0, best:0, lost:0, t:0, idle:0, slow:1, capN:0, sincePow:0, lc:0, dry:0, bt:0, off:0, noise:0, wait:0, done:0, trail:[], mood:0, bx:200, plan:null});
          this.base = Math.min(430,275+level*8+loop*20); this.br = []; const rows = D.m.length, y0 = Y0+Math.max(0,(9-rows)*5);
          D.m.forEach((row,r) => [...row].forEach((ch,q) => { if (ch==='.') return; const k = ch.toLowerCase(), hp = ch==='#'?1e9:ch==='*'?1:ch!==k?2+Math.min(1,loop):(loop>0&&(r+q)%Math.max(1,4-loop)===0?2:1), mv = D.mv && D.mv[r];
            this.br.push({k,hp,max:hp===1e9?1e9:hp,r,q,x:L+q*BW+1,y:y0+r*BH+1,x0:L+q*BW+1,w:BW-2,h:BH-1.4,mv,wob:0,d:.05+(r+Math.abs(q-5))*.035,vx:0}) }));
          this.total = this.left(); this.serve();
        },
        left(){ let n = 0; for (const b of this.br) if (b.k!=='#') n++; return n },
        hud(){ const p = Object.keys(this.pow||{}).filter(k => this.pow[k] > 0).sort((a,b) => this.pow[a]-this.pow[b])[0]; return [{k:'Bolas',v:this.lives}, p?{k:POW[p].n,p:clamp(this.pow[p]/POW[p].t,0,1)}:{k:'Dibujo',p:this.total?1-this.left()/this.total:0}] },
        serve(){ this.balls = [this.mk(this.px,PY-BR,0,0)]; Object.assign(this.balls[0],{stuck:true,o:0,at:0,pop:0}); this.wait = R(.7,1.1) },
        mk(x,y,vx,vy){ return {x,y,vx,vy,rot:0,spin:0,curve:0,stuck:false,o:0,idle:0,sq:0,sa:0,pop:1,tr:[]} },
        aim(b){ return b.o*.75+Math.sin(b.at*1.7+.4)*.75 },
        speed(){ return this.base*(1+Math.min(.32,this.t*.0032))*(this.pow.lenta>0?.68:1) },
        input(a){ if (a==='action'||a==='up') this.fire() },
        fire(){ let n = 0; for (const b of this.balls) if (b.stuck && b.at > .12){ const q = this.aim(b), s = this.speed(); b.stuck = false; b.vx = Math.sin(q)*s; b.vy = -Math.cos(q)*s; b.idle = 0; n++ } if (n){ this.sq = 1; h.sfx('jump',{pitch:1.1}); fx.burst(this.balls[0].x,PY-4,{n:8,colors:['#fff8ea','#ffe0ae'],speed:110,shape:'dot',life:.35,gravity:100}) } },
        pointer(e){ const x = e.x-(this.W-FW)/2; if (e.type==='down'||e.type==='move'||e.type==='tap'||e.type==='up') this.tx = x; if (e.type==='down'){ this.dn = !e.touch; if (!e.touch) this.fire() } if (e.type==='tap' && e.touch) this.fire(); else if (e.type==='up' && e.touch && this.balls.some(b => b.stuck && b.at > .5)) this.fire() },

        /* ---------- Reglas ---------- */
        update(dt){
          this.t += dt; let k = 1; // cámara lenta con el último caramelo
          if (this.lc === 1){ const b = this.br.find(q => q.k!=='#'); if (b) for (const o of this.balls) if (!o.stuck){ const dx = b.x+b.w/2-o.x, dy = b.y+b.h/2-o.y, d = Math.hypot(dx,dy); if (d < 88 && (dx*o.vx+dy*o.vy)/(d*this.speed()+1) > .8) k = .28 } }
          this.slow = lerp(this.slow,k,k<this.slow?.25:.05); const T = dt*this.slow;
          this.paddle(dt); for (const p in this.pow) this.pow[p] = Math.max(0,this.pow[p]-dt);
          this.pw = lerp(this.pw,this.pow.ancha > 0 ? 122 : 78,1-Math.exp(-10*dt));
          for (const b of this.br){ b.wob = Math.max(0,b.wob-dt*4); if (b.mv){ const o = b.x; b.x = b.x0+Math.sin(this.t*b.mv[1]+b.q*(b.mv[0]<8?1.4:0))*b.mv[0]; b.vx = (b.x-o)/dt } }
          for (const b of this.balls) this.ball(b,T);
          if (this.done) { this.upBits(dt); return this.ending(dt) }
          this.balls = this.balls.filter(b => b.y < 540);
          if (!this.balls.length){ this.lives--; this.lost++; this.combo = 0; for (const p in this.pow) this.pow[p] = 0; this.caps = []; h.sfx('error'); h.buzz(60); fx.shake(6); this.mood = 1.4; if (this.lives <= 0){ h.sfx('lose'); h.over({title:'Se acabaron las bolas', text:this.left()<6?`¡Solo faltaban ${this.left()}!`:'El rodillo pide revancha.', stats:[['Dibujo',MAPS[(this.level-1)%16].n],['Completado',Math.round((1-this.left()/this.total)*100)+' %'],['Mejor racha',this.best]]}); return } this.serve() }
          for (const q of this.booms) q.t -= T; for (const q of this.booms.filter(q => q.t <= 0)) if (this.br.includes(q.b)) this.smash(q.b,{vx:0,vy:-1},true); this.booms = this.booms.filter(q => q.t > 0);
          if (!this.balls.some(b => b.stuck)) this.dry += dt; if (this.dry > 8 && !this.caps.length){ this.dry = 0; const x = R(70,330); this.caps.push({k:h.pick(['laser','laser','fuego','multi']),x,x0:x,y:TOP+14,t:0}); h.sfx('flag') } // ayuda si no cae nada
          this.upCaps(dt); this.upShots(dt); this.upBits(dt); if (this.br.length && !this.left() && !this.booms.length) this.clear();
        },
        paddle(dt){
          const l = h.held.has('left'), r = h.held.has('right'), hw = this.pw/2, o = this.px; if (l||r) this.tx = null;
          if (this.tx !== null){ const d = clamp(this.tx,L+hw,RR-hw)-this.px, m = (h.demo?620:2600)*dt; this.px += clamp(d*Math.min(1,28*dt),-m,m) } else { this.kv = (this.kv||0)+clamp((r-l)*470-(this.kv||0),-4200*dt,4200*dt); this.px += this.kv*dt }
          this.px = clamp(this.px,L+hw,RR-hw); this.pv = lerp(this.pv,(this.px-o)/dt,.2); this.roll += (this.px-o); this.sq *= Math.exp(-9*dt); this.tilt = lerp(this.tilt,clamp(this.pv/3000,-.07,.07),.15); this.blink -= dt; if (this.blink < -.13) this.blink = R(1.5,4.5); this.mood = Math.max(0,this.mood-dt);
        },
        // Primer choque de un círculo que va de (x,y) a (x+dx,y+dy): rectángulo redondeado por el radio
        sweep(x,y,dx,dy,skip){
          let best = null, bt = 1.00001;
          for (const b of this.br){ if (b === skip) continue; const x0 = b.x-BR, x1 = b.x+b.w+BR, y0 = b.y-BR, y1 = b.y+b.h+BR;
            if (Math.max(x,x+dx) < x0 || Math.min(x,x+dx) > x1 || Math.max(y,y+dy) < y0 || Math.min(y,y+dy) > y1) continue;
            let tx0 = -1e9, tx1 = 1e9, ty0 = -1e9, ty1 = 1e9; if (Math.abs(dx) > 1e-9){ const a = (x0-x)/dx, c = (x1-x)/dx; tx0 = Math.min(a,c); tx1 = Math.max(a,c) } else if (x < x0 || x > x1) continue; if (Math.abs(dy) > 1e-9){ const a = (y0-y)/dy, c = (y1-y)/dy; ty0 = Math.min(a,c); ty1 = Math.max(a,c) } else if (y < y0 || y > y1) continue;
            const ti = Math.max(tx0,ty0), to = Math.min(tx1,ty1); if (ti > to || to < 0 || ti > 1 || ti < -1e-3 && ti < 0 && !(x > x0 && x < x1 && y > y0 && y < y1)) continue;
            let t = Math.max(0,ti), nx = 0, ny = 0; const hx = x+dx*t, hy = y+dy*t, cx = clamp(hx,b.x,b.x+b.w), cy = clamp(hy,b.y,b.y+b.h), ox = hx-cx, oy = hy-cy;
            if (ox && oy){ // esquina: círculo contra punto
              const fx0 = x-cx, fy0 = y-cy, A = dx*dx+dy*dy, B = fx0*dx+fy0*dy, C = fx0*fx0+fy0*fy0-BR*BR, D = B*B-A*C; if (C > 0){ if (D < 0 || B >= 0 || A === 0) continue; t = (-B-Math.sqrt(D))/A; if (t < 0 || t > 1) continue } else t = 0; const gx = x+dx*t-cx, gy = y+dy*t-cy, g = Math.hypot(gx,gy)||1; nx = gx/g; ny = gy/g }
            else if (ti >= 0){ if (tx0 > ty0) nx = -Math.sign(dx); else ny = -Math.sign(dy) }
            else { const p = [x-x0,x1-x,y-y0,y1-y], i = p.indexOf(Math.min(...p)); nx = i===0?-1:i===1?1:0; ny = i===2?-1:i===3?1:0 }
            if (t < bt && (dx*nx+dy*ny < 0 || C0(ti))){ bt = t; best = {b,t,nx,ny,inside:ti<0} } }
          return best;
          function C0(ti){ return ti < 0 }
        },
        ball(b,dt){
          b.pop = Math.min(1,b.pop+dt*6); b.sq = Math.max(0,b.sq-dt*6); b.rot += b.spin*dt; if (b.stuck){ b.at += dt; b.x = this.px+b.o*this.pw/2; b.y = PY-BR; b.tr.length = 0; if (b.sticky && b.at > 3) this.fire(); return }
          const sp = this.speed(), v = Math.hypot(b.vx,b.vy)||1; let vx = b.vx/v*sp, vy = b.vy/v*sp; b.idle += dt;
          if (b.curve){ const a = b.curve*dt, q = Math.cos(a), s = Math.sin(a); [vx,vy] = [vx*q-vy*s,vx*s+vy*q]; b.curve *= Math.exp(-1.8*dt); if (Math.abs(b.curve) < .02) b.curve = 0 }
          if (Math.abs(vy) < sp*.2){ vy = (vy < 0 ? -1 : 1)*sp*.2; vx = Math.sign(vx||1)*Math.sqrt(sp*sp-vy*vy) }
          b.vx = vx; b.vy = vy; let rem = dt, it = 0; const fire = this.pow.fuego > 0;
          while (rem > 1e-6 && it++ < 5){
            const dx = b.vx*rem, dy = b.vy*rem; let c = null; const H = this.sweep(b.x,b.y,dx,dy); let t = 1; if (H){ t = H.t; c = H }
            const w = (T,nx,ny,k) => { if (T >= 0 && T < t){ t = T; c = {k,nx,ny} } };
            if (b.vx < 0) w((L+BR-b.x)/dx,1,0,'w'); if (b.vx > 0) w((RR-BR-b.x)/dx,-1,0,'w'); if (b.vy < 0) w((TOP+BR-b.y)/dy,0,1,'w');
            b.x += dx*t; b.y += dy*t; rem *= 1-t; if (!c) break;
            if (c.k==='w'){ if (c.nx) b.vx = Math.abs(b.vx)*c.nx; else b.vy = Math.abs(b.vy); b.sq = .7; b.sa = c.nx?0:Math.PI/2; h.sfx('bounce',{pitch:.8}); fx.burst(b.x-c.nx*BR,b.y-c.ny*BR,{n:3,colors:['#fff8ea'],speed:70,shape:'dot',life:.25,size:4}); this.nudge(b); continue }
            if (c.inside){ b.x += c.nx*1.5; b.y += c.ny*1.5 } const k = c.b, pass = fire && k.k!=='#'; const dn = b.vx*c.nx+b.vy*c.ny;
            if (!pass && dn < 0){ b.vx -= 2*dn*c.nx; b.vy -= 2*dn*c.ny; b.x += c.nx*.01; b.y += c.ny*.01; b.sq = .8; b.sa = Math.atan2(c.ny,c.nx) }
            this.smash(k,b,pass); if (k.k==='#') this.nudge(b); if (this.done) return }
          b.x = clamp(b.x,L+BR,RR-BR); if (b.y < TOP+BR) b.y = TOP+BR;
          // rodillo
          const hw = this.pw/2; if (b.vy > 0 && b.y+BR >= PY && b.y < PY+9 && Math.abs(b.x-this.px) < hw+BR*.8){
            const rel = clamp((b.x-this.px)/hw,-1,1), a = clamp(rel*1.08+clamp(this.pv*.00022,-.14,.14),-1.15,1.15); b.vx = Math.sin(a)*sp; b.vy = -Math.cos(a)*sp; b.y = PY-BR; b.idle = 0; b.tch = 1; b.curve = clamp(this.pv/1100,-1,1)*.45; b.spin = 5*rel+clamp(this.pv/60,-14,14); b.sq = 1; b.sa = Math.PI/2; this.sq = 1; this.combo = 0; this.plan = null; this.hitX = rel; h.sfx('bounce',{pitch:1.1+Math.abs(rel)*.3}); h.buzz(8); fx.burst(b.x,PY,{n:5,colors:['#fff8ea','#ffe0ae'],speed:90,shape:'dot',life:.3,angle:-Math.PI/2,spread:2});
            if (this.pow.miel > 0){ b.stuck = true; b.sticky = 1; b.o = rel*.92; b.at = 0; this.wait = R(.25,.6) } }
          b.tr.push(b.x,b.y); if (b.tr.length > 28) b.tr.splice(0,2);
        },
        nudge(b){ if (b.idle > 5){ const a = (h.rnd()<.5?-1:1)*R(.12,.12+Math.min(.5,b.idle*.03)), q = Math.cos(a), s = Math.sin(a); [b.vx,b.vy] = [b.vx*q-b.vy*s,b.vx*s+b.vy*q]; if (b.idle > 12 && b.vy < 0 && h.rnd() < .4 && b.y < 300) b.vy = Math.abs(b.vy); b.idle -= .4 } },
        smash(k,b,force){
          k.wob = 1; if (k.k==='#'){ h.sfx('metal'); fx.burst(b.x||k.x,b.y||k.y,{n:5,colors:['#ffe9a8','#fff'],speed:150,life:.25,size:4}); return }
          this.dry = 0; k.hp -= force ? 9 : 1; this.combo++; this.best = Math.max(this.best,this.combo); for (const o of this.balls) o.idle = 0; if (this.combo >= 12) h.trophy('crujiente');
          const n = Math.min(this.combo-1,16), f = 392*2**((PENTA[n%5]+12*Math.floor(n/5))/12); h.tone({f,d:.16,w:'triangle',v:.2}); h.tone({f:f*2,d:.08,w:'sine',v:.08}); h.noise({f:k.hp>0?1800:3600,d:.05,v:.12});
          const cx = k.x+k.w/2, cy = k.y+k.h/2, col = COL[k.k]||'#ee4a6c';
          if (k.hp > 0){ this.score += 5; fx.burst(cx,cy,{n:6,colors:['#ffe08a','#f2b632',col],speed:130,size:5,life:.4}); return }
          this.br.splice(this.br.indexOf(k),1); const p = 10*Math.min(10,this.combo)*(k.max>1?2:1); this.score += p; if (this.combo > 2) fx.text(cx,cy,'+'+p,{size:11+Math.min(6,this.combo*.5),color:'#fff8ea',stroke:'#8a3a16',life:.6});
          fx.burst(cx,cy,{n:9,colors:[col,lighten(col,.45),darken(col,.2)],speed:170,size:6,life:.6}); if (this.bits.length < 60) for (const s of [-1,1]) this.bits.push({b:{k:k.k,hp:1,max:k.max>1?2:1},s,x:cx,y:cy,vx:s*R(30,90)+(b.vx||0)*.18,vy:-R(40,130)+(b.vy||0)*.12,r:0,w:s*R(2,7),t:0});
          for (const q of this.br){ const d = Math.hypot(q.x-k.x,q.y-k.y); if (d < 46) q.wob = Math.max(q.wob,.45) }
          if (k.k==='*'){ h.sfx('explode',{pitch:1.3}); fx.shake(6); fx.stop(35); fx.ring(cx,cy,{color:'#ffd23c',r:62,width:12}); fx.burst(cx,cy,{n:26,colors:['#ffd23c','#ee4a6c','#fff6d8','#25b0bf'],speed:300,size:7,shape:'star',life:.6}); for (const q of this.br) if (q.k!=='#' && Math.abs(q.x-k.x) < BW*1.6 && Math.abs(q.y-k.y) < BH*1.6 && !this.booms.some(o => o.b===q)) this.booms.push({b:q,t:.07+h.rnd()*.08}) }
          this.sincePow++; if (this.left() > 1 && this.caps.length < 2 && (h.rnd() < .035+this.sincePow*.011 || this.sincePow > 11)){ this.sincePow = 0; let t; do t = h.pick(BAG); while ((t==='vida' && (this.lives >= 5||h.rnd()<.4)) || this.pow[t] > 3 || (t==='multi' && this.balls.length > 5)); this.caps.push({k:t,x:clamp(cx,L+18,RR-18),y:cy,t:0,x0:cx}) }
          this.lc = this.left(); if (this.lc===0 && !this.done){ this.done = .01; this.last = {x:cx,y:cy}; fx.stop(200); fx.shake(9); fx.flash('#fffbe8',.55); fx.ring(cx,cy,{color:'#fff8ea',r:150,width:16,life:.7}); fx.ring(cx,cy,{color:col,r:90,width:12,life:.5}); fx.burst(cx,cy,{n:60,colors:Object.values(COL),speed:380,size:9,life:1.2,shape:'star'}); h.sfx('clear'); h.sfx('explode',{pitch:1.5}) }
        },
        ending(dt){ this.done += dt; this.mood = 0; for (const b of this.br) if (h.rnd() < dt*6) this.pop(b); if (this.done > .95) this.clear() },
        pop(b){ this.br.splice(this.br.indexOf(b),1); fx.burst(b.x+16,b.y+9,{n:10,colors:['#a9bac0','#e4edef'],speed:160}); h.sfx('metal',{pitch:1.4}) },
        clear(){
          const n = this.level, bonus = Math.max(0,Math.round((150-this.t)/5)*10)+(this.lost?0:300)+this.lives*50; this.score += bonus; if (n===1) h.trophy('aprendiz'); if (n>=5 && !this.lost) h.trophy('firme'); if (n===16) h.trophy('maestro');
          const s = Math.round(this.t); h.win({title:`¡Adiós, ${MAPS[(n-1)%16].n.toLowerCase()}!`, text:this.lost?'Y todavía quedan dibujos en la vitrina.':'Sin perder ni una bola.', stats:[['Tiempo',`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`],['Mejor racha',this.best],['Bolas perdidas',this.lost],['Bonus','+'+bonus]]});
        },
        upCaps(dt){ for (const c of this.caps){ c.t += dt; c.y += (60+Math.min(60,c.t*70))*dt; c.x = c.x0+Math.sin(c.t*3)*4; if (c.y > PY-12 && c.y < PY+16 && Math.abs(c.x-this.px) < this.pw/2+13){ c.dead = 1; this.take(c.k) } if (c.y > 540) c.dead = 1 } this.caps = this.caps.filter(c => !c.dead) },
        take(k){
          const P = POW[k]; h.sfx('power'); h.buzz(20); this.sq = 1; this.score += 50; fx.ring(this.px,PY+4,{color:P.col,r:64,width:8}); fx.burst(this.px,PY,{n:16,colors:[P.col,'#fff8ea','#ffd23c'],speed:210,shape:'star',size:6}); fx.text(clamp(this.px,100,300),PY-34,P.n,{size:14,color:'#fff8ea',stroke:darken(P.col,.45),life:1.1});
          if (k==='vida') this.lives = Math.min(5,this.lives+1); else if (k==='multi'){ const s = this.balls.find(b => !b.stuck)||this.balls[0], sp = this.speed(), a0 = s.stuck ? 0 : Math.atan2(s.vx,-s.vy); for (const d of [-.42,.42]){ let a = a0+d; const n = this.mk(s.x,s.y,Math.sin(a)*sp,-Math.cos(a)*sp); if (s.stuck||n.y > PY-20) n.vy = -Math.abs(n.vy); this.balls.push(n) } if (this.balls.length >= 5) h.trophy('malabar') } else { this.pow[k] = P.t; if (k==='laser') this.lt = .2 }
        },
        upShots(dt){
          if (this.pow.laser > 0){ this.lt -= dt; if (this.lt <= 0){ this.lt = .42; for (const s of [-1,1]) this.shots.push({x:this.px+s*(this.pw/2-9),y:PY-14,c:h.pick(['#ff7ba6','#25b0bf','#ffc928'])}); h.sfx('laser',{pitch:1.4}) } }
          for (const s of this.shots){ const o = s.y; s.y -= 520*dt; for (const b of this.br) if (s.x > b.x-1 && s.x < b.x+b.w+1 && s.y < b.y+b.h && o > b.y){ s.dead = 1; this.smash(b,{x:s.x,y:s.y,vx:0,vy:-200}); break } if (s.y < TOP) s.dead = 1; if (this.done) break } this.shots = this.shots.filter(s => !s.dead);
        },
        upBits(dt){ for (const b of this.bits){ b.t += dt; b.vy += 720*dt; b.x += b.vx*dt; b.y += b.vy*dt; b.r += b.w*dt } this.bits = this.bits.filter(b => b.y < 540) },
        after(dt){ this.t += dt; this.upBits(dt); this.sq *= Math.exp(-9*dt); this.blink -= dt; if (this.blink < -.13) this.blink = 3; if (this.done){ this.done += dt; for (const b of this.balls){ b.x += b.vx*dt*.4; b.y += b.vy*dt*.4; if (b.y < TOP+BR||b.y > PY-BR) b.vy *= -1; if (b.x < L+BR||b.x > RR-BR) b.vx *= -1; b.x = clamp(b.x,L+BR,RR-BR); b.y = clamp(b.y,TOP+BR,PY-BR); b.tr.length = 0 } if (h.rnd() < dt*16) fx.burst(R(30,370),TOP+6,{n:3,colors:Object.values(COL),speed:60,size:10,life:2.4,gravity:220,shape:'confetti'}) } else this.mood = 1 },

        /* ---------- Robot ---------- */
        // Sigue una bola con paredes y caramelos; devuelve dónde y cuándo baja al rodillo
        fore(x,y,vx,vy,max=5,first){
          let t = 0; for (let i=0;i<14 && t < max;i++){ let T = 1e9, nx = 0, ny = 0, hit = null; if (vx < 0){ const q = (L+BR-x)/vx; if (q < T){ T = q; nx = 1; ny = 0 } } if (vx > 0){ const q = (RR-BR-x)/vx; if (q < T){ T = q; nx = -1; ny = 0 } } if (vy < 0){ const q = (TOP+BR-y)/vy; if (q < T){ T = q; nx = 0; ny = 1 } } let land = false; if (vy > 0){ const q = (PY-BR-y)/vy; if (q < T){ T = q; land = true } }
            T = Math.max(0,T); const H = this.sweep(x,y,vx*T,vy*T); if (H && !H.inside && H.t < 1){ T *= H.t; nx = H.nx; ny = H.ny; hit = H.b; land = false }
            x += vx*T; y += vy*T; t += T; if (hit && first) return {hit,t,x,y,i}; if (land) return first ? null : {x,t}; const d = vx*nx+vy*ny; vx -= 2*d*nx; vy -= 2*d*ny; x += nx*.01; y += ny*.01; if (first && i > 5) return null }
          return first ? null : {x,t:max};
        },
        bot(dt){
          this.bt -= dt; if (this.bt > 0) return; this.bt = .06; const st = this.balls.find(b => b.stuck);
          if (st){ const q = this.aim(st), sp = this.speed(); if (st.at > this.wait){ const f = this.fore(st.x,st.y,Math.sin(q)*sp,-Math.cos(q)*sp,3,1); if ((f && f.hit.k!=='#') || st.at > this.wait+1.6) h.press('action') } }
          let b = null, bl = null; for (const o of this.balls) if (!o.stuck){ const l = this.fore(o.x,o.y,o.vx,o.vy); if (!bl || l.t < bl.t){ bl = l; b = o } }
          if (!b){ const c = this.caps[0]; this.tx = c ? c.x : 200+Math.sin(this.t*1.1)*50; return }
          if (!this.plan || this.plan.b !== b){ // elige con qué punto del rodillo darle
            this.plan = {b,o:R(-.4,.4),n:R(-3,3),ok:false} }
          if (!this.plan.ok && bl.t < .75){ this.plan.ok = true; let best = -1e9; const sp = this.speed(); for (let i=-12;i<=12;i++){ const o = i/12*.86, a = o*1.08, f = this.fore(bl.x,PY-BR,Math.sin(a)*sp,-Math.cos(a)*sp,3,1); let s = R(0,1.2)-Math.abs(o)*.5; if (f && f.hit){ s += f.hit.k==='#' ? -1 : f.hit.k==='*' ? 4 : 3; s -= f.t*.6 } else s -= 1; if (s > best){ best = s; this.plan.o = o } } }
          const hw = this.pw/2, cap = this.caps.filter(c => c.y > 200).sort((p,q) => q.y-p.y)[0]; let x = bl.x-this.plan.o*hw+this.plan.n;
          if (bl.t > 1.6){ x = lerp(this.px,bl.x,.35)+Math.sin(this.t*1.7)*14 } if (cap){ const tc = (PY-12-cap.y)/110, need = Math.abs(cap.x-bl.x)/480; if (bl.t > tc+need+.12) x = cap.x; else if (Math.abs(cap.x-bl.x) < hw*.9) x = (cap.x+bl.x)/2 }
          this.tx = clamp(x,L+hw,RR-hw);
        },

        /* ---------- Dibujo ---------- */
        draw(c){
          const W = this.W, H = this.H, X = (W-FW)/2, act = Math.floor((this.level-1)/4)%3; fx.cam.x = -X; fx.cam.y = 520-H;
          sprite(c,`brk-bg-${W}-${H}-${act}`,W,H,q => paintBG(q,W,H,act)); c.save(); c.translate(X,H-520); const t = this.t;
          for (let i=0;i<14;i++){ const k = (t*.02+i*.0713)%1, x = 40+((i*71)%320)+Math.sin(t*.5+i)*12; c.globalAlpha = Math.sin(k*Math.PI)*.55; dot(c,x,440-k*390,1+(i%3)*.6,'#fffbe8') } c.globalAlpha = 1;
          // raíles de las filas que se mueven
          let seen = {}; for (const b of this.br) if (b.mv && b.mv[0] > 8 && !seen[b.r]){ seen[b.r] = 1; box(c,L+2,b.y+7,RR-L-4,4.4,2.2,'#a85f2d'); box(c,L+2,b.y+7,RR-L-4,1.8,.9,'#f0b87c') }
          c.fillStyle = 'rgba(134,62,20,.26)'; for (const b of this.br) if (t > b.d+.3){ rr(c,b.x+3,b.y+5,b.w,b.h,5); c.fill() }
          for (const b of this.br) this.brick(c,b,t);
          for (const b of this.bits){ c.save(); c.translate(b.x,b.y); c.rotate(b.r); c.globalAlpha = clamp(1.6-b.t,0,1); c.beginPath(); if (b.s<0) poly(c,[[-17,-11],[1,-11],[-3,-3],[3,3],[-1,11],[-17,11]]); else poly(c,[[17,-11],[1,-11],[-3,-3],[3,3],[-1,11],[17,11]]); c.clip(); drawCandy(c,b.b,-16,-9.3); c.restore() }
          for (const b of this.balls) if (b.stuck) this.guide(c,b);
          for (const s of this.shots){ box(c,s.x-3,s.y-8,6,15,3,'#8a3a16'); box(c,s.x-2,s.y-7,4,12,2,s.c); box(c,s.x-1.2,s.y-6,1.5,6,.7,'#fff') }
          for (const k of this.caps) this.capsule(c,k); this.drawPaddle(c); for (const b of this.balls) this.drawBall(c,b); c.restore();
        },
        brick(c,b,t){
          const k = clamp((t-b.d)/.42,0,1); if (k <= 0) return; const e = ease.back(k), q = b.wob; c.save(); c.translate(b.x+b.w/2,b.y+b.h/2-(1-ease.out(k))*70); const s = (.4+.6*e)*(1+Math.sin(q*9)*q*.09); c.scale(s,(.4+.6*e)*(1-Math.sin(q*9)*q*.12)); if (q) c.rotate(Math.sin(q*14)*q*.05); c.globalAlpha = Math.min(1,k*3);
          drawCandy(c,b,-16,-9.3); if (b.k==='*'){ const p = .5+.5*Math.sin(t*6+b.q); c.globalAlpha *= .25+.5*p; dot(c,0,-1.9,3+p*2.4,'#fffbe8') }
          else if (b.k==='#'){ const g = (t*.35+b.q*.06)%1; if (g < .22){ c.globalAlpha = .6; const x = -15+g/.22*24; poly(c,[[x+3,-8],[x+7,-8],[x+3,5],[x-1,5]],'#fff') } } c.restore();
        },
        guide(c,b){ // trayectoria con un rebote
          const a = this.aim(b); let x = b.x, y = b.y, vx = Math.sin(a), vy = -Math.cos(a), left = 250, n = 0; const pts = []; for (let i=0;i<3 && left > 0;i++){ let T = left; let nx = 0, ny = 0; if (vx < 0 && (L+BR-x)/vx < T){ T = (L+BR-x)/vx; nx = 1; ny = 0 } if (vx > 0 && (RR-BR-x)/vx < T){ T = (RR-BR-x)/vx; nx = -1; ny = 0 } if (vy < 0 && (TOP+BR-y)/vy < T){ T = (TOP+BR-y)/vy; nx = 0; ny = 1 } const H = this.sweep(x,y,vx*T,vy*T), T1 = H?T*H.t:T; pts.push([x,y,vx,vy,T1]); if (H) break; left -= T1; x += vx*T1; y += vy*T1; if (nx) vx *= -1; if (ny) vy *= -1 }
          let s = 16+(this.t*26)%13, d0 = 0; for (const p of pts){ while (s < d0+p[4]){ const k = s-d0, f = clamp(1-s/265,0,1), px = p[0]+p[2]*k, py = p[1]+p[3]*k; dot(c,px,py,1.6+2.4*f,'#8a3a16'); dot(c,px,py,.8+1.8*f,'#fff8ea'); s += 13 } d0 += p[4] }
        },
        capsule(c,k){ // caramelo envuelto
          const P = POW[k.k], s = Math.min(1,k.t*5); c.save(); c.translate(k.x,k.y); c.rotate(Math.sin(k.t*4)*.13); c.scale(s,s); sprite(c,'brk-cap-'+k.k,52,30,q => { q.translate(26,15); const d = darken(P.col,.38), l = lighten(P.col,.35); for (const z of [-1,1]){ poly(q,[[z*11,-2],[z*23,-9],[z*20.5,0],[z*23,9],[z*11,2]],d); poly(q,[[z*11,-1.6],[z*22,-8],[z*19.6,-1],[z*11,.6]],l) } box(q,-15,-10.6,30,23,9,d); box(q,-15,-11.4,30,21,9,P.col); box(q,-10.4,-9.8,17,3.2,1.6,lighten(P.col,.6)); q.translate(0,.4); icon(q,k.k) },-26,-15); c.restore();
        },
        drawPaddle(c){
          const w = this.pw, hw = w/2, s = this.sq, fire = this.pow.fuego > 0; el(c,this.px,PY+17,hw+14,4,'rgba(12,50,52,.4)'); c.save(); c.translate(this.px,PY+7+s*2.4); c.rotate(this.tilt+(this.hitX||0)*s*.05); c.scale(1+s*.05,1-s*.2);
          for (const z of [-1,1]){ box(c,z*(hw+4)-9,-4.4,18,9,4.4,'#a3282a'); box(c,z*(hw+4)-9,-4.4,18,6,3,'#ef4438'); box(c,z*(hw+4)-6,-3.4,10,1.8,.9,'#ff9d8c') }
          box(c,-hw,-7.6,w,16.6,6,'#a45a26'); box(c,-hw,-7.6,w,13.4,6,'#f6b968'); c.save(); rr(c,-hw,-7.6,w,16.6,6); c.clip(); const p = ((this.roll*.35)%22+22)%22; for (let i=-1;i<w/22+1;i++){ const x = -hw+i*22+p; line(c,2,'rgba(164,90,38,.5)',x,10,x+7,0,x+4,-9) } box(c,-hw+3,-5.8,w-6,3,1.5,'#ffe6b8'); c.restore();
          for (const z of [-1,1]) box(c,z*(hw-7)-2,-7.6,4,16.4,1,'#c4702f');
          if (this.pow.miel > 0){ box(c,-hw+2,-9.4,w-4,5.4,2.7,'#e8980c'); for (let i=0;i<5;i++) box(c,-hw+8+i*(w-22)/4,-7,5.4,5+((i*7)%4)*2,2.7,'#e8980c'); box(c,-hw+5,-8.8,w-16,1.8,.9,'#ffe08a') }
          if (this.pow.laser > 0) for (const z of [-1,1]){ const x = z*(hw-9); poly(c,[[x-6,-6],[x+6,-6],[x+2.4,-19],[x-2.4,-19]],'#d8567f'); poly(c,[[x-6,-6],[x,-6],[x-.4,-19],[x-2.4,-19]],'#ffa3c0'); box(c,x-3,-21,6,4.6,1,'#a9bac0') }
          // cara
          let b = this.balls[0]; for (const o of this.balls) if (o.y > b.y) b = o; const dx = b?clamp((b.x-this.px)/90,-1,1):0, dy = b?clamp((b.y-PY)/160,-1,.4):0, sad = this.mood > 0, joy = this.done > 0;
          for (const z of [-1,1]){ const x = z*9; if (this.blink < 0 || joy){ if (joy){ c.beginPath(); c.arc(x,1.4,3.8,Math.PI*1.1,Math.PI*1.9); c.lineWidth = 2.2; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke() } else line(c,2.2,INK,x-3.6,.6,x+3.6,.6) } else { dot(c,x,0,5,'#fffaf0'); dot(c,x+dx*1.9,dy*1.9+.3,2.7,INK); dot(c,x+dx*1.9-.9,dy*1.9-.8,1,'#fff'); if (sad) line(c,2,INK,x-z*4,-7,x+z*4.4,-4.4) } }
          if (sad) line(c,1.8,INK,-2.6,6.4,0,4,2.6,6.4); else line(c,1.8,INK,-2.6,4.2,0,6.8+s*2,2.6,4.2); c.restore();
        },
        drawBall(c,b){
          const f = this.pow.fuego > 0, n = b.tr.length/2; for (let i=0;i<n;i++){ const k = i/n; c.globalAlpha = k*(f?.8:.5); dot(c,b.tr[i*2],b.tr[i*2+1]-(f?(1-k)*4:0),BR*(f?.4+k*.9:.25+k*.6),f?(i%3?'#ff8a1f':'#ffd23c'):'#fffaf0') } c.globalAlpha = 1; if (!b.stuck){ c.globalAlpha = .22; el(c,b.x+4,b.y+7,BR,BR*.9,'#7a3410'); c.globalAlpha = 1 }
          c.save(); c.translate(b.x,b.y); if (f){ const q = Math.atan2(b.vy,b.vx); c.save(); c.rotate(q); c.beginPath(); c.moveTo(-22-Math.sin(this.t*40)*4,0); c.quadraticCurveTo(-6,-13,6,-9); c.arc(0,0,10.6,-1,1); c.quadraticCurveTo(-6,13,-22-Math.sin(this.t*40)*4,0); c.fillStyle = '#ff6a1c'; c.fill(); dot(c,0,0,9,'#ffc928'); c.restore() }
          const s = b.pop<1?ease.back(b.pop):1, q = Math.sin(b.sq*Math.PI)*.22; c.rotate(b.sa); c.scale(s*(1-q),s*(1+q)); c.rotate(-b.sa+b.rot); sprite(c,'brk-ball',20,20,k => { k.translate(10,10); dot(k,0,0,BR+1.4,'#8a2f1c'); k.save(); k.beginPath(); k.arc(0,0,BR,0,TAU); k.clip(); k.fillStyle = '#fffaf0'; k.fillRect(-10,-10,20,20); for (let i=0;i<3;i++){ k.rotate(TAU/3); k.beginPath(); k.moveTo(0,0); k.quadraticCurveTo(5,-1,8,4); k.lineTo(3,9); k.quadraticCurveTo(3,3,0,0); k.fillStyle = ['#ef4438','#25b0bf','#ffc928'][i]; k.fill() } k.restore() },-10,-10); c.rotate(-b.rot); el(c,-2.4,-3,2.4,1.5,'rgba(255,255,255,.95)',-.6); c.restore();
        }
      };
    }
  });
})();
