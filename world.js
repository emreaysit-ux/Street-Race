// Builds a whole city around a circuit: road, terrain, streets, landmarks, sky
'use strict';
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
function tex(c, rep = true, srgb = true) { const t = new THREE.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.onUpdate = () => { t.onUpdate = null; c.width = c.height = 1; }; return t; }
const FONT = '"Overpass","Arial Narrow",Arial,"Noto Sans JP","Hiragino Sans","Noto Sans Arabic",sans-serif';

// ---------- textures ----------
// height canvas -> tangent-space normal map (edges wrap)
function normalTex(c, k) {
  const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, [o, x] = cnv(w, h), im = x.createImageData(w, h), D = im.data;
  for (let j = 0; j < h; j++) { const u = (j + h - 1) % h * w, v = (j + 1) % h * w, m = j * w; for (let i = 0; i < w; i++) { const a = (d[(m + (i + w - 1) % w) * 4] - d[(m + (i + 1) % w) * 4]) * k / 255, b = (d[(v + i) * 4] - d[(u + i) * 4]) * k / 255, l = 1 / Math.sqrt(a * a + b * b + 1), q = (m + i) * 4; D[q] = 128 + a * l * 127; D[q + 1] = 128 + b * l * 127; D[q + 2] = 128 + l * 127; D[q + 3] = 255; } }
  x.putImageData(im, 0, 0); c.width = c.height = 1; return tex(o, true, false);
}
// paints colour, height and roughness/metalness together so all maps line up
function painter(w, h, base, hgt, rough) {
  const [c, x] = cnv(w, h), [hc, hx] = cnv(w / 2, h / 2), [oc, ox] = cnv(w / 2, h / 2); hx.scale(.5, .5); ox.scale(.5, .5);
  const orm = (r, m = 0) => `rgb(255,${r * 255 | 0},${m * 255 | 0})`, gy = g => `rgb(${g | 0},${g | 0},${g | 0})`; x.fillStyle = base; x.fillRect(0, 0, w, h); hx.fillStyle = gy(hgt); hx.fillRect(0, 0, w, h); ox.fillStyle = orm(rough); ox.fillRect(0, 0, w, h);
  return { x, hx, ox, orm, gy, r(X, Y, W, H, col, g, ro, me) { if (col) { x.fillStyle = col; x.fillRect(X, Y, W, H); } if (g !== undefined && g !== null) { hx.fillStyle = gy(g); hx.fillRect(X, Y, W, H); } if (ro !== undefined) { ox.fillStyle = orm(ro, me); ox.fillRect(X, Y, W, H); } }, out(k) { const orm = tex(oc, true, false); return { map: tex(c), nrm: normalTex(hc, k), orm }; } };
}
function facadeTex(style, night, R) { // 8 bays by 8 floors
  const S = 1024, U = 128, [e, y] = cnv(S, S); y.fillStyle = '#000'; y.fillRect(0, 0, S, S);
  const base = { brick: '#e9ddd2', stucco: '#ffffff', concrete: '#f1efea', glass: '#9fb4c0', deco: '#f6efe2', haussmann: '#ffffff' }[style], Q = painter(S, S, base, 170, .86), x = Q.x;
  if (style === 'brick') { Q.r(0, 0, S, S, null, 128, .92); for (let j = 0; j < S; j += 8) for (let i = (j / 8 % 2) * 10; i < S; i += 20) Q.r(i, j, 18, 6, `rgba(${R() < .5 ? '60,20,10' : '255,230,210'},${R() * .16})`, 165 + R() * 25, .78 + R() * .15); }
  else for (let i = 0; i < 900; i++) { const a = R() * S, b = R() * S, w = 4 + R() * 60, h = 6 + R() * 60; x.fillStyle = `rgba(70,60,50,${R() * .04})`; x.fillRect(a, b, w, h * 2); Q.hx.fillStyle = `rgba(${R() < .5 ? 0 : 255},${R() < .5 ? 0 : 255},0,.03)`; Q.hx.fillRect(a, b, w, h); Q.ox.fillStyle = `rgba(255,${R() * 255 | 0},0,.12)`; Q.ox.fillRect(a, b, w, h); }
  const pane = (X, Y, w, h) => {
    const g = x.createLinearGradient(X, Y, X + w * .5, Y + h); g.addColorStop(0, '#5d7282'); g.addColorStop(.45, '#34444f'); g.addColorStop(1, '#1a232c'); x.fillStyle = g; x.fillRect(X, Y, w, h); Q.r(X - 2, Y - 2, w + 4, h + 4, null, 150, .5); Q.r(X, Y, w, h, null, 118 + R() * 6, .06, .35);
    if (R() < .5) { const b = h * (.15 + R() * .4); x.fillStyle = 'rgba(240,232,215,.4)'; x.fillRect(X, Y, w, b); }
    if (R() < (style === 'glass' ? .4 : .46)) { const q = R(), col = q < .62 ? '#ffc877' : q < .85 ? '#fff0cf' : '#a9c9ff'; y.globalAlpha = .45 + R() * .55; y.fillStyle = col; y.fillRect(X, Y, w, h); y.fillStyle = '#000'; y.globalAlpha = .35; if (R() < .6) y.fillRect(X, Y, w * (.2 + R() * .3), h); y.globalAlpha = 1; }
  };
  for (let j = 0; j < 8; j++) {
    const Y = j * U;
    for (let i = 0; i < 8; i++) {
      const X = i * U;
      if (style === 'glass') { Q.r(X, Y, U, 96, null, 200, .3, .8); pane(X + 3, Y + 4, 59, 88); pane(X + 66, Y + 4, 59, 88); Q.r(X, Y + 94, U, 30, '#5d7280', 150, .22, .6); Q.r(X, Y + 94, U, 3, '#d7e2e6', 225, .25, .9); }
      else if (style === 'concrete') { Q.r(X, Y + 84, U, 10, 'rgba(0,0,0,.22)', 120); pane(X + 8, Y + 24, 54, 60); pane(X + 66, Y + 24, 54, 60); Q.r(X, Y + 94, U, 4, 'rgba(255,255,255,.5)', 225); if (R() < .2) { Q.r(X + 40, Y + 98, 34, 22, '#c9ccca', 235, .5, .4); x.fillStyle = '#6d7272'; x.beginPath(); x.arc(X + 57, Y + 109, 8, 0, 7); x.fill(); } }
      else if (style === 'deco') { pane(X + 22, Y + 8, 36, 84); pane(X + 70, Y + 8, 36, 84); Q.r(X + 22, Y + 92, 84, 32, 'rgba(70,50,30,.55)', 135, .5, .5); Q.r(X, Y, 10, U, 'rgba(255,255,255,.55)', 235); Q.r(X + 10, Y, 5, U, 'rgba(60,40,20,.3)', 200); }
      else {
        const h = style === 'haussmann' ? 88 : 72, w = 46, X0 = X + 41, Y0 = Y + (style === 'haussmann' ? 18 : 26), wd = '#f7f3ea', tr = style === 'brick' ? '#e6d9c4' : 'rgba(255,255,255,.95)';
        Q.r(X0 - 7, Y0 - 9, w + 14, 9, tr, 225, .8); Q.r(X0 - 5, Y0 + h, w + 10, 6, tr, 235, .8); Q.r(X0 - 7, Y0 + h + 6, w + 14, 5, 'rgba(60,45,35,.35)'); Q.r(X0 - 4, Y0, w + 8, h, wd, 150, .45);
        pane(X0, Y0 + 2, 21, h - 4); pane(X0 + 25, Y0 + 2, 21, h - 4);
        if (style === 'stucco') { const sc = ['#3f6f63', '#5d4a3b', '#476a8a'][R() * 3 | 0]; for (const q of [X0 - 24, X0 + w + 5]) { Q.r(q, Y0, 19, h, sc, 205, .55); for (let k = 4; k < h; k += 7) Q.r(q + 2, Y0 + k, 15, 2, 'rgba(0,0,0,.22)', 160); } }
        if (style === 'haussmann' || (style === 'stucco' && R() < .35)) { const by = Y0 + h - 32; for (const [ctx, col] of [[x, '#20232a'], [Q.hx, Q.gy(245)], [Q.ox, Q.orm(.4, .8)]]) { ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.strokeRect(X0 - 10, by, w + 20, 34); for (let k = 0; k <= w + 16; k += 7) { ctx.beginPath(); ctx.moveTo(X0 - 8 + k, by); ctx.lineTo(X0 - 8 + k, by + 34); ctx.stroke(); } } Q.r(X0 - 12, by + 35, w + 24, 5, 'rgba(60,45,35,.45)', 240); if (R() < .3) { x.fillStyle = '#c23b4e'; for (let k = 0; k < 9; k++) { x.beginPath(); x.arc(X0 - 4 + k * 7, by, 5, 0, 7); x.fill(); } } }
        if (style === 'haussmann') { Q.r(X, Y + 124, U, 4, 'rgba(80,60,40,.16)', 225); for (const q of [31, 62, 93]) { Q.r(X, Y + q, 26, 2, 'rgba(80,60,40,.14)', 120); Q.r(X + 102, Y + q, 26, 2, 'rgba(80,60,40,.14)', 120); } }
      }
    }
  }
  return { ...Q.out(2.6), emi: tex(e) };
}
function shopTex(names, R, tints) { // 8 shopfronts
  const Q = painter(2048, 256, '#d5cdc0', 200, .7), x = Q.x, [e, y] = cnv(2048, 256); y.fillStyle = '#000'; y.fillRect(0, 0, 2048, 256);
  const cols = ['#a3272f', '#1f5e46', '#1d3f73', '#7a4a1e', '#2b2b30', '#c98412', '#7b2450', '#20707a'];
  names.forEach((nm, i) => {
    const X = i * 256, k = cols[i % 8]; x.fillStyle = '#d5cdc0'; x.fillRect(X, 0, 256, 256); x.fillStyle = k; x.fillRect(X + 8, 14, 240, 242);
    Q.r(X + 8, 14, 240, 242, null, 165, .38); Q.r(X + 8, 14, 240, 50, null, 215, .35); Q.r(X + 16, 88, 148, 136, null, 205, .3, .3); Q.r(X + 172, 88, 66, 168, null, 205, .3, .3); Q.r(X + 20, 92, 140, 128, null, 130, .05, .1); Q.r(X + 176, 92, 58, 156, null, 130, .05, .1); const g = x.createLinearGradient(0, 90, 0, 240); g.addColorStop(0, '#ffe6b5'); g.addColorStop(1, '#8a5a34'); x.fillStyle = g; x.fillRect(X + 20, 92, 140, 128); x.fillRect(X + 176, 92, 58, 156);
    y.fillStyle = '#e8ab5c'; y.fillRect(X + 20, 92, 140, 128); y.fillRect(X + 176, 92, 58, 156);
    for (let q = 0; q < 14; q++) { const cc = `hsl(${R() * 360},55%,${35 + R() * 30}%)`, a = X + 24 + R() * 118, b = 130 + (q % 3) * 32, w = 8 + R() * 16; x.fillStyle = cc; x.fillRect(a, b, w, 22); y.fillStyle = cc; y.fillRect(a, b, w, 22); }
    x.fillStyle = 'rgba(255,255,255,.18)'; x.beginPath(); x.moveTo(X + 30, 220); x.lineTo(X + 90, 92); x.lineTo(X + 120, 92); x.lineTo(X + 60, 220); x.fill();
    for (const q of [x, y]) { q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `800 38px ${FONT}`; q.fillStyle = q === x ? '#fff6e2' : '#ffe9bd'; q.fillText(nm, X + 128, 40, 222); }
    if (i % 2) for (let q = 0; q < 12; q++) { x.fillStyle = q % 2 ? '#f6f0e2' : k; x.fillRect(X + 8 + q * 20, 68, 20, 30); y.fillStyle = '#000'; y.fillRect(X + 8 + q * 20, 68, 20, 30); }
  });
  return { ...Q.out(2), emi: tex(e) };
}
// asphalt: packed stones in tar, tiled every couple of metres
function asphaltPBR(R) {
  const Q = painter(1024, 1024, '#fff', 70, .97); for (let i = 0; i < 9000; i++) { const X = R() * 1024, Y = R() * 1024, r = 3 + R() * 8, g = 110 + R() * 120, ro = .7 + R() * .25; for (const dx of X < 12 ? [0, 1024] : X > 1012 ? [0, -1024] : [0]) for (const dy of Y < 12 ? [0, 1024] : Y > 1012 ? [0, -1024] : [0]) { Q.hx.fillStyle = Q.gy(g); Q.hx.beginPath(); Q.hx.ellipse(X + dx, Y + dy, r, r * (.6 + R() * .4), R() * 3, 0, 7); Q.hx.fill(); Q.ox.fillStyle = Q.orm(ro); Q.ox.fillRect(X + dx - r / 2, Y + dy - r / 2, r, r); } }
  return Q.out(1.5);
}
function neonTex(words) {
  const [c, x] = cnv(1024, 512), cols = ['#ff3d6e', '#29d3ff', '#ffd23d', '#6dff8a', '#ff7a2d', '#f4f4ff', '#ff5fd0', '#58a0ff'];
  words.forEach((w, i) => { const X = i * 128; x.fillStyle = i % 3 === 1 ? cols[i] : '#120d1a'; x.fillRect(X, 0, 128, 512); x.strokeStyle = cols[i]; x.lineWidth = 8; x.strokeRect(X + 8, 8, 112, 496); x.fillStyle = i % 3 === 1 ? '#140d18' : cols[i]; x.textAlign = 'center'; x.textBaseline = 'middle'; const ch = [...w], ar = /[\u0600-\u06ff]/.test(w); if (ar) { x.save(); x.translate(X + 64, 256); x.rotate(-Math.PI / 2); x.font = `800 90px ${FONT}`; x.fillText(w, 0, 0, 440); x.restore(); } else { const s = Math.min(92, 470 / ch.length); x.font = `800 ${s}px ${FONT}`; ch.forEach((q, k) => x.fillText(q, X + 64, 256 + (k - (ch.length - 1) / 2) * s * 1.02 + 4, 100)); } });
  return tex(c, false);
}
function roadTex(R, wet, lanes) {
  const [c, x] = cnv(1024, 1024); x.fillStyle = wet ? '#31333a' : '#6b6966'; x.fillRect(0, 0, 1024, 1024);
  const im = x.getImageData(0, 0, 1024, 1024), D = im.data; for (let i = 0; i < D.length; i += 4) { const n = (R() - .5) * 26; D[i] += n; D[i + 1] += n; D[i + 2] += n; } x.putImageData(im, 0, 0);
  for (let i = 0; i < 9; i++) { x.fillStyle = `rgba(20,20,24,${.1 + R() * .16})`; x.fillRect(R() * 900, R() * 900, 60 + R() * 180, 60 + R() * 260); }
  for (let k = 0; k < lanes; k++) for (const q of [.28, .72]) { const X = 1024 * (k + q) / lanes, g = x.createLinearGradient(X - 34, 0, X + 34, 0); g.addColorStop(0, 'rgba(15,15,18,0)'); g.addColorStop(.5, 'rgba(15,15,18,.3)'); g.addColorStop(1, 'rgba(15,15,18,0)'); x.fillStyle = g; x.fillRect(X - 34, 0, 68, 1024); }
  x.fillStyle = '#e8e6dc'; for (let k = 1; k < lanes; k++) for (const q of [40, 552]) x.fillRect(1024 * k / lanes - 5, q, 10, 260); x.fillRect(22, 0, 11, 1024); x.fillRect(991, 0, 11, 1024);
  x.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 500; i++) { x.fillStyle = 'rgba(60,60,64,.35)'; x.fillRect(R() * 1024, R() * 1024, 2 + R() * 8, 2 + R() * 5); }
  x.fillStyle = '#26262a'; x.beginPath(); x.arc(300, 700, 26, 0, 7); x.fill(); x.strokeStyle = '#6a6a6e'; x.lineWidth = 4; x.stroke();
  return tex(c);
}
function paveTex(R, id) {
  const Q = painter(512, 512, '#fff', 90, .8), x = Q.x;
  if (id === 'rio') { for (let j = 0; j < 512; j += 16) for (let i = 0; i < 512; i += 16) Q.r(i + 1, j + 1, 14, 14, null, 170 + R() * 50, .5 + R() * .3); x.fillStyle = '#4a4a4c'; for (let k = 0; k < 4; k++) { x.beginPath(); for (let i = 0; i <= 512; i += 8) x.lineTo(i, k * 128 + 32 + Math.sin(i / 512 * Math.PI * 4) * 26); for (let i = 512; i >= 0; i -= 8) x.lineTo(i, k * 128 + 90 + Math.sin(i / 512 * Math.PI * 4) * 26); x.fill(); } }
  else for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const v = 205 + R() * 50 | 0, g = 175 + R() * 40, ro = .6 + R() * .3, c = `rgb(${v},${v},${v})`; Q.r(i * 64 + (j % 2) * 32, j * 64, 61, 61, c, g, ro); if (i === 7 && j % 2) Q.r(-32, j * 64, 61, 61, c, g, ro); }
  return Q.out(1.8);
}
function glowTex() { const [c, x] = cnv(128, 128), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.55)'); g.addColorStop(.5, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }
function chevTex() { const [c, x] = cnv(256, 128); x.fillStyle = '#e02020'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#fff'; for (let k = 0; k < 2; k++) { const X = 24 + k * 116; x.beginPath(); x.moveTo(X, 14); x.lineTo(X + 44, 14); x.lineTo(X + 92, 64); x.lineTo(X + 44, 114); x.lineTo(X, 114); x.lineTo(X + 48, 64); x.fill(); } return tex(c); }

// ---------- chunked geometry batches ----------
class Batch {
  constructor() { this.m = new Map(); }
  g(mat, x, z) { const k = mat + '|' + Math.floor(x / 230) + '|' + Math.floor(z / 230); let g = this.m.get(k); if (!g) this.m.set(k, g = { mat, p: [], n: [], u: [], c: [] }); return g; }
  quad(mat, a, b, c, d, uv, col) { // a b c d counter-clockwise from bottom left
    const g = this.g(mat, a[0], a[2]), ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const [u0, v0, u1, v1] = uv; for (const [p, u, v] of [[a, u0, v0], [b, u1, v0], [c, u1, v1], [a, u0, v0], [c, u1, v1], [d, u0, v1]]) { g.p.push(p[0], p[1], p[2]); g.n.push(nx, ny, nz); g.u.push(u, v); g.c.push(col.r, col.g, col.b); }
  }
  // walls of a rotated box; f(sideIndex, width) gives uv; ry turns local +z to the facing direction
  walls(mat, x, y, z, w, h, d, ry, col, f, sides = 15) {
    const c = Math.cos(ry), s = Math.sin(ry), P = (a, b) => [x + a * c + b * s, z - a * s + b * c], q = [P(-w / 2, d / 2), P(w / 2, d / 2), P(w / 2, -d / 2), P(-w / 2, -d / 2)];
    for (let i = 0; i < 4; i++) if (sides >> i & 1) { const a = q[i], b = q[(i + 1) % 4]; this.quad(mat, [a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + h, b[1]], [a[0], y + h, a[1]], f ? f(i, i % 2 ? d : w) : [0, 0, 1, 1], col); }
    return q;
  }
  box(mat, x, y, z, w, h, d, ry, col, f) { const q = this.walls(mat, x, y, z, w, h, d, ry, col, f); this.quad(mat, [q[0][0], y + h, q[0][1]], [q[1][0], y + h, q[1][1]], [q[2][0], y + h, q[2][1]], [q[3][0], y + h, q[3][1]], [0, 0, 0, 0], col); return q; }
  add(mat, geo, m, col) { const e = m.elements, g = this.g(mat, e[12], e[14]), t = new Geo().add(geo, m, col), k = t.p.length / 3; for (let i = 0; i < t.p.length; i++) { g.p.push(t.p[i]); g.n.push(t.n[i]); g.c.push(t.c[i]); } for (let i = 0; i < k; i++) g.u.push(0, 0); }
  cyl(x, y, z, r, h, col, r2 = r, seg = 12, mat = 'plain') { this.add(mat, new THREE.CylinderGeometry(r2, r, h, seg), M4(x, y + h / 2, z), col); }
  dome(x, y, z, r, col, sq = 1, seg = 18) { this.add('plain', new THREE.SphereGeometry(r, seg, 9, 0, Math.PI * 2, 0, Math.PI / 2), M4(x, y, z, 0, 1, sq, 1), col); }
  beam(a, b, t, col) { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), m = new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(t, l, t)); this.add('plain', UNIT.box, m, col); }
  build(group, mats, shadow) { for (const g of this.m.values()) { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2)); b.setAttribute('color', new THREE.Float32BufferAttribute(g.c, 3)); const m = new THREE.Mesh(b, mats[g.mat]); m.castShadow = shadow && !/neon|glow|chev/.test(g.mat); m.receiveShadow = !/neon|glow/.test(g.mat); if (g.mat === 'glow') m.renderOrder = 2; m.geometry.computeBoundingSphere(); m.userData.cull = b.boundingSphere; group.add(m); } }
}

function skyMat(c) {
  const lin = h => new THREE.Color(h), S = c.sky;
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: lin(S.top) }, m: { value: lin(S.mid) }, h: { value: lin(S.hor) }, cl: { value: lin(S.cloud) }, sc: { value: lin(c.sun.col) }, sd: { value: new THREE.Vector3(...c.sun.dir).normalize() }, cov: { value: S.cover }, st: { value: S.stars }, sp: { value: c.night > .9 ? 0 : 1 }, time: { value: 0 } },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
    fragmentShader: `varying vec3 d;uniform vec3 t,m,h,cl,sc,sd;uniform float cov,st,sp,time;
    float H(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}
    float F(vec2 p){float a=.5,r=0.;for(int i=0;i<5;i++){r+=a*N(p);p=p*2.03+7.;a*=.5;}return r;}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(h,m,smoothstep(0.,.2,y));c=mix(c,t,smoothstep(.12,.7,y));float s=max(dot(v,sd),0.);
    c+=sc*(pow(s,9.)*.22+pow(s,70.)*.4)*sp;c=mix(c,sc*3.,smoothstep(.9991,.9996,s)*sp);
    if(v.y>.015){vec2 q=v.xz/(v.y+.14)*1.5+time*.006;float n=F(q),f=smoothstep(1.-cov,1.35-cov,n+.12)*smoothstep(.015,.2,v.y);float l=F(q+sd.xz*.18);c=mix(c,mix(cl*.62,cl,smoothstep(.75,.35,l)),f*.88);
    if(st>0.){vec2 g=floor(v.xz/(v.y+.3)*160.);c+=step(.9965,H(g))*st*(1.-f)*smoothstep(.2,.6,v.y);}}
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` });
}

// ---------- the city ----------
function buildCity(c, quality, wetness = c.wet) {
  const pbr = (t, o = {}) => new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.nrm, roughnessMap: t.orm, metalnessMap: t.orm, roughness: 1, metalness: 1, vertexColors: true, ...o });
  const T = buildTrack(c), R = rng(c.id.length * 977 + c.pts.length * 31 + 5), B = new Batch(), root = new THREE.Group(), C = h => new THREE.Color(h), N = T.N, W = { T, c, root, update: [], pools: [], tops: [] };
  const pick = a => a[R() * a.length | 0], nr = {}, clear = c.hw + 4.7;
  // terrain height field from the road profile
  const cs = []; for (let i = 0; i < N; i += 4) cs.push(i);
  const ground = (x, z) => {
    let sw = 0, sh = 0, bd = 1e9, bi = 0; for (const i of cs) { const d = (T.px[i] - x) ** 2 + (T.pz[i] - z) ** 2, w = 1 / ((d + 120) * (d + 120)); sw += w; sh += w * T.py[i]; if (d < bd) { bd = d; bi = i; } }
    T.near(x, z, bi, 4, nr); const near = T.py[nr.i], b = Math.sqrt(bd); let h = lerp(near, sh / sw, smooth(12, 45, b)) - .55;
    const w = c.water(x, z); if (w > 0) h = lerp(h, c.waterY - 7, w); return h;
  };
  W.ground = ground;
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < N; i++) { x0 = Math.min(x0, T.px[i]); x1 = Math.max(x1, T.px[i]); z0 = Math.min(z0, T.pz[i]); z1 = Math.max(z1, T.pz[i]); }
  W.box = [x0, x1, z0, z1];
  const plain = new THREE.MeshLambertMaterial({ vertexColors: true }), mats = { plain };
  { // terrain mesh
    const m = 330, st = 9, nx = Math.ceil((x1 - x0 + 2 * m) / st), nz = Math.ceil((z1 - z0 + 2 * m) / st), p = [], col = [], uv = [], ix = [], g = C(c.ground), gr = C(c.id === 'dubai' ? '#e3cc9c' : c.id === 'rio' ? '#e8d5a2' : c.id === 'paris' ? '#66813f' : c.id === 'tokyo' ? '#2f4a34' : '#5f8438'), sd = C('#d8c493');
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 - m + i * st, z = z0 - m + j * st, h = ground(x, z), k = c.park(x, z) ? gr : g, w = c.water(x, z), s = .9 + R() * .2; p.push(x, h, z); uv.push(x / 8, z / 8); const q = w > .02 ? sd : k; col.push(q.r * s, q.g * s, q.b * s); if (i < nx && j < nz) { const a = j * (nx + 1) + i; ix.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); } }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G.setIndex(ix); G.computeVertexNormals(); const me = new THREE.Mesh(G, plain); me.receiveShadow = true; root.add(me); W.terrain = me;
  }
  // road, pavements and kerbs as ribbons
  const ribbon = (mat, d0, h0, d1, h1, uv, col, test) => { const g = { p: [], u: [], n: [], c: [] }; const q = C(col); for (let i = 0; i < N; i++) { if (test && !test(i)) continue; const b = (i + 1) % N, P = (j, d, h) => [T.px[j] - T.tz[j] * d, T.py[j] + h, T.pz[j] + T.tx[j] * d], a1 = P(i, d0, h0), a2 = P(i, d1, h1), b1 = P(b, d0, h0), b2 = P(b, d1, h1), v0 = i / N * uv[2], v1 = (i + 1) / N * uv[2]; for (const [pt, u, v] of [[a1, uv[0], v0], [a2, uv[1], v0], [b2, uv[1], v1], [a1, uv[0], v0], [b2, uv[1], v1], [b1, uv[0], v1]]) { g.p.push(...pt); g.u.push(u, v); g.c.push(q.r, q.g, q.b); } } if (!g.p.length) return; const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2)); G.setAttribute('color', new THREE.Float32BufferAttribute(g.c, 3)); G.computeVertexNormals(); const me = new THREE.Mesh(G, mat); me.receiveShadow = true; root.add(me); return me; };
  const asp = asphaltPBR(R); asp.map.image.width = 1; const vRoad = Math.round(T.L / 26); for (const t of [asp.nrm, asp.orm]) t.repeat.set(Math.round(c.hw * 2 / 2.4), 11);
  GFX.wet.value = wetness; GFX.rain.value = c.wet === 1 ? 1 : 0; const lanes = c.hw > 9 ? 5 : 4, dbl = o => new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, ...o });
  const road = GFX.road(new THREE.MeshStandardMaterial({ map: roadTex(R, c.wet, lanes), normalMap: asp.nrm, normalScale: new THREE.Vector2(.8, .8), roughnessMap: asp.orm, roughness: 1, metalness: 0, envMapIntensity: lerp(.5, 1, wetness) })); W.road = road;
  W.noRef = [ribbon(road, -c.hw, 0, c.hw, 0, [0, 1, vRoad], '#fff')];
  const pv = pbr(paveTex(R, c.id), { metalness: 0, side: THREE.DoubleSide, envMapIntensity: .6 }), flat = dbl({ vertexColors: true }), sw = c.hw + 4.9, vr = Math.round(T.L / 5);
  for (const s of [-1, 1]) { ribbon(pv, s * c.hw, .17, s * sw, .17, [0, 1, vr], c.paving); ribbon(flat, s * c.hw, 0, s * c.hw, .17, [0, 1, 1], '#d9d5cb'); ribbon(flat, s * sw, .17, s * sw, -3.2, [0, 1, 1], c.paving); }
  // which stretches cross water, parks, bends
  const wet = [], bend = []; for (let i = 0; i < N; i++) { wet.push(c.water(T.px[i], T.pz[i]) > .15); let k = 0; for (let j = -3; j <= 5; j++) k = Math.max(k, Math.abs(T.k[(i + j + N) % N])); bend.push(k > 1 / 95); }
  const open = [[], []]; for (let i = 0; i < N; i++) for (const s of [0, 1]) { const d = (s ? 1 : -1) * (c.hw + 16), x = T.px[i] - T.tz[i] * d, z = T.pz[i] + T.tx[i] * d; open[s].push(c.water(x, z) > .05 || c.park(x, z)); }
  const [bc, bx] = cnv(256, 64); bx.fillStyle = '#f3f1ea'; bx.fillRect(0, 0, 256, 64); bx.fillStyle = c.sign; bx.fillRect(0, 0, 128, 64); bx.fillStyle = 'rgba(0,0,0,.18)'; bx.fillRect(0, 54, 256, 10); bx.fillStyle = 'rgba(255,255,255,.35)'; bx.fillRect(0, 0, 256, 5); const bt = tex(bc); bt.rotation = Math.PI / 2;
  const bar = dbl({ map: bt, vertexColors: true }), bh = .85, bo = c.hw + 3.35;
  for (const s of [0, 1]) { const q = s ? 1 : -1, f = i => bend[i] || open[s][i] || wet[i]; ribbon(bar, q * bo, .1, q * bo, bh, [0, 1, Math.round(T.L / 7)], '#fff', f); ribbon(flat, q * bo, bh, q * (bo + .3), bh, [0, 1, 1], '#e4e1d8', f); ribbon(flat, q * (bo + .3), bh, q * (bo + .3), .1, [0, 1, 1], '#b9b5ab', f); }
  // side slabs under bridges
  for (let i = 0; i < N; i += 2) if (wet[i]) { const yw = Math.atan2(T.tx[i], T.tz[i]); B.box('plain', T.px[i], T.py[i] - 2.2, T.pz[i], c.hw * 2 + 9.6, 2, T.ds * 2.1, yw, C('#8d9196')); }

  // ---------- buildings ----------
  const F = {}; c.styles.forEach((s, i) => { if (!F[s]) { const t = facadeTex(s, c.night, R); F[s] = 1; mats['f_' + s] = pbr(t, { envMapIntensity: 1.1, emissive: '#ffffff', emissiveMap: t.emi, emissiveIntensity: c.night * 1.9 }); } });
  const sh = shopTex(c.shops, R); mats.shop = pbr(sh, { emissive: '#fff', emissiveMap: sh.emi, emissiveIntensity: .12 + c.night * 1.5 });
  const nt = neonTex(c.neon); mats.neon = new THREE.MeshBasicMaterial({ map: nt, vertexColors: true, color: new THREE.Color().setScalar(1 + c.night * 2.4) });
  mats.chev = new THREE.MeshBasicMaterial({ map: chevTex(), vertexColors: true, side: THREE.DoubleSide });
  const glow = glowTex(); W.glow = glow; mats.glow = new THREE.MeshBasicMaterial({ map: glow, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, fog: false, side: THREE.DoubleSide });
  const placed = [], reserve = (x, z, r) => placed.push({ x, z, r, circ: 1 });
  const corners = (x, z, w, d, ry) => { const a = Math.cos(ry), s = Math.sin(ry); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + i * w / 2 * a + j * d / 2 * s, z - i * w / 2 * s + j * d / 2 * a]); };
  const sat = (A, Q) => { for (const P of [A, Q]) for (let i = 0; i < 2; i++) { const ex = P[i + 1][0] - P[i][0], ez = P[i + 1][1] - P[i][1]; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const p of A) { const v = p[0] * ex + p[1] * ez; a0 = Math.min(a0, v); a1 = Math.max(a1, v); } for (const p of Q) { const v = p[0] * ex + p[1] * ez; b0 = Math.min(b0, v); b1 = Math.max(b1, v); } if (a1 <= b0 + .01 || b1 <= a0 + .01) return false; } return true; };
  const free = (x, z, w, d, ry, gap = clear) => {
    const K = corners(x, z, w, d, ry), pts = [...K, [x, z]]; for (let i = 0; i < 4; i++) pts.push([(K[i][0] + K[(i + 1) % 4][0]) / 2, (K[i][1] + K[(i + 1) % 4][1]) / 2]);
    for (const p of pts) if (c.water(p[0], p[1]) > .02 || c.park(p[0], p[1])) return false;
    const rr = Math.hypot(w, d) / 2 + gap; for (let i = 0; i < N; i++) { const dx = T.px[i] - x, dz = T.pz[i] - z; if (dx * dx + dz * dz > rr * rr) continue; const a = Math.cos(ry), s = Math.sin(ry), lx = Math.abs(dx * a - dz * s) - w / 2, lz = Math.abs(dx * s + dz * a) - d / 2; if (Math.hypot(Math.max(lx, 0), Math.max(lz, 0)) < gap - .08) return false; }
    const r = Math.hypot(w, d) / 2; for (const o of placed) { const q = Math.hypot(o.x - x, o.z - z); if (o.circ) { if (q < o.r + r) return false; } else if (q < o.r + r && sat(K, o.K)) return false; }
    return K;
  };
  const roofs = { tile: '#b5573a', flat: '#77757a', mansard: '#5a6474' };
  const building = (x, z, w, d, ry, h, street) => {
    for (const l of W.low || []) { const q = Math.hypot(x - l[0], z - l[1]); if (q < l[2]) h = Math.min(h, 8 + 14 * (q / l[2]) ** 2); } // keep landmarks in sight
    const K = free(x, z, w, d, ry, street ? clear : clear + 5); if (!K) return false; placed.push({ x, z, r: Math.hypot(w, d) / 2, K });
    const g = Math.min(...K.map(p => ground(p[0], p[1]))), base = street !== undefined ? street : g + .3, st = pick(c.styles), t = C(pick(c.tints)), fl = st === 'glass' ? 3.8 : st === 'haussmann' ? 3.5 : 3.3, bay = st === 'glass' ? 4 : st === 'haussmann' ? 2.9 : 3.4;
    const du = R() * 8 | 0, dv = R() * 8 | 0, uv = H => (i, len) => { const n = Math.max(1, Math.round(len / bay)); return [(du + i * 3) / 8, dv / 8, (du + i * 3 + n) / 8, (dv + Math.max(1, Math.round(H / fl))) / 8]; };
    const G = 4.2; B.walls('plain', x, g - 3, z, w, base - g + 3, d, ry, C('#8d877d'));
    const off = R() * 8 | 0; B.walls('shop', x, base, z, w, G, d, ry, C('#ffffff'), (i, len) => [(off + i) / 8, 0, (off + i + Math.max(1, Math.round(len / 7))) / 8, 1]);
    const H = Math.max(fl * 2, Math.round(h / fl) * fl), y = base + G, trim = t.clone().lerp(C('#fff'), .35); B.box('plain', x, y - .1, z, w + .5, .35, d + .5, ry, trim);
    let top = y + H, tw = w, td = d;
    if (h > 34 && R() < .6) { const h1 = Math.round(H * .6 / fl) * fl; B.walls('f_' + st, x, y, z, w, h1, d, ry, t, uv(h1)); B.box('plain', x, y + h1, z, w + .3, .6, d + .3, ry, trim); tw = w * .74; td = d * .74; B.walls('f_' + st, x, y + h1, z, tw, H - h1, td, ry, t, uv(H - h1)); }
    else B.walls('f_' + st, x, y, z, w, H, d, ry, t, uv(H));
    const rc = C(roofs[c.roof]).multiplyScalar(.85 + R() * .3);
    if (c.roof === 'mansard') { const q = corners(x, z, tw + .6, td + .6, ry), k = corners(x, z, tw - 3, td - 3, ry), o = [3, 2, 1, 0]; B.box('plain', x, top, z, tw + .9, .45, td + .9, ry, trim); for (let i = 0; i < 4; i++) { const a = q[o[i]], b = q[o[(i + 1) % 4]], e = k[o[(i + 1) % 4]], f = k[o[i]]; B.quad('plain', [a[0], top + .4, a[1]], [b[0], top + .4, b[1]], [e[0], top + 4.2, e[1]], [f[0], top + 4.2, f[1]], [0, 0, 0, 0], rc); } B.quad('plain', ...[3, 2, 1, 0].map(i => [k[i][0], top + 4.2, k[i][1]]), [0, 0, 0, 0], rc); const a = Math.cos(ry), s = Math.sin(ry); for (let q = -tw / 2 + 2.5; q < tw / 2 - 1.5; q += 3.4) { const px = x + q * a + (td / 2 - .8) * s, pz = z - q * s + (td / 2 - .8) * a; B.box('plain', px, top + .5, pz, 1.4, 2.3, 1.2, ry, trim); B.box(c.night > .5 && R() < .5 ? 'neonw' : 'plain', px + s * .62, top + .9, pz + a * .62, .9, 1.5, .04, ry, C(c.night > .5 ? '#e8a860' : '#3b4a5a')); } B.box('plain', x + a * (tw / 2 - 2), top + 3, z - s * (tw / 2 - 2), 1.2, 3.4, 2.4, ry, C('#c0785a')); }
    else if (c.roof === 'tile' && h < 26) { const e = corners(x, z, tw + 1, td + 1, ry), o = [e[3], e[2], e[1], e[0]], rh = Math.min(tw, td) * .22, k = corners(x, z, Math.max(.2, tw - td), .2, ry), m = [k[3], k[2], k[1], k[0]]; for (let i = 0; i < 4; i++) { const a = o[i], b = o[(i + 1) % 4], u = m[(i + 1) % 4], v = m[i]; B.quad('plain', [a[0], top, a[1]], [b[0], top, b[1]], [u[0], top + rh, u[1]], [v[0], top + rh, v[1]], [0, 0, 0, 0], rc); } }
    else { B.box('plain', x, top, z, tw + .4, .9, td + .4, ry, trim); const a = Math.cos(ry), s = Math.sin(ry), ux = (R() - .5) * tw * .4, uz = (R() - .5) * td * .4; B.box('plain', x + ux * a + uz * s, top + .8, z - ux * s + uz * a, tw * .28, 2.4 + R() * 2, td * .3, ry, rc);
      if (c.id === 'newyork' && R() < .55) { const X = x - tw * .22 * a, Z = z + tw * .22 * s; B.cyl(X, top + 3, Z, 1.7, 3.6, '#7a5638', 1.7, 10); B.cyl(X, top + 6.6, Z, 1.9, 1.5, '#55402c', .1, 10); for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) B.box('plain', X + i, top + .5, Z + j, .2, 2.6, .2, 0, C('#444')); }
      if (h > 60 && R() < .5) B.cyl(x, top, z, .35, 14, '#aeb4ba', .08, 6); }
    W.tops.push({ x, z, y: top + (c.roof === 'flat' ? .8 : c.roof === 'mansard' ? 4.1 : -50), b: base, w: tw, d: td, ry, st, street: street !== undefined });
    if (street !== undefined) { // hanging signs, awnings on the street face
      const a = Math.cos(ry), s = Math.sin(ry), fx = x + s * d / 2, fz = z + a * d / 2, many = c.id === 'tokyo' ? 3 : R() < .33 ? 1 : 0;
      for (let q = 0; q < many; q++) { const o = (q / Math.max(1, many) - .4 + R() * .1) * w, sh = Math.min(H - 1, 5 + R() * 5), sy = y + .6 + R() * Math.max(0, Math.min(8, H - sh - 1)), i = R() * 8 | 0, X = fx + a * o + s * .95, Z = fz - s * o + a * .95; B.walls('neon', X, sy, Z, .35, sh, 1.7, ry, C('#fff'), () => [i / 8, 0, (i + 1) / 8, 1], 10); B.walls('plain', X, sy, Z, .35, sh, 1.7, ry, C('#1c1a22'), null, 5); if (c.night > .7) pool(X + s * 2.6, base - .12, Z + a * 2.6, 5, ['#ff3d6e', '#29d3ff', '#ffd23d', '#6dff8a', '#ff7a2d', '#c4c4ff', '#ff5fd0', '#58a0ff'][i], .3); }
    }
    return true;
  };
  mats.neonw = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color().setScalar(1 + c.night * 1.6) });
  const pool = (x, y, z, r, col, k) => { const q = C(col).multiplyScalar(k); B.quad('glow', [x - r, y + .05, z + r], [x + r, y + .05, z + r], [x + r, y + .05, z - r], [x - r, y + .05, z - r], [0, 0, 1, 1], q); };
  W.pool = pool;
  LANDMARKS[c.id]({ c, T, B, C, R, W, root, ground, reserve, mats, pool });
  // continuous street fronts, with a side street every so often
  for (const s of [-1, 1]) {
    let q = 6, block = 0;
    while (q < T.L - 6) {
      const w0 = 13 + R() * 13, i = Math.floor((q + w0 / 2) / T.ds) % N; let done = 0;
      for (const [w, d] of [[w0, 15 + R() * 5], [w0 * .7, 12], [8, 9]]) { const i = Math.floor((q + w / 2) / T.ds) % N, off = s * (clear + .1 + d / 2), x = T.px[i] - T.tz[i] * off, z = T.pz[i] + T.tx[i] * off, ry = Math.atan2(T.tz[i] * s, -T.tx[i] * s), tall = R(); if (building(x, z, w, d, ry, lerp(c.h[0], c.h[1], tall * tall), T.py[i] + .17)) { q += w + .15; done = 1; break; } }
      if (!done) q += 5; else if (++block % 6 === 5) q += 11;
    }
  }
  // fill the blocks behind
  const fills = quality ? 520 : 300; for (let k = 0; k < fills; k++) { const x = lerp(x0 - 210, x1 + 210, R()), z = lerp(z0 - 210, z1 + 210, R()), w = 15 + R() * 14, t = R(); building(x, z, w, 14 + R() * 12, (R() * 4 | 0) * Math.PI / 2 + (c.id === 'rio' || c.id === 'istanbul' ? R() * .5 : 0), lerp(c.h[0], c.h[1] * 1.35, t * t)); }

  // ---------- street furniture ----------
  const TT = treeGeo(c.tree, R), Ts = [], Ls = [], occupied = [];
  for (let i = 0; i < N; i++) for (const s of [0, 1]) { const m = Math.round(c.treeGap / T.ds), q = s ? 1 : -1; if (wet[i] || (i + s * (m >> 1)) % m) continue; const d = q * (c.hw + 4.15); Ts.push([T.px[i] - T.tz[i] * d, T.py[i] + .1, T.pz[i] + T.tx[i] * d, .85 + R() * .35]); occupied.push(i * 2 + s); }
  for (let k = 0; k < 900 && Ts.length < 420; k++) { const x = lerp(x0 - 120, x1 + 120, R()), z = lerp(z0 - 120, z1 + 120, R()); if (!c.park(x, z) || c.water(x, z) > .01) continue; T.near(x, z, -1, 0, nr); if (nr.dist < c.hw + 8) continue; if (placed.some(o => o.circ && Math.hypot(o.x - x, o.z - z) < o.r)) continue; Ts.push([x, ground(x, z), z, .8 + R() * .7]); }
  const inst = (geo, mat, L, f, sh = true) => { const m = new THREE.InstancedMesh(geo, mat, L.length); L.forEach((q, i) => m.setMatrixAt(i, f(q))); m.castShadow = sh; m.receiveShadow = true; m.frustumCulled = false; root.add(m); return m; };
  const split = (geo, mat, L, f, sh, far) => { const cells = {}; for (const q of L) { const k = Math.floor(q[0] / 200) + ',' + Math.floor(q[2] / 200); (cells[k] = cells[k] || []).push(q); } for (const k in cells) { const m = inst(geo, mat, cells[k], f, sh); m.computeBoundingSphere(); m.frustumCulled = true; m.userData.cull = m.boundingSphere; m.userData.far = far; } };
  split(TT, GFX.inst({}, 'tree'), Ts, q => M4(q[0], q[1], q[2], q[0] * 7, q[3], q[3], q[3]));
  const lampGap = Math.round(27 / T.ds), pts = [];
  for (let i = 0; i < N; i += lampGap) for (const s of [-1, 1]) { const j = (i + (s > 0 ? lampGap >> 1 : 0)) % N, d = s * (c.hw + 2.9 + .65), x = T.px[j] - T.tz[j] * d, z = T.pz[j] + T.tx[j] * d, ry = Math.atan2(T.tz[j] * s, -T.tx[j] * s); Ls.push([x, T.py[j] + .15, z, ry]); const hx = x + Math.sin(ry) * 2.6, hz = z + Math.cos(ry) * 2.6; if (c.night > .2) { pts.push(hx, T.py[j] + 7.65, hz); pool(hx + Math.sin(ry) * 1.4, T.py[j], hz + Math.cos(ry) * 1.4, 9, c.id === 'tokyo' ? '#bcd0ff' : '#ffb868', .34 * c.night); } }
  const lg = new Geo(); lg.cyl(0, 3.9, 0, .1, 7.8, '#3d444b', .065, 7).box(0, 7.75, 1.3, .08, .08, 2.6, '#3d444b').box(0, 7.72, 2.6, .3, .12, .75, '#4a5158').cyl(0, .4, 0, .19, .8, '#30353b', .13, 8); split(lg.done(), plain, Ls, q => M4(q[0], q[1], q[2], q[3]));
  split(new Geo().box(0, 7.64, 2.6, .24, .05, .62, '#ffffff').done(), new THREE.MeshBasicMaterial({ color: new THREE.Color(c.night > .2 ? (c.id === 'tokyo' ? '#dbe6ff' : '#ffd9a0') : '#c8ccc8').multiplyScalar(c.night > .2 ? 7 : 1) }), Ls, q => M4(q[0], q[1], q[2], q[3]), false);
  if (c.night > .2) { const cg = new THREE.ConeGeometry(3.7, 7.4, 20, 1, true).translate(0, 3.9, 2.6); W.cones = []; const n0 = root.children.length; split(cg, GFX.cone(c.id === 'tokyo' ? '#b9ccff' : '#ffc07a', .3 * c.night), Ls, q => M4(q[0], q[1], q[2], q[3]), false, 190); for (const m of root.children.slice(n0)) { m.renderOrder = 4; m.receiveShadow = false; W.cones.push(m); } }
  scatter();
  if (pts.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ map: glow, size: 3.2, color: c.id === 'tokyo' ? '#cfdcff' : '#ffc67a', transparent: true, opacity: .75 * Math.min(1, c.night + .2), blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); root.add(p); }
  // procedural instancing: thousands of small things placed by rule, varied on the GPU
  function scatter() {
    const Q = quality, free1 = (x, z, r) => !placed.some(o => o.circ ? Math.hypot(o.x - x, o.z - z) < o.r + r : Math.hypot(o.x - x, o.z - z) < o.r * .75 + r);
    { const L = [], dens = i => bend[i] || i < 26 || i > N - 40 ? .85 : .16; for (let i = 0; i < N; i++) if (!wet[i]) for (const s of [-1, 1]) for (let k = 0; k < (Q ? 3 : 2); k++) if (R() < dens(i)) { const d = s * (c.hw + 3.95 + R() * .55), e = T.at((i + R()) * T.ds, d, {}); L.push([e.x, e.y + .17, e.z, Math.atan2(T.tz[i] * s, -T.tx[i] * s) + (R() - .5) * .9, .9 + R() * .18]); }
      const sk = '#c58f6c', g = new Geo().box(-.09, .42, 0, .13, .84, .16, '#2b303c').box(.09, .42, 0, .13, .84, .16, '#2b303c').add(new THREE.CylinderGeometry(.2, .16, .62, 8), M4(0, 1.13, 0, 0, 1.05, 1, .7), '#ffffff').add(new THREE.IcosahedronGeometry(.125, 1), M4(0, 1.6, 0, 0, .9, 1.1, 1), sk).add(new THREE.IcosahedronGeometry(.135, 1), M4(0, 1.65, -.025, 0, .95, .95, 1), '#2a1d16').box(-.26, 1.16, .03, .09, .56, .1, '#ffffff', 0, 0, .1).box(.26, 1.16, .03, .09, .56, .1, '#ffffff', 0, 0, -.1); split(g.done(), GFX.inst({}, 'crowd'), L, q => M4(q[0], q[1], q[2], q[3], q[4], q[4], q[4]), Q > 1, 170); W.crowd = L.length; }
    { // air conditioners, vents and dishes on every roof and wall
      const roof = [], ac = [], dish = []; for (const o of W.tops) { const n = Q ? 5 : 3; for (let k = 0; k < n; k++) { const u = (R() - .5) * o.w * .72, v = (R() - .5) * o.d * .72, a = Math.cos(o.ry), b = Math.sin(o.ry); (k % 3 === 2 ? dish : roof).push([o.x + u * a + v * b, o.y, o.z - u * b + v * a, R() * 6, .7 + R() * .8]); } if (o.street && !/haussmann|glass/.test(o.st)) for (let k = 0; k < (Q ? 7 : 4); k++) { const u = (Math.floor(R() * o.w / 3.4) + .5) * 3.4 - o.w / 2, h = 5 + Math.floor(R() * Math.min(5, (o.y - o.b) / 3.3 - 2)) * 3.3, a = Math.cos(o.ry), b = Math.sin(o.ry); if (Math.abs(u) > o.w / 2 - .8) continue; ac.push([o.x + u * a + (o.d / 2 + .2) * b, o.b + h, o.z - u * b + (o.d / 2 + .2) * a, o.ry, 1]); } }
      const f = q => M4(q[0], q[1], q[2], q[3], q[4], q[4], q[4]), im = GFX.inst({}, 'tint'); split(new Geo().box(0, .55, 0, 1.6, 1.1, 1.1, '#b9bdc0').cyl(-.35, 1.15, 0, .3, .12, '#3a3e42', .3, 12).cyl(.4, 1.15, 0, .3, .12, '#3a3e42', .3, 12).box(0, .08, 0, 1.8, .16, 1.3, '#6b6f73').done(), im, roof, f, false, 260); split(new Geo().cyl(0, .5, 0, .05, 1, '#8a8e92').add(new THREE.SphereGeometry(.55, 12, 5, 0, 6.29, 0, .9), M4(0, 1.05, -.25, 0, 1, 1, 1, -1), '#dfe2e4').cyl(.7, 1, .4, .03, 2, '#777').done(), im, dish, f, false, 220); split(new Geo().box(0, 0, 0, .86, .56, .4, '#dcdeda').add(new THREE.CylinderGeometry(.21, .21, .03, 14), M4(-.12, 0, .21, 0, 1, 1, 1, Math.PI / 2), '#33383c').box(0, -.34, 0, .8, .05, .34, '#55595c').done(), im, ac, f, false, 150); W.bits = roof.length + dish.length + ac.length; }
    { // grass
      const L = [], sand = c.id === 'dubai' || c.id === 'rio', n = [1500, 5000, 9000][Q]; for (let k = 0; k < n * 6 && L.length < n; k++) { const i = R() * N | 0, s = R() < .5 ? -1 : 1, d = s * (c.hw + 5.2 + R() * R() * 46), x = T.px[i] - T.tz[i] * d, z = T.pz[i] + T.tx[i] * d; if (sand ? c.id !== 'rio' || c.park(x, z) || c.water(x, z) > 0 : !c.park(x, z) || c.water(x, z) > 0) continue; T.near(x, z, -1, 0, nr); if (nr.dist < c.hw + 5) continue; if (!free1(x, z, .5)) continue; L.push([x, ground(x, z) - .03, z, R() * 6, .7 + R() * .9]); }
      const g = new THREE.BufferGeometry(), p = [], cl = [], nn = []; for (let k = 0; k < 7; k++) { const a = k * 2.4, r = .1 + k * .035, X = Math.cos(a) * r, Z = Math.sin(a) * r, h = .3 + (k % 3) * .13, w = .035, lx = Math.cos(a) * .1, lz = Math.sin(a) * .1; p.push(X - Math.sin(a) * w, 0, Z + Math.cos(a) * w, X + Math.sin(a) * w, 0, Z - Math.cos(a) * w, X + lx, h, Z + lz); for (const [r, gg, b] of [[.05, .12, .02], [.05, .12, .02], [.24, .42, .08]]) cl.push(r, gg, b); for (let i = 0; i < 3; i++) nn.push(0, 1, 0); } for (const [k, v] of [['position', p], ['color', cl], ['normal', nn]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3)); split(g, GFX.inst({ side: THREE.DoubleSide }, 'grass'), L, q => M4(q[0], q[1], q[2], q[3], q[4], q[4], q[4]), false, 110); W.grass = L.length; }
  }
  // chevrons on the outside of bends
  for (let i = 0; i < N; i += 4) { const k = T.k[i]; if (Math.abs(k) < 1 / 75 || wet[i]) continue; const s = k > 0 ? -1 : 1, d = s * (c.hw + 3.7), x = T.px[i] - T.tz[i] * d, z = T.pz[i] + T.tx[i] * d, y = T.py[i] + 1; let a = T.tx[i], b = T.tz[i]; const nx = T.tz[i] * s, nz = -T.tx[i] * s; let dx = a * .75 - nx * 0, dz = b * .75; const w = 1.5; B.quad('chev', [x - a * w, y, z - b * w], [x + a * w, y, z + b * w], [x + a * w, y + 1.5, z + b * w], [x - a * w, y + 1.5, z - b * w], [0, 0, 1, 1], C('#fff')); }
  // zebra crossings
  const zeb = C(c.wet ? '#b8bac4' : '#dedbd0'); for (let i = 40; i < N - 20; i += 58) if (!wet[i] && !bend[i]) for (let d = -c.hw + 1; d < c.hw - .6; d += 1.5) { const P = (j, e) => { const u = {}; T.at(j, e, u); return [u.x, u.y + .03, u.z]; }, s = i * T.ds; B.quad('zeb', P(s, d), P(s, d + .75), P(s + 3.4, d + .75), P(s + 3.4, d), [0, 0, 1, 1], zeb); }
  mats.zeb = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide });
  { // start line and gantry
    const yw = Math.atan2(T.tx[0], T.tz[0]), a = Math.cos(yw), s = Math.sin(yw), X = T.px[0], Z = T.pz[0], Y = T.py[0], w = c.hw * 2 + 6.4;
    for (let k = 0; k < 2; k++) for (let i = 0; i < c.hw * 2; i++) { const e = {}, P = (q, d) => { T.at(q, d, e); return [e.x, e.y + .035, e.z]; }, d = -c.hw + i; B.quad('zeb', P(k, d), P(k, d + 1), P(k + 1, d + 1), P(k + 1, d), [0, 0, 1, 1], C((i + k) % 2 ? '#f5f5f0' : '#141416')); }
    for (const q of [-1, 1]) B.box('plain', X + a * q * w / 2, Y, Z - s * q * w / 2, .5, 7, .5, yw, C('#25282d'));
    B.box('plain', X, Y + 5.7, Z, w, 1.7, .6, yw, C('#25282d'));
    const [gc, gx] = cnv(1024, 110); gx.fillStyle = c.sign; gx.fillRect(0, 0, 1024, 110); gx.strokeStyle = '#fff'; gx.lineWidth = 5; gx.strokeRect(9, 9, 1006, 92); gx.fillStyle = '#fff'; gx.font = `800 70px ${FONT}`; gx.textAlign = 'center'; gx.textBaseline = 'middle'; gx.fillText(c.name + '  Start / Finish', 512, 60, 960);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(w * .96, 1.5), new THREE.MeshBasicMaterial({ map: tex(gc) })); sg.position.set(X - s * .32, Y + 6.55, Z - a * .32); sg.rotation.y = yw + Math.PI; root.add(sg); const s2 = sg.clone(); s2.position.set(X + s * .32, Y + 6.55, Z + a * .32); s2.rotation.y = yw; root.add(s2);
  }
  // loose things to knock over
  W.props = []; const PG = propGeos(c); for (let i = 14; i < N - 6 && W.props.length < 70; i += 6 + (R() * 9 | 0)) { if (wet[i]) continue; const s = R() < .5 ? -1 : 1, kind = R() * PG.length | 0; for (let k = 0; k < (kind === 0 ? 3 : 1); k++) { const e = T.at(i * T.ds + k * 1.7, s * (c.hw + 1.7), {}), m = new THREE.Mesh(PG[kind], plain); m.castShadow = true; m.position.set(e.x, e.y + .17, e.z); m.rotation.y = R() * 6; root.add(m); W.props.push({ m, s: i * T.ds + k * 1.7, d: s * (c.hw + 1.7), home: m.position.clone(), hry: m.rotation.y, y0: e.y, v: null }); } }
  B.build(root, mats, true);
  if (c.waterY > -20) { const [wc, wx] = cnv(256, 256), im = wx.createImageData(256, 256), q = (i, j) => { let v = 0; for (const [a, b, k, p] of [[1, 2, 1, 0], [3, -1, .7, 1], [-2, 5, .5, 2], [6, 3, .35, 4], [-7, 8, .25, 5], [11, -5, .18, 1.5]]) v += k * Math.sin((i * a + j * b) / 256 * Math.PI * 2 + p); return v; }; for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const a = (q(i + 1, j) - q(i - 1, j)) * 1.6, b = (q(i, j + 1) - q(i, j - 1)) * 1.6, o = (j * 256 + i) * 4, l = Math.hypot(a, b, 1); im.data[o] = 128 - a / l * 127; im.data[o + 1] = 128 - b / l * 127; im.data[o + 2] = 128 + 127 / l; im.data[o + 3] = 255; } wx.putImageData(im, 0, 0); const nm = tex(wc, true, false); nm.repeat.set(75, 75);
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(3400, 3400).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: c.waterCol, roughness: .28, metalness: .05, envMapIntensity: .8, normalMap: nm, normalScale: new THREE.Vector2(.3, .3) })); wm.position.set((x0 + x1) / 2, c.waterY, (z0 + z1) / 2); root.add(wm); W.update.push(t => nm.offset.set(t * .012, t * .02)); }
  // sky and distant skyline
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 18), skyMat(c)); sky.renderOrder = -2; sky.frustumCulled = false; root.add(sky); W.sky = sky; W.update.push(t => sky.material.uniforms.time.value = t);
  { const [sc, x] = cnv(4096, 256), hz = C(c.fog[0]), top = C(c.sky.top); for (const [lay, mix, amp] of [[0, .16, 1], [1, .34, .72]]) { const k = hz.clone().lerp(top, mix); x.fillStyle = '#' + k.getHexString(); let X = 0; while (X < 4096) { let w = 14 + R() * 40, h = (c.skyline === 'towers' ? 24 + R() ** 2.4 * 200 : c.skyline === 'low' ? 20 + R() * 34 : 18 + R() * 46) * amp; if (c.skyline === 'hills') { x.beginPath(); x.ellipse(X, 256, 90 + R() * 130, (60 + R() * 150) * amp, 0, 0, 7); x.fill(); X += 60 + R() * 60; continue; } x.fillRect(X, 256 - h, w, h); if (c.skyline === 'domes' && R() < .1) { x.beginPath(); x.arc(X, 256 - h, 32, Math.PI, 0); x.fill(); for (const q of [-46, 46]) { x.fillRect(X + q, 256 - h - 80, 5, 90); } } if (c.night > .7 && lay) { for (let q = 0; q < h / 5; q++) { x.fillStyle = 'rgba(255,215,150,.55)'; x.fillRect(X + R() * w, 256 - R() * h, 2, 2); } x.fillStyle = '#' + k.getHexString(); } X += w * .9; } }
    const t = tex(sc, false); t.wrapS = THREE.RepeatWrapping; const r = new THREE.Mesh(new THREE.CylinderGeometry(1350, 1350, 190, 64, 1, true), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, transparent: true, fog: false, depthWrite: false })); r.position.y = 60; r.renderOrder = -1; root.add(r); W.ring = r; }
  W.noRef.push(W.terrain, ...(W.cones || []));
  W.sunDir = new THREE.Vector3(...c.sun.dir).normalize();
  W.dispose = () => { const seen = new Set(); root.traverse(o => { if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); } for (const m of [].concat(o.material || [])) if (!seen.has(m)) { seen.add(m); for (const k of ['map', 'emissiveMap', 'normalMap', 'roughnessMap']) if (m[k]) m[k].dispose(); m.dispose(); } }); };
  return W;
}

function treeGeo(kind, R) {
  const g = new Geo(), blob = (x, y, z, r, col, sy = .85) => { const s = new THREE.IcosahedronGeometry(1, 1), P = s.attributes.position; for (let i = 0; i < P.count; i++) { const a = P.getX(i), b = P.getY(i), c = P.getZ(i), n = 1 + .16 * Math.sin(a * 5 + x * 3) * Math.cos(c * 6 + y) + .08 * Math.sin(b * 9); P.setXYZ(i, a * n, b * n, c * n); } s.computeVertexNormals(); g.add(s, M4(x, y, z, x, r, r * sy, r), col); };
  if (kind === 'palm') { let y = 0, x = 0; for (let k = 0; k < 7; k++) { g.cyl(x, y + .62, 0, .2 - k * .013, 1.28, k % 2 ? '#8a6f4e' : '#7b6143', .18 - k * .013, 7); y += 1.2; x += .02 * k; }
    for (let k = 0; k < 11; k++) { const a = k * 2.4, l = 2.9 + (k % 3) * .3, col = k % 2 ? '#4f8a35' : '#3e7330'; let px = x, py = y, pz = 0, pit = .55 - (k % 3) * .3; for (let q = 0; q < 4; q++) { const L = l / 4, nx = px + Math.cos(a) * Math.cos(pit) * L, nz = pz + Math.sin(a) * Math.cos(pit) * L, ny = py + Math.sin(pit) * L; g.box((px + nx) / 2, (py + ny) / 2, (pz + nz) / 2, L * 1.1, .05, [.35, .75, .62, .3][q], col, -a, 0, pit); px = nx; py = ny; pz = nz; pit -= .48; } } }
  else { const cherry = kind === 'cherry', plane = kind === 'plane', cols = cherry ? ['#e79ab8', '#f2b6cb', '#d47fa2'] : plane ? ['#7d8c36', '#94993a', '#667a30'] : ['#4c7a2f', '#5f8d38', '#3f6a2a'], h = plane ? 3.6 : 2.7;
    g.cyl(0, h / 2, 0, .19, h, '#5d4c3d', .12, 7); g.add(new THREE.CylinderGeometry(.05, .09, 1.8, 5), M4(.4, h, 0, 0, 1, 1, 1, 0, -.7), '#5d4c3d'); g.add(new THREE.CylinderGeometry(.05, .09, 1.8, 5), M4(-.35, h, .2, 0, 1, 1, 1, .3, .7), '#5d4c3d');
    for (const [x, y, z, r, k] of [[0, 1.5, 0, 1.5, 0], [.95, 1, .3, 1.1, 1], [-.9, 1.1, -.3, 1.15, 2], [.2, .9, -.95, 1.05, 0], [-.3, 1, .95, 1.1, 1], [.2, 2.4, .1, 1.05, 1]]) blob(x, h + y, z, r, cols[k]); }
  return g.done();
}
function propGeos(c) {
  const cone = new Geo().box(0, .04, 0, .42, .07, .42, '#1c1c1e').cyl(0, .38, 0, .15, .66, '#ef5a14', .03, 10).cyl(0, .4, 0, .115, .15, '#ffffff', .085, 10);
  const bin = new Geo().cyl(0, .5, 0, .28, 1, c.sign, .32, 12).cyl(0, 1.03, 0, .34, .08, '#26282c', .34, 12);
  const table = new Geo().cyl(0, .72, 0, .42, .04, '#efe9dc', .42, 14).cyl(0, .36, 0, .035, .72, '#30343a').cyl(0, .02, 0, .24, .04, '#30343a').box(.7, .45, 0, .4, .05, .4, '#b2322f').box(.9, .75, 0, .05, .6, .4, '#b2322f').box(-.7, .45, 0, .4, .05, .4, '#b2322f').box(-.9, .75, 0, .05, .6, .4, '#b2322f');
  const crate = new Geo().box(0, .25, 0, .7, .5, .5, '#a9793f').box(.1, .75, 0, .6, .46, .45, '#c08c4c', .3);
  return [cone, bin, table, crate].map(g => g.done());
}

// ---------- landmarks ----------
const LANDMARKS = {
  istanbul({ c, T, B, C, W, reserve, ground, root }) {
    W.low = [[15, -40, 150], [-20, 175, 130], [-60, -215, 110], [470, 10, 90]];
    const mosque = (x, z, s) => { const y = ground(x, z) + .5, st = '#e4dccb', ld = '#7f909c'; reserve(x, z, 40 * s); B.box('plain', x, y - 6, z, 62 * s, 7, 62 * s, 0, C('#cfc5b2')); B.box('plain', x, y, z, 38 * s, 16 * s, 38 * s, 0, C(st)); for (let k = -3; k <= 3; k++) for (const q of [-1, 1]) { B.box('plain', x + k * 5 * s, y + 3 * s, z + q * 19 * s, 2 * s, 7 * s, .3, 0, C('#54606c')); B.box('plain', x + q * 19 * s, y + 3 * s, z + k * 5 * s, .3, 7 * s, 2 * s, 0, C('#54606c')); }
      B.cyl(x, y + 16 * s, z, 14 * s, 5 * s, st, 14 * s, 24); B.dome(x, y + 21 * s, z, 14 * s, ld, .85, 28); B.cyl(x, y + 32.5 * s, z, .3 * s, 4 * s, '#e0b04a', .05, 6); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) B.dome(x + i * 13 * s, y + 16 * s, z + j * 13 * s, 8 * s, ld, .75); for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { B.dome(x + i * 15 * s, y + 16 * s, z + j * 15 * s, 3.6 * s, ld); const X = x + i * 25 * s, Z = z + j * 25 * s; B.cyl(X, y, Z, 1.7 * s, 38 * s, st, 1.35 * s, 12); for (const q of [22, 32]) B.cyl(X, y + q * s, Z, 2.3 * s, 1.2 * s, '#efe8d8', 2.3 * s, 14); B.cyl(X, y + 38 * s, Z, 1.6 * s, 10 * s, ld, .05, 12); } };
    mosque(-20, 175, 1); mosque(-60, -215, .8); mosque(470, 10, .75); mosque(-330, 120, .9);
    { const x = 15, z = -40, y = ground(x, z); reserve(x, z, 16); B.cyl(x, y - 4, z, 8.5, 38, '#cbb795', 8, 24); B.cyl(x, y + 34, z, 9, 1.4, '#e3d3b5', 9, 24); B.cyl(x, y + 35, z, 7.2, 6, '#cbb795', 7, 24); B.cyl(x, y + 41, z, 8.2, 14, '#5f7584', .1, 24); for (let k = 0; k < 12; k++) for (const h of [8, 16, 24]) B.box('plain', x + Math.sin(k * .5236) * 8.15, y + h, z + Math.cos(k * .5236) * 8.15, 1.1, 2.4, .6, k * .5236, C('#3a3026')); }
    // suspension bridge on the northern crossing
    const Z = -300, w = c.hw + 5.8, dk = T.py[T.near(290, Z, -1, 0, {}).i], xs = [190, 395], top = dk + 48;
    for (const x of xs) { for (const s of [-1, 1]) { B.box('plain', x, -9, Z + s * w, 4, top + 9, 3, 0, C('#cfd4d8')); } for (const y of [dk - 6, dk + 22, top - 3]) B.box('plain', x, y, Z, 3, 3, w * 2, 0, C('#cfd4d8')); }
    const cy = x => x < xs[0] ? lerp(dk + 1, top, smooth(0, 1, 0) + ((x - 90) / (xs[0] - 90)) ** 1.4) : x > xs[1] ? lerp(dk + 1, top, ((495 - x) / (495 - xs[1])) ** 1.4) : dk + 3 + (top - dk - 3) * (((x - (xs[0] + xs[1]) / 2) / ((xs[1] - xs[0]) / 2)) ** 2);
    for (const s of [-1, 1]) for (let x = 90; x < 495; x += 8) { const a = cy(x), b = cy(Math.min(495, x + 8)); B.beam([x, a, Z + s * w], [Math.min(495, x + 8), b, Z + s * w], .45, '#e4e8ea'); if (a > dk + 2) B.beam([x, dk, Z + s * w], [x, a, Z + s * w], .12, '#e4e8ea'); }
    // low bridge piers
    for (let x = 180; x < 420; x += 26) for (const s of [-1, 1]) B.box('plain', x, -9, 270 + s * 7, 3, 13, 3, 0, C('#8a8f94'));
    // ferries
    for (let k = 0; k < 4; k++) { const g = new Geo(); g.box(0, 1, 0, 8, 2.4, 34, '#f4f1e8').box(0, 2.4, 0, 8.3, .5, 35, '#c7962e').box(0, 3.8, -1, 7, 2.6, 26, '#ffffff').box(0, 3.9, -1, 7.1, 1, 25, '#33424e').box(0, 6.2, -1, 5.6, 2.2, 18, '#ffffff').box(0, 6.3, -1, 5.7, .9, 17, '#33424e').cyl(0, 8.8, -3, 1.2, 4, '#f2b21c', 1.1, 12).cyl(0, 10.4, -3, 1.25, .8, '#1d1d20', 1.25, 12); const m = new THREE.Mesh(g.done(), new THREE.MeshLambertMaterial({ vertexColors: true })); m.castShadow = true; root.add(m); const x = 230 + k * 40, dir = k % 2 ? 1 : -1; m.rotation.y = dir > 0 ? 0 : Math.PI; W.update.push(t => { m.position.set(x, c.waterY - .4 + Math.sin(t + k) * .12, ((t * 7 * dir + k * 210) % 900 + 900) % 900 - 450); }); }
  },
  tokyo({ c, T, B, C, W, reserve, ground, root, pool }) {
    W.low = [[30, -95, 190], [-200, 100, 90]];
    { // lattice tower
      const x = 30, z = -95, y = ground(x, z), H = 185, hw = h => 24 * (1 - h) ** 2.1 + 1.6, rd = '#e8431c', wh = '#f2f0ea'; reserve(x, z, 34); let p = 0; for (let k = 0; k < 13; k++) { const a = k / 13, b = (k + 1) / 13, r0 = hw(a), r1 = hw(b), y0 = y + a * H, y1 = y + b * H, col = k % 4 === 3 ? wh : rd, Q = [[1, 1], [1, -1], [-1, -1], [-1, 1]]; for (let i = 0; i < 4; i++) { const u = Q[i], v = Q[(i + 1) % 4], t = lerp(1.7, .5, a); B.beam([x + u[0] * r0, y0, z + u[1] * r0], [x + u[0] * r1, y1, z + u[1] * r1], t, col); B.beam([x + u[0] * r0, y0, z + u[1] * r0], [x + v[0] * r1, y1, z + v[1] * r1], t * .4, col); B.beam([x + v[0] * r0, y0, z + v[1] * r0], [x + u[0] * r1, y1, z + u[1] * r1], t * .4, col); B.beam([x + u[0] * r1, y1, z + u[1] * r1], [x + v[0] * r1, y1, z + v[1] * r1], t * .5, col); } }
      B.box('neonw', x, y + H * .46, z, 14, 5, 14, 0, C('#ffd28a')); B.box('plain', x, y + H * .46 + 5, z, 16, 1.5, 16, 0, C(wh)); B.box('neonw', x, y + H * .78, z, 6, 3, 6, 0, C('#ffd28a')); B.cyl(x, y + H, z, .8, 26, wh, .2, 8); pool(x, y + .7, z, 45, '#ff7a3a', .5);
    }
    // elevated railway crossing the circuit
    const zr = -60, y = 13.5; const X0 = -420, X1 = 520; for (let x = X0; x < X1; x += 24) { const n = T.near(x, zr, -1, 0, {}); if (n.dist > c.hw + 5) B.box('plain', x, -2, zr, 2, y + 1.5, 6, 0, C('#6d7078')); } B.box('plain', (X0 + X1) / 2, y - .6, zr, X1 - X0, 1.6, 9, 0, C('#7a7d86')); for (const s of [-1, 1]) B.box('plain', (X0 + X1) / 2, y + 1, zr + s * 4.4, X1 - X0, 1, .3, 0, C('#8c909a'));
    for (let x = X0 + 30; x < X1; x += 45) reserve(x, zr, 6);
    const g = new Geo(), l = new Geo(); for (let k = 0; k < 6; k++) { g.box(k * 19.5, 1.9, 0, 19, 3.1, 3, '#d9dde2').box(k * 19.5, 1.1, 0, 19.05, .5, 3.05, '#3aa655').box(k * 19.5, 3.5, 0, 18, .3, 2.4, '#8b9096'); l.box(k * 19.5, 2.4, 0, 17, 1, 3.06, '#fff0c4'); } const tr = new THREE.Group(); tr.add(new THREE.Mesh(g.done(), new THREE.MeshLambertMaterial({ vertexColors: true })), new THREE.Mesh(l.done(), new THREE.MeshBasicMaterial({ vertexColors: true }))); root.add(tr); W.update.push(t => tr.position.set(-900 + (t * 24) % 1700, y + .9, zr));
    { const x = 180, z = 90, y = ground(x, z), rd = '#a82a22', rf = '#33424a'; reserve(-200, 100, 24); const X = -200, Z = 100, Y = ground(X, Z); for (let k = 0; k < 5; k++) { const w = 15 - k * 1.9; B.box('plain', X, Y + k * 6, Z, w, 5, w, 0, C(k % 2 ? '#d8c9a8' : rd)); B.box('neonw', X, Y + k * 6 + 1.4, Z, w + .1, 1.4, w * .5, 0, C('#e8a84a')); const q = w / 2 + 3; for (const [a, b] of [[[-q, q], [q, q]], [[q, q], [q, -q]], [[q, -q], [-q, -q]], [[-q, -q], [-q, q]]]) { const n = .5; B.quad('plain', [X + a[0], Y + k * 6 + 4.6, Z + a[1]], [X + b[0], Y + k * 6 + 4.6, Z + b[1]], [X + b[0] * n, Y + k * 6 + 6.6, Z + b[1] * n], [X + a[0] * n, Y + k * 6 + 6.6, Z + a[1] * n], [0, 0, 0, 0], C(rf)); } } B.cyl(X, Y + 30, Z, .4, 11, '#c9a24a', .1, 8); }
  },
  newyork({ c, T, B, C, W, reserve, ground, R }) {
    W.low = [[110, 20, 95], [150, 300, 70]];
    const uv = (w, h) => (i, l) => [0, 0, Math.round(l / 3.4) / 8, Math.round(h / 3.6) / 8];
    const tower = (x, z, s, col, deco) => { const y = ground(x, z); reserve(x, z, 26 * s); let Y = y - 2; for (const [w, h] of [[42, 26], [32, 60], [25, 70], [18, 24], [12, 12]]) { B.walls('f_deco', x, Y, z, w * s, h * s, w * s, 0, C(col), uv(w, h * s)); Y += h * s; B.box('plain', x, Y - .5, z, w * s + 1, 1, w * s + 1, 0, C('#f0e8d8')); } if (deco) { for (let k = 0; k < 6; k++) { const r = (7 - k) * s; B.cyl(x, Y + k * 3.4 * s, z, r, 3.6 * s, k % 2 ? '#c8d0d4' : '#aab6bc', r * .86, 16); } Y += 20 * s; } B.cyl(x, Y, z, 1.3 * s, 44 * s, '#c4ccd2', .15, 8); };
    tower(110, 20, 1.05, '#d9ccb4', 0); tower(-260, -120, .9, '#cfc0a4', 1); tower(170, -330, .85, '#c9bca6', 1); tower(150, 300, .8, '#d6c9b0', 0);
    { // big bridge over the river
      const z = 40, x0 = 330, col = '#9a7a5c'; for (const x of [470, 640]) { for (const s of [-1, 0, 1]) B.box('plain', x, -10, z + s * 9, 9, 74, 5, 0, C(col)); B.box('plain', x, 58, z, 10, 9, 26, 0, C(col)); B.box('plain', x, 18, z, 9, 5, 24, 0, C(col)); } B.box('plain', 640, 20, z, 640, 3, 22, 0, C('#6d737a')); for (const s of [-1, 1]) for (let x = 330; x < 780; x += 10) { const f = q => q < 470 ? lerp(24, 64, ((q - 330) / 140) ** 1.5) : 26 + 38 * ((q - 555) / 85) ** 2; B.beam([x, f(x), z + s * 10], [x + 10, f(x + 10), z + s * 10], .6, '#c9ced2'); B.beam([x, 22, z + s * 10], [x, f(x), z + s * 10], .15, '#c9ced2'); } }
    // big screens near the lower corner
    for (let k = 0; k < 7; k++) { const i = Math.round(T.N * (.28 + k * .02)), s = k % 2 ? 1 : -1, d = s * (c.hw + 4.2), x = T.px[i] - T.tz[i] * d, z = T.pz[i] + T.tx[i] * d, ry = Math.atan2(T.tz[i] * s, -T.tx[i] * s); B.walls('neon', x, T.py[i] + 9, z, 4, 13, .4, ry, C('#fff'), () => [k / 8, 0, (k + 1) / 8, 1], 1); B.walls('plain', x, T.py[i] + 9, z, 4, 13, .4, ry, C('#222'), null, 14); }
  },
  paris({ c, T, B, C, W, reserve, ground, pool }) {
    W.low = [[-190, -100, 60]];
    { // iron tower across the river
      const x = 130, z = 385, y = ground(x, z), H = 165, col = '#8a6a4c', hw = h => 33 * Math.exp(-3.1 * h) + 1.3 * (1 - h); reserve(x, z, 60); const K = 16; for (let k = 0; k < K; k++) { const a = k / K, b = (k + 1) / K, r0 = hw(a), r1 = hw(b), y0 = y + a * H, y1 = y + b * H, Q = [[1, 1], [1, -1], [-1, -1], [-1, 1]], t = lerp(2, .5, a); for (let i = 0; i < 4; i++) { const u = Q[i], v = Q[(i + 1) % 4], g = k < 4 ? .62 : 0; B.beam([x + u[0] * r0, y0, z + u[1] * r0], [x + u[0] * r1, y1, z + u[1] * r1], t, col); if (k < 4) { B.beam([x + u[0] * r0 * g, y0, z + u[1] * r0], [x + u[0] * r1 * g, y1, z + u[1] * r1], t * .6, col); B.beam([x + u[0] * r0, y0, z + u[1] * r0 * g], [x + u[0] * r1, y1, z + u[1] * r1 * g], t * .6, col); B.beam([x + u[0] * r0, y0, z + u[1] * r0], [x + u[0] * r1 * g, y1, z + u[1] * r1], t * .35, col); B.beam([x + u[0] * r0 * g, y0, z + u[1] * r0], [x + u[0] * r1, y1, z + u[1] * r1], t * .35, col); } else { B.beam([x + u[0] * r0, y0, z + u[1] * r0], [x + v[0] * r1, y1, z + v[1] * r1], t * .4, col); B.beam([x + v[0] * r0, y0, z + v[1] * r0], [x + u[0] * r1, y1, z + u[1] * r1], t * .4, col); } } }
      for (const [h, e] of [[.19, 5], [.375, 3], [.94, 1.6]]) { const r = hw(h) + e; B.box('plain', x, y + h * H, z, r * 2, 2.6, r * 2, 0, C('#7a5c40')); B.box('neonw', x, y + h * H + .8, z, r * 2 + .2, .5, r * 2 + .2, 0, C('#ffcf7a')); } B.cyl(x, y + H, z, .7, 16, col, .1, 8); for (let s = -1; s < 2; s += 2) for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI, b = (k + 1) / 12 * Math.PI; B.beam([x + Math.cos(a) * 20, y + 4 + Math.sin(a) * 21, z + s * 21], [x + Math.cos(b) * 20, y + 4 + Math.sin(b) * 21, z + s * 21], .9, col); B.beam([x + s * 21, y + 4 + Math.sin(a) * 21, z + Math.cos(a) * 20], [x + s * 21, y + 4 + Math.sin(b) * 21, z + Math.cos(b) * 20], .9, col); } pool(x, y + .8, z, 50, '#ffb050', .6);
    }
    { const x = 308, z = -205, y = ground(x, z), st = C('#e6d9bd'); reserve(x, z, 34); B.cyl(x, y - 1, z, 40, 1.4, '#b7ab98', 40, 40); for (const s of [-1, 1]) B.box('plain', x + s * 14.5, y, z, 13, 26, 20, 0, st); B.box('plain', x, y + 24, z, 42, 15, 20, 0, st); B.box('plain', x, y + 38, z, 44.5, 1.6, 22.5, 0, C('#f2e8d2')); B.box('plain', x, y + 25, z, 43, 1, 21, 0, C('#f2e8d2')); for (const s of [-1, 1]) { for (const q of [-1, 1]) B.box('plain', x + s * 14.5, y + 5, z + q * 10.2, 6, 11, .9, 0, C('#cfc09f')); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI, b = (k + 1) / 10 * Math.PI; B.beam([x + Math.cos(a) * 8, y + 17 + Math.sin(a) * 7, z + s * 10], [x + Math.cos(b) * 8, y + 17 + Math.sin(b) * 7, z + s * 10], 1.3, '#f2e8d2'); } } pool(x, y + .7, z, 34, '#ffc070', .5); }
    for (const x of [-10, 250]) { B.box('plain', x, 3, 238, 16, 1.6, 106, 0, C('#d2c6b0')); for (const s of [-1, 1]) B.box('plain', x + s * 7.8, 4.4, 238, .5, 1.1, 106, 0, C('#e5dac4')); for (const z of [212, 238, 264]) B.box('plain', x, -9, z, 14, 12.4, 4, 0, C('#c4b8a2')); }
    { const x = -190, z = -100, y = ground(x, z), st = C('#e9dfca'); reserve(x, z, 42); B.box('plain', x, y - 2, z, 66, 20, 34, 0, st); for (let k = -5; k <= 5; k++) for (const s of [-1, 1]) B.cyl(x + k * 5.6, y + 4, z + s * 18, .9, 13, '#f6eeda', .8, 10); for (const s of [-1, 1]) B.box('plain', x, y + 17, z + s * 17.5, 64, 2.4, 4, 0, C('#f3ead6')); B.cyl(x, y + 18, z, 13, 8, '#e9dfca', 13, 24); B.dome(x, y + 26, z, 13.4, '#5f9a86', .8, 28); B.cyl(x, y + 36, z, 1.4, 5, '#d8aa3c', .2, 10); }
  },
  dubai({ c, T, B, C, W, reserve, ground, R }) {
    W.low = [[45, -60, 150], [-120, 160, 80], [210, 130, 85]];
    const uv = (w, h) => (i, l) => [0, 0, Math.max(1, Math.round(l / 4)) / 8, Math.round(h / 3.8) / 8];
    { const x = 45, z = -60, y = ground(x, z); reserve(x, z, 40); const g = C('#c3d8e2'); let r = 17, Y = y - 2; for (let k = 0; k < 15; k++) { const h = 20; for (let q = 0; q < 3; q++) { const rr = r * Math.max(0, 1 - Math.max(0, (k * 3 + q - 6) / 46)), a = q * Math.PI * 2 / 3 + .3; if (rr < 1) continue; const L = rr * 1.25; B.walls('f_glass', x + Math.sin(a) * L * .5, Y, z + Math.cos(a) * L * .5, rr * .72, h, L, a, g, uv(1, h)); B.box('plain', x + Math.sin(a) * L * .5, Y + h - .4, z + Math.cos(a) * L * .5, rr * .72 + .4, .8, L + .4, a, C('#eef3f4')); } Y += h; } B.cyl(x, y, z, 6, 300, '#dfe8ec', 2, 12); B.cyl(x, y + 300, z, 1.8, 60, '#eef3f4', .2, 8); }
    { // sail-shaped hotel on its own island
      const x = -120, z = -330, H = 120, S = 24, Y = 1; B.cyl(x, -6, z, 46, 8, '#e8d9b4', 44, 32); for (let k = 0; k < S; k++) { const a = k / S, b = (k + 1) / S, w = q => 34 * Math.sqrt(Math.max(0, 1 - q ** 1.7)) + 1, y0 = Y + a * H, y1 = Y + b * H, L = C(k % 2 ? '#f6f8f8' : '#cfe3ea'); for (const s of [-1, 1]) { const p = [x + 14, y0, z + s * 14], q = [x + 14 - w(a), y0, z], p1 = [x + 14, y1, z + s * 14 * (1 - b * .3)], q1 = [x + 14 - w(b), y1, z]; if (s > 0) B.quad('plain', q, p, p1, q1, [0, 0, 0, 0], L); else B.quad('plain', p, q, q1, p1, [0, 0, 0, 0], L); } B.quad('plain', [x + 14, y0, z + 14], [x + 14, y0, z - 14], [x + 14, y1, z - 14 * (1 - b * .3)], [x + 14, y1, z + 14 * (1 - b * .3)], [0, 0, 0, 0], C(k % 2 ? '#7fa9b8' : '#94bccb')); } B.cyl(x + 14, Y, z, 1.4, H + 28, '#f4f6f6', .5, 10); }
    // observation wheel
    { const x = 260, z = -330, r = 50, y = 56, col = '#eef2f4'; B.cyl(x, -6, z, 60, 8, '#e8d9b4', 58, 32); for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2, b = (k + 1) / 40 * Math.PI * 2; for (const s of [-1.5, 1.5]) B.beam([x + Math.cos(a) * r, y + Math.sin(a) * r, z + s], [x + Math.cos(b) * r, y + Math.sin(b) * r, z + s], 1.1, col); if (k % 2) { B.beam([x, y, z], [x + Math.cos(a) * r, y + Math.sin(a) * r, z], .25, col); B.box('plain', x + Math.cos(a) * (r + 3), y + Math.sin(a) * (r + 3) - 1.5, z, 3, 3, 4, 0, C('#4c8fb0')); } } for (const s of [-1, 1]) for (const q of [-1, 1]) B.beam([x + q * 24, 1, z + s * 14], [x, y, z + s * 3], 2.4, col); }
    // twisting tower and ring building
    { const x = -120, z = 160, y = ground(x, z); reserve(x, z, 24); for (let k = 0; k < 34; k++) B.box(k % 4 === 3 ? 'plain' : 'f_glass', x, y - 2 + k * 4, z, 22, 4, 22, k * .046, C(k % 4 === 3 ? '#f2f4f2' : '#9cc4d4'), uv(22, 4)); }
    { const x = 210, z = 130, y = ground(x, z); reserve(x, z, 34); const g = new THREE.TorusGeometry(24, 8.5, 14, 48); B.add('plain', g, M4(x, y + 33, z, .5, .82, 1.1, 1), '#c7ced2'); B.box('plain', x, y - 2, z, 34, 7, 24, .5, C('#6f8a5a')); }
  },
  rio({ c, T, B, C, W, reserve, ground, R, root }) {
    W.low = [[180, -80, 110], [-160, -120, 90]];
    const rock = (x, z, r, h, col, sk = 0) => { const g = new THREE.SphereGeometry(1, 46, 30), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = P.getX(i), b = P.getY(i), d = P.getZ(i), n = 1 + .07 * Math.sin(a * 6 + z) * Math.cos(d * 5) + .04 * Math.sin(b * 11 + a * 7); P.setXYZ(i, a * n + b * sk, Math.sign(b) * Math.abs(b) ** .8, d * n); } g.computeVertexNormals(); B.add('plain', g, M4(x, 0, z, 0, r, h, r), (a, b, d, n) => { const k = .72 + .3 * Math.sin(a * .11 + b * .07) * Math.cos(d * .09) + .16 * Math.sin(a * .31 + d * .27); return C(col).lerp(C('#8b8172'), n < .45 ? .6 : 0).multiplyScalar(clamp(k, .5, 1.05)); }); };
    rock(560, 420, 75, 150, '#7d7264', .12); rock(440, 480, 80, 62, '#5f7a48'); rock(560, 430, 130, 34, '#4e7a3c'); rock(-620, 380, 160, 110, '#53773f'); rock(-520, -420, 190, 200, '#4d7a3d'); rock(-160, -520, 220, 150, '#5b8246'); rock(260, -480, 200, 210, '#4f7b3f', .1); rock(620, -240, 190, 170, '#587f45');
    // cable car
    B.beam([440, 62, 480], [560, 149, 420], .3, '#2b2d30'); B.beam([350, 8, 330], [440, 62, 480], .3, '#2b2d30'); const cab = new THREE.Mesh(new Geo().box(0, -2.4, 0, 4, 2.6, 7, '#e8b92a').box(0, -2, 0, 4.1, 1.2, 6.2, '#22303a').box(0, -.6, 0, .2, 1.2, .2, '#222').done(), new THREE.MeshLambertMaterial({ vertexColors: true })); root.add(cab); W.update.push(t => { const q = (Math.sin(t * .12) + 1) / 2; cab.position.set(lerp(440, 560, q), lerp(62, 149, q), lerp(480, 420, q)); });
    // stacked houses on the hill inside the climb
    const cols = ['#f2b233', '#e8643c', '#3fa7a0', '#f3ead8', '#3f7fc0', '#d9557a', '#8fc04e', '#c96f3a']; for (let k = 0; k < 420; k++) { const x = lerp(-250, 260, R()), z = lerp(-330, 60, R()), n = T.near(x, z, -1, 0, {}); if (n.dist < c.hw + 24 || n.dist > 95) continue; if (W.fav && W.fav.some(f => Math.hypot(f[0] - x, f[1] - z) < 8.5)) continue; (W.fav = W.fav || []).push([x, z]); reserve(x, z, 5); const y = ground(x, z), h = 3 + (R() * 3 | 0) * 2.8, ry = R() * 3, w = 6 + R() * 3, col = C(cols[R() * 8 | 0]); B.box('plain', x, y - 4, z, w, h + 4, w * .85, ry, col); B.box('plain', x, y + h, z, w + .3, .25, w * .85 + .3, ry, C('#b9b2a6')); for (let q = 0; q * 2.8 < h - 1; q++) for (const s of [-1, 1]) for (const e of [-1, 1]) { const a = Math.cos(ry), b = Math.sin(ry), lx = e * w * .24, lz = s * w * .425; B.box('plain', x + lx * a + lz * b, y + .9 + q * 2.8, z - lx * b + lz * a, 1.1, 1.2, .12, ry, C('#33424c')); } if (R() < .5) B.cyl(x, y + h, z, .8, 1.5, '#3b78b8', .8, 10); }
    // beach parasols
    for (let k = 0; k < 90; k++) { const x = lerp(-380, 340, R()), z = 241 + R() * 15, y = ground(x, z), col = ['#e8402c', '#f7c52b', '#2b8fd0', '#ffffff', '#f07a2a', '#2fa36a'][k % 6]; const n = T.near(x, z, -1, 0, {}); if (n.dist < c.hw + 6) continue; B.cyl(x, y, z, .05, 2.3, '#eee', .05, 5); B.cyl(x, y + 1.9, z, 1.6, .7, col, .05, 8); B.box('plain', x + 1.2, y + .1, z + .6, .8, .2, 2, k, C('#f3efe4')); }
  }
};
