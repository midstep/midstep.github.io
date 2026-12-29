'use strict'
const $=id=>document.getElementById(id)
const inputs=[...document.querySelectorAll('#inputs input,#inputs select')]
const labels=[...document.querySelectorAll('[data-en]')].map(el=>[el,el.textContent])
let en=new URLSearchParams(location.search).get('lang')==='en',demo=true
const t=(zh,english)=>en?english:zh
const write=(id,text)=>{$(id).textContent=text}
function line(id,tag,text,cls=''){
 const el=document.createElement(tag)
 el.textContent=text;el.className=cls;$(id).append(el)
 return el
}
const absolute=n=>n<0n?-n:n
const dec=n=>{
 const x=absolute(n),rem=String(x%100n).padStart(2,'0').replace(/0+$/,'')
 return (n<0n?'−':'')+(x/100n).toLocaleString('en-US')+(rem?'.'+rem:'')
}
function display(){
 const v=Object.fromEntries(inputs.map(el=>[el.id,el.type==='checkbox'?el.checked:el.value]))
 const money=v.currency==='other'?t('元','units'):v.currency
 const fmt=x=>money+' '+dec(x)
 const net=x=>{
  const a=absolute(x),c=(a+3000n)/6000n
  return a>0n&&a<6000n?'< '+money+' 0.01':fmt(c)
 }
 const duration=x=>dec(x)+t(' 分鐘',' min')
 const direct=v.mode==='quote',unit=direct?money:v.mode==='metric'?'cm':'in'
 const rateUnit={metric:t('公尺','metre'),inch:t('英吋','inch'),foot:t('英呎','foot')}[v.mode]
 write('mixLabel',direct?t('A 混排報價','A Mixed quote'):t('A 混排長度','A Mixed length'))
 write('sortLabel',direct?t('B 按單排報價','B By-order quote'):t('B 按單排長度','B By-order length'))
 write('rateLabel',direct?'':t('每'+rateUnit+'膜費','Film cost per '+rateUnit))
 $('quoteNote').hidden=!direct;$('rateRow').hidden=direct
 for(const el of document.querySelectorAll('.measure'))el.textContent=unit
 for(const el of document.querySelectorAll('.money'))el.textContent=money
 write('origin',demo?t('示例數字 · 每批估算','Example · Per batch'):t('自填數字 · 每批估算','Your inputs · Per batch'))
 $('timings').hidden=!v.timed
 const result=filmTime(v)
 const {left,right,premium,hour,low,high,state,saved,spread,extra}=result
 const box=document.querySelector('.result')
 box.dataset.state=state
 for(const k of ['verdict','payback','ledger','action'])$(k).replaceChildren()
 const bad=result.bad||[]
 for(const el of inputs)el.setAttribute('aria-invalid',String(bad.includes(el.id)))
 $('print').disabled=bad.length>0
 const sub=text=>line('verdict','p',text,'flag')
 const title=text=>line('verdict','h2',text)
 const row=(label,value)=>{
  const p=line('ledger','p','')
  for(const text of [label,value]){
   const s=document.createElement('span');s.textContent=text;p.append(s)
  }
 }
 if(state==='invalid'){
  sub(t('尚無法判斷','Not enough information'))
  title(t('先核對輸入','Check your inputs'))
  const keys=bad.map(id=>$(id).closest('label').firstElementChild.textContent)
  line('verdict','p',keys.join(t('、',', ')))
  line('action','p',t('標示欄位請填非負數，最多七位整數與兩位小數。膜長和單價必須大於零。','Enter non-negative numbers in the marked fields, up to seven digits and two decimals. Lengths and film rates must be positive.'))
  return
 }
 const netRange=(a,b)=>net(a)+(a===b?'':' – '+net(b))
 if(state==='order'||state==='mixed'){
  const good=state==='order'
  sub(good?t('B　按單排較省','B　By order costs less'):t('A　混排較省','A　Mixed costs less'))
  title(good?netRange(low,high):netRange(-high,-low))
  line('verdict','p',hour===0n?t('每批只比較膜費，工價為零。','Film cost only. Labour is valued at zero.'):t('每批估計優勢，含人工時間價值。','Estimated advantage per batch, including labour.'))
 }else if(state==='tie'){
  sub(t('成本相同','Equal cost'));title(t('兩種排法打平','The layouts tie'))
 }else if(state==='threshold'){
  sub(t('時間還沒量','No timing yet'));title(t('先看打平門檻','Find the break-even point'))
 }else{
  sub(t('估計範圍碰到打平點','The range includes break-even'))
  title(t('先計時，再決定','Time a batch first'))
  line('verdict','p',t('B 最差多花 '+net(-low)+'，最好省 '+net(high)+'。','B could cost '+net(-low)+' more or save '+net(high)+'.'))
 }
 if(hour===0n){
  line('payback','strong',t('工價為零，無法換算時間門檻。','A zero hourly rate gives no time threshold.'))
 }else if(premium===0n){
  line('payback','strong',t('膜費相同，時間一樣就打平。','Same film cost. Equal time breaks even.'))
 }else{
  const s=absolute(premium)*3600n
  const seconds=(s+hour/2n)/hour
  const approx=s%hour!==0n
  const m=seconds/60n,r=seconds%60n
  const str=seconds===0n?t('不到 1 秒','under 1 second'):(approx?t('約 ','about '):'')+(m?m.toLocaleString('en-US')+t(' 分 ',' min '):'')+(r?r+t(' 秒',' sec'):'')
  line('payback','small',premium>0n?t('B 每批要省下這麼久才打平','Time B must save per batch to break even'):t('B 的膜費較低，慢這麼久才打平','Extra time B can take before breaking even'))
  line('payback','strong',str.trim())
  if(approx)line('payback','small',t('時間顯示到秒，判斷用原值。','Time shown to the second. Comparison uses exact values.'))
 }
 row(t('A 混排膜費','A Mixed film'),fmt(left))
 row(t('B 按單排膜費','B By-order film'),fmt(right))
 if(!direct)row(t('B 膜長差','B length change'),(extra>0n?'+':'')+dec(extra)+' '+unit)
 row(premium<0n?t('B 少付膜費','B saves on film'):t('B 多付膜費','B extra film cost'),fmt(absolute(premium)))
 if(saved!=null){
  row(t('B 省時範圍','B time saved'),duration(saved-spread)+(spread?' – '+duration(saved+spread):''))
  const value=x=>(x<0n?'−':'')+net(x*hour)
  row(t('B 省下的人工價值','B labour savings'),value(saved-spread)+(spread?' – '+value(saved+spread):''))
  if(saved-spread<0n)line('ledger','small',t('負值代表按單排反而較慢、人工更貴。','Negative savings mean B takes more labour.'))
 }
 const hint=state==='tie'?t('費用一樣，按現場裁切動線選。','Choose the cutting workflow that fits your bench.'):
  hour===0n?t('只有時間確實不計成本時才用零。','Use zero only if time has no cost for this decision.'):
  state==='uncertain'||state==='threshold'?t('各試一次。從第一刀算到最後一份核對完，記下兩個總分鐘數。','Try each layout. Count person-minutes from the first cut to the final checked order.'):
  t('若印廠整卷或分段收費，改用兩筆整批報價核對。','For minimums or billing increments, check the result using two batch quotes.')
 line('action','p',hint)
}
function translate(){
 document.documentElement.lang=en?'en':'zh-Hant'
 document.title=t('分單划算嗎？ · 半步工作室','Is sorting by order worth it? · Midstep Studio')
 for(const [el,zh] of labels)el.textContent=en?el.dataset.en:zh
 write('language',t('EN','中文'))
 $('language').setAttribute('aria-label',t('English','切換至繁體中文'))
 const suffix=en?'?lang=en':''
 $('home').href='../'+suffix;$('catalogue').href='../works/'+suffix+'#work-003'
 display()
}
$('language').onclick=()=>{
 en=!en
 const u=new URL(location.href)
 if(en)u.searchParams.set('lang','en');else u.searchParams.delete('lang')
 history.replaceState(null,'',u.href);translate()
}
$('inputs').addEventListener('input',e=>{
 if(e.target.id==='mode')for(const id of ['mix','sort','rate'])$(id).value=''
 demo=false;display()
})
$('example').onclick=()=>{
 for(const el of inputs)if(el.tagName==='SELECT')el.selectedIndex=0
 else if(el.type==='checkbox')el.checked=true
 else el.value=el.defaultValue
 demo=true;display()
}
$('clear').onclick=()=>{
 for(const el of inputs)if(el.tagName==='INPUT'&&el.type!=='checkbox')el.value=''
 demo=false;display();$('mix').focus()
}
$('print').onclick=()=>window.print()
translate()
