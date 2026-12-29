(() => {
'use strict'
const $ = key => document.getElementById(key)
const shell = $('player'), movie = $('film'), button = $('play'), group = $('transport')
const toggle = $('toggle'), rail = $('scrub'), mute = $('mute'), big = $('big')
const choice = $('cc'), screen = $('caption'), clock = $('clock')
const tracks = movie.textTracks, heading = document.documentElement
const en = () => heading.lang === 'en'
const say = (zh, english) => en() ? english : zh
const name = (el,label) => { el.setAttribute('aria-label', label); el.title=label }
const seconds = n => '0:' + String(Math.floor(n||0)).padStart(2,'0')
const drawings = {
 play:'M7 4L20 12L7 20Z', pause:'M6 4V20M17 4V20',
 repeat:'M4 10a8.3 8.3 0 1 1 1.5 8M4 4v6h6',
 sound:'M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19',
 silent:'M3 9H7L12 5V19L7 15H3ZM16 9L22 15M16 15L22 9',
 big:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',
 small:'M3 9H9V3M15 3V9H21M21 15H15V21M9 21V15H3'
}
function icon(el,key,title){
 const p=el.querySelector('path')
 p.setAttribute('d',drawings[key])
 p.setAttribute('stroke-width',key==='pause'?'4':'2')
 p.setAttribute('fill',key==='play'?'currentColor':'none')
 name(el,title)
}
let manual=false, selected=-1, started=false
function updateBar(){
 const t=movie.currentTime
 rail.max=movie.duration>0&&Number.isFinite(movie.duration)?movie.duration:30
 rail.value=t
 const label=seconds(t)+' / '+seconds(Number(rail.max))
 clock.textContent=label
 rail.setAttribute('aria-valuetext',label)
}
function redraw(){
 icon(toggle,movie.ended?'repeat':movie.paused?'play':'pause',movie.ended?say('重播','Replay'):movie.paused?say('播放','Play'):say('暫停','Pause'))
 icon(mute,movie.muted?'silent':'sound',movie.muted?say('開啟聲音','Unmute'):say('靜音','Mute'))
 icon(big,document.fullscreenElement?'small':'big',document.fullscreenElement?say('離開全螢幕','Exit full screen'):say('全螢幕','Full screen'))
 name(rail,say('播放進度','Seek'))
 name(button,movie.ended?say('重播短片','Replay film'):say('播放短片','Play film'))
 button.hidden=started||movie.ended
 updateBar()
}
function caption(){
 const i=selected
 const tr=tracks[i]
 const fault=i!==-1&&movie.querySelectorAll('track')[i].readyState===3
 $('captionFail').hidden=!fault
 screen.hidden=i===-1||fault
 screen.setAttribute('lang',i===1?'en-US':'zh-TW')
 if(!screen.hidden)screen.style.display='grid'
 const text=tr&&tr.activeCues?Array.from(tr.activeCues,cue=>cue.text).join('\n'):''
 if(screen.textContent!==text)screen.textContent=text
}
function downloadLabel(){
 const english=selected===1||(selected===-1&&en())
 const link=$('take')
 const file=english?'captions-en.vtt':'captions-zh.vtt'
 link.href=file
 link.download=file
 link.textContent=english?say('下載英文字幕','Download English captions'):say('下載繁中字幕','Download Chinese captions')
}
function languageTrack(i){
 selected=i
 for(let n=0;n<tracks.length;n++)tracks[n].mode=n===i?'hidden':'disabled'
 choice.value=String(i)
 downloadLabel()
 caption()
}
function languageChange(){
 if(!manual)languageTrack(en()?1:0)
 else downloadLabel()
 redraw()
}
function stopCustom(){
 movie.controls=true
 shell.classList.remove('enhanced')
 button.hidden=group.hidden=screen.hidden=$('cueSwitch').hidden=true
 $('failure').hidden=false
}
if(!tracks||tracks.length!==2||movie.error){
 movie.controls=true
 button.hidden=true
 if(movie.error)stopCustom()
 return
}
for(const el of movie.querySelectorAll('track')){
 el.track.addEventListener('cuechange',caption)
 el.addEventListener('load',caption)
 el.addEventListener('error',caption)
}
async function run(){
 if(movie.error)return stopCustom()
 if(movie.paused||movie.ended){
  if(movie.ended)movie.currentTime=0
  try{ await movie.play() }catch(e){ if(e.name!=='AbortError')stopCustom() }
 }else movie.pause()
}
choice.onchange=()=>{manual=true;languageTrack(Number(choice.value))}
movie.addEventListener('play',()=>{started=true;redraw()})
movie.addEventListener('error',stopCustom)
for(const event of ['pause','ended','loadedmetadata','volumechange'])movie.addEventListener(event,redraw)
for(const event of ['seeked','timeupdate'])movie.addEventListener(event,()=>{updateBar();caption()})
rail.oninput=()=>{const next=Number(rail.value);if(!started){started=true;button.hidden=true;movie.preload='metadata'} movie.currentTime=next;updateBar()}
rail.onkeydown=e=>{
 if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return
 e.preventDefault()
 rail.value=Number(rail.value)+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?5:1)
 rail.oninput()
}
toggle.onclick=run
button.onclick=()=>{toggle.focus({preventScroll:true});run()}
mute.onclick=()=>{movie.muted=!movie.muted}
movie.onclick=()=>{if(shell.classList.contains('enhanced'))run()}
big.hidden=!document.fullscreenEnabled||typeof shell.requestFullscreen!=='function'
big.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await shell.requestFullscreen()}catch{big.hidden=true}}
document.addEventListener('fullscreenchange',redraw)
new MutationObserver(languageChange).observe(heading,{attributes:true,attributeFilter:['lang']})
shell.classList.add('enhanced')
movie.controls=false
group.hidden=$('cueSwitch').hidden=false
languageChange()
})()
