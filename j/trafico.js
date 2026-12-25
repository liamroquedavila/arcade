/* Autopista: carretera en perspectiva alta. Todo el tráfico va a la misma velocidad, en filas con un carril libre garantizado:
   entre una fila y la siguiente siempre da tiempo a cambiar de carril, así que nunca se forma un muro. */
(() => {
  const {clamp, lerp, ease, mix, lighten, darken, alpha, text, rr, box, dot, poly, vgrad, sprite, TAU} = Arcade;
  const LW = 3.6, FAR = 230, GAS = 38;               // ancho de carril (m), distancia visible, segundos que dura un depósito
  const lanesOf = l => l < 4 ? 3 : 4;
  const speedOf = l => Math.min(34 + l*2.2, 62);
  const timeOf = l => Math.min(30 + l*4, 72);         // segundos de cada etapa a velocidad de crucero
  const hash = n => { const s = Math.sin(n*127.1 + 311.7)*43758.5453; return s - Math.floor(s) };

  /* ---------- Paisajes ---------- */
  const LAND = [
    {n:'La costa', sky:['#3fb4dc','#a6e2e4','#fff0c9'], sun:['#fff6cf',.72,.4], far:'#7fb7bd', mid:'#5a9a8a', g:['#d9c27e','#cfb670'], sea:['#2a9fb8','#34adc4'], road:'#5b6070', line:'#fff7e2', edge:['#fff7e2','#e8503f'], props:['pino','casa','pino','farola','mata'], hill:'monte'},
    {n:'Los olivares', sky:['#f2a65a','#f9cd83','#fdeebb'], sun:['#fff3c4',.28,.5], far:'#d08f5c', mid:'#a8803f', g:['#b9a04c','#ad9443'], road:'#66605f', line:'#fff3d2', edge:['#fff3d2','#7d8c3a'], props:['olivo','olivo','cipres','bala','olivo','casa'], hill:'loma'},
    {n:'El cañón', sky:['#4d9fc4','#b8dccb','#fbe2b4'], sun:['#fffbe0',.6,.25], far:'#d98a62', mid:'#b8583c', g:['#dd8f58','#d3844e'], road:'#6d5a5c', line:'#ffe9c2', edge:['#ffe9c2','#b5452f'], props:['roca','cactus','roca','poste','cactus'], hill:'mesa'},
    {n:'La ciudad', sky:['#1f2a52','#3f4a7c','#e08c6a'], sun:['#ffe2a8',.78,.62], far:'#39406b', mid:'#2a3056', g:['#3c4a55','#384550'], road:'#3c404f', line:'#f4e9c8', edge:['#f4e9c8','#e2a63a'], props:['bloque','farola','bloque','farola','bloque'], hill:'ciudad', night:1},
    {n:'El puerto nevado', sky:['#7fb0d2','#c5deea','#f7f6f0'], sun:['#ffffff',.35,.35], far:'#a9c4d6', mid:'#7f9fb8', g:['#eef4f6','#e2ecf0'], road:'#59616e', line:'#ffe08a', edge:['#ffffff','#d9402f'], props:['abeto','abeto','poste','abeto','rocaN'], hill:'pico', snow:1},
    {n:'El bosque de otoño', sky:['#7aa7a0','#c9cfa6','#f6dfae'], sun:['#fff2cd',.5,.45], far:'#a88a63', mid:'#96552f', g:['#8d8a44','#83803e'], road:'#554f55', line:'#fdeecb', edge:['#fdeecb','#b8452c'], props:['arce','arce2','pinar','arce','mata'], hill:'loma', leaf:1}
  ];
  const landOf = l => LAND[(l-1)%LAND.length];

  /* ---------- Coches para elegir ---------- */
  const CARS = {
    grillo: {n:'Grillo', col:'#f2402f', w:1.8, l:4, turn:1, gas:1, life:3, k:'turismo'},
    flecha: {n:'Flecha', col:'#ffc22e', w:1.8, l:4.3, turn:1.3, gas:1.22, life:2, k:'bajo'},
    ballena:{n:'Ballena', col:'#2f9fd8', w:2, l:4.6, turn:.84, gas:.9, life:4, k:'furgo'}
  };
  const TYPES = { // vehículos del tráfico: ancho, largo, forma
    turismo:{w:1.8, l:4.1}, ranchera:{w:1.8, l:4.5}, bajo:{w:1.85, l:4.3}, furgo:{w:2, l:5}, camion:{w:2.3, l:9}, bus:{w:2.35, l:9}
  };
  const COLS = ['#f4efe4','#3aa6a0','#e88a3a','#5c79c9','#c94f6d','#8fb14a','#d9c04a','#8a5f8f','#4b5563'];

  /* ---------- Dibujo del decorado (sprites en un cuadro de 100x100, con la base en y=96) ---------- */
  const PROP = {
    pino(q){ box(q,46,44,8,52,3,'#8a5a3b'); q.fillStyle='#2f7d57'; q.beginPath(); q.ellipse(50,34,42,20,0,0,TAU); q.fill(); q.fillStyle='#3f9a68'; q.beginPath(); q.ellipse(44,28,33,14,0,0,TAU); q.fill(); q.fillStyle='#64b67c'; q.beginPath(); q.ellipse(36,24,17,7,0,0,TAU); q.fill() },
    casa(q){ box(q,10,46,80,50,2,'#fdf6e8'); box(q,62,46,28,50,2,'#e3d6c1'); poly(q,[[4,48],[24,26],[78,26],[96,48]],'#d9653f'); poly(q,[[62,48],[78,26],[96,48]],'#b94e2f'); box(q,20,58,13,15,2,'#3f86a8'); box(q,42,58,13,15,2,'#3f86a8'); box(q,70,66,13,30,2,'#8a4a35'); box(q,18,73,17,4,1,'#c98b4d') },
    farola(q){ box(q,48,10,4,86,2,'#57606e'); box(q,28,8,24,4,2,'#57606e'); box(q,22,8,14,6,3,'#ffe9a6'); box(q,45,88,10,8,2,'#434b57') },
    farolaN(q){ const g = q.createRadialGradient(29,14,2,29,14,28); g.addColorStop(0,'rgba(255,226,150,.75)'); g.addColorStop(1,'rgba(255,226,150,0)'); q.fillStyle = g; q.fillRect(0,0,60,44); PROP.farola(q) },
    mata(q){ for (const [x,r,k] of [[30,16,'#4c8a4a'],[56,21,'#4c8a4a'],[74,14,'#3f7540'],[48,12,'#74ab58']]) dot(q,x,96-r*.8,r,k) },
    olivo(q){ q.strokeStyle='#6d5340'; q.lineWidth=9; q.lineCap='round'; q.beginPath(); q.moveTo(48,94); q.quadraticCurveTo(42,74,54,60); q.stroke(); for (const [x,y,r,k] of [[32,48,20,'#67803f'],[66,46,22,'#5a7238'],[50,36,22,'#7a9450'],[42,30,12,'#9bb16a'],[64,38,8,'#9bb16a']]) dot(q,x,y,r,k) },
    cipres(q){ box(q,47,84,6,12,2,'#6d5340'); q.fillStyle='#35593a'; q.beginPath(); q.moveTo(50,2); q.quadraticCurveTo(72,56,60,88); q.lineTo(40,88); q.quadraticCurveTo(28,56,50,2); q.fill(); q.fillStyle='#4a7549'; q.beginPath(); q.moveTo(49,8); q.quadraticCurveTo(52,56,46,86); q.lineTo(40,86); q.quadraticCurveTo(31,54,49,8); q.fill() },
    bala(q){ box(q,14,56,72,40,18,'#d9a63f'); dot(q,34,76,20,'#eec263'); q.strokeStyle='#c08d2e'; q.lineWidth=3; for (const r of [6,13]){ q.beginPath(); q.arc(34,76,r,0,TAU); q.stroke() } },
    roca(q){ poly(q,[[8,96],[18,56],[40,34],[66,40],[88,66],[94,96]],'#b0573a'); poly(q,[[8,96],[18,56],[40,34],[46,62],[36,96]],'#d87a52'); poly(q,[[66,40],[88,66],[94,96],[72,96]],'#8e4330') },
    rocaN(q){ poly(q,[[8,96],[18,56],[40,34],[66,40],[88,66],[94,96]],'#8a99a8'); poly(q,[[66,40],[88,66],[94,96],[72,96]],'#6c7b8c'); poly(q,[[13,76],[18,56],[40,34],[66,40],[80,57],[62,54],[50,64],[36,56],[26,72]],'#ffffff') },
    pinar(q){ box(q,46,82,8,14,2,'#6b4c3c'); for (const [y,w] of [[88,36],[64,29],[42,21]]){ poly(q,[[50,y-38],[50+w,y],[50-w,y]],'#46632f'); poly(q,[[50,y-38],[50-w*.1,y],[50-w,y]],'#66853f') } },
    cactus(q){ q.lineCap='round'; q.lineJoin='round'; q.strokeStyle='#3f7d55'; q.lineWidth=17; q.beginPath(); q.moveTo(50,90); q.lineTo(50,18); q.stroke(); q.lineWidth=12; q.beginPath(); q.moveTo(50,62); q.lineTo(24,62); q.lineTo(24,40); q.moveTo(50,52); q.lineTo(76,52); q.lineTo(76,30); q.stroke(); q.strokeStyle='#6fb07a'; q.lineWidth=4; q.beginPath(); q.moveTo(46,88); q.lineTo(46,18); q.moveTo(22,58); q.lineTo(22,40); q.moveTo(74,48); q.lineTo(74,31); q.stroke(); dot(q,50,9,5,'#f2708a') },
    poste(q){ box(q,46,14,7,82,2,'#7a5a44'); box(q,22,22,56,6,2,'#8f6b51'); for (const x of [26,40,58,72]) box(q,x-2,16,5,7,2,'#e9e2d2') },
    bloque(q){ box(q,8,4,84,92,2,'#4a5585'); box(q,66,4,26,92,2,'#363f69'); for (let i=0;i<4;i++) for (let j=0;j<8;j++) box(q,14+i*13+(i>3?4:0),11+j*10.6,8,6,1,hash(i*7+j*3)<.55?'#ffd98a':'#36406b'); for (let j=0;j<8;j++) box(q,74,11+j*10.6,10,6,1,hash(j*5+2)<.4?'#e8b862':'#2a3158') },
    abeto(q){ box(q,46,82,8,14,2,'#6b4c3c'); for (const [y,w] of [[88,40],[64,32],[42,23]]){ poly(q,[[50,y-38],[50+w,y],[50-w,y]],'#2f6b62'); poly(q,[[50,y-38],[50-w*.1,y],[50-w,y]],'#46877a'); poly(q,[[50,y-38],[50+w*.42,y-21],[50+w*.1,y-17],[50-w*.18,y-22],[50-w*.42,y-20]],'#ffffff') } },
    arce(q,a='#d8572e',b='#ee8440',d='#b03f24'){ box(q,45,56,9,40,3,'#6b4634'); for (const [x,y,r,k] of [[68,44,22,d],[30,46,21,a],[50,30,26,a],[40,24,15,b],[24,42,8,b]]) dot(q,x,y,r,k) },
    arce2(q){ PROP.arce(q,'#dba032','#f3c95c','#b67f22') }
  };
  const SIZE = {pino:9, casa:9, farola:9, farolaN:9, mata:3, olivo:6, cipres:10, bala:3, roca:6, rocaN:5, pinar:10, cactus:5.5, poste:9, bloque:19, abeto:10, arce:9, arce2:8};

  function skyline(q, L, W, hz){ // tres capas de fondo; se pinta dos veces más ancho para poder desplazarlo
    const R = Arcade.rng(L.n.length*97), X = W*2;
    for (const [k,h0,step] of [[L.far,.44,90],[L.mid,.24,64]]){
      const top = hz*h0; q.fillStyle = k;
      if (L.hill==='ciudad'){ for (let x=-10;x<X+20;){ const w = 18+R()*30, h = top*(.35+R()*.75); q.fillStyle = k; q.fillRect(x,hz-h,w+1,h+4); q.fillStyle = alpha('#ffd98a',.55); for (let i=4;i<w-5;i+=8) for (let j=6;j<h-4;j+=9) if (R()<.35) q.fillRect(x+i,hz-h+j,3.4,4); x += w } continue }
      for (let x=-step;x<X+step;x+=step*(.55+R()*.5)){
        const w = step*(.9+R()*.8), h = top*(.45+R()*.6); q.fillStyle = k;
        if (L.hill==='mesa'){ poly(q,[[x-w*.7,hz+4],[x-w*.45,hz-h*.85],[x-w*.38,hz-h],[x+w*.36,hz-h],[x+w*.45,hz-h*.8],[x+w*.75,hz+4]],k); poly(q,[[x-w*.42,hz-h*.62],[x+w*.5,hz-h*.62],[x+w*.55,hz-h*.45],[x-w*.5,hz-h*.45]],darken(k,.1)) }
        else if (L.hill==='pico'){ poly(q,[[x-w,hz+4],[x,hz-h*1.25],[x+w,hz+4]],k); poly(q,[[x,hz-h*1.25],[x+w*.3,hz-h*.85],[x+w*.08,hz-h*.92],[x-w*.08,hz-h*.78],[x-w*.3,hz-h*.85]],'#ffffff') }
        else { q.beginPath(); q.ellipse(x,hz+6,w,h*(L.hill==='monte'?1:.75),0,Math.PI,TAU); q.fill() }
      }
    }
  }

  const E = s => s.replace(/\|/g,' ').trim().split(/\s+/).map(n => n+' .').join(' ');
  const CH = {A:'A3+C#4+E4', D:'A3+D4+F#4', E:'G#3+B3+E4', F:'A3+C#4+F#4', B:'B3+D4+F#4'}, BS = {A:'A2',D:'D3',E:'E2',F:'F#2',B:'B2'}, PR = 'A A D D F D E E A A B D F E A A'.split(' ');
  const song = {bpm:136, tracks:[
    {w:'square', v:.05, len:.8, lp:2600, seq:`E5 - . C#5 . . E5 - F#5 - E5 . C#5 . B4 . | A4 - . C#5 . . E5 - . . C#5 . B4 . A4 . | F#5 - . D5 . . F#5 - A5 - F#5 . D5 . C#5 . | B4 - - - . . D5 . F#5 . E5 . D5 . C#5 . |
      A4 . C#5 . F#5 - - - E5 . C#5 . A4 . C#5 . | D5 - . F#5 . . A5 - . . G#5 . F#5 . E5 . | G#5 - . E5 . . B4 - . . E5 . G#5 . B5 . | E5 - - - - - . . . . . . . . . . |
      E5 - . A5 . . G#5 - F#5 - E5 . C#5 . E5 . | A5 - . E5 . . C#5 - . . A4 . C#5 . E5 . | F#5 - . B4 . . D5 - F#5 - E5 . D5 . B4 . | D5 - . A4 . . D5 - F#5 . A5 . F#5 . D5 . |
      C#5 - . F#5 . . A5 - G#5 - F#5 . C#5 . F#5 . | E5 - . G#5 . . B5 - A5 . G#5 . F#5 . E5 . | C#5 - . E5 . . A5 - - - - - . . E5 . | A4 - - - . . . . . . . . . . . .`.replace(/\|/g,' ')},
    {w:'triangle', v:.05, len:.4, seq:E(PR.map(k => `. ${CH[k]} . ${CH[k]} . ${CH[k]} ${CH[k]} .`).join(' '))},
    {w:'triangle', v:.22, len:.9, seq:PR.map(k => { const b = BS[k]; return `${b} . ${b} ${b} . . ${b} . ${b} . ${b} ${b} . . ${b} .` }).join(' ')}
  ], drums:{k:'x.....x.x.......', s:'....x.......x..x', h:'x.x.x.x.x.x.x.x.', o:'..............x.'}};

  Arcade.add({
    id:'trafico', name:'Autopista', w:600, h:400, color:'#f2402f', world:'#3d5566', cat:'carreras',
    tagline:'Adelanta rozando, no te quedes sin gasolina y llega al peaje.',
    how:[['Ratón, dedo o ← →','Mover el coche'],['↑, espacio o clic','Turbo: más puntos, más gasto'],['↓','Frenar'],['Pasar rozando','Combo hasta x5']],
    levels:'libre', levelNames:n => landOf(n).n, scoreName:'Puntos',
    options:[{id:'coche', label:'Coche', choices:[{id:'grillo',label:'Grillo'},{id:'flecha',label:'Flecha'},{id:'ballena',label:'Ballena'}]}],
    trophies:[
      {id:'peaje', name:'Primer peaje', desc:'Termina una etapa'},
      {id:'roce', name:'Por los pelos', desc:'Llega al combo x5 adelantando rozando'},
      {id:'limpio', name:'Sin un rasguño', desc:'Termina una etapa sin chocar'},
      {id:'monedas', name:'Suelto para el peaje', desc:'Coge 60 monedas en una partida'},
      {id:'viajero', name:'Kilómetros en las ruedas', desc:'Termina la etapa 8'}],
    song, demoLevel:2,
    pad:[{a:'down',label:'Freno',area:'l',hold:true},{a:'up',label:'Turbo',area:'m',hold:true}],
    view:a => a >= 1 ? {w:Math.round(clamp(400*a,400,880)), h:400} : {w:360, h:Math.round(clamp(360/a,360,783))},
    create(h){
      const fx = h.fx;
      return {
        W:600, H:400,
        start(level, carry){
          const C = CARS[h.opt('coche')] || CARS.grillo;
          if (!carry) Object.assign(this,{coins:0, roces:0});
          Object.assign(this, {L:landOf(level), C, n:lanesOf(level), cruise:speedOf(level), s:0, tq:0, x:0, vx:0, tx:null, v:speedOf(level)*.55, fuel:1, life:C.life, inv:0, spin:0, spinV:0, combo:0, comboT:0, best:0, hits:0, passed:0,
            rows:[], cars:[], items:[], nextQ:0, safe:0, canAt:0, coinAt:0, gap:0, rowN:0, t:0, boost:0, brake:0, warn:0, bank:0, done:0, dead:0, grab:null, mbt:0, botT:0, botTurbo:0, smoke:0, rumble:0, near0:0, mood:0, sky:0, head:0});
          this.vt = this.cruise*.5; this.rel = this.cruise-this.vt; this.goal = Math.round(this.cruise*timeOf(level)/50)*50;
          this.safe = this.n===3 ? 1 : 1; this.x = this.laneX(this.safe); this.nextQ = 62; this.canAt = this.cruise*8; this.coinAt = this.cruise*3;
          this.fill();
        },
        laneX(i){ return (i-(this.n-1)/2)*LW },
        get lim(){ return this.n*LW/2 - this.C.w/2 - .12 },

        /* ----- Tráfico: filas en el sistema que avanza a la velocidad del tráfico (q = s - vt·t) ----- */
        fill(){ while (this.nextQ < this.s-this.tq+FAR+20) this.row() },
        row(){
          const l = this.level, n = this.n, from = this.safe, k = ++this.rowN; let to = from;
          if (h.rnd() < Math.min(.9,.5+l*.05)){ const m = l < 5 || h.rnd() < .7 ? 1 : 2; to = clamp(from + (h.rnd()<.5?-m:m), 0, n-1); if (to===from) to = from ? from-1 : from+1 }
          const q = this.nextQ, jit = 7; let end = q, want = k < 3 ? 1 : h.rnd() < clamp(.12+l*.075,0,.86) ? n-1 : h.ri(1,Math.max(1,n-2));
          const free = []; for (let i=0;i<n;i++) if (i!==to) free.push(i);
          // el carril de antes suele quedar tapado: obliga a moverse
          free.sort((a,b) => (a===from?-1:0)-(b===from?-1:0) || h.rnd()-.5); const used = free.slice(0,want);
          for (const i of used){
            const r = h.rnd(), kind = r < .3 ? 'turismo' : r < .5 ? 'ranchera' : r < .64 ? 'bajo' : r < .8 ? 'furgo' : l < 2 ? 'turismo' : r < .92 ? 'camion' : 'bus', T = TYPES[kind];
            const car = {q:q+h.rnd()*jit, lane:i, x:this.laneX(i), kind, w:T.w, l:T.l, col:kind==='bus' ? h.pick(['#e2a63a','#3aa6a0','#c94f6d']) : h.pick(COLS), id:k*10+i, min:9, ph:h.rnd()*6, yaw:0};
            end = Math.max(end, car.q+T.l); this.cars.push(car);
            // cambio de carril con intermitente, siempre hacia un hueco que no es el carril libre
            if (l > 2 && T.l < 6 && h.rnd() < Math.min(.5,.08+l*.03)){ const o = [i-1,i+1].filter(j => j>=0 && j<n && j!==to && !used.includes(j)); if (o.length){ car.to = h.pick(o); car.at = 40+h.rnd()*35 } }
          }
          this.rows.push({q, end, lane:to, from});
          // tiempo garantizado para cambiar los carriles que hagan falta antes de la siguiente fila
          const base = clamp(1.75-l*.065, .98, 1.75), need = 1.12 + .5*(l < 5 ? 1 : 2)*.8;
          const gap = Math.max(base*this.rel, need*this.rel*.8) + h.rnd()*this.rel*.35;
          // premios en el carril bueno, colocados donde llegará el coche a velocidad de crucero
          const pq = this.s-this.tq, at = d => this.s + (d-pq)/this.rel*this.cruise, w = at(q-(this.gap||20)*.3);
          if (w > this.canAt && w < this.goal-60){ this.items.push({k:'can', s:w, x:this.laneX(to), ph:0}); this.canAt = w+this.cruise*(9+Math.min(3,l*.25)) }
          else if (w > this.coinAt && w < this.goal-80){ const m = h.ri(3,5), x = this.laneX(h.rnd()<.75 ? to : h.ri(0,n-1)); for (let i=0;i<m;i++) this.items.push({k:'coin', s:w+i*7, x, ph:i*.5}); this.coinAt = w+this.cruise*(2.5+h.rnd()*3) }
          this.safe = to; this.gap = gap; this.nextQ = end+gap;
        },

        input(a){ if (a==='left'||a==='right') this.tx = null },
        pointer(e){
          const g = this.geo();
          if (e.touch){
            if (e.type==='down'){ this.grab = {id:e.id, px:e.x, x:this.x}; this.tx = this.x }
            else if (e.type==='move' && this.grab && this.grab.id===e.id) { const d = (e.x-this.grab.px)/g.S*1.25; this.tx = clamp(this.grab.x+d,-this.lim,this.lim); if (Math.abs(this.grab.x+d) > this.lim){ this.grab.x = this.tx; this.grab.px = e.x } }
            else if (e.type==='up' && this.grab && this.grab.id===e.id) this.grab = null;
          } else {
            if (e.type==='down') this.mbt = e.right ? -1 : 1; if (e.type==='up') this.mbt = 0;
            if (e.type==='move'||e.type==='down') this.tx = clamp((e.x-g.cx)/(g.S*(1-g.cam)),-this.lim,this.lim);
          }
        },
        update(dt){
          const H = h.held, ptr = H.has('ptr'); if (!ptr) this.mbt = 0; this.t += dt;
          const up = H.has('up')||H.has('action')||this.mbt > 0, dn = H.has('down')||this.mbt < 0, L = H.has('left'), R = H.has('right');
          const stun = this.spin > 0; this.boost = lerp(this.boost, up && !dn && !stun ? 1 : 0, 1-Math.exp(-6*dt)); this.brake = lerp(this.brake, dn ? 1 : 0, 1-Math.exp(-9*dt));
          // velocidad: nunca por debajo del tráfico, para que nadie te embista por detrás
          const want = stun ? this.vt*1.04 : dn ? this.vt*1.12 : up ? this.cruise*1.2 : this.cruise; this.v += clamp(want-this.v, -34*dt, (up?17:11)*dt); this.v = Math.max(this.v,this.vt*1.02);
          this.s += this.v*dt; this.tq += this.vt*dt;
          // dirección
          const mx = 10.5*this.C.turn; let tv = 0;
          if (L!==R){ tv = L ? -mx : mx; this.tx = null } else if (this.tx!==null) tv = clamp((this.tx-this.x)*9, -mx*1.15, mx*1.15);
          if (stun) tv *= .25; this.vx += (tv-this.vx)*(1-Math.exp(-15*this.C.turn*dt)); this.x += this.vx*dt;
          if (Math.abs(this.x) > this.lim){ this.x = clamp(this.x,-this.lim,this.lim); if (Math.abs(this.vx) > 2 && this.rumble <= 0){ this.rumble = .16; h.noise({f:220,d:.1,v:.12}); fx.shake(1.5) } this.vx = 0 } this.rumble -= dt;
          this.bank = lerp(this.bank, this.vx, 1-Math.exp(-10*dt)); this.spin = Math.max(0,this.spin-dt); this.inv = Math.max(0,this.inv-dt); this.mood = Math.max(0,this.mood-dt);
          this.head += this.curve(this.s)*this.v*dt;
          this.fill(); this.moveCars(dt); this.touch(dt);
          if ((this.comboT -= dt) <= 0) this.combo = 0;
          this.score += this.v*dt*.25*(1+this.boost);
          this.fuel -= dt/GAS*this.C.gas*(1+this.boost*.9);
          if (this.fuel < .22 && (this.warn -= dt) <= 0){ this.warn = 1; h.tone({f:880,d:.08,w:'triangle',v:.12}) }
          if (this.boost > .5 && h.rnd() < dt*26){ const p = this.at(this.x+(h.rnd()<.5?-.5:.5),.35,this.geo().zp-.1); fx.burst(p[0],p[1],{n:1,colors:['#ffd25a','#ff8a3a','#fff3c4'],speed:60,size:7,life:.3,gravity:60,shape:'dot',angle:Math.PI/2,spread:.7}) }
          this.score = Math.round(this.score*100)/100;
          if (this.s >= this.goal) return this.arrive();
          if (this.fuel <= 0){ this.fuel = 0; this.dead = 2; h.sfx('lose'); h.over({title:'Sin gasolina', text:`Te has quedado a ${Math.ceil((this.goal-this.s)/10)*10} metros del peaje. Busca los bidones.`, stats:this.stats()}) }
        },
        stats(){ return [['Monedas',this.coins],['Adelantos rozando',this.roces],['Mejor combo','x'+Math.max(1,this.best)]] },
        arrive(){
          this.done = 1; const clean = !this.hits, fuel = Math.round(this.fuel*200), b = 200+fuel+(clean?300:0); this.score = Math.round(this.score)+b; h.trophy('peaje'); if (clean) h.trophy('limpio'); if (this.level >= 8) h.trophy('viajero');
          const p = this.at(this.x,1,this.geo().zp+3); fx.burst(p[0],p[1]-20,{n:46,colors:['#f2402f','#ffc22e','#3aa6a0','#fff7e2'],shape:'confetti',speed:330,size:9,life:1.5,gravity:240});
          h.win({title:'¡Peaje superado!', text:clean ? 'Y sin un solo rasguño.' : `Siguiente parada: ${landOf(this.level+1).n.toLowerCase()}.`, stats:[...this.stats(),['Gasolina sobrante','+'+fuel]]});
        },
        moveCars(dt){
          const pq = this.s-this.tq;
          for (const c of this.cars){
            if (c.fly){ c.fly += dt; c.x += c.kx*dt; c.q += c.kq*dt; c.yaw += c.ky*dt; c.kx *= 1-1.5*dt; c.kq *= 1-1.2*dt; c.ky *= 1-1.4*dt; continue }
            if (c.to!==undefined && c.q-pq < c.at){ c.sig = (c.sig||0)+dt; if (c.sig > .7){ const X = this.laneX(c.to), k = clamp((c.sig-.7)/.9,0,1), e = k*k*(3-2*k); c.x = lerp(this.laneX(c.lane),X,e); c.yaw = Math.sin(k*Math.PI)*.16*Math.sign(X-this.laneX(c.lane)); if (k>=1){ c.lane = c.to; c.to = undefined; c.sig = 0; c.yaw = 0 } } }
          }
          if (this.cars.length && this.cars[0].q < pq-24) this.cars = this.cars.filter(c => c.q > pq-24);
          while (this.rows.length > 1 && this.rows[0].end < pq-6) this.rows.shift();
          this.items = this.items.filter(i => i.s > this.s-14 && !i.got);
        },
        touch(){
          const pq = this.s-this.tq, C = this.C, x0 = this.x;
          for (const c of this.cars){
            if (c.fly) continue; const dz = c.q-pq; if (dz > C.l+1 || dz < -c.l-1){ if (dz < -c.l-1 && !c.past){ c.past = 1; if (!c.hit){ this.passed++; this.pass(c) } } continue }
            if (dz < C.l-.25 && dz > -c.l+.25){
              const gap = Math.abs(c.x-x0)-(c.w+C.w)/2; if (this.inv <= 0) c.min = Math.min(c.min,gap);
              if (gap < -.12 && this.inv <= 0 && !this.done) return this.crash(c);
            }
          }
          for (const i of this.items){ if (i.got) continue; const dz = i.s-this.s; if (dz < C.l+.6 && dz > -1 && Math.abs(i.x-x0) < C.w/2+(i.k==='can'?1.15:.95)){ i.got = 1; const p = this.at(i.x,1,this.geo().zp+2);
            if (i.k==='can'){ this.fuel = Math.min(1,this.fuel+.36); this.score += 50; h.sfx('power'); fx.text(p[0],p[1]-26,'+Gasolina',{color:'#fff7e2',size:15,stroke:'#b32a1c'}); fx.ring(p[0],p[1],{color:'#ffd25a',r:44}) }
            else { this.coins++; this.score += 15; h.sfx('coin',{pitch:1+(this.coins%5)*.06}); fx.burst(p[0],p[1],{n:6,colors:['#ffd25a','#fff3c4'],speed:130,size:5,shape:'star',life:.4,gravity:200}); if (this.coins >= 60) h.trophy('monedas') } } }
        },
        pass(c){
          if (c.min > .95 || c.min < -.12){ this.score += 10; return }
          this.combo = Math.min(5,this.combo+1); this.comboT = 5; this.best = Math.max(this.best,this.combo); this.roces++; this.mood = .8; const pts = 50*this.combo*(this.boost>.5?2:1); this.score += pts; if (this.combo >= 5) h.trophy('roce');
          const side = Math.sign(c.x-this.x)||1, p = this.at(this.x+side*C2(this),.9,this.geo().zp+1); h.noise({f:700,to:2600,d:.2,v:.16}); h.tone({f:520*(1+this.combo*.13),to:760*(1+this.combo*.13),d:.1,w:'triangle',v:.16});
          fx.text(clamp(p[0],60,this.W-60),p[1]-34,`+${pts}`+(this.combo>1?` x${this.combo}`:''),{color:'#ffe27a',size:15+this.combo,stroke:'#33303c'}); fx.burst(p[0],p[1],{n:7,colors:['#ffffff','#ffe27a'],speed:150,size:4,life:.3,gravity:0,angle:Math.PI/2,spread:.8});
        },
        crash(c){
          const s = Math.sign(c.x-this.x)||1, p = this.at((c.x+this.x)/2,.8,this.geo().zp+2); this.hits++; this.life--; this.combo = 0; c.hit = c.fly = 1; c.kx = s*9; c.kq = 24; c.ky = s*(3+h.rnd()*2); this.spin = .9; this.spinV = -s; this.inv = 2.6; this.v = Math.max(this.vt*1.04,this.v*.6); this.vx = -s*5; this.grab = null; if (this.tx!==null) this.tx = this.x;
          h.sfx('explode'); h.sfx('metal',{pitch:.6}); h.buzz(60); fx.shake(11); fx.stop(80); fx.flash('#fff3c4',.35); fx.ring(p[0],p[1],{color:'#fff7e2',r:80,width:9}); fx.burst(p[0],p[1],{n:20,colors:[c.col,this.C.col,'#ffd25a','#3a3a44'],speed:330,size:9,life:.8}); fx.burst(p[0],p[1],{n:8,colors:['#e9e6e0','#bdb8b2'],shape:'dot',speed:110,size:20,life:.7,gravity:-50});
          if (this.life <= 0){ this.dead = 1; h.sfx('lose'); h.over({title:'Coche al taller', text:`Has recorrido ${Math.round(this.s/this.goal*100)} % de ${this.L.n.toLowerCase()}.`, stats:this.stats()}) }
        },
        after(dt){ // el coche sigue rodando: entra en el peaje o se para echando humo
          this.t += dt; this.v = this.done ? Math.max(this.v-9*dt,14) : Math.max(0,this.v-26*dt); this.s += this.v*dt; this.tq += this.vt*dt; this.vx *= Math.exp(-5*dt); this.x += this.vx*dt; this.x = clamp(this.x,-this.lim,this.lim); this.bank *= Math.exp(-6*dt); this.boost *= Math.exp(-6*dt); this.spin = Math.max(0,this.spin-dt); this.inv = 0; this.moveCars(dt);
          if (this.dead && (this.smoke -= dt) < 0){ this.smoke = .09; const p = this.at(this.x,1,this.geo().zp+3); fx.burst(p[0],p[1],{n:1,colors:[this.dead===1?'#4a4a55':'#d8d4cc'],shape:'dot',speed:50,size:22,life:1,gravity:-90,angle:-Math.PI/2,spread:.6}) }
        },
        hud(){ return [{k:'Gasolina',p:clamp(this.fuel,0,1)},{k:'Peaje',p:clamp(this.s/this.goal,0,1)}] },
        bot(dt){
          const pq = this.s-this.tq, C = this.C; let r = this.rows.find(o => o.end > pq+.3); if (!r) return;
          let X = this.laneX(r.lane); const d = r.q-pq;
          // se arrima al coche de al lado cuando la fila ya está encima
          if (d < this.rel*.75){ let b = null; for (const c of this.cars) if (!c.fly && c.q >= r.q-.1 && c.q <= r.end && Math.abs(c.x-X) < LW+1.2 && (!b || Math.abs(c.x-X) < Math.abs(b.x-X))) b = c; if (b && this.rowPick!==r){ this.rowPick = r; this.graze = h.rnd() < .7 } if (b && this.graze) X = b.x - Math.sign(b.x-X)*((b.w+C.w)/2+.62) }
          else { const i = this.items.find(o => !o.got && o.s > this.s+2 && o.s-this.s < 40 && Math.abs(o.x-X) < .5); if (i) X = i.x }
          if (h.rnd() < dt*14) this.botX = X+(h.rnd()-.5)*.12; if (this.botX===undefined || Math.abs(this.botX-X) > 1) this.botX = X; this.tx = clamp(this.botX,-this.lim,this.lim);
          this.botTurbo -= dt; if (this.botTurbo < -7 && this.fuel > .6 && this.level < 7) this.botTurbo = 1.8; h.hold('up', this.botTurbo > 0);
        },

        /* ----- Cámara: proyección en perspectiva con curvas y cuestas ----- */
        geo(){ const W = this.W, H = this.H, P = H > W*1.05, k = clamp((H/W-1.05)/1,0,1); const road = this.n*LW+(P?1.6:3);
          return {hz:H*(P?lerp(.33,.3,k):.33), yp:H*(P?lerp(.88,.82,k):.9), S:Math.min(W/road, P?31:H/13), zp:P?lerp(13,17,k):11.5, cx:W/2, cam:P?.4:.35} },
        curve(s){ return -26/19600*Math.sin(s/140)-4/3600*Math.sin(s/60+1) },
        frame(){ const g = this.geo(), s = this.s, A = 26, B = 4; g.K = (g.yp-g.hz)/g.S; g.camx = this.x*g.cam;
          const c0 = A*Math.sin(s/140)+B*Math.sin(s/60+1), d0 = A/140*Math.cos(s/140)+B/60*Math.cos(s/60+1), e0 = 9*Math.sin(s/170), f0 = 9/170*Math.cos(s/170);
          g.off = z => { const u = s+z-g.zp; return A*Math.sin(u/140)+B*Math.sin(u/60+1)-c0-d0*(z-g.zp) }; g.el = z => z < g.zp ? 0 : 9*Math.sin((s+z-g.zp)/170)-e0-f0*(z-g.zp);
          g.P = (x,y,z) => { const k = g.S*g.zp/z; return [g.cx+(x-g.camx+g.off(z))*k, g.hz+(g.K-y-g.el(z))*k] }; return g },
        at(x,y,z){ return this.frame().P(x,y,z) },

        draw(c){
          const g = this.g3 = this.frame(), W = this.W, H = this.H, L = this.L, P = g.P;
          sprite(c,`tr-sky-${L.n}-${W}-${H}`,W,H,q => { q.fillStyle = vgrad(q,0,g.hz*1.1,...L.sky); q.fillRect(0,0,W,H); const [k,x,y] = L.sun, X = W*x, Y = g.hz*y, r = 15+g.hz*.09; dot(q,X,Y,r*2.1,alpha(k,.16)); dot(q,X,Y,r*1.5,alpha(k,.28)); dot(q,X,Y,r,k); if (L.night) for (let i=0;i<46;i++) dot(q,hash(i)*W,hash(i+50)*g.hz*.6,.6+hash(i+9),'rgba(255,244,214,.8)') });
          for (let i=0;i<4;i++){ const w = 70+hash(i+3)*70, x = ((hash(i)*1.4*W + this.t*3*(i+1) - this.head*60*(.4+i*.1))%(W+200)+W+200)%(W+200)-120, y = g.hz*(.1+.16*i); sprite(c,'tr-nube-'+L.n+i,w,34,q => { q.fillStyle = L.night ? 'rgba(120,130,180,.35)' : alpha(lighten(L.sky[2],.5),.85); q.beginPath(); for (const [a,b,r] of [[.2,24,9],[.4,17,14],[.62,19,12],[.8,25,8]]){ q.moveTo(w*a+r,b); q.arc(w*a,b,r,0,TAU) } q.rect(w*.2,24,w*.6,9); q.fill() },x,y) }
          const px = ((this.head*90)%W+W)%W; sprite(c,`tr-lejos-${L.n}-${W}-${H}`,W*2,g.hz+6,q => { skyline(q,L,W,g.hz); q.globalCompositeOperation = 'destination-over'; },-px,0);
          this.ground(c,g,L,W,H,P);
          // de lejos a cerca
          const list = [], pq = this.s-this.tq, s0 = Math.floor((this.s-6)/9);
          for (let i=s0;i<s0+24;i++) for (const sd of [-1,1]){ const r = hash(i*2+(sd>0?1:0)+this.level*31); if (r < .22 || L.sea && sd < 0 && r < .82) continue; let k = L.props[Math.floor(hash(i*3.7+sd)*L.props.length)]; if (L.sea && sd < 0) k = 'farola'; list.push({z:i*9-this.s+g.zp+4, prop:k==='farola'&&L.night?'farolaN':k, x:sd*(this.n*LW/2+ (/farola|poste/.test(k) ? 2.6 : (SIZE[k]*.5+2.5)+hash(i+sd*9)*16)), sd}) }
          for (const i of this.items) if (!i.got) list.push({z:i.s-this.s+g.zp, item:i});
          for (const o of this.cars) list.push({z:o.q-pq+g.zp, car:o});
          list.push({z:this.goal-this.s+g.zp+7, gate:1}, {z:g.zp, me:1});
          list.sort((a,b) => b.z-a.z);
          for (const o of list){ if (o.z < 3.4 || o.z > FAR) continue; const near = o.z < g.zp-1 ? clamp((o.z-3.4)/5,0,1) : 1;
            if (o.prop){ const p = P(o.x,0,o.z), k = g.S*g.zp/o.z*SIZE[o.prop]/100; if (p[0] < -120*k || p[0] > W+120*k || k < .02) continue; c.save(); c.translate(p[0],p[1]); c.fillStyle = 'rgba(20,24,40,.16)'; c.beginPath(); c.ellipse(8*k,0,44*k,7*k,0,0,TAU); c.fill(); c.scale(o.sd>0?k:-k,k); sprite(c,'tr-p-'+o.prop,100,100,PROP[o.prop],-50,-96); c.restore() }
            else if (o.item) this.drawItem(c,g,o.item,o.z);
            else if (o.gate) this.gate(c,g,o.z);
            else if (o.me) this.drawMe(c,g);
            else { c.globalAlpha = o.car.fly ? clamp(1.6-o.car.fly,0,1) : near; if (c.globalAlpha > .02) this.vehicle(c,g,o.car,o.z); c.globalAlpha = 1 } }
          if (this.boost > .1) this.lines(c,g); this.weather(c,L); this.info(c);
        },
        ground(c,g,L,W,H,P){
          const zs = this.zs || (this.zs = (() => { const a = []; for (let z=FAR;z>3;z*=.93) a.push(z); a.push(3); return a })()), half = this.n*LW/2;
          c.fillStyle = L.g[1]; c.fillRect(0,g.hz-1,W,H-g.hz+1); if (L.sea){ c.fillStyle = L.sea[0]; const f = P(-half-3.6,0,FAR); poly(c,[[0,g.hz-1],[f[0]+W*.06,g.hz-1],[f[0],f[1]+1],[0,f[1]+1]],L.sea[0]) }
          // franjas del terreno
          const seg = 12, a0 = Math.floor((this.s+3-g.zp)/seg); let first = 1;
          for (let i=a0+18;i>=a0;i--){ const z1 = Math.min(FAR,i*seg+seg-this.s+g.zp), z0 = Math.max(3,i*seg-this.s+g.zp); if (z1 <= 3) continue; const y1 = P(0,0,z1)[1], y0 = P(0,0,z0)[1]; c.fillStyle = L.g[i&1]; c.fillRect(0,y1,W,Math.max(0,y0-y1)+1);
            if (L.sea){ const x1 = P(-half-3.6,0,z1)[0], x0 = P(-half-3.6,0,z0)[0]; poly(c,[[0,y1],[x1,y1],[x0,y0+1],[0,y0+1]],L.sea[i&1]); const f = Math.sin(this.t*1.6+i)*.4; poly(c,[P(-half-4.3+f,0,z1),P(-half-3.4,0,z1),P(-half-3.4,0,z0),P(-half-4.3+f,0,z0)],'#f4fbf4') } }
          const strip = (x0,x1,col) => { c.beginPath(); for (const z of zs){ const p = P(x0,0,z); c.lineTo(p[0],p[1]) } for (let i=zs.length-1;i>=0;i--){ const p = P(x1,0,zs[i]); c.lineTo(p[0],p[1]) } c.fillStyle = col; c.fill() };
          strip(-half-1.5,half+1.5,darken(L.g[1],.16)); strip(-half-.55,half+.55,L.edge[0]);
          const e = 6, b0 = Math.floor((this.s+3-g.zp)/e); for (let i=b0;i<b0+26;i++) if (i&1){ const z0 = Math.max(3,i*e-this.s+g.zp), z1 = i*e+e-this.s+g.zp; if (z1 > 3) for (const sd of [-1,1]) poly(c,[P(sd*half,0,z1),P(sd*(half+.55),0,z1),P(sd*(half+.55),0,z0),P(sd*half,0,z0)],L.edge[1]) }
          strip(-half,half,L.road); strip(-half,-half+LW,alpha('#ffffff',.035)); if (this.n > 3) strip(LW,half,alpha('#000000',.05)); else strip(half-LW,half,alpha('#000000',.05));
          const d = 11, d0 = Math.floor((this.s+3-g.zp)/d); for (let i=d0;i<d0+15;i++){ const z0 = Math.max(3,i*d-this.s+g.zp), z1 = i*d+4.6-this.s+g.zp; if (z1 > 3) for (let k=1;k<this.n;k++){ const x = -half+k*LW; poly(c,[P(x-.09,0,z1),P(x+.09,0,z1),P(x+.09,0,z0),P(x-.09,0,z0)],L.line) } }
          c.fillStyle = vgrad(c,g.hz-16,g.hz+34,alpha(L.sky[2],0),alpha(L.sky[2],.6),alpha(L.sky[2],0)); c.fillRect(0,g.hz-16,W,50);
        },
        // Sólido de seis caras: cada cara se pinta solo si mira a la cámara
        solid(c,g,o,z,b,t,cols,lw){
          const cs = Math.cos(o.yaw||0), sn = Math.sin(o.yaw||0), m = o.l/2, pt = (x,y,q) => { const dz = q-m; return g.P(o.x+x*cs+dz*sn, y+(o.lift||0), Math.max(2.4,z+m+dz*cs-x*sn)) };
          const A = [pt(-b[0],b[1],b[2]),pt(b[0],b[1],b[2]),pt(b[0],b[1],b[3]),pt(-b[0],b[1],b[3])], T = [pt(-t[0],t[1],t[2]),pt(t[0],t[1],t[2]),pt(t[0],t[1],t[3]),pt(-t[0],t[1],t[3])];
          const F = [[T[3],T[2],A[2],A[3],cols[3]],[T[1],T[2],A[2],A[1],cols[2],1],[T[0],T[3],A[3],A[0],cols[1]],[T[1],T[0],A[0],A[1],cols[0],1],[T[0],T[1],T[2],T[3],cols[4],1]], out = {}; c.lineJoin = 'round'; c.lineWidth = lw||.01;
          const names = ['front','right','left','rear','top'];
          F.forEach((f,i) => { const ar = (f[1][0]-f[0][0])*(f[2][1]-f[0][1])-(f[1][1]-f[0][1])*(f[2][0]-f[0][0]); const vis = i===1 ? ar > 0 : ar < 0; if (!vis) return; poly(c,f.slice(0,4),f[4]); if (lw){ c.strokeStyle = f[4]; c.stroke() } out[names[i]] = f }); return out;
        },
        patch(c,f,u0,v0,u1,v1,col){ if (!f) return; const q = (u,v) => { const a = f[0], b = f[1], d = f[2], e = f[3], x0 = lerp(a[0],b[0],u), y0 = lerp(a[1],b[1],u), x1 = lerp(e[0],d[0],u), y1 = lerp(e[1],d[1],u); return [lerp(x0,x1,v),lerp(y0,y1,v)] }; poly(c,[q(u0,v0),q(u1,v0),q(u1,v1),q(u0,v1)],col) },
        vehicle(c,g,o,z){
          const k = g.S*g.zp/z, w = o.w/2, l = o.l, col = o.col, li = lighten(col,.3), dk = darken(col,.22), dd = darken(col,.38), gl = '#26364a', gl2 = '#48647c', lw = k*.13, cs = Math.cos(o.yaw||0), sn = Math.sin(o.yaw||0);
          const sh = (x,q) => { const dz = q-l/2; return g.P(o.x+x*cs+dz*sn,0,Math.max(2.4,z+l/2+dz*cs-x*sn)) }; poly(c,[sh(-w-.05,-.35),sh(w+.45,-.35),sh(w+.45,l+.1),sh(-w-.05,l+.1)],'rgba(18,20,34,.3)');
          const C = [dk,darken(col,.1),dd,dk,col], G = [gl,gl2,gl,gl2,li], wh = q => { for (const s of [-1,1]) this.solid(c,g,o,z,[.01,0,q,q+.75],[.01,.55,q+.08,q+.67],['#1d1f29','#1d1f29','#1d1f29','#1d1f29','#1d1f29'],k*.22) };
          const wheels = (a,b) => { for (const q of [b,a]) for (const s of [-1,1]){ const p = [sh(s*w*.98-.12,q),sh(s*w*.98+.12,q),sh(s*w*.98+.12,q+.8),sh(s*w*.98-.12,q+.8)]; poly(c,p,'#1b1d27'); c.lineWidth = k*.2; c.strokeStyle = '#1b1d27'; c.lineJoin = 'round'; c.stroke() } };
          let rear; const brk = o.me ? this.brake > .3 : 0, blink = o.sig > 0 && Math.sin(o.sig*22) > -.2, dir = o.sig > 0 ? Math.sign(this.laneX(o.to===undefined?o.lane:o.to)-this.laneX(o.lane)) : 0;
          if (o.kind==='camion'||o.kind==='bus'){
            wheels(.7,l-1.7);
            if (o.kind==='camion'){ this.solid(c,g,o,z,[w*.92,.4,l-2.1,l],[w*.88,2.2,l-1.9,l-.25],C,lw); const b = this.solid(c,g,o,z,[w,.55,0,l-2.4],[w,2.9,0,l-2.4],['#ddd6c8','#f4eee2','#c9c0b0','#ddd6c8','#fffaf0'],lw*.6); rear = b.rear; this.patch(c,b.top,.08,.04,.92,.96,'#f0e8d8'); this.patch(c,rear,.08,.1,.485,.8,'#f1eadc'); this.patch(c,rear,.515,.1,.92,.8,'#f1eadc'); this.patch(c,b.left,.0,.42,1,.6,col); this.patch(c,b.right,0,.42,1,.6,col); this.patch(c,rear,0,.42,1,.58,col) }
            else { const b = this.solid(c,g,o,z,[w,.4,0,l],[w*.94,2.6,.05,l-.1],C,lw); rear = b.rear; this.patch(c,rear,.12,.12,.88,.42,gl2); for (const s of [b.left,b.right]) this.patch(c,s,.04,.14,.96,.44,gl); this.patch(c,b.top,.18,.1,.82,.9,li); this.patch(c,b.top,.32,.2,.68,.32,dk); this.patch(c,b.top,.32,.65,.68,.77,dk) }
          } else if (o.kind==='furgo'){
            wheels(.5,l-1.3); this.solid(c,g,o,z,[w,.35,l-1.3,l],[w*.92,1.05,l-1.3,l-.1],C,lw); const b = this.solid(c,g,o,z,[w,.35,0,l-.9],[w*.9,2.05,.08,l-1.6],[dk,darken(col,.08),dd,gl2,li],lw); rear = b.rear; this.patch(c,rear,.12,.1,.47,.4,gl); this.patch(c,rear,.53,.1,.88,.4,gl); for (const s of [b.left,b.right]) this.patch(c,s,.08,.12,.9,.42,gl); this.patch(c,b.top,.14,.1,.86,.9,lighten(col,.42)); if (o.me) this.patch(c,b.top,.38,0,.62,1,'#fff7e2');
          } else {
            const low = o.kind==='bajo', r = o.kind==='ranchera', y1 = low ? .72 : .82, y2 = low ? 1.18 : 1.42; wheels(.42,l-1.25);
            const b = this.solid(c,g,o,z,[w,.28,0,l],[w*.95,y1,.08,l-.15],C,lw); rear = b.rear; this.patch(c,b.top,.1,.03,.9,.97,lighten(col,.12)); if (o.me) this.patch(c,b.top,.4,0,.6,1,'#fff7e2');
            const q = this.solid(c,g,o,z,[w*.86,y1,r?.15:l*.16,l*.72],[w*.7,y2,r?.4:l*.32,l*.55],G,lw*.7); if (o.me) this.patch(c,q.top,.38,0,.62,1,'#fff7e2'); this.patch(c,q.rear,.1,.12,.3,.86,'rgba(255,255,255,.16)'); if (r){ this.patch(c,q.top,.12,.1,.2,.9,dd); this.patch(c,q.top,.8,.1,.88,.9,dd) }
            if (low) this.solid(c,g,o,z,[w*.96,y1+.2,-.05,.4],[w*.96,y1+.3,-.05,.4],[dd,dk,dd,dk,col],lw*.4);
          }
          if (rear && k > 3){ const y = o.kind==='camion' ? .84 : .56, r = brk ? '#ffd9a0' : o.me ? '#6e130f' : '#c22f2a'; this.patch(c,rear,.03,y,.22,y+.17,r); this.patch(c,rear,.78,y,.97,y+.17,r); if (blink && dir) this.patch(c,rear,dir<0?.03:.76,y-.02,dir<0?.24:.97,y+.2,'#ffb52e'); if (o.kind!=='camion') this.patch(c,rear,.37,.62,.63,.84,'#f6f1e2'); this.patch(c,rear,0,.88,1,1,'#2b2d3a') }
          if (this.L.night && rear && k > 4){ for (const u of [0,1]){ const a = lerp(rear[0][0],rear[1][0],.12+u*.76), b = lerp(rear[0][1],rear[3][1],.65); dot(c,a,b,k*.42,'rgba(255,80,50,.25)') } }
        },
        drawMe(c,g){
          const C = this.C, z = g.zp, k = 1-this.spin/.9, yaw = this.spin > 0 ? this.spinV*(ease.out(k)*TAU) : clamp(this.bank*.022,-.26,.26);
          if (this.inv > 0 && !this.dead && this.spin <= 0 && Math.floor(this.inv*12)%2) c.globalAlpha = .45;
          if (this.L.night && !this.dead){ const a = g.P(this.x-.7,.4,z+C.l), b = g.P(this.x+.7,.4,z+C.l), d = g.P(this.x+2.6,0,z+C.l+18), e = g.P(this.x-2.6,0,z+C.l+18); c.fillStyle = 'rgba(255,238,180,.2)'; poly(c,[a,b,d,e]); c.fill() }
          this.vehicle(c,g,{x:this.x, w:C.w, l:C.l, col:C.col, kind:C.k, yaw, me:1, lift:Math.abs(Math.sin(this.s*.9))*.025+(this.spin>0?Math.sin(k*Math.PI)*.5:0)},z); c.globalAlpha = 1;
        },
        drawItem(c,g,i,z){
          const p = g.P(i.x,0,z), k = g.S*g.zp/z, hop = Math.sin(this.t*4+i.ph)*.12; c.fillStyle = 'rgba(18,20,34,.28)'; c.beginPath(); c.ellipse(p[0],p[1],k*.75,k*.3,0,0,TAU); c.fill(); c.save(); c.translate(p[0],p[1]-k*(1+hop));
          if (i.k==='coin'){ c.scale(k*.034*Math.max(.18,Math.abs(Math.cos(this.t*3+i.ph))),k*.034); sprite(c,'tr-moneda',44,44,q => { dot(q,22,23,20,'#b9791a'); dot(q,22,21,20,'#ffc93c'); dot(q,22,21,14,'#e9a424'); box(q,18,12,8,18,3,'#fff0b0') },-22,-22) }
          else { c.scale(k*.034,k*.034); c.rotate(Math.sin(this.t*3)*.08); sprite(c,'tr-bidon',60,64,q => { box(q,20,2,20,12,4,'#a32a1d'); box(q,8,10,44,50,8,'#a32a1d'); box(q,8,8,42,48,8,'#ee4433'); box(q,12,12,8,38,4,'#ff8a72'); q.strokeStyle = '#fff7e2'; q.lineWidth = 5; q.lineCap = 'round'; q.beginPath(); q.moveTo(24,22); q.lineTo(42,44); q.moveTo(42,22); q.lineTo(24,44); q.stroke(); box(q,42,2,12,8,3,'#ffd25a') },-30,-46) }
          c.restore();
        },
        gate(c,g,z){
          const half = this.n*LW/2+1.4, k = g.S*g.zp/z, a = g.P(-half,0,z), b = g.P(half,0,z), H = 6.4*k, open = clamp((26-(z-g.zp))/12,0,1);
          for (const p of [a,b]){ box(c,p[0]-k*.5,p[1]-H,k,H,k*.1,'#e9e2d2'); box(c,p[0]+k*.1,p[1]-H,k*.4,H,k*.1,'#c4b9a4') }
          for (let i=0;i<this.n;i++){ const q = g.P(this.laneX(i)-LW/2+.1,0,z), y = q[1]-k*1.1; if (i || 1){ box(c,q[0]-k*.18,q[1]-k*1.3,k*.36,k*1.3,k*.08,'#ffc22e') } c.save(); c.translate(q[0],y); c.rotate(-open*1.35); for (let j=0;j<5;j++) box(c,j*k*.62,-k*.09,k*.63,k*.18,0,j%2?'#fff7e2':'#f2402f'); c.restore() }
          box(c,a[0]-k*.9,a[1]-H-k*1.5,b[0]-a[0]+k*1.8,k*2,k*.3,'#b32a1c'); box(c,a[0]-k*.9,a[1]-H-k*1.6,b[0]-a[0]+k*1.8,k*1.8,k*.3,'#f2402f');
          if (k*1.05 > 9) text(c,'PEAJE',(a[0]+b[0])/2,a[1]-H-k*.65,{size:k*1.05,color:'#fff7e2'}); for (let i=0;i<this.n;i++){ const q = g.P(this.laneX(i),0,z); dot(c,q[0],a[1]-H+k*.72,k*.24,open>.4?'#6fd36a':'#ffd25a') }
        },
        lines(c,g){ c.strokeStyle = 'rgba(255,250,232,.5)'; c.lineCap = 'round'; for (let i=0;i<12;i++){ const u = (hash(i)+this.t*(1.6+hash(i+4)))%1, a = hash(i+20)*TAU, r = .35+u*.8, X = Math.cos(a), Y = Math.sin(a); c.globalAlpha = this.boost*u*.8; c.lineWidth = 1+u*2.4; c.beginPath(); c.moveTo(this.W/2+X*r*this.W*.6,this.H*.45+Y*r*this.H*.6); c.lineTo(this.W/2+X*(r+.1)*this.W*.6,this.H*.45+Y*(r+.1)*this.H*.6); c.stroke() } c.globalAlpha = 1 },
        weather(c,L){ if (!L.snow && !L.leaf) return; for (let i=0;i<26;i++){ const u = (hash(i)+this.t*(.35+hash(i+7)*.3)*(.5+this.v/70))%1, a = hash(i+31)*TAU, r = u*u*.75+.05, x = this.W/2+Math.cos(a)*r*this.W, y = this.H*.33+Math.sin(a)*r*this.H; if (L.snow) dot(c,x,y,.8+u*3,'rgba(255,255,255,.9)'); else if (i < 14){ c.save(); c.translate(x,y); c.rotate(this.t*3+i); c.scale(1,.5); dot(c,0,0,1+u*4,['#e0672f','#e9b040','#b8452c'][i%3]); c.restore() } } },
        info(c){ // chapa que queda, velocidad y combo
          for (let i=0;i<this.C.life;i++){ const on = i < this.life, x = 14+i*25; c.save(); c.translate(x+10,22); if (i===this.life && this.spin > 0) c.scale(1+this.spin,1+this.spin); c.globalAlpha = on ? 1 : .35; box(c,-10,-3,20,10,4,darken(on?this.C.col:'#555a68',.3)); box(c,-7,-9,14,9,4,on?'#dff1f5':'#8c91a0'); box(c,-10,-4,20,9,4,on?this.C.col:'#6d7282'); dot(c,-6,6,3,'#1d1f29'); dot(c,6,6,3,'#1d1f29'); c.restore() }
          const x = this.W-12, kmh = Math.round(this.v*3.6); text(c,String(kmh),x-36,22,{size:19,align:'right',color:'#fff',stroke:'rgba(24,30,46,.7)',sw:5}); text(c,'km/h',x,24,{size:12,align:'right',color:'#fff',stroke:'rgba(24,30,46,.7)',sw:4,body:true});
          if (this.combo > 1){ const k = clamp(this.comboT/5,0,1), q = this.mood > .6 ? 1+(this.mood-.6) : 1; c.save(); c.translate(this.W/2,30); c.scale(q,q); box(c,-46,-15,92,30,15,'rgba(24,30,46,.72)'); box(c,-40,8,80*k,3,1.5,'#ffd25a'); text(c,'Combo x'+this.combo,0,-2,{size:12,color:'#ffe27a'}); c.restore() }
        }
      };
    }
  });
  const C2 = g => g.C.w/2;
})();
