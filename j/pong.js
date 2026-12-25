(() => {
  const {clamp, lerp, ease, mix, lighten, darken, alpha, text, rr, box, dot, poly, vgrad, sprite, TAU} = Arcade;
  const ell = (c,x,y,rx,ry,f,rot=0) => { c.beginPath(); c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),rot,0,TAU); c.fillStyle = f; c.fill() };
  const line = (c,pts,w,col) => { c.beginPath(); pts.forEach((p,i) => i ? c.lineTo(p[0],p[1]) : c.moveTo(p[0],p[1])); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke() };
  const hash = n => { const s = Math.sin(n*127.1+311.7)*43758.5453; return s-Math.floor(s) };
  // Mesa en coordenadas propias: x = largo (0..520), y = ancho (TOP..BOT). En vertical solo se gira el dibujo.
  const LEN = 520, TOP = 76, BOT = 336, MID = 206, BX = [38,482], R = 6.5, HALF = 30, WIN = 5, STRIP = 62;
  /* Estilo de cada rival: v velocidad de pies, err fallo de cálculo (px), lead anticipación, aim cuánto busca el ángulo,
     spin efecto, smash ganas de rematar, pow fuerza, ph tamaño de pala, zig vaivén */
  const RIV = [
    {n:'Lola Lobato', bat:'#f08a24', skin:'#f2b98d', hair:'#6a3a22', hs:'bun', top:'#f2c230', v:.95, err:15, lead:.1, aim:.25, spin:0, smash:0, pow:.94},
    {n:'Paco Siesta', bat:'#4f9e3f', skin:'#d99a6c', hair:'#2f2320', hs:'cap', top:'#4f9e3f', v:.74, err:11, lead:.55, aim:.3, spin:.2, smash:0, pow:.9},
    {n:'Nico Rizos', bat:'#8a4fc4', skin:'#8f5a3c', hair:'#2a1a18', hs:'afro', top:'#8a4fc4', v:.95, err:10, lead:.4, aim:.35, spin:1, smash:.04, pow:.97},
    {n:'Marta Muro', bat:'#1f9c93', skin:'#f6c9a4', hair:'#d8842f', hs:'braids', top:'#1f9c93', v:1, err:13, lead:.5, aim:.2, spin:.1, smash:0, pow:.93, ph:37},
    {n:'Bruno Cañón', bat:'#2d2f3a', skin:'#eab08a', hair:'#4a2e22', hs:'bald', top:'#c8372d', v:.82, err:9, lead:.6, aim:.4, spin:.2, smash:.5, pow:1.06},
    {n:'Inés Zigzag', bat:'#e0528f', skin:'#c98a5e', hair:'#1f1a26', hs:'pony', top:'#e0528f', v:1.12, err:9, lead:.5, aim:.8, spin:.4, smash:.05, pow:1, zig:1},
    {n:'Abuela Rosa', bat:'#c25fae', skin:'#f3c7a8', hair:'#e6e1ea', hs:'granny', top:'#a9509a', v:.8, err:7.5, lead:1, aim:.6, spin:.6, smash:.05, pow:.96},
    {n:'Doctor Ángulo', bat:'#e8b51e', skin:'#f0be98', hair:'#55606e', hs:'side', top:'#f4f1ea', v:.95, err:8, lead:.8, aim:1, spin:.3, smash:.12, pow:1.02},
    {n:'Vera Relámpago', bat:'#19a7d8', skin:'#a86b45', hair:'#e23a5f', hs:'spiky', top:'#23304a', v:1.3, err:9, lead:.75, aim:.6, spin:.4, smash:.2, pow:1.12},
    {n:'Maestro Kai', bat:'#8f1f28', skin:'#e3ab7c', hair:'#23202a', hs:'beard', top:'#f4efe4', v:1.15, err:7.5, lead:1, aim:.9, spin:.9, smash:.25, pow:1.06}];
  const YOU = {n:'Tú', bat:'#e2382c', skin:'#f0b58a', hair:'#3a2620', hs:'kid', top:'#2f7bff'}, TWO = {n:'Jugador 2', bat:'#f2b01e', skin:'#a86b45', hair:'#2a1a18', hs:'pony', top:'#f2b01e'};
  const rivOf = L => RIV[(L-1)%10];

  /* ---------- Retratos: cara animada, centro en 0,0 ---------- */
  function face(c, f, mood, t, look, blink){
    const hop = mood==='happy' ? -Math.abs(Math.sin(t*11))*4 : mood==='sad' ? 2.5 : Math.sin(t*2.2)*.6, tilt = mood==='happy' ? Math.sin(t*11)*.09 : mood==='sad' ? -.1 : 0, sk = f.skin, sd = darken(sk,.16), hr = f.hair, hd = darken(hr,.28), hl = lighten(hr,.18);
    c.save(); c.translate(0,hop);
    c.beginPath(); c.moveTo(-24,38); c.quadraticCurveTo(-23,18,-8,16); c.lineTo(8,16); c.quadraticCurveTo(23,18,24,38); c.fillStyle = f.top; c.fill(); c.beginPath(); c.moveTo(8,16); c.quadraticCurveTo(23,18,24,38); c.lineTo(11,38); c.fillStyle = darken(f.top,.16); c.fill();
    box(c,-5.5,9,11,11,4,sd); if (f.hs==='side'){ poly(c,[[-6,16],[0,22],[6,16],[3,30],[-3,30]],'#5aa0d8'); poly(c,[[-1.8,20],[1.8,20],[2.6,33],[-2.6,33]],'#c8372d') } if (f.hs==='beard') poly(c,[[-8,16],[0,28],[8,16],[5,16],[0,23],[-5,16]],'#23202a');
    c.save(); c.translate(0,1); c.rotate(tilt);
    // pelo por detrás
    if (f.hs==='afro'){ for (let i=0;i<9;i++){ const a = Math.PI*.92+i*Math.PI*1.16/8; dot(c,Math.cos(a)*16,-5+Math.sin(a)*15,8.5,hd) } dot(c,0,-8,18,hr); dot(c,-5,-13,11,hl) }
    if (f.hs==='bun'){ dot(c,0,-22,8,hd); dot(c,-1,-23,6.6,hr); dot(c,-3,-25,2.4,hl); box(c,-5,-18,10,3.4,1.6,'#f08a24') }
    if (f.hs==='pony'){ const w = Math.sin(t*3)*2; c.beginPath(); c.moveTo(9,-16); c.bezierCurveTo(30,-26,30,0+w,21,14+w); c.bezierCurveTo(22,2,18,-4,10,-8); c.fillStyle = hr; c.fill(); dot(c,12,-13,3.4,'#f2c230') }
    if (f.hs==='braids') for (const s of [-1,1]) for (let i=0;i<4;i++){ dot(c,s*(16+i*.8),1+i*6.2,4.6-i*.45,i%2?hr:hd); if (i===3) dot(c,s*18.4,17,2.6,'#1f9c93') }
    if (f.hs==='granny') for (let i=0;i<9;i++){ const a = Math.PI*.9+i*Math.PI*1.2/8; dot(c,Math.cos(a)*15.5,-3+Math.sin(a)*15.5,6.4,i%2?hr:hd) }
    if (f.hs==='beard'){ dot(c,0,-20,6,hr); dot(c,-1.6,-21.6,2.4,hl) }
    for (const s of [-1,1]){ dot(c,s*15,1,4,sd); dot(c,s*15,.6,2,mix(sk,'#d8604f',.35)) }
    ell(c,0,0,15.2,16.2,sd); ell(c,-.8,-.6,14.4,15.4,sk); ell(c,-6.5,-7,4.6,3,alpha('#ffffff',.16),-.5);
    ell(c,-9,5,3.4,2.3,alpha('#e8503f',mood==='tense'?.42:.24)); ell(c,9,5,3.4,2.3,alpha('#e8503f',mood==='tense'?.42:.24));
    // ojos
    const lx = clamp(look[0],-1,1)*1.5, ly = clamp(look[1],-1,1)*1.3;
    for (const s of [-1,1]){ const x = s*5.8, y = -1.5;
      if (mood==='happy'){ c.lineCap = 'round'; c.lineWidth = 2.3; c.strokeStyle = '#2b1a20'; c.beginPath(); c.arc(x,y+1.4,3.3,Math.PI*1.1,Math.PI*1.9); c.stroke() }
      else { ell(c,x,y,3.7,blink?.5:mood==='sad'?3.2:4.3,'#fff'); if (!blink) dot(c,x+lx,y+ly+(mood==='sad'?1:0),2.15,'#2b1a20'); if (!blink) dot(c,x+lx-.7,y+ly-.8,.7,'#fff') }
      const bt = mood==='sad' ? -1.6 : mood==='tense' ? 1.7 : mood==='happy' ? -.4 : .5, by = mood==='happy' ? -8.6 : -7.4; line(c,[[x-s*3.2,by+bt],[x+s*3.2,by-bt]],2.1,f.hs==='granny'?'#a79fae':hd) }
    ell(c,0,3.2,2.3,1.7,sd);
    if (mood==='happy'){ c.beginPath(); c.moveTo(-6,6.4); c.quadraticCurveTo(0,8,6,6.4); c.quadraticCurveTo(4.6,13.4,0,13.4); c.quadraticCurveTo(-4.6,13.4,-6,6.4); c.fillStyle = '#6d1a26'; c.fill(); c.beginPath(); c.moveTo(-5,6.7); c.quadraticCurveTo(0,8,5,6.7); c.lineTo(4.4,8.8); c.quadraticCurveTo(0,9.8,-4.4,8.8); c.fillStyle = '#fff'; c.fill(); ell(c,0,12,2.6,1.3,'#f2707e') }
    else { c.lineCap = 'round'; c.lineWidth = 2; c.strokeStyle = '#6d1a26'; c.beginPath(); if (mood==='sad'){ c.moveTo(-4,11); c.quadraticCurveTo(0,6.6,4,11) } else if (mood==='tense'){ c.moveTo(-4.4,9); c.lineTo(-1.5,8); c.lineTo(1.5,9.6); c.lineTo(4.4,8.4) } else { c.moveTo(-4,8); c.quadraticCurveTo(0,10.6,4,8) } c.stroke() }
    // pelo por delante
    const fringe = d => { c.beginPath(); c.moveTo(-15.6,-1); c.bezierCurveTo(-17,-21,17,-21,15.6,-1); d(); c.closePath(); c.fillStyle = hr; c.fill() };
    if (f.hs==='bun') fringe(() => { c.quadraticCurveTo(13,-10,4,-11); c.quadraticCurveTo(-10,-10,-15.6,-1) });
    if (f.hs==='pony') fringe(() => { c.quadraticCurveTo(12,-11,-3,-12); c.quadraticCurveTo(-13,-9,-15.6,-1) });
    if (f.hs==='braids') fringe(() => { c.quadraticCurveTo(10,-7,0,-13); c.quadraticCurveTo(-10,-7,-15.6,-1) });
    if (f.hs==='kid'){ fringe(() => { c.quadraticCurveTo(12,-9,8,-9); c.lineTo(4,-7); c.lineTo(1,-10); c.lineTo(-4,-7); c.lineTo(-7,-10); c.quadraticCurveTo(-13,-8,-15.6,-1) }); box(c,-15.4,-13,30.6,4.6,2,'#e2382c'); box(c,-15.4,-13,12,4.6,2,'#f4685c') }
    if (f.hs==='cap'){ c.beginPath(); c.moveTo(-16,-7); c.bezierCurveTo(-17,-24,17,-24,16,-7); c.closePath(); c.fillStyle = '#4f9e3f'; c.fill(); c.beginPath(); c.moveTo(-16,-7); c.bezierCurveTo(-17,-20,-6,-22,-4,-20); c.quadraticCurveTo(-10,-14,-9,-7); c.fillStyle = '#76bf5e'; c.fill(); box(c,-20,-9.4,33,5,2.5,'#3a7a2d'); dot(c,0,-15,3.4,'#fff6e0') }
    if (f.hs==='afro'){ box(c,-15,-13.4,30,5,2.4,'#f2c230') }
    if (f.hs==='bald'){ for (const s of [-1,1]) ell(c,s*14,-4,3,5.5,hr); ell(c,-4,-12,6,2.6,alpha('#ffffff',.35),-.2); c.fillStyle = hr; for (const s of [-1,1]){ c.beginPath(); c.moveTo(0,4.8); c.quadraticCurveTo(s*7,3,s*12,8.4); c.quadraticCurveTo(s*6,9,0,7.4); c.fill() } }
    if (f.hs==='granny'){ fringe(() => { c.quadraticCurveTo(13,-9,7,-10); c.quadraticCurveTo(0,-6,-7,-10); c.quadraticCurveTo(-13,-9,-15.6,-1) }) }
    if (f.hs==='side'){ fringe(() => { c.lineTo(13,-8); c.quadraticCurveTo(2,-7,-8,-13); c.quadraticCurveTo(-13,-9,-15.6,-1) }) }
    if (f.hs==='granny'||f.hs==='side'){ c.lineWidth = 1.9; c.strokeStyle = f.hs==='granny'?'#a02f6e':'#23304a'; for (const s of [-1,1]){ c.beginPath(); c.arc(s*5.8,-1.5,5.3,0,TAU); c.stroke() } line(c,[[-.6,-1.8],[.6,-1.8]],1.9,c.strokeStyle) }
    if (f.hs==='spiky'){ poly(c,[[-15.6,-1],[-20,-13],[-13,-12],[-14,-24],[-5,-17],[0,-28],[5,-17],[14,-24],[13,-12],[20,-13],[15.6,-1],[11,-9],[-11,-9]],hr); poly(c,[[-14,-24],[-5,-17],[0,-28],[-2,-12],[-12,-11]],hl); box(c,-15,-11.6,30,4.6,2,'#f2c230') }
    if (f.hs==='beard'){ fringe(() => { c.quadraticCurveTo(12,-12,0,-12); c.quadraticCurveTo(-12,-12,-15.6,-1) }); c.beginPath(); c.moveTo(-14.6,3); c.quadraticCurveTo(-8,5,-6,5); c.quadraticCurveTo(0,2.6,6,5); c.quadraticCurveTo(8,5,14.6,3); c.quadraticCurveTo(13,17,0,22); c.quadraticCurveTo(-13,17,-14.6,3); c.fillStyle = hr; c.fill(); ell(c,0,8.6,4.6,mood==='happy'?3.4:1.6,'#8d2a35') }
    if (mood==='tense'){ const k = (t*1.1)%1, y = -9+k*10; c.globalAlpha = 1-k; c.beginPath(); c.moveTo(16,y-5); c.quadraticCurveTo(20,y+1,16,y+2.4); c.quadraticCurveTo(12,y+1,16,y-5); c.fillStyle = '#a5e0f7'; c.fill(); c.globalAlpha = 1 }
    c.restore(); c.restore();
  }

  Arcade.add({
    id:'pong', name:'Pong', w:520, h:360, color:'#2f7bff', world:'#b9783f', levels:'libre',
    tagline:'Ping-pong a cinco puntos contra diez rivales con muy mal perder.',
    how:[['Ratón / dedo','Mover la pala'],['↑ ↓ o W S','Mover con teclado'],['Pala en movimiento','Da efecto a la bola'],['Golpe con la punta','Mate']],
    levelNames:n => rivOf(n).n+(n > 10 ? ' '+['','II','III','IV','V'][Math.min(4,Math.floor((n-1)/10))] : ''),
    options:[{id:'rival',label:'Rival',choices:[{id:'cpu',label:'CPU'},{id:'dos',label:'2 jugadores'}]}],
    trophies:[
      {id:'mate',name:'¡Mate!',desc:'Gana un punto con un mate'},
      {id:'efecto',name:'Bola con chanfle',desc:'Gana un punto con una bola con mucho efecto'},
      {id:'peloteo',name:'No la dejes caer',desc:'Llega a 20 golpes en un mismo peloteo'},
      {id:'blanco',name:'En blanco',desc:'Gana un partido 5 a 0'},
      {id:'maestro',name:'Cinturón de mesa',desc:'Vence al Maestro Kai'}],
    song:{bpm:122, swing:.1, tracks:[
      {w:'square',v:.045,lp:2400,len:.75,seq:[
        'E5 . . G5 . . E5 . D5 . E5 . B4 . . .','D5 . . E5 . . G5 . A5 - G5 . E5 . . .','C5 . . E5 . . C5 . B4 . C5 . G4 . . .','A4 . B4 . C5 . D5 . E5 - - . F#5 . . .',
        'E5 . . G5 . . E5 . D5 . E5 . B4 . . .','D5 . . E5 . . G5 . B5 - A5 . G5 . . .','C5 . D5 . E5 . G5 . A5 . G5 . E5 . D5 .','E5 - - - . . B4 . E5 . . . . . . .',
        'G5 - . G5 . . A5 . B5 - . A5 . . G5 .','A5 - . A5 . . G5 . F#5 - . D5 . . . .','G5 - . E5 . . C5 . E5 - . G5 . . . .','F#5 . G5 . F#5 . E5 . D#5 - - . B4 . . .',
        'E5 . B4 . G4 . B4 . E5 . F#5 . G5 . . .','A5 . E5 . C5 . E5 . A5 . B5 . C6 . . .','B5 . A5 . G5 . F#5 . G5 . F#5 . D#5 . B4 .','E5 - - - . . . . E5 . E5 . . . . .']},
      {w:'triangle',v:.21,len:.7,seq:[
        'E2 . . E2 . . G2 . E2 . . B2 . . D3 .','G2 . . G2 . . D3 . G2 . . D3 . . B2 .','C3 . . C3 . . G2 . C3 . . E3 . . G2 .','A2 . . A2 . . E2 . B2 . . B2 . . D#3 .',
        'E2 . . E2 . . G2 . E2 . . B2 . . D3 .','G2 . . G2 . . D3 . G2 . . D3 . . B2 .','C3 . . C3 . . G2 . D3 . . D3 . . F#2 .','E2 . . E2 . . B2 . E2 . D3 . B2 . G2 .',
        'G2 . . G2 . . D3 . G2 . . B2 . . D3 .','D3 . . D3 . . A2 . D3 . . F#3 . . A2 .','C3 . . C3 . . G2 . C3 . . E3 . . G2 .','B2 . . B2 . . F#2 . B2 . A2 . G2 . F#2 .',
        'E2 . . E2 . . B2 . E2 . . G2 . . B2 .','A2 . . A2 . . E3 . A2 . . C3 . . E3 .','B2 . . B2 . . F#2 . B2 . . B2 . . D#3 .','E2 . . E2 . . B2 . E2 . E2 . . . . .']},
      {w:'sawtooth',v:.035,len:.45,lp:1500,seq:[
        '. . G3+B3+E4 . . . G3+B3+E4 . . . G3+B3+E4 . . G3+B3+E4 . .','. . G3+B3+D4 . . . G3+B3+D4 . . . G3+B3+D4 . . G3+B3+D4 . .','. . G3+C4+E4 . . . G3+C4+E4 . . . G3+C4+E4 . . G3+C4+E4 . .','. . A3+C4+E4 . . . A3+C4+E4 . . . F#3+B3+D#4 . . F#3+B3+D#4 . .',
        '. . G3+B3+E4 . . . G3+B3+E4 . . . G3+B3+E4 . . G3+B3+E4 . .','. . G3+B3+D4 . . . G3+B3+D4 . . . G3+B3+D4 . . G3+B3+D4 . .','. . G3+C4+E4 . . . G3+C4+E4 . . . F#3+A3+D4 . . F#3+A3+D4 . .','. . G3+B3+E4 . . . G3+B3+E4 . . . G3+B3+E4 . . . . .',
        '. . G3+B3+D4 . . . G3+B3+D4 . . . G3+B3+D4 . . G3+B3+D4 . .','. . F#3+A3+D4 . . . F#3+A3+D4 . . . F#3+A3+D4 . . F#3+A3+D4 . .','. . G3+C4+E4 . . . G3+C4+E4 . . . G3+C4+E4 . . G3+C4+E4 . .','. . F#3+B3+D#4 . . . F#3+B3+D#4 . . . F#3+B3+D#4 . . F#3+B3+D#4 . .',
        '. . G3+B3+E4 . . . G3+B3+E4 . . . G3+B3+E4 . . G3+B3+E4 . .','. . A3+C4+E4 . . . A3+C4+E4 . . . A3+C4+E4 . . A3+C4+E4 . .','. . F#3+B3+D#4 . . . F#3+B3+D#4 . . . F#3+A3+D#4 . . F#3+A3+D#4 . .','. . G3+B3+E4 . . . G3+B3+E4 . G3+B3+E4 . G3+B3+E4 . . . . .']}],
      drums:{k:'x..x..x.x.....x.x..x..x.x..x....',s:'....x.......x...',h:'x.x.x.x.x.x.x.xx'}},
    demoLevel:5,
    view:a => a < .85 ? {w:320, h:Math.round(clamp(320/a,592,696))} : {w:520, h:360},
    create(h, A){
      const fx = h.fx;
      return {
        start(L, carry){
          this.two = !h.net && h.opt('rival')==='dos'; this.riv = h.net ? {...TWO,n:h.net.rival} : this.two ? TWO : rivOf(L); this.ry = MID; this.ft = 0; this.pt = [0,0]; this.shown = [0,0]; this.flip = [1,1]; this.T = 0; this.rally = 0; this.bestR = 0; this.smashes = 0; this.over = null;
          const mk = ph => ({y:MID,py:MID,v:0,tgt:null,ph,kick:0,mood:'',mt:0,key:0}); this.bat = [mk(HALF), mk(this.riv.ph||HALF)]; this.crowd = 0; this.ai = {t:0,y:MID,rel:0,err:0}; this.bo = {t:0,y:MID,rel:0,err:0,lag:0};
          this.trail = []; this.serve(h.net ? (h.net.host ? 0 : 1) : this.two ? h.ri(0,1) : 0);
        },
        /* pantalla <-> mesa */
        get por(){ return this.W < this.H },
        get offY(){ return this.por ? Math.round((this.H-592)*.5) : 0 },
        scr(x,y){ return this.por ? [y-MID+this.W/2, this.offY+STRIP+4+LEN-x] : [x,y] },
        tab(X,Y){ return this.por ? [this.offY+STRIP+4+LEN-Y, X-this.W/2+MID] : [X,Y] },
        light(k){ return this.por ? [-.85*k,.5*k] : [.5*k,.85*k] },
        serve(s){ this.phase = 'serve'; this.srv = s; this.pt0 = 1.05; this.spin = 0; this.mul = 1; this.rally = 0; this.last = -1; this.b = {x:BX[s]+(s?-20:20),y:this.bat[s].y,vx:0,vy:0,z:14,r:0}; this.bounces = []; this.trail = []; this.sp = Math.min(460,290+Math.min(this.level,12)*13)*(this.two||h.net?1.1:1); this.ai.t = this.bo.t = 0; this.ai.rel = (h.rnd()-.5)*.8 },
        flight(x0, x1, z0, list, peak){ this.fl = {x0,x1,z0,b:list,peak,k:0} },
        height(p){ const f = this.fl; if (p >= 1) return Math.max(0,15-(p-1)*120); let a = 0; const b = f.b; for (let i=0;i<=b.length;i++){ const e = i<b.length ? b[i] : 1; if (p <= e){ const q = (p-a)/(e-a), za = i===0 ? f.z0 : 0, ze = i<b.length ? 0 : 15; return za*(1-q)+ze*q+4*q*(1-q)*(i===b.length ? 7 : i===0 && b.length>1 ? 6 : f.peak) } a = e } return 0 },
        launch(){
          const s = this.srv, d = s ? -1 : 1, b = this.b, a = clamp(this.bat[s].v/420,-.55,.55)+(h.rnd()-.5)*.35; b.vx = Math.cos(a)*this.sp*d; b.vy = Math.sin(a)*this.sp; b.y = this.bat[s].y; this.phase = 'play'; this.rally = 1; this.last = s; this.bat[s].kick = 1; this.flight(b.x,BX[1-s],14,[.2,.72],24); h.sfx('bounce',{pitch:1.1}); this.ai.t = this.bo.t = 0; this.pick(1-s); if (h.net && !s) this.tell('sv') },
        /* Con un amigo: cada uno decide sus golpes y sus fallos; el campo del otro llega en espejo */
        tell(t){ const b = this.b; h.net.send(t,{y:b.y,vx:b.vx,vy:b.vy,spin:this.spin,sp:this.sp,sm:this.smash?1:0,pk:this.fl.peak,py:this.bat[0].y}) },
        onNet(t,d){
          const n = (v,m) => clamp(+v||0,-m,m), b = this.b; if (t==='y'){ this.ry = clamp(+d.y||MID,TOP,BOT); return } if (this.phase==='end') return;
          if (t==='sv' || t==='hit'){ if (t==='sv'){ if (this.phase==='point' && Math.max(...this.pt) >= WIN) return; if (this.phase!=='serve' || this.srv!==1) this.serve(1) } else if (this.phase!=='play') return;
            this.bat[1].y = this.ry = clamp(+d.py||MID,TOP,BOT); if (t==='sv') this.launch(); else { this.b.y = clamp(+d.y||MID,TOP+R,BOT-R); this.hit(1) }
            const q = this.b; q.y = clamp(+d.y||MID,TOP+R,BOT-R); q.vx = -Math.max(80,Math.abs(n(d.vx,2000))); q.vy = n(d.vy,2000); this.spin = n(d.spin,400); this.sp = clamp(+d.sp||300,200,900); this.smash = !!d.sm; this.fl.peak = clamp(+d.pk||20,4,60) }
          else if (t==='pt' && this.phase==='play'){ b.x = LEN+4; this.point(0) }
        },
        remote(dt){ const p = this.bat[1]; p.y = lerp(p.y,this.ry,1-Math.exp(-dt*26)); this.ft += dt; if (this.ft > .033){ this.ft = 0; h.net.fast('y',{y:this.bat[0].y}) } },
        pick(s){ // el que recibe decide cómo quiere golpear
          if (h.net) return;
          const r = this.riv, o = s ? this.ai : this.bo, foe = this.bat[1-s].y; const away = foe < MID ? 1 : -1;
          if (s){ const sm = h.rnd() < r.smash; o.rel = sm ? away*(.8+h.rnd()*.1) : (h.rnd() < r.aim ? away : (h.rnd()<.5?-1:1))*(h.rnd()*.62*(.35+r.aim*.65)); o.err = (h.rnd()+h.rnd()-1)*r.err*2.8*(1+this.rally*.09)*Math.max(.55,1-Math.floor((this.level-1)/10)*.2); o.lag = this.smash ? .3 : .17 }
          else { const sm = h.rnd() < .12; o.rel = sm ? away*.82 : away*(.15+h.rnd()*.45); o.err = (h.rnd()+h.rnd()-1)*20*(1+this.rally*.05); o.lag = .1+h.rnd()*.12 } o.t = 0 },
        predict(s, spin){ const b = this.b; let x = b.x, y = b.y, vy = b.vy, sp = spin?this.spin:0; const X = s ? BX[1]-18 : BX[0]+18, dt = .02; for (let i=0;i<200 && (s ? x < X : x > X);i++){ vy += sp*dt; x += b.vx*dt; y += vy*dt; if (y < TOP+R){ y = TOP+R; vy = Math.abs(vy) } if (y > BOT-R){ y = BOT-R; vy = -Math.abs(vy) } } return y },
        hit(s){
          const p = this.bat[s], b = this.b, d = s ? -1 : 1, rel = clamp((b.y-p.y)/p.ph,-1.1,1.1), r = this.riv, cpu = s===1 && !this.two && !h.net, smash = Math.abs(rel) > .74;
          this.rally++; this.bestR = Math.max(this.bestR,this.rally); this.last = s; this.sp = Math.min(640+Math.min(this.level,15)*14, this.sp*1.07); this.mul = smash ? 1.34 : cpu ? r.pow : 1;
          const a = clamp(rel,-1,1)*(smash ? .8 : .92), v = this.sp*this.mul; b.vx = Math.cos(a)*v*d; b.vy = Math.sin(a)*v; b.x = BX[s]+d*(12+R);
          let sp = clamp(p.v*.7,-300,300); if (Math.abs(sp) < 50) sp = 0; if (cpu) sp = r.spin ? (h.rnd()<.5?-1:1)*r.spin*(110+h.rnd()*150)*(h.rnd()<.25?0:1) : 0; this.spin = sp; b.vy -= sp*.22; this.smash = smash;
          this.flight(b.x,BX[1-s],15,[smash?.62:.74],smash?7:20+h.rnd()*10); p.kick = 1; const [X,Y] = this.scr(b.x,b.y), ang = Math.atan2(...(q => [q[1],q[0]])(this.por ? [b.vy,-b.vx] : [b.vx,b.vy]));
          if (smash){ this.smashes++; h.sfx('hit',{pitch:1.3}); h.sfx('laser',{pitch:.7}); fx.shake(6); fx.stop(55); fx.ring(X,Y,{color:'#ffd23e',r:46,width:9}); fx.burst(X,Y,{n:16,colors:['#ffd23e','#ff8a1f','#fff'],speed:300,size:7,shape:'star',angle:ang,spread:1.6}); if (s===0||this.two) h.buzz(30); if (s===0) fx.text(this.por?X:X+34,Y-22,'¡Mate!',{color:'#ffd23e',size:17,stroke:'#5a2410'}) }
          else { h.sfx('bounce',{pitch:.95+Math.min(20,this.rally)*.035}); h.noise({f:2600,d:.03,v:.14}); fx.burst(X,Y,{n:5,colors:['#fff','#ffe9b8'],speed:130,size:4,shape:'dot',angle:ang,spread:1.4,life:.3}) }
          if (this.rally===20 && !this.two) h.trophy('peloteo'); if (this.rally%10===0){ h.sfx('coin'); this.crowd = 1; fx.text(this.W/2,this.por?this.offY+92:100,`¡${this.rally} golpes!`,{color:'#fff',size:16,stroke:'#143a86',life:1.1}) }
          this.ai.t = this.bo.t = 0; this.pick(1-s); if (h.net && !s) this.tell('hit');
        },
        point(s){
          if (h.net && s===1) h.net.send('pt',{});
          this.pt[s]++; this.loser = 1-s; this.flip[s] = 0; this.phase = 'point'; this.pt0 = this.pt[s] >= WIN ? 1.25 : .95; this.crowd = 1.3; this.bat[s].mood = 'happy'; this.bat[1-s].mood = 'sad'; this.bat[0].mt = this.bat[1].mt = 1.9;
          const own = s===0 || this.two; h.sfx(own?'coin':'error'); h.noise({f:1500,to:900,d:.7,v:own?.12:.06});
          if (!this.two && s===0){ const bonus = Math.floor(this.rally/4)*2+(this.smash&&this.last===0?5:0); this.score += 10+bonus; if (this.last===0){ if (this.smash) h.trophy('mate'); if (Math.abs(this.spin) > 110) h.trophy('efecto') } const [X,Y] = this.scr(420,MID); fx.text(X,Y,'+'+(10+bonus),{color:'#ffd23e',size:20,stroke:'#143a86'}) }
          const [X,Y] = this.scr(s?6:514,clamp(this.b.y,TOP+10,BOT-10)); fx.burst(X,Y,{n:16,colors:['#ffd23e','#fff',this.two?'#f2b01e':'#2f7bff','#e2382c'],shape:'confetti',speed:210,size:7,life:.9});
        },
        finish(){
          const [a,b] = this.pt, w = a > b, L = this.level, st = [['Marcador',`${a} – ${b}`],['Peloteo más largo',this.bestR],['Mates',this.smashes]]; this.phase = 'end';
          if (h.net){ h.sfx(w?'win':'lose'); if (w) fx.burst(this.W/2,this.H*.3,{n:60,colors:['#ffd23e','#2f7bff','#e2382c','#fff'],shape:'confetti',speed:380,size:9,life:1.6}); h.over({title:w?'¡Has ganado!':`Gana ${this.riv.n}`,stats:st,win:w}); return }
          if (this.two){ h.sfx('win'); h.over({title:w?'Gana el jugador 1':'Gana el jugador 2',text:'¿La revancha?',stats:st}); return }
          if (w){ this.score += 50*L+(b?0:50); if (!b) h.trophy('blanco'); if (L >= 10) h.trophy('maestro'); fx.burst(this.W/2,this.H*.3,{n:60,colors:['#ffd23e','#2f7bff','#e2382c','#fff'],shape:'confetti',speed:380,size:9,life:1.6}); h.win({title:`Has ganado a ${this.riv.n}`,text:b?'Partido reñido. El siguiente ya está calentando.':'¡En blanco! Ni un punto le has dejado.',stats:st}) }
          else { h.sfx('lose'); h.over({title:`Gana ${this.riv.n}`,text:'Pide la revancha: ya conoces su juego.',stats:st}) }
        },
        pointer(e){ if (e.type!=='move' && e.type!=='down') return; const [x,y] = this.tab(e.x,e.y), s = this.two && x > LEN/2 ? 1 : 0; this.bat[s].tgt = y },
        input(a){ if (a==='action' && this.phase==='serve' && (this.srv===0||this.two)) this.pt0 = Math.min(this.pt0,.12) },
        control(dt){
          const H = h.held, up2 = H.has('up2'), dn2 = H.has('down2'), up = H.has('up')||(!this.two&&H.has('left')), dn = H.has('down')||(!this.two&&H.has('right'));
          const k0 = this.two ? (dn2?1:0)-(up2?1:0) : (dn?1:0)-(up?1:0), k1 = this.two ? (H.has('down1')?1:0)-(H.has('up1')?1:0) : 0;
          [k0,k1].forEach((k,i) => { const p = this.bat[i]; if (k){ p.tgt = null; p.key = lerp(p.key,k*470,Math.min(1,dt*22)) } else p.key = lerp(p.key,0,Math.min(1,dt*30)); p.y += p.key*dt; if (p.tgt !== null && !k){ const d = p.tgt-p.y; p.y += clamp(d*Math.min(1,dt*28),-1500*dt,1500*dt) } });
        },
        cpu(dt){
          const r = this.riv, o = this.ai, p = this.bat[1], b = this.b, L = this.level; let ty;
          if (this.phase==='play' && b.vx > 0){ o.t += dt; if (o.t < o.lag) return; const pr = this.predict(1,r.lead > .7); const near = clamp((b.x-120)/300,0,1), lead = Math.max(r.lead,near*.5+r.lead*.5); ty = lerp(b.y,pr,lead)+o.err-o.rel*p.ph }
          else if (this.phase==='serve' && this.srv===1) ty = MID+Math.sin(this.T*2+L)*50;
          else ty = r.zig ? MID+Math.sin(this.T*4.2)*66 : MID+(this.bat[0].y-MID)*.15;
          const cs = Math.min(640,(135+Math.min(L,20)*24))*r.v*dt; p.y += clamp((ty-p.y)*Math.min(1,dt*14),-cs,cs);
        },
        bot(dt){
          const o = this.bo, p = this.bat[0], b = this.b; let ty;
          if (this.phase==='play' && b.vx < 0){ o.t += dt; if (o.t < o.lag) return; const pr = this.predict(0,true); ty = pr+o.err-o.rel*p.ph } else if (this.phase==='serve' && this.srv===0) ty = MID+Math.sin(this.T*2.6)*60; else ty = MID+(this.bat[1].y-MID)*.2+Math.sin(this.T*2)*8;
          p.y += clamp((ty-p.y)*dt*11,-560*dt,560*dt); p.tgt = null;
        },
        anim(dt){
          this.T += dt; this.crowd = Math.max(0,this.crowd-dt*.8);
          for (const i of [0,1]){ const p = this.bat[i]; p.kick = Math.max(0,p.kick-dt*6); p.mt = Math.max(0,p.mt-dt); if (!p.mt && this.phase!=='end') p.mood = this.rally >= 9 || (this.pt[1-i]===WIN-1 && this.pt[i] < WIN-1) ? 'tense' : ''; this.flip[i] = Math.min(1,this.flip[i]+dt*2.6); if (this.flip[i] > .5) this.shown[i] = this.pt[i] }
        },
        update(dt){
          this.anim(dt); if (!h.demo) this.control(dt); if (h.net) this.remote(dt); else if (!this.two) this.cpu(dt);
          for (const p of this.bat){ p.y = clamp(p.y,TOP+p.ph*.72,BOT-p.ph*.72); p.v = lerp(p.v,(p.y-p.py)/dt,Math.min(1,dt*24)); p.py = p.y }
          const b = this.b;
          if (this.phase==='serve'){ this.pt0 -= dt; if (h.net && this.srv) this.pt0 = Math.max(.02,this.pt0); const k = clamp(1-this.pt0/.55,0,1); b.y = this.bat[this.srv].y; b.z = 14+Math.sin(k*Math.PI)*34; b.r += dt*3; if (this.pt0 <= 0) this.launch(); return }
          if (this.phase==='end') return;
          this.spin *= Math.exp(-.35*dt); b.vy += this.spin*dt; const mx = Math.abs(b.vx)*1.35; b.vy = clamp(b.vy,-mx,mx); const px = b.x; b.x += b.vx*dt; b.y += b.vy*dt; if (h.net && this.phase==='play' && b.vx > 0 && b.x > BX[1]-12-R){ b.x = BX[1]-12-R; b.y -= b.vy*dt } b.r += (4+this.spin*.12)*dt;
          const f = this.fl, p = (b.x-f.x0)/(f.x1-f.x0); b.z = this.height(p); while (f.k < f.b.length && p >= f.b[f.k]){ f.k++; h.sfx('tick',{pitch:.55}); h.tone({f:900,to:600,d:.04,w:'sine',v:.16}); const [X,Y] = this.scr(b.x,b.y); fx.ring(X,Y,{color:'#dcebff',r:13,width:3,life:.28}) }
          if (this.phase==='play'){
            if (b.y < TOP+R || b.y > BOT-R){ b.y = clamp(b.y,TOP+R,BOT-R); b.vy = (b.y < MID?1:-1)*Math.abs(b.vy)*.98; this.spin *= .5; h.sfx('bounce',{pitch:.7}); const [X,Y] = this.scr(b.x,b.y+(b.y<MID?-R:R)); fx.burst(X,Y,{n:5,colors:['#ffe2ae','#fff'],speed:90,size:4,shape:'dot',life:.3}) }
            for (const s of h.net ? [0] : [0,1]){ const q = this.bat[s], d = s ? 1 : -1, cx = BX[s]-d*(12+R); if (b.vx*d > 0 && (b.x-cx)*d >= 0 && (px-cx)*d < 14 && (b.x-BX[s])*d < 12 && Math.abs(b.y-q.y) < q.ph+R*.8){ this.hit(s); break } }
            if (this.phase==='play' && b.x < -8) this.point(1); else if (this.phase==='play' && b.x > LEN+8) this.point(0);
            this.tt = (this.tt||0)+dt; if (this.tt > .012){ this.tt = 0; this.trail.push([b.x,b.y,b.z]); if (this.trail.length > 14) this.trail.shift() }
          } else { this.pt0 -= dt; if (this.trail.length) this.trail.shift(); if (this.pt0 <= 0){ if (Math.max(...this.pt) >= WIN) this.finish(); else this.serve(this.loser) } }
        },
        after(dt){ this.anim(dt); for (const i of [0,1]) this.bat[i].mood = (this.pt[i] >= WIN) ? 'happy' : 'sad'; if (this.pt[0] >= WIN || this.two) this.crowd = 1 },
        hud(){ if (h.net) return [{k:'Tú',v:this.pt[0]},{k:this.riv.n,v:this.pt[1]},{k:'Peloteo',v:this.rally}]; return [{k:'Marcador',v:`${this.pt[0]} – ${this.pt[1]}`},{k:'Peloteo',v:this.rally}] },

        /* ---------- Dibujo ---------- */
        hall(c){ // suelo, mesa y vallas (coordenadas de mesa)
          const [lx,ly] = this.light(1); c.fillStyle = '#d99a58'; c.fillRect(-80,-60,700,560);
          for (let r=0;r<34;r++){ const y = -60+r*15; for (let k=0;k<10;k++){ const x = -120+k*84+(r%3)*28, v = hash(r*13+k); c.fillStyle = v<.33?'#d29150':v<.66?'#e0a463':'#dc9d5b'; c.fillRect(x,y,83,14.2); if (v>.8) { c.fillStyle = alpha('#b8733a',.25); c.fillRect(x+12,y+5,46,1.2) } } }
          c.lineWidth = 5; c.strokeStyle = alpha('#fff6e2',.5); c.strokeRect(12,48,496,316); c.beginPath(); c.arc(LEN/2,MID,196,0,TAU); c.stroke();
          rr(c,46+lx*13,TOP-6+ly*13,428,BOT-TOP+12,8); c.fillStyle = alpha('#5a2c10',.38); c.fill();
          // tablero
          const x0 = 52, w = LEN-104; box(c,x0-5,TOP-5,w+10,BOT-TOP+10,5,'#123a8c'); const g = c.createLinearGradient(x0,TOP,x0+w*.7,BOT); g.addColorStop(0,'#4189ff'); g.addColorStop(.55,'#2f7bff'); g.addColorStop(1,'#2468e0'); c.fillStyle = g; c.fillRect(x0,TOP,w,BOT-TOP);
          c.save(); c.beginPath(); c.rect(x0,TOP,w,BOT-TOP); c.clip(); c.fillStyle = alpha('#ffffff',.055); for (const [a,q] of [[90,46],[158,18],[330,60]]) poly(c,[[a,TOP],[a+q,TOP],[a+q-110,BOT],[a-110,BOT]],alpha('#ffffff',.06)); c.restore();
          c.fillStyle = '#f7fbff'; c.fillRect(x0,TOP,4,BOT-TOP); c.fillRect(x0+w-4,TOP,4,BOT-TOP); c.fillRect(x0,TOP,w,4); c.fillRect(x0,BOT-4,w,4); c.fillStyle = alpha('#f7fbff',.8); c.fillRect(x0,MID-1,w,2);
          // bandas laterales acolchadas
          for (const y of [TOP-14,BOT+2]){ box(c,42+lx*3,y+ly*3,LEN-84,12,5,alpha('#4a220c',.4)); box(c,42,y,LEN-84,12,5,'#a5281f'); box(c,42,y,LEN-84,this.por?12:8.5,5,'#e2483a'); box(c,48,y+2,LEN-96,2.4,1.2,'#ff8674'); for (let i=1;i<6;i++){ c.fillStyle = alpha('#7a1712',.5); c.fillRect(42+i*(LEN-84)/6,y,1.6,12) } }
        },
        net(c){ const [lx,ly] = this.light(1), y0 = TOP-19, hh = BOT-TOP+38, x = LEN/2; c.fillStyle = alpha('#0b2a6b',.34); poly(c,[[x,y0+4],[x+lx*20,y0+4+ly*20],[x+lx*20,y0+hh-4+ly*20],[x,y0+hh-4]],alpha('#0b2a6b',.32));
          box(c,x-4,y0,8,hh,2,'#1c2b45'); c.fillStyle = alpha('#ffffff',.35); for (let y=y0+5;y<y0+hh-4;y+=5) c.fillRect(x-3,y,6,1); box(c,x-2.4,y0,4.8,hh,2,'#ffffff'); c.fillStyle = '#c9d6ea'; c.fillRect(x+.8,y0+2,1.6,hh-4); for (const y of [y0-3,y0+hh-5]){ box(c,x-6,y,12,8,3,'#2c3a52'); box(c,x-6,y,7,4,2,'#5c6c88') } },
        paddle(c,s){
          const p = this.bat[s], col = s ? this.riv.bat : YOU.bat, d = s ? 1 : -1, [lx,ly] = this.light(1), tilt = clamp(p.v/900,-.32,.32)*d*-1, k = p.kick, x = BX[s]-d*Math.sin(k*Math.PI)*9, sc = p.ph/HALF;
          const shape = fn => { c.beginPath(); c.ellipse(0,0,13,p.ph+1,0,0,TAU); fn && fn() };
          c.save(); c.translate(x+lx*9,p.y+ly*9); c.rotate(tilt); shape(); c.fillStyle = alpha('#3a1c08',.32); c.fill(); box(c,d>0?8:-38,-5,30,10,4,alpha('#3a1c08',.32)); c.restore();
          c.save(); c.translate(x,p.y); c.rotate(tilt);
          box(c,d>0?6:-38,-5.5,32,11,4.5,'#8a5426'); box(c,d>0?6:-38,-5.5,32,6.5,4,'#c98a4a'); for (let i=0;i<3;i++){ c.fillStyle = alpha('#5a3010',.4); c.fillRect(d*(20+i*5)-(d>0?0:1.4),-5.5,1.5,11) }
          shape(); c.fillStyle = '#a56a34'; c.fill(); c.beginPath(); c.ellipse(-.8,-.8,12,p.ph,0,0,TAU); c.fillStyle = '#e8bb7c'; c.fill();
          c.save(); c.beginPath(); c.ellipse(0,0,10.2,p.ph-2.4,0,0,TAU); c.clip(); c.fillStyle = darken(col,.2); c.fillRect(-20,-60,40,120); ell(c,-2.2,-3,10,p.ph-3,col); ell(c,-4.5,-p.ph*.4,3.6,p.ph*.36,lighten(col,.3),.08); c.fillStyle = '#d9a25c'; c.fillRect(d>0?6.4:-11,-20,5,40); if (k > .3){ c.globalAlpha = k*.6; c.fillStyle = '#fff'; c.fillRect(-20,-60,40,120) } c.restore(); c.restore();
        },
        ball(c){
          const b = this.b, z = b.z, [lx,ly] = this.light(1), lift = this.por ? [z*.45,0] : [0,-z*.45], r = R*(1+z/62), hot = this.smash && this.phase==='play' && this.last >= 0 && this.rally > 1, cur = Math.abs(this.spin) > 60;
          ell(c,b.x+lx*(3+z*.55),b.y+ly*(3+z*.55),r*(1-z*.004),r*.94,alpha('#071d4d',clamp(.44-z*.005,.16,.44)));
          const n = this.trail.length; this.trail.forEach((q,i) => { const k = i/n; const o = this.por ? [q[2]*.45,0] : [0,-q[2]*.45]; c.globalAlpha = k*(hot?.9:cur?.45:.22); dot(c,q[0]+o[0],q[1]+o[1],R*(.25+k*.8),hot?(i%2?'#ff8a1f':'#ffd23e'):cur?'#9ff0ff':'#ffffff') }); c.globalAlpha = 1;
          c.save(); c.translate(b.x+lift[0],b.y+lift[1]); const sp = Math.hypot(b.vx,b.vy)||1, st = this.phase==='play' ? clamp(sp/3800,0,.2) : 0, a = Math.atan2(b.vy,b.vx); c.rotate(a); c.scale(1+st,1-st*.7); c.rotate(-a); dot(c,0,0,r+.9,'#c4701a'); dot(c,0,0,r,'#ffb03a'); const q = this.por ? [r*.22,-r*.22] : [-r*.22,-r*.26]; dot(c,q[0],q[1],r*.72,'#ffcf6e'); dot(c,q[0]*1.7,q[1]*1.7,r*.26,'#fffbe8'); c.rotate(b.r); c.lineWidth = 1; c.strokeStyle = alpha('#b5611a',.55); c.beginPath(); c.arc(r*1.05,0,r*.95,Math.PI*.78,Math.PI*1.22); c.stroke(); c.restore();
        },
        stand(c){ // grada, marcador y retratos (pantalla)
          const W = this.W, T = this.T, y0 = 0, oy = this.offY; c.save(); c.translate(0,0); const SH = STRIP+oy;
          sprite(c,`pong-wall${W}-${SH}`,W+20,SH+10,q => { q.translate(10,10); q.fillStyle = '#1d3f73'; q.fillRect(-10,-10,W+20,SH+20); for (let i=0;i<4+oy/20;i++){ const y = SH-14-i*17; q.fillStyle = i%2?'#24508c':'#2a5a9b'; q.fillRect(-10,y,W+20,17); q.fillStyle = alpha('#0d2448',.4); q.fillRect(-10,y+13,W+20,4) } },-10,-10);
          const cols = ['#f2c230','#e2584a','#57b87c','#f4efe4','#e88ab4','#6fc0e8','#f08a24'], sk = ['#f2c09a','#c98a5e','#8f5a3c','#e8ae84'];
          for (let r=0;r<2+Math.floor(oy/17);r++){ const y = SH-46-Math.floor(oy/17)*17+r*17; for (let i=0;i<W/19+1;i++){ const n = r*31+i, x = i*19+(r%2)*9; if (hash(n) < .12) continue; const j = this.crowd > 0 ? -Math.abs(Math.sin(T*9+hash(n+9)*6))*6*Math.min(1,this.crowd*1.6) : Math.sin(T*1.6+n)*.5, co = cols[Math.floor(hash(n+3)*7)], s = sk[Math.floor(hash(n+5)*4)]; const tw = clamp((this.scr(this.b.x,this.b.y)[0]-x)/200,-1,1)*1.6;
            box(c,x-7,y+6+j,14,13,5,darken(co,.12)); if (this.crowd > .35 && hash(n+2) > .5) line(c,[[x-5,y+8+j],[x-9,y-4+j]],3,s), line(c,[[x+5,y+8+j],[x+9,y-4+j]],3,s); dot(c,x,y+j,5.6,s); c.beginPath(); c.arc(x-tw*.3,y-1+j,6,Math.PI*1.02,Math.PI*1.98); c.fillStyle = ['#3a2620','#6a3a22','#23202a','#d8a24a'][Math.floor(hash(n+7)*4)]; c.fill(); c.fillStyle = '#2b1a20'; c.fillRect(x-2.8+tw,y+j,1.5,1.9); c.fillRect(x+1.4+tw,y+j,1.5,1.9) } }
          c.fillStyle = '#12305c'; c.fillRect(-10,SH-11,W+20,11); c.fillStyle = '#ffd23e'; c.fillRect(-10,SH-11,W+20,2.4);
          // retratos
          const by = SH-57; [[7,YOU,0],[W-59,this.riv,1]].forEach(([x,f,s]) => { const m = this.bat[s].mood; box(c,x+1,by+3,52,52,12,alpha('#04122b',.45)); box(c,x,by,52,52,12,'#fff6e2'); c.save(); rr(c,x+3,by+3,46,46,9.5); c.clip(); const bg = m==='happy' ? '#ffd86b' : m==='sad' ? '#8fa6bd' : mix(s?this.riv.bat:'#2f7bff','#ffffff',.55); c.fillStyle = bg; c.fillRect(x,by,52,52); if (m==='happy'){ c.save(); c.translate(x+26,by+28); c.rotate(T*.8); for (let i=0;i<8;i++){ c.rotate(TAU/8); poly(c,[[0,0],[50,-9],[50,9]],alpha('#ffffff',.4)) } c.restore() } c.translate(x+26,by+30); c.scale(.9,.9); const bs = this.scr(this.b.x,this.b.y); face(c,f,m,T+s,[(bs[0]-x-26)/140,(bs[1]-by-20)/140],(T+s*1.3)%3.1<.11); c.restore();  });
          // marcador de fichas
          const cx = W/2, cy = SH-57; box(c,cx-49,cy+3,100,51,8,alpha('#04122b',.45)); box(c,cx-50,cy,100,51,8,'#5f361d'); box(c,cx-50,cy,100,48,8,'#8a5530'); box(c,cx-46,cy+3,92,3,1.5,'#b57a4a');
          for (const s of [0,1]){ const x = cx+(s?6:-44), f = this.flip[s], k = f < .5 ? 1-f*2 : ease.out(f*2-1), v = this.shown[s]; box(c,x,cy+8,38,29,4,'#d8cdb8'); c.save(); c.translate(x+19,cy+22.5); c.scale(1,Math.max(.04,k)); box(c,-19,-14.5,38,28,4,'#fffaf0'); box(c,-19,-14.5,38,5,3,s?this.riv.bat:YOU.bat); text(c,String(v),0,3,{size:19,color:'#23304a'}); c.restore(); }
          for (let i=0;i<9;i++) dot(c,cx-32+i*8,cy+43,2.5,i < Math.min(9,Math.floor(this.rally/2)) ? (i>5?'#ff7a4a':'#ffd23e') : alpha('#2b1408',.45));
          c.restore();
        },
        draw(c){
          const W = this.W, H = this.H;
          c.save(); sprite(c,`pong-hall${W}-${H}`,W+20,H+20,q => { q.translate(10,10); if (this.por){ q.translate(W/2-MID,this.offY+STRIP+4+LEN); q.rotate(-Math.PI/2) } this.hall(q) },-10,-10);
          const tb = () => { if (this.por){ c.translate(W/2-MID,this.offY+STRIP+4+LEN); c.rotate(-Math.PI/2) } };
          c.save(); tb(); const over = this.b.x < BX[0]-8 || this.b.x > BX[1]+8; if (over) this.ball(c); if (!over && this.b.z < 9){ this.ball(c); this.net(c) } else this.net(c); this.paddle(c,0); this.paddle(c,1); if (!over && this.b.z >= 9) this.ball(c); c.restore();
          this.stand(c); c.restore();
        }
      };
    }
  });
})();
