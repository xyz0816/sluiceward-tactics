// Four handcrafted hydraulic lock-gate campaigns with cross-linked canal networks and contrasting biomes.
export const MAPS = [
  {
    id: 'grand_sluice', index: 0, name: 'Grand Sluice', biome: 'grand_sluice', parTurns: 5,
    subtitle: 'Open North Sluice to bridge a conductive canal into the central basin and sweep foes downstream.',
    grid: ['~~GDDDDD~~', '.H.C.H.D.T', '.H..R..DC.', '..BWWWWWD.', '..C....C..', '.H..R..P..', '~~GDDDDD~~', '....HH....'],
    gates: [
      { id: 'north_sluice', name: 'North Sluice', x: 2, y: 0, open: false, flowDx: 1, flowDy: 0, channel: [[3,0],[4,0],[5,0],[6,0],[7,0],[7,1],[7,2],[8,3]] },
      { id: 'south_sluice', name: 'South Sluice', x: 2, y: 6, open: false, flowDx: 1, flowDy: 0, channel: [[3,6],[4,6],[5,6],[6,6],[7,6]] },
    ],
    allies: [
      { id: 'ally_maren', name: 'Maren', archetype: 'lockwright', x: 1, y: 4 },
      { id: 'ally_cassian', name: 'Cassian', archetype: 'harpoonist', x: 1, y: 2 },
      { id: 'ally_vesper', name: 'Vesper', archetype: 'voltcaster', x: 1, y: 5 },
      { id: 'ally_lin', name: 'Lin', archetype: 'skiff_runner', x: 1, y: 1 },
    ],
    enemies: [
      { id: 'foe_pike_1', name: 'Dredge Pike I', archetype: 'dredge_pike', x: 6, y: 0 },
      { id: 'foe_marks_1', name: 'Spire Arquebus', archetype: 'rivet_marksman', x: 9, y: 1 },
      { id: 'foe_pike_2', name: 'Canal Pike II', archetype: 'dredge_pike', x: 5, y: 3 },
      { id: 'foe_bruiser_1', name: 'Ballast Bruiser', archetype: 'ballast_bruiser', x: 6, y: 6 },
      { id: 'foe_marks_2', name: 'Quay Marksman', archetype: 'rivet_marksman', x: 8, y: 4 },
    ],
  },
  {
    id: 'copper_aqueduct', index: 1, name: 'Copper Aqueduct', biome: 'copper_aqueduct', parTurns: 6,
    subtitle: 'Golden-hour weir fortress. Crank Central Weir to flush the gorge and shield behind Steam Clouds.',
    grid: ['~~~WWWW~~~', '.H.B..B.T.', '..C.RR.C..', '.GDDDDDD~~', '..C.PP.C..', '.H.B..B.H.', '~~~WWWW~~~', '...HHHH...'],
    gates: [{ id: 'aqueduct_weir', name: 'Central Weir', x: 1, y: 3, open: false, flowDx: 1, flowDy: 0, channel: [[2,3],[3,3],[4,3],[5,3],[6,3],[7,3]] }],
    allies: [
      { id: 'ally_maren', name: 'Maren', archetype: 'lockwright', x: 1, y: 4 },
      { id: 'ally_cassian', name: 'Cassian', archetype: 'harpoonist', x: 1, y: 1 },
      { id: 'ally_vesper', name: 'Vesper', archetype: 'voltcaster', x: 1, y: 5 },
      { id: 'ally_lin', name: 'Lin', archetype: 'skiff_runner', x: 1, y: 2 },
    ],
    enemies: [
      { id: 'foe_marks_1', name: 'Spire Arquebus', archetype: 'rivet_marksman', x: 8, y: 1 },
      { id: 'foe_pike_1', name: 'Weir Guard I', archetype: 'dredge_pike', x: 5, y: 3 },
      { id: 'foe_pike_2', name: 'Weir Guard II', archetype: 'dredge_pike', x: 6, y: 3 },
      { id: 'foe_bruiser_1', name: 'Lock Ironclad', archetype: 'ballast_bruiser', x: 7, y: 5 },
      { id: 'foe_marks_2', name: 'Bridge Sniper', archetype: 'rivet_marksman', x: 8, y: 4 },
    ],
  },
  {
    id: 'tidal_drydock', index: 2, name: 'Tidal Drydock', biome: 'tidal_drydock', parTurns: 6,
    subtitle: 'Stormy lantern-lit drydocks. Douse Boiler Captain Furnace Armor in floodwater or drag foes into whirlpools.',
    grid: ['~~G..P.G~~', '.HD.C..DH.', '..D.H.~D..', '.BDR..RDB.', '..D.C..D..', '.HD..H.DHT', '~~D..P.D~~', '~~W~~~~W~~'],
    gates: [
      { id: 'west_dock_gate', name: 'West Drydock Gate', x: 2, y: 0, open: false, flowDx: 0, flowDy: 1, channel: [[2,1],[2,2],[2,3],[2,4],[2,5],[2,6]] },
      { id: 'east_dock_gate', name: 'East Drydock Gate', x: 7, y: 0, open: true, flowDx: 0, flowDy: 1, channel: [[7,1],[7,2],[7,3],[7,4],[7,5],[7,6]] },
    ],
    allies: [
      { id: 'ally_maren', name: 'Maren', archetype: 'lockwright', x: 1, y: 4 },
      { id: 'ally_cassian', name: 'Cassian', archetype: 'harpoonist', x: 1, y: 1 },
      { id: 'ally_vesper', name: 'Vesper', archetype: 'voltcaster', x: 1, y: 5 },
      { id: 'ally_lin', name: 'Lin', archetype: 'skiff_runner', x: 3, y: 3 },
    ],
    enemies: [
      { id: 'foe_captain', name: 'Boiler Captain', archetype: 'boiler_captain', x: 8, y: 5 },
      { id: 'foe_bruiser_1', name: 'Drydock Bruiser', archetype: 'ballast_bruiser', x: 5, y: 2 },
      { id: 'foe_pike_1', name: 'Dock Pikeman', archetype: 'dredge_pike', x: 6, y: 3 },
      { id: 'foe_marks_1', name: 'Crane Marksman', archetype: 'rivet_marksman', x: 9, y: 5 },
      { id: 'foe_pike_2', name: 'Channel Guard', archetype: 'dredge_pike', x: 7, y: 2 },
    ],
  },
  {
    id: 'turbine_citadel', index: 3, name: 'Turbine Citadel', biome: 'turbine_citadel', parTurns: 7,
    subtitle: 'Link both upper and lower turbine gates into the central reservoir to electrocute the Citadel garrison.',
    grid: ['~GDDDDDDT~', '..C.HH.DC.', '.H.BWWWDH.', '..RWWWWP..', '.H.BWWWDH.', '..C.HH.DC.', '~GDDDDDD~~', '...HHHH...'],
    gates: [
      { id: 'citadel_north', name: 'Upper Turbine Gate', x: 1, y: 0, open: false, flowDx: 1, flowDy: 0, channel: [[2,0],[3,0],[4,0],[5,0],[6,0],[7,0],[7,1],[7,2]] },
      { id: 'citadel_south', name: 'Lower Turbine Gate', x: 1, y: 6, open: false, flowDx: 1, flowDy: 0, channel: [[2,6],[3,6],[4,6],[5,6],[6,6],[7,6],[7,5],[7,4]] },
    ],
    allies: [
      { id: 'ally_maren', name: 'Maren', archetype: 'lockwright', x: 1, y: 3 },
      { id: 'ally_cassian', name: 'Cassian', archetype: 'harpoonist', x: 1, y: 2 },
      { id: 'ally_vesper', name: 'Vesper', archetype: 'voltcaster', x: 1, y: 4 },
      { id: 'ally_lin', name: 'Lin', archetype: 'skiff_runner', x: 1, y: 5 },
    ],
    enemies: [
      { id: 'foe_captain', name: 'Chief Boiler Captain', archetype: 'boiler_captain', x: 8, y: 0 },
      { id: 'foe_bruiser_1', name: 'Turbine Ironclad', archetype: 'ballast_bruiser', x: 5, y: 1 },
      { id: 'foe_bruiser_2', name: 'Reservoir Guard', archetype: 'ballast_bruiser', x: 5, y: 5 },
      { id: 'foe_marks_1', name: 'North Arquebus', archetype: 'rivet_marksman', x: 8, y: 2 },
      { id: 'foe_marks_2', name: 'South Arquebus', archetype: 'rivet_marksman', x: 8, y: 4 },
      { id: 'foe_pike_1', name: 'Lock Warden', archetype: 'dredge_pike', x: 6, y: 3 },
    ],
  },
];

export const getMapConfig = (index) => MAPS[Math.max(0, Math.min(MAPS.length - 1, index))];
