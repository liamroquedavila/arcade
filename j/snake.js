/* Serpiente: una culebra glotona suelta por un huerto visto desde arriba. */
(() => {
  const {clamp, lerp, ease, rng, mix, lighten, darken, alpha, box, dot, poly, rr, sprite, TAU} = Arcade;
  const N = 18, S = 24, B = N*S, DIR = {right:[1,0], down:[0,1], left:[-1,0], up:[0,-1]}, DV = [[1,0],[0,1],[-1,0],[0,-1]], DN = ['right','down','left','up'];
  const wrapN = v => (v%N+N)%N, id = (x,y) => y*N+x;

  /* ---------- Huertos ---------- */
  // g: dos verdes del césped segado · out: hierba de fuera · edge: borde (seto, valla, piedra, nevado) · air: lo que flota · muros [x,y,ancho,alto,tipo]. La fila 9 queda libre a la izquierda para salir.
  const MAPS = [
    {n:'El prado', g:['#a9d95f','#9bcf52'], out:'#6fb045', edge:'seto', air:'mariposa', deco:'#ffffff', bed:['lechuga','zanahoria'], w:[]},
    {n:'Cuatro setos', g:['#9ed65c','#90ca50'], out:'#64a642', edge:'seto', air:'mariposa', deco:'#ffd9ec', bed:['tomate','lechuga'], w:[[3,3,4,1],[11,3,4,1],[3,14,4,1],[11,14,4,1]], k:'seto'},
    {n:'El molinillo', g:['#b5dc6a','#a8d15d'], out:'#7cb34a', edge:'valla', air:'mariposa', deco:'#fff2a8', bed:['zanahoria','col'], w:[[9,1,1,6],[9,12,1,5],[2,5,5,1],[12,13,5,1]], k:'valla'},
    {n:'Las esquinas', g:['#a6d572','#98c965'], out:'#6da44e', edge:'piedra', air:'petalo', deco:'#ffc2d8', bed:['lechuga','tomate'], w:[[1,1,6,1],[11,1,6,1],[1,16,6,1],[11,16,6,1],[1,2,1,5],[1,11,1,5],[16,2,1,5],[16,11,1,5]], k:'piedra'},
    {n:'El patio de macetas', g:['#f0d3a4','#e7c592'], out:'#c99a66', tile:1, edge:'seto', air:'petalo', bed:['tomate','flor'], w:[[4,4,2,2],[12,4,2,2],[4,12,2,2],[12,12,2,2],[8,6,2,2],[8,12,2,2]], k:'maceta'},
    {n:'El calabazar', g:['#d3cb62','#c7bd55'], out:'#a0933f', edge:'valla', air:'hoja', deco:'#e9974a', bed:['calabaza','col'], w:[[3,3,2,2],[13,4,2,2],[6,13,2,2],[13,13,2,2],[9,6,1,1],[3,14,1,1],[15,9,1,1],[8,2,1,1],[11,11,1,1]], k:'calabaza'},
    {n:'El estanque', g:['#93d47c','#85c86f'], out:'#589c56', edge:'piedra', air:'libelula', deco:'#ffffff', bed:['flor','lechuga'], w:[[10,6,5,6],[3,3,4,3],[3,13,5,2]], k:'estanque'},
    {n:'Las madrigueras', g:['#c2d56b','#b5c95e'], out:'#8aa347', edge:'valla', air:'mariposa', deco:'#fff2a8', bed:['zanahoria','zanahoria'], w:[[9,0,1,7],[9,12,1,6]], k:'tronco', holes:[[[4,3],[14,14]],[[14,3],[4,14]]]},
    {n:'Hojas secas', g:['#dcbb5c','#d1ad4f'], out:'#a87d39', edge:'seto', leaf:'#b8622a', air:'hoja', deco:'#d9692e', bed:['calabaza','calabaza'], w:[[3,6,12,1],[3,12,12,1],[14,7,1,2],[3,13,1,2]], k:'tronco'},
    {n:'El almacén', g:['#d9d2c4','#cdc5b5'], out:'#9d9482', tile:1, edge:'piedra', air:'petalo', bed:['col','tomate'], w:[[3,3,1,4],[6,3,1,4],[11,3,1,4],[14,3,1,4],[3,12,1,4],[6,12,1,4],[11,12,1,4],[14,12,1,4]], k:'caja'},
    {n:'Primera nevada', g:['#eaf3f6','#dbe8ee'], out:'#c3d6df', snow:1, edge:'nevado', air:'nieve', bed:['col','col'], w:[[2,2,4,1],[2,3,1,3],[12,2,4,1],[15,3,1,3],[2,15,4,1],[2,12,1,3],[12,15,4,1],[15,12,1,3],[8,5,2,2],[8,12,2,2]], k:'nevado'},
    {n:'El laberinto', g:['#b9dc7c','#abcf6f'], out:'#74a551', dusk:1, edge:'seto', air:'luciernaga', deco:'#ffe0a0', bed:['flor','flor'], w:[[2,2,6,1],[10,2,6,1],[2,3,1,4],[15,3,1,4],[5,5,3,1],[10,5,3,1],[5,12,3,1],[10,12,3,1],[2,15,6,1],[10,15,6,1],[2,11,1,4],[15,11,1,4]], k:'seto'}
  ];
  const mapOf = L => MAPS[(L-1)%MAPS.length], needOf = L => Math.min(20, 7+L);

  /* ---------- Pintura del huerto (todo va en una sola imagen por nivel) ---------- */
  const shadow = (c,x,y,w,h,r,d=7) => { c.fillStyle = 'rgba(28,48,30,.24)'; rr(c,x+d*.7,y+d,w,h,r); c.fill() };
  function hedge(c, x, y, w, h, r, o={}){
    const base = o.leaf || '#3f9a48', side = darken(base,.36), hi = lighten(base,.2);
    if (!o.flat) shadow(c,x+1,y,w-2,h,9);
    box(c,x+1,y+1,w-2,h,8,side); box(c,x+1,y-5,w-2,h,8,base);
    c.save(); rr(c,x+1,y-5,w-2,h,8); c.clip();
    for (let i=0;i<w*h/34;i++){ const px = x+r()*w, py = y-5+r()*h; c.fillStyle = r()<.5 ? darken(base,.13) : hi; c.beginPath(); c.ellipse(px,py,4.2,2.5,r()*3,0,TAU); c.fill() }
    c.fillStyle = alpha(lighten(base,.5),.45); c.fillRect(x+1,y-5,w,3);
    if (o.snow){ c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(x-4,y-9); c.lineTo(x+w+4,y-9); c.lineTo(x+w+4,y+h-15); for (let a=x+w; a>x-8; a-=12) c.quadraticCurveTo(a-6,y+h-15+(r()<.5?9:3),a-12,y+h-15); c.fill(); c.fillStyle = '#d5e6ef'; for (let i=0;i<w*h/150;i++) dot(c,x+r()*w,y+r()*(h-18),1.3,'#d5e6ef') }
    c.restore();
    if (o.bloom) for (let i=0;i<w*h/420;i++){ const px = x+7+r()*(w-14), py = y+r()*(h-12); for (let k=0;k<5;k++) dot(c,px+Math.cos(k*1.257)*2.5,py+Math.sin(k*1.257)*2.5,1.9,o.bloom); dot(c,px,py,1.6,'#ffc13b') }
    if (o.snow) for (let i=0;i<w*h/500;i++){ const px = x+6+r()*(w-12), py = y+h-9-r()*4; dot(c,px,py,2.4,'#d8343f'); dot(c,px-.7,py-.8,.9,'#ff9a90') }
  }
  function planks(c, x, y, w, h, r){ // valla de madera
    shadow(c,x+3,y+3,w-6,h-6,3); const hz = w >= h, n = Math.round((hz?w:h)/S), a = '#c98d55', d = '#8d5a34';
    if (hz){ box(c,x+1,y+6,w-2,13,3,d); box(c,x+1,y+2,w-2,13,3,a); c.fillStyle = '#e0ab72'; c.fillRect(x+3,y+3,w-6,3); c.fillStyle = alpha(d,.5); for (let i=0;i<n;i++) c.fillRect(x+i*S+8+r()*6,y+8,8,1.4) }
    else { box(c,x+5,y+1,14,h-2,3,d); box(c,x+5,y-1,14,h-4,3,a); c.fillStyle = '#e0ab72'; c.fillRect(x+6,y+1,3,h-8); c.fillStyle = alpha(d,.5); for (let i=0;i<n;i++) c.fillRect(x+12,y+i*S+8+r()*6,1.4,8) }
    for (let i=0;i<n;i++){ const px = x+(hz?i*S:0)+3.5, py = y+(hz?0:i*S)+1; box(c,px,py+3,17,18,5,d); box(c,px,py-1,17,18,5,'#dba26a'); box(c,px+2.5,py+1,9,8,3.5,'#edbf8c'); dot(c,px+8.5,py+8,1.7,d) }
  }
  function stone(c, x, y, r, tone='#b3b5ad'){
    const w = S-1, k = mix(tone, r()<.5?'#8f9698':'#cfc8b8', r()*.55), q = 7+r()*3; box(c,x+.5,y+2,w,S-1,q,darken(k,.36)); box(c,x+.5,y-3,w,S-2,q,k); box(c,x+3.5,y-1,w-10,8,4,lighten(k,.35)); dot(c,x+6+r()*11,y+8+r()*7,1.6,darken(k,.16)); dot(c,x+6+r()*11,y+8+r()*7,1.1,darken(k,.16));
  }
  function plantTop(c, x, y, R, r, col, bloom){
    for (let k=0;k<3;k++){ const n = 8-k*2, rad = R*(1-k*.3); for (let i=0;i<n;i++){ const a = i/n*TAU+k*.5+r()*.2; c.save(); c.translate(x,y); c.rotate(a); c.fillStyle = mix(col,['#1d4a2e','#ffffff','#f3ffb8'][k],[.22,0,.3][k]); c.beginPath(); c.ellipse(rad*.55,0,rad*.52,rad*.27,0,0,TAU); c.fill(); c.restore() } }
    if (bloom) for (let i=0;i<4;i++){ const a = i*1.7+r(), px = x+Math.cos(a)*R*.45, py = y+Math.sin(a)*R*.45; for (let k=0;k<5;k++) dot(c,px+Math.cos(k*1.257)*R*.13,py+Math.sin(k*1.257)*R*.13,R*.115,bloom); dot(c,px,py,R*.09,'#ffd24a') }
  }
  function pot(c, x, y, w, r, bloom){
    const m = w/2, cx = x+m, cy = y+m-3; c.fillStyle = 'rgba(28,48,30,.26)'; c.beginPath(); c.ellipse(cx+7,cy+10,m,m*.95,0,0,TAU); c.fill();
    dot(c,cx,cy+5,m-1.5,'#8d4326'); dot(c,cx,cy,m-1.5,'#d9713f'); dot(c,cx-m*.05,cy-m*.06,m*.86,'#ee9560'); dot(c,cx,cy,m*.76,'#a24f2c'); dot(c,cx,cy+1,m*.7,'#5b3a27'); plantTop(c,cx,cy-2,m*.88,r,'#46a34c',bloom);
  }
  function pumpkin(c, x, y, w){
    const m = w/2, cx = x+m, cy = y+m-2; c.fillStyle = 'rgba(28,48,30,.26)'; c.beginPath(); c.ellipse(cx+m*.22,cy+m*.35,m*.98,m*.88,0,0,TAU); c.fill();
    c.fillStyle = '#a94a12'; c.beginPath(); c.ellipse(cx,cy+m*.12,m-.5,m*.9,0,0,TAU); c.fill();
    for (const [dx,rx,k] of [[-.6,.4,'#f08a2c'],[.6,.4,'#cc6119'],[-.33,.42,'#f79a3a'],[.33,.42,'#e07622'],[0,.4,'#ffa945']]){ c.fillStyle = k; c.beginPath(); c.ellipse(cx+dx*m,cy,rx*m,m*.84,0,0,TAU); c.fill() }
    c.fillStyle = '#ffd28a'; c.beginPath(); c.ellipse(cx-m*.4,cy-m*.42,m*.1,m*.22,.5,0,TAU); c.fill(); dot(c,cx,cy-m*.08,m*.24,'#3f7a35'); box(c,cx-m*.09,cy-m*.38,m*.22,m*.36,2,'#5f9a45');
  }
  function pond(c, x, y, w, h, r){
    box(c,x,y+3,w,h-1,16,'#7d857f'); box(c,x,y-1,w,h,16,'#c2c5b8');
    const per = []; for (let a=x+9;a<x+w-6;a+=15) per.push([a,y+4],[a,y+h-5]); for (let b=y+16;b<y+h-10;b+=15) per.push([x+5,b],[x+w-5,b]);
    for (const [a,b] of per){ const k = mix('#aeb3a8','#d8d3c2',r()); c.fillStyle = darken(k,.3); c.beginPath(); c.ellipse(a,b+1.6,7.4,5.6,0,0,TAU); c.fill(); c.fillStyle = k; c.beginPath(); c.ellipse(a,b-.6,7.2,5.2,0,0,TAU); c.fill() }
    box(c,x+10,y+9,w-20,h-19,11,'#1f7f9d'); box(c,x+10,y+13,w-20,h-23,11,'#3fb4cb'); c.save(); rr(c,x+10,y+13,w-20,h-23,11); c.clip();
    c.fillStyle = '#6fd0dc'; c.beginPath(); c.ellipse(x+w*.38,y+h*.38,w*.26,h*.13,-.2,0,TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2; c.lineCap = 'round'; for (let i=0;i<4;i++){ const a = x+18+r()*(w-50), b = y+20+r()*(h-40); c.beginPath(); c.moveTo(a,b); c.lineTo(a+9+r()*8,b); c.stroke() } c.restore();
    const lp = Math.max(2,Math.round(w*h/2600)); for (let i=0;i<lp;i++){ const a = x+24+(w-48)*((i*.618+.15)%1), b = y+24+(h-48)*((i*.38+.2)%1); c.fillStyle = 'rgba(10,60,80,.3)'; c.beginPath(); c.arc(a+2,b+3,8.5,.5,5.9); c.lineTo(a+2,b+3); c.fill(); c.fillStyle = '#3f9f57'; c.beginPath(); c.arc(a,b,8.5,.5,5.9); c.lineTo(a,b); c.fill(); c.fillStyle = '#69c06a'; c.beginPath(); c.arc(a-1,b-1,5.6,.6,5.7); c.lineTo(a,b); c.fill();
      if (i%2===0){ for (let k=0;k<6;k++) dot(c,a+3+Math.cos(k*1.05)*3.3,b-3+Math.sin(k*1.05)*3.3,2.4,'#ffb3d1'); dot(c,a+3,b-3,2.2,'#fff3b0') } }
  }
  function log(c, x, y, w, h, r){
    const hz = w >= h; shadow(c,x+1,y+2,w-2,h-4,9);
    if (hz){ box(c,x+1,y+3,w-2,20,10,'#5f3f2a'); box(c,x+1,y-2,w-2,20,10,'#94663f'); box(c,x+10,y,w-22,5,2.5,'#b98a5c'); c.strokeStyle = '#75502f'; c.lineWidth = 1.7; c.lineCap = 'round'; for (let i=0;i<w/20;i++){ const a = x+14+r()*(w-46), b = y+7+r()*8; c.beginPath(); c.moveTo(a,b); c.lineTo(a+8+r()*9,b); c.stroke() } c.fillStyle = '#e6bf8a'; c.beginPath(); c.ellipse(x+w-8,y+8,6,9.5,0,0,TAU); c.fill(); c.strokeStyle = '#b98a5c'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x+w-8,y+8,3,5.4,0,0,TAU); c.stroke() }
    else { box(c,x+2,y+2,20,h-2,10,'#5f3f2a'); box(c,x+2,y-3,20,h-3,10,'#94663f'); box(c,x+4.5,y+13,5,h-26,2.5,'#b98a5c'); c.strokeStyle = '#75502f'; c.lineWidth = 1.7; c.lineCap = 'round'; for (let i=0;i<h/20;i++){ const a = x+11+r()*7, b = y+16+r()*(h-44); c.beginPath(); c.moveTo(a,b); c.lineTo(a,b+8+r()*8); c.stroke() } c.fillStyle = '#e6bf8a'; c.beginPath(); c.ellipse(x+12,y+5,9.5,6.5,0,0,TAU); c.fill(); c.strokeStyle = '#b98a5c'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x+12,y+5,5.4,3.3,0,0,TAU); c.stroke() }
    for (let i=0;i<w*h/2200;i++) { const a = x+5+r()*(w-10), b = y+3+r()*(h-10); dot(c,a,b,4,'#5d9a3f'); dot(c,a-1,b-1.2,2.6,'#86bd55') }
  }
  function crate(c, x, y, r){
    box(c,x+.5,y+3,S-1,S-1,3,'#7a4e2d'); box(c,x+.5,y-3,S-1,S-1,3,'#d09a60'); box(c,x+4,y+.5,S-8,S-8,2,'#5d3b24'); const k = Math.floor(r()*3), col = [['#e8473f','#ff8d78'],['#f0a02c','#ffd07a'],['#7bb83f','#b9e27a']][k];
    c.save(); rr(c,x+4,y+.5,S-8,S-8,2); c.clip(); for (const [a,b] of [[8,5],[15,6],[7,12],[13.5,13],[18.5,12]]){ dot(c,x+a,y+b,4,darken(col[0],.2)); dot(c,x+a-.4,y+b-.5,3.4,col[0]); dot(c,x+a-1.3,y+b-1.5,1.2,col[1]) } c.restore(); c.strokeStyle = '#e8bb84'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x+2.5,y-1.5); c.lineTo(x+S-3,y-1.5); c.stroke();
  }
  function crop(c, k, x, y, r, snow){
    c.fillStyle = 'rgba(30,20,10,.28)'; c.beginPath(); c.ellipse(x+3,y+5,11,9,0,0,TAU); c.fill();
    if (k==='lechuga') plantTop(c,x,y,12.5,r,'#7cc744'); else if (k==='col') plantTop(c,x,y,12.5,r,snow?'#a7c7bd':'#8a6fb0');
    else if (k==='zanahoria'){ dot(c,x,y+2,5,'#f07f24'); dot(c,x-1.2,y+.8,2.6,'#ffab57'); for (let i=0;i<7;i++){ const a = i*.9+r(); c.strokeStyle = i%2?'#3f9a48':'#62b952'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x+Math.cos(a)*7,y+Math.sin(a)*4-3,x+Math.cos(a)*12,y+Math.sin(a)*10); c.stroke() } }
    else if (k==='tomate'){ plantTop(c,x,y,12.5,r,'#4c9f45'); for (const [a,b] of [[-5,3],[5,-3],[3,6]]){ dot(c,x+a,y+b,3.9,'#b92d2a'); dot(c,x+a-.5,y+b-.5,3.2,'#ee4d3e'); dot(c,x+a-1.3,y+b-1.4,1.1,'#ffb0a0') } }
    else if (k==='flor') plantTop(c,x,y,12.5,r,'#57a84f',['#ff8fb8','#ffffff','#ffb23e','#b58cf0'][Math.floor(r()*4)]);
    else { plantTop(c,x-3,y+2,12,r,'#5f9a45'); pumpkin(c,x-8,y-8,18) }
  }
  function bed(c, x, y, w, h, k, r, M){
    c.fillStyle = 'rgba(28,48,30,.2)'; rr(c,x+5,y+7,w,h,7); c.fill(); box(c,x,y+3,w,h,7,'#7a4e2d'); box(c,x,y-1,w,h,7,'#c08a55'); box(c,x+5,y+4,w-10,h-10,4,M.snow?'#c9d9e0':'#6d4a33'); c.fillStyle = M.snow?'#b7cad4':'#5b3c29'; for (let b=y+14;b<y+h-10;b+=13) { rr(c,x+9,b,w-18,3,1.5); c.fill() }
    const nx = Math.max(1,Math.floor((w-14)/30)), ny = Math.max(1,Math.floor((h-12)/31)); for (let j=0;j<ny;j++) for (let i=0;i<nx;i++) crop(c,k,x+w/2+(i-(nx-1)/2)*30+r()*2-1,y+h/2-1+(j-(ny-1)/2)*31+r()*2-1,r,M.snow);
  }
  function can(c, x, y){ // regadera
    c.fillStyle = 'rgba(28,48,30,.24)'; c.beginPath(); c.ellipse(x+6,y+9,24,16,0,0,TAU); c.fill(); c.strokeStyle = '#1f6f86'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(x+10,y); c.lineTo(x+31,y-13); c.stroke(); dot(c,x+33,y-14,7,'#1f6f86'); dot(c,x+33,y-15,5.5,'#62c3d2'); for (const [a,b] of [[-2,0],[2,1],[0,-3],[1.5,-2]]) dot(c,x+33+a,y-15+b,.9,'#1f6f86');
    dot(c,x,y+3,17,'#1f6f86'); dot(c,x,y,17,'#35a3b8'); dot(c,x-1,y-1.5,12.5,'#1c5f74'); c.fillStyle = '#5cc9e6'; c.beginPath(); c.arc(x-1,y-1.5,12.5,.3,3.5); c.fill(); c.strokeStyle = '#8fe0ea'; c.lineWidth = 5; c.beginPath(); c.moveTo(x-19,y+7); c.quadraticCurveTo(x-6,y-6,x+9,y-9); c.stroke();
  }
  function paintBoard(c, M, L, W, H, OX, OY, open, extra, holes){
    const r = rng(L*131+7), leaf = M.leaf || (M.k==='calabaza' ? '#7f9a3c' : '#3f9a48');
    c.fillStyle = M.out; c.fillRect(0,0,W,H);
    for (let i=0;i<W*H/900;i++){ const x = r()*W, y = r()*H; c.fillStyle = r()<.5 ? darken(M.out,.1) : lighten(M.out,.12); if (M.tile){ rr(c,x,y,10+r()*14,3,1.5); c.fill() } else { c.beginPath(); c.moveTo(x-3,y+4); c.lineTo(x-1,y-4); c.lineTo(x,y+2); c.lineTo(x+3,y-3); c.lineTo(x+3,y+4); c.fill() } }
    // bancales alrededor
    const mx = OX-44, my = OY-44, sl = L%3, sr = (L+1)%3; if (mx > 36) for (const [x,k] of [[10,M.bed[0]],[W-mx-10,M.bed[1]]]){ const bh = (H-52)/3; for (let j=0;j<3;j++){ if (j===(x>20?sr:sl)){ const cx = x+mx/2; if (mx > 74){ x>20 ? (can(c,cx-10,j*(bh+16)+bh/2-8), [0,1,2].forEach(i => { shadow(c,cx-32+i*24,j*(bh+16)+bh/2+34,S-2,S,4,5) }), [0,1,2].forEach(i => crate(c,cx-32+i*24,j*(bh+16)+bh/2+34,r))) : (pot(c,cx-26,20+j*(bh+16)+10,46,r,'#ff8fb8'), pot(c,cx+2,20+j*(bh+16)+62,34,r,'#ffffff')) } else pot(c,cx-18,26+j*(bh+16)+bh/2-18,36,r,'#ffffff'); continue } bed(c,x,10+j*(bh+16),mx,bh,k,r,M) } }
    if (my > 36) for (const [y,k] of [[10,M.bed[0]],[H-my-10,M.bed[1]]]){ const bw = (W-52)/3; for (let j=0;j<3;j++){ if (j===(y>20?sr:sl)){ y>20 ? can(c,10+j*(bw+16)+bw/2-8,y+my/2) : pot(c,10+j*(bw+16)+bw/2-20,y+my/2-20,40,r,'#ff8fb8'); continue } bed(c,10+j*(bw+16),y,bw,my,k,r,M) } }
    // césped segado a cuadros, dos casillas por cuadro de siega
    c.save(); c.translate(OX,OY);
    if (open){ box(c,-9,-9,B+18,B+18,12,lighten(M.out,.22)) }
    for (let y=0;y<N;y++) for (let x=0;x<N;x++){ const k = (x+y)%2; c.fillStyle = M.g[k]; c.fillRect(x*S,y*S,S+.5,S+.5);
      if (M.tile){ c.fillStyle = lighten(M.g[k],.28); c.fillRect(x*S+1,y*S+1,S-2,1.6); c.fillStyle = darken(M.g[k],.13); c.fillRect(x*S,y*S+S-1.2,S,1.4); c.fillRect(x*S+S-1.2,y*S,1.4,S); if (r()<.1){ c.strokeStyle = darken(M.g[k],.16); c.lineWidth = 1.2; c.beginPath(); c.moveTo(x*S+5,y*S+6); c.lineTo(x*S+11,y*S+12); c.lineTo(x*S+10,y*S+18); c.stroke() } }
      else if (M.snow){ if (r()<.35) dot(c,x*S+r()*S,y*S+r()*S,1.3,'#ffffff') }
      else { c.strokeStyle = k ? darken(M.g[k],.055) : lighten(M.g[k],.1); c.lineWidth = 1.5; c.beginPath(); for (let i=0;i<3;i++){ const a = x*S+4+r()*(S-8), b = y*S+8+r()*(S-10); c.moveTo(a-2,b-4); c.lineTo(a,b); c.lineTo(a+2.5,b-3.5) } c.stroke() } }
    const wall = new Set(); for (const [x,y,w,h] of [...M.w,...extra]) for (let i=0;i<w;i++) for (let j=0;j<h;j++) wall.add(id(x+i,y+j));
    if (M.deco) for (let i=0;i<20;i++){ const x = r()*N|0, y = r()*N|0; if (wall.has(id(x,y))) continue; const a = x*S+6+r()*12, b = y*S+6+r()*12; if (M.air==='hoja'){ c.save(); c.translate(a,b); c.rotate(r()*6); c.fillStyle = alpha([M.deco,'#c4502a','#e9b54a'][i%3],.75); c.beginPath(); c.ellipse(0,0,5,2.6,0,0,TAU); c.fill(); c.restore() } else { for (let k=0;k<5;k++) dot(c,a+Math.cos(k*1.257)*1.9,b+Math.sin(k*1.257)*1.9,1.35,alpha(M.deco,.9)); dot(c,a,b,1.2,'#f0b53a') } }
    // borde
    const bo = {leaf, snow:M.edge==='nevado', bloom:M.edge==='seto' && !M.leaf ? (M.deco||'#ff9fc0') : null};
    if (!open){ c.fillStyle = 'rgba(28,48,30,.2)'; c.fillRect(0,0,B,9); c.fillRect(0,9,7,B-9);
      if (M.edge==='seto'||M.edge==='nevado'){ hedge(c,-24,-24,B+48,24,r,{...bo,flat:1}); hedge(c,-24,-6,24,B+12,r,{...bo,flat:1}); hedge(c,B,-6,24,B+12,r,bo); hedge(c,-24,B+1,B+48,24,r,bo) }
      else if (M.edge==='valla'){ planks(c,-24,-24,B+48,24,r); planks(c,-24,0,24,B,r); planks(c,B,0,24,B,r); planks(c,-24,B,B+48,24,r) }
      else for (let i=-1;i<=N;i++) for (const [x,y] of i<0||i===N ? [...Array(N+2)].map((_,j) => [j-1,i]) : [[-1,i],[N,i]]) stone(c,x*S,y*S,r) }
    else { // sin bordes: baldosas con flechas en cada lado
      c.fillStyle = alpha(darken(M.out,.35),.55); for (const [x,y,a] of [[B/2,-5,-Math.PI/2],[B/2,B+5,Math.PI/2],[-5,B/2,Math.PI],[B+5,B/2,0]]) for (const o of [-150,-50,50,150]){ c.save(); c.translate(x+(a%Math.PI?o:0),y+(a%Math.PI?0:o)); c.rotate(a); c.beginPath(); c.moveTo(-3,-6); c.lineTo(3.5,0); c.lineTo(-3,6); c.closePath(); c.fill(); c.restore() } }
    // madrigueras
    holes.forEach((p,i) => { for (const [x,y] of p){ const a = x*S+12, b = y*S+12, k = ['#e8605a','#4f9fd8'][i%2]; c.fillStyle = 'rgba(28,48,30,.22)'; c.beginPath(); c.ellipse(a+3,b+5,17,14,0,0,TAU); c.fill(); for (let q=0;q<11;q++){ const t = q/11*TAU; dot(c,a+Math.cos(t)*13,b+Math.sin(t)*11.5,4.6,q%2?'#8a5a36':'#a06c42') } c.fillStyle = '#b9824f'; c.beginPath(); c.ellipse(a,b,13.4,11.8,0,0,TAU); c.fill(); c.fillStyle = k; c.beginPath(); c.ellipse(a,b,11.6,10,0,0,TAU); c.fill(); c.fillStyle = '#2b1a14'; c.beginPath(); c.ellipse(a,b+.8,9.6,8.2,0,0,TAU); c.fill(); c.fillStyle = '#4a2e20'; c.beginPath(); c.ellipse(a,b+4.5,6.5,3.4,0,0,TAU); c.fill() } });
    // muros, de arriba abajo para que las sombras caigan bien
    [...M.w.map(q => [...q,M.k]), ...extra.map(q => [...q,'maceta'])].sort((a,b) => a[1]-b[1]).forEach(([x,y,w,h,k]) => { const X = x*S, Y = y*S, w2 = w*S, h2 = h*S;
      if (k==='seto'||k==='nevado') hedge(c,X,Y,w2,h2,r,{leaf, snow:k==='nevado', bloom:k==='seto'?(M.deco||null):null}); else if (k==='valla') planks(c,X,Y,w2,h2,r); else if (k==='tronco') log(c,X,Y,w2,h2,r); else if (k==='estanque') pond(c,X,Y,w2,h2,r);
      else if (k==='maceta') pot(c,X,Y,w2,r,['#ff7fae','#ffffff','#ffb23e'][Math.floor(r()*3)]); else if (k==='calabaza') pumpkin(c,X,Y,w2);
      else { shadow(c,X+1,Y,w2-2,h2,6); for (let j=0;j<h;j++) for (let i=0;i<w;i++) k==='caja' ? crate(c,X+i*S,Y+j*S,r) : stone(c,X+i*S,Y+j*S,r) } });
    c.restore();
    if (M.dusk){ const g = c.createLinearGradient(0,0,W,H); g.addColorStop(0,'#ffe3a8'); g.addColorStop(.55,'#f2b3a0'); g.addColorStop(1,'#9d94d0'); c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = g; c.fillRect(0,0,W,H); c.restore() }
  }

  /* ---------- Frutas (40 x 40, centro 20,20) ---------- */
  const leafs = (c,x,y,k=1) => { c.fillStyle = '#2f8a3f'; c.beginPath(); c.ellipse(x+4*k,y-1.5*k,5.5*k,2.7*k,-.5,0,TAU); c.fill(); c.fillStyle = '#62bb4e'; c.beginPath(); c.ellipse(x+3.4*k,y-2*k,4*k,1.4*k,-.5,0,TAU); c.fill() };
  const ball = (c,x,y,R,a,b,d) => { dot(c,x,y,R,d); dot(c,x-.6,y-.9,R-1.1,a); dot(c,x-R*.18,y-R*.2,R*.66,mix(a,b,.55)); c.fillStyle = lighten(b,.55); c.beginPath(); c.ellipse(x-R*.42,y-R*.45,R*.24,R*.15,-.7,0,TAU); c.fill() };
  const FR = {
    manzana(c,g){ const a = g?'#ffc62e':'#ea4335', b = g?'#fff0a0':'#ff8a70', d = g?'#b67a0c':'#a5231f'; dot(c,15.5,21,9.4,d); dot(c,24.5,21,9.4,d); dot(c,20,24.5,8.6,d); dot(c,15.8,20.2,8.3,a); dot(c,24.2,20.2,8.3,a); dot(c,20,23.4,7.8,a); dot(c,16,18.6,4.6,mix(a,b,.6)); c.fillStyle = '#fff'; c.globalAlpha = .8; c.beginPath(); c.ellipse(13.6,16.4,2.6,1.6,-.7,0,TAU); c.fill(); c.globalAlpha = 1; c.fillStyle = '#6b4526'; c.beginPath(); c.moveTo(19,15); c.quadraticCurveTo(19,9,22,7); c.lineTo(23.5,8.5); c.quadraticCurveTo(21,11,21,15); c.fill(); leafs(c,22,11) },
    fresa(c){ const p = (k,s) => { c.save(); c.translate(20,21); c.scale(s,s); c.beginPath(); c.moveTo(0,13); c.bezierCurveTo(-9,8,-13,0,-10,-6); c.quadraticCurveTo(-6,-11,0,-8); c.quadraticCurveTo(6,-11,10,-6); c.bezierCurveTo(13,0,9,8,0,13); c.fillStyle = k; c.fill(); c.restore() }; p('#a81f35',1.04); c.save(); c.translate(-.5,-.8); p('#f0405a',.92); c.restore(); c.fillStyle = '#ff8b98'; c.beginPath(); c.ellipse(14.5,17.5,3,4,.5,0,TAU); c.fill(); for (const [x,y] of [[15,22],[20,19],[25,20],[18,27],[23,26],[20.5,31]]){ c.fillStyle = '#ffe08a'; c.beginPath(); c.ellipse(x,y,1,1.6,0,0,TAU); c.fill() } for (let i=0;i<5;i++){ c.save(); c.translate(20,12.5); c.rotate(-1.3+i*.65); c.fillStyle = i%2?'#62bb4e':'#38963f'; c.beginPath(); c.ellipse(0,-.5,2.4,6.4,0,0,TAU); c.fill(); c.restore() } },
    pera(c){ const p = (k,o) => { c.fillStyle = k; c.beginPath(); c.moveTo(20,8+o); c.bezierCurveTo(27-o,8+o,24,16,28.5-o*.6,21); c.bezierCurveTo(33-o,29,26,34-o,20,34-o); c.bezierCurveTo(14,34-o,7+o,29,11.5+o*.6,21); c.bezierCurveTo(16,16,13+o,8+o,20,8+o); c.fill() }; p('#7e9a1e',0); p('#bcd83c',1.3); c.fillStyle = '#e3f28a'; c.beginPath(); c.ellipse(15.5,24,3.2,5.4,.3,0,TAU); c.fill(); c.fillStyle = '#6b4526'; c.fillRect(19,4,2.4,6); leafs(c,21,7,.9) },
    naranja(c){ ball(c,20,21,11,'#f78b1e','#ffc060','#bd5b0c'); dot(c,20,12.5,1.8,'#7a4a12'); leafs(c,20,11.5) },
    uva(c){ for (const [x,y] of [[13.5,15],[20,14],[26.5,15],[16.5,20.5],[23.5,20.5],[20,26.5]]) ball(c,x,y,5.2,'#8a4bc4','#c79af0','#54267f'); c.fillStyle = '#6b4526'; c.fillRect(19,5,2.2,6); leafs(c,20.5,8.5,1.1) },
    sandia(c){ const p = (R,k) => { c.fillStyle = k; c.beginPath(); c.arc(20,14,R,0,Math.PI); c.closePath(); c.fill() }; c.save(); c.translate(20,20); c.rotate(-.35); c.translate(-20,-19); p(16,'#23723c'); p(14.4,'#5cb553'); p(12.6,'#e9f6c8'); p(11.2,'#f0475a'); c.fillStyle = '#ff8c94'; c.fillRect(10,14,14,2.4); for (const [x,y] of [[14,19],[20,21.5],[26,19],[17,23]]){ c.fillStyle = '#3a1a1e'; c.beginPath(); c.ellipse(x,y,1.1,1.8,0,0,TAU); c.fill() } c.restore() },
    cereza(c){ c.strokeStyle = '#4f8a35'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(13,24); c.quadraticCurveTo(15,13,23,8); c.moveTo(27,25); c.quadraticCurveTo(27,15,23,8); c.stroke(); ball(c,13,25.5,7,'#d8243c','#ff8b90','#8d1228'); ball(c,27,26.5,7,'#d8243c','#ff8b90','#8d1228'); leafs(c,22,9,1.1) },
    limon(c){ c.save(); c.translate(20,21); c.rotate(-.5); for (const [k,s] of [['#c4940f',1],['#ffdc3a',.88]]){ c.fillStyle = k; c.beginPath(); c.ellipse(0,0,11.5*s,8.8*s,0,0,TAU); c.fill(); c.beginPath(); c.ellipse(11.5*s,0,3.4*s,3*s,0,0,TAU); c.fill(); c.beginPath(); c.ellipse(-11.5*s,0,2.6*s,2.6*s,0,0,TAU); c.fill() } c.fillStyle = '#fff4a6'; c.beginPath(); c.ellipse(-3,-3.4,4.6,2,-.1,0,TAU); c.fill(); c.restore(); leafs(c,27,13) }
  };
  const KINDS = Object.keys(FR), JUICE = {manzana:'#ea4335',fresa:'#f0405a',pera:'#bcd83c',naranja:'#f78b1e',uva:'#8a4bc4',sandia:'#f0475a',cereza:'#d8243c',limon:'#ffdc3a'};

  /* ---------- Música: de puntillas entre las lechugas ---------- */
  const E = s => s.replace(/\|/g,' ').trim().split(/\s+/).map(n => n==='.' ? '. .' : n==='-' ? '- -' : n+' -').join(' ');
  const CH = {C:'E4+G4',Am:'E4+A4',F:'F4+A4',G:'D4+G4',Dm:'F4+A4',Em:'E4+G4',E7:'D4+G#4'}, BS = {C:['C3','G2'],Am:['A2','E3'],F:['F2','C3'],G:['G2','D3'],Dm:['D3','A2'],Em:['E2','B2'],E7:['E2','G#2']};
  const PRG = 'C Am F G C E7 Am G F G Em Am Dm G C C'.split(' ');
  const song = {bpm:104, swing:.3, tracks:[
    {w:'triangle', v:.18, len:.62, seq:E(`G4 . E4 G4 C5 . G4 . | A4 . C5 B4 A4 . E4 . | F4 A4 C5 . D5 C5 A4 . | B4 . D5 B4 G4 - . . | G4 . E4 G4 C5 . E5 . | D5 . B4 G#4 E4 . G#4 B4 | C5 . B4 C5 A4 . . E4 | G4 A4 B4 D5 G5 - . . |
      A5 . F5 . C5 . F5 A5 | G5 . D5 . B4 . D5 G5 | E5 . G5 E5 B4 . E5 . | C5 . E5 C5 A4 - . . | D5 E5 F5 . A4 . D5 . | B4 . D5 F5 E5 . D5 . | C5 . G4 . E4 . G4 B4 | C5 - . C5 C5 . . .`)},
    {w:'square', v:.032, len:.35, lp:1300, seq:E(PRG.map(k => `. ${CH[k]} . ${CH[k]} . ${CH[k]} . ${CH[k]}`).join(' '))},
    {w:'triangle', v:.24, len:.55, seq:E(PRG.map((k,i) => `${BS[k][0]} . . . ${BS[k][1]} . ${i%4===3 ? BS[k][0]+' '+BS[k][1] : '. .'}`).join(' '))},
    {w:'sine', v:.05, len:.8, seq:E(`. . . . . . E5 G5 | . . . . . . C5 E5 | . . . . . . . . | . . . . . D5 G5 B5 | . . . . . . . . | . . . . . . . . | . . . . . . C5 E5 | . . . . . . . . | F4 - - - A4 - - - | G4 - - - B4 - - - | G4 - - - E4 - - - | A4 - - - C5 - - - | F4 - - - A4 - - - | G4 - - - F4 - - - | E4 - - - . . . . | . . . . . . . .`)}
  ], drums:{k:'x.......x.......|x.......x..x....', s:'....x.......x...', h:'x...x..xx...x.x.'}};

  const SK = {rim:'#262a7c', body:'#4757d6', light:'#7486f2', gem:'#ffd04a', gemD:'#e79a22'};

  Arcade.add({
    id:'snake', name:'Serpiente', w:480, h:480, color:'#4cc34a', world:'#64a642',
    tagline:'Cómete el huerto entero sin morderte la cola.',
    how:[['Flechas, WASD o deslizar','Girar'],['Fruta seguida','Combo hasta x5'],['Fruta dorada','Vale mucho, dura poco'],['Madrigueras','Entras por una y sales por la otra']],
    levels:'libre', levelNames:n => mapOf(n).n, scoreName:'Puntos',
    options:[{id:'modo', label:'Muros', choices:[{id:'normal',label:'Normal'},{id:'libre',label:'Sin bordes'}]}],
    trophies:[
      {id:'primero', name:'Fuera de la cesta', desc:'Supera tu primer huerto'},
      {id:'combo', name:'Atracón', desc:'Encadena un combo x5'},
      {id:'oro', name:'Paladar de oro', desc:'Come 3 frutas doradas en una partida'},
      {id:'larga', name:'Manguera viva', desc:'Mide 35 casillas'},
      {id:'laberinto', name:'Dueña del huerto', desc:'Supera El laberinto, el huerto 12'}],
    song, demoLevel:2,
    pad:[{a:'up',label:'▲',area:'u'},{a:'left',label:'◀',area:'l'},{a:'down',label:'▼',area:'d'},{a:'right',label:'▶',area:'r'}],
    view:a => a >= 1 ? {w:Math.round(clamp(480*a,480,780)), h:480} : {w:480, h:Math.round(clamp(480/a,480,640))},
    create(h){
      const fx = h.fx;
      return {
        W:480, H:480,
        get ox(){ return Math.round((this.W-B)/2) }, get oy(){ return Math.round((this.H-B)/2) },
        start(level, carry){
          if (!carry) Object.assign(this, {golds:0, eaten:0, maxCombo:0, longest:0});
          const M = mapOf(level), loop = Math.floor((level-1)/MAPS.length);
          Object.assign(this, {M, open:h.opt('modo')==='libre', need:needOf(level), got:0, acc:0, wait:.55, dir:{x:1,y:0}, q:[], grow:0, old:null, food:null, gold:null, eat:null, combo:0, comboT:0, comboMax:1, bulges:[], t:0, ha:0, mouth:0, tongue:0, tongueT:1.5, blinkT:2, happy:false, dead:false, deadT:0, chain:0, decided:false, starve:0, anc:null, extra:[], kick:0});
          this.s = [5,4,3,2].map(x => ({x,y:9})); this.vl = 3; this.wall = new Uint8Array(N*N);
          for (const [x,y,w,hh] of M.w) for (let i=0;i<w;i++) for (let j=0;j<hh;j++) this.wall[id(x+i,y+j)] = 1;
          // segunda vuelta: macetas sueltas de más, sin tapar pasos
          for (let n=0, tries=0; n<loop*3 && n<9 && tries<200; tries++){ const x = h.ri(1,N-2), y = h.ri(1,N-2); if (Math.abs(y-9)<2) continue; let free = true; for (let a=-1;a<2;a++) for (let b=-1;b<2;b++) if (this.wall[id(x+a,y+b)]) free = false; if (free){ this.wall[id(x,y)] = 1; this.extra.push([x,y,1,1]); n++ } }
          this.holes = M.holes ? M.holes.map(p => p.map(q => q.slice())) : loop ? this.findHoles() : [];
          this.warp = new Map(); for (const [a,b] of this.holes){ this.warp.set(id(...a),{x:b[0],y:b[1]}); this.warp.set(id(...b),{x:a[0],y:a[1]}) }
          this.food = this.place();
        },
        findHoles(){ const ok = []; for (let y=3;y<N-3;y++) for (let x=3;x<N-3;x++){ if (Math.abs(y-9)<2) continue; let f = true; for (const [a,b] of DV) for (let k=0;k<4;k++) { const X = x+a*k, Y = y+b*k; if (X<0||Y<0||X>=N||Y>=N||this.wall[id(X,Y)]) f = false } if (f) ok.push([x,y]) }
          const a = ok.length && h.pick(ok), far = a ? ok.filter(b => Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1]) > 9) : []; return far.length ? [[a,h.pick(far)]] : [] },
        get iv(){ return Math.max(.068, .146-(this.level-1)*.005-this.got*.0012) },
        // casilla a la que se llega; null si hay muro
        go(x,y,dx,dy){ let X = x+dx, Y = y+dy; if (this.open){ X = wrapN(X); Y = wrapN(Y) } else if (X<0||Y<0||X>=N||Y>=N) return null; if (this.wall[id(X,Y)]) return null; return this.warp.get(id(X,Y)) || {x:X,y:Y} },
        place(){
          const busy = new Uint8Array(N*N), hd = this.s[0]; for (const p of this.s) busy[id(p.x,p.y)] = 1; for (const k of this.warp ? this.warp.keys() : []) busy[k] = 1; for (const o of [this.food,this.gold]) if (o) busy[id(o.x,o.y)] = 1;
          const ok = []; for (let y=0;y<N;y++) for (let x=0;x<N;x++){ if (busy[id(x,y)]||this.wall[id(x,y)]) continue; const d = Math.abs(x-hd.x)+Math.abs(y-hd.y); if (d < 3) continue; let n = 0; for (const [a,b] of DV) if (this.go(x,y,a,b)) n++; if (n > 1) ok.push([x,y]) }
          const [x,y] = ok.length ? h.pick(ok) : [0,0]; return {x, y, k:h.pick(KINDS), born:this.t};
        },
        input(a){
          const D = DIR[a]; if (!D || this.dead) return; const last = this.q.length ? this.q[this.q.length-1] : this.dir;
          if ((D[0]===-last.x && D[1]===-last.y) || (D[0]===last.x && D[1]===last.y) || this.q.length >= 2) return;
          this.q.push({x:D[0],y:D[1]}); h.sfx('move',{pitch:1+this.q.length*.15}); if (this.wait > .1) this.wait = .1;
        },
        // deslizar: gira en cuanto el dedo recorre un poco, sin levantarlo
        pointer(e){
          if (e.type==='down') this.anc = {x:e.x,y:e.y}; else if (e.type==='up') this.anc = null;
          else if (e.type==='move' && this.anc){ const dx = e.x-this.anc.x, dy = e.y-this.anc.y; if (Math.max(Math.abs(dx),Math.abs(dy)) > 20){ this.input(Math.abs(dx) > Math.abs(dy) ? (dx>0?'right':'left') : (dy>0?'down':'up')); this.anc = {x:e.x,y:e.y} } }
        },
        anim(dt){
          this.t += dt; const want = Math.atan2(this.dir.y,this.dir.x); let d = want-this.ha; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; this.ha += d*Math.min(1,dt*24);
          this.vl += clamp(this.s.length-1-this.vl, -dt*20, dt/(this.iv*1.7)); for (const b of this.bulges) b.d += dt*13; this.bulges = this.bulges.filter(b => b.d < this.s.length+2);
          this.tongueT -= dt; if (this.tongueT < 0) this.tongueT = 1.6+Math.random()*2.2; this.tongue = this.tongueT < .45 ? Math.abs(Math.sin(this.tongueT/.45*Math.PI*2)) : 0;
          this.blinkT -= dt; if (this.blinkT < 0) this.blinkT = 2+Math.random()*3;
          const f = this.near(), hd = this.s[0]; let m = 0; if (f && !this.dead){ const q = Math.abs(f.x-hd.x)+Math.abs(f.y-hd.y); m = q<=1 ? 1 : q<=2 ? .75 : q<=3 ? .35 : 0 } if (this.eat) m = 1; this.mouth += (m-this.mouth)*Math.min(1,dt*(m>this.mouth?16:26));
        },
        near(){ const p = this.s[0], q = o => o ? Math.abs(o.x-p.x)+Math.abs(o.y-p.y) : 99; return q(this.gold) < q(this.food) ? this.gold : this.food },
        update(dt){
          this.anim(dt); if (this.comboT > 0){ this.comboT -= dt; if (this.comboT <= 0) this.combo = 0 }
          if (this.gold && this.t > this.gold.end){ const p = this.gold; this.gold = null; fx.burst(...this.at(p),{n:8,colors:['#ffe58a','#ffc62e'],speed:70,size:4,life:.4,gravity:0,shape:'dot'}) }
          if (this.wait > 0){ this.wait -= dt; return }
          this.acc += dt; const iv = this.iv;
          if (this.eat && this.acc > iv*.5) this.swallow();
          if (this.acc >= iv){ this.acc -= iv; this.step() }
        },
        at(p){ return [this.ox+p.x*S+12, this.oy+p.y*S+12] },
        step(){
          this.decided = false; if (this.q.length) this.dir = this.q.shift();
          const a = this.s[0], n = this.go(a.x,a.y,this.dir.x,this.dir.y), len = this.s.length, g = this.grow > 0;
          if (!n || this.s.some((p,i) => p.x===n.x && p.y===n.y && (g || i < len-1))) return this.die(!n);
          const door = {x:this.open?wrapN(a.x+this.dir.x):a.x+this.dir.x, y:this.open?wrapN(a.y+this.dir.y):a.y+this.dir.y}, c = {x:n.x,y:n.y};
          if (door.x!==n.x || door.y!==n.y){ c.A = {dx:this.dir.x,dy:this.dir.y}; h.sfx('pop',{pitch:.7}); for (const p of [door,n]) fx.burst(...this.at(p),{n:8,colors:['#a06c42','#8a5a36'],speed:110,size:6,life:.4,shape:'dot'}) }
          this.s.unshift(c); if (g){ this.grow--; this.old = null } else this.old = this.s.pop(); this.starve++;
          if (this.s.length > this.longest){ this.longest = this.s.length; if (this.longest===35) h.trophy('larga') }
          for (const k of ['food','gold']) if (this[k] && this[k].x===n.x && this[k].y===n.y){ this.eat = {f:this[k], gold:k==='gold'}; this[k] = null }
        },
        swallow(){
          const {f,gold} = this.eat, [x,y] = this.at(f), L = this.level; this.eat = null; this.starve = 0;
          this.combo = this.comboT > 0 ? this.combo+1 : 1; const m = Math.min(5,this.combo); if (this.combo > this.maxCombo) this.maxCombo = this.combo; if (this.combo===5) h.trophy('combo');
          const pts = (gold?50:10)*L*m; this.score += pts; this.grow += gold ? 1 : 2; this.bulges.push({d:.2}); this.eaten++;
          h.sfx('eat',{pitch:1+(m-1)*.12}); if (m > 1) h.tone({f:520*2**((m-1)*2/12),d:.12,w:'triangle',v:.14,at:.05}); h.buzz(12);
          fx.burst(x,y,{n:gold?22:11, colors:gold?['#ffe58a','#ffc62e','#fff']:[JUICE[f.k],lighten(JUICE[f.k],.45),'#62bb4e'], speed:gold?210:150, size:gold?7:6, life:.5, gravity:gold?120:300, shape:gold?'star':'dot'});
          fx.text(x,y-18,'+'+pts+(m>1?' x'+m:''),{color:gold?'#ffd84a':m>1?'#fff2a8':'#ffffff',size:gold?19:13+m*1.3,stroke:'#24441f'});
          if (gold){ this.golds++; h.sfx('power'); fx.ring(x,y,{color:'#ffe58a',r:50,width:6}); if (this.golds===3) h.trophy('oro') }
          else { this.got++; if (this.got >= this.need){ this.happy = true; h.trophy('primero'); if (L%MAPS.length===0) h.trophy('laberinto');
              const cx = this.ox+B/2, cy = this.oy+B/2; for (let i=0;i<4;i++) fx.burst(cx+(i-1.5)*100,cy-60,{n:18,colors:['#ffd04a','#ea4335','#ffffff','#4757d6','#62bb4e'],speed:300,size:8,life:1.6,shape:'confetti'});
              h.win({title:'¡Huerto limpio!', text:'Siguiente: '+mapOf(L+1).n, stats:[['Frutas',this.eaten],['Longitud',this.s.length],['Mejor combo','x'+Math.min(5,this.maxCombo)]]}); return }
            this.food = this.place(); if (this.got%4===0 && !this.gold){ this.gold = this.place(); this.gold.k = 'manzana'; this.gold.dur = Math.max(5,8-L*.15); this.gold.end = this.t+this.gold.dur; h.sfx('flag') } }
          const hd = this.s[0], d = Math.abs(this.food.x-hd.x)+Math.abs(this.food.y-hd.y); this.comboMax = this.comboT = .9+d*this.iv*1.35;
        },
        die(wall){
          this.dead = true; this.deadT = 0; this.acc = this.iv; const [x,y] = this.at(this.s[0]), X = x+this.dir.x*12, Y = y+this.dir.y*12; this.combo = 0;
          h.sfx('hit'); h.sfx('lose'); h.buzz(110); fx.shake(8); fx.stop(110); fx.burst(X,Y,{n:14,colors:['#ffd04a','#fff6d8'],speed:210,size:8,life:.6,gravity:200,shape:'star'}); fx.ring(X,Y,{color:'#fff6d8',r:36,width:6});
          h.over({title:wall ? '¡Coscorrón!' : '¡Te has mordido!', text:`En ${this.M.n}, te faltaban ${this.need-this.got}`, stats:[['Frutas',this.eaten],['Longitud',this.s.length],['Mejor combo','x'+Math.min(5,this.maxCombo)]]});
        },
        after(dt){ this.deadT += dt; this.anim(dt); if (!this.dead) this.acc = Math.min(this.iv, this.acc+dt) },
        hud(){ return [{k:'Frutas',v:this.got+'/'+this.need}, this.combo > 1 ? {k:'Combo',v:'x'+Math.min(5,this.combo)} : {k:'Longitud',v:this.s.length}] },

        /* ---------- Robot: camino más corto, y solo si después puede alcanzar su cola ---------- */
        bfs(body, grow, dir){ // distancias desde la cabeza contando que el cuerpo se va retirando
          const n = body.length, free = new Int16Array(N*N), D = new Int16Array(N*N).fill(-1), P = new Int16Array(N*N).fill(-1); body.forEach((p,j) => { free[id(p.x,p.y)] = n-j+grow });
          const s0 = id(body[0].x,body[0].y), Q = [s0], F = new Int8Array(N*N); D[s0] = 0; F[s0] = dir;
          for (let i=0;i<Q.length;i++){ const u = Q[i], x = u%N, y = u/N|0; for (const k of [F[u],(F[u]+1)%4,(F[u]+3)%4]){ const m = this.go(x,y,DV[k][0],DV[k][1]); if (!m) continue; const v = id(m.x,m.y); if (D[v]>=0 || D[u]+1 < free[v]) continue; D[v] = D[u]+1; P[v] = u; F[v] = k; Q.push(v) } }
          return {D,P,F,count:Q.length};
        },
        safe(body, grow, dir){ const r = this.bfs(body,grow,dir), t = body[body.length-1]; return {ok:body.length < 5 || r.D[id(t.x,t.y)] > 0, d:r.D[id(t.x,t.y)], n:r.count} },
        bot(){
          if (this.decided || this.wait > .2 || this.acc < this.iv*.4) return; this.decided = true;
          const cur = DV.findIndex(d => d[0]===this.dir.x && d[1]===this.dir.y), body = this.s, r = this.bfs(body,this.grow,cur);
          const plan = f => { let v = id(f.x,f.y); if (r.D[v] < 1) return null; const cells = [], s0 = id(body[0].x,body[0].y); while (v!==s0){ cells.push(v); v = r.P[v] } const first = r.F[cells[cells.length-1]], g = this.grow, nl = Math.min(body.length+g, body.length+cells.length), nb = cells.map(q => ({x:q%N,y:q/N|0})).concat(body).slice(0,nl); return {first, len:cells.length, ok:this.safe(nb, Math.max(0,g-cells.length)+2, r.F[cells[0]]).ok} };
          let go = null; const G = this.gold && plan(this.gold), f = this.food && plan(this.food);
          if (G && G.ok && G.len*this.iv < this.gold.end-this.t-.2) go = G.first; else if (f && (f.ok || this.starve > 260)) go = f.first;
          if (go===null){ let best = -1; for (const k of [cur,(cur+1)%4,(cur+3)%4]){ const m = this.go(body[0].x,body[0].y,DV[k][0],DV[k][1]); if (!m) continue; const g = this.grow > 0; if (body.some((p,i) => p.x===m.x && p.y===m.y && (g || i < body.length-1))) continue; const nb = [m,...body].slice(0,body.length+(g?1:0)), q = this.safe(nb,Math.max(0,this.grow-1),k), sc = (q.ok?1000+q.d*2:0)+q.n; if (sc > best){ best = sc; go = k } } }
          if (go!==null && go!==cur) h.press(DN[go]);
        },

        /* ---------- Dibujo ---------- */
        ground(c){
          const W = this.W, H = this.H, paint = q => paintBoard(q,this.M,this.level,W,H,this.ox,this.oy,this.open,this.extra,this.holes);
          if (typeof document==='undefined') return paint(c);
          const key = [this.level,W,H,this.open,this.extra.join(),this.holes.join()].join('|');
          if (this._key !== key){ const k = 3, b = this._bg || (this._bg = document.createElement('canvas')); b.width = W*k; b.height = H*k; const q = b.getContext('2d'); q.scale(k,k); paint(q); this._key = key }
          c.drawImage(this._bg,0,0,W,H);
        },
        // puntos de la culebra desde la cabeza a la cola, ya suavizados
        spine(){
          const all = this.old ? [...this.s,this.old] : this.s, n = all.length, P = [], brk = [], A = [], T = clamp(this.acc/this.iv,0,1), px = p => p*S+12;
          for (let i=0;i<n;i++){ const p = all[i]; if (!i){ P.push([p.x,p.y]); continue } const q = all[i-1]; if (q.A){ brk[i-1] = true; P.push([p.x,p.y]); A[i-1] = [p.x+q.A.dx, p.y+q.A.dy]; continue }
            let dx = p.x-q.x, dy = p.y-q.y; if (Math.abs(dx) > 1) dx -= Math.sign(dx)*N; if (Math.abs(dy) > 1) dy -= Math.sign(dy)*N; P.push([P[i-1][0]+dx,P[i-1][1]+dy]) }
          const u0 = 1-T, u1 = Math.min(u0+this.vl, n-1), out = []; let run = 0;
          const put = u => {
            const i = Math.min(n-1,Math.floor(u)), f = u-i; let x, y, s = 1, R = i;
            if (brk[i] && f > 0){ if (f < .5){ [x,y] = P[i]; s = 1-f*1.7; } else { const k = (f-.5)*2; x = lerp(A[i][0],P[i+1][0],k); y = lerp(A[i][1],P[i+1][1],k); s = Math.min(1,.15+k); R = i+1 } }
            else { const k = Math.round(u), g = u-k, a = k > 0 && !brk[k-1] ? P[k-1] : null, b = k < n-1 && !brk[k] ? P[k+1] : null, p = P[k], o = g < 0 ? a : b;
              x = o ? lerp(p[0],o[0],Math.abs(g)) : p[0]; y = o ? lerp(p[1],o[1],Math.abs(g)) : p[1];
              if (a && b){ const w = k===1 ? T : 1, q = g+.5, i1 = (1-q)*(1-q)/2, i3 = q*q/2, i2 = 1-i1-i3; x = lerp(x, a[0]*i1+p[0]*i2+b[0]*i3, w); y = lerp(y, a[1]*i1+p[1]*i2+b[1]*i3, w) } }
            let rn = 0; for (let j=0;j<R;j++) if (brk[j]) rn++;
            const L = out[out.length-1], X = px(x), Y = px(y); if (L && L.rn===rn && Math.hypot(L.x-X,L.y-Y) < .4) return;
            const d = u-u0, tail = Math.min(this.vl*.62, 6), e = u1-u; let r = 9.4*(d < .8 ? lerp(.86,1,d/.8) : 1); if (e < tail) r *= Math.pow(Math.max(0,e/tail),.62)*.86+.14; for (const b of this.bulges) r += 3.6*Math.exp(-((d-b.d)**2)*3.2);
            out.push({x:X, y:Y, r:r*s, d, rn}) };
          for (let u=u0; u<u1; u+=1/10) put(u); put(u1); return out;
        },
        drawSnake(c){
          const pts = this.spine(), runs = []; for (const p of pts){ const L = runs[runs.length-1]; if (L && L[0].rn===p.rn) L.push(p); else runs.push([p]) }
          for (const R of runs) for (let i=0;i<R.length;i++){ const a = R[Math.max(0,i-1)], b = R[Math.min(R.length-1,i+1)], l = Math.hypot(b.x-a.x,b.y-a.y)||1; R[i].nx = -(b.y-a.y)/l; R[i].ny = (b.x-a.x)/l }
          const strip = (R, k, add, ox, oy) => { if (R.length < 2) return; c.beginPath(); for (let i=0;i<R.length;i++){ const p = R[i], q = Math.max(.4,p.r*k+add); c.lineTo(p.x+ox+p.nx*q,p.y+oy+p.ny*q) } for (let i=R.length-1;i>=0;i--){ const p = R[i], q = Math.max(.4,p.r*k+add); c.lineTo(p.x+ox-p.nx*q,p.y+oy-p.ny*q) } c.closePath(); c.fill(); for (const p of [R[0],R[R.length-1]]){ c.beginPath(); c.arc(p.x+ox,p.y+oy,Math.max(.4,p.r*k+add),0,TAU); c.fill() } };
          const flash = this.dead && this.deadT < .5 && Math.floor(this.deadT*14)%2===0, rim = SK.rim, col = flash ? '#fff2dc' : SK.body;
          runs.forEach((R,ri) => {
            let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9; for (const p of R){ x0 = Math.min(x0,p.x); x1 = Math.max(x1,p.x); y0 = Math.min(y0,p.y); y1 = Math.max(y1,p.y) }
            const ks = (a,b) => { if (!this.open) return [0]; const o = []; for (let k=Math.floor(-b/B)-1;k<=Math.ceil((B-a)/B);k++) if (b+k*B > -18 && a+k*B < B+18) o.push(k); return o };
            for (const kx of ks(x0,x1)) for (const ky of ks(y0,y1)){ c.save(); c.translate(kx*B,ky*B);
              c.fillStyle = 'rgba(24,40,28,.25)'; strip(R,1,.5,4,6.5); if (!ri){ c.beginPath(); c.arc(R[0].x+4,R[0].y+7,12,0,TAU); c.fill() }
              c.fillStyle = rim; strip(R,1,1.3,0,0); c.fillStyle = col; strip(R,1,-.8,0,0); if (!flash){ c.fillStyle = SK.light; strip(R,.42,0,-1.6,-2.2) }
              if (!flash) for (let i=1;i<R.length;i++){ const p = R[i], q = R[i-1], m = Math.floor((p.d-.15)/.85); if (m < 1 || Math.floor((q.d-.15)/.85)===m || p.r < 3.4) continue; const w = p.r*.62, l = 5.6, tx = p.ny, ty = -p.nx, dia = (s,oy) => poly(c,[[p.x+tx*l*s,p.y+ty*l*s+oy],[p.x+p.nx*w*s,p.y+p.ny*w*s+oy],[p.x-tx*l*s,p.y-ty*l*s+oy],[p.x-p.nx*w*s,p.y-p.ny*w*s+oy]]); c.lineJoin = 'round'; c.fillStyle = SK.gemD; dia(1.12,.9); c.fill(); c.fillStyle = flash ? '#fff2dc' : SK.gem; dia(1,0); c.fill() }
              if (!ri) this.drawHead(c,R[0],flash); c.restore() } });
        },
        drawHead(c, p, flash){
          const m = this.mouth, T = this.t, f = this.near(), ha = this.ha, bump = this.dead ? Math.max(0,1-this.deadT*5) : 0, sc = clamp(p.r/8.1*1.1,.2,1.14); if (sc < .35) return;
          c.save(); c.translate(p.x,p.y); c.rotate(ha + (this.dead ? Math.sin(this.deadT*9)*.12*Math.max(0,1-this.deadT) : 0)); c.scale(sc*(1-bump*.25), sc*(1+bump*.2)); const col = flash ? '#fff2dc' : SK.body;
          if (this.tongue > .05 && m < .3 && !this.dead){ const l = 13+this.tongue*11, w = Math.sin(T*40)*1.5; c.strokeStyle = '#e8364f'; c.lineWidth = 2.6; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(9,0); c.lineTo(l,w); c.moveTo(l+4.5,w-3.6); c.lineTo(l,w); c.lineTo(l+4.5,w+3.6); c.stroke() }
          const el = (x,rx,ry,k) => { c.fillStyle = k; c.beginPath(); c.ellipse(x,0,rx,ry,0,0,TAU); c.fill() };
          if (m > .04){ el(3+m*6,12.6,11.4,SK.rim); el(3+m*6,11,9.9,'#3a48bd'); el(4+m*6,9.4,8.4,'#8d1735'); el(8+m*5,4.6,4.4,'#ff6f86') }
          const o = 1.5-m*3.5; el(o,14.2-m*2,12.6,SK.rim); el(o,12.6-m*2,11,col); if (!flash){ c.fillStyle = SK.light; c.beginPath(); c.ellipse(o+2,-2,8-m*2,5,0,0,TAU); c.fill(); poly(c,[[o-10,0],[o-4,-4.6],[o+1,0],[o-4,4.6]],SK.gem) }
          if (m < .5) for (const s of [-1,1]) dot(c,o+10,s*2.8,1.1,SK.rim);
          let la = 0; if (f){ const px = this.at(f); la = Math.atan2(px[1]-this.oy-p.y, px[0]-this.ox-p.x)-ha } const bl = !this.dead && !this.happy && this.blinkT < .13;
          for (const s of [-1,1]){ const ex = o+3.4, ey = s*8; dot(c,ex,ey,6.3,SK.rim); dot(c,ex,ey,5.1,bl||this.happy?SK.light:'#fff');
            c.strokeStyle = '#1c1a3a'; c.lineCap = 'round'; c.lineWidth = 2; if (this.dead){ c.beginPath(); c.moveTo(ex-2.2,ey-2.2); c.lineTo(ex+2.2,ey+2.2); c.moveTo(ex+2.2,ey-2.2); c.lineTo(ex-2.2,ey+2.2); c.stroke() }
            else if (bl||this.happy){ c.beginPath(); c.arc(ex-1.5,ey,3,-1.1,1.1); c.stroke() } else { const X = ex+Math.cos(la)*1.9, Y = ey+Math.sin(la)*1.9; dot(c,X,Y,3,'#1c1a3a'); c.save(); c.translate(X,Y); c.rotate(-ha); dot(c,-1,-1.1,1.1,'#fff'); c.restore() } }
          c.restore();
          if (this.dead) for (let i=0;i<3;i++){ const a = T*4+i*TAU/3, x = p.x+Math.cos(a)*17, y = p.y-13+Math.sin(a)*6; c.fillStyle = i%2?'#fff6d8':'#ffd04a'; c.beginPath(); for (let k=0;k<10;k++){ const q = k%2?2:4.6; c.lineTo(x+Math.cos(k*Math.PI/5+a)*q,y+Math.sin(k*Math.PI/5+a)*q) } c.fill() }
        },
        drawFruit(c, f, gold){
          const x = f.x*S+12, y = f.y*S+12, a = this.t-f.born, k = a < .32 ? ease.back(clamp(a/.32,0,1)) : 1, hop = Math.abs(Math.sin(a*3.2))*3*(a>.32?1:0); if (k <= 0) return;
          c.fillStyle = 'rgba(24,40,28,.28)'; c.beginPath(); c.ellipse(x+3,y+9,10*k-hop*.6,5*k,0,0,TAU); c.fill();
          if (gold){ const left = (f.end-this.t)/f.dur; if (left < .28 && Math.floor(this.t*9)%2) c.globalAlpha = .45; c.save(); c.translate(x,y-1); c.rotate(this.t*.8); c.fillStyle = 'rgba(255,240,150,.75)'; for (let i=0;i<8;i++){ c.rotate(TAU/8); poly(c,[[0,-3],[22+(i%2)*4,0],[0,3]]); c.fill() } c.restore(); c.lineWidth = 4; c.lineCap = 'round'; c.strokeStyle = '#8a5a10'; c.beginPath(); c.arc(x,y-1,21,-Math.PI/2,-Math.PI/2+TAU*left); c.stroke(); c.lineWidth = 2.4; c.strokeStyle = '#ffe36a'; c.beginPath(); c.arc(x,y-1,21,-Math.PI/2,-Math.PI/2+TAU*left); c.stroke() }
          else if (this.combo > 0 && this.comboT > 0){ const left = this.comboT/this.comboMax; for (const [w,q] of [[4,'rgba(36,68,31,.45)'],[2.4,'#ffffff']]){ c.lineWidth = w; c.lineCap = 'round'; c.strokeStyle = q; c.beginPath(); c.arc(x,y-1,19.5,-Math.PI/2,-Math.PI/2+TAU*left); c.stroke() } }
          c.save(); c.translate(x,y-1-hop); c.scale(k*1.08,k*1.08*(1-hop*.012)); sprite(c,'sn-fr-'+(gold?'oro':f.k),40,40,q => FR[f.k](q,gold),-20,-21); c.restore(); c.globalAlpha = 1;
        },
        air(c){ // vida del huerto por encima de todo
          const t = this.t, W = this.W, H = this.H, k = this.M.air;
          if (k==='mariposa'||k==='libelula') for (let i=0;i<3;i++){ const x = W*(.5+.44*Math.sin(t*.23+i*2.1)), y = H*(.5+.42*Math.sin(t*.31+i*1.3))+Math.sin(t*3+i)*6, a = Math.atan2(Math.cos(t*.31+i*1.3),Math.cos(t*.23+i*2.1)), f = .35+.65*Math.abs(Math.sin(t*(k==='libelula'?30:9)+i)), col = ['#ff9a3d','#ffffff','#ffd84a'][i];
            c.fillStyle = 'rgba(24,40,28,.18)'; c.beginPath(); c.ellipse(x+9,y+16,6,4,0,0,TAU); c.fill(); c.save(); c.translate(x,y); c.rotate(a+Math.PI/2);
            if (k==='libelula'){ c.fillStyle = 'rgba(235,252,255,.8)'; for (const s of [-1,1]) for (const o of [-3,2]){ c.beginPath(); c.ellipse(s*7,o,7*f+2,2.1,s*o*.08,0,TAU); c.fill() } box(c,-1.5,-6,3,18,1.5,['#2aa6a0','#d8506a','#3b78d8'][i]); dot(c,0,-7,2.6,'#1f3d4a') }
            else { for (const s of [-1,1]){ c.fillStyle = darken(col,.18); c.beginPath(); c.ellipse(s*4*f,3.5,4*f,3.8,s*.4,0,TAU); c.fill(); c.fillStyle = col; c.beginPath(); c.ellipse(s*5*f,-2,5.2*f,5,s*-.4,0,TAU); c.fill(); dot(c,s*5.4*f,-2.4,1.5*f,darken(col,.4)) } box(c,-1.1,-6,2.2,12,1.1,'#3a2a22') } c.restore() }
          else { const n = k==='nieve' ? 34 : k==='luciernaga' ? 14 : 9; for (let i=0;i<n;i++){ const q = (i*.618)%1, sp = 14+(i%5)*6;
              if (k==='luciernaga'){ const x = W*(.5+.48*Math.sin(t*.17*(1+q)+i*2.4)), y = H*(.5+.48*Math.sin(t*.21*(1+q)+i*1.7)), a = .5+.5*Math.sin(t*2.4+i*3); c.globalAlpha = a*.25; dot(c,x,y,8,'#ffe88a'); c.globalAlpha = a; dot(c,x,y,2.2,'#fff6b8'); c.globalAlpha = 1; continue }
              const x = ((q*W+t*(k==='nieve'?8:20)+Math.sin(t*1.1+i*2)*14)%(W+30))-15, y = ((i*.381%1)*H+t*sp)%(H+30)-15; if (k==='nieve'){ c.globalAlpha = .9; dot(c,x,y,1.6+q*1.8,'#ffffff'); c.globalAlpha = .35; dot(c,x+3,y+6,1.4+q*1.6,'#8fb0c4'); c.globalAlpha = 1; continue }
              c.save(); c.translate(x,y); c.rotate(t*1.2+i*2); c.scale(1,.5+.5*Math.abs(Math.sin(t*2+i))); c.fillStyle = k==='hoja' ? ['#d9692e','#c4502a','#e9b54a'][i%3] : ['#ffc2d8','#ffffff','#ff9fc0'][i%3]; c.beginPath(); c.moveTo(-5.5,0); c.quadraticCurveTo(0,-4.5,5.5,0); c.quadraticCurveTo(0,4.5,-5.5,0); c.fill(); c.restore() } }
        },
        draw(c){
          this.ground(c); c.save(); c.translate(this.ox,this.oy);
          if (this.open){ c.save(); c.beginPath(); c.rect(0,0,B,B); c.clip() }
          if (this.food) this.drawFruit(c,this.food); if (this.gold) this.drawFruit(c,this.gold,true); if (this.eat) this.drawFruit(c,this.eat.f,false);
          this.drawSnake(c); if (this.open) c.restore(); c.restore(); this.air(c);
        }
      };
    }
  });
})();
