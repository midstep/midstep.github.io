(function (w) {
  'use strict';
  const SR = 32000, tau = Math.PI * 2;
  const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  function random(seed){
    return () => {
      seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
      return (seed >>> 0) / 4294967296;
    };
  }

  // A contact has an exciter (short filtered noise) and damped body modes.
  // Decay values below are e-folding times in seconds, not musical durations.
  function plate(ctx, seconds, seed){
    const buffer = ctx.createBuffer(1, Math.ceil(seconds * SR), SR);
    const x = buffer.getChannelData(0), rand = random(seed);
    const vary = n => 1 + (rand()*2-1)*n;
    function ring(at,hz,amp,decay,bend=0){
      const start = Math.floor(at*SR), end = Math.min(x.length,start+Math.ceil(decay*7*SR));
      const fall = Math.exp(-1/(SR*decay)), relax = Math.exp(-5/(SR*decay));
      let phase=0;
      for(let i=start;i<end;i++){
        phase += tau*hz/SR*(1+bend);
        x[i] += amp * Math.sin(phase) * Math.min(1,(i-start)/9);
        amp *= fall; bend *= relax;
      }
    }
    function rub(at,len,amp,low,high,attack=.01,grain=0){
      const start=Math.floor(at*SR),count=Math.ceil(len*SR);
      const a=1-Math.exp(-tau*low/SR),b=1-Math.exp(-tau*high/SR);
      let hi=0,lo=0,rough=1,target=1;
      for(let j=0;j<count && start+j<x.length;j++){
        const n=rand()*2-1;
        hi += b*(n-hi); lo += a*(n-lo);
        if(!(j%230)) target=1+grain*(rand()*2-1);
        rough += .018*(target-rough);
        const env=Math.min(1,j/(attack*SR))*Math.pow(1-j/count,1.65);
        x[start+j]+=amp*(hi-lo)*env*rough;
      }
    }
    function tap(at,amp,modes,scale=1){
      const pitch=scale*vary(.018);
      for(const [hz,gain,tail,slide] of modes) ring(at,hz*pitch,gain*amp,tail,slide);
      rub(at,.023,amp*.52,480,6700,.0007);
    }
    function finish(target){
      let peak=.00001;
      for(let i=0;i<x.length;i++) peak=Math.max(peak,Math.abs(x[i]));
      for(let i=0;i<x.length;i++) x[i]*=target/peak*Math.min(1,(x.length-1-i)/160,i/10);
      return buffer;
    }
    return {ring,rub,tap,finish,x,rand,vary};
  }

  const slab=[[91,.41,.066],[132,.56,.047,.07],[192,.48,.043],[243,.22,.035],[347,.23,.037],[547,.1,.026],[1248,.07,.014]];
  const wood=[[151,.36,.033],[227,.52,.026],[312,.38,.031],[419,.5,.021],[903,.32,.016],[1273,.25,.012]];
  const stick=[[617,.29,.017],[1325,.51,.013],[2625,.43,.012],[4490,.19,.008]];
  const brass=[[989,.11,.016],[2416,.24,.026],[3675,.32,.043],[4751,.23,.025],[5970,.25,.034],[7901,.17,.022]];
  const china=[[496,.18,.034],[1037,.32,.088],[1054,.18,.085],[2311,.36,.068],[3947,.28,.04],[5141,.14,.034]];
  const iron=[[237,.36,.049],[512,.54,.034],[806,.23,.045],[1710,.41,.031],[3452,.21,.019]];
  const cues={
    knock:[.61,.48,({tap,rub})=>{
      // One knuckle. The next knock belongs to the player.
      tap(.006,1,slab); rub(.006,.05,.65,100,850,.001);
    }],
    key:[.64,.235,({tap,rub,rand})=>{
      rub(.005,.38,.14,330,4500,.04,.74);
      for(const [at,weight] of [[.041,.46],[.098,.72],[.231,.54],[.29,.23]]){
        tap(at,weight,iron,1.64);
        for(let j=0;j<6;j++)tap(at+rand()*.042,weight*(.18+rand()*.64),brass,.8+rand()*.53);
      }
    }],
    unlock:[.78,.39,({tap,rub,ring})=>{
      rub(.002,.14,.43,650,5010,.019,.9);
      for(let j=0;j<5;j++) tap(.01+j*.017,.15+j*.018,iron,1.47-j*.077);
      tap(.121,.56,brass,.79); rub(.216,.191,.8,123,1600,.049,.9);
      tap(.342,.67,iron,.78); tap(.39,1,iron,1.16); ring(.39,144,.36,.055);
    }],
    door:[1.13,.39,({tap,rub,ring})=>{
      tap(.012,.5,iron,.87);tap(.048,.64,slab,.8);
      rub(.07,.86,.5,52,820,.18,.55);
      for(let j=0;j<23;j++){
        const strength=Math.sin(Math.PI*j/23);
        ring(.12+j*.023,354+j*3.7+17*Math.sin(j*.4),.061*strength,.014,.08);
        ring(.12+j*.023,783+j*4,.016*strength,.009);
      }
      rub(.47,.42,.11,620,2300,.055,.8);
    }],
    close:[.68,.46,({tap,rub})=>{
      rub(.004,.23,.37,90,700,.095); tap(.154,.26,iron);
      tap(.191,1,slab,.81); tap(.239,.31,iron,.92);
    }],
    drawer:[.86,.34,({rub,tap,ring,rand})=>{
      tap(.013,.32,wood,.79); rub(.028,.59,.47,155,1550,.09,.62);
      for(let j=0;j<38;j++){
        const t=.037+j*.011+rand()*.005;
        ring(t,207+rand()*40,.053,.022);rub(t,.034,.24,500,2700,.001);
      }
      rub(.398,.114,.42,80,1300,.042);tap(.473,.76,wood,.68);tap(.503,.32,stick,.96);tap(.535,.15,stick,1.09);
    }],
    chopsticks:[.46,.32,({tap,rub})=>{
      tap(.007,.43,stick,.98);tap(.035,.43,wood,.83);
      tap(.117,.76,stick,1.08);tap(.152,.36,stick);tap(.176,.14,stick,.94);
      rub(.186,.21,.18,349,2900,.03,.9);
    }],
    bowl:[.99,.33,({tap,rub})=>{
      rub(.002,.165,.36,400,1790,.031,.8);
      tap(.103,.89,wood,.68);tap(.109,.52,china);tap(.153,.18,china,.998);
      rub(.196,.208,.34,360,2260,.027,.88);
    }],
    chair:[1.05,.37,({tap,rub,ring,vary})=>{
      tap(.007,.38,wood,.57);rub(.034,.64,1.1,76,988,.114,.73);
      for(let j=0;j<33;j++){
        const t=.043+.012*j+.000145*j*j;
        const a=Math.sin(Math.PI*j/33);
        ring(t,101*vary(.12),.12*a,.027);
        ring(t,(534-j*5.4)*vary(.024),.107*a,.015,.09);
      }
      tap(.616,.8,wood,.56);tap(.68,.26,wood,.6);
    }],
    steps:[1.32,.37,({tap,rub,ring})=>{
      rub(.005,.142,.22,440,2700,.041,.62);
      for(const [t,a,f] of [[.092,.65,1],[.624,1,.88]]){
        rub(t,.159,.54*a,120,1380,.006,.45);tap(t+.012,.46*a,slab,.74*f);
        ring(t+.02,77*f,.34*a,.07,.09);
        rub(t+.05*a,.22,.17*a,620,2850,.033,.57);tap(t+.084*a,.16*a,wood,.74);
      }
      rub(.819,.37,.13,300,2190,.083,.83);
    }],
    bag:[.85,.125,({rub,tap,rand})=>{
      rub(.002,.74,.28,619,6145,.067,.92);
      for(let j=0;j<65;j++) rub(.012+rand()**1.42*.52,.012+.047*rand(),.08+.29*rand(),950,8300,.001,.7);
      tap(.536,.16,wood,.51);
    }],
    switch:[.24,.27,({tap})=>{
      tap(.004,.38,iron,1.54);tap(.035,.74,wood,1.66);tap(.044,.29,iron,1.78);
    }],
    pot:[1.5,.19,({ring,rub,tap,rand})=>{
      rub(.005,1.46,.22,265,4455,.18,.59);tap(.074,.26,iron,.74);tap(.135,.15,iron,.72);
      for(let j=0;j<40;j++) ring(.04+rand()*1.06,285+rand()*660,.014+rand()*.055,.015,-.43);
    }]
  };

  function bed(ctx,inside){
    const seconds=inside?13:17;
    const {x,rand,ring,finish}=plate(ctx,seconds,inside?981:139);
    let a=0,b=0,c=0,spin=0;
    for(let i=0;i<x.length;i++){
      const t=i/SR,n=rand()*2-1;
      a+=.36*(n-a);b+=.055*(n-b);c+=.01*(n-c);
      // Periodic envelopes, no clicks at the loop point.
      const fade=Math.min(1,i/1600,(x.length-1-i)/1600);
      const s=Math.sin(tau*t/seconds);
      if(inside){
        // Refrigerator casing, 60 Hz mains and the hood's broadband rustle.
        x[i]=(.16*Math.sin(tau*60*t)+.29*Math.sin(tau*120*t+.32*s)+
          .08*Math.sin(tau*239*t)+.88*(b-c)+.24*(a-b))*(.84+.11*s)*fade;
      }else{
        // Concrete landing. One distant scooter drifts past below the window.
        const pass=Math.exp(-.42*(t-8.4)**2);
        spin+=tau*(93+17*Math.sin(t*.54)+43*pass)/SR;
        x[i]=((b-c)*1.6+.17*(a-b)+pass*(.33*Math.sin(spin)+.14*Math.sin(spin*2)+.56*(a-b)))*fade;
      }
    }
    if(inside) for(let j=0;j<46;j++) ring(.7+rand()*11.6,510+rand()*430,.016+rand()*.04,.017,-.4);
    return finish(inside?.022:.026);
  }

  function space(ctx,inside){
    const size=Math.floor(ctx.sampleRate*(inside?.32:.72));
    const buffer=ctx.createBuffer(2,size,ctx.sampleRate);
    const rand=random(inside?37:983);
    for(let ch=0;ch<2;ch++){
      const x=buffer.getChannelData(ch);
      let v=0;
      for(let i=0;i<size;i++){
        const t=i/ctx.sampleRate;
        v+=.47*(rand()*2-1-v);
        if(t>.017) x[i]=v*.015*Math.exp(-t/(inside?.056:.133))*Math.sqrt(48000/ctx.sampleRate);
      }
      const arrivals=inside?[.007,.014,.021,.033]:[.012,.031,.056,.081,.113];
      arrivals.forEach((t,j)=>{x[Math.round((t+.0023*rand())*ctx.sampleRate)]=(j%2?-1:1)*.46/(1+j*.48);});
    }
    return buffer;
  }

  function create(){
    let ctx,master,lines,active=false,muted=false,listener='both',generation=0,pending=null;
    const samples=new Map(),voices=new Set();
    let serial=0;
    function level(param,value,seconds=.016){
      const t=ctx.currentTime;
      param.cancelScheduledValues(t);param.setTargetAtTime(value,t,seconds);
    }
    function route(){
      if(!lines)return;
      for(const [origin,line] of Object.entries(lines)){
        const near=listener==='both'||listener===origin;
        level(line.direct.gain,near?(listener==='both'?.87:1):0);
        level(line.through.gain,near?0:.48);
      }
    }
    function init(){
      const Audio=w.AudioContext||w.webkitAudioContext;
      if(!Audio)return false;
      ctx=new Audio({latencyHint:'interactive'});
      master=ctx.createGain();master.gain.value=0;
      const safe=ctx.createWaveShaper(),curve=new Float32Array(4097);
      for(let i=0;i<curve.length;i++)curve[i]=.87*Math.tanh(1.16*(i/2048-1));
      safe.curve=curve;master.connect(safe);safe.connect(ctx.destination);
      lines={};
      for(const origin of ['in','out']){
        const input=ctx.createGain(),direct=ctx.createGain(),through=ctx.createGain();
        direct.gain.value=through.gain.value=0;
        const wall=ctx.createBiquadFilter();wall.type='lowpass';wall.frequency.value=1470;wall.Q.value=-4;
        const conv=ctx.createConvolver();conv.normalize=false;conv.buffer=space(ctx,origin==='in');
        const wet=ctx.createGain();wet.gain.value=origin==='in'?.38:.66;
        const pan=ctx.createStereoPanner?ctx.createStereoPanner():ctx.createGain();
        if(pan.pan)pan.pan.value=origin==='in'?-.17:.17;
        input.connect(direct);input.connect(wall);wall.connect(through);
        const sum=ctx.createGain();
        direct.connect(sum);through.connect(sum);sum.connect(pan);
        sum.connect(conv);conv.connect(wet);wet.connect(pan);pan.connect(master);
        lines[origin]={input,direct,through};
      }
      route();
      return true;
    }
    function source(buffer,origin,loop=false,rate=1){
      const node=ctx.createBufferSource();
      node.buffer=buffer;node.loop=loop;node.playbackRate.value=rate;
      node.connect(lines[origin].input);voices.add(node);
      node.onended=()=>{voices.delete(node);node.disconnect()};
      node.start(ctx.currentTime+.004);
    }
    function start(){
      if(active)return;
      for(const side of ['in','out']){
        if(!samples.has(side))samples.set(side,bed(ctx,side==='in'));
        source(samples.get(side),side,true);
      }
      active=true;level(master.gain,muted?0:1,.028);
    }
    function unlock(){
      try{
        if(!ctx||ctx.state==='closed'){
          active=false;
          if(!init())return Promise.resolve(false);
        }
        if(ctx.state==='running'){start();return Promise.resolve(true)}
        if(pending)return pending;
        const token=generation;
        let expired=false;
        const ready=Promise.resolve(ctx.resume()).then(()=>{
          if(expired||token!==generation||ctx.state!=='running')return false;
          start();return true;
        }).catch(()=>false);
        // Permission prompts can leave resume unresolved. Never hold up a scene.
        pending=new Promise(resolve=>{
          const timer=w.setTimeout(()=>{expired=true;resolve(false)},450);
          ready.then(value=>{w.clearTimeout(timer);resolve(value)});
        }).finally(()=>{if(token===generation)pending=null});
        return pending;
      }catch(_){return Promise.resolve(false)}
    }
    function play(name,origin){
      if(!active||muted||ctx.state!=='running'||!own(cues,name)||!own(lines,origin))return false;
      try{
        if(voices.size>=26)return false;
        const [duration,target,draw]=cues[name];
        if(!samples.has(name)){
          const item=plate(ctx,duration,91637+samples.size*413);
          draw(item);samples.set(name,item.finish(target));
        }
        const rates=[1,.984,1.011,.993,1.018];
        source(samples.get(name),origin,false,rates[serial++%rates.length]);return true;
      }catch(_){return false}
    }
    return {
      unlock, play,
      room(side){if(['in','out','both'].includes(side)){listener=side;route()}},
      mute(value){
        muted=!!value;
        if(active){
          level(master.gain,muted?0:1,.009);
          if(muted)for(const node of voices)if(!node.loop)try{node.stop(ctx.currentTime+.035)}catch(_){}
        }
      },
      stop(){
        generation++;pending=null;active=false;serial=0;
        if(master)level(master.gain,0,.007);
        for(const node of voices)try{node.stop(ctx.currentTime+.032)}catch(_){}
        voices.clear();
      }
    };
  }
  w.DoorSound={create};
})(window);
