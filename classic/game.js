'use strict';
// Moonlit ruins: a small world drawn entirely in text symbols.
// The 3D scene is lit normally, then redrawn as layers of symbols on a grid fixed to the world.
const CW = 0.072, CH = 0.096, HK = 2.4, WORLD_R = 13.5;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let seed = 11; const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, t) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const lerp = (a, b, k) => a + (b - a) * k;
const TOUCH = matchMedia('(pointer: coarse)').matches;

const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setPixelRatio(1); renderer.autoClear = false;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const EL = 36 * Math.PI / 180, RIGHT = V(1, 0, 0), UP = V(0, Math.cos(EL), -Math.sin(EL)), BACK = V(0, Math.sin(EL), Math.cos(EL));
const mkCam = () => { const c = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 160); c.position.copy(BACK).multiplyScalar(70); c.lookAt(0, 0, 0); return c; };
const envCam = mkCam(), heroCam = mkCam(), viewCam = mkCam(); heroCam.layers.set(1);
const world = new THREE.Scene(), over = new THREE.Scene();

// ---------- lights ----------
const allLayers = l => { l.layers.enableAll(); world.add(l); return l; };
const hemi = allLayers(new THREE.HemisphereLight(0x8e9ac4, 0x1a1c26, 0.85));
const moon = allLayers(new THREE.DirectionalLight(0xaab8e6, 1.2));
moon.castShadow = true; moon.shadow.mapSize.set(TOUCH ? 1024 : 2048, TOUCH ? 1024 : 2048); moon.shadow.bias = -0.0008; moon.shadow.normalBias = 0.03;
Object.assign(moon.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 45 }); world.add(moon.target);
const LAMPS = [V(-1.3, 2.0, -0.5), V(4.6, 2.0, 5.2), V(-6.2, 2.0, 3.0)];
const lamps = LAMPS.map(p => { const l = allLayers(new THREE.PointLight(0xffa04a, 1.9, 7.5, 1.6)); l.position.copy(p); return l; });
const glassL = allLayers(new THREE.PointLight(0xb06ad0, 0.9, 4.5, 1.5)); glassL.position.set(-0.6, 1.8, -3.6);
const heroKey = new THREE.DirectionalLight(0xdfe4ff, 0.55); heroKey.position.set(2, 3, 6); heroKey.layers.set(1); world.add(heroKey);
const slashLt = allLayers(new THREE.PointLight(0xcfe0ff, 0, 5, 1.5));

// ---------- materials: alpha of the cell buffer carries the symbol set ----------
const SETS = { // id: symbols
  soil: '.,:\'`.,;', stone: '=8%=-8=%', pave: 'Q$#@O0qp', wall: '=-_=|=-8', bark: '|!I|1|l!', leaf: '^/\\|*^/|',
  cape: ':;=x%&8@', steel: ':=+o0&8B', leather: ':-=x%#8H', glass: '#%&$#8&%', wood: '()@0o()0', rock: '%8&#%=8%', blade: '|I1I#B8@', skin: ':=o0&8B@' };
const IDS = {}; Object.keys(SETS).forEach((k, i) => IDS[k] = i + 1);
const mats = {};
function mat(set, color, o = {}) {
  const key = set + color + (o.emissive || '') + (o.side || '');
  if (mats[key]) return mats[key];
  const m = new THREE.MeshLambertMaterial({ color, emissive: o.emissive || 0, side: o.side || THREE.FrontSide });
  m.onBeforeCompile = s => { s.uniforms.uId = { value: IDS[set] };
    s.fragmentShader = 'uniform float uId;\n' + s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a = uId/32.0;'); };
  return mats[key] = m;
}
function add(parent, geo, m, x = 0, y = 0, z = 0, layer = 0) {
  const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; o.layers.set(layer); parent.add(o); return o;
}
const node = (parent, x = 0, y = 0, z = 0) => { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); return o; };
const box = (p, w, h, d, m, x, y, z, l) => add(p, new THREE.BoxGeometry(w, h, d), m, x, y, z, l);
const cyl = (p, rt, rb, h, m, x, y, z, l, seg = 10) => add(p, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z, l);
const ball = (p, r, m, x, y, z, l, sx = 1, sy = 1, sz = 1) => { const o = add(p, new THREE.SphereGeometry(r, 12, 9), m, x, y, z, l); o.scale.set(sx, sy, sz); return o; };
const shade = (hex, k) => new THREE.Color(hex).multiplyScalar(k).getHex();

// ---------- ground and paving ----------
const pathX = z => z < -4.2 ? pathX(-4.2) : Math.sin(z * 0.42) * 0.55 - Math.max(0, -z - 1.5) * 0.42 + Math.max(0, z - 8) * 0.22;
add(world, new THREE.PlaneGeometry(90, 90), mat('soil', 0x26382f)).rotation.x = -Math.PI / 2;
const stoneCols = [0x565a78, 0x474e68, 0x5e607c, 0x3b4356];
const pave = (x, z, w, d, turn) => { const b = box(world, w, 0.07, d, mat('pave', stoneCols[Math.floor(rnd(0, 3.99))]), x, rnd(0, .015), z); b.rotation.y = turn + rnd(-.2, .2); b.castShadow = false; };
for (let z = -4.2; z < 14; z += 0.46) for (let k = -2; k <= 2; k++) { if (Math.abs(k) === 2 && rnd() < 0.62) continue; if (rnd() < 0.07) continue;
  pave(pathX(z) + k * 0.4 + rnd(-.08, .08), z + rnd(-.1, .1), rnd(.3, .42), rnd(.32, .46), 0); }
const CROSS_Z = x => 4.6 + Math.sin(x * 0.5) * 0.7;           // a second path running across
for (let x = -12; x < 12; x += 0.46) for (let k = -1; k <= 1; k++) if (Math.abs(x - pathX(4.6)) > 0.9 && rnd() > 0.12)
  pave(x + rnd(-.08, .08), CROSS_Z(x) + k * 0.42 + rnd(-.08, .08), rnd(.32, .46), rnd(.3, .42), 0);

// ---------- ruined chapel ----------
const chapel = node(world, -1.35, 0, -4.6); chapel.rotation.y = 0.42;
const wallCols = [0x76748c, 0x67687e, 0x85829a, 0x5a5c72];
const block = (p, w, h, d, x, y, z) => { const b = box(p, w, h, d, mat('wall', wallCols[Math.floor(rnd(0, 3.99))]), x + rnd(-.02, .02), y, z + rnd(-.04, .04)); return b; };
const archR = 0.95, spring = 1.55;
const inDoor = (x, y) => Math.abs(x) < archR && (y < spring || Math.hypot(Math.abs(x) + 0.35, y - spring) < archR + 0.35);
for (let row = 0; row < 18; row++) {
  const y = 0.13 + row * 0.255;
  for (let x = -4.0 + (row % 2) * 0.27; x < 4.2; x += 0.55) {
    const top = 4.3 - Math.abs(x + 0.3) * 0.42 + Math.sin(x * 2.7) * 0.45; if (y > top) continue;
    if (inDoor(x, y)) continue;
    if (Math.abs(Math.abs(x) - 2.35) < 0.42 && y > 1.1 && y < 3.0 - Math.abs(Math.abs(x) - 2.35) * 1.2) continue; // windows
    block(chapel, 0.52, 0.24, 0.45, x, y, 0);
  }
}
for (const s of [-1, 1]) { // arch ring, buttresses, stained glass
  for (let i = 0; i < 6; i++) block(chapel, 0.26, 0.25, 0.62, s * (archR + 0.08), 0.14 + i * 0.26, 0.06);
  for (let i = 0; i <= 7; i++) { const a = i / 7 * 0.82, R = archR + 0.45; const b = block(chapel, 0.3, 0.27, 0.62, s * (Math.cos(a) * R - 0.35), spring + Math.sin(a) * R, 0.06); b.rotation.z = s * a; }
  for (let i = 0; i < 11; i++) block(chapel, 0.55 - i * 0.022, 0.29, 0.9 - i * 0.05, s * 3.35, 0.15 + i * 0.3, 0.35);
  const glass = [0x9a4ab0, 0x3a86b8, 0xb8486a, 0xc9a040, 0x4aa080];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { const x = s * 2.35 + (i - 1.5) * 0.19, y = 1.2 + j * 0.23; if (y > 3.0 - Math.abs(x - s * 2.35) * 1.2) continue;
    const c = glass[Math.floor(rnd(0, 4.99))]; box(chapel, 0.17, 0.2, 0.05, mat('glass', shade(c, 0.6), { emissive: shade(c, 0.45) }), x, y, -0.12); }
}
for (let i = 0; i < 3; i++) box(world, 2.3 - i * 0.3, 0.12, 0.42, mat('stone', wallCols[i]), -0.95 - i * 0.14, 0.06 + i * 0.1, -3.65 - i * 0.34).rotation.y = 0.42;
box(chapel, 1.9, 3.0, 0.1, mat('soil', 0x0c0c14), 0, 1.4, -0.35);
// side wall running back, columns, fallen blocks, graves
for (let row = 0; row < 12; row++) for (let z = -0.5; z > -4.5; z -= 0.55) if (0.13 + row * 0.255 < 3.0 + z * 0.3 + Math.sin(z * 3) * 0.4) block(chapel, 0.45, 0.24, 0.52, 3.75, 0.13 + row * 0.255, z - (row % 2) * 0.27);
function column(x, z, h) { cyl(world, .3, .34, .22, mat('stone', 0x6d6b84), x, .11, z); cyl(world, .18, .2, h, mat('stone', 0x8b89a2), x, .2 + h / 2, z); cyl(world, .27, .19, .2, mat('stone', 0x79778f), x, .28 + h, z); }
column(2.3, -3.1, 2.1); column(-3.0, -1.9, 1.3); column(2.9, 1.5, 0.7); column(-2.7, 2.6, 0.45);
for (let i = 0; i < 46; i++) { const x = rnd(-4.5, 4.5), z = rnd(-4, 6); if (Math.abs(x - pathX(z)) < 1.1) continue;
  if (i % 3) { const r = add(world, new THREE.DodecahedronGeometry(rnd(.08, .3), 0), mat('rock', stoneCols[i % 4]), x, 0.06, z); r.rotation.set(rnd(0, 3), rnd(0, 3), 0); r.scale.y = 0.65; }
  else { const b = box(world, rnd(.25, .55), rnd(.12, .25), rnd(.2, .35), mat('wall', wallCols[i % 4]), x, 0.08, z); b.rotation.set(rnd(-.3, .3), rnd(0, 3), rnd(-.2, .2)); } }
for (const [x, z] of [[2.5, -0.2], [3.2, 0.5], [2.2, 3.0], [-2.8, 0.4], [-3.4, 4.2]]) { const g = node(world, x, 0, z); g.rotation.set(rnd(-.12, .12), rnd(-.4, .4), rnd(-.1, .1));
  box(g, .34, .55, .11, mat('stone', 0x7d7b92), 0, .27, 0); cyl(g, .17, .17, .11, mat('stone', 0x7d7b92), 0, .55, 0).rotation.x = Math.PI / 2; }

function crown(parent, y0, h, r, color) {
  const pts = []; for (let i = 0; i <= 22; i++) { const v = i / 22; pts.push(new THREE.Vector2(Math.max(0.01, r * Math.sin(Math.min(1, v * 1.5 + 0.1) * Math.PI / 2) * (1 - Math.pow(v, 2.2))), y0 + v * h)); }
  const g = new THREE.LatheGeometry(pts, 20), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + Math.sin(y * 17 + x * 23) * 0.2 + Math.sin(y * 7 - z * 19) * 0.18; p.setX(i, x * n); p.setZ(i, z * n); }
  g.computeVertexNormals();
  return add(parent, g, mat('leaf', color, { side: THREE.DoubleSide }));
}
// ---------- more scenery, lanterns, the forest wall ----------
for (const [x, z, h] of [[-7.5, -3.0, 1.6], [-8.3, -2.0, 0.6], [7.0, -4.5, 2.2], [8.0, -3.4, 1.1], [6.4, 8.6, 0.9], [-5.0, 8.8, 1.8]]) column(x, z, h);
const ruin = (cx, cz, turn, n) => { const g = node(world, cx, 0, cz); g.rotation.y = turn;
  for (let row = 0; row < 7; row++) for (let i = 0; i < n; i++) if (row < 6 - Math.abs(i - n / 3) * 0.9 + rnd(-1, 1)) block(g, 0.52, 0.24, 0.45, (i - n / 2) * 0.55 + (row % 2) * 0.27, 0.13 + row * 0.255, 0); };
ruin(7.6, 1.2, -0.9, 7); ruin(-8.2, 6.2, 0.7, 6);
for (let i = 0; i < 70; i++) { const a = rnd(0, 6.28), d = rnd(5, 14), x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x - pathX(z)) < 1.1 || Math.abs(z - CROSS_Z(x)) < 1) continue;
  const r = add(world, new THREE.DodecahedronGeometry(rnd(.08, .32), 0), mat('rock', stoneCols[i % 4]), x, 0.06, z); r.rotation.set(rnd(0, 3), rnd(0, 3), 0); r.scale.y = 0.65; }
for (const p of LAMPS) {
  cyl(world, .05, .08, 1.8, mat('bark', 0x5a4636), p.x, .9, p.z); cyl(world, .14, .14, .3, mat('glass', 0xffc070, { emissive: 0xd08030 }), p.x, 2.0, p.z).castShadow = false;
  cyl(world, .02, .24, .18, mat('stone', 0x54473e), p.x, 2.25, p.z).castShadow = false; cyl(world, .18, .18, .06, mat('stone', 0x54473e), p.x, 1.82, p.z).castShadow = false; }
for (let i = 0; i < 110; i++) { const a = i / 110 * 6.2832 + rnd(-.02, .02), d = WORLD_R + 1 + rnd(0, 3.5), x = Math.cos(a) * d, z = Math.sin(a) * d, h = rnd(2.0, 3.6);
  if (Math.abs(x - pathX(z)) < 1.2 && z > 0) continue;
  crown(node(world, x, 0, z), 0.2, h, h * 0.2, [0x2f5a48, 0x35634e, 0x284e44][i % 3]); }

// ---------- trees that can be cut ----------
const CUT = 1.0, cutY = x => CUT - x * 0.7;
function trunk(parent, r0, r1, fy) { const g = new THREE.CylinderGeometry(1, 1, 1, 16, 1, false), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const top = p.getY(i) > 0, r = top ? r1 : r0, x = p.getX(i) * r, z = p.getZ(i) * r; p.setXYZ(i, x, fy(top, x), z); }
  g.computeVertexNormals(); return add(parent, g, mat('bark', 0x8a6650)); }
const capG = new THREE.CircleGeometry(.27, 22); capG.rotateX(-Math.PI / 2);
for (let i = 0; i < capG.attributes.position.count; i++) capG.attributes.position.setY(i, cutY(capG.attributes.position.getX(i)) + 0.006);
capG.computeVertexNormals();
const TREES = [[1.0, -0.95, 'r'], [3.4, 0.4, 'r'], [-4.3, 1.4, 'g'], [3.9, 2.8, 'g'], [-3.6, -2.4, 'g'], [4.6, -2.0, 'g'], [-2.2, 7.0, 'r'], [2.8, 7.4, 'g'], [6.2, 3.0, 'g'], [-6.0, -0.6, 'r'],
  [-9.6, 1.6, 'g'], [9.8, 5.6, 'r'], [5.4, -7.0, 'g'], [-5.4, -7.4, 'r'], [0.6, 10.2, 'g'], [-9.0, -6.0, 'g'], [9.0, -1.0, 'g'], [-4.2, 5.6, 'g'], [7.8, 9.0, 'g'], [-7.6, 10.0, 'r']].map(([x, z, k]) => {
  const g = node(world, x, 0, z), red = k === 'r';
  trunk(g, .38, .27, (top, lx) => top ? cutY(lx) : 0);
  const cap = add(g, capG, mat('wood', 0xe0b070, { emissive: 0x302010 })); cap.visible = false;
  const pivot = node(g, 0, CUT, 0), inner = node(pivot, 0, -CUT, 0);
  trunk(inner, .27, .14, (top, lx) => top ? 2.2 : cutY(lx));
  const h = red ? rnd(2.1, 2.4) : rnd(2.3, 3.0); crown(inner, 1.55, h, red ? 0.72 : h * 0.17, red ? 0x9a2f3c : [0x3f7256, 0x35634e][Math.floor(rnd(0, 1.99))]);
  return { x, z, red, h, g, cap, pivot, state: 'stand', t: 0, fall: V(1, 0, 0), axis: V(0, 0, 1) };
});

// things the knight cannot walk through: circles [x, z, radius]
const SOLIDS = [...TREES.map(t => [t.x, t.z, .42]), ...LAMPS.map(p => [p.x, p.z, .2]),
  [2.3, -3.1, .42], [-3.0, -1.9, .42], [2.9, 1.5, .42], [-2.7, 2.6, .42], [-7.5, -3, .42], [-8.3, -2, .42], [7, -4.5, .42], [8, -3.4, .42], [6.4, 8.6, .42], [-5, 8.8, .42],
  [2.5, -0.2, .25], [3.2, 0.5, .25], [2.2, 3.0, .25], [-2.8, 0.4, .25], [-3.4, 4.2, .25]];
chapel.updateMatrixWorld(true);
const wallAt = (g, x0, x1) => { g.updateMatrixWorld(true); for (let x = x0; x <= x1; x += 0.45) { const p = V(x, 0, 0).applyMatrix4(g.matrixWorld); SOLIDS.push([p.x, p.z, .34]); } };
wallAt(chapel, -4, 4.2);
for (let z = -4.5; z <= -0.5; z += 0.45) { const p = V(3.75, 0, z).applyMatrix4(chapel.matrixWorld); SOLIDS.push([p.x, p.z, .34]); }
for (const [cx, cz, turn, n] of [[7.6, 1.2, -0.9, 7], [-8.2, 6.2, 0.7, 6]]) for (let i = 0; i < n; i++) { const d = (i - n / 2) * 0.55; SOLIDS.push([cx + Math.cos(turn) * d, cz - Math.sin(turn) * d, .32]); }

// ---------- hero: knight in plate armour ----------
const hero = node(world), body = node(hero);
const L1 = 1;
function pmat(set, color, shin, spec, o = {}) {
  const m = new THREE.MeshPhongMaterial({ color, shininess: shin, specular: spec, emissive: o.emissive || 0, side: o.side || THREE.FrontSide });
  m.onBeforeCompile = s => { s.uniforms.uId = { value: IDS[set] };
    s.fragmentShader = 'uniform float uId;\n' + s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a = uId/32.0;'); };
  m.customProgramCacheKey = () => 'phong';
  return m;
}
const STEEL = pmat('steel', 0x8e93a8, 60, 0x9aa4c8, { emissive: 0x0c0e16 }), STEEL2 = pmat('steel', 0x5f6378, 40, 0x666e90, { emissive: 0x08090f });
const DARK = pmat('leather', 0x4a3e4c, 8, 0x111111), GOLD = pmat('skin', 0xc8a050, 50, 0xffe0a0, { emissive: 0x1a1204 });
const RED = pmat('cape', 0xb8182c, 12, 0x501018, { emissive: 0x28040a, side: THREE.DoubleSide }), HOLE = pmat('leather', 0x0c0c14, 1, 0);
const ring = (p, r, tube, m, x, y, z, sz = 1) => { const o = add(p, new THREE.TorusGeometry(r, tube, 6, 22), m, x, y, z, L1); o.rotation.x = Math.PI / 2; o.scale.y = sz; return o; };
const plate = (p, rt, rb, h, m, x, y, z, a0 = 0, al = Math.PI * 2, seg = 16) => add(p, new THREE.CylinderGeometry(rt, rb, h, seg, 1, al < 6, a0, al), m, x, y, z, L1);
const LEG = 0.41;
const hips = node(body, 0, 0.8, 0);
const legs = [-1, 1].map(s => {
  const hip = node(hips, s * 0.11, 0, 0); plate(hip, .093, .072, LEG - .04, STEEL2, 0, -LEG / 2, 0); ring(hip, .083, .012, GOLD, 0, -.3, 0);
  const knee = node(hip, 0, -LEG, 0); ball(knee, .078, STEEL, 0, 0, .025, L1); ball(knee, .035, GOLD, 0, 0, .095, L1);
  plate(knee, .082, .052, LEG - .09, STEEL, 0, -LEG / 2 - .01, 0); box(knee, .016, LEG - .12, .016, GOLD, 0, -LEG / 2, .078, L1);
  const foot = node(knee, 0, -LEG, 0); ball(foot, .06, DARK, 0, 0, 0, L1); box(foot, .12, .075, .17, STEEL2, 0, -.028, .045, L1); box(foot, .09, .055, .1, STEEL, 0, -.038, .165, L1); ring(foot, .062, .012, GOLD, 0, .045, 0);
  return { hip, knee, foot, s }; });
for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.52; const t = plate(hips, .2, .27, .2, i % 2 ? STEEL2 : STEEL, 0, -.08, 0, a - .42, .84, 5); t.material.side = THREE.DoubleSide; }
plate(hips, .185, .205, .09, DARK, 0, .03, 0).scale.z = .82; box(hips, .09, .08, .03, GOLD, 0, .03, .175, L1);
plate(hips, .06, .15, .4, RED, 0, -.19, .11, -.9, 1.8, 6);                       // tabard
const torso = node(hips);
plate(torso, .15, .165, .14, DARK, 0, .12, 0).scale.z = .8;
for (let i = 0; i < 3; i++) plate(torso, .172 + i * .008, .165 + i * .006, .055, STEEL2, 0, .1 + i * .058, 0).scale.z = .8;
const chest = plate(torso, .215, .17, .27, STEEL, 0, .39, 0); chest.scale.z = .78;
ball(torso, .165, STEEL, 0, .42, .045, L1, 1.15, .95, .7); box(torso, .018, .26, .02, GOLD, 0, .4, .162, L1);
box(torso, .07, .07, .02, GOLD, 0, .43, .163, L1).rotation.z = Math.PI / 4; ring(torso, .172, .012, GOLD, 0, .26, 0, .8);
plate(torso, .09, .15, .1, STEEL2, 0, .57, 0).scale.z = .85; ring(torso, .1, .014, GOLD, 0, .61, 0);
for (const s of [-1, 1]) {
  ball(torso, .125, STEEL, s * .255, .53, 0, L1, 1.1, .8, 1.05); ring(torso, .122, .013, GOLD, s * .258, .505, 0);
  ball(torso, .11, STEEL2, s * .29, .46, 0, L1, 1.05, .6, 1); ball(torso, .095, STEEL, s * .315, .41, 0, L1, 1, .55, .95);
  ball(torso, .03, GOLD, s * .15, .54, -.13, L1);                               // cape clasps
}
const head = node(torso, 0, 0.73, 0);
plate(head, .075, .09, .09, DARK, 0, -.09, 0);
ball(head, .122, STEEL, 0, .015, 0, L1, 1, 1.12, 1.08);
plate(head, .128, .105, .12, STEEL2, 0, -.035, .008);
box(head, .19, .022, .04, HOLE, 0, .012, .125, L1); box(head, .022, .09, .04, HOLE, 0, -.045, .128, L1);
for (let i = -2; i <= 2; i++) if (i) box(head, .012, .03, .03, HOLE, i * .03, -.06, .12, L1);
ring(head, .128, .011, GOLD, 0, .04, .006); box(head, .02, .2, .024, GOLD, 0, .08, .123, L1);
for (let i = 0; i < 9; i++) { const a = i / 8; ball(head, .05 - a * .018, RED, 0, .17 + Math.sin(a * 2.6) * .055 - a * .09, .06 - a * .28, L1, .55, 1, 1); } // plume
const arms = [-1, 1].map(s => { const sh = node(torso, s * 0.285, 0.46, 0); plate(sh, .072, .056, .27, DARK, 0, -.15, 0); plate(sh, .08, .072, .09, STEEL, 0, -.11, 0); ring(sh, .068, .01, GOLD, 0, -.19, 0);
  const el = node(sh, 0, -0.31, 0); ball(el, .064, STEEL, 0, 0, -.012, L1); ball(el, .028, GOLD, s * .06, 0, 0, L1);
  plate(el, .055, .072, .2, STEEL, 0, -.14, 0); ring(el, .071, .012, GOLD, 0, -.235, 0); ball(el, .055, STEEL2, 0, -.305, 0, L1, 1, 1.15, 1.1); return { sh, el }; });
const BLADE = pmat('blade', 0xe0e8ff, 90, 0xffffff, { emissive: 0x8a96c0 });
function makeSword(parent, m) { const g = node(parent); plate(g, .022, .022, .22, DARK, 0, -.05, 0); ball(g, .035, GOLD, 0, -.17, 0, L1);
  box(g, .25, .035, .05, GOLD, 0, .07, 0, L1); for (const s of [-1, 1]) ball(g, .027, GOLD, s * .125, .07, 0, L1);
  cyl(g, .018, .062, 1.18, m, 0, .675, 0, L1, 6).scale.z = 0.5; return g; }
const sword = makeSword(arms[0].el, BLADE); sword.position.set(0, -0.31, 0);
const sheathed = makeSword(hips, pmat('leather', 0x3a3040, 6, 0x222222)); sheathed.position.set(0.25, 0.06, -0.08); sheathed.rotation.set(-2.5, 0, -0.22);

const NX = 15, NY = 22, capeLen = 1.22;
const capeG = new THREE.PlaneGeometry(1, 1, NX - 1, NY - 1), cape = add(world, capeG, RED, 0, 0, 0, L1); cape.frustumCulled = false;
const P = new Float32Array(NX * NY * 3), Q = new Float32Array(NX * NY * 3), links = [];
const rest = (i, j) => { const u = i / (NX - 1) - 0.5, v = j / (NY - 1), w = lerp(0.46, 1.0, Math.pow(v, 0.8));
  return V(u * w, 0.56 - v * capeLen, -0.17 - v * 0.14 + u * u * 0.22 * (1 - v) - Math.cos(u * 22) * 0.028 * Math.min(1, v * 3)); };
for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) for (const [di, dj, k] of [[1, 0, 1], [0, 1, 1], [1, 1, .5], [-1, 1, .5], [2, 0, .25], [0, 2, .3]]) {
  const a = i + di, b = j + dj; if (a < 0 || a >= NX || b >= NY) continue; links.push([j * NX + i, b * NX + a, rest(i, j).distanceTo(rest(a, b)), k]); }
const balls = [[torso, 0, .42, .02, .2], [torso, 0, .2, 0, .19], [torso, -.22, .46, 0, .13], [torso, .22, .46, 0, .13], [hips, 0, -.04, 0, .22], [hips, 0, -.2, -.02, .2]];
for (const l of legs) balls.push([l.hip, 0, -.2, 0, .12], [l.knee, 0, 0, 0, .11], [l.knee, 0, -.22, 0, .1]);
// ---------- cell buffers and the symbol composite ----------
const CHARS = ' .,:;\'`-_=+*|/\\^!Il1#$%&@08BHOQqpox()';
const atlasC = document.createElement('canvas'); atlasC.width = 512; atlasC.height = 512;
{ const g = atlasC.getContext('2d'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 62px "DejaVu Sans Mono", monospace';
  [...CHARS].forEach((c, i) => { g.save(); g.translate((i % 8) * 64 + 32, Math.floor(i / 8) * 64 + 33); g.scale(1.25, 1); g.fillText(c, 0, 0); g.restore(); }); }
const atlas = new THREE.CanvasTexture(atlasC); atlas.flipY = false; atlas.anisotropy = 4;
const setData = new Uint8Array(8 * 16 * 4);
Object.entries(SETS).forEach(([k, s]) => [...s].forEach((c, i) => setData[(IDS[k] * 8 + i) * 4] = Math.max(0, CHARS.indexOf(c))));
const setTex = new THREE.DataTexture(setData, 8, 16); setTex.needsUpdate = true;
const target = (w, h) => { const t = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); t.depthTexture = new THREE.DepthTexture(w, h); t.depthTexture.type = THREE.UnsignedIntType; return t; };
const ESZ = [512, 256], HSZ = [1536, 640];
const envRT = target(...ESZ), heroRT = target(...HSZ);
const CU = { env: { value: envRT.texture }, envD: { value: envRT.depthTexture }, her: { value: heroRT.texture }, herD: { value: heroRT.depthTexture },
  atlas: { value: atlas }, sets: { value: setTex }, view: { value: new THREE.Vector4() }, eg: { value: new THREE.Vector4() }, hg: { value: new THREE.Vector4() },
  lampS: { value: LAMPS.map(() => new THREE.Vector2()) }, res: { value: new THREE.Vector2() }, esz: { value: new THREE.Vector2(...ESZ) }, hsz: { value: new THREE.Vector2(...HSZ) }, footS: { value: new THREE.Vector2() }, flash: { value: 0 }, time: { value: 0 }, slashI: { value: 0 }, slashS: { value: new THREE.Vector2() } };
const composite = new THREE.Scene();
composite.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: CU, depthTest: true, depthFunc: THREE.AlwaysDepth, depthWrite: true,
  extensions: { fragDepth: true },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.0,1.0); }`,
  fragmentShader: `
  uniform sampler2D env, envD, her, herD, atlas, sets; uniform vec4 view, eg, hg; uniform vec2 lampS[3], footS, res, esz, hsz; uniform float flash, time, slashI; uniform vec2 slashS; varying vec2 vUv;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  float pick(vec2 cell){ float h = hash(cell), g = hash(floor(cell/vec2(5.0,1.0)) + 3.1); return floor((h < 0.55 ? g : h)*7.999); }
  float sym(vec2 q, vec2 size, float id, float slot){          // one symbol of set 'id' in grid coordinates q
    float gl = floor(texture2D(sets, vec2((slot+0.5)/8.0, (id+0.5)/16.0)).r*255.0 + 0.5);
    vec2 f = fract(q), a = (vec2(mod(gl,8.0), floor(gl/8.0)) + vec2(f.x, 1.0-f.y)*0.94 + 0.03)/8.0;
    vec2 gx = vec2(view.z/res.x/size.x/8.0, 0.0), gy = vec2(0.0, view.w/res.y/size.y/8.0);
    return textureGrad(atlas, a, gx*0.8, gy*0.8).a;
  }
  void main(){
    vec2 p = view.xy + vUv*view.zw;                       // position on the view plane, world units
    vec2 ec = vec2(${CW}, ${CH}), hc = ec/${HK.toFixed(2)};
    vec2 ei = floor(p/ec), hi = floor(p/hc);
    vec2 eu = (ei - eg.xy + 0.5)/esz, hu = (hi - hg.xy + 0.5)/hsz;
    float ed = texture2D(envD, eu).x, hd = texture2D(herD, hu).x;
    bool hasHero = texture2D(her, hu).a > 0.01;
    bool veiled = hasHero && hd >= ed && floor(texture2D(env, eu).a*32.0+0.5) == 6.0 && hash(hi) < 0.6;
    bool isHero = hasHero && (hd < ed || veiled);
    vec4 c = isHero ? texture2D(her, hu) : texture2D(env, eu);
    float id = floor(c.a*32.0 + 0.5);
    vec3 base = c.rgb;
    float lum = dot(base, vec3(0.3,0.55,0.15));
    base = mix(vec3(lum), base, isHero ? 1.1 : 0.88);
    vec3 col;
    if(isHero){
      vec2 size = hc;
      // brightness chooses how dense the symbol is, so armour shape and folds read through the text
      float shadeV = clamp((lum - 0.04)*1.35 + (hash(hi)-0.5)*0.12, 0.0, 0.999);
      float front = sym(p/size, size, id, floor(shadeV*8.0));
      float back = sym(p/size + vec2(0.5,0.5), size, id, floor(hash(floor(p/size+vec2(0.5,0.5)))*7.999));
      col = base*0.24; base *= 1.14;
      col = mix(col, base*0.8, back);
      col = mix(col, base*1.6 + 0.02, front);
      // dark rim where the silhouette or a nearer plate starts
      vec2 st = 1.0/hsz;
      float edge = max(max(texture2D(herD, hu+vec2(st.x,0.0)).x, texture2D(herD, hu-vec2(st.x,0.0)).x), max(texture2D(herD, hu+vec2(0.0,st.y)).x, texture2D(herD, hu-vec2(0.0,st.y)).x)) - hd;
      col *= 1.0 - 0.6*smoothstep(0.0003, 0.002, edge);
      vec3 k = vec3(0.3,0.55,0.15);
      float seam = max(dot(texture2D(her, hu+vec2(st.x,0.0)).rgb, k), dot(texture2D(her, hu+vec2(0.0,st.y)).rgb, k)) - dot(c.rgb, k);
      col *= 1.0 - 0.42*smoothstep(0.06, 0.22, seam);
      col += vec3(0.10,0.12,0.18)*smoothstep(0.0006, 0.004, edge)*front;
    } else {
      base *= 0.93 + 0.14*hash(ei + 7.0);
      vec2 cen = view.xy + view.zw*0.5;
      float pav = step(2.5, id)*step(id, 3.5);
      float wet = mix(1.0, 0.55 + 0.75*hash(floor(ei/vec2(3.0,2.0)) + 9.0), pav);
      // back: small and dim, middle: offset copy, front: the readable layer. Deeper layers lag behind the camera.
      vec2 s3 = ec*0.58, p3 = cen + (p - cen)*0.955, p2 = cen + (p - cen)*0.98;
      float a3 = sym(p3/s3, s3, id, pick(floor(p3/s3)+31.0));
      float a2 = sym(p2/ec + vec2(0.5,0.43), ec, id, pick(floor(p2/ec+vec2(0.5,0.43))+17.0));
      float a1 = sym(p/ec, ec, id, pick(ei));
      float drop = sym(p/ec + vec2(-0.16,0.13), ec, id, pick(ei));
      col = base*0.07;
      col = mix(col, base*0.46, a3);
      col = mix(col, base*0.74, a2*0.92);
      col *= 1.0 - 0.6*drop;                                   // front symbols cast a small shadow
      col = mix(col, base*1.62*wet + 0.014, a1*(0.55 + 0.45*min(1.0,wet)));
    }
    if(id < 0.5) col = vec3(0.028,0.028,0.05);
    if(!isHero){ float near = 0.0; for(int i=0;i<8;i++){ float a = float(i)*0.785; vec2 q = p + vec2(cos(a), sin(a))*0.085;
        vec2 u = (floor(q/hc) - hg.xy + 0.5)/hsz; near += step(texture2D(herD, u).x, 0.999); }
      col *= 1.0 - 0.45*min(1.0, near/3.0); }
    if(!isHero){ vec2 d = (p - footS)*vec2(1.0,2.2); col *= 1.0 - 0.5*exp(-dot(d,d)*7.0); }
    // haze, lantern glow, lightning
    float n = hash(floor(p*1.3))*0.0 + 0.5 + 0.5*sin(p.x*0.9 + time*0.25 + sin(p.y*1.7))*sin(p.y*1.1 - time*0.18);
    col = mix(col, vec3(0.11,0.12,0.19), smoothstep(1.0, 8.0, p.y - view.y - view.w*0.5)*0.5 + n*0.06);
    vec2 sl = p - slashS; col += slashI*vec3(0.75,0.85,1.0)*(0.5*exp(-dot(sl,sl)*3.0) + 0.6*exp(-dot(sl,sl)*40.0));
    for(int i=0;i<3;i++){ vec2 l = p - lampS[i]; col += vec3(0.95,0.55,0.22)*(0.20*exp(-dot(l,l)*0.9) + 0.45*exp(-dot(l,l)*14.0)); }
    col += flash*vec3(0.22,0.25,0.36)*(0.4 + lum*2.0);
    gl_FragColor = vec4(col, 1.0);
    gl_FragDepthEXT = min(ed, isHero ? hd : ed);
  }` })));
const flatCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

// ---------- full resolution overlay: grass, rain, loose symbols ----------
const OU = { time: { value: 0 }, lamp: { value: LAMPS }, flash: { value: 0 }, atlas: { value: atlas }, mid: { value: new THREE.Vector2() }, hero: { value: V() } };
// where grass must not grow: paths and floors, painted into a mask
const MASK = 40, maskC = document.createElement('canvas'); maskC.width = maskC.height = 512;
{ const g = maskC.getContext('2d'), k = 512 / MASK, dot = (x, z, r) => { g.beginPath(); g.arc((x + MASK / 2) * k, (z + MASK / 2) * k, r * k, 0, 6.29); g.fill(); };
  g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#fff';
  for (let z = -4.6; z < 16; z += 0.2) dot(pathX(z), z, 0.82);
  for (let x = -13; x < 13; x += 0.2) dot(x, CROSS_Z(x), 0.62);
  for (const [x, z, r] of SOLIDS) dot(x, z, r * 0.8); }
const maskT = new THREE.CanvasTexture(maskC); maskT.flipY = false;
const inst = (geo, attrs, n) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', geo.attributes.position); g.setIndex(geo.index);
  for (const [k, [arr, size]] of Object.entries(attrs)) g.setAttribute(k, new THREE.InstancedBufferAttribute(arr, size)); g.instanceCount = n; return g; };
{ // grass: a patch of blades that wraps around the camera, so it covers the whole world
  const PATCH = 26, n = TOUCH ? 30000 : 60000, P = new Float32Array(n * 3), A = new Float32Array(n * 4), C = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const x = rnd(0, PATCH), z = rnd(0, PATCH), clump = 0.65 + 0.55 * Math.max(0, Math.sin(x * 2.3) * Math.sin(z * 1.9));
    P.set([x, 0, z], i * 3); A.set([rnd(.13, .34) * clump, rnd(-1, 1), rnd(0, 6.28), rnd(.012, .022)], i * 4);
    const k = rnd(.7, 1.25); C.set([0.19 * k, 0.40 * k, 0.32 * k + rnd(0, .06)], i * 3); }
  const blade = new THREE.PlaneGeometry(1, 1, 1, 4); blade.translate(0, 0.5, 0);
  const m = new THREE.Mesh(inst(blade, { iPos: [P, 3], iA: [A, 4], iCol: [C, 3] }, n), new THREE.ShaderMaterial({ uniforms: Object.assign({ mask: { value: maskT } }, OU), side: THREE.DoubleSide,
    vertexShader: `attribute vec3 iPos, iCol; attribute vec4 iA; uniform float time, flash; uniform vec3 lamp[3], hero; uniform vec2 mid; uniform sampler2D mask; varying vec3 vC;
    void main(){ float v = position.y; float S = ${PATCH.toFixed(1)};
      vec3 p = iPos; p.xz = mid + mod(iPos.xz - mid, S) - S*0.5;
      float keep = step(texture2D(mask, p.xz/${MASK.toFixed(1)} + 0.5).r, 0.5) * step(length(p.xz), ${(WORLD_R + 4).toFixed(1)});
      float wind = sin(time*1.9 + p.x*1.3 + p.z*0.8 + iA.z)*0.35 + sin(time*0.7 + p.x*0.4)*0.25;
      vec2 away = p.xz - hero.xz; float push = max(0.0, 1.0 - length(away)/0.55);
      p.x += ((iA.y*0.55 + wind*0.45)*iA.x*v*v + position.x*iA.w*(1.0 - v*0.85))*keep; p.y += v*iA.x*(1.0 - 0.18*v*v)*(1.0 - 0.6*push); p.z += cos(iA.z)*0.35*iA.x*v*v;
      p.xz += normalize(away + vec2(0.001))*push*v*0.25;
      vC = iCol*(0.45 + 0.95*v) + flash*vec3(0.25,0.3,0.4)*v;
      for(int i=0;i<3;i++){ vec3 d = lamp[i] - p; vC += iCol*vec3(3.0,1.7,0.6)/(1.0 + 0.55*dot(d,d)); }
      gl_Position = keep > 0.5 ? projectionMatrix*viewMatrix*vec4(p,1.0) : vec4(0.0,0.0,-2.0,1.0); }`,
    fragmentShader: `varying vec3 vC; void main(){ gl_FragColor = vec4(vC,1.0); }` }));
  m.frustumCulled = false; over.add(m);
}
const quad = new THREE.PlaneGeometry(1, 1);
const gmat = new THREE.ShaderMaterial({ uniforms: Object.assign({ k: { value: 1 } }, OU), transparent: true, depthWrite: false,
  vertexShader: `attribute vec3 iPos, iCol; attribute vec2 iA; uniform float k; varying vec2 vUv; varying vec3 vC; varying float vCh;
  void main(){ vec4 mv = viewMatrix*modelMatrix*vec4(iPos,1.0); mv.xy += position.xy*iA.y*k*length(modelMatrix[0].xyz);
    gl_Position = projectionMatrix*mv; vC = iCol; vCh = iA.x; vUv = vec2(position.x+0.5, 0.5-position.y); }`,
  fragmentShader: `uniform sampler2D atlas; varying vec2 vUv; varying vec3 vC; varying float vCh;
  void main(){ vec2 c = vec2(mod(vCh,8.0), floor(vCh/8.0+0.001)); float a = texture2D(atlas,(c+vUv)/8.0).a; if(a<0.08) discard; gl_FragColor = vec4(vC, a*0.9); }` });
function glyphs(parent, n, make) {
  const P = new Float32Array(n * 3), C = new Float32Array(n * 3), A = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const o = make(i); P.set(o.p || [0, -90, 0], i * 3); C.set(o.c, i * 3); A.set([Math.max(0, CHARS.indexOf(o.ch)), o.s], i * 2); }
  const m = new THREE.Mesh(inst(quad, { iPos: [P, 3], iCol: [C, 3], iA: [A, 2] }, n), gmat); m.frustumCulled = false; parent.add(m);
  return { m, d: Array.from({ length: n }, () => [rnd(), rnd(), rnd(), rnd()]) };
}
const pick = s => s[Math.floor(rnd(0, s.length - 0.001))];
const jit = (c, k = 0.2) => { const f = 1 + rnd(-k, k); return [c[0] * f, c[1] * f, c[2] * f]; };
const set = (ps, i, x, y, z) => ps.m.geometry.attributes.iPos.setXYZ(i, x, y, z);
const flush = ps => ps.m.geometry.attributes.iPos.needsUpdate = true;
// ---------- effects ----------
const rain = glyphs(over, 800, () => ({ c: jit([0.5, 0.56, 0.72]), ch: pick('||/\''), s: rnd(.07, .17) }));
rain.m.material = gmat.clone(); rain.m.material.uniforms = Object.assign({}, OU, { k: { value: 1 } });
const splash = glyphs(over, 520, () => ({ c: jit([0.66, 0.72, 0.9]), ch: pick('o*.\'+'), s: rnd(.035, .075) }));
const mist = glyphs(over, 340, () => ({ c: jit([0.5, 0.52, 0.68]), ch: pick('.:\''), s: rnd(.04, .07) }));
function pool(n, chars, size) {
  const ps = glyphs(over, n, () => ({ c: [1, 1, 1], ch: pick(chars), s: rnd(size[0], size[1]) }));
  const items = Array.from({ length: n }, () => ({ life: 0 })); let next = 0;
  const col = ps.m.geometry.attributes.iCol;
  return {
    spawn(p, v, life, grav, c) { const o = items[next]; Object.assign(o, { p, v, life, grav }); const j = jit(c, .3); col.setXYZ(next, j[0], j[1], j[2]); col.needsUpdate = true; next = (next + 1) % n; },
    update(dt) { items.forEach((o, i) => { if (o.life <= 0) return set(ps, i, 0, -90, 0); o.life -= dt; o.v.y -= o.grav * dt; o.p.addScaledVector(o.v, dt);
      if (o.p.y < 0.06) { o.p.y = 0.06; o.v.set(0, 0, 0); } set(ps, i, o.p.x, o.p.y, o.p.z); }); flush(ps); },
  };
}
const chips = pool(150, '*,\'x', [.05, .1]), leaves = pool(700, '^/\\|*,', [.07, .13]), dust = pool(600, '.:*o~', [.06, .15]), sparks = pool(260, '+*.', [.05, .09]);
const slashG = node(over);
glyphs(slashG, 300, () => { const u = rnd(), a = lerp(-1.5, 1.5, u), w = Math.sin(u * Math.PI), r = 1.25 + rnd(-1, 1) * 0.07 * w;
  return { p: [Math.sin(a) * r, 0.25 - u * 0.5 + rnd(-.03, .03), Math.cos(a) * r - 0.35], c: jit([1, 1, 1], .1), ch: pick('=-~\\'), s: 0.035 + 0.09 * w }; });
for (const tr of TREES) { tr.line = node(over, tr.x, 0, tr.z); tr.line.visible = false;
  glyphs(tr.line, 44, i => { const a = -Math.PI / 2 + i / 43 * Math.PI, x = Math.sin(a) * 0.3, z = Math.cos(a) * 0.3; return { p: [x, cutY(x), z], c: [1.0, 0.82, 0.45], ch: pick('=-~'), s: 0.06 }; }); }

// ---------- sound (made in the browser, starts on the first key or touch) ----------
let ac = null, master = null, noiseBuf = null, muted = false;
function audioStart() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); master = ac.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(ac.destination);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const rainSrc = ac.createBufferSource(), hp = ac.createBiquadFilter(), g = ac.createGain();
  rainSrc.buffer = noiseBuf; rainSrc.loop = true; hp.type = 'bandpass'; hp.frequency.value = 2600; hp.Q.value = 0.4; g.gain.value = 0.07;
  rainSrc.connect(hp).connect(g).connect(master); rainSrc.start();
}
function burst(freq, dur, gain, type = 'bandpass', q = 0.8, delay = 0) {
  if (!ac) return; const t = ac.currentTime + delay, src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.03, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master); src.start(t, Math.random()); src.stop(t + dur + 0.05);
}
function tone(freq, dur, gain, delay = 0, to = freq, type = 'sine') {
  if (!ac) return; const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
}

// ---------- input ----------
const keys = new Set(), stick = { x: 0, y: 0 };
let attack = null, zoom = 0, shake = 0, flashT = -9, nextBolt = 9;
function slash() {
  audioStart(); if (attack && attack.a < 0.6) return;
  // turn toward the nearest standing tree in reach, so hits are easy
  let best = null, bd = 1.9; for (const tr of TREES) { if (tr.state !== 'stand') continue; const d = Math.hypot(tr.x - hero.position.x, tr.z - hero.position.z);
    const da = angleDiff(Math.atan2(tr.x - hero.position.x, tr.z - hero.position.z), S.yaw); if (d < bd && Math.abs(da) < 2.0) { bd = d; best = tr; } }
  if (best) S.yaw = Math.atan2(best.x - hero.position.x, best.z - hero.position.z) - 0.25;
  attack = { a: 0, hit: false, swish: false };
}
addEventListener('keydown', e => { if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); audioStart(); keys.add(e.code);
  if ((e.code === 'Space' || e.code === 'KeyJ') && !e.repeat) slash(); if (e.code === 'KeyM') { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.8; } });
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
addEventListener('wheel', e => { e.preventDefault(); zoom = clamp(zoom + Math.sign(e.deltaY) * 0.5, -3.5, 4); }, { passive: false });
const pad = document.getElementById('pad'), knob = document.getElementById('knob'), btn = document.getElementById('slash');
let padId = null, padO = null;
renderer.domElement.addEventListener('pointerdown', e => {
  audioStart();
  if (e.pointerType === 'mouse') { if (e.button === 0) slash(); return; }
  if (padId === null) { padId = e.pointerId; padO = [e.clientX, e.clientY]; pad.style.left = e.clientX + 'px'; pad.style.top = e.clientY + 'px'; pad.classList.add('on'); }
});
addEventListener('pointermove', e => { if (e.pointerId !== padId) return; let dx = e.clientX - padO[0], dy = e.clientY - padO[1]; const d = Math.hypot(dx, dy), m = 55;
  if (d > m) { dx *= m / d; dy *= m / d; } stick.x = dx / m; stick.y = dy / m; knob.style.transform = `translate(${dx}px,${dy}px)`; });
const padEnd = e => { if (e.pointerId !== padId) return; padId = null; stick.x = stick.y = 0; knob.style.transform = ''; pad.classList.remove('on'); };
addEventListener('pointerup', padEnd); addEventListener('pointercancel', padEnd);
btn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); slash(); });

// ---------- the knight ----------
const S = { yaw: Math.PI, speed: 0, phase: 0, dir: V(0, 0, -1), sheathe: 0 };
hero.position.set(pathX(2.6), 0, 2.6); hero.scale.setScalar(1.08);
const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const STANCE = 0.62;
const feet = legs.map((l, i) => ({ l, i, planted: null, from: V(), to: V(), swing: false, pos: V() }));
function legIK(l, target) {
  hips.updateWorldMatrix(true, false);
  const q = hips.worldToLocal(target.clone()).sub(l.hip.position), side = Math.hypot(q.x, q.y);
  const d = clamp(Math.hypot(q.z, side), 0.3, LEG * 2 - 0.004), a = Math.atan2(q.z, side), phi = Math.acos(clamp(d / (2 * LEG), -1, 1));
  l.hip.rotation.set(-(a + phi), 0, Math.atan2(q.x, -q.y)); l.knee.rotation.x = 2 * phi;
}
function move(dt) {
  let ix = stick.x, iz = stick.y;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1; if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
  if (keys.has('KeyW') || keys.has('ArrowUp')) iz -= 1; if (keys.has('KeyS') || keys.has('ArrowDown')) iz += 1;
  const m = Math.min(1, Math.hypot(ix, iz)), run = keys.has('ShiftLeft') || keys.has('ShiftRight') || (TOUCH && m > 0.97);
  const busy = attack && attack.a < 0.6, want = m > 0.12 && !busy ? m * (run ? 3.3 : 1.9) : 0;
  S.speed += (want - S.speed) * (1 - Math.exp(-dt * 9)); if (S.speed < 0.02) S.speed = 0;
  if (m > 0.12 && !busy) { const target = Math.atan2(ix, iz); S.yaw += angleDiff(target, S.yaw) * (1 - Math.exp(-dt * 11)); S.dir.set(ix, 0, iz).normalize(); }
  const p = hero.position, ox = p.x, oz = p.z;
  p.x += S.dir.x * S.speed * dt; p.z += S.dir.z * S.speed * dt;
  for (let pass = 0; pass < 2; pass++) for (const [x, z, r] of SOLIDS) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), min = r + 0.26; if (d < min && d > 1e-4) { p.x = x + dx / d * min; p.z = z + dz / d * min; } }
  const R = Math.hypot(p.x, p.z); if (R > WORLD_R) { p.x *= WORLD_R / R; p.z *= WORLD_R / R; }
  return Math.hypot(p.x - ox, p.z - oz);
}
function poseHero(t, dt, travelled) {
  const moving = clamp(S.speed / 1.0), stride = lerp(1.05, 1.55, clamp((S.speed - 1.9) / 1.4));
  S.phase += travelled / stride;
  const a = attack ? attack.a : 9, ready = ss(0, 0.2, a) * (1 - ss(0.55, 0.9, a)), cut = ss(0.2, 0.34, a);
  const yaw = S.yaw, ph = S.phase * Math.PI * 2, breathe = Math.sin(t * 2.1) * 0.006, run = clamp((S.speed - 2) / 1.3);
  hero.rotation.y = yaw;
  body.position.set(Math.sin(ph) * 0.028 * moving, -0.035 * moving + Math.cos(ph * 2 + 2.4) * (0.028 + 0.02 * run) * moving - 0.17 * ready + breathe - 0.03 * run, 0);
  hips.rotation.set(0, Math.sin(ph + 0.4) * 0.09 * moving, Math.sin(ph) * 0.045 * moving);
  torso.rotation.set(0.07 * moving + 0.16 * run + 0.2 * ready + Math.cos(ph * 2) * 0.018 * moving, -hips.rotation.y * 1.7 + lerp(-0.85, 0.85, cut) * ready, -hips.rotation.z * 0.8);
  head.rotation.set(-torso.rotation.x * 0.6 + 0.1 * ready, -(torso.rotation.y + hips.rotation.y) * 0.7, -torso.rotation.z * 0.5);
  hero.updateMatrixWorld(true);
  const fwd = V(Math.sin(yaw), 0, Math.cos(yaw)), right = V(Math.cos(yaw), 0, -Math.sin(yaw)), here = hero.position;
  for (const f of feet) {
    const lane = 0.115 * f.l.s, c = S.phase + f.i * 0.5, u = c - Math.floor(c);
    const stand = here.clone().addScaledVector(right, lane * 1.1).addScaledVector(fwd, -0.03 * f.l.s + ready * (f.l.s < 0 ? -0.27 : 0.27)); stand.y = 0;
    if (!f.planted) f.planted = stand.clone();
    let foot, lift = 0, roll = 0;
    if (S.speed > 0.15) {
      if (u >= STANCE) {
        if (!f.swing) { f.swing = true; f.from.copy(f.planted); }
        const v = (u - STANCE) / (1 - STANCE);
        f.to.copy(here).addScaledVector(right, lane).addScaledVector(S.dir, stride * ((1 - u) + STANCE / 2)); f.to.y = 0;
        foot = f.from.clone().lerp(f.to, v * v * (3 - 2 * v)); lift = Math.sin(Math.PI * v) * (0.13 + 0.08 * run); roll = lerp(0.55, -0.3, v);
      } else {
        if (f.swing) { f.swing = false; f.planted.copy(f.to); burst(rnd(220, 420), 0.13, 0.16 + 0.1 * run, 'lowpass'); }
        foot = f.planted.clone(); roll = u > STANCE - 0.14 ? (u - STANCE + 0.14) / 0.14 * 0.55 : -0.3 * (1 - ss(0, 0.1, u));
        const off = foot.clone().sub(here); if (off.length() > 0.75) { foot.copy(here).addScaledVector(off.normalize(), 0.75); f.planted.copy(foot); }
      }
    } else { f.swing = false; f.planted.lerp(stand, 1 - Math.exp(-dt * 12)); foot = f.planted.clone(); lift = Math.min(0.07, foot.distanceTo(stand) * 0.5); }
    foot.y = 0.085 + lift + Math.max(0, roll) * 0.07 * moving;
    f.pos.copy(foot); legIK(f.l, foot);
    f.l.foot.rotation.x = -(f.l.hip.rotation.x + f.l.knee.rotation.x) - hips.rotation.x + roll * moving;
  }
  const sw = Math.sin(ph + Math.PI) * (0.5 + 0.35 * run) * moving, L = arms[1], R = arms[0];
  L.sh.rotation.set(lerp(-sw, lerp(-1.0, 0.5, cut), ready), 0, 0.14); L.el.rotation.x = lerp(-0.25 - Math.max(0, sw) * 0.5 - 0.7 * run, -0.5, ready);
  const drawn = a < 0.95 || S.sheathe > 0; sword.visible = drawn; sheathed.visible = !drawn;
  R.sh.rotation.set(lerp(Math.sin(ph) * (0.4 + 0.3 * run) * moving, lerp(-2.6, -0.7, cut), ready), 0, lerp(-0.14, lerp(-0.9, 0.55, cut), ready));
  R.el.rotation.set(lerp(-0.3 - Math.max(0, -Math.sin(ph)) * 0.4 * moving - 0.6 * run, lerp(-0.7, -0.1, cut), ready), 0, 0);
  sword.rotation.set(lerp(1.4, 2.6, ready), 0, lerp(0, lerp(-0.4, 0.5, cut), ready));
  hero.updateMatrixWorld(true);
}

// ---------- cape ----------
const SDT = 1 / 120; let acc = 0, simT = 0;
function placeCape() { for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const p = rest(i, j).applyMatrix4(torso.matrixWorld); P.set([p.x, p.y, p.z], (j * NX + i) * 3); } Q.set(P); }
function simCape(dt) {
  acc = Math.min(acc + dt, SDT * 5);
  const pins = []; for (let i = 0; i < NX; i++) pins.push(rest(i, 0).applyMatrix4(torso.matrixWorld));
  const col = balls.map(([o, x, y, z, r]) => [V(x, y, z).applyMatrix4(o.matrixWorld), r * 1.22]);
  const bx = -Math.sin(hero.rotation.y), bz = -Math.cos(hero.rotation.y), back = 3.2 + S.speed * 2.2;
  while (acc >= SDT) {
    acc -= SDT; simT += SDT; const t = simT, gust = Math.sin(t * 1.9) * 0.6 + Math.sin(t * 4.3 + 1) * 0.35, wx = 1.1 + gust * 1.1, wz = -0.7 + Math.sin(t * 2.7) * 0.6;
    for (let n = NX; n < NX * NY; n++) { const k = n * 3, row = Math.floor(n / NX), c0 = n % NX, flut = Math.sin(t * 9 - row * 0.55 + c0 * 0.7) * (1.3 + S.speed * 0.6) * row / NY;
      for (let c = 0; c < 3; c++) { const x = P[k + c], a = c === 0 ? wx * 0.9 + bx * back * row / NY : c === 1 ? -9.0 : wz * 0.6 + bz * back * row / NY + flut;
        P[k + c] = x + (x - Q[k + c]) * 0.982 + a * SDT * SDT; Q[k + c] = x; } }
    for (let i = 0; i < NX; i++) { P.set([pins[i].x, pins[i].y, pins[i].z], i * 3); Q.set([pins[i].x, pins[i].y, pins[i].z], i * 3); }
    for (let it = 0; it < 9; it++) {
      for (const [a, b, len, k] of links) { const A = a * 3, B = b * 3, dx = P[B] - P[A], dy = P[B + 1] - P[A + 1], dz = P[B + 2] - P[A + 2], d = Math.hypot(dx, dy, dz) || 1e-6;
        const wa = a < NX ? 0 : 1, wb = b < NX ? 0 : 1; if (!wa && !wb) continue; const f = (d - len) / d * k / (wa + wb);
        P[A] += dx * f * wa; P[A + 1] += dy * f * wa; P[A + 2] += dz * f * wa; P[B] -= dx * f * wb; P[B + 1] -= dy * f * wb; P[B + 2] -= dz * f * wb; }
      if (it % 2 === 0) for (let n = NX * 2; n < NX * NY; n++) { const k = n * 3;
        for (const [c, r] of col) { const dx = P[k] - c.x, dy = P[k + 1] - c.y, dz = P[k + 2] - c.z, d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < r * r) { const d = Math.sqrt(d2) || 1e-6, f = r / d; P[k] = c.x + dx * f; P[k + 1] = c.y + dy * f; P[k + 2] = c.z + dz * f; Q[k] += (P[k] - Q[k]) * 0.3; Q[k + 2] += (P[k + 2] - Q[k + 2]) * 0.3; } }
        const dx = P[k] - hero.position.x, dz = P[k + 2] - hero.position.z, along = dx * bx + dz * bz, min = 0.17 + 0.1 * Math.floor(n / NX) / NY;
        if (along < min) { P[k] += bx * (min - along); P[k + 2] += bz * (min - along); }
        if (P[k + 1] < 0.04) P[k + 1] = 0.04; }
    }
  }
  capeG.attributes.position.array.set(P); capeG.attributes.position.needsUpdate = true; capeG.computeVertexNormals();
}

// ---------- combat and the trees ----------
const T_SLIDE = 0.7, T_HIT = 3.9, T_SINK = 7.5, T_GROW = 8.8, T_DONE = 12.4;
function cutTree(tr) {
  tr.state = 'cut'; tr.t = 0;
  const dx = tr.x - hero.position.x, dz = tr.z - hero.position.z, a = Math.atan2(dx, dz) + rnd(0.5, 1.0) * (rnd() < 0.5 ? -1 : 1);
  tr.fall.set(Math.sin(a), 0, Math.cos(a)); tr.axis.set(0, 1, 0).cross(tr.fall).normalize();
  tr.cap.visible = true; tr.line.visible = true;
  for (let i = 0; i < 26; i++) chips.spawn(V(tr.x, CUT, tr.z + 0.25), V(rnd(-1.4, 1.8), rnd(0.3, 2.4), rnd(-0.8, 1.4)), rnd(0.6, 1.3), 7, [1.0, 0.75, 0.45]);
  burst(900, 0.25, 0.6, 'bandpass', 1.2); tone(150, 0.3, 0.35, 0, 60, 'triangle');
  tone(70, 2.8, 0.12, T_SLIDE, 150, 'sawtooth'); burst(2400, 1.4, 0.18, 'bandpass', 0.7, T_HIT - 1.2);
  shake = Math.max(shake, 0.05);
}
function updateTree(tr, dt) {
  if (tr.state !== 'cut') return;
  const before = tr.t; tr.t += dt; const t = tr.t;
  const leafCol = tr.red ? [0.8, 0.22, 0.28] : [0.32, 0.58, 0.4];
  if (t < T_GROW) {
    const sep = ss(0.45, T_SLIDE, t), k = clamp((t - T_SLIDE) / (T_HIT - T_SLIDE)), ang = Math.pow(k, 2.4) * 1.48, down = Math.pow(k, 3);
    const bounce = t > T_HIT ? Math.sin((t - T_HIT) * 11) * 0.05 * Math.exp(-(t - T_HIT) * 4) : 0, sink = ss(T_SINK, T_GROW, t);
    tr.pivot.quaternion.setFromAxisAngle(tr.axis, ang - Math.abs(bounce));
    tr.pivot.position.set(0.1 * sep + tr.fall.x * 0.5 * down, CUT - 0.07 * sep - (CUT - 0.45) * down - sink * 1.6, tr.fall.z * 0.5 * down);
    if (rnd() < dt * 14 && t < T_HIT) leaves.spawn(V(tr.x + rnd(-.7, .7), rnd(2.2, 3.8), tr.z + rnd(-.6, .6)), V(rnd(-.3, .3), -0.6, rnd(-.3, .3)), 3, 0.3, leafCol);
    if (before < T_HIT && t >= T_HIT) {
      const cx = tr.x + tr.fall.x * 2.6, cz = tr.z + tr.fall.z * 2.6;
      for (let i = 0; i < 160; i++) { const a = rnd(0, 6.28), v = rnd(0.3, 2.6); leaves.spawn(V(cx, 0.5, cz), V(Math.cos(a) * v, rnd(0.4, 2.8), Math.sin(a) * v * 0.8), rnd(0.8, 2.4), 5, leafCol); }
      for (let i = 0; i < 180; i++) { const along = rnd(0.6, 3.6), side = rnd(-0.6, 0.6); dust.spawn(V(tr.x + tr.fall.x * along - tr.fall.z * side, 0.1, tr.z + tr.fall.z * along + tr.fall.x * side), V(rnd(-.7, .7), rnd(0.1, 1.0), rnd(-.7, .7)), rnd(0.5, 1.6), 0.9, [0.5, 0.52, 0.66]); }
      const near = Math.hypot(cx - hero.position.x, cz - hero.position.z), loud = clamp(1.3 - near / 14, 0.25, 1);
      shake = Math.max(shake, 0.16 * loud); tone(62, 0.8, 0.8 * loud, 0, 30); burst(260, 0.9, 0.9 * loud, 'lowpass'); burst(3200, 1.2, 0.25 * loud);
    }
    if (t > T_SINK && rnd() < dt * 40) { const along = rnd(0.5, 3.5); sparks.spawn(V(tr.x + tr.fall.x * along + rnd(-.3, .3), 0.3, tr.z + tr.fall.z * along + rnd(-.3, .3)), V(rnd(-.2, .2), rnd(0.4, 1.0), rnd(-.2, .2)), 1.2, -0.2, [0.55, 0.9, 0.65]); }
  } else {
    // grows back from the stump
    if (before < T_GROW) { tr.pivot.quaternion.identity(); [523, 659, 784].forEach((f, i) => tone(f, 1.1, 0.07, i * 0.18)); }
    const k = clamp((t - T_GROW) / (T_DONE - T_GROW)), g = k * k * (3 - 2 * k), over = 1 + Math.sin(k * Math.PI) * 0.05;
    tr.pivot.position.set(0, CUT, 0); tr.pivot.scale.setScalar(Math.max(0.02, g) * over);
    if (rnd() < dt * 34) sparks.spawn(V(tr.x + rnd(-.8, .8) * g, 1 + rnd(0, 3.2) * g, tr.z + rnd(-.6, .6) * g), V(0, rnd(0.2, 0.7), 0), 0.9, -0.1, [0.6, 1.0, 0.7]);
    if (t >= T_DONE) { tr.state = 'stand'; tr.pivot.scale.setScalar(1); tr.cap.visible = false; }
  }
  tr.line.visible = t < 2.2 && tr.state === 'cut';
}

// ---------- camera, screen size, main loop ----------
const flatGrid = (cam, rt, cw, ch, l, b, w, h) => {
  const i0 = Math.floor(l / cw), j0 = Math.floor(b / ch), nx = Math.min(rt.width, Math.ceil(w / cw) + 2), ny = Math.min(rt.height, Math.ceil(h / ch) + 2);
  cam.left = i0 * cw; cam.right = (i0 + nx) * cw; cam.bottom = j0 * ch; cam.top = (j0 + ny) * ch; cam.updateProjectionMatrix();
  rt.viewport.set(0, 0, nx, ny); return [i0, j0];
};
function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 2), cap = TOUCH ? 1.1e6 : 1.8e6;
  let w = innerWidth * dpr, h = innerHeight * dpr; const k = Math.min(1, Math.sqrt(cap / (w * h))); w = Math.round(w * k); h = Math.round(h * k);
  renderer.setSize(w, h, false); CU.res.value.set(w, h);
}
addEventListener('resize', resize); resize();
const focus = hero.position.clone().add(V(0, 0.9, 0));
let time = 0, last = null;
function step(dt) {
  time += dt; OU.time.value = CU.time.value = time;
  if (attack) {
    attack.a += dt;
    if (!attack.swish && attack.a > 0.18) { attack.swish = true; burst(3200, 0.28, 0.55, 'bandpass', 0.9); tone(2350, 0.7, 0.05, 0.08); tone(3720, 0.5, 0.03, 0.08); }
    if (!attack.hit && attack.a > 0.27) {
      attack.hit = true; const f = V(Math.sin(S.yaw), 0, Math.cos(S.yaw));
      for (const tr of TREES) { if (tr.state !== 'stand') continue; const dx = tr.x - hero.position.x, dz = tr.z - hero.position.z, d = Math.hypot(dx, dz);
        if (d < 1.85 && (dx * f.x + dz * f.z) / (d || 1) > 0.1) cutTree(tr); }
    }
    S.sheathe = 2; if (attack.a > 1) attack = null;
  } else S.sheathe = Math.max(0, S.sheathe - dt);
  const travelled = move(dt);
  poseHero(time, dt, travelled); simCape(dt);
  for (const tr of TREES) updateTree(tr, dt);
  chips.update(dt); leaves.update(dt); dust.update(dt); sparks.update(dt);

  const aspect = renderer.domElement.width / renderer.domElement.height;
  const vh = clamp((aspect < 1 ? 8.5 : 5.4) + zoom, 3.8, 14), vw = Math.min(vh * aspect, 32);
  focus.lerp(V(hero.position.x, 0.9, hero.position.z), 1 - Math.exp(-dt * 5));
  shake *= Math.exp(-dt * 5);
  const cx = focus.dot(RIGHT) + Math.sin(time * 71) * shake, cy = focus.dot(UP) + Math.cos(time * 63) * shake;
  Object.assign(viewCam, { left: cx - vw / 2, right: cx + vw / 2, bottom: cy - vh / 2, top: cy + vh / 2 }); viewCam.updateProjectionMatrix();
  // moonlight and its shadows follow the knight
  const sx = Math.round(focus.x * 4) / 4, sz = Math.round(focus.z * 4) / 4; moon.position.set(sx - 7, 11, sz + 5); moon.target.position.set(sx, 0, sz);
  if (time > nextBolt) { flashT = time; nextBolt = time + rnd(14, 30); burst(140, 2.4, 0.5, 'lowpass', 0.5, rnd(0.4, 1.4)); }
  const x = time - flashT, flash = (x >= 0 && x < 0.5) ? (x < 0.08 ? 1 : x < 0.16 ? 0.2 : x < 0.22 ? 0.8 : 0.8 * (1 - (x - 0.22) / 0.28)) * 0.3 : 0;
  OU.flash.value = CU.flash.value = flash; hemi.intensity = 0.85 + flash * 1.4; moon.intensity = 1.45 + flash * 1.6;
  lamps.forEach((l, i) => l.intensity = 1.9 * (1 + Math.sin(time * 13 + i) * 0.05 + Math.sin(time * 29 + i * 2) * 0.04));
  OU.mid.value.set(focus.x, focus.z); OU.hero.value.copy(hero.position);
  // slash trail
  const a = attack ? attack.a : 9, s = a - 0.22; slashG.visible = s > 0 && s < 0.4; slashG.position.set(hero.position.x, 1.15, hero.position.z); slashG.rotation.y = S.yaw;
  slashG.scale.setScalar(clamp(s / 0.07) * (1 - ss(0.2, 0.4, s) * 0.3) + 0.001);
  slashLt.position.set(hero.position.x + Math.sin(S.yaw) * 0.9, 1.2, hero.position.z + Math.cos(S.yaw) * 0.9); slashLt.intensity = s > 0 ? 2.6 * Math.exp(-s * 6) : 0;
  CU.slashI.value = s > 0 ? Math.exp(-s * 9) * 0.6 : 0; CU.slashS.value.set(slashLt.position.dot(RIGHT), slashLt.position.dot(UP));
  // rain, splashes and mist stay around the knight
  const hw = vw / 2; rain.m.material.uniforms.k.value = vh / 8.5; rain.m.material.uniforms.time = OU.time;
  rain.d.forEach((d, i) => { const k = (d[1] - time * (0.9 + d[3] * 0.4)) % 1, f = k < 0 ? k + 1 : k;
    const px = cx + (d[0] * 2.4 - 1.2) * hw - f * 0.8, py = cy + (f - 0.5) * vh * 1.15, depth = 8 + d[2] * 6; set(rain, i, px, py * UP.y + BACK.y * depth, py * UP.z + BACK.z * depth); }); flush(rain);
  const hs = (i, q) => { const n = Math.sin(q * 12.9898 + i * 78.233) * 43758.5453; return n - Math.floor(n); };
  splash.d.forEach((d, i) => { const c = time * 2.4 + d[3], n = Math.floor(c), f = c - n; if (f > 0.3) return set(splash, i, 0, -90, 0);
    set(splash, i, focus.x + (hs(i, n) - 0.5) * 16, 0.1 + f * 0.14, focus.z + (hs(i, n + 3.7) - 0.5) * 16); }); flush(splash);
  const wrap = (v, c) => ((v - c) % 16 + 24) % 16 - 8 + c;
  mist.d.forEach((d, i) => set(mist, i, wrap(d[0] * 16 + Math.sin(time * 0.3 + i) * 0.4, focus.x), 0.3 + d[1] * 1.4 + Math.sin(time * 0.5 + i * 2) * 0.1, wrap(d[2] * 16, focus.z))); flush(mist);
}
function render() {
  const vw = viewCam.right - viewCam.left, vh = viewCam.top - viewCam.bottom, l = viewCam.left, b = viewCam.bottom;
  const eg = flatGrid(envCam, envRT, CW, CH, l, b, vw, vh), hg = flatGrid(heroCam, heroRT, CW / HK, CH / HK, l, b, vw, vh);
  CU.eg.value.set(eg[0], eg[1], 0, 0); CU.hg.value.set(hg[0], hg[1], 0, 0); CU.view.value.set(l, b, vw, vh);
  LAMPS.forEach((p, i) => CU.lampS.value[i].set(p.dot(RIGHT), p.dot(UP)));
  CU.footS.value.set(hero.position.dot(RIGHT), hero.position.dot(UP));
  renderer.setClearColor(0x000000, 0);
  renderer.setRenderTarget(envRT); renderer.clear(); renderer.render(world, envCam);
  renderer.setRenderTarget(heroRT); renderer.clear(); renderer.render(world, heroCam);
  renderer.setRenderTarget(null); renderer.clear(); renderer.render(composite, flatCam); renderer.render(over, viewCam);
}
// settle the cape before the first frame
poseHero(0, 0.016, 0); placeCape(); for (let i = 0; i < 60; i++) simCape(1 / 60);
function loop(now) { const dt = last === null ? 1 / 60 : Math.min(0.05, (now - last) / 1000); last = now; step(dt); render(); requestAnimationFrame(loop); }
requestAnimationFrame(loop);
window.game = { hero, TREES, S, slash, keys, get fps() { return 0; } };
document.getElementById('loading').remove();
