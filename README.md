[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/xyz0816/sluiceward-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/xyz0816/sluiceward-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

# SLUICEWARD — Hydraulic Lock-Gate Turn-Based Tactics

Built for the [make.fun Best Turn-Based Tactics Game bounty](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).

An original offline 2:1 isometric browser turn-based tactics game built around **dynamic hydraulic canal engineering**. Command four Sluiceward Guild specialists across four distinct multi-elevation canal fortresses against the Iron Dredge Syndicate.

## Signature Mechanics
- **Interactive Brass Sluice Gates (`hydraulics.js`)**: Open or shut sluice gates mid-battle to flood dry spillways (sweeping enemies 2 tiles downstream for `+2 Wall Crash` or `+6 Whirlpool Plunge`) or drain canals into flanking paths.
- **Conductive Water Circuits**: Flooded canals and reed shallows conduct Voltcaster lightning across every connected wet enemy (`+3 Water Surge` + `4 Dmg` chain arcs) and extinguish the Boiler Captain's Furnace Armor.
- **Winch Drag, Steam Clouds & Explicit Miss Feedback (`combat.js`)**: Reel foes off cover into spillways or whirlpools, deploy `-35%` Steam Clouds, and inspect full Hit%/Damage previews plus exact miss-reason attribution (`MISS · STEAM CLOUD (-35%)`, `MISS · SLUICE WALL COVER (-35%)`).

## Local Play & Packaging
- Play locally: `node serve.ts` → open `http://127.0.0.1:8080`
- Build make.fun dossier: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
