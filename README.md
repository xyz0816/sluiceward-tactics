[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/xyz0816/sluiceward-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/xyz0816/sluiceward-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

# SLUICEWARD — Hydraulic Lock-Gate Turn-Based Tactics (v3.0)

Built for the [make.fun Best Turn-Based Tactics Game bounty](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).

An original 100% offline 2:1 isometric browser turn-based tactics game built around **dynamic hydraulic canal engineering**. Command four Sluiceward Guild specialists across four handcrafted canal fortresses and infinite seeded Harbor Skirmishes against the Iron Dredge Syndicate.

## Signature Mechanics & v3.0 Highlights
- **Interactive Brass Sluice Gates (`hydraulics.js`)**: Hover any sluice gate at any time to preview downstream flow and surge damage; open or shut gates mid-battle to flood dry spillways (sweeping enemies 2 tiles downstream for `+2 Wall Crash` or `+6 Whirlpool Plunge`) or drain canals into flanking paths.
- **Conductive Water Circuits & Thermal Shock Boss (`combat.js`, `ai.js`)**: Flooded canals and splashed tiles conduct Voltcaster lightning across every connected wet enemy (`+3 Water Surge` + chain arcs); douse the Stage 4 two-phase **Overpressure Boiler Boss** to extinguish Furnace Armor and trigger `THERMAL SHOCK (+4 DMG)`.
- **Between-Stage Hydraulic Relics & Skirmish Mode (`relics.js`, `skirmish.js`)**: Draft 1 of 3 game-changing hydraulic relics after clearing Stages 1–3 (`Brass Sextant`, `Copper Busbar`, `Steam Condenser`, `High-Head Spillway`, `Winch Mk.II`, `Kinetic Valve`), challenge dual-skill enemies on `Standard` or `Master` difficulty, or launch deterministic seeded Harbor Skirmishes.
- **Handcrafted Offline Diorama (`textures.js`, `terrain-renderer.js`, `unit-renderer.js`, `fx-renderer.js`)**: Procedural ashlar stone/water/timber textures, elevation stairs, rotating waterwheels, lighthouse storm beams, shaded miniature figurines, exact additive Hit%/Damage previews, and explicit miss-reason attribution (`MISS · STEAM CLOUD (-35%)`, `MISS · SLUICE WALL COVER (-35%)`).

## Local Play & Packaging
- Play locally: `node serve.ts` → open `http://127.0.0.1:8080`
- Build make.fun dossier: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
