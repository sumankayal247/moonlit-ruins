# Design

## Goal
A solo open-world RPG in the spirit of Skyrim, in this repository's text-symbol style: 20+ hours of content, generated from a seed, inside 500–600 MB of memory. Story, names and places are original.

## What is in it
| | |
|---|---|
| World | 9 holds with their own land, weather and goods; 9 cities, 16 villages, 228 places; about 2.6 km across; roads, rivers, 10 dungeon themes with puzzles, traps, locks and bosses |
| Story | 14 main quests; 4 guilds (18 quests) and a war with two sides (8, of which one playthrough sees 4), each with five ranks, gifts, a stipend and endless contracts; 9 shrine quests; 20 side quests; endless notice-board jobs |
| People | 681, of which 51 are written characters. They sleep, work, eat at the inn and take shelter from storms |
| Hero | 6 peoples, 15 skills, 75 perks, 18 spells, 10 Echoes, 9 birth signs, 316 items; smithing, alchemy, enchanting, cooking; followers, horses, houses, wyrms |
| Economy | Each hold makes one good and wants another; prices move with supply, events and season; shops have limited gold; shares in shops pay daily |
| Law | Witnessed crime raises a bounty per hold; pay, serve time, persuade or fight |

## Research, and where it went
| Finding | Used as |
|---|---|
| [Skyrim's main story runs about 25–35 hours by some counts](https://www.gamepressure.com/theelderscrollsvskyrim/how-long-does-it-take-to-complete-skyrim/zfce1f) | Length target for all content, not for the main story alone |
| [Generated "radiant" quests work as filler, not as the story](https://gamesbeat.com/bethesdas-nesmith-reflects-on-the-difficult-birth-of-skyrims-radiant-story-system/) | All 70 quests are hand written; only notice boards are generated |
| [Skills rise by use and feed the character level](https://en.uesp.net/wiki/Skyrim:Leveling) | Same shape: 25 × (level + 3) to the next level |
| [Armour is worth 0.12% a point, capped at 80%](https://en.UESP.net/wiki/Skyrim:Armor) | Same shape and cap |
| [Shops restock every 48 hours](https://en.uesp.net/wiki/Skyrim:Merchants) | Same |
| [Zones have level ranges](https://ck.uesp.net/wiki/Encounter_Zone) | Each hold has a minimum and maximum level |
| [People follow daily schedules](https://en.wikipedia.org/wiki/Radiant_AI) | `npcPlace` in `js/npc.js`, `Life` in `js/life.js` |

Bounty sizes, stealth, the price formula and respawn times come from general knowledge of the genre. They were **not** checked against a source.

## Camera, houses, companions, spires

- **Camera.** You stay in the middle and the world turns around you. It draws in for talk and rest, opens a hole in roofs and trees that hide you, and never needs managing. Light, wind, compass and controls all follow the turn.
- **Outlines.** Edges found in depth are redrawn with line symbols (`| _ / \`) that follow their direction, bright on a dark rim, so shapes stay readable at any angle.
- **Houses.** Four looks per building style and nine roof plans; indoors, mirrored layouts and furniture by trade. All chosen from the house's own seed, so a house never changes.
- **Companions** (`mates.js`). Six friends from quests, a hired sword in each city inn, a sworn shield in every house you own, and a stray dog in Hollowbrook. They wear the best of what you give them, drop to one knee instead of dying, wait, take a tactic, and grow to trust you; at Friend each lends you a perk.
- **Minimap** (`minimap.js`). Land, roads, houses by trade, foes, friends and the quest marker, turned the way you look. The land is drawn a few rows a frame. Indoors it shows only what you have seen.
- **Spires** (`spire.js`). Five towers climbed on the outside. The ramp winds inward as it rises, like a snail shell, so each point has exactly one height: the rest of the game needs no second storey, and nothing hangs over the view. Boulders, traps, a keeper, and a lamp that marks the land around it.
- **Fighting** (`combat.js`). Each weapon has its own chains, power attacks and running attack; each school of magic its own gesture. Foes have roles: some rush, some circle, archers back off, menders mend, and they call out to one another.
- **Small lives** (`nature.js`). Chimney smoke by hour and season, birds that scatter, footprints in snow and rain.

## Day, night, seasons
A game hour is two real minutes; a season is six days. Measured from the reference video (613 frames): average brightness only fell from about 40 to 26 out of 255, while blue against red rose from 0.68 to 1.31. Colour separates day from night more than brightness does. So:
- **Day** is warm, with pale pools of light falling through leaves.
- **Sundown** turns those pools amber, then red, and stretches them away from the sun.
- **Night** is navy, and the carried lantern becomes the main light. Covering it (G) makes you harder to see.
- **Holding R** sits you down while the sky turns, as in the video.
- Thaw, Highmoon, Leaf-fall and Deepwinter change trees, ground, roofs, herbs, prices, day length and weather. Rain weakens fire and helps shock, fog hides you, blizzards tire you, the full moon feeds magicka.

## Movement
The demo's legs were clamped at the end of their reach, so knees snapped. Legs now follow a planned foot path with two-bone IK.

For a long time the hips sat too low for the length of the legs, so everyone walked in a half squat. The hips are now at standing height, the foot rolls from heel to ball, the leg trails behind the hip, and steps are longer and slower.

| `tools/gait.js`, at 60 fps | Before | Now |
|---|---|---|
| Knee bend with the body over the foot, walking / jogging | 63° / 78° | 23° / 46° |
| Thigh reach behind the hip, walking / sprinting | 0° / 22° | 19° / 36° |
| Steps a second, walking / jogging / sprinting | 2.9 / 3.9 / 4.1 | 2.3 / 2.7 / 3.1 |
| Slide of the ball of the planted foot, walking / jogging | 0.20 / 0.36 m/s | 0.03 / 0.02 m/s |

Joints are springs, not set angles, so a stop, a turn or a hit carries through the body and settles. Both hands hold a two-handed weapon wherever the swing takes it, and a heavy blow stops at the ground. Standing feet stay planted and step when left behind. Measured before and after: largest joint jump on sitting down 67.8 → 5.6, foot slide while attacking 3.59 → 1.42, while stopping 0.46 → 0.23.

## Creatures and horses
`js/beasts.js` lofts one skin over a skeleton for each creature, then paints and tufts it in code. Copies share one shape in memory. Four-legged animals walk, trot and gallop by the length of their own legs, with the spine bending in the gallop. Trolls, giants and gnarls use the same skeleton as people under a body of their own.

Horses come in four coats and stand at every capital's stables. From the saddle you can swing a weapon or draw a bow; a hit worth a fifth of your health, or a staggering one, throws you off.

## Daily lives
Townsfolk wake, eat, work or sweep, lunch on the benches, stroll between five and half past six, spend some evenings at the inn, and sleep in beds. It goes on indoors while you watch. Children play tag, guards walk a short beat, and two people who meet hold a conversation out loud, sometimes about you.

## A body that learns
Besides levels and skills, three things grow by being used (`js/body.js`), each from 0 to 50: stamina spent builds Endurance, magicka spent builds Focus, wounds survived build Toughness. A level adds 2 to that bar, 1.5% to how fast it returns, and makes it 0.6% cheaper to use (for Toughness, 0.3% less damage taken). Every tenth level is a named rank and adds 10 more. Using the last quarter of a bar teaches half as much again; sprinting counts half. A drained runner must get a quarter of the bar back before sprinting again.

## Locks
No door is closed for good. At night shops and homes show `Locked` and how hard the lock is, and a lockpick opens them, as it does houses for sale and the hidden tithe house. Picking a lock in sight of somebody is a crime. Indoors, footsteps wake the owner, who warns you twice and then calls the guard; sneaking mostly avoids it.

## The opening
Quest `m0`, *The Chapel Road* (`js/prologue.js`). Everything in it is paid off later: the letter (`x19`), the coat and the old woman (`d4`), the empty hook (`m9`).

| Beat | Teaches | Borrowed idea |
|---|---|---|
| The inn register | Making a character | [Character creation as part of the story](https://pcgamer.com/every-bethesda-rpg-prologue-ranked-from-worst-to-best) |
| The letter, Hobb | Using things, talking, a past that sets skills | [A reason to care before the danger](https://kotaku.com/fallout-3s-first-level-does-everything-right-1651415751) |
| The road with an old woman | Walking, compass, first fight | A companion who talks while you walk |
| Under the chapel | Sword, block, looting, wearing, locks, lever, sneaking, healing; a burned page and a wand for magic and the belt; a painted sky where the first level is given and the first perk is chosen | [A tutorial that is also the escape](https://gamesradar.com/the-opening-hour-of-skyrim-is-still-the-best-thing-bethesda-has-ever-made) |
| The way out | Nothing. It is the view | [Stepping into the open world](https://www.pcgamer.com/great-moments-in-pc-gaming-entering-the-open-world-in-oblivion) |

What does not fit there (warnings on the ground, bows, potions, crafting tables, travel, towns, nights, bounties, companions, guilds, echoes) is taught once, the first time it matters, by `js/lessons.js`. In a fight only fighting lessons appear. All of them can be read again under Menu, Lessons.

It can be skipped on the creation screen, because [nobody wants to sit through one twice](https://www.thegamer.com/i-hope-i-never-have-to-play-through-the-skyrim-opening-ever-again/).

## What you wear is what you see
`js/gear.js`. Ten armour suits have their own silhouette, nine weapon metals their own shapes, and each enchantment its own colour, on the blade, the armour, the item picture, the sparks and the slash. The hero starts in a coat with a knife and no armour.

## Water
Water mirrors the bank, the hero and the lamps, and at night the cracked moon lies in it. The prompt was *Unlit Night*, a text-character online RPG in development, whose developer [wrote that water looked false until it had reflections](https://x.com/Ansenjeo). Its store clips and screenshots were later studied frame by frame for technique; the designs, colours, story and code here are our own.

## Borrowed techniques
| Seen in *Unlit Night* | Here |
|---|---|
| Cloth that swings and settles | `js/cloth.js`: small sheets of verlet cloth for cloaks, robes, coats and tabards, on everybody near the hero |
| Letters that turn with the surface | The direction of a surface is stored beside its material, and letters on bodies lean along it |
| Letters of different sizes | Large on rock and stone, fine on soil and snow |
| Long night shadows, foam at the bank, rings when wading | `js/engine.js` |
| Dotted shapes that warn of a heavy blow | `Tele` in `js/combat.js` |
| Camera about 37° down, no perspective, framed at the feet | `EL` and `AIM` in `js/engine.js` |

## From rags to legend
`mightOf` in `js/gear.js` reads armour, weapon, enchantments and level into six stages. Rags, patches and a hunch at the bottom; then a longer cloak, a fur collar, glowing blades at the shoulder, and a turning ring of runes at the top. Companions follow the same scale.

## Mages
`js/mage.js`. Wands are quick and leave a hand free; staves are slower and hit groups. Every third bolt is stronger, holding the attack gathers a great one, and block with attack shoves people back. Fire burns, frost pierces and slows, storm leaps on. There are 30 wands and staves in five materials and three elements, and three sets of robes, hats and gloves. A mage's focus stones circle them, one more for each stage of might. An empty mage still throws half-strength bolts.

## Guilds and ranks
`js/guilds.js`. Membership is not exclusive: all four guilds and one side of the war can be joined, and led, in one life. A chapter of a guild's story is worth three marks, a contract one; ranks two to four take 6, 10 and 14 marks, and the last is only given by the story. Each rank adds a lasting bonus, a gift and a stipend. Members greet you by title, guards recognise officers, and the cloak can carry any guild's colours. The Journal has a page for all of it.

## Sound
Nothing is recorded: every sound is made in code while you play (`js/audio.js`, `js/score.js`, `js/ambience.js`).
- **Music** has six moods (roads, towns, night, dungeons, fights, bosses), shares one lantern theme, is coloured by the land you are in, and hands over with a sting when a fight is won.
- **Places** have their own echo: open air, wooden rooms, halls, caves, stone, ice. Wind, rain on a roof, water, fires, birds, owls, frogs, far wolves, anvils, chatter and dripping dungeons come from where they are.
- **Creatures and people** have 27 kinds of voice, each with calls for noticing, attacking, being hurt and dying.
- **Fighting**: each weapon swings with its own weight; a hit sounds of flesh, bone, metal, stone, shell or ghost; steps and hooves follow the ground.
- **Magic**: nine families of cast, burst and held hum. Settings has sliders for music, effects and surroundings.

## Casting
Tap for a quick flick that changes hands; hold for up to a second and a bit to gather more than double the strength for 1.8 times the magicka. A hit or a dodge breaks it. Hands, bolts, bursts and burning ground throw coloured light (`js/cast.js`), always inside the same six lamps.

## Small things
In `js/small.js`. Every inn has three rooms with doors: hire the first until noon, pick the others. Food and goods lie on tables to take or steal; barrels, crates, sacks and shelves can be searched; lamps can be snuffed, and the dark helps a thief; missed arrows stay in the ground and some come back from bodies; ale goes to your head; wells and campfires work; innkeepers and smiths buy firewood; people remark on drawn steel, magic, sneaking, blood and nakedness.

## What the world remembers
`js/deeds.js`. Every choice that sets a fact can be heard about later. People who left are gone from their usual place (`LEFT`), about fifty named people have small talk of their own (`OWN`) and lines that depend on what you did (`KNOW`), ordinary people mention your race, your past and the large events (`TOWN`), and gossip follows (`NEWS`). Whoever walks beside you says what they think of a kind or a hard choice, and it moves how close you are. The council's truce stops the war until the sky is mended. A favour owed to Jarl Lysa is called in.

## No two the same
`js/places.js`. Nine capitals share five street plans and have nine landmarks; villages have four plans. A dungeon can be unlit, contested by two groups that fight each other, or home to one named foe; big rooms are given a purpose (feast hall, library, spring, altar, a captive to free...), and the gate before the last hall opens in one of five ways. After furnishing, a walk is made through the whole floor plan, and any furniture that shuts something off is taken away.

The open country has large shapes of its own (`WILDMARK`: a drowned stump, stone rings, lava pools, a giant's ribs), about one in twenty patches of ground, never on a road. Outdoors, foes that hunt you follow a small way-map drawn round the hero (`Flow.field` and `Flow.round`), so they come round houses instead of pushing against them. A bandit chief you reach unseen can be spoken to: persuaded, paid or fought (`Deeds.parley`). On the first road the hero meets the carter who found the body (`Deeds.carter`).

## Options
`js/options.js`. Any key can be moved, a gamepad presses the same keys, text size, high contrast, sounds in writing, hints off, "I am stuck", and a notice with a save button if something breaks. Hints sit under the quest line, and most wait until a fight is over.

## What people say about themselves
`js/chat.js`. Everybody keeps a life told in three parts, one more each time you ask. Townsfolk are tied in pairs who give both sides of the same story. Advice is always true: an unmarked place nearby (it goes on the map), somebody with a task you could take now, a weakness read from the monster table, or a tip of their trade. One greeting in six is a hint, a worry or a word about somebody else. People who gave you a task will repeat it, and the journal has the same words under "What was I told?". Every place, task and tip somebody gives you is written down under "What you heard" with who said it and where (`G.heard`), and can be shown on the map. The hero's own mark (`G.pin`, greenish blue, quests are yellow) is set by clicking the map and shows on the map, the compass and the minimap until you reach it.

## The endless tower
Olm's Folly (`js/folly.js`) stands near the first capital and has no top. A floor is one open platform made from the climb's seed: seven shapes, five skins that change every ten floors, eleven kinds of company. The level is `2 + 1.35 x floor`, whoever you are, so a record means the same for everybody. From floor 3 a floor can have something wrong with it (`FOLLY_ODDS`). After each floor you keep one of three boons until you come down (`BOONS`; after a guardian, the rule-changing `GREAT`). Every fifth floor has a guardian and a landing.

You come down by the bell on a landing with all your marks, or by falling, on purpose or not, with half. Falling loses nothing else. Marks buy things from the ledger at the door, three relics among them. The climb is saved at the start of every floor. A boon is numbers added in `calc()`; those that start with `f` are rules, checked where a blow, parry, dodge or death happens.

## The last fight
Vharos has three parts, at two thirds and one third of his health: shades, falling stars, a ring to roll through, a pull to run from. Between parts the lantern gives some health back. Bosses and elites cannot be staggered twice in a row. `tools/combat.js last` plays it.

## Staying light
The world is 32-bit seeds, not files. Only nearby chunks exist; the ground is one small wrapping texture; one patch of grass follows the camera. If a machine falls under 40 frames a second the game lowers its drawing resolution and grass by itself.

## Checks
All in `tools/`, run in a real headless browser (needs Playwright).

| Check | Result |
|---|---|
| `playquests.js <part> <parts> [seed]` | The 70 quests after the opening finish in three full runs (seed 3, half on 7 and half on 21, and seed 11, repeated after the latest changes), ending shown. The bot has a boosted hero and teleports: it proves quests can be finished, not that they are fun |
| `systems.js` | Menus (1,144 random clicks), 8 shop types, every city, village and building, 46 dungeons, crime, follower, horse, 48 days, saves: pass |
| `opening.js [seed] [race]` | Letter to ruins on five worlds, including a save and load half way: pass |
| `openfights.js [seed]` | A plain bot with only the gear the opening gives gets through its fights and the first quest in 14 of 15 runs |
| `orders.js` | Five orders joined at once and each led, by contracts, with a save in between: pass. A plain bot with wands and staves wins 22 of 24 level-matched fights; both losses are to a wyrm at level 25, without potions |
| `gait.js` | Knee bend, foot slide, step rate and knee jumps at five speeds: see Movement |
| `body.js` | Bars grow by use, costs fall, old and new saves load: pass |
| `doors.js [seed]` | Every door in every city and village, day and night, with and without lockpicks, then breaking in loudly and quietly: pass |
| `sound.js [effects, voices, music, places]` | Renders every sound without speakers and measures it: none silent, broken or clipped. Nobody has judged how it sounds |
| `small.js [seed]` | Rents and sleeps in all 30 inns, tries every locked room, uses each small thing, casts every spell quickly and gathered, on three worlds: pass |
| `life.js [seed]` | Follows a city and a village through a day, indoors and out, and lists what everybody does: pass |
| `memory.js` | Whole browser, alone: about 390 MB in quiet play; peaks of 507 MB at 1280×720 and 536 MB at 1920×1080; highest seen in any run 567 MB (an empty browser is 215 MB). Flat over 350 area changes |
| `combat.js [bosses]` | A plain bot wins most level-matched fights; the three-part final boss, with perks: 4 of 6 at level 34, 2 of 6 at level 40, and 0 of 6 for a bot without perks; two Eclipse knights plus a high cantor at once, 0 of 6 |
| `playtime.js` | About 14 h of quests (3.3 h main story), 23 h with every place explored |
| `letter.js [seed]` | The first task cannot be lost by walking out or skipping, and everybody who gives a task will repeat it |
| `chat.js [seed]` | Everybody in every town: lives, pairs that match, advice that is true, conversations that fit the screen |
| `cloth.js` | Every outfit hangs down again after a roll or after being thrown over the belt |
| `crypt.js [seed]` | The hatch back under the chapel: what was missed is there, what was taken is not, saves, and the way out |
| `grass.js` | The picture is the same with the unseen grass left out; frames keep their pace on fast screens, in saver mode and behind menus |
| `home.js [seed]` | Your own house (`js/home.js`): bench boxes and crafting from them, the cellar, weapon wall, armour stands, chests, saddlebags, saves; no item may be lost or doubled |
| `towers.js [seed]` | No door is only painted on: every one drawn in the world has one that opens. Watchtowers and mills: floors, ladders, the view that marks places on the map, and the way out |
| `throne.js [seed]` | The ruler of every hold sits in the throne, also during and after a talk |
| `meter.js` | The performance panel (`js/meter.js`): the game's own processor share, memory estimate and frames, and honest wording where a browser hides them |
| `pets.js [seed]` | Every village, farm and stable animal can be petted; the stray can still be adopted |
| `loot.js` | Every body can be searched, whoever killed it, and an empty one says so |
| `courier.js [seed]` | Shop shares: the courier comes at 500 gold owed in all, pays once, loses nothing; the journal's Businesses page |
| `folk.js [seed]` | Lumberjacks and hunters (`js/folk.js`): met by walking, peaceful until hurt, roused together, 12 to 20 timber on each lumberjack |
| `bare.js [seed]` | What people say when you wear nothing (`js/bare.js`), and that they stop once you dress |
| `firstminute.js [first seed] [worlds]` | With real keys: E opens the letter in every world, hints wait their turn, two tabs and reloads never lose a save |
| `balance.js` | Trade pays for days lived, not slept; spells at nothing teach little; the veil ends with a blow; elites enrage; enchanting is not a money press |
| `comfort.js [dir]` | Rim on foes, signs over quest givers, large text fits, held toasts, soft lightning, gamepad second layer, touch More, no-3D notice, offline copy |
| `after.js [seed] [dir]` | Talk that does not repeat, grief and graves, late letters, wild finds, people on the road, prices by name, orders, the oath (`js/after.js`) |
| `belt.js` | The belt button puts on and takes off, and leaves other slots alone |
| `sprint.js` | Shift runs after a block, from a crouch, in walk mode and held through a menu; says why when it cannot |
| `shard.js` | A fallen moon shard is not theft; a chest in a house still is |
| `cool.js` | Frames drawn on fast and slow screens, at rest and in Cool and quiet; what a frame costs |
| `staffs.js` | Staffs and wands made at the enchanting table |
| `chests.js` | A full chest gets the E key beside horses, friends and giants; an emptied one says so |
| `dogs.js [seed] [png]` | Win several dogs, tell them to stay, call them, let them go, reload, take them indoors |
| `growth.js [seed]` | Companions and dogs level in shared fights; caves, mines, camps and towers refill in 1 to 2 days |
| `strays.js [seed]` | Stray dogs: how many, how different, reachable, winnable |
| `twofold.js [png]` | Several enchantments on one item: rising cost, no doubles, all of them work |
| `localmap.js [seed]` | The close map (`js/localmap.js`): buildings are named once seen and not before, hovering, marking, saves, and maps of rooms |
| `folly.js rules, floors, climb [level] [seed] [floor]` | Every oddity, boon and way down, with saves in between; 180 floors where every foe and thing can be walked to; a plain bot that climbs |
| `frames.js` | Drawn by the processor alone, a rainy evening frame costs about 2.3 times the demo's (it was 1.9 before cloth and the new lettering) |

**Not tested:** a human playthrough, frame rate on a real graphics card, a real phone, Firefox and Safari. Playtime is an estimate from distances, word counts and fight lengths. It leaves out deaths, crafting, shopping and notice-board jobs.

After changing anything, raise the number behind `?v=` in `index.html`, so that nobody plays half of an old version. `tools/deeds.js` checks what the world remembers and the options, `tools/places.js 0` to `3` that every door, chest and gate can be reached.
