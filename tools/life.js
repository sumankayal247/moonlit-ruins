// Follows the people of a city and a village through a day, out of doors and in, and lists what they do. Usage: node life.js [seed]
const L = require('./lib'); (async () => {
  const { b, p, errs } = await L.open({ w: 640, h: 360 }); await L.start(p, +process.argv[2] || 7);
  const out = await p.evaluate(() => {
    renderFrame = () => 0; UI.fade = f => f(); UI.hint = () => 0; G.q.m0 && (G.q.m0.done = 1); const bad = [], R = {}, said = []; const bark = UI.bark; UI.bark = (e, l, ms) => { said.push(l[0]); return bark.call(UI, e, l, ms); }; const step = n => { for (let i = 0; i < n; i++) { P1.hp = 999; G.hp = 999; input.x = input.z = 0; tick(1 / 30); } };
    for (const t of ['city', 'village']) { const l = W.locs.find(q => q.t === t), A = layoutOf(l); for (const h of [3, 7, 10, 12.7, 15, 17.5, 20, 23]) {
      if (space.kind === 'house') leaveHouse ? leaveHouse() : 0; G.hour = Math.floor(G.hour / 24) * 24 + 24 + h; ents.filter(e => e.npc && !e.follower).forEach(removeEnt); P1.x = A.plaza[0]; P1.z = A.plaza[1] + 1.5; P1.settled = 0; peopleT = 0; Chunks.update(P1.x, P1.z, true); step(300);
      const c = {}; for (const e of ents) if (e.npc) { const k = e.cv ? 'chat' : e.path && e.path.length ? 'walk' : e.s.act || (e.s.sit ? 'sit' : e.s.work ? 'work' : 'stand'); c[k] = (c[k] || 0) + 1; if (!isFinite(e.x + e.y + e.z)) bad.push('lost ' + e.name); } R[t + ' ' + h] = c; } }
    // indoors, through a whole day without leaving
    const I = {}; for (const r of ['inn', 'home', 'smith', 'hall']) { const l = W.locs.find(q => q.t === 'city'), hs = layoutOf(l).bld.filter(q => q.role === r), bl = hs.find(q => npcsOf(l).filter(n => n.home === q.id).length > 1) || hs[0]; for (const h of [2, 7, 13, 19.5]) { G.hour = Math.floor(G.hour / 24) * 24 + 24 + h; if (space.kind === 'world') enterHouse(l, bl, bl, 0); else { leaveAll(); enterHouse(l, bl, bl, 0); } step(60); const E = ents.filter(e => e.npc), ids = E.map(e => e.sl && e.sl.id); if (new Set(ids).size < ids.length) bad.push(r + h + ' shared place'); I[r + ' ' + h] = E.map(e => e.act + (e.lie ? '(bed)' : e.sit ? '(seat)' : '')).join(' ');
      if (h === 19.5) { G.hour += 2.6; step(400); I[r + ' later'] = ents.filter(e => e.npc).map(e => e.act + (e.goal ? '>' : '') + (e.lie ? '(bed)' : '')).join(' '); } } }
    return { R, I, said: said.slice(0, 40), n: said.length, bad };
  });
  console.log(JSON.stringify(out, null, 1)); console.log(errs.length || out.bad.length ? 'PROBLEMS ' + errs.slice(0, 3).join('\n') : 'ok'); await b.close(); })();
