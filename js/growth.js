// Companions and dogs earn their own levels in the fights they share with you, and some places do not stay empty for long.
const Growth = { AHEAD: 5, need: lv => 5 + lv * .6,
  // o is what the save remembers: a companion's record, or a dog
  lv(o, low) { const top = Math.min(60, G.lvl + this.AHEAD); if (!o.lv) { o.lv = clamp(G.lvl, low, 60); o.lx = 0; } o.lv = Math.max(o.lv, Math.min(top, Math.max(low, G.lvl - 2))); return o.lv; },
  of: e => e.pet ? Dogs.of(e) : Mates.comp(e.key), hp: (d, lv) => d.hp * (1 + .15 * (lv - 1) + .045 * Math.max(0, lv - 10)), hit: (d, lv) => d.d * (1 + .072 * (lv - 1)),
  part: o => clamp((o.lx || 0) / Growth.need(o.lv || 1)), full: o => o.lv >= Math.min(60, G.lvl + Growth.AHEAD),
  // the same stats that they would have if they had just joined at this level
  set(e, lv) { const k = e.hp / e.mhp; e.lv = lv; e.mhp = this.hp(e.d, lv); e.hp = Math.max(1, e.mhp * k); e.dmg = this.hit(e.d, lv); if (!e.pet) this.arm(e, Mates.gear(e.key)); },
  arm(e, g) { if (g.weapon) e.dmg = Math.max(e.dmg, weaponDmg(g.weapon) * .8 * (1 + .01 * e.lv)); },
  killed(e) { if (e.npc || ['prey', 'ally', 'town', 'folk'].includes(e.f) && !e.angry) return; const up = []; for (const f of ents) { if (!f.follower || f.wait || f.dead || dist2d(f, e) > 16) continue; const o = this.of(f); if (!o) continue; const was = f.lv; this.lv(o, f.pet ? 2 : 4); if (!this.full(o)) { o.lx = (o.lx || 0) + clamp(e.lv / o.lv, .2, 2) * (e.d.wyrm ? 8 : e.boss ? 4 : e.d.elite ? 2 : 1) * (e.lastBy === f || e.tgt === f || f.tgt === e ? 1.5 : 1) * (o.lv < G.lvl ? 1.5 : 1); while (!this.full(o) && o.lx >= this.need(o.lv)) { o.lx -= this.need(o.lv); o.lv++; } if (this.full(o)) o.lx = 0; } if (o.lv > was) { this.set(f, o.lv); up.push(f); for (let i = 0; i < 16; i++) runes.spawn(f.x + rnd(-.3, .3), f.y + rnd(.1, 1), f.z + rnd(-.3, .3), 0, 1, 0, 1, 0, [1, .85, .5]); } }
    if (up.length) { Sound.play('discover'); UI.toast(up.map(f => `${f.name.split(' ')[0]} is level ${f.lv} now`).join('. ') + '.', 'obj'); } },
  bar(o) { return el('div', { cls: 'load xpb' }, el('i', { css: `width:${this.full(o) ? 100 : this.part(o) * 100}%` }), el('span', {}, this.full(o) ? `Level ${o.lv}, as far as you can lead them for now` : `Level ${o.lv}`)); },
  // caves, mines, camps and watchtowers fill up again in one to two days; leaders and treasure keep to their own time
  RESTLESS: ['cave', 'mine', 'camp', 'tower'], hours: l => l && !l.key && Growth.RESTLESS.includes(l.t) ? 24 + strHash('back' + l.id) % 25 : 0,
  back(l, s) { const h = this.hours(l), t = G.taken[s.id]; return !!h && !s.boss && !s.key && !s.watch && !s.rival && t !== undefined && G.hour - t >= h; }
};
Bus.on('kill', e => { if (G && P1) Growth.killed(e); });
