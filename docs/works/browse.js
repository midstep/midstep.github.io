(() => {
  'use strict'
  const byId = id => document.getElementById(id)
  const language=byId('language')
  const entries=[...document.querySelectorAll('.entry')]
  const archive=!!byId('entries')
  const pageSize=12
  const params=()=>new URLSearchParams(location.search)
  const fields=['q','year','kind','stage']
  let english=false, page=1
  const t=(zh,en)=>english?en:zh
  const normal=s=>s.normalize('NFKC').toLowerCase().trim()
  const searchable=entries.map(el=>normal([el.id,el.textContent,el.querySelector('time').dateTime].join(' ')))
  function setLanguage(en){
    english=en
    document.documentElement.lang=t('zh-Hant','en')
    document.title=archive?t('作品目錄 · 半步工作室','Work index · Midstep Studio'):t('半步工作室 · Midstep Studio','Midstep Studio · 半步工作室')
    language.textContent=t('EN','中文')
    language.setAttribute('aria-label',t('English','切換至繁體中文'))
    for(const a of document.querySelectorAll('a.local')){
      const target=new URL(a.href)
      if(location.protocol==='file:'&&target.pathname.endsWith('/'))target.pathname+='index.html'
      if(en)target.searchParams.set('lang','en')
      else target.searchParams.delete('lang')
      a.href=target.href
    }
    if(!archive)return
    byId('q').placeholder=t('名稱、編號或關鍵字','Name, number or keyword')
    for(const key of fields.slice(1)){
      const filter=byId(key), value=filter.value
      const values=new Map()
      for(const entry of entries){
        const v=entry.dataset[key]
        const spans=entry.querySelectorAll('.type span')
        values.set(v,key==='year'||!en?v:spans[key==='kind'?1:3].textContent)
      }
      filter.replaceChildren(new Option(t('全部','All'),''))
      for (const [v,label] of values)filter.add(new Option(label,v))
      byId(key+'-label').hidden=values.size<2
      if(values.has(value))filter.value=value
    }
  }
  function write(clearHash=true){
    const u=new URL(location.href)
    if(english)u.searchParams.set('lang','en')
    else u.searchParams.delete('lang')
    if(archive){
      for(const k of fields){
        const value=byId(k).value
        if(value)u.searchParams.set(k,value)
        else u.searchParams.delete(k)
      }
      if(page>1)u.searchParams.set('p',page)
      else u.searchParams.delete('p')
      if(clearHash)u.hash=''
    }
    if(u.href!==location.href)history.replaceState(null,'',u.href)
  }
  function render(){
    const words=normal(byId('q').value).split(/\s+/).filter(Boolean)
    const filtered=entries.filter((el,i)=>fields.slice(1).every(k=>!byId(k).value||byId(k).value===el.dataset[k])
      &&words.every(word=>searchable[i].includes(word)))
    const count=Math.max(1,Math.ceil(filtered.length/pageSize))
    page=Math.max(1,Math.min(page,count))
    const visible=new Set(filtered.slice((page-1)*pageSize,page*pageSize))
    for(const el of entries)el.hidden=!visible.has(el)
    byId('result').textContent=t('共 '+filtered.length+' 件',filtered.length+(filtered.length===1?' work':' works'))
    byId('filters').hidden=byId('result').hidden=entries.length<=6&&!fields.some(k=>byId(k).value)
    byId('empty').hidden=filtered.length>0
    byId('pages').hidden=count<=1
    byId('count').textContent=page+' / '+count
    byId('prev').disabled=page===1
    byId('next').disabled=page===count
  }
  function jump(){
    const target=byId(location.hash.slice(1))
    if(!target||!entries.includes(target))return
    if(target.hidden){
      for(const k of fields)byId(k).value=''
      page=Math.floor(entries.indexOf(target)/pageSize)+1
      render()
      write(false)
    }
    target.scrollIntoView({block:'center'})
  }
  function restore(){
    const p=params()
    setLanguage(p.get('lang')==='en')
    if(!archive)return
    for(const key of fields){
      const el=byId(key)
      el.value=(p.get(key)||'').slice(0,120)
      if(el.selectedIndex===-1)el.value=''
    }
    page=Math.trunc(Number(p.get('p'))||1)
    render()
    jump()
  }
  if(archive){
    function refresh(){page=1;render();write()}
    for(const key of fields)byId(key).addEventListener(key==='q'?'input':'change',refresh)
    byId('clear').onclick=()=>{
      for(const k of fields)byId(k).value=''
      refresh()
      if(!byId('filters').hidden)byId('q').focus()
    }
    for(const [id,step] of [['prev',-1],['next',1]])byId(id).onclick=()=>{
      page+=step; render();write()
      byId('result').scrollIntoView({block:'start'})
      const link=byId('entries').querySelector('.entry:not([hidden]) h2 a')
      if(link)link.focus({preventScroll:true})
    }
    window.addEventListener('hashchange',jump)
  }else{
    const slide=byId('move')
    const update=()=>{
      const fraction=Number(slide.value)/100
      // Pin the resting corner and move the far end of the cast shadow.
      byId('shadow').setAttribute('transform','translate(85 189) matrix(1 '+(fraction*.34)+' 0 1 0 3) translate(-85 -189)')
    }
    slide.addEventListener('input',update)
    update()
    slide.closest('figcaption').style.visibility='visible'
  }
  language.onclick=()=>{
    setLanguage(!english)
    if(archive)render()
    write(false)
  }
  window.addEventListener('popstate',restore)
  restore()
  language.hidden=false
})()
