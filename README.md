[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/xyz0816/sluiceward-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/xyz0816/sluiceward-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

# SLUICEWARD v4.0 — 3D Hydraulic Lock-Gate Turn-Based Tactics

Built for the [make.fun Best Turn-Based Tactics Game bounty](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).

An original 100% offline **Three.js PBR 3D** browser turn-based tactics game built around **dynamic hydraulic canal engineering**. Command four Sluiceward Guild specialists across four architecturally distinct 3D canal fortresses and infinite seeded Harbor Skirmishes against the Iron Dredge Syndicate.

## Signature Mechanics & v4.0 Three.js 3D Highlights
- **Real-Time 3D PBR Hydraulic Diorama (`scene-3d.js`, `terrain-3d.js`, `textures.js`, `units-3d.js`)**: Offline vendored Three.js with `PCFSoftShadowMap` directional shadows, procedural limestone/brass/timber/wave textures, 3D elevation stairs, spinning brass waterwheels, volumetric storm lighthouse searchlights, `Q`/`E` 90° camera orbit & scroll zoom, upper-body 3D raycast picking, and sculpted miniature rigs including the towering `1.40×` front-facing **Overpressure Boiler Boss**.
- **Move-then-Attack Damage Previews & Explicit Miss Feedback (`combat.js`, `water-fx-3d.js`, `tactical-overlay.js`)**: Hover reachable tiles or distant foes to preview amber-gold 3D curved move paths directly into high-ground/flank lethal strikes (`previewMoveAndAttack`), paired with additive Hit%/Damage math and unmistakable ricochet starburst callouts (`MISS · SLUICE WALL COVER (-35%)`, `MISS · STEAM CLOUD (-35%)`).
- **Interactive Brass Sluice Gates & Conductive Water Chains (`hydraulics.js`)**: Hover any sluice gate anytime to preview flood trajectories; open or shut gates mid-battle to sweep foes downstream (`+2 Wall Crash` / `+6 Whirlpool Plunge`), chain electric cyan lightning across connected wet canals, and douse the Stage 4 Overpressure Boss (`THERMAL SHOCK +4 DMG`).
- **Hydraulic Relics & Seeded Harbor Skirmishes (`relics.js`, `skirmish.js`)**: Draft 1 of 3 SVG-badged Hydraulic Relics after Stages 1–3 (`Brass Sextant`, `Copper Busbar`, `Steam Condenser`, `High-Head Spillway`, `Winch Mk.II`, `Kinetic Valve`), challenge dual-skill enemies on `Standard` or `Master` difficulty, and roll fresh Harbor Skirmish seeds on Reset.

## Local Play & Packaging
- Play locally: `node serve.ts` → open `http://127.0.0.1:8080`
- Build make.fun dossier: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
