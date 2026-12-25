/* Geometry Dash: física pura (paso de 1/120 s) compartida por el juego y el robot, ocho mundos que laten con la música. */
(() => {
  const {clamp, lerp, ease, rng, mix, lighten, darken, alpha, text, rr, box, dot, poly, vgrad, sprite, TAU} = Arcade;

  /* ================= FÍSICA Y NIVELES ================= */
  const G = 240, S = 28, B = 30, X0 = 110, FPS = 120, DT = 1/FPS, CELL = 60;
  const JUMP = 1, LAND = 2, PAD = 4, ORB = 8, PORTAL = 16, DIE = 32, WIN = 64, FLIP = 128;
  const speedOf = l => Math.min(270 + (l-1)*20, 470);

  function build(lvl){
    const R = rng(lvl*7919 + 13), L = lvl, v = speedOf(lvl), len = 2400 + L*600;
    let obs = []; const portals = [], slabs = [];
    const add = (o,f) => { if (f){ o.y = G - o.y - o.h; o.f = 1 } obs.push(o) };
    const spike = (x,base,f) => add({k:'s', x, y:(base||G)-30, w:30, h:30}, f);
    const col = (x,n,f) => add({k:'b', x, y:G-30*n, w:30, h:30*n}, f);
    const gate = (x,mode) => portals.push({k:'p', x, w:24, mode});
    // Un trozo de recorrido; devuelve su longitud. f = colgado del techo
    function chunk(kind, x, f){
      switch (kind){
        case 's1': spike(x,0,f); return B;
        case 's2': spike(x,0,f); spike(x+B,0,f); return 2*B;
        case 's3': for (let i=0;i<(v<300?2:3);i++) spike(x+i*B,0,f); return 3*B;
        case 'hop': col(x,1,f); col(x+B,1,f); spike(x+2*B,0,f); spike(x+3*B,0,f); return 4*B;
        case 'stairs': col(x,1,f); col(x+B,2,f); col(x+2*B,2,f); return 3*B;
        case 'stairs3': [1,1,2,2,3,3].forEach((n,i) => col(x+i*B,n,f)); spike(x+6*B,0,f); spike(x+7*B,0,f); return 8*B;
        case 'plat': col(x,1,f); add({k:'b', plat:1, x:x+3*B, y:G-60, w:5*B, h:14}, f); for (let i=2;i<8;i++) spike(x+i*B,0,f); return 8*B;
        case 'bspike': for (let i=0;i<7;i++) col(x+i*B,1,f); spike(x+4*B, G-30, f); return 7*B;
        case 'pad': add({k:'pad', x, y:G-8, w:30, h:8}, f); for (let i=2;i<7;i++) spike(x+i*B,0,f); return 8*B;
        case 'rhythm': { const k = Math.max(4, Math.ceil((v*.45 + 25)/B)); spike(x,0,f); spike(x+k*B,0,f); spike(x+2*k*B,0,f); return (2*k+1)*B }
        case 'stones': { const k = Math.max(2, Math.round(v*.445/B) - 1); for (let i=0;i<4;i++){ const b0 = x+i*(k+1)*B; col(b0,1,f); col(b0+B,1,f); if (i<3) for (let j=2;j<=k;j++) spike(b0+j*B,0,f) } return (3*(k+1)+2)*B }
        case 'towers': col(x,2,f); col(x+B,2,f); for (let i=2;i<5;i++) spike(x+i*B,0,f); col(x+5*B,2,f); col(x+6*B,2,f); return 7*B;
        case 'orb': for (let i=0;i<7;i++) spike(x+i*B,0,f); add({k:'o', x:x+75, y:G-105, w:30, h:30}, f); return 7*B;
      }
      return B;
    }
    const space = () => Math.max(v*.42, 220 - L*14) + R()*100;
    // Tramos especiales: [fracción del nivel, tipo]
    const kinds = ['wave','flip','ball'];
    let secs = L < 2 ? [] : L < 4 ? [[.45,'ship']] : L < 8 ? [[.3,'ship'],[.68,'ship']] : [[.22,'ship'],[.5,kinds[L%3]],[.78,'ship']];
    if (L === 5 || L === 6) secs = [[.3,'ship'],[.52,'flip'],[.68,'ship']];
    if (L === 7) secs = [[.3,'ship'],[.52,'wave'],[.68,'ship']];
    if (L >= 12) secs = [[.22,'ship'],[.42,kinds[L%3]],[.62,kinds[(L+1)%3]],[.78,'ship']];
    const pool = ['s1','s2','s3','hop','stairs','rhythm'], up = ['s1','s2','s3','hop','stairs','rhythm'];
    if (L >= 2) pool.push('plat','stones','s3');
    if (L >= 3) pool.push('pad','bspike','stairs3','towers');
    if (L >= 4) pool.push('orb','rhythm','stones');
    if (L >= 6) pool.push('orb','pad','towers','s3');
    if (L >= 8) up.push('towers','stones','bspike');
    let x = 600, si = 0, prev = '';
    while (x < len - 320){
      if (si < secs.length && x > len*secs[si][0]){
        const kind = secs[si++][1], x0 = x;
        if (kind === 'ship' || kind === 'wave'){
          const ship = kind === 'ship';
          let sl = ship ? 800 + L*80 : 620 + L*30; sl = Math.min(sl, len - 260 - x); if (sl < 420) continue;
          const gap = ship ? Math.max(78, 128 - L*5) : Math.max(92, 150 - L*4), step = ship ? Math.max(120, 175 - L*6, v*.35) : Math.max(150, v*.42);
          const maxD = ship ? Math.min(75, 30 + L*5, step/v*150) : Math.min(80, 34 + L*4);
          gate(x, kind);
          let gy = G - 70;
          for (let px = x + 240; px < x + sl; px += step){
            gy = clamp(gy + (R()*2-1)*maxD, 30 + gap/2, G - gap/2 - 10);
            obs.push({k:'b', x:px, y:0, w:30, h:gy-gap/2, f:1, pil:1}, {k:'b', x:px, y:gy+gap/2, w:30, h:G-(gy+gap/2), pil:1});
            obs[obs.length-1].gy = gy;
          }
          gate(x+sl+60, 'cube'); slabs.push([x0, x+sl+72]); x += sl + 280;
        } else {
          const end = Math.min(x + 640 + L*34, len - 420); if (end - x < 420) continue;
          gate(x, kind);
          if (kind === 'flip'){
            x += v*.5 + 70;
            while (x < end) x += chunk(up[R()*up.length|0], x, 1) + space();
          } else {
            x += v*.45 + 60; let f = 0;
            while (x < end){ const n = 2 + (R()*Math.min(4, 1 + L/6)|0); for (let i=0;i<n;i++) spike(x+i*B,0,f); if (R() < .8) f = f ? 0 : 1; x += n*B + v*.47 + R()*70 }
          }
          gate(x, 'cube'); slabs.push([x0, x+12]); x += Math.max(220, v*.5 + 30);
        }
        continue;
      }
      // El vuelo del aro es largo: si después toca subir a un bloque hace falta algo más de carrerilla
      const kind = pool[R()*pool.length|0]; if (prev === 'orb' && !/^s\d$|rhythm|pad|orb/.test(kind)) x += v*.17; prev = kind;
      x += chunk(kind, x, 0) + space();
    }
    obs = obs.filter(o => o.x + o.w < len - 40 || o.pil && o.x + o.w < len - 40);
    obs.forEach((o,i) => { o.id = i });
    // Cuadrícula: qué obstáculos mirar en cada tramo de 60 px
    const cells = Array.from({length:Math.ceil((len+400)/CELL)}, () => []);
    for (const o of obs) for (let i = Math.max(0, Math.floor((o.x - S - 12)/CELL)); i <= Math.floor((o.x + o.w + 12)/CELL) && i < cells.length; i++) cells[i].push(o);
    return {lvl, v, len, obs, portals, slabs, cells};
  }

  const fresh = () => ({i:0, y:G-S, vy:0, ground:1, q:0, mode:0, gs:1, pi:0, orb:-1, ev:0, hit:-1});
  const MODES = {cube:0, flip:0, ship:1, wave:2, ball:3};
  const copy = (a,b) => { b.i=a.i; b.y=a.y; b.vy=a.vy; b.ground=a.ground; b.q=a.q; b.mode=a.mode; b.gs=a.gs; b.pi=a.pi; b.orb=a.orb; b.ev=0; b.hit=-1; return b };
  const NONE = [];
  // Un paso de física. hold = botón apretado, press = se acaba de apretar, m = margen extra en los choques (para el robot)
  function step(L, s, hold, press, m){
    s.i++; s.ev = 0;
    const cx = X0 + s.i*L.v*DT;
    if (press) s.q = 18; else if (s.q > 0) s.q--;
    if (cx >= L.len){ s.ev = WIN; return }
    while (s.pi < L.portals.length && cx + S > L.portals[s.pi].x){
      const p = L.portals[s.pi++]; s.mode = MODES[p.mode]; s.ev |= PORTAL; s.ground = 0;
      const gs = p.mode === 'flip' ? -1 : 1; if (gs !== s.gs){ s.gs = gs; s.vy *= .4 } else s.vy = Math.min(s.vy, 0);
    }
    const near = L.cells[cx/CELL|0] || NONE;
    if (s.mode === 1 || s.mode === 2){
      const ship = s.mode === 1, H = ship ? 20 : 14, a = ship ? 3 : 7;
      if (ship) s.vy = clamp(s.vy + (hold ? -1500 : 1200)*DT, -380, 380); else s.vy = (hold ? -1 : 1)*Math.min(L.v*.8, 340);
      s.y += s.vy*DT;
      if (s.y < 0){ s.y = 0; s.vy = 0 }
      if (s.y + H > G){ s.y = G - H; s.vy = 0 }
      const t = ship ? 2 : 0;
      for (const o of near) if ((o.k === 'b' || o.k === 's') && cx + S - a + m > o.x && cx + a - m < o.x + o.w && s.y + H - t + m > o.y && s.y + t - m < o.y + o.h){ s.ev |= DIE; s.hit = o.id; return }
      return;
    }
    // Cubo y bola: se calcula como si el suelo estuviera siempre abajo; con la gravedad invertida se refleja
    const wants = hold || s.q > 0;
    if (s.ground && s.mode === 3 && s.q > 0){ s.gs = -s.gs; s.vy = 40; s.ground = 0; s.q = 0; s.ev |= FLIP }
    const fl = s.gs < 0; let y = fl ? G - S - s.y : s.y, vy = s.vy;
    const was = s.ground;
    if (s.mode === 0 && s.ground && wants){ vy = -590; s.q = 0; s.ev |= JUMP }
    const prevB = y + S; vy += 2650*DT; y += vy*DT; s.ground = 0;
    if (y + S >= G){ y = G - S; vy = 0; s.ground = 1 }
    if (fl && y < 0){ y = 0; vy = Math.max(vy,0) }
    for (const o of near){
      if (o.x > cx + S + 30 || o.x + o.w < cx - 30) continue;
      const oy = fl ? G - o.y - o.h : o.y, same = !!o.f === fl;
      if (o.k === 'b'){
        if (cx + S > o.x + 2 && cx < o.x + o.w - 2){
          if (prevB <= oy + 1 && y + S >= oy){ y = oy - S; vy = 0; s.ground = 1 }
          else if (y + S > oy + 3 - m && y < oy + o.h){ s.ev |= DIE; s.hit = o.id }
        }
      } else if (o.k === 's'){
        if (cx + S > o.x + 9 - m && cx < o.x + 21 + m && y + S > oy + (same ? 10 : 0) - m && y < oy + o.h - (same ? 0 : 10)){ s.ev |= DIE; s.hit = o.id }
      } else if (o.k === 'pad'){
        if (cx + S > o.x && cx < o.x + o.w && y + S >= oy - 2 && vy >= 0){ vy = -900; s.ground = 0; s.ev |= PAD; s.hit = o.id }
      } else if (o.id > s.orb && !s.ground && wants && Math.abs(cx + S/2 - o.x - 15) < 30 && Math.abs(y + S/2 - oy - 15) < 30){ s.orb = o.id; vy = -600; s.q = 0; s.ev |= ORB; s.hit = o.id }
      if (s.ev & DIE) break;
    }
    if (s.ground && !was) s.ev |= LAND;
    s.y = fl ? G - S - y : y; s.vy = vy;
  }

  /* Buscador: recorre en profundidad pulsar / no pulsar cada D pasos sobre copias del estado.
     Va por delante de la partida y reparte el trabajo entre fotogramas. */
  function Solver(L, s0, hold0, D, m){
    const st = [{s:copy(s0, {}), h:hold0, k:0}], seen = new Set();
    let done = false, dead = false, n = 0, far = 0;
    const target = (cx, from) => { let a = null; for (const p of L.portals) if (p.x > cx){ a = p.x; break } for (let i=from;i<gates.length;i++) if (gates[i].x + 34 > cx){ if (a && gates[i].x > a) break; return gates[i].gy } return 130 };
    const gates = L.obs.filter(o => o.gy);
    function first(nd){ // orden humano: en vuelo sigue el hueco; a pie, no pulses hasta que haga falta
      const s = nd.s; if (s.mode !== 1 && s.mode !== 2) return 0;
      const cx = X0 + s.i*L.v*DT, ty = target(cx, 0), mid = s.y + (s.mode === 1 ? 10 : 7);
      return s.mode === 1 ? (mid + s.vy*.13 > ty + (nd.h ? -4 : 5) ? 1 : 0) : (mid > ty + (nd.h ? -9 : 9) ? 1 : 0);
    }
    return {
      st, get done(){ return done }, get dead(){ return dead }, get n(){ return n }, get far(){ return far },
      run(max, floor=0){
        while (max-- > 0 && !done && !dead){
          const nd = st[st.length-1];
          if (nd.k > 1){ if (st.length-1 <= floor){ dead = true; return } st.pop(); continue }
          if (nd.k === 0) nd.a = first(nd);
          const h = nd.k++ ? 1-nd.a : nd.a, s = copy(nd.s, {}); n++;
          let ok = true;
          for (let j=0;j<D;j++){ step(L, s, h, h && !nd.h && j === 0, m); if (s.ev & DIE){ ok = false; break } if (s.ev & WIN){ done = true; break } }
          if (!ok) continue;
          if (s.i > far) far = s.i;
          const key = ((((st.length*512 + Math.round(clamp(s.y,-150,350)) + 150)*64 + Math.round(clamp(s.vy,-930,930)/30) + 31)*4 + (s.ground?1:0) + (s.gs<0?2:0))*4 + (h?1:0) + (s.q>0?2:0));
          if (!done){ if (seen.has(key)) continue; seen.add(key) }
          st.push({s, h, k:0});
        }
      }
    };
  }

  /* ================= UTILIDADES DE DIBUJO ================= */
  const hs = (i,k=0) => { let t = Math.imul(i*374761393 + k*668265263 | 0, 1274126177); t ^= t >>> 13; t = Math.imul(t, 1597334677); return ((t ^ t >>> 16) >>> 0)/4294967296 };
  const el = (c,x,y,a,b,f,r=0) => { c.beginPath(); c.ellipse(x,y,Math.max(0,a),Math.max(0,b),r,0,TAU); c.fillStyle = f; c.fill() };
  const line = (c,pts,col,w) => { c.beginPath(); pts.forEach((p,i) => i ? c.lineTo(p[0],p[1]) : c.moveTo(p[0],p[1])); c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke() };
  // Imagen guardada con ancla (ax,ay), colocada en x,y con escala
  const stamp = (c,key,w,h,ax,ay,paint,x,y,s=1,sy=s) => { c.save(); c.translate(x,y); c.scale(s,sy); sprite(c, 'dash:'+key, w, h, q => { q.translate(ax,ay); paint(q) }, -ax, -ay); c.restore() };
  // Objetos repetidos de una capa con paralaje
  const each = (v,par,gap,pad,fn) => { const off = v.cam*par; for (let i = Math.floor((off-pad)/gap); i*gap - off < v.W + pad; i++) fn(i, i*gap - off) };
  function ridge(c,v,par,base,amp,wl,col,lite,ph=0){
    const off = v.cam*par; const f = x => { const u = (x+off)/wl; return base - amp*(Math.sin(u+ph)*.6 + Math.sin(u*2.3+ph*2)*.28 + Math.sin(u*.41+ph)*.4) };
    for (const [d,k] of lite ? [[0,lite],[5*v.s,col]] : [[0,col]]){ c.beginPath(); c.moveTo(0,v.g+2); for (let x=0;x<=v.W+10;x+=10) c.lineTo(x, f(x)+d); c.lineTo(v.W+10,v.g+2); c.closePath(); c.fillStyle = k; c.fill() }
    return f;
  }
  const cloud = (c,x,y,s,col,sh) => { c.save(); c.translate(x,y); c.scale(s,s); for (const [k,d] of [[sh,3],[col,0]]){ c.fillStyle = k; c.beginPath(); c.arc(-22,d,11,0,TAU); c.arc(-6,-8+d,16,0,TAU); c.arc(14,-3+d,13,0,TAU); c.arc(28,3+d,8,0,TAU); c.rect(-24,2+d,54,9); c.fill() } c.restore() };
  // Partículas de ambiente sin estado
  const drift = (c,v,n,vx,vy,fn) => { for (let i=0;i<n;i++){ const w = v.W+60, h = v.g+40; let x = (hs(i,1)*w + v.t*vx*(.5+hs(i,3)) - v.cam*(.3+hs(i,4)*.5)) % w, y = (hs(i,2)*h + v.t*vy*(.5+hs(i,5))) % h; if (x<0) x += w; if (y<0) y += h; fn(i, x-30, y-20, hs(i,6)) } };

  /* ================= MUNDOS =================
     Regla de lectura: lo que se toca lleva contorno de tinta; el fondo, nunca. */
  const WORLDS = [
  { id:'valle', name:'Valle de los Molinos', ink:'#33203a', sky:['#4fb9d8','#a5e0dc','#fdf1c7'], haze:'#fdf1c7',
    bl:['#ffc56b','#eb9440','#b9602b'], top:['#a6dc5e','#5fae3e'], sp:['#d65a7c','#9c2f5c','#661c46'], soil:['#c4703f','#9c5030','#743926'], turf:['#a6dc5e','#63b544','#3f8a3c'],
    bg(c,v){ const {W,g,s,t,p} = v;
      const sx = W*.76, sy = g*.27; dot(c,sx,sy,(50+p*7)*s,'rgba(255,248,214,.35)'); dot(c,sx,sy,(37+p*3)*s,'rgba(255,248,214,.55)'); dot(c,sx,sy,26*s,'#fff8d8');
      each(v,.04,190,80,(i,x) => cloud(c, x+hs(i)*80, g*(.14+hs(i,1)*.3), (.8+hs(i,2)*.7)*s, '#fffdf3', '#d3efe6'));
      ridge(c,v,.07,g-62*s,22*s,120*s,'#a3dcc0','#bfe8cd',1);
      const f = ridge(c,v,.15,g-40*s,16*s,100*s,'#7cc79a','#9bd8a6',3);
      each(v,.15,250*s,60,(i,x) => { x += hs(i,3)*70*s; const y = f(x)+6*s, k = (.85+hs(i)*.4)*s;
        stamp(c,'molino',60,90,30,84,q => { poly(q,[[-13,0],[-8,-52],[8,-52],[13,0]],'#fff6e0'); poly(q,[[3,0],[3,-52],[8,-52],[13,0]],'#e6cfae'); poly(q,[[-11,-50],[0,-67],[11,-50]],'#d9593f'); poly(q,[[2,-50],[0,-67],[11,-50]],'#b24232'); box(q,-4,-12,8,12,4,'#8a5a3c'); box(q,-3,-36,6,8,3,'#8a5a3c') },x,y,k);
        c.save(); c.translate(x,y-50*k); c.rotate(t*.8 + ease.out(v.b)*.5 + v.n*.5 + i); c.scale(k,k); for (let j=0;j<4;j++){ c.rotate(Math.PI/2); c.fillStyle = '#8a5a3c'; c.fillRect(-1.5,0,3,36); c.fillStyle = '#fffaf0'; c.fillRect(1,9,9,26); c.fillStyle = '#e9d6b8'; c.fillRect(1,21,9,2) } dot(c,0,0,3.5,'#d9593f'); c.restore() });
      const f2 = ridge(c,v,.3,g-20*s,10*s,80*s,'#4fa777','#6fbd83',5);
      each(v,.3,86*s,40,(i,x) => { x += hs(i,5)*40*s; const y = f2(x)+6*s, k = (.7+hs(i,1)*.5)*s*(1+p*.03);
        if (hs(i,2) < .55) stamp(c,'copa',50,60,25,56,q => { q.fillStyle = '#8b5a3a'; q.fillRect(-3,-18,6,18); dot(q,0,-32,18,'#318a68'); dot(q,-4,-35,14,'#46a275'); dot(q,-8,-39,6,'#66ba84') },x,y,k);
        else stamp(c,'alamo',30,80,15,76,q => { q.fillStyle = '#8b5a3a'; q.fillRect(-2,-10,4,10); el(q,0,-38,10,34,'#2f8564'); el(q,-3,-40,6,28,'#46a275') },x,y,k) });
      drift(c,v,14,-22,12,(i,x,y,r) => el(c,x,y,3.4,1.8,r<.5?'#fff':'#ffd3d9',v.t*2+i)) },
    cell(q,T,k){ q.fillStyle = T.bl[2]; q.fillRect(4,14,22,1.6); q.fillRect(4,22,22,1.6); if (k&1) line(q,[[6,25],[24,11]],T.bl[2],2.5); for (const x of [6,24]) for (const y of [11,18.5,26]) dot(q,x,y,1.1,T.bl[2]) },
    deep(q,T){ for (let i=0;i<12;i++){ const x = 14+i*30, y = 28+hs(i,8)*230; el(q,x,y,7+hs(i)*7,5+hs(i,1)*3,T.soil[2]); el(q,x-2,y-2,4+hs(i)*5,3,'#d88a57') } for (const [x,y] of [[70,34],[250,40],[160,120]]){ poly(q,[[x-6,y],[x+6,y],[x,y+22]],'#ff9d3c'); poly(q,[[x+1,y],[x+6,y],[x,y+22]],'#dd7328'); for (const a of [-5,0,5]) line(q,[[x,y],[x+a,y-9]],'#6fbd4f',2.5) } line(q,[[300,90],[316,82],[330,94],[344,88]],'#f2a7a0',6) } },

  { id:'canon', name:'Cañón del Sol', ink:'#3b1524', sky:['#d9482f','#f58a4b','#ffd890'], haze:'#ffd890',
    bl:['#ffe9bd','#efbf7d','#bd7a4c'], top:['#fff5da','#e0a062'], sp:['#36b8a2','#11796f','#0a4a50'], soil:['#b5452f','#8e3029','#672026'], turf:['#ffdb93','#eda85a','#c9723d'],
    bg(c,v){ const {W,g,s,t,p} = v;
      const sx = W*.62, sy = g*.55; dot(c,sx,sy,(82+p*8)*s,'rgba(255,240,190,.25)'); dot(c,sx,sy,(66+p*3)*s,'rgba(255,240,190,.4)'); dot(c,sx,sy,52*s,'#fff0c2');
      each(v,.03,230,90,(i,x) => { const y = g*(.12+hs(i,1)*.2); for (let j=0;j<3;j++) box(c,x+j*17-j*j*6,y+j*7,(100-j*26)*s,5*s,3,'rgba(255,226,168,.55)') });
      const mesa = (key,a,b,d) => q => { poly(q,[[-70,0],[-58,-46],[-50,-50],[-46,-86],[40,-86],[46,-52],[58,-46],[74,0]],b); poly(q,[[-70,0],[-58,-46],[-50,-50],[-46,-86],[-24,-86],[-26,-46],[-34,0]],a); poly(q,[[74,0],[58,-46],[46,-52],[40,-86],[24,-86],[30,-44],[40,0]],d); q.fillStyle = d; q.fillRect(-46,-74,86,4); q.fillRect(-54,-40,110,4); q.fillStyle = a; q.fillRect(-46,-88,86,5) };
      each(v,.07,210*s,100,(i,x) => stamp(c,'mesa1',160,96,80,90,mesa('a','#f39a5c','#e27a4a','#cf6340'),x+hs(i)*60*s,g+4,(.8+hs(i,1)*.5)*s,(.7+hs(i,2)*.7)*s));
      each(v,.06,340*s,60,(i,x) => { const y = g*(.24+hs(i,4)*.2)+Math.sin(t*.7+i)*6; stamp(c,'globo'+(i&1),50,70,25,30,q => { const k = i&1 ? ['#f7f0dc','#2a9d8f','#1c7c78'] : ['#ffe0a0','#a8324a','#7d2142']; dot(q,0,0,20,k[1]); el(q,0,0,10,20,k[0]); el(q,0,0,4,20,k[1]); q.save(); q.beginPath(); q.rect(4,-22,20,44); q.clip(); dot(q,0,0,20,alpha(k[2],.45)); q.restore(); poly(q,[[-13,15],[13,15],[5,25],[-5,25]],k[2]); box(q,-5,28,10,8,2,'#7a4326') },x,y,(.8+hs(i,2)*.4)*s) });
      each(v,.16,300*s,110,(i,x) => stamp(c,'mesa2',160,96,80,90,mesa('b','#c9553f','#ac3f3a','#8d2f38'),x+hs(i,3)*120*s,g+6,(.7+hs(i,1)*.4)*s,(.55+hs(i,2)*.45)*s));
      ridge(c,v,.26,g-12*s,8*s,70*s,'#8a2f37','#a63f3b',2);
      each(v,.34,120*s,40,(i,x) => { x += hs(i,6)*60*s; const k = (.6+hs(i,7)*.5)*s; c.save(); c.translate(x,g+2); c.rotate(Math.sin(t*1.4+i)*.03+(p-.4)*.03); stamp(c,'cactus',50,70,25,66,q => { for (const [d,k2] of [[0,'#4e1f36'],[-2.4,'#6d2d42']]){ const w = d?7:12; line(q,[[d,0],[d,-52]],k2,w); line(q,[[d,-20],[-15+d,-22],[-15+d,-38]],k2,w*.75); line(q,[[d,-28],[14+d,-30],[14+d,-44]],k2,w*.75) } dot(q,0,-60,4,'#ffb35c') },0,0,k); c.restore() });
      drift(c,v,12,-60,4,(i,x,y,r) => box(c,x,y,8+r*10,2,1,'rgba(255,240,205,.5)')) },
    cell(q,T,k){ const d = T.bl[2]; if (k===0) line(q,[[8,24],[8,12],[22,12],[22,21],[14,21],[14,17]],d,2.4); else if (k===1) line(q,[[6,15],[11,21],[15,15],[19,21],[24,15]],d,2.4); else if (k===2){ dot(q,15,18,6,d); dot(q,15,18,3,T.bl[0]) } else { q.fillStyle = d; q.fillRect(4,17,22,2); q.fillRect(14,17,2,12) } },
    deep(q,T){ for (const [y,k] of [[36,'#c75a38'],[78,'#a53c2e'],[128,'#d07043'],[190,'#8e3029'],[240,'#b5452f']]){ q.beginPath(); q.moveTo(0,y); for (let x=0;x<=360;x+=20) q.lineTo(x,y+Math.sin(x/360*TAU*2+y)*5); for (let x=360;x>=0;x-=20) q.lineTo(x,y+13+Math.sin(x/360*TAU*3+y)*4); q.closePath(); q.fillStyle = k; q.fill() } const b='#ffe9c4'; line(q,[[80,58],[120,58]],b,5); for (let i=0;i<4;i++) line(q,[[86+i*9,52],[84+i*9,66]],b,3); el(q,134,56,11,8,b); dot(q,137,54,2.5,T.soil[2]); for (let i=0;i<5;i++){ q.beginPath(); q.arc(280,110,4+i*4,i,i+4); q.strokeStyle = b; q.lineWidth = 2.5; q.stroke() } } },

  { id:'arrecife', name:'Arrecife Azul', ink:'#082a45', sky:['#b9f4e2','#2fbccb','#0f7aa6'], haze:'#2aa3c0',
    bl:['#ffe08c','#f3b04a','#bb7131'], top:['#ff9f8a','#ec6457'], sp:['#ff6f9c','#d9205f','#8d0f4b'], soil:['#dcae74','#b98452','#8f5d42'], turf:['#fff0c4','#f1d394','#d3a566'],
    bg(c,v){ const {W,g,s,t,p} = v;
      for (let i=0;i<5;i++){ const x = W*(i*.24+.02)+Math.sin(t*.3+i)*18; poly(c,[[x,-10],[x+34*s,-10],[x-40*s,g],[x-120*s,g]],`rgba(230,255,240,${.1+.05*Math.sin(t+i*2)+p*.04})`) }
      each(v,.02,700,160,(i,x) => { c.save(); c.translate(x+260,g*.3+Math.sin(t*.5)*7); c.scale(s,s); c.fillStyle = 'rgba(20,124,166,.55)'; c.beginPath(); c.moveTo(-74,2); c.bezierCurveTo(-74,-36,-14,-38,24,-22); c.quadraticCurveTo(54,-10,76,-10); c.quadraticCurveTo(82,-26,100,-28); c.quadraticCurveTo(98,-14,88,-6); c.quadraticCurveTo(98,2,98,14); c.quadraticCurveTo(82,8,76,-1); c.bezierCurveTo(44,26,-8,30,-42,24); c.quadraticCurveTo(-74,20,-74,2); c.fill(); c.beginPath(); c.moveTo(-72,8); c.quadraticCurveTo(-40,14,-8,27); c.bezierCurveTo(-30,28,-70,28,-72,8); c.fillStyle = 'rgba(190,240,236,.35)'; c.fill(); poly(c,[[-14,14],[14,16],[8,34]],'rgba(14,104,146,.7)'); dot(c,-46,-1,2.6,'rgba(230,255,250,.75)'); c.restore() });
      ridge(c,v,.06,g-70*s,26*s,54*s,'#1f98b6','#3fb2c5',1);
      each(v,.1,170,30,(i,x) => { const y = g*(.2+hs(i,1)*.45), d = t*14*(.6+hs(i,2)), k = hs(i,3) < .5 ? '#ffd76a' : '#ff9f7a'; for (let j=0;j<5;j++){ const fx = x + ((j*17)%46) - d%170 + 60, fy = y + ((j*29)%34) + Math.sin(t*3+j+i)*2; el(c,fx,fy,5.5,3,k); poly(c,[[fx+4,fy],[fx+9,fy-3.5],[fx+9,fy+3.5]],k); dot(c,fx-3,fy-.6,.9,'#0b3a5c') } });
      ridge(c,v,.16,g-34*s,20*s,40*s,'#13769b','#2390ab',4);
      each(v,.14,210,40,(i,x) => { const q = (v.b<.35 ? 1-v.b/.35*.25 : .75+(v.b-.35)/.65*.25), y = g*(.25+hs(i,7)*.3) - Math.sin(t+i*2)*9, k = (.7+hs(i,8)*.5)*s; c.save(); c.translate(x+hs(i,2)*90,y); c.scale(k,k); for (let j=-2;j<=2;j++){ c.beginPath(); c.moveTo(j*5*q,2); c.quadraticCurveTo(j*6+Math.sin(t*3+j)*5,14,j*5+Math.sin(t*2.4+j+i)*6,28); c.strokeStyle = 'rgba(255,214,226,.65)'; c.lineWidth = 2.4; c.lineCap = 'round'; c.stroke() } c.scale(q,2-q-.1); c.beginPath(); c.arc(0,0,17,Math.PI,0); c.quadraticCurveTo(9,7,0,3); c.quadraticCurveTo(-9,7,-17,0); c.fillStyle = '#ffb3c8'; c.fill(); el(c,-6,-8,5,3.4,'#ffe3ea',-.5); c.restore() });
      ridge(c,v,.27,g-14*s,9*s,60*s,'#0b5a80','#176f92',2);
      each(v,.36,78*s,40,(i,x) => { x += hs(i,1)*36*s; const k = (.65+hs(i,2)*.6)*s, r = hs(i,3);
        if (r < .5){ for (let j=0;j<3;j++){ c.beginPath(); c.moveTo(x+j*7,g+2); const h = (30+hs(i,j+9)*34)*k; for (let a=1;a<=5;a++) c.lineTo(x+j*7+Math.sin(t*1.6+a*.9+i+j)*a*1.6, g-h*a/5); c.strokeStyle = j===1?'#1f8c8a':'#13706f'; c.lineWidth = (6-j)*k; c.lineCap = c.lineJoin = 'round'; c.stroke() } }
        else stamp(c,'coral'+(r<.75?1:2),64,56,32,52,q => { const a = r<.75 ? ['#8b4b8a','#a9639a'] : ['#b04f63','#cb6f73']; for (const [d,w] of [[0,8],[1,4]]){ line(q,[[0,2],[0,-28]],a[d],w); line(q,[[0,-10],[-14,-18],[-16,-36]],a[d],w*.85); line(q,[[0,-16],[13,-24],[15,-42]],a[d],w*.85); line(q,[[0,-26],[-4,-44]],a[d],w*.8) } },x,g+2,k*(1+p*.03)) });
      drift(c,v,16,-4,-34,(i,x,y,r) => { dot(c,x+Math.sin(t*2+i)*4,y,2+r*4,'rgba(225,255,250,.35)'); dot(c,x-1+Math.sin(t*2+i)*4,y-1-r,.8+r,'rgba(255,255,255,.8)') }) },
    cell(q,T,k){ const d = T.bl[2]; for (const [x,y,r] of [[[8,16,3],[19,14,4],[13,24,3.4],[24,24,2.4]],[[15,19,6],[6,25,2],[25,13,2]],[[9,22,4],[21,20,4],[15,13,2]],[[7,14,2],[14,18,3],[22,24,4],[24,14,2]]][k]){ dot(q,x,y,r,d); dot(q,x+.8,y+.9,r*.62,T.bl[1]) } },
    deep(q,T){ for (let i=0;i<26;i++) dot(q,hs(i,3)*360,26+hs(i,4)*250,2+hs(i,5)*4,i%2?T.soil[1]:'#ecc88f'); for (const [x,y,k] of [[60,36,'#ff8a70'],[210,42,'#fff3d6'],[310,130,'#ff8a70'],[130,150,'#fff3d6']]){ q.save(); q.translate(x,y); if (k==='#ff8a70'){ q.beginPath(); for (let i=0;i<10;i++){ const r = i%2?5:12, a = i*Math.PI/5-.3; q.lineTo(Math.cos(a)*r,Math.sin(a)*r) } q.closePath(); q.fillStyle = k; q.lineJoin = 'round'; q.lineWidth = 4; q.strokeStyle = k; q.stroke(); q.fill() } else { q.beginPath(); q.arc(0,4,13,Math.PI,0); q.lineTo(3,12); q.lineTo(-3,12); q.closePath(); q.fillStyle = k; q.fill(); for (const a of [-7,0,7]) line(q,[[0,9],[a,-4]],'#dcae74',1.6) } q.restore() } } },

  { id:'azoteas', name:'Azoteas de Noche', ink:'#080d22', sky:['#0d1a3d','#2a3f74','#d98668'], haze:'#8a5f78',
    bl:['#f09070','#cf5d4a','#8c3340'], top:['#fff0d2','#d9bd97'], sp:['#ffffff','#a9c6dc','#5a7a9d'], soil:['#5b3550','#47283f','#331c30'], turf:['#e9775a','#bd4c45','#83313a'],
    bg(c,v){ const {W,g,s,t,p} = v;
      for (let i=0;i<46;i++){ const x = hs(i,1)*W, y = hs(i,2)*g*.55; dot(c,x,y,.7+hs(i,3)*1.1,`rgba(255,244,214,${.35+.5*Math.abs(Math.sin(t*1.3+i))})`) }
      const mx = W*.7, my = g*.26; dot(c,mx,my,(44+p*5)*s,'rgba(255,240,205,.12)'); dot(c,mx,my,29*s,'#ffefc9'); dot(c,mx-8*s,my-6*s,6*s,'#ecd5a6'); dot(c,mx+9*s,my+8*s,4*s,'#ecd5a6'); dot(c,mx+8*s,my-11*s,2.6*s,'#ecd5a6');
      each(v,.03,520,80,(i,x) => { x += 180; const y = g*.42+Math.sin(t*.6)*5; el(c,x,y,40*s,13*s,'#41568c'); el(c,x-4*s,y-3*s,30*s,7*s,'#5870a8'); poly(c,[[x+30*s,y],[x+48*s,y-12*s],[x+48*s,y+12*s]],'#33477a'); box(c,x-12*s,y+11*s,20*s,7*s,3,'#33477a'); for (let j=0;j<3;j++) dot(c,x-7*s+j*5*s,y+14*s,1.5*s,'#ffd27a') });
      const city = (par,gap,hh,col,lit,win,sd) => each(v,par,gap*s,gap*s,(i,x) => { const w = gap*s*(.82+hs(i,sd)*.3), h = hh*s*(.55+hs(i,sd+1)*.6), y = g-h; c.fillStyle = col; c.fillRect(x,y,w,h+2); c.fillStyle = lit; c.fillRect(x,y,3*s,h); const r = hs(i,sd+2);
        c.fillStyle = col; if (r < .3){ c.fillRect(x+w*.3,y-14*s,w*.36,10*s); poly(c,[[x+w*.26,y-13*s],[x+w*.48,y-22*s],[x+w*.7,y-13*s]],col); c.fillRect(x+w*.34,y-5*s,2*s,6*s); c.fillRect(x+w*.58,y-5*s,2*s,6*s) } else if (r < .55) poly(c,[[x,y+1],[x+w/2,y-18*s],[x+w,y+1]],col); else if (r < .75){ c.fillRect(x+w*.6,y-22*s,2*s,23*s); dot(c,x+w*.6+s,y-23*s,2*s,`rgba(255,110,90,${.4+p*.6})`) } else c.fillRect(x+w*.15,y-8*s,w*.2,9*s);
        if (win) for (let a=0;a<3;a++) for (let b=0;b<Math.floor(h/(15*s));b++){ const q = hs(i*31+a*7+b,sd+5); if (q < .5){ c.fillStyle = q < .06 && v.n%2 ? '#6a5870' : q < .3 ? '#ffc766' : win; c.fillRect(x+w*(.2+a*.24),y+(8+b*15)*s,w*.13,7*s) } } });
      city(.06,44,128,'#33467a','#3f548b',null,1); city(.13,56,104,'#253361','#30406f','#8d7088',4); city(.25,74,70,'#182249','#222e59','#b07a68',7);
      drift(c,v,8,-10,-8,(i,x,y,r) => dot(c,x,y,1+r,'rgba(255,214,150,.45)')) },
    cell(q,T,k){ q.fillStyle = T.bl[2]; q.fillRect(1,14,28,1.8); q.fillRect(1,21.5,28,1.8); q.fillRect(k&1?9:14,9,1.8,5.5); q.fillRect(k&1?19:22,15,1.8,7); q.fillRect(k&1?7:5,15,1.8,7); q.fillRect(k&1?13:16,23,1.8,6.5); q.fillStyle = T.bl[0]; q.fillRect(k&1?11:7,16.4,k&1?7:11,1.6) },
    deep(q,T){ for (let j=0;j<4;j++) for (let i=0;i<6;i++){ const x = 14+i*60, y = 30+j*66, on = hs(i+j*9,2) < .55; box(q,x-3,y-3,32,42,3,T.soil[2]); box(q,x,y,26,34,2,on?'#ffc766':'#2b2a52'); if (on){ q.fillStyle = '#ffe3a1'; q.fillRect(x,y,26,8) } q.fillStyle = T.soil[2]; q.fillRect(x+12,y,2,34); q.fillRect(x,y+16,26,2); box(q,x-5,y+34,36,5,2,'#8a5a68'); if (on && hs(i,j) < .5){ dot(q,x+18,y+29,4,'#47283f'); q.fillRect(x+14,y+30,8,4) } } } },

  { id:'setas', name:'Bosque de Setas', ink:'#0a211d', sky:['#0c4039','#2b7d5f','#c4dc92'], haze:'#8cc083',
    bl:['#d9a869','#a8713f','#6a4028'], top:['#b9dc63','#76a83a'], sp:['#ffb14d','#f26a1b','#a63a12'], soil:['#5c3d35','#452c2a','#312022'], turf:['#b9dc63','#7bb03f','#4d8037'],
    bg(c,v){ const {W,g,s,t,p} = v;
      for (let i=0;i<4;i++){ const x = W*(i*.3+.1)+Math.sin(t*.2+i)*10; poly(c,[[x,-10],[x+46*s,-10],[x-30*s,g],[x-130*s,g]],`rgba(236,255,190,${.09+.04*Math.sin(t*.8+i*2)})`) }
      each(v,.06,74*s,50,(i,x) => { const w = (14+hs(i,1)*16)*s; x += hs(i,2)*30; c.fillStyle = '#2f7f62'; c.beginPath(); c.moveTo(x-w*.9,g); c.quadraticCurveTo(x-w*.4,g-40*s,x-w*.45,-20); c.lineTo(x+w*.45,-20); c.quadraticCurveTo(x+w*.4,g-40*s,x+w*.9,g); c.fill() });
      for (let j=0;j<2;j++) each(v,.06+j*.05,90*s,90,(i,x) => dot(c,x+hs(i,3)*40,-8+j*4+hs(i,4)*10*s,(44-j*6)*s,j?'#0f4a40':'#1a5f4e'));
      ridge(c,v,.1,g-26*s,12*s,70*s,'#3f9168','#5aa873',2);
      const mush = (cap,li,dk,st) => q => { q.beginPath(); q.moveTo(-9,0); q.quadraticCurveTo(-5,-30,-7,-56); q.lineTo(7,-56); q.quadraticCurveTo(5,-30,11,0); q.closePath(); q.fillStyle = st[0]; q.fill(); q.beginPath(); q.moveTo(2,0); q.quadraticCurveTo(3,-30,1,-56); q.lineTo(7,-56); q.quadraticCurveTo(5,-30,11,0); q.fillStyle = st[1]; q.fill(); el(q,0,-54,30,7,dk); q.beginPath(); q.moveTo(-36,-54); q.bezierCurveTo(-34,-96,34,-96,36,-54); q.quadraticCurveTo(0,-64,-36,-54); q.fillStyle = cap; q.fill(); q.beginPath(); q.moveTo(-31,-60); q.bezierCurveTo(-26,-88,-4,-88,2,-85); q.bezierCurveTo(-12,-82,-20,-70,-22,-60); q.closePath(); q.fillStyle = li; q.fill(); for (const [x,y,r] of [[2,-75,6],[19,-66,4.4],[-14,-68,4],[-3,-62,2.4]]) el(q,x,y,r,r*.8,'#fff3d2') };
      each(v,.17,150*s,60,(i,x) => { x += hs(i,1)*70*s; const k = (.75+hs(i,2)*.75)*s, y = g+3; el(c,x,y-66*k,(44+p*14)*k,(34+p*10)*k,'rgba(240,255,180,.13)'); stamp(c,'seta'+(i&1),80,100,40,96,i&1 ? mush('#c9493d','#e46d55','#e9c9a0',['#f3e2c0','#d4b88e']) : mush('#3aa08c','#66c2a4','#c9dcb0',['#e6ecc8','#b9c79a']),x,y,k*(1+p*.025),k*(1-p*.035)) });
      ridge(c,v,.27,g-9*s,6*s,50*s,'#1d5a48','#2b6f55',4);
      each(v,.38,64*s,40,(i,x) => { x += hs(i,3)*30*s; const k = (.6+hs(i,4)*.5)*s; if (hs(i,5)<.65){ c.save(); c.translate(x,g+3); c.scale(k,k); for (let j=-3;j<=3;j++){ c.save(); c.rotate(j*.3+Math.sin(t*1.5+i)*.05); el(c,0,-17,4,19,j%2?'#134538':'#1a5443'); c.restore() } c.restore() } else stamp(c,'setita',80,100,40,96,mush('#18604f','#25735c','#114639',['#1c5a49','#154a3d']),x,g+3,k*.5) });
      drift(c,v,16,8,-7,(i,x,y,r) => { const a = .5+.5*Math.sin(t*2+i*3); dot(c,x+Math.sin(t+i)*10,y,5+r*3,`rgba(245,255,150,${.18*a})`); dot(c,x+Math.sin(t+i)*10,y,1.8,`rgba(250,255,190,${.4+.6*a})`) }) },
    cell(q,T,k){ const d = T.bl[2]; if (k<2){ dot(q,15,19,9,d); dot(q,15,19,7.4,T.bl[0]); dot(q,15,19,5,d); dot(q,15,19,3.6,T.bl[0]); dot(q,15,19,1.3,d) } else { line(q,[[7,12],[8,26]],d,2); line(q,[[14,11],[13,18],[15,27]],d,2); line(q,[[22,13],[23,25]],d,2); if (k===3) el(q,18,19,2.5,4,d) } },
    deep(q,T){ for (let i=0;i<7;i++){ const x = 26+i*52; line(q,[[x,10],[x+8,34],[x-3,58+hs(i)*40],[x+7,90+hs(i,1)*70]],'#7a5344',4-hs(i,2)*1.5); line(q,[[x+6,32],[x+20,48],[x+24,66]],'#7a5344',2.4) } for (let i=0;i<9;i++){ const x = 20+hs(i,7)*330, y = 40+hs(i,8)*220; el(q,x,y,8,6,T.soil[2]); el(q,x-1.5,y-1.5,5,3.4,'#7b594c') } for (const [x,y] of [[108,44],[262,52]]){ q.beginPath(); q.arc(x,y,9,0,TAU); q.fillStyle = '#ffe9b5'; q.fill(); q.beginPath(); q.arc(x+1,y,5,0,5); q.strokeStyle = '#d29a55'; q.lineWidth = 2.5; q.stroke() } } },

  { id:'glaciar', name:'Glaciar Blanco', ink:'#173055', sky:['#5cb0de','#b8e2f1','#ffeee2'], haze:'#f3f0ee',
    bl:['#b5e6fa','#64b4e0','#2f79b5'], top:['#ffffff','#d5e8f3'], sp:['#ff7a6e','#d42f48','#8c1838'], soil:['#8accec','#62aedb','#4390c4'], turf:['#ffffff','#e3f1f8','#b9dcee'],
    bg(c,v){ const {W,g,s,t,p} = v;
      const sx = W*.3, sy = g*.3; dot(c,sx,sy,(42+p*6)*s,'rgba(255,255,255,.35)'); dot(c,sx,sy,24*s,'#fffaf0');
      for (let j=0;j<3;j++){ c.beginPath(); const y0 = g*(.12+j*.09); c.moveTo(0,y0); for (let x=0;x<=W+20;x+=20) c.lineTo(x,y0+Math.sin(x/90+t*.5+j*1.7)*11); for (let x=W+20;x>=0;x-=20) c.lineTo(x,y0+(14+p*5)*s+Math.sin(x/80+t*.45+j*1.7)*13); c.closePath(); c.fillStyle = ['rgba(190,245,222,.45)','rgba(255,214,214,.4)','rgba(190,245,222,.32)'][j]; c.fill() }
      const peak = (a,b,sn,sd) => q => { poly(q,[[-80,0],[-8,-110],[8,-98],[80,0]],a); poly(q,[[-8,-110],[8,-98],[80,0],[14,0],[-4,-50]],b); poly(q,[[-8,-110],[-36,-67],[-24,-72],[-16,-60],[-5,-72],[4,-58],[14,-68],[27,-71],[8,-98]],sn); poly(q,[[-8,-110],[-5,-72],[4,-58],[14,-68],[27,-71],[8,-98]],sd) };
      each(v,.06,130*s,110,(i,x) => stamp(c,'pico1',170,116,85,112,peak('#9ccfe8','#83bcdc','#ffffff','#dcedf6'),x+hs(i)*50*s,g+2,(.8+hs(i,1)*.55)*s,(.75+hs(i,2)*.6)*s));
      each(v,.13,190*s,110,(i,x) => stamp(c,'berg'+(i%3+3)%3,150,80,75,74,q => { const k = (i%3+3)%3, P = [[[-60,0],[-46,-34],[-20,-62],[4,-40],[30,-50],[58,0]],[[-64,0],[-40,-26],[-10,-30],[12,-64],[40,-44],[62,0]],[[-56,0],[-52,-44],[-14,-54],[20,-34],[44,-40],[60,0]]][k]; poly(q,P,'#d9f0fa'); poly(q,[P[2],P[3],P[4],P[5],[6,0],[-6,-24]],'#a4d6ec'); poly(q,[P[3],P[4],P[5],[32,0],[22,-22]],'#7fc0e0') },x+hs(i,3)*60*s,g+4,(.75+hs(i,1)*.5)*s));
      ridge(c,v,.24,g-14*s,8*s,70*s,'#dfeff6','#ffffff',1);
      each(v,.32,62*s,40,(i,x) => { x += hs(i,1)*34*s; const k = (.55+hs(i,2)*.6)*s; if (hs(i,3) < .72) stamp(c,'pino',50,76,25,72,q => { q.fillStyle = '#7a5a5c'; q.fillRect(-3,-10,6,10); for (const [y,w] of [[-8,20],[-26,16],[-43,11]]){ poly(q,[[-w,y],[0,y-26],[w,y]],'#3d8a94'); poly(q,[[0,y],[0,y-26],[w,y]],'#2d7383'); poly(q,[[-w*.55,y-12],[0,y-26],[w*.55,y-12],[w*.2,y-9],[0,y-13],[-w*.25,y-9]],'#ffffff') } },x,g+2,k);
        else { const j = Math.max(0,Math.sin(v.b*Math.PI))*7*((v.n+i)&1), k2 = k*.95; stamp(c,'pingu',30,36,15,33,q => { el(q,0,-14,10,14,'#2b4468'); el(q,-1,-11,6.6,10,'#fff'); el(q,0,-24,7,6.5,'#2b4468'); dot(q,-4,-25,1.6,'#fff'); dot(q,2,-25,1.6,'#fff'); dot(q,-4,-25,.8,'#111'); dot(q,2,-25,.8,'#111'); poly(q,[[-3,-22],[1,-22],[-1.5,-18.5]],'#ffa63d'); el(q,-4,0,4,2,'#ffa63d'); el(q,4,0,4,2,'#ffa63d'); el(q,-10,-13,2.4,7,'#2b4468',.3); el(q,10,-13,2.4,7,'#2b4468',-.3) },x,g+2-j,k2) } });
      drift(c,v,26,-16,26,(i,x,y,r) => dot(c,x+Math.sin(t+i)*6,y,1.2+r*2.2,'rgba(255,255,255,.9)')) },
    cell(q,T,k){ poly(q,[[5,26],[k&1?16:11,11],[k&1?21:16,11],[10,26]],'rgba(255,255,255,.5)'); if (k&2) poly(q,[[15,26],[22,14],[24,14],[18,26]],'rgba(255,255,255,.35)'); line(q,[[22,27],[25,22]],T.bl[2],1.8) },
    deep(q,T){ for (let i=0;i<9;i++){ const x = i*42+hs(i)*20, y = 24+hs(i,1)*200, h = 40+hs(i,2)*60; poly(q,[[x,y],[x+20,y+6],[x+6,y+h],[x-10,y+h*.6]],i%2?T.soil[1]:'#a6dcf3'); poly(q,[[x+20,y+6],[x+6,y+h],[x+10,y+h*.4]],T.soil[2]) } for (const [x,y] of [[120,44],[300,120]]){ el(q,x,y,15,8,'#2f6f9f'); poly(q,[[x+12,y],[x+24,y-8],[x+24,y+8]],'#2f6f9f'); dot(q,x-8,y-1,2,'#d8f3ff') } } },

  { id:'fragua', name:'La Gran Fragua', ink:'#130a0c', sky:['#24161a','#5e2320','#e05a24'], haze:'#a5381d',
    bl:['#aeb9c2','#737f8b','#434b58'], top:['#ffb04a','#e0671f'], sp:['#f6fbf6','#a9d3cf','#4f8488'], soil:['#3a2a2e','#2b1f24','#1d1519'], turf:['#8b96a0','#5b6570','#3b434d'],
    bg(c,v){ const {W,g,s,t,p} = v;
      each(v,.03,560,190,(i,x) => { x += 330; c.save(); c.translate(x,g); c.scale(s,s); for (let j=0;j<4;j++){ const u = (t*.12+j/4)%1; dot(c,-6+Math.sin(u*5+j)*10+u*26,-138-u*90,10+u*22,`rgba(94,42,42,${.7*(1-u)})`) } poly(c,[[-150,0],[-34,-132],[30,-132],[150,0]],'#4a1d20'); poly(c,[[-150,0],[-34,-132],[-14,-132],[-70,0]],'#632723'); el(c,-2,-132,32,6+p*2,'#ffb545'); poly(c,[[-18,-131],[12,-131],[7,-108],[14,-84],[8,-50],[22,0],[2,0],[-2,-46],[3,-78],[-6,-104]],mix('#ff7a26','#ffc04f',p)); c.restore() });
      each(v,.08,64*s,60,(i,x) => { const h = (50+hs(i,1)*80)*s, w = (16+hs(i,2)*10)*s; poly(c,[[x-w/2,g],[x-w*.36,g-h],[x+w*.36,g-h],[x+w/2,g]],'#3b1a1e'); c.fillStyle = '#54241f'; c.fillRect(x-w*.42,g-h-4*s,w*.84,7*s); if (hs(i,3)<.4) dot(c,x,g-h-8*s,(4+p*3)*s,'rgba(255,160,60,.55)') });
      const gear = (c,x,y,r,n,a,k1,k2,k3) => { c.save(); c.translate(x,y); c.rotate(a); c.beginPath(); for (let i=0;i<n;i++) for (const [d,e] of [[0,.8],[.13,1],[.37,1],[.5,.8],[.99,.8]]){ const q = (i+d)/n*TAU; c.lineTo(Math.cos(q)*r*e,Math.sin(q)*r*e) } c.closePath(); c.fillStyle = k1; c.fill(); dot(c,0,0,r*.66,k2); for (let i=0;i<5;i++) dot(c,Math.cos(i*TAU/5)*r*.42,Math.sin(i*TAU/5)*r*.42,r*.13,k1); dot(c,0,0,r*.18,k3); c.restore() };
      const tick = (v.n + ease.back(Math.min(1,v.b*2.6)))*.2;
      each(v,.14,170*s,80,(i,x) => { const r = (30+hs(i,1)*24)*s, y = g-(26+hs(i,2)*70)*s, d = i&1?1:-1; x += hs(i,3)*50*s; c.fillStyle = '#35191d'; c.fillRect(x-4*s,y,8*s,g-y); gear(c,x,y,r,12,tick*d,'#6d2f26','#4a2121','#d5662c'); gear(c,x+r*1.35,y+r*.75,r*.58,8,-tick*d*1.5,'#813a29','#572722','#d5662c') });
      each(v,.25,120*s,50,(i,x) => { x += hs(i,4)*40*s; const u = ((v.n+i)&1) ? ease.out(v.b) : 1-ease.out(v.b), h = (20+u*26)*s; c.fillStyle = '#5a2c25'; c.fillRect(x-3*s,g-h-14*s,6*s,h+14*s); box(c,x-15*s,g-h-20*s,30*s,11*s,3*s,'#6b352a'); c.fillStyle = '#81432f'; c.fillRect(x-13*s,g-h-19*s,26*s,3*s); box(c,x-12*s,g-20*s,24*s,24*s,3*s,'#2a1418'); c.fillStyle = '#ff8b2e'; c.fillRect(x-7*s,g-13*s,14*s,(3+p*2)*s) });
      ridge(c,v,.3,g-5*s,2*s,60*s,'#1f1014',null,2);
      drift(c,v,20,-14,-46,(i,x,y,r) => dot(c,x+Math.sin(t*2+i)*7,y,1+r*1.7,r<.5?'#ffcf6b':'#ff8a35')) },
    cell(q,T,k){ const d = T.bl[2]; for (const x of [6,24]) for (const y of [12,25]){ dot(q,x,y,1.9,d); dot(q,x-.5,y-.5,1,T.bl[0]) } if (k===0) line(q,[[10,13],[20,24]],d,3); if (k===1) line(q,[[20,13],[10,24]],d,3); if (k===2){ box(q,10,14,10,9,2,d); q.fillStyle = '#ff9a3a'; q.fillRect(12,16,6,1.8); q.fillRect(12,19.4,6,1.8) } if (k===3){ dot(q,15,18.5,5,d); dot(q,15,18.5,2.4,T.bl[0]) } },
    deep(q,T){ for (let j=0;j<4;j++) for (let i=0;i<4;i++){ const x = i*90+(j&1?45:0), y = 26+j*66; box(q,x+2,y,86,62,4,j&1?T.soil[1]:T.soil[0]); box(q,x+2,y,86,4,2,'#54414a'); for (const a of [9,81]) for (const b of [11,53]) dot(q,x+a,y+b,2.4,'#6a565e') } q.fillStyle = '#ff8b2e'; q.fillRect(0,89,360,5); q.fillStyle = '#ffc55e'; q.fillRect(0,89,360,1.8); for (const x of [40,220]){ box(q,x,38,46,22,4,T.soil[2]); for (let i=0;i<5;i++) box(q,x+5+i*8,42,4,14,2,'#ff8b2e') } } },

  { id:'confit', name:'Confitería Real', ink:'#4a1b33', sky:['#ff9fb0','#ffcfc4','#fff3dc'], haze:'#fff3dc',
    bl:['#ffd698','#e6a558','#b06f35'], top:['#ffffff','#ffd9e0'], sp:['#a9694a','#6b3324','#401912'], soil:['#f7d9a0','#e8bb76','#b87445'], turf:['#ff9db4','#f26a8d','#c43f6d'],
    bg(c,v){ const {W,g,s,t,p} = v;
      each(v,.035,170,80,(i,x) => cloud(c,x+hs(i)*70,g*(.12+hs(i,1)*.32),(.9+hs(i,2)*.7)*s,i&1?'#fff':'#ffe3ec',i&1?'#ffdfe4':'#ffc4d3'));
      ridge(c,v,.07,g-52*s,20*s,60*s,'#ffc9bd','#ffdccf',1);
      each(v,.12,230*s,80,(i,x) => { x += hs(i,1)*80*s; const k = (.8+hs(i,2)*.4)*s; stamp(c,'tarta'+(i&1),110,120,55,114,q => { const a = i&1 ? ['#9fdcc8','#7cc7b1','#fff'] : ['#fff1dc','#f4d6b4','#f58ba2']; [[46,0,32],[34,-32,28],[21,-60,24]].forEach(([w,y,h]) => { box(q,-w,y-h,w*2,h,4,a[0]); box(q,w*.35,y-h,w*.65,h,4,a[1]); q.fillStyle = a[2]; q.fillRect(-w,y-h,w*2,6); for (let j=0;j<Math.floor(w/5);j++) dot(q,-w+5+j*10,y-h+6,5,a[2]) }); dot(q,0,-91,7,'#d8344f'); dot(q,-2,-93,2,'#ffb3bd') },x,g+4,k*(1+p*.012),k*(1-p*.02)) });
      ridge(c,v,.2,g-16*s,10*s,60*s,'#f9a9b4','#ffc0c4',4);
      each(v,.3,84*s,50,(i,x) => { x += hs(i,4)*40*s; const k = (.65+hs(i,5)*.5)*s, r = hs(i,6), a = [['#4fc0b0','#e9fff6'],['#ff7f6a','#fff0dc'],['#f2b33d','#fff6dc']][Math.floor(hs(i,7)*3)];
        if (r < .62){ c.save(); c.translate(x,g+2); c.rotate(Math.sin(t*1.3+i)*.04); c.fillStyle = '#fff'; c.fillRect(-2.5*k,-62*k,5*k,62*k); c.translate(0,-66*k); c.rotate(t*.5+v.n*.2+ease.out(v.b)*.2); c.scale(k*(1+p*.07),k*(1+p*.07)); dot(c,0,0,20,a[0]); for (let j=0;j<6;j++){ c.rotate(TAU/6); c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(14,1,14,14.2); c.quadraticCurveTo(7,18,0,20); c.quadraticCurveTo(7,9,0,0); c.fillStyle = a[1]; c.fill() } c.restore() }
        else stamp(c,'baston',46,70,14,66,q => { for (const [k2,w,ds] of [['#fff',9,[]],['#ec5a72',9,[7,7]]]){ q.setLineDash(ds); q.lineCap = 'butt'; q.beginPath(); q.moveTo(0,0); q.lineTo(0,-44); q.arc(11,-44,11,Math.PI,0); q.lineTo(22,-36); q.strokeStyle = k2; q.lineWidth = w; q.stroke() } q.setLineDash([]) },x,g+2,k) });
      drift(c,v,18,-14,22,(i,x,y,r) => { c.save(); c.translate(x,y); c.rotate(t+i); box(c,-4,-1.4,8,2.8,1.4,['#4fc0b0','#ff7f6a','#f2b33d','#fff'][i%4]); c.restore() }) },
    cell(q,T,k){ const d = T.bl[2]; for (const [x,y] of [[8,14],[15,14],[22,14],[8,21],[15,21],[22,21]]) if ((x+y+k)%3 || k<2) dot(q,x,y+1,1.5,d); if (k===3){ dot(q,15,18.5,5.5,'#e0445f'); dot(q,13.4,17,1.7,'#ffb3bd') } },
    deep(q,T){ for (const [y,h,k] of [[60,16,'#fff6e6'],[76,7,'#e0445f'],[136,16,'#fff6e6'],[152,7,'#7a3b26'],[214,16,'#fff6e6'],[230,7,'#e0445f']]){ q.fillStyle = k; q.fillRect(0,y,360,h) } for (let i=0;i<34;i++){ const x = hs(i,1)*360, y = [26,92,168,246][i%4]+hs(i,2)*34; el(q,x,y,3+hs(i,3)*2.5,2.4,i%3?T.soil[1]:'#d29a5c') } for (let i=0;i<4;i++){ dot(q,40+i*90,69,8,'#e0445f'); dot(q,37+i*90,66,2.4,'#ff9fae') } } }
  ];
  // En las vueltas siguientes cada mundo cambia de hora: mismos sitios, otra luz
  const TINT = [null, ['#123a6b',.34,'#ffe2a8'], ['#7a1f3d',.3,'#ffd9c0'], ['#0c5a4a',.32,'#f4ffd0']];
  const themeOf = l => (l-1)%WORLDS.length, loopOf = l => Math.floor((l-1)/WORLDS.length);
  const ROMAN = ['','II','III','IV','V','VI','VII','VIII','IX','X'];

  /* ================= PIEZAS ================= */
  function cellPaint(T,mask,k){ return q => { // mask: 1 vecino izq., 2 vecino der., 4 arriba al aire
    const l = mask&1, r = mask&2, t = mask&4, x0 = l?-1:0, x1 = r?31:30, y0 = t?0:-1;
    q.fillStyle = T.ink; if (t && (!l || !r)){ rr(q,x0-(l?4:0),0,x1-x0+(l?4:0)+(r?4:0),36,4); q.save(); q.beginPath(); q.rect(x0,0,x1-x0,31); q.clip(); rr(q,x0-(l?6:0),0,x1-x0+(l?6:0)+(r?6:0),40,5); q.fillStyle = T.ink; q.fill(); q.restore() } else q.fillRect(x0,y0,x1-x0,31-y0);
    const a = l?-1:2, b = r?31:28, c = t?2:-1; q.fillStyle = T.bl[1]; q.fillRect(a,c,b-a,31-c);
    if (!l){ q.fillStyle = T.bl[0]; q.fillRect(2,c,3,31-c) } if (!r){ q.fillStyle = T.bl[2]; q.fillRect(24.5,c,3.5,31-c) }
    q.fillStyle = alpha(T.bl[2],.45); q.fillRect(a,28.6,b-a,1.4);
    T.cell(q,T,k);
    if (t){ q.fillStyle = T.top[1]; q.fillRect(a,2,b-a,7); q.fillStyle = T.top[0]; q.fillRect(a,2,b-a,4); q.fillStyle = T.top[1]; for (let i=0;i<4;i++){ const h = 2+((i*7+k*3)%4); rr(q,a+1+i*(b-a-2)/4,7,(b-a-2)/4-.6,h+1.5,2); q.fill() } q.fillStyle = alpha(T.ink,.22); q.fillRect(a,12.6,b-a,1.2) }
  } }
  const spikePaint = T => q => {
    q.lineJoin = 'round'; q.beginPath(); q.moveTo(3,31); q.quadraticCurveTo(11,20,15,3); q.quadraticCurveTo(19,20,27,31); q.closePath(); q.fillStyle = T.ink; q.strokeStyle = T.ink; q.lineWidth = 4.4; q.stroke(); q.fill();
    q.beginPath(); q.moveTo(3.4,31); q.quadraticCurveTo(11.4,20,15,3.4); q.quadraticCurveTo(18.6,20,26.6,31); q.closePath(); q.fillStyle = T.sp[1]; q.fill();
    q.beginPath(); q.moveTo(15,3.4); q.quadraticCurveTo(18.6,20,26.6,31); q.lineTo(17,31); q.quadraticCurveTo(16.4,18,15,3.4); q.fillStyle = T.sp[2]; q.fill();
    q.beginPath(); q.moveTo(15,3.4); q.quadraticCurveTo(11.4,20,3.4,31); q.lineTo(8,31); q.quadraticCurveTo(13.6,20,15,3.4); q.fillStyle = T.sp[0]; q.fill();
  };
  const GOLD = ['#fff0a3','#ffc42e','#d9820f'];
  const PCOL = {ship:['#ffb09a','#f0523d','#a3262f'], cube:['#c9f27a','#62b82f','#2f7522'], flip:['#9be4ff','#2a94dd','#17559c'], wave:['#fff2a8','#f3a712','#a8630a'], ball:['#ffc4e0','#e0488f','#8c1f5c']};

  // Colores del jugador: claro, base, sombra, acento
  const COLS = {girasol:['#fff09a','#ffc928','#d98a12','#12a594'], coral:['#ffb8a4','#ff6a55','#c43345','#ffe08a'], menta:['#c6ffe2','#3fd6a0','#168f77','#ff7d5c'], cielo:['#c8f0ff','#43b4f2','#1f6fb8','#ffd34d'], lima:['#efffa0','#a8dc30','#5f9a1c','#e8476a'], nata:['#ffffff','#f3e6cf','#bda489','#e8476a']};
  const PINK = '#1c1630';
  function eyes(c,f,x,y,w,h,gap){ // f: {m:'normal'|'aire'|'feliz'|'miedo', bl, lx, ly}
    for (const d of [-1,1]){ const ex = x + d*gap;
      if (f.bl){ c.fillStyle = PINK; c.fillRect(ex-w*.55,y-.8,w*1.1,1.8); continue }
      if (f.m === 'feliz'){ c.beginPath(); c.arc(ex,y+1.4,w*.6,Math.PI,0); c.strokeStyle = PINK; c.lineWidth = 2; c.lineCap = 'round'; c.stroke(); continue }
      const hh = f.m === 'aire' || f.m === 'miedo' ? h*1.18 : h; el(c,ex,y,w*.62,hh*.6,PINK); el(c,ex,y,w*.5,hh*.5,'#fff'); dot(c,ex+(f.lx||0)*w*.16,y+(f.ly||0)*h*.16,f.m === 'miedo' ? w*.17 : w*.29,PINK) } }
  function mouth(c,f,x,y){ if (f.m === 'aire'){ el(c,x,y+.4,2.4,2.8,PINK); el(c,x,y+1.6,1.5,1.2,'#ff7a7a') } else if (f.m === 'feliz'){ c.beginPath(); c.arc(x,y-1,3.6,0,Math.PI); c.closePath(); c.fillStyle = PINK; c.fill() } else if (f.m === 'miedo'){ c.beginPath(); c.moveTo(x-3.4,y); c.lineTo(x-1.2,y-1.4); c.lineTo(x+1,y+.6); c.lineTo(x+3.4,y-.8); c.strokeStyle = PINK; c.lineWidth = 1.7; c.stroke() } else { c.beginPath(); c.arc(x,y-1.8,2.8,.35,Math.PI-.35); c.strokeStyle = PINK; c.lineWidth = 1.7; c.lineCap = 'round'; c.stroke() } }
  function cube(c,icon,k,f,round){ // centrado, 28x28
    const r = round ? 14 : 5.5; box(c,-14,-14,28,28,r,PINK); c.save(); rr(c,-11.8,-11.8,23.6,23.6,round?11.8:3.8); c.clip();
    c.fillStyle = k[1]; c.fillRect(-12,-12,24,24); c.fillStyle = k[0]; c.fillRect(-12,-12,24,3.6); c.fillRect(-12,-12,3,24); c.fillStyle = k[2]; c.fillRect(-12,8.4,24,4); c.fillRect(9.2,-9,3,24);
    if (icon === 'gato'){ poly(c,[[-12,-12],[-3.5,-12],[-12,-3]],k[3]); poly(c,[[12,-12],[3.5,-12],[12,-3]],k[3]); el(c,0,6,6.4,5,k[0]) }
    else if (icon === 'robot'){ box(c,-9.5,-7.5,19,11,3,PINK); for (const x of [-9.4,9.4]) for (const y of [-9.8,9.8]) dot(c,x,y,1.2,k[2]); c.fillStyle = PINK; for (let i=-2;i<=2;i++) c.fillRect(i*3-.8,6,1.6,3.4) }
    else if (icon === 'ninja'){ c.fillStyle = k[2]; c.fillRect(-12,-12,24,24); c.fillStyle = k[1]; c.fillRect(-12,-12,24,3); c.fillRect(-12,-12,2.6,24); c.fillStyle = '#ffe3c2'; c.fillRect(-12,-5,24,8.6); c.fillStyle = k[3]; c.fillRect(-12,-9.4,24,4.6); box(c,-3.4,-10,6.8,5.8,1.5,k[0]) }
    else if (icon === 'bloque'){ box(c,-8.6,-8,17.2,15.6,3,k[3]); c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(-7,-8,14,2) }
    c.restore();
    if (icon === 'ciclope'){ if (f.m === 'feliz' && !f.bl){ c.beginPath(); c.arc(0,1.6,6,Math.PI,0); c.strokeStyle = PINK; c.lineWidth = 3; c.lineCap = 'round'; c.stroke() } else if (f.bl){ c.fillStyle = PINK; c.fillRect(-7,-2.6,14,2.4) } else { dot(c,0,-1.6,8,PINK); dot(c,0,-1.6,6.6,'#fff'); const ex = (f.lx||0)*2, ey = -1.6+(f.ly||0)*2; dot(c,ex,ey,f.m==='miedo'?2:3.8,k[3]); dot(c,ex,ey,f.m==='miedo'?1.2:2.2,PINK); dot(c,ex-1.4,ey-1.6,1,'#fff') } mouth(c,f,0,8.4) }
    else if (icon === 'robot'){ const g = f.m==='miedo' ? '#ff6a55' : '#8ff5e0'; for (const d of [-1,1]){ if (f.bl) c.fillRect(d*4.6-2,-2,4,1); else if (f.m==='feliz') { c.beginPath(); c.arc(d*4.6,-1,2.2,Math.PI,0); c.strokeStyle = g; c.lineWidth = 1.8; c.stroke() } else box(c,d*4.6-1.8+(f.lx||0),-4.6+(f.ly||0)*.8,3.6,5.2,1.2,g) } }
    else if (icon === 'ninja') eyes(c,f,1,-.8,5.6,6.4,4.4);
    else if (icon === 'gato'){ eyes(c,f,0,-1.8,6.2,7.6,4.8); poly(c,[[-1.8,3.4],[1.8,3.4],[0,5.4]],'#ff7a7a'); mouth(c,f,0,8) }
    else { eyes(c,f,.6,-2.4,6,7.4,4.2); mouth(c,f,.6,4.6) }
  }
  function rocket(c,k,hold,t,p){
    const f = hold ? 1.25 : .6, fl = Math.sin(t*70)*2.4; // llama
    poly(c,[[-15,-1.5],[-22-10*f-fl,3],[-15,8]],'#ff6a2a'); poly(c,[[-15,.4],[-18-6*f-fl*.6,3],[-15,6]],'#ffd451');
    c.beginPath(); c.moveTo(-15,-4); c.lineTo(8,-4); c.quadraticCurveTo(21,-2,23,3); c.quadraticCurveTo(18,10,6,10.5); c.lineTo(-13,10.5); c.quadraticCurveTo(-18,3,-15,-4); c.closePath(); c.fillStyle = PINK; c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = PINK; c.stroke(); c.fillStyle = k[1]; c.fill();
    poly(c,[[-14.5,-3.6],[9,-3.6],[16,-1.4],[-15.5,-.6]],k[0]); c.beginPath(); c.moveTo(-14.5,7); c.lineTo(17,7); c.quadraticCurveTo(12,10,6,10.5); c.lineTo(-13,10.5); c.closePath(); c.fillStyle = k[2]; c.fill();
    c.beginPath(); c.moveTo(13,-2.7); c.quadraticCurveTo(21,-1,23,3); c.quadraticCurveTo(20,7.6,13,9); c.closePath(); c.fillStyle = k[3]; c.fill();
    poly(c,[[-17,-12],[-8,-4],[-16,-2]],PINK); poly(c,[[-15.4,-9],[-10,-4],[-14.6,-3.4]],k[3]); poly(c,[[-12,5],[-2,5],[-14,14]],PINK); poly(c,[[-10.6,6.2],[-5.4,6.2],[-12,11]],k[3]); dot(c,6,3,3.4,PINK); dot(c,6,3,2.1,'#e9fbff');
  }
  function dart(c,k){ poly(c,[[15,0],[-11,-10.5],[-6,0],[-11,10.5]],PINK); c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = PINK; c.stroke(); poly(c,[[14,0],[-10,-9],[-5.4,0]],k[0]); poly(c,[[14,0],[-10,9],[-5.4,0]],k[2]); poly(c,[[14,0],[-6.6,-2.6],[-5.4,0],[-6.6,2.6]],k[3]) }

  /* ================= MÚSICA (mi menor, 32 compases: entrada, tema, estribillo, respiro, tema con eco) ================= */
  const song = (() => {
    const N = {Em:['E','G','B'], C:['C','E','G'], G:['G','B','D'], D:['D','F#','A'], Am:['A','C','E'], B:['B','D#','F#']};
    const intro = ['Em','Em','C','D'], A = ['Em','C','G','D','Em','C','Am','B'], Bq = ['C','D','Em','G','C','D','B','B'], br = ['Em','C','Am','B'];
    const ch = [...intro, ...A, ...Bq, ...br, ...A], sec = i => i<4?0 : i<12?1 : i<20?2 : i<24?3 : 4;
    const low = n => n + ('CD'.includes(n[0]) || n[0]==='E' ? 3 : 2), oct = (n,o) => n + (o + (('CD'.includes(n[0]) || n[0]==='E') ? 1 : 0));
    const la = ['E5 - . B4 . E5 - G5 - F#5 - E5 . D5 . B4','C5 - . G4 . C5 - E5 - D5 - C5 . B4 . G4','B4 - . D5 . G5 - - F#5 - D5 - . B4 . D5','A4 - D5 - F#5 - A5 - - F#5 - D5 - . . .','E5 - . B4 . E5 - G5 - A5 - B5 - - G5 .','E5 - G5 - - E5 - C5 - - D5 - E5 - . .','A5 - - G5 - E5 - C5 - - E5 - A4 - B4 -','B4 - D#5 - F#5 - B5 - - A5 - F#5 D#5 - . .'];
    const lb = ['G5 - - - - - E5 - G5 - - - A5 - - -','F#5 - - - - - D5 - A5 - - - - - . .','B5 - - - A5 - G5 - - - E5 - - - . .','D5 - - - G5 - - - B5 - - - A5 - G5 -','E5 - - - G5 - - - C6 - - - B5 - A5 -','A5 - - - F#5 - - - D5 - - - E5 - F#5 -','F#5 - - - - - D#5 - B4 - - - D#5 - F#5 -','B5 - - - - - - - . . B4 . D#5 . F#5 .'];
    const no = '. . . . . . . . . . . . . . . .', lc = ['. . . . B5 - - - . . G5 - - - . .','. . . . G5 - - - . . E5 - - - . .','. . . . E5 - - - . . C6 - - - . .','B5 - A5 - F#5 - D#5 - B4 - D#5 - F#5 - A5 -'];
    const lead = [no,no,no,'. . . . . . . . A4 - D5 - F#5 - A5 -',...la,...lb,...lc,...la];
    const flat = lead.join(' ').split(' '), echo = flat.map((_,i) => { const b = Math.floor(i/16); if (sec(b) < 3) return '.'; const n = flat[(i-3+512)%512]; return i%16 < 3 && n === '-' ? '.' : n }).join(' ');
    const bass = ch.map((k,b) => { const r = low(N[k][0]), u = r.slice(0,-1)+(+r.slice(-1)+1), f = oct(N[k][2],2); return sec(b)===3 ? `${r} - - - - - - - . . . . ${r} - ${u} -` : sec(b)===2 ? `${r} - ${r} ${r} ${u} . ${r} . ${r} - ${r} ${r} ${u} . ${f} .` : `${r} . ${r} ${r} . ${r} ${u} . ${r} . ${r} ${r} . ${u} ${f} .` }).join(' ');
    const arp = ch.map((k,b) => { const [x,y,z] = N[k], a = oct(x,4), m = oct(y,4), t = oct(z,4), u = a.slice(0,-1)+(+a.slice(-1)+1); return (sec(b)===2 ? [a,m,t,u,t,m,a,m,t,u,t,m,a,m,t,m] : [a,'.',t,u,'.',m,t,'.',a,'.',t,u,'.',m,u,t]).join(' ') }).join(' ');
    const pad = ch.map((k,b) => `${N[k].map(n => oct(n,3)).join('+')} ${sec(b)===1||sec(b)===4 ? '- - - - - . . - - - - - - . .'.replace('. . -','. '+N[k].map(n => oct(n,3)).join('+')+' -') : '- - - - - - - - - - - - - - .'}`).join(' ');
    const dr = f => ch.map((_,b) => f(sec(b),b)).join('');
    return {bpm:140, tracks:[
      {w:'square', v:.062, len:.9, lp:2600, seq:lead.join(' ')}, {w:'triangle', v:.05, len:.9, seq:echo}, {w:'triangle', v:.075, len:.8, seq:arp},
      {w:'sawtooth', v:.13, len:.85, lp:520, seq:bass}, {w:'sawtooth', v:.05, len:1, lp:900, a:.03, seq:pad}],
      drums:{ k:dr((s,b) => s===3 ? (b%4===3 ? 'x...x...x.x.x.x.' : 'x...............') : 'x...x...x...x...'), s:dr((s,b) => s===0 && b<2 ? '................' : s===3 ? (b%4===3 ? '........x.x.xxxx' : '............x...') : b%8===3 ? '....x.......xx.x' : '....x.......x...'),
        h:dr(s => s===3 ? 'x...x...x...x...' : s===2 ? 'x.xxx.xxx.xxx.xx' : 'x.x.x.x.x.x.x.xx'), o:dr(s => s===0||s===3 ? '................' : '..x...x...x...x.') }};
  })();

  /* ================= JUEGO ================= */
  const RACE = 120; // segundos de carrera
  const ICONS = [['bloque','Bloque'],['gato','Gato'],['robot','Robot'],['ciclope','Cíclope'],['ninja','Ninja']];
  const def = Arcade.add({
    id:'dash', name:'Geometry Dash', w:520, h:320, color:'#ff5277', world:'#173a40',
    tagline:'Un botón, ocho mundos y muchos pinchos: salta, vuela en cohete y no pierdas el ritmo.',
    how:[['Espacio, ↑ o toque','Saltar (mantén para encadenar saltos)'],['Cohete y dardo','Mantén para subir, suelta para bajar'],['Aros dorados','Pulsa en el aire para otro salto'],['Modo Práctica','Con puntos de control; no cuenta para el récord']],
    levels:'libre', levelNames:n => { const l = loopOf(n); return WORLDS[themeOf(n)].name + (l ? ' '+(ROMAN[l]||l+1) : '') },
    options:[{id:'modo',label:'Modo',choices:[{id:'normal',label:'Normal'},{id:'practica',label:'Práctica'}]},
      {id:'icono',label:'Cubo',choices:ICONS.map(([id,label]) => ({id,label}))},
      {id:'color',label:'Color',choices:[['girasol','Girasol'],['coral','Coral'],['menta','Menta'],['cielo','Cielo'],['lima','Lima'],['nata','Nata']].map(([id,label]) => ({id,label}))}],
    trophies:[{id:'meta',name:'Primera meta',desc:'Supera un nivel'},{id:'piloto',name:'Piloto de juguete',desc:'Sal entero de un tramo de cohete'},{id:'techo',name:'Vivir en el techo',desc:'Sal entero de un tramo con la gravedad al revés'},{id:'pulso',name:'Pulso firme',desc:'Supera un nivel a partir del 3 en 5 intentos o menos'},{id:'leyenda',name:'Leyenda del cubo',desc:'Supera el nivel 10'}],
    song, demoLevel:3,
    view:a => { if (a >= 1.6) return {w:Math.round(clamp(320*a,520,680)), h:320}; const w = Math.round(clamp(300 + a*137, 420, 520)); return {w, h:Math.round(Math.min(w/a, 940))} },
    lab:{build, step, fresh, copy, Solver, DIE, WIN, speedOf},
    create(h){ return {
      start(level){
        this.practice = !h.net && h.opt('modo') === 'practica';
        this.tries = this.lastL === level && !this.won ? (this.tries||1) + 1 : 1; this.lastL = level; this.won = false;
        this.L = build(level); this.th = themeOf(level); this.T = WORLDS[this.th]; this.tint = TINT[loopOf(level)%TINT.length]; this.decor();
        this.icon = h.demo ? ICONS[(level+2)%5][0] : h.opt('icono'); this.col = COLS[h.demo ? ['girasol','cielo','coral','menta','lima','girasol','cielo','menta'][this.th] : h.opt('color')];
        this.best = this.practice ? 0 : h.load('pct'+level, 0); this.jumps = 0; this.secs = 0; this.t = this.t||0; this.bgOff = 0; this.cps = []; this.pop = null; this.top = 0;
        if (this.practice) this.score = 0;
        if (h.net){ this.best = 0; Object.assign(this,{ft:0,topP:0,rv:null,rtop:0,rp:null,mine:null,rfin:null,fin:0,out:0,done:false}); h.net.send('skin',{i:this.icon,c:h.opt('color')}) }
        this.respawn(true);
      },
      // Datos solo de dibujo: vecinos de cada bloque, tramos de pinchos con sierra
      decor(){
        const cols = {}; this.saws = []; let run = 0, prev = null;
        for (const o of this.L.obs) if (o.k === 'b' && !o.plat && !o.pil) cols[Math.round(o.x)+(o.f?'f':'')] = o;
        for (const o of this.L.obs){ if (o.k !== 'b' || o.plat) continue; o.cells = []; const l = o.pil ? 0 : cols[Math.round(o.x-30)+(o.f?'f':'')], r = o.pil ? 0 : cols[Math.round(o.x+30)+(o.f?'f':'')];
          for (let k=0;k*30<o.h;k++){ const d = o.h - k*30; o.cells.push([(l && l.h >= d-1 ? 1 : 0)|(r && r.h >= d-1 ? 2 : 0)|(k ? 0 : 4), Math.floor(hs(Math.round(o.x)+k*13,3)*4)]) } }
        for (const o of this.L.obs) if (o.k === 's'){ run = prev && prev.f === o.f && prev.y === o.y && Math.abs(o.x-prev.x-30) < 1 ? run+1 : 1; if (run%3 === 0 && this.L.lvl > 2) this.saws.push({x:o.x-15, f:o.f, y:o.f ? 0 : o.y+30}); prev = o }
      },
      get PX(){ return this.W < 480 ? 88 : Math.round(this.W*.25) },
      get cx(){ return X0 + this.s.i*this.L.v*DT },
      get gy(){ return this.H < 400 ? this.H - 58 : Math.round(this.H*.66) },
      respawn(first){
        const old = this.cam||0; const cp = this.practice && this.cps[this.cps.length-1];
        this.s = cp ? copy(cp,{}) : fresh(); this.dead = 0; this.rot = 0; this.sq = 0; this.sqv = 0; this.blink = 0; this.trail = []; this.shards = []; this.padT = {}; this.orbT = {}; this.appear = 0; this.press = false; this.cand = null; this.after0 = 0;
        this.cam = this.cx - this.PX; if (!first) this.bgOff += old - this.cam; h.fx.cam.x = this.cam; h.fx.cam.y = 240 - this.gy; this.flip = this.s.gs; this.robot = null; this.boost = 0;
        if (!first){ h.fx.clear(); h.fx.cam.x = this.cam; h.fx.cam.y = 240 - this.gy; h.fx.ring(this.cx+14, this.s.y+14, {color:this.col[0], r:34, width:6}) }
      },
      /* ---------- carrera con un amigo ---------- */
      settle(w,why){ if (this.done) return; this.done = true; h.sfx(w ? 'win' : 'lose'); h.hold('action',false);
        h.over({title:w ? '¡Has ganado!' : w === null ? 'Empate' : `Gana ${h.net.rival}`, text:why, win:w, stats:[['Lo más lejos',this.topP+'%'],[h.net.rival,this.rtop+'%'],['Intentos',this.tries]]}) },
      onNet(t,d){ if (this.done && t !== 'p') return;
        if (t === 'skin'){ this.rskin = {icon:ICONS.some(q => q[0] === d.i) ? d.i : 'bloque', col:COLS[d.c]||COLS.coral} }
        else if (t === 'p'){ const x = +d.x||0, y = clamp(+d.y||0,-80,G), v = this.rv; this.rtop = Math.max(this.rtop,clamp(Math.floor(+d.t||0),0,100)); if (!v || Math.abs(v.x-x) > 90 || d.d) this.rv = {x,y,ty:y}; else { v.x = lerp(v.x,x,.25); v.ty = y } Object.assign(this.rv,{m:+d.m||0,g:d.g < 0 ? -1 : 1,r:+d.r||0,d:!!d.d}) }
        else if (t === 'fin'){ this.rfin = +d.t||0; this.rtop = 100; if (this.mine === null) this.settle(false,`${h.net.rival} ha llegado a la meta.`) }
        else if (t === 'end') this.rp = clamp(Math.floor(+d.p||0),0,100) },
      // Devuelve true si la carrera ya no avanza
      netTick(dt){
        if (this.done) return true; const v = this.rv; if (v && !v.d){ v.x += this.L.v*dt; v.y = lerp(v.y,v.ty,1-Math.exp(-dt*30)) }
        if (this.mine !== null){ this.after(dt); if ((this.fin -= dt) <= 0) this.settle(this.rfin === null || this.mine <= this.rfin,'Meta alcanzada.'); return true }
        this.topP = Math.max(this.topP,this.pct()); if ((this.ft += dt) > .05){ this.ft = 0; const s = this.s; h.net.fast('p',{x:Math.round(this.cx),y:Math.round(s.y*10)/10,m:s.mode,g:s.gs,r:Math.round(this.rot*100)/100,d:this.dead ? 1 : 0,t:this.topP}) }
        if (h.net.time() >= RACE){ if (!this.out){ this.out = 1e-6; h.net.send('end',{p:this.topP}) } this.out += dt; if (this.rp !== null || this.out > 5){ const r = this.rp === null ? this.rtop : this.rp; this.rtop = r; this.settle(this.topP === r ? null : this.topP > r,'Se ha acabado el tiempo: gana quien más lejos llegó.') } return true }
        return false },
      ghost(c){ const v = this.rv; if (!v || v.d || this.won || v.x < this.cam-60 || v.x > this.cam+this.W+60) return; const q = this.rskin||{icon:'bloque',col:COLS.coral}; c.save(); c.globalAlpha = .55; c.save(); c.translate(v.x+14,v.y+(v.m === 1 ? 10 : v.m === 2 ? 7 : 14)); c.rotate(v.r); if (v.m === 2) dart(c,q.col); else { if (v.m === 0) c.scale(1,v.g); if (v.m === 1) c.scale(.8,.8); cube(c,q.icon,q.col,{m:'normal',lx:.8,ly:0},v.m === 3) } c.restore(); c.globalAlpha = .9; text(c,h.net.rival,v.x+14,v.y+(v.g < 0 ? 44 : -14),{size:11,color:'#fff',stroke:PINK}); c.restore() },
      input(a){ if ((a === 'action' || a === 'up') && !this.dead) this.press = true },
      pointer(e){ if (e.type === 'down' && !this.dead) this.press = true },
      pct(){ return clamp(Math.floor(this.cx/this.L.len*100), 0, 100) },
      hud(){ const p = clamp(this.cx/this.L.len,0,1); if (h.net){ const q = Math.max(0,Math.ceil(RACE-h.net.time())); return [{k:'Tú',v:'',p,best:this.topP/100},{k:h.net.rival,v:'',p:this.rtop/100},{k:'Mejor',v:this.topP+'–'+this.rtop+'%'},{k:'Queda',v:Math.floor(q/60)+':'+String(q%60).padStart(2,'0')}] } return this.practice ? [{k:'Práctica',v:this.pct()+'%',p}, {k:'Intento',v:this.tries}] : [{k:'Progreso',v:this.pct()+'%',p,best:this.best/100}, {k:'Mejor',v:this.best+'%'}] },
      update(dt){
        this.t += dt; this.secs += dt; if (this.pop && (this.pop.t += dt) > 1.7) this.pop = null;
        if (h.net && this.netTick(dt)) return;
        if (this.dead){ this.dead += dt; this.moveShards(dt); if (this.dead > (this.newBest ? .95 : .6)){ this.tries++; this.respawn() } return }
        const s = this.s, L = this.L, hold = h.held.has('action') || h.held.has('up') || h.held.has('ptr'), mode0 = s.mode, gs0 = s.gs, vy0 = s.vy;
        step(L, s, hold, this.press, 0); this.press = false; this.hold = hold;
        const cx = this.cx, mx = cx + S/2, my = s.y + (s.mode === 1 ? 10 : s.mode === 2 ? 7 : S/2), ev = s.ev, foot = s.gs > 0 ? s.y + S : s.y, up = -s.gs;
        this.cam = cx - this.PX; h.fx.cam.x = this.cam; h.fx.cam.y = 240 - this.gy;
        this.appear = Math.min(1, this.appear + dt*5);
        if (!this.practice) this.score = Math.max(this.score, (this.level-1)*100 + Math.min(99, this.pct()));
        if (ev & WIN) return this.finish();
        if (ev & DIE) return this.die(mx, my);
        if (ev & JUMP){ this.jumps++; this.sqv = 7; h.tone({f:300,to:560,d:.08,w:'triangle',v:.14}); h.fx.burst(cx+6,foot,{n:5,colors:[this.T.turf[0],'#fff'],speed:80,size:4,life:.3,gravity:200*s.gs,angle:up*Math.PI/2+Math.PI*.2*up*-1,spread:1.4}) }
        if (ev & FLIP){ this.jumps++; this.sqv = 7; h.tone({f:s.gs<0?300:520,to:s.gs<0?620:260,d:.12,w:'triangle',v:.16}); h.fx.ring(mx,my,{color:this.col[0],r:30}) }
        if (ev & LAND){ this.sqv = -9; this.blink = .07; this.rot = 0; h.fx.burst(mx,foot,{n:6,colors:[this.T.turf[0],this.T.turf[1]],speed:90,size:4,life:.28,gravity:260*s.gs,angle:up*Math.PI/2,spread:2.6,area:14}) }
        if (ev & PAD){ this.padT[s.hit] = this.t; this.boost = .5; this.sqv = 11; h.sfx('bounce',{pitch:1.4}); h.fx.shake(2.5); h.fx.ring(mx,foot,{color:GOLD[0],r:46,width:6}); h.fx.burst(mx,foot,{n:12,colors:GOLD,speed:230,angle:up*Math.PI/2,spread:1.2,shape:'dot',size:6}) }
        if (ev & ORB){ this.orbT[s.hit] = this.t; this.boost = .45; this.sqv = 8; this.jumps++; h.sfx('coin'); h.fx.ring(mx,my,{color:GOLD[0],r:52,width:6}); h.fx.burst(mx,my,{n:12,colors:GOLD,speed:190,shape:'star',size:6,gravity:0,life:.45}) }
        if (ev & PORTAL){
          const p = L.portals[s.pi-1], k = PCOL[p.mode]; h.fx.flash(k[0],.38); h.fx.shake(4); h.fx.ring(mx,my,{color:k[0],r:90,width:9}); h.fx.burst(mx,my,{n:20,colors:k,speed:260,gravity:0,shape:'dot',size:7}); h.sfx('power',{pitch:p.mode === 'cube' ? .8 : 1.1}); this.trail = []; this.rot = 0;
          if (!this.practice && p.mode === 'cube'){ if (mode0 === 1) h.trophy('piloto'); if (gs0 < 0 && mode0 === 0) h.trophy('techo') }
        }
        // Giro, aplastado, estela
        if (s.mode === 1) this.rot = lerp(this.rot, clamp(s.vy/600,-.5,.5), .22); else if (s.mode === 2) this.rot = lerp(this.rot, Math.atan2(s.vy, L.v), .35); else if (s.mode === 3) this.rot += L.v/14*dt*s.gs; else if (!s.ground) this.rot += 7*dt*s.gs;
        this.flip = lerp(this.flip, s.gs, .12); this.sqv += (-this.sq*420 - this.sqv*24)*dt; this.sq = clamp(this.sq + this.sqv*dt, -.24, .24); this.blink = Math.max(0, this.blink-dt); this.boost = Math.max(0, this.boost-dt); if (this.blink === 0 && h.demo === false && Math.random() < .002) this.blink = .1;
        if (s.i%2 === 0){ this.trail.push([mx - (s.mode === 1 ? 14 : 0), my, this.boost > 0 || s.mode ? 1 : .0]); if (this.trail.length > (s.mode === 2 ? 60 : 26)) this.trail.shift() }
        if (s.mode === 0 && s.ground && s.i%7 === 0) h.fx.burst(cx+1,foot-2*s.gs,{n:1,colors:[this.T.turf[0],'#fff'],speed:80,size:4,life:.32,gravity:120*s.gs,angle:Math.PI-up*-.5,spread:.5});
        if (s.mode === 1 && s.i%(hold?4:9) === 0) h.fx.burst(cx-8,my+4,{n:1,colors:hold?['#ffd451','#ff8a35','#fff']:['#fff'],speed:120,size:hold?7:5,life:.4,gravity:-40,angle:Math.PI,spread:.5,shape:'dot'});
        if (this.practice) this.checkpoint(s);
      },
      // Un punto de control solo se confirma si se sobrevive un rato después de él
      checkpoint(s){
        const last = this.cps[this.cps.length-1], gap = this.L.v*1.4/this.L.v*FPS;
        if (!this.cand && s.i - (last ? last.i : 0) > gap && (s.mode ? 1 : s.ground)) this.cand = copy(s,{});
        else if (this.cand && s.i - this.cand.i > .7*FPS){ this.cps.push(this.cand); this.cand = null; h.sfx('flag'); const p = this.cps[this.cps.length-1]; h.fx.ring(X0+p.i*this.L.v*DT+14, p.y+14, {color:'#8ef0a8', r:30}) }
      },
      die(mx,my){
        const pc = this.pct(); this.dead = 1e-6; this.newBest = false; h.fx.stop(85); h.fx.shake(10); h.fx.flash('#fff',.45); h.sfx('explode'); h.buzz(60); h.hold('action',false);
        this.shards = []; for (let i=0;i<4;i++) for (let j=0;j<4;j++){ const a = Math.atan2(j-1.5,i-1.5)+(Math.random()-.5)*.8, v = 130+Math.random()*230; this.shards.push({x:mx+(i-1.5)*7,y:my+(j-1.5)*7,vx:Math.cos(a)*v+90,vy:Math.sin(a)*v-130,r:0,w:(Math.random()-.5)*20,s:5+Math.random()*5,c:this.col[(i+j*3)%4],eye:i===1&&j===1||i===2&&j===1}) }
        h.fx.ring(mx,my,{color:'#fff',r:80,width:10,life:.4}); h.fx.ring(mx,my,{color:this.col[1],r:48,width:8,life:.3}); h.fx.burst(mx,my,{n:22,colors:[this.col[0],this.col[1],this.col[3]],speed:330,size:6,shape:'dot',life:.55});
        if (!this.practice && pc > this.best){ const show = pc >= 5; this.best = pc; h.save('pct'+this.level, pc); if (show){ this.newBest = true; this.pop = {t:0, a:'¡Nuevo récord!', b:pc+'%'}; h.sfx('levelup') } }
      },
      moveShards(dt){ for (const q of this.shards){ q.vy += 1300*dt; q.x += q.vx*dt; q.y += q.vy*dt; q.r += q.w*dt; if (q.y > G-4 && q.vy > 0){ q.y = G-4; q.vy *= -.45; q.vx *= .7; q.w *= .6 } } },
      finish(){
        this.won = true; this.after0 = 0; this.best = 100; const x = this.L.len+20; h.hold('action',false);
        for (const d of [-60,20,100]) h.fx.burst(x+d,90,{n:26,colors:['#ffc928','#ff6a55','#3fd6a0','#43b4f2','#fff'],speed:330,shape:'confetti',size:9,life:1.8,gravity:260,angle:-Math.PI/2,spread:2.4});
        h.fx.flash('#fff',.5); h.fx.shake(5); this.pop = null;
        if (h.net){ this.topP = 100; this.mine = h.net.time(); this.fin = .6; h.net.send('fin',{t:this.mine}); return }
        const stats = [['Intentos',this.tries],['Saltos',this.jumps],['Tiempo',Math.round(this.secs)+' s']];
        if (this.practice){ h.sfx('levelup'); return h.over({title:'¡Práctica completada!', text:'Ya te sabes el camino. Pasa a modo Normal para superar el nivel de verdad.', stats}) }
        this.score = this.level*100; h.save('pct'+this.level, 100); h.trophy('meta'); if (this.level >= 3 && this.tries <= 5) h.trophy('pulso'); if (this.level >= 10) h.trophy('leyenda');
        h.win({title:'¡Nivel superado!', text:this.tries === 1 ? 'Y a la primera.' : `Te ha costado ${this.tries} intentos.`, stats});
      },
      after(dt){ // celebración: el cubo frena y da botes
        this.t += dt; if (this.pop) this.pop.t += dt; const a0 = this.after0; this.after0 += dt; const s = this.s, u = Math.min(1,this.after0/1.1);
        this.glide = ease.out(u)*150; this.blink = 0; s.mode = 0; s.gs = 1; this.flip = lerp(this.flip,1,.1); this.trail = [];
        if (!this.hopV && this.hopV !== 0) this.hopV = 0; this.hopV += 1900*dt; s.y += this.hopV*dt; s.ground = 0; if (s.y >= G-S){ s.y = G-S; this.hopV = -430; this.sqv = -7; this.rot = 0 } this.sqv += (-this.sq*420 - this.sqv*24)*dt; this.sq = clamp(this.sq + this.sqv*dt,-.24,.24); this.rot = lerp(this.rot,0,.1);
        if (Math.floor(a0/.45) !== Math.floor(this.after0/.45) && this.after0 < 3) h.fx.burst(this.cam+this.W*(.2+Math.random()*.6), 40+Math.random()*60, {n:18,colors:['#ffc928','#ff6a55','#3fd6a0','#43b4f2','#fff'],speed:240,shape:'confetti',size:8,life:1.5,gravity:260});
      },
      bot(){
        if (this.dead) return; const D = 3, s = this.s;
        if (!this.robot){ this.robot = {sv:Solver(this.L, s, 0, D, 3), base:s.i, h:0, m:3}; this.robot.sv.run(500) }
        const r = this.robot, i = s.i - r.base, idx = i/D|0; if (!r.lost) r.sv.run(12, idx);
        if (i%D) return;
        if (!r.lost){
          if (r.sv.st.length < idx+2) r.sv.run(1500, idx);
          if (r.sv.dead || r.sv.st.length < idx+2 && !r.sv.done){ if (r.m){ const hh = r.h; this.robot = {sv:Solver(this.L, s, hh, D, 0), base:s.i, h:hh, m:0}; this.robot.sv.run(4000); return this.bot() } r.lost = true }
        }
        const nd = r.sv.st[idx+1], want = nd && !r.lost ? nd.h : 0; if (want && !r.h) h.press('action'); h.hold('action', !!want); r.h = want;
      },

      /* ---------- dibujo ---------- */
      draw(c){
        const {W,H,T,L,s} = this, g = this.gy, cam = this.cam, bt = (h.demo ? null : Arcade.audio.beat()) ?? this.t*song.bpm/60, b = bt%1, calm = h.calm() ? .3 : 1, p = Math.exp(-5*b)*calm;
        const v = {W, H, g, s:clamp(g/262,1,1.75), cam:cam+this.bgOff+4000, t:this.t, b, n:Math.floor(bt), p};
        c.fillStyle = vgrad(c,0,g,...T.sky); c.fillRect(-12,-12,W+24,H+24); T.bg(c,v);
        c.fillStyle = vgrad(c,g-120*v.s,g,alpha(T.haze,0),alpha(T.haze,.5)); c.fillRect(-12,g-120*v.s,W+24,120*v.s);
        if (this.tint){ c.fillStyle = alpha(this.tint[0],this.tint[1]*1.2); c.fillRect(-12,-12,W+24,H+24) }
        const oy = g - 240; c.save(); c.translate(-cam, oy);
        const x0 = cam-60, x1 = cam+W+60, vis = o => o.x < x1 && o.x + o.w > x0;
        if (!this.s.pi || s.i < 600) this.sign(c);
        if (this.best > 4 && this.best < 100) this.flag(c, L.len*this.best/100, '#ff6a55', this.best+'%');
        if (this.practice) for (const q of this.cps) this.flag(c, X0+q.i*L.v*DT+14, '#3fd6a0');
        this.finishGate(c,0,p);
        // Bloques (antes que suelo y techo, que tapan los bordes)
        for (const o of L.obs) if (o.k === 'b' && vis(o)){
          if (o.plat){ this.plank(c,o); continue }
          o.cells.forEach(([m,k],i) => { c.save(); c.translate(o.x, o.f ? o.y+o.h-i*30 : o.y+i*30); if (o.f) c.scale(1,-1); sprite(c,`dash:c${this.th}:${m}:${k}`,38,38,q => { q.translate(4,4); cellPaint(T,m,k)(q) },-4,-4); if (!i && p > .06){ c.globalAlpha = p*.45; c.fillStyle = '#fff'; c.fillRect(m&1?0:2,2,30-(m&1?0:2)-(m&2?0:2),4) } c.restore() });
        }
        for (const q of this.saws) if (q.x > x0 && q.x < x1) this.saw(c,q);
        for (const o of L.obs) if (o.k === 's' && vis(o)){ c.save(); c.translate(o.x, o.f ? o.y+30 : o.y); if (o.f) c.scale(1,-1); sprite(c,'dash:s'+this.th,36,36,q => { q.translate(3,3); spikePaint(T)(q) },-3,-3); c.restore() }
        for (const o of L.portals) if (o.x > x0-60 && o.x < x1) this.portal(c,o,0,p);
        this.slab(c,x0,x1); this.ground(c,x0,x1,H-oy);
        for (const o of L.obs) if (o.k === 'pad' && vis(o)) this.pad(c,o,p); else if (o.k === 'o' && vis(o)) this.orb(c,o,p);
        if (this.dead) for (const q of this.shards){ c.save(); c.translate(q.x,q.y); c.rotate(q.r); box(c,-q.s/2-1.5,-q.s/2-1.5,q.s+3,q.s+3,2.5,PINK); box(c,-q.s/2,-q.s/2,q.s,q.s,1.5,q.c); if (q.eye){ dot(c,0,0,4.4,PINK); dot(c,0,0,3.4,'#fff'); dot(c,1,0,1.5,PINK) } c.restore() }
        else this.player(c,p);
        if (h.net) this.ghost(c);
        for (const o of L.portals) if (o.x > x0-60 && o.x < x1) this.portal(c,o,1,p);
        this.finishGate(c,1,p);
        c.restore(); h.fx.draw(c);
        if (this.tint){ c.globalCompositeOperation = 'soft-light'; c.fillStyle = alpha(this.tint[0],.35); c.fillRect(-12,-12,W+24,H+24); c.globalCompositeOperation = 'source-over' }
        if (this.pop) this.popup(c);
      },
      ground(c,x0,x1,bot){
        const T = this.T, th = this.th; c.fillStyle = T.soil[0]; c.fillRect(x0,G,x1-x0,bot-G+12);
        for (let i = Math.floor(x0/360); i*360 < x1; i++) sprite(c,'dash:deep'+th,361,290,q => { q.fillStyle = T.soil[0]; q.fillRect(0,0,361,290); for (const d of [-360,0,360]){ q.save(); q.translate(d,0); T.deep(q,T); q.restore() } q.fillStyle = vgrad(q,120,290,alpha(T.soil[2],0),alpha(T.soil[2],.75)); q.fillRect(0,120,361,170) }, i*360, G+4);
        if (bot > G+294){ c.fillStyle = mix(T.soil[0],T.soil[2],.75); c.fillRect(x0,G+293,x1-x0,bot-G) }
        for (let i = Math.floor(x0/120); i*120 < x1; i++) sprite(c,'dash:turf'+th,121,30,q => { if (this.th === 6){ q.fillStyle = T.turf[2]; q.fillRect(0,0,121,17); q.fillStyle = T.turf[1]; q.fillRect(0,0,121,13); q.fillStyle = T.turf[0]; q.fillRect(0,0,121,4); for (let j=0;j<4;j++){ q.fillStyle = T.turf[2]; q.fillRect(j*30+29,2,2,13); dot(q,j*30+6,9,1.8,T.turf[2]); dot(q,j*30+23,9,1.8,T.turf[2]) } return } q.fillStyle = T.turf[2]; q.fillRect(0,0,121,13); for (let j=0;j<8;j++){ rr(q,j*15,6,15.4,10+(j*5%4)*2.4,5); q.fill() } q.fillStyle = T.turf[1]; q.fillRect(0,0,121,10); for (let j=0;j<8;j++){ rr(q,j*15,4,15.4,7+(j*5%4)*2.4,5); q.fill() } q.fillStyle = T.turf[0]; q.fillRect(0,0,121,5) }, i*120, G);
        c.fillStyle = T.ink; c.fillRect(x0,G-1,x1-x0,2.4);
        c.fillStyle = alpha(T.ink,.28); for (const o of this.L.obs) if (!o.f && !o.plat && o.k !== 'o' && o.x < x1 && o.x+o.w > x0 && Math.abs(o.y+o.h-G) < 1) c.fillRect(o.x+3,G+1.4,o.w,5);
      },
      slab(c,x0,x1){ const T = this.T;
        for (const [a,b] of this.L.slabs){ const l = Math.max(a+12,x0-20), r = Math.min(b,x1+20); if (r <= l) continue;
          c.fillStyle = T.ink; c.fillRect(l,-34,r-l,35); c.fillStyle = T.bl[1]; c.fillRect(l+2,-32,r-l-4,31); c.fillStyle = T.bl[0]; c.fillRect(l+2,-32,r-l-4,4); c.fillStyle = T.bl[2]; c.fillRect(l+2,-10,r-l-4,3);
          c.fillStyle = T.top[1]; c.fillRect(l+2,-7,r-l-4,6); c.fillStyle = T.top[0]; c.fillRect(l+2,-4,r-l-4,3);
          for (let i = Math.ceil(l/60); i*60 < r-8; i++){ dot(c,i*60,-20,3.4,T.bl[2]); dot(c,i*60-.8,-20.8,1.6,T.bl[0]); if (i%3 === 0){ c.fillStyle = T.ink; c.fillRect(i*60+22,-700,9,667); c.fillStyle = T.bl[2]; c.fillRect(i*60+24,-700,5,667) } } } },
      plank(c,o){ const T = this.T; for (const x of [o.x+14,o.x+o.w-20]){ c.fillStyle = T.ink; c.fillRect(x-2,o.y+8,10,G-o.y-8); c.fillStyle = T.bl[2]; c.fillRect(x,o.y+8,6,G-o.y-8) }
        box(c,o.x,o.y,o.w,o.h+2,5,T.ink); box(c,o.x+2,o.y+2,o.w-4,o.h-2,3.5,T.bl[1]); c.fillStyle = T.top[0]; c.fillRect(o.x+4,o.y+2,o.w-8,4); c.fillStyle = T.bl[2]; c.fillRect(o.x+4,o.y+o.h-3,o.w-8,3); for (let i=1;i<5;i++) c.fillRect(o.x+i*30-1,o.y+6,2,6) },
      saw(c,o){ const T = this.T; c.save(); c.translate(o.x,o.y); c.rotate(this.t*5); stamp(c,'saw'+this.th,56,56,28,28,q => { q.beginPath(); for (let i=0;i<12;i++){ const a = i*TAU/12; q.lineTo(Math.cos(a)*18,Math.sin(a)*18); q.lineTo(Math.cos(a+.3)*24,Math.sin(a+.3)*24) } q.closePath(); q.fillStyle = q.strokeStyle = T.ink; q.lineWidth = 3; q.lineJoin = 'round'; q.stroke(); q.fill(); q.fillStyle = mix(T.sp[2],T.ink,.25); q.fill(); dot(q,0,0,13,T.sp[2]); dot(q,0,0,5,T.ink) },0,0); c.restore() },
      pad(c,o,p){ const f = o.f ? -1 : 1, y = o.f ? 0 : G, u = clamp((this.t-(this.padT[o.id]===undefined?-9:this.padT[o.id]))/.35,0,1), k = u < 1 ? 1 + Math.sin(u*Math.PI)*1.1 : 1 + p*.18; c.save(); c.translate(o.x+15,y); c.scale(1,f);
        for (let i=0;i<3;i++){ const q = (this.t*1.3+i/3)%1; c.globalAlpha = (1-q)*.7; poly(c,[[-8,-22-q*34],[0,-30-q*34],[8,-22-q*34],[8,-17-q*34],[0,-25-q*34],[-8,-17-q*34]],GOLD[1]) } c.globalAlpha = 1;
        box(c,-17,-5,34,7,3,PINK); box(c,-15,-4,30,4,2,GOLD[2]); c.beginPath(); c.ellipse(0,-4,15,11*k,0,Math.PI,0); c.closePath(); c.fillStyle = PINK; c.fill(); c.beginPath(); c.ellipse(0,-4,12.6,8.6*k,0,Math.PI,0); c.closePath(); c.fillStyle = GOLD[1]; c.fill(); el(c,-4,-4-5*k,4.6,1.8,GOLD[0],-.3); c.restore() },
      orb(c,o,p){ const used = this.s.orb >= o.id, u = clamp((this.t-(this.orbT[o.id]===undefined?-9:this.orbT[o.id]))/.3,0,1), k = used ? .72+Math.sin(u*Math.PI)*.6 : 1+p*.14; c.save(); c.translate(o.x+15,o.y+15); c.scale(k,k); if (used) c.globalAlpha = .55; dot(c,0,0,22+p*4,alpha(GOLD[0],.32)); dot(c,0,0,15,PINK); dot(c,0,0,12.6,GOLD[1]); c.beginPath(); c.arc(0,0,12.6,.3,2.6); c.arc(2,-3,12,2.2,.5,true); c.fillStyle = GOLD[2]; c.fill(); dot(c,0,0,7.4,PINK); dot(c,0,0,5.4,'#fff6cc'); el(c,-6,-7,3.4,2,'#fffbe0',-.7); c.rotate(this.t*2.4); for (let i=0;i<3;i++){ c.rotate(TAU/3); dot(c,19,0,2.6,PINK); dot(c,19,0,1.6,GOLD[0]) } c.restore() },
      portal(c,o,front,p){ // arco ovalado: la mitad izquierda queda detrás del jugador y la derecha delante
        const k = PCOL[o.mode], x = o.x+12, w = 25+p*1.5, y0 = 30, y1 = G-9; c.save(); c.translate(x,0);
        const half = (d,e) => { c.beginPath(); if (d < 0){ c.moveTo(0,y1+e); c.arc(0,y1-w,w+e,Math.PI/2,Math.PI); c.arc(0,y0+w,w+e,Math.PI,Math.PI*1.5) } else { c.moveTo(0,y0-e); c.arc(0,y0+w,w+e,-Math.PI/2,0); c.arc(0,y1-w,w+e,0,Math.PI/2) } };
        if (!front){ rr(c,-w-15,y0-15,w*2+30,y1-y0+30,w+15); c.fillStyle = alpha(k[0],.2+p*.12); c.fill(); rr(c,-w,y0,w*2,y1-y0,w); c.fillStyle = alpha(k[2],.72); c.fill(); c.save(); c.clip();
          for (let i=0;i<6;i++){ const q = (this.t*.55+i/6)%1, yy = lerp(y0-20,y1+20,o.mode === 'flip' ? 1-q : q), d = o.mode === 'flip' ? -1 : 1; if (o.mode === 'flip') poly(c,[[-w,yy],[0,yy+14*d],[w,yy],[w,yy+9*d],[0,yy+23*d],[-w,yy+9*d]],alpha(k[1],.8)); else { for (let j=0;j<4;j++) box(c,lerp(-w-26,w+6,(q+j*.29)%1),y0+14+hs(i,j+20)*(y1-y0-30),15,4.5,2,alpha(k[j%2],.75)) } } c.restore() }
        const d = front ? 1 : -1; c.lineCap = 'butt'; c.lineJoin = 'round'; for (const [col,lw,e] of [[PINK,16,0],[k[1],11,0],[front ? k[2] : k[0],4,front ? -3 : 3.2]]){ half(d,e); c.strokeStyle = col; c.lineWidth = lw; c.stroke() }
        if (front){ for (const y of [y0+w+14,(y0+y1)/2+16,y1-w-8]){ box(c,w-9.5,y-6,19,12,4,PINK); box(c,w-7,y-3.6,14,7.2,2.4,k[0]) }
          c.translate(0,y0-1); dot(c,0,0,15.5,PINK); dot(c,0,0,12.8,'#fff8e6'); const q = k[2];
          if (o.mode === 'ship'){ poly(c,[[9,0],[2,-4],[-5,-4],[-5,4],[2,4]],q); poly(c,[[-5,-4],[-8.5,-7],[-7,0],[-8.5,7],[-5,4]],k[1]) } else if (o.mode === 'cube') box(c,-5.4,-5.4,10.8,10.8,2.4,q); else if (o.mode === 'ball'){ dot(c,0,0,6.4,q); dot(c,-1.8,-1.8,2,k[0]) } else if (o.mode === 'wave') line(c,[[-7.5,3],[-3,-4],[2.4,4],[7.5,-4]],q,3); else { poly(c,[[-6,-1.4],[0,-8],[6,-1.4]],q); poly(c,[[-6,1.4],[0,8],[6,1.4]],k[1]) } }
        c.restore() },
      sign(c){ const T = this.T, x = 330, y = 104, s = (this.practice ? 'Práctica ' : 'Intento ')+this.tries; if (this.cam > x+140) return; const w = 58+s.length*9.4, sw = Math.sin(this.t*1.6)*.025; for (const d of [-w*.3,w*.3]){ c.fillStyle = T.ink; c.fillRect(x+d-4,y-6,8,G-y+6); c.fillStyle = T.bl[2]; c.fillRect(x+d-2,y-6,4,G-y+6) }
        c.save(); c.translate(x,y); c.rotate(sw); box(c,-w/2,-21,w,42,9,T.ink); box(c,-w/2+3,-18,w-6,36,7,T.bl[1]); box(c,-w/2+3,-18,w-6,30,7,T.bl[0]); for (const d of [-1,1]){ dot(c,d*(w/2-10),-3,2.2,T.bl[2]) } text(c,s,0,-1.5,{size:15,color:T.ink}); c.restore() },
      flag(c,x,k,s){ if (x < this.cam-60 || x > this.cam+this.W+60) return; const T = this.T, w = Math.sin(this.t*5)*2; c.fillStyle = T.ink; c.fillRect(x-2.6,150,5.2,90); c.fillStyle = '#fff4dc'; c.fillRect(x-1,152,2,88); dot(c,x,149,4.4,T.ink); dot(c,x,149,2.6,GOLD[1]); const l = s ? 46 : 24; c.beginPath(); c.moveTo(x+2,154); c.quadraticCurveTo(x+l/2,150+w,x+l,155-w); c.lineTo(x+l-(s?0:8),165); c.lineTo(x+l,175-w); c.quadraticCurveTo(x+l/2,171+w,x+2,176); c.closePath(); c.fillStyle = k; c.fill(); c.strokeStyle = T.ink; c.lineWidth = 2.4; c.lineJoin = 'round'; c.stroke(); if (s) text(c,s,x+l/2+1,165.5,{size:12,color:'#fff'}) },
      finishGate(c,front,p){ const x = this.L.len+14; if (x > this.cam+this.W+120 || x < this.cam-160) return; const post = q => { c.fillStyle = PINK; c.fillRect(q-7,56,14,G-56); for (let i=0;i<8;i++){ c.fillStyle = i&1 ? '#fff8e6' : '#f0523d'; c.fillRect(q-4.6,58+i*23,9.2,23) } c.fillStyle = 'rgba(28,22,48,.25)'; c.fillRect(q+1.4,58,3.2,G-58); dot(c,q,52,8.4,PINK); dot(c,q,52,6,GOLD[1]); dot(c,q-2,50,2,GOLD[0]) };
        if (!front){ post(x+84); return } post(x); box(c,x-6,66,96,36,5,PINK); for (let i=0;i<11;i++) for (let j=0;j<4;j++){ c.fillStyle = (i+j)&1 ? '#2b2440' : '#fff8e6'; c.fillRect(x-2.4+i*8,69.5+j*7.4,8,7.4) } box(c,x+9,71,66,26,7,'#f0523d'); text(c,'META',x+42,84.6,{size:14}); },
      popup(c){ const {t,a,b} = this.pop, k = t < .3 ? ease.back(t/.3) : t > 1.4 ? Math.max(0,1-(t-1.4)/.3) : 1; if (k <= 0) return; const x = this.W/2, y = this.H < 400 ? 116 : this.gy-230; c.save(); c.translate(x,y); c.scale(k,k); c.rotate(-.03); box(c,-112,-35,224,76,18,PINK); box(c,-108,-35,216,69,15,'#f0523d'); box(c,-108,-35,216,60,15,'#ff7a5c'); text(c,a,0,-15,{size:15,color:'#fff3d6'}); text(c,b,0,12,{size:b.length > 7 ? 17 : 25,color:'#fff'}); c.restore() },
      player(c,p){
        const s = this.s, k = this.col, cx = this.cx + (this.won ? this.glide||0 : 0), mode = this.won ? 0 : s.mode;
        // estela
        const tr = this.trail; if (tr.length > 2){ c.lineCap = 'round'; c.lineJoin = 'round'; if (mode === 2){ const pts = tr.map(q => [q[0],q[1]]); line(c,pts,PINK,9); line(c,pts,k[1],5.4); line(c,pts,k[0],2) } else { const on = tr.filter(q => q[2]), n = on.length; if (n > 2) for (const [m,col,al] of [[1,k[1],.6],[.45,k[0],.9]]){ const a = on[0], b = on[n-1], gr = c.createLinearGradient(a[0],0,b[0]+.1,0); gr.addColorStop(0,alpha(col,0)); gr.addColorStop(1,alpha(col,al)); const wd = i => (1+i/n*(mode === 1 ? 5 : 10))*m; c.beginPath(); on.forEach((q,i) => i ? c.lineTo(q[0],q[1]-wd(i)) : c.moveTo(q[0],q[1])); for (let i=n-1;i>=0;i--) c.lineTo(on[i][0],on[i][1]+wd(i)); c.closePath(); c.fillStyle = gr; c.fill() } } }
        const ap = ease.back(Math.max(.05,this.appear)), f = {m:'normal', bl:this.blink > 0, lx:.8, ly:clamp(s.vy/500,-1,1)*s.gs};
        // cara: susto si viene un pincho encima, boca abierta en el aire
        if (this.won) f.m = 'feliz'; else if (mode === 0 && !s.ground){ f.m = this.boost > 0 ? 'feliz' : 'aire'; f.lx = .3 } else if (mode === 0){ for (const o of this.L.cells[(cx+60)/CELL|0]||NONE) if (o.k === 's' && !!o.f === s.gs < 0 && o.x > cx && o.x < cx+62) f.m = 'miedo' } else if (mode === 1) f.m = this.hold ? 'aire' : 'normal';
        c.save();
        if (mode === 1){ c.translate(cx+14,s.y+10); c.rotate(this.rot); c.scale(ap,ap); c.save(); c.translate(-2,-9.5); c.scale(.62,.62); cube(c,this.icon,k,f); c.restore(); rocket(c,k,this.hold,this.t,p) }
        else if (mode === 2){ c.translate(cx+14,s.y+7); c.rotate(this.rot); c.scale(ap,ap); dart(c,k) }
        else { // sombra de contacto y cuerpo
          const fl = s.gs < 0, base = fl ? s.y : s.y+S; if (s.ground && (fl ? s.y < 1 : base > G-1)){ c.fillStyle = alpha(this.T.ink,.3); c.fillRect(cx+1,fl?base-4:base+1.4,28,4) }
          c.translate(cx+14, base); c.scale((1-this.sq)*ap,(1+this.sq)*ap); c.translate(0, fl ? 14 : -14); c.rotate(this.rot); if (mode === 0) c.scale(1, this.flip < 0 ? -1 : 1); cube(c,this.icon,k,f,mode === 3) }
        c.restore();
      }
    } }
  });
})();
