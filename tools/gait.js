// How people walk and run, in numbers: slide of the planted foot, knee bend while standing on it, reach behind the hip, steps a second,
// and the largest knee change in one frame, also while starting, stopping and changing speed. usage: node tools/gait.js
const L = require('./lib.js');
(async () => { const { b, p, errs } = await L.open({ w: 300, h: 200 }); await L.start(p, 7);
  const r = await p.evaluate(() => { const D = 180 / Math.PI, out = [], w = new THREE.Vector3(), dt = 1 / 60;
    const run = (name, sp, n, skip) => { const m = buildHumanoid(Object.assign(heroGear(), { cape: 0 })), s = { t: 0, phase: 0, speed: 0, lx: 0, lz: 1, a: 9, ground: () => 0 }; let z = 0, slip = 0, sn = 0, kn = 0, k0 = null, jump = 0, back = 0, kc = 0, air = 0, tot = 0; const last = [null, null];
      for (let i = 0; i < n; i++) { s.speed = sp(i * dt); s.dt = dt; s.t += dt; if (s.speed > 0) s.phase += s.speed * dt / gaitStride(s.speed); z += s.speed * dt; m.root.position.z = z; poseHumanoid(m, s); m.root.updateMatrixWorld(true); if (i < skip) continue; tot++; let down = 0;
        m.legs.forEach((l, j) => { w.set(0, -.07, .12); l.foot.localToWorld(w); const ball = [w.y, w.z]; if (last[j] && ball[0] < .025 && last[j][0] < .025) { slip += Math.abs(ball[1] - last[j][1]) / dt; sn++; } if (ball[0] < .025) down = 1; last[j] = ball; w.set(0, 0, 0); l.foot.localToWorld(w); if (Math.abs(w.z - z) < .06 && ball[0] < .025) { kn += l.knee.rotation.x * D; kc++; } back = Math.max(back, l.hip.rotation.x * D); });
        const k = m.legs.map(l => l.knee.rotation.x * D); if (k0) jump = Math.max(jump, ...k.map((v, j) => Math.abs(v - k0[j]))); k0 = k; if (!down) air++; }
      const v = sp(3); out.push({ name, speed: v, stepsPerSecond: +(2 * v / gaitStride(v)).toFixed(2), slide_mps: +(slip / Math.max(1, sn)).toFixed(3), kneeUnderBody: Math.round(kn / Math.max(1, kc)), thighBehind: Math.round(back), kneeJump: +jump.toFixed(1), airborne: +(air / tot).toFixed(2) }); };
    for (const [n, v] of [['stroll', 1], ['walk', 1.75], ['between', 2.5], ['jog', 3.25], ['sprint', 5.1]]) run(n, () => v, 420, 120);
    run('start, stop, sprint', t => t < 1 ? 0 : t < 2.5 ? 3.25 * (1 - Math.exp(-8.5 * (t - 1))) : t < 4 ? 5.1 - 1.85 * Math.exp(-8.5 * (t - 2.5)) : 5.1 * Math.exp(-11 * (t - 4)), 330, 30); return out; });
  console.log(r.map(x => JSON.stringify(x)).join('\n'), errs); await b.close(); })();
