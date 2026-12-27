// Connects the game to this site's own server (server.js).
// It offers the same small set of calls that net.js expects: peers, presence, join and leave.
'use strict';
window.SELF_HOSTED = true;
window.claude = { use: async name => {
  if (name !== 'room') return null;
  let secret; try { secret = sessionStorage.getItem('bgp-id'); } catch (e) {}
  if (!secret) { secret = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); try { sessionStorage.setItem('bgp-id', secret); } catch (e) {} }
  const rooms = new Map(); let ws = null, me = '', wait = 500, ready = false, first, gone = false; const opened = new Promise(r => first = r);
  const send = m => { if (ready && ws.readyState === 1) ws.send(JSON.stringify(m)); };
  function make(name) {
    const mine = {}, others = new Map(), subs = new Set(); let snap = [], patch = {}, timer = 0;
    const rebuild = () => { snap = [{ peer: me, sameTab: true, kind: 'viewer', presence: { ...mine } }, ...[...others].map(([peer, presence]) => ({ peer, sameTab: false, kind: 'viewer', presence }))]; for (const f of [...subs]) f({ peers: snap }); };
    const flush = () => { timer = 0; const p = patch; patch = {}; send({ t: 'set', r: name, p }); };
    const room = {
      name, peers: () => snap, connected: () => ready, others, rebuild, subs,
      presence(p) { for (const k in p) { if (p[k] === null) delete mine[k]; else mine[k] = p[k]; patch[k] = p[k]; } rebuild(); if (!timer) timer = setTimeout(flush, 33); return Promise.resolve(); },
      onPeers(f) { subs.add(f); setTimeout(() => subs.has(f) && f({ peers: snap })); return () => subs.delete(f); },
      leave() { clearTimeout(timer); timer = 0; subs.clear(); rooms.delete(name); send({ t: 'leave', r: name }); return Promise.resolve(); },
      enter() { clearTimeout(timer); timer = 0; patch = {}; send({ t: 'join', r: name, p: mine }); }
    };
    rebuild(); return room;
  }
  const lobby = make('lobby'); rooms.set('lobby', lobby); const waiting = new Map();
  lobby.join = name => new Promise((ok, no) => { if (rooms.has(name)) { ok(rooms.get(name)); return; } if (!ready) { no(new Error('offline')); return; } const r = make(name); rooms.set(name, r); const t = setTimeout(() => { waiting.delete(name); rooms.delete(name); no(new Error('no answer')); }, 8000); waiting.set(name, good => { clearTimeout(t); waiting.delete(name); if (good) ok(r); else { rooms.delete(name); no(new Error('full')); } }); r.enter(); });
  function connect() {
    ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
    ws.onopen = () => ws.send(JSON.stringify({ t: 'hi', secret }));
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m.t === 'hi') { me = m.id; ready = true; wait = 500; for (const r of rooms.values()) r.enter(); first(true); return; }
      const r = rooms.get(m.r); if (!r) return;
      if (m.t === 'all') { r.others.clear(); for (const [id, p] of m.l) r.others.set(id, p); r.rebuild(); if (waiting.has(m.r)) waiting.get(m.r)(true); }
      else if (m.t === 'full') { if (waiting.has(m.r)) waiting.get(m.r)(false); }
      else if (m.t === 'set') { const p = { ...(r.others.get(m.id) || {}) }; for (const k in m.p) if (m.p[k] === null) delete p[k]; else p[k] = m.p[k]; r.others.set(m.id, p); r.rebuild(); }
      else if (m.t === 'left') { r.others.delete(m.id); r.rebuild(); } };
    ws.onclose = () => { ready = false; if (!gone) setTimeout(connect, wait); wait = Math.min(8000, wait * 1.7); };
  }
  addEventListener('pagehide', () => { gone = true; if (ws) ws.close(1000); }); addEventListener('pageshow', e => { if (e.persisted) { gone = false; connect(); } });
  connect(); return (await Promise.race([opened, new Promise(r => setTimeout(() => r(false), 15000))])) ? lobby : null;
} };
