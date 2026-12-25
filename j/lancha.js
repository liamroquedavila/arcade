/* Lancha rápida: carrera lateral por el río. x = avance, D = profundidad (0 orilla lejana, 1 orilla cercana), z = altura. */
(() => {
  const {clamp, lerp, ease, mix, lighten, darken, alpha, text, box, dot, poly, vgrad, sprite, TAU} = Arcade;
  const ell = (c,x,y,rx,ry,f,rot=0) => { c.beginPath(); c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),rot,0,TAU); c.fillStyle = f; c.fill() };
  const line = (c,pts,w,col) => { c.beginPath(); pts.forEach((p,i) => i ? c.lineTo(p[0],p[1]) : c.moveTo(p[0],p[1])); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke() };
  const hash = n => { const s = Math.sin(n*127.1+311.7)*43758.5453; return s-Math.floor(s) };
  const TILE = 960, G = 760;

  const RIOS = [
    {n:'Río de los Juncos', sky:['#6cc5cf','#bfe6cf','#fff2c4'], far:'#9ccdb8', mid:'#6fb08a', bank:['#8cc05a','#5d9a49','#3b7440'], water:['#79d6c0','#2fb0a8','#128089'], foam:'#eafff6', front:['#2f7a45','#1f5a3a']},
    {n:'Delta de los palafitos', sky:['#e8644f','#f79a68','#ffdf9f'], far:'#d98a78', mid:'#a85f6b', bank:['#c98658','#96584a','#6b3b40'], water:['#ffc08a','#d9776c','#8f4a63'], foam:'#fff1dc', front:['#5a2f42','#402136']},
    {n:'Garganta de basalto', sky:['#8fbfd0','#cfe4e0','#f4f2de'], far:'#a5bcc4', mid:'#76909e', bank:['#8c9aa3','#5d6d7a','#414f5e'], water:['#a6dbe2','#4b9fbd','#23668c'], foam:'#ffffff', front:['#37485a','#263545']},
    {n:'Manglar de las luciérnagas', sky:['#0f2f3a','#1f5d58','#86ab63'], far:'#2f6b60', mid:'#214f4c', bank:['#3f7a4e','#285a45','#183f3a'], water:['#5fae8a','#24756e','#0f4650'], foam:'#d5f5d8', front:['#12322f','#0b2427'], night:1}
  ];
  const rio = n => RIOS[(n-1)%RIOS.length], cruise = L => Math.min(395, 292+L*9), lenOf = L => Math.min(15500, 8400+L*560);
  const RIVALES = [
    {n:'Berta', hull:['#ffe08a','#f2b21f','#b57a10'], fur:['#c9ced6','#8f97a5'], ear:'r'}, {n:'Chispa', hull:['#a5d8ff','#3f8fe0','#255fa3'], fur:['#f2a15a','#c46a2a'], ear:'p'},
    {n:'Don Ramón', hull:['#d5f09a','#86bf3a','#557f22'], fur:['#8a6a5a','#5e453b'], ear:'r'}, {n:'Perla', hull:['#f5c2e8','#d06bbb','#91407f'], fur:['#fff3e6','#dccabb'], ear:'l'}];
  const YO = {hull:['#ff9a7a','#ee4b32','#a92a22'], fur:['#a9754f','#7a4e36'], ear:'s'};

  /* ---------- Lanchas (morro a la derecha, línea de flotación en y=0) ---------- */
  function boat(c, k, o){
    const [a,b,d] = k.hull, t = o.t;
    // motor
    box(c,-52,-22,13,22,4,'#39424f'); box(c,-52,-23,8,20,4,'#5a6675'); box(c,-49,-2,6,12,2,'#2a313c');
    // casco
    c.beginPath(); c.moveTo(-45,-17); c.lineTo(20,-19); c.quadraticCurveTo(44,-20,60,-27); c.quadraticCurveTo(50,-4,28,7); c.lineTo(-38,7); c.quadraticCurveTo(-46,0,-45,-17); c.closePath(); c.fillStyle = b; c.fill();
    c.beginPath(); c.moveTo(-44,-4); c.lineTo(48,-10); c.quadraticCurveTo(40,2,28,7); c.lineTo(-38,7); c.quadraticCurveTo(-43,3,-44,-4); c.fillStyle = d; c.fill();
    c.beginPath(); c.moveTo(-45,-17); c.lineTo(20,-19); c.quadraticCurveTo(44,-20,60,-27); c.quadraticCurveTo(57,-20,53,-15); c.quadraticCurveTo(38,-13,20,-13); c.lineTo(-45,-11); c.fillStyle = a; c.fill();
    c.beginPath(); c.moveTo(-44,-6); c.lineTo(10,-8); c.lineTo(20,-4); c.lineTo(-42,-1); c.fillStyle = '#fff6e6'; c.fill();
    // asiento, parabrisas y piloto
    box(c,-32,-30,10,15,4,d); const [f,g] = k.fur, bob = Math.sin(t*14)*.6, look = o.air ? -.12 : 0;
    c.save(); c.translate(-8,-18+bob); if (k.ear==='s'){ c.save(); c.translate(-14,-6); c.rotate(.4+Math.sin(t*6)*.15); ell(c,-14,2,16,5,g); c.restore() }
    ell(c,0,-7,12,13,g); ell(c,-2,-8,10,12,f); box(c,-11,-13,21,16,6,k===YO?'#ffcf3e':'#fff1d8'); box(c,3,-13,7,16,4,k===YO?'#d99c16':'#dcc6a4'); line(c,[[4,-9],[17,-8]],6,f); 
    c.translate(2,-25); c.rotate(look);
    if (k.ear==='p') for (const s of [-1,1]) poly(c,[[s*4-3,-8],[s*8-2,-22],[s*10,-6]],s<0?f:g); else if (k.ear==='l') for (const s of [-1,1]) ell(c,s*6-8,-17,4,12,s<0?f:g,-.7); else for (const s of [-1,1]) dot(c,s*9-1,-10,k.ear==='s'?3.8:5,s<0?f:g);
    ell(c,0,0,13.5,12.5,g); ell(c,-1.5,-1,12,11.5,f); ell(c,8,4,7.5,5.6,lighten(f,.45)); ell(c,13.5,1.4,2.8,2.2,'#2a1f26');
    if (o.hit){ line(c,[[2,-4],[7,0]],2,'#2a1f26'); line(c,[[7,-4],[2,0]],2,'#2a1f26'); ell(c,9,7,3,2.4,'#7d2c38') } else { ell(c,5,-2.4,3.6,4.2,'#fff'); ell(c,6.3,-2.2,1.9,2.5,'#2a1f26'); c.beginPath(); c.arc(9,5,3.4,.2,2.4); c.lineWidth = 1.6; c.strokeStyle = '#5b3432'; c.stroke() }
    c.beginPath(); c.moveTo(-14,-3); c.bezierCurveTo(-14,-17,10,-18,12,-6); c.quadraticCurveTo(0,-10,-14,-3); c.fillStyle = b; c.fill(); c.beginPath(); c.moveTo(-14,-3); c.bezierCurveTo(-14,-17,10,-18,12,-6); c.quadraticCurveTo(2,-13,-14,-3); c.fillStyle = a; c.fill(); if (k===YO){ line(c,[[9,-7],[18,-6]],4,d) } c.restore();
    c.beginPath(); c.moveTo(10,-18); c.lineTo(18,-34); c.lineTo(24,-34); c.lineTo(32,-20); c.closePath(); c.fillStyle = alpha('#d8f6ff',.6); c.fill(); line(c,[[10,-18],[18,-34],[24,-34]],2.5,'#fff');
  }
  function rock(c,T,v){ const b = T.bank; ell(c,0,4,44,11,alpha(T.foam,.75)); poly(c,[[-34,4],[-28,-20],[-10,-38+v*8],[14,-32],[30,-12],[36,4]],mix(b[1],'#6d7480',.55)); poly(c,[[14,-32],[30,-12],[36,4],[8,4],[4,-14]],mix(b[2],'#4a505c',.55)); poly(c,[[-28,-20],[-10,-38+v*8],[4,-14],[-14,-10]],mix(b[0],'#9aa3ad',.5)); ell(c,0,6,38,7,T.water[1]); ell(c,-4,4,36,5,alpha(T.foam,.5)) }
  function logArt(c,T){ ell(c,0,5,60,10,alpha(T.foam,.6)); box(c,-52,-18,104,23,11,'#744a36'); box(c,-52,-18,100,13,8,'#a06e4b'); ell(c,48,-7,8,11,'#e0b88a'); ell(c,48,-7,4.5,6.5,'#b98658'); line(c,[[-20,-16],[-28,-32]],7,'#744a36'); ell(c,-30,-35,9,5,'#7fb04a',-.4); for (const x of [-34,2,20]) line(c,[[x,-11],[x+13,-11]],2,'#744a36') }
  function crate(c,T){ ell(c,0,5,30,8,alpha(T.foam,.6)); box(c,-20,-32,40,36,4,'#8b5a35'); box(c,-20,-32,34,30,4,'#c58a52'); line(c,[[-15,-27],[9,-7]],4,'#8b5a35'); line(c,[[9,-27],[-15,-7]],4,'#8b5a35') }
  function rampArt(c,T){ poly(c,[[-60,-14],[52,-62],[52,-14],[52,8],[-60,8]],'#8b5a35'); poly(c,[[-60,8],[52,8],[52,-36],[-60,6]],'#a66c3f'); poly(c,[[-66,-20],[46,-66],[56,-36],[-56,8]],'#ffe1a6'); poly(c,[[-60,-6],[52,-52],[56,-36],[-56,8]],'#efb96b'); for (let i=0;i<3;i++){ const x = -34+i*30, y = -13-i*12.3; line(c,[[x-8,y-8],[x+8,y-7],[x+2,y+7]],5.5,'#ee4b32') } line(c,[[52,-34],[52,6]],7,'#6f4427') }
  function buoy(c,T,on,t){ ell(c,0,4,24,7,alpha(T.foam,.7)); if (!on){ ell(c,0,-2,15,7,'#9aa7ad'); return } const y = Math.sin(t*4)*2; dot(c,0,-46+y,21+Math.sin(t*7)*2,alpha('#fff2a0',.28)); poly(c,[[-17,0],[-9,-26+y],[9,-26+y],[17,0]],'#ffc21f'); poly(c,[[3,0],[2,-26+y],[9,-26+y],[17,0]],'#d98c0c'); poly(c,[[-15,-6],[-12,-15],[12,-15+y*.3],[15,-6]],'#fff7de'); ell(c,0,0,17,5.5,'#ee4b32'); poly(c,[[3,-64+y],[-11,-42+y],[-2,-42+y],[-5,-27+y],[11,-49+y],[2,-49+y],[6,-64+y]],'#e0651a'); poly(c,[[1,-66+y],[-13,-44+y],[-4,-44+y],[-7,-29+y],[9,-51+y],[0,-51+y],[4,-66+y]],'#fff4a8') }
  const ART = {rock:[100,60,rock], log:[140,60,logArt], crate:[70,56,crate], ramp:[150,90,rampArt]};
  function put(c,k,v,i){ const [w,h,f] = ART[k]; sprite(c,`la-${k}-${v}-${i}`,w,h,q => { q.save(); q.translate(w/2,h-16); f(q,RIOS[i],v); q.restore() },-w/2,-h+16) }

  /* ---------- Decorado por capas (azulejos de 960 px que casan) ---------- */
  function farTile(c,T,i){ // base en y=190
    const hill = (y,a,k,p,col) => { c.beginPath(); c.moveTo(0,200); for (let x=0;x<=TILE;x+=12) c.lineTo(x,y-Math.sin(x/TILE*TAU*k+p)*a-Math.sin(x/TILE*TAU*(k*2+1)+p*2)*a*.4); c.lineTo(TILE,200); c.fillStyle = col; c.fill() };
    if (i === 2){ // sierras afiladas con cascadas
      for (let l=0;l<2;l++) for (let j=0;j<(l?6:4);j++){ const n = l?6:4, w = TILE/n*.62, x = (j+.5)*TILE/n+(l?0:40)-20, hh = (l?86:140)+hash(j+l*7)*34, k = l?T.mid:T.far, y = 192; for (const o of [-TILE,0,TILE]){ const X = x+o; if (X+w < 0 || X-w > TILE) continue; poly(c,[[X-w,y],[X-w*.45,y-hh*.55],[X-w*.3,y-hh*.6],[X,y-hh],[X+w*.28,y-hh*.7],[X+w*.5,y-hh*.42],[X+w,y]],k); poly(c,[[X,y-hh],[X+w*.28,y-hh*.7],[X+w*.5,y-hh*.42],[X+w,y],[X+w*.2,y],[X-w*.06,y-hh*.5]],darken(k,.12)); poly(c,[[X,y-hh],[X+w*.17,y-hh*.81],[X+w*.05,y-hh*.74],[X-w*.05,y-hh*.8],[X-w*.17,y-hh*.77]],'#f4fafa') } }
      for (const x of [262,706]){ poly(c,[[x,96],[x+16,96],[x+24,192],[x-6,192]],'#e9f7f8'); poly(c,[[x+10,96],[x+16,96],[x+24,192],[x+14,192]],'#c4e2e8') } return }
    hill(110,26,2,.6,mix(T.far,T.sky[1],.45)); hill(136,18,3,2.2,T.far);
    if (i === 1) for (let j=0;j<7;j++){ const x = 60+j*135; line(c,[[x,190],[x+6,130],[x+2,96]],5,T.mid); for (let k=0;k<6;k++){ const a = Math.PI+k*Math.PI/5; ell(c,x+2+Math.cos(a)*20,96+Math.sin(a)*8,20,5,T.mid,Math.cos(a)*.5) } }
    hill(166,10,4,1,T.mid); for (let j=0;j<24;j++){ const x = 20+j*39, r = 14+hash(j)*14; dot(c,x,168-r*.4,r,j%2?T.mid:mix(T.mid,T.far,.3)) }
  }
  function bankTile(c,T,i){ // orilla lejana: agua en y=170
    const b = T.bank;
    if (i === 0){ for (let j=0;j<9;j++){ const x = 50+j*106, r = 34+hash(j)*18, y = 100+hash(j+4)*14; line(c,[[x,160],[x+4,y]],9,'#6b4a34'); dot(c,x+5,y-6,r,b[2]); dot(c,x-3,y-12,r*.88,b[1]); dot(c,x-r*.3,y-r*.55,r*.42,b[0]) } }
    if (i === 1){ for (let j=0;j<5;j++){ const x = 34+j*190, k = ['#ffd07a','#7fc4b6','#ff9a7c','#fff0d2','#8fb4d8'][j]; for (const q of [8,44,80]) line(c,[[x+q,110],[x+q,182]],5,'#5a3038'); box(c,x-6,104,104,9,2,'#7a4540'); box(c,x+4,54,84,52,3,k); c.fillStyle = darken(k,.2); c.fillRect(x+62,54,26,52); poly(c,[[x-8,58],[x+16,24],[x+76,24],[x+100,58]],'#8c3f42'); poly(c,[[x+64,58],[x+56,24],[x+76,24],[x+100,58]],'#642b36'); box(c,x+16,70,18,36,2,'#7a4540'); box(c,x+42,70,16,16,2,'#ffe9a8'); line(c,[[x+96,104],[x+130,84],[x+176,104]],2,'#5a3038'); for (let q=0;q<4;q++) dot(c,x+112+q*18,98-Math.sin(q/3*3)*8,4.5,q%2?'#ffe08a':'#ff7a5c') } }
    if (i === 2){ for (let j=0;j<12;j++){ const x = j*80, h = 50+hash(j)*70; for (let q=0;q<4;q++){ const hh = h-hash(j*4+q)*26; poly(c,[[x+q*20,176],[x+q*20,176-hh],[x+q*20+10,170-hh],[x+q*20+20,176-hh],[x+q*20+20,176]],q%2?b[1]:b[0]); c.fillStyle = b[2]; c.fillRect(x+q*20+14,176-hh,6,hh) } if (j%3===1 && h < 100) for (let q=0;q<3;q++){ const w = 17-q*4, y = 172-h-q*13; poly(c,[[x+34-w,y],[x+34,y-22],[x+34+w,y]],'#3f7a68'); poly(c,[[x+34,y-22],[x+34+w,y],[x+35,y]],'#2b5b54') } } }
    if (i === 3){ for (let j=0;j<8;j++){ const x = 60+j*118, y = 78+hash(j)*18; for (let q=-3;q<4;q++){ c.beginPath(); c.moveTo(x,y+34); c.quadraticCurveTo(x+q*8,y+56,x+q*15,180); c.lineWidth = 6; c.strokeStyle = q<0?'#5b5043':'#3e3a38'; c.stroke() } line(c,[[x,y+46],[x,y]],15,'#4b443d'); ell(c,x,y-8,62,34,b[2]); ell(c,x-6,y-15,54,28,b[1]); ell(c,x-22,y-24,24,12,b[0]); for (let q=0;q<4;q++) line(c,[[x-40+q*26,y+10],[x-42+q*26,y+34+hash(j+q)*22]],3,b[1]) } }
    c.beginPath(); c.moveTo(0,186); for (let x=0;x<=TILE;x+=16) c.lineTo(x,160-Math.sin(x/TILE*TAU*5)*4-Math.sin(x/TILE*TAU*11)*3); c.lineTo(TILE,186); c.fillStyle = b[1]; c.fill(); c.fillStyle = b[2]; c.fillRect(0,172,TILE,14); for (let x=4;x<TILE;x+=16){ const h = 12+hash(x)*18; if (i !== 2) line(c,[[x,174],[x+(hash(x+1)-.5)*10,174-h]],3,hash(x+2)>.5?b[0]:b[2]) } for (let x=0;x<TILE;x+=40) ell(c,x+20,184,24,4,T.foam);
  }
  function frontTile(c,T,i){ // matas del primer plano; base en y=90
    for (let j=0;j<8;j++){ const x = 60+j*120; for (let q=-4;q<5;q++){ const h = 34+hash(j*9+q)*34; if (i===2) poly(c,[[x+q*13-9,92],[x+q*13-7,70-h*.4],[x+q*13+7,66-h*.4],[x+q*13+10,92]],T.front[(q+4)%2]); else { c.beginPath(); c.moveTo(x+q*7-5,92); c.quadraticCurveTo(x+q*9,70,x+q*14,90-h); c.quadraticCurveTo(x+q*10+8,74,x+q*7+5,92); c.fillStyle = T.front[(q+4)%2]; c.fill() } } if (i===0||i===3) for (const s of [-1,1]){ line(c,[[x+s*12,90],[x+s*17,30]],3,T.front[1]); box(c,x+s*17-4,14,8,26,4,'#7a4e36') } }
  }

  Arcade.add({
    id:'lancha', name:'Lancha rápida', w:640, h:480, color:'#00c088', world:'#14777f', cat:'carreras', levels:'libre', demoLevel:1, scoreName:'Puntos',
    tagline:'Una nutria al timón, cuatro rivales y un río que no se está quieto.',
    how:[['↑ ↓ o arrastrar','Llevar la lancha por el río'],['Espacio, clic o toque','Gastar turbo'],['↑ ↓ en el aire','Nivelar el morro: caer plano da turbo'],['Puesto','Llega entre las tres primeras']],
    levelNames:n => rio(n).n,
    trophies:[
      {id:'podio',name:'Al podio',desc:'Acaba una carrera entre las tres primeras'},
      {id:'primera',name:'Primera en cruzar',desc:'Gana una carrera'},
      {id:'plano',name:'Como una pluma',desc:'Haz 5 aterrizajes limpios en una carrera'},
      {id:'boyas',name:'Cazaboyas',desc:'Toca 12 boyas de turbo en una carrera'},
      {id:'capitana',name:'Capitana del río',desc:'Gana el nivel 5 o posterior sin un solo choque'}],
    song:{bpm:152, tracks:[
      {w:'sawtooth',v:.05,lp:2300,len:.6,seq:[
        'A4 . A4 C5 . E5 . D5 . C5 . A4 G4 . A4 .','C5 . C5 E5 . G5 . F5 . E5 . D5 C5 . D5 .','F5 . F5 E5 . C5 . A4 . C5 . F5 E5 . D5 .','E5 . B4 . G#4 . B4 . E5 - - . . . . .',
        'A5 . A5 G5 . E5 . C5 . D5 . E5 G5 . A5 .','G5 . E5 . C5 . E5 . D5 . C5 . B4 . G4 .','F4 . A4 . C5 . F5 . E5 . D5 . C5 . B4 .','A4 - - . E5 . D5 . A4 - - . . . . .']},
      {w:'triangle',v:.22,len:.6,seq:['A2 . A2 A2 . A2 . A2 A2 . A2 . E2 . G2 .','C3 . C3 C3 . C3 . C3 C3 . C3 . G2 . B2 .','F2 . F2 F2 . F2 . F2 F2 . F2 . C3 . A2 .','E2 . E2 E2 . E2 . E2 E2 . G#2 . B2 . E3 .']},
      {w:'square',v:.03,lp:1700,len:.3,seq:['A3+C4+E4 . . A3+C4+E4 . . A3+C4+E4 . . . A3+C4+E4 . . . . .','C4+E4+G4 . . C4+E4+G4 . . C4+E4+G4 . . . C4+E4+G4 . . . . .','A3+C4+F4 . . A3+C4+F4 . . A3+C4+F4 . . . A3+C4+F4 . . . . .','G#3+B3+E4 . . G#3+B3+E4 . . G#3+B3+E4 . . . G#3+B3+D4 . . . . .']}],
      drums:{k:'x.....x.x.......',s:'....x.......x..x',h:'x.x.x.x.x.x.x.x.'}},
    view:a => a < 1 ? {w:520, h:Math.round(clamp(520/a,520,1132))} : {w:Math.round(clamp(480*a,480,1060)), h:480},
    create(h){
      const fx = h.fx;
      return {
        W:640, H:480,
        start(level, carry){
          const L = level, B = (D,x,k,v) => ({x, D, z:0, vz:0, sv:0, air:false, ang:0, v:0, base:v, k, hit:0, inv:0, home:D, wob:h.rnd()*9, clean:0});
          Object.assign(this, {len:lenOf(L), t:0, near:[], on:false, py:undefined, objs:[], waves:[], cur:[], path:[], energy:.45, burst:0, aimD:null, grab:null, airY:null, keyT:9, hits:0, clean:0, boys:0, place:1, end:'', camx:0, go:0, trail:[], place0:0, placeT:0, bt:0, nat:L<3?.35:Math.min(1.25,.4+L*.1), engine:0});
          this.me = B(.55,0,YO,cruise(L)); this.me.p = 1;
          const lift = Math.min(.075,(L-1)*.0085); this.riv = RIVALES.map((k,i) => B([.12,.34,.76,.95][i],[34,-26,20,-50][i],k,cruise(L)*([.865,.9,.935,.965][i]+lift)));
          this.build(L); this.geo();
        },
        build(L){
          let x = 900, p = .5, n = 0; const step = Math.max(300,440-L*13);
          while (x < this.len-420){
            p = clamp(p+(h.rnd()*2-1)*Math.min(.42,.22+L*.03),.1,.9); this.path.push({x,D:p});
            const kind = n%6===2 ? 'ramp' : n%6===4 ? 'wave' : n%3===1 ? 'boya' : ''; let clear = x;
            if (kind==='ramp'){ this.objs.push({k:'ramp', x, D:p, v:0}); if (L > 2 && h.rnd() < .7) this.objs.push({k:'rock', x:x+175, D:p, v:h.ri(0,1)}); this.path.push({x:x+300,D:p}); this.objs.push({k:'boya', x:x+430, D:p}); this.side(x+100,p,L); x += 470 }
            else if (kind==='wave'){ for (let i=0;i<(L>4?3:2);i++) this.waves.push({x:x+i*230, w:88, h:Math.min(44,27+L*2)}); x += 260*(L>4?3:2) }
            else { if (kind==='boya'){ this.objs.push({k:'boya', x, D:p}); if (h.rnd() < .5) this.objs.push({k:'boya', x:x+120, D:p}) } this.side(x,p,L) }
            if (n%5===0){ const fast = h.rnd() < .62, D = fast ? p : p > .5 ? p-.38 : p+.38; this.cur.push({x0:x-60, x1:x+620, D:clamp(D,.12,.88), s:fast?1:-1}) }
            n++; x += step*(.9+h.rnd()*.25);
          }
          for (let i=0;i<5+Math.min(8,L);i++){ const y = 1200+h.rnd()*(this.len-2000), D = h.rnd()<.5?.06+h.rnd()*.2:.74+h.rnd()*.2; if (!this.objs.some(o => Math.abs(o.x-y) < 90 && Math.abs(o.D-D) < .2)) this.objs.push({k:'crate', x:y, D}) }
          this.objs.sort((a,b) => a.x-b.x); this.path.push({x:this.len+900,D:.5});
        },
        side(x,p,L){ // obstáculos lejos de la trazada buena
          const n = L===1 ? 1 : L<4 ? h.ri(1,2) : h.ri(2,3), used = [];
          for (let i=0,t=0;i<n && t<24;t++){ const D = .05+h.rnd()*.9; if (Math.abs(D-p) < .25 || used.some(q => Math.abs(q-D) < .2)) continue; used.push(D); i++; const r = h.rnd(), k = L>2 && r<.2 ? 'whirl' : r<.6 ? 'rock' : 'log'; this.objs.push({k, x:x+(h.rnd()-.5)*110, D, v:h.ri(0,1), d:k==='log'?-(10+L*2):0}) }
        },
        input(a){ if (this.end) return; if (a==='up'||a==='down'){ this.keyT = 0; this.aimD = null } if (a==='action'||a==='rot') this.turbo() },
        pointer(e){
          const Y = this.wy0+26, R = this.wr;
          if (e.type==='down'){ if (e.touch){ this.grab = {y:e.y, D:this.me.D} } else { this.aimD = clamp((e.y-Y)/R,0,1); this.keyT = 9; this.turbo() } this.airY = e.y }
          else if (e.type==='move'){ if (e.touch){ if (this.grab){ this.aimD = clamp(this.grab.D+(e.y-this.grab.y)/R*1.35,0,1); this.keyT = 9 } } else { this.aimD = clamp((e.y-Y)/R,0,1); if (this.airY === null || !this.me.air) this.airY = e.y; this.keyT = 9 } this.py = e.y }
          else if (e.type==='up'){ this.grab = null } else if (e.type==='tap' && e.touch) this.turbo();
        },
        turbo(){ if (this.go < 1 || this.energy < .06 || this.burst > .15){ if (this.go >= 1 && this.energy < .06) h.sfx('tick',{pitch:.6}); return } this.burst = .75; h.sfx('laser',{pitch:.45}); h.noise({f:500,to:1800,d:.4,v:.16}); fx.shake(3) },
        surf(x,D){ let s = Math.sin(x*.017+this.t*2.2)*2.2+Math.sin(x*.041-this.t*3+D*3)*1.4; for (const w of this.waves){ const d = Math.abs(x-w.x); if (d < w.w) s += w.h*Math.cos(d/w.w*Math.PI/2)**2 } return s },
        ramp(x,D){ for (const o of this.near) if (o.k==='ramp' && Math.abs(o.D-D) < .115 && x > o.x-62 && x < o.x+52) return (x-o.x+62)/114*50; return 0 },
        step(b,dt,want){ // física común: b sigue el agua, salta crestas y rampas
          b.hit = Math.max(0,b.hit-dt); b.inv = Math.max(0,b.inv-dt); let cur = 0; for (const q of this.cur) if (b.x > q.x0 && b.x < q.x1 && Math.abs(b.D-q.D) < .15) cur = q.s*58; b.cur = cur;
          const vt = want+cur; b.v += (vt-b.v)*Math.min(1,dt*(b.air?.25:vt>b.v?1.5:1.1)); b.x += b.v*dt;
          const rp = this.ramp(b.x,b.D), s = Math.max(this.surf(b.x,b.D),rp);
          if (!b.air){ const nv = (s-b.z)/dt; if (b.sv > 62 && nv < b.sv-120){ b.air = true; b.vz = b.r ? 128+b.v*.42 : Math.min(230,b.sv*1.05+40); b.t0 = this.t; if (b.p){ this.airY = this.py===undefined ? null : this.py; h.sfx('jump',{pitch:.75}); this.splash(b,10,190) } } else { b.sv = lerp(b.sv,clamp(nv,-300,320),.35); b.z = s; const sl = rp ? .42 : clamp((this.surf(b.x+22,b.D)-this.surf(b.x-22,b.D))/44,-.6,.6); b.ang += (sl+(b.p&&this.burst>0?.13:.05)-b.ang)*Math.min(1,dt*12) } b.r = rp > 8 }
          else { b.vz -= G*dt; b.z += b.vz*dt; if (b.z <= s && b.vz < 0){ b.air = false; b.z = s; b.sv = 0; return s } }
          return 0;
        },
        splash(b,n,sp){ const [X,Y] = this.at(b.x,b.D,0); fx.burst(X+this.camx,Y,{n,colors:[rio(this.level).foam,rio(this.level).water[0],'#ffffff'],speed:sp,size:9,shape:'dot',life:.55,gravity:560,angle:-Math.PI/2-.3,spread:2.1}) },
        at(x,D,z){ return [x-this.camx, this.wy0+26+D*this.wr-z] },
        geo(){ const p = this.H > this.W; this.K = p ? clamp(this.H/640,1,1.6) : 1; this.wy0 = Math.round(this.H*(p?.4:.43)); this.wr = this.H-this.wy0-26-(p?84:46) },
        update(dt){
          this.geo(); this.t += dt; this.go = Math.min(1,this.go+dt/.7); const m = this.me, L = this.level, H = h.held; this.keyT += dt;
          for (const w of this.waves) w.x -= 16*dt; this.near = this.objs.filter(o => o.x > m.x-900 && o.x < m.x+1100); for (const o of this.near) if (o.d && o.x > 700) o.x += o.d*dt;
          // turbo
          const on = this.burst > 0 || (H.has('action') && this.energy > 0 && this.go >= 1); if (on && this.energy > 0){ this.burst = Math.max(0,this.burst-dt); this.energy = Math.max(0,this.energy-dt*.33) } else this.burst = 0; this.on = on && this.energy > 0;
          const br = H.has('left') ? .72 : 1, want = m.hit > 0 ? 90 : (m.base+(this.on?150:0))*this.go*br;
          const up = H.has('up'), dn = H.has('down');
          if (!m.air){ let d = 0; if (up||dn) d = (dn?1:0)-(up?1:0); else if (this.aimD !== null) d = clamp((this.aimD-m.D)*9,-1.25,1.25); m.dv = lerp(m.dv||0,d,Math.min(1,dt*10)); m.D = clamp(m.D+m.dv*dt*.98,0,1) }
          else { let w = 0; if (up||dn) w = (up?1:0)-(dn?1:0); else if (this.keyT > .5 && this.airY !== null && this.py !== undefined){ const tgt = clamp((this.airY-this.py)/70,-1,1)*.8; w = this.grab||Math.abs(tgt)>.12 ? clamp((tgt-m.ang)*4,-1,1) : 0 } m.ang += (w*3-this.nat*(w?.3:1))*dt; m.ang = clamp(m.ang,-1.5,1.5) }
          const land = m.air; this.step(m,dt,want); if (land && !m.air) this.landed(m);
          if (this.t-this.engine > .13 && !m.air){ this.engine = this.t; h.tone({f:58+m.v*.13,to:50+m.v*.12,d:.14,w:'sawtooth',v:.035,lp:420}) }
          if (!m.air && h.rnd() < dt*(this.on?70:26)) { const [X,Y] = this.at(m.x-48,m.D,m.z); fx.burst(X+this.camx,Y,{n:1,colors:[rio(L).foam,'#fff'],speed:120,size:this.on?11:8,shape:'dot',life:.5,gravity:420,angle:-2.5,spread:.8}) }
          // choques y recogidas
          for (const o of this.near){ if (o.off) continue; const dx = m.x-o.x, dD = Math.abs(m.D-o.D);
            if (o.k==='boya'){ if (Math.abs(dx) < 52 && dD < .12 && m.z < 70){ o.off = 1; o.t = this.t; this.boys++; this.energy = Math.min(1,this.energy+.3); m.v += 45; this.score += 25; const [X,Y] = this.at(o.x,o.D,50); fx.burst(X+this.camx,Y,{n:14,colors:['#fff4a8','#ffc21f','#fff'],speed:240,size:9,shape:'star',life:.5}); fx.ring(X+this.camx,Y,{color:'#fff4a8',r:60}); h.sfx('power',{pitch:1+Math.min(6,this.boys)*.04}); if (this.boys === 12) h.trophy('boyas') } continue }
            if (o.k==='ramp') continue;
            if (o.k==='whirl'){ if (Math.abs(dx) < 74 && dD < .15 && !m.air){ m.v *= 1-1.5*dt; m.D = clamp(m.D+(o.D-m.D)*dt*1.4,0,1); m.ang += Math.sin(this.t*20)*.02 } continue }
            const rx = o.k==='log'?80:o.k==='rock'?62:52; if (Math.abs(dx) < rx && dD < (o.k==='log'?.085:.1) && m.z-this.surf(m.x,m.D) < 24){
              if (o.k==='crate'){ o.off = 1; o.t = -9; this.score += 15; m.v *= .86; const [X,Y] = this.at(o.x,o.D,16); fx.burst(X+this.camx,Y,{n:16,colors:['#c58a52','#8b5a35','#ffe1a6'],speed:270,size:11,life:.6}); fx.text(X+this.camx,Y-24,'+15',{color:'#fff',stroke:'#5a3420',size:15}); h.sfx('brick',{pitch:.7}) }
              else if (m.inv <= 0) this.bump(m,o) } }
          for (const r of this.riv) this.rival(r,dt);
          for (const r of this.riv) if (Math.abs(r.x-m.x) < 84 && Math.abs(r.D-m.D) < .11 && Math.abs(r.z-m.z) < 26){ const s = m.D >= r.D ? 1 : -1, push = (.11-Math.abs(r.D-m.D)); m.D = clamp(m.D+s*push*.35,0,1); r.D = clamp(r.D-s*push*.65,0,1); if (!r.tch){ r.tch = 1; h.sfx('bounce',{pitch:.7}); this.splash(m,8,170); fx.shake(3) } } else r.tch = 0;
          const pl = 1+this.riv.filter(r => r.x > m.x).length; if (pl !== this.place){ if (pl < this.place && this.t-this.placeT > 1.2 && this.t > 3){ this.placeT = this.t; const [X,Y] = this.at(m.x,m.D,m.z+78); fx.text(X+this.camx+m.v*.5,Y,`¡${pl}.ª!`,{color:'#fff',stroke:'#0c5a5c',size:20}); h.sfx('flag') } this.place = pl }
          this.track(dt); if (m.x >= this.len) this.finish();
        },
        landed(m){
          const slope = clamp((this.surf(m.x+22,m.D)-this.surf(m.x-22,m.D))/44,-.5,.5), e = Math.abs(m.ang-slope), T = this.t-m.t0, [X,Y] = this.at(m.x,m.D,m.z+66); this.splash(m,22,300); h.noise({f:900,to:260,d:.3,v:.26}); h.sfx('drop',{pitch:1.1}); fx.shake(4);
          if (T < .34) return; if (e < .24){ this.clean++; this.energy = Math.min(1,this.energy+.16); m.v += 32; this.score += 30; fx.text(X+this.camx+m.v*.5,Y,'¡Limpio! +30',{color:'#fff4a8',stroke:'#0c5a5c',size:17}); h.sfx('coin'); if (this.clean === 5) h.trophy('plano') } else if (e > .72){ m.v *= .5; m.inv = .3; fx.text(X+this.camx+60,Y,'¡Panzazo!',{color:'#fff',stroke:'#8a2f2a',size:17}); h.sfx('hit'); fx.shake(7) }
        },
        bump(m,o){ m.hit = .55; m.inv = 1.5; m.v = Math.min(m.v,70); this.burst = 0; this.hits++; m.D = clamp(m.D+(m.D >= o.D?.12:-.12),0,1); if (this.aimD !== null && !h.held.has('ptr')) this.aimD = m.D; m.x -= 14; const [X,Y] = this.at(m.x+40,m.D,20); fx.burst(X+this.camx,Y,{n:20,colors:['#fff',rio(this.level).foam,'#ff9a7a'],speed:300,size:10,life:.6}); fx.stop(70); fx.shake(9); h.buzz(50); h.sfx('explode',{pitch:1.4}) },
        rival(r,dt){
          const m = this.me, gap = r.x-m.x, k = gap > 420 ? .93 : gap > 200 ? .975 : gap < -420 ? 1.17 : gap < -130 ? 1.1 : gap < -40 ? 1.03 : 1; let tD = r.home+Math.sin(this.t*.4+r.wob)*.07;
          for (const o of this.near) if (!o.off && (o.k==='rock'||o.k==='log'||o.k==='whirl') && o.x > r.x-50 && o.x < r.x+230 && Math.abs(o.D-r.D) < .16){ tD = o.D+((r.D>=o.D&&o.D<.8)||o.D<.2?.24:-.24); break }
          r.D = clamp(r.D+clamp((tD-r.D)*5,-.7,.7)*dt,0,1); const a = r.air; this.step(r,dt,r.hit>0?120:r.base*k*(1+Math.sin(this.t*.6+r.wob)*.035)*this.go); if (r.air) r.ang += (Math.sin(this.t*4+r.wob)*.12-r.ang)*dt*2; if (a && !r.air && Math.abs(r.x-m.x) < 700) this.splash(r,9,200);
          if (r.inv <= 0) for (const o of this.near) if (!o.off && (o.k==='rock'||o.k==='log') && Math.abs(o.x-r.x) < 58 && Math.abs(o.D-r.D) < .085 && r.z < 20){ r.hit = .4; r.inv = 1.6; r.v *= .4; break }
        },
        finish(){
          const p = 1+this.riv.filter(r => r.x >= this.len).length, st = [['Puesto',p+'.ª de 5'],['Boyas de turbo',this.boys],['Aterrizajes limpios',this.clean],['Choques',this.hits]]; this.end = p <= 3 ? 'win' : 'lose'; this.place = p; this.score += [400,250,150,50,0][p-1];
          for (const D of [.1,.9]){ const [X,Y] = this.at(this.len,D,60); fx.burst(X+this.camx,Y,{n:34,colors:['#ee4b32','#ffc21f','#fff','#00c088'],speed:380,size:9,shape:'confetti',life:1.5,angle:-Math.PI/2,spread:1.6}) }
          if (p <= 3){ h.trophy('podio'); if (p === 1){ h.trophy('primera'); if (this.level >= 5 && !this.hits) h.trophy('capitana') } h.win({title:p===1?'¡Primera en la meta!':p===2?'¡Segunda, qué cerca!':'¡Tercera, al podio!',stats:st}) }
          else { h.sfx('lose'); h.over({title:`Has llegado ${p}.ª`,text:'Hay que acabar entre las tres primeras. Guarda turbo para el final.',stats:st}) }
        },
        after(dt){ this.t += dt; const m = this.me; h.held.clear(); for (const b of [m,...this.riv]) this.step(b,dt,b===m?130:b.base*(b.x>this.len?.5:1)); this.near = this.objs.filter(o => o.x > m.x-900 && o.x < m.x+1100); if (m.air) m.ang += (0-m.ang)*dt*4; this.track(dt) },
        track(dt){
          const m = this.me; for (const b of [m,...this.riv]){ const q = b.tr||(b.tr = []); if (!q.length || b.x-q[q.length-1].x > 13){ q.push({x:b.x-44,D:b.D,z:this.surf(b.x-44,b.D),o:b.air}); if (q.length > 17) q.shift() } }
          const x = m.x-this.W*(this.W>700?.27:.23)+(this.on?-26:0); this.camx = this.t < .1 ? x : lerp(this.camx,x,Math.min(1,dt*6)); this.camx = clamp(this.camx,x-70,x+70); fx.cam.x = this.camx;
        },
        hud(){ return [{k:'Puesto',v:this.place+'.ª'},{k:'Turbo',p:this.energy}] },
        bot(dt){
          const m = this.me; let i = this.path.findIndex(q => q.x > m.x+30); const q = this.path[i]||{D:.5}, p = this.path[i-1]; let D = q.D; if (p && q.x-m.x > 330) D = p.D;
          for (const o of this.near) if (!o.off && (o.k==='rock'||o.k==='log'||o.k==='whirl') && o.x > m.x-40 && o.x < m.x+260 && Math.abs(o.D-D) < .17 && Math.abs(o.D-m.D) < .19 && !(this.near.some(r => r.k==='ramp' && r.x > m.x-90 && r.x < o.x && o.x-r.x < 220))) D = o.D+(D>=o.D?.2:-.2);
          this.keyT = 0; this.aimD = clamp(D,.03,.97); if (m.air){ h.hold('up',m.ang<-.06); h.hold('down',m.ang>.2) } else { h.hold('up',false); h.hold('down',false) }
          if (this.energy > .42 && this.burst <= 0 && !m.air && m.hit <= 0 && this.t-this.bt > 1.4 && (this.place > 1 || this.energy > .95)){ this.bt = this.t; h.press('action') }
        },
        /* ---------- Dibujo ---------- */
        tile(c,key,hh,paint,off,y,s){ const w = TILE*s; let x = -(((off)%w)+w)%w; for (;x<this.W+20;x+=w) if (x+w > -20) { c.save(); c.translate(x,y); c.scale(s,s); sprite(c,key,TILE,hh,paint); c.restore() } },
        draw(c){
          this.geo(); const {W,H,wy0,wr,K} = this, i = (this.level-1)%4, T = RIOS[i], m = this.me, cam = this.camx, t = this.t;
          sprite(c,`la-cielo-${i}-${W}-${wy0}`,W+40,wy0+10,q => { q.fillStyle = vgrad(q,0,wy0,T.sky[0],T.sky[1],T.sky[2]); q.fillRect(0,0,W+40,wy0+10); const sx = W*.7, sy = wy0*(i===1?.52:.34), r = 25*K; for (const [k,a] of [[3.2,.12],[2.2,.16],[1.5,.24]]) dot(q,sx,sy,r*k,alpha('#fff6d0',a)); dot(q,sx,sy,r,T.night?'#f5f3d2':'#fff9e2'); if (T.night){ dot(q,sx-8,sy-5,4,'#dcd9ae'); dot(q,sx+7,sy+7,5,'#dcd9ae'); for (let j=0;j<40;j++) dot(q,hash(j)*W,hash(j+60)*wy0*.6,.8+hash(j+9),alpha('#fffbe0',.7)) } else for (let j=0;j<W/150+1;j++){ const x = j*170+hash(j+i)*80, y = wy0*(.14+hash(j+20)*.3), k = (.6+hash(j+8)*.7)*K, col = alpha('#ffffff',i===1?.4:.75); ell(q,x,y,42*k,8*k,col); ell(q,x-12*k,y-8*k,17*k,12*k,col); ell(q,x+11*k,y-10*k,21*k,15*k,col) } },-20,0);
          this.tile(c,'la-lejos-'+i,200,q => farTile(q,T,i),cam*.1,wy0-186*K,K); this.tile(c,'la-orilla-'+i,190,q => bankTile(q,T,i),cam*.42,wy0-172*K,K);
          // agua
          c.fillStyle = vgrad(c,wy0,H,T.water[0],T.water[1],T.water[2]); c.fillRect(-20,wy0+4,W+40,H-wy0+30); c.fillStyle = alpha(T.foam,.55); c.fillRect(-20,wy0+2,W+40,4);
          for (let r=0;r<11;r++){ const k = r/10, y = wy0+12+Math.pow(k,1.25)*(H-wy0-14), sp = .55+k*.5, g = 120+k*70, off = ((cam*sp+hash(r)*400+t*9)%g+g)%g; for (let j=-1;j<W/g+2;j++){ const id = Math.floor((cam*sp+hash(r)*400+t*9)/g)+j, x = j*g-off+g*.5, w = (18+hash(id*3+r)*34)*(.6+k*.6), yy = y+Math.sin(t*2+id+r)*2; c.beginPath(); c.moveTo(x-w,yy); c.quadraticCurveTo(x,yy-5-k*5,x+w,yy); c.quadraticCurveTo(x,yy-1-k*2,x-w,yy); c.fillStyle = hash(id+r*9)>.42?alpha(T.foam,.34):alpha(T.water[2],.28); c.fill() } }
          // corrientes
          for (const q of this.cur){ if (q.x1 < cam-60 || q.x0 > cam+W+60) continue; const y = this.at(0,q.D,0)[1], hh = wr*.13, x0 = q.x0-cam, x1 = q.x1-cam; c.beginPath(); c.moveTo(x0,y); c.quadraticCurveTo(x0+20,y-hh,x0+80,y-hh); c.lineTo(x1-80,y-hh); c.quadraticCurveTo(x1-20,y-hh,x1,y); c.quadraticCurveTo(x1-20,y+hh,x1-80,y+hh); c.lineTo(x0+80,y+hh); c.quadraticCurveTo(x0+20,y+hh,x0,y); c.fillStyle = q.s>0?alpha(T.foam,.24):alpha(T.water[2],.5); c.fill();
            for (let j=0;j<9;j++){ const u = (((j/9+t*.22*q.s)%1)+1)%1, x = lerp(x0+30,x1-30,u), a = Math.sin(u*Math.PI), s = q.s*9; line(c,[[x-s,y-9],[x+s*.6,y],[x-s,y+9]],5,alpha(q.s>0?'#ffffff':T.water[0],a*.75)) } }
          // olas grandes: lomo claro, caída oscura y cresta de espuma
          for (const w of this.waves){ const x = w.x-cam; if (x < -w.w-20 || x > W+w.w+20) continue; const ya = wy0+6, yb = H+10, hh = w.h, crest = u => [x+22-44*u+Math.sin(u*9+t*3)*7, lerp(ya-hh*.12,yb-hh,u)-Math.sin(u*Math.PI)*hh*.3];
            for (const q of [-1,1]){ const g = c.createLinearGradient(x+q*w.w*1.15,0,x,0), k = q<0?T.water[0]:T.water[2]; g.addColorStop(0,alpha(k,0)); g.addColorStop(1,alpha(k,q<0?.95:.8)); c.beginPath(); for (let j=0;j<=14;j++){ const p = crest(j/14); if (j) c.lineTo(p[0],p[1]); else c.moveTo(p[0],p[1]) } c.lineTo(x+q*w.w*1.15-22,yb); c.lineTo(x+q*w.w*1.15+22,ya); c.closePath(); c.fillStyle = g; c.fill() }
            for (const [ww,o,al] of [[15,5,.45],[8,0,1]]){ c.beginPath(); for (let j=0;j<=24;j++){ const p = crest(j/24); c.lineTo(p[0]+o,p[1]) } c.lineWidth = ww; c.lineJoin = c.lineCap = 'round'; c.strokeStyle = alpha(T.foam,al); c.stroke() } for (let j=0;j<11;j++){ const p = crest((j+.5)/11); dot(c,p[0]+12+hash(j)*16,p[1]+4+Math.sin(t*6+j)*3,3+hash(j+4)*4,alpha(T.foam,.8)) } }
          // salida y meta
          for (const [gx,s,col] of [[150,'SALIDA','#ee4b32'],[this.len+44,'META','#ee4b32']]) if (gx > cam-200 && gx < cam+W+200){ const x = gx-cam; for (let j=0;j<14;j++) for (let q=0;q<2;q++){ c.fillStyle = (j+q)%2?'#ffffff':'#23404f'; c.fillRect(x-14+q*14,wy0+14+j*(wr+30)/14,14,(wr+30)/14+.5) } box(c,x-10,wy0-66*K,8,96*K,4,'#fff4dc'); this.sign = [x,s,col] ; const y = wy0-92*K, w = s.length*17+30; box(c,x-w/2,y+4,w,38,9,darken(col,.3)); box(c,x-w/2,y,w,38,9,col); box(c,x-w/2+6,y+4,w-12,7,4,lighten(col,.3)); text(c,s,x,y+21,{size:19}) }
          // cosas y lanchas, de lejos a cerca
          const L = []; for (const o of this.near||[]) if (o.x > cam-140 && o.x < cam+W+140 && !(o.off && o.k!=='boya')) L.push(o); for (const b of this.riv) if (b.x > cam-200 && b.x < cam+W+200){ L.push({k:'b',b,D:b.D}) } L.push({k:'b',b:m,D:m.D+.001}); 
          for (const o of L) if (o.k==='b') this.wake(c,o.b,T); L.sort((a,b) => a.D-b.D);
          for (const o of L){
            if (o.k==='b'){ this.vessel(c,o.b,T); continue } const z = this.surf(o.x,o.D), [x,y] = this.at(o.x,o.D,z), s = this.sc(o.D); c.save(); c.translate(x,y); c.scale(s,s);
            if (o.k==='whirl'){ for (let j=0;j<4;j++){ ell(c,0,0,74-j*17,25-j*6,j%2?alpha(T.foam,.55):alpha(T.water[2],.85)) } c.lineWidth = 4; c.strokeStyle = T.foam; c.lineCap = 'round'; for (let j=0;j<3;j++){ c.beginPath(); c.ellipse(0,0,64-j*19,21-j*6,0,t*-5+j*2,t*-5+j*2+2); c.stroke() } }
            else if (o.k==='boya') buoy(c,T,!o.off,t+o.x); else { if (o.k!=='ramp') c.rotate(Math.sin(t*2+o.x)*.04); put(c,o.k,o.v||0,i) } c.restore();
          }
          fx.draw(c);
          if (T.night) for (let j=0;j<16;j++){ const x = ((hash(j)*W*1.4-cam*(.3+hash(j+5)*.3))%(W+40)+W+40)%(W+40)-20+Math.sin(t+j)*14, y = wy0*.55+hash(j+40)*H*.4+Math.sin(t*1.4+j*2)*14, a = .5+.5*Math.sin(t*3+j*1.7); dot(c,x,y,9,alpha('#e6ff9a',.16*a)); dot(c,x,y,2.6,alpha('#f4ffc4',.4+.6*a)) }
          this.tile(c,'la-frente-'+i,92,q => frontTile(q,T,i),cam*1.25,H-(H>W?74*1.35:52),H>W?1.35:1);
          if (this.on && m.hit <= 0) for (let j=0;j<9;j++){ const u = (hash(j)+t*(1.8+hash(j+3)))%1; line(c,[[W*(1-u)*1.2,wy0*.7+hash(j+20)*(H-wy0)],[W*(1-u)*1.2+70,wy0*.7+hash(j+20)*(H-wy0)]],3,alpha('#ffffff',.4*Math.sin(u*Math.PI))) }
          // recorrido con las cinco lanchas
          const bx = W*.14, bw = W*.72, by = 20; box(c,bx-10,by-9,bw+20,18,9,alpha('#0c3c46',.45)); box(c,bx,by-2.5,bw,5,2.5,alpha('#ffffff',.55)); box(c,bx+bw-2,by-9,4,18,1,'#ee4b32'); for (const b of [...this.riv,m]){ const x = bx+bw*clamp(b.x/this.len,0,1); if (b.p) dot(c,x,by,8,'#fff'); dot(c,x,by,b.p?6:4.6,b.k.hull[1]) }
        },
        sc(D){ return (.82+D*.3)*(this.H>this.W?1.08:1) },
        wake(c,b,T){ const q = b.tr; if (!q || q.length < 3) return; const up = [], dn = []; let any = 0; q.forEach((p,i) => { const k = (q.length-1-i)/q.length, w = p.o ? 0 : (5+k*15)*(1-k*.35), [x,y] = this.at(p.x,p.D,p.z); any += w; up.push([x,y-w*.45]); dn.push([x,y+w*.6]) }); if (!any) return; poly(c,up.concat(dn.reverse()),alpha(T.foam,b.p?.62:.42)); },
        vessel(c,b,T){
          const z0 = this.surf(b.x,b.D), [x,y] = this.at(b.x,b.D,b.z), g = this.at(b.x,b.D,z0)[1], s = this.sc(b.D), hh = b.z-z0, sh = clamp(1-hh/170,.45,1);
          ell(c,x+4,g+6,56*s*sh,10*s*sh,alpha('#0a2c36',.3)); c.save(); c.translate(x,y+Math.sin(this.t*9+b.wob)*(b.air?0:1.1)); c.scale(s,s); c.rotate(-b.ang+(b.hit>0?Math.sin(b.hit*40)*.16:0)+(b.dv||0)*.05);
          if (b.p && b.inv > 0 && b.hit <= 0 && Math.floor(b.inv*12)%2) c.globalAlpha = .5;
          if (b.p && this.on){ const f = 1+Math.sin(this.t*50)*.2; poly(c,[[-52,-18],[-90*f,-10],[-52,-3]],'#ff8a2b'); poly(c,[[-52,-15],[-74*f,-10],[-52,-6]],'#fff2a0') }
          boat(c,b.k,{t:this.t+b.wob,air:b.air,hit:b.hit>0});
          if (!b.air && b.v > 120){ const f = Math.sin(this.t*22+b.wob)*3; c.beginPath(); c.moveTo(40,3); c.quadraticCurveTo(28,-14-f,6,-9-f); c.quadraticCurveTo(14,2,-46,9); c.quadraticCurveTo(0,16,40,3); c.fillStyle = T.foam; c.fill(); dot(c,16+f,-13-f,3,T.foam); dot(c,3-f,-15,2.2,T.foam) } c.restore();
        }
      };
    }
  });
})();
