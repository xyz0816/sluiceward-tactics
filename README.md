# Sluiceward

Offline 3D PBR turn-based tactics game written in JavaScript and Three.js around hydraulic canal physics, interactive brass lock gates, flood surges, and conductive water chains.

Command four guild specialists across four handcrafted 3D canal fortresses and seeded Harbor Skirmish maps against the Iron Dredge Syndicate.

## Systems

- `scene-3d.js`, `terrain-3d.js`, `textures.js`, `units-3d.js`: Self-contained Three.js PBR renderer with `PCFSoftShadowMap` shadows, procedural limestone, brass, timber, and water textures, spinning waterwheels, lighthouse searchlights, `Q`/`E` 90° camera orbit, scroll zoom, and 3D raycast unit picking.
- `combat.js`, `water-fx-3d.js`, `tactical-overlay.js`: Hovering reachable tiles or targets previews curved 3D movement paths into high-ground or flank strikes with explicit hit-chance, cover, and damage breakdowns.
- `hydraulics.js`: Interactive brass sluice gates preview downstream flood paths on hover, sweep units into wall crashes and whirlpools mid-turn, chain electrical damage across wet canals, and trigger thermal shock on the Stage 4 Overpressure Boss.
- `relics.js`, `skirmish.js`: Between-stage hydraulic relic drafts, `Standard` and `Master` difficulty modes, and seeded Harbor Skirmish generation.

## Run locally

```sh
node serve.ts
```

Then open `http://127.0.0.1:8080` in your browser.
