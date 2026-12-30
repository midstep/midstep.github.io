// The kitchen and landing each get a separate projection. Nothing is persisted.
(function (root) {
  'use strict'
  const other = side => side === 'in' ? 'out' : 'in'
  const labels = {in:'爸爸',out:'女兒'}
  const phases = ['樓梯燈熄了','隔著一扇門','多出來的那一雙']
  function create(){
    return {phase:0, picks:[{}, {}, {}], order:[[],[],[]], first:'', light:false,
      latch:false, outKey:false, open:false, corrected:false, invited:false,
      stay:false, line:{in:'',out:''}, sound:{in:'',out:''}, shot:{in:'inside',out:'outside'}}
  }
  function options(s,who) {
    const p=s.phase, [a,b,c]=s.picks
    if(!['in','out'].includes(who)||p>2 || s.picks[p][who])return []
    if(p===0) {
      if(who==='out')return [['ask','「爸，幫我開一下。」'],['knock','輕輕敲兩下'],['key','用自己的鑰匙開鎖']]
      return [['set','把筷子放在另一個碗旁邊'],['drawer','收一雙，推回抽屜']]
    }
    if(p===1){
      if(who==='in'){
        const light=['light',s.corrected?'按上面那顆開關':'打開門外的小燈']
        const door=['open',s.corrected?'開門，順手把燈打開':s.latch?'替她拉開門':'走過去開門']
        return s.corrected?[light,door]:[door,light]
      }
      if(a.out==='ask') {
        if(b.in==='light')return [['thanks','「對啦，這顆。」'],['own','「我有鑰匙啊。」']]
        if(b.in==='open')return [['explain','「燈啦。上面那顆。」'],['thanks','「謝啦。」']]
        return [['explain','趕快補一句「燈啦！」'],['wait','先聽他走過來']]
      }
      if(a.out==='knock')return [['me','「是我啦。」'],['wait',s.open?'抬頭看他':b.in==='light'?'借光找出鑰匙':'等他應門']]
      return [['home','「爸，我回來了。」'],['wait',b.in==='open'?'讓他把門拉開':'先把鑰匙拔下來']]
    }
    if(who==='in'){
      if(c.out==='go')return [['pack','「那我包一點給妳。」'],['remind','「線也要拿喔。」']]
      if(c.out==='sit')return [['soup','「湯在鍋裡，自己盛。」'],['invite',a.in==='set'?'把椅子拉出來':'從抽屜拿筷子給她']]
      return [['invite',a.in==='set'?'「吃一點再走。」':'再拿一雙筷子給她'],['remind','「充電器在桌上。」']]
    }
    return [['sit',c.in==='invite'?'「好。飯少一點。」':'「還有飯嗎？」'],['go','「我拿了就走。」'],
      ['stall',c.in?'看看桌上，先不說話':'把袋子先擱在椅背上']]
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
      s.line[who]='「'+text+'」'
      s.line[from]=labels[who]+'說：「'+text+'」'
    }
    function detail(here,there) {s.sound[who]=here;s.sound[from]=there}
    switch(id){
      case 'ask': say('爸，幫我開一下。');detail('手裡那串鑰匙還在響。','門外傳來女兒的聲音。');event('key');break
      case 'knock': s.shot.out='knock';event('knock');event('knock',390);detail('指節碰了兩下門板。','門上響了兩下。');break
      case 'key': s.shot.out='key';s.latch=s.outKey=true;event('key');event('unlock',365);detail('鑰匙轉到底了。','門鎖轉開了。');break
      case 'set': s.shot.in='set';event('chopsticks');detail('兩雙筷子都擺好了。','屋裡一聲輕響。');break
      case 'drawer': s.shot.in='drawer';event('drawer');detail('抽屜滑了進去。','屋裡傳來關抽屜的聲音。');break
      case 'explain': s.corrected=!b.in;say(b.in?'燈啦。上面那顆。':'燈啦！上面那顆。')
        if(b.in){s.light=true;event('switch',680,'in');detail('頭頂的燈這才亮了。','順手按亮門外的燈。')}
        else detail('門裡的腳步停了一下。','妳說的是燈啊。');break
      case 'light': s.light=true;event('switch');detail('按下上面的開關。','門外那盞小燈亮了。');break
      case 'open': s.latch=s.open=true
        if(!before)event('unlock')
        event('door',before?0:570)
        detail(before?'鎖已經開了。':'拉開門，樓梯間一片暗。',before?'爸爸從裡頭拉開門。':'門從裡頭開了。')
        if(s.corrected || (a.out==='ask' && b.out==='wait')){
          if(!s.corrected){s.line.out='「燈啦，爸。我看不到鑰匙。」';s.line.in='女兒說：「燈啦，爸。我看不到鑰匙。」'}
          s.light=true;event('switch',1160,'in')
          detail('門已經開了。你伸手又按了一下開關。','門開了，接著才亮燈。')
        }
        break
      case 'wait': detail(b.in==='open'?'手停在半空中。':'她沒有出聲。',b.in==='open'?'她還站在門口。':'門外靜了下來。')
        if(a.out==='ask'&&b.in==='open'){s.light=true;say('我是說燈啦。');event('switch',760,'in')}
        if(a.out==='key')event('key')
        break
      case 'thanks':say(b.in==='light'?'對啦，這顆。':'謝啦。'); break
      case 'own':say('我有鑰匙啊。');event('key');break
      case 'me':say('是我啦。');break
      case 'home':say('爸，我回來了。');break
      case 'sit':say(s.invited?'好。飯少一點。':'還有飯嗎？');event('bag');break
      case 'go':say('我拿了就走。');event('bag');break
      case 'stall':event('bag');s.line={out:'你把袋子掛在椅背上。',in:'她把袋子放下了。'};detail('手指還繞著充電線。','袋子裡的鑰匙碰到椅背。');break
      case 'invite':s.invited=true;event(a.in==='set'?'chair':'chopsticks')
        if(!s.picks[2].out&&a.in==='set')say('吃一點再走。')
        detail(a.in==='set'?'拉開另一張椅子。':'把筷子遞給她。',a.in==='set'?'爸爸拉開了椅子。':'他又從抽屜拿了一雙筷子。')
        break
      case 'remind':say(s.picks[2].out?'線也要拿喔。':'充電器在桌上。');break
      case 'pack':say('那我包一點給妳。');event('bowl');break
      case 'soup':say('湯在鍋裡，自己盛。');event('pot');break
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
      if(a.out==='ask')s.line={in:'「爸，幫我開一下。」',out:'「爸，幫我開一下。」'}
      else s.line={in:a.out==='key'?'鎖轉開了。':'咚、咚。',out:'屋裡有腳步聲。'}
      s.sound={in:'走到玄關。',out:'拖鞋擦過地磚。'}
      effects.push({name:'steps',at:0,loc:'in'})
    }else if(s.phase===2){
      let delay=0
      if(!s.open){
        if(!s.latch){s.outKey=true;effects.push({name:'unlock',at:0,loc:'out'});delay=700}
        effects.push({name:'door',at:delay,loc:'out'})
      }
      s.open=s.latch=true
      s.shot={in:'door',out:'charger'}
      s.sound={in:b.in==='open'?(s.outKey?'你拉開門，她正把鑰匙拔下來。':'她站在門口，手上還捏著鑰匙。'):'她用自己的鑰匙進來了。',out:a.in==='set'?'桌上，兩個碗都擺了筷子。':'桌上有兩碗飯，只有一雙筷子。'}
      s.line={in:'「我充電器忘了拿。」',out:'「我充電器忘了拿。」'}
    }else{
      s.stay=c.out==='sit'||(c.out==='stall'&&s.invited)
      const final=s.stay?'meal':'stairs'
      s.shot={in:final,out:final}
      const last=s.stay?(c.in==='soup'?'「你不是說，今天不煮了？」':a.in==='drawer'?'「那邊還有一雙，我自己拿就好。」':'「明天不用煮我的喔。」'):
        c.in==='pack'?'「盒子下次再拿回來。」':c.out==='stall'?'「妳的袋子。」':s.light?'「爸，燈等我下去再關。」':'「走到樓下再跟我說一聲。」'
      s.line={in:last,out:last}
      s.sound={in:s.stay?'她把充電器塞進袋裡，拉開椅子。':'她把充電器收好，往樓下走了。',out:s.stay?'充電器收好了。你們坐回原來的位子。':c.in==='pack'?'袋裡多了一盒菜，充電器塞在旁邊。':'你把充電器收進袋子，沿著樓梯往下走。'}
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
    return {phase:s.phase, name:!s.phase&&who==='in'?'晚飯':phases[s.phase]||'晚飯', role:who, shot:s.shot[who],
      text:s.line[who], sound:s.sound[who], lit:s.light||s.open, act:options(s,who)}
  }
  root.DoorScene={create,view,play,advance,auto,ready,other}
})(typeof window==='undefined'?module.exports:window)
