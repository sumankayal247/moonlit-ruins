'use strict';
// Every body in the game: one jointed humanoid (knight, villager, skeleton, giant...), four-legged beasts, spiders, wisps and wyrms.
const LEG = 0.41;
const ARMOUR_LOOK = { // kind, main, second, trim
  rags: ['cloth', 0x6a5a4a, 0x4a3e34, 0x3a3028], cloth: ['cloth', 0x5a6a8a, 0x3e4660, 0xa89060], robe: ['robe', 0x3a3a6a, 0x2a2a4a, 0xc8a050], hide: ['fur', 0x7a5c40, 0x54402e, 0x3a2c22], leather: ['leather', 0x6e4c34, 0x4a3426, 0xa08050], scaled: ['scale', 0x5a7060, 0x3a4a40, 0xb09858],
  glassweave: ['glass', 0x4a9a80, 0x2f6a5c, 0xd0f0e0], wyrmscale: ['scale', 0x7a3040, 0x4a2030, 0xe0a060], iron: ['steel', 0x80808e, 0x565662, 0xa08a50], steel: ['steel', 0x8e93a8, 0x5f6378, 0xc8a050], ashplate: ['steel', 0x5a4a50, 0x3a3036, 0xe07038], moonsteel: ['steel', 0xa8b8e8, 0x6a78b0, 0xe8f0ff], wyrmplate: ['bone', 0xc8b898, 0x8a7a64, 0xa02838],
  guard: ['steel', 0x767c92, 0x4c5268, 0x3a62a0], choir: ['robe', 0x241a30, 0x160f20, 0x9a3ad0], pale: ['cloth', 0x3a1420, 0x1e0c14, 0xd8d0d8], keeper: ['leather', 0x3a4450, 0x262e38, 0xffb050], bone: ['bone', 0xc8c0a8, 0x9a927c, 0x5a5448], wight: ['steel', 0x4a565a, 0x343e44, 0x7fd8e0], stone: ['stone', 0x7a7890, 0x565470, 0x60d0ff], flame: ['ember', 0xe06020, 0xa03010, 0xffe080], frost: ['ice', 0x80b0e0, 0x4a78b0, 0xe0f4ff], troll: ['fur', 0x6a7462, 0x4a5246, 0x3a3e34], giant: ['fur', 0x8a7460, 0x5a4a3c, 0xc8b898], goblin: ['leather', 0x5a4a2a, 0x3e341e, 0xb09040], shade: ['cloth', 0x2a3a5a, 0x1a2440, 0x90c0ff], moonborn: ['robe', 0x8090c8, 0x5a68a0, 0xffffff] };
const TIER_LOOK = { iron: ['blade', 0x9a98a0, 0], steel: ['blade', 0xe0e8ff, .15], silver: ['blade', 0xf4f8ff, .3], ashen: ['blade', 0xc07858, .2], moonsteel: ['blade', 0x90b0ff, .5], emberglass: ['glass', 0xff8840, .7], wyrmbone: ['bone', 0xe8d8b0, .15], ghost: ['blade', 0x70c0ff, .8], wood: ['bark', 0x9a7850, 0], relic: ['blade', 0xffe0a0, .6] };

function weaponGeo(type, tier) {
  const [set, col, em] = TIER_LOOK[tier] || TIER_LOOK.iron, g = new Geo(), GR = 0x4a3e4c, GO = 0xc8a050;
  if (type === 'bow') { for (let i = -5; i < 5; i++) { const a = i / 5, b = (i + 1) / 5, y = (a + b) / 2 * .62, z = .2 * (1 - ((a + b) / 2) ** 2) * 1.0; g.box(.035, .15, .035, tier === 'iron' ? 'bark' : set, tier === 'iron' ? 0x9a7850 : col, 0, y, z, 0, -(a + b) * .32, 0, em); } g.box(.008, 1.2, .008, 'cloth', 0xd8d8d8, 0, 0, .01); return g; }
  if (type === 'staff') { g.cyl(.022, .028, 1.5, 'bark', 0x7a5a48, 0, .3, 0); g.ball(.075, 'glass', col, 0, 1.1, 0, 1, 1.2, 1, 1); g.ring(.09, 'skin', GO, 0, 1.04, 0); return g; }
  g.cyl(.022, .022, .22, 'leather', GR, 0, -.05, 0).ball(.035, 'skin', GO, 0, -.17, 0);
  const guard = w => { g.box(w, .035, .05, 'skin', GO, 0, .07, 0); g.ball(.027, 'skin', GO, -w / 2, .07, 0).ball(.027, 'skin', GO, w / 2, .07, 0); };
  if (type === 'dagger') { guard(.15); g.cyl(.01, .045, .42, set, col, 0, .29, 0, 0, 0, 0, em, 6, .5); }
  else if (type === 'sword') { guard(.25); g.cyl(.018, .062, 1.0, set, col, 0, .58, 0, 0, 0, 0, em, 6, .5); }
  else if (type === 'greatsword') { guard(.34); g.cyl(.025, .085, 1.42, set, col, 0, .8, 0, 0, 0, 0, em, 6, .5); }
  else if (type === 'axe') { g.cyl(.022, .026, .8, 'bark', 0x7a5a48, 0, .4, 0); g.cyl(.17, .06, .22, set, col, .13, .7, 0, 0, 0, -Math.PI / 2, em, 6, .2); }
  else if (type === 'battleaxe') { g.cyl(.026, .03, 1.3, 'bark', 0x7a5a48, 0, .6, 0); for (const s of [-1, 1]) g.cyl(.26, .08, .28, set, col, s * .17, 1.08, 0, 0, 0, -s * Math.PI / 2, em, 6, .16); }
  else if (type === 'mace') { g.cyl(.024, .026, .75, 'bark', 0x5a4a48, 0, .36, 0); g.ball(.1, set, col, 0, .78, 0, 1, 1.15, 1, em); for (let i = 0; i < 6; i++) { const a = i * 1.047; g.box(.05, .16, .05, set, col, Math.cos(a) * .1, .78, Math.sin(a) * .1, a, 0, 0, em); } }
  else if (type === 'club') { g.cyl(.14, .06, 1.2, 'bark', 0x7a5a48, 0, .6, 0); g.box(.05, .05, .3, 'bone', 0xd0c8b0, .05, 1, 0); }
  return g;
}
const shieldGeo = tier => { const [k, a, b, t] = ARMOUR_LOOK[tier] || ARMOUR_LOOK.iron, g = new Geo(); g.cyl(.27, .27, .04, k, a, 0, 0, 0, 0, 0, Math.PI / 2, 0, 14).cyl(.19, .19, .055, k, b, 0, 0, 0, 0, 0, Math.PI / 2, 0, 12); g.ball(.07, 'skin', t, .03, 0, 0); for (let i = 0; i < 8; i++) { const an = i * .785; g.ball(.022, 'skin', t, .025, Math.cos(an) * .235, Math.sin(an) * .235); } return g; };

function buildHumanoid(k) {
  const root = node(null), body = node(root), mat = charMat(); mat.userData.own = true;
  const put = (p, g) => { if (!g.count) return null; const m = g.mesh(1, mat); p.add(m); return m; };
  const S = k.skin || 0xd8a888, sset = k.skinSet || 'skin', bone = k.bone, thin = bone ? .55 : 1, bulk = k.bulk || 1, em = k.em || 0;
  const A = s => { const a = (k.armour || {})[s]; return a ? { k: a[0], a: a[1], b: a[2], t: a[3], plate: a[0] === 'steel' || a[0] === 'bone' || a[0] === 'stone' || a[0] === 'ice' } : null; };
  const ch = A('chest'), hd = A('head'), ha = A('hands'), fe = A('feet'), under = ch ? { k: ch.k === 'robe' ? 'cloth' : ch.k, a: ch.b } : { k: sset, a: S };
  const hips = node(body, 0, .8, 0), legs = [-1, 1].map(s => {
    const hip = node(hips, s * .11 * bulk, 0, 0), knee = node(hip, 0, -LEG, 0), foot = node(knee, 0, -LEG, 0); let g = new Geo();
    const lg = fe || under; g.cyl(.093 * thin * bulk, .072 * thin * bulk, LEG - .04, under.k, under.a, 0, -LEG / 2, 0, 0, 0, 0, em); if (fe && fe.plate) g.ring(.083 * bulk, 'skin', fe.t, 0, -.3, 0); put(hip, g);
    g = new Geo(); if (fe) { g.ball(.078 * bulk, fe.k, fe.a, 0, 0, .025, 1, 1, 1, em); if (fe.plate) g.ball(.035, 'skin', fe.t, 0, 0, .095); } g.cyl(.082 * thin * bulk, .052 * thin * bulk, LEG - .09, lg.k, fe ? fe.a : under.a, 0, -LEG / 2 - .01, 0, 0, 0, 0, em); if (fe && fe.plate) g.box(.016, LEG - .12, .016, 'skin', fe.t, 0, -LEG / 2, .078); put(knee, g);
    g = new Geo(); const fc = fe ? fe.b : bone ? S : 0x3a2e28; g.box(.12 * thin * bulk, .075, .17, fe ? fe.k : 'leather', fc, 0, -.028, .045, 0, 0, 0, em).box(.09 * thin * bulk, .055, .1, fe ? fe.k : 'leather', fe ? fe.a : fc, 0, -.038, .165, 0, 0, 0, em); if (fe) g.ring(.062, 'skin', fe.t, 0, .045, 0); put(foot, g);
    return { hip, knee, foot, s }; });
  let g = new Geo(); const b2 = bulk;
  if (ch && ch.k === 'robe') { g.cyl(.18, .33, .72, 'cloth', ch.a, 0, -.32, 0, 0, 0, 0, em, 12, .9); g.box(.09, .7, .02, 'skin', ch.t, 0, -.3, .25, 0, .18); g.ring(.31, 'skin', ch.t, 0, -.64, 0, .95); }
  else if (ch) { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .52; g.box(.2 * b2, .2, .025, ch.k, i % 2 ? ch.b : ch.a, Math.sin(a) * .21 * b2, -.08, Math.cos(a) * .2 * b2, a, .3, 0, em); } if (ch.plate) g.box(.16, .4, .02, 'cape', k.tabard || 0xb8182c, 0, -.19, .24, 0, .1); }
  else g.box(.3 * b2 * thin, .16, .2, bone ? 'bone' : 'cloth', bone ? S : 0x4a3e34, 0, -.02, 0, 0, 0, 0, em);
  g.cyl(.185 * b2, .205 * b2, .09, 'leather', 0x4a3e4c, 0, .03, 0, 0, 0, 0, 0, 12, .82).box(.09, .08, .03, 'skin', ch ? ch.t : 0x8a7a50, 0, .03, .175 * b2); put(hips, g);
  const torso = node(hips); g = new Geo();
  if (bone) { g.box(.05, .5, .05, 'bone', S, 0, .3, -.03, 0, 0, 0, em); for (let i = 0; i < 5; i++) g.ring(.15 - Math.abs(i - 2) * .012, 'bone', S, 0, .24 + i * .075, 0, .75, em); g.box(.44, .05, .06, 'bone', S, 0, .57, 0, 0, 0, 0, em); }
  if (ch || !bone) {
    const c = ch || { k: sset, a: S, b: S, t: S }; g.cyl(.15 * b2, .165 * b2, .16, ch ? 'leather' : sset, ch ? 0x4a3e4c : S, 0, .12, 0, 0, 0, 0, em, 12, .8);
    for (let i = 0; i < 3; i++) g.cyl((.172 + i * .008) * b2, (.165 + i * .006) * b2, .055, c.k, c.b, 0, .1 + i * .058, 0, 0, 0, 0, em, 12, .8);
    g.cyl(.215 * b2, .17 * b2, .27, c.k, c.a, 0, .39, 0, 0, 0, 0, em, 14, .78).ball(.165 * b2, c.k, c.a, 0, .42, .045, 1.15, .95, .7, em, 1);
    if (ch) { g.box(.018, .26, .02, 'skin', c.t, 0, .4, .162 * b2).ring(.172 * b2, 'skin', c.t, 0, .26, 0, .8); if (c.plate) g.box(.07, .07, .02, 'skin', c.t, 0, .43, .163 * b2, 0, 0, .785, c.k === 'stone' ? 1 : 0); }
    g.cyl(.09 * b2, .15 * b2, .1, c.k, c.b, 0, .57, 0, 0, 0, 0, em, 12, .85);
    for (const s of [-1, 1]) { const pl = ch && (ch.plate || ch.k === 'fur' || ch.k === 'scale') ? 1 : .72; g.ball(.125 * pl * b2, c.k, c.a, s * .255 * b2, .53, 0, 1.1, .8, 1.05, em); if (pl === 1) { g.ring(.122 * b2, 'skin', c.t, s * .258 * b2, .505, 0).ball(.11 * b2, c.k, c.b, s * .29 * b2, .46, 0, 1.05, .6, 1).ball(.095 * b2, c.k, c.a, s * .315 * b2, .41, 0, 1, .55, .95); } if (k.cape) g.ball(.03, 'skin', c.t, s * .15, .54, -.13); }
  } put(torso, g);
  const head = node(torso, 0, .73, 0); g = new Geo(); const eye = k.eye || 0;
  if (hd && hd.k !== 'robe' && hd.k !== 'cloth') { // closed helm with a slit and plume, as the first knight wore
    g.cyl(.075, .09, .09, 'leather', 0x4a3e4c, 0, -.09, 0).ball(.122, hd.k, hd.a, 0, .015, 0, 1, 1.12, 1.08, em, 1).cyl(.128, .105, .12, hd.k, hd.b, 0, -.035, .008, 0, 0, 0, em, 12);
    g.box(.19, .022, .04, eye ? 'glass' : 'leather', eye || 0x0c0c14, 0, .012, .125, 0, 0, 0, eye ? 1.4 : 0).box(.022, .09, .04, 'leather', 0x0c0c14, 0, -.045, .128); for (let i = -2; i <= 2; i++) if (i) g.box(.012, .03, .03, 'leather', 0x0c0c14, i * .03, -.06, .12);
    g.ring(.128, 'skin', hd.t, 0, .04, .006).box(.02, .2, .024, 'skin', hd.t, 0, .08, .123);
    if (k.plume) for (let i = 0; i < 9; i++) { const a = i / 8; g.ball(.05 - a * .018, 'cape', k.plume, 0, .17 + Math.sin(a * 2.6) * .055 - a * .09, .06 - a * .28, .55, 1, 1); }
    if (k.horns) for (const s of [-1, 1]) g.cyl(.005, .035, .22, 'bone', 0xd0c8b0, s * .16, .12, 0, 0, 0, -s * .7);
  } else {
    g.cyl(.06, .075, .1, sset, S, 0, -.1, 0, 0, 0, 0, em).ball(.112, sset, S, 0, .01, 0, .92, 1.14, 1, em, 1).ball(.075, sset, S, 0, -.055, .04, .95, .8, .9, em).box(.026, .05, .04, sset, S, 0, .0, .115, 0, 0, 0, em);
    for (const s of [-1, 1]) { g.box(.032, .018, .02, eye ? 'glass' : 'leather', eye || (bone ? 0x050508 : 0x1a1a22), s * .042, .025, .1, 0, 0, 0, eye ? 1.6 : 0); if (k.ears) g.cyl(.004, .03, .12, sset, S, s * .125, .05, -.01, 0, 0, -s * .9); if (k.tusks) g.cyl(.003, .014, .07, 'bone', 0xe8e0c8, s * .04, -.055, .115); }
    if (hd) { g.ball(.15, 'cloth', hd.a, 0, .03, -.025, 1, 1.12, 1.05, 0, 1).cyl(.12, .2, .16, 'cloth', hd.b, 0, -.13, -.02); g.ball(.1, sset, S, 0, .0, .06, .9, 1, .8, em); for (const s of [-1, 1]) g.box(.03, .018, .02, eye ? 'glass' : 'leather', eye || 0x1a1a22, s * .04, .02, .135, 0, 0, 0, eye ? 1.6 : 0); }
    else if (k.hair && !bone) { const h = k.hair, st = k.hairStyle || 0; g.ball(.125, 'hair', h, 0, .05, -.025, .98, 1, 1.02, em, 1); if (st === 1) g.box(.2, .26, .07, 'hair', h, 0, -.1, -.1); if (st === 2) g.ball(.06, 'hair', h, 0, .13, -.12); if (st === 3) for (let i = 0; i < 6; i++) g.box(.03, .09, .06, 'hair', h, 0, .16 - i * .018, .06 - i * .04); if (k.beard) g.ball(.085, 'hair', k.beard, 0, -.1, .055, .95, 1.1 + (k.beardL || 0), .7); }
    if (k.crownC) { g.ring(.125, 'skin', k.crownC, 0, .1, 0, 1, .4); for (let i = 0; i < 7; i++) { const a = i * .897; g.box(.025, .07, .02, 'skin', k.crownC, Math.sin(a) * .125, .14, Math.cos(a) * .125, a, 0, 0, .4); } }
    if (k.horns) for (const s of [-1, 1]) g.cyl(.005, .03, .2, 'bone', 0x5a5048, s * .1, .16, -.02, 0, -.4, -s * .5);
  } put(head, g);
  const arms = [-1, 1].map(s => { const sh = node(torso, s * .285 * b2, .46, 0), el = node(sh, 0, -.31, 0); g = new Geo(); g.cyl(.072 * thin * b2, .056 * thin * b2, .27, ch ? (ch.k === 'robe' ? 'cloth' : 'leather') : sset, ch ? ch.b : S, 0, -.15, 0, 0, 0, 0, em); if (ch && ch.plate) g.cyl(.08 * b2, .072 * b2, .09, ch.k, ch.a, 0, -.11, 0).ring(.068 * b2, 'skin', ch.t, 0, -.19, 0); put(sh, g);
    g = new Geo(); if (ha) g.ball(.064 * b2, ha.k, ha.a, 0, 0, -.012).cyl(.055 * b2, .072 * b2, .2, ha.k, ha.a, 0, -.14, 0).ring(.071 * b2, 'skin', ha.t, 0, -.235, 0).ball(.055 * b2, ha.k, ha.b, 0, -.305, 0, 1, 1.15, 1.1); else { const sl = ch && ch.k === 'robe'; g.cyl((sl ? .07 : .05) * thin * b2, (sl ? .1 : .042) * thin * b2, .25, sl ? 'cloth' : sset, sl ? ch.a : S, 0, -.13, 0, 0, 0, 0, em).ball(.05 * thin * b2, sset, S, 0, -.3, 0, 1, 1.15, 1.1, em); } put(el, g); return { sh, el }; });
  const m = { root, body, hips, torso, head, legs, arms, mat, tint: mat.userData.tint.value, h: 1.75 * (k.scale || 1), weapon: null, shield: null, look: k, kind: 'hum' };
  m.setWeapon = (type, tier) => { if (m.weapon) { m.weapon.geometry.dispose(); m.weapon.parent.remove(m.weapon); m.weapon = null; } if (m.sheath) { m.sheath.geometry.dispose(); m.sheath.parent.remove(m.sheath); m.sheath = null; } m.wtype = type; if (!type) return;
    m.weapon = put(arms[type === 'bow' ? 1 : 0].el, weaponGeo(type, tier)); m.weapon.position.set(0, -.31, 0); m.sheath = put(['sword', 'dagger', 'axe', 'mace'].includes(type) ? hips : torso, weaponGeo(type, tier)); if (m.sheath.parent === hips) { m.sheath.position.set(.25, .06, -.08); m.sheath.rotation.set(-2.5, 0, -.22); } else { m.sheath.position.set(.2, .6, -.24); m.sheath.rotation.set(0, 0, type === 'bow' ? .5 : 2.6); } };
  m.setShield = tier => { if (m.shield) { m.shield.geometry.dispose(); m.shield.parent.remove(m.shield); m.shield = null; } if (tier) { m.shield = put(arms[1].el, shieldGeo(tier)); m.shield.position.set(.1, -.2, 0); } };
  if (k.weapon) m.setWeapon(k.weapon, k.tier || 'iron'); if (k.shield) m.setShield(k.shield);
  if (k.cape && !k.cloth) { g = new Geo(); for (let j = 0; j < 5; j++) g.box(.42 + j * .07, .22, .02, 'cape', shadeC(k.cape, 1 - j * .06), 0, -.1 - j * .2, -j * .035, 0, .12); m.capeN = node(torso, 0, .56, -.18); put(m.capeN, g); }
  root.scale.setScalar(k.scale || 1); return m;
}
const shadeC = (hex, k) => { const [r, g, b] = rgbOf(hex); return (Math.min(255, r * k) << 16) | (Math.min(255, g * k) << 8) | Math.min(255, b * k); };

// ---------- walking and running ----------
// Feet follow a closed path that matches the ground speed during contact and has no sudden change of velocity at lift-off or landing.
// Walking keeps one foot down at all times; running has a flight phase. Legs are solved with a soft limit, so knees never snap straight.
const gaitRun = v => ss(2.1, 3.6, v), gaitStride = v => lerp(lerp(.75, 1.24, clamp(v / 1.9)), clamp(v * .5, 1.75, 2.5), gaitRun(v)), REACH = LEG * 2 * .995, SOFT = LEG * 2 * .93;
const _f = V(), _iq = new THREE.Quaternion();
function footPath(u, stride, st, run, out) { // u: this foot's place in the cycle; out: z along travel, y lift, pitch
  const A = stride * st / 2; if (u < st) { const k = u / st; out.z = A - 2 * A * k; out.p = -.26 * (1 - run * .6) * (1 - ss(0, .22, k)) + .62 * ss(.62, 1, k); out.y = 0; }
  else { const v = (u - st) / (1 - st), m = -stride * (1 - st), v2 = v * v, v3 = v2 * v; out.z = (2 * v3 - 3 * v2 + 1) * -A + (v3 - 2 * v2 + v) * m + (-2 * v3 + 3 * v2) * A + (v3 - v2) * m; const s = Math.sin(Math.PI * Math.pow(v, .9)); out.y = Math.pow(Math.max(0, s), 1.25) * lerp(.1, .22, run); out.p = lerp(.62, -.26 * (1 - run * .6), ss(0, .85, v)) + s * s * run * .4; }
  out.y += Math.max(0, out.p) * .085; return out; }
function solveLeg(m, l, x, y, z, pitch) { // target in body space
  _iq.copy(m.hips.quaternion).invert(); _f.set(x, y, z).sub(m.hips.position).applyQuaternion(_iq); _f.x -= l.hip.position.x; const side = Math.hypot(_f.x, _f.y); let d = Math.hypot(_f.z, side); if (d > SOFT) d = SOFT + (REACH - SOFT) * (1 - Math.exp(-(d - SOFT) / (REACH - SOFT))); d = Math.max(d, .22); const a = Math.atan2(_f.z, side), phi = Math.acos(clamp(d / (2 * LEG), -1, 1));
  l.hip.rotation.order = 'ZXY'; l.hip.rotation.set(-(a + phi), 0, Math.atan2(_f.x, -_f.y)); l.knee.rotation.x = 2 * phi; l.foot.rotation.set(-(l.hip.rotation.x + l.knee.rotation.x) - m.hips.rotation.x + pitch, 0, -l.hip.rotation.z * .8); }
const _fp = [{ z: 0, y: 0, p: 0 }, { z: 0, y: 0, p: 0 }];
// s: {t, dt, speed, phase, lx, lz (travel direction relative to facing), a (attack clock), power, swing, block, draw, cast, dead, stag, sneak, swim, ride, sit, armed, bank, lean}
function poseHumanoid(m, s) {
  const J = m.J || (m.J = { mv: 0, ready: 0, jts: [m.torso, m.head, m.arms[0].sh, m.arms[0].el, m.arms[1].sh, m.arms[1].el].map(o => ({ o, x: 0, y: 0, z: 0 })), init: 0 }), dt = s.dt || .016;
  const sp = s.speed / (m.look.scale || 1), t = s.t, a = s.a === undefined ? 9 : s.a, sn = s.sneak || 0, bl = s.block || 0, dr = s.draw || 0, ca = s.cast || 0, stg = s.stag || 0, still = s.ride || s.sit || s.dead;
  J.mv += (clamp(sp / .7) - J.mv) * (1 - Math.exp(-dt * 12)); const mv = J.mv, run = gaitRun(sp) * mv, st = lerp(.61, .37, run), stride = gaitStride(sp), ph = s.phase, W2 = 6.2832;
  const ready = ss(0, .2, a) * (1 - ss(.55, .9, a)), cut0 = ss(.2, .34, a), sw = s.swing || 1, cut = sw > 0 ? cut0 : 1 - cut0, pw = s.power ? 1 : 0, mid = Math.cos(W2 * 2 * (ph - st / 2)), c1 = Math.cos(W2 * (ph - .04));
  // pelvis: rises over the standing leg when walking, dips on it when running; swings over whichever foot carries the weight
  const bob = mid * lerp(.017, -.036, run) * mv, sway = -Math.cos(W2 * (ph - st / 2)) * lerp(.026, .012, run) * mv;
  m.body.position.set(sway, -.045 * mv - .025 * run - .13 * ready + Math.sin(t * 2.1) * .005 - .2 * sn - .06 * bl + bob - (s.swim ? .1 : 0), 0); m.body.rotation.set(0, 0, 0);
  m.hips.rotation.set(0, c1 * lerp(.1, .15, run) * mv, -Math.cos(W2 * (ph - st / 2)) * .035 * mv);
  if (!still) { const lx = s.lx || 0, lz = s.lz === undefined ? 1 : s.lz, by = m.body.position.y, sc = m.look.scale || 1, sy = m.root.rotation.y, cs = Math.cos(sy), sn2 = Math.sin(sy), gy = m.root.position.y; let low = 0; const T = [];
    for (let i = 0; i < 2; i++) { const l = m.legs[i], o = footPath(((ph + i * .5) % 1 + 1) % 1, stride, st, run, _fp[i]), wide = .1 * lerp(1, .55, run) + .02, bx = l.s * (wide + ready * .05 + sn * .03), bz = -.03 * l.s + ready * l.s * -.2 * -1 * (1 - mv) + sn * l.s * .08 * (1 - mv); const x = bx + lx * o.z * mv, z = bz * (1 - mv * .7) + lz * o.z * mv; let g = 0; if (s.ground) { const wx = m.root.position.x + (x * cs + z * sn2) * sc, wz = m.root.position.z + (-x * sn2 + z * cs) * sc; g = clamp((s.ground(wx, wz) - gy) / sc, -.3, .35); } J['g' + i] = lerp(J['g' + i] || 0, g, 1 - Math.exp(-dt * 18)); low = Math.min(low, J['g' + i]); T.push([l, x, .085 + J['g' + i] + o.y * mv, z, o.p * mv]); }
    m.body.position.y += low * .8; for (const q of T) solveLeg(m, q[0], q[1] - m.body.position.x, q[2] - m.body.position.y, q[3], q[4]); void by; if (s.swim) for (const l of m.legs) { const k = Math.sin(t * 5 + (l.s > 0 ? Math.PI : 0)); l.hip.rotation.set(.35 + k * .3, 0, 0); l.knee.rotation.x = .35 + k * .25; } }
  const sA = c1 * lerp(.42, .72, run) * mv, R = m.arms[0], L = m.arms[1], two = m.wtype === 'greatsword' || m.wtype === 'battleaxe' || m.wtype === 'staff', q = J.jts, set = (i, x, y, z) => { const j = q[i]; j.tx = x; j.ty = y; j.tz = z; };
  let tx = .05 * mv + .17 * run + (s.lean || 0) + (.2 + .15 * pw) * ready + .45 * sn - Math.cos(W2 * 2 * (ph - .1)) * .02 * mv - .45 * stg + .1 * bl + (s.hunch || 0) + (s.swim ? .5 : 0), ty = -m.hips.rotation.y * 1.75 + lerp(-.85, .85, cut) * ready * (1 - .6 * pw) - .75 * dr, tz = -m.hips.rotation.z * 1.1 + .2 * stg - (s.bank || 0);
  let rs = [lerp(-sA + .05, lerp(-2.6, -.7, pw ? cut0 : cut * .55 + .3), ready), 0, lerp(-.13 - .06 * run, lerp(-.9, .55, cut) * (1 - pw * .7), ready)], re = lerp(-.28 - .95 * run - Math.max(0, c1) * .28 * mv, lerp(-.7, -.1, cut0), ready), ls = [lerp(sA + .05, lerp(-1, .5, cut), ready), 0, .13 + .06 * run], le = lerp(-.28 - .95 * run - Math.max(0, -c1) * .28 * mv, -.5, ready);
  const M = s.move && a < .97 && !still ? MOVES[s.move] : null; let B = null; if (M || ca) { B = { rs, re, ls, le, tx, ty }; if (M) movePose(m, M, a, two && s.armed, B); if (ca && !M && !still) castPose(s.castK, s.castG || 0, ca, B); ({ rs, re, ls, le, tx, ty } = B); if (B.hop) m.body.position.y += B.hop; if (B.spin) m.body.rotation.y = B.spin; if (B.kick) { const l = m.legs[1]; l.hip.rotation.set(lerp(l.hip.rotation.x, -1.75, B.kick), 0, .1); l.knee.rotation.x = lerp(l.knee.rotation.x, .1, B.kick); } }
  if (s.roll && !still) { const k = s.roll, w = Math.sin(k * Math.PI), f = Math.cos(s.rollA), r = Math.sin(s.rollA); m.body.position.y -= .3 * w; m.body.rotation.x = f * .55 * w; m.body.rotation.z = -r * .7 * w; tx += .5 * w * Math.max(0, f); ls = [lerp(ls[0], -.9, w), 0, .5 * w]; le = lerp(le, -1.3, w); re = lerp(re, -1.3, w); }
  if (two && s.armed && !(ca && !M)) { ls = [lerp(ls[0], rs[0] - .2, .8), 0, lerp(ls[2], -.6, .8)]; le = -.6; } if (bl) { ls = [lerp(ls[0], -1.25, bl), 0, lerp(.14, -.45, bl)]; le = lerp(le, -.9, bl); if (!m.shield) { rs = [lerp(rs[0], -1.3, bl), 0, lerp(-.14, .5, bl)]; re = lerp(re, -.9, bl); } }
  if (dr) { ls = [lerp(ls[0], -1.5, dr), 0, .75 * dr]; le = lerp(le, 0, dr); rs = [-1.4 * dr, 0, .5 * dr]; re = -2.1 * dr; } let wx = 0; if (s.work) { const w = Math.sin(t * 5) * .5 + .5; rs[0] = -1.9 + w * 1.3; re = -.7 + w * .4; wx = .15 + w * .15; }
  if (s.ride || s.sit) { for (const l of m.legs) { l.hip.rotation.set(-1.35, 0, l.s * (s.ride ? .55 : .08)); l.knee.rotation.x = s.ride ? .9 : 1.35; l.foot.rotation.set(.2, 0, 0); } if (s.sit) m.body.position.y = -.38; if (s.sit === 2) { m.body.position.y = -.74; for (const l of m.legs) { l.hip.rotation.set(-1.75, l.s * .35, l.s * .75); l.knee.rotation.x = 2.2; } ls = [-.45, 0, .1]; rs = [-.45, 0, -.1]; le = re = -.8; } else if (s.sit) { ls = [-.4, 0, .06]; rs = [-.4, 0, -.06]; le = re = -.75; } if (s.ride) { ls = [-.7, 0, .1]; le = -.8; } } if (s.talk) { const w = Math.sin(t * 3.1) * .5 + .5; ls = [-.5 - w * .4, 0, .2]; le = -1.1 + w * .3; } if (s.swim) { const k = Math.sin(t * 3); ls = [-1.6 + k * .7, 0, .5]; rs = [-1.6 + k * .7, 0, -.5]; }
  if (s.kneel > .02) { const k = s.kneel, [a, b] = m.legs, mx = (o, x) => { o.x = lerp(o.x, x, k); }; m.body.position.y = lerp(m.body.position.y, -.4, k); mx(a.hip.rotation, -1.55); mx(a.knee.rotation, 1.6); mx(b.hip.rotation, -.05); mx(b.knee.rotation, 1.62); tx = lerp(tx, .5, k); rs = [lerp(rs[0], -.9, k), 0, -.1]; re = lerp(re, -.5, k); ls = [lerp(ls[0], -.5, k), 0, .1]; le = lerp(le, -1, k); }
  if (s.play) { const w = Math.sin(t * 9); rs = [-.62 + w * .07, 0, -.1]; re = -1.35 + w * .2; ls = [-.75, 0, .5]; le = -1.25 + Math.sin(t * 2.3) * .12; wx = .06; }
  if (s.dead) { const d = s.dead, k = 1 - (1 - d) * (1 - d); m.body.rotation.set(-1.5 * k, 0, .15 * k); m.body.position.y = lerp(0, .12, k); m.body.position.z = .3 * k; for (const l of m.legs) { l.hip.rotation.set(l.s * .12, 0, l.s * .2 * k); l.knee.rotation.x = .3 * (1 - k); } rs = [-.3, 0, -1.1 * k]; ls = [.2, 0, .9 * k]; }
  set(0, tx + wx, ty, tz); set(1, -(tx + wx) * .6 + .1 * ready, -(ty + m.hips.rotation.y) * .7 + (s.look || 0), -tz * .5); set(2, ...rs); set(3, re, 0, 0); set(4, ...ls); set(5, le, 0, 0);
  // every upper-body joint eases to its target, so combos, blocks and casts flow into each other
  const k = J.init ? 1 - Math.exp(-dt * (a > .18 && a < .4 ? 60 : 20)) : 1; J.init = 1; for (const j of q) { j.x += (j.tx - j.x) * k; j.y += (j.ty - j.y) * k; j.z += (j.tz - j.z) * k; j.o.rotation.set(j.x, j.y, j.z); }
  if (m.capeN) m.capeN.rotation.x = .08 + .5 * clamp(sp / 4) + Math.sin(t * 3 + ph * 6) * .05;
  if (m.weapon) { const show = s.armed || a < .95; m.weapon.visible = show; m.sheath.visible = !show; m.weapon.rotation.set(m.wtype === 'bow' ? 1.5 : bl && !m.shield ? 1.2 : lerp(1.4, 2.6, ready), 0, m.wtype === 'bow' ? 0 : bl && !m.shield ? 1.2 : lerp(0, lerp(-.4, .5, cut), ready)); if (M && m.wtype !== 'bow') m.weapon.rotation.set(B.wx, 0, B.wz); else if (m.wtype === 'staff') m.weapon.rotation.set(.4 + R.sh.rotation.x * -.7, 0, 0); } void L;
}

// a lute, slung across the chest
function giveLute(m) { const g = new Geo(); g.ball(.15, 'wood', 0xa8682c, 0, 0, 0, 1.15, .95, .5, 0, 1).cyl(.125, .125, .02, 'wood', 0xe0b070, 0, 0, .07, 0, Math.PI / 2, 0, 0, 14).cyl(.035, .035, .025, 'leather', 0x1a100a, .02, 0, .075, 0, Math.PI / 2).box(.42, .045, .035, 'wood', 0x5a3420, .32, 0, .05).box(.1, .06, .03, 'wood', 0x3a2014, .55, .02, .02, 0, 0, .5); for (const y of [-.012, .012]) g.box(.5, .004, .004, 'steel', 0xf0e8d0, .22, y, .085); const o = g.mesh(1, m.mat); o.position.set(-.02, .22, .23); o.rotation.set(-.15, 0, .38); m.torso.add(o); return o; }

// ---------- beasts ----------
const BEASTS = { // len, h(eight at shoulder), w, set, colour, second colour, extras
  wolf: { len: .95, h: .62, w: .19, set: 'fur', c: 0x6a6e7c, c2: 0x9a9eae, snout: .2, tail: .45, ears: 1, eye: 0xffc040 }, frostwolf: { len: 1.1, h: .72, w: .22, set: 'fur', c: 0xb8c4d8, c2: 0xe8f0ff, snout: .22, tail: .5, ears: 1, eye: 0x60d0ff },
  bear: { len: 1.5, h: .95, w: .42, set: 'fur', c: 0x5a4030, c2: 0x7a5a40, snout: .2, tail: .08, ears: 1, eye: 0xffa040 }, boar: { len: .9, h: .55, w: .24, set: 'fur', c: 0x5c4a40, c2: 0x3e322c, snout: .22, tail: .15, ears: 1, tusk: .14 },
  deer: { len: 1.0, h: .95, w: .17, set: 'fur', c: 0x9a7450, c2: 0xc8a880, snout: .16, tail: .1, ears: 1, neck: .4, antler: 1, thin: 1 }, horse: { len: 1.5, h: 1.25, w: .26, set: 'fur', c: 0x6a4a38, c2: 0x2a2020, snout: .3, tail: .6, ears: 1, neck: .55, mane: 1, thin: 1 },
  hare: { len: .32, h: .2, w: .09, set: 'fur', c: 0xa89a88, c2: 0xd8ccb8, snout: .05, tail: .05, ears: 2.2 }, goat: { len: .75, h: .62, w: .17, set: 'fur', c: 0xc8c4bc, c2: 0x8a8680, snout: .13, tail: .08, ears: 1, neck: .2, horn: 1, thin: 1 },
  tusker: { len: 3.4, h: 2.4, w: .95, set: 'fur', c: 0x6a4e3c, c2: 0x54402f, snout: .4, tail: .5, ears: 2, tusk: 1.3, trunk: 1 }, sabre: { len: 1.4, h: .8, w: .26, set: 'fur', c: 0xa8906c, c2: 0xd8c8a8, snout: .16, tail: .12, ears: 1, tusk: -.22, eye: 0xc0ff60 },
  drake: { len: 1.5, h: .7, w: .3, set: 'scale', c: 0x7a3a2a, c2: 0xb06a3a, snout: .3, tail: 1.1, ears: 0, neck: .25, horn: 1, eye: 0xffe040, spikes: 1 }, crawler: { len: .9, h: .35, w: .34, set: 'scale', c: 0x4a5a40, c2: 0x7a8a60, snout: .25, tail: .8, ears: 0, eye: 0xd0ff40, spikes: 1 } };
function buildBeast(name, o = {}) {
  const b = Object.assign({}, BEASTS[name], o), root = node(null), mat = charMat(); mat.userData.own = true; const put = (p, g) => { const m = g.mesh(1, mat); p.add(m); return m; };
  const body = node(root, 0, b.h, 0), L = b.len, w = b.w; let g = new Geo();
  g.ball(1, b.set, b.c, 0, .02, L * .26, w * 1.1, w * 1.15, L * .3, 0, 1).ball(1, b.set, b.c, 0, 0, -L * .22, w, w * 1.02, L * .32, 0, 1).ball(1, b.set, b.c2, 0, -w * .3, 0, w * .8, w * .75, L * .4);
  if (b.spikes) for (let i = 0; i < 7; i++) g.cyl(.002, .04, .16, 'bone', 0xc8b898, 0, w * 1.05 - Math.abs(i - 3) * .02, L * .4 - i * L * .14, 0, -.4); put(body, g);
  const nk = b.neck || .12, neck = node(body, 0, w * .5, L * .45), head = node(neck, 0, nk * .85, nk * .7 + w * .3); g = new Geo(); g.cyl(w * .55, w * .85, nk * 1.3 + w * .8, b.set, b.c, 0, nk * .35, nk * .3, 0, .75); if (b.mane) for (let i = 0; i < 6; i++) g.box(.05, .16, .1, 'hair', b.c2, 0, nk * .1 + i * .1 + .1, -.08 + i * .07, 0, .7); put(neck, g);
  const hs = b.thin ? w * .62 : w * .72; g = new Geo(); g.ball(hs, b.set, b.c, 0, 0, 0, .9, .95, 1.05, 0, 1).cyl(hs * .5, hs * .7, b.snout * 1.5, b.set, b.c2, 0, -hs * .25, hs * .7 + b.snout * .35, 0, Math.PI / 2).ball(hs * .3, 'leather', 0x14141a, 0, -hs * .15, hs * .7 + b.snout * 1.1);
  for (const s of [-1, 1]) { g.ball(hs * .17, b.eye ? 'glass' : 'leather', b.eye || 0x101014, s * hs * .55, hs * .22, hs * .75, 1, 1, 1, b.eye ? 1.6 : 0); if (b.ears) g.cyl(.005, hs * .3, hs * .8 * b.ears, b.set, b.c, s * hs * .55, hs * (.8 + .3 * b.ears), -hs * .2, 0, 0, -s * .25);
    if (b.tusk) { if (b.tusk < 0) g.cyl(.022, .004, -b.tusk, 'bone', 0xf0e8d0, s * hs * .35, -hs * .8, hs * .9); else g.cyl(.005, .05 * Math.max(1, b.tusk), b.tusk, 'bone', 0xe8e0c8, s * hs * .5, -hs * .35 + b.tusk * .05, hs + b.tusk * .35, 0, 1.2); }
    if (b.horn) g.cyl(.004, .035, .28, 'bone', 0xa89880, s * hs * .5, hs * 1.3, -hs * .4, 0, -.5, -s * .3); if (b.antler) { g.cyl(.008, .018, .4, 'bone', 0xb09870, s * .11, hs + .2, -.05, 0, -.2, -s * .4); g.cyl(.005, .012, .22, 'bone', 0xb09870, s * .2, hs + .28, .05, 0, .6, -s * .5).cyl(.005, .012, .2, 'bone', 0xb09870, s * .24, hs + .36, -.1, 0, -.5, -s * .2); } }
  if (b.trunk) for (let i = 0; i < 6; i++) g.cyl(.17 - i * .022, .19 - i * .022, .32, b.set, b.c, 0, -.3 - i * .26, hs + .35 - i * .02); put(head, g);
  const lw = b.thin ? w * .24 : w * .36, seg = b.h / 2, legs = []; for (const [s, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const hip = node(body, s * w * .65, 0, z * L * .33), knee = node(hip, 0, -seg * .98, 0); g = new Geo(); g.cyl(lw * 1.25, lw * .8, seg, b.set, b.c, 0, -seg / 2, 0); put(hip, g); g = new Geo(); g.cyl(lw * .75, lw * .55, seg, b.set, b.c, 0, -seg / 2, 0).box(lw * 1.5, lw * .8, lw * 2.1, b.set, b.c2, 0, -seg + lw * .4, lw * .35); put(knee, g); legs.push({ hip, knee, s, z }); }
  const tail = node(body, 0, w * .5, -L * .5); g = new Geo(); g.cyl(b.set === 'scale' ? .01 : w * .16, w * (b.set === 'scale' ? .5 : .2), b.tail, b.mane ? 'hair' : b.set, b.c2, 0, -b.tail * .25, -b.tail * .4, 0, 1.0); put(tail, g);
  root.scale.setScalar(o.scale || 1); return { root, body, neck, head, legs, tail, mat, tint: mat.userData.tint.value, h: (b.h + .5) * (o.scale || 1), kind: 'beast', b };
}
function poseBeast(m, s) {
  const mv = clamp(s.speed / 1.2), gal = clamp((s.speed - 2.4) / 1.5), ph = s.phase * 6.283, a = s.a === undefined ? 9 : s.a, ready = ss(0, .2, a) * (1 - ss(.22, .5, a)), bite = ss(.18, .3, a) * (1 - ss(.35, .7, a)), h = m.b.h, d = s.dead || 0;
  m.body.position.set(0, h + Math.abs(Math.sin(ph)) * .06 * gal * h - ready * .16 * h + Math.sin(s.t * 2.3) * .008, bite * .35); m.body.rotation.set((gal ? Math.sin(ph + 1) * .1 * gal : 0) - bite * .15 + ready * .1 - (s.stag || 0) * .3, 0, 0);
  for (const l of m.legs) { const p = ph + (gal > .5 ? (l.z > 0 ? 0 : 2.2) + (l.s > 0 ? .5 : 0) : (l.s * l.z > 0 ? 0 : Math.PI)); l.hip.rotation.x = -Math.sin(p) * (.4 + .4 * gal) * mv - bite * l.z * .5; l.knee.rotation.x = Math.max(0, Math.cos(p)) * .9 * mv * (l.z > 0 ? 1 : 1); }
  m.neck.rotation.x = Math.sin(ph) * .06 * mv + (s.graze || 0) * 1.15 + ready * -.4 + bite * .4; m.head.rotation.x = -(s.graze || 0) * .2 - bite * .3; m.tail.rotation.set(-.3 * gal, Math.sin(s.t * 3) * .25, 0);
  if (d) { m.body.rotation.z = 1.45 * d; m.body.position.y = lerp(h, m.b.w * .9, d); for (const l of m.legs) { l.hip.rotation.x = l.z * -.2; l.knee.rotation.x = .3; } }
}
function buildSpider(o = {}) {
  const c = o.c || 0x4a4450, c2 = o.c2 || 0x8a3040, root = node(null), mat = charMat(); mat.userData.own = true; const put = (p, g) => { const m = g.mesh(1, mat); p.add(m); return m; }, body = node(root, 0, .42, 0); let g = new Geo();
  g.ball(.3, 'fur', c, 0, .1, -.38, 1, .85, 1.2, 0, 1).ball(.19, 'fur', c, 0, 0, .08, 1, .7, 1.1).ball(.15, 'glass', c2, 0, .22, -.42, .8, .8, 1.2, .3); for (let i = 0; i < 6; i++) g.ball(.025, 'glass', 0xff4040, (i % 3 - 1) * .06, .05 + (i > 2 ? .05 : 0), .27, 1, 1, 1, 1.6); for (const s of [-1, 1]) g.cyl(.004, .03, .16, 'bone', 0x201820, s * .05, -.1, .26); put(body, g);
  const legs = []; for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, j = i >> 1, hip = node(body, s * .13, 0, .14 - j * .1); hip.rotation.y = s * (1.0 - j * .55) - (s > 0 ? 0 : 0); g = new Geo(); g.cyl(.022, .03, .5, 'fur', c, s * .2, .16, 0, 0, 0, -s * .95).cyl(.008, .022, .72, 'fur', c, s * .55, -.03, 0, 0, 0, s * .45); put(hip, g); legs.push({ hip, s, j, y: hip.rotation.y = -s * (.75 - j * .5) }); }
  root.scale.setScalar(o.scale || 1); return { root, body, legs, mat, tint: mat.userData.tint.value, h: .8 * (o.scale || 1), kind: 'spider' };
}
function poseSpider(m, s) { const a = s.a === undefined ? 9 : s.a, r = ss(0, .2, a) * (1 - ss(.22, .5, a)), b = ss(.18, .3, a) * (1 - ss(.35, .7, a)), ph = s.phase * 14, d = s.dead || 0; m.body.position.set(0, .42 + Math.sin(s.t * 2) * .01 - d * .25, b * .3); m.body.rotation.set(-r * .5 + b * .3, 0, d * 3.0); for (const l of m.legs) { const p = ph + (l.j + (l.s > 0 ? 1 : 0)) * Math.PI; l.hip.rotation.y = l.y + Math.sin(p) * .22 * clamp(s.speed); l.hip.rotation.z = l.s * (Math.max(0, Math.cos(p)) * .25 * clamp(s.speed) + d * .7); } }
function buildWisp(c = 0x80c0ff, o = {}) { const root = node(null), mat = charMat(); mat.userData.own = true; const body = node(root, 0, 1.1, 0), g = new Geo(); g.ball(.17, 'glass', c, 0, 0, 0, 1, 1, 1, 1.4).ball(.26, 'rune', c, 0, 0, 0, 1, 1, 1, .5); for (let i = 0; i < 7; i++) g.box(.03, .5 - i * .03, .03, 'cloth', c, Math.sin(i) * .14, -.32, Math.cos(i) * .14, 0, 0, 0, .7); body.add(g.mesh(1, mat)); root.scale.setScalar(o.scale || 1); return { root, body, mat, tint: mat.userData.tint.value, h: 1.5, kind: 'wisp' }; }
const poseWisp = (m, s) => { const a = s.a === undefined ? 9 : s.a; m.body.position.y = 1.1 + Math.sin(s.t * 2.4) * .12 - (s.dead || 0) * .9; m.body.rotation.y = s.t * 1.5; m.body.scale.setScalar((1 + ss(0, .2, a) * (1 - ss(.2, .5, a)) * .6) * (1 - (s.dead || 0) * .95)); };

// ---------- the wyrms ----------
function buildDragon(o = {}) {
  const c = o.c || 0x5a4a6a, c2 = o.c2 || 0x8a7060, mc = o.m || 0x7a3040, eye = o.eye || 0xffd040, S = 'scale', root = node(null), mat = charMat(); mat.userData.own = true; const put = (p, g) => { const m = g.mesh(1, mat); p.add(m); return m; };
  const body = node(root, 0, 1.15, 0); let g = new Geo(); g.ball(1, S, c, 0, .05, .5, .55, .58, .9, 0, 1).ball(1, S, c, 0, 0, -.55, .46, .48, .95, 0, 1).ball(1, S, c2, 0, -.22, .1, .42, .36, 1.2, 0, 1); for (let i = 0; i < 9; i++) g.cyl(.004, .07, .34 - Math.abs(i - 4) * .03, 'bone', 0xc8b898, 0, .62 - Math.abs(i - 3) * .03, 1.1 - i * .27, 0, -.5); put(body, g);
  const neck = []; let p = node(body, 0, .3, 1.15); for (let i = 0; i < 5; i++) { neck.push(p); g = new Geo(); const r = .33 - i * .035; g.cyl(r - .03, r, .46, S, c, 0, .08, .2, 0, 1.2).cyl(r * .6, r * .7, .44, S, c2, 0, -.06, .22, 0, 1.2).cyl(.003, .05, .24, 'bone', 0xc8b898, 0, r + .16, .1, 0, -.5); put(p, g); p = node(p, 0, .13, .37); }
  const head = p, jaw = node(head, 0, -.08, .05); g = new Geo(); g.ball(.24, S, c, 0, .03, .1, 1, .8, 1.2, 0, 1).cyl(.1, .19, .62, S, c, 0, -.0, .52, 0, Math.PI / 2, 0, 0, 8).ball(.1, S, c, 0, .02, .82, 1, .7, .8); for (const s of [-1, 1]) { g.cyl(.006, .06, .62, 'bone', 0xd8c8a8, s * .16, .25, -.22, 0, -1.05, -s * .25).cyl(.004, .04, .3, 'bone', 0xd8c8a8, s * .22, .05, -.08, 0, -1.2, -s * .7).ball(.045, 'glass', eye, s * .16, .1, .26, 1, 1, 1, 1.8); for (let i = 0; i < 5; i++) g.cyl(.018, .002, .08, 'bone', 0xf0e8d8, s * (.14 - i * .012), -.11, .35 + i * .11); } put(head, g);
  g = new Geo(); g.cyl(.07, .15, .6, S, c2, 0, -.05, .45, 0, Math.PI / 2, 0, 0, 8); put(jaw, g);
  const tail = []; p = node(body, 0, .02, -1.35); for (let i = 0; i < 7; i++) { tail.push(p); g = new Geo(); const r = .34 - i * .042; g.cyl(r, Math.max(.03, r - .045), .56, S, c, 0, 0, -.25, 0, Math.PI / 2).cyl(.003, .05, .2, 'bone', 0xc8b898, 0, r + .07, -.2, 0, -.6); if (i === 6) g.cyl(.002, .13, .4, 'bone', 0xc8b898, 0, 0, -.62, 0, -Math.PI / 2, 0, 0, 4, .3); put(p, g); p = node(p, 0, 0, -.5); }
  const wings = [-1, 1].map(s => { const sh = node(body, s * .4, .42, .5), el = node(sh, s * 1.35, 0, 0); g = new Geo(); g.cyl(.05, .09, 1.35, S, c, s * .68, 0, 0, 0, 0, -s * Math.PI / 2); g.tri([0, 0, 0], [s * 1.35, 0, 0], [s * 1.25, -.05, -1.7], S, mc, .06).tri([0, 0, 0], [s * 1.25, -.05, -1.7], [s * .1, -.05, -1.4], S, shadeC(mc, .8), .06); put(sh, g);
    g = new Geo(); g.cyl(.02, .05, 1.7, S, c, s * .85, 0, .08, 0, 0, -s * Math.PI / 2); const tips = [[s * 1.7, 0, .1], [s * 1.6, -.05, -.8], [s * .9, -.05, -1.5], [s * -.1, -.05, -1.7]]; for (let i = 0; i < 3; i++) g.tri([0, 0, 0], tips[i], tips[i + 1], S, shadeC(mc, 1 - i * .12), .06); for (const q of tips.slice(1, 3)) g.cyl(.012, .03, Math.hypot(q[0], q[2]), 'bone', c2, q[0] / 2, 0, q[2] / 2, Math.atan2(q[0], q[2]), Math.PI / 2); g.cyl(.003, .04, .2, 'bone', 0xe0d8c0, 0, .08, .1); put(el, g); return { sh, el, s }; });
  const legs = []; for (const [s, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const hip = node(body, s * .42, -.1, z > 0 ? .75 : -.7), knee = node(hip, 0, -.55, z > 0 ? .05 : -.05); g = new Geo(); g.cyl(.2, .12, .62, S, c, 0, -.25, 0); put(hip, g); g = new Geo(); g.cyl(.11, .08, .5, S, c, 0, -.22, 0).box(.24, .1, .34, S, c2, 0, -.46, .08); for (let i = -1; i < 2; i++) g.cyl(.003, .03, .16, 'bone', 0xe8e0d0, i * .08, -.47, .31, 0, 1.5); put(knee, g); legs.push({ hip, knee, s, z }); }
  root.scale.setScalar(o.scale || 1); return { root, body, neck, head, jaw, tail, wings, legs, mat, tint: mat.userData.tint.value, h: 2.6 * (o.scale || 1), kind: 'dragon', mouth: node(head, 0, -.05, .9) };
}
// s.fly 0..1, s.breath 0..1, s.a bite clock, s.tailA tail clock
function poseDragon(m, s) {
  const t = s.t, f = s.fly || 0, br = s.breath || 0, a = s.a === undefined ? 9 : s.a, r = ss(0, .2, a) * (1 - ss(.22, .5, a)), b = ss(.18, .3, a) * (1 - ss(.35, .7, a)), mv = clamp(s.speed) * (1 - f), ph = s.phase * 5, d = s.dead || 0, ta = s.tailA === undefined ? 9 : s.tailA, tw = ta < 1 ? Math.sin(ta * 6.283) : 0;
  const flap = Math.sin(t * 5.2); m.body.position.y = 1.15 - f * flap * .12 - d * .62; m.body.rotation.set(f * .12 - r * .1, tw * .7, d * .35);
  m.neck.forEach((n, i) => { n.rotation.x = lerp(-.34 + i * .12, .02, f) + Math.sin(t * 1.4 + i * .6) * .04 - r * .12 + b * .16 + br * .06 + d * .22; n.rotation.y = Math.sin(t * .9 + i * .5) * .05 + (s.look || 0) * .2; });
  m.head.rotation.x = lerp(.2, .1, f) + br * .15 + d * .1; m.jaw.rotation.x = .08 + br * .55 + r * .6 * (1 - b) + Math.max(0, Math.sin(t * .8)) * .06;
  m.tail.forEach((n, i) => { n.rotation.y = Math.sin(t * 1.6 - i * .6) * (.1 + .05 * mv) + tw * .35; n.rotation.x = f * .02 - (i < 3 ? -.06 : .05) * (1 - f); });
  for (const w of m.wings) { const fold = (1 - f) * (1 - b * .4); w.sh.rotation.set(0, w.s * (fold * 1.05), w.s * lerp(flap * .55 + .12, .55 - d * .7, fold)); w.el.rotation.set(0, w.s * fold * .75, w.s * lerp(Math.sin(t * 5.2 - .8) * .45, -1.0 + d * .6, fold)); }
  for (const l of m.legs) { const p = ph * 1.26 + (l.s * l.z > 0 ? 0 : Math.PI); l.hip.rotation.x = -Math.sin(p) * .4 * mv + f * .7; l.knee.rotation.x = Math.max(0, Math.cos(p)) * .6 * mv + f * .5; l.hip.rotation.z = l.s * (.12 + d * .8); }
}
const poseModel = (m, s) => m.kind === 'hum' ? poseHumanoid(m, s) : m.kind === 'beast' ? poseBeast(m, s) : m.kind === 'spider' ? poseSpider(m, s) : m.kind === 'dragon' ? poseDragon(m, s) : poseWisp(m, s);

// ---------- cape: the cloth from the first version, still simulated for the player ----------
const Cape = (() => {
  const NX = 13, NY = 18, LEN = 1.2, G = new THREE.PlaneGeometry(1, 1, NX - 1, NY - 1), n = NX * NY; G.userData.keep = true;
  const col = new Uint8Array(n * 3), aD = new Uint8Array(n * 2); G.setAttribute('color', new THREE.BufferAttribute(col, 3, true)); G.setAttribute('aD', new THREE.BufferAttribute(aD, 2));
  const mat = charMat(); mat.shininess = 12; const mesh = new THREE.Mesh(G, mat); mesh.castShadow = mesh.receiveShadow = true; mesh.layers.set(1); mesh.frustumCulled = false; world.add(mesh);
  const P = new Float32Array(n * 3), Q = new Float32Array(n * 3), links = [], org = V(); let m = null, balls = [], acc = 0, simT = 0; const SDT = 1 / 100;
  const rest = (i, j) => { const u = i / (NX - 1) - .5, v = j / (NY - 1), w = lerp(.46, 1, Math.pow(v, .8)); return V(u * w, .56 - v * LEN, -.17 - v * .14 + u * u * .22 * (1 - v) - Math.cos(u * 22) * .028 * Math.min(1, v * 3)); };
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) for (const [di, dj, k] of [[1, 0, 1], [0, 1, 1], [1, 1, .5], [-1, 1, .5], [2, 0, .25], [0, 2, .3]]) { const a = i + di, b = j + dj; if (a < 0 || a >= NX || b >= NY) continue; links.push([j * NX + i, b * NX + a, rest(i, j).distanceTo(rest(a, b)), k]); }
  const toLocal = v => v.sub(org); // cloth lives near the origin so far-off map corners do not lose precision
  return { mesh,
    attach(model, c) { m = model; mesh.visible = !!c; const [r, g, b] = rgbOf(c || 0); for (let i = 0; i < n; i++) { col.set([r, g, b], i * 3); aD.set([IDS.cape, 22], i * 2); } G.attributes.color.needsUpdate = G.attributes.aD.needsUpdate = true;
      balls = [[m.torso, 0, .42, .02, .2], [m.torso, 0, .2, 0, .19], [m.torso, -.22, .46, 0, .13], [m.torso, .22, .46, 0, .13], [m.hips, 0, -.04, 0, .22], [m.hips, 0, -.2, -.02, .2]]; for (const l of m.legs) balls.push([l.hip, 0, -.2, 0, .12], [l.knee, 0, 0, 0, .11], [l.knee, 0, -.22, 0, .1]); this.place(); },
    place() { if (!m) return; m.root.updateMatrixWorld(true); org.copy(m.root.position); for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const p = toLocal(rest(i, j).applyMatrix4(m.torso.matrixWorld)); P.set([p.x, p.y, p.z], (j * NX + i) * 3); } Q.set(P); },
    sim(dt, speed, wind) {
      if (!m || !mesh.visible) return; const old = org.clone(), now = m.root.position; if (old.distanceTo(now) > 3) { this.place(); } else { org.copy(now); const dx = old.x - org.x, dy = old.y - org.y, dz = old.z - org.z; for (let i = 0; i < n * 3; i += 3) { P[i] += dx; P[i + 1] += dy; P[i + 2] += dz; Q[i] += dx; Q[i + 1] += dy; Q[i + 2] += dz; } }
      acc = Math.min(acc + dt, SDT * 4); const pins = []; for (let i = 0; i < NX; i++) pins.push(toLocal(rest(i, 0).applyMatrix4(m.torso.matrixWorld)));
      const cl = balls.map(([o, x, y, z, r]) => [toLocal(V(x, y, z).applyMatrix4(o.matrixWorld)), r * 1.22]), yaw = m.root.rotation.y, bx = -Math.sin(yaw), bz = -Math.cos(yaw), back = 3.2 + speed * 2.2;
      while (acc >= SDT) { acc -= SDT; simT += SDT; const t = simT, gust = Math.sin(t * 1.9) * .6 + Math.sin(t * 4.3 + 1) * .35, wx = (1.1 + gust * 1.1) * wind, wz = (-.7 + Math.sin(t * 2.7) * .6) * wind;
        for (let q = NX; q < n; q++) { const k = q * 3, row = Math.floor(q / NX), c0 = q % NX, fl = Math.sin(t * 9 - row * .55 + c0 * .7) * (1.3 + speed * .6) * row / NY; for (let c = 0; c < 3; c++) { const x = P[k + c], a = c === 0 ? wx * .9 + bx * back * row / NY : c === 1 ? -9 : wz * .6 + bz * back * row / NY + fl; P[k + c] = x + (x - Q[k + c]) * .98 + a * SDT * SDT; Q[k + c] = x; } }
        for (let i = 0; i < NX; i++) { P.set([pins[i].x, pins[i].y, pins[i].z], i * 3); Q.set([pins[i].x, pins[i].y, pins[i].z], i * 3); }
        for (let it = 0; it < 7; it++) { for (const [a, b, len, k] of links) { const A = a * 3, B = b * 3, dx = P[B] - P[A], dy = P[B + 1] - P[A + 1], dz = P[B + 2] - P[A + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, wa = a < NX ? 0 : 1, wb = b < NX ? 0 : 1; if (!wa && !wb) continue; const f = (d - len) / d * k / (wa + wb); P[A] += dx * f * wa; P[A + 1] += dy * f * wa; P[A + 2] += dz * f * wa; P[B] -= dx * f * wb; P[B + 1] -= dy * f * wb; P[B + 2] -= dz * f * wb; }
          if (it % 2 === 0) for (let q = NX * 2; q < n; q++) { const k = q * 3; for (const [c, r] of cl) { const dx = P[k] - c.x, dy = P[k + 1] - c.y, dz = P[k + 2] - c.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 < r * r) { const d = Math.sqrt(d2) || 1e-6, f = r / d; P[k] = c.x + dx * f; P[k + 1] = c.y + dy * f; P[k + 2] = c.z + dz * f; } }
            const al = P[k] * bx + P[k + 2] * bz, mn = .17 + .1 * Math.floor(q / NX) / NY; if (al < mn) { P[k] += bx * (mn - al); P[k + 2] += bz * (mn - al); } if (P[k + 1] < .04) P[k + 1] = .04; } } }
      G.attributes.position.array.set(P); G.attributes.position.needsUpdate = true; G.computeVertexNormals(); mesh.position.copy(org); } };
})();
