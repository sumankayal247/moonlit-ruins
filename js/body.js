'use strict';
// The body learns by being used: stamina spent builds Endurance, magicka spent builds Focus, wounds taken and survived build Toughness.
// Each goes from 0 to 50. A level widens the bar, speeds its return and makes every use of it cheaper; every tenth is a rank and gives more.
const BODY = {
  hp: { n: 'Toughness', bar: 'Health', sg: 'hp', how: 'Grows with every wound you live through.', r: ['Soft', 'Bruised', 'Hardened', 'Scarred', 'Unbroken', 'Deathless'], cut: 'less damage taken' },
  mp: { n: 'Focus', bar: 'Magicka', sg: 'moon', how: 'Grows with all the magicka you spend.', r: ['Scattered', 'Kindled', 'Clear', 'Deep', 'Moonlit', 'Boundless'], cut: 'cheaper magic' },
  sp: { n: 'Endurance', bar: 'Stamina', sg: 'dodge', how: 'Grows with all the stamina you spend. Sprinting counts half.', r: ['Winded', 'Steady', 'Tireless', 'Wolf-lunged', 'Iron-hearted', 'Unstopping'], cut: 'cheaper effort' } };
const Body = {
  MAX: 50, of(k) { G.body = G.body || {}; return G.body[k] || (G.body[k] = { l: 0, x: 0 }); }, need: l => Math.round(70 + 4 * Math.pow(l, 1.9)), rank: l => Math.floor(l / 10),
  grow: l => l * 2 + Math.floor(l / 10) * 10, back: l => l * .015, cut: l => l * .006,
  mods() { const o = {}; for (const k in BODY) { const l = this.of(k).l; o[k] = this.grow(l); o[k + 'Reg'] = this.back(l); o[k + 'Cut'] = this.cut(l) * (k === 'hp' ? .5 : 1); } return o; },
  cost: (k, c) => c * (1 - st(k + 'Cut')),
  // take from a bar and learn from it; the last quarter of a bar teaches half as much again
  spend(k, c, w = 1) { const was = G[k]; G[k] = Math.max(0, was - this.cost(k, c)); this.train(k, Math.min(c, was) * w * (was < ST[k.toUpperCase()] * .25 ? 1.5 : 1)); },
  train(k, n) { const b = this.of(k); if (b.l >= this.MAX || !(n > 0)) return; b.x += n; while (b.l < this.MAX && b.x >= this.need(b.l)) { b.x -= this.need(b.l); b.l++; this.up(k, b.l); } if (b.l >= this.MAX) b.x = 0; },
  up(k, l) { const D = BODY[k], a = ST[k.toUpperCase()]; calc(); const g = Math.round(ST[k.toUpperCase()] - a); if (k !== 'hp' || G.hp > 0) G[k] = Math.max(0, G[k] + Math.max(0, g)); if (l % 10 === 0) { UI.banner(D.r[l / 10], `${D.n} ${l}: ${D.bar} +${g}`); Sound.play('level'); if (P1) spray(runes, { x: P1.x, y: P1.y + 1, z: P1.z }, 40, 2, 1.5, -.4, { hp: [1, .4, .35], mp: [.45, .6, 1], sp: [.45, 1, .5] }[k]); } else { UI.toast(`${D.n} ${l}: ${D.bar} +${g}`, 'skill'); Sound.play('ui'); } },
  panel() { return el('div', { cls: 'body3' }, Object.keys(BODY).map(k => { const D = BODY[k], b = this.of(k), nd = this.need(b.l), top = b.l >= this.MAX; return el('div', { cls: 'bd b_' + k, title: D.how }, el('h3', {}, sgn(D.sg), `${D.n} ${b.l}`, el('small', {}, D.r[this.rank(b.l)])), el('div', { cls: 'load' }, el('i', { css: `width:${top ? 100 : clamp(b.x / nd) * 100}%` }), el('span', {}, top ? 'mastered' : `${Math.floor(b.x)} / ${nd}`)), el('p', {}, b.l ? `${D.bar} +${this.grow(b.l)}, returns ${Math.round(this.back(b.l) * 100)}% faster, ${(this.cut(b.l) * (k === 'hp' ? 50 : 100)).toFixed(1).replace('.0', '')}% ${D.cut}` : D.how)); })); }
};
