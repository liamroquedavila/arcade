/* Penaltis: tandas de cinco contra diez equipos inventados. Se tira viendo la portería y se para viendo al lanzador. */
(() => {
  const {clamp, lerp, ease, rng, mix, lighten, darken, alpha, text, rr, box, dot, poly, vgrad, sprite, TAU} = Arcade;
  const ell = (c,x,y,rx,ry,f,rot=0) => { c.beginPath(); c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),rot,0,TAU); c.fillStyle = f; c.fill() };
  const line = (c,pts,w,col) => { c.beginPath(); pts.forEach((p,i) => i ? c.lineTo(p[0],p[1]) : c.moveTo(p[0],p[1])); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke() };
  // Medidas en metros: x a los lados, y hacia arriba, z desde la línea de gol hacia el punto de penalti
  const GW = 3.66, GH = 2.44, BR = .17, SPOT = 11, ROUND = 5;
  const RIV = [
    {n:'Siesta Club', a:'#f2b632', b:'#7a4b9c', skin:'#eab48a', hair:'#5a3524', gk:'#7fc4d8'},
    {n:'Los Boquerones', a:'#3f9fd6', b:'#f4f7fa', skin:'#c98a5e', hair:'#2a1c1a', gk:'#f08a3c'},
    {n:'Unión Merienda', a:'#f08a3c', b:'#5b3320', skin:'#f3c7a2', hair:'#c9772e', gk:'#58b368'},
    {n:'Club Paraguas', a:'#5865c9', b:'#e9d34f', skin:'#8f5a3c', hair:'#1f1716', gk:'#e9d34f'},
    {n:'Los Cencerros', a:'#7d5ba6', b:'#fff3d6', skin:'#f0b88f', hair:'#7a4a2a', gk:'#d85a7f'},
    {n:'Trueno del Valle', a:'#f4d03a', b:'#2c2f45', skin:'#a86b45', hair:'#2a1c1a', gk:'#8b6fd0'},
    {n:'Los Erizos', a:'#8a5a3c', b:'#f2d9a8', skin:'#e3a87a', hair:'#40291f', gk:'#46b5a4'},
    {n:'Cometas del Sur', a:'#e46aa6', b:'#fff', skin:'#c98a5e', hair:'#e0b04a', gk:'#4b87d9'},
    {n:'Muralla Norte', a:'#77848f', b:'#2f3a45', skin:'#f6d0b0', hair:'#d9d2c4', gk:'#f2a33a'},
    {n:'Los Invictos', a:'#24242e', b:'#e8b93a', skin:'#8f5a3c', hair:'#141014', gk:'#e8b93a'}];
  const YOU = {n:'Tu equipo', a:'#ee2f2f', b:'#fff6e6', skin:'#f0b58a', hair:'#4a2c20', gk:'#35c0a0'};
  const rivOf = L => RIV[(L-1)%10], hard = L => Math.min(L-1,11)/11;
  const TH = [
    {sky:['#f59a58','#ffd993'], st:['#8a3f4c','#6f3042'], g:['#5fb551','#54a848'], out:'#4a9a43', sh:'#2c6b34', lamp:0},
    {sky:['#14244c','#38598f'], st:['#33446f','#26355a'], g:['#3f9c57','#368f4e'], out:'#2f8047', sh:'#154a2c', lamp:1},
    {sky:['#77b9dd','#d9eef2'], st:['#b0574a','#92443d'], g:['#6fbf4f','#63b246'], out:'#57a33f', sh:'#33752f', lamp:0},
    {sky:['#54677a','#9db0b8'], st:['#4d5a6a','#3e4a59'], g:['#4d9560','#448a56'], out:'#3c7d4d', sh:'#1f5134', lamp:1, rain:1}];

  /* ---------- Muñeco: en metros, pies en 0,0 y la y hacia abajo ---------- */
  // o: {k equipación, back, hands:[[x,y],[x,y]], legs:[[x,y],[x,y]] pies, glove, mood, look, num, lean}
  function guy(c, o){
    const k = o.k, sk = k.skin, sd = darken(sk,.17), A = o.shirt||k.a, As = darken(A,.2), Al = lighten(A,.2), Bc = k.b, bs = darken(Bc,.18), legs = o.legs||[[-.2,0],[.2,0]], hands = o.hands||[[-.42,-.72],[.42,-.72]];
    const hip = -.74, sh = -1.24;
    // piernas
    for (const i of [0,1]){ const s = i?1:-1, hx = s*.13, f = legs[i], mx = (hx+f[0])/2+s*.03+(f[0]-hx)*.1, my = (hip+f[1])/2-.02; line(c,[[hx,hip],[mx,my]],.17,sd); line(c,[[mx,my],[f[0],f[1]-.06]],.16,darken(A,.08)); line(c,[[mx-.03,my+.05],[f[0]-.03,f[1]-.12]],.05,Al); box(c,f[0]-.11+(o.back?0:s*.02),f[1]-.11,.23,.12,.05,'#2b2430'); box(c,f[0]-.11,f[1]-.03,.23,.03,.01,'#fff') }
    // pantalón
    c.beginPath(); c.moveTo(-.24,-.86); c.lineTo(.24,-.86); c.lineTo(.29,-.5); c.lineTo(.03,-.48); c.lineTo(0,-.62); c.lineTo(-.03,-.48); c.lineTo(-.29,-.5); c.closePath(); c.fillStyle = Bc; c.fill(); poly(c,[[.1,-.86],[.24,-.86],[.29,-.5],[.14,-.49]],bs);
    // camiseta
    c.beginPath(); c.moveTo(-.3,-1.32); c.quadraticCurveTo(0,-1.42,.3,-1.32); c.lineTo(.26,-.8); c.quadraticCurveTo(0,-.74,-.26,-.8); c.closePath(); c.fillStyle = A; c.fill(); c.beginPath(); c.moveTo(.12,-1.37); c.lineTo(.3,-1.32); c.lineTo(.26,-.8); c.lineTo(.1,-.77); c.closePath(); c.fillStyle = As; c.fill(); box(c,-.235,-1.3,.07,.45,.03,Al);
    if (o.back){ c.save(); c.scale(.01,.01); text(c,String(o.num||9),0,-106,{size:30,color:Bc}); c.restore() } else { poly(c,[[-.1,-1.38],[.1,-1.38],[0,-1.24]],Bc); box(c,-.27,-1.02,.53,.09,.01,Bc); box(c,.11,-1.02,.15,.09,.01,bs) }
    // brazos
    for (const i of [0,1]){ const s = i?1:-1, sx = s*.27, h = hands[i], dx = h[0]-sx, dy = h[1]-sh, L = Math.hypot(dx,dy)||.01, q = Math.min(1,.95/L), ex = sx+dx*q*.5+s*Math.max(0,.1-L*.08), ey = sh+dy*q*.5+.04, hx = sx+dx*q, hy = sh+dy*q; line(c,[[ex,ey],[hx,hy]],.12,sk); line(c,[[sx,sh],[ex,ey]],.17,i?As:A); if (o.glove){ dot(c,hx,hy,.17,darken(o.glove,.25)); dot(c,hx-.015,hy-.015,.145,o.glove); dot(c,hx-.05,hy-.05,.05,lighten(o.glove,.55)) } else dot(c,hx,hy,.085,sk) }
    // cabeza
    box(c,-.08,-1.45,.16,.14,.05,sd); c.save(); c.translate((o.look||0)*.03,-1.63); c.rotate(o.tilt||0);
    if (!o.back) for (const s of [-1,1]) dot(c,s*.235,.03,.055,sd); ell(c,0,0,.25,.26,sd); ell(c,-.012,-.012,.235,.245,sk);
    if (o.back){ c.beginPath(); c.arc(0,-.02,.265,Math.PI*.86,Math.PI*2.14); c.quadraticCurveTo(0,.24,-.23,.1); c.fillStyle = k.hair; c.fill(); ell(c,-.09,-.13,.1,.06,lighten(k.hair,.2),-.5) }
    else { const lx = (o.look||0)*.035, m = o.mood; c.beginPath(); c.moveTo(-.255,.0); c.bezierCurveTo(-.29,-.36,.29,-.36,.255,.0); c.quadraticCurveTo(.17,-.13,.02,-.14); c.quadraticCurveTo(-.17,-.13,-.255,0); c.fillStyle = k.hair; c.fill(); ell(c,-.1,-.2,.08,.035,lighten(k.hair,.22),-.4);
      for (const s of [-1,1]){ if (m==='happy'){ c.beginPath(); c.arc(s*.09,.03,.045,Math.PI*1.1,Math.PI*1.9); c.lineWidth = .035; c.strokeStyle = '#2b1a20'; c.stroke() } else { ell(c,s*.09,.02,.055,.065,'#fff'); dot(c,s*.09+lx,.025,.034,'#2b1a20') } line(c,[[s*.045,-.07+(m==='sad'?-.03:.02)],[s*.14,-.07+(m==='sad'?.02:-.02)]],.03,darken(k.hair,.2)) }
      c.beginPath(); if (m==='happy'){ c.arc(0,.1,.075,0,Math.PI); c.fillStyle = '#7a1f2c'; c.fill() } else { c.lineWidth = .03; c.strokeStyle = '#7a2a2c'; if (m==='sad'){ c.arc(0,.18,.055,Math.PI*1.15,Math.PI*1.85) } else { c.moveTo(-.05,.13); c.lineTo(.05,.125) } c.stroke() } }
    c.restore();
  }
  // Portero que lleva las manos a (hx,hy) desde la base bx. Devuelve pies y ángulo para dibujar y para chocar.
  function stretch(bx, hx, hy){ const a = clamp(Math.atan2(hx-bx,Math.max(.7,hy)),-1.42,1.42), d = Math.hypot(hx-bx,hy), L = clamp(Math.max(d,1.1+Math.abs(Math.atan2(hx-bx,Math.max(.7,hy)))*1.15),1.15,2.2), fy = Math.max(0,hy-Math.cos(a)*L), low = Math.abs(a) < .45; return {a, fx:low?bx+(hx-bx)*.35:hx-Math.sin(a)*L, fy:low?Math.max(0,hy-2.25):fy} }
  function segD(px,py,ax,ay,bx,by){ const dx = bx-ax, dy = by-ay, t = clamp(((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy||1),0,1); return Math.hypot(px-ax-dx*t,py-ay-dy*t) }

  function ball(c, x, y, r, rot){
    dot(c,x,y,r+Math.max(.7,r*.05),'#4b5563'); c.save(); c.beginPath(); c.arc(x,y,r,0,TAU); c.clip(); c.fillStyle = '#cfd6dd'; c.fillRect(x-r,y-r,r*2,r*2); dot(c,x-r*.16,y-r*.16,r*.92,'#f4f6f7'); dot(c,x-r*.28,y-r*.3,r*.62,'#fff');
    c.translate(x,y); for (let i=0;i<5;i++){ const a = rot+i*TAU/5, d = (.62+.3*Math.sin(rot*.7+i*2.1))*r; c.save(); c.rotate(a); c.translate(d,0); poly(c,[0,1,2,3,4].map(j => [Math.cos(j*TAU/5)*r*.24,Math.sin(j*TAU/5)*r*.27]),'#e03a34'); c.restore() } dot(c,-r*.4,-r*.46,r*.15,'#fff'); c.restore();
  }

  /* ---------- Estadio ---------- */
  function crowd(q, W, h, layer, seed){
    const r = rng(seed+layer*77), cols = ['#ee4a3f','#fff3dc','#f2b632','#3f9fd6','#ee2f2f','#58b368','#e46aa6','#f08a3c'], sk = ['#f2c09a','#c98a5e','#8f5a3c','#e8ae84'], hr = ['#3a2620','#6a3a22','#23202a','#d8a24a'];
    for (let j=0, y=h-14; y>-14; j++, y-=17) for (let x=(j%2)*8-4; x<W+10; x+=16){ const v = r(), a = r(), b = r(), d = r(); if ((v < .5)!==(layer===0) || a < .07) continue; const k = clamp((h-y)/260,0,.45), T = z => mix(z,'#2a2a48',k), co = cols[Math.floor(b*8)]; box(q,x-6.5,y+4,13,14,5,T(darken(co,.1))); box(q,x-6.5,y+4,7,14,4,T(co)); if (d > .84){ line(q,[[x-5,y+7],[x-7,y-6]],2.6,T(sk[Math.floor(a*4)])); line(q,[[x+5,y+7],[x+7,y-6]],2.6,T(sk[Math.floor(a*4)])) } dot(q,x,y,5,T(sk[Math.floor(a*4)])); q.beginPath(); q.arc(x,y-1,5.3,Math.PI,TAU); q.fillStyle = T(hr[Math.floor(d*4)]); q.fill(); q.fillStyle = '#2b1a20'; q.fillRect(x-2.5,y+.3,1.3,1.7); q.fillRect(x+1.2,y+.3,1.3,1.7) }
  }
  function stadium(q, W, H, g, S){ // g: {hor,K,far,top,z:[..],s} geometría de la vista
    q.fillStyle = vgrad(q,0,Math.max(60,g.top),...S.sky); q.fillRect(-12,-12,W+24,H+24); const T0 = Math.max(-12,g.top-215);
    if (T0 > 10){ // cielo: nubes, tejados y torres de luz
      for (const [x,y,s] of [[.16,.34,1],[.62,.2,1.25],[.92,.55,.8]]){ const f = alpha(mix(S.sky[1],'#ffffff',S.lamp?.12:.45),.8), cx = W*x, cy = T0*y+10; for (const [a,b,r] of [[-20,4,11],[-6,-3,15],[11,0,13],[24,5,9]]) dot(q,cx+a*s,cy+b*s,r*s,f); q.fillStyle = f; q.fillRect(cx-28*s,cy+5*s,56*s,9*s) }
      for (let i=0;i<14;i++){ const x = i*W/13, hh = 16+((i*37)%5)*7; q.fillStyle = mix(S.st[1],S.sky[1],.5); q.fillRect(x-16,T0-hh,30,hh+8); poly(q,[[x-19,T0-hh],[x-1,T0-hh-11],[x+17,T0-hh]],mix(S.st[0],S.sky[1],.42)) } }
    q.fillStyle = S.st[1]; q.fillRect(-12,T0,W+24,g.top-T0+4); for (let y=g.top-14, i=0; y>T0-8; y-=17, i++){ q.fillStyle = i%2?S.st[0]:mix(S.st[0],S.st[1],.5); q.fillRect(-12,Math.max(T0,y),W+24,14) } for (let i=1;i<6;i++){ const x = i*W/6; poly(q,[[x-6,T0],[x+6,T0],[x+8+(i-3)*5,g.top],[x-8+(i-3)*5,g.top]],alpha('#1b1830',.28)) }
    if (T0 > 10){ box(q,-12,T0-9,W+24,12,2,darken(S.st[0],.35)); box(q,-12,T0-9,W+24,4,2,lighten(S.st[0],.2)) }
    for (const x of [W*.1,W*.9]){ const y = Math.max(16,T0-52); q.fillStyle = '#3d4355'; q.fillRect(x-3,y,6,g.top-y); box(q,x-25,y-13,50,26,5,'#2d3242'); for (let i=0;i<8;i++) dot(q,x-17+(i%4)*11.4,y-6+Math.floor(i/4)*12,4.2,S.lamp?'#fff8d6':'#d7dde4') }
    if (S.lamp) for (const x of [W*.1,W*.9]){ const y = Math.max(16,T0-52), gr = q.createRadialGradient(x,y,6,x,y,150); gr.addColorStop(0,'rgba(255,240,190,.34)'); gr.addColorStop(1,'rgba(255,240,190,0)'); q.fillStyle = gr; q.fillRect(x-150,y-150,300,300) }
    // césped a franjas
    const Y = z => g.hor+g.K*g.k(z); q.fillStyle = S.out; q.fillRect(-12,g.far,W+24,H-g.far+12); for (let i=0;i<g.zs.length-1;i++){ const a = Y(g.zs[i]), b = Y(g.zs[i+1]); q.fillStyle = S.g[i%2]; q.fillRect(-12,Math.min(a,b),W+24,Math.abs(b-a)+.6) }
    const r = rng(5); for (let i=0;i<130;i++){ const y = g.far+8+r()**.8*(H-g.far), s = lerp(2,7,(y-g.far)/(H-g.far)), x = r()*W; line(q,[[x,y],[x+s*.4,y-s]],1.2,alpha(i%3?S.sh:'#d9f0a0',.28)) }
    q.fillStyle = vgrad(q,g.far,g.far+26,alpha(S.sh,.5),alpha(S.sh,0)); q.fillRect(-12,g.far,W+24,26);
    // vallas
    const bh = g.bh, cs = ['#ee2f2f','#fff6e6','#f2b632','#2f6fb5']; box(q,-14,g.far-bh,W+28,bh,0,'#22304a'); const n = 5, w = (W+24)/n; for (let i=0;i<n;i++){ const x = -12+i*w, col = cs[i%4], ink = i%4===1||i%4===2 ? '#2b2430' : '#fff6e6'; q.fillStyle = col; q.fillRect(x,g.far-bh,w-2,bh-2); q.fillStyle = alpha('#ffffff',.22); q.fillRect(x,g.far-bh,w-2,3); q.fillStyle = alpha('#000000',.16); q.fillRect(x,g.far-6,w-2,4);
      const cx = x+w/2, cy = g.far-bh/2, u = Math.min(1,w/118); if (i%4===0) for (let j=-2;j<3;j++) dot(q,cx+j*18*u,cy,bh*.17,j%2?ink:'#f2b632'); else if (i%4===1) for (let j=-2;j<3;j++) poly(q,[[cx+(j*20-8)*u,cy+bh*.2],[cx+j*20*u,cy-bh*.24],[cx+(j*20+8)*u,cy+bh*.2]],j%2?'#ee2f2f':ink); else if (i%4===2) for (let j=-3;j<4;j++) box(q,cx+j*14*u-3,cy-bh*.22,6,bh*.44,3,ink); else { q.lineWidth = 4; q.strokeStyle = ink; q.beginPath(); for (let j=0;j<=20;j++) q.lineTo(cx-w*.36+j*w*.036,cy+Math.sin(j*.9)*bh*.16); q.stroke() } }
  }

  Arcade.add({
    id:'penaltis', name:'Penaltis', cat:'deportes', w:640, h:400, color:'#ee2f2f', world:'#2e7d45', levels:'libre',
    tagline:'Cinco tiros, cinco paradas y un portero que se aprende tus manías.',
    how:[['Arrastrar a la portería','Apuntar; suelta con la barra en verde'],['Trazo curvo','Tiro con efecto'],['De portero','Lleva los guantes al balón'],['Flechas + espacio','Con teclado: apuntar, cargar y tirar']],
    levelNames:n => rivOf(n).n+(n > 10 ? ' '+['','II','III','IV','V'][Math.min(4,Math.floor((n-1)/10))] : ''),
    trophies:[
      {id:'escuadra',name:'Donde duermen las arañas',desc:'Marca un gol por la escuadra'},
      {id:'rosca',name:'Con rosca',desc:'Marca un gol con mucho efecto'},
      {id:'manos',name:'Manos de oro',desc:'Para tres penaltis en una misma tanda'},
      {id:'pleno',name:'Pulso firme',desc:'Gana una tanda sin fallar ningún tiro'},
      {id:'invictos',name:'Ya no son invictos',desc:'Vence a Los Invictos'}],
    song:{bpm:128, tracks:[
      {w:'square',v:.045,lp:2600,len:.8,seq:[
        'D5 . D5 . F#5 - . D5 A5 - - . F#5 . . .','G5 . G5 . B5 - . G5 D5 - - . . . E5 F#5','E5 . E5 . A5 - . G5 F#5 . E5 . C#5 . . .','D5 - - . A4 . D5 . F#5 - - - . . . .',
        'B5 . B5 . F#5 - . B5 A5 . F#5 . D5 . . .','G5 . . B5 . . G5 . E5 - - . D5 . E5 .','A5 - . A5 . A5 . . C#6 - . B5 . A5 . .','D6 - - - . . A5 . D5 . . . . . . .',
        '. . . . D5 . E5 . F#5 . . F#5 . . E5 .','D5 - - . B4 . . . G5 - - . F#5 . E5 .','C#5 . . C#5 . . D5 . E5 - . A4 . . . .','F#5 - . E5 . . D5 . A4 - - - . . . .']},
      {w:'triangle',v:.22,len:.7,seq:[
        'D3 . . D3 . . A2 . D3 . . D3 . . F#2 .','G2 . . G2 . . D3 . G2 . . G2 . . B2 .','A2 . . A2 . . E3 . A2 . . A2 . . C#3 .','D3 . . D3 . . A2 . D3 . A2 . F#2 . A2 .',
        'B2 . . B2 . . F#2 . B2 . . B2 . . D3 .','G2 . . G2 . . D3 . E2 . . E2 . . G2 .','A2 . . A2 . . E3 . A2 . B2 . C#3 . A2 .','D3 . . D3 . . A2 . D3 . . . D3 . . .',
        'B2 . . B2 . . F#2 . B2 . . B2 . . A2 .','G2 . . G2 . . D3 . G2 . . B2 . . G2 .','A2 . . A2 . . E3 . A2 . . E2 . . A2 .','D3 . . D3 . . A2 . D3 . A2 . D3 . C#3 .']},
      {w:'sawtooth',v:.032,len:.4,lp:1400,seq:[
        '. . . . F#3+A3+D4 . . . . . . . F#3+A3+D4 . F#3+A3+D4 .','. . . . G3+B3+D4 . . . . . . . G3+B3+D4 . G3+B3+D4 .','. . . . G3+A3+C#4 . . . . . . . G3+A3+C#4 . G3+A3+C#4 .','. . . . F#3+A3+D4 . . . . . . . F#3+A3+D4 . . .',
        '. . . . F#3+B3+D4 . . . . . . . F#3+B3+D4 . F#3+B3+D4 .','. . . . G3+B3+D4 . . . . . . . G3+B3+E4 . G3+B3+E4 .','. . . . G3+A3+C#4 . . . . . . . G3+A3+C#4 . G3+A3+C#4 .','. . . . F#3+A3+D4 . . . F#3+A3+D4 . . . . .',
        '. . . . F#3+B3+D4 . . . . . . . F#3+B3+D4 . . .','. . . . G3+B3+D4 . . . . . . . G3+B3+D4 . . .','. . . . E3+A3+C#4 . . . . . . . E3+A3+C#4 . . .','. . . . F#3+A3+D4 . . . . . . . F#3+A3+D4 . F#3+A3+D4 .']}],
      drums:{k:'x...x...x...x.x.',s:'....x.......x.xx....x.......x...',h:'..x...x...x...x.'}},
    demoLevel:3,
    view:a => a < .85 ? {w:360, h:Math.round(clamp(360/a,600,790))} : {w:640, h:400},
    create(h, A){
      const fx = h.fx;
      return {
        start(L, carry){
          this.riv = rivOf(L); this.d = hard(L); this.th = TH[(L-1)%4]; this.me = []; this.ri = []; this.mem = [0,0,0]; this.T = 0; this.saves = 0; this.joy = 0; this.trail = []; this.streak = 0;
          this.R = Object.assign({},this.riv); this.wipe = 0; this.next = null; this.aim = {x:0,y:1.1}; this.key = {x:0,y:0}; this.toShoot();
        },
        /* ---------- Cámaras ---------- */
        get por(){ return this.W < this.H },
        cam(v){ // v 0: tiras tú; v 1: paras tú
          const p = this.por, H = this.H; if (!v){ const S = p?42:58, gy = p?H*.46:224, by = p?H*.76:344, K = (by-gy)/(26/15-1); return {v,S,K,hor:gy-K,k:z => 26/(26-z)} }
          const S = p?46:78, gy = p?H*.74:374, by = p?H*.5:202, K = (gy-by)/(1-14/25); return {v,S,K,hor:gy-K,k:z => 14/(14+z)} },
        P(C,x,y,z){ const k = C.k(z); return [this.W/2+x*C.S*k, C.hor+(C.K-y*C.S)*k, C.S*k] },
        get C(){ return this.cam(this.side) },
        /* ---------- Fases ---------- */
        toShoot(){ this.side = 0; this.ph = 'aim'; this.pt = 0; this.b = {x:0,y:BR,z:SPOT,r:0}; this.trail = []; this.drag = null; this.chg = null; this.pow = 0; this.curve = 0; this.kc = 0; this.run = 0; this.mood = ''; this.net = null; this.held = 0;
          // el portero mira tu historial: si repites lado, se inclina hacia él y se anticipa
          const n = this.mem[0]+this.mem[1]+this.mem[2], m = this.mem.indexOf(Math.max(...this.mem)); this.guess = n >= 1.6 && this.mem[m]/n > .5 && h.rnd() < lerp(.15,.85,this.d)*this.mem[m]/n*1.25 ? m-1 : null;
          this.k = {bx:0,hx:0,hy:1.05,q:0,tx:0,ty:1,go:null,x0:0,y0:1.05}; this.bo = null },
        toKeep(){ this.side = 1; this.ph = 'kwait'; this.pt = 0; this.b = {x:0,y:BR,z:SPOT,r:0}; this.trail = []; this.run = 0; this.mood = ''; this.net = null; this.held = 0; this.g = {bx:0,x:0,y:1.05,tx:null,ty:null,vx:0,vy:0};
          const d = this.d, n = this.ri.length, s = h.rnd() < .5 ? -1 : 1, sudden = n >= ROUND ? .12 : 0; let x = s*lerp(.5,1.5,h.rnd())+s*d*lerp(.4,1.75,h.rnd()), y = h.rnd() < .5 ? .3+h.rnd()*.5 : 1+h.rnd()*lerp(.5,1.25,d); if (h.rnd() < .16) x *= .15; if (h.rnd() < .07) x = s*(GW+.35+h.rnd()*.5);
          this.s = {tx:clamp(x,-4.6,4.6), ty:y, cv:this.level > 2 && h.rnd() < .25+d*.45 ? (h.rnd()-.5)*2*lerp(.5,1.2,d) : 0, T:Math.max(.54,lerp(1.3,.62,d)-sudden-h.rnd()*.08), wait:.85+h.rnd()*.6, feint:this.level > 3 && h.rnd() < .15+d*.3, lean:s, up:.35+h.rnd()*.4}; this.bo = {lag:.16+h.rnd()*.12,ex:(h.rnd()+h.rnd()-1)*.75,ey:(h.rnd()+h.rnd()-1)*.5} },
        swap(fn){ this.wipe = 1; this.next = fn; h.noise({f:700,to:2200,d:.22,v:.07}) },
        /* ---------- Tiro ---------- */
        begin(){ if (this.ph!=='aim' || this.chg!==null) return; this.chg = 0; h.sfx('tick',{pitch:.7}) },
        charge(){ const t = this.chg===null ? 0 : this.chg, u = (t/.85)%2; return .15+.85*(u < 1 ? u : 2-u) },
        shoot(pw, cv){
          if (this.ph!=='aim') return; const over = Math.max(0,(pw-.88)/.12), sc = .05+this.d*.16+Math.abs(cv)*.07+over*.3; this.chg = null; this.drag = null; this.pow = pw; this.curve = cv;
          this.s = {tx:this.aim.x+(h.rnd()+h.rnd()-1)*sc*1.6, ty:Math.max(BR,this.aim.y+(h.rnd()+h.rnd()-1)*sc+over*(.25+h.rnd()*.8)), cv, T:lerp(1.12,.46,pw), up:.12+(1-pw)*.7}; this.ph = 'run'; this.pt = 0 },
        kick(){
          const me = this.side===0, d = this.d; this.ph = me ? 'fly' : 'kfly'; this.pt = 0; h.sfx('hit',{pitch:.8}); h.tone({f:130,to:55,d:.14,w:'sine',v:.4}); const [X,Y,s] = this.P(this.C,0,BR,SPOT); fx.burst(X,Y+s*.1,{n:9,colors:[this.th.g[0],'#8a6a3a',lighten(this.th.g[1],.3)],speed:me?190:80,size:me?6:3,angle:-Math.PI/2,spread:2.2,life:.5}); if (me){ fx.shake(2+this.pow*3); h.buzz(20) }
          if (me){ const k = this.k, col = clamp(Math.round(this.s.tx/2.2),-1,1), wrong = h.rnd() < lerp(.34,.04,d), e = lerp(.95,.2,d); this.mem = this.mem.map(v => v*.72); this.mem[col+1]++;
            const seen = this.s.tx+this.s.cv*lerp(1.7,.7,d)+(h.rnd()-.5)*2*e; k.react = lerp(.42,.1,d)+h.rnd()*.06; k.v = lerp(3.5,8.6,d)+(h.rnd()-.5)*.6; let tx = wrong ? -Math.sign(this.s.tx||1)*(.8+h.rnd()*1.6) : seen, ty = this.s.ty+(h.rnd()-.5)*e; if (this.guess!==null){ k.react = -.06; tx = this.guess ? this.guess*(2.1+h.rnd()*.9) : 0; ty = .3+h.rnd()*1.5; if (this.guess===col) tx = lerp(tx,seen,.6), ty = lerp(ty,this.s.ty,.6) } k.tx = clamp(tx,-3.45,3.45); k.ty = clamp(ty,.25,2.3) } },
        flight(p){ const s = this.s, b = this.b; b.z = SPOT*(1-p); b.x = s.tx*p+s.cv*1.35*Math.sin(Math.PI*p); b.y = lerp(BR,s.ty,p)+s.up*4*p*(1-p) },
        arrive(){
          const s = this.s, b = this.b, me = this.side===0, x = s.tx, y = s.ty, C = this.C; b.x = x; b.y = y; b.z = 0; const V = SPOT/s.T; b.vx = x/s.T-s.cv*1.35*Math.PI/s.T*.6; b.vy = 1; b.vz = -V; let res;
          const post = Math.abs(Math.abs(x)-GW) < .06+BR*.8 && y < GH+.1, bar = Math.abs(y-GH) < .06+BR*.8 && Math.abs(x) < GW+.1; const [X,Y] = this.P(C,x,y,0);
          if (post || bar){ res = 'post'; b.vz = V*.35; b.vx = post ? Math.sign(x)*(Math.abs(x) < GW?-1:1)*3 : b.vx*.3; b.vy = bar ? (y > GH?4:-2) : 1; h.sfx('metal',{pitch:.6}); fx.shake(6); fx.ring(X,Y,{color:'#fff',r:44,width:7}); this.shk = 1 }
          else if (Math.abs(x) > GW || y > GH){ res = 'out' }
          else { let dd; if (me){ const k = this.k, f = stretch(k.bx,k.hx,k.hy); dd = Math.min(segD(x,y,k.hx,k.hy,f.fx+Math.sin(f.a)*.5,f.fy+Math.cos(f.a)*.5)-.27, Math.hypot(x-k.hx,y-k.hy)-.36) } else { const g = this.g, f = stretch(g.bx,g.x,g.y); dd = Math.min(segD(x,y,g.x,g.y,f.fx+Math.sin(f.a)*.4,f.fy+Math.cos(f.a)*.4)-.32, Math.hypot(x-g.x,y-g.y)-lerp(.74,.42,this.d)) }
            if (dd < BR){ res = 'save'; const soft = me ? this.pow < .62 : dd < -.22; if (soft) this.held = 1; else { b.vz = V*.3; b.vx = Math.sign(x||1)*(2+h.rnd()*2); b.vy = 2.5 } h.sfx('drop',{pitch:1.2}); fx.shake(5); fx.stop(50); fx.ring(X,Y,{color:'#ffe27a',r:50,width:8}); fx.burst(X,Y,{n:14,colors:['#ffe27a','#fff',me?this.riv.gk:YOU.gk],shape:'star',speed:240,size:8}) }
            else { res = 'goal'; this.net = {x,y,t:0}; h.noise({f:900,to:400,d:.25,v:.25}) } }
          this.finishShot(res,X,Y) },
        finishShot(res, X, Y){
          const me = this.side===0, g = res==='goal', good = me===g, s = this.s; (me?this.me:this.ri).push(g); this.res = res; this.ph = me ? 'res' : 'kres'; this.pt = 0; this.joy = good ? 1.6 : .2; this.mood = good ? 'happy' : 'sad'; const say = (t,c) => fx.text(this.W/2,this.por?this.H*(me?.55:.4):me?112:150,t,{color:c,size:30,stroke:'#2b2430',life:1.25});
          if (me){ if (g){ const esc = Math.abs(s.tx) > GW-.85 && s.ty > GH-.8, cur = Math.abs(s.cv) > .42; this.streak++; const p = 10+(esc?10:0)+(cur?5:0)+Math.min(10,(this.streak-1)*2); this.score += p; say(esc?'¡Por la escuadra!':'¡Gol!','#ffe27a'); fx.text(X,Y-26,'+'+p,{color:'#fff',size:18,stroke:'#2b2430'}); if (esc) h.trophy('escuadra'); if (cur) h.trophy('rosca') } else { this.streak = 0; say(res==='save'?'¡Parada!':res==='post'?'¡Al palo!':'¡Fuera!','#fff') } }
          else if (g) say('Gol rival','#fff'); else { if (res==='save'){ this.saves++; this.score += 15; fx.text(X,Y-26,'+15',{color:'#fff',size:18,stroke:'#2b2430'}); if (this.saves===3) h.trophy('manos') } say(res==='save'?'¡La paras!':res==='post'?'¡Al palo!':'¡Fuera!','#ffe27a') }
          if (good){ h.sfx('coin'); h.sfx('clear'); h.noise({f:1300,to:800,d:1,v:.2}); h.buzz(30); fx.burst(this.W/2,this.H*.2,{n:34,colors:['#ee2f2f','#ffe27a','#fff6e6','#35c0a0'],shape:'confetti',speed:300,size:8,area:this.W*.6,life:1.5}) } else { h.sfx('error'); h.noise({f:500,to:300,d:.7,v:.12}) } },
        tally(){ const a = this.me.filter(Boolean).length, b = this.ri.filter(Boolean).length, na = this.me.length, nb = this.ri.length; let w = 0; if (na <= ROUND && nb <= ROUND){ if (a > b+ROUND-nb) w = 1; else if (b > a+ROUND-na) w = -1 } if (!w && na===nb && na >= ROUND && a!==b) w = a > b ? 1 : -1; return {a,b,w} },
        after1(){
          const {a,b,w} = this.tally(); if (!w){ this.swap(this.side===0 ? () => this.toKeep() : () => this.toShoot()); return } const L = this.level, st = [['Tanda',`${a} – ${b}`],['Paradas',this.saves],['Tiros',this.me.length]]; this.ph = 'end';
          if (w > 0){ this.score += 40+10*L; if (this.me.every(Boolean)) h.trophy('pleno'); if (L >= 10) h.trophy('invictos'); fx.burst(this.W/2,this.H*.25,{n:80,colors:['#ee2f2f','#ffe27a','#fff6e6','#35c0a0'],shape:'confetti',speed:420,size:9,life:1.8}); h.win({title:`Eliminas a ${this.riv.n}`,text:this.me.every(Boolean)?'Ni un solo fallo. Así da gusto.':'El siguiente equipo para mejor y tira más fuerte.',stats:st}) }
          else { h.sfx('lose'); h.over({title:`Pasa ${this.riv.n}`,text:'Cambia de lado más a menudo: su portero se fija.',stats:st}) } },
        /* ---------- Mandos ---------- */
        toAim(x,y,touch){ const C = this.cam(0); this.aim.x = clamp((x-this.W/2)/C.S,-4.7,4.7); this.aim.y = clamp((C.hor+C.K-(y-(touch?24:0)))/C.S,.2,3.3) },
        pointer(e){
          if (this.wipe) return;
          if (this.side===1){ if ((e.type==='down' || e.type==='move') && this.g){ const C = this.C; this.g.tx = clamp((e.x-this.W/2)/C.S,-GW,GW); this.g.ty = clamp((C.hor+C.K-(e.y-(e.touch?30:0)))/C.S,.2,GH) } if (e.type==='down' && this.ph==='kres' && this.pt > .5) this.pt = 9; return }
          if (this.ph==='res'){ if (e.type==='down' && this.pt > .5) this.pt = 9; return } if (this.ph!=='aim') return; const C = this.cam(0), gl = C.hor+C.K+(this.por?30:16);
          if (e.type==='down'){ this.drag = {pts:[[e.x,e.y,this.T]],on:e.y < gl}; if (e.y < gl) this.toAim(e.x,e.y,e.touch); this.kc = 0; this.curve = 0; this.begin() }
          else if (e.type==='move'){ if (this.drag){ this.drag.pts.push([e.x,e.y,this.T]); if (this.drag.pts.length > 160) this.drag.pts.splice(1,1); if (e.y < gl) this.drag.on = true; if (this.drag.on) this.toAim(e.x,e.y,e.touch); this.curve = this.bend() } else if (!e.touch && this.chg===null && e.y < gl+20) this.toAim(e.x,e.y) }
          else if (e.type==='up' && this.drag){ const D = this.drag, q = D.pts, l = q[q.length-1]; if (!D.on){ this.drag = null; this.chg = null; this.curve = 0; return } let i = q.length-1; while (i > 0 && l[2]-q[i][2] < .1) i--; const v = q.length > 2 ? Math.hypot(l[0]-q[i][0],l[1]-q[i][1])/Math.max(.03,this.T-q[i][2])/this.H : 0; this.shoot(Math.max(this.charge(),Math.min(.84,v*.42)),this.bend()) } },
        bend(){ const q = this.drag.pts, a = q[0], b = q[q.length-1], L = Math.hypot(b[0]-a[0],b[1]-a[1]); if (L < 70) return 0; let m = 0; for (const p of q){ const d = ((p[0]-a[0])*(b[1]-a[1])-(p[1]-a[1])*(b[0]-a[0]))/L; if (Math.abs(d) > Math.abs(m)) m = d } const v = -m/L*4.4; return Math.abs(v) < .22 ? 0 : clamp(v,-1,1) },
        input(a){
          if (this.wipe) return; if ((this.ph==='res'||this.ph==='kres') && a==='action' && this.pt > .5){ this.pt = 9; return }
          if (this.side || this.ph!=='aim') return;
          if (a==='action'){ if (this.chg===null){ this.begin(); this.kbd = 1 } else this.shoot(this.charge(),this.curve) }
          else if (a==='rot'){ this.curve = this.curve > 0 ? -.8 : this.curve < 0 ? 0 : .8; h.sfx('rotate') } },
        control(dt){
          const H = h.held, dx = (H.has('right')?1:0)-(H.has('left')?1:0), dy = (H.has('up')?1:0)-(H.has('down')?1:0), K = this.key; K.x = lerp(K.x,dx,Math.min(1,dt*16)); K.y = lerp(K.y,dy,Math.min(1,dt*16));
          if (this.side===0 && this.ph==='aim'){ if (this.drag && !H.has('ptr')){ this.drag = null; this.chg = null; this.curve = 0 } if (!this.drag){ this.aim.x = clamp(this.aim.x+K.x*4.4*dt,-4.7,4.7); this.aim.y = clamp(this.aim.y+K.y*3*dt,.2,3.3) }
            if (this.kbd && this.chg!==null && !H.has('action') && this.chg > .16 && !this.drag) { this.kbd = 0; this.shoot(this.charge(),this.curve) } if (this.chg===null) this.kbd = 0 }
          else if (this.side===1){ const g = this.g; if (dx||dy){ g.tx = null; g.x += K.x*7.5*dt; g.y += K.y*5.5*dt } else if (g.tx!==null){ const x = g.tx-g.x, y = g.ty-g.y, l = Math.hypot(x,y)||1, m = Math.min(l,Math.min(11,l*22)*dt); g.x += x/l*m; g.y += y/l*m } } },
        bot(dt){
          if (this.wipe) return;
          if (this.side===0 && this.ph==='aim'){ if (!this.bo){ const avoid = this.mem.indexOf(Math.max(...this.mem))-1, s = this.guess ? -this.guess : avoid && h.rnd() < .7 ? -avoid : h.rnd() < .5 ? -1 : 1; this.bo = {x:s*(2.35+h.rnd()*.95),y:h.rnd() < .5 ? .3+h.rnd()*.4 : 1.4+h.rnd()*.65,cv:h.rnd() < .45 ? -s*(.4+h.rnd()*.5) : 0,w:.5+h.rnd()*.4,p:.68+h.rnd()*.17} }
            const o = this.bo; if (this.pt > o.w*.5){ const f = Math.min(1,dt*6); this.aim.x = lerp(this.aim.x,o.x,f); this.aim.y = lerp(this.aim.y,o.y,f); this.curve = lerp(this.curve,o.cv,f) } if (this.pt > o.w && this.chg===null) this.begin(); if (this.chg!==null && this.chg > .3 && this.charge() >= o.p) this.shoot(this.charge(),this.curve) }
          else if (this.side===1){ const g = this.g, o = this.bo; let x = Math.sin(this.T*2)*.2, y = 1.05; if (this.ph==='kfly'){ if (this.pt < o.lag) return; x = clamp(this.s.tx,-GW,GW)+o.ex; y = clamp(this.s.ty+o.ey,.25,2.3) } else if (this.ph==='kres') return; const l = Math.hypot(x-g.x,y-g.y)||1, m = Math.min(l,Math.min(6.4,l*12)*dt); g.x += (x-g.x)/l*m; g.y += (y-g.y)/l*m } },
        /* ---------- Avance ---------- */
        loose(dt){ const b = this.b; if (this.held){ if (this.side===0){ b.x = this.k.hx; b.y = this.k.hy } else { b.x = this.g.x; b.y = this.g.y } return } b.vy -= 9.8*dt; b.x += b.vx*dt; b.y += b.vy*dt; b.z += b.vz*dt; b.r += b.vz*dt; if (b.y < BR){ b.y = BR; b.vy = Math.abs(b.vy)*.5; b.vx *= .8; b.vz *= .8 } if (this.res==='goal'){ if (b.z < -1.35){ b.z = -1.35; b.vz = .4; b.vx *= .2 } b.x = clamp(b.x,-GW+.2,GW-.2); b.y = Math.min(b.y,GH-.1) } else if (b.z < -5.4){ b.z = -5.4; b.vz = Math.abs(b.vz)*.25 } if (this.side===1 && b.z < -3) b.z = -3 },
        anim(dt){ this.T += dt; this.joy = Math.max(0,this.joy-dt); this.shk = Math.max(0,(this.shk||0)-dt*2.4); if (this.net) this.net.t += dt; const g = this.g; if (g && this.side===1){ g.x = clamp(g.x,-GW,GW); g.y = clamp(g.y,.2,GH); g.bx += clamp((g.x*.55-g.bx)*dt*7,-3*dt,3*dt) } },
        dive(dt){ const k = this.k; if (this.ph==='aim'){ const w = Math.sin(this.T*2.6+this.level)*.22+(this.guess||0)*.3; k.bx = lerp(k.bx,w,dt*4); k.hx = k.bx; k.hy = 1.05+Math.abs(Math.sin(this.T*5))*.05; return } if (this.ph==='run'){ k.hy = lerp(k.hy,.82,dt*10); return }
          if (this.ph==='fly' || (this.ph==='res' && this.pt < .5)){ const t = this.pt+(this.ph==='res'?this.s.T:0); if (t > k.react){ if (!k.go){ k.go = 1; k.x0 = k.hx; k.y0 = k.hy; k.D = Math.max(.3,Math.hypot(k.tx-k.hx,k.ty-k.hy)); k.q = 0 } k.q = Math.min(1,k.q+k.v/k.D*dt); k.hx = lerp(k.x0,k.tx,k.q); k.hy = lerp(k.y0,k.ty,k.q)+Math.sin(k.q*Math.PI)*.12 } } else if (this.ph==='res' && Math.abs(k.hx-k.bx) > 1) k.hy = Math.max(.3,k.hy-dt*3.4) },
        update(dt){
          this.anim(dt); if (this.wipe){ const w = this.wipe; this.wipe = Math.max(0,w-dt*1.9); if (w > .5 && this.wipe <= .5 && this.next){ const f = this.next; this.next = null; f() } if (this.wipe > .3) return }
          this.pt += dt; if (!h.demo) this.control(dt); if (this.side===0) this.dive(dt); const b = this.b;
          if (this.ph==='aim'){ if (this.chg!==null){ this.chg += dt; if (this.chg > 5) this.shoot(this.charge(),this.curve) } }
          else if (this.ph==='run'){ this.run = Math.min(1,this.pt/.34); if (this.run >= 1) this.kick() }
          else if (this.ph==='kwait'){ if (this.pt > this.s.wait){ this.ph = 'krun'; this.pt = 0; h.sfx('tick') } }
          else if (this.ph==='krun'){ this.run = Math.min(1,this.pt/(this.s.feint?.85:.6)); if (this.run >= 1) this.kick() }
          else if (this.ph==='fly' || this.ph==='kfly'){ const p = this.pt/this.s.T; b.r += dt*(9+Math.abs(this.s.cv)*12); this.trail.push([b.x,b.y,b.z]); if (this.trail.length > 16) this.trail.shift(); if (p >= 1) this.arrive(); else this.flight(p) }
          else if (this.ph==='res' || this.ph==='kres'){ this.loose(dt); if (this.trail.length) this.trail.shift(); if (this.pt > 1.5) this.after1() } },
        after(dt){ this.anim(dt); this.loose(dt); if (this.tally().w > 0) this.joy = 1 },
        hud(){ const {a,b} = this.tally(); return [{k:'Goles',v:`${a} – ${b}`},{k:'Tiro',v:Math.min(99,Math.max(1,this.me.length+(this.side===0&&this.ph!=='res'&&this.ph!=='end'?1:0)))+(this.me.length > ROUND ? '' : ' de 5')}] },

        /* ---------- Dibujo ---------- */
        back(c, C){
          const W = this.W, H = this.H, S = this.th, fz = C.v ? 40 : -6.5, kf = C.k(fz), far = C.hor+C.K*kf, bh = C.v ? 20 : .72*C.S*kf, top = far-bh, g = {hor:C.hor,K:C.K,k:C.k,far,bh,top,zs:C.v?[40,31,24,18,13,9,5.5,2.5,0,-3,-6]:[-6.5,-3.4,0,2.75,5.5,8.25,11,13.75,16.5,19]}, id = TH.indexOf(S);
          sprite(c,`pen-bg${C.v}-${W}-${H}-${id}`,W+24,H+24,q => { q.translate(12,12); stadium(q,W,H,g,S); this.lines(q,C) },-12,-12);
          const T0 = Math.max(0,top-215), ch = Math.round(top-T0), j = this.joy; for (const l of [0,1]){ const y = j > 0 ? -Math.abs(Math.sin(this.T*9+l*1.6))*7*Math.min(1,j*1.5) : Math.sin(this.T*1.7+l*2)*.7; c.save(); c.beginPath(); c.rect(-12,-12,W+24,top+12); c.clip(); sprite(c,`pen-cr${l}-${C.v}-${W}-${ch}`,W,ch+8,q => crowd(q,W,ch+4,l,31+C.v*9),0,T0+y); c.restore() }
        },
        lines(q, C){ const P = (x,z) => this.P(C,x,0,z), L = (pts,w) => { const a = pts.map(p => P(p[0],p[1])); for (let i=0;i<a.length-1;i++){ const [x,y,s] = a[i], [u,v,t] = a[i+1], horiz = Math.abs(y-v) < 1; poly(q,horiz ? [[x,y-s*w*.3],[u,v-t*w*.3],[u,v+t*w*.3],[x,y+s*w*.3]] : [[x-s*w*.5,y],[x+s*w*.5,y],[u+t*w*.5,v],[u-t*w*.5,v]],alpha('#ffffff',.82)) } }; L([[-22,0],[22,0]],.14); L([[-5.4,0],[-5.4,5.5],[5.4,5.5],[5.4,0]],.12); if (C.v){ L([[-12,0],[-12,16.5],[12,16.5],[12,0]],.14) } const [x,y,s] = P(0,SPOT); ell(q,x,y,s*.22,s*.09,alpha('#ffffff',.9)) },
        goal(c, C, back){
          const P = (x,y,z) => this.P(C,x,y,z), D = -1.5, n = this.net, wob = n ? Math.exp(-n.t*3.2)*Math.cos(n.t*16) : 0, f = (x,y,z) => { if (n && z < -.6){ const d = Math.hypot(x-n.x,y-n.y); z -= Math.max(0,1-d/1.5)*(.55*Math.min(1,n.t*12)*Math.max(.25,wob)) } return P(x,y,z) };
          if (back){ c.lineWidth = 1.1; c.strokeStyle = alpha('#ffffff',.5); c.beginPath(); for (let i=0;i<=20;i++){ const x = -GW+i*GW/10; for (let j=0;j<=6;j++){ const p = f(x,GH*(1-j/6)*.96,D); j ? c.lineTo(p[0],p[1]) : c.moveTo(p[0],p[1]) } } for (let j=0;j<=7;j++) for (let i=0;i<=20;i++){ const p = f(-GW+i*GW/10,GH*.96*j/7,D); i ? c.lineTo(p[0],p[1]) : c.moveTo(p[0],p[1]) }
            for (const s of [-1,1]){ for (let j=0;j<=7;j++){ const a = P(s*GW,GH*j/7,0), b = P(s*GW,GH*.96*j/7,D); c.moveTo(a[0],a[1]); c.lineTo(b[0],b[1]) } const a = P(s*GW,0,D/2), b = P(s*GW,GH,D/2); c.moveTo(a[0],a[1]); c.lineTo(b[0],b[1]) } for (let i=0;i<=20;i+=1){ const a = P(-GW+i*GW/10,GH,0), b = P(-GW+i*GW/10,GH*.96,D); c.moveTo(a[0],a[1]); c.lineTo(b[0],b[1]) } c.stroke(); return }
          const [x0,y0,s] = P(-GW,0,0), [x1,y1] = P(GW,GH,0), w = s*.13, o = Math.sin(this.T*70)*this.shk*2.5; c.save(); c.translate(o,0); for (const x of [x0,x1]){ ell(c,x+w*.6,y0+1,w*1.5,w*.4,alpha(this.th.sh,.6)); box(c,x-w/2,y1-w/2,w,y0-y1+w/2+1,w*.3,'#c5ced8'); box(c,x-w/2,y1-w/2,w*.6,y0-y1+w/2+1,w*.3,'#ffffff') } box(c,x0-w/2,y1-w/2,x1-x0+w,w,w*.4,'#c5ced8'); box(c,x0-w/2,y1-w/2,x1-x0+w,w*.6,w*.3,'#ffffff'); c.restore();
        },
        shadow(c, C, x, z, r){ const [X,Y,s] = this.P(C,x,0,z); ell(c,X,Y,s*r,s*r*.3,alpha(this.th.sh,.55)) },
        // dibuja un portero con las manos en (hx,hy)
        gk(c, C, bx, hx, hy, o){ const f = stretch(bx,hx,hy); this.shadow(c,C,lerp(f.fx,hx,.35),0,.42+Math.abs(Math.sin(f.a))*.55); const [X,Y,s] = this.P(C,f.fx,f.fy,0), ca = Math.cos(f.a), sa = Math.sin(f.a), dx = hx-f.fx, dy = hy-f.fy, lx = dx*ca-dy*sa, ly = -(dx*sa+dy*ca), up = clamp((Math.hypot(hx-bx,hy-1.05))/.9,0,1), sp = lerp(.52,.15,up), crouch = lerp(.93,1,up), kick = Math.abs(f.a) > .5 ? .22 : 0;
          c.save(); c.translate(X,Y); c.rotate(f.a); c.scale(s,s*crouch); guy(c,Object.assign({hands:[[lx-sp,ly],[lx+sp,ly]],legs:[[-.26-kick*.3,-kick*(f.a>0?1.2:.2)],[.26+kick*.3,-kick*(f.a>0?.2:1.2)]]},o)); c.restore() },
        ballAt(c, C, z0){ const b = this.b, n = this.trail.length, hot = this.ph==='fly' && this.pow > .6; this.trail.forEach((t,i) => { const [X,Y,s] = this.P(C,t[0],t[1],t[2]); c.globalAlpha = i/n*.38; dot(c,X,Y,s*BR*(.3+.65*i/n),Math.abs(this.s.cv) > .3 ? '#ffd23e' : hot ? '#ffb199' : '#fff') }); c.globalAlpha = 1; if (!this.held) this.shadow(c,C,b.x,b.z,.2*Math.max(.4,1-b.y*.16)); const [X,Y,s] = this.P(C,b.x,b.y,b.z); ball(c,X,Y,s*BR,b.r) },
        board(c, y){ // marcador del estadio con los puntos de la tanda
          const W = this.W, w = this.por ? 326 : 330, x = W/2-w/2, hh = 46; box(c,x+3,y+4,w,hh,9,alpha('#15121f',.4)); box(c,x,y,w,hh,9,'#2b2430'); box(c,x+3,y+3,w-6,hh-9,7,'#3b3344'); box(c,W/2-1,y+7,2,hh-17,1,'#5a5066');
          [[YOU,this.me,0],[this.riv,this.ri,1]].forEach(([t,l,s]) => { const cx = W/2+(s?1:-1)*w/4, off = Math.max(0,Math.max(l.length,Math.min(this.me.length,this.ri.length)+1)-ROUND); box(c,cx-w/4+10,y+9,5,28,2.5,t.a==='#24242e'?'#e8b93a':t.a); text(c,t.n,cx+4,y+14,{size:12,body:true,weight:800,color:'#fff6e6',max:w/2-34}); for (let i=0;i<ROUND;i++){ const v = l[i+off], X = cx+4+(i-2)*21, Y = y+30, cur = v===undefined && i+off===l.length && this.side===s && this.ph!=='end'; dot(c,X,Y,6.6,'#211b27'); if (v===undefined){ if (cur) dot(c,X,Y,3+Math.sin(this.T*6)*.9,'#ffe27a') } else { dot(c,X,Y,5.6,v?'#4ccb6a':'#ee4a3f'); if (v) line(c,[[X-2.5,Y+.2],[X-.6,Y+2.2],[X+2.8,Y-2]],1.8,'#fff'); else { line(c,[[X-2,Y-2],[X+2,Y+2]],1.8,'#fff'); line(c,[[X+2,Y-2],[X-2,Y+2]],1.8,'#fff') } } } }) },
        aimUI(c, C){
          const [X,Y,s] = this.P(C,this.aim.x,this.aim.y,0), pulse = 1+Math.sin(this.T*6)*.05, a = this.chg===null ? .8 : 1; const N = 13; for (let i=1;i<N;i++){ const p = i/N, [x,y,q] = this.P(C,this.aim.x*p+this.curve*1.35*Math.sin(Math.PI*p),lerp(BR,this.aim.y,p)+.35*4*p*(1-p),SPOT*(1-p)); c.globalAlpha = a*(.35+.65*((p*3-this.T*1.6)%1+1)%1*.9); dot(c,x,y,q*.042,Math.abs(this.curve) > .25 ? '#ffd23e' : '#fff') }
          c.globalAlpha = a; c.save(); c.translate(X,Y); c.scale(pulse,pulse); c.lineWidth = 7; c.strokeStyle = alpha('#2b2430',.5); c.beginPath(); c.arc(0,0,18,0,TAU); c.stroke(); c.lineWidth = 4; c.strokeStyle = '#ffe27a'; c.beginPath(); c.arc(0,0,18,0,TAU); c.stroke(); for (let i=0;i<4;i++){ c.rotate(TAU/4); box(c,11,-2,12,4,2,'#ffe27a') } dot(c,0,0,3.4,'#ee2f2f'); c.restore(); c.globalAlpha = 1;
          // barra de fuerza
          const x = this.W/2+(this.por?66:78), hh = 112, y = Math.min(this.H-hh-12,this.P(C,0,0,SPOT)[1]-78), v = this.chg===null ? 0 : this.charge(); box(c,x+2,y+3,22,hh,11,alpha('#15121f',.35)); box(c,x,y,22,hh,11,'#2b2430'); c.save(); rr(c,x+4,y+4,14,hh-8,7); c.clip(); const L = hh-8, F = (a,b,k) => { c.fillStyle = k; c.fillRect(x+4,y+4+L*(1-b),14,L*(b-a)) }; F(0,.4,'#f2b632'); F(.4,.62,'#f6d25a'); F(.62,.88,'#4ccb6a'); F(.88,1,'#ee4a3f'); c.fillStyle = alpha('#2b2430',.62); c.fillRect(x+4,y+4,14,L*(1-v)); c.restore(); const my = y+4+L*(1-v); poly(c,[[x-9,my-7],[x+3,my],[x-9,my+7]],'#fff6e6') },
        drawShoot(c){
          const C = this.cam(0), b = this.b, k = this.k; this.back(c,C); this.board(c,this.por?Math.max(10,this.P(C,0,GH,0)[1]-74):8); this.goal(c,C,true); const beh = b.z < -.05 && this.ph!=='aim'; if (beh && this.res==='out') { this.ballAt(c,C) } if (beh && this.res==='goal') this.ballAt(c,C);
          this.gk(c,C,k.bx,k.hx,k.hy,{k:this.riv,shirt:this.riv.gk,glove:'#fff3d6',look:clamp(b.x*.6+(this.guess||0),-1,1),mood:this.ph==='res'?(this.res==='goal'?'sad':'happy'):''}); this.goal(c,C,false); if (this.ph==='aim' && !h.demo || this.ph==='aim' && this.pt > .35) this.aimUI(c,C);
          // tu lanzador, de espaldas
          const r = this.run, por = this.por, x0 = por ? -1.35 : -2.35, e = ease.io(r), kx = lerp(x0,-.42,e)-(this.ph==='fly'||this.ph==='res' ? ease.io(clamp((this.pt+(this.ph==='res'?this.s.T:0)-.18)*2.2,0,1))*(por?.5:1.5) : 0), kz = lerp(12.6,SPOT+.25,e), [X,Y,s] = this.P(C,kx,0,kz), st = this.ph==='run' ? Math.sin(r*13) : 0, hit = this.ph==='fly' || this.ph==='res' ? Math.max(0,1-(this.pt+(this.ph==='res'?this.s.T:0))*1.6) : 0, end = this.ph==='res', joy = end && this.res==='goal' ? Math.abs(Math.sin(this.T*8))*.22 : 0; const dr = () => { this.shadow(c,C,kx,kz,.4); c.save(); c.translate(X,Y-joy*s); c.scale(s,s*(1-hit*.05)); c.rotate(hit*-.12+st*.03);
            guy(c,{k:YOU,back:true,num:10,legs:hit > 0 ? [[-.2,0],[.2+hit*.42,-hit*.5]] : [[-.2,-Math.max(0,st)*.3],[.2,-Math.max(0,-st)*.3]],hands:end ? (this.res==='goal' ? [[-.55,-1.95],[.55,-1.95]] : [[-.2,-1.75],[.2,-1.75]]) : hit > 0 ? [[-.8,-1.15],[.62,-.85]] : [[-.42+st*.1,-.74-Math.max(0,st)*.25],[.42+st*.1,-.74-Math.max(0,-st)*.25]],tilt:end&&this.res!=='goal'?.12:0}); c.restore() };
          if (!beh){ if (b.z < kz){ this.ballAt(c,C); dr() } else { dr(); this.ballAt(c,C) } } else dr() },
        drawKeep(c){
          const C = this.cam(1), b = this.b, g = this.g, s0 = this.s, R = this.riv; this.back(c,C); this.board(c,this.por?Math.max(10,this.P(C,0,0,40)[1]-150):8);
          // el lanzador rival, de frente; el gesto del cuerpo delata (o engaña)
          const r = this.run, far = this.ph==='kfly' || this.ph==='kres', e = ease.io(s0.feint ? (r < .45 ? r*.9 : r < .65 ? .405 : lerp(.405,1,(r-.65)/.35)) : r), kx = lerp(1.7,.42,e), kz = lerp(14.5,SPOT+.3,e), [X,Y,s] = this.P(C,kx,0,kz), z = this.por ? 1.4 : 1.12, st = this.ph==='krun' ? Math.sin(r*15) : 0, hit = this.ph==='kfly' ? Math.max(0,1-this.pt*2) : 0, ln = Math.sign(s0.tx)*(s0.feint?-1:1), cheer = this.ph==='kres' && this.res==='goal';
          this.shadow(c,C,kx,kz,.4*z); c.save(); c.translate(X,Y-(cheer?Math.abs(Math.sin(this.T*9))*s*.3:0)); c.scale(s*z,s*z); c.rotate((this.ph==='krun'?ln*.1*r:0)+hit*.1); guy(c,{k:R,look:far?0:ln*(this.ph==='krun'?1:.3),mood:this.ph==='kres'?(cheer?'happy':'sad'):'',legs:hit > 0 ? [[-.2-hit*.35,-hit*.42],[.2,0]] : [[-.2,-Math.max(0,st)*.28],[.2,-Math.max(0,-st)*.28]],hands:cheer ? [[-.55,-1.95],[.55,-1.95]] : this.ph==='kres' ? [[-.2,-1.72],[.2,-1.72]] : [[-.44+st*.1,-.76],[.44+st*.1,-.76]]}); c.restore();
          this.ballBelow = b.z > .4; if (this.ballBelow) this.ballAt(c,C);
          if (this.ph==='kfly'){ const p = this.pt/s0.T, on = clamp((p-lerp(0,.3,this.d))*6,0,1), [x,y,q] = this.P(C,s0.tx,s0.ty,0), rr1 = lerp(1.05,.3,p)*q; c.globalAlpha = on*.95; c.lineWidth = 7; c.strokeStyle = alpha('#2b2430',.45); c.beginPath(); c.arc(x,y,rr1,0,TAU); c.stroke(); c.lineWidth = 4; c.strokeStyle = mix('#ffe27a','#ff5a3c',p); c.beginPath(); c.arc(x,y,rr1,0,TAU); c.stroke(); dot(c,x,y,4,'#ffe27a'); c.globalAlpha = 1 }
          this.gk(c,C,g.bx,g.x,g.y,{k:YOU,shirt:YOU.gk,glove:'#ffd23e',back:true,num:1}); if (!this.ballBelow) this.ballAt(c,C); this.goal(c,C,false) },
        draw(c){
          const W = this.W, H = this.H; if (this.side===0) this.drawShoot(c); else this.drawKeep(c);
          if (this.th.rain){ c.beginPath(); for (let i=0;i<46;i++){ const x = (i*97.3+this.T*-90)%(W+40), X = x < -20 ? x+W+40 : x, y = (i*61.7+this.T*(520+i%5*60))%(H+30)-15; c.moveTo(X,y); c.lineTo(X-2.6,y+13) } c.lineWidth = 1.4; c.strokeStyle = 'rgba(226,240,248,.42)'; c.stroke() }
          if (this.wipe){ const k = 1-this.wipe, p = k < .5 ? ease.io(k*2) : ease.io((k-.5)*2), q = 70, x0 = k < .5 ? -q : (W+q*2)*p-q, x1 = k < .5 ? (W+q*2)*p-q : W+q*2, R = this.next ? this.side : 1-this.side, a = R ? YOU.a : this.riv.a==='#24242e'?'#e8b93a':this.riv.gk; poly(c,[[x0-q,0],[x1,0],[x1-q,H],[x0-q*2,H]],darken(a,.25)); poly(c,[[x0-q+22,0],[x1-22,0],[x1-q-22,H],[x0-q*2+22,H]],a); if (k > .28 && k < .72) text(c,R?'Tiras tú':'Paras tú',W/2,H/2,{size:this.por?30:38,color:'#fff6e6',stroke:'#2b2430'}) }
        }
      };
    }
  });
})();
