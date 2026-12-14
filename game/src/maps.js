export const MAPS = buildCampaignMaps();
export function getCampaignStageConfig(stageIndex) { return MAPS[Math.max(0, Math.min(MAPS.length - 1, stageIndex))]; }

function buildCampaignMaps(){
 const AR={P:'dredge_pike',M:'rivet_marksman',B:'ballast_bruiser',K:'boiler_captain'};
 const sq=p=>['lockwright','harpoonist','voltcaster','skiff_runner'].map((a,i)=>({id:['ally_maren','ally_cassian','ally_vesper','ally_lin'][i],name:['Maren','Cassian','Vesper','Lin'][i],archetype:a,x:p[i][0],y:p[i][1]}));
 const fs=l=>l.split(';').map(r=>{const[id,name,a,x,y,bo]=r.split('|');return{id,name,archetype:AR[a],x:+x,y:+y,...(bo?{isBoss:true,maxHp:26,armor:2}:null)};});
 const g=(id,name,x,y,open,flowDx,flowDy,channel)=>({id,name,x,y,open,flowDx,flowDy,channel});
 const rw=(a,b,y)=>Array.from({length:b-a+1},(_,i)=>[a+i,y]),cl=(x,a,b)=>Array.from({length:b-a+1},(_,i)=>[x,a+i]);
 const st=(id,index,name,parTurns,subtitle,grid,gates,al,en)=>({id,index,name,biome:id,parTurns,subtitle,grid,gates,allies:sq(al),enemies:fs(en)});
 return[
  st('grand_sluice',0,'Grand Sluice',5,'Flood L-canal & chain Volt.',
   ['~~~GDDDD~~','~.H.C.HDHT','.H..R..D..','..BWWWWWD~','..C....C.~','~H..R..P~~','~~GDDDDD~~','~~~~HH~~~~'],
   [g('north_sluice','North Sluice',3,0,false,1,0,[...rw(4,7,0),[7,1],[7,2]]),g('south_sluice','South Sluice',2,6,false,1,0,rw(3,7,6))],
   [[1,4],[1,2],[1,5],[1,1]],'foe_pike_1|Dredge Pike I|P|6|0;foe_marks_1|Spire Arquebus|M|9|1;foe_pike_2|Canal Pike II|P|5|3;foe_bruiser_1|Ballast Bruiser|B|6|6;foe_marks_2|Quay Marksman|M|8|4'),
  st('copper_aqueduct',1,'Copper Aqueduct',6,'Crank Weir & veil in Steam.',
   ['~~~~WW~~~~','~.HB..BHT~','~..CRRC..~','.GDDDDDD~~','~..CPPC..~','~.HB..B.H~','~~~~WW~~~~','~~~~~~~~~~'],
   [g('aqueduct_weir','Central Weir',1,3,false,1,0,rw(2,7,3))],
   [[1,4],[2,1],[2,5],[1,2]],'foe_marks_1|Spire Arquebus|M|8|1;foe_pike_1|Weir Guard I|P|5|3;foe_pike_2|Weir Guard II|P|6|3;foe_bruiser_1|Lock Ironclad|B|7|5;foe_marks_2|Bridge Sniper|M|8|4'),
  st('tidal_drydock',2,'Tidal Drydock',6,'Douse Captain or winch whirlpool.',
   ['~~G.HH.G~~','.HD.C..DH.','.BD..H~D..','..DR.R.DB.','~.D.~~~D.~','~HD~~~.DHT','~~D~~~.D~~','~~~~~~~~~~'],
   [g('west_dock_gate','West Drydock',2,0,false,0,1,cl(2,1,6)),g('east_dock_gate','East Drydock',7,0,true,0,1,cl(7,1,6))],
   [[1,4],[1,1],[1,5],[3,3]],'foe_captain|Boiler Captain|K|8|5;foe_bruiser_1|Drydock Bruiser|B|5|2;foe_pike_1|Dock Pikeman|P|6|3;foe_marks_1|Crane Marksman|M|9|5;foe_pike_2|Channel Guard|P|7|2'),
  st('turbine_citadel',3,'Turbine Citadel',7,'Flood channels to Shock Boss!',
   ['~~~GDDDD~~','~~C.HH.DH~','~H.BWWWDHT','..RWWWWB.~','~H.BWWWDH~','~~C.HH.DC~','~~~GDDDD~~','~~~~HH~~~~'],
   [g('citadel_north','Upper Turbine',3,0,false,1,0,[...rw(4,7,0),[7,1],[7,2]]),g('citadel_south','Lower Turbine',3,6,false,1,0,[...rw(4,7,6),[7,5],[7,4]])],
   [[1,3],[1,2],[1,4],[2,3]],'foe_captain|Overpressure Boss|K|8|1|1;foe_bruiser_1|Turbine Ironclad|B|5|1;foe_bruiser_2|Reservoir Guard|B|5|5;foe_marks_1|North Arquebus|M|9|2;foe_marks_2|South Arquebus|M|8|4;foe_pike_1|Lock Warden|P|6|3'),
 ];
}
