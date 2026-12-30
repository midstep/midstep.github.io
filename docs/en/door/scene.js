// The kitchen and landing each get a separate projection. Nothing is persisted.
(function (root) {
  'use strict'
  const other = side => side === 'in' ? 'out' : 'in'
  const labels = {in:'Dad',out:'Daughter'}
  const phases = ['The stairwell goes dark','Through the door','The extra pair']
  function create(){
    return {phase:0, picks:[{}, {}, {}], order:[[],[],[]], first:'', light:false,
      latch:false, outKey:false, open:false, corrected:false, invited:false,
      stay:false, line:{in:'',out:''}, sound:{in:'',out:''}, shot:{in:'inside',out:'outside'}}
  }
  function options(s,who) {
    const p=s.phase, [a,b,c]=s.picks
    if(!['in','out'].includes(who)||p>2 || s.picks[p][who])return []
    if(p===0) {
      if(who==='out')return [['ask','“Dad, can you get that?”'],['knock','Knock twice, softly'],['key','Use your own key']]
      return [['set','Lay the chopsticks beside the other bowl'],['drawer','Put one pair back and slide the drawer shut']]
    }
    if(p===1){
      if(who==='in'){
        const light=['light',s.corrected?'Flip the top switch':'Turn on the little light outside']
        const door=['open',s.corrected?'Open the door and flick on the light':s.latch?'Pull the door open for her':'Go open the door']
        return s.corrected?[light,door]:[door,light]
      }
      if(a.out==='ask') {
        if(b.in==='light')return [['thanks','“Yeah, that one.”'],['own','“I’ve got a key.”']]
        if(b.in==='open')return [['explain','“The light! Top one.”'],['thanks','“Thanks.”']]
        return [['explain','Quick, call out “The light!”'],['wait','Listen to him coming over']]
      }
      if(a.out==='knock')return [['me','“It’s me.”'],['wait',s.open?'Look up at him':b.in==='light'?'Find your key in the light':'Wait for him to answer']]
      return [['home','“Dad, I’m back.”'],['wait',b.in==='open'?'Let him open the door':'Pull your key out first']]
    }
    if(who==='in'){
      if(c.out==='go')return [['pack','“I’ll pack some up for you.”'],['remind','“Don’t forget the cord.”']]
      if(c.out==='sit')return [['soup','“Soup’s in the pot. Help yourself.”'],['invite',a.in==='set'?'Pull out a chair':'Get her chopsticks from the drawer']]
      return [['invite',a.in==='set'?'“Have a bite before you go.”':'Get her another pair of chopsticks'],['remind','“Your charger’s on the table.”']]
    }
    return [['sit',c.in==='invite'?'“Okay. Just a little rice.”':'“Any rice left?”'],['go','“I’ll just grab it and go.”'],
      ['stall',c.in?'Look at the table. Say nothing.':'Hang your bag on the back of the chair']]
  }
  function play(s,who,id){
    const p=s.phase
    if(!options(s,who).some(x=>x[0]===id))return null
    s.picks[p][who]=id
    s.order[p].push(who)
    const [a,b]=s.picks
    const before=s.latch
    const from=other(who)
    const effects=[]
    const event=(name,at=0,loc=who)=>effects.push({name,at,loc})
    function say(text) {
      s.line[who]='“'+text+'”'
      s.line[from]=(who==='in' ? labels.in : 'Your daughter')+' says, “'+text+'”'
    }
    function detail(here,there) {s.sound[who]=here;s.sound[from]=there}
    switch(id){
      case 'ask': say('Dad, can you get that?');detail('Your keys are still jingling.','You hear your daughter through the door.');event('key');break
      case 'knock': s.shot.out='knock';event('knock');event('knock',390);detail('Two taps of your knuckles on the door.','Two taps on the door.');break
      case 'key': s.shot.out='key';s.latch=s.outKey=true;event('key');event('unlock',365);detail('The key turns all the way.','The lock clicks open.');break
      case 'set': s.shot.in='set';event('chopsticks');detail('Both pairs are on the table.','A soft clink from inside.');break
      case 'drawer': s.shot.in='drawer';event('drawer');detail('The drawer slides shut.','A drawer slides shut inside.');break
      case 'explain': s.corrected=!b.in;say('The light! Top one.')
        if(b.in){s.light=true;event('switch',680,'in');detail('At last, the light comes on overhead.','You reach over and turn on the light outside.')}
        else detail('The footsteps inside stop for a moment.','Oh, she meant the light.');break
      case 'light': s.light=true;event('switch');detail('You press the top switch.','The little light by the door comes on.');break
      case 'open': s.latch=s.open=true
        if(!before)event('unlock')
        event('door',before?0:570)
        detail(before?'The door’s already unlocked.':'You open the door. The stairwell is dark.',before?'Dad pulls the door open from inside.':'The door opens from inside.')
        if(s.corrected || (a.out==='ask' && b.out==='wait')){
          if(!s.corrected){s.line.out='“The light, Dad. I can’t see my keys.”';s.line.in='Your daughter says, “The light, Dad. I can’t see my keys.”'}
          s.light=true;event('switch',1160,'in')
          detail('The door’s open. You reach over and press the switch.','First the door opens. Then the light comes on.')
        }
        break
      case 'wait': detail(b.in==='open'?'Your hand hangs in midair.':'She doesn’t say a word.',b.in==='open'?'She’s still standing in the doorway.':'It goes quiet outside.')
        if(a.out==='ask'&&b.in==='open'){s.light=true;say('I meant the light.');event('switch',760,'in')}
        if(a.out==='key')event('key')
        break
      case 'thanks':say(b.in==='light'?'Yeah, that one.':'Thanks.'); break
      case 'own':say('I’ve got a key.');event('key');break
      case 'me':say('It’s me.');break
      case 'home':say('Dad, I’m back.');break
      case 'sit':say(s.invited?'Okay. Just a little rice.':'Any rice left?');event('bag');break
      case 'go':say('I’ll just grab it and go.');event('bag');break
      case 'stall':event('bag');s.line={out:'You hang your bag on the chair.',in:'She sets her bag down.'};detail('The cord’s still wrapped around your fingers.','The keys in her bag clink against the chair.');break
      case 'invite':s.invited=true;event(a.in==='set'?'chair':'chopsticks')
        if(!s.picks[2].out&&a.in==='set')say('Have a bite before you go.')
        detail(a.in==='set'?'You pull out the other chair.':'You hand her the chopsticks.',a.in==='set'?'Dad pulls out a chair.':'He takes another pair of chopsticks out of the drawer.')
        break
      case 'remind':say(s.picks[2].out?'Don’t forget the cord.':'Your charger’s on the table.');break
      case 'pack':say('I’ll pack some up for you.');event('bowl');break
      case 'soup':say('Soup’s in the pot. Help yourself.');event('pot');break
    }
    if(s.open && p===1)s.shot.in=s.shot.out='door'
    return effects
  }
  function ready(s){return s.phase<3 && s.order[s.phase].length===2}
  function advance(s){
    if(!ready(s))return []
    const [a,b,c]=s.picks
    const effects=[]
    s.phase++
    if(s.phase===1){
      s.shot={in:'inside',out:a.out==='key'?'key':'outside'}
      if(a.out==='ask')s.line={in:'“Dad, can you get that?”',out:'“Dad, can you get that?”'}
      else s.line={in:a.out==='key'?'The lock clicks open.':'Tap, tap.',out:'Footsteps inside.'}
      s.sound={in:'You walk to the door.',out:'Slippers scuff the tile.'}
      effects.push({name:'steps',at:0,loc:'in'})
    }else if(s.phase===2){
      let delay=0
      if(!s.open){
        if(!s.latch){s.outKey=true;effects.push({name:'unlock',at:0,loc:'out'});delay=700}
        effects.push({name:'door',at:delay,loc:'out'})
      }
      s.open=s.latch=true
      s.shot={in:'door',out:'charger'}
      s.sound={in:b.in==='open'?(s.outKey?'You pull the door open as she slips her key out.':'She’s at the door, still clutching her keys.'):'She lets herself in.',out:a.in==='set'?'A pair of chopsticks beside each bowl.':'Two bowls of rice. One pair of chopsticks.'}
      s.line={in:'“I left my charger here.”',out:'“I left my charger here.”'}
    }else{
      s.stay=c.out==='sit'||(c.out==='stall'&&s.invited)
      const final=s.stay?'meal':'stairs'
      s.shot={in:final,out:final}
      const last=s.stay?(c.in==='soup'?'“I thought you weren’t cooking tonight.”':a.in==='drawer'?'“There’s another pair over there. I’ll get them.”':'“Don’t cook for me tomorrow, okay?”'):
        c.in==='pack'?'“Bring the box back next time.”':c.out==='stall'?'“Your bag.”':s.light?'“Dad, leave the light on till I’m downstairs.”':'“Call up when you get downstairs.”'
      s.line={in:last,out:last}
      s.sound={in:s.stay?'She tucks the charger into her bag and pulls out a chair.':'She puts her charger away and heads downstairs.',out:s.stay?'Charger packed away, you both sit in your usual places.':c.in==='pack'?'A box of food in your bag, the charger tucked beside it.':'You slip the charger into your bag and head downstairs.'}
      effects.push({name:s.stay?'bowl':'steps',loc:'out',at:120})
    }
    return effects
  }
  function auto(s,who){
    const [a,b,c]=s.picks
    if(s.phase===0)return who==='out'?'ask':a.out==='key'?'drawer':'set'
    if(s.phase===1){
      if(who==='in')return s.corrected?'light':'open'
      if(a.out==='ask')return b.in==='light'?'own':'explain'
      return a.out==='key'?'home':'me'
    }
    if(who==='in')return c.out==='go'?'pack':c.out==='sit'?'soup':'invite'
    return c.in==='remind'?'go':'stall'
  }
  function view(s,who) {
    return {phase:s.phase, name:!s.phase&&who==='in'?'Dinner':phases[s.phase]||'Dinner', role:who, shot:s.shot[who],
      text:s.line[who], sound:s.sound[who], lit:s.light||s.open, act:options(s,who)}
  }
  root.DoorScene={create,view,play,advance,auto,ready,other}
})(typeof window==='undefined'?module.exports:window)
