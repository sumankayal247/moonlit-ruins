'use strict';
// Where the view goes: turned and tilted by hand, drawn in for talk and rest, opened up when a roof or a crown hides you.
const View = { idle: 0, held: -99, hole: 0, ht: 0,
  nudge(turn, tilt) { Cam.yawT += turn; Cam.pitchT = clamp(Cam.pitchT + tilt, .4, 1.05); this.held = time; this.idle = 0; },
  step(n) { const q = Math.PI / 4; Cam.yawT = (Math.round(Cam.yawT / q) + n) * q; this.held = time; this.idle = 0; },
  reset() { Cam.yawT = Math.round(Cam.yawT / 6.28319) * 6.28319; Cam.pitchT = EL; Cam.zoom = Settings.zoom = .9; saveSettings(); },
  // is something tall standing on the line from you to the camera?
  hidden(o) { if (space.kind !== 'world') return false; const q0 = o || P1, tn = Math.tan(Cam.axP || EL); let hit = false; for (let t = .8; t * tn < 5 && !hit; t += .55) { const x = q0.x + FLAT.x * t, z = q0.z + FLAT.z * t, y = t * tn; solidsNear(x, z, s => { if (hit) return; if (s.r) { if (s.r >= .4 && y > 1 && Math.hypot(s.x - x, s.z - z) < s.r + .75) hit = true; } else if (Math.min(s.x1 - s.x0, s.z1 - s.z0) > .9 && x > s.x0 - .3 && x < s.x1 + .3 && z > s.z0 - .3 && z < s.z1 + .3) hit = true; }); } return hit; },
  update(dt) {
    const p = P1, mv = Math.hypot(input.x, input.z) > .12, busy = p.combat > 0 || p.atk || p.castT > time; this.idle = mv || busy || UI.open ? 0 : this.idle + dt;
    if (keys.has('Comma')) this.nudge(-dt * 1.9, 0); if (keys.has('Period')) this.nudge(dt * 1.9, 0);
    let close = 0, tilt = 0; Cam.offT.set(0, 0, 0); const who = UI.open === 'dlg' && ents.find(e => e.talk && !e.dead && dist2d(e, p) < 6);
    if (Settings.cine) {
      if (who) { close = 3.1; tilt = -.16; Cam.offT.set((who.x - p.x) / 2, .27, (who.z - p.z) / 2); }
      else if (p.seat && this.idle > 1.5) { close = 2; tilt = -.1; Cam.offT.y = .5; if (this.idle > 7) Cam.yawT += dt * .045; }
      else if (time - (this.kill || -9) < .9) { close = 2.2; tilt = -.1; Cam.offT.y = .4; }
      else if (p.dead) { close = 2.4; Cam.yawT += dt * .12; }
      else if (this.idle > 50 && !space.shut) { close = 1; tilt = -.08; Cam.offT.y = .3; Cam.yawT += dt * .04; }
    }
    // looking the way you walk: only for those who ask for it, and always on a winding stair
    const D = space.D; if (D && D.spire && time - this.held > 1.2) { const a = Math.atan2(p.x - D.spire.x, p.z - D.spire.z); if (Math.hypot(p.x - D.spire.x, p.z - D.spire.z) > D.spire.rt) Cam.yawT += angleDiff(a, Cam.yawT) * (1 - Math.exp(-dt * 3)); }
    else if (Settings.follow && mv && !p.atk && time - this.held > 1.5) { const d = angleDiff(Math.atan2(-p.vx, -p.vz), Cam.yawT); if (Math.abs(d) < 2.3) Cam.yawT += d * (1 - Math.exp(-dt * .9 * clamp(p.s.speed / 3))); }
    if (p.combat > 0 && !close) Cam.want = Math.max(Cam.want || 0, space.kind === 'world' || D && D.folly ? 1 : .4); if (D && D.spire) Cam.want = 2.4; else if (space.kind === 'world') { const l = nearLocs(p.x, p.z).find(q => q.t === 'spire' || q.t === 'folly'), d = l ? Math.hypot(l.x - p.x, l.z - 4 - p.z) : 99; if (d < 26 && p.combat <= 0 && !close) { const k = 1 - ss(12, 26, d); Cam.want = 5 * k; Cam.offT.set(0, 4.5 * k, 0); } }
    Cam.closeT = close; Cam.tiltT = tilt; if ((this.ht -= dt) < 0) { this.ht = .12; this.want = this.hidden() ? 1.7 : 0; const q = space.kind === 'world' && P1.combat > 0 ? foes().filter(e => e.aware >= .8 && dist2d(e, P1) < 11 && !(e.fly > .5)).sort((a, b) => dist2d(a, P1) - dist2d(b, P1))[0] : null; this.foe = q && this.hidden(q) ? q : null; } { const F = CUT.uFoe.value, q = this.foe; if (q && !q.gone) F.set(q.x, q.y, q.z, F.w + (1.35 - F.w) * (1 - Math.exp(-dt * 7))); else F.w *= Math.exp(-dt * 7); } this.hole += (this.want - this.hole) * (1 - Math.exp(-dt * 7)); CUT.uHole.value = this.hole; CUT.uCut.value = space.kind !== 'world' && !(D && D.spire) ? 1 : 0;
  } };
