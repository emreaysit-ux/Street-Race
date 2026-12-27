// Car catalogue and procedural car bodies (all original designs)
'use strict';
const PAINTS = ['#d3202a', '#f2f2ee', '#15171c', '#1554c0', '#f0b400', '#e8600c', '#0f8a5f', '#8a94a0', '#e44d8a', '#5fc6e8'];

// h: shoulder and bonnet line, roof: roof line, both as [position -1 rear .. 1 front, height]
// Every garage car is a skin: same speed, acceleration, grip and nitro. tl tail lights, hl headlights, rim wheel style
const STATS = { top: 70, acc: 15.5, grip: 29, nitro: 1.1 };
const CARS = [
  { id: 'mochi', name: 'Mochi R', kind: 'Hot hatch', price: 0, L: 3.95, W: .87, R: .3, wf: .63, wr: -.62, hl: 'oval', tl: 'tall', rim: ['mesh', '#eceff1'],
    h: [[-1, .84], [-.9, .93], [0, .91], [.5, .87], [.86, .76], [1, .58]], roof: [[-1, .88], [-.84, 1.33], [-.25, 1.39], [.1, 1.34], [.55, .86]], ws: [.11, .56], rs: [-1, -.82], bp: -.1, wing: 'roof', trim: 'hatch' },
  { id: 'comet', name: 'Comet Seven', kind: 'Lightweight coupe', price: 3000, L: 4.25, W: .89, R: .32, wf: .6, wr: -.58, hl: 'slit', tl: 'pill', rim: ['five', '#d8dce0'],
    h: [[-1, .74], [-.88, .88], [-.45, .86], [.15, .78], [.62, .77], [.88, .6], [1, .44]], roof: [[-.86, .84], [-.36, 1.17], [-.08, 1.21], [.06, 1.17], [.4, .78]], ws: [.07, .41], rs: [-.88, -.34], bp: -.22, wing: 'low', trim: 'coupe' },
  { id: 'boreal', name: 'Boreal AWD', kind: 'Rally saloon', price: 5000, L: 4.45, W: .9, R: .32, wf: .62, wr: -.6, hl: 'block', tl: 'corner', rim: ['multi', '#2c2f34'], scoop: 1,
    h: [[-1, .88], [-.9, .98], [-.45, .95], [.25, .92], [.85, .83], [1, .6]], roof: [[-.72, .95], [-.46, 1.36], [-.12, 1.42], [.1, 1.37], [.44, .92]], ws: [.11, .45], rs: [-.74, -.44], bp: -.16, wing: 'high', trim: 'rally' },
  { id: 'tanuki', name: 'Tanuki Turbo', kind: 'Turbo saloon', price: 7000, L: 4.5, W: .91, R: .33, wf: .63, wr: -.58, hl: 'wedge', tl: 'tri', rim: ['mesh', '#b9bec4'], vent: 1,
    h: [[-1, .92], [-.92, 1.02], [-.45, .97], [.3, .9], [.86, .76], [1, .54]], roof: [[-.7, .99], [-.44, 1.38], [-.14, 1.43], [.12, 1.37], [.48, .88]], ws: [.13, .49], rs: [-.72, -.42], bp: -.14, wing: 'twin', trim: 'rally' },
  { id: 'hayate', name: 'Hayate GT', kind: 'Grand touring coupe', price: 10000, L: 4.55, W: .94, R: .34, wf: .6, wr: -.6, hl: 'oval', tl: 'pill', rim: ['five', '#3a3e44'],
    h: [[-1, .82], [-.86, .97], [-.45, .92], [.1, .84], [.6, .8], [.88, .64], [1, .46]], roof: [[-.84, .92], [-.42, 1.23], [-.14, 1.28], [.02, 1.24], [.36, .84]], ws: [.03, .37], rs: [-.86, -.4], bp: -.26, wing: 'arch', trim: 'coupe' },
  { id: 'kuro', name: 'Kurogane 90', kind: 'Boxy sports coupe', price: 13000, L: 4.6, W: .92, R: .34, wf: .63, wr: -.57, hl: 'block', tl: 'bar', rim: ['multi', '#cfd4d9'],
    h: [[-1, .94], [-.94, 1.01], [-.45, .97], [.25, .92], [.9, .84], [1, .66]], roof: [[-.7, .98], [-.42, 1.31], [-.14, 1.36], [.06, 1.32], [.38, .92]], ws: [.07, .39], rs: [-.72, -.4], bp: -.2, wing: 'low', trim: 'box' },
  { id: 'falke', name: 'Falke Sport', kind: 'Compact sports coupe', price: 16000, L: 4.5, W: .92, R: .34, wf: .66, wr: -.6, hl: 'wedge', tl: 'corner', rim: ['split', '#c4c9cf'], vent: 1,
    h: [[-1, .9], [-.9, .99], [-.4, .95], [.25, .9], [.8, .83], [1, .6]], roof: [[-.72, .96], [-.4, 1.31], [-.1, 1.37], [.08, 1.33], [.42, .9]], ws: [.09, .43], rs: [-.74, -.38], bp: -.18, wing: 'lip', trim: 'coupe' },
  { id: 'baltic', name: 'Baltic V8', kind: 'Super saloon', price: 20000, L: 4.8, W: .94, R: .35, wf: .65, wr: -.6, hl: 'wedge', tl: 'tall', rim: ['split', '#33373d'],
    h: [[-1, .92], [-.92, 1.01], [-.4, .98], [.25, .95], [.85, .87], [1, .64]], roof: [[-.76, .97], [-.46, 1.37], [-.14, 1.43], [.06, 1.38], [.4, .94]], ws: [.07, .41], rs: [-.78, -.45], bp: -.17, wing: 'lip', trim: 'saloon' },
  { id: 'nordvik', name: 'Nordvik Estate', kind: 'Fast estate', price: 26000, L: 4.95, W: .97, R: .37, wf: .65, wr: -.6, hl: 'slit', tl: 'bar', rim: ['five', '#24272c'], rails: 1,
    h: [[-1, .94], [-.92, 1.03], [-.3, 1], [.3, .96], [.86, .85], [1, .62]], roof: [[-1, .98], [-.86, 1.4], [-.4, 1.46], [-.05, 1.45], [.1, 1.4], [.44, .95]], ws: [.11, .45], rs: [-1, -.85], bp: -.14, bp2: -.55, wing: 'roof', trim: 'estate' },
  { id: 'brawler', name: 'Brawler 6.4', kind: 'Muscle car', price: 32000, L: 4.95, W: .99, R: .37, wf: .64, wr: -.58, hl: 'twin', tl: 'block', rim: ['five', '#15171a'], stripe: 1, scoop: 1,
    h: [[-1, .92], [-.93, 1.03], [-.5, 1.02], [.2, .99], [.9, .93], [1, .74]], roof: [[-.8, .99], [-.42, 1.32], [-.15, 1.37], [.02, 1.32], [.3, .97]], ws: [.03, .31], rs: [-.82, -.4], bp: -.24, wing: 'lip', trim: 'muscle' },
  { id: 'zephyr', name: 'Zephyr Nine', kind: 'Hypercar', price: 60000, L: 4.65, W: 1.03, R: .345, wf: .62, wr: -.6, hl: 'slit', tl: 'thin', rim: ['multi', '#8f969e'], pods: 1,
    h: [[-1, .72], [-.9, .85], [-.52, .92], [-.05, .77], [.3, .79], [.6, .81], [.86, .62], [1, .4]], roof: [[-1, .76], [-.5, 1.03], [0, 1.14], [.16, 1.09], [.6, .8]], ws: [.17, .585], rs: [-.7, -.5], bp: -.1, wing: 'active', trim: 'hyper' }
].map(c => ({ ...c, ...STATS }));
// everyday cars, only seen in traffic
const CIVIL = [{ id: 'civ1', name: 'Pico GT', kind: 'Hot hatch', price: 0, top: 58, acc: 12.5, grip: 26, nitro: 1, L: 3.95, W: .88, R: .31, wf: .62, wr: -.62,
    h: [[-1, .86], [-.9, .95], [0, .94], [.5, .9], [.85, .78], [1, .62]], roof: [[-.98, .9], [-.82, 1.4], [-.2, 1.47], [.12, 1.42], [.55, .88]], ws: [.13, .56], rs: [-1, -.8], bp: -.12, wing: 'lip', trim: 'hatch' },
  { id: 'civ2', name: 'Baron V8', kind: 'Super saloon', price: 15000, top: 72, acc: 15, grip: 28.5, nitro: 1.1, L: 4.9, W: .95, R: .35, wf: .63, wr: -.6,
    h: [[-1, .9], [-.92, 1], [-.4, .97], [.3, .92], [.85, .82], [1, .64]], roof: [[-.8, .96], [-.46, 1.36], [-.15, 1.43], [.08, 1.38], [.42, .9]], ws: [.09, .43], rs: [-.82, -.45], bp: -.17, wing: 'lip', trim: 'saloon' }];
const COP = { ...CIVIL[1], id: 'civcop', name: 'Patrol', cop: 1 };
const VAN = { id: 'van', L: 5, W: .98, R: .34, wf: .66, wr: -.6, h: [[-1, .98], [0, 1], [.6, 1], [.9, .92], [1, .75]], roof: [[-1, 1.9], [-.93, 2.02], [.2, 2.02], [.38, 1.92], [.72, .98]], ws: [.39, .74], rs: [-1.1, -1.05], bp: .1, wing: '', trim: 'van' };

// growable triangle soup with vertex colours
class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(g, m, col) {
    const s = g.index ? g.toNonIndexed() : g, P = s.attributes.position, N = s.attributes.normal, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m), fn = typeof col === 'function'; let c = fn ? null : new THREE.Color(col);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z); const X = v.x, Y = v.y, Z = v.z; v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); if (fn) c = col(X, Y, Z, v.y); this.n.push(v.x, v.y, v.z); this.c.push(c.r, c.g, c.b); }
    return this;
  }
  box(x, y, z, w, h, d, col, ry = 0, rx = 0, rz = 0) { return this.add(UNIT.box, M4(x, y, z, ry, w, h, d, rx, rz), col); }
  cyl(x, y, z, r, h, col, r2 = r, seg = 10, rx = 0, rz = 0) { return this.add(new THREE.CylinderGeometry(r2, r, h, seg), M4(x, y, z, 0, 1, 1, 1, rx, rz), col); }
  done() { const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', this.p], ['normal', this.n], ['color', this.c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); return g; }
}
const UNIT = { box: new THREE.BoxGeometry(1, 1, 1) };
function M4(x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) { return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz)); }

function curve(K) { // monotone cubic through key points
  const n = K.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((K[i + 1][1] - K[i][1]) / (K[i + 1][0] - K[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return x => {
    if (x <= K[0][0]) return K[0][1]; if (x >= K[n - 1][0]) return K[n - 1][1];
    let i = 0; while (x > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], t = (x - K[i][0]) / h, a = t * t, b = a * t;
    return (2 * b - 3 * a + 1) * K[i][1] + (b - 2 * a + t) * h * m[i] + (3 * a - 2 * b) * K[i + 1][1] + (b - a) * h * m[i + 1];
  };
}

// ---------- car bodies ----------
// One smooth body mesh per car. Windows, lamps, grilles, panel gaps and trim are drawn at real size into
// texture maps projected from the side, top, front and rear, so they follow the curves of the bodywork.
const ATL = { side: [512, 300, 193], top: [512, 490, 172], front: [256, 1014, 232], rear: [768, 1014, 232] };
const sideProfile = [[0, .952], [.05, .976], [.17, .978], [.34, .986], [.54, .997], [.665, 1.006], [.705, .996], [.82, .974], [.93, .944], [1, .9]];

function carShape(S) {
  const H = S.L / 2, van = S.trim === 'van', hk = S.h.map((q, i, a) => i === a.length - 1 && !van ? [q[0], q[1] + .09] : q), hF = curve(hk), rF = curve(S.roof), wF = curve([[-1, .9], [-.93, .968], [-.6, 1], [0, .966], [.6, .996], [.9, .955], [1, .875]]), bF = curve([[-1, .36], [-.9, .24], [0, .19], [.9, .18], [1, .2]]);
  const r0 = S.roof[0][0], r1 = S.roof[S.roof.length - 1][0], tk = van ? .9 : .715, g = t => t > r0 && t < r1 ? Math.max(0, rF(t) - hF(t)) : 0;
  const top = Math.max(...S.roof.map(q => q[1])) + .12, bow = (x, t) => { const a = Math.abs(t); return -Math.sign(t) * (t > 0 ? .3 : .17) * (van ? .5 : 1) * Math.pow(Math.min(1, Math.abs(x) / S.W), 2.5) * smooth(.62, 1, a); };
  return { H, van, hF, rF, wF, bF, tk, g, top, bow, W: S.W };
}

function carTextures(S, Q, px) {
  const { H, hF, rF, bF, wF, tk, g, top, W } = Q, [ac, ax] = cnv(px, px), [hc, hx] = cnv(px, px), [oc, ox] = cnv(px / 2, px / 2), C3 = [[ax, px / 1024], [hx, px / 1024], [ox, px / 2048]], van = Q.van, y1 = hF(1), ry = hF(-1);
  const orm = (k, r, m) => `rgb(${k * 255 | 0},${r * 255 | 0},${m * 255 | 0})`, gy = v => `rgb(${v | 0},${v | 0},${v | 0})`; let flip = 1;
  ax.fillStyle = '#fff'; ax.fillRect(0, 0, px, px); hx.fillStyle = gy(170); hx.fillRect(0, 0, px, px); ox.fillStyle = orm(0, .3, .5); ox.fillRect(0, 0, px, px);
  const reg = (n, f = 1) => { const [x, y, sx] = ATL[n], sy = n === 'top' ? 172 : (n === 'side' ? 296 : 326) / top; flip = f; for (const [c, k] of C3) c.setTransform(sx * k * f, 0, 0, (n === 'top' ? 1 : -1) * sy * k, x * k, y * k); };
  // material presets: c colour, h height, k 0 paint .5 trim 1 lamp, r roughness, m metalness
  const P = { gloss: { c: '#0b0c0e', h: 150, k: .5, r: .12, m: .1 }, black: { c: '#141517', h: 140, k: .5, r: .62, m: 0 }, seal: { c: '#08090a', h: 120, k: .5, r: .5, m: 0 }, chrome: { c: '#d5d9dd', h: 200, k: .5, r: .14, m: 1 }, dark: { c: '#050506', h: 60, k: .5, r: .8, m: 0 }, head: { c: '#f6faff', h: 175, k: 1, r: .08, m: 0 }, tail: { c: '#ff160c', h: 175, k: 1, r: .1, m: 0 }, tailoff: { c: '#5c0a08', h: 165, k: .5, r: .1, m: 0 }, gap: { c: '#17181a', h: 20, k: .5, r: .8, m: 0 } };
  const each = (o, f) => { const v = [o.c, o.h === undefined ? null : gy(o.h), o.k === undefined ? null : orm(o.k, o.r, o.m)]; C3.forEach(([c], i) => v[i] && f(c, v[i])); };
  const fill = (path, o) => each(o, (c, v) => { c.fillStyle = v; c.beginPath(); path(c); c.fill(); }), line = (path, w, o) => each(o, (c, v) => { c.strokeStyle = v; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.beginPath(); path(c); c.stroke(); });
  const poly = (a, close = true) => c => { a.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); if (close) c.closePath(); }, rr = (x, y, w, h, r) => c => { r = Math.min(r, w / 2, h / 2); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }, disc = (x, y, r) => c => { c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); };
  const soft = (a, r) => c => { const n = a.length, m = i => [(a[i % n][0] + a[(i + 1) % n][0]) / 2, (a[i % n][1] + a[(i + 1) % n][1]) / 2]; let s = m(0); c.moveTo(s[0], s[1]); for (let i = 1; i <= n; i++) { const p = a[i % n], q = m(i); c.arcTo(p[0], p[1], q[0], q[1], r); c.lineTo(q[0], q[1]); } c.closePath(); };
  const clip = (path, f) => { for (const [c] of C3) { c.save(); c.beginPath(); path(c); c.clip(); } f(); for (const [c] of C3) c.restore(); };
  const glass = (path, seal = .035) => { line(path, seal, P.seal); fill(path, { c: '#0a0e12', h: 128, k: .5, r: .04, m: .15 }); };
  const text = (s, x, y, h, o, w) => each(o, (c, v) => { c.save(); c.translate(x, y); c.scale(1, -1); c.fillStyle = v; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 100px ${FONT}`; c.scale(h / 100, h / 100); c.fillText(s, 0, 0, w ? w / h * 100 : undefined); c.restore(); });
  const zw = [S.wf * H, S.wr * H], Ra = S.R + .055, bodyBot = z => bF(z / H);

  // ---- side
  reg('side'); if (S.cop) { fill(c => c.rect(zw[1] + Ra + .06, 0, zw[0] - zw[1] - 2 * Ra - .12, 2), { c: '#eef0f2', h: 171, k: .5, r: .22, m: .1 }); fill(c => c.rect(-3, hF(0) - .3, 6, .09), { c: '#1c56d8', h: 171, k: .5, r: .2, m: .1 }); }
  const four = /saloon|estate|rally/.test(S.trim) || S.id === 'civ2', hatch = S.rs[0] <= -.97, z1 = (S.ws[1] - .015) * H, z0 = van ? -.97 * H : hatch ? -.9 * H : (S.rs[0] * .42 + S.rs[1] * .58) * H, lo = [], hi = [];
  for (let i = 0; i <= 40; i++) { const z = lerp(z1, z0, i / 40), t = z / H, h = hF(t), G = Q.g(t); const a = h + .045 + G * .02, b = h + G * .9 - .035; if (b > a + .012) { lo.push([z, a]); hi.push([z, b]); } }
  const dlo = lo.length > 3 ? [...lo, ...hi.reverse()] : null;
  if (dlo) {
    const cut = van ? poly([[z1, 0], [.2 * H, 0], [.2 * H, 3], [z1 + 1, 3]]) : poly([[z1 + .3, 0], [z0 + .03, 0], [z0 + (hatch ? .05 : .2), 3], [z1 + .3, 3]]);
    clip(cut, () => { if (/saloon|estate/.test(S.trim)) line(poly(dlo), .06, P.chrome); glass(poly(dlo), .034); clip(poly(dlo), () => { for (const [q, f] of [[S.bp + .13, 1], ...(four ? [[S.bp - .24, .96]] : [])]) { const z = q * H, h = hF(q); fill(rr(z - .13, h - .1, .2, .3 * f, .06), { c: '#1b1f24', r: .06, k: .5, m: .1 }); fill(rr(z - .1, h + .19 * f, .13, .16, .05), { c: '#1f242a', r: .06, k: .5, m: .1 }); } const a = ax.createLinearGradient(0, .9, 0, 1.4); a.addColorStop(0, 'rgba(120,150,170,0)'); a.addColorStop(1, 'rgba(140,170,190,.22)'); ax.fillStyle = a; ax.fillRect(-3, .5, 6, 1.6); }); });
    if (!van) for (const q of [S.bp, ...(four ? [S.bp - .37] : []), ...(S.bp2 ? [S.bp2] : [])]) { const z = q * H; if (z > z0 + .15) line(c => { c.moveTo(z - .02, hF(q) + .03); c.lineTo(z + .035, hF(q) + Q.g(q) * .9 - .03); }, .07, P.gloss); }
    if (!van) { line(c => { c.moveTo(z1 - .02, hF(S.ws[1]) + .03); for (let z = z1; z > z0; z -= .06) c.lineTo(z, hF(z / H) + .028); }, .016, P.seal); }
  }
  const arch = (z, r, w, o) => line(c => { c.moveTo(z + r, bodyBot(z) - .02); c.lineTo(z + r, S.R); c.arc(z, S.R, r, 0, Math.PI); c.lineTo(z - r, bodyBot(z) - .02); }, w, o);
  const doorF = Math.min(zw[0] - Ra - .1, z1 - .02), bz = S.bp * H, dw = .009;
  line(c => { const y = hF(doorF / H) + .02; c.moveTo(doorF + .015, y); c.lineTo(doorF + .015, .48); c.quadraticCurveTo(doorF, .3, doorF - .09, .285); c.lineTo(bz + .08, .285); c.quadraticCurveTo(bz, .29, bz - .005, .4); c.lineTo(bz - .02, hF(S.bp) + .03); }, dw, P.gap);
  if (four || S.trim === 'estate') line(c => { const e = zw[1] + Ra * .2; c.moveTo(bz + .02, .285); c.lineTo(zw[1] + Ra + .12, .285); c.quadraticCurveTo(zw[1] + Ra + .06, .5, e + .12, .74); c.lineTo(e + .05, hF(e / H) + .03); }, dw, P.gap);
  const hdl = z => { const y = hF(z / H) - .15; fill(rr(z - .1, y - .035, .2, .07, .035), { c: '#8c8c8c', h: 130, k: 0, r: .35, m: .5 }); fill(rr(z - .095, y - .008, .19, .026, .012), S.trim === 'saloon' ? P.chrome : { c: '#fff', h: 235, k: 0, r: .25, m: .5 }); }; if (!van) { hdl(bz + .13); if (four) hdl(zw[1] + Ra * .2 + .19); }
  // bumper joins, side skirts, wheel arch lips, fuel cap, repeaters
  line(c => { c.moveTo(zw[0] + Ra + .015, .5); c.quadraticCurveTo(H * .9, .56, H * .93, y1 + .05); }, dw, P.gap); line(c => { c.moveTo(zw[1] - Ra - .015, .5); c.quadraticCurveTo(-H * .92, .56, -H * .95, ry - .12); }, dw, P.gap);
  fill(c => { c.rect(zw[1] + Ra, 0, zw[0] - zw[1] - 2 * Ra, .245); }, P.black); line(c => { c.moveTo(zw[1] + Ra + .02, .262); c.lineTo(zw[0] - Ra - .02, .262); }, .012, { c: '#ddd', h: 225 });
  for (const z of zw) { arch(z, Ra + .012, .03, S.trim === 'rally' || van ? P.black : { c: '#e8e8e8', h: 215 }); arch(z, Ra - .004, .012, P.dark); }
  line(c => { const z = zw[1] - .02, y = hF(zw[1] / H) - .17; rr(z - .075, y - .075, .15, .15, .03)(c); }, .007, P.gap); fill(rr(zw[0] - Ra - .1, .63, .06, .022, .01), { c: '#ff9b1a', h: 190, k: .5, r: .15, m: 0 });
  if (S.vent || S.trim === 'hyper') { const z = zw[0] - Ra - .13; for (let k = 0; k < 3; k++) fill(poly([[z - .02 + k * .012, .5 + k * .05], [z + .06, .515 + k * .05], [z + .06, .537 + k * .05], [z - .01 + k * .012, .53 + k * .05]]), P.dark); }
  if (S.trim === 'hyper') { fill(soft([[-.12 * H, .36], [-.36 * H, .3], [-.44 * H, .62], [-.3 * H, .74], [-.08 * H, .52]], .08), P.black); fill(soft([[-.2 * H, .4], [-.36 * H, .36], [-.42 * H, .6], [-.3 * H, .68]], .06), P.dark); }
  if (S.trim === 'box' || S.trim === 'muscle') line(c => { c.moveTo(zw[1] + Ra + .05, .47); c.lineTo(zw[0] - Ra - .05, .47); }, .02, { c: '#eee', h: 205 });

  // ---- top
  reg('top'); const half = (t, a, b) => W * wF(t) * lerp(.855, a, b);
  const shield = (tb, tt, inset, frit) => { const L = []; for (let i = 0; i <= 14; i++) { const t = lerp(tb, tt, i / 14), G = Q.g(t), m = Q.g(tt) || 1; L.push([t * H, half(t, tk, Math.min(1, Math.pow(G / m, .9))) - inset]); } const p = [...L, ...L.slice().reverse().map(q => [q[0], -q[1]])]; line(soft(p, .05), .05, P.seal); fill(soft(p, .05), { c: '#0a0e12', h: 128, k: .5, r: .04, m: .15 }); return L; };
  if (S.trim === 'hyper' || S.roofc) fill(c => c.rect(S.rs[1] * H, -W * .62, (S.ws[0] - S.rs[1]) * H, W * 1.24), { c: '#0c0d0f', h: 172, k: .5, r: .16, m: .2 });
  const wb = S.ws[1] - .02, wt = S.ws[0] + .012; shield(wb, wt, .045);
  for (const s of [-1, 1]) { const x = s * W * .36; fill(rr(lerp(wb, wt, .5) * H - .1, x - .2, .42, .4, .1), { c: '#171c21', k: .5, r: .05, m: .1 }); fill(rr(lerp(wb, wt, .82) * H - .08, x - .12, .16, .24, .06), { c: '#1c2228', k: .5, r: .05, m: .1 }); line(c => { c.moveTo(wb * H + .03, x + .1); c.lineTo(wb * H - .02, x - .42); }, .013, P.black); }
  { const z = lerp(wb, wt, .2) * H; line(c => c.ellipse(z - .06, W * .36, .05, .17, 0, 0, 7), .02, { c: '#20262c', k: .5, r: .05, m: .1 }); }
  fill(c => { const z = wb * H; c.moveTo(z + .02, -W * .84); c.quadraticCurveTo(z + .13, 0, z + .02, W * .84); c.lineTo(z + .075, W * .84); c.quadraticCurveTo(z + .185, 0, z + .075, -W * .84); }, P.black);
  if (!hatch && !van) { shield(S.rs[0] + .02, S.rs[1] - .012, .05); for (let k = 1; k < 9; k++) { const z = lerp(S.rs[0] + .02, S.rs[1] - .012, k / 9) * H; line(c => { c.moveTo(z, -W * .55); c.lineTo(z, W * .55); }, .004, { c: '#2a2320', h: 134 }); } }
  // bonnet, boot and roof joints
  const hz = Math.min(.93, S.ws[1] + .5) * H, z9 = wb * H + .09; for (const s of [-1, 1]) { line(c => { c.moveTo(z9 - .05, s * W * .8); c.quadraticCurveTo(H * .7, s * W * .77, hz - .02, s * W * .55); }, dw, P.gap); line(c => { c.moveTo(S.rs[1] * H, s * W * .56); c.lineTo(S.ws[0] * H, s * W * .56); }, .01, { c: '#444', h: 130 }); line(c => { c.moveTo(z9 + .05, s * W * .36); c.quadraticCurveTo(H * .7, s * W * .32, hz - .08, s * W * .22); }, .05, { h: 182 }); }
  line(c => { c.moveTo(hz - .02, -W * .55); c.quadraticCurveTo(hz + .05, 0, hz - .02, W * .55); }, dw, P.gap);
  if (!hatch && !van) { const bz0 = S.rs[0] * H - .04; for (const s of [-1, 1]) line(c => { c.moveTo(bz0 + .05, s * W * .74); c.lineTo(-H * .97, s * W * .7); }, dw, P.gap); line(c => { c.moveTo(bz0, -W * .74); c.quadraticCurveTo(bz0 - .06, 0, bz0, W * .74); }, dw, P.gap); }
  if (S.stripe) for (const s of [-1, 1]) for (const [a, b] of [[wb * H + .19, H * 1.05], [S.rs[1] * H, S.ws[0] * H - .04], [-H * 1.05, S.rs[0] * H - .02]]) if (b > a) fill(c => c.rect(a, s * .19 - .12, b - a, .24), { c: '#f3f3ef', h: 172, k: .5, r: .2, m: .05 });
  if (S.vent) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) fill(poly([[.52 * H + k * .06, s * .2], [.52 * H + k * .06, s * .5], [.52 * H + .035 + k * .06, s * .49], [.52 * H + .035 + k * .06, s * .21]]), P.dark);
  if (S.trim === 'hyper') { for (let k = 0; k < 5; k++) fill(rr(-H * .86 + k * .1, -W * .42, .055, W * .84, .02), P.dark); }

  // ---- front
  const cw = W * .875, y0 = bF(1), F = S.trim;
  for (const s of [1, -1]) { reg('front', s);
    const lx = cw * .98, ly = y1 - .03, hl = S.hl || 'block';
    // lower bumper: side ducts and lamps
    fill(soft([[cw * .56, y0 + .05], [cw * .98, y0 + .08], [cw * 1.02, y0 + .2], [cw * .66, y0 + .17]], .03), P.black); fill(soft([[cw * .62, y0 + .07], [cw * .92, y0 + .09], [cw * .94, y0 + .175], [cw * .69, y0 + .155]], .025), P.dark); fill(disc(cw * .8, y0 + .125, .035), P.chrome); fill(disc(cw * .8, y0 + .125, .026), { c: '#cfd8de', h: 190, k: .5, r: .05, m: .3 });
    // headlamp: housing, reflector bowls, lenses, running light
    const shape = { oval: [[lx * .5, ly - .1], [lx * .66, ly - .15], [lx * 1.02, ly - .1], [lx * 1.08, ly + .04], [lx * .9, ly + .075], [lx * .58, ly + .01]], slit: [[lx * .46, ly - .075], [lx * 1.05, ly - .06], [lx * 1.1, ly + .04], [lx * .5, ly - .025]], wedge: [[lx * .47, ly - .13], [lx * .98, ly - .12], [lx * 1.1, ly + .06], [lx * .55, ly - .02]], block: [[lx * .5, ly - .14], [lx * 1.05, ly - .14], [lx * 1.08, ly + .015], [lx * .5, ly - .005]], twin: [[lx * .46, mid2(), 0]] }[hl];
    function mid2() { return (y0 + y1) / 2 + .06; }
    if (hl === 'twin') { for (const q of [.62, .86]) { const y = mid2() + .02; fill(disc(lx * q, y, .092), P.gloss); line(disc(lx * q, y, .083), .012, P.chrome); fill(disc(lx * q, y, .06), P.head); line(disc(lx * q, y, .035), .006, { c: '#b9c4cc', k: .5, r: .1, m: .8 }); } }
    else { const p = soft(shape, .03); line(p, .014, P.gap); fill(p, { c: '#15181c', h: 165, k: .5, r: .05, m: .3 }); clip(p, () => { const cx = hl === 'slit' ? [.64, .8, .95] : [.66, .88], r = hl === 'slit' ? .026 : .05, yy = q => ly + (hl === 'slit' ? -.03 + (q - .6) * .05 : -.062 + (q - .66) * (hl === 'wedge' ? .1 : .03)); for (const q of cx) { fill(disc(lx * q, yy(q), r * 1.35), { c: '#9aa4ac', h: 140, k: .5, r: .12, m: 1 }); fill(disc(lx * q, yy(q), r), P.head); line(disc(lx * q, yy(q), r * .55), .005, { c: '#aab6be', k: .5, r: .1, m: .9 }); } if (hl !== 'oval') line(c => { c.moveTo(shape[0][0] + .02, shape[0][1] + .014); c.lineTo(shape[1][0], shape[1][1] + .014); c.lineTo(shape[2][0], shape[2][1]); }, .016, P.head); }); }
    line(c => { c.moveTo(0, y1 + .03); c.lineTo(lx * .5, y1 + .02); }, dw, P.gap); line(c => { c.moveTo(cw * .5, y0 + .19); c.quadraticCurveTo(cw * .8, y0 + .23, cw * 1.1, y0 + .24); }, .012, { c: '#ddd', h: 205 });
  }
  reg('front'); const mesh = (p, step) => clip(p, () => { for (let y = 0; y < 1.1; y += step) for (let x = -1 + (Math.round(y / step) % 2) * step * .6; x < 1; x += step * 1.2) line(poly([[x - step * .5, y], [x, y + step * .5], [x + step * .5, y], [x, y - step * .5]]), .0045, { c: '#3a3d41', h: 150 }); }), bars = (p, n, a, b, o) => clip(p, () => { for (let k = 0; k <= n; k++) { const y = lerp(a, b, k / n); line(c => { c.moveTo(-1, y); c.lineTo(1, y); }, .01, o); } });
  const low = soft([[-cw * .5, y0 + .035], [cw * .5, y0 + .035], [cw * .6, y0 + .16], [cw * .52, y0 + .2], [-cw * .52, y0 + .2], [-cw * .6, y0 + .16]], .03); fill(low, P.black); fill(soft([[-cw * .47, y0 + .05], [cw * .47, y0 + .05], [cw * .55, y0 + .155], [-cw * .55, y0 + .155]], .025), P.dark); mesh(low, .028);
  const gw = { saloon: .44, estate: .5, muscle: .46, box: .44, van: .5, rally: .4 }[F] || 0;
  if (gw) { const a = F === 'muscle' ? y1 - .16 : y1 - .15, b = y1 - .035, p = F === 'saloon' ? soft([[-cw * gw * .8, a], [cw * gw * .8, a], [cw * gw, b], [-cw * gw, b]], .03) : rr(-cw * gw, a, cw * gw * 2, b - a, .025); line(p, .022, F === 'saloon' || F === 'estate' ? P.chrome : P.gloss); fill(p, P.dark); if (F === 'saloon' || F === 'estate') bars(p, 4, a + .02, b - .02, { ...P.chrome, c: '#9ba1a7' }); else if (F === 'box') bars(p, 5, a + .015, b - .015, P.gloss); else mesh(p, .03); }
  else { line(c => { c.moveTo(-cw * .36, y1 - .07); c.quadraticCurveTo(0, y1 - .085, cw * .36, y1 - .07); }, .018, P.gap); }
  const badge = gw ? y1 - .092 : y1 - .02; fill(disc(0, badge, .036), P.chrome); fill(poly([[0, badge + .022], [.02, badge - .014], [-.02, badge - .014]]), { c: '#1a1c20', h: 150, k: .5, r: .2, m: .4 });
  const plate = (y, s) => { fill(rr(-.26, y - .058, .52, .116, .012), P.black); fill(rr(-.25, y - .05, .5, .1, .01), { c: '#eceae2', h: 190, k: .5, r: .4, m: 0 }); text(s, 0, y - .003, .085, { c: '#17181b', h: 205 }, .44); }; plate(y0 + .115, S.id === 'van' || /civ/.test(S.id) ? 'CITY 21' : 'BGP ' + (10 + S.L * 100 % 89 | 0));

  // ---- rear
  const cr = W * .9, ty = ry - .15, tl = S.tl || 'block', b0 = bF(-1);
  if (hatch || van) { reg('rear'); const t = -.955, yb = hF(t) + .06, yt = rF(-.86) - .1, a = W * .72, b = W * .56; if (yt > yb + .1) { const p = soft([[-a, yb], [a, yb], [b + .03, yt], [-b - .03, yt]], .06); glass(p, .05); clip(p, () => { for (let k = 1; k < 10; k++) line(c => { const y = lerp(yb, yt, k / 10); c.moveTo(-a, y); c.lineTo(a, y); }, .003, { c: '#2a2320', h: 134 }); }); line(c => { c.moveTo(.02, yb + .02); c.lineTo(-a * .6, yb + .07); }, .014, P.black); fill(rr(-.14, yt + .025, .28, .018, .008), P.tail); } }
  for (const s of [1, -1]) { reg('rear', s);
    const T = { block: [[cr * .42, ty - .07], [cr * 1.02, ty - .07], [cr * 1.02, ty + .08], [cr * .42, ty + .06]], tall: [[cr * .7, ty - .2], [cr * 1.04, ty - .16], [cr * 1.04, ty + .11], [cr * .78, ty + .1]], pill: [[cr * .44, ty - .05], [cr * .95, ty - .075], [cr * 1.05, ty + .04], [cr * .5, ty + .07]], corner: [[cr * .5, ty], [cr * .74, ty - .02], [cr * .78, ty - .14], [cr * 1.04, ty - .12], [cr * 1.04, ty + .085], [cr * .5, ty + .07]], tri: [[cr * .44, ty - .07], [cr * 1.04, ty - .04], [cr * 1.04, ty + .09], [cr * .52, ty + .07]], bar: [[0, ty - .035], [cr * 1.04, ty - .06], [cr * 1.04, ty + .07], [0, ty + .05]], thin: [[0, ty + .02], [cr * 1.04, ty - .02], [cr * 1.04, ty + .075], [0, ty + .06]] }[tl], p = soft(T, .025);
    line(p, .013, P.gap); fill(p, tl === 'thin' ? P.gloss : P.tailoff);
    clip(p, () => {
      if (tl === 'block') for (const q of [.5, .7, .9]) fill(rr(cr * q - .068, ty - .05, .136, .1, .015), P.tail);
      if (tl === 'tall') { for (let k = 0; k < 4; k++) fill(rr(cr * .8, ty - .14 + k * .055, .3, .035, .01), P.tail); }
      if (tl === 'pill') { for (const [q, r] of [[.6, .043], [.84, .05]]) { fill(disc(cr * q, ty, r), P.tail); fill(disc(cr * q, ty, r * .45), P.tailoff); } }
      if (tl === 'corner') line(poly([[cr * .54, ty + .035], [cr * .92, ty + .045], [cr * .92, ty - .2]], false), .034, P.tail);
      if (tl === 'tri') for (const q of [.58, .74, .9]) fill(poly([[cr * q - .05, ty - .035], [cr * q + .025, ty - .035], [cr * q + .06, ty + .05], [cr * q - .015, ty + .05]]), P.tail);
      if (tl === 'bar') { fill(c => c.rect(0, ty - .004, 1.2, .024), P.tail); fill(rr(cr * .66, ty - .035, .4, .075, .02), P.tail); }
      if (tl === 'thin') fill(c => { c.moveTo(0, ty + .03); c.lineTo(1.2, ty + .012); c.lineTo(1.2, ty + .034); c.lineTo(0, ty + .05); }, P.tail);
      if (!/thin|bar/.test(tl)) fill(rr(cr * .44, ty - .068, .07, .02, .005), { c: '#e6e2da', h: 180, k: .5, r: .1, m: 0 });
    });
    if (!/bar|thin/.test(tl)) line(c => { c.moveTo(cr * .66, b0 + .23); c.lineTo(cr * .62, ty - .09); }, dw, P.gap); line(c => { c.moveTo(0, b0 + .225); c.lineTo(cr * .6, b0 + .225); c.quadraticCurveTo(cr * .7, b0 + .27, cr * 1.1, b0 + .29); }, dw, P.gap);
    fill(soft([[0, 0], [cr * .74, 0], [cr * .66, b0 + .1], [0, b0 + .1]], .03), P.black); for (let k = 0; k < 4; k++) fill(rr(.05 + k * .13, 0, .018, b0 + .07, .005), { c: '#26282b', h: 220, k: .5, r: .5, m: 0 }); fill(rr(cr * .74, b0 + .07, .16, .026, .01), P.tailoff);
  }
  reg('rear'); const py = /bar|thin/.test(tl) ? b0 + .155 : ty - .035; if (!/bar|thin/.test(tl)) fill(rr(-.32, py - .085, .64, .17, .03), { c: '#cfcfcf', h: 140, k: 0, r: .3, m: .5 }); plate(py, /van|civ/.test(S.id) ? 'CITY 21' : 'BGP ' + (10 + S.L * 100 % 89 | 0)); fill(disc(0, ty + .1, .03), P.chrome); if (S.name) text(S.name.split(' ')[0].toUpperCase(), -cr * .3, ty + .085, .036, P.chrome);
  // plain swatches for add-on parts
  for (const [c] of C3) c.setTransform(1, 0, 0, 1, 0, 0); const sw = (i, o) => each(o, (c, v) => { const k = c.canvas.width / 1024; c.fillStyle = v; c.fillRect(i * 60 * k, 684 * k, 58 * k, 52 * k); }); sw(0, { c: '#fff', h: 170, k: 0, r: .3, m: .5 }); sw(1, P.black); sw(2, P.chrome); sw(3, P.gloss); sw(4, P.dark);
  const A = tex(ac, false), O = tex(oc, false, false); return { map: A, nrm: normalTex(hc, 1.5 * px / 1024), orm: O };
}

const bodyCache = new Map();
function carGeometry(S) {
  let g = bodyCache.get(S.id); if (g) { bodyCache.delete(S.id); bodyCache.set(S.id, g); return g; }
  const small = matchMedia('(pointer:coarse)').matches, Q = carShape(S), civ = /van|civ/.test(S.id), { H, van, hF, rF, bF, wF, tk, bow, top } = Q, W0 = S.W, Ra = S.R + .055, wz = [S.wf * H, S.wr * H];
  let zs = []; const nz = civ ? 34 : small ? 56 : 74, na = civ ? 9 : 16; for (let i = 0; i <= nz; i++) zs.push(-H + S.L * i / nz); for (const w of wz) for (let k = 0; k <= na; k++) zs.push(w + Ra * Math.cos(k * Math.PI / na) * .999, w + (k ? -1 : 1) * (Ra + .003)); for (const e of [...S.ws, ...S.rs]) if (e > -1) zs.push(e * H);
  zs = zs.sort((a, b) => a - b).filter((z, i, a) => !i || z - a[i - 1] > .0025);
  const pos = [], ns = sideProfile.length, half = 21, full = half * 2 - 1, und = 12, ringN = full + und, fw = t => Math.exp(-(((t - S.wf) / .2) ** 2)) + .7 * Math.exp(-(((t - S.wr) / .22) ** 2));
  for (const z of zs) {
    const t = z / H, W = W0 * wF(t), h = hF(t), G = Q.g(t); let b = bF(t), fl = 1; for (const w of wz) { const q = z - w; if (Math.abs(q) < Ra) b = Math.max(b, S.R + Math.sqrt(Ra * Ra - q * q)); fl += .03 * Math.exp(-((q / .4) ** 2)); }
    const e = h - b, deck = x => { const q = x / W; return h + .055 * (1 - q * q) + .03 * fw(t) * Math.exp(-(((q - .72) / .15) ** 2)); }, pt = [];
    for (const [u, x] of sideProfile) pt.push([W * x * lerp(fl, 1, u * u), b + e * u - (u === 1 ? .0 : 0)]);
    pt.push([W * .872, deck(W * .872) - .004]);
    for (const f of [.02, .3, .58, .84]) { const x = W * (lerp(.855, tk, Math.pow(f, .92)) + .022 * Math.sin(Math.PI * f)); pt.push([x, deck(x) + G * f * .95]); }
    for (const [x, f] of [[tk - .035, .955], [tk - .09, .985], [tk * .66, .998], [tk * .42, 1], [tk * .2, 1], [0, 1]]) pt.push([W * x, deck(W * x) * (1 - .0) + G * f - (G > 0 ? Math.min(.02, G * .1) : 0)]);
    for (let k = 0; k < half; k++) pos.push(pt[k][0], pt[k][1], z + bow(pt[k][0], t)); for (let k = half - 2; k >= 0; k--) pos.push(-pt[k][0], pt[k][1], z + bow(pt[k][0], t));
    for (let k = 0; k < und; k++) { const x = lerp(-pt[0][0], pt[0][0], k / (und - 1)); pos.push(x, pt[0][1], z + bow(x, t)); } // closes the underside
  }
  const idx = [], tag = [], N = zs.length; for (let i = 0; i < N - 1; i++) { const G = Q.g((zs[i] + zs[i + 1]) / 2 / H); for (let k = 0; k < ringN - 1; k++) { if (k === full - 1) continue; const a = i * ringN + k, b = a + 1, c = a + ringN, d = c + 1, s = Math.min(k, full - 2 - k); idx.push(a, b, c, b, d, c); const g = k >= full ? 'under' : s < (G > .035 ? ns + 5 : ns - 1) ? 'side' : 'top'; tag.push(g, g); } }
  for (const [i, sg] of [[0, -1], [N - 1, 1]]) { let prev = pos.length / 3; for (let q = 0; q < ringN; q++) { const o = (i * ringN + q) * 3; pos.push(pos[o], pos[o + 1], pos[o + 2]); } const first = prev; const ym = (bF(sg) + hF(sg)) / 2, z = zs[i]; for (const k of [.82, .55, .25, 0]) { const s = pos.length / 3; for (let q = 0; q < ringN; q++) { const o = (i * ringN + q) * 3, x = pos[o] * k; pos.push(x, ym + (pos[o + 1] - ym) * k, z + bow(x, sg) + sg * .055 * (1 - k * k)); } for (let q = 0; q < ringN - 1; q++) { if (q === full - 1) continue; const lead = prev === first && q < full - 1 ? i * ringN : prev, a = lead + q, b = a + 1, c = s + q, d = c + 1; tag.push(sg > 0 ? 'front' : 'rear', sg > 0 ? 'front' : 'rear'); sg > 0 ? idx.push(a, b, c, b, d, c) : idx.push(a, c, b, b, c, d); } prev = s; } }
  const src = new THREE.BufferGeometry(); src.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); src.setIndex(idx); src.computeVertexNormals(); const N3 = src.attributes.normal.array;
  // weld the shading across the two ends of each ring is not needed: the floor hides it
  const out = { p: [], n: [], u: [] }, uvOf = (r, X, Y) => { const [ox, oy, sx] = ATL[r], sy = r === 'top' ? -172 : (r === 'side' ? 296 : 326) / top; return [(ox + sx * X) / 1024, 1 - (oy - sy * Y) / 1024]; };
  for (let q = 0; q < idx.length; q += 3) { let nx = 0, ny = 0, nz = 0, cz = 0, cy = 0; const v = [idx[q], idx[q + 1], idx[q + 2]]; for (const i of v) { nx += N3[i * 3]; ny += N3[i * 3 + 1]; nz += N3[i * 3 + 2]; cz += pos[i * 3 + 2] / 3; cy += pos[i * 3 + 1] / 3; }
    const r0 = tag[q / 3], r = r0 === 'under' ? r0 : nz > 1.2 && cz > H * .7 && cy < hF(.8) ? 'front' : nz < -1.2 && cz < -H * .72 && (cy < hF(-.95) + .01 || S.rs[0] <= -.97) ? 'rear' : r0;
    for (const i of v) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; out.p.push(x, y, z); out.n.push(N3[i * 3], N3[i * 3 + 1], N3[i * 3 + 2]); out.u.push(...(r === 'under' ? [269 / 1024, 1 - 710 / 1024] : r === 'side' ? uvOf(r, z, y) : r === 'top' ? uvOf(r, z, x) : r === 'front' ? uvOf(r, x, y) : uvOf(r, -x, y))); } }
  // add-on parts use the plain swatches
  const PAINT = 0, BLACK = 1, CHROME = 2, GLOSS = 3, DARK = 4, part = (geo, m, s) => { const g = new Geo().add(geo, m, '#fff'), a = (s * 60 + 29) / 1024, b = 1 - 710 / 1024; for (let i = 0; i < g.p.length; i++) { out.p.push(g.p[i]); out.n.push(g.n[i]); } for (let i = 0; i < g.p.length / 3; i++) out.u.push(a, b); }, box = (x, y, z, w, h, d, s, ry = 0, rx = 0, rz = 0) => part(UNIT.box, M4(x, y, z, ry, w, h, d, rx, rz), s), ball = new THREE.SphereGeometry(1, 16, 10), tube = (x, y, z, r, l, s, hollow) => part(new THREE.CylinderGeometry(r, r, l, 16, 1, hollow), M4(x, y, z, 0, 1, 1, 1, Math.PI / 2), s);
  box(0, .27, 0, W0 * 1.72, .16, S.L * .86, DARK); for (const w of wz) box(0, .32, w, W0 * 1.42, .3, Ra * 1.7, DARK);
  const lipZ = (x, sg) => sg * H + bow(x, sg) + sg * .03; for (let k = -7; k < 7; k++) { const a = k / 7 * W0 * .78, b = (k + 1) / 7 * W0 * .78, x = (a + b) / 2, za = lipZ(a, 1), zb = lipZ(b, 1); box(x, bF(1) - .012, (za + zb) / 2 - .075, Math.hypot(b - a, zb - za) + .01, .022, .15, BLACK, Math.atan2(za - zb, b - a)); }
  for (const s of [-1, 1]) {
    box(s * W0 * .955, .175, (wz[0] + wz[1]) / 2, .075, .045, wz[0] - wz[1] - Ra * 2.1, BLACK);
    const mt = S.ws[0] * .32 + S.ws[1] * .68, mz = mt * H, my = hF(mt) + .13, mx = W0 * wF(mt); part(ball, M4(s * (mx + .055), my, mz, s * .2, .105, .068, .075), PAINT); part(ball, M4(s * (mx + .055), my, mz - .022, s * .2, .096, .06, .062), GLOSS); box(s * (mx - .05), my - .06, mz + .01, .13, .026, .05, BLACK, 0, 0, s * .45);
    if (!van && S.id !== 'zephyr') { const n = /muscle|saloon|coupe|estate/.test(S.trim) ? [.5, .62] : [.56]; for (const q of n) { tube(s * W0 * q, bF(-1) + .035, -H + bow(W0 * q, -1) - .02, .04, .14, CHROME, true); tube(s * W0 * q, bF(-1) + .035, -H + bow(W0 * q, -1), .036, .13, DARK); } }
  }
  if (S.id === 'zephyr') for (const x of [-.09, .09]) { tube(x, bF(-1) - .02, -H - .05, .06, .14, CHROME, true); tube(x, bF(-1) - .02, -H, .052, .1, DARK); }
  const ry1 = hF(-1) + .05, foil = (y, z, w, c, s, rx) => { const f = new THREE.SphereGeometry(1, 14, 8), a = f.attributes.position; part(new THREE.CylinderGeometry(1, 1, 1, 18), M4(0, y, z, 0, .016, w, c / 2, rx, Math.PI / 2), s); }, wz0 = -H + .2, plateEnd = (y, z, w, h, d, s) => { for (const q of [-1, 1]) box(q * w / 2, y, z, .014, h, d, s); };
  if (S.wing === 'high') { foil(ry1 + .25, wz0, W0 * 1.7, .27, PAINT, .14); plateEnd(ry1 + .23, wz0, W0 * 1.7, .16, .3, GLOSS); for (const s of [-1, 1]) box(s * W0 * .5, ry1 + .11, wz0 + .02, .022, .27, .13, BLACK, 0, .15); }
  if (S.wing === 'twin') { foil(ry1 + .29, wz0 - .02, W0 * 1.66, .25, GLOSS, .16); foil(ry1 + .16, wz0 + .04, W0 * 1.6, .13, GLOSS, .1); plateEnd(ry1 + .2, wz0, W0 * 1.66, .24, .27, PAINT); }
  if (S.wing === 'low') { foil(ry1 + .1, wz0 - .07, W0 * 1.62, .2, PAINT, .12); for (const s of [-1, 1]) box(s * W0 * .7, ry1 + .03, wz0 - .06, .05, .13, .14, PAINT); }
  if (S.wing === 'lip') foil(ry1 + .012, wz0 - .13, W0 * 1.5, .15, PAINT, .3);
  if (S.wing === 'arch') { const f = q => { const c = Math.cos(q); return [Math.sign(c) * Math.pow(Math.abs(c), .5) * W0 * .8, ry1 - .05 + Math.pow(Math.max(0, Math.sin(q)), .55) * .24]; }; for (let k = 0; k < 22; k++) { const [a, b] = f(Math.PI * k / 22), [c, d] = f(Math.PI * (k + 1) / 22); part(new THREE.CylinderGeometry(1, 1, 1, 12), M4((a + c) / 2, (b + d) / 2, wz0 - .06, 0, .017, Math.hypot(a - c, b - d) + .012, .11, 0, Math.atan2(b - d, a - c) + Math.PI / 2), PAINT); } }
  if (S.wing === 'roof') { foil(rF(-.86) + .075, -H * .93, W0 * 1.24, .26, PAINT, .1); }
  if (S.wing === 'active') { foil(ry1 + .1, wz0 - .06, W0 * 1.64, .24, GLOSS, .12); for (const s of [-1, 1]) box(s * W0 * .42, ry1 + .03, wz0 - .02, .03, .14, .1, CHROME); }
  if (S.scoop) { part(ball, M4(0, hF(.56) + .055, .55 * H, 0, .3, .062, .3), PAINT); part(ball, M4(0, hF(.62) + .07, .55 * H + .16, 0, .25, .036, .15), DARK); }
  if (S.rails) for (const s of [-1, 1]) { box(s * W0 * .6, 1.505, -.36 * H, .028, .03, 1.95, CHROME); for (const z of [-.75, .03]) box(s * W0 * .6, 1.48, z * H, .03, .06, .08, BLACK); }
  if (!van && S.trim !== 'hyper') part(ball, M4(0, rF(S.rs[1] + .1) + .045, (S.rs[1] + .1) * H, 0, .018, .035, .085), PAINT);
  // brake discs and calipers sit still behind the spokes
  for (const w of wz) for (const s of [-1, 1]) { const x = s * (W0 - .115 + .045); part(new THREE.CylinderGeometry(S.R * .56, S.R * .56, .024, 26), M4(x, S.R, w, 0, 1, 1, 1, 0, Math.PI / 2), CHROME); box(x + s * .004, S.R + S.R * .1, w + (w > 0 ? -1 : 1) * S.R * .44, .06, S.R * .42, S.R * .2, civ ? BLACK : PAINT, 0, .1); }
  const body = new THREE.BufferGeometry(); body.setAttribute('position', new THREE.Float32BufferAttribute(out.p, 3)); body.setAttribute('normal', new THREE.Float32BufferAttribute(out.n, 3)); body.setAttribute('uv', new THREE.Float32BufferAttribute(out.u, 2)); body.computeBoundingSphere();
  g = { body, wheel: wheelGeo(S), wz, tex: carTextures(S, Q, civ ? 512 : small ? 1024 : 1536) }; bodyCache.set(S.id, g); return g;
}
function trimCars(keep) { for (const [k, g] of bodyCache) { if (bodyCache.size <= 12) break; if (keep.has(k)) continue; bodyCache.delete(k); g.body.dispose(); g.wheel.dispose(); for (const t of Object.values(g.tex)) t.dispose(); } }

function wheelGeo(S) { // rounded tyre, deep barrel, tapered spokes
  const w = new Geo(), R = S.R, tw = .13, ri = R * .735, [style, col] = S.rim || ['five', '#aeb4ba'], z90 = Math.PI / 2, lathe = (pts, c, seg = 36) => w.add(new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(q[0], q[1])), seg), M4(0, 0, 0, 0, 1, 1, 1, 0, z90), c);
  lathe([[ri, -tw * .86], [ri + .02, -tw * .97], [R * .9, -tw], [R * .97, -tw * .88], [R, -tw * .66], [R, -.035], [R * .985, -.03], [R * .985, -.02], [R, -.015], [R, .015], [R * .985, .02], [R * .985, .03], [R, .035], [R, tw * .66], [R * .97, tw * .88], [R * .9, tw], [ri + .02, tw * .97], [ri, tw * .86]], '#141517', 40);
  for (const s of [-1, 1]) { lathe([[ri + .006, s * tw * .9], [ri - .012, s * tw * .93], [ri - .02, s * tw * .8], [ri - .03, s * tw * .2]].sort((a, b) => a[1] - b[1]), col); lathe([[ri + .003, s * tw * .885], [ri - .016, s * tw * .945]].sort((a, b) => a[1] - b[1]), '#eef1f3'); }
  const spoke = (s, a, a2, w0, w1, x0, x1) => { const r0 = R * .1, r1 = ri - .012, mk = (r, an, hw, x) => { const c = Math.cos(an), n = Math.sin(an); return [[x, c * r - n * hw, n * r + c * hw], [x, c * r + n * hw, n * r - c * hw]]; }, th = .022, A = mk(r0, a, w0, x0 * s), B = mk(r1, a2, w1, x1 * s), A2 = mk(r0, a, w0 * 1.15, (x0 - th) * s), B2 = mk(r1, a2, w1 * 1.3, (x1 - th) * s), g = new THREE.BufferGeometry(), t = []; for (const f of [[A[0], A[1], B[1], B[0]], [A2[0], A[0], B[0], B2[0]], [A[1], A2[1], B2[1], B[1]]]) { const [p, q, r, u] = f; if (s > 0) t.push(...p, ...q, ...r, ...p, ...r, ...u); else t.push(...p, ...r, ...q, ...p, ...u, ...r); } g.setAttribute('position', new THREE.Float32BufferAttribute(t, 3)); g.computeVertexNormals(); const nA = g.attributes.normal; if (nA.getX(0) * s < 0) for (let i = 0; i < nA.array.length; i++) nA.array[i] *= -1; g.setAttribute('position', new THREE.Float32BufferAttribute(t, 3)); w.add(g, new THREE.Matrix4(), col); };
  for (const s of [-1, 1]) {
    const x0 = tw * .62, x1 = tw * .86; if (style === 'five') for (let k = 0; k < 5; k++) { const a = k * Math.PI * .4; spoke(s, a, a, .034, .024, x0, x1); }
    if (style === 'split') for (let k = 0; k < 5; k++) for (const q of [-1, 1]) { const a = k * Math.PI * .4; spoke(s, a + q * .16, a + q * .2, .013, .013, x0, x1); }
    if (style === 'multi') for (let k = 0; k < 10; k++) { const a = k * Math.PI * .2; spoke(s, a, a, .013, .012, x0, x1); }
    if (style === 'mesh') for (let k = 0; k < 9; k++) for (const q of [-1, 1]) { const a = k * Math.PI * 2 / 9; spoke(s, a, a + q * .3, .009, .009, x0, x1); }
    w.cyl(s * tw * .52, 0, 0, R * .17, .05, col, R * .17, 18, 0, z90); w.cyl(s * (tw * .62 + .004), 0, 0, R * .09, .02, '#1b1d20', R * .09, 14, 0, z90); for (let k = 0; k < 5; k++) { const a = k * Math.PI * .4 + .63; w.cyl(s * (tw * .52 + .026), Math.cos(a) * R * .13, Math.sin(a) * R * .13, .008, .01, '#50555b', .008, 6, 0, z90); }
  }
  return w.done();
}

const carMats = {};
function carMaterials() {
  if (carMats.wheel) return carMats;
  carMats.wheel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .35, side: THREE.DoubleSide });
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); for (let i = 0; i < 12; i++) { x.fillStyle = 'rgba(0,0,0,.13)'; x.fillRect(4 + i * 1.6, 4 + i * 1.6, 56 - i * 3.2, 120 - i * 3.2); }
  carMats.blob = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); carMats.blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  return carMats;
}

function makeCar(S, color, opt = {}) {
  const g = carGeometry(S), M = carMaterials(), root = new THREE.Group(), body = new THREE.Group(); root.add(body); root.rotation.order = 'YXZ'; const brk = { value: 0 };
  const paint = opt.ghost ? new THREE.MeshBasicMaterial({ color: '#dff4ff', transparent: true, opacity: .28, depthWrite: false }) : GFX.paint(color, g.tex, brk);
  const add = (geo, m, p = body) => { const o = new THREE.Mesh(geo, m); o.castShadow = !opt.ghost && p === body; p.add(o); return o; }; add(g.body, paint);
  if (opt.ghost) return { root, body, wheels: [], paint, brk, spec: S };
  if (opt.taxi) { const t = add(new THREE.BoxGeometry(.5, .16, .2), new THREE.MeshBasicMaterial({ color: '#fff2b0' })); t.position.set(0, Math.max(...S.roof.map(r => r[1])) + .13, -.1 * S.L / 2); }
  let bar = null; if (S.cop) { const y = 1.53, z = -.12 * S.L / 2, mk = (x, c) => { const m = add(new THREE.BoxGeometry(.5, .12, .24), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); m.castShadow = false; return m; }; add(new THREE.BoxGeometry(1.16, .05, .3), M.wheel.clone()).position.set(0, y - .07, z); bar = [mk(-.3, '#ff1a1a'), mk(.3, '#1f5bff')]; }
  const wheels = []; for (let i = 0; i < 4; i++) { const p = new THREE.Group(), m = add(g.wheel, M.wheel, p); m.castShadow = true; p.position.set((i % 2 ? 1 : -1) * (S.W - .115), S.R, g.wz[i >> 1]); root.add(p); wheels.push({ p, m }); }
  const blob = add(M.blobGeo, M.blob, root); blob.scale.set(S.W * 3, 1, S.L * 1.24); blob.position.y = .03; blob.castShadow = false; blob.renderOrder = 1;
  return { root, body, wheels, paint, brk, bar, blob, spec: S };
}
