/* Acelerón: trescientos metros contra un rival. El coche propio y el del rival usan exactamente la misma física (rodar);
   solo cambian la potencia, los reflejos y lo fino que cambia cada uno. */
(() => {
  const {clamp, lerp, ease, rng, mix, lighten, darken, alpha, text, rr, box, dot, poly, vgrad, sprite, TAU} = Arcade;
  const DIST = 300, PX = 21;                                  // metros de carrera, píxeles por metro
  const VG = [15,25,36,47,58,70], AG = [13.5,10.2,7.7,5.9,4.6,3.7]; // velocidad (m/s) al corte y empuje (m/s²) de cada marcha
  const torque = r => r < .5 ? .42+r*.8 : r < .8 ? .82+(r-.5)*.6 : r < .93 ? 1 : r < 1 ? 1-(r-.93)*7 : 0;
  const COST = [150,280,450,700,1000];
  const PARTS = [
    {id:'motor', n:'Motor', d:'Más empuje'}, {id:'ruedas', n:'Ruedas', d:'Mejor salida'}, {id:'cambio', n:'Cambio', d:'Zona más ancha'}, {id:'turbo', n:'Turbo', d:'Dura más'}
  ];
  const eur = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g,'.')+' €';

  // Diez rivales inventados: nombre, coche, forma, color, potencia, reflejos, error al cambiar
  const RIVALS = [
    {n:'Doña Paca', c:'Lentejita', k:'mini', col:'#f7b733', p:.74, r:.62, e:.16},
    {n:'Nico el del pan', c:'Barra Libre', k:'furgo', col:'#f3ead8', p:.82, r:.55, e:.14},
    {n:'Las Mellizas', c:'Dos Coletas', k:'abierto', col:'#f0709a', p:.89, r:.5, e:.12},
    {n:'Don Cosme', c:'El Bisabuelo', k:'clasico', col:'#7a5bb0', p:.955, r:.46, e:.11},
    {n:'Chispa', c:'Mechero', k:'compacto', col:'#ff7a2e', p:1.01, r:.4, e:.1},
    {n:'El Turrón', c:'Tableta', k:'pickup', col:'#a5673f', p:1.07, r:.38, e:.09},
    {n:'Vera Volante', c:'Tijereta', k:'cupe', col:'#3f8fe0', p:1.13, r:.34, e:.08},
    {n:'Abuelo Cohete', c:'La Dentadura', k:'fuerte', col:'#d8433b', p:1.21, r:.31, e:.07},
    {n:'Marga Trueno', c:'Pan de Molde', k:'cuna', col:'#f2d21f', p:1.29, r:.28, e:.06},
    {n:'Señor Cero', c:'Punto Final', k:'aguja', col:'#2d3140', p:1.38, r:.25, e:.05}
  ];
  const rivalOf = l => { const b = RIVALS[(l-1)%10], v = Math.floor((l-1)/10); return v ? {...b, p:Math.min(1.5, lerp(b.p,1.38,.6)+.03*v), r:Math.max(.22,b.r*.8), e:.05, v} : b };

  const PLACES = [
    {id:'salar', n:'El salar', sky:['#f49a86','#fbc6a2','#fdeacb'], sun:'#fff8e0', far:'#c9a0a8', mid:'#dcb6ae', land:'#fbeee0', land2:'#eed9cb', road:'#6d6878', line:'#fff6e6', props:['flamenco','sal','cartel','publico','sal']},
    {id:'pista', n:'El aeródromo', sky:['#58b3d8','#a9dfe6','#eef6df'], sun:'#ffffff', far:'#8fbfae', mid:'#6fa58c', land:'#b9c974', land2:'#a5b862', road:'#5e6675', line:'#ffffff', props:['hangar','manga','publico','avioneta','cartel']},
    {id:'puerto', n:'El puerto', sky:['#e9785a','#f7ae6d','#fde2a4'], sun:'#fff0b8', far:'#a0688a', mid:'#7a4d78', land:'#c98f6f', land2:'#b57d60', road:'#57536a', line:'#ffe9b8', props:['caja','grua','caja','publico','cartel']},
    {id:'feria', n:'La feria', sky:['#28305e','#5b4a86','#e88a83'], sun:'#ffe6b0', far:'#4a4279', mid:'#383366', land:'#5b5482', land2:'#4e4874', road:'#3c3a58', line:'#ffe2a0', props:['noria','carpa','publico','cartel','carpa'], night:1},
    {id:'nieve', n:'El lago helado', sky:['#86b6d8','#c9e2ec','#fbf5ea'], sun:'#ffffff', far:'#a5c0d6', mid:'#7e9dbb', land:'#f2f8fa', land2:'#dbe8ee', road:'#6b7a90', line:'#ffffff', props:['abeto','cabana','publico','abeto','cartel']}
  ];
  const placeOf = l => PLACES[Math.floor((l-1)/2)%PLACES.length];

  /* ================= FÍSICA ================= */
  // o: {x, v, g, sh (cambio en curso), nos}. Devuelve la fracción de revoluciones
  const rpm = o => o.v/(VG[o.g]*o.top);
  function rodar(o, dt){
    o.sh = Math.max(0,o.sh-dt); o.nos = Math.max(0,o.nos-dt); const r = rpm(o); let a = 0;
    if (o.sh <= 0){ a = AG[o.g]*o.p*torque(r); if (o.g===0) a *= o.grip } if (o.nos > 0) a += r < 1 ? o.nosA : 0;
    a -= .00055*o.v*o.v; if (r > 1.01) a = Math.min(a,-3); o.a = a; o.v = Math.max(0,o.v+a*dt); o.x += o.v*dt; return r;
  }
  const car = (p,x={}) => Object.assign({x:0, v:0, g:0, sh:0, nos:0, nosA:6, p, top:1, grip:1, a:0}, x);
  function mejorado(m){ return {p:.98+m.motor*.066, x:{grip:.92+m.ruedas*.075, top:1, nosA:5.5+m.turbo*.5}, sh:.24-m.cambio*.028, zone:.125+m.cambio*.013, nosT:1.05+m.turbo*.2} }

  /* ---------- Dibujo de coches de perfil: morro a la derecha, 100 de largo, ruedas en y=0 ---------- */
  const SHAPES = {
    mini:{w:[24,74], r:9.5, b:[[10,-8],[8,-26],[16,-32],[24,-50],[40,-55],[60,-54],[72,-34],[86,-30],[91,-20],[90,-8]], g:[[[27,-34],[31,-47],[44,-50],[44,-34]],[[48,-34],[48,-50],[58,-49],[66,-34]]]},
    furgo:{w:[22,78], r:10, b:[[4,-8],[3,-54],[8,-60],[64,-60],[74,-54],[84,-34],[95,-28],[97,-8]], g:[[[58,-36],[58,-53],[69,-52],[78,-36]]], panel:1},
    abierto:{w:[20,78], r:10, b:[[3,-8],[3,-26],[10,-30],[34,-30],[40,-27],[58,-27],[62,-30],[88,-26],[97,-18],[97,-8]], g:[], wind:1},
    clasico:{w:[22,80], r:12, b:[[2,-10],[4,-26],[14,-34],[20,-52],[30,-57],[54,-56],[60,-36],[88,-34],[93,-26],[93,-12]], g:[[[24,-38],[28,-50],[40,-51],[40,-38]],[[44,-38],[44,-51],[52,-50],[56,-38]]], fender:1},
    compacto:{w:[20,79], r:10.5, b:[[5,-8],[4,-30],[12,-50],[20,-53],[52,-52],[70,-34],[91,-28],[97,-18],[96,-8]], g:[[[16,-34],[21,-48],[38,-48],[38,-34]],[[42,-34],[42,-48],[51,-47],[63,-34]]]},
    pickup:{w:[20,80], r:12.5, b:[[2,-12],[2,-34],[36,-34],[39,-56],[60,-56],[70,-36],[94,-33],[98,-24],[98,-12]], g:[[[43,-37],[44,-51],[58,-51],[65,-37]]], cargo:1},
    cupe:{w:[20,80], r:10.8, b:[[2,-9],[3,-27],[10,-31],[28,-45],[44,-48],[58,-44],[72,-29],[92,-24],[99,-16],[98,-8]], g:[[[26,-32],[34,-41],[45,-43],[45,-31]],[[49,-31],[49,-43],[57,-40],[66,-30]]]},
    fuerte:{w:[20,81], r:12, b:[[1,-10],[2,-32],[10,-35],[26,-37],[36,-49],[54,-49],[64,-35],[94,-32],[99,-26],[98,-10]], g:[[[33,-36],[39,-45],[47,-45],[47,-36]],[[50,-36],[50,-45],[53,-45],[59,-36]]], scoop:1},
    cuna:{w:[20,81], r:10.8, b:[[1,-8],[2,-32],[14,-36],[36,-42],[50,-40],[78,-22],[99,-12],[99,-7]], g:[[[36,-29],[40,-38],[49,-36],[64,-27]]], wing:1},
    aguja:{w:[14,88], r:10, b:[[2,-9],[3,-26],[16,-32],[26,-42],[38,-41],[46,-28],[84,-16],[104,-9],[104,-6]], g:[[[27,-30],[30,-38],[37,-37],[42,-28]]], wing:1},
    rayo:{w:[20,80], r:11, b:[[1,-9],[2,-28],[9,-32],[26,-46],[46,-49],[60,-44],[74,-30],[93,-25],[99,-17],[98,-8]], g:[[[23,-33],[32,-42],[45,-44],[45,-32]],[[49,-32],[49,-44],[58,-41],[68,-31]]]}
  };
  const curve = (q,pts) => { q.beginPath(); const n = pts.length; for (let i=0;i<n;i++){ const p = pts[i], a = pts[(i+n-1)%n], b = pts[(i+1)%n], k = 5, l1 = Math.hypot(a[0]-p[0],a[1]-p[1])||1, l2 = Math.hypot(b[0]-p[0],b[1]-p[1])||1, r1 = Math.min(k,l1/2.1), r2 = Math.min(k,l2/2.1); q.lineTo(p[0]+(a[0]-p[0])/l1*r1,p[1]+(a[1]-p[1])/l1*r1); q.quadraticCurveTo(p[0],p[1],p[0]+(b[0]-p[0])/l2*r2,p[1]+(b[1]-p[1])/l2*r2) } q.closePath() };
  function body(q, S, col, m){
    const d = darken(col,.26), l = lighten(col,.32), dk = '#23202f'; if (S.panel) box(q,10,-9,76,6,2,dk); else box(q,8,-11,84,7,3,dk);
    if (S.wing || m && m.motor > 1){ box(q,5,-(S.wing?44:42),4,16,1,dk); box(q,-3,-(S.wing?48:46),22,5,2.4,m?'#fff6e6':d) }
    curve(q,S.b); q.fillStyle = col; q.fill(); q.save(); q.clip(); const top = Math.min(...S.b.map(p => p[1])); box(q,-5,-19,115,14,0,d); q.fillStyle = l; q.beginPath(); q.moveTo(0,top-3); q.lineTo(110,top-3); q.lineTo(110,-31); q.lineTo(60,-31); q.lineTo(40,top+3.6); q.lineTo(20,top+4.4); q.lineTo(0,-28); q.fill(); box(q,-5,-29.5,115,3,0,l);
    if (m){ box(q,-5,-24,115,4,0,'#fff6e6'); poly(q,[[52,-24],[62,-24],[48,-8],[38,-8]],'#fff6e6') } if (S.panel){ box(q,10,-50,40,22,4,'#e86a4a'); q.strokeStyle = '#fff6e6'; q.lineWidth = 5; q.lineCap = 'round'; q.beginPath(); q.moveTo(18,-33); q.lineTo(42,-45); q.stroke() } q.restore();
    for (const g of S.g){ curve(q,g.map(p => p)); q.fillStyle = '#2f3b52'; q.fill(); q.save(); q.clip(); poly(q,[[g[0][0]+4,-20],[g[0][0]+14,-60],[g[0][0]+20,-60],[g[0][0]+10,-20]],'rgba(255,255,255,.28)'); q.restore() }
    if (S.wind){ poly(q,[[60,-29],[52,-44],[55,-44],[66,-29]],'#a9d6e2'); box(q,22,-36,9,9,3,'#fff0e0') } if (S.scoop){ box(q,70,-41,15,8,3,dk); box(q,68,-43,17,5,2.4,l) } if (S.cargo){ box(q,5,-41,29,8,2,'#d9b37a'); box(q,9,-47,20,7,2,'#c69a5c') } if (S.fender) for (const x of S.w){ q.fillStyle = d; q.beginPath(); q.arc(x,-12,17,Math.PI,TAU); q.fill() }
    const f = S.b.reduce((a,p) => p[0] > a[0] ? p : a), h = S.k==='aguja' ? 4 : 7; box(q,f[0]-9,Math.max(-27,Math.min(f[1]-4,-16)),7,h,2.6,'#fff3b8'); box(q,1.5,-26,5,8,2,'#e5392f'); q.fillStyle = dk; for (const x of S.w){ q.beginPath(); q.arc(x,-S.r+1,S.r+2.6,Math.PI,TAU); q.fill() }
    box(q,-3,-8,9,4,1.8,'#b9b4c4'); if (m && m.turbo > 1) box(q,-4,-13,10,4,1.8,'#d9d4e2');
  }
  function drawCar(c, kind, col, x, y, s, rot, sq, m, key){ // rot: giro de las ruedas; sq: morro arriba al acelerar
    const S = SHAPES[kind]; c.save(); c.translate(x,y); c.scale(s,s); c.fillStyle = 'rgba(30,20,40,.3)'; c.beginPath(); c.ellipse(52,1.5,55,5,0,0,TAU); c.fill();
    c.save(); c.translate(S.w[0],-S.r); c.rotate(-sq); c.translate(-S.w[0],S.r); sprite(c,'ac-'+kind+col+(key||''),124,74,q => { q.translate(8,68); body(q,S,col,m) },-8,-68); c.restore();
    for (const w of S.w){ c.save(); c.translate(w,-S.r); c.rotate(rot); c.scale(S.r/11,S.r/11); sprite(c,'ac-rueda'+(m?'m'+Math.min(2,m.ruedas>>1):''),26,26,q => { q.translate(13,13); dot(q,0,0,11.2,'#1c1926'); dot(q,0,0,7.4,m && m.ruedas > 1 ? '#ffc93c' : '#d9d4e2'); dot(q,0,0,5.8,'#6a6478'); for (let i=0;i<5;i++){ q.rotate(TAU/5); box(q,-1.3,-7,2.6,7,1,m && m.ruedas > 1 ? '#ffc93c' : '#d9d4e2') } dot(q,0,0,2.3,'#1c1926') },-13,-13); c.restore() } c.restore();
  }

  /* ---------- Decorado a pie de pista: cuadro de 160x150 con la base en y=140 ---------- */
  const PROP = {
    publico(q,P){ box(q,6,92,148,48,3,darken('#e0563f',.25)); box(q,6,92,148,10,3,'#e0563f'); for (let i=0;i<6;i++) box(q,6+i*25,102,13,38,0,'#fff0dc'); const R = rng(P.id.length*7), C = ['#f7b733','#3fbf9b','#f0709a','#4b8fd8','#fff0dc','#e0563f']; for (let r=0;r<2;r++) for (let i=0;i<9;i++){ const x = 16+i*16+(r?0:7), y = 78+r*13, k = C[Math.floor(R()*6)]; box(q,x-7,y+3,14,18,5,k); dot(q,x,y,6.4,['#ffd9b0','#c98a5c','#8a5638','#f0b88c'][Math.floor(R()*4)]); q.beginPath(); q.arc(x,y-1.4,6.6,Math.PI,TAU); q.fillStyle = ['#3a2a30','#7a4a2c','#e9c25a','#23202f'][Math.floor(R()*4)]; q.fill(); if (R() < .4){ q.strokeStyle = k; q.lineWidth = 4; q.lineCap = 'round'; q.beginPath(); q.moveTo(x+6,y+8); q.lineTo(x+11,y-8); q.stroke() } } },
    flamenco(q){ for (const [x,s] of [[46,1],[104,.8]]){ q.strokeStyle = '#d9607a'; q.lineWidth = 3*s; q.lineCap = 'round'; q.beginPath(); q.moveTo(x,96); q.lineTo(x,139); q.moveTo(x+6*s,96); q.lineTo(x+13*s,116); q.lineTo(x+3*s,122); q.stroke(); q.fillStyle = '#f28ba0'; q.beginPath(); q.ellipse(x,90,20*s,12*s,-.15,0,TAU); q.fill(); q.fillStyle = '#d9607a'; q.beginPath(); q.ellipse(x-7*s,91,13*s,7*s,-.1,0,TAU); q.fill(); q.strokeStyle = '#f28ba0'; q.lineWidth = 5.5*s; q.beginPath(); q.moveTo(x+15*s,86); q.bezierCurveTo(x+34*s,76,x+8*s,60,x+22*s,48); q.stroke(); dot(q,x+24*s,48,6*s,'#f28ba0'); poly(q,[[x+28*s,45],[x+38*s,52],[x+34*s,57],[x+27*s,52]],'#3a2a3a'); dot(q,x+25*s,47,1.3,'#23202f') } },
    sal(q){ poly(q,[[14,140],[56,92],[74,98],[124,140]],'#ffffff'); poly(q,[[74,98],[124,140],[82,140],[66,112]],'#dcc6c4'); poly(q,[[96,140],[122,116],[150,140]],'#f7e9e2') },
    cartel(q,P){ box(q,28,96,7,44,2,'#6b5a6a'); box(q,122,96,7,44,2,'#6b5a6a'); box(q,12,42,136,58,8,'#23202f'); box(q,12,38,136,58,8,'#18bfa0'); box(q,20,46,120,42,5,'#fff6e6'); text(q,['¡GAS!','A FONDO','300 M','VENGA','RUMBO'][P.id.length%5],80,68,{size:20,color:'#23202f'}) },
    hangar(q){ q.fillStyle = '#8fa3b5'; q.beginPath(); q.moveTo(4,140); q.lineTo(4,92); q.quadraticCurveTo(80,24,156,92); q.lineTo(156,140); q.fill(); q.fillStyle = '#c3d2dc'; q.beginPath(); q.moveTo(4,140); q.lineTo(4,92); q.quadraticCurveTo(80,24,156,92); q.lineTo(148,92); q.quadraticCurveTo(80,38,14,96); q.lineTo(14,140); q.fill(); box(q,30,84,100,56,4,'#4d5d70'); box(q,36,90,42,50,2,'#6b7d92'); box(q,82,90,42,50,2,'#5f7086') },
    manga(q){ box(q,46,40,5,100,2,'#e9e2d2'); for (let i=0;i<4;i++) poly(q,[[51+i*19,40+i*2],[70+i*19,42+i*2],[70+i*19,62-i],[51+i*19,64-i*1.4]],i%2?'#ffffff':'#f0623f') },
    avioneta(q){ box(q,30,128,4,12,1,'#4a4356'); dot(q,32,136,5,'#23202f'); dot(q,104,134,6.5,'#23202f'); box(q,102,118,4,14,1,'#4a4356'); q.fillStyle = '#ffd04a'; q.beginPath(); q.moveTo(8,104); q.lineTo(74,92); q.quadraticCurveTo(136,90,138,110); q.quadraticCurveTo(130,124,80,122); q.closePath(); q.fill(); poly(q,[[8,104],[4,76],[20,78],[34,102]],'#e0a52a'); box(q,62,82,62,7,3,'#e0a52a'); box(q,86,92,24,13,5,'#33506b'); box(q,138,86,4,46,2,'#4a4356') },
    caja(q){ box(q,8,92,86,48,3,'#c4532f'); box(q,8,92,86,6,2,'#e8764a'); for (let i=0;i<8;i++) box(q,14+i*10,101,3,35,0,'#a34223'); box(q,54,46,86,46,3,'#2a8f9c'); box(q,54,46,86,6,2,'#4db6bd'); for (let i=0;i<8;i++) box(q,60+i*10,55,3,33,0,'#1f7482'); box(q,100,94,50,46,3,'#e0a52a'); for (let i=0;i<4;i++) box(q,107+i*10,101,3,35,0,'#bd8618') },
    grua(q){ q.strokeStyle = '#d9553a'; q.lineWidth = 7; q.lineCap = 'round'; q.beginPath(); q.moveTo(40,138); q.lineTo(56,40); q.lineTo(76,138); q.moveTo(46,100); q.lineTo(70,100); q.moveTo(56,42); q.lineTo(148,14); q.moveTo(56,42); q.lineTo(20,54); q.stroke(); q.strokeStyle = '#4a4356'; q.lineWidth = 2; q.beginPath(); q.moveTo(136,18); q.lineTo(136,70); q.stroke(); box(q,122,70,28,16,2,'#2a8f9c'); box(q,10,50,20,16,3,'#4a4356') },
    noria(q){ q.strokeStyle = '#8d7fc0'; q.lineWidth = 5; q.beginPath(); q.moveTo(80,74); q.lineTo(48,140); q.moveTo(80,74); q.lineTo(112,140); q.stroke(); q.strokeStyle = '#f0709a'; q.lineWidth = 5; q.beginPath(); q.arc(80,72,56,0,TAU); q.stroke(); q.lineWidth = 2.4; q.strokeStyle = '#b7a6e6'; for (let i=0;i<8;i++){ const a = i*TAU/8; q.beginPath(); q.moveTo(80,72); q.lineTo(80+Math.cos(a)*56,72+Math.sin(a)*56); q.stroke(); const x = 80+Math.cos(a)*56, y = 72+Math.sin(a)*56; box(q,x-8,y-2,16,12,4,['#ffc93c','#18bfa0','#f0623f','#4b8fd8'][i%4]); dot(q,x,y-3,2.6,'#fff3b8') } dot(q,80,72,7,'#ffc93c') },
    carpa(q){ poly(q,[[14,86],[80,34],[146,86]],'#e0563f'); poly(q,[[40,86],[80,34],[62,86]],'#fff0dc'); poly(q,[[98,86],[80,34],[120,86]],'#fff0dc'); box(q,22,86,116,54,0,'#c4432f'); for (let i=0;i<4;i++) box(q,34+i*28,86,14,54,0,'#f2dcc4'); q.fillStyle = '#ffc93c'; for (let i=0;i<8;i++){ q.beginPath(); q.arc(22+i*16.5,87,8.3,0,Math.PI); q.fill() } box(q,78,16,3,20,1,'#fff0dc'); poly(q,[[81,16],[98,22],[81,28]],'#18bfa0') },
    abeto(q){ for (const [x,s] of [[50,1],[112,.76]]){ box(q,x-4,126,8,14,1,'#6b4c3c'); for (const [y,w] of [[128,36],[102,29],[76,21]]){ poly(q,[[x,140-(140-y+44)*s],[x+w*s,140-(140-y)*s],[x-w*s,140-(140-y)*s]],'#3f7f86'); poly(q,[[x,140-(140-y+44)*s],[x+w*.45*s,140-(140-y+24)*s],[x-w*.45*s,140-(140-y+22)*s]],'#ffffff') } } },
    cabana(q){ box(q,28,88,104,52,2,'#9a5f3f'); for (let i=0;i<4;i++) box(q,28,98+i*12,104,3,0,'#7c4a30'); poly(q,[[14,92],[80,44],[146,92]],'#ffffff'); poly(q,[[24,94],[80,54],[136,94]],'#d6e6ee'); box(q,70,106,22,34,2,'#6a3c28'); box(q,38,102,20,16,2,'#ffd98a'); box(q,104,102,20,16,2,'#ffd98a'); box(q,106,44,12,26,1,'#7c4a30') }
  };

  const E = s => s.replace(/\|/g,' ').trim().split(/\s+/).map(n => n+' .').join(' ');
  const CH = {Em:'G3+B3+D4+E4',A:'G3+A3+C#4+E4',C:'G3+B3+C4+E4',B:'F#3+A3+B3+D#4'}, BL = {Em:'E2 . . E2 G2 . E2 . B2 . D3 . E3 . D3 B2', A:'A2 . . A2 C#3 . A2 . E3 . G3 . E3 . C#3 A2', C:'C3 . . C3 E3 . C3 . G3 . E3 . C3 . D3 E3', B:'B2 . . B2 D#3 . B2 . F#3 . D#3 . B2 . A2 F#2'}, PR = 'Em Em A Em C B Em B Em A Em A C C B B'.split(' ');
  const song = {bpm:112, swing:.16, tracks:[ // blues de gasolinera
    {w:'square', v:.045, len:.75, lp:2300, seq:`E4 . G4 A4 . Bb4 A4 . G4 . E4 . D4 . E4 - | - - - . . . . . B4 . A4 . G4 . E4 . | C#5 . . A4 . . G4 . A4 . C#5 . E5 - - . | D5 . B4 . G4 . A4 . Bb4 A4 G4 . E4 - - - |
      G4 . E4 . C5 - . B4 . G4 . E4 . . G4 . | F#4 . A4 . B4 - . D#5 . B4 . A4 . F#4 . . | E5 - - D5 . B4 . . A4 . G4 . E4 - - . | . . . . B3 . D#4 . F#4 . A4 . B4 . D#5 . |
      E5 . D5 . B4 . G4 . E5 . D5 . B4 - - . | C#5 . E5 . G5 - . E5 . C#5 . A4 . . . . | B4 . D5 . E5 - . D5 . B4 . A4 . G4 . . | A4 . G4 . E4 . C#4 . E4 - - - . . . . |
      C5 . G4 . E4 . G4 . C5 . E5 . G5 - - . | E5 . C5 . B4 . C5 . G4 - - - . . . . | F#4 . B4 . D#5 . F#5 . A5 - . F#5 . D#5 . . | B4 - - - - - . . . . . . . . . .`.replace(/\|/g,' ')},
    {w:'sawtooth', v:.035, len:.35, lp:1300, seq:PR.map(k => `. . . . ${CH[k]} . . . . . ${CH[k]} . . ${CH[k]} . .`).join(' ')},
    {w:'triangle', v:.24, len:.85, seq:PR.map(k => BL[k]).join(' ')}
  ], drums:{k:'x......xx.x.....', s:'....x.......x...', h:'x.xxx.xxx.xxx.xx'}};

  Arcade.add({
    id:'aceleron', name:'Acelerón', w:640, h:400, color:'#18bfa0', world:'#4a3f5c', cat:'carreras',
    tagline:'Clava la salida, cambia en verde y deja atrás a diez rivales.',
    how:[['Espacio o toque','Salir en verde y cambiar de marcha'],['↑ o botón Turbo','Turbo, una vez por carrera'],['Zona verde','El momento justo para cambiar'],['Dinero','Mejora el coche entre carreras']],
    levels:'libre', levelNames:n => (n > 10 ? 'Revancha: ' : '')+rivalOf(n).n, scoreName:'Puntos',
    trophies:[
      {id:'primera', name:'Primer humo', desc:'Gana una carrera'},
      {id:'reflejos', name:'Pie de rayo', desc:'Sal antes de 0,25 segundos'},
      {id:'fino', name:'Mano de seda', desc:'Clava cuatro cambios en una carrera'},
      {id:'taller', name:'Grasa hasta el codo', desc:'Lleva una pieza al máximo'},
      {id:'cero', name:'El número uno', desc:'Vence a Señor Cero, el décimo rival'}],
    song, demoLevel:3,
    view:a => a >= 1 ? {w:Math.round(clamp(400*a,430,880)), h:400} : {w:400, h:Math.round(clamp(400/a,420,870))},
    create(h){
      const fx = h.fx;
      return {
        W:640, H:400,
        start(level, carry){
          if (h.demo){ const n = Math.min(5,Math.floor(level*.5)); this.m = {motor:Math.min(5,Math.ceil(level*.5)),ruedas:n,cambio:Math.min(3,n),turbo:n}; this.cash = 0 }
          else { const m = h.load('piezas',null)||{}; this.m = {}; for (const p of PARTS) this.m[p.id] = clamp(Math.floor(+m[p.id]||0),0,5); this.cash = Math.max(0,Math.floor(+h.load('dinero',0)||0)) }
          Object.assign(this,{P:placeOf(level), R:rivalOf(level), t:0, sel:4, hover:-1, buyT:0, nope:0, fouls:0, camx:0, shiftFx:null, gx:0});
          this.setup(); const can = PARTS.some(p => this.m[p.id] < 5 && this.cash >= COST[this.m[p.id]]); this.phase = !h.demo && can ? 'garaje' : 'luces';
        },
        setup(){
          const M = this.M = mejorado(this.m), R = this.R; this.me = car(M.p,M.x); this.ri = car(R.p,{grip:.95,nosA:6}); this.ri.at = .86; this.lt = 0; this.go = 1.75+h.rnd()*.95; this.reac = 0; this.raceT = 0; this.perf = 0; this.bad = 0; this.nos = 1; this.gone = false; this.riGone = false; this.riR = R.r*(.85+h.rnd()*.3); this.riN = 1; this.res = 0; this.msg = null; this.fin = 0; this.kick = 0; this.need = M.p; this.zoneW = clamp(M.zone-(this.level > 3 ? Math.min(.035,(this.level-3)*.005) : 0),.08,.2); this.botR = .19+h.rnd()*.13; this.botS = 0; this.back = 0; this.chute = 0; this.nextShift(); h.tempo(1);
        },
        nextShift(){ this.ri.at = clamp(.9+(h.rnd()*2-1)*this.R.e,.68,.985); this.botAt = this.zone()[0]+this.zoneW*(.25+h.rnd()*.6) },
        zone(){ return [.965-this.zoneW,.965] },

        /* ----- Entradas ----- */
        input(a){
          if (this.phase==='garaje'){ if (/^n[1-4]$/.test(a)) this.buy(+a[1]-1); else if (a==='action') this.sel===4 ? this.race() : this.buy(this.sel); else if (a==='left'||a==='up') this.move(-1); else if (a==='right'||a==='down') this.move(1); return }
          if (a==='action'||a==='right') this.pedal(); else if (a==='up'||a==='rot'||a==='flag') this.turbo();
        },
        move(d){ this.sel = (this.sel+d+5)%5; h.sfx('move') },
        pointer(e){
          if (this.phase==='garaje'){ const L = this.cards(); let k = L.findIndex(b => e.x >= b.x-3 && e.x <= b.x+b.w+3 && e.y >= b.y-3 && e.y <= b.y+b.h+3); this.hover = k; if (e.type==='down' && k >= 0){ this.sel = k; k===4 ? this.race() : this.buy(k) } return }
          if (e.type!=='down') return; const b = this.nosBtn(); if (e.right || Math.hypot(e.x-b.x,e.y-b.y) < b.r+10) this.turbo(); else this.pedal();
        },
        buy(i){
          const p = PARTS[i], n = this.m[p.id]; if (n >= 5 || this.cash < COST[n]){ this.nope = .4; this.nopeI = i; h.sfx('error'); return }
          this.cash -= COST[n]; this.m[p.id]++; this.buyT = .6; this.buyI = i; h.save('piezas',this.m); h.save('dinero',this.cash); h.sfx('metal'); h.sfx('power'); if (this.m[p.id]>=5) h.trophy('taller'); this.setup();
          const b = this.cards()[i]; fx.burst(b.x+b.w/2,b.y+b.h/2,{n:16,colors:['#18bfa0','#ffc93c','#fff6e6'],shape:'star',speed:200,size:7,life:.6,gravity:200});
        },
        race(){ this.phase = 'luces'; this.t = 0; h.sfx('click'); this.setup() },
        pedal(){
          const o = this.me; if (this.phase==='luces'){ if (this.lt < .55) return; return this.foul() }
          if (this.phase!=='carrera') return; if (!this.gone){ this.launch(); return }
          if (o.sh > 0 || o.g >= VG.length-1 || o.x < 1.5) return; const r = rpm(o), [a,b] = this.zone(); let q;
          if (r >= a && r <= b){ q = '¡Perfecto!'; this.perf++; o.v += .55; o.sh = .05; this.score += 60; this.kick = 1; h.sfx('coin',{pitch:.8+this.perf*.1}); h.noise({f:900,to:300,d:.16,v:.25}); if (this.perf>=4) h.trophy('fino') }
          else if (r < a){ q = r < a-.16 ? 'Muy pronto' : 'Un poco pronto'; o.sh = this.M.sh; this.bad++; h.sfx('hit',{pitch:.8}) } else { q = 'Tarde'; o.sh = this.M.sh*.8; this.bad++; h.sfx('hit',{pitch:1.1}) }
          o.g++; this.say(q,q==='¡Perfecto!'?'#b9ff8a':'#ffd98a'); this.nextShift(); h.buzz(15);
        },
        say(s,k){ this.msg = {s,k,t:.8} },
        launch(){
          const o = this.me, r = this.raceT; this.gone = true; this.reac = r; this.kick = 1; const good = r < .25; o.v = good ? 2.6 : r < .45 ? 1.5 : .6; this.say(good?'¡Salida perfecta!':r < .45?'Buena salida':'Saliste tarde',good?'#b9ff8a':'#ffd98a'); this.score += good ? 150 : r < .45 ? 60 : 0; if (good) h.trophy('reflejos'); h.noise({f:1500,to:500,d:.5,v:.28}); h.tone({f:70,to:190,d:.5,w:'sawtooth',v:.12,lp:900}); fx.shake(4); h.buzz(30);
        },
        foul(){
          this.fouls++; h.sfx('error'); fx.shake(6); fx.flash('#ff5a46',.35); if (this.fouls >= (this.level < 3 ? 3 : 2)){ this.lost('Salida nula', 'Te has adelantado al semáforo demasiadas veces. Espera al verde.'); return }
          this.phase = 'nula'; this.lt = 0; this.foulT = 1.5;
        },
        turbo(){ if (this.phase!=='carrera' || !this.gone || this.nos <= 0 || this.me.x > DIST) return; this.nos = 0; this.me.nos = this.M.nosT; h.sfx('laser',{pitch:.45}); h.noise({f:300,to:3200,d:.8,v:.3}); fx.shake(5); h.buzz(40); this.say('¡Turbo!','#8af0ff') },

        /* ----- Carrera ----- */
        update(dt){
          this.t += dt; this.buyT = Math.max(0,this.buyT-dt); this.nope = Math.max(0,this.nope-dt); this.tickFx(dt); if (this.phase==='garaje') return;
          if (this.phase==='nula'){ if ((this.foulT -= dt) <= 0){ this.phase = 'luces'; this.setup() } return }
          if (this.phase==='luces'){ const a = this.lamps(); this.lt += dt; const b = this.lamps(); if (b > a) h.tone({f:b===4?880:440,d:b===4?.4:.12,w:'square',v:.1}); if (this.lt >= this.go){ this.phase = 'carrera'; this.raceT = 0 } this.engine(dt); return }
          this.raceT += dt; if (!this.gone && this.raceT > 3) this.launch(); if (this.gone) rodar(this.me,dt); this.engine(dt);
          const o = this.ri; if (!this.riGone && this.raceT > this.riR){ this.riGone = true; o.v = 1.5 } if (this.riGone){ const r = rodar(o,dt); if (r >= o.at && o.g < VG.length-1 && o.sh <= 0){ o.g++; o.sh = .15; this.nextShift() } if (this.riN && o.g >= 2 && this.level > 2){ this.riN = 0; o.nos = .9+Math.min(.5,this.level*.05) } }
          if (o.x >= DIST && !this.riT) this.riT = this.raceT; else if (o.x < DIST) this.riT = 0;
          if (this.me.x >= DIST){ if (this.riT) this.lost('Segundo', `${this.R.n} ha llegado ${this.dif(this.raceT-this.riT)} antes. Con lo ganado puedes mejorar el coche.`); else this.won() }
          else if (this.riT && this.raceT-this.riT > 2.5) this.lost('Te han dejado atrás','Cambia cuando la aguja entre en la zona verde.');
        },
        dif(s){ return s.toFixed(2).replace('.',',')+' s' },
        engine(dt){ // zumbido del motor en golpes cortos que siguen a la aguja
          if ((this.back -= dt) > 0) return; this.back = .07; const r = this.needle(); h.tone({f:52+r*120+this.me.g*7,to:56+r*126+this.me.g*7,d:.1,w:'sawtooth',v:.035+.02*r,lp:520+r*500,a:.02});
        },
        tickFx(dt){
          if (this.msg && (this.msg.t -= dt) <= 0) this.msg = null; this.kick = Math.max(0,this.kick-dt*2.6);
          const o = this.me, p = this.pos(o,1); if (this.phase==='carrera' && this.gone){ if (o.x < 26 && h.rnd() < dt*70*(1-o.x/30)) fx.burst(p.x+p.s*18,p.y-4,{n:1,colors:['#ffffff','#e9e0ea'],shape:'dot',speed:70,size:24,life:.7,gravity:-40,angle:Math.PI,spread:.9}); if (o.nos > 0) fx.burst(p.x-4,p.y-p.s*7,{n:1,colors:['#8af0ff','#ffffff','#3fa9f5'],shape:'dot',speed:160,size:15,life:.25,gravity:0,angle:Math.PI,spread:.4}); else if (this.kick > .7 && h.rnd() < dt*60) fx.burst(p.x-2,p.y-p.s*7,{n:2,colors:['#ff8a3a','#ffd25a'],shape:'dot',speed:120,size:11,life:.22,gravity:0,angle:Math.PI,spread:.5}) }
        },
        prize(win){ const l = this.level; return Math.round((win ? 170+l*45+this.perf*20+(this.reac < .25 ? 40 : 0) : 70+l*22+this.perf*10)/5)*5 },
        pay(win){ const n = this.prize(win); this.cash += n; h.save('dinero',this.cash); return n },
        won(){
          const n = this.pay(true), o = this.ri, gap = Math.max(0,(DIST-o.x)/Math.max(8,o.v)); this.res = 1; this.score = Math.round(this.score+300+this.level*50+Math.min(300,gap*200)); h.trophy('primera'); if (this.level===10) h.trophy('cero');
          for (let i=0;i<3;i++) fx.burst(this.W*(.2+i*.3),this.H*.2,{n:18,colors:['#18bfa0','#ffc93c','#f0709a','#fff6e6'],shape:'confetti',speed:260,size:10,life:1.6,gravity:240}); fx.flash('#ffffff',.4);
          h.win({title:'¡Ganas la carrera!', text:`${this.R.n} se queda a ${this.dif(gap)}.`, stats:[['Tiempo',this.dif(this.raceT)],['Salida',this.dif(this.reac)],['Cambios perfectos',this.perf],['Premio','+'+eur(n)],['En caja',eur(this.cash)]]});
        },
        lost(title,txt){ const foul = !this.gone, n = foul ? 0 : this.pay(false); this.res = 2; this.score = Math.round(this.score); h.sfx('lose'); h.over({title, text:txt, stats:foul ? [['Salidas nulas',this.fouls]] : [['Salida',this.dif(this.reac)],['Cambios perfectos',this.perf],['Premio','+'+eur(n)],['En caja',eur(this.cash)]]}) },
        after(dt){ this.t += dt; this.tickFx(dt); if (this.gone){ this.chute = Math.min(1,this.chute+dt*2.5); this.raceT += dt; for (const o of [this.me,this.ri]){ if (o===this.ri && o.x < DIST && this.riGone){ const r = rodar(o,dt); if (r >= o.at && o.g < 5) o.g++ } else { o.nos = 0; o.v = Math.max(0,o.v-(o===this.me?19:13)*dt); o.x += o.v*dt; o.a = -8 } } } },
        needle(){ const o = this.me; if (this.phase==='garaje') return 0; if (!this.gone) return .3+.16*Math.abs(Math.sin(this.t*5.2))+.05*Math.sin(this.t*31); if (o.sh > 0) return lerp(rpm(o),.6,.35); const r = rpm(o); return r > 1 ? 1+Math.sin(this.t*70)*.025 : r },
        lamps(){ return this.lt < .5 ? 0 : this.lt < .85 ? 1 : this.lt < 1.2 ? 2 : this.lt < this.go ? 3 : 4 },
        hud(){ return [{k:'Dinero',v:eur(this.cash)},{k:'Tiempo',v:(this.phase==='carrera'?this.raceT:0).toFixed(1).replace('.',',')+' s'}] },
        bot(){
          if (this.phase==='garaje') return this.race(); if (this.phase!=='carrera') return; const o = this.me; if (!this.gone){ if (this.raceT > this.botR) h.press('action'); return }
          if (rpm(o) >= this.botAt && o.sh <= 0) h.press('action'); if (this.nos && o.g===2 && o.sh <= 0 && rpm(o) > .72) h.press('up');
        },

        /* ================= DIBUJO ================= */
        geo(){ const W = this.W, H = this.H, P = H > W*1.05, rd = P ? 150 : 112, y = P ? H*.47 : 190; return {P, y, rd, s:P?.94:1, hor:y-(P?26:22)} },
        pos(o,mine){ const g = this.geo(), base = this.W*(g.P?.1:.16)+(this.gone?Math.min(1,this.me.v/45)*this.W*(g.P?.08:.1):0), s = g.s*(mine?1.08:.93); return {x:base+(o.x-this.me.x)*PX*s, y:g.y+g.rd*(mine?.82:.33), s, base} },
        nosBtn(){ const P = this.H > this.W*1.05; return P ? {x:this.W-62, y:this.H-62, r:44} : {x:this.W-58, y:this.H-50, r:36} },
        draw(c){ if (this.phase==='garaje') return this.garage(c); this.scene(c); fx.draw(c); this.panel(c); this.top(c) },
        layer(c,key,k,par,base,paint){ const P = 960, off = ((this.gx*par)%P+P)%P; for (let x=-Math.round(off);x<this.W;x+=P) sprite(c,`ac-${key}-${this.P.id}`,P+2,150,q => paint(q,P,k),x,base-120) },
        scene(c){
          const W = this.W, H = this.H, Z = this.P, g = this.geo(); this.gx = this.me.x*PX-this.kick*0; const wx = this.gx;
          sprite(c,`ac-cielo-${Z.id}-${W}-${H}`,W,H,q => { q.fillStyle = vgrad(q,0,g.hor,...Z.sky); q.fillRect(0,0,W,H); const r = g.P?44:30, x = W*.7, y = g.hor*(g.P?.42:.45); dot(q,x,y,r*2,alpha(Z.sun,.16)); dot(q,x,y,r*1.45,alpha(Z.sun,.3)); dot(q,x,y,r,Z.sun); if (Z.night){ const R = rng(3); for (let i=0;i<50;i++) dot(q,R()*W,R()*g.hor*.7,.6+R(),'rgba(255,240,210,.8)') } });
          for (let i=0;i<4;i++){ const w = 86+i*20, x = ((i*233+this.t*(3+i*2)-wx*.012*(i+1))%(W+240)+W+240)%(W+240)-130; sprite(c,'ac-nube'+i+Z.id,w,38,q => { q.fillStyle = Z.night?'rgba(130,110,170,.4)':alpha(lighten(Z.sky[2],.5),.8); q.beginPath(); for (const [a,b,r] of [[.17,28,9],[.4,20,15],[.62,17,16],[.83,27,10]]){ q.moveTo(w*a+r,b); q.arc(w*a,b,r,0,TAU) } q.rect(w*.17,27,w*.66,10); q.fill() },x,g.hor*(.1+i*.13)) }
          this.layer(c,'lejos',Z.far,.04,g.hor,(q,P,k) => { q.fillStyle = k; q.beginPath(); q.moveTo(0,150); for (let x=0;x<=P+4;x+=8){ const u = x/P*TAU; q.lineTo(x,Z.id==='nieve'||Z.id==='salar' ? 78-Math.abs(Math.sin(u*2.5))*52-Math.abs(Math.sin(u*5.5))*10 : 84-Math.sin(u*2)*20-Math.sin(u*5)*8) } q.lineTo(P+4,150); q.fill() });
          this.layer(c,'medio',Z.mid,.1,g.hor,(q,P,k) => { q.fillStyle = k; if (Z.id==='puerto'||Z.id==='feria'){ const R = rng(9); for (let x=0;x<P-20;){ const w = 26+R()*44, t = 30+R()*56; q.fillStyle = k; q.fillRect(x,120-t,w,50); q.fillStyle = alpha('#ffe2a0',.6); for (let i=6;i<w-6;i+=9) for (let j=7;j<t-6;j+=11) if (R()<.4) q.fillRect(x+i,120-t+j,4,5); x += w+4+R()*16 } q.fillStyle = k; q.fillRect(0,112,P+2,40) } else { q.beginPath(); q.moveTo(0,150); for (let x=0;x<=P+4;x+=8){ const u = x/P*TAU; q.lineTo(x,102-Math.sin(u*3+1)*9-Math.sin(u*7)*4) } q.lineTo(P+4,150); q.fill() } });
          // suelo, público y carteles
          c.fillStyle = Z.land; c.fillRect(0,g.hor,W,H-g.hor); c.fillStyle = Z.land2; for (let i=0;i<9;i++){ const x = ((i*173-wx*.72)%(W+200)+W+200)%(W+200)-100; c.beginPath(); c.ellipse(x,g.hor+9+(i%3)*5,44+i%4*12,2.6,0,0,TAU); c.fill() }
          const sp = 190, pk = .8; for (let i=Math.floor(wx*pk/sp)-1;i*sp-wx*pk<W+80;i++){ const k = Z.props[((i%5)+5)%5], x = i*sp-wx*pk+40, s = (g.P?.92:.78), hop = k==='publico' && this.phase==='carrera' ? Math.abs(Math.sin(this.t*7+i))*4 : 0; c.save(); c.translate(x,g.y+4-hop); c.scale(s,s); sprite(c,`ac-p-${k}-${Z.id}`,160,150,q => PROP[k](q,Z),-80,-140); c.restore() }
          // pista
          const y = g.y, rd = g.rd; box(c,0,y-3,W,rd+16,0,darken(Z.road,.3)); box(c,0,y+4,W,rd,0,Z.road); box(c,0,y+4,W,5,0,lighten(Z.road,.14)); const strip = (yy,hh,gap,len,k) => { for (let x=-((wx*1)%gap+gap)%gap;x<W;x+=gap) c.fillRect(x,yy,len,hh) }; c.fillStyle = Z.line; strip(y+4+rd*.44,4,78,44); c.fillStyle = alpha('#1c1926',.13); for (const v of [.24,.31,.7,.79]) c.fillRect(0,y+rd*v,W,4);
          for (let x=-((wx)%40+40)%40-40,i=Math.floor(wx/40)-1;x<W;x+=40,i++) box(c,x,y-7,40,8,0,i%2?'#fff6e6':'#e0563f');
          const X = m => this.pos({x:m},1).base+(m-this.me.x)*PX; for (const m of [0,DIST]){ const x = X(m)+(m?0:104); if (x > -30 && x < W+30) for (let i=0;i<2;i++) for (let j=0;j<10;j++) box(c,x+i*10-j*1.2,y+6+j*(rd-4)/10,10,(rd-4)/10+.4,0,(i+j)%2?'#23202f':'#fff6e6') }
          for (let m=50;m<DIST;m+=50){ const x = X(m); if (x > -60 && x < W+60){ box(c,x-3,y-58,6,56,2,'#4a4356'); box(c,x-27,y-78,54,26,6,'#23202f'); box(c,x-27,y-80,54,26,6,'#ffc93c'); text(c,m+' m',x,y-66,{size:13,color:'#23202f'}) } }
          const fx0 = X(DIST); if (fx0 > -200 && fx0 < W+200){ box(c,fx0-6,y-112,10,110,3,'#fff6e6'); box(c,fx0-74,y-134,150,36,8,'#0d7f6b'); box(c,fx0-74,y-138,150,36,8,'#18bfa0'); text(c,'META',fx0,y-119,{size:20,color:'#fff6e6'}) }
          this.racer(c,this.ri,0); this.tree(c,X(0)+(g.P?186:176),y); this.racer(c,this.me,1);
          const f = y+rd+13; box(c,0,f-6,W,6,0,'#e9e2d6'); box(c,0,f,W,7,0,'#a59db0'); for (let x=-((wx*1.25)%90+90)%90;x<W;x+=90) box(c,x,f-8,7,24,2,'#7b7389');
          const v = this.me.v; if (v > 26 && !this.res){ c.fillStyle = 'rgba(255,255,255,.4)'; for (let i=0;i<9;i++){ const l = (v-20)*3.2*(1+(i%3)*.4), x = W+200-((this.t*v*(26+i*5)+i*197)%(W+500)); c.fillRect(x,y-90+((i*67)%Math.round(rd+130)),l,2) } }
        },
        racer(c,o,mine){
          const p = this.pos(o,mine), kind = mine?'rayo':this.R.k, col = mine?'#18bfa0':this.R.col; if (p.x < -140*p.s || p.x > this.W+60) return; const run = mine?this.gone:this.riGone, idle = run ? 0 : Math.sin(this.t*48)*.5, sq = clamp(o.a*.0045,-.035,.07)+(mine?this.kick*.03:0);
          if (mine && this.chute > 0 && this.res===1){ const k = ease.out(this.chute), x = p.x-70*k, y = p.y-26*p.s+Math.sin(this.t*9)*4; c.strokeStyle = '#fff6e6'; c.lineWidth = 1.6; c.beginPath(); for (const d of [-20,-7,7,20]){ c.moveTo(p.x+4,p.y-20*p.s); c.lineTo(x,y+d*k) } c.stroke(); c.save(); c.translate(x,y); c.scale(k,k); for (let i=0;i<4;i++){ c.beginPath(); c.moveTo(4,-24+i*12); c.quadraticCurveTo(-34,-24+i*12+(i-1.5)*3,-36+Math.abs(i-1.5)*6,-12+i*12-6); c.quadraticCurveTo(-30,-12+i*12,4,-12+i*12); c.closePath(); c.fillStyle = i%2?'#fff6e6':'#f0623f'; c.fill() } c.restore() }
          drawCar(c,kind,col,p.x,p.y+idle,p.s,o.x*1.9,sq,mine?this.m:null,mine?PARTS.map(q => this.m[q.id]).join(''):'');
          if (!mine && this.phase!=='carrera'){ const w = Math.max(this.R.n.length*8.4+26,110), x = p.x+52*p.s; box(c,x-w/2,p.y-94*p.s,w,24,12,'#23202f'); text(c,this.R.n,x,p.y-94*p.s+12.5,{size:12,color:'#fff6e6',max:w-16}); poly(c,[[x-6,p.y-94*p.s+23],[x+6,p.y-94*p.s+23],[x,p.y-94*p.s+31]],'#23202f') }
        },
        tree(c,x,y){ // semáforo de salida
          if (x < -40 || x > this.W+40) return; const n = this.phase==='nula' ? -1 : this.phase==='luces' ? this.lamps() : 4, g = this.geo(), s = g.P?1.05:.9; c.save(); c.translate(x,y+g.rd*.52); c.scale(s,s); box(c,-4,-34,8,36,2,'#4a4356'); box(c,-15,-3,30,7,3,'#23202f'); box(c,-19,-146,38,116,12,'#15131f'); box(c,-19,-149,38,116,12,'#2f2b40');
          for (let i=0;i<4;i++){ const Y = -133+i*28, on = i < 3 ? n > i && n < 4 : n===4, k = n < 0 ? '#ff4b3a' : i < 3 ? '#ffb52e' : '#6be06a', lit = on || n < 0; if (lit) dot(c,0,Y,19,alpha(k,.3)); dot(c,0,Y,12,'#15131f'); dot(c,0,Y,10.5,lit?k:'#4b4560'); if (lit) dot(c,-3.4,Y-3.6,3,'rgba(255,255,255,.75)') } c.restore();
        },
        panel(c){
          const W = this.W, H = this.H, g = this.geo(), P = g.P, o = this.me, top = g.y+g.rd+20; c.fillStyle = '#2f2b40'; c.fillRect(0,top,W,H-top); c.fillStyle = '#443e5a'; c.fillRect(0,top,W,5); c.fillStyle = '#15131f'; c.fillRect(0,top+5,W,3);
          // cuentarrevoluciones: aro ancho con la zona verde
          const room = H-top, R = P ? Math.min(112,room*.5) : 96, cx = P ? W*(room<190?.47:.4) : W/2, cy = P ? Math.min(H-R*.72-14,top+room*.5+R*.3) : H-16, a0 = P?Math.PI*.86:Math.PI*1.04, a1 = P?Math.PI*2.14:Math.PI*1.96, at = r => lerp(a0,a1,clamp(r/1.08,0,1)), [z0,z1] = this.zone(), r = this.needle(), hot = this.gone && r >= z0 && r <= z1 && o.g < 5; c.save(); if (!P){ c.beginPath(); c.rect(0,top-70,W,H-top+70); c.clip() }
          dot(c,cx,cy+4,R+15,'#15131f'); dot(c,cx,cy,R+13,'#5b5474'); dot(c,cx,cy,R+8,'#1f1c2c'); const arc = (r0,r1,k,w,rad=R-8) => { c.beginPath(); c.arc(cx,cy,rad,at(r0),at(r1)); c.lineWidth = w; c.strokeStyle = k; c.lineCap = 'butt'; c.stroke() };
          arc(0,1.08,'#3b3652',18); arc(0,Math.min(r,1.08),hot?'#6be06a':r > z1?'#ff4b3a':'#ffc93c',6,R-24); arc(z0,z1,hot?'#8dff7c':'#38b35a',20+(hot?6:0)); arc(z1,1.08,'#e0402f',18);
          for (let i=0;i<=8;i++){ const a = at(i/8), q = R-34; if (i < 8 || P){ text(c,String(i),cx+Math.cos(a)*(q-8),cy+Math.sin(a)*(q-8),{size:P?14:12,color:'#cfc8e0'}) } }
          const a = at(r); c.save(); c.translate(cx,cy); c.rotate(a); poly(c,[[-14,-4],[R-12,-1.4],[R-12,1.4],[-14,4]],'#ff5a46'); c.restore(); dot(c,cx,cy,P?34:29,'#15131f'); dot(c,cx,cy-1,P?31:26,'#443e5a'); text(c,this.gone?String(o.g+1):'N',cx,cy-(P?0:4),{size:P?32:25,color:hot?'#8dff7c':'#fff6e6'}); c.restore();
          if (P) text(c,'marcha',cx,cy+R*.62,{size:13,color:'#cfc8e0',body:true});
          // velocidad
          const kmh = Math.round(o.v*3.6), sx = P ? 18 : Math.min(26,W*.05), sy = P ? top+34 : top+38; text(c,String(kmh),sx,sy,{size:P?30:28,align:'left',color:'#fff6e6'}); text(c,'km/h',sx+1,sy+22,{size:13,align:'left',color:'#cfc8e0',body:true});
          // botón de turbo
          const b = this.nosBtn(), on = this.nos > 0, use = o.nos > 0, pul = on && this.gone && o.g > 0 ? 1+Math.sin(this.t*8)*.03 : 1; c.save(); c.translate(b.x,b.y); c.scale(pul,pul); dot(c,0,5,b.r,'#15131f'); dot(c,0,use?4:0,b.r,on||use?'#2796d8':'#5b5474'); dot(c,0,use?3:-1,b.r-5,on||use?'#4fc0f5':'#6d6688'); c.translate(0,use?3:-4); const m = b.r/40; c.scale(m,m); poly(c,[[5,-24],[-14,4],[-2,4],[-6,22],[14,-6],[2,-6]],on||use?'#ffffff':'#9a93b0'); c.restore(); if (use){ c.beginPath(); c.arc(b.x,b.y,b.r+4,-Math.PI/2,-Math.PI/2+TAU*o.nos/this.M.nosT); c.lineWidth = 5; c.strokeStyle = '#ffffff'; c.stroke() }
          text(c,'Turbo',b.x,b.y+b.r*.62,{size:12,color:on||use?'#ffffff':'#b8b0cc'});
          const tip = this.phase==='luces' ? 'Espera al verde' : this.phase==='nula' ? '' : !this.gone ? '¡Ya! Sal' : hot ? '¡Cambia!' : ''; if (tip) text(c,tip,W/2+(P?0:20),g.y+g.rd-(P?6:36),{size:P?19:17,color:hot||!this.gone&&this.phase==='carrera'?'#b9ff8a':'#fff6e6',stroke:'#23202f',sw:6});
        },
        top(c){ // recorrido con los dos coches y avisos
          const W = this.W, w = Math.min(340,W-48), x = (W-w)/2, y = 22; box(c,x-14,y-13,w+28,30,15,'rgba(35,32,47,.78)'); box(c,x,y,w,4,2,'#6d6688'); for (let i=0;i<4;i++) box(c,x+w+(i%2)*4-4,y-6+i*4,4,4,0,'#fff6e6'); const u = o => x+clamp(o.x/DIST,0,1)*w; box(c,u(this.ri)-9,y-9,18,9,4,this.R.col); box(c,u(this.ri)-9,y-9,18,9,4,this.R.col==='#2d3140'?'#8a90a8':this.R.col); box(c,u(this.me)-10,y+3,20,10,4,'#18bfa0'); box(c,u(this.me)-4,y+5,7,4,2,'#fff6e6');
          if (this.msg){ const k = 1-this.msg.t/.8, s = k < .18 ? ease.back(k/.18) : 1; text(c,this.msg.s,W/2,72,{size:(W < 460 ? 22 : 25)*Math.max(.1,s),color:this.msg.k,stroke:'#23202f',sw:7,alpha:clamp(this.msg.t*4,0,1)}) }
          if (this.phase==='nula'){ text(c,'¡Salida nula!',W/2,78,{size:27,color:'#ffb4a6',stroke:'#23202f',sw:7}); text(c,'Se repite: espera al verde',W/2,106,{size:14,color:'#fff6e6',stroke:'#23202f',sw:5}) }
        },

        /* ----- Garaje ----- */
        cards(){
          const W = this.W, H = this.H, P = H > W*1.05, L = []; const cw = P ? (W-44)/2 : Math.min(172,W*.27), ch = P ? clamp((H*.5-90)/2,92,128) : 98, x0 = P ? 16 : W-cw*2-30, y0 = P ? H-ch*2-108 : 62; for (let i=0;i<4;i++) L.push({x:x0+(i%2)*(cw+12), y:y0+(i>>1)*(ch+12), w:cw, h:ch}); L.push(P ? {x:16, y:H-78, w:W-32, h:60} : {x:x0, y:H-98, w:cw*2+12, h:56}); return L;
        },
        garage(c){
          const W = this.W, H = this.H, P = H > W*1.05, L = this.cards(), fl = P ? L[0].y-34 : H*.76; sprite(c,`ac-garaje-${W}-${H}`,W,H,q => {
            q.fillStyle = '#5a4b70'; q.fillRect(0,0,W,H); for (let x=0;x<W;x+=44) box(q,x,0,3,fl,0,'#524466'); box(q,0,0,W,40,0,'#483b5c'); box(q,0,fl,W,H-fl,0,'#8a7a92'); box(q,0,fl,W,8,0,'#a392aa'); q.fillStyle = 'rgba(60,45,75,.16)'; for (let x=-H;x<W;x+=60) poly(q,[[x,H],[x+26,H],[x+26+(H-fl)*.6,fl+8],[x+(H-fl)*.6,fl+8]]), q.fill();
            const ww = P ? W-60 : L[0].x-60, by = P ? Math.max(64,fl-230) : 78; box(q,28,by,Math.max(120,ww*.6),58,6,'#3b3050'); for (let i=0;i<5;i++){ const x = 42+i*(Math.max(120,ww*.6)-28)/5; q.strokeStyle = ['#ffc93c','#e9e2d6','#f0623f','#e9e2d6','#18bfa0'][i]; q.lineWidth = 6; q.lineCap = 'round'; q.beginPath(); q.moveTo(x+6,by+14); q.lineTo(x+6,by+40); q.stroke(); if (i%2) dot(q,x+6,by+13,7,'#e9e2d6'); else box(q,x-1,by+8,14,9,3,'#e9e2d6') }
            for (let i=0;i<3;i++){ dot(q,P?W-52:28+ww*.82,fl-14-i*20,2,'#23202f'); box(q,(P?W-82:ww*.82),fl-18-i*19,56,18,8,'#23202f'); box(q,(P?W-82:ww*.82)+5,fl-15-i*19,46,4,2,'#4a4356') } box(q,16,fl-46,44,48,4,'#c4432f'); box(q,16,fl-46,44,6,3,'#f0623f'); for (let i=0;i<3;i++) box(q,22,fl-34+i*12,32,4,2,'#f7b9a4') });
          const cx = P ? W/2 : L[0].x/2, s = P ? Math.min(2.5,(W-80)/108,(fl-52)/58) : Math.min(2.4,(L[0].x-36)/108), y = fl+(P?14:26); c.fillStyle = 'rgba(255,240,200,.16)'; poly(c,[[cx-22,40],[cx+22,40],[cx+70*s,y+8],[cx-70*s,y+8]]); c.fill(); box(c,cx-26,36,52,10,4,'#23202f'); box(c,cx-20,43,40,5,2,'#fff3c4');
          box(c,cx-58*s,y,116*s,9,4,'#3b3050'); box(c,cx-58*s,y-4,116*s,8,4,'#ffc93c'); drawCar(c,'rayo','#18bfa0',cx-50*s,y-4-(this.buyT>0?Math.sin(this.buyT/.6*Math.PI)*12:0),s,0,0,this.m,PARTS.map(p => this.m[p.id]).join(''));
          text(c,'Tu garaje',P?18:cx,24,{size:19,color:'#fff6e6',align:P?'left':'center'}); const mw = eur(this.cash).length*10+34, mx = W-mw/2-18, my = P ? 24 : 32; box(c,mx-mw/2,my-15,mw,30,15,'#23202f'); text(c,eur(this.cash),mx,my+.5,{size:16,color:'#ffc93c'});
          PARTS.forEach((p,i) => { const b = L[i], n = this.m[p.id], full = n >= 5, can = !full && this.cash >= COST[n], hi = this.sel===i || this.hover===i, sh = this.nope > 0 && this.nopeI===i ? Math.sin(this.nope*50)*5 : 0, k = this.buyT > 0 && this.buyI===i ? 1+Math.sin(this.buyT/.6*Math.PI)*.05 : 1; c.save(); c.translate(b.x+b.w/2+sh,b.y+b.h/2); c.scale(k,k); c.translate(-b.w/2,-b.h/2); if (hi) box(c,-4,-4,b.w+8,b.h+12,16,'#ffc93c'); box(c,0,4,b.w,b.h,13,'#23202f'); box(c,0,0,b.w,b.h,13,can?'#fff6e6':'#cdc3d2');
            this.icon(c,p.id,26,27); text(c,p.n,48,20,{size:14,align:'left',color:'#23202f',max:b.w-54}); text(c,p.d,48,37,{size:12,align:'left',color:'#5b5069',body:true,weight:700,max:b.w-54}); const pw = (b.w-28)/5; for (let j=0;j<5;j++) box(c,12+j*(pw+1),b.h*.5+3,pw-3,8,4,j < n ? '#18bfa0' : 'rgba(35,32,47,.2)'); box(c,10,b.h-31,b.w-20,24,9,full?'#8a7f96':can?'#18bfa0':'#a79bb0'); text(c,full?'Al máximo':eur(COST[n]),b.w/2,b.h-18.5,{size:13,color:full||can?'#ffffff':'#574c63'}); c.restore() });
          const b = L[4], hi = this.sel===4||this.hover===4; if (hi) box(c,b.x-4,b.y-4,b.w+8,b.h+13,19,'#fff6e6'); box(c,b.x,b.y+5,b.w,b.h,16,'#9c6b00'); box(c,b.x,b.y,b.w,b.h,16,'#ffc93c'); text(c,'¡A correr!',b.x+b.w/2,b.y+b.h*.38,{size:18,color:'#23202f'}); text(c,'Rival: '+this.R.n,b.x+b.w/2,b.y+b.h*.73,{size:13,color:'#5a4300',body:true,weight:800});
        },
        icon(c,id,x,y){ sprite(c,'ac-i-'+id,44,44,q => { q.translate(22,22); if (id==='motor'){ box(q,-14,-7,28,20,4,'#4a4356'); box(q,-14,-9,28,18,4,'#8a819c'); for (let i=0;i<3;i++) box(q,-11+i*8,-16,6,9,2,'#f0623f'); box(q,14,-3,5,8,2,'#4a4356'); box(q,-19,-3,5,8,2,'#4a4356'); box(q,-9,-4,18,3,1.5,'#c9c1d6') } if (id==='ruedas'){ dot(q,0,0,17,'#23202f'); dot(q,0,0,11,'#ffc93c'); dot(q,0,0,8.4,'#6a6478'); for (let i=0;i<5;i++){ q.rotate(TAU/5); box(q,-1.7,-10,3.4,10,1,'#ffc93c') } dot(q,0,0,3.4,'#23202f') } if (id==='cambio'){ box(q,-16,6,32,9,4,'#4a4356'); box(q,-2.4,-8,4.8,16,2,'#8a819c'); dot(q,0,-10,7.6,'#c4432f'); dot(q,-1,-11,6.6,'#f0623f'); dot(q,-3,-13,2,'#ffd0c0') } if (id==='turbo'){ q.save(); q.rotate(.5); box(q,-8,-10,16,28,7,'#1f78b0'); box(q,-8,-11,15,27,7,'#4fc0f5'); box(q,-3.5,-18,7,8,2,'#4a4356'); box(q,-8,-1,15,8,0,'#fff6e6'); q.restore() } },x-22,y-22) }
      };
    }
  });
})();
