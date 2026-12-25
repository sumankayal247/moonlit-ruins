'use strict';
// People who earn their bread in the wild: lumberjacks under their logs and hunters after deer. They mind their own work until somebody hurts them.
const Folk = {
  next: 45,
  // logs on the back, there until the body is searched
  load(m) { const g = new Geo(); for (const [x, y, r, c] of [[-.13, 0, .1, 0x8a5c38], [.1, .01, .115, 0x9a6a42], [-.02, .19, .1, 0x7c5030], [.19, .18, .08, 0x8a5c38], [-.2, .17, .08, 0x9a6a42], [.06, .34, .085, 0x8a5c38]]) g.cyl(r, r, 1.15, 'bark', c, 0, y, x, 0, 0, Math.PI / 2, 0, 8).cyl(r * .86, r * .86, 1.17, 'wood', 0xe8c48a, 0, y, x, 0, 0, Math.PI / 2, 0, 8); for (const x of [-.3, .3]) g.box(.05, .52, .56, 'leather', 0x2e1c10, x, .16, 0); const o = g.mesh(1, m.mat); o.position.set(0, .1, -.4); m.torso.add(o); return o; },
  // one party: k at x, z
  come(k, x, z) {
    const H = holdAt(x, z), lv = clamp(Math.round(G.lvl * .85 + rnd(-1, 1)), H.lv[0], H.lv[1]), n = Math.random() < .45 ? 2 : 1, out = []; for (let i = 0; i < n; i++) { const e = spawnFoe(k, x + i * 1.6, z + i * .8, { lv }); e.wild = 1; if (k === 'lumberjack') e.pack = this.load(e.m); out.push(e); }
    if (k === 'hunter' && Math.random() < .5) { const a = Math.random() * 6.28, X = x + Math.sin(a) * 8, Z = z + Math.cos(a) * 8; if (!blocked(X, Z, .4) && groundAt(X, Z) > .1) spawnFoe('deer', X, Z, { lv }).wild = 1; } return out;
  },
  chunk(C) {
    if (time < this.next || space.kind !== 'world' || isNight() || Prologue.on() || !G.q.m0 || !G.q.m0.done || C.spawns.length || C.hold.b === 'ash' || ents.some(e => e.f === 'folk') || W.locs.some(l => Math.hypot(l.x - C.x0 - 8, l.z - C.z0 - 8) < l.r + 12) || Math.random() > .12) return;
    const T = (C.things || []).filter(t => t.k === 'tree' && !t.gone), k = T.length > 2 && Math.random() < .6 ? 'lumberjack' : 'hunter'; for (let i = 0; i < 14; i++) { const t = k === 'lumberjack' && T[(Math.random() * T.length) | 0], a = Math.random() * 6.28, x = t ? t.x + Math.sin(a) * 1.3 : C.x0 + rnd(2, 14), z = t ? t.z + Math.cos(a) * 1.3 : C.z0 + rnd(2, 14); if (blocked(x, z, .45) || groundAt(x, z) < .2 || Math.hypot(x - P1.x, z - P1.z) < 11) continue; this.next = time + 100; return this.come(k, x, z); }
  },
  // hurt one and you have hurt them all
  rouse(e) { if (e.angry) return; for (const o of ents) if (o !== e && o.f === 'folk' && !o.dead && dist2d(o, e) < 14) { o.angry = 1; o.aware = 1; o.tgt = P1; } UI.bark(e, ['Have you lost your mind?!', 'Right. You asked for this!', 'I was only WORKING!']); },
  greet(e) { e.wt = 4; e.wa = null; e.hiT = time + 3.5; UI.bark(e, e.key === 'hunter' ? ['Quiet. You walk like a wardrobe.', 'Seen a deer? Big one. Looks smug.', 'Wolves come closer every winter. Keep a fire.', 'I aim for dinner. Do not stand near dinner.', 'Pelts fetch a fair price in town. Meat fetches wolves.'] : ['Mind the tree. It has opinions about where to fall.', 'Forty years I have done this. Forty trees I have dreamt about.', 'My back? My back resigned in spring.', 'Winter is coming in. Everybody wants wood, nobody wants to carry it.', 'You have an axe? Then you have a job.']); },
  idle(e, dt) {
    const s = e.s, tree = e.key === 'lumberjack'; s.work = 0; if (e.hiT > time) { steer(e, e.x, e.z, 0, dt); return turn(e, Math.atan2(P1.x - e.x, P1.z - e.z), dt, 6); } if (!tree) return wander(e, dt);
    if (!e.tree || e.tree.gone || time > e.treeT) { const used = ents.filter(o => o !== e && o.tree).map(o => o.tree), L = allThings().filter(t => t.k === 'tree' && !t.gone && Math.hypot(t.x - e.hx, t.z - e.hz) < 11 && !used.includes(t) && t !== e.tree); if (!L.length) return wander(e, dt); L.sort((a, b) => dist2d(a, e) - dist2d(b, e)); const t = e.tree = L[(Math.random() * Math.min(3, L.length)) | 0], a = Math.atan2(e.x - t.x, e.z - t.z); e.treeT = time + rnd(22, 40); e.wa = [t.x + Math.sin(a) * .95, t.z + Math.cos(a) * .95]; }
    const t = e.tree, d = Math.hypot(t.x - e.x, t.z - e.z); if (d > 1.25 && !(e.stuck > 6)) { steer(e, t.x, t.z, 1.1, dt); turn(e, Math.atan2(e.vx, e.vz), dt, 5); e.stuck = (e.stuck || 0) + dt * (Math.hypot(e.vx, e.vz) < .3 ? 1 : 0); if (time > e.treeT - 8) e.treeT = 0; return; }
    steer(e, e.x, e.z, 0, dt); turn(e, Math.atan2(t.x - e.x, t.z - e.z), dt, 6); if (e.stuck > 6) { e.stuck = 0; e.treeT = 0; return; } s.work = 1; e.chop = (e.chop || 0) - dt; if (e.chop <= 0) { e.chop = 1.257; if (dist2d(e, P1) < 20) { Sound.at('chop', t.x, t.z, .45); spray(chips, { x: lerp(e.x, t.x, .7), y: e.y + 1, z: lerp(e.z, t.z, .7) }, 6, 1.2, .7, 7, [1, .75, .45]); } }
  }
};
Bus.on('chunk', C => { if (P1 && G) Folk.chunk(C); });
