// Run with Node 20+ from the repository root. Content lives in catalog.json
// and article.json. Authored interactive pieces stay independent of the index.
import { readFileSync as read, writeFileSync as write, mkdirSync, existsSync, readdirSync, lstatSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
const here=dirname(fileURLToPath(import.meta.url)), docs=join(here,'docs')
const data=f=>JSON.parse(read(join(here,f),'utf8'))
const catalog=data('catalog.json'), {studio,works}=catalog
const sections=['works','lab','journal']
if(catalog.areas.length!==sections.length || sections.some(k=>!Array.isArray(catalog[k]) || catalog.areas.filter(a=>a.slug===k).length!==1))throw Error('Check area definitions')
const areas=catalog.areas.filter(a=>catalog[a.slug].length)
const items=new Map()
const assets=new Set(['.nojekyll','mark.svg','bird.png','studio.css','media/atelier.webp','media/cloth.webp','media/share.jpg'])
for(const area of areas){
  for(const item of catalog[area.slug]){
    const {slug,article,art}=item
    if(typeof slug!=='string'||!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)||['studio','en','works','lab','journal'].includes(slug))throw Error('Invalid slug: '+slug)
    const route=(area.slug==='works'?'':area.slug+'/')+slug+'/'
    if(items.has(route))throw Error('Duplicate route: '+route)
    if(art){
      if(!/^[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(art))throw Error('Invalid image: '+art)
      assets.add('media/'+art)
    }
    for(const asset of item.assets??[])assets.add(asset)
    if(article){
      if(!/^[a-z0-9-]+\.json$/.test(article))throw Error('Invalid article: '+article)
      item.body=data(article)
    }
    for(const locale of ['zh','en']){
      const fields=item[locale]
      if(!Array.isArray(fields)||fields.length!==6||fields.some(x=>typeof x!=='string')||
        [0,1,2,4].some(i=>!fields[i].trim()))throw Error('Invalid fields: '+route+' '+locale)
      if(article){
        const post=item.body[locale]
        if(!post?.title?.trim()||!post.lead?.trim()||!post.sections?.length)throw Error('Incomplete article: '+route+' '+locale)
        fields[0]=post.title
        fields[2]=post.lead
      }
    }
    if(item.featured!==undefined && (!Number.isSafeInteger(item.featured)||item.featured<1))throw Error('Check selection order: '+route)
    if(article&&item.experiment)throw Error('Choose one page format: '+route)
    if(item.experiment&&item.experiment!=='waves')throw Error('Unknown experiment: '+route)
    items.set(route,{...item,area,route})
  }
}
const has=route=>items.has(route)
const recent=[...items.values()].filter(item=>item.featured).sort((a,b)=>a.featured-b.featured)
const domain=existsSync(join(docs,'CNAME'))?read(join(docs,'CNAME'),'utf8').trim():'midstep.github.io'
if(!['midstep.github.io','midstep.tw'].includes(domain))throw Error('Check the host')
const base='https://'+domain+'/', git='https://github.com/midstep', repo=git+'/midstep.github.io'
const contact=git+'/.github/issues'
const checking=process.argv.includes('--check')
const entries=new Map()
if(existsSync(join(docs,'CNAME')))assets.add('CNAME')
for(const path of assets){
  if(path.split('/').some(p=>!p||p==='.'||p==='..')||path.includes('\\')||path.includes(':')||path.toLowerCase().endsWith('.html'))throw Error('Invalid asset: '+path)
  if(!lstatSync(join(docs,path)).isFile())throw Error('Missing asset: '+path)
}
function output(path,html){
  if(entries.has(path))throw Error('Duplicate path: '+path)
  const value=html.trim().replace(/[ \t]+$/gm,'')+'\n'
  entries.set(path,value)
}
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const arrow='<svg class="arrow" viewBox="0 0 29 18" width="27" height="17" fill="none" stroke="currentColor" stroke-width="1.55" aria-hidden="true"><path d="M1 9H26m-7-7 7 7-7 7"/></svg>'
const outbound='<svg viewBox="0 0 15 15" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 13 13 2M3 2h10v10"/></svg>'
const bird='<path fill-rule="evenodd" fill="currentColor" d="M54 79H63L50 100H62V106H37Z M76 77L93 95L107 89L110 95L91 103L69 82Z M29 23L66 14C77 -4 105 0 104 23L102 44Q100 83 63 86C49 87 38 82 31 74L0 79L34 49Q45 40 70 39L77 29ZM28 65Q44 45 81 46Q56 64 28 65ZM76 18a5 5 0 1 0 10 0a5 5 0 1 0 -10 0Z"/>'
const symbol='<svg width="46" height="46" viewBox="0 0 110 110" aria-hidden="true">'+bird+'</svg>'
const spot=[
  '<path fill="#164d52" d="M8 17l26 5v31L8 46zm29 5 26-7v31l-26 7z"/><path fill="#faf5e9" d="M12 7q13 0 22 9v32q-8-9-22-9zm25 9q11-8 22-9v31q-13 2-22 10z"/><path d="M12 7q13 0 22 9v32q-8-9-22-9zm25 9q11-8 22-9v31q-13 2-22 10z" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="49" cy="21" r="5.5" fill="#d44922"/><path d="M15 30q10 0 16 7M15 34q6 0 10 3" fill="none" stroke="#348180" stroke-width="2"/>',
  '<path fill="#cf411d" d="M27 22c0-5 8-13 8-19 0 6 8 14 8 19a8 8 0 0 1-16 0"/><g fill="none" stroke="#15505b" stroke-width="1.8"><ellipse cx="35" cy="38" rx="12" ry="3"/><ellipse cx="35" cy="38" rx="23" ry="7"/><path d="M13 30C-7 37 2 50 35 50s44-13 20-20"/></g>',
  '<path d="m10 17 33-7 9 35-35 8Z" fill="#659c90"/><path d="M7 8h37v38H7z" fill="#fbf5e7" stroke="currentColor" stroke-width="1.6"/><path d="M13 17h22M13 23h18M13 30h10M13 37h10" stroke="#38656c" stroke-width="1.8"/><path d="M31 33 55 5l7 6-24 28z" fill="#d94920"/><path d="m30 34 7 6-11 4zM57 3l3-3 7 6-3 4z" fill="currentColor"/>'
].map(s=>'<svg class="spot" viewBox="0 0 70 58" width="72" height="60" aria-hidden="true">'+s+'</svg>')
const coreRoutes=['','studio/',...areas.map(a=>a.slug+'/'),
  ...[...items.values()].filter(a=>a.body||a.experiment).map(a=>a.route)]
for(const locale of ['zh','en']){
  const en=locale==='en', L=(z,e)=>en?e:z
  const prefix=en?'en/':'', alt=en?'':'en/', brand=studio[locale]
  const nav=[['studio/',L('關於半步','Studio')],...areas.map(a=>[a.slug+'/',a[locale][0]])]
  function seo(route,title,summary,image){
    return `<title>${esc(title)}</title>
  <meta name="description" content="${esc(summary)}">
  <link rel="canonical" href="${base+prefix+route}">
  <link rel="alternate" hreflang="zh-Hant" href="${base+route}">
  <link rel="alternate" hreflang="en" href="${base+'en/'+route}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(summary)}">
  <meta property="og:url" content="${base+prefix+route}">
  <meta property="og:image" content="${base+image}">
  <meta name="twitter:card" content="summary_large_image">`
  }
  for(const route of coreRoutes){
    const home=route==='', level=(prefix+route).split('/').length-1
    const root='../'.repeat(level)||'./', to=s=>root+prefix+s
    const picture=(asset,alt='',attr='')=>`<img src="${root}media/${asset}" alt="${esc(alt)}" ${attr}>`
    const text=(p)=>'<p>'+esc(p)+'</p>'
    const link=(url,txt,css='more')=>`<a class="${css}" href="${url}">${esc(txt)}${url.startsWith('https:')?outbound:arrow}</a>`
    const title=(h,slot)=>`<div class="heading"><span class="rubric">${slot}</span><h1>${esc(h)}</h1></div>`
    const desk=picture('atelier.webp',L('窗前的繪本、畫筆與錄音機，窗外是山與海。','An open sketchbook, brushes and a recorder at a window overlooking the coast.'),'width="1536" height="1024" fetchpriority="high"')
    const related=(a,css)=>a.related&&has(a.related.route)?link(to(a.related.route),a.related[locale],css):''
    const reel=a=>{
      const area=a.area.slug
      const [name,kind,blurb,use,open,medium]=a[locale]
      const url=to(a.route)
      if(area!=='works'&&a.art&&!use&&!medium&&(a.body||a.experiment)&&(!a.related||a.body)){
        return `<article class="piece"><a class="picture" href="${url}" aria-hidden="true" tabindex="-1">${picture(a.art)}</a>
        <div class="details"><p class="type">${esc(kind)}</p><h2>${esc(name)}</h2>${text(blurb)}${link(url,open,'primary')}</div></article>`
      }
      const art=a.art?`<a href="${url}" class="picture" tabindex="-1" aria-hidden="true">${picture(a.art)}</a>`:''
      return `<article class="piece"${a.art?'':' style="grid-template-columns:1fr"'}>${art}<div class="details">
      <p class="type">${esc(kind)}</p><h2>${esc(name)}</h2><p>${esc(blurb)}</p>${use?text(use):''}
      ${medium?`<p class="small">${esc(medium)}</p>`:''}
      <div class="choices">${link(url,open,'primary')}${related(a)}</div></div></article>`
    }
    let main,desc=brand.lead,heading=brand.name,card='media/share.jpg',scripts=''
    if(home){
      main=`<div class="welcome"><div class="opening">
      <p class="overtitle">${brand.caption}</p><h1>${brand.name}</h1>
      <p class="lead">${esc(brand.lead)}</p>
      <div class="choices">${link(to('studio/'),L('認識半步','About the studio'),'primary')}${works.length?link(to('works/'),L('看作品','View our work')):''}</div>
      </div><div class="print">${desk}</div></div>
      ${areas.length?`<div class="sections">${areas.map(a=>`<a href="${to(a.slug+'/')}">${spot[catalog.areas.indexOf(a)]}<div><h2>${esc(a[locale][1])}${arrow}</h2><p>${esc(a[locale][2])}</p></div></a>`).join('')}</div>`:''}
      ${recent.length?`<section class="contents"><div class="sectionHead"><h2>${L('選讀','Selections')}</h2></div>
      <div class="recent">${recent.slice(0,4).map(a=>`<a href="${to(a.route)}"><span class="type">${esc(a.area.slug==='works'?L('作品','Work'):a.area[locale][0])}</span><strong>${esc(a[locale][0])}</strong><span class="small">${esc(a.experiment==='waves'?L('互動實驗','Experiment'):a[locale][1])}</span>${arrow}</a>`).join('')}</div></section>`:''}`
    }else if(route==='studio/'){
      heading=L('關於半步','About the studio')
      const birds=['M54 79H63L50 100H62V106H37Z M72 80H80L81 100H94V106H73Z',null,null].map((feet,i)=>{
        let mark=feet?bird.replace('M54 79H63L50 100H62V106H37Z M76 77L93 95L107 89L110 95L91 103L69 82Z',feet):bird
        if(i===2)mark+='<path d="M88 90L93 95L107 89L110 95L91 103L84 96Z" fill="#e84918"/>'
        return '<svg viewBox="-9 -9 128 128" aria-hidden="true">'+mark+'</svg>'
      })
      main=`<div class="about">${title(heading,L('Studio','半步工作室'))}<p class="intro">${esc(brand.lead)}</p>
      <section class="prose two"><div><h2>${L('兩塊布','Two pieces of cloth')}</h2>${text(brand.intro)+brand.origin.map(text).join('')}</div><div class="print">${picture('cloth.webp',L('兩塊布，一塊攤平，一塊提起一角。','Two pieces of cloth, one flat, one lifted by a corner.'),'width="1536" height="1024"')}</div></section>
      <section class="prose practice"><h2>${esc(brand.purpose)}</h2><div>${brand.how.map(text).join('')}</div></section>
      <section class="prose two reverse"><div><h2>${L('抬起的那隻腳','One foot in the air')}</h2>${brand.mark.map(text).join('')}${has('shore/')?link(to('shore/'),L('去看水岸','Visit the shore')):''}</div><figure><div class="birds" role="img" aria-label="${L('比較站定、抬腳、鞋尖染橙的三種圖記，中間是半步定稿。','Three studies of the mark. Standing, midstep, and a vermilion toe.')}">${birds.join('')}</div><figcaption>${L('圖記試樣　／　中間是採用的版本','Studies for the studio mark. We kept the centre one.')}</figcaption></figure></section>
      <section id="contact" class="prose contact"><h2>${L('聯絡半步','Get in touch')}</h2>${text(brand.foot)}${link(contact,L('公開留言','Public messages'))}<p class="small">${esc(brand.credits)}</p></section></div>`
    }else if(!has(route)){
      const area=areas.find(a=>a.slug+'/'===route)
      const list=[...items.values()].filter(a=>a.area===area)
      const waves=list.find(a=>a.experiment==='waves')
      heading=area[locale][area.slug==='journal'&&!en?1:0]
      desc=area[locale][3]??(list.length===1?list[0][locale][2]:area[locale][2])
      const cards=list.map(reel).join('')
      main=title(heading,L(area.en[0],area.zh[0]))+(area.slug==='works'?`<div class="collection">${cards}</div>`:cards)
      if(waves&&has('shore/'))main+=`<section class="contact prose"><h2>${L('程式與原件','Code and materials')}</h2>${text(L('在 GitHub 可以讀到這個實驗怎麼計算波峰的位置，也可以對照作品裡的倒影如何逐點移動。','On GitHub, compare the code that locates a wave crest with the code that moves each point of the reflection.'))}<div class="choices">${link(repo+'/blob/main/docs/wave.js',L('實驗程式','Experiment'))}${link(repo+'/blob/main/docs/shore/estuary.js',L('水岸程式','Shore'))}</div></section>`
    }else if(items.get(route).body){
      const a=items.get(route), post=a.body[locale]
      heading=post.title;desc=post.lead
      if(a.art)card='media/'+a.art
      const section=a.area[locale][0]
      main=`<article class="essay">${title(heading,esc(section+L('　／　','　/　')+a[locale][1]))}
      <p class="intro">${esc(desc)}</p>
      ${a.art?picture(a.art,a.alt?.[locale]):''}
      <div class="prose">${post.sections.map(s=>'<h2>'+esc(s.title)+'</h2>'+s.paragraphs.map(text).join('')).join('')}
      <div class="choices">${related(a,'primary')}${link(to(a.area.slug+'/'),a.area.slug==='journal'?L('所有手記','All notes'):section)}</div></div></article>`
    }else{
      heading=items.get(route)[locale][0]
      desc=L('水面上的圓，從岸邊看過去成了扁扁的橢圓。畫面上同樣遠的兩個點，哪個先碰到波峰？','A circle on the water looks like an ellipse from the bank. Two points are equally far from the splash on screen. Which one gets wet first?')
      card='media/shore.webp';scripts='<script defer src="'+root+'wave.js"></script>'
      main=`<article class="essay experiment">${title(heading,L('研究　／　互動圖解','Lab　/　Interactive study'))}
        <p class="intro">${esc(desc)}</p>
        <div data-wave><noscript>${L('請啟用 JavaScript 操作下圖。','Enable JavaScript to try this diagram.')}</noscript></div>
        <div class="prose">
        <h2>${L('讓兩點同時碰到波峰','Make it a tie')}</h2>
        ${text(L('按下重播。橘線是最前面那一道波峰。水平方向，波峰每秒走 0.61 個鳥身寬。順著畫面往下，只走這個距離的 23%。初始位置的 A 和 B 都離落點 0.40 個鳥身寬，A 在第 0.66 秒變色，B 卻要等到第 2.85 秒。','Press Replay. The orange line marks the leading crest. Horizontally it travels 0.61 bird widths per second. Vertically it travels only 23% as far. A and B both start 0.40 bird widths from the splash, so A lights up at 0.66 seconds and B at 2.85.'))}
        ${text(L('把高度和寬度的比值拉到 1，兩點會同時變色。保持這個比例，把落點向下挪一點，換 B 先到。','Set the height-to-width ratio to 1. The points now light up together. Move the splash down a little to give B the lead.'))}
        <h2>${L('把畫面裡的距離換回水面的距離','From screen space to water')}</h2>
        ${text(L('先把垂直距離除以高度比例，恢復原來的長度。把它和水平距離當成直角三角形的兩股，斜邊長就是波峰要走的距離。程式用鳥身寬作為長度單位。','Divide the vertical distance by the height ratio. It now forms a right triangle with the horizontal distance. The hypotenuse is how far the crest must travel, in bird widths.'))}
        <pre><code>distance = Math.hypot(dx, dy / ratio)
time = distance / 0.61</code></pre>
        ${text(L('這裡只追第一道波峰的中心線。《水岸》的倒影在波峰前後會漸漸扭動，5.8 秒後整圈波紋消失。有些點，這一圈水波永遠到不了。','The diagram tracks the centre of the first crest. In Shore, the reflection bends a little ahead of and behind that line. Each ripple fades after 5.8 seconds. Some points stay out of reach.'))}
        <div class="choices">${has('shore/')?link(to('shore/'),L('試試《水岸》','Open Shore'),'primary'):''}${link(repo+'/blob/main/docs/wave.js',L('讀原始碼','Source code'))}</div></div></article>`
    }
    const altRoute=root+alt+route
    const header=`<header class="mast"><div class="wrap bar">
      <a class="brand" href="${to('')}"><img src="${root}mark.svg" width="547" height="128" alt="${L('半步 Midstep 首頁','Midstep home')}"></a>
      <nav aria-label="${L('主要導覽','Main navigation')}">${nav.map(([url,label])=>`<a href="${to(url)}"${route.startsWith(url)?' aria-current="page"':''}>${label}</a>`).join('')}</nav>
      <div class="utils"><a class="code" href="${git}">GitHub ${outbound}</a><a class="locale" lang="${L('en','zh-Hant')}" href="${altRoute}" aria-label="${L('English','繁體中文')}">${L('EN','中文')}</a></div>
    </div></header>`
    const footer=`<footer><div class="wrap foot"><a class="home" href="${to('')}">${symbol}<span>${brand.name}</span></a>
      <div class="utility"><a href="${to('studio/#contact')}">${L('聯絡','Contact')}</a><a href="${git}">GitHub ${outbound}</a><a href="${contact}">${L('公開留言','Public messages')} ${outbound}</a></div>
      <small>© Midstep Studio</small></div></footer>`
    const lang=L('zh-Hant','en')
    output(prefix+route+'index.html',`<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  ${seo(route,home?brand.name+' · '+brand.caption:heading+' · '+brand.name,desc,card)}
  <meta name="theme-color" content="#faf5eb">
  <link rel="icon" href="${root}bird.png">
  <link rel="stylesheet" href="${root}studio.css">
  ${scripts}
</head>
<body>
  <a href="#main" class="skip">${L('跳到內容','Skip to content')}</a>${header}
  <main id="main" class="wrap ${home?'landing':'inner'}">${main}</main>
  ${footer}
</body>
</html>`)
  }
  for(const item of items.values()){
    if(item.body||item.experiment)continue
    const route=item.route, path=prefix+route+'index.html'
    const view=read(join(here,'pages',prefix+route.slice(0,-1)+'.html'),'utf8').trim()
    const [t,,description]=item[locale]
    const alternate='../'.repeat((prefix+route).split('/').length-1)+alt+route
    const control=`<a class="flip" href="${alternate}" lang="${L('en','zh-Hant')}">${L('EN','中文')}</a>`
    const mount=view.includes('<!--locale-->')?/<!--locale-->/:/<nav\b[^>]*>|<div class="tools">/
    if(!mount.test(view)||!/<title>.*?<\/title>/.test(view))throw Error('Missing language mount or title: '+path)
    const image=item.art?'media/'+item.art:'media/share.jpg'
    let html=view.replace(/<title>.*?<\/title>/,()=>seo(route,t+' · '+brand.name,description,image))
    html=html.replace(mount,m=>m==='<!--locale-->'?control:m+control)
    output(path,html)
  }
}
// Check the complete public tree before writing. Never delete retired material.
function inspectTree(dir,base=''){
  for(const file of readdirSync(dir,{withFileTypes:true})){
    const path=base+file.name
    if(file.isDirectory())inspectTree(join(dir,file.name),path+'/')
    else if(!file.isFile()||(!entries.has(path)&&!assets.has(path)))throw Error('Unexpected public file: '+path)
  }
}
inspectTree(docs)
for(const [path,value] of entries){
  const p=join(docs,path)
  if(checking){
    if(read(p,'utf8').replaceAll('\r\n','\n')!==value)throw Error('Rebuild '+path)
  }else{
    mkdirSync(dirname(p),{recursive:true})
    write(p,value)
  }
}
console.log((checking?'Checked ':'Built ')+entries.size+' pages on '+domain)
