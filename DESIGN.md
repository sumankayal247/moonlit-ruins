# Design

## Goal
A solo open-world RPG in the spirit of Skyrim, in this repository's text-symbol style: 20+ hours of content, generated from a seed, inside 500–600 MB of memory. Story, names and places are original.

## What is in it
| | |
|---|---|
| World | 9 holds with their own land, weather and goods; 9 cities, 16 villages, 228 places; about 2.6 km across; roads, rivers, 10 dungeon themes with puzzles, traps, locks and bosses |
| Story | 14 main quests; 4 guilds (18 quests); a war with two sides (8, of which one playthrough sees 4); 9 shrine quests; 20 side quests; endless notice-board jobs |
| People | 681, of which 51 are written characters. They sleep, work, eat at the inn and take shelter from storms |
| Hero | 6 peoples, 15 skills, 75 perks, 18 spells, 10 Echoes, 9 birth signs, 275 items; smithing, alchemy, enchanting, cooking; followers, horses, houses, wyrms |
| Economy | Each hold makes one good and wants another; prices move with supply, events and season; shops have limited gold; shares in shops pay daily |
| Law | Witnessed crime raises a bounty per hold; pay, serve time, persuade or fight |

## Research, and where it went
| Finding | Used as |
|---|---|
| [Skyrim's main story runs about 25–35 hours by some counts](https://www.gamepressure.com/theelderscrollsvskyrim/how-long-does-it-take-to-complete-skyrim/zfce1f) | Length target for all content, not for the main story alone |
| [Generated "radiant" quests work as filler, not as the story](https://gamesbeat.com/bethesdas-nesmith-reflects-on-the-difficult-birth-of-skyrims-radiant-story-system/) | All 69 quests are hand written; only notice boards are generated |
| [Skills rise by use and feed the character level](https://en.uesp.net/wiki/Skyrim:Leveling) | Same shape: 25 × (level + 3) to the next level |
| [Armour is worth 0.12% a point, capped at 80%](https://en.UESP.net/wiki/Skyrim:Armor) | Same shape and cap |
| [Shops restock every 48 hours](https://en.uesp.net/wiki/Skyrim:Merchants) | Same |
| [Zones have level ranges](https://ck.uesp.net/wiki/Encounter_Zone) | Each hold has a minimum and maximum level |
| [People follow daily schedules](https://en.wikipedia.org/wiki/Radiant_AI) | `npcPlace` in `js/npc.js` |

Bounty sizes, stealth, the price formula and respawn times come from general knowledge of the genre. They were **not** checked against a source.

## Day, night, seasons
A game hour is two real minutes; a season is six days. Measured from the reference video (613 frames): average brightness only fell from about 40 to 26 out of 255, while blue against red rose from 0.68 to 1.31. Colour separates day from night more than brightness does. So:
- **Day** is warm, with pale pools of light falling through leaves.
- **Sundown** turns those pools amber, then red, and stretches them away from the sun.
- **Night** is navy, and the carried lantern becomes the main light. Covering it (G) makes you harder to see.
- **Holding R** sits you down while the sky turns, as in the video.
- Thaw, Highmoon, Leaf-fall and Deepwinter change trees, ground, roofs, herbs, prices, day length and weather. Rain weakens fire and helps shock, fog hides you, blizzards tire you, the full moon feeds magicka.

## Movement
The demo's legs were clamped at the end of their reach, so knees snapped. Legs now follow a planned foot path with two-bone IK.

| At 60 fps | Demo | Now |
|---|---|---|
| Planted-foot slide, walking | 0.103 m/s | 0.015 m/s |
| Planted-foot slide, running (demo) / jogging (now) | 0.095 m/s | 0.009 m/s |
| Largest knee jump in one frame, running / jogging | 20.2° | 9.5° |

## Staying light
The world is 32-bit seeds, not files. Only nearby chunks exist; the ground is one small wrapping texture; one patch of grass follows the camera. If a machine falls under 40 frames a second the game lowers its drawing resolution and grass by itself.

## Checks
All in `tools/`, run in a real headless browser (needs Playwright).

| Check | Result |
|---|---|
| `playquests.js <part> <parts> [seed]` | 69 of 69 quests finish in two full runs (seed 3, then half on seed 7 and half on 21), ending shown. The bot has a boosted hero and teleports: it proves quests can be finished, not that they are fun |
| `systems.js` | Menus (1,144 random clicks), 8 shop types, every city, village and building, 46 dungeons, crime, follower, horse, 48 days, saves: pass |
| `memory.js` | Peak about 430 MB for the whole browser, flat over 45 stops |
| `combat.js [bosses]` | A plain bot wins most level-matched fights; final boss 2 of 6; two Eclipse knights plus a high cantor at once, 0 of 6 |
| `playtime.js` | About 14 h of quests (3.3 h main story), 23 h with every place explored |
| `frames.js` | Drawn by the processor alone, a rainy evening frame costs about 1.9 times the demo's |

**Not tested:** a human playthrough, frame rate on a real graphics card, a real phone, Firefox and Safari. Playtime is an estimate from distances, word counts and fight lengths. It leaves out deaths, crafting, shopping and notice-board jobs.
