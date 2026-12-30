(()=>{
  'use strict'
  const $=s=>document.querySelector(s)
  const body=$('main'), stage=$('#stage'), guide=$('#guide'), pause=$('#pause')
  const scene=window.DoorScene,pair=window.DoorPair,audio=window.DoorSound.create()
  const guest=pair.isGuest()

  document.body.classList.add('english')
  let side='out',mode='home',wire,linked=false,ready=false,otherReady=false,match=0
  let state,localView,muted=false,art='',front=false,playing=false,shotIndex=0,reel=[],lastSide='',history
  const timers=new Set()
  function after(ms,callback){
    const id=setTimeout(()=>{timers.delete(id);callback()},ms)
    timers.add(id)
  }
  function clear(){
    for(const t of timers)clearTimeout(t)
    timers.clear()
    playing=false;pause.hidden=true
    $('#notice').textContent=''
  }
  let noticeId
  function note(s){
    $('#notice').textContent=s
    clearTimeout(noticeId)
    noticeId=setTimeout(()=>$('#notice').textContent='',4100)
  }
  function listen(){
    if(guest)return
    audio.unlock().then(ok=>{if(!ok&&!muted)note('Sound is off. Try the speaker button in the top right.')})
  }
  function cue(name,origin='in',ms=0){
    if(guest)return
    const play=()=>audio.play(name,origin)
    if(ms>0)after(ms,play);else play()
  }
  function setRoom(key,lit=true){
    body.classList.toggle('dark',!lit)
    body.classList.toggle('lit',!!lit&&key==='outside'&&mode!=='home')
    if(art===key)return
    art=key
    front=!front
    const next=front?$('#front'):$('#back'), old=front?$('#back'):$('#front')
    old.classList.remove('visible')
    next.className=key+' visible'
  }
  function page(kind,cls=''){
    if(mode!==kind)window.scrollTo(0,0)
    mode=kind
    body.className=kind+' '+cls
    $('#home').hidden=kind==='home'
    $('#home').textContent=guest?'Leave':'Title'
    $('#home').title=guest?'Leave session':'Back to title'
    $('#sound').setAttribute('aria-label',muted?'Unmute':'Mute')
    $('#sound').hidden=guest
    pause.hidden=kind!=='cinema'
  }
  const names={out:'Daughter',in:'Dad'}
  const place={out:'Outside',in:'Inside'}
  const button=(id,txt,cls='')=>'<button type="button" data-do="'+id+'" class="'+cls+'">'+txt+'</button>'
  const menu=s=>'<div class="menu">'+s+'</div>'
  function home(){
    clear();audio.stop()
    if(wire){wire.close();wire=null}
    linked=false;ready=false;otherReady=false;state=null;history=null
    if(guest){lost('gone');return}
    page('home');setRoom('full')
    stage.innerHTML='<p class="kicker">Interactive story</p><h1>Can You Get That?</h1>'+
      '<p class="lead">She moved out today.<br>She left her charger at home.</p>'+
      menu(button('solo','Solo','primary')+button('pair','Two players')+button('film','Watch','plain'))
  }
  function choose(two){
    page('pick');setRoom('full')
    stage.innerHTML='<p class="kicker">'+(two?'One computer · Two windows':'The other character responds to you')+'</p>'+
    '<h2>'+(two?'Who will you play in this window?':'Which side are you on?')+'</h2>'+
    '<div class="sides">'+['out','in'].map(k=>button((two?'duo-':'one-')+k,
    '<span><strong>'+place[k]+' · '+names[k]+'</strong><small>'+(k==='out'?'You still have your keys.':'You took out an extra pair of chopsticks.')+'</small></span><span class="arrow" aria-hidden="true">→</span>')).join('')+'</div>'
  }
  function lobby(){
    page('lobby');setRoom(side==='in'?'inside':'outside')
    const msg=side==='in'?'Your daughter moved out today. You’re standing by the drawer with two pairs of chopsticks in your hand.':'You’re halfway through unpacking. Now you’re back on the fourth floor. You think you left your charger on the table.'
    stage.innerHTML='<p class="kicker">'+place[side]+' · '+names[side]+'</p><h2>'+(side==='in'?'The rice is ready.':'The light’s gone out again.')+'</h2>'+
    '<p class="lead">'+msg+'</p>'+
    (ready?'<p class="hear" role="status">Waiting for the other player.</p>':menu(button('ready','Ready','primary')))+
    '<p class="fine">'+(otherReady?'The other player is ready.':'Select Ready in both windows to begin.')+'</p>'
  }
  function connect(){
    clear()
    page('lobby');setRoom('full')
    stage.innerHTML='<p class="lead">Waiting for the other window to open…</p>'+menu(button('cancel','Cancel'))
    wire=pair[guest?'join':'host'](receive,status=>{
      if(status!=='ready'){lost(status);return}
      linked=true
      if(!guest)resetPair()
    })
  }
  function resetPair(){
    clear();audio.stop();listen()
    ready=false;otherReady=false;match++
    wire.send({type:'prepare',role:scene.other(side),match})
    lobby()
  }
  function lost(why){
    clear();audio.stop()
    if(wire)wire.close()
    wire=null;linked=false
    page('lobby');setRoom('full')
    stage.innerHTML='<h2>'+(why==='blocked'?'The second window didn’t open.':'The other window closed.')+'</h2>'+
      '<p class="lead">'+(why==='blocked'?'Allow pop-ups for this page and try again.':'This performance has ended.')+'</p>'+
      menu(guest?button('singleFromGuest','Title','primary'):button('pair','Try again','primary')+button('solo','Play solo'))
  }
  function receive(m){
    if(!linked||!m||typeof m!=='object')return
    if(guest&&m.type==='prepare'){
      match=m.match;side=m.role;ready=otherReady=false;clear();lobby();return
    }
    if(m.match!==match)return
    if(m.type==='ready'&&mode==='lobby'){otherReady=true;both();return}
    if(m.type==='leave'){if(!guest)home();return}
    if(guest){
      if(m.type==='frame')draw(m.view)
      if(m.type==='end')finish(m.view)
    }else{
      if(m.type==='act'&&mode==='play'&&state.phase===m.phase)act(scene.other(side),m.id)
      if(m.type==='again'&&mode==='end')again(m.swap)
    }
  }
  function both(){
    if(ready&&otherReady&&!guest)begin()
    else lobby()
  }
  function begin(){
    clear();listen()
    state=scene.create()
    history={in:[],out:[]}
    state.line={in:'The rice is ready.',out:'The motion-sensor light on the fourth floor goes out again.'}
    state.sound={in:'Your daughter moved out today. You took out two pairs of chopsticks out of habit.',out:'You left your charger at home. You fish out a fistful of keys.'}
    audio.room(linked?'both':side)
    const opening=[{name:'pot',loc:'in',at:160},{name:'switch',loc:'out',at:450}]
    opening.forEach(e=>cue(e.name,e.loc,e.at))
    send(opening)
    machine()
  }
  function machine(){
    if(linked)return
    const p=state.phase,role=scene.other(side)
    const delay=(role==='in'?[3650,4500,4600]:[3900,3200,4850])[p]
    after(delay,()=>{
      if(mode!=='play'||state.phase!==p||state.picks[p][role])return
      act(role,scene.auto(state,role))
    })
  }
  function act(who,id){
    const fx=scene.play(state,who,id)
    if(!fx)return
    fx.forEach(e=>cue(e.name,e.loc,e.at))
    send(fx)
    if(scene.ready(state)){
      after(2400,()=>{
        const fx=scene.advance(state)
        send(fx)
        fx.forEach(e=>cue(e.name,e.loc,e.at))
        if(state.phase!==3)machine()
      })
    }
  }
  function send(fx=[]){
    const end=state.phase===3, both=scene.ready(state)
    for(const who of ['out','in']){
      const view=scene.view(state,who)
      view.wait=both?'':view.act.length?'':'Listen to the other side.'
      history[who].push({...view,fx,timeStamp:performance.now()})
      if(who===side){if(end)finish(view);else draw(view)}
      else if(linked)wire.send({type:end?'end':'frame',match,view})
    }
  }
  function draw(v){
    const fresh=mode!=='play'||localView?.phase!==v.phase
    const old=localView
    localView=v
    page('play',side)
    setRoom(v.shot,side==='in'||v.lit)
    if(fresh){
      stage.innerHTML='<div class="meta"><p class="kicker">'+place[side]+' · '+names[side]+'</p><span class="steps" aria-label="Scene '+(v.phase+1)+'">'+[0,1,2].map(i=>'<i class="'+(v.phase>=i?'past':'')+'"></i>').join('')+'</span></div>'+
        '<div aria-live="polite" aria-atomic="true"><p class="story"></p><p class="sound"></p></div><div class="actions"></div>'
    }
    $('.story').textContent=v.text
    if(fresh||old?.text!==v.text){
      $('.story').classList.remove('new')
      void $('.story').offsetWidth
      $('.story').classList.add('new')
    }
    $('.sound').textContent=v.sound
    const rack=$('.actions')
    const priorFocus=document.activeElement?.dataset?.choice
    if(v.act.length){
      const html=v.act.map(([id,txt],i)=>'<button type="button" data-choice="'+id+'" data-num="'+(i+1)+'">'+txt+'</button>').join('')
      if(rack.innerHTML!==html)rack.innerHTML=html
      if(priorFocus)rack.querySelector('[data-choice="'+priorFocus+'"]')?.focus({preventScroll:true})
    }else rack.innerHTML=v.wait?'<div class="hear">'+v.wait+'</div>':''
  }
  function finish(view){
    clear();page('end');setRoom(view.shot)
    stage.innerHTML='<p class="story new">'+view.text+'</p><p class="sound">'+view.sound+'</p>'+
      menu(button('swap','Swap roles','primary')+button('again','Play again')+(!linked?button('reverse','See the other side','plain'):'')+button('home','Title'))
  }
  function again(swap){
    if(guest){wire?.send({type:'again',match,swap});return}
    if(swap)side=scene.other(side)
    if(linked)resetPair();else begin()
  }

  // A separate, fixed edit. The audience doesn't have to do anything.
  const film=[
    ['full','She moved out today.','Dad took out an extra pair of chopsticks.',4500,[['pot','in',250]]],
    ['drawer','','He’s about to put one pair back.',3200,[['drawer','in',420]]],
    ['outside','“Dad, can you get that?”','The stairwell light goes out.',4300,[['switch','out',200],['key','out',1480]],false],
    ['set','','The chopsticks tap the rim of a bowl.',3300,[['chopsticks','in',100],['steps','in',1100]]],
    ['outside','“The light! Top one.”','The lock has already clicked open.',4200,[['unlock','in',200]],false],
    ['outside','“I’ve got a key.”','She looks down at the keys in her hand.',3700,[['switch','in',240],['key','out',1680]]],
    ['door','“Well, it’s open now.”','',3600,[['door','in',120]]],
    ['charger','“I left my charger here.”','',3600,[['bag','out',400]]],
    ['set','“You can bring your own bowl over.”','',3700,[['bowl','in',200],['chair','out',1800]]],
    ['meal','“Dad, I really won’t be back for dinner tomorrow.”','',4500,[['chopsticks','out',700]]]
  ].map(([shot,text,sound,time,fx,lit=true])=>({shot,text,sound,time,lit,fx:fx.map(([name,loc,at])=>({name,loc,at}))}))
  let filmType=false, remaining, startTime
  function startFilm(replay){
    clear();listen();filmType=!replay
    lastSide=scene.other(side)
    reel=replay?history[lastSide].map((v,i,all)=>{
      // Leave a reading beat even for near-simultaneous input. Skip prolonged inactivity.
      const gap=all[i+1]?all[i+1].timeStamp-v.timeStamp:3800
      return {...v,lit:lastSide==='in'||v.lit,time:Math.max(2350,Math.min(gap,6400))}
    }):film
    audio.room(replay?lastSide:'both')
    page('cinema')
    stage.innerHTML='<p class="kicker"></p><p class="story" aria-live="polite"></p><p class="sound"></p>'+
      '<div class="film-strip"><button data-do="prev" aria-label="Previous shot">‹</button><input type="range" min="1" max="'+reel.length+'" step="1" aria-label="Go to shot"><span></span><button data-do="next" aria-label="Next shot">›</button></div>'
    $('input').oninput=e=>cut(Number(e.target.value)-1,playing)
    cut(0,true)
  }
  function pauseIcon(){
    pause.hidden=false;pause.textContent=playing?'Ⅱ':'▷'
    pause.setAttribute('aria-label',playing?'Pause':'Play')
  }
  function schedule(){
    playing=true;pauseIcon();startTime=performance.now()
    after(remaining,()=>cut(shotIndex+1,true))
  }
  function cut(index,run){
    clear()
    if(index>=reel.length){
      page('end');setRoom(reel[reel.length-1].shot)
      stage.innerHTML='<p class="kicker">'+(filmType?'Can You Get That? · The End':'The other side · The End')+'</p>'+
        menu(filmType?button('solo','Play solo','primary')+button('film','Watch again')+button('home','Title'):
        button('swap','Swap roles','primary')+button('again','Play again')+button('home','Title'))
      return
    }
    shotIndex=Math.max(0,index)
    const r=reel[shotIndex]
    setRoom(r.shot,r.lit)
    $('.kicker').textContent=filmType?'':place[lastSide]+' · '+names[lastSide]
    $('.story').textContent=r.text
    $('.sound').textContent=r.sound
    $('input').value=String(shotIndex+1)
    $('.film-strip span').textContent=(shotIndex+1)+' / '+reel.length
    remaining=r.time
    if(run){audio.mute(muted);r.fx.forEach(e=>cue(e.name,e.loc,e.at));schedule()}else pauseIcon()
  }
  function toggle(){
    if(mode!=='cinema')return
    if(playing){remaining=Math.max(80,remaining-(performance.now()-startTime));clear();audio.mute(true);pauseIcon()}
    else{
      listen();audio.mute(muted)
      const r=reel[shotIndex],played=Math.max(0,r.time-remaining)
      r.fx.filter(e=>e.at>=played).forEach(e=>cue(e.name,e.loc,e.at-played))
      schedule()
    }
  }
  function chooseAction(id){
    if(mode!=='play'||!localView?.act.some(x=>x[0]===id))return
    if(guest){
      if(wire?.send({type:'act',match,id,phase:localView.phase})){
        localView.act=[]
        document.querySelectorAll('[data-choice]').forEach(b=>{b.disabled=true})
      }
    }else act(side,id)
  }
  stage.addEventListener('click',e=>{
    const b=e.target.closest('button')
    if(!b)return
    const cmd=b.dataset.do
    if(b.dataset.choice){chooseAction(b.dataset.choice);return}
    if(!guest&&(mode!=='cinema'||cmd==='film'||cmd==='reverse')){listen();audio.mute(muted)}
    if(cmd==='solo'||cmd==='pair')choose(cmd==='pair')
    if(cmd?.startsWith('one-')){side=cmd.slice(4);begin()}
    if(cmd?.startsWith('duo-')){side=cmd.slice(4);connect()}
    if(cmd==='ready'){ready=true;wire?.send({type:'ready',match});both()}
    if(cmd==='next'||cmd==='prev')cut(shotIndex+(cmd==='next'?1:-1),playing)
    if(cmd==='film'||cmd==='reverse')startFilm(cmd==='reverse')
    if(cmd==='swap'||cmd==='again')again(cmd==='swap')
    if(cmd==='cancel'||cmd==='home')goHome()
    if(cmd==='singleFromGuest'){historyReset()}
  })
  function historyReset(){
    const url=new URL(location.href)
    url.hash=''
    window.history.replaceState(null,'',url.href)
    location.reload()
  }
  function goHome(){
    if(guest){wire?.send({type:'leave',match});if(!wire)window.close()}
    else home()
  }
  $('#home').onclick=goHome
  $('#sound').onclick=()=>{
    muted=!muted;audio.mute(muted)
    if(!muted)listen()
    $('#sound').classList.toggle('muted',muted)
    $('#sound').setAttribute('aria-label',muted?'Unmute':'Mute')
  }
  $('#about').onclick=()=>{
    if(mode==='cinema'&&playing)toggle()
    guide.showModal()
  }
  guide.onclick=e=>{if(e.target===guide&&e.clientX<guide.getBoundingClientRect().left)guide.close()}
  pause.onclick=toggle
  window.addEventListener('keydown',e=>{
    if(guide.open||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
    if(mode==='play'&&/^[123]$/.test(e.key))chooseAction(localView?.act[Number(e.key)-1]?.[0])
    if(mode==='cinema'&&e.target.tagName!=='INPUT'){
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();cut(shotIndex+(e.key==='ArrowLeft'?-1:1),playing)}
      if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();toggle()}
    }
  })
  window.addEventListener('pageshow',e=>{if(e.persisted && wire)home()})
  if(guest)connect();else home()
  for(const file of ['hands','table']){const preload=new Image();preload.src='../../door/art/'+file+'.webp'}
})()
