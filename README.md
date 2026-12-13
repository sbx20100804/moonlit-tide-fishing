# Moonlit Tide

[![make.fun competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=moonlit-tide)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/sbx20100804/moonlit-tide-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=moonlit-tide)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/sbx20100804/moonlit-tide-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=moonlit-tide)

**One day on the lake: fourteen casts, dawn to moonrise, five hundred coins to earn.**

Moonlit Tide is a complete fishing game in plain HTML/CSS/JavaScript — no build
step, no libraries, no network, no image or audio files. The lake, the fish and
every sound are painted and synthesised in code.

## How to play

1. **Aim & cast** — the mouse aims a ring on the water. **Hold** to charge cast
   power, **release** to throw. The gold tick on the power meter is the perfect
   throw for that spot; land inside the dashed **feeding ring** for a sweet spot
   (faster bite, better odds). Near, mid and far water hold different fish.
2. **Strike** — nibbles tease; don't strike. When the bobber plunges and
   **STRIKE!** flashes, click or press **SPACE** fast. A perfect strike adds
   25% to the fish's value.
3. **Fight** — **hold** to reel, **release** to ease off. Reel while the fish
   rests, give line while it runs or leaps. Tension pinned at the top snaps the
   line; tension near zero lets it shake the hook. Watch the rod bend and the
   line redden.
4. **Spots & hours** — keys **1–4** move between Reed Shallows, Old Pier, Deep
   Channel and Moonlit Cove. Your 14 casts carry you through dawn, day, dusk and
   night, and each hour brings different fish — the Moonfish and the Tide
   Leviathan only rise after dark.
5. **Gear & goal** — spend coins in the tackle shop (**S**): a better rod steadies
   the cast and calms tension, stronger line raises the snap limit, a brighter
   lure speeds bites and draws rarer fish. Earn **500 coins** before the moon is
   up, fill the logbook (**L**) with all 14 species, and chase a trophy.

Keys: `1–4` spots · `S` shop · `L` logbook · `H` help · `M` mute · `SPACE`
cast/strike/reel · `R` fish tomorrow. Add `?seed=123` to the URL to replay the
same day.

## Run locally

Serve the `game/` folder with any static server and open it in a desktop browser:

```sh
cd game && python3 -m http.server 8000
# then visit http://localhost:8000/
```

## What's inside

```
game/index.html        page shell (canvas only)
game/src/main.js       game state, input, HUD, panels, screenshot staging
game/src/species.js    14 fish, 4 spots, 4 phases, catch odds & values
game/src/cast.js       aim, power throw, feeding ring, bite timing
game/src/fight.js      the tug-of-war: tension, stamina, moods, snap/slack
game/src/tackle.js     rod / line / lure upgrade tracks and the shop rules
game/src/logbook.js    catch ledger, species tally, day score & grade
game/src/water.js      painted sky, hills, animated water, ripples, splashes
game/src/fishart.js    parametric painting of every species
game/src/angler.js     bank, pier, angler, bending rod, line, bobber
game/src/audio.js      WebAudio-synthesised ambience and cues (no audio files)
game/src/ui.js         panels, meters, buttons, coins, wrapped text
game/src/rng.js        seeded RNG (?seed=) for replayable days
main.ts                copies game/ + screenshots/ to the output, writes dossier.json
screenshots/           renders of the game itself (fight, cast, catch, shop)
```

## License

MIT — see [LICENSE](LICENSE).
