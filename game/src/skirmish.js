// Deterministic seeded Harbor Skirmish generator: connected canals, dual sluices & squads.
import {createRng} from './config.js';

const BIOMES=['grand_sluice','copper_aqueduct','tidal_drydock','turbine_citadel'];
const PASS=new Set([...' .HTRDWB'.trim()]),EL={'.':1,H:2,T:3,C:1,P:3,R:1,D:0,W:0,'~':0,B:1,G:2};

function connected(rows,st,tg){
 const vis=new Set(st.map(([x,y])=>`${x},${y}`)),q=[...st];
 while(q.length){
  const[cx,cy]=q.shift(),ce=EL[rows[cy][cx]];
  for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){
   const nx=cx+dx,ny=cy+dy,k=`${nx},${ny}`;
   if(nx<0||ny<0||nx>9||ny>7||vis.has(k))continue;
   const ch=rows[ny][nx];if(PASS.has(ch)&&Math.abs(EL[ch]-ce)<=1){vis.add(k);q.push([nx,ny]);}
  }
 }
 return tg.every(([x,y])=>vis.has(`${x},${y}`));
}

export function generateSkirmishMap(seed=101,diff='standard'){
 const s=Math.max(1,Math.floor(Math.abs(+seed||101))),rng=createRng(s*97+13),r=()=>rng.next();
 const g=Array.from({length:8},()=>Array(10).fill('.')),gates=[];
 const mkG=(id,name,x,y,open,flowDx,flowDy,channel)=>({id,name,x,y,open,flowDx,flowDy,channel});
 if(r()>.55){
  const c1=r()>.5?3:2,c2=r()>.5?7:6,by=3+(r()>.5?1:0),ch1=[],ch2=[];
  g[0][0]=g[0][9]='~';g[0][c1]=g[0][c2]='G';
  for(let y=1;y<=6;y++){g[y][c1]=g[y][c2]=y===by?'B':'D';if(y!==by){ch1.push([c1,y]);ch2.push([c2,y]);}}
  g[7][c1]=g[7][c2]=g[7][c1-1]=g[7][Math.min(9,c2+1)]='~';
  const mx=(c1+c2)>>1;g[by][mx]=g[by-1][mx]='W';
  gates.push(mkG('sk_west_gate','West Gate',c1,0,false,0,1,ch1),mkG('sk_east_gate','East Gate',c2,0,r()>.45,0,1,ch2));
 }else{
  const ty=r()>.5?0:1,ch1=[],ch2=[];
  for(const y of[ty,6]){g[y][0]=g[y][1]=g[y][9]='~';g[y][2]='G';}
  for(let x=3;x<=7;x++){g[ty][x]=g[6][x]='D';ch1.push([x,ty]);ch2.push([x,6]);}
  for(let y=ty+1;y<=3;y++){g[y][7]='D';ch1.push([7,y]);}
  for(let x=3;x<=6;x++)g[3][x]='W';
  g[3][2]='B';g[3][8]='~';
  gates.push(mkG('sk_north_gate','North Gate',2,ty,false,1,0,ch1),mkG('sk_south_gate','South Gate',2,6,r()>.55,1,0,ch2));
 }
 for(const[x,y,c]of[[1,1,'H'],[1,5,'H'],[4,1,'H'],[4,5,'H'],[8,2,'H'],[8,5,'H'],[3,4,'C'],[5,2,'C'],[6,4,'C'],[4,2,'R'],[5,4,'R'],[6,2,'P']])if(g[y][x]==='.'&&r()<=.72)g[y][x]=c;
 if(g[1][8]==='.'||g[1][8]==='H'){g[1][8]='H';if(g[1][9]==='.')g[1][9]='T';}

 const used=new Set(),spot=(xs,ys,pr=['.','H','B','R','D','W'])=>{
  for(const p of pr)for(const x of xs)for(const y of ys)if(!used.has(`${x},${y}`)&&g[y][x]===p){used.add(`${x},${y}`);return[x,y];}
  return[1,4];
 };
 const allies=['lockwright','harpoonist','voltcaster','skiff_runner'].map((ar,i)=>{const[x,y]=spot([1,0,2],[2,4,1,5,3,7]);return{id:['ally_maren','ally_cassian','ally_vesper','ally_lin'][i],name:['Maren','Cassian','Vesper','Lin'][i],archetype:ar,x,y};});
 const P='dredge_pike',M='rivet_marksman',B='ballast_bruiser',K='boiler_captain';
 const pool=diff==='master'?[P,P,M,M,B,K]:[P,P,M,B,r()>.45?K:M];
 const lbl={[P]:'Canal Pike',[M]:'Harbor Sniper',[B]:'Iron Bruiser',[K]:'Boiler Captain'};
 const enemies=pool.map((a,i)=>{const[x,y]=spot(a===M||a===K?[8,9,7,6]:[5,6,7,4],[0,1,2,3,4,5,6,7],a===P?['D','W','.','H','R']:a===M?['T','H','.','R']:['.','H','D','W']);return{id:`sk_foe_${i+1}`,name:`${lbl[a]} ${i+1}`,archetype:a,x,y};});
 if(!connected(g.map(x=>x.join('')),allies.map(a=>[a.x,a.y]),enemies.map(e=>[e.x,e.y])))for(let x=1;x<=8;x++){if(!PASS.has(g[4][x]))g[4][x]='.';if(g[2][x]==='P'||g[2][x]==='C')g[2][x]='.';}
 return{id:`skirmish_${s}`,index:-1,isSkirmish:true,seed:s,name:`Harbor Skirmish #${s}`,biome:BIOMES[s%4],parTurns:diff==='master'?7:6,subtitle:`Seed #${s} (${diff==='master'?'Master':'Standard'}) — Twin sluices & conductive basins.`,grid:g.map(x=>x.join('')),gates,allies,enemies};
}
