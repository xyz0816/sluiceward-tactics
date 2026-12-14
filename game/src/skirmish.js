import { createRng } from './config.js';

export function generateHarborSkirmish(seed = 101, difficulty = 'standard') { return buildSkirmish(seed, difficulty); }
export const generateSkirmishMap = generateHarborSkirmish;

const BIO=['grand_sluice','copper_aqueduct','tidal_drydock','turbine_citadel'],PASS='.HTRDWB';
const el=c=>'DW~'.includes(c)?0:'HG'.includes(c)?2:'TP'.includes(c)?3:1;
const AR={P:['dredge_pike','Pike'],M:['rivet_marksman','Sniper'],B:['ballast_bruiser','Bruiser'],K:['boiler_captain','Captain']};

function buildSkirmish(raw,diff){
 const s=Math.max(1,Math.abs(+raw||101)|0),rng=createRng(s*97+13),r=()=>rng.next();
 const g=Array.from({length:8},()=>Array(10).fill('.')),ty=r()>.5?0:1,sy=r()>.5?6:5,bx=r()>.5?2:3,ch1=[],ch2=[];
 for(const y of[ty,sy]){g[y][0]=g[y][1]=g[y][9]='~';g[y][bx]='G';}
 for(let x=bx+1;x<=7;x++){g[ty][x]=g[sy][x]='D';ch1.push([x,ty]);ch2.push([x,sy]);x<7&&(g[3][x]='W');}
 for(let y=ty+1;y<=3;y++){g[y][7]='D';ch1.push([7,y]);}
 g[3][bx]='B';g[3][8]=g[0][0]=g[7][0]=g[7][9]='~';
 const mkG=(id,name,y,open,channel)=>({id,name,x:bx,y,open,flowDx:1,flowDy:0,channel});
 const gates=[mkG('sk_north_gate','North Gate',ty,false,ch1),mkG('sk_south_gate','South Gate',sy,r()>.5,ch2)];
 for(const p of'11H15H41H45H82H85H34C52C64C42R54R62P'.match(/.../g))g[+p[1]][+p[0]]==='.'&&r()<=.72&&(g[+p[1]][+p[0]]=p[2]);
 if('.H'.includes(g[1][8])){g[1][8]='H';g[1][9]==='.'&&(g[1][9]='T');}
 const u=new Set(),spot=(xs,ys,pr='.HBRDW')=>{for(const p of pr)for(const x of xs)for(const y of ys)if(!u.has(x+y)&&g[+y][+x]===p){u.add(x+y);return[+x,+y];}return[1,4];};
 const allies='lockwright|maren,harpoonist|cassian,voltcaster|vesper,skiff_runner|lin'.split(',').map(v=>{const[archetype,k]=v.split('|'),[x,y]=spot('102','241537');return{id:'ally_'+k,name:k[0].toUpperCase()+k.slice(1),archetype,x,y};});
 const enemies=[...(diff==='master'?'PPMMBK':'PPMB'+(r()>.45?'K':'M'))].map((c,i)=>{const[archetype,lbl]=AR[c],[x,y]=spot('MK'.includes(c)?'8976':'5674','01234567',c==='P'?'DW.HR':c==='M'?'TH.R':'.HDW');return{id:'sk_foe_'+(i+1),name:lbl+' '+(i+1),archetype,x,y};});
 if(!conn(g,allies,enemies))for(let x=1;x<=8;x++){!PASS.includes(g[4][x])&&(g[4][x]='.');'PC'.includes(g[2][x])&&(g[2][x]='.');}
 return{id:'skirmish_'+s,index:-1,isSkirmish:true,seed:s,name:'Harbor Skirmish #'+s,biome:BIO[s%4],parTurns:diff==='master'?7:6,subtitle:'Seed #'+s,grid:g.map(x=>x.join('')),gates,allies,enemies};
}
function conn(g,st,tg){
 const v=new Set(st.map(u=>`${u.x},${u.y}`)),q=st.map(u=>[u.x,u.y]);
 while(q.length){const[cx,cy]=q.shift(),ce=el(g[cy][cx]);for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=cx+dx,ny=cy+dy,k=`${nx},${ny}`;if(nx>=0&&ny>=0&&nx<=9&&ny<=7&&!v.has(k)&&PASS.includes(g[ny][nx])&&Math.abs(el(g[ny][nx])-ce)<=1){v.add(k);q.push([nx,ny]);}}}
 return tg.every(u=>v.has(`${u.x},${u.y}`));
}
