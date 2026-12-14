export function createHydraulicAudioEngine() { return buildAudioEngine(); }
export const sound = createHydraulicAudioEngine();

function buildAudioEngine(){
 const W=['triangle','sine','sawtooth','square'];
 const eng={
  ctx:null,enabled:true,
  ensure(){if(!this.enabled)return null;if(!this.ctx&&typeof window!=='undefined'){const C=window.AudioContext||window.webkitAudioContext;C&&(this.ctx=new C());}this.ctx?.state==='suspended'&&this.ctx.resume().catch(()=>{});return this.ctx;},
  toggle(){return(this.enabled=!this.enabled);},
  seq(l){
   const c=this.ensure();if(!c)return;
   for(const x of l){
    const n=x[0]<0,dur=n?x[1]:x[2],vol=(n?x[3]:x[4])||.1,d=(n?x[4]:x[5])||0,t=c.currentTime+d,g=c.createGain();
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);g.connect(c.destination);
    let s;
    if(n){const k=c.sampleRate*dur|0,b=c.createBuffer(1,k,c.sampleRate),ch=b.getChannelData(0);for(let i=0;i<k;i++)ch[i]=Math.random()*2-1;s=c.createBufferSource();s.buffer=b;const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=x[2];f.Q.value=1.4;s.connect(f);f.connect(g);}
    else{s=c.createOscillator();s.type=W[x[3]||0];s.frequency.setValueAtTime(x[0],t);s.frequency.exponentialRampToValueAtTime(x[1],t+dur);s.connect(g);}
    s.start(t);s.stop(t+dur+.02);
   }
  },
  playMiss(c){this.seq(c==='COVER'?[[1180,740,.18]]:[[-1,.2,1400,.09],[360,210,.15,1,.06]]);},
  playTurnChime(a){this.seq(a?[[392,523,.14,0,.08],[523,659,.16,1,.07,.08]]:[[262,220,.16,2,.06]]);},
  playVictory(){this.seq([392,494,587,784].map((f,i)=>[f,f,.25,0,.1,i*.1]));},
 };
 for(const r of'Step:190,120,.07|Select:440,520,.06,1|Hit:180,62,.16,2,.14;-1,.11,900|ComboHit:240,90,.16,2,.14;520,780,.2,0,.1,.04|VoltChain:860,320,.14,2;-1,.16,2600,.08,.02|SluiceFlood:140,95,.2,3;-1,.5,540,.15,.06|SteamCloud:-1,.4,1800|ThermalShock:-1,.48,2400,.14;520,140,.26,2,.12,.05|BossOverpressure:110,68,.32,2,.15;220,310,.26,3,.09,.1|RelicPick:440,659,.14;659,880,.2,1,.1,.09'.split('|')){
  const[k,v]=r.split(':'),ns=v.split(';').map(x=>x.split(',').map(Number));eng[`play${k}`]=()=>eng.seq(ns);
 }
 return eng;
}
