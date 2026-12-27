// Game loop: driving, rivals, traffic, camera, menus, saving
'use strict';
{
const $ = id => document.getElementById(id), touch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
document.body.classList.toggle('nokeys', touch);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), fmt = t => { const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2); }, money = n => '$' + Math.round(n).toLocaleString('en-US');

// ---------- save ----------
const KEY = 'backstreet-gp-1', save = { cash: 4000, owned: { mochi: { p: 0 } }, car: 'mochi', city: 0, mode: 0, laps: 2, level: 1, traffic: 1, best: {}, wins: {}, sound: 1, music: 1, cam: 0, sky: 0, stars: {}, glow: 0, glowOwned: 0, day: null, seenTips: 0, nick: '', gfx: { q: matchMedia('(pointer:coarse)').matches ? 1 : 2, bloom: 1, volume: 1, reflect: 1, coat: 1, grade: 1, wetAll: 0 } };
try { const g = save.gfx; Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); save.gfx = { ...g, ...save.gfx }; } catch (e) {}
save.city = clamp(save.city | 0, 0, CITIES.length - 1); { // the first garage was replaced: give back what was spent on it
  const was = { pico: [0, 0], kaze: [6000, 1], bison: [9500, 2], baron: [15000, 3], vespro: [28000, 4], aurel: [52000, 5] }; for (const id in was) if (save.owned[id] && !CARS.some(c => c.id === id)) { const o = save.owned[id]; let back = was[id][0]; for (const [k, q] of [['e', 900], ['g', 800], ['n', 600]]) for (let l = 0; l < (o[k] | 0); l++) back += q * (l + 1) * (1 + was[id][1] * .55); save.cash += Math.round(back / 50) * 50; delete save.owned[id]; }
  if (!save.owned.mochi) save.owned.mochi = { p: 0 }; if (!CARS.some(c => c.id === save.car) || !save.owned[save.car]) save.car = 'mochi';
}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
const ghosts = {}; const getGhost = id => { if (!(id in ghosts)) { try { ghosts[id] = JSON.parse(localStorage.getItem(KEY + '-ghost-' + id) || 'null'); } catch (e) { ghosts[id] = null; } } return ghosts[id]; };
const spec = id => CARS.find(c => c.id === id), tuned = () => ({ top: STATS.top, acc: STATS.acc * 1.12, grip: STATS.grip * 1.2, nitro: STATS.nitro });

// ---------- renderer ----------
let renderer; try { renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('ltext').textContent = 'This device could not start 3D graphics. Try another browser.'; throw e; }
Post.init(renderer); let pr = 1; const prFor = () => Math.min(devicePixelRatio || 1, save.gfx.q === 0 ? 1.5 : touch ? 1.75 : 1.8); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .2, 3200), hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight(); scene.add(cam, hemi, sun, sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048); { const s = sun.shadow.camera, r = touch ? 48 : 62; s.left = s.bottom = -r; s.right = s.top = r; s.near = 1; s.far = 420; sun.shadow.bias = -.0006; sun.shadow.normalBias = .05; }
const spot = new THREE.SpotLight('#fff1d8', 0, 75, .5, .7, 1.1); scene.add(spot, spot.target); spot.intensity = 0;
const pmrem = new THREE.PMREMGenerator(renderer); let envRT = null;
let VW = 1, VH = 1; const resize = () => { VW = innerWidth; VH = innerHeight; renderer.setSize(VW, VH, false); cam.aspect = VW / VH; cam.updateProjectionMatrix(); Post.resize(); }; addEventListener('resize', resize); $('gl').addEventListener('webglcontextlost', e => { e.preventDefault(); store(); $('ltext').textContent = 'Restarting graphics'; $('load').className = ''; setTimeout(() => location.reload(), 900); });
const fovFor = h => { const a = VW / VH; if (a >= 1.2) return h; return Math.min(84, 2 * Math.atan(Math.tan(h * Math.PI / 360) * Math.pow(1.2 / a, .55)) * 180 / Math.PI); };

let W = null, T = null, city = null, cityId = -1, time = 0, mapImg = null, mapF = null;
const carsGroup = new THREE.Group(); scene.add(carsGroup);

// ---------- graphics settings ----------
let cut = 0, prScale = 1; // cut: effects switched off because this device needs it. Switching them never rebuilds anything.
const ECO = () => { const g = save.gfx; Object.assign(Post.opt, { volume: g.volume && cut < 1, reflect: g.reflect && cut < 2, bloom: g.bloom && cut < 5 }); };
let coatWas = -1, postWas = null;
function applyGfx() {
  const g = save.gfx, q = g.q; GFX.coat = !!g.coat; Post.set({ level: q, msaa: touch || q < 2 ? 0 : 4, levels: q === 2 ? 6 : 5, rs: q === 2 ? .5 : .3, every: 1, steps: q === 2 ? 20 : 11, bloom: g.bloom, volume: g.volume, reflect: g.reflect, grade: g.grade }); ECO(); renderer.toneMapping = Post.on ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping; renderer.shadowMap.autoUpdate = true;
  if (coatWas !== GFX.coat) { coatWas = GFX.coat; scene.traverse(o => { if (o.material && o.material.isMeshPhysicalMaterial) { o.material.clearcoat = g.coat ? 1 : 0; o.material.needsUpdate = true; } }); }
  if (postWas !== null && postWas !== Post.on) scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) if (m.toneMapped) m.needsUpdate = true; }); postWas = Post.on;
}
// Keeps the frame rate up. One small step at a time, never a rebuild chain, and never below a sharp picture.
// If a step does not help, the phone is capping the frame rate itself (low power mode), so everything is put back.
const Pace = { t: 0, sum: 0, n: 0, base: 0, futile: 0, lock: 0, reset() { this.t = -3; this.sum = this.n = 0; this.base = 0; }, tick(real) {
  if (this.lock || real > 180) return; this.t += real / 1000; if (this.t < 0) return; this.sum += real; this.n++; if (this.t < 3) return; const av = this.sum / this.n; this.t = -.6; this.sum = this.n = 0;
  if (this.base) { if (av > this.base * .93) this.futile++; else this.futile = 0; this.base = 0; if (this.futile >= 2) { this.lock = 1; cut = 0; prScale = 1; this.apply(); return; } } if (av < 23.5 || cut >= 6) return; this.base = av; cut++; this.apply(); },
  apply() { save.cut = this.lock ? 0 : cut; ECO(); const want = cut >= 6 ? .8 : cut >= 3 ? .88 : 1; if (want !== prScale) { prScale = want; setPr(); } } };
function setPr() { const n = Math.max(Math.min(devicePixelRatio || 1, 1.25), prFor() * prScale); if (Math.abs(n - pr) > .01) { pr = n; renderer.setPixelRatio(pr); resize(); } }
const FR = { normal: new THREE.Vector3(0, 1, 0), point: new THREE.Vector3(), hide: [], sun, sunDir: null, den: 0, spot: 0, spotPos: new THREE.Vector3(), spotDir: new THREE.Vector3(), grade: null, bloom: 1, boost: 0 };
const lounge = () => state === 'home' || state === 'garage' || state === 'online' || state === 'career';
function draw() {
  if (!W || !P) return; const s = P.s, a = T.at(s - 3, 0, {}), b = T.at(s + 9, 0, {}), m = T.at(s + 2, 0, {}), l = Math.hypot(b.x - a.x, b.z - a.z) || 1, k = (b.y - a.y) / l, tx = (b.x - a.x) / l, tz = (b.z - a.z) / l; FR.normal.set(-tx * k, 1, -tz * k).normalize(); FR.point.set(m.x, m.y, m.z);
  FR.hide.length = 0; FR.hide.push(...W.noRef, Skid.m, ...(W.refHide || [])); for (const c of [P, ...rivals, ...traffic]) if (c.car.vol) FR.hide.push(...c.car.vol); for (const c of [P, ...rivals, ...traffic]) if (c.car.vol) for (const v of c.car.vol) v.visible = !!Post.opt.volume && Post.on && !lounge();
  FR.sunDir = W.sunDir; FR.den = city.vol; FR.grade = city.grade; FR.bloom = city.bloom * .2; FR.boost = state === 'race' && P.boost ? 1 : 0; FR.spot = city.night > .3 && !lounge() ? .03 * city.night : 0; FR.spotPos.copy(spot.position); FR.spotDir.subVectors(spot.target.position, spot.position).normalize(); Post.render(scene, cam, FR);
}

// ---------- effects ----------
const NP = 240, FX = (() => { const g = new THREE.BufferGeometry(), a = { position: new Float32Array(NP * 3), col: new Float32Array(NP * 4), size: new Float32Array(NP) }; g.setAttribute('position', new THREE.BufferAttribute(a.position, 3)); g.setAttribute('col', new THREE.BufferAttribute(a.col, 4)); g.setAttribute('size', new THREE.BufferAttribute(a.size, 1));
  const mk = add => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { h: { value: 800 } }, vertexShader: 'attribute vec4 col;attribute float size;varying vec4 c;uniform float h;void main(){c=col;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(260.,size*h/-p.z);}', fragmentShader: 'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.1,d)*c.a;if(a<.004)discard;vec3 k=pow(c.rgb,vec3(2.2));float hot=step(.94,c.a);gl_FragColor=vec4(k*(1.+hot*7.),a);\n#include <colorspace_fragment>\n}' });
  const m = new THREE.Points(g, mk(false)); m.frustumCulled = false; m.renderOrder = 3; scene.add(m); const P = Array.from({ length: NP }, () => ({ t: 0 })); let n = 0;
  return { m, add(x, y, z, vx, vy, vz, life, s0, s1, r, gg, b, al, grav = 0) { Object.assign(P[n], { x, y, z, vx, vy, vz, t: life, life, s0, s1, r, g: gg, b, al, grav }); n = (n + 1) % NP; }, step(dt) { for (let i = 0; i < NP; i++) { const p = P[i]; if (p.t <= 0) { a.size[i] = 0; continue; } p.t -= dt; p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const k = 1 - p.t / p.life; const q = i * 3, w = i * 4; a.position[q] = p.x; a.position[q + 1] = p.y; a.position[q + 2] = p.z; a.col[w] = p.r; a.col[w + 1] = p.g; a.col[w + 2] = p.b; a.col[w + 3] = p.al * (1 - k); a.size[i] = lerp(p.s0, p.s1, k); } for (const k in g.attributes) g.attributes[k].needsUpdate = true; m.material.uniforms.h.value = VH * pr * .9; }, clear() { P.forEach(p => p.t = 0); } }; })();
const SKN = 420, Skid = (() => { const g = new THREE.BufferGeometry(), p = new Float32Array(SKN * 18), at = new THREE.BufferAttribute(p, 3); g.setAttribute('position', at); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#08080a', transparent: true, opacity: .42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide })); m.frustumCulled = false; scene.add(m); let n = 0, last = [null, null];
  return { m, mark(k, x, y, z, yaw, on) { if (!on) { last[k] = null; return; } const rx = -Math.cos(yaw) * .12, rz = Math.sin(yaw) * .12, c = [x - rx, y + .035, z - rz, x + rx, y + .035, z + rz], l = last[k]; if (l) { if (Math.hypot(l[0] - c[0], l[2] - c[2]) < .5) return; p.set([l[0], l[1], l[2], l[3], l[4], l[5], c[3], c[4], c[5], l[0], l[1], l[2], c[3], c[4], c[5], c[0], c[1], c[2]], n * 18); n = (n + 1) % SKN; at.needsUpdate = true; } last[k] = c; }, clear() { p.fill(0); at.needsUpdate = true; last = [null, null]; } }; })();
const Rain = (() => { const n = 520, p = new Float32Array(n * 6), g = new THREE.BufferGeometry(), at = new THREE.BufferAttribute(p, 3), d = Array.from({ length: n }, () => [Math.random() * 40 - 20, Math.random() * 18, Math.random() * 40 - 20]); g.setAttribute('position', at); const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#b9c9ff', transparent: true, opacity: .28, depthWrite: false })); m.frustumCulled = false; m.visible = false; scene.add(m);
  return { m, step(dt, vx, vz) { if (!m.visible) return; const c = cam.position, w = (v, o) => ((v - o) % 40 + 60) % 40 - 20; for (let i = 0, j = 0; i < n; i++, j += 6) { const q = d[i]; q[1] -= 24 * dt; if (q[1] < -5) q[1] += 18; const x = c.x + w(q[0], c.x), z = c.z + w(q[2], c.z), y = c.y + q[1] - 5; p[j] = x; p[j + 1] = y; p[j + 2] = z; p[j + 3] = x + vx * .012; p[j + 4] = y + .55; p[j + 5] = z + vz * .012; } at.needsUpdate = true; } }; })();

// ---------- city loading ----------

const glowT = glowTex(), beamM = new THREE.MeshBasicMaterial({ map: glowT, color: '#ffe2ad', transparent: true, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), tailM = new THREE.SpriteMaterial({ map: glowT, color: '#ff2a18', transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false }), headM = new THREE.SpriteMaterial({ map: glowT, color: '#fff0d0', transparent: true, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false }), headG = new THREE.ConeGeometry(2.1, 13, 18, 1, true).translate(0, -6.5, 0).rotateX(-Math.PI / 2 + .04), headC = GFX.cone('#ffe3b0', .16), beamG = new THREE.PlaneGeometry(6, 15).rotateX(-Math.PI / 2);
function nightLights(car) { if (city.night < .3) return; beamM.opacity = .42 * city.night; const vg = new THREE.Mesh(headG, headC); vg.position.set(0, .62, car.spec.L / 2 + .1); vg.renderOrder = 4; car.root.add(vg); (car.vol = car.vol || []).push(vg); const S = car.spec, b = new THREE.Mesh(beamG, beamM); b.position.set(0, .06, S.L / 2 + 7); b.renderOrder = 2; car.root.add(b); for (const s of [-1, 1]) { const t = new THREE.Sprite(tailM); t.scale.set(.8, .6, 1); t.position.set(s * S.W * .6, .75, -S.L / 2 - .15); const h = new THREE.Sprite(headM); h.scale.set(.7, .7, 1); h.position.set(s * S.W * .66, S.h[S.h.length - 1][1] - .02, S.L / 2 + .02); car.body.add(t, h); } }
const wetNow = () => save.gfx.wetAll ? Math.max(.75, city.wet) : city.wet;
let skyId = 0;
function loadCity(i, force, sky = save.sky) {
  if (i === cityId && sky === skyId && !force) return; if (W) { scene.remove(W.root); W.dispose(); } clearCars();
  cityId = i; skyId = sky; city = mood(CITIES[i], sky); W = buildCity(city, save.gfx.q, wetNow()); T = W.T; scene.add(W.root); FX.clear(); Skid.clear();
  scene.fog = new THREE.Fog(city.fog[0], city.fog[1], city.fog[2]); hemi.color.set(city.hemi[0]); hemi.groundColor.set(city.hemi[1]); hemi.intensity = city.hemi[2]; sun.color.set(city.sun.col); sun.intensity = city.sun.i; renderer.toneMappingExposure = city.exposure; Rain.m.visible = city.wet === 1; spot.intensity = city.night > .3 ? 260 * city.night : 0;
  // reflections: one capture of the real street
  GFX.refK.value = 0; const tm = renderer.toneMapping; for (const m of W.cones || []) m.visible = false;
  const rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cc = new THREE.CubeCamera(.5, 2000, rt), e = T.at(-14, 0, {}); cc.position.set(e.x, e.y + 2.6, e.z); scene.add(cc); scene.environment = null; const rv = Rain.m.visible; renderer.shadowMap.autoUpdate = false; Rain.m.visible = false; W.sky.position.copy(cc.position); cc.update(renderer, scene); renderer.shadowMap.autoUpdate = true; Rain.m.visible = rv; scene.remove(cc);
  const old = envRT; envRT = pmrem.fromCubemap(rt.texture); scene.environment = envRT.texture; if (old) old.dispose(); rt.dispose();
  { const e = T.at(-22, 0, {}); cam.clearViewOffset(); cam.position.set(e.x, e.y + 3, e.z); cam.lookAt(T.px[0], T.py[0] + 1, T.pz[0]); cam.updateMatrixWorld(); W.sky.position.copy(cam.position); sun.target.position.set(e.x, e.y, e.z); sun.position.copy(sun.target.position).addScaledVector(W.sunDir, 210); Post.warm(scene, cam, W.root, W.noRef); }
  // minimap
  const [x0, x1, z0, z1] = W.box, S = 248, k = (S - 40) / Math.max(x1 - x0, z1 - z0); mapF = (x, z) => [S / 2 + (x - (x0 + x1) / 2) * k, S / 2 + (z - (z0 + z1) / 2) * k]; mapImg = document.createElement('canvas'); mapImg.width = mapImg.height = S; const g = mapImg.getContext('2d'); g.lineJoin = 'round'; for (const [w, c] of [[17, '#0009'], [9, '#fff']]) { g.beginPath(); for (let j = 0; j < T.N; j++) g.lineTo(...mapF(T.px[j], T.pz[j])); g.closePath(); g.lineWidth = w; g.strokeStyle = c; g.stroke(); } const a = mapF(T.px[0], T.pz[0]); g.fillStyle = '#e02020'; g.fillRect(a[0] - 7, a[1] - 7, 14, 14);
}

// ---------- cars on track ----------
let P = null, rivals = [], traffic = [], ghost = null, race = null, state = 'home', garageSel = 0;
const SHOW = [0, 4, 3, 1, 5, 7, 9, 2, 6, 8, 1];
const NAMES = ['Mara', 'Teo', 'Kenji', 'Lucía', 'Baptiste', 'Noor', 'Deniz', 'Rafa'];
let rivalMix = 0, LV = .82, ev = null; // ev: the career event being driven, if any
function clearCars() { trimCars(new Set([save.car])); carsGroup.traverse(o => { if (o.isSprite && o.material.map && o.material.map !== glowT) { o.material.map.dispose(); o.material.dispose(); } }); for (const o of [...carsGroup.children]) carsGroup.remove(o); P = null; rivals = []; traffic = []; ghost = null; }
function newPlayer(id, dist, d) { const o = save.owned[id] || { p: SHOW[CARS.indexOf(spec(id))] }, car = makeCar(spec(id), PAINTS[o.p]); carsGroup.add(car.root); nightLights(car); underglow(car, save.glow); const e = T.at(dist, d, {}); return { me: 1, name: 'You', car, S: spec(id), t: tuned(id), x: e.x, z: e.z, yaw: e.yaw, vx: 0, vz: 0, yr: 0, vf: 0, vr: 0, i: e.i, s: ((dist % T.L) + T.L) % T.L, d, dist, st: 0, nitro: .4, boost: 0, drift: 0, rpm: 0, gear: 1, lap: 0, lapT: 0, laps: [], air: 0, roll: 0, pitch: 0, spin: 0, steerV: 0 }; }
function mkBot(S, paint, name, k, dist, d, base, lv) { const skill = [.72, .82, .92][lv] + (k - 2) * .013, car = makeCar(S, PAINTS[paint]); carsGroup.add(car.root); nightLights(car); return { name, car, S, L: S.L, v: 0, dist, d, dd: 0, bias: (k % 3 - 1) * 1.3, skill, top: base.top * skill, acc: base.acc * 1.12 * (.9 + skill * .08), grip: base.grip * 1.2 * skill, spin: 0, wait: .05 + Math.random() * .35, roll: 0, i: 0 }; }
function newRival(k, dist, d, base) { const list = CARS.filter(c => c.id !== save.car), S = list[(k * 3 + rivalMix) % list.length], skill = LV + (k - 2) * .013, car = makeCar(S, [1, 4, 3, 6, 5, 8].filter(q => q !== save.owned[save.car].p).map(q => PAINTS[q])[k]); carsGroup.add(car.root); nightLights(car); return { name: NAMES[(k + cityId * 2) % 8], car, S, L: S.L, v: 0, dist, d, dd: 0, bias: (k % 3 - 1) * 1.3, skill, top: base.top * skill, acc: base.acc * 1.12 * (.9 + skill * .08), grip: base.grip * 1.2 * skill, spin: 0, wait: .05 + Math.random() * .35, roll: 0, i: 0 }; }
const e1 = {}, nr = {};
function setCar(c, x, y, z, yaw, pitch, roll, steer, dt, v, brake) { const r = c.car; r.root.position.set(x, y, z); r.root.rotation.set(-pitch, yaw, 0); r.body.rotation.z = roll; r.body.rotation.x = c.squat || 0; c.spin += v * dt / r.spec.R; r.wheels.forEach((w, i) => { w.m.rotation.x = c.spin; w.p.rotation.y = i < 2 ? steer : 0; }); r.brk.value = brake ? 1 : 0; }
function placeRival(a, dt) { T.at(a.dist, a.d, e1); a.i = e1.i; const v = Math.max(a.v, 4), k = T.k[e1.i]; a.roll = lerp(a.roll, clamp(k * a.v * a.v * .0022, -.06, .06), Math.min(1, dt * 5)); a.x = e1.x; a.z = e1.z; a.y = e1.y; a.yaw = e1.yaw - Math.atan2(a.dd, v) * .9; setCar(a, e1.x, e1.y + (Math.abs(a.d) > T.hw ? .17 : 0), e1.z, a.yaw + (a.spinY || 0) + (a.yawOff || 0), e1.pitch, a.roll, -k * 3 - a.dd * .02, dt, a.v, a.brk); }

function buildRace(net, again) {
  const set = net || ev || save; LV = ev ? ev.lv : [.72, .82, .92][save.level];
  clearCars(); FX.clear(); Skid.clear(); const mode = set.mode, base = spec(save.car); $('hud').hidden = false; W.props.forEach(p => { p.v = null; p.m.position.copy(p.home); p.m.rotation.set(0, p.hry, 0); });
  rivalMix = Math.random() * 10 | 0; const slot = i => [-9 - i * 7.5, i % 2 ? 2.7 : -2.7];
  if (net) onlineGrid(net, slot);
  else if (mode === 3) P = newPlayer(save.car, -20, 0);
  else if (mode === 4) { P = newPlayer(save.car, -14, 0); for (let k = 0; k < 2; k++) spawnCop(-42 - k * 9, k ? 2.4 : -2.4); }
  else if (ev && ev.boss) { const b = BOSSES[ev.ci], S = spec(b[1]); const a = mkBot(S, b[2], b[0], 2, -9, -2.7, base, 1); a.skill = LV; a.top = base.top * LV * 1.02; a.grip = base.grip * 1.2 * LV; a.acc = base.acc * 1.12; a.boss = 1; rivals.push(a); P = newPlayer(save.car, -9, 2.7); }
  else if (mode === 2) { P = newPlayer(save.car, -30, 0); const g = getGhost(city.id); if (g && g.a) { ghost = makeCar(spec(g.car) || CARS[0], '#fff', { ghost: 1 }); ghost.data = g; ghost.root.visible = false; carsGroup.add(ghost.root); } }
  else { for (let k = 0; k < 5; k++) { const [s, d] = slot(4 - k); rivals.push(newRival(k, s, d, base)); } const [s, d] = slot(5); P = newPlayer(save.car, s, d); }
  if (mode === 4) for (let k = 0; k < 2; k++) { const car = makeCar(COP, '#12161f'); carsGroup.add(car.root); car.root.visible = false; traffic.push({ traffic: 1, block: 1, on: 0, name: 'block', car, S: { L: 2, W: 2.45 }, L: 2, v: 0, dist: -999, d: 0, dd: 0, spin: 0, roll: 0, i: 0, push: 0, yawOff: Math.PI / 2 + (k ? .22 : -.18) }); }
  if (mode !== 2 && mode !== 3 && !(ev && ev.boss) && (net ? net.tr : ev ? 1 : save.traffic)) for (let k = 0; k < 11; k++) { const van = k % 4 === 3, taxi = k % 3 === 0, S = van ? VAN : CIVIL[k % 2], car = makeCar(S, taxi ? city.taxi : ['#d9dadc', '#5f7488', '#7a2c2a', '#c8c2b2', '#39424c', '#3e6b58'][k % 6], { taxi: taxi && !van }); carsGroup.add(car.root); nightLights(car); const lanes = T.hw > 9 ? 5 : 4, lane = k % lanes; traffic.push({ traffic: 1, name: 'traffic', car, S, L: S.L, v: 10, cruise: 10 + lane * 1.4, dist: 150 + k * 95 + Math.random() * 30, d: -T.hw + (2 * lane + 1) * T.hw / lanes, dd: 0, spin: 0, roll: 0, i: 0, push: 0 }); const me = traffic[traffic.length - 1]; me.home = me.d; }
  if (net) onlineTraffic();
  race = { ev, level: ev ? 1 : save.level, combo: { pts: 0, n: 0, t: 0, name: '' }, style: 0, best: 0, heat: 0, heatMax: 0, left: mode === 3 ? 75 : mode === 4 ? 90 : 0, slow: 0, intro: net || again || calm ? 0 : 3.4, blockT: 20, net, rid: net ? net.rid : 0, mode, laps: mode > 2 ? 99 : set.laps, t: 0, cd: 3.4, go: false, over: false, endT: 0, lapStart: 0, out: 0, elimT: 25, rec: [], recT: 0, shake: 0, near: 0, wrongT: 0, bestLap: 0, stuck: 0 };
  for (const a of rivals) a.remote ? placeRemote(a, .016) : placeRival(a, .016); for (const a of traffic) placeRival(a, .016); drawPlayer(.016); camInit(); W.root.visible = false; Post.warm(scene, cam, carsGroup, []); W.root.visible = true; Pace.reset(); Sound.city(city.id); state = 'race'; $('combo').className = ''; $('heat').hidden = mode !== 4; $('lights').hidden = race.intro > 0; if (race.intro > 0) introText(); $('lights').className = ''; $('msg').className = ''; $('wrong').hidden = true;
}
let msgT = 0; const say = (s, t = 1.6) => { $('msg').textContent = s; $('msg').className = 'on'; msgT = t; };

// ---------- input ----------
const K = {}, B = { l: 0, r: 0, d: 0, n: 0 }, inp = { thr: 0, brk: 0, str: 0, hand: 0, nit: 0 };
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.target.tagName === 'INPUT') return; K[e.code] = 1; if (/Arrow|Space/.test(e.code) && state === 'race') e.preventDefault(); if (e.repeat) return; Sound.start(); if (state === 'race') { if (e.code === 'KeyP' || e.code === 'Escape') setPause($('pause').hidden); if (e.code === 'KeyC') nextCam(); if (e.code === 'KeyR') reset(); } else if (state === 'pause' && (e.code === 'KeyP' || e.code === 'Escape')) setPause(false); else if (state === 'home') { if (e.code === 'ArrowLeft') pickCity(-1); if (e.code === 'ArrowRight') pickCity(1); } else if (state === 'garage') { if (e.code === 'ArrowLeft') pickCar(-1); if (e.code === 'ArrowRight') pickCar(1); } });
addEventListener('keyup', e => K[e.code] = 0); addEventListener('blur', () => { for (const k in K) K[k] = 0; B.l = B.r = B.d = B.n = 0; }); addEventListener('contextmenu', e => e.preventDefault());
addEventListener('pointerdown', () => Sound.start(), true);
{ // steering pads: a thumb can slide between left and right
  const steer = new Map(), upd = () => { B.l = B.r = 0; for (const v of steer.values()) v < 0 ? B.l = 1 : B.r = 1; $('tl').classList.toggle('on', !!B.l); $('tr').classList.toggle('on', !!B.r); }, side = e => { const a = $('tl').getBoundingClientRect(), b = $('tr').getBoundingClientRect(); return e.clientX < (a.right + b.left) / 2 ? -1 : 1; };
  for (const id of ['tl', 'tr']) { const el = $(id); el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (x) {} steer.set(e.pointerId, side(e)); upd(); }); el.addEventListener('pointermove', e => { if (steer.has(e.pointerId)) { steer.set(e.pointerId, side(e)); upd(); } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, e => { steer.delete(e.pointerId); upd(); }); }
  for (const [id, k] of [['td', 'd'], ['tn', 'n']]) { const el = $(id), s = v => e => { if (v) { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (x) {} } B[k] = v; el.classList.toggle('on', !!v); }; el.addEventListener('pointerdown', s(1)); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, s(0)); }
}
let padPrev = 0;
function readInput() {
  let s = (K.ArrowRight || K.KeyD ? 1 : 0) - (K.ArrowLeft || K.KeyA ? 1 : 0) + B.r - B.l, th = K.ArrowUp || K.KeyW ? 1 : 0, br = K.ArrowDown || K.KeyS ? 1 : 0, h = K.Space || B.d ? 1 : 0, n = K.ShiftLeft || K.ShiftRight || K.KeyN || B.n ? 1 : 0, an = 0;
  if (touch && !br) th = 1; if (B.d && Math.abs(s) < .2) { br = 1; th = 0; h = 0; }
  const g = navigator.getGamepads && [...navigator.getGamepads()].find(q => q && q.connected); if (g) { const a = g.axes[0] || 0, v = i => g.buttons[i] ? g.buttons[i].value : 0; if (Math.abs(a) > .12) { s = a; an = 1; } th = Math.max(th, v(7)); br = Math.max(br, v(6)); h = h || v(0) > .5 || v(5) > .5; n = n || v(1) > .5 || v(2) > .5; const st = v(9) > .5; if (st && !padPrev) { if (state === 'race') setPause(true); else if (state === 'pause') setPause(false); } padPrev = st; }
  inp.thr = th; inp.brk = br; inp.hand = h ? 1 : 0; inp.nit = n ? 1 : 0; inp.raw = clamp(s, -1, 1); inp.an = an;
}

// ---------- driving ----------
function reset() { if (!P || !race || !race.go || race.over) return; const e = T.at(P.dist, 0, {}); P.x = e.x; P.z = e.z; P.yaw = e.yaw; P.vx = Math.sin(e.yaw) * 8; P.vz = Math.cos(e.yaw) * 8; P.yr = 0; P.drift = 0; race.stuck = 0; camInit(); }
function drive(dt) {
  const p = P, t = p.t, thr = race.go ? inp.thr : 0, target = inp.raw; if (p.drift && Math.abs(p.slip || 0) > .13) driftStyle(dt); p.st += clamp(target - p.st, -dt * (Math.abs(target) < .1 ? 7 : 4.6), dt * (Math.abs(target) < .1 ? 7 : 4.6));
  let fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), vf = p.vx * fx + p.vz * fz, vr = -p.vx * fz + p.vz * fx; const v0 = Math.hypot(p.vx, p.vz), grip = t.grip * lerp(1, .9, city.wet);
  p.boost = inp.nit && p.nitro > 0 && race.go && vf > 4 ? 1 : 0; if (p.boost) { p.nitro = Math.max(0, p.nitro - dt * .3 / t.nitro); if (!p.wasB) { Sound.whoosh(); } } p.wasB = p.boost;
  const top = t.top * (p.boost ? 1.2 : 1) * (1 + p.draft * .05 || 1), acc = t.acc * (p.boost ? 1.75 : 1);
  if (race.go) { if (thr) vf += thr * acc * (1 - Math.pow(clamp(vf / top, 0, 1.4), 1.8)) * dt; else vf -= Math.sign(vf) * Math.min(Math.abs(vf), (1.2 + Math.abs(vf) * .09) * dt); if (vf > top) vf -= (vf - top) * .9 * dt; if (inp.brk) { if (vf > .5) vf -= 27 * inp.brk * dt; else vf = Math.max(-9, vf - 9 * dt); } }
  vf -= T.at(p.s, 0, e1).pitch * 6 * dt;
  if (inp.hand && Math.abs(p.st) > .25 && vf > 14 && !p.drift) { p.drift = Math.sign(p.st); p.driftT = 0; vf *= .985; }
  const slip = Math.atan2(vr, Math.max(4, Math.abs(vf))); // positive = sliding to the right
  if (p.drift) { p.driftT += dt; if ((!inp.hand && Math.abs(slip) < .16 && p.driftT > .25) || vf < 9) { if (p.driftT > 1) { const b = Math.min(.3, p.driftT * .09); p.nitro = Math.min(1, p.nitro + b); race.combo.n++; Sound.up(race.combo.n); } p.drift = 0; } else p.nitro = Math.min(1, p.nitro + dt * .05); }
  let my = Math.min(2.1, grip / Math.max(6, Math.abs(vf))) * clamp(vf / 7, -1, 1), want = -p.st * my;
  if (p.drift) { my = Math.min(2.2, grip * 1.75 / Math.max(8, vf)); want = -p.st * my; const lim = .62; if (Math.abs(slip) > lim && Math.sign(slip) === Math.sign(want)) want *= .3; /* cap the slide angle */ }
  // gentle help: line up with the street when the player is not steering
  if (!p.drift && vf > 10) { const er = wrap(T.at(p.s + vf * .25, 0, e1).yaw - p.yaw); want += er * (Math.abs(target) < .1 ? (touch ? 1.9 : 1.1) : .25); }
  p.yr += (want - p.yr) * Math.min(1, dt * (p.drift ? 6.5 : 10)); p.yaw += p.yr * dt;
  const wx = fx * vf - fz * vr, wz = fz * vf + fx * vr; fx = Math.sin(p.yaw); fz = Math.cos(p.yaw); vf = wx * fx + wz * fz; vr = -wx * fz + wz * fx;
  const s0 = Math.hypot(vf, vr), gr = p.drift ? 1.9 : 9 * grip / 28, nv = vr * Math.exp(-gr * dt); vr = nv; const keep = Math.sqrt(Math.max(0, s0 * s0 - vr * vr)); vf = Math.sign(vf) * lerp(Math.abs(vf), keep, p.drift ? .86 : .8); if (p.drift) vf -= 2.2 * dt;
  p.vx = fx * vf - fz * vr; p.vz = fz * vf + fx * vr; p.x += p.vx * dt; p.z += p.vz * dt; p.vf = vf; p.vr = vr; p.slip = Math.atan2(vr, Math.max(4, Math.abs(vf)));
  // where on the circuit
  T.near(p.x, p.z, p.i, 10, nr); p.i = nr.i; let ds = nr.s - p.s; if (ds > T.L / 2) ds -= T.L; if (ds < -T.L / 2) ds += T.L; p.s = ((nr.s % T.L) + T.L) % T.L; p.dist += ds; p.d = nr.d;
  const lim = T.lim - .75, ad = Math.abs(p.d); if (ad > T.hw && vf > 12) { p.vx *= 1 - .16 * dt; p.vz *= 1 - .16 * dt; }
  if (ad > lim) { const sg = Math.sign(p.d), nx = -T.tz[p.i] * sg, nz = T.tx[p.i] * sg, over = ad - lim; p.x -= nx * over; p.z -= nz * over; const vn = p.vx * nx + p.vz * nz; if (vn > 0) { p.vx -= nx * vn * 1.18; p.vz -= nz * vn * 1.18; const f = 1 - Math.min(.4, vn * .014) - .25 * dt; p.vx *= f; p.vz *= f; p.yaw += wrap(Math.atan2(T.tx[p.i], T.tz[p.i]) - p.yaw) * Math.min(.45, vn * .035 + dt * 2); if (vn > 2.2) { crash(vn / 16, p.x + nx * .9, p.z + nz * .9); p.drift = 0; } } }
  p.ax = lerp(p.ax || 0, (Math.hypot(p.vx, p.vz) - v0) / dt, .12);
}
function crash(k, x, z) { k = Math.min(1, k); if (k > .42 && !(race.slow > 0)) loseCombo(); race.shake = Math.max(race.shake, k * .9); if (time - (P.hitT || 0) > .12) { Sound.hit(k); P.hitT = time; } for (let i = 0; i < 6 + k * 16; i++) FX.add(x, P.y + .4 + Math.random() * .4, z, P.vx * .5 + (Math.random() - .5) * 9, 1 + Math.random() * 4, P.vz * .5 + (Math.random() - .5) * 9, .35 + Math.random() * .3, .1, .04, 1, .72, .25, 1, 12); }
function drawPlayer(dt) {
  const p = P; T.at(p.s, 0, e1); const kerb = clamp((Math.abs(p.d) - T.hw) / .4, 0, 1) * .17; p.y = e1.y + kerb; const rel = wrap(p.yaw - e1.yaw), v = Math.hypot(p.vx, p.vz);
  p.roll = lerp(p.roll, clamp(-p.yr * p.vf * .0032 * -1, -.075, .075), Math.min(1, dt * 7)); p.squat = lerp(p.squat || 0, clamp(-(p.ax || 0) * .0022, -.03, .045), Math.min(1, dt * 6)); const bump = Math.abs(p.d) > T.hw && v > 5 ? Math.sin(time * 60) * .012 : 0;
  setCar(p, p.x, p.y + bump, p.z, p.yaw, e1.pitch * Math.cos(rel), p.roll, -p.st * .42 * (p.drift ? -.6 : 1), dt, p.vf, inp.brk || (inp.hand && !p.drift));
  const G = 6, u = clamp(Math.abs(p.vf) / p.t.top, 0, 1.15) * G, g = clamp(Math.floor(u) + 1, 1, G); if (g !== p.gear) p.gear = g; const r = (u - (g - 1)) * .72 + .26; p.rpm = lerp(p.rpm, race && !race.go ? .15 + inp.thr * .45 : r, Math.min(1, dt * 12));
  // tyre smoke, marks, flames
  const sl = Math.abs(p.slip || 0) > .15 && v > 9 || (inp.brk && p.vf > 14); p.skid = lerp(p.skid || 0, sl ? 1 : 0, Math.min(1, dt * 12)); const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), bz = p.car.wheels[2].p.position.z;
  for (let k = 0; k < 2; k++) { const s = (k ? 1 : -1) * p.S.W * .85, x = p.x + fx * bz - fz * s, z = p.z + fz * bz + fx * s; Skid.mark(k, x, p.y, z, p.yaw, sl); if (sl && Math.random() < .7) { const w = city.wet ? .75 : .85; FX.add(x, p.y + .15, z, p.vx * .22 + Math.random() - .5, .8 + Math.random(), p.vz * .22 + Math.random() - .5, .7 + Math.random() * .4, .5, 2.8, w * lerp(1, .5, city.night), w * lerp(1, .5, city.night), w * lerp(1, .55, city.night), .3); } else if (city.wet === 1 && v > 16 && Math.random() < .5) FX.add(x, p.y + .1, z, p.vx * .4, 1.5, p.vz * .4, .4, .3, 1.4, .5, .55, .75, .2, 3); }
  if (p.boost) for (const s of [-.45, .45]) FX.add(p.x - fx * p.S.L * .53 - fz * s, p.y + .36, p.z - fz * p.S.L * .53 + fx * s, p.vx - fx * 7, 0, p.vz - fz * 7, .1 + Math.random() * .08, .5, .1, .4, .75, 1, .95);
  if (city.night > .3) { spot.position.set(p.x + fx * (p.S.L / 2 + .3), p.y + .9, p.z + fz * (p.S.L / 2 + .3)); spot.target.position.set(p.x + fx * 22, p.y - .6, p.z + fz * 22); }
}
function rivalStep(a, dt) {
  if (a.wreck > 0) { a.wreck -= dt; a.v *= Math.exp(-1.7 * dt); a.spinY += a.sw * dt * Math.min(1, a.wreck); a.d = clamp(a.d + a.sw * .35 * dt, -T.hw - 1, T.hw + 1); a.dist += a.v * dt; a.dd = 0; if (a.wreck <= 0) a.spinY = 0; if (Math.random() < .5) FX.add(a.x, a.y + .5, a.z, 0, 1.4, 0, .9, .6, 2.6, .35, .35, .36, .35); placeRival(a, dt); return; }
  if (a.cop) { copStep(a, dt); return; }
  if (a.out) { a.v = Math.max(0, a.v - 14 * dt); a.d = lerp(a.d, T.hw + 1.2, dt); a.dist += a.v * dt; a.dd = 0; placeRival(a, dt); return; }
  if (race.t < a.wait || !race.go) { placeRival(a, dt); return; }
  const gap = a.dist - (race.net ? leadHuman() : P.dist), band = a.me ? 1 : 1 - clamp(gap / 260, -.4, 1) * (gap > 0 ? .2 : .14), top = a.top * band, i = Math.floor(((a.dist % T.L) + T.L) % T.L / T.ds) % T.N; let lim = top; const lat = a.grip * (band > 1 ? lerp(1, band, .6) : 1);
  for (let k = 0; k < 40; k += 2) { const q = Math.abs(T.lk[(i + k) % T.N]); if (q > .002) { const vc = Math.sqrt(lat * .94 / q); lim = Math.min(lim, Math.sqrt(vc * vc + 2 * 19 * Math.max(0, k * T.ds - 2))); } }
  let td = T.line[(i + Math.round(a.v * .22 / T.ds)) % T.N] + a.bias * (Math.abs(T.k[i]) < .006 ? 1 : .3), blk = null, bd = 1e9; for (const o of others(a)) { const g = o.dist - a.dist, gg = ((g % T.L) + T.L * 1.5) % T.L - T.L / 2; if (gg > 0 && gg < 9 + a.v * .75 && Math.abs(o.d - a.d) < 2.5 && gg < bd && (o.v === undefined ? o.vf : o.v) < a.v + 1.5) { blk = o; bd = gg; } }
  if (blk) { const r = blk.d + 2.75, l = blk.d - 2.75, mx = T.hw - 1.1; td = r > mx ? l : l < -mx ? r : Math.abs(r - a.d) < Math.abs(l - a.d) ? r : l; const bv = blk.v === undefined ? blk.vf : blk.v; if (bd < 5.5 + (a.v - bv) * .3 && Math.abs(blk.d - a.d) < 1.9) lim = Math.min(lim, bv); }
  td = clamp(td, -T.hw + 1.1, T.hw - 1.1); a.brk = a.v > lim + 1.5; if (a.v < lim) a.v += a.acc * (1 - Math.pow(Math.min(1, a.v / (top * 1.04)), 1.8)) * dt; else a.v = Math.max(lim, a.v - 26 * dt);
  const w = clamp((td - a.d) * 1.7, -1, 1) * Math.min(6.5, a.v * .24); a.dd += clamp(w - a.dd, -dt * 16, dt * 16); a.d += a.dd * dt; a.dist += a.v * dt / (1 - clamp(a.d * T.k[i], -.4, .4)); placeRival(a, dt);
}
function* others(a) { for (const r of rivals) if (r !== a && !r.out && !r.hide) yield r; for (const r of traffic) if (!r.block) yield r; if (P && a !== P && !a.me) yield P; }
function trafficStep(a, dt) {
  if (a.block) { a.v *= Math.exp(-2.2 * dt); a.dist += a.v * dt; a.push *= Math.exp(-2 * dt); a.d = clamp(a.d + a.push * dt, -T.lim + 1, T.lim - 1); a.dd = 0; if (a.on) { placeRival(a, dt); flash(a); } return; }
  if (race.net) { let q = a.base + a.cruise * race.t; q += Math.round((P.dist - q) / T.L) * T.L; if (Math.abs(q - a.dist) > 50) a.seen = 0; a.dist = q; a.v = a.cruise; a.push *= Math.exp(-3 * dt); a.dd = clamp((a.home - a.d) * 1.2, -2, 2) + a.push; a.d = clamp(a.d + a.dd * dt, -T.lim + 1, T.lim - 1); placeRival(a, dt); return; }
  a.v += clamp(a.cruise - a.v, -8 * dt, 5 * dt); const rel = a.dist - P.dist; if (rel < -90 || rel > 900) { a.dist = P.dist + 420 + Math.random() * 380; a.v = a.cruise; a.d = a.home; a.seen = 0; }
  for (const o of traffic) if (o !== a && !o.block && Math.abs(o.d - a.d) < 2) { const g = o.dist - a.dist; if (g > 0 && g < 9) a.v = Math.min(a.v, o.v); }
  a.dd = clamp((a.home - a.d) * 1.2, -2, 2) + a.push; a.push *= Math.exp(-3 * dt); a.d = clamp(a.d + a.dd * dt, -T.lim + 1, T.lim - 1); a.dist += a.v * dt; placeRival(a, dt);
}
function contacts(dt) {
  const L = [P, ...rivals.filter(r => !r.out && !r.hide && !(r.wreck > 0)), ...traffic.filter(r => !r.block || r.on)], fixed = q => q.remote || (race.net && q.traffic); P.draft = Math.max(0, (P.draft || 0) - dt * 2); const pv = P.vf;
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j]; let ds = (b.dist - a.dist) % T.L; if (ds > T.L / 2) ds -= T.L; if (ds < -T.L / 2) ds += T.L; const dd = b.d - a.d, ol = (a.S.L + b.S.L) / 2 * .97 - Math.abs(ds), ow = (a.S.W + b.S.W) * .97 - Math.abs(dd);
    if (a === P) { if (ds > 4 && ds < 26 && Math.abs(dd) < 1.6 && !b.traffic && !b.cop && pv > 30) P.draft = 1; if (b.traffic && ol > 0 && ow < 0 && ow > -1.15 && pv - b.v > 18 && !b.seen) { b.seen = 1; P.nitro = Math.min(1, P.nitro + .12); addStyle('Near miss', 160); count('near', 1); Sound.whoosh(); } }
    if (ol <= 0 || ow <= 0 || (a !== P && fixed(a) && fixed(b))) continue; const sd = Math.sign(dd) || 1;
    if (a === P) {
      const nx = -T.tz[P.i], nz = T.tx[P.i];
      if (ow < ol * .6 || ow < .35) { const m = ow * (b.traffic ? .35 : .55); P.x -= nx * sd * ow * .6; P.z -= nz * sd * ow * .6; b.d += sd * m; const lv = P.vx * nx + P.vz * nz, rv = (lv - b.dd) * sd; if (rv > 0) { P.vx -= nx * sd * rv * .7; P.vz -= nz * sd * rv * .7; b.dd += sd * rv * .5; if (b.traffic) b.push += sd * rv * .6; if (rv > 4.2 && (rv > 7 || b.d * sd > T.hw - 3)) takedown(b, sd); if (b.cop && rv > 1) race.heat += .012 + rv * .004; if (rv > 1.6) { crash(rv / 14, P.x + nx * sd * .9, P.z + nz * sd * .9); b.seen = 1; } } }
      else { const f = Math.sign(ds) || 1, dv = (P.vf - b.v) * f; P.x -= T.tx[P.i] * f * ol * .6; P.z -= T.tz[P.i] * f * ol * .6; b.dist += f * ol * .4; if (dv > 0) { const k = b.traffic ? .72 : .55, l = dv * k * f; P.vx -= T.tx[P.i] * l; P.vz -= T.tz[P.i] * l; b.v += dv * .5 * f; b.seen = 1; if (dv > 11 && f > 0) takedown(b, Math.random() < .5 ? -1 : 1); if (b.cop) race.heat += .015 + dv * .004; if (dv > 2) { crash(dv / 24, P.x + T.tx[P.i] * f * 2, P.z + T.tz[P.i] * f * 2); P.drift = 0; } if (b.traffic && dv > 8) b.push += (Math.random() < .5 ? -1 : 1) * 3; } }
    } else if (ow < ol) { if (!fixed(a)) a.d -= sd * ow * .5; if (!fixed(b)) b.d += sd * ow * .5; a.d = clamp(a.d, -T.lim + 1, T.lim - 1); b.d = clamp(b.d, -T.lim + 1, T.lim - 1); }
    else { const [bk, fr] = ds > 0 ? [a, b] : [b, a]; if (fixed(bk)) continue; bk.v = Math.min(bk.v, fr.v); bk.dist -= ol * .5; }
  }
  for (const q of W.props) { const m = q.m; if (!q.v) { if (Math.abs(q.s - P.s) < 6 && Math.hypot(m.position.x - P.x, m.position.z - P.z) < 1.75 && pv > 4) { q.v = [P.vx * .75 + (Math.random() - .5) * 5, 3 + pv * .09, P.vz * .75 + (Math.random() - .5) * 5, Math.random() * 14 - 7, Math.random() * 14 - 7]; P.vx *= .985; P.vz *= .985; Sound.hit(.22); } } else if (q.v[5] !== 1) { q.v[1] -= 16 * dt; m.position.x += q.v[0] * dt; m.position.y += q.v[1] * dt; m.position.z += q.v[2] * dt; m.rotation.x += q.v[3] * dt; m.rotation.z += q.v[4] * dt; const fl = q.y0 + .22; if (m.position.y < fl && q.v[1] < 0) { m.position.y = fl; q.v[1] *= -.4; for (const k of [0, 2, 3, 4]) q.v[k] *= .6; if (Math.abs(q.v[1]) < .6) q.v[5] = 1; } } }
}

// ---------- race rules ----------
function rank() { return [P, ...rivals].sort((a, b) => (a.out || 0) - (b.out || 0) || (a.fin || 1e9) - (b.fin || 1e9) || b.dist - a.dist); }
function rules(dt) {
  const r = race; if (!r.go) { if (r.intro > 0) return; if (r.net && !r.goAt) return; const b = Math.ceil(r.cd); r.cd = r.net ? Math.min(3.4, (r.goAt - performance.now()) / 1000) : r.cd - dt; const n = 4 - Math.ceil(r.cd); if (Math.ceil(r.cd) !== b && n < 4) { $('lights').className = 'r' + n; Sound.beep(0); } if (r.cd <= 0) { r.go = true; $('lights').className = 'g'; Sound.beep(1); setTimeout(() => $('lights').hidden = true, 900); say(['Go', 'Last car is out every 25 s', 'Set your fastest lap', 'Hold Drift and steer to slide', 'Lose the police for 90 s'][r.mode], 2.4); } return; }
  if (r.net) onlineClock(); else r.t += dt; const lap = Math.floor(P.dist / T.L);
  if (r.mode < 3 && !r.over && lap > P.lap - 1 && P.dist > 0) { if (P.lap > 0) { const lt = r.t - r.lapStart; P.laps.push(lt); const bst = save.best[city.id]; if (!r.bestLap || lt < r.bestLap) r.bestLap = lt; const rec = !bst || lt < bst; if (rec) { save.best[city.id] = lt; store(); if (r.mode === 2) { const g = ghosts[city.id] = { car: save.car, a: r.rec.slice() }; try { localStorage.setItem(KEY + '-ghost-' + city.id, JSON.stringify(g)); } catch (e) {} if (!ghost) { ghost = makeCar(P.S, '#fff', { ghost: 1 }); carsGroup.add(ghost.root); } ghost.data = g; } } say((rec ? 'Best lap ' : 'Lap ') + fmt(lt), 2.2); if (P.lap === r.laps - 1 && r.mode !== 1) setTimeout(() => state === 'race' && !race.over && say('Final lap', 1.5), 2300); } P.lap = lap + 1; r.lapStart = r.t; r.rec = []; r.recT = 0; }
  if (r.mode === 2 && P.lap > 0 && !r.over) { const lt = r.t - r.lapStart; while (r.recT <= lt && r.rec.length < 6000) { r.rec.push(+P.x.toFixed(1), +P.y.toFixed(1), +P.z.toFixed(1), +wrap(P.yaw).toFixed(2)); r.recT += .1; } if (ghost && ghost.data) { const a = ghost.data.a, f = lt * 10, i = Math.floor(f), t = f - i; ghost.root.visible = (i + 1) * 4 + 3 < a.length; if (ghost.root.visible) { const q = i * 4, w = q + 4; ghost.root.position.set(lerp(a[q], a[w], t), lerp(a[q + 1], a[w + 1], t), lerp(a[q + 2], a[w + 2], t)); ghost.root.rotation.y = a[q + 3] + wrap(a[w + 3] - a[q + 3]) * t; } } }
  comboTick(dt); if (r.mode > 2 && !r.over) special(dt);
  const goal = r.laps * T.L; if (r.mode !== 1) for (const a of rivals) if (!a.fin && !a.remote && a.dist >= goal) a.fin = r.t;
  if (r.net && r.mode === 1) onlineKnock();
  else if (r.mode === 1 && !r.over) { r.elimT -= dt; if (r.elimT < 3 && Math.ceil(r.elimT) !== r.eb && r.elimT > 0) { r.eb = Math.ceil(r.elimT); Sound.beep(0); } if (r.elimT <= 0) { r.elimT = 25; r.eb = 0; const L = rank().filter(a => !a.out), z = L[L.length - 1]; r.out++; z.out = 10 - r.out; z.outN = L.length; if (z === P) finish(L.length); else { say(z.name + ' is out', 1.6); if (L.length === 2) finish(1); } } }
  else if (r.mode !== 1 && !r.over && P.dist >= goal) { P.fin = r.t; finish(rank().indexOf(P) + 1); }
  // wrong way and stuck checks
  const back = Math.cos(wrap(P.yaw - T.at(P.s, 0, e1).yaw)) < -.3 && P.vf > 3; r.wrongT = back ? r.wrongT + dt : 0; $('wrong').hidden = r.wrongT < .6; if (r.wrongT > 3) { reset(); r.wrongT = 0; } r.stuck = Math.abs(P.vf) < 2 && inp.thr && !r.over ? r.stuck + dt : 0; if (r.stuck > 2.5) reset();
  if (r.over && (r.endT -= dt) < 0 && state === 'race') showResults();
}
function finish(place) { const r = race; r.over = true; r.place = place; r.endT = 3.2; P.auto = { me: 1, S: P.S, car: P.car, L: P.S.L, v: P.vf, dist: P.dist, d: P.d, dd: 0, bias: 0, top: P.t.top * .6, acc: P.t.acc, grip: P.t.grip * .7, wait: 0, spin: P.spin, roll: 0 }; r.camA = 0; bank(); if (r.busted) P.auto.top = .5; Sound.siren(0); say(r.mode === 3 ? 'Time is up' : r.mode === 4 ? (r.busted ? 'Busted' : 'You got away') : r.mode === 2 ? 'Time ' + fmt(r.t - r.first || r.t) : place === 1 ? 'You win' : r.mode === 1 ? 'Knocked out' : 'Finished ' + ord(place), 3); $('wrong').hidden = true; if (place === 1) Sound.coin(); }
const ord = n => n + (['th', 'st', 'nd', 'rd'][n] || 'th');
function showResults() {
  state = 'results'; Sound.quiet(); $('hud').hidden = true; $('pause').hidden = true; $('rnext').textContent = race.net ? 'Back to room' : ev ? 'Career' : 'Next city'; $('ragain').hidden = !!race.net; $('rmenu').textContent = race.net ? 'Leave room' : 'Menu'; if (race.net) { Net.set({ inn: 0 }); race.tabT = 0; } const r = race, m = r.mode, L = rank(), avg = P.dist / r.t, tab = $('rtab'); tab.textContent = ''; let pay = 0, note = '';
  const row = (c, me) => { const t = document.createElement('tr'); if (me) t.className = 'me'; for (const q of c) { const d = document.createElement('td'); d.textContent = q; t.append(d); } tab.append(t); };
  if (m === 3) { row(['', 'Style score', Math.round(r.style).toLocaleString('en-US')], 1); row(['', 'Best combo', Math.round(r.best).toLocaleString('en-US')]); $('rtitle').textContent = 'Drift trial'; pay = Math.min(2400, r.style * .12); }
  else if (m === 4) { row(['', 'Time on the run', Math.min(90, r.t).toFixed(1) + ' s'], 1); row(['', 'Closest call', Math.round(Math.min(1, r.heatMax) * 100) + '%']); row(['', 'Patrol cars wrecked', r.wrecks || 0]); $('rtitle').textContent = r.busted ? 'Busted in ' + city.name : 'Escaped in ' + city.name; pay = r.busted ? r.t * 4 : 1700; if (!r.busted) count('escape', 1); }
  else if (m === 2) { const b = Math.min(...P.laps); P.laps.forEach((t, i) => row([i + 1, 'Lap ' + (i + 1), fmt(t)], t === b)); $('rtitle').textContent = 'Best lap ' + fmt(b); pay = 300 + P.laps.length * 100; note = 'City best ' + fmt(save.best[city.id]); }
  else { L.forEach((a, i) => row([i + 1, a.name + ', ' + a.S.name, r.net ? netStatus(a) : m === 1 ? (a.out ? 'Out' : 'Survived') : fmt(a.fin || r.t + (r.laps * T.L - a.dist) / Math.max(20, (a.dist / r.t)))], a === P)); $('rtitle').textContent = r.place === 1 ? 'You win in ' + city.name : ord(r.place) + ' in ' + city.name; const cls = 1.5; pay = [1500, 900, 600, 400, 300, 200][clamp(r.place, 1, 6) - 1] * cls * [.7, 1, 1.5][r.level] * (m === 1 ? 1 : .55 + r.laps * .15); note = r.bestLap ? 'Your best lap ' + fmt(r.bestLap) : ''; if (r.place === 1) { save.wins[city.id] = (save.wins[city.id] || 0) + 1; count('win', 1); } }
  if (m !== 3) pay += Math.min(1200, r.style * .06); count('style', r.style); let st = -1; if (r.ev) { st = starsFor(r); const k = r.ev.id, old = save.stars[k] || 0; if (st > old) { pay += (st - old) * 500 * (1 + r.ev.ci * .4); save.stars[k] = st; } }
  $('rstars').hidden = st < 0; if (st >= 0) { $('rstars').innerHTML = starRow(st); note = st === 3 ? 'Three stars' : 'Next star: ' + r.ev.goals[st]; } else if (r.style > 200 && m !== 3) note += (note ? '. ' : '') + 'Style ' + Math.round(r.style).toLocaleString('en-US');
  pay = Math.round(pay / 10) * 10; save.cash += pay; store(); $('rnote').textContent = note; $('rpay').textContent = 'Prize ' + money(pay); $('results').hidden = false; Sound.coin();
}

// ---------- camera ----------
const cp = new THREE.Vector3(), cl = new THREE.Vector3(); let cy = 0, cf = 62, camN = {};
function camInit() { cy = P.yaw; const e = T.at(P.dist, 0, {}); cp.set(P.x - Math.sin(cy) * 7, e.y + 2.7, P.z - Math.cos(cy) * 7); cf = 62; }
function nextCam() { save.cam = (save.cam + 1) % 3; store(); }
function chase(dt) {
  if (race.intro > 0) { const u = 1 - race.intro / 3.4, q = u * u * (3 - 2 * u), e = T.at(lerp(P.dist + 105, P.dist + 6.5, q), lerp(-T.hw * .6, 3.4, q), {}); cam.position.set(e.x, e.y + lerp(15, 1.3, Math.sqrt(q)), e.z); cam.lookAt(P.x, P.y + .8, P.z); cam.fov = fovFor(52); cam.updateProjectionMatrix(); return; }
  const p = P, v = Math.hypot(p.vx, p.vz), u = clamp(v / 85, 0, 1.2), mv = v > 5 ? Math.atan2(p.vx, p.vz) : p.yaw; const portrait = VW < VH;
  if (race.over) { race.camA += dt * .5; const a = p.yaw + Math.PI * .8 + race.camA; cp.lerp(cl.set(p.x + Math.sin(a) * 7, p.y + 2, p.z + Math.cos(a) * 7), Math.min(1, dt * 3)); cam.position.copy(cp); cam.lookAt(p.x, p.y + .7, p.z); cam.fov = fovFor(55); cam.updateProjectionMatrix(); return; }
  cy += wrap(p.yaw + wrap(mv - p.yaw) * .45 - cy) * Math.min(1, dt * 7.5); const mode = save.cam, fx = Math.sin(cy), fz = Math.cos(cy); let fov;
  if (mode === 2) { const a = Math.sin(p.yaw), b = Math.cos(p.yaw); cam.position.set(p.x + a * .55, p.y + p.S.h[3][1] + .42, p.z + b * .55); cam.lookAt(p.x + a * 20, p.y + .9 + T.at(p.s, 0, e1).pitch * 20, p.z + b * 20); fov = 66 + u * 12; }
  else { const D = (mode ? 7.8 : 5.7) + (portrait ? .7 : 0) + u * .9 - (p.boost ? -.5 : 0), H = mode ? 3.3 : 2.05; cp.set(p.x - fx * D, p.y + H, p.z - fz * D); T.near(cp.x, cp.z, p.i, 10, camN); const lim = T.lim + 1.1, o = Math.abs(camN.d) - lim; if (o > 0) { const s = Math.sign(camN.d); cp.x += T.tz[camN.i] * s * o; cp.z -= T.tx[camN.i] * s * o; } T.at(camN.s, 0, e1); cp.y = Math.max(cp.y * .5 + (e1.y + H) * .5, e1.y + 1.1); cam.position.copy(cp); const ly = T.at(p.s + 9, 0, e1).y; cam.lookAt(p.x + fx * 7, lerp(p.y, ly, .6) + (portrait ? .55 : 1), p.z + fz * 7); fov = 60 + u * 17; }
  cf = lerp(cf, fov + (p.boost ? 9 : 0), Math.min(1, dt * 4)); cam.fov = fovFor(cf); race.shake = Math.max(0, race.shake - dt * 2.2); const sh = calm ? 0 : race.shake * .22 + (p.boost ? .02 : 0) + u * u * .008; cam.position.x += (Math.random() - .5) * sh; cam.position.y += (Math.random() - .5) * sh; cam.rotateZ(clamp(p.yr * u * -.035, -.05, .05)); cam.updateProjectionMatrix();
}
function showroom(dt) { const p = P, g = state === 'garage', a = p.yaw + (calm ? .7 : g ? time * .28 : Math.sin(time * .16) * .85 + .15), D = (g ? 5.9 : 6.6) * (VW < VH ? (g ? 1.3 : 1.08) : 1); cam.position.set(p.x + Math.sin(a) * D, p.y + (g ? 1.35 : 1.15), p.z + Math.cos(a) * D); cam.lookAt(p.x, p.y + .85, p.z); const land = VW >= VH, pw = Math.min(VW * .46, 430); cam.fov = land ? 46 : 62; cam.updateProjectionMatrix(); if (land) cam.setViewOffset(VW, VH, pw / 2, 0, VW, VH); else cam.setViewOffset(VW, VH, 0, VH * (g ? .235 : .2), VW, VH); }

// ---------- HUD ----------
const mc = $('mini').getContext('2d'); let hudN = 0;
function hud() {
  $('kmh').textContent = Math.round(Math.abs(P.vf) * 3.6); $('nit').firstChild.style.width = P.nitro * 100 + '%'; $('nit').className = P.boost ? 'on' : ''; if (hudN++ % 4) return; const r = race, n = rivals.length + 1;
  const place = rank().indexOf(P) + 1; if (r.mode === 2) $('pos').innerHTML = ''; else if (r.mode > 2) $('pos').innerHTML = Math.ceil(Math.max(0, r.left)) + '<small> s</small>'; else $('pos').innerHTML = place + '<small>/' + (r.mode === 1 ? n - r.out : n) + '</small>';
  const lt = P.lap > 0 ? r.t - r.lapStart : 0, top = r.mode === 2 ? 0 : 66; $('lap').style.marginTop = r.mode === 2 ? '-50px' : ''; if (r.mode > 2) $('lap').innerHTML = r.mode === 3 ? 'Score ' + Math.round(r.style).toLocaleString('en-US') + (r.ev ? '<br>' + r.ev.goals.filter((_, i) => r.style < DRIFT[i])[0] || '' : '') : 'Stay ahead of the police'; else $('lap').innerHTML = (r.mode === 1 ? 'Next out in ' + Math.ceil(r.elimT) + ' s' : 'Lap ' + clamp(P.lap, 1, r.laps) + '/' + r.laps) + '<br>' + fmt(lt) + (save.best[city.id] ? '<br>Best ' + fmt(save.best[city.id]) : '');
  mc.clearRect(0, 0, 248, 248); mc.drawImage(mapImg, 0, 0); const dot = (x, z, c, q) => { const a = mapF(x, z); mc.beginPath(); mc.arc(a[0], a[1], q, 0, 7); mc.fillStyle = c; mc.fill(); mc.lineWidth = 3; mc.strokeStyle = '#111'; mc.stroke(); }; for (const a of rivals) if (!a.out) dot(a.x, a.z, a.cop ? (time * 4 % 1 < .5 ? '#2f6bff' : '#ff2a2a') : '#e02020', 7); for (const a of traffic) if (a.block && a.on) dot(a.x, a.z, '#ff2a2a', 8); if (ghost && ghost.root.visible) dot(ghost.root.position.x, ghost.root.position.z, '#9adfff', 7); dot(P.x, P.z, '#ffc21a', 10);
}

// ---------- menus ----------
const loadUI = (txt, fn) => { $('ltext').textContent = txt; $('load').className = ''; setTimeout(() => { fn(); draw(); setTimeout(() => $('load').className = 'out', 60); }, 60); };
function stage(id) { clearCars(); P = newPlayer(id, -14, 0); }
function cash() { document.querySelectorAll('[data-cash]').forEach(e => e.textContent = money(save.cash)); }
const MODES = ['Race', 'Knockout', 'Time attack', 'Drift trial', 'Police chase'], LEV = ['Easy', 'Normal', 'Hard'];
$('cities').innerHTML = CITIES.map((c, i) => `<button data-i="${i}">${c.name}</button>`).join('');
const outlines = CITIES.map(c => { const t = buildTrack(c), xs = [Math.min(...t.px), Math.max(...t.px)], zs = [Math.min(...t.pz), Math.max(...t.pz)], k = Math.min(92 / (xs[1] - xs[0]), 82 / (zs[1] - zs[0])), f = i => ((t.px[i] - (xs[0] + xs[1]) / 2) * k + 50).toFixed(1) + ' ' + ((t.pz[i] - (zs[0] + zs[1]) / 2) * k + 45).toFixed(1); let d = 'M' + f(0); for (let i = 4; i < t.N; i += 4) d += 'L' + f(i); const [sx, sz] = f(0).split(' '); return { svg: `<path d="${d}Z" fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round"/><circle cx="${sx}" cy="${sz}" r="6" fill="#ffc21a" stroke="#111" stroke-width="2"/>`, km: (t.L / 1000).toFixed(1) }; });
function home() {
  const c = CITIES[save.city]; document.documentElement.style.setProperty('--sign', c.sign); $('cname').textContent = c.name; $('cinfo').textContent = c.time + ', ' + outlines[save.city].km + ' km. ' + c.road; $('cbest').textContent = save.best[c.id] ? 'Best lap ' + fmt(save.best[c.id]) : 'No lap set yet'; $('cmap').innerHTML = outlines[save.city].svg;
  for (const b of $('cities').children) { const on = +b.dataset.i === save.city; b.setAttribute('aria-pressed', on); if (on) $('cities').scrollLeft = b.offsetLeft - $('cities').offsetLeft - $('cities').clientWidth / 2 + b.offsetWidth / 2; }
  const o = (id, a, b) => $(id).innerHTML = `<small>${a}</small>${b}`; o('omode', 'Mode', MODES[save.mode]); o('olaps', 'Laps', save.mode === 1 ? 'Until last' : save.mode === 3 ? '75 s' : save.mode === 4 ? '90 s' : save.laps); o('olevel', 'Rivals', save.mode === 2 ? 'Ghost' : save.mode === 3 ? 'None' : LEV[save.level]); o('otraf', 'Traffic', save.mode === 2 || save.mode === 3 ? 'None' : save.traffic ? 'On' : 'Off'); o('osky', 'Sky', SKIES[save.sky]); cash();
}
function show(s) { state = s; $('home').hidden = s !== 'home'; $('garage').hidden = s !== 'garage'; $('online').hidden = s !== 'online'; $('career').hidden = s !== 'career'; $('hud').hidden = s !== 'race'; $('pause').hidden = $('results').hidden = true; if (s !== 'race') Sound.quiet(); }
function goHome() { ev = null; show('home'); if (cityId !== save.city || skyId !== save.sky) loadUI('Driving to ' + CITIES[save.city].name, () => { loadCity(save.city); stage(save.car); }); else stage(save.car); race = null; home(); Sound.city(CITIES[save.city].id); }
function pickCity(d, abs) { if (!$('load').className) return; const n = abs === undefined ? (save.city + d + CITIES.length) % CITIES.length : abs; if (n === save.city) return; save.city = n; store(); Sound.click(); goHome(); }
$('cprev').onclick = () => pickCity(-1); $('cnext').onclick = () => pickCity(1); $('cities').onclick = e => { const b = e.target.closest('button'); if (b) pickCity(0, +b.dataset.i); };
const opt = (id, f) => $(id).onclick = () => { f(); store(); Sound.click(); home(); }; opt('omode', () => save.mode = (save.mode + 1) % 5); opt('olaps', () => { if (save.mode !== 1 && save.mode < 3) save.laps = { 1: 2, 2: 3, 3: 5, 5: 1 }[save.laps] || 3; }); opt('olevel', () => { if (save.mode !== 2) save.level = (save.level + 1) % 3; }); $('osky').onclick = () => { if (!$('load').className) return; save.sky = (save.sky + 1) % SKIES.length; store(); Sound.click(); goHome(); }; opt('otraf', () => { if (save.mode !== 2) save.traffic = save.traffic ? 0 : 1; });
const gsheet = () => { const g = save.gfx; $('gq').textContent = ['Low', 'Medium', 'High'][g.q]; for (const b of document.querySelectorAll('[data-g]')) { const on = !!g[b.dataset.g]; b.setAttribute('aria-pressed', on); b.disabled = g.q === 0 && !/coat|wetAll/.test(b.dataset.g); } document.querySelector('[data-snd]').setAttribute('aria-pressed', !!save.sound); document.querySelector('[data-mus]').setAttribute('aria-pressed', !!save.music); };
$('bset').onclick = () => { Sound.click(); gsheet(); $('settings').hidden = false; }; let rebuild = false; $('gclose').onclick = () => { $('settings').hidden = true; if (rebuild) { rebuild = false; loadUI('Driving to ' + city.name, () => { loadCity(cityId, true, skyId); stage(save.car); }); } };
$('gqual').onclick = () => { save.gfx.q = (save.gfx.q + 1) % 3; cut = 0; prScale = 1; save.cut = 0; Pace.lock = 0; Pace.futile = 0; Pace.reset(); setPr(); applyGfx(); rebuild = true; store(); gsheet(); };
document.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const k = b.dataset.g; save.gfx[k] = save.gfx[k] ? 0 : 1; cut = 0; save.cut = 0; Pace.lock = 0; Pace.futile = 0; Pace.reset(); if (k === 'wetAll') { GFX.wet.value = wetNow(); W.road.envMapIntensity = lerp(.5, 1, wetNow()); } applyGfx(); store(); Sound.click(); gsheet(); });
const snd = () => Sound.set(!!save.sound, !!save.music); document.querySelector('[data-snd]').onclick = () => { save.sound ^= 1; store(); snd(); gsheet(); }; document.querySelector('[data-mus]').onclick = () => { save.music ^= 1; store(); snd(); gsheet(); };
const startRace = again => { show('race'); cam.clearViewOffset(); buildRace(null, again === true); }; $('brace').onclick = () => { Sound.click(); startRace(); };
function setPause(on) { if (race && race.net && state === 'race') { $('prestart').hidden = true; $('pquit').textContent = 'Leave room'; $('pause').hidden = !on; return; } $('prestart').hidden = false; $('pquit').textContent = 'Quit to city menu'; if (on && state !== 'race') return; state = on ? 'pause' : 'race'; $('pause').hidden = !on; if (on) Sound.quiet(); }
$('bpause').onclick = () => setPause(true); $('bcam').onclick = () => { nextCam(); Sound.click(); }; $('presume').onclick = () => setPause(false); $('prestart').onclick = () => startRace(true); $('pquit').onclick = () => leaveRoom(); $('ragain').onclick = () => startRace(true); $('rmenu').onclick = () => leaveRoom();
$('rnext').onclick = () => { if (race && race.net) { toRoom(); return; } if (ev) { openCareer(); return; } save.city = (save.city + 1) % CITIES.length; store(); home(); show('race'); $('hud').hidden = true; state = 'load'; loadUI('Driving to ' + CITIES[save.city].name, () => { loadCity(save.city); startRace(); }); };
document.addEventListener('visibilitychange', () => { if (Net.inRoom) { Net.set({ away: document.hidden ? 1 : 0 }); if (race && race.net) return; } if (document.hidden && state === 'race') setPause(true); });
// ---------- career, police, style and daily challenges ----------
const GLOWS = [null, '#19c8ff', '#ff2f6e', '#5dff5a', '#ffb01f', '#b56bff'];
function underglow(car, i) { if (!GLOWS[i]) return; const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowT, color: new THREE.Color(GLOWS[i]).multiplyScalar(1 + city.night * 1.6), transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); m.scale.set(car.spec.W * 4.4, 1, car.spec.L * 1.7); m.position.y = .05; m.renderOrder = 2; car.root.add(m); }
const BOSSES = [['Kaptan', 'falke', 3], ['Miss Neon', 'comet', 8], ['Big Sal', 'brawler', 2], ['Le Duc', 'hayate', 7], ['Falcon', 'zephyr', 4], ['Foguete', 'tanuki', 6]], DRIFT = [1500, 4000, 8000], NEED = [0, 4, 10, 17, 25, 34];
const EVENTS = CITIES.map((c, ci) => {
  const lv = .7 + ci * .032, place = ['Finish on the podium', 'Finish 2nd or better', 'Win'], T3 = { drift: { mode: 3, name: 'Drift trial', goals: DRIFT.map(d => 'Score ' + d.toLocaleString('en-US')) }, cops: { mode: 4, name: 'Police chase', goals: ['Get away', 'Get away below 80% heat', 'Get away below 45% heat'] }, knock: { mode: 1, name: 'Knockout', goals: ['Last to the final 3', 'Last to the final 2', 'Win'] } };
  const two = ['drift', 'cops', 'knock', 'cops', 'drift', 'knock'][ci], three = ['cops', 'knock', 'drift', 'knock', 'cops', 'drift'][ci];
  return [{ mode: 0, name: 'Street race', goals: place, sky: 0 }, { ...T3[two], sky: [2, 0, 1, 0, 3, 0][ci] }, { ...T3[three], sky: [3, 4, 2, 4, 0, 2][ci] }, { mode: 0, boss: 1, name: 'Boss duel: ' + BOSSES[ci][0], goals: ['Finish the duel', 'Finish within 3 s', 'Beat ' + BOSSES[ci][0]], sky: [0, 3, 3, 3, 2, 3][ci] }].map((e, k) => ({ laps: 2, lv: e.boss ? .8 + ci * .028 : lv, ci, id: c.id + '-' + k, ...e }));
});
const total = () => EVENTS.flat().reduce((s, e) => s + (save.stars[e.id] || 0), 0), starRow = n => [0, 1, 2].map(i => `<svg viewBox="0 0 24 24" class="${i < n ? 'on' : ''}"><path d="M12 2.6l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.6l-5.9 3.2 1.2-6.6L2.500 9.600l6.600-.9z"/></svg>`).join('');
function starsFor(r) { if (r.mode === 3) return DRIFT.filter(d => r.style >= d).length; if (r.mode === 4) return r.busted ? 0 : r.heatMax < .45 ? 3 : r.heatMax < .8 ? 2 : 1; if (r.ev.boss) { if (r.place === 1) return 3; const b = rivals[0]; return b.fin && P.fin - b.fin < 3 ? 2 : 1; } return Math.max(0, 4 - r.place); }
function openCareer() { show('career'); ev = null; race = null; if (P && P.car) stage(save.car); drawCareer(); cash(); }
function startEvent(e) { ev = e; save.city = e.ci; store(); Sound.click(); show('race'); $('hud').hidden = true; state = 'load'; home(); loadUI(e.name + ', ' + CITIES[e.ci].name, () => { loadCity(e.ci, false, e.sky); startRace(); }); }
function drawCareer() {
  daily(); const b = $('clist'), mk = (t, x, c) => { const e = document.createElement(t); if (x !== undefined) e.textContent = x; if (c) e.className = c; return e; }, tot = total(); b.textContent = ''; $('ctotal').textContent = tot + ' of 72 stars';
  const d = mk('div', undefined, 'day'); d.append(mk('h3', 'Today, $1,200 each')); for (const q of save.day.c) { const p = mk('div', undefined, q[3] ? 'done' : ''), i = mk('i'); i.style.width = Math.min(100, q[2] / q[1] * 100) + '%'; p.append(i, mk('span', DAILY[q[0]]), mk('b', q[3] ? 'Done' : Math.floor(q[2]) + '/' + q[1])); d.append(p); } b.append(d);
  let scrollTo = null; EVENTS.forEach((L, ci) => { const open = tot >= NEED[ci], C = CITIES[ci], s = mk('div', undefined, 'cc' + (open ? '' : ' lock')), h = mk('h3', C.name); s.style.setProperty('--c', C.sign); h.append(mk('span', open ? L.reduce((q, e) => q + (save.stars[e.id] || 0), 0) + '/12' : 'Unlocks at ' + NEED[ci] + ' stars')); s.append(h); if (open) for (const e of L) { const t = mk('button'), n = save.stars[e.id] || 0, z = mk('span', undefined, 'stars'); z.innerHTML = starRow(n); const w = mk('div'); w.append(mk('b', e.name), mk('small', n === 3 ? 'Complete' : e.goals[n])); t.append(w, z); t.onclick = () => startEvent(e); s.append(t); if (n < 3 && !scrollTo) scrollTo = s; } b.append(s); });
}
$('bcar').onclick = () => { Sound.click(); openCareer(); }; $('cback').onclick = () => { Sound.click(); goHome(); };
// three small goals a day, the same all day
const DAILY = { near: 'Near misses', take: 'Takedowns', drift: 'Seconds drifting', win: 'Race wins', style: 'Style points', escape: 'Police escapes' };
function daily() { const n = new Date(), k = n.getFullYear() + '-' + (n.getMonth() + 1) + '-' + n.getDate(); if (save.day && save.day.k === k) { for (const q of save.day.c) if (!DAILY[q[0]]) { const t = Object.keys(DAILY).find(x => !save.day.c.some(y => y[0] === x)); q[0] = t; q[1] = { near: 12, take: 4, drift: 30, win: 2 }[t] || 2; if (!q[3]) q[2] = 0; } return; } const R = rng(n.getFullYear() * 400 + n.getMonth() * 31 + n.getDate()), G = { near: 12, take: 4, drift: 30, win: 2, style: 12000, escape: 1 }, a = Object.keys(G), c = []; while (c.length < 3) { const q = a.splice(R() * a.length | 0, 1)[0]; c.push([q, G[q], 0, 0]); } save.day = { k, c }; store(); }
function count(t, n) { daily(); for (const q of save.day.c) if (q[0] === t && !q[3]) { q[2] += n; if (q[2] >= q[1]) { q[3] = 1; save.cash += 1200; Sound.coin(); say('Daily goal done: $1,200', 2); store(); } } }
// style: chain moves within a few seconds to raise the multiplier; hard crashes lose the chain
const mult = c => Math.min(8, 1 + (c.n >> 1));
function addStyle(name, pts) { const c = race.combo; if (race.over) return; c.pts += pts; c.n++; c.t = 2.6; c.name = name; Sound.up(c.n); drawCombo(); }
function driftStyle(dt) { const c = race.combo; if (race.over) return; c.pts += Math.abs(P.slip) * P.vf * dt * 13; c.t = race.mode === 3 ? 4.2 : 2.4; c.name = 'Drift'; count('drift', dt); }
function drawCombo() { const c = race.combo, e = $('combo'); if (c.pts < 40) { e.className = ''; return; } e.className = 'on'; e.children[0].textContent = Math.round(c.pts).toLocaleString('en-US') + (mult(c) > 1 ? ' x' + mult(c) : ''); e.children[1].textContent = c.name; e.children[2].style.width = clamp(c.t / (race.mode === 3 ? 4.2 : 2.6), 0, 1) * 100 + '%'; }
function bank() { const c = race.combo, v = c.pts * mult(c); race.style += v; race.best = Math.max(race.best, v); c.pts = 0; c.n = 0; c.t = 0; $('combo').className = ''; }
function loseCombo() { const c = race.combo; if (c.pts > 150) say('Combo lost', 1); c.pts = 0; c.n = 0; c.t = 0; $('combo').className = ''; }
function comboTick(dt) { const c = race.combo; if (c.pts <= 0) return; c.t -= dt; if (c.t <= 0) bank(); else drawCombo(); }
function takedown(b, sd) { if (b.traffic || b.human || race.net || b.wreck > 0) return; b.wreck = 2; b.sw = sd * (6 + Math.random() * 3); b.spinY = 0; race.slow = .5; race.wrecks = (race.wrecks || 0) + 1; count('take', 1); addStyle(b.cop ? 'Patrol car wrecked' : 'Takedown: ' + b.name, 600); P.nitro = Math.min(1, P.nitro + .25); if (b.cop) race.heat = Math.max(0, race.heat - .15); for (let i = 0; i < 24; i++) FX.add(b.x, b.y + .6, b.z, (Math.random() - .5) * 14, 2 + Math.random() * 6, (Math.random() - .5) * 14, .5 + Math.random() * .4, .13, .04, 1, .7, .25, 1, 12); }
// police
function flash(a) { const k = Math.floor(time * 7 + (a.fl || 0)) % 2; if (a.car.bar) { a.car.bar[0].material.color.set('#ff1414').multiplyScalar(k ? 9 : .15); a.car.bar[1].material.color.set('#1a52ff').multiplyScalar(k ? .15 : 10); } }
function spawnCop(dist, d) { const car = makeCar(COP, '#12161f'); carsGroup.add(car.root); nightLights(car); rivals.push({ cop: 1, name: 'Patrol', car, S: COP, L: COP.L, v: Math.max(0, P ? P.vf : 0), dist, d, dd: 0, spin: 0, roll: 0, i: 0, wait: 0, fl: Math.random() * 2, ph: Math.random() * 6 }); }
function copStep(a, dt) {
  flash(a); if (!race.go || race.t < .6) { placeRival(a, dt); return; } const gap = P.dist - a.dist, i = Math.floor(((a.dist % T.L) + T.L) % T.L / T.ds) % T.N; if (gap > 170) { a.dist = P.dist - 75; a.d = -P.d; a.v = P.vf; } if (gap < -60) a.dist = P.dist - 40;
  let v = gap > 0 ? P.vf + clamp(gap * .45, 2, 20) : P.vf - 7; for (let k = 0; k < 24; k += 2) { const q = Math.abs(T.lk[(i + k) % T.N]); if (q > .002) v = Math.min(v, Math.sqrt(38 / q + 40 * k * T.ds)); } v = clamp(v, 0, P.t.top * 1.12); if (race.over && race.busted) v = Math.min(v, Math.max(0, gap - 6));
  a.v += clamp(v - a.v, -26 * dt, 17 * dt); let td = Math.abs(gap) < 28 ? P.d + Math.sin(time * 1.1 + a.ph) * (Math.abs(gap) < 7 ? .4 : 2.6) : T.line[i]; for (const o of rivals) if (o !== a && Math.abs(o.dist - a.dist) < 6 && Math.abs(o.d - a.d) < 2.2) td += a.d > o.d ? 2 : -2; for (const o of traffic) if (!o.block || o.on) { const g = o.dist - a.dist; if (g > 0 && g < 22 && Math.abs(o.d - a.d) < 2.8) td = o.d + (a.d > o.d ? 3.4 : -3.4); }
  td = clamp(td, -T.hw + .6, T.hw - .6); const w = clamp((td - a.d) * 2.2, -8, 8); a.dd += clamp(w - a.dd, -24 * dt, 24 * dt); a.d += a.dd * dt; a.dist += a.v * dt; a.brk = v < a.v - 2; placeRival(a, dt);
}
function special(dt) { // drift trial clock and police heat
  const r = race; r.left -= dt; if (r.mode === 3) { if (r.left <= 0) { bank(); finish(1); } return; }
  let near = 0, close = 1e9; for (const a of rivals) { const g = Math.abs(P.dist - a.dist); close = Math.min(close, g); if (g < 9 && !(a.wreck > 0)) near++; } r.heat = clamp(r.heat + (P.vf < 13 && near ? near * .15 : -.035) * dt, 0, 1); r.heatMax = Math.max(r.heatMax, r.heat); $('heat').lastElementChild.firstElementChild.style.width = r.heat * 100 + '%'; Sound.siren(clamp(1.2 - close / 70, .15, 1));
  const want = r.t > 55 ? 4 : r.t > 24 ? 3 : 2; if (rivals.length < want) { spawnCop(P.dist - 80, 0); say('More police on the way', 1.4); }
  r.blockT -= dt; const B = traffic.filter(a => a.block); if (B[0] && B[0].on && P.dist - B[0].dist > 25) for (const b of B) { b.on = 0; b.car.root.visible = false; } if (r.blockT <= 0 && !B[0].on) { const s = P.dist + 210, i = Math.floor(((s % T.L) + T.L) % T.L / T.ds) % T.N; if (Math.abs(T.k[i]) < .004) { const side = Math.random() < .5 ? -1 : 1; B.forEach((b, k) => { b.on = 1; b.car.root.visible = true; b.v = b.push = 0; b.seen = 0; b.dist = s + k * 1.2; b.d = side * (T.hw - 2.7 - k * 5.1); placeRival(b, .016); }); r.blockT = 17; say('Roadblock ahead, keep ' + (side > 0 ? 'left' : 'right'), 2); } else r.blockT = .4; }
  if (r.heat >= 1) { r.busted = 1; finish(6); } else if (r.left <= 0) finish(1);
}
function introText() { say(race.ev ? race.ev.name : city.name, 3.2); }
function endIntro() { race.intro = 0; $('msg').className = ''; $('lights').hidden = false; camInit(); if (!save.seenTips) { save.seenTips = 1; store(); say(touch ? 'Drift and dodge traffic to fill your nitro' : 'Space drifts, Shift is nitro', 3); } }
addEventListener('pointerdown', () => { if (state === 'race' && race && race.intro > 0 && race.intro < 3) endIntro(); }); addEventListener('keydown', () => { if (state === 'race' && race && race.intro > 0 && race.intro < 3) endIntro(); });
// garage
$('gglow').innerHTML = GLOWS.map((c, i) => `<button data-u="${i}" style="background:${c || '#15161a'}" aria-label="${c ? 'Underglow ' + i : 'No underglow'}"></button>`).join('');
$('gglow').onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.u; if (i && !save.glowOwned) { if (save.cash < 2500) return; save.cash -= 2500; save.glowOwned = 1; Sound.coin(); } save.glow = i; store(); stage(CARS[garageSel].id); garage(); Sound.click(); };
$('gpaint').innerHTML = PAINTS.map((c, i) => `<button data-p="${i}" style="background:${c}" aria-label="Paint ${i + 1}"></button>`).join('');
function garage() {
  const S = CARS[garageSel], own = save.owned[S.id]; $('gname').textContent = S.name; $('gkind').textContent = S.kind; $('gcount').textContent = CARS.filter(c => save.owned[c.id]).length + ' of ' + CARS.length + ' unlocked. Every car drives the same.';
  const g = $('gcars'); g.textContent = ''; CARS.forEach((c, i) => { const b = document.createElement('button'), m = document.createElement('small'); b.append(c.name, m); m.textContent = save.owned[c.id] ? (c.id === save.car ? 'Driving' : 'Unlocked') : money(c.price); b.setAttribute('aria-pressed', i === garageSel); b.onclick = () => pickCar(i - garageSel); g.append(b); if (i === garageSel) requestAnimationFrame(() => g.scrollLeft = b.offsetLeft - g.offsetLeft - g.clientWidth / 2 + b.offsetWidth / 2); });
  for (const b of $('gpaint').children) { b.disabled = !own; b.style.opacity = own ? 1 : .35; b.setAttribute('aria-pressed', !!own && own.p === +b.dataset.p); }
  $('glab').textContent = save.glowOwned ? 'Glow' : 'Glow, $2,500'; for (const b of $('gglow').children) { b.setAttribute('aria-pressed', +b.dataset.u === save.glow); b.style.opacity = save.glowOwned || save.cash >= 2500 || b.dataset.u === '0' ? 1 : .35; }
  const b = $('gbuy'); if (own) { b.className = 'big go'; b.textContent = 'Drive this'; b.disabled = false; } else { b.className = save.cash >= S.price ? 'big buy' : 'big'; b.textContent = (save.cash >= S.price ? 'Unlock ' : 'Costs ') + money(S.price); b.disabled = save.cash < S.price; } cash();
}
function pickCar(d) { garageSel = (garageSel + d + CARS.length) % CARS.length; stage(CARS[garageSel].id); garage(); Sound.click(); }
$('bgar').onclick = () => { garageSel = CARS.indexOf(spec(save.car)); show('garage'); stage(save.car); garage(); Sound.click(); }; $('gback').onclick = () => { Sound.click(); goHome(); }; $('gprev').onclick = () => pickCar(-1); $('gnext').onclick = () => pickCar(1);
$('gpaint').onclick = e => { const b = e.target.closest('button'), S = CARS[garageSel]; if (!b || !save.owned[S.id]) return; save.owned[S.id].p = +b.dataset.p; store(); P.car.paint.color.set(PAINTS[+b.dataset.p]); garage(); Sound.click(); };
$('gbuy').onclick = () => { const S = CARS[garageSel]; if (!save.owned[S.id]) { if (save.cash < S.price) return; save.cash -= S.price; save.owned[S.id] = { p: SHOW[garageSel] }; save.car = S.id; store(); garage(); Sound.coin(); return; } save.car = S.id; store(); goHome(); };

// ---------- online ----------
const hostBots = () => rivals.filter(r => r.bot !== undefined);
const LET = 'ABCDEFGHJKLMNPRSTUVWXYZ', pid = () => { const m = Net.me(); return m ? m.id : ''; };
if (!save.nick) save.nick = 'Racer ' + (10 + Math.random() * 89 | 0);
const leadHuman = () => { let m = P.dist; for (const r of rivals) if (r.human && !r.hide && !r.out && r.dist > m) m = r.dist; return m; };
function tag(name) { const [c, x] = cnv(256, 64); x.font = '800 34px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; const w = Math.min(240, x.measureText(name).width + 30); x.fillStyle = 'rgba(16,17,20,.78)'; x.fillRect(128 - w / 2, 8, w, 48); x.fillStyle = '#fff'; x.fillText(name, 128, 35, 220); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(c, false), transparent: true, depthWrite: false, fog: false })); s.scale.set(2.6, .65, 1); s.position.y = 2.15; s.renderOrder = 6; return s; }
function onlineGrid(net, slot) {
  const L = Net.people(), id = pid(), base = STATS; let k = 0;
  net.grid.forEach((g, i) => { const [s, d] = slot(i);
    if (g === id) { P = newPlayer(save.car, s, d); P.id = g; return; }
    let a; if (/^b\d$/.test(g)) { const q = net.bl[+g[1]] || [0, 1, 0]; a = mkBot(CARS[q[0]], q[1], NAMES[q[2]], k++, s, d, base, net.lv); a.bot = +g[1]; a.remote = !Net.isHost(); }
    else { const p = L.find(p => p.id === g); if (!p) return; const S = CARS[p.c], car = makeCar(S, PAINTS[p.p]); carsGroup.add(car.root); nightLights(car); car.root.add(tag(p.n)); underglow(car, p.up[0]); a = { human: 1, remote: true, name: p.n, car, S, L: S.L, v: 0, dist: s, d, dd: 0, spin: 0, roll: 0, i: 0 }; }
    a.id = g; a.rel = 0; rivals.push(a); });
}
function onlineTraffic() { traffic.forEach((a, k) => { a.base = 130 + k * (T.L - 170) / traffic.length; a.dist = a.base; a.cruise = 10 + (k % 3) * 1.2; a.d = a.home; }); }
function placeRemote(a, dt) { T.at(a.dist, a.d, e1); a.i = e1.i; a.x = e1.x; a.z = e1.z; a.y = e1.y; a.yaw = e1.yaw + (a.rel || 0); a.roll = lerp(a.roll, clamp(T.k[e1.i] * a.v * a.v * .0022, -.06, .06), Math.min(1, dt * 5)); setCar(a, e1.x, e1.y + (Math.abs(a.d) > T.hw ? .17 : 0), e1.z, a.yaw, e1.pitch, a.roll, -T.k[e1.i] * 3, dt, a.v, a.f & 4); if (a.f & 1) for (const s of [-.45, .45]) { const fx = Math.sin(a.yaw), fz = Math.cos(a.yaw); FX.add(a.x - fx * a.S.L * .53 - fz * s, a.y + .36, a.z - fz * a.S.L * .53 + fx * s, fx * (a.v - 7), 0, fz * (a.v - 7), .12, .5, .1, .4, .75, 1, .95); } }
// remote cars: move on at the last known speed, and ease toward where the sender says it is now
function remoteStep(a, dt) {
  let s = null; if (a.human) { const p = Net.people().find(q => q.id === a.id); if (!p) { if (!a.gone) { a.gone = 1; if (!a.fin && !a.out) { a.out = 20; say(a.name + ' left', 1.4); } } } else if (p.s && p.s.rid === race.rid) s = p.s; } else { const h = Net.host(); if (h && h.inn !== undefined && h.a[a.bot]) s = { ...h.a[a.bot], t: h.at, rel: null, f: 0 }; }
  if (s) { if (s.t !== a.lt) { a.lt = s.t; a.got = performance.now(); } if (s.fin && !a.fin) a.fin = s.fin; const stale = race.go && performance.now() - (a.got || 0) > 2500, age = stale ? 0 : clamp(race.t - s.t, 0, .7); a.v = stale ? 0 : s.v; a.f = s.f; const dd = s.rel === null ? s.dd : -Math.sin(s.rel) * s.v, tg = s.dist + s.v * age, td = clamp(s.d + dd * Math.min(age, .25), -T.lim + .7, T.lim - .7); a.dd = dd; if (Math.abs(tg - a.dist) > 45) { a.dist = tg; a.d = td; } else { a.dist += a.v * dt; a.dist += (tg - a.dist) * (1 - Math.exp(-dt * 6)); a.d += (td - a.d) * (1 - Math.exp(-dt * 9)); } const rel = s.rel === null ? -Math.atan2(dd, Math.max(4, a.v)) * .9 : s.rel; a.rel += wrap(rel - a.rel) * (1 - Math.exp(-dt * 10)); a.hide = !!(a.fin || a.out) && stale; } 
  if (a.gone) a.hide = true; a.car.root.visible = !a.hide; if (!a.hide) placeRemote(a, dt);
}
let sentAt = 0; const r2 = (v, k = 100) => Math.round(v * k) / k;
function onlineSend() {
  const now = performance.now(); if (now - sentAt < 62) return; sentAt = now; const p = {}; if (state === 'race') { T.at(P.s, 0, e1); p.s = [race.rid, r2(race.t, 1000), r2(P.dist), r2(P.d), r2(wrap(P.yaw - e1.yaw)), r2(P.vf), (P.boost && !P.auto ? 1 : 0) | (P.drift ? 2 : 0) | (inp.brk ? 4 : 0), r2(P.fin || 0, 1000)]; }
  if (Net.isHost()) { const b = []; for (const a of hostBots()) b[a.bot] = [r2(a.dist), r2(a.d), r2(a.v), r2(a.dd), r2(a.fin || 0, 1000)]; if (b.length) { p.a = Array.from(b, q => q || [0, 0, 0, 0, 0]); p.at = r2(race.t, 1000); } } Net.set(p);
}
function onlineClock() { race.t = Math.max(0, (performance.now() - race.goAt) / 1000); const h = Net.isHost(); for (const a of rivals) if (a.bot !== undefined) a.remote = !h; }
const alive = () => [P, ...rivals].filter(a => !a.out);
function onlineKnock() {
  const r = race, n = Math.floor(r.t / 25), c = Net.cfg; r.elimT = 25 - r.t % 25; r.elimN = r.elimN || 0; if (!r.over && r.elimT < 3 && Math.ceil(r.elimT) !== r.eb) { r.eb = Math.ceil(r.elimT); Sound.beep(0); }
  if (n > r.elimN) { r.elimN = n; r.eb = 0; if (Net.isHost() && c && c.rid === r.rid) { const L = rank().filter(a => !a.out); if (L.length > 1) Net.publish({ out: [...c.out, L[L.length - 1].id] }); } }
  if (c && c.rid === r.rid) for (const id of c.out) { const z = [P, ...rivals].find(a => a.id === id); if (!z || z.out) continue; const place = alive().length; r.out++; z.out = 10 - r.out; if (z === P) { if (!r.over) finish(place); } else if (!r.over) say(z.name + ' is out', 1.6); }
  if (!r.over && r.t > 1 && alive().length === 1 && !P.out) finish(1);
}
function netStatus(a) { if (a.gone && !a.fin) return 'Left'; if (race.mode === 1) return a.out ? 'Out' : alive().length > 1 ? 'Racing' : 'Survived'; return a.fin ? fmt(a.fin) : 'Racing'; }
function onlineBackground(dt) { // keep the race alive for the others while this player reads the results
  onlineClock(); for (const a of rivals) a.remote ? remoteStep(a, dt) : rivalStep(a, dt); for (const a of traffic) trafficStep(a, dt); contactsBots(); const goal = race.laps * T.L; if (race.mode !== 1) { for (const a of rivals) if (!a.fin && !a.remote && a.dist >= goal) a.fin = race.t; } else onlineKnock(); onlineSend();
  if ((race.tabT -= dt) < 0) { race.tabT = .5; const tab = $('rtab'); tab.textContent = ''; rank().forEach((a, i) => { const t = document.createElement('tr'); if (a === P) t.className = 'me'; for (const q of [i + 1, a.name + ', ' + a.S.name, netStatus(a)]) { const d = document.createElement('td'); d.textContent = q; t.append(d); } tab.append(t); }); }
}
function contactsBots() { const L = hostBots().filter(a => !a.remote && !a.out); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], dd = b.d - a.d; if (Math.abs(b.dist - a.dist) < 4.4 && Math.abs(dd) < 1.9) { const s = (Math.sign(dd) || 1) * .04; a.d = clamp(a.d - s, -T.hw, T.hw); b.d = clamp(b.d + s, -T.hw, T.hw); } } }
// room screens
const mineNow = () => { const o = save.owned[save.car]; return { n: save.nick, c: CARS.indexOf(spec(save.car)), p: o.p, up: [save.glow, 0, 0], ld: 0, inn: 0, away: 0 }; };
const note = t => { $('onote').textContent = t; $('onote').hidden = !t; };
let loading = 0, wentAt = 0, seenV = -1, onl = 0;
async function openOnline() { Sound.click(); show('online'); note('Connecting…'); drawRoom(); const ok = await Net.init(); onl = ok ? 1 : -1; if (!Net.inRoom) note(ok ? '' : window.SELF_HOSTED ? 'Could not reach the game server. Reload the page to try again.' : 'Online play is not available in this view. Open the game on claude.ai or in the Claude app, signed in. Friends need an invitation from the Share menu.'); drawRoom(); }
function leaveRoom() { const was = Net.inRoom; Net.leave(); race = null; loading = 0; $('prestart').hidden = false; if (was) { goHome(); show('online'); note(''); drawRoom(); } else goHome(); }
function toRoom() { race = null; Net.set({ inn: 0, s: null, a: null, at: null }); show('online'); stage(save.car); note(''); drawRoom(); }
async function enter(code, create) { if (loading) return; save.nick = ($('nick').value.trim() || save.nick).slice(0, 14); store(); loading = 1; note(create ? 'Opening a room…' : 'Joining ' + code + '…'); try { await Net.join(code, mineNow(), create); if (create) Net.publish({ phase: 'lobby', rid: 0, city: save.city, laps: save.laps, mode: save.mode === 1 ? 1 : 0, sky: save.sky, tr: save.traffic, fair: 1, bots: 1, lv: save.level, base: 0, grid: [], bl: [], out: [] }); note(''); } catch (e) { note(e.message || 'Could not connect. Try again.'); } loading = 0; drawRoom(); }
function startOnline() {
  if (!Net.isHost()) return; const c = Net.cfg, hs = Net.people().filter(p => !p.away).slice(0, 6).map(p => p.id), sh = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }, nb = c.bots ? 6 - hs.length : 0; if (hs.length + nb < 2) { note('Invite a friend or turn bots on first.'); return; }
  const used = Net.people().map(p => p.p), ps = sh(PAINTS.map((_, i) => i).filter(i => !used.includes(i))), nm = sh([0, 1, 2, 3, 4, 5, 6, 7]), pool = CARS.map((_, i) => i); Net.publish({ phase: 'load', rid: 1 + Math.random() * 9e8 | 0, base: CARS.indexOf(spec(save.car)), grid: [...sh([...Array(nb).keys()].map(i => 'b' + i)), ...sh(hs)], bl: [...Array(nb).keys()].map(i => [pool[Math.random() * pool.length | 0], ps[i % ps.length] || 0, nm[i]]), out: [] }); loadAt = performance.now(); netTick();
}
let loadAt = 0;
function netTick() {
  if (!Net.inRoom) { if (state === 'online') drawRoom(); return; } if (Net.dead) { Net.leave(); race = null; goHome(); show('online'); note('The connection to the room was lost.'); drawRoom(); return; }
  const c = Net.cfg, id = pid(); if (!c) { drawRoom(); return; } const L = Net.people(), h = Net.isHost();
  if (h && !L.find(p => p.me).h) Net.publish({}); // took over as host: carry the settings on
  if (c.phase !== 'lobby' && c.grid.includes(id) && loading !== c.rid && (!race || race.rid !== c.rid) && doneRid !== c.rid) { loading = c.rid; const k = c; $('results').hidden = $('pause').hidden = true; show('race'); $('hud').hidden = true; state = 'load'; cam.clearViewOffset(); loadUI('Driving to ' + CITIES[c.city].name, () => { save.city = k.city; home(); loadCity(k.city, false, k.sky); if (!Net.inRoom) { loading = 0; goHome(); return; } buildRace(Net.cfg && Net.cfg.rid === k.rid ? Net.cfg : k); doneRid = k.rid; loading = 0; say('Waiting for players', 99); Net.set({ ld: k.rid, inn: k.rid }); netTick(); }); }
  if (race && race.net && race.rid === c.rid && c.phase === 'go' && !race.goAt) { race.goAt = (wentAt && wentRid === c.rid ? wentAt : performance.now()) + 3400; $('msg').className = ''; msgT = 0; }
  if (c.phase === 'go' && wentRid !== c.rid) { wentRid = c.rid; wentAt = performance.now(); }
  if (h && c.phase === 'load') { if (!loadAt) loadAt = performance.now(); const wait = L.filter(p => c.grid.includes(p.id) && !p.away && p.ld !== c.rid); if (!wait.length || performance.now() - loadAt > 30000) { loadAt = 0; Net.publish({ phase: 'go' }); netTick(); return; } } 
  if (h && c.phase === 'go' && performance.now() - wentAt > 6000 && !L.some(p => p.inn === c.rid && !p.away)) Net.publish({ phase: 'lobby' });
  const ad = h ? JSON.stringify({ code: Net.code, city: c.city, n: L.length, run: c.phase !== 'lobby' ? 1 : 0, name: save.nick }) : ''; if (ad !== lastAd) { lastAd = ad; Net.advertise(ad ? JSON.parse(ad) : null); }
  if (state === 'online') drawRoom();
}
let doneRid = 0, wentRid = 0, lastAd = '';
const el = (t, x, c) => { const e = document.createElement(t); if (x !== undefined) e.textContent = x; if (c) e.className = c; return e; }; let sigO = '';
function drawRoom() {
  const inn = Net.inRoom, c = Net.cfg; $('olob').hidden = inn; $('oroom').hidden = !inn; $('ninv').hidden = !inn || !window.SELF_HOSTED; document.querySelector('[data-l]').hidden = inn; document.querySelector('[data-r]').hidden = !inn; $('ocreate').disabled = $('ojoin').disabled = onl !== 1 || !!loading;
  if (!inn) { lastAd = ''; document.documentElement.style.setProperty('--sign', CITIES[save.city].sign); const L = Net.open(), sig = JSON.stringify(L) + onl; if (sig === sigO) return; sigO = sig; const b = $('olist'); b.textContent = ''; if (!L.length) b.append(el('p', onl === 1 ? 'No open races right now. Create one and share the code.' : '')); for (const o of L) { const t = el('button'); t.append(el('b', CITIES[o.city].name), el('span', o.name + ', ' + o.n + (o.n === 1 ? ' player' : ' players') + (o.run ? ', racing' : ''))); t.onclick = () => enter(o.code, false); b.append(t); } return; }
  sigO = ''; if (!c) return; const L = Net.people(), h = Net.isHost(), ho = Net.host(), C = CITIES[c.city], run = c.phase !== 'lobby'; document.documentElement.style.setProperty('--sign', C.sign); $('rcode').textContent = Net.code; $('rcity').textContent = C.name + ', ' + outlines[c.city].km + ' km'; $('rmap').innerHTML = outlines[c.city].svg;
  const b = $('rlist'); b.textContent = ''; L.forEach((p, i) => { const t = el('div'), s = el('i'); s.style.background = PAINTS[p.p]; t.append(s, el('b', p.n + (p.me ? ' (you)' : '')), el('span', p.away ? 'Away' : run && p.inn === c.rid ? 'Racing' : i > 5 ? 'Waiting' : ho && p.id === ho.id ? 'Host' : CARS[p.c].name)); b.append(t); });
  for (const [id, a, v] of [['ncity', 'City', C.name], ['nmode', 'Mode', MODES[c.mode]], ['nsky', 'Sky', SKIES[c.sky]], ['nlaps', 'Laps', c.mode ? 'Until last' : c.laps], ['nbots', 'Bots', c.bots ? LEV[c.lv] : 'Off'], ['ntraf', 'Traffic', c.tr ? 'On' : 'Off']]) { const e = $(id); e.textContent = ''; e.append(el('small', a), v); e.disabled = !h || run; }
  $('ncar').textContent = spec(save.car).name; const g = $('nstart'); g.disabled = !h || run; g.textContent = run ? 'Race running' : h ? 'Start race' : 'Host starts';
}
$('bonl').onclick = openOnline; $('oback').onclick = () => { save.nick = ($('nick').value.trim() || save.nick).slice(0, 14); store(); goHome(); }; $('nick').value = save.nick; $('nick').onchange = () => { save.nick = ($('nick').value.trim() || save.nick).slice(0, 14); store(); };
$('ocreate').onclick = () => { let c = ''; for (let i = 0; i < 4; i++) c += LET[Math.random() * LET.length | 0]; enter(c, true); };
if (window.SELF_HOSTED) { $('nhelp').textContent = 'Send your friends the invite link. It opens the game and puts them in your room.'; $('ninv').onclick = async () => { const url = location.origin + location.pathname + '?room=' + Net.code; try { if (navigator.share && touch) await navigator.share({ title: 'Backstreet Grand Prix', text: 'Race me, room ' + Net.code, url }); else { await navigator.clipboard.writeText(url); note('Invite link copied.'); } } catch (e) { if (e.name !== 'AbortError') note(url); } }; }
const joinCode = () => { const c = $('ocode').value.toUpperCase().replace(/[^A-Z]/g, ''); if (c.length !== 4) { note('Codes are four letters.'); return; } enter(c, false); }; $('ojoin').onclick = joinCode; $('ocode').onkeydown = e => { if (e.key === 'Enter') joinCode(); };
const hset = (id, f) => $(id).onclick = () => { if (!Net.isHost()) return; Sound.click(); note(''); Net.publish(f(Net.cfg)); drawRoom(); };
hset('ncity', c => ({ city: (c.city + 1) % CITIES.length })); hset('nsky', c => ({ sky: (c.sky + 1) % SKIES.length })); hset('nmode', c => ({ mode: c.mode ? 0 : 1 })); hset('nlaps', c => c.mode ? {} : { laps: { 1: 2, 2: 3, 3: 5, 5: 1 }[c.laps] || 2 }); hset('nbots', c => c.bots ? c.lv < 2 ? { lv: c.lv + 1 } : { bots: 0, lv: 0 } : { bots: 1, lv: 0 }); hset('ntraf', c => ({ tr: c.tr ? 0 : 1 }));
$('nstart').onclick = () => { Sound.click(); startOnline(); }; $('nleave').onclick = () => leaveRoom(); $('ncar').onclick = () => { const own = CARS.filter(q => save.owned[q.id]), i = own.findIndex(q => q.id === save.car); save.car = own[(i + 1) % own.length].id; store(); Sound.click(); if (own.length < 2) note('Buy more cars in the garage to choose here.'); stage(save.car); const { n, c, p, up } = mineNow(); Net.set({ n, c, p, up }); drawRoom(); };
Net.onchange(() => netTick()); setInterval(netTick, 300);

// ---------- main loop ----------
function sim(dt) {
  if (race.intro > 0) { race.intro -= dt; if (race.intro <= 0) endIntro(); }
  readInput(); time += dt; const n = Math.max(1, Math.ceil(dt / .0125)), h = dt / n;
  for (let k = 0; k < n; k++) { if (P.auto) { const a = P.auto; rivalStep(a, h); P.x = a.x; P.z = a.z; P.y = a.y; P.yaw = a.yaw; P.dist = a.dist; P.d = a.d; P.vf = a.v; P.vx = Math.sin(a.yaw) * a.v; P.vz = Math.cos(a.yaw) * a.v; P.i = a.i; P.s = ((a.dist % T.L) + T.L) % T.L; } else drive(h); for (const a of rivals) a.remote ? remoteStep(a, h) : rivalStep(a, h); for (const a of traffic) trafficStep(a, h); if (race.go) contacts(h); rules(h); if (state !== 'race') return; }
  if (race.net) onlineSend(); if (!P.auto) drawPlayer(dt); if (msgT > 0 && (msgT -= dt) <= 0) $('msg').className = ''; Sound.engine(P.rpm, inp.thr, P.auto ? 0 : P.skid || 0, Math.abs(P.vf), P.boost && !P.auto); hud();
}
let cullN = 0, last = 0;
function frame(now) {
  requestAnimationFrame(frame); let dt = Math.min(race && race.net ? .12 : .05, (now - last) / 1000 || .016); const real = now - last; last = now; if (!W || !P || GAME.hold) return;
  step(dt); if (state === 'race' && race && race.go && !race.over) Pace.tick(real);
}
function step(dt) {
  if (race && race.slow > 0 && state === 'race') { race.slow -= dt; dt *= .38; }
  if (state === 'race') { sim(dt); if (state === 'race') chase(dt); } else if (state === 'results' && race && race.net) { time += dt; onlineBackground(dt); } else if (lounge()) { time += dt; T.at(P.dist, 0, e1); drawIdle(e1); showroom(dt); }
  if (state !== 'pause') { FX.step(dt); Rain.step(dt, P.vx || 0, P.vz || 0); for (const u of W.update) u(time); }
  if (cullN++ % 8 === 0) { const near = save.gfx.q === 2 ? 420 : 190, det = cut >= 4 ? .6 : 1; W.refHide = []; for (const m of W.root.children) if (m.userData.cull) { const b = m.userData.cull; m.visible = b.center.distanceTo(cam.position) - b.radius < (m.userData.far * det || city.fog[2]); if (m.visible && (m.userData.far || b.center.distanceTo(cam.position) - b.radius > near)) W.refHide.push(m); if (m.userData.far && W.cones && W.cones.includes(m) && !Post.opt.volume) m.visible = false; } }
  W.sky.position.copy(cam.position); W.ring.position.x = cam.position.x; W.ring.position.z = cam.position.z; const tx = Math.round((P.x + Math.sin(P.yaw) * 26) / 2) * 2, tz = Math.round((P.z + Math.cos(P.yaw) * 26) / 2) * 2, y = P.y || 0; const c = state === 'race' ? [tx, tz] : [P.x, P.z]; sun.target.position.set(c[0], y, c[1]); sun.position.copy(sun.target.position).addScaledVector(W.sunDir, 210); GFX.time.value = time; draw();
}
function drawIdle(e) { P.y = e.y; setCar(P, P.x, e.y, P.z, P.yaw, e.pitch, 0, -.3, 0, 0, 0); const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); spot.position.set(P.x + fx * (P.S.L / 2 + .3), e.y + .9, P.z + fz * (P.S.L / 2 + .3)); spot.target.position.set(P.x + fx * 22, e.y - .6, P.z + fz * 22); }
const GAME = { hold: false, Pace, gfxState: () => [cut, pr, Pace.lock], step, save, startRace, pickCity, inp, get s() { return { P, rivals, traffic, race, T, W, cam, state, scene, renderer }; } }; window.GAME = GAME;
cut = clamp(save.cut | 0, 0, 6); prScale = cut >= 6 ? .8 : cut >= 3 ? .88 : 1; pr = 0; setPr(); applyGfx(); snd(); home(); const boot = () => { if (W) return; loadUI('Driving to ' + CITIES[save.city].name, () => { loadCity(save.city); stage(save.car); Sound.city(city.id); state = 'home'; const rm = window.SELF_HOSTED && (new URLSearchParams(location.search).get('room') || '').toUpperCase().replace(/[^A-Z]/g, ''); if (rm && rm.length === 4) { history.replaceState(null, '', location.pathname); openOnline().then(() => enter(rm, false)); } }); }; if (document.fonts && document.fonts.load) Promise.race([document.fonts.load('800 40px Overpass'), new Promise(r => setTimeout(r, 1500))]).then(boot, boot); else boot(); requestAnimationFrame(frame);
}
