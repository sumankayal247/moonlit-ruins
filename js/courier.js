'use strict';
// Shares in shops. When what they owe you adds up to 500 gold, a courier brings all of it to wherever you are out of doors.
const Courier = {
  MIN: 500, t: 4, tries: 0,
  owed() { let n = 0; for (const k in G.shares) n += Math.floor(G.shares[k].due || 0); return n; },
  // who and where a share is, from its key
  of(k) { const l = W.byId[k.slice(1, k.lastIndexOf('_'))], n = l && npcsOf(l).find(q => q.id === k); return { l, n, s: G.shares[k], what: n ? { inn: 'inn', smith: 'smithy', store: 'general store', alch: 'apothecary', tailor: 'tailor’s', fence: 'quiet little shop' }[n.shop] || 'shop' : 'shop' }; },
  list() { return Object.keys(G.shares).map(k => this.of(k)).filter(q => q.l); },
  ent() { return ents.find(e => e.courier && !e.gone); },
  tick(dt) {
    if ((this.t -= dt) > 0) return; this.t = 2; if (this.ent() || this.owed() < this.MIN || space.kind !== 'world' || P1.combat > 0 || P1.dead || P1.swim || P1.riding || Waves.cur || UI.open || Prologue.on()) return;
    const r = Math.max(5, 13 - this.tries * 3), a0 = Math.random() * 6.28; for (let i = 0; i < 16; i++) { const a = a0 + i * .393, x = P1.x + Math.sin(a) * r, z = P1.z + Math.cos(a) * r; let ok = groundAt(x, z) > 0; for (let d = 1; ok && d <= r; d += .7) if (blocked(P1.x + Math.sin(a) * d, P1.z + Math.cos(a) * d, .3) || groundAt(P1.x + Math.sin(a) * d, P1.z + Math.cos(a) * d) < -.3) ok = false; if (ok) return this.come(x, z); }
    if (this.tries < 3) this.tries++;
  },
  come(x, z) {
    const look = npcLook(makeRng(77), 'hunter', { a: 'leather', hair: 0xb0602c, st: 1, scale: .94 }), e = spawnNpc({ id: 'courier', name: 'Wren, the courier', job: 'courier', look, seed: 77, loc: 0 }, x, z, { yaw: Math.atan2(P1.x - x, P1.z - z) }); e.courier = 1; e.npc = null; e.f = 'post'; e.born = time; e.hail = 0; return e;
  },
  step(e, dt) {
    const d = dist2d(e, P1); if (e.paid) { if (time - e.paid < 2.2) { e.vx = e.vz = 0; turn(e, Math.atan2(P1.x - e.x, P1.z - e.z), dt, 6); } else { steer(e, e.x + (e.x - P1.x), e.z + (e.z - P1.z), 4.6, dt); turn(e, Math.atan2(e.vx, e.vz), dt, 6); if (d > 17 || time - e.paid > 12) return removeEnt(e); } }
    else if (time - e.born > 22 || d > 34) { this.tries = Math.min(3, this.tries + 1); return removeEnt(e); }
    else if (d > 1.7) { if (!e.hail && d < 10) { e.hail = 1; UI.bark(e, ['Delivery!', 'Wait! Post!', 'Is that you? Hold still!']); } steer(e, P1.x, P1.z, P1.riding || Math.hypot(P1.vx || 0, P1.vz || 0) > 4 ? 8 : 5.2, dt); turn(e, Math.atan2(e.vx, e.vz), dt, 8); }
    else { e.vx = e.vz = 0; if (P1.combat <= 0 && !P1.dead) this.pay(e); }
    moveEnt(e, dt); pose(e, dt);
  },
  pay(e) {
    let g = 0, n = 0; for (const k in G.shares) { const s = G.shares[k], q = Math.floor(s.due || 0); if (q < 1) continue; s.due -= q; s.sent = (s.sent || 0) + q; g += q; n++; } e.paid = time; this.tries = 0; if (!g) return;
    G.gold += g; Sound.play('coin'); UI.toast(`+${g} gold from ${n > 1 ? `your ${n} businesses` : 'your business'}`, 'gold'); UI.bark(e, ['All counted. Twice. I had a long walk.', 'Sign here. No, there. Never mind.', 'Your share! It was heavier when I set out. Joking. Joking!', 'Your partners send their regards. And this.']);
  },
  page(b) {
    const L = this.list().sort((a, c) => c.s.due - a.s.due), o = this.owed(); if (!L.length) return b.append(el('p', { cls: 'none' }, 'You own no share in any shop. Ask an innkeeper, a smith or a shopkeeper about buying one. It costs 1000 gold.'));
    b.append(el('p', {}, `Waiting for you: ${o} gold. At ${this.MIN}, a courier brings all of it to you, wherever you are out of doors. You can still collect it yourself.${G.idle > 30 ? ' Trade is slow just now: shops earn while you are up and about, not while you sleep day after day.' : ''}`), el('div', { cls: 'notes' }, L.map(q => el('div', { cls: 'note' }, el('h3', {}, `${q.l.name}, ${q.what}`), el('p', {}, `${Math.floor(q.s.due || 0)} gold waiting`), el('p', { cls: 'dim' }, `Your partner: ${q.s.name}.${q.s.sent ? ` Paid to you so far: ${q.s.sent} gold.` : ''}`), el('div', { cls: 'ac' }, btn('Show on map', () => UI.showPlace(q.l), { sign: 'map', cls: 'go' }))))));
  }
};
{ const v = UI.v_log; UI.v_log = function (b) { v.call(this, b); const n = this.jt === 'biz', c = Object.keys(G.shares).length, nav = b.querySelector('nav.sub'); nav.append(btn(`Businesses (${c})`, () => { this.jt = 'biz'; this.redraw(); }, { cls: n ? 'on' : '', sign: 'coin' })); if (n) { while (nav.nextSibling) nav.nextSibling.remove(); this.jt = 'biz'; Courier.page(b); } }; }
