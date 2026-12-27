// City data and circuit builder. Units are metres. pts: [x, z, corner radius, height]
'use strict';
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const inRect = (x, z, r) => x > r[0] && x < r[1] && z > r[2] && z < r[3];

const CITIES = [
  {
    id: 'istanbul', grade: { sat: 1.12, con: 0.14, sh: [0.004, -0.004, 0.03], hi: [0.035, 0.012, -0.03] }, vol: 0.0075, bloom: 0.95, name: 'Istanbul', time: 'Sunset', road: 'Two bridges, one steep hill', sign: '#0b5fb0', hw: 8,
    pts: [[-270, -300, 60, 34], [510, -300, 60, 34], [570, -60, 50, 16], [510, 270, 60, 7], [60, 270, 40, 7], [60, 80, 30, 8], [-120, 80, 30, 14], [-120, -90, 30, 24], [-270, -90, 32, 30]],
    start: 3, startAt: .16,
    water: (x, z) => smooth(140, 185, x) * (1 - smooth(395, 440, x)), waterY: -3, waterCol: '#1d5a72',
    park: () => false,
    sky: { top: '#3f6ea8', mid: '#f2a879', hor: '#ffd39a', cloud: '#ffc9a0', cover: .5, stars: 0 },
    sun: { dir: [-.75, .34, .35], col: '#ffb877', i: 3.6 }, hemi: ['#a8c0e6', '#a88a78', 2.8], fog: ['#eebd97', 130, 950],
    night: .35, wet: 0.25, exposure: 1,
    styles: ['stucco', 'stucco', 'concrete'], tints: ['#f0d9b5', '#e8b49a', '#d98f73', '#f3e7cf', '#c9d3cc', '#e6c77a', '#b9c7d6'], h: [9, 22], roof: 'tile', ground: '#9a8f82', paving: '#b5a998',
    shops: ['Simit Evi', 'Çay Bahçesi', 'Lokanta', 'Kitapçı', 'Balıkçı', 'Baklava', 'Eczane', 'Berber'], neon: ['BALIK', 'ÇAY', 'KEBAP', 'OTEL', 'MÜZİK', 'KAHVE', 'TAKSİ', 'BÖREK'],
    tree: 'round', treeGap: 46, scale: [0, 1, 4, 5, 7, 8, 11], root: 50, taxi: '#f5b800', skyline: 'domes'
  },
  {
    id: 'tokyo', grade: { sat: 1.15, con: 0.15, sh: [-0.01, 0.004, 0.035], hi: [0.02, -0.006, 0.02] }, vol: 0.009, bloom: 0.9, name: 'Tokyo', time: 'Rainy night', road: 'Tight blocks, wet road', sign: '#1b3fa0', hw: 7.5,
    pts: [[-300, -200, 32, 4], [-60, -200, 30, 4], [-60, -330, 30, 6], [250, -330, 48, 8], [250, -120, 30, 6], [390, -120, 32, 6], [390, 170, 48, 4], [130, 170, 30, 3], [130, 20, 30, 3], [-100, 20, 30, 4], [-100, 200, 32, 4], [-300, 200, 48, 4]],
    start: 11, startAt: .4,
    water: () => 0, waterY: -40, waterCol: '#0b1a2a', park: (x, z) => inRect(x, z, [-40, 100, -170, -20]),
    sky: { top: '#05070f', mid: '#141a33', hor: '#3a3558', cloud: '#2a2c4a', cover: .8, stars: 0 },
    sun: { dir: [.4, .8, .3], col: '#8fa6ff', i: .9 }, hemi: ['#5a66b0', '#3a2f44', 1.5], fog: ['#1d2040', 50, 620],
    night: 1, wet: 1, exposure: 1.25,
    styles: ['concrete', 'glass', 'concrete'], tints: ['#9aa0b4', '#b8b4b0', '#7e8698', '#c8c4c0', '#8c8078'], h: [14, 40], roof: 'flat', ground: '#3c3f48', paving: '#6a6c76',
    shops: ['ラーメン', 'カラオケ', 'すし', '薬局', 'ゲーム', '珈琲', '本屋', '居酒屋'], neon: ['ラーメン', 'カラオケ', '寿司', 'ホテル', '酒場', 'ゲーム', '珈琲', '焼肉'],
    tree: 'cherry', treeGap: 60, scale: [0, 2, 3, 7, 8, 12, 14], root: 45, taxi: '#1f7a4a', skyline: 'towers'
  },
  {
    id: 'newyork', grade: { sat: 1.06, con: 0.13, sh: [-0.008, 0.004, 0.018], hi: [0.024, 0.012, -0.012] }, vol: 0.006, bloom: 0.8, name: 'New York', time: 'Early morning', road: 'Long avenues, hard corners', sign: '#006b3f', hw: 8.5,
    pts: [[-210, -470, 34, 6], [40, -470, 34, 6], [130, -120, 40, 9], [280, -120, 32, 9], [280, 390, 34, 3], [20, 390, 32, 3], [20, 170, 32, 5], [-210, 170, 34, 5]],
    start: 7, startAt: .3,
    water: (x) => smooth(400, 440, x), waterY: -3, waterCol: '#33607a',
    park: (x, z) => inRect(x, z, [-170, 10, -380, 90]) && x < 30 + (z + 400) * .1,
    sky: { top: '#3a78c0', mid: '#9cc3dd', hor: '#f3dfc4', cloud: '#ffffff', cover: .42, stars: 0 },
    sun: { dir: [.7, .5, -.3], col: '#ffe0b8', i: 4 }, hemi: ['#b9d4f2', '#a59a8a', 3.6], fog: ['#c8d6dc', 160, 1000],
    night: .08, wet: 0.3, exposure: 1,
    styles: ['brick', 'deco', 'glass'], tints: ['#a5563f', '#c79a72', '#8a4a3a', '#d8c8a8', '#b8a890', '#98a4ac'], h: [24, 78], roof: 'flat', ground: '#77777a', paving: '#a3a19c',
    shops: ['Deli', 'Pizza', 'Bagels', 'Diner', 'Laundry', 'Books', 'Hardware', 'Flowers'], neon: ['PIZZA', 'DINER', 'JAZZ', 'HOTEL', 'DELI', 'BAR', 'CINEMA', 'BOOKS'],
    tree: 'round', treeGap: 52, scale: [0, 3, 5, 6, 7, 10, 12], root: 43, taxi: '#f7b500', skyline: 'towers'
  },
  {
    id: 'paris', grade: { sat: 1.1, con: 0.12, sh: [0.012, -0.004, 0.035], hi: [0.035, 0.01, -0.012] }, vol: 0.01, bloom: 0.9, name: 'Paris', time: 'Blue hour', road: 'Grand boulevards and the river', sign: '#23408f', hw: 8.5,
    pts: [[-330, -200, 36, 8], [190, -200, 40, 14], [240, -290, 60, 14], [335, -300, 60, 14], [400, -220, 60, 14], [380, -110, 60, 12], [330, 0, 50, 8], [330, 165, 45, 3], [-70, 165, 40, 3], [-70, 0, 32, 5], [-330, 0, 36, 6]],
    start: 7, startAt: .3,
    water: (x, z) => smooth(186, 200, z) * (1 - smooth(275, 290, z)), waterY: -2.5, waterCol: '#3b4f78',
    park: (x, z) => inRect(x, z, [-20, 270, -90, 110]) || Math.hypot(x - 305, z + 205) < 68 || inRect(x, z, [30, 230, 290, 480]),
    sky: { top: '#1f3468', mid: '#7f7bb0', hor: '#f3ab98', cloud: '#d79ab0', cover: .55, stars: .4 },
    sun: { dir: [-.6, .3, .5], col: '#ffb7a0', i: 1.7 }, hemi: ['#8ea0dc', '#7a6570', 2.5], fog: ['#a58fae', 110, 850],
    night: .8, wet: 0.6, exposure: 1.1,
    styles: ['haussmann', 'haussmann', 'haussmann'], tints: ['#efe3cb', '#e6d8bd', '#f3ead8', '#ddceb2'], h: [17, 21], roof: 'mansard', ground: '#8f877e', paving: '#a9a196',
    shops: ['Boulangerie', 'Café', 'Fromagerie', 'Librairie', 'Fleuriste', 'Bistro', 'Pâtisserie', 'Pharmacie'], neon: ['CAFÉ', 'HÔTEL', 'BISTRO', 'TABAC', 'CINÉMA', 'BAR', 'OPÉRA', 'LIVRES'],
    tree: 'plane', treeGap: 15, scale: [0, 2, 3, 5, 7, 9, 10], root: 48, taxi: '#2a2c33', skyline: 'low'
  },
  {
    id: 'dubai', grade: { sat: 1.06, con: 0.11, sh: [-0.004, 0.004, 0.014], hi: [0.026, 0.014, -0.02] }, vol: 0.0028, bloom: 0.75, name: 'Dubai', time: 'Hot midday', road: 'Widest road, highest speed', sign: '#00705a', hw: 10,
    pts: [[-430, -170, 70, 4], [310, -170, 80, 4], [440, 30, 65, 10], [310, 220, 65, 6], [60, 220, 55, 4], [-20, 90, 48, 4], [-200, 90, 48, 8], [-290, 220, 55, 6], [-430, 220, 65, 4]],
    start: 0, startAt: .3,
    water: (x, z) => Math.max(1 - smooth(-262, -232, z), 1 - smooth(48, 62, Math.hypot((x - 110) * .7, z - 30))), waterY: 0, waterCol: '#1ba3b0',
    park: (x, z) => z < -190,
    sky: { top: '#3d86c6', mid: '#9cc4d8', hor: '#f0dcb8', cloud: '#fff6e6', cover: .2, stars: 0 },
    sun: { dir: [.35, .85, .35], col: '#fff0d0', i: 4.2 }, hemi: ['#c5def0', '#d0b890', 3.3], fog: ['#ead9bb', 180, 1150],
    night: 0, wet: 0, exposure: .95,
    styles: ['glass', 'glass', 'concrete'], tints: ['#9ec3d6', '#b8d0d4', '#e2cfa8', '#86aebc', '#d8c8b0', '#a8b8c0'], h: [22, 105], roof: 'flat', ground: '#d9bd8a', paving: '#d8c6a4',
    shops: ['Gold House', 'Perfumes', 'مقهى', 'Karak Tea', 'Spices', 'Tailor', 'Dates', 'Carpets'], neon: ['GOLD', 'مقهى', 'HOTEL', 'SPICE', 'OUD', 'KARAK', 'PEARL', 'SOUK'],
    tree: 'palm', treeGap: 22, scale: [0, 1, 4, 5, 7, 8, 10], root: 52, taxi: '#e8d8b0', skyline: 'towers'
  },
  {
    id: 'rio', grade: { sat: 1.16, con: 0.12, sh: [-0.008, 0.006, 0.016], hi: [0.02, 0.014, -0.014] }, vol: 0.0022, bloom: 0.75, name: 'Rio', time: 'Beach afternoon', road: 'Seafront sprint, hill climb', sign: '#0a7d36', hw: 7.5,
    pts: [[-390, 220, 55, 4], [340, 220, 65, 4], [410, 60, 45, 9], [270, 0, 38, 17], [270, -170, 34, 28], [90, -170, 30, 35], [90, -20, 30, 25], [-90, -20, 30, 21], [-90, -210, 32, 33], [-270, -210, 38, 28], [-390, -60, 45, 13]],
    start: 0, startAt: .28,
    water: (x, z) => smooth(258, 285, z), waterY: 0, waterCol: '#0f8fae',
    park: (x, z) => z > 236,
    sky: { top: '#1b74cf', mid: '#79bfe6', hor: '#e2f0ea', cloud: '#ffffff', cover: .48, stars: 0 },
    sun: { dir: [-.5, .62, .55], col: '#fff0cc', i: 4.2 }, hemi: ['#b6dcff', '#a0a884', 3.2], fog: ['#c4e0e6', 170, 1100],
    night: 0, wet: 0, exposure: 1,
    styles: ['stucco', 'concrete', 'stucco'], tints: ['#f2c14e', '#ef7f5a', '#5bb8a9', '#f7f0e0', '#4c8fc9', '#e76f86', '#a7cf6d'], h: [8, 26], roof: 'flat', ground: '#6f9150', paving: '#cfc8ba',
    shops: ['Padaria', 'Sucos', 'Açaí', 'Farmácia', 'Boteco', 'Sorvete', 'Surf', 'Livraria'], neon: ['AÇAÍ', 'SUCOS', 'SAMBA', 'HOTEL', 'SURF', 'BAR', 'PRAIA', 'COCO'],
    tree: 'palm', treeGap: 20, scale: [0, 2, 4, 6, 7, 9, 11], root: 47, taxi: '#f7d000', skyline: 'hills'
  }
];

function buildTrack(c) {
  const P = c.pts, n = P.length, raw = [], marks = [];
  for (let i = 0; i < n; i++) {
    const A = P[(i + n - 1) % n], B = P[i], C = P[(i + 1) % n];
    let ax = B[0] - A[0], az = B[1] - A[1], bx = C[0] - B[0], bz = C[1] - B[1];
    const la = Math.hypot(ax, az), lb = Math.hypot(bx, bz); ax /= la; az /= la; bx /= lb; bz /= lb;
    const cr = ax * bz - az * bx, th = Math.atan2(Math.abs(cr), ax * bx + az * bz), sg = Math.sign(cr);
    const t = Math.min(B[2] * Math.tan(th / 2), .47 * Math.min(la, lb)), r = t / Math.tan(th / 2);
    const x0 = B[0] - ax * t, z0 = B[1] - az * t, cx = x0 - az * sg * r, cz = z0 + ax * sg * r, a0 = Math.atan2(z0 - cz, x0 - cx);
    const k = Math.max(6, Math.ceil(r * th / 2));
    for (let j = 0; j <= k; j++) {
      const a = a0 + sg * th * j / k; raw.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
      if (j === k >> 1) marks.push([raw.length - 1, B[3]]);
    }
  }
  const m = raw.length, cum = [0];
  for (let i = 0; i < m; i++) { const a = raw[i], b = raw[(i + 1) % m]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const L0 = cum[m], N = Math.round(L0 / 3), hs = marks.map(q => [cum[q[0]], q[1]]);
  let px = [], pz = [], py = [], j = 0;
  for (let i = 0; i < N; i++) {
    const s = L0 * i / N; while (cum[j + 1] < s) j++;
    const a = raw[j], b = raw[(j + 1) % m], f = (s - cum[j]) / (cum[j + 1] - cum[j] || 1);
    px.push(lerp(a[0], b[0], f)); pz.push(lerp(a[1], b[1], f));
    let q = hs.length - 1; for (let u = 0; u < hs.length; u++) if (hs[u][0] <= s) q = u; if (s < hs[0][0]) q = hs.length - 1;
    const h0 = hs[q], h1 = hs[(q + 1) % hs.length]; let span = h1[0] - h0[0], ds = s - h0[0]; if (span <= 0) span += L0; if (ds < 0) ds += L0;
    py.push(lerp(h0[1], h1[1], smooth(0, 1, ds / span)));
  }
  const blur = (a, w) => a.map((_, i) => { let t = 0; for (let k = -w; k <= w; k++) t += a[(i + k + N) % N]; return t / (2 * w + 1); });
  for (let k = 0; k < 2; k++) { px = blur(px, 2); pz = blur(pz, 2); } py = blur(py, 4);
  // put the start line at sample 0
  const A = P[c.start], B = P[(c.start + 1) % n], sx = lerp(A[0], B[0], c.startAt + .1), sz = lerp(A[1], B[1], c.startAt + .1);
  let bi = 0, bd = 1e9; for (let i = 0; i < N; i++) { const d = Math.hypot(px[i] - sx, pz[i] - sz); if (d < bd) { bd = d; bi = i; } }
  const rot = a => a.slice(bi).concat(a.slice(0, bi)); px = rot(px); py = rot(py); pz = rot(pz);
  const T = { N, px, py, pz, tx: [], tz: [], k: [], hw: c.hw, lim: c.hw + 3.1 };
  let L = 0; for (let i = 0; i < N; i++) L += Math.hypot(px[(i + 1) % N] - px[i], pz[(i + 1) % N] - pz[i]);
  T.L = L; T.ds = L / N;
  for (let i = 0; i < N; i++) { const a = (i + N - 1) % N, b = (i + 1) % N, dx = px[b] - px[a], dz = pz[b] - pz[a], l = Math.hypot(dx, dz); T.tx.push(dx / l); T.tz.push(dz / l); }
  const curv = (X, Z) => { const out = []; for (let i = 0; i < X.length; i++) { const M = X.length, a = (i + M - 1) % M, b = (i + 1) % M, x1 = X[i] - X[a], z1 = Z[i] - Z[a], x2 = X[b] - X[i], z2 = Z[b] - Z[i]; out.push(Math.atan2(x1 * z2 - z1 * x2, x1 * x2 + z1 * z2) / ((Math.hypot(x1, z1) + Math.hypot(x2, z2)) / 2)); } return out; };
  T.k = blur(curv(px, pz), 2); // positive = right-hand bend
  // racing line: relax lateral offsets toward a straight path
  const st = 3, M = Math.floor(N / st), o = new Array(M).fill(0), mx = c.hw - 2.2;
  for (let it = 0; it < 500; it++) for (let q = 0; q < M; q++) {
    const g = z => { const i = z * st; return [px[i] - T.tz[i] * o[z], pz[i] + T.tx[i] * o[z]]; };
    const a = g((q + M - 1) % M), b = g((q + 1) % M), i = q * st, dx = (a[0] + b[0]) / 2 - px[i], dz = (a[1] + b[1]) / 2 - pz[i];
    o[q] = clamp(lerp(o[q], dx * -T.tz[i] + dz * T.tx[i], .8), -mx, mx);
  }
  T.line = blur(px.map((_, i) => { const f = i / st, a = Math.floor(f) % M; return lerp(o[a], o[(a + 1) % M], f % 1); }), 3);
  T.lk = blur(curv(px.map((x, i) => x - T.tz[i] * T.line[i]), pz.map((z, i) => z + T.tx[i] * T.line[i])), 3);
  // position on the track at distance s and sideways offset d (right is positive)
  T.at = (s, d, out) => {
    s = ((s % L) + L) % L; const f = s / T.ds, i = Math.floor(f) % N, b = (i + 1) % N, t = f - Math.floor(f);
    const tx = lerp(T.tx[i], T.tx[b], t), tz = lerp(T.tz[i], T.tz[b], t);
    out.x = lerp(px[i], px[b], t) - tz * d; out.z = lerp(pz[i], pz[b], t) + tx * d; out.y = lerp(py[i], py[b], t);
    out.yaw = Math.atan2(tx, tz); out.pitch = Math.atan2(py[b] - py[i], T.ds); out.i = i; return out;
  };
  T.near = (x, z, i0, w, out) => {
    let bi = i0, bd = 1e12;
    if (i0 < 0) for (let i = 0; i < N; i++) { const d = (px[i] - x) ** 2 + (pz[i] - z) ** 2; if (d < bd) { bd = d; bi = i; } }
    else for (let k = -w; k <= w; k++) { const i = (i0 + k + N) % N, d = (px[i] - x) ** 2 + (pz[i] - z) ** 2; if (d < bd) { bd = d; bi = i; } }
    const dx = x - px[bi], dz = z - pz[bi], f = dx * T.tx[bi] + dz * T.tz[bi];
    out.i = bi; out.s = bi * T.ds + f; out.d = -dx * T.tz[bi] + dz * T.tx[bi]; out.dist = Math.sqrt(bd); return out;
  };
  return T;
}

// Time and weather: the city's own mood, or one of four looks that work in every city
const SKIES = ['City mood', 'Day', 'Sunset', 'Night', 'Rain'];
function mood(c, k) {
  if (!k) return c; const G = (sat, con, sh, hi) => ({ sat, con, sh, hi });
  const o = [null,
    { sky: { top: '#2f7fd0', mid: '#8fc4e6', hor: '#e6efe9', cloud: '#ffffff', cover: .4, stars: 0 }, sun: { dir: [.42, .68, .36], col: '#fff0d4', i: 4.1 }, hemi: ['#bcd8f4', '#a59a8a', 3.3], fog: ['#cfe0e6', 170, 1100], night: 0, wet: Math.min(c.wet, .1), exposure: 1, vol: .0025, bloom: .75, grade: G(1.12, .12, [-.006, .004, .014], [.02, .014, -.014]) },
    { sky: { top: '#3f5fa8', mid: '#f08a6a', hor: '#ffc887', cloud: '#ffb08a', cover: .52, stars: .1 }, sun: { dir: [-.7, .3, .4], col: '#ffab6a', i: 3.7 }, hemi: ['#a8b4e6', '#a07a68', 2.6], fog: ['#eea98a', 130, 950], night: .45, wet: Math.min(.3, Math.max(c.wet, .1)), exposure: 1, vol: .0075, bloom: .95, grade: G(1.14, .14, [.006, -.004, .034], [.036, .01, -.03]) },
    { sky: { top: '#04060f', mid: '#101a38', hor: '#38406a', cloud: '#262c4c', cover: .35, stars: 1 }, sun: { dir: [.4, .8, .3], col: '#9ab0ff', i: 1 }, hemi: ['#6272bc', '#42364c', 1.7], fog: ['#1c2344', 60, 700], night: 1, wet: Math.min(.3, Math.max(c.wet, .15)), exposure: 1.25, vol: .007, bloom: .9, grade: G(1.14, .15, [-.008, .002, .03], [.02, .002, .008]) },
    { sky: { top: '#3c4654', mid: '#5d6a78', hor: '#8a949c', cloud: '#565f6b', cover: .95, stars: 0 }, sun: { dir: [.3, .85, .3], col: '#c4d2e4', i: 1.1 }, hemi: ['#93a4ba', '#5e5a5a', 2.5], fog: ['#7c8894', 50, 560], night: .55, wet: 1, exposure: 1.1, vol: .006, bloom: .9, grade: G(1.02, .16, [-.004, .004, .02], [.004, .008, .012]) }
  ][k]; return { ...c, ...o };
}
