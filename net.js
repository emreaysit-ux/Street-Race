// Online rooms. Everything travels as "presence": each player publishes their own small state object
// and reads everyone else's. Nothing here is trusted: clean() checks every value that arrives.
'use strict';
const Net = (() => {
  let room = null, ch = null, tried = null, mine = {}, code = '', cb = () => {}, cfg = null, unsub = null, dead = false;
  const num = (v, a, b, d = 0) => typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d, int = (v, a, b, d) => Math.round(num(v, a, b, d === undefined ? a : d));
  const str = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n) : '';
  const arr = (v, n) => Array.isArray(v) ? v.slice(0, n) : [];
  function cleanCfg(h) {
    if (!h || typeof h !== 'object') return null;
    return { v: num(h.v, 0, 1e9), phase: ['lobby', 'load', 'go'].includes(h.phase) ? h.phase : 'lobby', rid: int(h.rid, 0, 1e9), city: int(h.city, 0, CITIES.length - 1), laps: int(h.laps, 1, 5, 2), mode: int(h.mode, 0, 1), sky: int(h.sky, 0, 4), tr: h.tr ? 1 : 0, fair: h.fair ? 1 : 0, bots: h.bots ? 1 : 0, lv: int(h.lv, 0, 2, 1), base: int(h.base, 0, CARS.length - 1), grid: arr(h.grid, 6).map(g => str(g, 40)), bl: arr(h.bl, 6).map(b => { b = arr(b, 3); return [int(b[0], 0, CARS.length - 1), int(b[1], 0, PAINTS.length - 1), int(b[2], 0, 7)]; }), out: arr(h.out, 6).map(g => str(g, 40)) };
  }
  function clean(p) {
    const q = p.presence || {}, s = arr(q.s, 8), up = arr(q.up, 3);
    return { id: p.peer, me: !!p.sameTab, n: str(q.n, 14) || 'Racer', c: int(q.c, 0, CARS.length - 1), p: int(q.p, 0, PAINTS.length - 1), up: [0, 1, 2].map(i => int(up[i], 0, 5)), j: num(q.j, 0, 1e9), ld: int(q.ld, 0, 1e9), inn: int(q.inn, 0, 1e9), away: !!q.away, h: q.h,
      s: s.length === 8 ? { rid: int(s[0], 0, 1e9), t: num(s[1], 0, 1e5), dist: num(s[2], -500, 1e6), d: num(s[3], -20, 20), rel: num(s[4], -4, 4), v: num(s[5], -20, 140), f: int(s[6], 0, 7), fin: num(s[7], 0, 1e5) } : null,
      a: arr(q.a, 5).map(b => { b = arr(b, 5); return { dist: num(b[0], -500, 1e6), d: num(b[1], -20, 20), v: num(b[2], 0, 140), dd: num(b[3], -12, 12), fin: num(b[4], 0, 1e5) }; }), at: num(q.at, 0, 1e5) };
  }
  let cache = [], raw = null;
  const people = () => { if (!ch) return []; const r = ch.peers(); if (r !== raw) { raw = r; cache = r.filter(p => p.kind === 'viewer' && p.presence && p.presence.j).map(clean).sort((a, b) => a.j - b.j || (a.id < b.id ? -1 : 1)); } return cache; };
  const host = () => { const l = people(); return l.find(p => !p.away) || l[0] || null; };
  // older hosts that cannot open a named room share the lobby and filter by code
  const grouped = name => { let my = { rm: name }; const pack = () => room.presence({ g: my }); return { presence(p) { for (const k in p) if (p[k] === null) delete my[k]; else my[k] = p[k]; my = { ...my }; return pack(); }, _r: null, _c: [], peers() { const r = room.peers(); if (r !== this._r) { this._r = r; this._c = r.filter(p => p.presence.g && p.presence.g.rm === name).map(p => ({ ...p, presence: p.presence.g })); } return this._c; }, onPeers: f => room.onPeers(f), leave: () => room.presence({ g: null }) }; };
  function changed() { const l = people(); let best = cfg; for (const p of l) { const h = cleanCfg(p.h); if (h && (!best || h.v > best.v)) best = h; } cfg = best; cb(); }
  return {
    get cfg() { return cfg; }, get code() { return code; }, get inRoom() { return !!ch; }, get dead() { return dead; }, people, host,
    me: () => people().find(p => p.me) || null, isHost: () => { const h = host(); return !!(h && h.me); }, connected: () => !!room && room.connected(),
    onchange(f) { cb = f; },
    init() { // resolves true when live play is possible in this view
      return tried = tried || (async () => { try { if (!window.claude || !window.claude.use) return false; room = await window.claude.use('room'); if (!room) return false; room.onPeers(() => cb(), () => { dead = true; cb(); }); return true; } catch (e) { return false; } })();
    },
    here: () => room ? room.peers().filter(p => p.kind === 'viewer').length : 0,
    open() { return room ? room.peers().filter(p => p.presence && p.presence.o && !p.sameTab).map(p => { const o = p.presence.o; return { code: str(o.code, 4).toUpperCase().replace(/[^A-Z]/g, ''), city: int(o.city, 0, CITIES.length - 1), n: int(o.n, 1, 12), run: !!o.run, name: str(o.name, 14) || 'Racer' }; }).filter(o => o.code.length === 4) : []; },
    async join(c, first, create) {
      if (!room || dead) throw new Error('Not connected yet. Try again in a moment.'); const name = 'race-' + c.toLowerCase(); let r;
      try { r = await room.join(name); } catch (e) { if (e && (e.code === 'not_permitted' || e.code === 'capability_removed')) r = grouped(name); else throw new Error('Could not reach that room. Try again.'); }
      ch = r; raw = null; cfg = null; code = c; dead = false; mine = {};
      if (!create) { const end = performance.now() + 4000; while (performance.now() < end && !people().some(p => !p.me)) await new Promise(q => setTimeout(q, 120)); await new Promise(q => setTimeout(q, 350)); raw = null; if (!people().some(p => !p.me)) { this.leave(); throw new Error('No race found with code ' + c + '.'); } }
      const js = people().filter(p => !p.me).map(p => p.j); unsub = r.onPeers(changed, () => { if (ch === r) { dead = true; cb(); } }); this.set({ ...first, j: create ? 1 : Math.max(0, ...js) + 1 }); changed();
    },
    set(p) { if (!ch) return; Object.assign(mine, p); ch.presence(p).catch(() => {}); },
    publish(p) { cfg = cleanCfg({ ...(cfg || {}), ...p, v: (cfg ? cfg.v : 0) + 1 }); this.set({ h: cfg }); },
    advertise(o) { if (room) room.presence({ o }).catch(() => {}); },
    leave() { if (unsub) unsub(); unsub = null; const c = ch; ch = null; cfg = null; code = ''; cache = []; raw = null; if (c) Promise.resolve(c.leave()).catch(() => {}); this.advertise(null); }
  };
})();
