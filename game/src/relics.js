// Between-stage hydraulic relics: 6 build-defining upgrades drafted 1-of-3 after locks 1-3.
const mkR=(id,name,shortName,icon,tag,color,desc)=>({id,name,shortName,icon,tag,color,desc});
export const RELICS=[
 mkR('high_head','High-Head Weir','High Head','🌊','Hydraulics','#28c6d8','Sluice floods deal +2 DMG & sweep +1 tile.'),
 mkR('copper_bus','Copper Busbar','Copper Bus','⚡','Volt Chain','#58f2ff','Water chains deal +2 DMG (6) & wet adjacent tiles.'),
 mkR('steam_condenser','Steam Condenser','Condenser','☁','Steam Veil','#a8e8f5','Allies in Steam gain +15% Hit & heal +2 HP/round.'),
 mkR('winch_mk2','Heavy Winch Mk.II','Winch Mk.II','⚓','Harpoon','#f0b840','Winch Drag +1 Rng, pierces & Shreds (-2 Armor).'),
 mkR('brass_sextant','Brass Sextant','Sextant','🧭','High Ground','#f5cc62','High Ground bonuses boost to +25% Hit / +3 DMG.'),
 mkR('kinetic_valve','Kinetic Valve','Kinetic','⚙','Mobility','#78e08f','Scoring a kill or toggling a Gate refunds +2 Move.'),
];
const RM=new Map(RELICS.map(r=>[r.id,r]));
export const getRelic=id=>RM.get(id)??null;
export const hasRelic=(s,id)=>Boolean(s?.relics?.includes(id));

export function buildRelicDraft(s){
 const owned=new Set(s.relics??[]),arr=RELICS.filter(r=>!owned.has(r.id));
 if(!arr.length)return null;
 for(let i=arr.length-1;i>0;i--){const j=Math.floor((s.rng?s.rng.next():((i*7+(s.stageIndex??0))%(i+1))/(i+1))*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}
 return{options:arr.slice(0,3),chosenId:null};
}

export function chooseRelic(s,id){
 const r=getRelic(id);if(!r)return null;
 if(!Array.isArray(s.relics))s.relics=[];
 if(!s.relics.includes(r.id))s.relics.push(r.id);
 if(s.relicDraft)s.relicDraft.chosenId=r.id;
 return r;
}
