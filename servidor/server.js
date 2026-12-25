// Servidor de salas: une a dos jugadores con el mismo código y pasa sus mensajes. No guarda nada.
const http = require('http'), {WebSocketServer} = require('ws');
const OK = /^https:\/\/liamroquedavila\.github\.io$|^https:\/\/[a-z0-9-]+\.onrender\.com$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const rooms = new Map(), ips = new Map(), MAX_ROOMS = 400, MAX_IP = 12, KEEP = 600e3;
const srv = http.createServer((q,r) => { r.writeHead(200,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}); r.end('Salas de Arcade de Bolsillo: en marcha') });
const wss = new WebSocketServer({noServer:true, maxPayload:2048, perMessageDeflate:false});
const say = (w,m) => { if (w && w.readyState===1) w.send(m) };
srv.on('upgrade',(q,sock,head) => {
  sock.on('error',() => {}); const no = c => { sock.end(`HTTP/1.1 ${c}\r\nConnection: close\r\n\r\n`) };
  let u; try { u = new URL(q.url,'http://x') } catch(e){ return no('400 Bad Request') }
  const c = u.searchParams.get('sala')||'', rol = u.searchParams.get('rol'), k = u.searchParams.get('k')||'', ip = String(q.headers['x-forwarded-for']||q.socket.remoteAddress).split(',')[0].trim();
  if (!OK.test(q.headers.origin||'')) return no('403 Forbidden');
  if (!/^[A-Z0-9]{5}$/.test(c) || !/^[hg]$/.test(rol||'') || !/^[A-Z0-9]{12}$/.test(k)) return no('400 Bad Request');
  if ((ips.get(ip)||0) >= MAX_IP || (rooms.size >= MAX_ROOMS && !rooms.has(c))) return no('429 Too Many Requests');
  wss.handleUpgrade(q,sock,head,w => { ips.set(ip,(ips.get(ip)||0)+1); w.on('close',() => { const n = ips.get(ip)-1; if (n > 0) ips.set(ip,n); else ips.delete(ip) }); join(w,c,rol,k) }) });
// La página de un móvil se congela al cambiar de aplicación: la sala espera y nadie queda unido hasta que el anfitrión contesta "!ok".
function join(w,c,rol,k){
  let R = rooms.get(c); if (!R) rooms.set(c,R = {h:null,g:null,kh:'',kg:'',on:false,ask:false,seen:0,t:Date.now()});
  const it = rol==='h' ? 'g' : 'h', K = 'k'+rol, log = m => console.log(c.slice(0,2)+'***',rol,m); w.on('error',() => {});
  if (R[K] && R[K]!==k){ if (rol==='h' || (R.on && R.g && Date.now()-R.seen < 8000)){ log('ocupada'); return w.close(4003,'ocupada') } R.on = R.ask = false }
  const old = R[rol]; R[K] = k; R[rol] = w; R.t = Date.now(); if (rol==='g') R.seen = R.t; if (old) old.terminate(); w.live = true; let left = 240, last = Date.now(); log('entra');
  const go = () => { const m = '!go '+R.kg; say(R.h,m); say(R.g,m) };
  if (rol==='h') say(R.g,'!si'); else say(w,R.h ? '!si' : '!no'); if (R.on) go(); else if (rol==='h' && R.ask) say(w,'!q');
  w.on('pong',() => { w.live = true });
  w.on('message',(d,bin) => { const n = Date.now(); left = Math.min(240,left+(n-last)*.12); last = n; if (bin || --left < 0) return w.close(4008,'demasiados mensajes'); const m = d.toString(); R.t = n; if (R[rol]!==w) return; if (rol==='g') R.seen = n;
    if (m==='!go'){ if (rol==='g' && !R.on){ if (!R.ask) log('pide unirse'); R.ask = true; say(R.h,'!q') } return }
    if (m==='!ok'){ if (rol==='h' && R.ask && R.g){ R.ask = false; R.on = true; log('unidos'); go() } return }
    if (R.on && (m[0]==='r' || (m[0]==='f' && R[it] && R[it].bufferedAmount < 8000))) say(R[it],m) });
  w.on('close',code => { if (R[rol]!==w) return; log('sale '+code); R[rol] = null; R.t = Date.now(); if (code!==1000) return;
    if (rol==='g'){ R.kg = ''; R.on = R.ask = false; if (R.h) return } if (rooms.get(c)===R) rooms.delete(c); const g = R.g; if (rol==='h' && g) setTimeout(() => g.close(4000),1000) }) }
setInterval(() => { const n = Date.now(); for (const [c,R] of rooms) if (!R.h && !R.g && n-R.t > KEEP) rooms.delete(c); for (const w of wss.clients){ if (!w.live) w.terminate(); else { w.live = false; w.ping() } } },30e3);
srv.listen(process.env.PORT || 8790,() => console.log('Salas en marcha'));
