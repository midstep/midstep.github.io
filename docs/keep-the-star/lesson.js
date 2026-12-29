(() => {
  'use strict'
  const byId=id=>document.getElementById(id)
  const movie=byId('film'),language=byId('language'),tracks=movie.textTracks
  const captions=[...document.querySelectorAll('[data-track]')]
  let en=new URLSearchParams(location.search).get('lang')==='en'
  const t=(zh,english)=>en?english:zh
  const messages={
    ok:['完成！白點已清除，金星還在。這張圖的像素與完成圖相同。','Done! The speck is gone and the star is intact. The pixels match the finished PNG.'],
    star:['小金星也被清掉了。回到原圖，點第 2 處改選「保留」，再下載一次。','The small star is missing. On the original, select spot 2, choose Keep and save a new copy.'],
    speck:['左翼上方還有白點。回到原圖，點第 1 處選「清除此處」，再下載一次。','The speck is still above the wing. On the original, select spot 1, choose Erase and save again.'],
    both:['白點還在，金星卻不見了。回到原圖，第 1 處清除，第 2 處保留，再下載副本。','The speck remains and the star is missing. On the original, erase spot 1 and keep spot 2, then save again.'],
    other:['像素與完成圖不同。請選從練習原圖直接存下的副本。','These pixels differ from the finished image. Choose the copy saved directly from the practice PNG.'],
    file:['只能核對本練習的 208 × 164 靜態 PNG 副本（1 MB 以內）。','Choose a 208 × 164 static PNG from this exercise, up to 1 MB.'],
    error:['無法核對。請改用深色背景，對照完成圖。','Could not compare the files. Check against the finished image on a dark background.'],
    wait:['正在比對…','Comparing…']
  }
  function status(key){
    byId('status').dataset.result=key
    byId('status').textContent=key?t(...messages[key]):''
  }
  // Keep captions clear of the controls. Hand the active VTT back to the
  // native renderer when the video leaves the inline page.
  let selected=-1
  const words=byId('words')
  function nativeView(){
    return document.fullscreenElement===movie||document.pictureInPictureElement===movie||movie.webkitDisplayingFullscreen
  }
  function drawWords(){
    const track=tracks[selected]
    const text=Array.from(track?.activeCues||[],cue=>cue.text.replaceAll('\n',' ')).join(' ')
    words.textContent=text
    words.hidden=track?.mode!=='hidden'||movie.ended||(!movie.currentTime&&movie.paused)
  }
  function reflect(){
    selected=[...tracks].findIndex(v=>v.mode==='showing')
    if(selected<0)selected=[...tracks].findIndex(v=>v.mode==='hidden')
    for(const button of captions)button.setAttribute('aria-pressed',String(Number(button.dataset.track)===selected))
    drawWords()
  }
  function show(which){
    for(let i=0;i<tracks.length;i++)tracks[i].mode=i===which?(nativeView()?'showing':'hidden'):'disabled'
    reflect()
  }
  function local(selector){
    const a=document.querySelector(selector),url=new URL(a.href)
    if(en)url.searchParams.set('lang','en')
    else url.searchParams.delete('lang')
    a.href=url.href
  }
  function setLanguage(){
    document.documentElement.lang=t('zh-Hant','en')
    document.title=t('留下那顆星 · 半步工作室','Keep the star · Midstep Studio')
    language.textContent=t('EN','中文')
    language.setAttribute('aria-label',t('English','切換至繁體中文'))
    movie.setAttribute('aria-label',t('留下那顆星','Keep the star'))
    byId('reference').alt=t('完成圖，左上方無白點，右翼旁仍有一顆小金星','Finished copy with a small gold star beside the right wing and no stray speck.')
    local('.brand');local('#catalogue')
    status(byId('status').dataset.result)
  }
  setLanguage()
  language.hidden=false
  language.onclick=()=>{
    en=!en
    setLanguage()
    const url=new URL(location.href)
    if(en)url.searchParams.set('lang','en')
    else url.searchParams.delete('lang')
    history.replaceState(null,'',url)
  }
  if(tracks?.length===2){
    byId('subs').hidden=false
    show(en?1:0)
    for(const track of tracks)track.addEventListener('cuechange',drawWords)
    for(const event of ['play','ended','seeked'])movie.addEventListener(event,drawWords)
    document.addEventListener('fullscreenchange',()=>show(selected))
    for(const event of ['enterpictureinpicture','leavepictureinpicture','webkitbeginfullscreen','webkitendfullscreen']){
      movie.addEventListener(event,()=>show(selected))
    }
    tracks.addEventListener('change',reflect)
    for(const b of captions)b.onclick=()=>show(Number(b.dataset.track))
    for(const tag of movie.querySelectorAll('track'))tag.addEventListener('error',()=>{
      byId('subs').hidden=true
    })
  }
  for(const jump of document.querySelectorAll('.jump')){
    jump.hidden=false
    jump.onclick=()=>{
      movie.currentTime=Number(jump.dataset.time)
      movie.focus({preventScroll:true})
      movie.scrollIntoView({block:'center'})
      movie.play().catch(()=>{})
    }
  }

  // Compare the browser's decoded pixels, not filenames, metadata or encoded bytes.
  function pixels(img){
    const canvas=document.createElement('canvas')
    canvas.width=208;canvas.height=164
    const ctx=canvas.getContext('2d')
    ctx.drawImage(img,0,0)
    return ctx.getImageData(0,0,208,164).data
  }
  function compare(a,b){
    let speck=false,star=false
    for(let i=0;i<b.length;i+=4){
      if(a[i]===b[i]&&a[i+1]===b[i+1]&&a[i+2]===b[i+2]&&a[i+3]===b[i+3])continue
      const x=i/4%208,y=Math.floor(i/4/208)
      if(x>=52&&x<60&&y>=27&&y<32&&a[i+3])speck=true
      else if(x>=169&&x<177&&y>=70&&y<80&&b[i+3]&&!a[i+3])star=true
      else return 'other'
    }
    return star?(speck?'both':'star'):(speck?'speck':'ok')
  }
  const file=byId('file'),choose=byId('choose'),ref=byId('reference')
  const signature=[137,80,78,71,13,10,26,10]
  function valid(bytes){
    const view=new DataView(bytes)
    if(view.byteLength<33||!signature.every((v,i)=>v===view.getUint8(i))||
       view.getUint32(16)!==208||view.getUint32(20)!==164)return false
    for(let i=8;i+12<=view.byteLength;i+=12+view.getUint32(i)){
      if(view.getUint32(i+4)===0x6163544c)return false // acTL
    }
    return true
  }
  if(window.File&&File.prototype.arrayBuffer&&ref.decode){
    choose.hidden=byId('local').hidden=false
    choose.onclick=()=>{status('');file.click()}
    file.onchange=async()=>{
      const f=file.files[0]
      file.value=''
      if(!f)return
      choose.disabled=true
      status('wait')
      let src
      try{
        if(f.size>1000000||!valid(await f.arrayBuffer()))return status('file')
        const img=new Image()
        img.src=src=URL.createObjectURL(new Blob([f],{type:'image/png'}))
        await Promise.all([ref.decode(),img.decode()])
        if([ref,img].some(item=>item.naturalWidth!==208||item.naturalHeight!==164))return status('error')
        status(compare(pixels(img),pixels(ref)))
      }catch{status('error')}
      finally{if(src)URL.revokeObjectURL(src);choose.disabled=false}
    }
  }
})()
