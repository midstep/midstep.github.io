'use strict'
const $=id=>document.getElementById(id)
const labels=[...document.querySelectorAll('[data-en]')].map(el=>[el,el.textContent])
let en=new URL(location.href).searchParams.get('lang')==='en'
let stage=0,pick=-1
const t=(zh,english)=>en?english:zh
const scene=[
 ['A','06:10',[
 ['我在廚房擲了三回骰子，照例替今天第一條出爐的麵包取了個三位數暗號，五、二、六。','I rolled a die three times in the kitchen for today’s three-digit bread password. Five, two, six.'],
 ['我沒唸出來，把數字寫在紙袋內側，封好袋口。','Without saying it aloud, I wrote it inside the paper bag and sealed it.']]],
 ['B','06:12',[
 ['我在店門口接過密封的紙袋。','I took the sealed bag at the door.'],
 ['還沒拆，我就把今天的暗號五二六寫在掌心。','Before opening it, I wrote today’s password, 526, on my palm.'],
 ['貓湊過來聞，以為那是早餐。','The cat came to sniff it, hoping for breakfast.']]],
 ['B','06:15',[
 ['我第一次撕開袋口。','I tore the bag open for the first time.'],
 ['裡頭除了暗號，還有一行小字。「給貓的在另一袋。」','Under the password was a little note. “The cat’s is in the other bag.”']]]]
const notes=[
 ['A 親手擲骰子，當然知道結果。你也讀到了，但 B 在場嗎？','A rolled the die, so A knows the result. You read it too. Was B there?'],
 ['這句封住了兩條路。A 沒有說出口，數字又寫在袋內。它交代了限制，還沒有人越過限制。','This closes two routes. A never says the digits, and the writing is inside the bag. Nobody has crossed the line yet.'],
 ['B 能摸到紙袋，也能知道袋口封著。光是接過來，還讀不到裡面的字。','B can feel the bag and see that it is sealed. Taking hold of it reveals nothing about the writing inside.'],
 ['06:10，A 和讀者都知道五二六。06:12，B 卻把它當作已知的暗號寫下。猜中有可能，但正文沒交代那是猜測。','At 06:10 A knows 526, and so do you. At 06:12 B writes it down as a known password. A lucky guess is possible, but the line never calls it a guess.'],
 ['貓聞得到麵包，B 也看得到貓湊過來。早餐是個猜想，沒有人靠氣味讀出數字。','The cat smells bread. B can see it sniff. Breakfast is a guess, and nobody reads digits by smell.'],
 ['「第一次」是線索。B 此刻才開袋，回頭找找，在這之前 B 做過什麼？','“For the first time” is a clue. B opens the bag now. Look back at what B did before this.'],
 ['這時袋口已開，B 可以讀出那行字了。這句能成立，往前再讀一段。','The bag is open now. B can read the note. This line works. Go back one passage.']]
const evidence=[
 ['這是數字出現的時刻。A 見證了擲骰子，B 沒有。','The digits come into existence here. A witnesses the roll. B does not.'],
 ['A 把字藏進紙袋，B 還沒拿到它。','A hides the writing inside the bag. B does not even have it yet.'],
 ['B 拿到了裝消息的東西。注意「密封」兩字。','B has the container. Notice the word “sealed.”'],
 ['這是 B 已經用到暗號的證據。還缺的是 B 靠什麼得知。','This shows B using the password. What would let B find it out?'],
 ['貓的反應只給了氣味的線索，沒有讓 B 看到紙袋內側。','A sniff is evidence of a smell. It gives B no view of the inside.'],
 ['06:15，B 第一次拆封，終於有機會看見。下一句提到袋裡的小字，證明 B 確實看了。','At 06:15 B breaks the seal for the first time. Now B can look. The next line about the note confirms that B did.'],
 ['這句證明 B 已看見暗號。再往前一句，找出哪個動作讓 B 第一次有機會看到。','This confirms that B has seen the password. Go back one line to the action that first made it visible.']]
const fixes=[
 ['我撕開袋口，把暗號抄在掌心。','I tore open the bag and copied the password onto my palm.'],
 ['我在掌心畫了三個空格，等一下好抄暗號。','I drew three blanks on my palm, ready to copy the password.']]
const tasks=[
 ['哪一句用到了還沒得到的消息？','Which line uses information too soon?'],
 ['哪個動作第一次讓 B 有機會看見暗號？','Which action first lets B see the password?'],
 ['只改一句，讓結尾還能成立。','Change one line and keep the ending.'],
 ['再讀一次。這次，消息跟得上人了嗎？','Read it again. Does the timing work now?']]
const idx=[3,5,1]
const node=(tag,txt,cls='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=txt;return e}
function render(){
 const done=stage===3,repair=stage===2,correct=pick===idx[stage]
 $('step').textContent=done?t('改稿後','REVISED'):t('第 '+(stage+1)+' 步　／　共 3 步','STEP '+(stage+1)+' OF 3')
 $('question').textContent=t(...tasks[stage])
 $('instruction').textContent=done?t('看 B 的掌心，再看貓。','Look at B’s palm, then watch the cat.'):repair?t('在 06:12 選一種寫法，對照下段的「第一次」。','Try a version at 06:12. Check it against “for the first time” in the next passage.'):t('點選正文中的一句話。','Choose a line in the story.')
 const story=$('story');story.replaceChildren()
 let i=0
 for(const [who,when,lines] of scene){
  const part=node('section','','passage'),title=node('h3','')
  title.append(node('b',who),node('time',when));part.append(title)
  const para=node('div','','lines')
  for(const line of lines){
   const id=i++
   if(repair&&id===3){
    const choices=node('div','','choices')
    choices.append(node('s',t(...line)))
    fixes.forEach((pair,k)=>choices.append(choice(k,t(...pair))))
    para.append(choices)
   }else if(done||repair)para.append(node('span',t(...(done&&id===3?fixes[1]:line))+(en?' ':''),id===3?'newLine':''))
   else para.append(choice(id,t(...line)))
  }
  part.append(para);story.append(part)
 }
 const notesBox=$('notes')
 notesBox.replaceChildren()
 if(done){
  notesBox.append(node('h3',t('把這招帶回你的稿子','Try this in your own draft')))
  for(const pair of [['圈出一句非得知道祕密才能說的話。','Circle a line that depends on a secret.'],['往前找，這人何時親眼看見、聽見，或只能猜？','Work back. When could this person see or hear it? Could they only guess?'],['把兩個時刻排在一起。改完後，回頭查下一次「第一次」。','Compare the two moments. After editing, check the next “first time.”']])notesBox.append(node('p',t(...pair),'method'))
 }else{
  notesBox.append(node('h3',pick<0?t('頁邊筆記','In the margin'):correct?t('接上了','That connects'):t('再對照一下','Take another look')))
  const message=pick<0?t('選好後，這裡會說明那一刻誰看見了什麼。','Choose a line to see who could know what at that moment.'):
   repair?correct?t('空格讓 B 有事可做，卻不必先知道數字。貓還是會湊過來，最後也仍是第一次開袋。','The blanks give B something to do without knowing the digits. The cat can still sniff, and the bag stays sealed until the last passage.'):t('B 現在知道數字了。可是袋子已經拆過，三分鐘後怎麼又是第一次？','B now has the digits. But if the seal is already broken, how can B open it for the first time three minutes later?'):t(...(stage?evidence:notes)[pick])
  notesBox.append(node('p',message))
 }
 const next=$('next')
 next.hidden=done||!correct
 next.textContent=t(...[['再找一處證據 →','Find the evidence →'],['試改一句 →','Try an edit →'],['讀修改版 →','Read the revision →']][Math.min(2,stage)])
 $('reset').hidden=stage===0&&pick<0
 $('margin').classList.toggle('answered',pick>=0||done)
}
function choice(i,txt){
 const b=node('button',txt,'line')
 b.type='button';b.dataset.line=i;b.setAttribute('aria-pressed',String(i===pick))
 b.onclick=()=>{
  pick=i;render()
  const selected=document.querySelector('[data-line="'+i+'"]')
  selected.focus({preventScroll:true})
  if(innerWidth<781||$('margin').getBoundingClientRect().bottom>innerHeight)$('margin').scrollIntoView({block:'nearest'})
 }
 return b
}
function move(n){
 stage=n;pick=-1;render()
 $('question').focus({preventScroll:true})
 $('exercise').scrollIntoView({block:'start'})
}
$('next').onclick=()=>move(stage+1)
$('reset').onclick=()=>move(0)
function translate(){
 document.documentElement.lang=en?'en':'zh-Hant'
 for(const [el,zh] of labels)el.textContent=en?el.dataset.en:zh
 document.title=t('麵包店的暗號','The Bakery Password')+' · Midstep'
 $('language').textContent=t('EN','繁中')
 $('language').setAttribute('aria-label',t('English','切換至繁體中文'))
 const suffix=en?'?lang=en':''
 $('home').href='../'+suffix
 $('catalogue').href='../works/'+suffix+'#work-005'
 $('a4').href='sample-'+t('zh','en')+'-A4.pdf'
 $('letter').href='sample-'+t('zh','en')+'-Letter.pdf'
 render()
}
$('language').onclick=()=>{
 en=!en;const u=new URL(location.href)
 if(en)u.searchParams.set('lang','en');else u.searchParams.delete('lang')
 try{history.replaceState(null,'',u)}catch{}
 translate()
}
translate()
