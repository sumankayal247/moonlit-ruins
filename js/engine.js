'use strict';
// The renderer. The 3D scene is lit normally into a tiny buffer (one pixel per symbol) and redrawn as layers of text symbols.
const TOUCH = matchMedia('(pointer: coarse)').matches;
const CW = 0.072, CH = 0.096, HK = 2.4, NL = 6;
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'low-power' });
renderer.setPixelRatio(1); renderer.autoClear = false;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);

// EL: how far the view looks down (a circle on the ground is drawn exactly 0.6 as high as it is wide). AIM: the view is centred on your feet, this far above the ground.
// the three directions of the view: across the screen, up it, and out of it. Turning the camera turns these; everything else reads them.
const EL = Math.asin(.6), AIM = .08, RIGHT = V(1, 0, 0), UP = V(0, Math.cos(EL), -Math.sin(EL)), BACK = V(0, Math.sin(EL), Math.cos(EL)), FLAT = V(0, 0, 1);
const mkCam = () => new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 190);
const envCam = mkCam(), heroCam = mkCam(), viewCam = mkCam(); heroCam.layers.set(1);
const world = new THREE.Scene(), over = new THREE.Scene();

// ---------- lights: one sky, one moon or sun, a pool of the nearest lanterns ----------
const allLayers = l => { l.layers.enableAll(); world.add(l); return l; };
const hemi = allLayers(new THREE.HemisphereLight(0x8e9ac4, 0x1a1c26, 0.85));
const moon = allLayers(new THREE.DirectionalLight(0xaab8e6, 1.2));
moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); moon.shadow.bias = -0.0008; moon.shadow.normalBias = 0.04;
Object.assign(moon.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 60 }); world.add(moon.target);
const heroKey = new THREE.DirectionalLight(0xdfe4ff, 0.5); heroKey.layers.set(1); world.add(heroKey); world.add(heroKey.target);
const lampPool = Array.from({ length: NL }, () => allLayers(new THREE.PointLight(0xffa04a, 0, 8, 1.6)));
const slashLt = allLayers(new THREE.PointLight(0xcfe0ff, 0, 6, 1.5));

// ---------- symbol sets; the alpha of the cell buffer says which one a surface uses ----------
const SETS = {
  soil: '.,:\'`.,;', stone: '=8%=-8=%', pave: 'Q$#@O0qp', wall: '=-_=|=-8', bark: '|!I|1|l!', leaf: '^/\\|*^/|',
  cape: ':;=x%&8@', steel: ':=+o0&8B', leather: ':-=x%#8H', glass: '#%&$#8&%', wood: '()@0o()0', rock: '%8&#%=8%', blade: '|I1I#B8@', skin: ':=o0&8B@',
  water: '~-~=~_-~', snow: '.*\'.o*.:', plank: '|H|I=H|=', thatch: '//\\/\\\\/^', fur: ',;/v%w#M', bone: ':-oc0C8O', scale: ':<v{X%#@', ash: '.;:,%.;:',
  flower: '*o*+@*o*', ember: '*~^*%&*^', cloth: ':-~+=x%#', ice: '/\\|<>/\\X', hair: ',~s/S$%&', rune: '+x*<>^=#', line: '|_/\\|_/\\', tile: '^v^<^v>^', plaster: '.:\'. :.,' };
const IDS = {}; Object.keys(SETS).forEach((k, i) => IDS[k] = i + 1);
// What stands between you and the camera is cut away: indoors by the room's floor plan, outdoors by a round opening in roofs and crowns.
const noGrid = new THREE.DataTexture(new Uint8Array(4), 1, 1); noGrid.needsUpdate = true;
const CUT = { uGrid: { value: noGrid }, uGs: { value: new THREE.Vector2(1, 1) }, uCut: { value: 0 }, uHole: { value: 0 }, uAway: { value: new THREE.Vector2(0, -1) }, uHero: { value: V() }, uFoe: { value: new THREE.Vector4(0, 0, 0, 0) }, uBk: { value: BACK }, uRt: { value: RIGHT }, uUp: { value: UP } };
// The alpha of a cell says what it is made of (upper five bits) and, on bodies, which way the surface runs there: letters are set along rings around the limb, the helm or the neck.
const UPW = V(0, 1, 0), ALONG = V(0, 0, 1);
const patchId = (m, attr) => { const lam = attr === 'lam'; m.onBeforeCompile = s => {
  Object.assign(s.uniforms, { uTint: m.userData.tint }, lam ? CUT : { uAx: { value: m.userData.ax || UPW }, uRim: m.userData.rim || { value: NO_TINT } });
  s.vertexShader = (lam ? '' : 'uniform vec3 uAx; varying vec3 vAx;\n#ifdef USE_SKINNING\nattribute vec3 aAx;\n#endif\n') + 'attribute vec2 aD; flat varying float vId; varying float vEm; varying vec3 vWp, vWn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vId = aD.x; vEm = aD.y/100.0; vWp = (modelMatrix*vec4(position,1.0)).xyz; vWn = mat3(modelMatrix)*normal;' + (lam ? '' : '\n#ifdef USE_SKINNING\n vAx = normalize(normalMatrix*(skinMatrix*vec4(aAx, 0.0)).xyz);\n#else\n vAx = normalize(normalMatrix*uAx);\n#endif\n'));
  s.fragmentShader = (lam ? '' : 'varying vec3 vAx; uniform vec4 uRim;\n') + 'uniform vec4 uTint; flat varying float vId; varying float vEm; varying vec3 vWp, vWn;\n' + (lam ? `uniform sampler2D uGrid; uniform vec2 uGs, uAway; uniform float uCut, uHole; uniform vec4 uFoe; uniform vec3 uHero, uBk, uRt, uUp;
  float fl(vec2 c){ return step(0.5, texture2D(uGrid, (floor(c) + 0.5)/uGs).r); }\n` : '') + s.fragmentShader
    .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + (lam ? `
    if(uCut > 0.5 && vWp.y > 0.47){ vec2 c = floor((vWp.xz - vWn.xz*0.05)/1.25) + 0.5, sd = vec2(-uAway.y, uAway.x);
      if(fl(c) < 0.5){ if(fl(c + uAway) + fl(c + uAway*2.0) + fl(c + uAway + sd) + fl(c + uAway - sd) > 0.5) discard; }
      else if(vWp.y > 1.15 && fl(c - uAway) < 0.5) discard; }
    if(uHole > 0.02 && vWp.y > uHero.y + 0.35){ vec3 d = vWp - uHero; if(dot(d, uBk) > 0.75){ vec2 q = vec2(dot(d, uRt), dot(d, uUp) - 0.75); float r = length(q*vec2(1.0, 0.86)) + sin(vWp.x*7.0 + vWp.y*5.0)*0.1 + sin(vWp.z*9.0 - vWp.y*4.0)*0.1; if(r < uHole) discard; } }
    if(uFoe.w > 0.02 && vWp.y > uFoe.y + 0.35){ vec3 d = vWp - uFoe.xyz; if(dot(d, uBk) > 0.75){ vec2 q = vec2(dot(d, uRt), dot(d, uUp) - 0.75); if(length(q) + sin(vWp.x*7.0 + vWp.y*5.0)*0.1 < uFoe.w) discard; } }
    ` : ''))
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb*vEm + uTint.rgb*uTint.a;')
    .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n float slope = 0.0;' + (lam ? '' : ' if(uRim.a > 0.004){ float rk = 1.0 - abs(dot(normalize(vViewPosition), normal)); gl_FragColor.rgb = mix(gl_FragColor.rgb, uRim.rgb, uRim.a*(0.12 + 0.88*smoothstep(0.3, 0.75, rk))); } vec3 tg = cross(vAx, normal); if(dot(tg.xy, tg.xy) > 0.02) slope = floor(fract(atan(tg.y, tg.x)/3.14159265 + 0.0625)*8.0);') + ' gl_FragColor.a = (floor(vId+0.5)*8.0 + slope)/255.0;'); };
  m.customProgramCacheKey = () => attr; return m; };
const NO_TINT = new THREE.Vector4(0, 0, 0, 0);
const MAT = patchId(Object.assign(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { userData: { tint: { value: NO_TINT } } }), 'lam');
// characters get their own copy of a shinier material so a hit can flash just one of them
const charMat = () => patchId(Object.assign(new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 34, specular: 0x4a506a }), { userData: { tint: { value: new THREE.Vector4(0, 0, 0, 0) }, rim: { value: new THREE.Vector4(0, 0, 0, 0) } } }), 'pho');

// ---------- geometry builder: everything is merged into one small mesh per chunk or limb ----------
const tplCache = {};
const tpl = (k, f) => { if (!tplCache[k]) { const g = f(), p = g.attributes.position.array, n = g.attributes.normal.array; tplCache[k] = { p, n, i: g.index ? g.index.array : Array.from({ length: p.length / 3 }, (_, i) => i) }; } return tplCache[k]; };
const T_BOX = () => tpl('box', () => new THREE.BoxGeometry(1, 1, 1));
const T_CYL = s => tpl('cyl' + s, () => new THREE.CylinderGeometry(1, 1, 1, s));
const T_BALL = q => tpl('ball' + q, () => new THREE.SphereGeometry(1, q ? 12 : 8, q ? 9 : 6));
const T_ROCK = () => tpl('rock', () => new THREE.DodecahedronGeometry(1, 0));
const T_RING = () => tpl('ring', () => { const g = new THREE.TorusGeometry(1, 0.11, 5, 18); g.rotateX(Math.PI / 2); return g; });
const T_ROOF = () => tpl('roof', () => { const s = new THREE.Shape([new THREE.Vector2(-.5, 0), new THREE.Vector2(.5, 0), new THREE.Vector2(0, 1)]); const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -.5); g.rotateY(Math.PI / 2); return g; });
const T_CROWN = v => tpl('crown' + v, () => {
  const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new THREE.Vector2(Math.max(0.01, Math.sin(Math.min(1, t * 1.5 + 0.1) * Math.PI / 2) * (1 - Math.pow(t, 2.2))), t)); }
  const g = new THREE.LatheGeometry(pts, 14), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + Math.sin(y * 40 + x * 16 + v * 2) * 0.2 + Math.sin(y * 17 - z * 13 + v) * 0.18; p.setX(i, x * n); p.setZ(i, z * n); }
  g.computeVertexNormals(); return g; });
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = V(), _t = V();
const rgbOf = c => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
// Lists that numbers are gathered in while a mesh is made. They are used again for the next one: thrown away each time, they were most of what the game left for the browser to clear up.
class Bag {
  constructor(T) { this.T = T; this.a = new T(3072); this.length = 0; }
  room(n) { let m = this.a.length; if (n <= m) return; while (m < n) m *= 2; const b = new this.T(m); b.set(this.a.subarray(0, this.length)); this.a = b; }
  push(...v) { const n = this.length; this.room(n + v.length); for (let k = 0; k < v.length; k++) this.a[n + k] = v[k]; this.length = n + v.length; }
  put(x, y, z) { const n = this.length; if (n + 3 > this.a.length) this.room(n + 3); const a = this.a; a[n] = x; a[n + 1] = y; a[n + 2] = z; this.length = n + 3; }
  static get(T) { const b = (Bag.free.get(T) || []).pop() || new Bag(T); b.length = 0; return b; }
  // hands out a copy cut to size and goes back on the pile
  done(T = this.T) { const r = new T(this.a.subarray(0, this.length)); let L = Bag.free.get(this.T); if (!L) Bag.free.set(this.T, L = []); if (L.length < 6 && this.a.length <= 786432) L.push(this); return r; }
}
Bag.free = new Map();
class Geo {
  constructor() { this.p = Bag.get(Float32Array); this.n = Bag.get(Int8Array); this.c = Bag.get(Uint8Array); this.d = Bag.get(Uint8Array); this.i = Bag.get(Uint32Array); this.base = null; }
  at(x, y, z, ry = 0, s = 1, rx = 0, rz = 0) { this.base = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(s, s, s)); return this; }
  off() { this.base = null; return this; }
  get count() { return this.p.length / 3; }
  raw(t, set, col, x, y, z, sx, sy, sz, ry, rx, rz, em, taper) {
    _m.compose(_t.set(x, y, z), _q.setFromEuler(_e.set(rx || 0, ry || 0, rz || 0, 'YXZ')), _s.set(sx, sy, sz));
    if (this.base) _m.premultiply(this.base);
    const e = _m.elements, b = this.p.length / 3, id = IDS[set] || 1, [r, g, bl] = rgbOf(col), P = t.p, N = t.n;
    for (let k = 0; k < P.length; k += 3) {
      let px = P[k], py = P[k + 1], pz = P[k + 2]; if (taper) { const f = lerp(taper[1], taper[0], py + 0.5); px *= f; pz *= f; }
      this.p.put(e[0] * px + e[4] * py + e[8] * pz + e[12], e[1] * px + e[5] * py + e[9] * pz + e[13], e[2] * px + e[6] * py + e[10] * pz + e[14]);
      const nx = N[k] / sx, ny = N[k + 1] / sy, nz = N[k + 2] / sz; let a = e[0] / sx * nx * 1 + e[4] / sy * ny + e[8] / sz * nz, bb = e[1] / sx * nx + e[5] / sy * ny + e[9] / sz * nz, c = e[2] / sx * nx + e[6] / sy * ny + e[10] / sz * nz;
      const l = Math.sqrt(a * a + bb * bb + c * c) || 1; this.n.put(a / l * 127, bb / l * 127, c / l * 127); this.c.put(r, g, bl); this.d.push(id, (em || 0) * 100);
    }
    for (let k = 0; k < t.i.length; k += 3) this.i.put(b + t.i[k], b + t.i[k + 1], b + t.i[k + 2]);
    return this;
  }
  box(w, h, d, set, col, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, em = 0) { return this.raw(T_BOX(), set, col, x, y, z, w, h, d, ry, rx, rz, em); }
  cyl(rt, rb, h, set, col, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, em = 0, seg = 9, sz = 1) { return this.raw(T_CYL(seg), set, col, x, y, z, 1, h, sz, ry, rx, rz, em, [Math.max(rt, .001), Math.max(rb, .001)]); }
  ball(r, set, col, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, em = 0, q = 0, rx = 0, ry = 0, rz = 0) { return this.raw(T_BALL(q), set, col, x, y, z, r * sx, r * sy, r * sz, ry, rx, rz, em); }
  rock(r, set, col, x, y, z, sy = .65, ry = 0, rx = 0, em = 0) { return this.raw(T_ROCK(), set, col, x, y, z, r, r * sy, r, ry, rx, 0, em); }
  ring(r, set, col, x, y, z, sz = 1, em = 0) { return this.raw(T_RING(), set, col, x, y, z, r, r, r * sz, 0, 0, 0, em); }
  roof(w, h, d, set, col, x, y, z, ry = 0) { return this.raw(T_ROOF(), set, col, x, y, z, w, h, d, ry); }
  crown(y0, h, r, col, x = 0, z = 0, v = 0, set = 'leaf', em = 0) { return this.raw(T_CROWN(v & 3), set, col, x, y0, z, r, h, r, v * 1.7, 0, 0, em); }
  // free triangle fan / quads for membranes
  tri(a, b, c, set, col, em = 0) { const i = this.p.length / 3, id = IDS[set], [r, g, bl] = rgbOf(col), u = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(V(c[0] - a[0], c[1] - a[1], c[2] - a[2])).normalize();
    for (const q of [a, b, c]) { this.p.push(...q); this.n.push(u.x * 127, u.y * 127, u.z * 127); this.c.push(r, g, bl); this.d.push(id, em * 100); } this.i.push(i, i + 1, i + 2); return this; }
  build() {
    const g = new THREE.BufferGeometry(), n = this.p.length / 3;
    g.setAttribute('position', new THREE.BufferAttribute(this.p.done(), 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.n.done(), 3, true));
    g.setAttribute('color', new THREE.BufferAttribute(this.c.done(), 3, true)); g.setAttribute('aD', new THREE.BufferAttribute(this.d.done(), 2));
    g.setIndex(new THREE.BufferAttribute(this.i.done(n > 65535 ? Uint32Array : Uint16Array), 1)); this.p = this.n = this.c = this.d = this.i = null; return g;
  }
  mesh(layer = 0, m = MAT) { const o = new THREE.Mesh(this.build(), m); o.castShadow = o.receiveShadow = true; o.layers.set(layer); return o; }
}
const node = (parent, x = 0, y = 0, z = 0) => { const o = new THREE.Object3D(); o.position.set(x, y, z); if (parent) parent.add(o); return o; };
const freeTree = o => { o.traverse(c => { if (c.skeleton) c.skeleton.dispose(); if (c.geometry && !c.geometry.userData.keep) c.geometry.dispose(); if (c.material && c.material !== MAT && c.material.userData.own) c.material.dispose(); }); if (o.parent) o.parent.remove(o); };

// ---------- glyph atlas ----------
const CHARS = ' .,:;\'`-_=+*|/\\^!Il1#$%&@08BHOQqpox()~<>vwMcCsSX{}';
const atlasC = document.createElement('canvas'); atlasC.width = atlasC.height = 512;
{ const g = atlasC.getContext('2d'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 62px "DejaVu Sans Mono", Menlo, Consolas, monospace';
  [...CHARS].forEach((c, i) => { g.save(); g.translate((i % 8) * 64 + 32, Math.floor(i / 8) * 64 + 33); g.scale(1.25, 1); g.fillText(c, 0, 0); g.restore(); }); }
const atlas = new THREE.CanvasTexture(atlasC); atlas.flipY = false; atlas.anisotropy = 4;
const setData = new Uint8Array(8 * 32 * 4);
Object.entries(SETS).forEach(([k, s]) => [...s].forEach((c, i) => setData[(IDS[k] * 8 + i) * 4] = Math.max(0, CHARS.indexOf(c))));
const setTex = new THREE.DataTexture(setData, 8, 32); setTex.needsUpdate = true;
const TARGETS = new Set(), target = (w, h) => { const t = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); t.depthTexture = new THREE.DepthTexture(w, h); t.depthTexture.type = THREE.UnsignedIntType; TARGETS.add(t); t.addEventListener('dispose', () => TARGETS.delete(t)); return t; };
const ESZ = [448, 224], HSZ = [1072, 512];
const envRT = target(...ESZ), heroRT = target(...HSZ);
const lampV = Array.from({ length: NL }, () => V(0, -999, 0)), lampC = Array.from({ length: NL }, () => V());
const CU = { env: { value: envRT.texture }, envD: { value: envRT.depthTexture }, her: { value: heroRT.texture }, herD: { value: heroRT.depthTexture },
  atlas: { value: atlas }, sets: { value: setTex }, view: { value: new THREE.Vector4() }, eg: { value: new THREE.Vector4() }, hg: { value: new THREE.Vector4() },
  lampS: { value: lampV.map(() => new THREE.Vector2()) }, lampC: { value: lampC }, res: { value: new THREE.Vector2() }, esz: { value: new THREE.Vector2(...ESZ) }, hsz: { value: new THREE.Vector2(...HSZ) },
  footS: { value: new THREE.Vector2() }, hoff: { value: new THREE.Vector2() }, moon: { value: 0 }, moonS: { value: new THREE.Vector2() }, wade: { value: V() }, flash: { value: 0 }, time: { value: 0 }, slashI: { value: 0 }, slashS: { value: new THREE.Vector2() }, slashC: { value: V(.75, .85, 1) },
  haze: { value: V(.11, .12, .19) }, hazeK: { value: 1 }, hurt: { value: 0 }, day: { value: 0 }, cloud: { value: 0 }, sunC: { value: V() }, sunD: { value: new THREE.Vector4(1, 0, 0, 0) }, grade: { value: V(1, 1, 1) } };
const composite = new THREE.Scene();
composite.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: CU, depthTest: true, depthFunc: THREE.AlwaysDepth, depthWrite: true, extensions: { fragDepth: true },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.0,1.0); }`,
  fragmentShader: `
  uniform sampler2D env, envD, her, herD, atlas, sets; uniform vec4 view, eg, hg; uniform vec2 lampS[${NL}], moonS, footS, hoff, res, esz, hsz; uniform vec3 lampC[${NL}], haze, slashC, grade; uniform vec3 wade; uniform float moon, flash, time, slashI, hazeK, hurt, day, cloud; uniform vec3 sunC; uniform vec4 sunD; uniform vec2 slashS; varying vec2 vUv;
  float hash(vec2 p){ p = mod(p, 1024.0); return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  float vn(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3.0-2.0*f); return mix(mix(hash(i), hash(i+vec2(1.0,0.0)), f.x), mix(hash(i+vec2(0.0,1.0)), hash(i+vec2(1.0,1.0)), f.x), f.y); }
  float leafLight(vec2 q){ return vn(q*vec2(0.55,0.8))*0.40 + vn(q*vec2(1.5,2.4) + 17.0)*0.38 + vn(q*vec2(3.7,6.1) + 5.0)*0.22; }
  float pick(vec2 cell){ float h = hash(cell), g = hash(floor(cell/vec2(5.0,1.0)) + 3.1); return floor((h < 0.55 ? g : h)*7.999); }
  float sym(vec2 q, vec2 size, float id, float slot){
    float gl = floor(texture2D(sets, vec2((slot+0.5)/8.0, (id+0.5)/32.0)).r*255.0 + 0.5);
    vec2 f = fract(q), a = (vec2(mod(gl,8.0), floor(gl/8.0)) + vec2(f.x, 1.0-f.y)*0.94 + 0.03)/8.0;
    vec2 gx = vec2(view.z/res.x/size.x/8.0, 0.0), gy = vec2(0.0, view.w/res.y/size.y/8.0);
    return textureGrad(atlas, a, gx*0.8, gy*0.8).a;
  }
  // the same letter turned to lie along the surface it is printed on
  float symT(vec2 q, vec2 size, float id, float slot, vec2 cs){
    vec2 d = (fract(q) - 0.5)*size, f = vec2(cs.x*d.x + cs.y*d.y, cs.x*d.y - cs.y*d.x)/size + 0.5; if(min(f.x, f.y) < 0.0 || max(f.x, f.y) > 1.0) return 0.0;
    float gl = floor(texture2D(sets, vec2((slot+0.5)/8.0, (id+0.5)/32.0)).r*255.0 + 0.5); vec2 a = (vec2(mod(gl,8.0), floor(gl/8.0)) + vec2(f.x, 1.0-f.y)*0.94 + 0.03)/8.0;
    return textureGrad(atlas, a, vec2(view.z/res.x/size.x/8.0*0.8, 0.0), vec2(0.0, view.w/res.y/size.y/8.0*0.8)).a;
  }
  void main(){
    vec2 p = view.xy + vUv*view.zw;
    vec2 ec = vec2(${CW}, ${CH}), hc = ec/${HK.toFixed(2)};
    vec2 ei = floor(p/ec), hp = p - hoff, hi = floor(hp/hc);
    vec2 eu = (ei - eg.xy + 0.5)/esz, hu = (hi - hg.xy + 0.5)/hsz;
    float ed = texture2D(envD, eu).x, hd = texture2D(herD, hu).x, eid = floor((texture2D(env, eu).a*255.0+0.5)/8.0);
    bool hasHero = texture2D(her, hu).a > 0.01;
    // someone hidden behind a tree, a roof or a hill still shows through as a scatter of symbols
    bool veiled = hasHero && hd >= ed && eid != ${IDS.water}.0 && hash(hi) < (eid == ${IDS.leaf}.0 ? 0.6 : 0.42);
    bool isHero = hasHero && (hd < ed || veiled);
    vec4 c = isHero ? texture2D(her, hu) : texture2D(env, eu);
    float sa = floor(c.a*255.0 + 0.5), id = floor(sa/8.0), an = (sa - id*8.0)*0.392699; if(an > 1.6) an -= 3.141593; vec2 cs = vec2(cos(an), sin(an));
    vec3 base = c.rgb;
    float lum = dot(base, vec3(0.3,0.55,0.15));
    base = mix(vec3(lum), base, isHero ? 1.1 : 0.9);
    vec3 col;
    if(isHero){
      vec2 size = hc;
      float shadeV = clamp((lum - 0.04)*1.35 + (hash(hi)-0.5)*0.12, 0.0, 0.999);
      float front = symT(hp/size, size, id, floor(shadeV*8.0), cs);
      float back = symT(hp/size + vec2(0.5,0.5), size, id, floor(hash(floor(hp/size+vec2(0.5,0.5)))*7.999), cs);
      col = base*0.24; base *= 1.14;
      col = mix(col, base*0.8, back);
      col = mix(col, base*1.6 + 0.02, front);
      vec2 st = 1.0/hsz;
      float edge = max(max(texture2D(herD, hu+vec2(st.x,0.0)).x, texture2D(herD, hu-vec2(st.x,0.0)).x), max(texture2D(herD, hu+vec2(0.0,st.y)).x, texture2D(herD, hu-vec2(0.0,st.y)).x)) - hd;
      col *= 1.0 - 0.6*smoothstep(0.0003, 0.002, edge);
      vec3 k = vec3(0.3,0.55,0.15);
      float seam = max(dot(texture2D(her, hu+vec2(st.x,0.0)).rgb, k), dot(texture2D(her, hu+vec2(0.0,st.y)).rgb, k)) - dot(c.rgb, k);
      col *= 1.0 - 0.42*smoothstep(0.06, 0.22, seam);
      col += vec3(0.10,0.12,0.18)*smoothstep(0.0006, 0.004, edge)*front;
      if(veiled) col *= 0.75;
    } else {
      bool water = id == ${IDS.water}.0, live = water || id == ${IDS.ember}.0;
      vec2 wv = live ? vec2(floor(time*(water ? 1.6 : 4.0) + hash(ei.yy)*3.0), 0.0) : vec2(0.0);
      base *= 0.93 + 0.14*hash(ei + 7.0 + wv);
      if(water) base *= 0.75 + 0.7*step(0.86, hash(floor(ei/vec2(3.0,1.0)) + wv*1.7));
      vec2 cen = view.xy + view.zw*0.5;
      float pav = step(2.5, id)*step(id, 3.5);
      // rock is set in big heavy letters, cut stone in larger ones, turf and snow in fine print
      float gs = id == ${IDS.rock}.0 ? 1.85 : id == ${IDS.stone}.0 || id == ${IDS.ice}.0 ? 1.3 : id == ${IDS.soil}.0 ? 0.7 : id == ${IDS.snow}.0 ? 0.8 : 1.0; vec2 gc = ec*gs, gi = gs == 1.0 ? ei + wv : floor(p/gc); if(id == ${IDS.soil}.0) base *= mix(1.75, 1.0, day); if(gs > 1.4) base *= 0.86 + 0.3*hash(gi + 3.0);
      float wet = mix(1.0, 0.55 + 0.75*hash(floor(ei/vec2(3.0,2.0)) + 9.0), pav);
      vec2 s3 = gc*0.58, p3 = cen + (p - cen)*0.955, p2 = cen + (p - cen)*0.98;
      float a3 = sym(p3/s3, s3, id, pick(floor(p3/s3)+31.0));
      float a2 = sym(p2/gc + vec2(0.5,0.43), gc, id, pick(floor(p2/gc+vec2(0.5,0.43))+17.0));
      float a1 = sym(p/gc, gc, id, pick(gi));
      float drop = sym(p/gc + vec2(-0.16,0.13), gc, id, pick(gi));
      col = base*mix(id == ${IDS.snow}.0 || water ? 0.26 : 0.09, 0.62, day);
      col = mix(col, base*mix(0.46, 0.7, day), a3);
      col = mix(col, base*mix(0.74, 0.9, day), a2*0.92);
      col *= 1.0 - mix(0.6, 0.4, day)*drop;
      col = mix(col, base*mix(1.62, 1.45, day)*wet + 0.014, a1*(0.55 + 0.45*min(1.0,wet)));
      // still water keeps a picture of what stands beside it: the bank and its trees, the hero, every lamp, and the broken moon
      if(water){ float rip = sin(ei.y*1.9 + time*1.7)*0.9 + sin(ei.y*0.7 - time*1.1)*0.7; vec2 m = vec2(ei.x + floor(rip + 0.5), 0.0); float ink = 0.45 + 0.55*a1; vec3 im = vec3(0.0); float k = 0.0;
        for(int i=1;i<16;i++){ vec4 s = texture2D(env, (vec2(m.x, ei.y + float(i)) - eg.xy + 0.5)/esz); float sid = floor((s.a*255.0 + 0.5)/8.0); if(sid > 0.5 && sid != ${IDS.water}.0){ float up = float(i); vec4 r = texture2D(env, (vec2(m.x, ei.y + up*2.0) - eg.xy + 0.5)/esz); if(floor((r.a*255.0 + 0.5)/8.0) != ${IDS.water}.0){ im = r.rgb; k = 1.0 - up/16.0; } break; } }
        vec2 hq = vec2(p.x + rip*0.05, 2.0*footS.y - p.y - 0.12); if(p.y < footS.y && footS.y - p.y < 2.2){ vec4 h = texture2D(her, (floor((hq - hoff)/hc) - hg.xy + 0.5)/hsz); if(h.a > 0.01){ im = h.rgb*1.2; k = 0.9; } }
        col = mix(col, im*vec3(0.7,0.82,1.0)*ink*mix(2.6, 1.5, day), k*0.8);
        // the current: long bright threads that drift and part; foam that laps at every bank and stone; rings around whoever wades
        float row = floor(ei.y*0.5), thr = vn(vec2(ei.x*0.045 - time*(0.35 + 0.3*hash(vec2(row, 2.0))), floor(ei.y + sin(ei.x*0.09 + time*0.4)*1.6 + 0.5)*0.83)), flow = smoothstep(0.74, 0.82, thr);
        col += vec3(0.42,0.56,0.74)*flow*ink*mix(0.62, 0.9, day);
        float bank = 0.0; for(int i=0;i<8;i++){ float a = float(i)*0.785, d = i < 4 ? 1.0 : 2.0; vec2 o = floor(vec2(cos(a*2.0 + (i < 4 ? 0.0 : 0.785)), sin(a*2.0 + (i < 4 ? 0.0 : 0.785)))*d*1.3 + 0.5); float f = floor((texture2D(env, eu + o/esz).a*255.0 + 0.5)/8.0); if(f > 0.5 && f != ${IDS.water}.0) bank += i < 4 ? 0.30 : 0.13; }
        float lap = 0.5 + 0.5*sin(time*1.3 + ei.x*0.21 + ei.y*0.4), fo = smoothstep(0.22, 0.75, bank*(0.55 + 0.75*lap) + (hash(ei + floor(time*2.5)) - 0.5)*0.35)*step(0.01, bank); col += vec3(0.62,0.72,0.86)*fo*(0.35 + 0.65*sym(p/ec + vec2(time*0.1, 0.0), ec, ${IDS.flower}.0, pick(ei + 5.0)))*mix(0.6, 1.0, day);
        float glare = 0.0; for(int i=0;i<${NL};i++){ vec2 l = p - lampS[i]; glare += dot(lampC[i], vec3(0.33))*exp(-dot(l,l)*0.35); } glare = 1.0/(1.0 + glare*5.0);
        if(wade.z > 0.01){ vec2 d = ((ei + 0.5)*ec - wade.xy)*vec2(1.0, 1.667); float R = length(d); col += vec3(0.6,0.72,0.92)*smoothstep(0.55, 0.95, sin(R*9.0 - time*(4.0 + 4.0*wade.z)))*exp(-R*(1.6 - 0.6*wade.z))*step(0.25, R)*wade.z*ink*mix(1.1, 1.3, day); }
        for(int i=0;i<${NL};i++){ vec2 l = lampS[i] - vec2((ei.x + rip*0.8 + 0.5)*ec.x, p.y); if(l.y > 0.0 && l.y < 6.0) col += lampC[i]*ink*0.5*exp(-l.x*l.x*9.0)*exp(-l.y*0.55); }
        if(moon > 0.01){ vec2 q = ((ei + 0.5)*ec - moonS)*vec2(1.0,1.5); q.x += rip*(0.05 + 0.05*max(0.0, -q.y)); float R = length(q), cr = abs(q.x + 0.16*sin(q.y*5.0) + 0.1*q.y), disc = (1.0 - smoothstep(1.15, 1.3, R))*smoothstep(0.03, 0.12, cr), tail = exp(-q.x*q.x*1.6)*smoothstep(-5.5, -1.0, q.y)*step(q.y, 0.0)*step(0.45, hash(vec2(floor(ei.x/3.0), ei.y) + floor(time*1.6)));
          col += vec3(0.78,0.84,1.0)*moon*ink*(disc*0.85 + tail*0.30 + 0.10*exp(-R*0.5)); }
        col *= glare; }
      // outlines: where one thing stands in front of another its rim is drawn with a stroke that follows the edge, and what lies behind falls into shade
      if(id > 0.5 && !water && id != ${IDS.leaf}.0 && id != ${IDS.flower}.0){ vec2 st = 1.0/esz; float k = 189.0;
        float l = (texture2D(envD, eu - vec2(st.x, 0.0)).x - ed)*k, r = (texture2D(envD, eu + vec2(st.x, 0.0)).x - ed)*k, dn = (texture2D(envD, eu - vec2(0.0, st.y)).x - ed)*k, up = (texture2D(envD, eu + vec2(0.0, st.y)).x - ed)*k;
        float side = max(l, r), over = max(up, dn), rim = smoothstep(0.28, 0.5, max(side, over));
        float slot = side > 0.28 && over > 0.28 ? ((r > l) == (up > dn) ? 3.0 : 2.0) : side > over ? 0.0 : 1.0;
        col *= 1.0 - 0.42*smoothstep(0.3, 0.9, max(max(-l, -r), max(-up, -dn)));
        col = mix(col, base*mix(2.0, 1.7, day) + 0.03, rim*(0.22 + 0.7*sym(p/ec, ec, ${IDS.line}.0, slot))); }
    }
    if(id < 0.5) col = vec3(0.012,0.012,0.022);
    if(!isHero){ float near = 0.0; for(int i=0;i<8;i++){ float a = float(i)*0.785; vec2 q = hp + vec2(cos(a), sin(a))*0.085;
        vec2 u = (floor(q/hc) - hg.xy + 0.5)/hsz; near += step(texture2D(herD, u).x, 0.999); }
      col *= 1.0 - 0.45*min(1.0, near/3.0); }
    if(!isHero){ vec2 d = (p - footS)*vec2(1.0,2.2); col *= 1.0 - 0.45*exp(-dot(d,d)*7.0); }
    if(sunD.w > 0.01){ // light falling through leaves: pools that stretch away from the sun as it sinks, lit one symbol at a time
      vec2 c = isHero ? footS + vec2(0.0, 0.5) : (ei + 0.5)*ec, d = sunD.xy; float m = 0.0;
      for(int i=0;i<4;i++){ float t = float(i)/3.0; m = max(m, leafLight(c - d*sunD.z*t)*(1.0 - 0.10*t)); }
      float lit = smoothstep(0.56, 0.74, m);
      col *= 1.0 - sunD.w*0.34*(1.0 - lit)*step(0.5, day + 0.4);
      col += (col*1.15 + base*0.12)*sunC*lit*sunD.w*(isHero ? 0.5 : 1.0);
      float sh = vn(vec2(dot(p, vec2(-d.y, d.x))*0.85, 3.0)); vec2 up = vUv; // slanted shafts when the sun is low
      col += sunC*0.10*sunD.w*smoothstep(1.2, 3.2, sunD.z)*smoothstep(0.52, 0.86, sh)*smoothstep(0.15, 1.0, up.y);
    }
    if(cloud > 0.0){ vec2 q = p*0.16 + vec2(time*0.045, time*0.012); float cl = sin(q.x*1.3 + sin(q.y*1.7 + 1.0)*1.4)*sin(q.y*1.1 - 0.4 + sin(q.x*0.8)*1.2); col *= 1.0 - cloud*0.42*smoothstep(0.05, 0.6, cl); }
    float n = 0.5 + 0.5*sin(p.x*0.9 + time*0.25 + sin(p.y*1.7))*sin(p.y*1.1 - time*0.18);
    col = mix(col, haze, clamp((smoothstep(1.0, 9.0, p.y - view.y - view.w*0.5)*0.45 + n*0.06)*hazeK, 0.0, 0.8));
    vec2 sl = p - slashS; col += slashI*slashC*(0.5*exp(-dot(sl,sl)*3.0) + 0.6*exp(-dot(sl,sl)*40.0));
    vec3 glow = vec3(0.0); for(int i=0;i<${NL};i++){ vec2 l = p - lampS[i]; float r = dot(l,l); if(r > 60.0 || lampC[i].x + lampC[i].z < 0.004) continue; if(r < 9.0) glow += lampC[i]*(0.16*exp(-r*0.9) + 0.36*exp(-r*14.0)); l.y = (l.y + 0.7)*1.35; r = dot(l,l); if(r < 40.0) glow += (col*2.6 + base*0.16)*lampC[i]*(0.75*exp(-r*0.13) + 0.6*exp(-r*0.9)); }
    col += flash*vec3(0.22,0.25,0.36)*(0.4 + lum*2.0);
    col = col*grade + glow;
    if(isHero){ float m = max(max(col.r, col.g), col.b); if(m > 0.5) col *= (0.5 + 0.55*(1.0 - exp((0.5 - m)*0.85)))/m; } // bright cloth keeps its letters even beside a lantern
    vec2 e = vUv - 0.5; float vg = dot(e,e); col *= 1.0 - vg*0.55; col = mix(col, vec3(0.55,0.03,0.05), hurt*smoothstep(0.12, 0.5, vg));
    gl_FragColor = vec4(col, 1.0);
    gl_FragDepthEXT = min(ed, isHero ? hd : ed);
  }` })));
const flatCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

// ---------- ground texture: a 64x64 unit window that wraps around the world; every chunk paints its own square ----------
const GT = 128, gtA = new Uint16Array(GT * GT * 4), gtB = new Uint8Array(GT * GT * 4), gtF = new Float32Array(GT * GT * 2); // gtF: height and thickness once more, for the grass to look up
const gtTexA = new THREE.DataTexture(gtA, GT, GT, THREE.RGBAFormat, THREE.HalfFloatType), gtTexB = new THREE.DataTexture(gtB, GT, GT);
for (const t of [gtTexA, gtTexB]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; }
const OU = { right: { value: RIGHT }, time: { value: 0 }, lamp: { value: lampV }, lampC: { value: lampC }, flash: { value: 0 }, atlas: { value: atlas }, mid: { value: new THREE.Vector2() }, hero: { value: V() }, amb: { value: V(1, 1, 1) }, gA: { value: gtTexA }, gB: { value: gtTexB }, wind: { value: 1 } };
const inst = (geo, attrs, n) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', geo.attributes.position); g.setIndex(geo.index);
  for (const [k, [arr, size]] of Object.entries(attrs)) g.setAttribute(k, new THREE.InstancedBufferAttribute(arr, size)); g.instanceCount = n; return g; };
// Which blades to draw: those in squares the view can see, and there no more than grow. Looked at again when the view has moved a step.
const Blades = { at: null, fit() { const a = this.at, f = Cam.focus, S = this.S, mx = OU.mid.value.x, mz = OU.mid.value.y; if (a && a.lim === this.lim && Math.abs(a.x - f.x) + Math.abs(a.z - f.z) + Math.abs(a.y - f.y) < 1 && Math.abs(a.yaw - Cam.axY) < .04 && Math.abs(a.pit - Cam.axP) < .04 && Cam.vw < a.vw + .4 && Cam.vh < a.vh + .4) return;
  this.at = { x: f.x, y: f.y, z: f.z, yaw: Cam.axY, pit: Cam.axP, vw: Cam.vw, vh: Cam.vh, lim: this.lim }; const G = grass.geometry, p = G.attributes.iPos, q = G.attributes.iA, dp = p.array, dq = q.array, { P, A, lim } = this, X = Cam.vx(f), Y = Cam.vy(f), W = Cam.vw / 2 + 2.6, H = Cam.vh / 2 + 2.6, wrap = (v, m) => m + (((v - m) % S) + S) % S - S / 2, t = { x: 0, y: 0, z: 0 }; let n = 0;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { t.x = wrap(i + .5, mx); t.z = wrap(j + .5, mz); if (Math.abs(Cam.vx(t) - X) > W) continue; const gx = Math.floor(t.x) * 2, gz = Math.floor(t.z) * 2; let d = 0, lo = 1e9, hi = -1e9; for (let v = -1; v < 3; v++) for (let u = -1; u < 3; u++) { const o = ((gx + u & 127) + (gz + v & 127) * 128) * 2; if (gtF[o + 1] > d) d = gtF[o + 1]; if (gtF[o] < lo) lo = gtF[o]; if (gtF[o] > hi) hi = gtF[o]; } if (!d) continue;
    t.y = hi; if (Cam.vy(t) - Y < -H) continue; t.y = lo; if (Cam.vy(t) - Y > H) continue; d += .002; for (const k of this.own[i + j * S]) { if (k >= lim || A[k * 4 + 3] > d) continue; dp[n * 2] = P[k * 2]; dp[n * 2 + 1] = P[k * 2 + 1]; const b = k * 4, o = n * 4; dq[o] = A[b]; dq[o + 1] = A[b + 1]; dq[o + 2] = A[b + 2]; dq[o + 3] = A[b + 3]; n++; } }
  G.instanceCount = n; if (n) { p.updateRange.count = n * 2; q.updateRange.count = n * 4; p.needsUpdate = q.needsUpdate = true; } } };
const grass = (() => { // one patch of blades wraps around the camera and covers the whole world
  const PATCH = 26, n = TOUCH ? 26000 : 52000, P = new Float32Array(n * 2), A = new Float32Array(n * 4), r = makeRng(5);
  for (let i = 0; i < n; i++) { const x = r.f(0, PATCH), z = r.f(0, PATCH), clump = 0.65 + 0.55 * Math.max(0, Math.sin(x * 2.3) * Math.sin(z * 1.9)); P.set([x, z], i * 2); A.set([r.f(.13, .34) * clump, r.f(-1, 1), r.f(0, 6.28), r()], i * 4); }
  // sorted into squares a step wide, so that only the squares in view need drawing
  const T = PATCH * PATCH, own = Array.from({ length: T }, () => []); for (let i = 0; i < n; i++) own[Math.min(PATCH - 1, P[i * 2] | 0) + Math.min(PATCH - 1, P[i * 2 + 1] | 0) * PATCH].push(i);
  Object.assign(Blades, { S: PATCH, n, lim: n, P: P.slice(), A: A.slice(), own: own.map(a => Uint32Array.from(a)) });
  const blade = new THREE.PlaneGeometry(1, 1, 1, 2); blade.translate(0, 0.5, 0);
  const m = new THREE.Mesh(inst(blade, { iPos: [P, 2], iA: [A, 4] }, n), new THREE.ShaderMaterial({ uniforms: OU, side: THREE.DoubleSide,
    vertexShader: `attribute vec2 iPos; attribute vec4 iA; uniform float time, flash, wind; uniform vec3 lamp[${NL}], lampC[${NL}], hero, amb, right; uniform vec2 mid; uniform sampler2D gA, gB; varying vec3 vC;
    void main(){ float v = position.y; float S = ${PATCH.toFixed(1)};
      vec3 p = vec3(0.0); p.xz = mid + mod(iPos - mid, S) - S*0.5;
      vec4 g = texture2D(gA, p.xz/64.0); if(iA.w + 0.001 > g.g){ vC = vec3(0.0); gl_Position = vec4(0.0,0.0,-2.0,1.0); return; }
      vec4 tint = texture2D(gB, p.xz/64.0); p.y = g.r; float hh = iA.x*(0.45 + g.b);
      float w = (sin(time*1.9 + p.x*1.3 + p.z*0.8 + iA.z)*0.35 + sin(time*0.7 + p.x*0.4)*0.25)*wind;
      vec2 away = p.xz - hero.xz; float push = max(0.0, 1.0 - length(away)/0.55);
      p.xz += right.xz*((iA.y*0.55 + w*0.45)*hh*v*v + position.x*(0.009 + 0.009*fract(iA.w*7.0))*(1.0 - v*0.85)); p.y += v*hh*(1.0 - 0.18*v*v)*(1.0 - 0.6*push); p.z += cos(iA.z)*0.35*hh*v*v;
      p.xz += normalize(away + vec2(0.001))*push*v*0.25;
      vec3 ic = tint.rgb*(0.75 + 0.5*fract(iA.w*13.0));
      vC = ic*(0.45 + 0.95*v)*amb + flash*vec3(0.25,0.3,0.4)*v;
      for(int i=0;i<${NL};i++){ vec3 d = lamp[i] - p; vC += ic*lampC[i]*3.0/(1.0 + 0.55*dot(d,d)); }
      gl_Position = projectionMatrix*viewMatrix*vec4(p,1.0); }`,
    fragmentShader: `varying vec3 vC; void main(){ gl_FragColor = vec4(vC,1.0); }` }));
  for (const k of ['iPos', 'iA']) m.geometry.attributes[k].setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; over.add(m); return m;
})();

// ---------- loose symbols: weather, sparks, blood, magic ----------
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
const pickC = s => s[Math.floor(rnd(0, s.length - 0.001))];
const jit = (c, k = 0.2) => { const f = 1 + rnd(-k, k); return [c[0] * f, c[1] * f, c[2] * f]; };
const setP = (ps, i, x, y, z) => ps.m.geometry.attributes.iPos.setXYZ(i, x, y, z);
const flush = ps => ps.m.geometry.attributes.iPos.needsUpdate = true;
const WX = { // weather looks: colour, symbols, fall speed, sideways drift, size
  rain: { c: [.5, .56, .72], ch: '||/\'', v: .9, dx: .8, s: [.07, .17], n: 700, splash: 1 }, storm: { c: [.55, .6, .78], ch: '||//', v: 1.3, dx: 2.4, s: [.09, .2], n: 800, splash: 1 },
  snow: { c: [.8, .84, .95], ch: '*.o\'', v: .13, dx: .7, s: [.04, .1], n: 520 }, blizzard: { c: [.8, .84, .95], ch: '*.-~', v: .42, dx: 4.5, s: [.05, .13], n: 800 },
  ash: { c: [.6, .42, .36], ch: '.,*;', v: .08, dx: .9, s: [.04, .08], n: 380 }, clear: { n: 0 }, fog: { n: 0 }, petals: { c: [.75, .3, .3], ch: '*,\'', v: .1, dx: 1.2, s: [.05, .09], n: 120 }, blossom: { c: [.95, .7, .8], ch: '*.\'', v: .07, dx: 1, s: [.04, .08], n: 110 } };
const Weather = { kind: 'rain', amount: 1, ps: glyphs(over, 800, () => ({ c: [.5, .56, .72], ch: '|', s: .1 })), splash: glyphs(over, 420, () => ({ c: jit([.66, .72, .9]), ch: pickC('o*.\'+'), s: rnd(.035, .075) })), mist: glyphs(over, 260, () => ({ c: jit([.5, .52, .68]), ch: pickC('.:\''), s: rnd(.04, .07) })),
  amt: 1, next: null, set(kind, now) { if (kind === this.kind && this.ready) { this.next = null; return; } if (!now && this.ready) { this.next = kind; return; } this.amt = now ? 1 : 0; this.next = null; this.kind = kind; this.ready = true; const w = WX[kind], a = this.ps.m.geometry.attributes; this.ps.m.geometry.instanceCount = Math.max(1, w.n); if (!w.n) return;
    for (let i = 0; i < w.n; i++) { const c = jit(w.c); a.iCol.setXYZ(i, ...c); a.iA.setXY(i, CHARS.indexOf(pickC(w.ch)), rnd(...w.s)); } a.iCol.needsUpdate = a.iA.needsUpdate = true; } };
Weather.ps.m.material = gmat.clone(); Weather.ps.m.material.uniforms = Object.assign({}, OU, { k: { value: 1 } });
let groundAt = () => 0;
function pool(n, chars, size) {
  const ps = glyphs(over, n, () => ({ c: [1, 1, 1], ch: pickC(chars), s: rnd(size[0], size[1]) })), items = Array.from({ length: n }, () => ({ life: 0, p: V(), v: V(), grav: 0, fl: 0 })), col = ps.m.geometry.attributes.iCol; let next = 0, live = 0;
  return {
    spawn(x, y, z, vx, vy, vz, life, grav, c) { const o = items[next]; if (o.life <= 0) live++; o.p.set(x, y, z); o.v.set(vx, vy, vz); o.life = life; o.grav = grav; o.fl = grav > 0 ? groundAt(x, z) + .06 : -99; const j = jit(c, .3); col.setXYZ(next, j[0], j[1], j[2]); col.needsUpdate = true; next = (next + 1) % n; },
    update(dt) { if (!live) return; for (let i = 0; i < n; i++) { const o = items[i]; if (o.life <= 0) continue; o.life -= dt; if (o.life <= 0) { live--; setP(ps, i, 0, -990, 0); continue; } o.v.y -= o.grav * dt; o.p.addScaledVector(o.v, dt); if (o.p.y < o.fl) { o.p.y = o.fl; o.v.set(0, 0, 0); } setP(ps, i, o.p.x, o.p.y, o.p.z); } flush(ps); },
  };
}
const chips = pool(260, '*,\'x', [.05, .1]), leaves = pool(420, '^/\\|*,', [.07, .13]), dust = pool(420, '.:*o~', [.06, .15]), sparks = pool(520, '+*.', [.05, .1]), runes = pool(260, '<>^+x{}*', [.08, .16]);
const POOLS = [chips, leaves, dust, sparks, runes];
function spray(ps, p, n, speed, life, grav, c, up = 1) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), v = rnd(.2, 1) * speed; ps.spawn(p.x + rnd(-.1, .1), p.y + rnd(-.1, .1), p.z + rnd(-.1, .1), Math.cos(a) * v, rnd(-.2, 1) * speed * up, Math.sin(a) * v, rnd(.5, 1) * life, grav, c); } }
const slashG = node(over);
glyphs(slashG, 220, i => { const u = i / 220, a = lerp(-1.5, 1.5, u), w = Math.sin(u * Math.PI), r = 1.25 + rnd(-1, 1) * 0.07 * w; return { p: [Math.sin(a) * r, 0.25 - u * 0.5 + rnd(-.03, .03), Math.cos(a) * r - 0.35], c: jit([1, 1, 1], .1), ch: pickC('=-~\\'), s: 0.035 + 0.09 * w }; });

// ---------- view ----------
const flatGrid = (cam, rt, cw, ch, l, b, w, h, ox = 0, oy = 0) => {
  const i0 = Math.floor((l - ox) / cw), j0 = Math.floor((b - oy) / ch), nx = Math.min(rt.width, Math.ceil(w / cw) + 2), ny = Math.min(rt.height, Math.ceil(h / ch) + 2);
  cam.left = i0 * cw + ox; cam.right = (i0 + nx) * cw + ox; cam.bottom = j0 * ch + oy; cam.top = (j0 + ny) * ch + oy; cam.updateProjectionMatrix(); rt.viewport.set(0, 0, nx, ny); return [i0, j0];
};
// drops the drawing resolution (and some grass) by itself on machines that cannot keep up, and climbs back when they can
const Auto = { k: 1, top: 1, slow: 0, fast: 0, update(raw) { if (raw > .25) return; const f = this.f = lerp(this.f || raw, raw, .06); if (f > 1 / 40) { this.fast = 0; this.slow += raw; } else { this.slow = Math.max(0, this.slow - raw); this.fast = f < 1 / 54 ? this.fast + raw : 0; } if (this.slow > 1.5 && this.k > .3) { this.top = this.k; this.set(Math.max(.3, this.k * .75)); } else if (this.fast > 25 && this.k < 1) { this.set(Math.min(1, this.k * 1.15)); } },
  set(k) { this.k = k; this.slow = this.fast = 0; this.f = 0; Blades.lim = Math.round(Blades.n * lerp(.45, 1, clamp((k - .3) / .7))); resize(); } };
function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 2), cap = (TOUCH ? 1.0e6 : 1.8e6) * (typeof Settings !== 'undefined' ? Settings.res : 1) * Auto.k;
  let w = innerWidth * dpr, h = innerHeight * dpr; const k = Math.min(1, Math.sqrt(cap / (w * h))); w = Math.max(2, Math.round(w * k)); h = Math.max(2, Math.round(h * k)); renderer.setSize(w, h, false); CU.res.value.set(w, h);
}
addEventListener('resize', resize);
// The view may turn and tilt around you. The grid of letters is pinned to an anchor in the world: while the view is still it never moves,
// and when the view turns the anchor follows you, so the world wheels around your feet instead of around some far-off corner of the map.
const _see = { x: 0, y: 0, z: 0 };
const Cam = { focus: V(), zoom: 0, auto: 0, shake: 0, vw: 10, vh: 7, yaw: 0, yawT: 0, pitch: EL, pitchT: EL, an: V(), ox: 0, oy: 0, off: V(), offT: V(), close: 0, closeT: 0, tilt: 0, tiltT: 0,
  vx(p) { return (p.x - this.an.x) * RIGHT.x + (p.z - this.an.z) * RIGHT.z + this.ox; },
  vy(p) { return (p.x - this.an.x) * UP.x + (p.y - this.an.y) * UP.y + (p.z - this.an.z) * UP.z + this.oy; },
  deep(p) { return (p.x - this.an.x) * BACK.x + (p.y - this.an.y) * BACK.y + (p.z - this.an.z) * BACK.z; },
  at(x, y, d, o) { x -= this.ox; y -= this.oy; return o.set(this.an.x + RIGHT.x * x + UP.x * y + BACK.x * d, this.an.y + UP.y * y + BACK.y * d, this.an.z + RIGHT.z * x + UP.z * y + BACK.z * d); },
  turn(yaw, pitch) { const f = this.focus, x = this.vx(f), y = this.vy(f); this.an.copy(f); this.ox = x; this.oy = y; const s = Math.sin(yaw), c = Math.cos(yaw), S = Math.sin(pitch), C = Math.cos(pitch); this.axY = yaw; this.axP = pitch; RIGHT.set(c, 0, -s); FLAT.set(s, 0, c); BACK.set(s * C, S, c * C); UP.set(-s * S, C, -c * S); CUT.uAway.value.set(-s, -c); },
  // from a push of the stick or keys to a direction in the world
  world(x, z) { return [RIGHT.x * x + FLAT.x * z, RIGHT.z * x + FLAT.z * z]; },
  update(dt, tx, ty, tz, snap) {
    const ek = snap ? 1 : 1 - Math.exp(-dt * 7), sk = snap ? 1 : 1 - Math.exp(-dt * 3.2); this.yaw += angleDiff(this.yawT, this.yaw) * ek; this.pitch += (this.pitchT - this.pitch) * ek; this.off.lerp(this.offT, sk); this.close += (this.closeT - this.close) * sk; this.tilt += (this.tiltT - this.tilt) * sk; tx += this.off.x; ty += this.off.y; tz += this.off.z;
    if (snap) this.focus.set(tx, ty, tz); const pit = clamp(this.pitch + this.tilt, .3, 1.15); if (snap || Math.abs(angleDiff(this.yaw, this.axY || 0)) > .0004 || Math.abs(pit - (this.axP || EL)) > .0004) this.turn(this.yaw, pit);
    this.shake *= Math.exp(-dt * 5); if (snap) this.focus.set(tx, ty, tz); else this.focus.lerp(_t.set(tx, ty, tz), 1 - Math.exp(-dt * 6));
    const asp = renderer.domElement.width / renderer.domElement.height; this.vh = clamp((asp < 1 ? 10.5 : 8.4) + this.zoom + this.auto - this.close, 3.6, 15); this.vw = this.vh * asp; if (this.vw > 25) { this.vw = 25; this.vh = 25 / asp; }
    const f = this.focus, t = CU.time.value, sh = this.shake * (Settings.shake ? 1 : 0), cx = this.vx(f) + Math.sin(t * 71) * sh, cy = this.vy(f) + Math.cos(t * 63) * sh;
    // cameras sit far back from the focus so depth stays precise anywhere on the map
    const d = 80 + this.deep(f); for (const c of [envCam, heroCam, viewCam]) { this.at(0, 0, d, c.position); c.quaternion.setFromEuler(_e.set(-pit, this.axY, 0, 'YXZ')); c.updateMatrixWorld(); }
    Object.assign(viewCam, { left: cx - this.vw / 2, right: cx + this.vw / 2, bottom: cy - this.vh / 2, top: cy + this.vh / 2 }); viewCam.updateProjectionMatrix();
  },
  // is this in the picture, give or take m?
  sees(x, y, z, m) { const p = _see; p.x = x; p.y = y; p.z = z; return Math.abs(this.vx(p) - this.vx(this.focus)) < this.vw / 2 + m && Math.abs(this.vy(p) - this.vy(this.focus)) < this.vh / 2 + m; },
  toGround(cx, cy, y) { const r = renderer.domElement.getBoundingClientRect(), sx = lerp(viewCam.left, viewCam.right, (cx - r.left) / r.width), sy = lerp(viewCam.top, viewCam.bottom, (cy - r.top) / r.height), p = this.at(sx, sy, 0, V()), k = (y - p.y) / BACK.y; return { x: p.x + BACK.x * k, z: p.z + BACK.z * k }; },
  toScreen(x, y, z) { const p = { x, y, z }, sy = this.vy(p); return [(this.vx(p) - viewCam.left) / (viewCam.right - viewCam.left) * innerWidth, (viewCam.top - sy) / (viewCam.top - viewCam.bottom) * innerHeight]; } };
let shadeN = 0;
function renderFrame() {
  if (grass.visible) Blades.fit();
  const vw = viewCam.right - viewCam.left, vh = viewCam.top - viewCam.bottom, l = viewCam.left, b = viewCam.bottom;
  const eg = flatGrid(envCam, envRT, CW, CH, l, b, vw, vh), hg = flatGrid(heroCam, heroRT, CW / HK, CH / HK, l, b, vw, vh, CU.hoff.value.x, CU.hoff.value.y);
  CU.eg.value.set(eg[0], eg[1], 0, 0); CU.hg.value.set(hg[0], hg[1], 0, 0); CU.view.value.set(l, b, vw, vh);
  lampV.forEach((p, i) => CU.lampS.value[i].set(Cam.vx(p), Cam.vy(p)));
  renderer.setClearColor(0x000000, 0);
  renderer.setRenderTarget(envRT); renderer.clear(); // shadows are drawn anew every frame while things move fast, every other frame while they do not
  const calm = playing && P1 && P1.combat <= 0 && !P1.riding && P1.s.speed < 1.8; renderer.shadowMap.autoUpdate = !(calm && ++shadeN & 1); renderer.render(world, envCam); world.matrixWorldAutoUpdate = false;
  renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(heroRT); renderer.clear(); renderer.render(world, heroCam); world.matrixWorldAutoUpdate = true;
  renderer.setRenderTarget(null); renderer.clear(); renderer.render(composite, flatCam); renderer.render(over, viewCam);
}
// weather, splashes and mist stay around the player
function updateWeather(time, outdoors) {
  const f = Cam.focus, w = WX[Weather.kind], hw = Cam.vw / 2, cx = Cam.vx(f), cy = Cam.vy(f), ps = Weather.ps;
  const wd = clamp(time - (Weather.lt || time), 0, .1); Weather.lt = time; if (Weather.next) { Weather.amt -= wd / 3.5; if (Weather.amt <= 0 || !w.n) { Weather.ready = false; const k = Weather.next; Weather.set(k); } } else Weather.amt = Math.min(1, Weather.amt + wd / 7); const wn = w.n ? Math.max(1, Math.round(w.n * clamp(Weather.amt))) : 0; ps.m.geometry.instanceCount = Math.max(1, wn); ps.m.visible = outdoors && wn > 0; Weather.splash.m.visible = outdoors && !!w.splash; ps.m.material.uniforms.k.value = Cam.vh / 8.5;
  if (ps.m.visible) { const d0 = Cam.deep(f); for (let i = 0; i < wn; i++) { const d = ps.d[i]; let k = (d[1] - time * w.v * (1 + d[3] * .4)) % 1; if (k < 0) k++; const sw = w.v < .5 ? Math.sin(time * .8 + i) * .35 : 0;
    let px = d[0] * 2.6 - 1.3 - (1 - k) * -w.dx / hw * 1.0 * (w.v < .5 ? 1 : 1); px = ((px + 1.3) % 2.6 + 2.6) % 2.6 - 1.3; const X = cx + px * hw + sw, Y = cy + (k - .5) * Cam.vh * 1.15, D = d0 + 8 + d[2] * 6; Cam.at(X, Y, D, _t); setP(ps, i, _t.x, _t.y, _t.z); } flush(ps); }
  const hs = (i, q) => { const n = Math.sin((q % 997) * 12.9898 + i * 78.233) * 43758.5453; return n - Math.floor(n); };
  Weather.splash.m.geometry.instanceCount = Math.max(1, Math.round(420 * clamp(Weather.amt))); if (Weather.splash.m.visible) { Weather.splash.d.forEach((d, i) => { const c = time * 2.4 + d[3], n = Math.floor(c), q = c - n; if (q > .3) return setP(Weather.splash, i, 0, -990, 0); const x = f.x + (hs(i, n) - .5) * 18, z = f.z + (hs(i, n + 3.7) - .5) * 18; setP(Weather.splash, i, x, Math.max(0, groundAt(x, z)) + .1 + q * .14, z); }); flush(Weather.splash); }
  const wrap = (v, c) => (((v - c) % 16) + 24) % 16 - 8 + c, base = f.y - .9;
  if (Weather.mist.m.visible) { const a = Weather.mist.m.geometry.attributes.iPos.array, D = Weather.mist.d; for (let i = 0; i < D.length; i++) { const d = D[i]; a[i * 3] = wrap(d[0] * 16 + Math.sin(time * .3 + i) * .4, f.x); a[i * 3 + 1] = base + .3 + d[1] * 1.6 + Math.sin(time * .5 + i * 2) * .1; a[i * 3 + 2] = wrap(d[2] * 16, f.z); } flush(Weather.mist); }
}
