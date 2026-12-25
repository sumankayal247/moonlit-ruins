'use strict';
// What people say to somebody who has forgotten to get dressed. Bare: nothing on the chest. Stark: nothing on at all.
const Bare = {
  next: 0, who: {}, last: {},
  is: () => !G.eq.chest, stark: () => !['chest', 'head', 'hands', 'feet'].some(s => G.eq[s]),
  RUN: ['Who IS that, and why are they RUNNING?', 'Slow down! Things are... moving!', 'There goes somebody with nothing to hide.', 'Is something chasing you? Is it a tailor?', 'Look away, dear. No, the other away.', 'That is either a dare or a very bad morning.', 'Run faster. Please. Out of my sight faster.', 'I blame the moon. The moon being out, I mean.'],
  ANY: ['Are you not cold?', 'There is a tailor. I beg you.', 'My eyes!', 'Lose a bet, did you?', 'Bandits took everything, or just your sense?', 'I have seen skeletons wearing more.', 'You have forgotten something. Several somethings.', 'Bold. Wrong, but bold.', 'My washing line has a spare shirt. Take it. Keep it.', 'Is this the new fashion? I am moving to the hills.', 'I came out for bread. I did not come out for this.'],
  JOB: {
    guard: ['Citizen. Trousers.', 'There is no law against it. There will be by evening.', 'I am not searching you. There is nowhere to search.', 'Move along. Quickly. Clothed, next time.', 'The captain said to report anything odd. I do not know where to begin.', 'I trained eleven years for this post.'],
    child: ['Did you lose your clothes? I lose my shoes.', 'Mum says I have to wear mine!', 'You are going to catch a cold!', 'Did a goat eat your shirt? A goat ate mine once!'],
    smith: ['Do not stand near the forge like that. Sparks.', 'I sell armour. I have never felt so needed.', 'One breastplate. Half price. For everyone’s sake.'],
    tailor: ['A customer! Oh, thank the moon, a CUSTOMER.', 'Say nothing. Arms out. I am measuring.', 'I have trained my whole life for this moment.'],
    innkeep: ['No shirt, no soup.', 'Sit on a towel. That one. It is yours now.', 'The stew is hot and you are poorly defended.'],
    priest: ['The moon sees all. Tonight she is looking elsewhere.', 'We are born with nothing. We are meant to add to it.', 'Bless you. And bless a blanket for you.'],
    monk: ['Humility is a virtue. This is something else.'], jarl: ['I have received beggars, spies and a goat. All were better dressed.', 'Guards. Fetch a curtain.'],
    bard: ['Oh, this is getting a verse. This is getting SIX.', 'What rhymes with “draughty”?'], farmer: ['My scarecrow has a better coat. Want it?', 'You will frighten the hens. They have standards.'],
    hunter: ['Every mosquito in the marsh sends its thanks.'], beggar: ['And I thought I was having a bad year.', 'Here. Have my other sock. No, take it.'], store: ['We have sacks. Sacks have holes. Think about it.'], alch: ['I have a cream for frostbite. You will want it by dusk.']
  },
  COLD: ['It is SNOWING.', 'You have turned blue. It does suit you.', 'Something is going to freeze and fall off.'], WET: ['Well, that is one way to take a bath.', 'At least your clothes are dry. Wherever they are.'], NIGHT: ['I thought that was the moon.', 'For a moment I took you for a ghost. I wish.'],
  WALK: ['Not one word. Not ONE word.', 'I am walking ten steps behind you. On purpose.', 'If anyone asks, we have never met.', 'You had clothes this morning. I saw them. I miss them.'],
  WOOD: ['Splinters, friend. Think about splinters.', 'Even the trees are wearing bark.'], SHY: ['Wolves will not even have to unwrap you.', 'You will scare the deer. You are scaring me.'],
  pick(L) { const o = L.filter(t => !(this.last[t] > time)), t = o[(Math.random() * o.length) | 0] || L[(Math.random() * L.length) | 0]; this.last[t] = time + 60; return t; },
  // the right thing for this person to say, right now
  line(n, talk) {
    const j = n.shop || n.job, J = this.JOB[{ inn: 'innkeep', temple: 'priest' }[j] || j] || this.JOB[n.job], run = !talk && Math.hypot(P1.vx || 0, P1.vz || 0) > 2.6 && n.job !== 'child', out = space.kind === 'world', w = out ? Weather.kind : '', r = Math.random();
    if (out && r < .3) { if (/snow|bliz/.test(w) || Season.i === 3 || ['snow', 'glacier', 'tundra'].includes(holdAt(P1.x, P1.z).b)) return this.pick(this.COLD); if (/rain|storm/.test(w)) return this.pick(this.WET); if (isNight() && n.job !== 'child') return this.pick(this.NIGHT); }
    if (run && r < .65) return this.pick(this.RUN); return J && r < .85 || n.job === 'child' ? this.pick(J) : this.pick(this.ANY);
  },
  seen(e) {
    if (!this.is() || time < this.next) return 0; const id = e.npc ? e.npc.id || e.npc.key : e.key; if (this.who[id] > time) return 0; this.who[id] = time + 75; this.next = time + (this.stark() ? 5 : 9);
    e.brT = time + 20; UI.bark(e, [e.follower ? this.pick(this.WALK) : e.f === 'folk' ? this.pick(e.key === 'hunter' ? this.SHY : this.WOOD) : this.line(e.npc)]); return 1;
  },
  tick(dt) {
    if ((this.t = (this.t || 0) - dt) > 0) return; this.t = .5; if (!this.is() || time < this.next || UI.open || P1.combat > 0 || P1.dead || Prologue.on()) return;
    const L = ents.filter(q => (q.npc || q.f === 'folk' || q.follower && q.npcF && !q.pet) && !q.dead && !(q.down > time) && !q.talk && !q.lie && !q.sleep && !(q.sl && q.sl.doze) && !q.angry && q.key !== 'sorrow' && dist2d(q, P1) < 6.5 && lineClear(q.x, q.z, P1.x, P1.z)).sort((a, b) => dist2d(a, P1) - dist2d(b, P1)); for (const e of L) if (this.seen(e)) return;
  }
};
