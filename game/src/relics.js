export const HYDRAULIC_RELICS = buildRelicCatalog();
export function draftHydraulicRelic(state, relicId) { return equipRelic(state, relicId); }
export const getRelic=id=>HYDRAULIC_RELICS.find(r=>r.id===id)??null;
export const hasRelic=(s,id)=>!!s?.relics?.includes(id);

export function buildRelicDraft(s){
 const own=new Set(s.relics??[]),a=HYDRAULIC_RELICS.filter(r=>!own.has(r.id));if(!a.length)return null;
 for(let i=a.length-1;i>0;i--){const j=Math.floor((s.rng?s.rng.next():((i*7+(s.stageIndex??0))%(i+1))/(i+1))*(i+1));[a[i],a[j]]=[a[j],a[i]];}
 return{options:a.slice(0,3),chosenId:null};
}
function equipRelic(s,id){
 const r=getRelic(id);if(!r)return null;
 (s.relics??=[]).includes(r.id)||s.relics.push(r.id);
 if(s.relicDraft)s.relicDraft.chosenId=r.id;return r;
}
function buildRelicCatalog(){
 return[
  'high_head|High-Head Weir|High Head|wave|Hydraulics|#28c6d8|Floods +2 DMG & +1 sweep.',
  'copper_bus|Copper Busbar|Copper Bus|bolt|Volt Chain|#58f2ff|Water chains +2 DMG & wet.',
  'steam_condenser|Steam Condenser|Condenser|steam|Steam Veil|#a8e8f5|In Steam: +15% Hit & +2 HP.',
  'winch_mk2|Heavy Winch Mk.II|Winch Mk.II|anchor|Harpoon|#f0b840|Winch +1 Rng, pierce & Shred.',
  'brass_sextant|Brass Sextant|Sextant|sextant|High Ground|#f5cc62|High Ground: +25% Hit/+3 DMG.',
  'kinetic_valve|Kinetic Valve|Kinetic|gear|Mobility|#78e08f|Kill or Gate refunds +2 Move.',
 ].map(r=>{const[id,name,shortName,icon,tag,color,desc]=r.split('|');return{id,name,shortName,icon,tag,color,desc};});
}
