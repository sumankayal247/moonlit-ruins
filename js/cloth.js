'use strict';
// Cloaks, coats, robes and tabards: small sheets of real cloth pinned to the shoulders or the belt. They swing after a turn, catch the wind, part around the legs and settle.
const Cloth = (() => {
  const TAU = Math.PI * 2, _p = V(), _q = V(), _i = new THREE.Quaternion(), _s = V(), _r = V();
  const torn = (u, o) => o.rag ? 1 - o.rag * (.5 + .3 * Math.sin(u * 31 + 1) + .2 * Math.sin(u * 57)) : 1; // a hem that has been through hedges
  // angle 0 is straight behind you, half a turn is straight in front
  const restCape = (u, v, o) => { const w = lerp(.36, .84, Math.pow(v, .8)) * o.w, x = u - .5; return [x * w, .56 - v * o.len * torn(u, o), -.16 * o.w - v * .25 + x * x * .24 * (1 - v) - Math.cos(x * 22) * .026 * Math.min(1, v * 3)]; };
  const restSkirt = (u, v, o) => { const a = o.mid + (o.wrap ? u * TAU : (u - .5) * 2 * o.arc), r = lerp(o.r0, o.r1, Math.pow(v, .85)) + Math.cos(a * 7) * .014 * v; return [Math.sin(a) * r, .015 - v * o.len * torn(u, o), -Math.cos(a) * r * .88]; };
  // cloth is dull where metal shines, but flashes with the body when it is hit
  const weave = m => { const w = charMat(); w.shininess = 6; w.specular.setHex(0x0c0e14); w.userData.own = true; w.userData.tint = m.mat.userData.tint; return w; };
  // o: cape? c(olour), hem, set, nx, ny, len, w | mid, arc, wrap, r0, r1
  function add(m, o) {
    const { nx: NX, ny: NY } = o, n = NX * NY, cols = o.wrap ? NX : NX - 1, rest = o.cape ? restCape : restSkirt, pin = o.cape ? m.torso : m.hips, R = new Float32Array(n * 3), P = new Float32Array(n * 3), Q = new Float32Array(n * 3);
    const color = new Uint8Array(n * 3), aD = new Uint8Array(n * 2), idx = [], La = [], Lb = [], Ll = [], Lk = [], b2 = m.bulk;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, u = i / (o.wrap ? NX : NX - 1), v = j / (NY - 1); R.set(rest(u, v, o), k * 3); const hem = o.hem !== undefined && (j === NY - 1 || o.edge && !o.wrap && (i === 0 || i === NX - 1) || o.edge && o.wrap && i === NX / 2), c = rgbOf(hem ? o.hem : o.c), f = (hem ? 1 : (i % 2 ? .84 : 1.06)) * lerp(1.05, .82, v); color.set(c.map(q => Math.min(255, q * f)), k * 3); aD.set([IDS[o.set || 'cloth'], hem && o.glow || o.em || 3], k * 2); }
    for (let j = 0; j < NY - 1; j++) for (let i = 0; i < cols; i++) { const a = j * NX + i, b = j * NX + (i + 1) % NX; idx.push(a, a + NX, b, b, a + NX, b + NX); }
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) for (const [di, dj, k] of [[1, 0, 1], [0, 1, 1], [1, 1, .4], [-1, 1, .4], [2, 0, .2], [0, 2, .25]]) { let a = i + di; const b = j + dj; if (b >= NY || !b) continue; if (o.wrap) a = (a + NX) % NX; else if (a < 0 || a >= NX) continue; const A = j * NX + i, B = b * NX + a; La.push(A); Lb.push(B); Ll.push(Math.hypot(R[A * 3] - R[B * 3], R[A * 3 + 1] - R[B * 3 + 1], R[A * 3 + 2] - R[B * 3 + 2])); Lk.push(k); }
    const G = new THREE.BufferGeometry(), at = (k, a, s, nm) => G.setAttribute(k, new THREE.BufferAttribute(a, s, nm)); at('position', new Float32Array(n * 3), 3); at('color', color, 3, true); at('aD', aD, 2); G.setIndex(idx); G.boundingSphere = new THREE.Sphere(V(0, .8, 0), 1.9);
    const mesh = new THREE.Mesh(G, m.clothMat || (m.clothMat = weave(m))); mesh.castShadow = mesh.receiveShadow = true; mesh.layers.set(1); m.root.add(mesh);
    const dir = new Float32Array(NX * 3); for (let i = 0; i < NX; i++) { const x = o.cape ? 0 : R[(NX + i) * 3], z = o.cape ? -1 : R[(NX + i) * 3 + 2], l = Math.hypot(x, z) || 1; dir.set([x / l, 0, z / l], i * 3); }
    // what the cloth lies on: rounded sticks along each thigh and shin, the seat, and for a cloak the back and shoulders
    const caps = [[m.hips, 0, -.05, 0, m.hips, 0, -.06, 0, .185 * b2]]; for (const l of m.legs) caps.push([l.hip, 0, 0, 0, l.knee, 0, 0, .02, .155 * b2], [l.knee, 0, 0, .02, l.foot, 0, .1, .02, .125 * b2]);
    if (o.cape) caps.push([m.torso, 0, .08, 0, m.torso, 0, .44, 0, .2 * b2], [m.torso, -.24 * b2, .47, 0, m.torso, .24 * b2, .47, 0, .13 * b2]);
    const c = { m, o, mesh, G, NX, NY, n, R, P, Q, La: Int32Array.from(La, q => q * 3), Lb: Int32Array.from(Lb, q => q * 3), Ll: Float64Array.from(Ll), Lk: Float64Array.from(Lk), ix: Uint16Array.from(idx), D: new Float32Array(NX * 3), pin, dir, caps, cp: new Float32Array(caps.length * 7), acc: 0, t: rnd(0, 9), last: -9, ox: 0, oy: 0, oz: 0 }; (m.cloths || (m.cloths = [])).push(c); place(c); return c;
  }
  // shoulder or belt space -> a frame that sits at the feet, keeps the world's directions and the body's own scale
  const toSim = (c, node, x, y, z) => { _p.set(x, y, z).applyMatrix4(node.matrixWorld); const k = 1 / c.m.root.scale.x; return _p.set((_p.x - c.ox) * k, (_p.y - c.oy) * k, (_p.z - c.oz) * k); };
  const origin = c => { const r = c.m.root.matrixWorld.elements; c.ox = r[12]; c.oy = r[13]; c.oz = r[14]; };
  function write(c) { _i.setFromRotationMatrix(_m.extractRotation(c.m.root.matrixWorld)).invert(); const A = c.G.attributes.position, a = A.array; for (let k = 0; k < c.n * 3; k += 3) { _p.set(c.P[k], c.P[k + 1], c.P[k + 2]).applyQuaternion(_i); a[k] = _p.x; a[k + 1] = _p.y; a[k + 2] = _p.z; } A.needsUpdate = true; normals(c, a); }
  function normals(c, a) { let N = c.G.attributes.normal; if (!N) c.G.setAttribute('normal', N = new THREE.BufferAttribute(new Float32Array(c.n * 3), 3)); const o = N.array, ix = c.ix; o.fill(0); for (let t = 0; t < ix.length; t += 3) { const A = ix[t] * 3, B = ix[t + 1] * 3, C = ix[t + 2] * 3, x = a[B], y = a[B + 1], z = a[B + 2], ux = a[C] - x, uy = a[C + 1] - y, uz = a[C + 2] - z, vx = a[A] - x, vy = a[A + 1] - y, vz = a[A + 2] - z, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; o[A] += nx; o[A + 1] += ny; o[A + 2] += nz; o[B] += nx; o[B + 1] += ny; o[B + 2] += nz; o[C] += nx; o[C + 1] += ny; o[C + 2] += nz; }
    for (let k = 0; k < o.length; k += 3) { const l = 1 / (Math.sqrt(o[k] * o[k] + o[k + 1] * o[k + 1] + o[k + 2] * o[k + 2]) || 1); o[k] *= l; o[k + 1] *= l; o[k + 2] *= l; } N.needsUpdate = true; }
  const _m = new THREE.Matrix4();
  function place(c) { c.m.root.updateMatrixWorld(true); origin(c); for (let k = 0; k < c.n * 3; k += 3) { const p = toSim(c, c.pin, c.R[k], c.R[k + 1], c.R[k + 2]); c.P[k] = p.x; c.P[k + 1] = p.y; c.P[k + 2] = p.z; } c.Q.set(c.P); write(c); }
  function step(c, dt, speed, wind, fine) {
    const { P, Q, NX, NY, n, dir, cp, caps, La, Lb, Ll, Lk, o } = c, sc = c.m.root.scale.x, x0 = c.ox, y0 = c.oy, z0 = c.oz; origin(c); const dx = (x0 - c.ox) / sc, dy = (y0 - c.oy) / sc, dz = (z0 - c.oz) / sc; if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) > 2.5) return place(c);
    for (let k = 0; k < n * 3; k += 3) { P[k] += dx; P[k + 1] += dy; P[k + 2] += dz; Q[k] += dx; Q[k + 1] += dy; Q[k + 2] += dz; }
    for (let i = 0; i < NX; i++) { const p = toSim(c, c.pin, c.R[i * 3], c.R[i * 3 + 1], c.R[i * 3 + 2]); P[i * 3] = Q[i * 3] = p.x; P[i * 3 + 1] = Q[i * 3 + 1] = p.y; P[i * 3 + 2] = Q[i * 3 + 2] = p.z; }
    caps.forEach((s, i) => { let p = toSim(c, s[0], s[1], s[2], s[3]); const x = p.x, y = p.y, z = p.z; p = toSim(c, s[4], s[5], s[6], s[7]); cp.set([x, y, z, p.x - x, p.y - y, p.z - z, s[8] + .012], i * 7); });
    // which way is "out" for every column, and where the middle of the body is
    _i.setFromRotationMatrix(_m.extractRotation(c.pin.matrixWorld)); const D = c.D; for (let i = 0; i < NX; i++) { _p.set(dir[i * 3], 0, dir[i * 3 + 2]).applyQuaternion(_i); D[i * 3] = _p.x; D[i * 3 + 1] = _p.y; D[i * 3 + 2] = _p.z; }
    // the body's own up: nothing may stand higher than the edge it hangs from, or a skirt thrown over the belt would lock there like an umbrella
    _p.set(0, 1, 0).applyQuaternion(_i); const Ux = _p.x, Uy = _p.y, Uz = _p.z, lim = o.cape ? .28 : .015;
    const mid = toSim(c, c.pin, 0, o.cape ? .3 : 0, 0), mx = mid.x, my = mid.y, mz = mid.z, yaw = c.m.root.rotation.y, bx = -Math.sin(yaw), bz = -Math.cos(yaw), back = o.cape ? 1 + speed * .45 : speed * .3, H = fine ? 1 / 100 : 1 / 60, its = fine ? 6 : 4, damp = Math.pow(.989, H * 100), H2 = H * H; c.acc = Math.min(c.acc + dt, H * 4);
    while (c.acc >= H) { c.acc -= H; c.t += H; const t = c.t, gust = Math.sin(t * 1.9) * .6 + Math.sin(t * 4.3 + 1) * .35, wx = (.7 + gust) * wind, wz = (-.4 + Math.sin(t * 2.7) * .5) * wind, fa = (.35 + speed * .75) * (.5 + wind * .5);
      for (let q = NX; q < n; q++) { const k = q * 3, v = Math.floor(q / NX) / NY, fl = Math.sin(t * 9 - v * 9 + (q % NX) * .7) * fa * v; let x = P[k]; P[k] = x + (x - Q[k]) * damp + (wx + bx * back * v) * H2; Q[k] = x; x = P[k + 1]; P[k + 1] = x + (x - Q[k + 1]) * damp - 9.4 * H2; Q[k + 1] = x; x = P[k + 2]; P[k + 2] = x + (x - Q[k + 2]) * damp + (wz + bz * back * v + fl) * H2; Q[k + 2] = x; }
      for (let it = 0; it < its; it++) {
        for (let l = 0; l < La.length; l++) { const A = La[l], B = Lb[l], ex = P[B] - P[A], ey = P[B + 1] - P[A + 1], ez = P[B + 2] - P[A + 2], d = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1e-6, wa = A < NX * 3 ? 0 : 1, f = (d - Ll[l]) / d * Lk[l] / (wa + 1); if (wa) { P[A] += ex * f; P[A + 1] += ey * f; P[A + 2] += ez * f; } P[B] -= ex * f; P[B + 1] -= ey * f; P[B + 2] -= ez * f; }
        if (it & 1) for (let q = NX; q < n; q++) { const k = q * 3, i = (q % NX) * 3; for (let s = 0; s < cp.length; s += 7) { const ux = P[k] - cp[s], uy = P[k + 1] - cp[s + 1], uz = P[k + 2] - cp[s + 2], vx = cp[s + 3], vy = cp[s + 4], vz = cp[s + 5], h = Math.max(0, Math.min(1, (ux * vx + uy * vy + uz * vz) / (vx * vx + vy * vy + vz * vz + 1e-9))), ex = ux - vx * h, ey = uy - vy * h, ez = uz - vz * h, d2 = ex * ex + ey * ey + ez * ez, r = cp[s + 6]; if (d2 < r * r) { const f = r / (Math.sqrt(d2) || 1e-6) - 1; P[k] += ex * f; P[k + 1] += ey * f; P[k + 2] += ez * f; } }
          const v = Math.floor(q / NX) / (NY - 1), al = (P[k] - mx) * D[i] + (P[k + 1] - my) * D[i + 1] + (P[k + 2] - mz) * D[i + 2], mn = o.cape ? (.15 + (o.over ? .21 : .1) * v) * o.w : .1; if (al < mn) { const f = mn - al; P[k] += D[i] * f; P[k + 1] += D[i + 1] * f; P[k + 2] += D[i + 2] * f; } const hi = (P[k] - mx) * Ux + (P[k + 1] - my) * Uy + (P[k + 2] - mz) * Uz - lim + .07 * v; if (hi > 0) { P[k] -= Ux * hi; P[k + 1] -= Uy * hi; P[k + 2] -= Uz * hi; } if (P[k + 1] < .035) P[k + 1] = .035; } } }
    write(c);
  }
  // o.dt, speed in units a second, wind 0..2, fine = the careful version for the hero
  const run = (m, dt, speed = 0, wind = .15, fine = 0) => { if (!m || !m.cloths || !(dt > 0)) return; m.root.updateMatrixWorld(true); for (const c of m.cloths) { if (time - c.last > .6) place(c); c.last = time; step(c, dt, speed, wind, fine); } };
  return { add, run, place: m => { if (m && m.cloths) m.cloths.forEach(place); }, settle(m, s = .8) { if (!m || !m.cloths) return; m.cloths.forEach(place); for (let i = 0; i < s * 30; i++) for (const c of m.cloths) { step(c, 1 / 30, 0, 0, 0); c.last = time; } },
    // every dressed body in view, once a frame
    sim(dt) { const w = space.kind === 'world' ? .55 * OU.wind.value : .12; run(P1.m, dt, P1.riding ? P1.riding.s ? P1.riding.s.speed : 5 : P1.s.speed, w, 1); for (const e of ents) if (e.m.cloths && Cam.sees(e.x, e.y + .8, e.z, 1.6)) run(e.m, dt, e.s.speed || 0, w); },
    // what hangs from the belt of each kind of armour
    dress(m, k, ch) { if (ch) { const w = m.clothMat || (m.clothMat = weave(m)); for (const l of m.legs) for (const q of l.hip.children) if (q.isMesh) q.material = w; } const b = m.bulk, n = k.might === undefined ? 2 : k.might, rag = [.42, .16][n] || 0, sk = o => add(m, Object.assign({ rag,  mid: 0, arc: 2.75, nx: 14, ny: 7, r0: .205 * b, r1: .33 * b, len: .5, set: 'cloth' }, o));
      if (ch) { const st = ch.st, tab = k.tabard || GEAR.tabard[st] || 0xb8182c;
        if (ch.k === 'robe') sk({ wrap: 1, ny: 9, len: .8, r0: .19 * b, r1: .36 * b, c: ch.a, hem: ch.t, edge: 1, em: k.em ? 30 : 3 });
        else if (st === 'shade') sk({ wrap: 1, ny: 9, len: .82, r1: .3 * b, c: ch.a, em: k.em ? k.em * 100 : 3 });
        else if (st === 'coat') sk({ c: ch.a, hem: shadeC(ch.a, .7), len: .6, ny: 8, r1: .36 * b });
        else if (st === 'pale' || st === 'keeper') sk({ c: st === 'keeper' ? ch.a : ch.b, hem: ch.t, len: .64, ny: 8, r1: .36 * b, set: st === 'keeper' ? 'leather' : 'cloth' });
        else if (st === 'cloth') sk({ wrap: 1, c: ch.a, hem: ch.t, len: .38 + ((k.hair || 0) % 3) * .15, ny: 8 });
        else if (['stone', 'flame', 'frost', 'bone'].includes(st)) void 0;
        else if (ch.plate) { sk({ c: shadeC(tab, .8), hem: ch.t, len: .6, ny: 8, arc: 2.25, set: 'cape', r1: .36 * b }); sk({ c: tab, hem: ch.t, len: .56, mid: Math.PI, arc: .85, nx: 7, r0: .235 * b, r1: .29 * b, set: 'cape' }); }
        else sk({ c: ch.b, hem: ch.k === 'fur' ? undefined : ch.t, len: st === 'goblin' ? .32 : st === 'rags' ? .58 : .46, arc: 3, set: ch.k === 'fur' ? 'fur' : ch.k === 'leather' ? 'leather' : 'cloth' }); }
      if (k.cape) add(m, { cape: 1, rag, c: n < 2 ? shadeC(k.cape, n ? .72 : .5) : k.cape, hem: n > 2 ? n > 3 ? auraOf(k) : 0xd8b060 : undefined, edge: n > 2, glow: n > 3 ? 60 : 0, set: 'cape', nx: k.cloth ? 13 : 9, ny: k.cloth ? 16 : 10, len: [.72, 1.02, 1.27, 1.29, 1.31, 1.34][n], w: Math.max(.86, b) * [.8, .92, 1, 1.05, 1.14, 1.26][n], over: ch, em: 5 }); } };
})();
