// Backstreet Grand Prix server: sends the game files and passes messages between players in the same room.
// Nothing is stored. Progress and money live in each player's own browser.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto'), { WebSocketServer } = require('ws');

const TYPES = { 'index.html': 'text/html; charset=utf-8' };
for (const f of ['cities.js', 'post.js', 'cars.js', 'online.js', 'net.js', 'world.js', 'audio.js', 'game.js']) TYPES[f] = 'text/javascript; charset=utf-8';
const files = {}; for (const f in TYPES) { const raw = fs.readFileSync(path.join(__dirname, f)); files['/' + f] = { raw, gz: zlib.gzipSync(raw, { level: 9 }), type: TYPES[f], tag: '"' + crypto.createHash('sha1').update(raw).digest('hex').slice(0, 16) + '"' }; }
files['/'] = files['/index.html'];

const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0]; if (url === '/healthz') { res.end('ok'); return; }
  const f = files[url]; if (!f || !/^(GET|HEAD)$/.test(req.method)) { res.writeHead(404); res.end('Not found'); return; }
  const h = { 'Content-Type': f.type, 'Cache-Control': 'no-cache', ETag: f.tag, Vary: 'Accept-Encoding', 'X-Content-Type-Options': 'nosniff' };
  if (req.headers['if-none-match'] === f.tag) { res.writeHead(304, h); res.end(); return; }
  const gz = /\bgzip\b/.test(req.headers['accept-encoding'] || ''); if (gz) h['Content-Encoding'] = 'gzip'; const body = gz ? f.gz : f.raw; h['Content-Length'] = body.length; res.writeHead(200, h); res.end(req.method === 'HEAD' ? undefined : body);
});

const MAX_ROOM = 12, MAX_LOBBY = 300, GRACE = 6000, rooms = new Map(); // room name -> Map(player id -> { ws, state, timer })
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 8192, verifyClient: ({ origin, req }) => { try { return !origin || new URL(origin).host === req.headers.host; } catch (e) { return false; } } });
const say = (ws, m) => { if (ws.readyState === 1 && ws.bufferedAmount < 262144) ws.send(m); };
const others = (name, id, m) => { const r = rooms.get(name); if (!r) return; const s = JSON.stringify(m); for (const [k, p] of r) if (k !== id) say(p.ws, s); };
function drop(name, id) { const r = rooms.get(name); if (!r || !r.has(id)) return; clearTimeout(r.get(id).timer); r.delete(id); others(name, id, { t: 'left', r: name, id }); if (!r.size) rooms.delete(name); }
const plain = o => o && typeof o === 'object' && !Array.isArray(o);
function merge(state, p) { const s = Object.assign(Object.create(null), state); for (const k of Object.keys(p)) { if (!/^[a-z]{1,8}$/.test(k)) continue; if (p[k] === null) delete s[k]; else s[k] = p[k]; } return JSON.stringify(s).length <= 4096 ? s : null; }

wss.on('connection', ws => {
  let id = null, tokens = 90, last = Date.now(); const joined = new Set(); ws.alive = true;
  ws.on('pong', () => ws.alive = true); ws.on('error', () => {});
  ws.on('message', data => {
    const now = Date.now(); tokens = Math.min(90, tokens + (now - last) * .06); last = now; if (tokens < 1) return; tokens--; // about 60 messages a second
    let m; try { m = JSON.parse(data); } catch (e) { return; } if (!plain(m)) return;
    if (m.t === 'hi') { if (id || typeof m.secret !== 'string' || !/^[0-9a-f]{32}$/.test(m.secret)) return; id = crypto.createHash('sha256').update(m.secret).digest('hex').slice(0, 16); say(ws, JSON.stringify({ t: 'hi', id })); return; }
    const name = m.r; if (!id || typeof name !== 'string' || !/^(lobby|race-[a-z]{4})$/.test(name)) return;
    if (m.t === 'join') {
      let r = rooms.get(name); const old = r && r.get(id); if (!old && ((r && r.size >= (name === 'lobby' ? MAX_LOBBY : MAX_ROOM)) || joined.size > 3)) { say(ws, JSON.stringify({ t: 'full', r: name })); return; }
      if (!r) rooms.set(name, r = new Map()); if (old) clearTimeout(old.timer); const state = merge({}, plain(m.p) ? m.p : {}) || {}; r.set(id, { ws, state, timer: 0 }); joined.add(name);
      say(ws, JSON.stringify({ t: 'all', r: name, l: [...r].filter(([k]) => k !== id).map(([k, p]) => [k, p.state]) })); others(name, id, { t: 'set', r: name, id, p: state }); return;
    }
    const me = rooms.get(name) && rooms.get(name).get(id); if (!me || me.ws !== ws) return;
    if (m.t === 'set' && plain(m.p)) { const s = merge(me.state, m.p); if (!s) return; me.state = s; const p = {}; for (const k of Object.keys(m.p)) if (/^[a-z]{1,8}$/.test(k)) p[k] = m.p[k]; others(name, id, { t: 'set', r: name, id, p }); }
    if (m.t === 'leave') { joined.delete(name); drop(name, id); }
  });
  // a dropped connection keeps its place for a few seconds so a short signal loss does not end the race
  ws.on('close', code => { for (const name of joined) { const p = rooms.get(name) && rooms.get(name).get(id); if (!p || p.ws !== ws) continue; if (code === 1000 || code === 1001) drop(name, id); else p.timer = setTimeout(() => drop(name, id), GRACE); } });
});
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 20000);
server.listen(process.env.PORT || 3000, '0.0.0.0', () => console.log('Backstreet Grand Prix is running on port ' + (process.env.PORT || 3000)));
