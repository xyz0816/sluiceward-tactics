// 100% offline procedural Web Audio synth using compact sound recipes.
class SoundEngine{
 constructor(){this.ctx=null;this.enabled=true;}
 ensure(){
  if(!this.enabled)return null;
  if(!this.ctx&&typeof window!=='undefined'){const C=window.AudioContext||window.webkitAudioContext;if(C)this.ctx=new C();}
  if(this.ctx?.state==='suspended')this.ctx.resume().catch(()=>{});
  return this.ctx;
 }
 toggle(){return(this.enabled=!this.enabled);}
 tone(f1,f2,dur,type='triangle',vol=.14,d=0){
  const c=this.ensure();if(!c)return;
  const t=c.currentTime+d,o=c.createOscillator(),g=c.createGain();
  o.type=type;o.frequency.setValueAtTime(f1,t);if(f2!==f1)o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+dur);
  g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(vol,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+dur+.02);
 }
 noise(dur,fq,vol=.12,d=0){
  const c=this.ensure();if(!c)return;
  const t=c.currentTime+d,n=Math.floor(c.sampleRate*dur),b=c.createBuffer(1,n,c.sampleRate),ch=b.getChannelData(0);
  for(let i=0;i<n;i++)ch[i]=Math.random()*2-1;
  const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
  s.buffer=b;f.type='bandpass';f.frequency.setValueAtTime(fq,t);f.Q.setValueAtTime(1.4,t);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  s.connect(f);f.connect(g);g.connect(c.destination);s.start(t);s.stop(t+dur+.02);
 }
 seq(l){for(const x of l)x[0]==='n'?this.noise(...x.slice(1)):this.tone(...x);}
 playMiss(c){this.seq(c==='COVER'?[[1180,740,.18,'triangle',.12],[1620,980,.12,'sine',.08,.02]]:[['n',.22,1400,.09],[360,210,.16,'sine',.06]]);}
 playTurnChime(a){this.seq(a?[[392,523,.15,'triangle',.08],[523,659,.18,'sine',.07,.08]]:[[262,220,.18,'sawtooth',.06]]);}
 playVictory(){[392,494,587,784].forEach((n,i)=>this.tone(n,n,.28,'triangle',.11,i*.1));}
}
const SFX={
 Step:[[190,120,.07,'triangle',.08]],Select:[[440,520,.06,'sine',.07]],
 Hit:[[180,62,.16,'sawtooth',.14],['n',.11,900,.1]],
 ComboHit:[[240,90,.18,'sawtooth',.15],[520,780,.2,'triangle',.11,.04],[780,1040,.22,'sine',.09,.1]],
 VoltChain:[[860,320,.14,'sawtooth',.1],[1120,520,.18,'square',.07,.05],['n',.18,2600,.08,.02]],
 SluiceFlood:[[140,95,.22,'square',.1],['n',.55,540,.16,.06],['n',.45,920,.1,.14]],
 SteamCloud:[['n',.42,1800,.11]],ThermalShock:[['n',.52,2400,.15],[520,140,.28,'sawtooth',.12,.05]],
 BossOverpressure:[[110,68,.35,'sawtooth',.15],[220,310,.3,'square',.09,.12]],
 RelicPick:[[440,659,.14,'triangle',.1],[659,880,.22,'sine',.1,.09]],
};
export const sound=new SoundEngine();
for(const[k,v]of Object.entries(SFX))sound[`play${k}`]=()=>sound.seq(v);
