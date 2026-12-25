/* Tetris: taller de azulejos. 7-bag, SRS completo, retención, T-spin, racha, back-to-back y tablero limpio. */
(() => {
  const {clamp, lerp, ease, lighten, darken, alpha, text, rr, box, dot, poly, vgrad, sprite, TAU} = Arcade;
  const COLS = 10, ROWS = 24, HID = 4, WORLD = '#2a0f20', CREAM = '#f3dfbd';
  const COL = {I:'#27a9a5', J:'#3466c4', L:'#e9812a', O:'#f0bb35', S:'#5d9f45', T:'#d94a86', Z:'#c93a2c'};
  const KINDS = ['I','J','L','O','S','T','Z'];
  const BASE = {I:['....','####','....','....'], J:['#..','###','...'], L:['..#','###','...'], O:['##','##'], S:['.##','##.','...'], T:['.#.','###','...'], Z:['##.','.##','...']};
  // SHAPE[tipo][giro] = [[x,y] x4] dentro de su caja
  const SHAPE = {}, SIZE = {};
  for (const k of KINDS){ const n = BASE[k].length; SIZE[k] = n; let m = []; BASE[k].forEach((r,y) => [...r].forEach((v,x) => { if (v==='#') m.push([x,y]) }));
    SHAPE[k] = [m]; for (let i=1;i<4;i++){ m = m.map(([x,y]) => [n-1-y, x]); SHAPE[k].push(m) } }
  // Desplazamientos SRS (x derecha, y arriba)
  const KJ = {'01':[[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],'10':[[0,0],[1,0],[1,-1],[0,2],[1,2]],'12':[[0,0],[1,0],[1,-1],[0,2],[1,2]],'21':[[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],
    '23':[[0,0],[1,0],[1,1],[0,-2],[1,-2]],'32':[[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],'30':[[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],'03':[[0,0],[1,0],[1,1],[0,-2],[1,-2]]};
  const KI = {'01':[[0,0],[-2,0],[1,0],[-2,-1],[1,2]],'10':[[0,0],[2,0],[-1,0],[2,1],[-1,-2]],'12':[[0,0],[-1,0],[2,0],[-1,2],[2,-1]],'21':[[0,0],[1,0],[-2,0],[1,-2],[-2,1]],
    '23':[[0,0],[2,0],[-1,0],[2,1],[-1,-2]],'32':[[0,0],[-2,0],[1,0],[-2,-1],[1,2]],'30':[[0,0],[1,0],[-2,0],[1,-2],[-2,1]],'03':[[0,0],[-1,0],[2,0],[-1,2],[2,-1]]};
  const DAS = .155, ARR = .035, LOCK = .5, RESETS = 15;
  const gravity = L => Math.max(.0008, Math.pow(Math.max(.05, .8-(Math.min(L,20)-1)*.007), Math.min(L,20)-1));
  const clock = (t,dec) => { t = Math.max(0,t); const m = Math.floor(t/60), s = t-m*60; return dec ? `${m}:${s.toFixed(1).padStart(4,'0')}` : `${m}:${String(Math.floor(s)).padStart(2,'0')}` };

  /* ---------- Azulejos ---------- */
  const bump = (c,s,lite,dark,shape) => { c.save(); c.translate(0,s*.035); c.fillStyle = c.strokeStyle = dark; shape(); c.restore(); c.fillStyle = c.strokeStyle = lite; shape() };
  const petal = (c,a,r,w) => { c.save(); c.rotate(a); c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(w,-r*.5,0,-r); c.quadraticCurveTo(-w,-r*.5,0,0); c.fill(); c.restore() };
  const MOTIF = {
    I(c,s,l,d){ c.lineWidth = s*.085; c.lineCap = 'round'; for (const y of [-.15,.13]) bump(c,s,l,d,() => { c.beginPath(); c.moveTo(-s*.28,s*y); c.bezierCurveTo(-s*.16,s*(y-.17),-s*.1,s*(y-.12),0,s*y); c.bezierCurveTo(s*.1,s*(y+.12),s*.16,s*(y+.17),s*.28,s*y); c.stroke() }) },
    J(c,s,l,d){ bump(c,s,l,d,() => { for (const a of [0,Math.PI/4]){ c.save(); c.rotate(a); c.fillRect(-s*.2,-s*.2,s*.4,s*.4); c.restore() } }); dot(c,0,0,s*.115,d); dot(c,0,0,s*.05,l) },
    L(c,s,l,d){ bump(c,s,l,d,() => { c.beginPath(); for (let i=0;i<16;i++){ const a = i*TAU/16, r = i%2 ? s*.2 : s*.33; c.lineTo(Math.cos(a)*r,Math.sin(a)*r) } c.closePath(); c.fill() }); dot(c,0,0,s*.13,d); dot(c,0,-s*.01,s*.075,l) },
    O(c,s,l,d){ bump(c,s,l,d,() => { for (let i=0;i<4;i++) petal(c,Math.PI/4+i*Math.PI/2,s*.38,s*.25) }); dot(c,0,0,s*.085,d) },
    S(c,s,l,d){ bump(c,s,l,d,() => { petal(c,Math.PI/4,s*.37,s*.32); petal(c,Math.PI*1.25,s*.37,s*.32) }); c.strokeStyle = d; c.lineWidth = s*.045; c.beginPath(); c.moveTo(-s*.2,s*.2); c.lineTo(s*.2,-s*.2); c.stroke() },
    T(c,s,l,d){ const q = s*.36; bump(c,s,l,d,() => { for (let i=0;i<4;i++){ c.save(); c.rotate(i*Math.PI/2); c.beginPath(); c.moveTo(-q,-q); c.lineTo(-q+s*.22,-q); c.arc(-q,-q,s*.22,0,Math.PI/2); c.closePath(); c.fill(); c.restore() } c.save(); c.rotate(Math.PI/4); c.fillRect(-s*.115,-s*.115,s*.23,s*.23); c.restore() }) },
    Z(c,s,l,d){ const k = r => { c.beginPath(); c.moveTo(0,-r); c.lineTo(r,0); c.lineTo(0,r); c.lineTo(-r,0); c.closePath(); c.fill() }; bump(c,s,l,d,() => k(s*.35)); c.fillStyle = d; k(s*.22); c.fillStyle = l; k(s*.11) },
    X(){}
  };
  function paintTile(c,k,s){
    const col = k==='X' ? '#a8715a' : COL[k], e = Math.max(.5,s*.025), r = s*.13, w = s-e*2;
    box(c,e,e,w,w,r,darken(col,.42));
    box(c,e,e,w,w-s*.085,r,vgrad(c,0,s,lighten(col,.2),col,darken(col,.08)));
    c.save(); c.translate(s/2,s/2-s*.035); MOTIF[k](c,s,k==='O' ? '#fff6d8' : lighten(col,.66),darken(col,k==='O' ? .26 : .3)); c.restore();
    // brillo del esmalte
    c.lineCap = 'round'; c.lineWidth = s*.06; c.strokeStyle = 'rgba(255,255,255,'+(k==='X'?.15:.6)+')'; c.beginPath(); c.moveTo(e+s*.075,s*.34); c.lineTo(e+s*.075,s*.19); c.quadraticCurveTo(e+s*.08,e+s*.08,s*.19,e+s*.075); c.lineTo(s*.44,e+s*.075); c.stroke();
  }
  const tile = (c,k,x,y,s) => sprite(c,`tt-${k}-${s}`,s,s,q => paintTile(q,k,s),x,y);
  const ghostTile = (c,k,x,y,s) => sprite(c,`tg-${k}-${s}`,s,s,q => { const l = lighten(COL[k],.34); box(q,1.2,1.2,s-2.4,s-2.4,s*.13,alpha(l,.26)); q.strokeStyle = l; q.lineWidth = 2; rr(q,2,2,s-4,s-4,s*.12); q.stroke() },x,y);
  const whiteTile = (c,x,y,s) => sprite(c,`tw-${s}`,s,s,q => box(q,.5,.5,s-1,s-1,s*.13,'#fffaf0'),x,y);
  function preview(c,k,cx,cy,s,dim){
    const m = SHAPE[k][0], xs = m.map(p => p[0]), ys = m.map(p => p[1]), w = Math.max(...xs)+Math.min(...xs)+1, h = Math.max(...ys)+Math.min(...ys)+1;
    if (dim) c.globalAlpha = .38; for (const [x,y] of m) tile(c,k,cx+(x-w/2)*s,cy+(y-h/2)*s,s); c.globalAlpha = 1;
  }

  /* ---------- Decorado ---------- */
  function wall(c,W,H){
    c.fillStyle = vgrad(c,0,H,'#4b1c38','#3c152d','#2f1024'); c.fillRect(0,0,W,H);
    // zócalo de azulejo grande en relieve
    const S = 50, ox = (W/2)%S;
    for (let y=-10,j=0;y<H;y+=S,j++) for (let x=ox-S;x<W+S;x+=S){
      box(c,x+1.5,y+1.5,S-3,S-3,5,'rgba(255,170,190,.035)');
      c.save(); c.translate(x+S/2,y+S/2); c.strokeStyle = 'rgba(255,190,190,.075)'; c.lineWidth = 2.5;
      for (let i=0;i<4;i++){ c.rotate(Math.PI/2); c.beginPath(); c.arc(-S/2+2,-S/2+2,17,0,Math.PI/2); c.stroke() }
      c.fillStyle = 'rgba(255,190,190,.055)'; for (let i=0;i<4;i++) petal(c,Math.PI/4+i*Math.PI/2,15,9); c.restore();
    }
    // luz cálida que entra por arriba a la izquierda
    const g = c.createRadialGradient(W*.1,0,10,W*.1,0,W*.95); g.addColorStop(0,'rgba(255,170,120,.26)'); g.addColorStop(1,'rgba(255,150,120,0)'); c.fillStyle = g; c.fillRect(0,0,W,H);
    for (const [x0,x1] of [[0,20],[W,W-20]]){ const v = c.createLinearGradient(x0,0,x1,0); v.addColorStop(0,WORLD); v.addColorStop(1,alpha(WORLD,0)); c.fillStyle = v; c.fillRect(Math.min(x0,x1),0,20,H) }
    for (const [y0,y1] of [[0,12],[H,H-22]]){ c.fillStyle = vgrad(c,y0,y1,WORLD,alpha(WORLD,0)); c.fillRect(0,Math.min(y0,y1),W,Math.abs(y1-y0)) }
  }
  function frame(c,x,y,w,h,t){
    box(c,x-t+2,y-t+6,w+t*2,h+t*2,9,'rgba(18,3,12,.45)');
    box(c,x-t,y-t,w+t*2,h+t*2,8,'#a97d5c'); box(c,x-t,y-t,w+t*2,h+t*2-3,8,vgrad(c,y,y+h,'#f6e4c4','#e3c79f'));
    const n = Math.round(h/26), dia = (X,Y,k) => { const r = t*.3; poly(c,[[X,Y-r],[X+r,Y],[X,Y+r],[X-r,Y]],k%2 ? '#2e8f8d' : '#c5476f') };
    for (let i=0;i<=n;i++){ dia(x-t/2,y+i*h/n,i); dia(x+w+t/2,y+i*h/n,i) }
    const m = Math.round(w/26); for (let i=1;i<m;i++){ dia(x+i*w/m,y-t/2,i); dia(x+i*w/m,y+h+t/2-1,i) }
    c.fillStyle = '#1c0815'; c.fillRect(x-1.5,y-1.5,w+3,h+3);
  }
  function bed(c,x,y,s){
    c.fillStyle = vgrad(c,y,y+20*s,'#32132a','#260c1e'); c.fillRect(x,y,s*10,s*20);
    for (let j=0;j<20;j++) for (let i=0;i<10;i++){ box(c,x+i*s+1.2,y+j*s+1.2,s-2.4,s-2.4,3,(i+j)%2 ? 'rgba(255,190,200,.04)' : 'rgba(255,190,200,.065)') }
    c.fillStyle = vgrad(c,y,y+14,'rgba(0,0,0,.45)','rgba(0,0,0,0)'); c.fillRect(x,y,s*10,14);
  }
  function plaque(c,x,y,w,h,label){
    box(c,x+1,y+4,w,h,11,'rgba(18,3,12,.45)'); box(c,x,y,w,h,11,'#b98e69'); box(c,x,y,w,h-2.5,11,'#f0dab6'); box(c,x+4.5,y+4.5,w-9,h-11.5,7.5,'#331228');
    if (label){ text(c,label,x+w/2,y+18,{size:12,color:CREAM,body:true,weight:700}) }
  }
  function pot(c,x,y,w,h,col,stripe){ // base centrada en x,y
    c.fillStyle = 'rgba(18,3,12,.35)'; c.beginPath(); c.ellipse(x,y,w*.55,3,0,0,TAU); c.fill();
    const body = () => { c.beginPath(); c.moveTo(x-w*.22,y-h); c.lineTo(x+w*.22,y-h); c.bezierCurveTo(x+w*.2,y-h*.78,x+w*.55,y-h*.75,x+w*.5,y-h*.42); c.bezierCurveTo(x+w*.46,y-h*.15,x+w*.3,y-h*.08,x+w*.26,y); c.lineTo(x-w*.26,y); c.bezierCurveTo(x-w*.3,y-h*.08,x-w*.46,y-h*.15,x-w*.5,y-h*.42); c.bezierCurveTo(x-w*.55,y-h*.75,x-w*.2,y-h*.78,x-w*.22,y-h); c.closePath() };
    c.save(); body(); c.fillStyle = col; c.fill(); c.clip(); c.fillStyle = darken(col,.22); c.fillRect(x+w*.18,y-h,w,h); c.fillStyle = stripe; c.fillRect(x-w,y-h*.52,w*2,h*.17); c.fillStyle = darken(stripe,.2); c.fillRect(x+w*.18,y-h*.52,w,h*.17); c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(x-w*.28,y-h*.58,w*.06,h*.12,.2,0,TAU); c.fill(); c.restore();
    box(c,x-w*.29,y-h-3,w*.58,5,2.5,lighten(col,.12));
  }
  function shelf(c,x,y,w){ box(c,x,y+3,w,9,3,'rgba(18,3,12,.4)'); box(c,x,y,w,8,3,'#8d5032'); box(c,x,y,w,4.5,2.5,'#b8714a'); for (const k of [x+12,x+w-18]) poly(c,[[k,y+8],[k+6,y+8],[k+6,y+17]],'#713c26') }
  function kiln(c,x,y){ // x centro, y suelo
    c.fillStyle = 'rgba(18,3,12,.4)'; c.beginPath(); c.ellipse(x,y,52,5,0,0,TAU); c.fill();
    box(c,x-12,y-138,24,40,3,'#7d3a2c'); box(c,x-12,y-138,9,40,3,'#a1503b'); box(c,x-16,y-142,32,8,3,'#c06a4d');
    c.beginPath(); c.moveTo(x-47,y); c.lineTo(x-47,y-54); c.bezierCurveTo(x-47,y-128,x+47,y-128,x+47,y-54); c.lineTo(x+47,y); c.closePath(); c.fillStyle = '#b5563f'; c.fill();
    c.save(); c.clip(); c.fillStyle = '#93412f'; c.fillRect(x+22,y-130,40,130); c.strokeStyle = 'rgba(70,20,18,.35)'; c.lineWidth = 2;
    for (let j=0;j<9;j++){ c.beginPath(); c.moveTo(x-50,y-j*13); c.lineTo(x+50,y-j*13); c.stroke(); for (let i=-3;i<4;i++){ c.beginPath(); c.moveTo(x+i*19+(j%2)*9,y-j*13); c.lineTo(x+i*19+(j%2)*9,y-j*13-13); c.stroke() } }
    c.fillStyle = 'rgba(255,200,150,.2)'; c.beginPath(); c.ellipse(x-24,y-82,13,20,.6,0,TAU); c.fill(); c.restore();
    c.beginPath(); c.arc(x,y-34,32,Math.PI,0); c.lineTo(x+32,y-8); c.lineTo(x-32,y-8); c.closePath(); c.fillStyle = '#e8cda2'; c.fill();
    c.beginPath(); c.arc(x,y-34,24,Math.PI,0); c.lineTo(x+24,y-8); c.lineTo(x-24,y-8); c.closePath(); c.fillStyle = '#2b0b12'; c.fill();
    box(c,x-38,y-10,76,10,3,'#d9b284');
  }
  function brushes(c,x,y){
    for (const [dx,a,k,t] of [[-6,-.22,'#e9b04a','#27a9a5'],[1,.02,'#d98a56','#d94a86'],[7,.2,'#e9b04a','#3466c4']]){ c.save(); c.translate(x+dx,y-22); c.rotate(a); box(c,-1.7,-30,3.4,34,1.5,k); box(c,-2.6,-35,5.2,7,1,'#cfc3b5'); c.beginPath(); c.moveTo(-3,-35); c.quadraticCurveTo(-4,-43,0,-48); c.quadraticCurveTo(4,-43,3,-35); c.fillStyle = t; c.fill(); c.restore() }
    box(c,x-14,y-26,28,26,5,'#efe1c8'); box(c,x+5,y-26,9,26,4,'#d4bf9f'); box(c,x-14,y-17,28,6,0,'#3466c4');
  }
  function bowl(c,x,y,w,col,paint){ c.beginPath(); c.moveTo(x-w/2,y-12); c.quadraticCurveTo(x-w*.4,y,x-w*.15,y); c.lineTo(x+w*.15,y); c.quadraticCurveTo(x+w*.4,y,x+w/2,y-12); c.closePath(); c.fillStyle = col; c.fill(); c.fillStyle = lighten(col,.25); c.beginPath(); c.ellipse(x,y-12,w/2,4,0,0,TAU); c.fill(); c.fillStyle = paint; c.beginPath(); c.ellipse(x,y-11.6,w*.4,2.6,0,0,TAU); c.fill() }

  /* ---------- Robot: colocación con heurística de Dellacherie + un paso de anticipación ---------- */
  const POP = new Uint8Array(4096); for (let i=1;i<4096;i++) POP[i] = POP[i>>1]+(i&1);
  const MASK = {}; for (const k of KINDS) MASK[k] = SHAPE[k].map(m => { const x0 = Math.min(...m.map(p => p[0])), x1 = Math.max(...m.map(p => p[0])), rows = []; for (let y=0;y<SIZE[k];y++){ let b = 0; for (const [x,q] of m) if (q===y) b |= 1<<(x-x0); if (b) rows.push([y,b]) } return {x0, w:x1-x0+1, rows} });
  const VARIANTS = {I:[0,1], O:[0], S:[0,1], Z:[0,1], J:[0,1,2,3], L:[0,1,2,3], T:[0,1,2,3]};
  function place(rows,k,r,col){ // col = columna de la celda más a la izquierda; cae recto
    const m = MASK[k][r]; let y = 0; const fits = y => { for (const [q,b] of m.rows){ const Y = y+q; if (Y >= ROWS || (Y >= 0 && rows[Y] & (b<<col))) return false } return true };
    if (!fits(0)) return null; while (fits(y+1)) y++;
    const out = rows.slice(); let lines = 0, low = 0; for (const [q,b] of m.rows){ out[y+q] |= b<<col; low = Math.max(low,ROWS-y-q) }
    const kept = out.filter(v => v !== 1023); lines = ROWS-kept.length; while (kept.length < ROWS) kept.unshift(0);
    return {rows:kept, lines, land:low, top:y+m.rows[0][0]};
  }
  function judge(p,calmStack){
    const R = p.rows; let rt = 0, ct = 0, holes = 0, wells = 0, cover = 0, h = 0; const run = new Uint8Array(10);
    for (let y=0;y<ROWS;y++){ const r = R[y]; if (r && !h) h = ROWS-y;
      const e = r<<1|1|2048; rt += POP[(e^e>>1)&2047]; ct += POP[r^(y ? R[y-1] : 0)]; cover |= r; holes += POP[cover&~r&1023];
      const w = ~r & (r<<1|1) & (r>>1|512) & 1023; for (let x=0;x<10;x++) if (w>>x&1){ run[x]++; if (!(calmStack && x===9)) wells += run[x] } else run[x] = 0 }
    ct += POP[R[ROWS-1]^1023];
    let v = -p.land*1.6 - rt*3.2 - ct*9.3 - holes*9 - wells*3.4 - Math.max(0,h-9)**2*1.2;
    if (calmStack){ v += p.lines===4 ? 120 : p.lines ? -10*(4-p.lines) : 0; for (let y=0;y<ROWS;y++) if (R[y]>>9&1) v -= 7 } else v += p.lines*p.lines*5;
    if (p.top < HID) v -= 500; return v;
  }
  function options(rows,k){ const L = []; for (const r of VARIANTS[k]) for (let x=0;x+MASK[k][r].w<=10;x++){ const p = place(rows,k,r,x); if (p) L.push(Object.assign(p,{k,r,x})) } return L }
  function think(rows,cur,alt,next){
    let top = 0; while (top<ROWS && !rows[top]) top++; const calmStack = ROWS-top < 11; let all = [];
    for (const [k,hold] of [[cur,false],[alt,true]]) if (k && (!hold || alt !== cur)) for (const p of options(rows,k)){ p.hold = hold; p.v = judge(p,calmStack) - (hold ? 1 : 0); all.push(p) }
    all.sort((a,b) => b.v-a.v); all = all.slice(0,7); let best = null;
    for (const p of all){ let q = -1e9; for (const n of options(p.rows,next)) q = Math.max(q,judge(n,calmStack)); p.t = p.v*.5+q + (p.lines===4 ? 60 : 0); if (!best || p.t > best.t) best = p }
    return best;
  }

  /* ---------- Música original (re menor, aire de taller) ---------- */
  const e8 = s => s.trim().split(/\s+/).map(n => n==='.' ? '. .' : n==='-' ? '- -' : n+' -').join(' ');
  const CH = {Dm:['D2','A2','D4+F4+A4'],Bb:['A#1','F2','D4+F4+A#4'],C:['C2','G2','C4+E4+G4'],Gm:['G1','D2','D4+G4+A#4'],A:['A1','E2','C#4+E4+A4'],F:['F1','C2','C4+F4+A4']};
  const PROG = 'Dm Bb C Dm Gm Dm A Dm F C Bb F Gm Dm A A'.split(' ');
  const song = {bpm:112, swing:.06, tracks:[
    {w:'triangle', v:.13, len:.9, seq:e8(`D4 . F4 A4 - G4 F4 .  D5 - C5 A#4 - A4 G4 .  E4 . G4 C5 - A#4 A4 G4  A4 - - F4 D4 - . .
      G4 . A#4 D5 - C5 A#4 .  A4 - F4 A4 D5 - A4 .  C#5 - E5 C#5 A4 - G4 E4  F4 - E4 D4 - - . .
      C5 . A4 F4 . A4 C5 .  A#4 - G4 E4 - G4 A#4 .  D5 . F5 D5 - A#4 D5 .  C5 - - A4 F4 - . .
      A#4 . D5 G5 - F5 D5 .  F5 - E5 D5 - A4 F4 .  E4 G4 A4 C#5 - E5 G5 -  F5 E5 C#5 A4 - - . .`)},
    {w:'triangle', v:.2, len:.8, seq:PROG.map(k => { const [a,b] = CH[k]; return e8(`${a} - . ${a} ${b} - ${a} .`) })},
    {w:'sawtooth', v:.045, lp:1500, len:.5, seq:PROG.map(k => { const q = CH[k][2]; return `. . . . ${q} . . ${q} . . . . ${q} . ${q} .` })},
    {w:'sine', v:.05, len:1.6, seq:PROG.map(k => { const [x,y,z] = CH[k][2].split('+').map(n => n.replace(/\d/,d => +d+1)); return `${x} . . ${y} . . ${z} . . ${y} . . ${z} . ${x} .` })}
  ], drums:{k:'x.......x..x....|x.......x.....x.', s:'....x.......x...|....x.......x..x', h:'x.x.x.xxx.x.x.x.'}};

  Arcade.add({
    id:'tetris', name:'Tetris', w:500, h:560, color:'#e0457b', world:WORLD,
    tagline:'Encaja azulejos, completa filas y que no se te llene la pared.',
    how:[['Flechas / arrastrar','Mover y bajar'],['Arriba / toque','Girar (Z, al revés)'],['Espacio / deslizar abajo','Soltar de golpe'],['C / deslizar arriba','Guardar la pieza']],
    levels:'libre', levelNames:n => ['Aprendiz','Alfarero','Esmaltador','Azulejero','Oficial','Ceramista','Maestro','Gran maestro'][Math.min(7,Math.floor((n-1)/2))],
    options:[{id:'modo',label:'Modo',choices:[{id:'maraton',label:'Maratón'},{id:'sprint',label:'40 líneas'},{id:'ultra',label:'Contrarreloj 2 min'}]}],
    trophies:[{id:'diez',name:'Primera hornada',desc:'Completa 10 líneas en una partida'},{id:'tetris',name:'Cuatro de golpe',desc:'Completa 4 líneas con una sola pieza'},{id:'racha',name:'Cadena de montaje',desc:'Completa líneas con 5 piezas seguidas'},{id:'tspin',name:'Giro de muñeca',desc:'Completa 2 líneas con un T-spin'},{id:'maestro',name:'Maestro azulejero',desc:'Llega al nivel 10 en Maratón'}],
    song, demoLevel:1,
    pad:[{a:'left',label:'◀',area:'l',hold:true},{a:'right',label:'▶',area:'l',hold:true},{a:'down',label:'▼',area:'l',hold:true},{a:'flag',label:'Guardar',area:'r'},{a:'up',label:'↻',area:'r'},{a:'action',label:'Soltar',area:'r'}],
    view:a => a < .74 ? {w:Math.round(clamp(606*a,300,380)), h:606} : {w:500, h:560},
    create(h,A){ return {
      start(level,carry){
        this.mode = h.net ? 'duelo' : h.opt('modo') || 'maraton'; this.br = h.net ? A.rng(h.net.seed) : null; Object.assign(this,{inc:0,sent:0,rb:'',ft:0,mine:null,rdead:null,fin:0,done:false,won:false}); this.first = level; this.lines = carry ? this.lines||0 : 0; this.base = this.lines;
        this.b = Array.from({length:ROWS},() => Array(COLS).fill(null)); this.off = new Float32Array(ROWS); this.offV = new Float32Array(ROWS);
        this.bag = []; this.q = []; while (this.q.length < 6) this.q.push(this.draw7());
        Object.assign(this,{hold:null,held:false,combo:-1,b2b:false,clk:0,pieces:0,tetrises:0,maxCombo:0,clr:null,p:null,buf:[],dir:0,das:0,arr:0,grav:0,fallen:null,trail:[],sq:null,by:0,bv:0,danger:0,panic:false,glow:0,joy:0,shine:-1,nextA:1,holdA:1,deadT:0,ended:false,gest:null,blink:3,plan:null,botT:.4});
        h.tempo(1); this.spawn();
      },
      draw7(){ if (!this.bag.length){ this.bag = KINDS.slice(); for (let i=6;i>0;i--){ const j = this.br ? Math.floor(this.br()*(i+1)) : h.ri(0,i); [this.bag[i],this.bag[j]] = [this.bag[j],this.bag[i]] } } return this.bag.pop() },
      free(k,r,x,y){ for (const [a,b] of SHAPE[k][r]){ const X = x+a, Y = y+b; if (X<0 || X>=COLS || Y>=ROWS || (Y>=0 && this.b[Y][X])) return false } return true },
      spawn(kind){
        const k = kind || this.q.shift(); if (!kind){ this.q.push(this.draw7()); this.nextA = 0; this.held = false }
        const p = this.p = {k, r:0, x:k==='O' ? 4 : 3, y:HID-2, n:(this.serial = (this.serial||0)+1), spin:false, kick:0, lock:0, resets:0, low:0, rotA:0}; this.grav = 0; this.plan = null;
        if (!this.free(k,0,p.x,p.y)){ p.vx = p.x; p.vy = p.y; this.finish(); return }
        if (this.free(k,0,p.x,p.y+1)) p.y++;
        p.low = p.y; p.vx = p.x; p.vy = p.y-.9;
        const buf = this.buf; this.buf = []; for (const a of buf) if (this.p === p) this.input(a);
      },
      finish(){
        if (this.ended) return; this.ended = true; this.lastP = this.p; if (h.net){ this.mine = h.net.time(); this.fin = .5; h.net.send('dead',{t:this.mine}); return } h.sfx('lose'); h.fx.shake(7); h.buzz(120); h.tempo(1);
        h.over({title:'Pared llena', text:this.mode==='sprint' ? `Te faltaban ${Math.max(0,40-this.lines)} líneas.` : 'Las piezas han llegado arriba.', stats:this.stats()});
      },
      /* --- Duelo con un amigo --- */
      settle(w){
        if (this.done) return; this.done = true; this.ended = true; this.won = w; if (!this.lastP) this.lastP = this.p; h.sfx(w ? 'win' : 'lose'); h.tempo(1); const l = this.lay;
        if (w) h.fx.burst(l.x+5*l.s,l.y+8*l.s,{n:90,shape:'confetti',colors:Object.values(COL),speed:420,life:2,size:9}); else h.fx.shake(7);
        h.over({title:w ? '¡Has ganado!' : `Gana ${h.net.rival}`, text:w ? `A ${h.net.rival} se le ha llenado la pared.` : 'Se te ha llenado la pared.', win:w, stats:[['Líneas',this.lines],['Filas enviadas',this.sent],['Tiempo',clock(this.clk)],['Mejor racha',this.maxCombo]]});
      },
      onNet(t,d){
        if (this.done) return;
        if (t==='b'){ const s = String(d.b||''); if (s.length===200) this.rb = s; this.rinc = clamp(+d.i||0,0,20) }
        else if (t==='atk'){ const n = clamp(Math.floor(+d.n||0),0,12); this.inc = Math.min(20,this.inc+n); h.sfx('error'); this.joy = 0 }
        else if (t==='dead'){ this.rdead = +d.t||0; if (this.mine===null) this.settle(true) }
      },
      netTick(dt){
        if (this.done) return; if (!this.ended) this.level = 1+Math.min(14,Math.floor(h.net.time()/30));
        if (this.mine!==null && (this.fin -= dt) <= 0) return this.settle(this.rdead!==null && this.rdead < this.mine);
        if ((this.ft += dt) < .1) return; this.ft = 0; const g = this.b.slice(HID).map(r => r.map(v => v||'.')); const p = this.p; if (p) for (const [x,y] of SHAPE[p.k][p.r]){ const Y = p.y+y-HID; if (Y >= 0 && Y < 20) g[Y][p.x+x] = p.k }
        h.net.fast('b',{b:g.map(r => r.join('')).join(''),i:this.inc});
      },
      attack(n,ts,chain,pc){
        let a = (ts===2 ? [0,2,4,6,6] : ts===1 ? [0,0,1,1,1] : [0,0,1,2,4])[n]+(chain ? 1 : 0)+[0,0,1,1,2,2,3,3,4][Math.min(8,this.combo)]+(pc ? 6 : 0);
        const c = Math.min(a,this.inc); this.inc -= c; a -= c; if (a > 0){ this.sent += a; h.net.send('atk',{n:a}) }
      },
      rise(){ // filas del rival: suben por debajo con un hueco
        const n = Math.min(8,this.inc); if (!n) return true; this.inc -= n; const hole = Math.floor(Math.random()*COLS), top = this.b.splice(0,n); for (let i=0;i<n;i++) this.b.push(Array.from({length:COLS},(_,x) => x===hole ? null : 'X'));
        this.sq = null; this.trail = []; this.bv -= 160; h.sfx('drop',{pitch:.6}); h.fx.shake(2+n*.6); if (top.some(r => r.some(Boolean))){ this.finish(); return false } return true
      },
      rival(c,l){
        const tall = l.tall, s = tall ? 3.7 : 9, w = s*10, hh = s*20, [x,y] = tall ? [this.W-w-9,8] : [10,146];
        if (!tall){ sprite(c,'trv',112,220,q => { q.translate(6,6); box(q,0,0,100,208,8,'#4a1c2c'); box(q,2,2,96,204,7,'#6b2c40') },-1,112); text(c,h.net.rival,55,131,{size:11,color:CREAM,body:true,weight:700,max:90}) }
        box(c,x-2,y-2,w+4,hh+4,3,'#1a0812'); for (let i=0;i<this.rb.length;i++){ const k = this.rb[i]; if (k==='.') continue; c.fillStyle = COL[k]||'#8a7a80'; c.fillRect(x+(i%10)*s,y+Math.floor(i/10)*s,s-(tall?.3:.8),s-(tall?.3:.8)) }
        if (this.rinc){ c.fillStyle = '#ff5a3c'; c.fillRect(x-2,y+hh-Math.min(20,this.rinc)*s,2.5,Math.min(20,this.rinc)*s) }
      },
      stats(){ return [['Líneas',this.lines],['Tiempo',clock(this.clk,this.mode==='sprint')],['Tetris',this.tetrises],['Mejor racha',this.maxCombo]] },

      /* --- Movimiento --- */
      grounded(){ const p = this.p; return !this.free(p.k,p.r,p.x,p.y+1) },
      touched(){ const p = this.p; if (p.resets < RESETS){ p.lock = 0; p.resets++ } p.spin = false },
      shift(d,quiet){ const p = this.p; if (!p || !this.free(p.k,p.r,p.x+d,p.y)) return false; p.x += d; this.touched(); if (!quiet) h.sfx('move'); return true },
      turn(d){
        const p = this.p; if (p.k==='O'){ h.sfx('rotate'); return true }
        const to = (p.r+d+4)%4, T = (p.k==='I' ? KI : KJ)[''+p.r+to];
        for (let i=0;i<5;i++){ const x = p.x+T[i][0], y = p.y-T[i][1]; if (this.free(p.k,to,x,y)){ p.x = x; p.y = y; p.r = to; p.rotA = -d; this.touched(); p.spin = true; p.kick = i; if (p.y > p.low){ p.low = p.y; p.resets = 0 }
          const t = this.tspin(); h.sfx('rotate',{pitch:t ? 1.5 : 1}); if (t) this.joy = Math.max(this.joy,.4); return true } }
        h.sfx('tick',{pitch:.6}); return false;
      },
      drop1(){ const p = this.p; p.y++; p.lock = 0; p.spin = false; if (p.y > p.low){ p.low = p.y; p.resets = 0 } },
      soft(){ if (this.p && !this.grounded()){ this.drop1(); this.score++; this.grav = 0; return true } return false },
      hard(){
        const p = this.p; let n = 0; const y0 = p.vy; while (!this.grounded()){ p.y++; n++ } if (n) p.spin = false; this.score += n*2;
        const cols = {}; for (const [x,y] of SHAPE[p.k][p.r]) if (cols[x]===undefined || y < cols[x]) cols[x] = y;
        if (n > 1) for (const x in cols) this.trail.push({x:p.x+ +x, y0:y0+cols[x], y1:p.y+cols[x], k:p.k, t:0});
        p.vx = p.x; p.vy = p.y; p.rotA = 0; this.bv += 60+Math.min(16,n)*9; h.sfx('drop',{pitch:1.1-Math.min(16,n)*.015}); h.buzz(12); this.dust(p,4+Math.min(8,n>>1)); this.lock(true);
      },
      swap(){
        if (this.held){ h.sfx('error'); return } const k = this.p.k, o = this.hold; this.hold = k; this.holdA = 0; h.sfx('flag'); this.p = null;
        if (o) this.spawn(o); else this.spawn(); this.held = true;
      },
      tspin(){ // 0 nada, 1 mini, 2 completo
        const p = this.p; if (p.k!=='T' || !p.spin) return 0; const F = (x,y) => { const X = p.x+x, Y = p.y+y; return X<0 || X>=COLS || Y>=ROWS || (Y>=0 && !!this.b[Y][X]) };
        const c = [F(0,0),F(2,0),F(2,2),F(0,2)], n = c.filter(Boolean).length; if (n < 3) return 0;
        return (c[p.r] && c[(p.r+1)%4]) || p.kick===4 ? 2 : 1;
      },
      lock(hard){
        const p = this.p, ts = this.tspin(), cells = SHAPE[p.k][p.r].map(([x,y]) => [p.x+x,p.y+y]); this.pieces++;
        for (const [x,y] of cells) if (y>=0) this.b[y][x] = p.k;
        this.sq = {cells, k:p.k, t:0, hard}; if (!hard) h.sfx('bounce',{pitch:.7});
        const rows = []; for (let y=0;y<ROWS;y++) if (this.b[y].every(Boolean)) rows.push(y);
        const n = rows.length, L = this.level;
        if (!n && cells.every(c => c[1] < HID)){ this.finish(); return }
        this.p = null; this.lastX = p.x; let pts = 0, name = '';
        if (ts) pts = (ts===2 ? [400,800,1200,1600] : [100,200,400,400])[n]*L, name = ts===2 ? ['T-spin','T-spin simple','T-spin doble','T-spin triple'][n] : 'T-spin mini';
        else if (n) pts = [0,100,300,500,800][n]*L, name = ['','','Doble','Triple','¡Tetris!'][n];
        const cx = this.lay.x+5*this.lay.s;
        if (!n){ this.combo = -1; if (ts){ this.score += pts; h.fx.text(cx,this.cy(p.y),name,{size:18,color:'#ffd2e2',stroke:'#4a1235'}); h.fx.text(cx,this.cy(p.y)+22,'+'+pts,{size:14,stroke:'#4a1235'}) } if (h.net && !this.rise()) return; this.checkDanger(); this.spawn(); return }
        const hardClear = n===4 || ts>0, chain = hardClear && this.b2b; if (chain) pts = Math.round(pts*1.5); this.b2b = hardClear;
        this.combo++; this.maxCombo = Math.max(this.maxCombo,this.combo+1); if (this.combo > 0) pts += 50*this.combo*L;
        const pc = this.b.every((r,y) => rows.includes(y) || r.every(v => !v)); if (h.net) this.attack(n,ts,chain,pc); if (pc) pts += (n===4 && chain ? 3200 : [0,800,1200,1800,2000][n])*L;
        this.score += pts; this.lines += n; if (n===4) this.tetrises++;
        // rótulos apilados
        const tags = []; if (pc) tags.push(['¡Pared limpia!',19,'#fff3c4']); if (name) tags.push([name,n===4 ? 24 : 18,n===4 ? '#ffd34d' : '#ffd2e2']); if (chain) tags.push(['Doble golpe ×1,5',13,'#8fe6df']); if (this.combo > 0) tags.push([`Racha ×${this.combo+1}`,14,'#ffc08a']); tags.push(['+'+pts,15,'#fff']);
        let ty = clamp(this.cy(ROWS-this.height())-tags.reduce((a,q) => a+q[1]+8,0)+4,this.lay.y+58,this.lay.y+20*this.lay.s-90); for (const [s,z,k] of tags){ h.fx.text(cx,ty,s,{size:z,color:k,stroke:'#3a0e2a',life:1.1}); ty += z+8 }
        this.clr = {rows, t:0, n, hit:new Set(), d:(n===4 ? .46 : .34)*(this.mode==='maraton' ? 1 : .75)};
        h.sfx('clear',{pitch:1+Math.min(8,this.combo)*.07}); if (n===4 || pc || ts===2){ h.fx.stop(70); h.fx.shake(6); h.sfx('explode'); h.buzz(60); this.joy = 1.8; h.fx.flash('#ffe9c0',.28) } else { h.fx.shake(1.5+n); this.joy = Math.max(this.joy,.9) }
        this.glow = Math.min(1,.45+n*.12+this.combo*.1);
        if (this.lines >= 10) h.trophy('diez'); if (n===4) h.trophy('tetris'); if (this.combo >= 4) h.trophy('racha'); if (ts && n >= 2) h.trophy('tspin');
      },
      collapse(){
        const {rows} = this.clr, map = []; for (let y=ROWS-1;y>=0;y--) if (!rows.includes(y)) map.push(y);
        const nb = [], off = new Float32Array(ROWS); for (let i=0;i<ROWS;i++){ const src = map[i], y = ROWS-1-i; nb[y] = src===undefined ? Array(COLS).fill(null) : this.b[src]; off[y] = src===undefined ? 0 : src-y }
        this.b = nb; this.off = off; this.offV = new Float32Array(ROWS); this.clr = null; this.sq = null; this.landed = false;
        if (this.mode==='sprint' && this.lines >= 40){ this.win40(); return }
        if (this.mode!=='sprint' && !h.net){ const L = this.first+Math.floor((this.lines-this.base)/10); if (L > this.level){ this.level = L; h.levelUp(L); h.sfx('levelup'); this.shine = 0; this.joy = 1.6; const l = this.lay; for (const s of [0,1]) h.fx.burst(l.x+s*10*l.s,l.y+20*l.s,{n:26,shape:'confetti',colors:Object.values(COL),speed:480,angle:-Math.PI/2+(s ? -.35 : .35),spread:.6,life:1.5,size:8}); if (L >= 10 && this.mode==='maraton') h.trophy('maestro') } }
        this.checkDanger(); this.spawn();
      },
      win40(){ this.ended = true; const b = h.load('t40',0), rec = !b || this.clk < b; if (rec) h.save('t40',this.clk); h.sfx('win'); h.tempo(1);
        const l = this.lay; h.fx.burst(l.x+5*l.s,l.y+8*l.s,{n:90,shape:'confetti',colors:Object.values(COL),speed:420,life:2,size:9});
        h.over({title:'¡40 líneas!', text:rec ? 'Es tu mejor tiempo.' : `Tu mejor tiempo es ${clock(b,true)}.`, stats:[['Tiempo',clock(this.clk,true)],['Piezas',this.pieces],['Piezas por segundo',(this.pieces/Math.max(1,this.clk)).toFixed(2)],['Tetris',this.tetrises]]}) },
      height(){ for (let y=0;y<ROWS;y++) if (this.b[y].some(Boolean)) return ROWS-y; return 0 },
      checkDanger(){ const H = this.height(), was = this.panic; this.panic = was ? H >= 12 : H >= 15; if (this.panic !== was){ h.tempo(this.panic ? 1.22 : 1); if (this.panic) h.sfx('error') } },

      /* --- Entrada --- */
      input(a){
        if (this.ended) return;
        if (!this.p){ if (a!=='action' && a!=='down' && this.buf.length < 3) this.buf.push(a); if (a==='left' || a==='right'){ this.dir = a==='left' ? -1 : 1; this.das = 0; this.arr = 0 } return }
        if (a==='left' || a==='right'){ this.dir = a==='left' ? -1 : 1; this.das = 0; this.arr = 0; this.shift(this.dir) }
        else if (a==='down') this.soft(); else if (a==='up') this.turn(1); else if (a==='rot') this.turn(-1); else if (a==='action') this.hard(); else if (a==='flag') this.swap();
      },
      pointer(e){
        const s = this.lay.s; if (e.type==='down'){ if (e.right){ this.input('rot'); this.gest = {done:true}; return } this.gest = {x:e.x,y:e.y,x0:e.x,y0:e.y,t:this.clk,n:this.p ? this.p.n : 0,moved:false,done:false}; return }
        const g = this.gest; if (!g) return;
        const flick = () => { const dx = e.x-g.x0, dy = e.y-g.y0; if (g.done || this.clk-g.t > .32 || Math.abs(dy) < Math.abs(dx)*1.3 || Math.abs(dy) < s*1.4) return false; g.done = true; if (dy > 0){ if (!g.n || (this.p && this.p.n===g.n)) this.input('action') } else this.input('flag'); return true };
        if (e.type==='move'){ if (g.done || g.up || !this.p) return;
          while (Math.abs(e.x-g.x) >= s*.9){ const d = Math.sign(e.x-g.x); g.x += d*s*.9; g.moved = true; this.shift(d) }
          if (this.p.n !== g.n){ g.y = e.y; return } // la siguiente pieza no hereda el arrastre hacia abajo
          if (e.y < g.y) g.y = e.y; while (e.y-g.y >= s && this.clk-g.t > .16){ g.y += s; g.moved = true; if (!this.soft()) break } }
        else if (e.type==='up'){ g.up = true; if (!flick() && Math.hypot(e.x-g.x0,e.y-g.y0) > s*.6) g.moved = true }
        else if (e.type==='swipe') flick();
        else if (e.type==='tap'){ if (g.moved || g.done) return; g.done = true; const H = this.lay.hold; if (e.x > H[0] && e.x < H[0]+H[2] && e.y > H[1] && e.y < H[1]+H[3]) this.input('flag'); else this.input('up') }
      },

      /* --- Bucle --- */
      update(dt){
        this.clk += dt; this.anim(dt); if (h.net) this.netTick(dt); if (this.ended) return;
        if (this.mode==='ultra' && this.clk >= 120 && !this.clr){ this.ended = true; h.sfx('win'); h.tempo(1); h.over({title:'¡Tiempo!', text:'Dos minutos justos.', stats:this.stats()}); return }
        // repetición lateral propia
        const H = h.held, want = this.dir<0 && H.has('left') ? -1 : this.dir>0 && H.has('right') ? 1 : H.has('left') ? -1 : H.has('right') ? 1 : 0;
        if (want !== this.dir){ this.dir = want; this.das = 0; this.arr = 0; if (want && this.p) this.shift(want) } else if (want){ this.das += dt; if (this.das >= DAS){ this.arr += dt; while (this.arr >= ARR){ this.arr -= ARR; if (!this.p || !this.shift(want,this.arr >= ARR)){ this.arr = Math.min(this.arr,ARR); break } } } }
        if (this.clr){ this.stepClear(dt); return }
        const p = this.p; if (!p) return; const softOn = H.has('down'), g = gravity(this.level), iv = softOn ? Math.min(g,Math.max(.012,g/20)) : g; this.grav += dt;
        while (this.grav >= iv && !this.grounded()){ this.grav -= iv; this.drop1(); if (softOn) this.score++; if (this.grounded()) h.sfx('tick',{pitch:.55}) }
        if (this.grounded()){ this.grav = 0; p.lock += dt; if (p.lock >= LOCK) this.lock(false) }
      },
      stepClear(dt){
        const C = this.clr, l = this.lay; C.t += dt; const k = C.t/C.d;
        for (const y of C.rows) for (let x=0;x<COLS;x++){ const id = y*10+x; if (C.hit.has(id) || k < .22+Math.abs(x-4.5)*.125) continue; C.hit.add(id); const col = COL[this.b[y][x]]||'#8a7a80'; h.fx.burst(l.x+(x+.5)*l.s,this.cy(y),{n:C.n===4 ? 5 : 4,colors:[col,lighten(col,.5),darken(col,.2)],speed:210,size:8,life:.55,gravity:900}) }
        if (k >= 1) this.collapse();
      },
      dust(p,n){ const l = this.lay, m = SHAPE[p.k][p.r]; for (const [x,y] of m) if (!m.some(q => q[0]===x && q[1]===y+1)) h.fx.burst(l.x+(p.x+x+.5)*l.s,this.cy(p.y+y)+l.s*.5,{n:Math.ceil(n/2),shape:'dot',colors:['#f3dfbd','#cda98c'],speed:90,angle:-Math.PI/2,spread:2.6,gravity:120,life:.4,size:6,area:l.s*.7}) },
      anim(dt){
        const p = this.p; if (p){ p.vx = lerp(p.vx,p.x,1-Math.exp(-dt*38)); p.vy = lerp(p.vy,p.y,1-Math.exp(-dt*32)); if (Math.abs(p.vy-p.y) > 3) p.vy = p.y-3; p.rotA *= Math.exp(-dt*30); if (Math.abs(p.rotA) < .01) p.rotA = 0 }
        for (const t of this.trail) t.t += dt; if (this.trail.length) this.trail = this.trail.filter(t => t.t < .28); if (this.sq && (this.sq.t += dt) > .24) this.sq = null;
        this.bv += (-this.by*900-this.bv*26)*dt; this.by += this.bv*dt;
        let hit = 0; for (let y=0;y<ROWS;y++) if (this.off[y] < 0 || this.offV[y]){ this.offV[y] += 95*dt; this.off[y] += this.offV[y]*dt; if (this.off[y] >= 0){ this.off[y] = 0; const v = this.offV[y]; this.offV[y] = v > 7 ? -v*.16 : 0; if (v > 7) hit = Math.max(hit,v) } } if (hit && !this.landed){ this.landed = true; h.sfx('drop',{pitch:1.4}); this.bv += hit*3 }
        this.danger = lerp(this.danger,this.panic ? 1 : 0,1-Math.exp(-dt*4)); this.glow = Math.max(.12+Math.min(.5,Math.max(0,this.combo)*.12),this.glow-dt*.5); this.joy = Math.max(0,this.joy-dt); this.nextA = Math.min(1,this.nextA+dt*6); this.holdA = Math.min(1,this.holdA+dt*5);
        if (this.shine >= 0){ this.shine += dt*1.5; if (this.shine > 1.4) this.shine = -1 } this.blink -= dt; if (this.blink < -.13) this.blink = 2+(this.pieces*7%5)*.6;
      },
      after(dt){ this.deadT += dt; this.clk2 = (this.clk2||0)+dt; const c = this.clk; this.anim(dt); this.clk = c },

      /* --- Dibujo --- */
      get lay(){ const W = this.W, H = this.H; if (this._l && this._l.W===W) return this._l; const tall = W < 420; let l;
        if (tall){ const s = 25, x = Math.round((W-250)/2), hw = 74; l = {tall,s,x,y:97,t:7,hold:[6,6,hw,78],next:[hw+12,6,W-hw-18-(h.net?52:0),78]} } else l = {tall,s:26,x:120,y:20,t:10,hold:[5,10,100,98],next:[395,10,100,296]};
        l.W = W; return this._l = l },
      cy(y){ return this.lay.y+(y-HID+.5)*this.lay.s },
      draw(c){
        const l = this.lay, W = this.W, H = this.H, s = l.s, T = (this.clk||0)+(this.clk2||0);
        sprite(c,`tbg-${W}${h.net?'n':''}`,W,H,q => { wall(q,W,H); this.props(q,l,W,H) },0,0);
        if (!l.tall){ this.fire(c,55,H-22,T); this.cat(c,445,H-23,T) }
        { const [x,y,w,hh] = l.hold; if (this.hold){ const k = ease.back(this.holdA), z = l.tall ? 14 : 19; c.save(); c.translate(x+w/2,y+(l.tall ? 50 : 60)); c.scale(k,k); preview(c,this.hold,0,0,z,this.held); c.restore() } else { c.globalAlpha = .55; text(c,'Vacío',x+w/2,y+(l.tall ? 50 : 58),{size:11,color:CREAM,body:true,weight:700}); c.globalAlpha = 1 } }
        this.nexts(c,l); if (h.net) this.rival(c,l);
        c.save(); c.translate(0,clamp(this.by,-6,6));
        sprite(c,`tfr-${W}`,W,H,q => { frame(q,l.x,l.y,s*10,s*20,l.t); bed(q,l.x,l.y,s) },0,0);
        c.save(); c.beginPath(); c.rect(l.x,l.y,s*10,s*20); c.clip();
        this.alarm(c,l,s,T); this.stack(c,l,s,T); this.active(c,l,s); this.sheen(c,l,s); if (this.inc){ const q = Math.min(20,this.inc)*s; c.fillStyle = '#ff5a3c'; c.fillRect(l.x,l.y+20*s-q,5,q) }
        c.restore(); c.restore();
      },
      props(c,l,W,H){
        plaque(c,...l.hold,'Guardada'); plaque(c,...l.next,l.tall ? '' : 'Siguientes');
        if (l.tall) return;
        // rincón izquierdo: cacharros y horno
        shelf(c,6,214,98); pot(c,30,214,34,56,'#2f8f8c','#f3dfbd'); pot(c,62,214,24,34,'#e6a33a','#c93a2c'); pot(c,88,214,24,46,'#efe1c8','#3466c4');
        shelf(c,6,306,98); for (let i=0;i<4;i++){ box(c,14,306-(i+1)*8,38,7,2,['#d94a86','#efe1c8','#3466c4','#e9812a'][i]); box(c,14,306-(i+1)*8,38,2.5,1.5,'rgba(255,255,255,.3)') } c.save(); c.translate(66,268); c.rotate(.12); paintTile(c,'T',36); c.restore();
        kiln(c,55,H-22);
        // rincón derecho: pinceles y cuencos sobre la mesa del gato
        shelf(c,396,384,98); brushes(c,418,384); bowl(c,453,384,24,'#c8694a','#d94a86'); bowl(c,480,384,22,'#efe1c8','#27a9a5');
        box(c,392,H-22,108,22,4,'#6d3823'); box(c,390,H-24,110,8,3,'#b8714a'); box(c,0,H-22,108,22,4,'#4f2220'); box(c,0,H-22,108,5,2,'#7a3a30');
      },
      fire(c,x,y,T){
        const g = this.glow||.12, f = .75+g*.6; c.save(); c.beginPath(); c.arc(x,y-34,24,Math.PI,0); c.lineTo(x+24,y-10); c.lineTo(x-24,y-10); c.closePath(); c.fillStyle = `rgba(255,110,40,${.25+g*.5})`; c.fill(); c.clip();
        for (const [k,w,hh,sp] of [['#e2492b',46,42,5],['#ff9a2e',32,31,7],['#ffe07a',17,19,9]]){ c.fillStyle = k; c.beginPath(); c.moveTo(x-w/2,y-8); for (let i=0;i<=4;i++){ const X = x-w/2+i*w/4, up = i===0||i===4 ? 4 : hh*f*(.72+.28*Math.sin(T*sp+i*2.1)); c.quadraticCurveTo(X-w/8+Math.sin(T*sp*.7+i)*2,y-8-up*.35,X,y-8-up) ; if (i<4) c.quadraticCurveTo(X+w/16,y-8-up*.5,X+w/8,y-12-hh*.2) } c.lineTo(x+w/2,y-8); c.closePath(); c.fill() }
        c.restore(); c.globalAlpha = .12+g*.25; sprite(c,'tglow',150,130,q => { const r = q.createRadialGradient(75,75,5,75,75,72); r.addColorStop(0,'rgba(255,150,70,1)'); r.addColorStop(1,'rgba(255,120,60,0)'); q.fillStyle = r; q.fillRect(0,0,150,130) },x-75,y-105); c.globalAlpha = 1;
      },
      cat(c,x,y,T){ // gato de porcelana que sigue la pieza con la mirada
        const D = this.danger||0, joy = this.joy > 0, hop = joy ? Math.abs(Math.sin(T*9))*5 : 0, br = Math.sin(T*2)*.8, blue = '#3466c4', por = '#f8eedb', sh = '#d9c4a6';
        c.fillStyle = 'rgba(18,3,12,.35)'; c.beginPath(); c.ellipse(x,y,30-hop,4,0,0,TAU); c.fill(); c.save(); c.translate(x+(D > .3 ? Math.sin(T*46)*D : 0),y-hop);
        c.strokeStyle = sh; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(20,-7); c.bezierCurveTo(42,-6,38,-34+Math.sin(T*1.6)*5,30,-32+Math.sin(T*1.6)*6); c.stroke();
        c.beginPath(); c.moveTo(-25,0); c.bezierCurveTo(-31,-30,-17,-48,0,-48); c.bezierCurveTo(17,-48,31,-30,25,0); c.closePath(); c.fillStyle = por; c.fill(); c.save(); c.clip(); c.fillStyle = sh; c.beginPath(); c.ellipse(31,-15,15,40,.15,0,TAU); c.fill(); c.restore();
        c.fillStyle = blue; c.save(); c.translate(0,-19); for (let i=0;i<6;i++) petal(c,i*TAU/6,11,6); c.restore(); dot(c,0,-19,2.8,'#f0bb35'); for (const k of [-1,1]) box(c,k*10-7,-7,14,7,3.5,k<0 ? '#fffaf0' : '#efe0c8');
        c.translate(0,-56+br+(D > .3 ? 4 : 0)); const ear = D > .3 ? 7 : 0;
        for (const k of [-1,1]){ poly(c,[[k*25,-6],[k*(23+ear),-29+ear*1.6],[k*7,-19]],k<0 ? por : '#eadbc0'); poly(c,[[k*21,-11],[k*(20.5+ear*.8),-23+ear*1.4],[k*12,-17]],'#e58aa6') }
        c.fillStyle = por; c.beginPath(); c.ellipse(0,0,28,22,0,0,TAU); c.fill(); c.save(); c.clip(); c.fillStyle = sh; c.beginPath(); c.ellipse(29,9,14,24,.4,0,TAU); c.fill(); c.fillStyle = blue; for (const k of [-6,0,6]) box(c,k-1.6,-23,3.2,k ? 8 : 11,1.6,blue); c.restore();
        const p = this.p, l = this.lay, tx = p ? l.x+(p.vx+1.5)*l.s : l.x+5*l.s, ty = p ? this.cy(p.vy) : 300, a = Math.atan2(ty-(y-56),tx-x), ex = Math.cos(a)*2.6, ey = Math.sin(a)*2.6;
        for (const k of [-1,1]){ const X = k*11; if (joy && D < .5){ c.strokeStyle = '#3a1730'; c.lineWidth = 3; c.beginPath(); c.arc(X,2,5,Math.PI*1.1,Math.PI*1.9); c.stroke() } else if (this.blink < 0){ box(c,X-5,0,10,2.6,1.3,'#3a1730') } else { dot(c,X,0,D > .3 ? 7.4 : 6.4,'#fff'); dot(c,X+ex,ey,D > .3 ? 2.6 : 4.1,'#3a1730'); dot(c,X+ex-1.2,ey-1.4,1.2,'#fff') } }
        poly(c,[[-2.8,7],[2.8,7],[0,10]],'#d94a86'); c.strokeStyle = '#3a1730'; c.lineWidth = 1.8; c.beginPath(); if (D > .3){ c.ellipse(0,14,3,2.6,0,0,TAU) } else { c.arc(-3,10.5,3,.1,Math.PI*.9); c.moveTo(6,10.8); c.arc(3,10.5,3,.1,Math.PI*.9) } c.stroke();
        c.restore();
      },
      nexts(c,l){
        const [x,y,w,hh] = l.next, k = ease.out(this.nextA), q = this.q;
        c.save(); rr(c,x+5,y+5,w-10,hh-12.5,7); c.clip();
        if (l.tall){ const n = h.net ? 3 : 4, st = (w-14)/n; box(c,x+8,y+9,st-2,hh-21,6,'rgba(255,200,210,.1)'); for (let i=0;i<=n;i++){ const j = i+1-k; if (i<n || k<1){ const a = i===n ? 0 : 1; if (a) preview(c,q[i],x+7+st*(j+.5),y+hh/2-1,i ? 12.5 : 14) } } }
        else { box(c,x+9,y+31,w-18,56,6,'rgba(255,200,210,.1)'); for (let i=0;i<5;i++){ const j = i+1-k, a = j<1 ? y+59+j*56 : y+115+(j-1)*47; preview(c,q[i],x+w/2,a,i ? 15 : 18) } }
        c.restore();
      },
      stack(c,l,s,T){
        for (const t of this.trail){ const k = 1-t.t/.28, x = l.x+t.x*s, y0 = l.y+(t.y0-HID)*s, y1 = l.y+(t.y1-HID)*s; const g = c.createLinearGradient(0,y0,0,y1), q = lighten(COL[t.k],.35); g.addColorStop(0,alpha(q,0)); g.addColorStop(1,alpha(q,.6*k)); c.fillStyle = g; const m = s*.5*(1-k)*.8; c.fillRect(x+m,y0,s-m*2,Math.max(0,y1-y0)) }
        const C = this.clr, dead = this.ended && !this.won && this.deadT > 0 && this.lines < (this.mode==='sprint' ? 40 : 1e9) && !(this.mode==='ultra' && this.clk >= 120);
        for (let y=0;y<ROWS;y++){ const row = this.b[y], Y = l.y+(y-HID+this.off[y])*s, cl = C && C.rows.includes(y); if (Y < l.y-s) continue;
          for (let x=0;x<COLS;x++){ const k = row[x]; if (!k) continue; const X = l.x+x*s;
            if (cl){ const u = C.t/C.d, at = .22+Math.abs(x-4.5)*.125; if (u >= at) continue; const z = clamp((u-at+.24)/.24,0,1), g = 1+z*.16, d = s*(g-1)/2; c.save(); c.translate(X-d,Y-d); c.scale(g,g); tile(c,k,0,0,s); c.globalAlpha = Math.max(z,Math.min(1,u*5)*.45); whiteTile(c,0,0,s); c.restore(); continue }
            tile(c,dead && (ROWS-y) < this.deadT*26 ? 'X' : k,X,Y,s) } }
        if (this.sq && !C){ const q = this.sq, k = q.t/.24; if (k < 1){ c.globalAlpha = (1-k)*(q.hard ? .75 : .45); for (const [x,y] of q.cells) whiteTile(c,l.x+x*s,l.y+(y-HID)*s,s); c.globalAlpha = 1 } }
      },
      active(c,l,s){
        const p = this.p || (this.ended ? this.lastP : null); if (!p) return; const m = SHAPE[p.k][p.r]; let gy = p.y;
        if (!this.ended && !this.off.some(v => v < -.05)){ while (this.free(p.k,p.r,p.x,gy+1)) gy++; if (gy > p.y) for (const [x,y] of m) ghostTile(c,p.k,l.x+(p.x+x)*s,l.y+(gy+y-HID)*s,s) }
        const n = SIZE[p.k]*s/2, warn = this.grounded && !this.ended && p.lock > 0 ? p.lock/LOCK : 0; c.save(); c.translate(l.x+p.vx*s+n,l.y+(p.vy-HID)*s+n); if (p.rotA) c.rotate(p.rotA*Math.PI/2);
        c.fillStyle = 'rgba(15,2,10,.35)'; for (const [x,y] of m) c.fillRect(x*s-n+3,y*s-n+4,s-1,s-1);
        for (const [x,y] of m){ tile(c,p.k,x*s-n,y*s-n,s); if (warn > .05){ c.globalAlpha = warn*.3; whiteTile(c,x*s-n,y*s-n,s); c.globalAlpha = 1 } } c.restore();
      },
      sheen(c,l,s){
        if (this.shine >= 0){ const y = l.y+s*20*(1.15-this.shine*1.1); c.fillStyle = vgrad(c,y-50,y+50,'rgba(255,235,190,0)','rgba(255,235,190,.35)','rgba(255,235,190,0)'); c.fillRect(l.x,y-50,s*10,100) }
      },
      alarm(c,l,s,T){
        if (this.danger > .02){ const a = this.danger*(.34+.12*Math.sin(T*7)); c.fillStyle = vgrad(c,l.y,l.y+s*6,`rgba(255,70,50,${a})`,'rgba(255,70,50,0)'); c.fillRect(l.x,l.y,s*10,s*6) }
      },
      hud(){
        if (h.net) return [{k:'Líneas',v:this.lines},{k:'Enviadas',v:this.sent},{k:'Velocidad',v:this.level}];
        if (this.mode==='sprint') return [{k:'Líneas',v:`${Math.min(40,this.lines)}/40`},{k:'Tiempo',v:clock(this.clk,true)}];
        if (this.mode==='ultra') return [{k:'Queda',v:clock(Math.ceil(120-this.clk))},{k:'Líneas',v:this.lines}];
        return [{k:'Líneas',v:this.lines},{k:'Progreso',p:((this.lines-this.base)%10)/10}];
      },

      /* --- Robot --- */
      bot(dt){
        const p = this.p; if (!p || this.clr || this.ended) return; this.botT -= dt; if (this.botT > 0) return;
        if (!this.plan){
          const rows = this.b.map(r => r.reduce((a,v,x) => v ? a|1<<x : a,0)), alt = this.held ? null : this.hold || this.q[0], next = this.q[0];
          this.plan = think(rows,p.k,alt,next) || {hold:false,r:0,x:4,k:p.k}; this.plan.miss = 0; this.botT = .1+h.rnd()*.16; return;
        }
        const g = this.plan, fast = gravity(this.level) < .2 ? .7 : 1;
        if (g.hold && !this.held){ const keep = g; h.press('flag'); if (this.p && this.p.k===keep.k){ keep.hold = false; this.plan = keep } this.botT = .18; return }
        if (g.x === undefined || g.miss > 3){ h.press('action'); this.botT = .15; return }
        if (p.r !== g.r){ const d = (g.r-p.r+4)%4, r0 = p.r; h.press(d===3 ? 'rot' : 'up'); if (p.r===r0) g.miss++; this.botT = (.075+h.rnd()*.05)*fast; return }
        const tx = g.x-MASK[p.k][g.r].x0; if (p.x !== tx){ const x0 = p.x; h.press(p.x < tx ? 'right' : 'left'); if (p.x===x0) g.miss++; this.botT = (.05+h.rnd()*.03)*fast; return }
        if (!g.sure){ g.sure = true; this.botT = .05+h.rnd()*.1; return }
        h.press('action'); this.botT = .12+h.rnd()*.12;
      }
    } }
  });
})();
