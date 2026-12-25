(() => {
  const {clamp, lerp, ease, mix, lighten, darken, alpha, text, rr, box, dot, poly, vgrad, sprite, TAU} = Arcade;
  const ell = (c,x,y,rx,ry,f,rot=0) => { c.beginPath(); c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),rot,0,TAU); c.fillStyle = f; c.fill() };
  const line = (c,pts,w,col) => { c.beginPath(); pts.forEach((p,i) => i ? c.lineTo(p[0],p[1]) : c.moveTo(p[0],p[1])); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke() };
  const hash = n => { const s = Math.sin(n*97.1+23.7)*43758.5453; return s-Math.floor(s) };
  /* Mesa en coordenadas propias: x 0..LX (largo), y 0..LY (ancho). En vertical solo gira el dibujo. */
  const LX = 480, LY = 240, R = 9, VMAX = 1080, ROLL = 70, DRAG = .55, INK = '#2b1826';
  const POCK = [[-1,-1,15],[LX/2,-8,14],[LX+1,-1,15],[-1,LY+1,15],[LX/2,LY+8,14],[LX+1,LY+1,15]], AIM = [[5,5],[LX/2,1],[LX-5,5],[5,LY-5],[LX/2,LY-1],[LX-5,LY-5]];
  const JAW = [21,LX/2-17,LX/2+17,LX-21].flatMap(x => [[x,-3],[x,LY+3]]).concat([21,LY-21].flatMap(y => [[-3,y],[LX+3,y]]));
  const COL = ['#fffaf0','#ffc52e','#2f78e0','#e63f36','#7a45c8','#ff8426','#12a37c','#a02f3f','#26202c'], ballCol = n => COL[n > 8 ? n-8 : n];

  /* ---------- Física pura (la usan la partida, la CPU y el generador de retos) ---------- */
  function tick(B, ev){
    let vm = 0; for (const b of B) if (!b.in){ const v = b.vx*b.vx+b.vy*b.vy; if (v > vm) vm = v } if (!vm) return false; const n = Math.max(1,Math.ceil(Math.sqrt(vm)/120/2.2)), dt = 1/120/n;
    for (let k=0;k<n;k++){
      for (const b of B){ if (b.in || !(b.vx||b.vy)) continue; b.x += b.vx*dt; b.y += b.vy*dt;
        for (let i=0;i<6;i++){ const p = POCK[i], dx = b.x-p[0], dy = b.y-p[1]; if (dx*dx+dy*dy < p[2]*p[2] || b.x < -9 && i%3===0 && (i<3)===(b.y<LY/2) || b.x > LX+9 && i%3===2 && (i<3)===(b.y<LY/2)){ b.in = i+1; b.ft = 0; b.fx = b.x; b.fy = b.y; ev.pots.push(b); if (ev.pot) ev.pot(b,i); b.pvx = b.vx; b.pvy = b.vy; b.vx = b.vy = 0; break } }
        if (b.in) continue; let hit = 0;
        const top = b.x > 21 && b.x < LX/2-17 || b.x > LX/2+17 && b.x < LX-21, side = b.y > 21 && b.y < LY-21;
        if (top){ if (b.y < R && b.vy < 0){ hit = -b.vy; b.y = R; b.vy *= -.82; b.vx *= .985 } else if (b.y > LY-R && b.vy > 0){ hit = b.vy; b.y = LY-R; b.vy *= -.82; b.vx *= .985 } }
        if (side){ if (b.x < R && b.vx < 0){ hit = -b.vx; b.x = R; b.vx *= -.82; b.vy *= .985 } else if (b.x > LX-R && b.vx > 0){ hit = b.vx; b.x = LX-R; b.vx *= -.82; b.vy *= .985 } }
        if (b.x < 40 || b.x > LX-40 || Math.abs(b.x-LX/2) < 34) for (const j of JAW){ const dx = b.x-j[0], dy = b.y-j[1], d2 = dx*dx+dy*dy; if (d2 < (R+3)**2 && d2 > 0){ const d = Math.sqrt(d2), nx = dx/d, ny = dy/d, v = b.vx*nx+b.vy*ny; b.x = j[0]+nx*(R+3); b.y = j[1]+ny*(R+3); if (v < 0){ b.vx -= 1.72*v*nx; b.vy -= 1.72*v*ny; hit = -v } } }
        if (hit > 12 && ev.rail) ev.rail(b,hit);
      }
      for (let i=0;i<B.length;i++){ const a = B[i]; if (a.in) continue; for (let j=i+1;j<B.length;j++){ const b = B[j]; if (b.in || !(a.vx||a.vy||b.vx||b.vy)) continue; const dx = b.x-a.x; if (dx > 2*R || dx < -2*R) continue; const dy = b.y-a.y, d2 = dx*dx+dy*dy; if (d2 >= 4*R*R || d2===0) continue;
        const d = Math.sqrt(d2), nx = dx/d, ny = dy/d, q = (2*R-d)/2; a.x -= nx*q; a.y -= ny*q; b.x += nx*q; b.y += ny*q; const v = (a.vx-b.vx)*nx+(a.vy-b.vy)*ny; if (v <= 0) continue; const m = v*.975; a.vx -= m*nx; a.vy -= m*ny; b.vx += m*nx; b.vy += m*ny; if (ev.first===null && (a.n===0||b.n===0)) ev.first = a.n===0 ? b.n : a.n; if (ev.hit) ev.hit(a,b,v) } }
      for (const b of B){ if (b.in) continue; const v = Math.hypot(b.vx,b.vy); if (!v) continue; const w = v-(ROLL+DRAG*v)*dt; if (w < 3){ b.vx = b.vy = 0 } else { b.vx *= w/v; b.vy *= w/v } }
    }
    return B.some(b => !b.in && (b.vx||b.vy));
  }
  const copy = B => B.filter(b => !b.in).map(b => ({n:b.n,x:b.x,y:b.y,vx:0,vy:0,in:0}));
  function trial(B, a, v){ const Q = copy(B), ev = {first:null,pots:[]}, w = Q.find(b => !b.n); w.vx = Math.cos(a)*v; w.vy = Math.sin(a)*v; let n = 0; while (tick(Q,ev) && n++ < 1100); return {B:Q, first:ev.first, pots:ev.pots.map(b => b.n)} }
  const need = (d, end) => { let v = end; for (let s=0;s<d;s+=4) v += (ROLL+DRAG*v)/v*4; return v }; // velocidad inicial para llegar a distancia d con velocidad end
  const segd = (x1,y1,x2,y2,px,py) => { const dx = x2-x1, dy = y2-y1, l = dx*dx+dy*dy||1, t = clamp(((px-x1)*dx+(py-y1)*dy)/l,0,1); return Math.hypot(x1+dx*t-px,y1+dy*t-py) };
  // Tiros directos posibles, del más fácil al más difícil
  function shots(B, legal){
    const w = B.find(b => !b.n && !b.in), out = []; if (!w) return out; for (const t of B){ if (t.in || !t.n || !legal(t.n)) continue; for (let i=0;i<6;i++){ const [px,py] = AIM[i], dx = px-t.x, dy = py-t.y, d = Math.hypot(dx,dy)||1, nx = dx/d, ny = dy/d; if (i%3===1 && Math.abs(ny) < .5) continue; const gx = t.x-nx*2*R, gy = t.y-ny*2*R; if (gx < R-1||gx > LX-R+1||gy < R-1||gy > LY-R+1) continue; const cx = gx-w.x, cy = gy-w.y, e = Math.hypot(cx,cy)||1, cos = (cx*nx+cy*ny)/e; if (cos < .22) continue;
      if (B.some(b => !b.in && b!==t && b!==w && (segd(w.x,w.y,gx,gy,b.x,b.y) < 2*R-.4 || segd(t.x,t.y,px,py,b.x,b.y) < 2*R-.4))) continue; const tol = 8/d*2*R*cos/Math.max(e,14), v = clamp(need(e,need(d,150)/(cos*.975)),200,VMAX); out.push({n:t.n,a:Math.atan2(cy,cx),v,tol:tol*(i%3===1 ? .8 : 1)}) } }
    return out.sort((a,b) => b.tol-a.tol);
  }

  /* Retos: [golpes que necesita la solución comprobada, blanca x,y, bolas x,y...] */
  const RETOS = [[2,132,156,130,120,174,88],
    [2,94,96,130,84,174,52],
    [2,154,98,130,161,174,129],
    [2,238,172,219,88,209,198],
    [3,348,111,260,53,253,124,442,70],
    [3,205,33,130,183,174,151,218,183],
    [3,90,107,130,138,174,106,218,138],
    [3,216,123,130,184,174,152,218,184,262,152],
    [4,334,112,225,30,225,67,283,19,287,68],
    [4,335,163,96,114,100,80,339,57,297,84],
    [4,309,129,451,156,426,200,387,110,393,154],
    [5,326,59,450,63,434,46,409,19,406,119,441,94],
    [5,188,60,222,173,157,155,157,99,222,81,262,127],
    [5,406,203,416,51,344,59,363,104,436,68,355,16],
    [5,285,100,288,129,230,129,201,88,230,46,288,46,317,88],
    [6,302,58,216,206,158,206,129,165,158,123,216,123,245,165],
    [6,103,141,190,79,117,88,203,115,257,84,142,52,248,50],
    [7,333,117,376,162,327,171,288,145,288,104,327,78,376,87,398,125],
    [7,111,106,204,202,113,76,131,183,173,206,198,111,68,133,29,63],
    [7,188,56,224,169,175,178,135,152,135,110,175,84,224,93,246,131],
    [7,381,112,130,79,174,47,218,79,262,47,306,79,350,47,394,79],
    [7,242,135,163,52,126,106,206,87,146,16,147,88,211,51,231,62],
    [7,229,91,263,131,214,141,175,115,175,73,214,47,263,56,285,94],
    [7,148,82,194,175,145,184,106,158,106,116,344,94,140,123,52,164]];
  const RIV = [
    {n:'Migas', fur:'#e8a055', pat:'raya', acc:'gorra', ac:'#3f8fe0', err:2.7}, {n:'Doña Croqueta', fur:'#f2dcb8', pat:'liso', acc:'lazo', ac:'#ff6f9d', err:2.1}, {n:'Pelusa', fur:'#a9b0bd', pat:'liso', acc:'gafas', ac:'#12a37c', err:1.65},
    {n:'Tizón', fur:'#3d3646', pat:'liso', acc:'bufanda', ac:'#e63f36', err:1.3}, {n:'Marqués de Zarpa', fur:'#4a4352', pat:'pecho', acc:'monoculo', ac:'#ffc52e', err:1.05}, {n:'Canela', fur:'#f6ead8', pat:'mancha', acc:'pendiente', ac:'#12a37c', err:.85, pos:1},
    {n:'Nube', fur:'#fbf7f2', pat:'peludo', acc:'flor', ac:'#ff8426', err:.68, pos:1}, {n:'Rayo', fur:'#c9763a', pat:'raya', acc:'cinta', ac:'#2f78e0', err:.52, pos:1}, {n:'Profe Ovillo', fur:'#8d7466', pat:'pecho', acc:'gafas', ac:'#7a45c8', err:.4, pos:1}, {n:'Eclipse', fur:'#2a2533', pat:'luna', acc:'chistera', ac:'#ffc52e', err:.3, pos:1}];
  const YOU = {n:'Tú', fur:'#f0a63c', pat:'pecho', acc:'panuelo', ac:'#12b886'}, rivOf = L => RIV[(L-1)%10];

  function gato(c, f, mood, t, look, blink){ // centro en 0,0, unos 40 px de alto
    const F = f.fur, D = darken(F,.2), Li = lighten(F,.4), dk = parseInt(F.slice(1,3),16) < 110, hop = mood==='happy' ? -Math.abs(Math.sin(t*9))*4 : mood==='sad' ? 2.5 : Math.sin(t*1.9)*.6; c.save(); c.translate(0,hop); c.rotate(mood==='happy' ? Math.sin(t*9)*.07 : Math.sin(t*.9)*.03);
    ell(c,0,24,17,11,D); ell(c,-1,24,15,10,F); if (/pecho|luna/.test(f.pat)) ell(c,0,24,7,9,'#fff');
    for (const s of [-1,1]){ const w = mood==='sad' ? 5 : 0; poly(c,[[s*3,-11],[s*(14+w),-24+w*2],[s*16,-3]],D); poly(c,[[s*4.4,-11],[s*(13.4+w),-22+w*2],[s*14,-5]],F); poly(c,[[s*7,-11],[s*(12.6+w),-18.6+w*2],[s*13.4,-7]],'#f29aa2') }
    if (f.pat==='peludo') for (let i=0;i<10;i++){ const a = Math.PI*.05+i/9*Math.PI*.9; dot(c,Math.cos(a)*15,2+Math.sin(a)*11,5.4,i%2 ? D : F) }
    ell(c,0,0,17,14.4,D); ell(c,-.8,-.8,16,13.4,F); if (f.pat==='mancha'){ c.save(); c.beginPath(); c.ellipse(-.8,-.8,16,13.4,0,0,TAU); c.clip(); ell(c,-10,-8,10,9,'#e08a3c'); ell(c,13,-9,8,7,'#4a3a3a'); c.restore() }
    if (f.pat==='raya'){ for (const q of [-5,0,5]) line(c,[[q,-13.4],[q*.7,-8.4]],2.4,D); for (const s of [-1,1]) for (const q of [0,4]) line(c,[[s*16,q],[s*11.6,q+.6]],2,D) } if (f.pat==='luna'){ dot(c,0,-9.4,3.4,'#ffe27a'); dot(c,1.6,-10.2,3,F) } if (f.pat==='pecho') ell(c,0,7,8,6.4,'#fff');
    ell(c,-3.4,5.4,4.6,3.6,Li); ell(c,3.4,5.4,4.6,3.6,Li);
    const lx = clamp(look[0],-1,1)*1.4, ly = clamp(look[1],-1,1)*1.1; for (const s of [-1,1]){ const x = s*6.6, y = -2.4; if (mood==='happy'){ c.beginPath(); c.arc(x,y+1.6,3.4,Math.PI*1.1,Math.PI*1.9); c.lineWidth = 2.2; c.strokeStyle = dk ? '#fff3d8' : INK; c.lineCap = 'round'; c.stroke() } else { ell(c,x,y,4.4,blink ? .6 : mood==='tense' ? 3 : 4.3,'#f7ffd9'); if (!blink){ ell(c,x+lx,y+ly,mood==='tense' ? 1.3 : 2,3.3,INK); dot(c,x+lx-.8,y+ly-1.1,.8,'#fff') } if (mood) line(c,[[x-s*3.4,-8+(mood==='sad'?-1.4:1.6)],[x+s*3.4,-8-(mood==='sad'?-1.4:1.6)]],1.8,dk ? Li : D) } }
    poly(c,[[-2.4,2],[2.4,2],[0,4.6]],'#e8697a'); if (mood==='happy') ell(c,0,8,2.6,3,'#8a2438'); else { c.beginPath(); c.arc(-2,5.4,2,.2,Math.PI*.9); c.moveTo(4,5.4+.4); c.arc(2,5.4,2,.2,Math.PI*.9); c.lineWidth = 1.4; c.strokeStyle = INK; c.stroke() }
    for (const s of [-1,1]) for (const q of [-1,1]) line(c,[[s*8,5+q],[s*17,4+q*2.6]],1,alpha(dk ? '#ffffff' : INK,.45));
    const a = f.ac, b = darken(a,.2), n = f.acc; if (n==='gorra'){ c.beginPath(); c.arc(0,-9,12,Math.PI,TAU); c.fillStyle = b; c.fill(); c.beginPath(); c.arc(-1,-9.4,10.8,Math.PI,TAU); c.fillStyle = a; c.fill(); box(c,-2,-11,19,4.4,2.2,b) } if (n==='lazo'||n==='flor'){ c.save(); c.translate(11,-13); c.rotate(.3); if (n==='lazo'){ poly(c,[[0,0],[-9,-6],[-9,6]],b); poly(c,[[0,0],[9,-6],[9,6]],a); dot(c,0,0,2.8,lighten(a,.3)) } else { for (let i=0;i<5;i++) dot(c,Math.cos(i*TAU/5)*4.4,Math.sin(i*TAU/5)*4.4,3.6,a); dot(c,0,0,3,'#ffe27a') } c.restore() }
    if (n==='gafas'){ c.lineWidth = 2; c.strokeStyle = a; for (const s of [-1,1]){ c.beginPath(); c.arc(s*6.6,-2.2,6,0,TAU); c.stroke() } } if (n==='monoculo'){ c.lineWidth = 2; c.strokeStyle = a; c.beginPath(); c.arc(6.6,-2.2,6,0,TAU); c.stroke(); line(c,[[12,0],[14,12],[11,20]],1.2,a) } if (n==='bufanda'||n==='panuelo'){ box(c,-14,12,28,7,3.4,b); box(c,-14,11.4,28,5,2.5,a); if (n==='bufanda') box(c,5,15,7,13,3,a); else poly(c,[[-7,15],[7,15],[0,25]],a) }
    if (n==='pendiente') dot(c,15,1,2.6,a); if (n==='cinta'){ box(c,-15.4,-10.4,30,4.8,2.2,a); poly(c,[[14,-9],[22,-14+Math.sin(t*4)],[21,-6]],b) } if (n==='chistera'){ box(c,-13,-14,26,4,2,'#17131d'); box(c,-8.6,-31,17,18,2,'#17131d'); box(c,-8.6,-31,6,17,2,'#3a3247'); box(c,-8.6,-18,17,4,0,a) } c.restore();
  }

  Arcade.add({
    id:'billar', name:'Billar', w:560, h:384, color:'#12b886', world:'#3a1f2e', cat:'deportes', levels:'libre', demoLevel:2,
    tagline:'Bola 8 a medianoche en el club de los gatos, con diez rivales y mesas de reto.',
    how:[['Arrastra hacia atrás','Apuntar y dar fuerza'],['Suelta','Golpear'],['← → y mantener Espacio','Apuntar y golpear con teclado'],['Bola en mano','Arrastra la blanca para colocarla']],
    levelNames:n => `${rivOf(n).n}${n > 10 ? ' '+['','II','III','IV','V'][Math.min(4,Math.floor((n-1)/10))] : ''}`,
    options:[{id:'modo',label:'Modo',choices:[{id:'cpu',label:'Contra la CPU'},{id:'retos',label:'Retos'}]}],
    trophies:[
      {id:'doble',name:'Dos de una',desc:'Mete dos bolas tuyas en un solo golpe'},
      {id:'racha',name:'Taco caliente',desc:'Mete 4 bolas seguidas sin perder el turno'},
      {id:'reto',name:'Cabeza fría',desc:'Resuelve un reto con golpes de sobra'},
      {id:'limpia',name:'Mesa limpia',desc:'Gana una partida sin hacer ninguna falta'},
      {id:'eclipse',name:'Eclipse total',desc:'Vence a Eclipse'}],
    song:{bpm:88, swing:.32, tracks:[
      {w:'triangle',v:.12,len:.85,lp:2600,seq:['. . Eb5 . F5 . G5 - . . Bb5 . G5 . F5 .','Eb5 - . C5 . . D5 . Eb5 . . . . . . .','. . D5 . Eb5 . F5 - . . Ab5 . F5 . D5 .','G4 - . Bb4 . . D5 . C5 - . . . . . .','. . G5 . Ab5 . Bb5 - . . C6 . Bb5 . G5 .','F5 - . D5 . . Eb5 . F5 . . . . . D5 .','Eb5 . C5 . Ab4 . C5 . D5 . B4 . G4 . B4 .','C5 - - - . . . . . . . . G4 . Bb4 .']},
      {w:'sine',v:.24,len:.8,seq:['C3 . . . Eb3 . . . G3 . . . A3 . . .','Ab2 . . . C3 . . . Eb3 . . . C3 . . .','D3 . . . F3 . . . Ab3 . . . F3 . . .','G2 . . . B2 . . . C3 . . . G2 . . .','Eb3 . . . G3 . . . Ab2 . . . C3 . . .','Bb2 . . . D3 . . . F3 . . . B2 . . .','Ab2 . . . C3 . . . G2 . . . B2 . . .','C3 . . . G2 . . . C3 . . . . . . .']},
      {w:'sawtooth',v:.026,len:.3,lp:1200,seq:['. . . . Eb4+G4+Bb4 . . . . . . Eb4+G4+Bb4 . . . .','. . . . C4+Eb4+G4 . . . . . . C4+Eb4+G4 . . . .','. . . . C4+F4+Ab4 . . . . . . C4+F4+Ab4 . . . .','. . . . B3+F4+G4 . . . . . . Bb3+Eb4+G4 . . . .']}],
      drums:{k:'x.........x.....',s:'....x.......x...',h:'x...x..xx...x..x'}},
    view:a => a < .85 ? {w:320, h:Math.round(clamp(320/a,612,700))} : {w:560, h:384},
    create(h, A){
      const fx = h.fx;
      return {
        get por(){ return this.W < this.H }, get oy(){ return this.por ? Math.round((this.H-612)*.6) : 0 },
        scr(x,y){ return this.por ? [y+40, this.oy+578-x] : [x+40, y+100] }, tab(X,Y){ return this.por ? [this.oy+578-Y, X-40] : [X-40, Y-100] }, sa(a){ return this.por ? Math.atan2(-Math.cos(a),Math.sin(a)) : a },
        ball(n, x, y){ const a = h.rnd()*TAU, z = h.rnd()*.8+.2, q = Math.sqrt(1-z*z); return {n,x,y,vx:0,vy:0,in:0,p:[Math.cos(a)*q,Math.sin(a)*q,z],s:[-Math.sin(a),Math.cos(a),0]} },
        start(L){
          this.reto = h.opt('modo')==='retos'; this.riv = rivOf(L); this.T = 0; this.a = 0; this.p = 0; this.drag = null; this.mood = ['','']; this.mt = 0; this.turn = 0; this.shots = 0; this.run = 0; this.bestRun = 0; this.fouls = 0; this.used = 0; this.msg = null; this.brk = true; this.hand = false; this.end = null; this.cue = 0; this.near = null; this.brain = null; this.lamp = 0;
          this.B = [this.ball(0,120,LY/2)]; const add = (n,x,y) => this.B.push(this.ball(n,x,y));
          if (this.reto){ const q = RETOS[(L-1)%RETOS.length], m = Math.floor((L-1)/RETOS.length)%2; this.lim = q[0]+(L < 5 ? 3 : L < 13 ? 2 : 1); this.brk = false; const fx0 = x => m ? LX-x : x; this.B[0].x = fx0(q[1]); this.B[0].y = q[2]; for (let i=3;i<q.length;i+=2) add((i-1)/2,fx0(q[i]),q[i+1]); this.need = this.B.length-1; const t = this.B[1]; this.a = Math.atan2(t.y-this.B[0].y,t.x-this.B[0].x) }
          else { this.k = L < 4 ? 3 : L < 7 ? 4 : 7; const S = [], P = []; for (let i=1;i<=this.k;i++) S.push(i), P.push(i+8); const D = 2*R+.3, H3 = D*.866, x0 = 338; let rows = this.k===3 ? ['ab','b8a','ab'] : this.k===4 ? ['a','ba','b8b','ab','a'] : ['a','ba','a8b','baba','abbab']; if (this.k===4) rows = ['a','bb','a8a','bb','a']; if (h.rnd() < .5) rows = rows.map(r => [...r].reverse().join('')); rows.forEach((r,i) => [...r].forEach((q,j) => add(q==='8' ? 8 : (q==='a' ? S : P).shift(),x0+i*H3+h.rnd()*.12,LY/2+(j-(r.length-1)/2)*D))) }
          this.go('aim');
        },
        go(s){ this.ph = s; this.t = 0; this.brain = null; if (s==='aim') this.p = 0; this.ray = null },
        get white(){ return this.B[0] }, left(s){ return this.B.filter(b => !b.in && (s ? b.n > 8 : b.n > 0 && b.n < 8)).length },
        ok(n){ if (this.reto) return n > 0; const s = this.turn; return this.left(s) ? (s ? n > 8 : n < 8) : n===8 },
        say(s, col='#fff'){ this.msg = {s,col,t:1.7} },

        /* ---------- Golpe ---------- */
        shoot(p){ this.go('strike'); this.pw = clamp(p,.04,1); this.v = lerp(70,VMAX,this.pw**1.35) },
        hitWhite(){
          const w = this.white, self = this; w.vx = Math.cos(this.a)*this.v; w.vy = Math.sin(this.a)*this.v; this.hand = false; this.shots++; this.used++; this.wasLeft = this.left(this.turn); h.sfx('hit',{pitch:1.9}); h.tone({f:520,to:240,d:.06,w:'triangle',v:.1+this.pw*.2}); const [X,Y] = this.scr(w.x,w.y); fx.burst(X,Y,{n:6,colors:['#8fd3ff','#fff'],speed:80,size:4,shape:'dot',life:.4}); if (this.pw > .85) fx.shake(3);
          this.ev = {first:null, pots:[], hit:(a,b,v) => { const k = clamp(v/700,.03,1); if (v > 14){ h.tone({f:1700+h.rnd()*300,to:900,d:.035,w:'triangle',v:.05+k*.3}); h.noise({f:3800,d:.02,v:k*.24}) } if (v > 420){ const [x,y] = self.scr((a.x+b.x)/2,(a.y+b.y)/2); fx.ring(x,y,{color:'#fff',r:18,width:3,life:.22}) } }, rail:(b,v) => h.tone({f:150,to:90,d:.07,w:'sine',v:clamp(v/900,.03,.4)}), pot:(b,i) => self.sink(b,i)}; this.go('roll');
        },
        sink(b, i){
          const [X,Y] = this.scr(POCK[i][0],POCK[i][1]); h.sfx('drop',{pitch:.9}); h.noise({f:500,to:200,d:.25,v:.2,at:.05}); if (!b.n){ h.sfx('error'); fx.shake(4); return } const mine = this.reto || (b.n < 8 ? 0 : b.n > 8 ? 1 : this.turn)===0; if (b.n===8 && this.wasLeft) return; fx.burst(X,Y,{n:12,colors:[ballCol(b.n),'#fff',lighten(ballCol(b.n),.4)],speed:170,size:6,shape:'star',life:.6}); fx.ring(X,Y,{color:ballCol(b.n),r:30,width:5});
          if (this.reto || !this.turn && mine){ this.run++; this.bestRun = Math.max(this.bestRun,this.run); const v = 20+Math.min(6,this.run-1)*10; this.score += v; fx.text(clamp(X,34,this.W-34),clamp(Y,90,this.H-24),'+'+v,{color:'#ffe27a',size:18,stroke:INK}); h.sfx('coin',{pitch:1+this.run*.05}); h.buzz(15); if (this.run===4) h.trophy('racha') }
        },
        spot(n, x=350, y=LY/2){ let b = this.B.find(q => q.n===n); if (!b) return; for (let i=0;i<200;i++){ const r = i*2.2, a = i*2.4, X = clamp(x+Math.cos(a)*r,R+4,LX-R-4), Y = clamp(y+Math.sin(a)*r,R+4,LY-R-4); if (this.free(X,Y,n)){ b.x = X; b.y = Y; break } } b.in = 0; b.vx = b.vy = 0; b.pop = 0 },
        free(x, y, n){ return x >= R && x <= LX-R && y >= R && y <= LY-R && !this.B.some(b => !b.in && b.n!==n && Math.hypot(b.x-x,b.y-y) < 2*R+.5) },
        judge(){ // reglas al pararse la mesa
          const e = this.ev, pots = e.pots.map(b => b.n), white = pots.includes(0); if (white) this.spot(0,120);
          if (this.reto){
            const n = pots.filter(Boolean).length, left = this.B.filter(b => b.n && !b.in).length; if (n >= 2) h.trophy('doble'); if (!n) this.run = 0; if (white){ this.used++; this.fouls++; this.hand = true; this.say('Blanca dentro: un golpe menos','#ffb0a0') }
            if (!left && this.used <= this.lim) return this.finish(true); if (this.used >= this.lim) return this.finish(false); return this.go('aim') }
          const s = this.turn, mine = pots.filter(n => s ? n > 8 : n > 0 && n < 8).length, legal = this.brk ? e.first!==null : e.first!==null && (this.wasLeft ? (s ? e.first > 8 : e.first < 8) : e.first===8), eight = pots.includes(8), foul = white || !legal; this.brk = false;
          if (eight){ if (!this.wasLeft && !foul) return this.finish(s===0); this.spot(8); this.say('La 8 vuelve a la mesa','#ffe27a') }
          if (mine >= 2 && !s) h.trophy('doble'); if (foul){ if (!s) this.fouls++; if (!eight||white) this.say(white ? 'Falta: blanca dentro' : e.first===null ? 'Falta: no tocas ninguna' : 'Falta: bola equivocada','#ffb0a0'); h.sfx('error') }
          if (mine && !foul && !eight){ this.mood[s] = 'happy'; this.mood[1-s] = 'tense'; this.mt = 1.4; if (!this.left(s)) this.say(s ? `${this.riv.n} va a por la 8` : '¡A por la 8!','#ffe27a'); this.go('aim') }
          else { this.run = 0; this.turn = 1-s; this.hand = foul; if (!foul && !eight) h.sfx('tick'); this.go('aim') }
          if (this.turn===0) this.face0();
        },
        face0(){ const q = shots(this.B,n => this.ok(n))[0]; if (this.hand && this.free(this.white.x,this.white.y,0)===false) this.spot(0,120); if (!q) return; const t = this.B.find(b => b.n===q.n); this.a = Math.atan2(t.y-this.white.y,t.x-this.white.x) },
        finish(w){
          this.end = w; this.ph = 'end'; const L = this.level; this.mood = w ? ['happy','sad'] : ['sad','happy']; if (w) fx.burst(this.W/2,this.H*.4,{n:60,colors:['#ffc52e','#12b886','#e63f36','#fff'],shape:'confetti',speed:380,size:9,life:1.6});
          if (this.reto){ const st = [['Golpes',`${this.used} de ${this.lim}`],['Bolas metidas',`${this.need-this.B.filter(b => b.n && !b.in).length} de ${this.need}`]]; if (w){ const s = this.lim-this.used; this.score += 50+s*40; if (s) h.trophy('reto'); h.win({title:`Reto ${L} resuelto`,text:s ? `Te sobran golpes: +${s*40} puntos.` : 'Con el último golpe. Qué temple.',stats:st}) } else { h.sfx('lose'); h.over({title:'Sin golpes',text:'La mesa tiene solución. Prueba con menos fuerza.',stats:st}) } return }
          const st = [['Mejor racha',this.bestRun],['Golpes',this.shots],['Faltas',this.fouls]]; if (w){ this.score += 80*L; if (!this.fouls) h.trophy('limpia'); if (L >= 10) h.trophy('eclipse'); h.win({title:`Has ganado a ${this.riv.n}`,text:'La 8 cae limpia. El club ronronea.',stats:st}) } else { h.sfx('lose'); h.over({title:`Gana ${this.riv.n}`,text:'Fíjate en dónde se queda la blanca y pide otra.',stats:st}) }
        },

        /* ---------- Cabeza de la CPU y del robot: una simulación por tictac ---------- */
        think(dt, err, pos){
          const g = this.brain || (this.brain = {t:0, i:0, best:null, c:null}); g.t += dt;
          if (!g.c){ if (this.hand){ let bs = -1, bp = null; const w = this.white, ox = w.x, oy = w.y; for (const [x,y] of [[ox,oy],[120,120],[90,60],[90,180],[240,60],[240,180],[240,120],[330,120],[390,70],[390,170],[160,120],[60,120]]){ if (!this.free(x,y,0)) continue; w.x = x; w.y = y; const q = shots(this.B,n => this.ok(n))[0], v = q ? q.tol : 0; if (v > bs){ bs = v; bp = [x,y] } } if (bp){ w.x = bp[0]; w.y = bp[1] } else this.spot(0,120) }
            g.c = shots(this.B,n => this.ok(n)).slice(0,pos ? 6 : 3); if (this.brk) g.c = [{a:(h.rnd()-.5)*.03,v:VMAX*.95,tol:9}]; if (!g.c.length){ const w = this.white; for (let i=0;i<30;i++) g.c.push({a:i/30*TAU+h.rnd()*.1,v:380+h.rnd()*340,tol:0}); g.kick = 1 } }
          if (g.i < g.c.length){ const q = g.c[g.i++], r = trial(this.B,q.a,q.v), good = r.pots.some(n => n && this.ok(n) && !(n===8 && this.left(this.turn) && !this.reto)), bad = r.pots.includes(0) || r.pots.includes(8) && this.left(this.turn) && !this.reto || r.first===null || !this.ok(r.first); let s = (good ? 3 : 0)-(bad ? 4 : 0)+Math.min(2,q.tol*30); if (pos && good && !bad){ const nx = shots(r.B,n => this.ok(n))[0]; s += nx ? Math.min(1.5,nx.tol*24) : 0 } if (!g.best || s > g.best.s) g.best = {s,a:q.a,v:q.v}; return }
          if (!g.go){ const b = g.best, n = () => h.rnd()+h.rnd()+h.rnd()-1.5; g.go = {a:b.a+n()*1.4*err*Math.PI/180, p:clamp(((b.v*(1+n()*.05)-70)/(VMAX-70)),.001,1)**(1/1.35)}; g.a0 = this.a; let d = (g.go.a-g.a0)%TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; g.d = d; g.t0 = g.t }
          const q = g.t-g.t0, T1 = .65; this.a = g.a0+g.d*ease.io(clamp(q/T1,0,1)); this.p = g.go.p*ease.out(clamp((q-T1)/.4,0,1)); this.ray = null; if (q > T1+.5){ const p = g.go.p; this.a = g.go.a; this.shoot(p) }
        },
        bot(dt){ if (this.ph==='aim' && this.turn===0) this.think(dt,.32,1) },

        /* ---------- Mandos ---------- */
        pointer(e){
          if (this.ph!=='aim' || this.turn) { this.drag = null; return } const w = this.white;
          if (e.type==='down'){ if (this.drag) return; const [x,y] = this.tab(e.x,e.y); this.drag = {id:e.id,x0:e.x,y0:e.y,x:e.x,y:e.y,mv:this.hand && Math.hypot(x-w.x,y-w.y) < 26 ? 1 : 0} }
          else if (this.drag && !this.drag.key && e.id===this.drag.id && (e.type==='move'||e.type==='up')){ const d = this.drag; d.x = e.x; d.y = e.y;
            if (d.mv){ const [x,y] = this.tab(e.x,e.y), X = clamp(x,R+1,LX-R-1), Y = clamp(y,R+1,LY-R-1); if (this.free(X,Y,0)){ w.x = X; w.y = Y } this.ray = null }
            else { const dx = d.x0-e.x, dy = d.y0-e.y, l = Math.hypot(dx,dy); if (l > 8){ const b = Math.atan2(dy,dx); this.a = this.por ? Math.atan2(Math.cos(b),-Math.sin(b)) : b; this.ray = null } const o = this.p; this.p = clamp((l-14)/125,0,1); if (Math.floor(o*8)!==Math.floor(this.p*8)) h.sfx('tick',{pitch:.5+this.p*.4}) }
            if (e.type==='up'){ const p = this.p; this.drag = null; if (!d.mv && p > .02) this.shoot(p); else this.p = 0 } }
        },
        input(a){ if (a==='action' && this.ph==='aim' && !this.turn && !this.drag) this.drag = {key:1} },
        keys(dt){
          const H = h.held, k = (H.has('right')?1:0)-(H.has('left')?1:0), f = (H.has('down')?1:0)-(H.has('up')?1:0); if (k||f){ this.kv = Math.min(1,(this.kv||0)+dt*.9); this.a += (k*lerp(.12,1.7,this.kv**2)+f*.06)*dt; this.ray = null } else this.kv = 0;
          const d = this.drag; if (!d) return; if (d.key){ if (H.has('action')) this.p = Math.min(1,this.p+dt*.62); else { const p = this.p; this.drag = null; if (p > .02) this.shoot(p); else this.p = 0 } } else if (!H.has('ptr')){ this.drag = null; this.p = 0 }
        },
        look(){ // trayectoria de la blanca hasta el primer choque
          if (this.ray) return this.ray; const w = this.white, dx = Math.cos(this.a), dy = Math.sin(this.a); let best = 1e9, hit = null; for (const b of this.B){ if (b.in || !b.n) continue; const ex = b.x-w.x, ey = b.y-w.y, t = ex*dx+ey*dy, q = ex*ex+ey*ey-t*t; if (t <= 0 || q >= 4*R*R) continue; const s = t-Math.sqrt(4*R*R-q); if (s < best){ best = s; hit = b } }
          const tx = dx > 0 ? (LX-R-w.x)/dx : dx < 0 ? (R-w.x)/dx : 1e9, ty = dy > 0 ? (LY-R-w.y)/dy : dy < 0 ? (R-w.y)/dy : 1e9, tw = Math.max(0,Math.min(tx,ty)); if (tw < best){ best = tw; hit = null } const gx = w.x+dx*best, gy = w.y+dy*best, r = {x:gx,y:gy,hit}; if (hit){ const nx = (hit.x-gx)/(2*R), ny = (hit.y-gy)/(2*R), v = dx*nx+dy*ny; r.nx = nx; r.ny = ny; r.v = v; r.wx = dx-nx*v; r.wy = dy-ny*v } return this.ray = r;
        },
        spin(b, dt){ const vx = this.por ? b.vy : b.vx, vy = this.por ? -b.vx : b.vy, v = Math.hypot(vx,vy); if (!v) return; const a = v*dt/R, kx = -vy/v, ky = vx/v, C = Math.cos(a), S = Math.sin(a); for (const p of [b.p,b.s]){ const [x,y,z] = p, d = (kx*x+ky*y)*(1-C); p[0] = x*C+ky*z*S+kx*d; p[1] = y*C-kx*z*S+ky*d; p[2] = z*C+(kx*y-ky*x)*S } },
        anim(dt){ this.T += dt; if (this.msg && (this.msg.t -= dt) <= 0) this.msg = null; if (this.mt > 0 && (this.mt -= dt) <= 0) this.mood = ['','']; for (const b of this.B){ if (b.in) b.ft = Math.min(1,(b.ft||0)+dt*3.4); b.pop = Math.min(1,(b.pop===undefined ? 1 : b.pop)+dt*3) } },
        update(dt){
          this.anim(dt); this.t += dt; if (this.ph==='aim'){ if (this.turn) this.think(dt,(this.level > 10 ? lerp(this.riv.err,.28,Math.min(.95,.6+Math.floor((this.level-1)/10)*.1)) : this.riv.err),this.riv.pos || this.level > 10); else if (!h.demo) this.keys(dt) }
          else if (this.ph==='strike'){ if (this.t > .1) this.hitWhite() }
          else if (this.ph==='roll'){ for (const b of this.B) if (!b.in) this.spin(b,dt); const m = tick(this.B,this.ev); if (!m || this.t > 14){ for (const b of this.B) b.vx = b.vy = 0; this.go('settle') } }
          else if (this.ph==='settle' && this.t > .3) this.judge();
        },
        after(dt){ this.anim(dt) },
        hud(){ return this.reto ? [{k:'Golpes',v:`${this.used}/${this.lim}`},{k:'Bolas',v:this.B.filter(b => b.n && !b.in).length}] : [{k:'Tus bolas',v:this.left(0)||'La 8'},{k:'Rival',v:this.left(1)||'La 8'}] },

        /* ---------- Dibujo ---------- */
        room(c){
          const W = this.W, H = this.H, wy = (this.por ? this.oy : 0)+66; c.fillStyle = '#4b2a37'; c.fillRect(0,0,W,H); for (let y=wy,i=0;y<H;y+=20,i++) for (let x=-(i%3)*46;x<W;x+=132){ c.fillStyle = mix('#5a3440','#472635',hash(i*7+x)); c.fillRect(x,y,130.6,18.8) }
          // alfombra
          const x0 = 6, y0 = wy+4, w = W-12, q = H-wy-9; for (let i=0;i<(this.por ? w : q)/8-1;i++) if (this.por){ c.fillStyle = '#e8c88a'; c.fillRect(x0+4+i*8,y0-3,3,q+6) } else { c.fillStyle = '#e8c88a'; c.fillRect(x0-4,y0+4+i*8,w+8,3) } box(c,x0,y0,w,q,4,'#8c2f3e'); c.lineWidth = 4; c.strokeStyle = '#e8b04a'; c.strokeRect(x0+7,y0+7,w-14,q-14); c.lineWidth = 2; c.strokeStyle = '#c95a4e'; c.strokeRect(x0+13,y0+13,w-26,q-26);
          // pared con estantería y ventana a la noche
          c.fillStyle = '#5f3346'; c.fillRect(0,0,W,wy); for (let x=0;x<W;x+=22){ c.fillStyle = alpha('#7a4458',.55); c.fillRect(x,0,11,wy) } const cx = W/2; if (!this.por) for (const s of [-1,1]){ const bx = cx+s*128; box(c,bx-42,40,84,6,2,'#3a1c22'); box(c,bx-42,38,84,5,2,'#a8683c'); let x = bx-38; for (let i=0;x<bx+32;i++){ const ww = 5+hash(i+s*9)*6, hh = 17+hash(i+s*4)*12; box(c,x,38-hh,ww,hh,1.5,['#e8b04a','#3f8f80','#c95a4e','#6f7fb0','#f0dcb8'][(hash(i*3+s)*5)|0]); c.fillStyle = alpha('#000000',.14); c.fillRect(x+ww*.6,38-hh,ww*.4,hh); x += ww+.8 } }
          const wx = cx-46, wyy = this.por ? 6 : 4, wh = wy-14; box(c,wx-5,wyy-4,102,wh+8,8,'#3a1c22'); box(c,wx-5,wyy-4,102,wh+4,8,'#a8683c'); c.save(); rr(c,wx,wyy,92,wh-2,5); c.clip(); c.fillStyle = vgrad(c,wyy,wyy+wh,'#152a4a','#2f5678'); c.fillRect(wx,wyy,92,wh); for (let i=0;i<9;i++) dot(c,wx+hash(i+3)*92,wyy+hash(i+13)*wh*.6,1,'#fff3c4'); dot(c,wx+68,wyy+15,9,'#ffeeb0'); dot(c,wx+72,wyy+12,8,'#23415f'); for (let i=0;i<8;i++){ const q2 = 10+hash(i+6)*20; c.fillStyle = '#1b2438'; c.fillRect(wx+i*12-2,wyy+wh-q2,12.5,q2); c.fillStyle = '#ffd36b'; if (i%2) c.fillRect(wx+i*12+2,wyy+wh-q2+5,3,4) } c.restore(); c.fillStyle = '#a8683c'; c.fillRect(cx-1.5,wyy,3,wh-2); box(c,0,wy-5,W,8,0,'#3a1c22'); c.fillStyle = '#7d4a34'; c.fillRect(0,wy-5,W,4);
        },
        table(c){ // coordenadas de mesa
          const s = this.por ? [-7,6] : [6,9]; box(c,-27+s[0],-27+s[1],LX+54,LY+54,20,alpha('#1a0a12',.45)); box(c,-28,-28,LX+56,LY+56,20,'#5b2c1c'); box(c,-27,-27,LX+53,LY+53,19,'#9a5a30'); box(c,-22,-22,LX+44,LY+44,14,'#7c4424'); for (let i=0;i<30;i++){ const x = -20+i*18; line(c,[[x,-25],[x+13,-24.4]],1,alpha('#d08a50',.5)); line(c,[[x+6,LY+24.6],[x+15,LY+25]],1,alpha('#5b2c1c',.6)) }
          c.save(); box(c,-13,-13,LX+26,LY+26,8,'#0a6b50'); const g = c.createRadialGradient(LX/2,LY/2,20,LX/2,LY/2,300); g.addColorStop(0,'#2fcf98'); g.addColorStop(.5,'#17ab7c'); g.addColorStop(1,'#0c8462'); c.fillStyle = g; c.fillRect(-1,-1,LX+2,LY+2); c.fillStyle = alpha('#ffffff',.03); for (let i=0;i<300;i++) c.fillRect(hash(i)*LX,hash(i+500)*LY,2.4,1);
          c.strokeStyle = alpha('#d8ffe9',.28); c.lineWidth = 2; c.beginPath(); c.moveTo(120,0); c.lineTo(120,LY); c.stroke(); c.beginPath(); c.arc(120,LY/2,34,Math.PI/2,Math.PI*1.5); c.stroke(); dot(c,120,LY/2,2.6,alpha('#d8ffe9',.5)); dot(c,350,LY/2,2.6,alpha('#d8ffe9',.5));
          // bandas de goma
          const B1 = '#0f9068', B2 = '#3adba4', T = (p,l) => { poly(c,p,B1); line(c,l,2,B2) }; T([[21,0],[LX/2-17,0],[LX/2-13,-13],[8,-13]],[[21,0],[LX/2-17,0]]); T([[LX/2+17,0],[LX-21,0],[LX-8,-13],[LX/2+13,-13]],[[LX/2+17,0],[LX-21,0]]); T([[21,LY],[LX/2-17,LY],[LX/2-13,LY+13],[8,LY+13]],[[21,LY],[LX/2-17,LY]]); T([[LX/2+17,LY],[LX-21,LY],[LX-8,LY+13],[LX/2+13,LY+13]],[[LX/2+17,LY],[LX-21,LY]]); T([[0,21],[0,LY-21],[-13,LY-8],[-13,8]],[[0,21],[0,LY-21]]); T([[LX,21],[LX,LY-21],[LX+13,LY-8],[LX+13,8]],[[LX,21],[LX,LY-21]]); c.restore();
          POCK.forEach(([x,y],i) => { const px = i%3===1 ? x : x+(i%3 ? 4 : -4), py = i%3===1 ? y+(i<3 ? -4 : 4) : y+(i<3 ? -4 : 4); dot(c,px,py,17.5,'#e0a848'); dot(c,px+.8,py+1,16.4,'#a8722a'); dot(c,px,py,14.6,'#1a0d14'); dot(c,px+1,py+2,12,'#0a0509') }); for (const x of [60,120,180,300,360,420]) for (const y of [-19,LY+19]) dot(c,x,y,2.1,'#ffe9bf'); for (const y of [60,120,180]) for (const x of [-19,LX+19]) dot(c,x,y,2.1,'#ffe9bf');
        },
        paint(c, b, X, Y, z=1, still){
          const col = ballCol(b.n), st = b.n > 8, r = R*z; c.save(); c.translate(X,Y); dot(c,0,0,r,darken(st || !b.n ? '#fff3dc' : col,.3)); c.beginPath(); c.arc(0,0,r-.5,0,TAU); c.save(); c.clip(); dot(c,-.6*z,-.8*z,r-.6,st || !b.n ? '#fffaf0' : col); const p = still ? [.1,-.05,.99] : b.p, s = still ? [0,1,0] : b.s;
          if (st){ const m = Math.hypot(s[0],s[1])||.001, q = Math.abs(s[2]); c.save(); c.rotate(Math.atan2(s[1],s[0])); c.beginPath(); c.ellipse(0,0,Math.max(.1,r*q),r,0,s[2] > 0 ? Math.PI/2 : -Math.PI/2,s[2] > 0 ? Math.PI*1.5 : Math.PI/2); c.lineWidth = r*lerp(1.12,.3,q); c.strokeStyle = col; c.stroke(); c.restore() }
          if (b.n){ const d = z2 => { const x = p[0]*z2*r, y = p[1]*z2*r, k = Math.abs(p[2]); if (p[2]*z2 < .15) return; c.save(); c.translate(x,y); const an = Math.atan2(p[1],p[0]); c.rotate(an); c.scale(k*.9+.1,1); c.rotate(-an); dot(c,0,0,r*.5,'#fffaf0'); c.fillStyle = INK; c.font = `800 ${r*.72}px "Figtree",system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(b.n),0,.4); c.restore() }; d(1); d(-1) } else if (p[2] > .1) dot(c,p[0]*r,p[1]*r,1.5*z,'#e63f36');
          c.beginPath(); c.arc(-r*.25,-r*.3,r*1.15,0,TAU); c.lineWidth = r*.4; c.strokeStyle = alpha('#1a0a20',.2); c.stroke(); c.restore(); ell(c,-r*.36,-r*.46,r*.27,r*.17,alpha('#ffffff',.85),-.6); c.restore();
        },
        aimLine(c){
          if (this.ph!=='aim' || this.drag && this.drag.mv) return; const w = this.white, r = this.look(), [x0,y0] = this.scr(w.x,w.y), [x1,y1] = this.scr(r.x,r.y), hum = !this.turn, bad = hum && r.hit && !this.brk && !this.ok(r.hit.n), col = bad ? '#ff7a6a' : '#ffffff', d = Math.hypot(x1-x0,y1-y0), n = Math.floor(d/9); if (!hum && !this.brain?.go) return; for (let i=2;i<n;i++){ const k = i/n; dot(c,lerp(x0,x1,k),lerp(y0,y1,k),1.5,alpha(col,hum ? .85 : .4)) } if (!hum) return;
          c.beginPath(); c.arc(x1,y1,R-1,0,TAU); c.lineWidth = 1.8; c.strokeStyle = alpha(col,.95); c.stroke(); if (bad){ line(c,[[x1-4,y1-4],[x1+4,y1+4]],2,col); line(c,[[x1+4,y1-4],[x1-4,y1+4]],2,col) }
          if (r.hit && !bad){ const L = this.level, len = (this.reto ? 95 : L < 4 ? 120 : lerp(100,42,clamp((L-4)/9,0,1)))*(.35+.65*r.v), b = r.hit, [bx,by] = this.scr(b.x+r.nx*(R+2),b.y+r.ny*(R+2)), [ex,ey] = this.scr(b.x+r.nx*(R+len),b.y+r.ny*(R+len)); line(c,[[bx,by],[ex,ey]],3.4,alpha(INK,.3)); line(c,[[bx,by],[ex,ey]],2.2,b.n===8 ? '#fff' : lighten(ballCol(b.n),.35)); const m = Math.hypot(r.wx,r.wy); if (m > .12){ const [ux,uy] = this.scr(r.x+r.wx*(R+4)/m*1,r.y+r.wy*(R+4)/m), [vx,vy] = this.scr(r.x+r.wx/m*(R+4+26*m),r.y+r.wy/m*(R+4+26*m)); line(c,[[ux,uy],[vx,vy]],1.8,alpha('#ffffff',.65)) } }
        },
        stick(c){
          if (this.ph!=='aim' && this.ph!=='strike' || this.drag && this.drag.mv) return; if (this.turn && !this.brain?.go && this.ph==='aim') return; const w = this.white, [X,Y] = this.scr(w.x,w.y), a = this.sa(this.a), pw = this.ph==='strike' ? this.pw*(1-ease.in(clamp(this.t/.1,0,1))) : this.p, g = this.ph==='strike' ? lerp(R+6+pw*52,R,this.t/.1) : R+6+pw*52+(this.p ? 0 : Math.sin(this.T*3)*1.5), L = 215, col = this.turn ? this.riv.ac : YOU.ac;
          for (const s of [1,0]){ c.save(); c.translate(X+(s ? 7 : 0),Y+(s ? 11 : 0)); c.rotate(a+Math.PI); const q = (x0,x1,w0,w1,f) => poly(c,[[g+x0,-w0],[g+x1,-w1],[g+x1,w1],[g+x0,w0]],s ? alpha('#0b1a14',.3) : f); if (s) q(0,L,1.8,4.2); else { q(0,4,1.8,1.9,'#4fb6f0'); q(4,10,1.9,2,'#fff6e2'); q(10,130,2,3.3,'#d99a56'); q(130,L,3.3,4.3,darken(col,.25)); poly(c,[[g+10,-2],[g+130,-3.3],[g+130,-.8],[g+10,-.6]],'#f3c587'); poly(c,[[g+134,-3.2],[g+L-6,-4],[g+L-6,-1.4],[g+134,-1.2]],lighten(col,.25)); q(126,134,3.4,3.5,'#ffe9bf'); q(L-6,L,4.3,4.2,INK) } c.restore() }
        },
        power(c){ if (this.turn || this.p < .01 || this.ph!=='aim') return; const d = this.drag; if (d && !d.key){ line(c,[[d.x0,d.y0],[d.x,d.y]],2.5,alpha('#ffffff',.35)); dot(c,d.x0,d.y0,5,alpha('#ffffff',.5)); dot(c,d.x,d.y,12,alpha('#ffffff',.28)) } const [X,Y] = this.scr(this.white.x,this.white.y); c.beginPath(); c.arc(X,Y,R+8,-Math.PI/2,-Math.PI/2+TAU*this.p); c.lineWidth = 4.5; c.strokeStyle = this.p < .5 ? '#ffe27a' : this.p < .85 ? '#ffa33a' : '#ff5a44'; c.lineCap = 'round'; c.stroke() },
        head(c){
          const W = this.W, T = this.T, y0 = this.por ? this.oy : 0, [bx,by] = this.scr(this.white.x,this.white.y); const who = (x, f, s) => { const y = y0+33, on = this.turn===s && this.ph!=='end', m = this.mood[s], j = on ? Math.sin(T*4)*1.2 : 0; if (on) dot(c,x,y,30.5+j,'#ffe27a'); dot(c,x,y+2,27.5,'#2b1420'); dot(c,x,y,27,'#a8683c'); dot(c,x,y,23.6,m==='happy' ? '#ffd36b' : m==='sad' ? '#7e8aa6' : s ? '#e9a48c' : '#8fd9bd'); c.save(); c.beginPath(); c.arc(x,y,23.6,Math.PI*.0,Math.PI); c.lineTo(x-23.6,y-40); c.lineTo(x+23.6,y-40); c.clip(); c.translate(x,y+4); c.scale(.92,.92); gato(c,f,m,T+s*1.7,[(bx-x)/150,(by-y)/150],(T+s)%3.4 < .13); c.restore() };
          who(35,YOU,0); const tray = (x, s) => { const n = this.k, w = n*12.5+8, X = s ? x-w : x; box(c,X,y0+38,w,18,9,alpha('#1a0a12',.6)); for (let i=0;i<n;i++){ const num = i+1+(s ? 8 : 0), b = this.B.find(q => q.n===num), cx = X+10+i*12.5; if (b && !b.in){ c.save(); c.translate(cx,y0+47); c.scale(.62,.62); this.paint(c,b,0,0,1,1); c.restore() } else dot(c,cx,y0+47,3,alpha('#ffffff',.16)) } };
          if (this.reto){ const n = this.lim, w = n*13+10; box(c,68,y0+38,w,18,9,alpha('#1a0a12',.6)); for (let i=0;i<n;i++){ const x = 79+i*13, on = i >= this.used; dot(c,x,y0+47,4.6,on ? '#4fb6f0' : alpha('#ffffff',.16)); if (on) dot(c,x-1,y0+45.8,1.6,'#c9ecff') } const L = this.B.filter(b => b.n && !b.in), ww = L.length*13+10; if (L.length){ box(c,W-14-ww,y0+38,ww,18,9,alpha('#1a0a12',.6)); L.forEach((b,i) => { c.save(); c.translate(W-14-ww+11.5+i*13,y0+47); c.scale(.62,.62); this.paint(c,b,0,0,1,1); c.restore() }) } }
          else { tray(67,0); tray(W-67,1); who(W-35,this.riv,1) }
          if (this.msg || this.hand && !this.turn && this.ph==='aim'){ const m = this.msg || {s:'Arrastra la blanca para colocarla',col:'#fff',t:1}, k = Math.min(1,m.t*4), s = m.s, w = s.length*7+26, [mx,my] = this.scr(LX/2,LY/2); const yy = this.por ? y0+82 : 87; c.globalAlpha = k; box(c,mx-w/2,yy-12,w,24,12,alpha(INK,.88)); text(c,s,mx,yy+.5,{size:12.5,body:true,weight:800,color:m.col}); c.globalAlpha = 1 }
        },
        draw(c){
          const W = this.W, H = this.H; sprite(c,`billar-${W}-${H}`,W+20,H+20,q => { q.translate(10,10); this.room(q); q.save(); if (this.por){ q.translate(40,this.oy+578); q.transform(0,-1,1,0,0,0) } else q.translate(40,100); this.table(q); q.restore() },-10,-10);
          for (const b of this.B) if (!b.in){ const [X,Y] = this.scr(b.x,b.y); ell(c,X+3.4,Y+4.8,R*1.02,R*.94,alpha('#04382a',.42)) }
          for (const b of this.B){ if (b.in){ if (b.ft >= 1) continue; const p = POCK[b.in-1], k = ease.out(b.ft), [X,Y] = this.scr(lerp(b.fx,p[0],k),lerp(b.fy,p[1],k)); c.globalAlpha = 1-b.ft**3; this.paint(c,b,X,Y,1-b.ft*.45); c.globalAlpha = 1; continue } const [X,Y] = this.scr(b.x,b.y); this.paint(c,b,X,Y,b.pop < 1 ? Math.max(.1,ease.back(b.pop)) : 1) }
          if (this.hand && !this.turn && this.ph==='aim'){ const [X,Y] = this.scr(this.white.x,this.white.y), q = 17+Math.sin(this.T*5)*2; for (let i=0;i<4;i++){ const a = i*TAU/4; poly(c,[[X+Math.cos(a)*(q+6),Y+Math.sin(a)*(q+6)],[X+Math.cos(a+.3)*q,Y+Math.sin(a+.3)*q],[X+Math.cos(a-.3)*q,Y+Math.sin(a-.3)*q]],'#fff') } }
          this.aimLine(c); this.stick(c); this.power(c); this.head(c);
        }
      };
    }
  });
})();
