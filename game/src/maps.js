// Four handcrafted hydraulic lock-gate campaigns with climbable spires & Stage 4 Steam Boss.
const u=(id,name,archetype,x,y,ex={})=>({id,name,archetype,x,y,...ex});
const g=(id,name,x,y,open,flowDx,flowDy,channel)=>({id,name,x,y,open,flowDx,flowDy,channel});
const row=(a,b,y)=>Array.from({length:b-a+1},(_,i)=>[a+i,y]);
const col=(x,a,b)=>Array.from({length:b-a+1},(_,i)=>[x,a+i]);
const sq=p=>['lockwright','harpoonist','voltcaster','skiff_runner'].map((ar,i)=>u(['ally_maren','ally_cassian','ally_vesper','ally_lin'][i],['Maren','Cassian','Vesper','Lin'][i],ar,...p[i]));
const foes=arr=>arr.map(r=>u(...r));
const P='dredge_pike',M='rivet_marksman',B='ballast_bruiser',K='boiler_captain';

export const MAPS=[
 {
  id:'grand_sluice',index:0,name:'Grand Sluice',biome:'grand_sluice',parTurns:5,
  subtitle:'Open North Sluice to flood & chain lightning.',
  grid:['~~GDDDDD~~','.H.C.H.D.T','.H..R..DCH','..BWWWWWD.','..C....C..','.H..R..P..','~~GDDDDD~~','....HH....'],
  gates:[g('north_sluice','North Sluice',2,0,false,1,0,[...row(3,7,0),[7,1],[7,2],[8,3]]),g('south_sluice','South Sluice',2,6,false,1,0,row(3,7,6))],
  allies:sq([[1,4],[1,2],[1,5],[1,1]]),
  enemies:foes([['foe_pike_1','Dredge Pike I',P,6,0],['foe_marks_1','Spire Arquebus',M,9,1],['foe_pike_2','Canal Pike II',P,5,3],['foe_bruiser_1','Ballast Bruiser',B,6,6],['foe_marks_2','Quay Marksman',M,8,4]]),
 },
 {
  id:'copper_aqueduct',index:1,name:'Copper Aqueduct',biome:'copper_aqueduct',parTurns:6,
  subtitle:'Crank Central Weir & shield behind Steam Clouds.',
  grid:['~~~WWWW~~~','.H.B..BHT.','..C.RR.C..','.GDDDDDD~~','..C.PP.C..','.H.B..B.H.','~~~WWWW~~~','...HHHH...'],
  gates:[g('aqueduct_weir','Central Weir',1,3,false,1,0,row(2,7,3))],
  allies:sq([[1,4],[1,1],[1,5],[1,2]]),
  enemies:foes([['foe_marks_1','Spire Arquebus',M,8,1],['foe_pike_1','Weir Guard I',P,5,3],['foe_pike_2','Weir Guard II',P,6,3],['foe_bruiser_1','Lock Ironclad',B,7,5],['foe_marks_2','Bridge Sniper',M,8,4]]),
 },
 {
  id:'tidal_drydock',index:2,name:'Tidal Drydock',biome:'tidal_drydock',parTurns:6,
  subtitle:'Douse Boiler Captain or drag foes into whirlpools.',
  grid:['~~G..P.G~~','.HD.C..DH.','..D.H.~D..','.BDR..RDB.','..D.C..D..','.HD..H.DHT','~~D..P.D~~','~~W~~~~W~~'],
  gates:[g('west_dock_gate','West Drydock Gate',2,0,false,0,1,col(2,1,6)),g('east_dock_gate','East Drydock Gate',7,0,true,0,1,col(7,1,6))],
  allies:sq([[1,4],[1,1],[1,5],[3,3]]),
  enemies:foes([['foe_captain','Boiler Captain',K,8,5],['foe_bruiser_1','Drydock Bruiser',B,5,2],['foe_pike_1','Dock Pikeman',P,6,3],['foe_marks_1','Crane Marksman',M,9,5],['foe_pike_2','Channel Guard',P,7,2]]),
 },
 {
  id:'turbine_citadel',index:3,name:'Turbine Citadel',biome:'turbine_citadel',parTurns:7,
  subtitle:'Flood channels to Thermal-Shock the Overpressure Boss!',
  grid:['~GDDDDDDT~','..C.HH.DH.','.H.BWWWDH.','..RWWWWP..','.H.BWWWDH.','..C.HH.DC.','~GDDDDDD~~','...HHHH...'],
  gates:[g('citadel_north','Upper Turbine Gate',1,0,false,1,0,[...row(2,7,0),[7,1],[7,2]]),g('citadel_south','Lower Turbine Gate',1,6,false,1,0,[...row(2,7,6),[7,5],[7,4]])],
  allies:sq([[1,3],[1,2],[1,4],[1,5]]),
  enemies:foes([['foe_captain','Overpressure Boss',K,8,1,{isBoss:true,maxHp:26,armor:2}],['foe_bruiser_1','Turbine Ironclad',B,5,1],['foe_bruiser_2','Reservoir Guard',B,5,5],['foe_marks_1','North Arquebus',M,8,0],['foe_marks_2','South Arquebus',M,8,4],['foe_pike_1','Lock Warden',P,6,3]]),
 },
];
export const getMapConfig=i=>MAPS[Math.max(0,Math.min(MAPS.length-1,i))];
