import {readFileSync,writeFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'

const file = name => new URL(name,import.meta.url)
const read = name => readFileSync(file(name),'utf8').replaceAll('\r\n','\n')
const source = JSON.parse(read('works.json'))
assert(Array.isArray(source))
const data = source.map(w=>({info:'',infoTitle:'說明',infoTitleEn:'Details',bilingual:false,...w}))
const home = read('docs/index.html')
const ids = new Set()
const fields = 'id date title titleEn kind kindEn stage stageEn summary summaryEn url info infoTitle infoTitleEn'.split(' ')
const labels = {kind:new Map(),stage:new Map()}
const esc = value => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  .replaceAll('"','&quot;').replaceAll("'",'&#39;')
const both = (zh,en) => '<span lang="zh-Hant">'+esc(zh)+'</span><span lang="en">'+esc(en)+'</span>'
const zh = 'zh-Hant'
for(const w of data) {
  assert.equal(typeof w.bilingual,'boolean')
  assert.deepEqual(Object.keys(w).sort(),[...fields,'bilingual'].sort(),'record keys')
  for(const field of fields) {
    const s=w[field]
    assert(typeof s==='string'&&s.trim()===s&&(s.length||field==='info')&&s.length<=500&&!/[\u0000-\u001f\u007f]/.test(s),field)
  }
  assert(/^\d{3,9}$/.test(w.id)&&Number(w.id)>0&&!ids.has(+w.id),'duplicate or invalid ID '+w.id)
  ids.add(+w.id)
  assert(/^[1-9]\d{3}-\d\d-\d\d$/.test(w.date)&&new Date(w.date).toISOString().slice(0,10)===w.date,'date '+w.id)
  for(const col of ['url','info']){
    if(col==='info'&&!w.info)continue
    const link=new URL(w[col])
    assert(link.protocol==='https:'&&!link.username&&!link.password&&!link.port&&
      (link.hostname==='midstep.github.io'||(link.hostname==='github.com'&&link.pathname.startsWith('/midstep/'))),
      'Use a published studio link for '+w.id)
  }
  if(w.bilingual)assert.equal(new URL(w.url).origin,'https://midstep.github.io')
  for(const [key,map] of Object.entries(labels)){
    assert(!map.has(w[key])||map.get(w[key])===w[key+'En'],'Inconsistent translation '+w[key])
    map.set(w[key],w[key+'En'])
  }
}
data.sort((a,b)=>b.date.localeCompare(a.date)||Number(b.id)-Number(a.id))
const entry = w => [
  '<article class="entry" id="work-'+w.id+'" data-year="'+w.date.slice(0,4)+'" data-kind="'+esc(w.kind)+'" data-stage="'+esc(w.stage)+'">',
  '  <div class="stamp"><a href="#work-'+w.id+'" class="perma" aria-label="#'+w.id+'">'+w.id+'</a><time datetime="'+w.date+'">'+w.date.replaceAll('-','.')+'</time></div>',
  '  <div class="workcopy">',
  '    <div class="type">'+both(w.kind,w.kindEn)+'<i></i>'+both(w.stage,w.stageEn)+'</div>',
  '    <h2><a'+(w.bilingual?' class="local"':'')+' href="'+esc(w.url)+'">'+both(w.title,w.titleEn)+'</a></h2>',
  '    <p>'+both(w.summary,w.summaryEn)+'</p>',
  '  </div>',
  '  <div class="worklinks"><a class="link'+(w.bilingual?' local':'')+'" href="'+esc(w.url)+'">'+both('開啟作品','Open')+' <span aria-hidden="true">↗</span></a>'+
    (w.info&&w.info!==w.url?'<a'+(new URL(w.info).origin==='https://midstep.github.io'?' class="local"':'')+' href="'+esc(w.info)+'">'+both(w.infoTitle,w.infoTitleEn)+'</a>':'')+'</div>',
  '</article>'
].join('\n')
const select = (key,text,en) => '<label id="'+key+'-label">'+both(text,en)+'<select id="'+key+'"></select></label>'
const nav = home.match(/<a class="skip"[\s\S]+?<\/header>/)[0]
  .replaceAll('href="./"','href="../"').replace('src="./mark.svg"','src="../mark.svg"')
  .replace(' aria-current="page"','').replace('href="./works/"','href="./" aria-current="page"')
const footer = home.match(/<footer[\s\S]+?<\/footer>/)[0]
assert(nav.includes('aria-current="page"')&&nav.includes('href="../"'))
const lines=[
  '<!doctype html>','<html lang="'+zh+'">','<head>',
  '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
  '<title>作品目錄 · 半步工作室</title>',
  '<meta name="description" content="半步工作室的作品目錄。Midstep Studio · Work index.">',
  '<link rel="icon" type="image/png" href="../bird.png">',
  '<link rel="stylesheet" href="../site.css"><script defer src="browse.js"></script>',
  '</head><body class="catalogue">',nav,
  '<main id="main" class="wrap archive">',
  '<div class="ledger"><p class="eyebrow">'+both('Midstep Studio','半步工作室')+'</p><h1>'+both('作品目錄','Work index')+'</h1>',
  '<svg viewBox="0 0 340 130" aria-hidden="true"><circle cx="235" cy="75" r="50" fill="#f7ab82"/><path fill="#f8f5ec" d="M147 97H338V130H147Z"/><path fill="#86aca6" d="M0 97Q44 91 137 97H280Q326 92 340 97Q208 99 117 100ZM62 109L242 106L177 110ZM225 115L337 111L316 115Z"/><path fill="#eb996e" d="M190 98H278L236 101ZM218 109L256 107L235 111ZM201 117H250L232 120Z"/><path fill="#293646" d="M50 52Q74 49 89 59Q93 44 117 36Q96 48 90 65Q74 54 50 52ZM110 78Q120 73 135 77Q145 64 157 65Q140 71 136 81Q123 76 110 78ZM147 43Q162 42 167 48Q174 39 191 39Q178 40 168 52Q158 45 147 43Z"/></svg></div>',
  '<div id="filters" hidden>',
  '<label id="q-label">'+both('搜尋','Search')+'<input type="search" id="q" maxlength="120" autocomplete="off"></label>',
  select('year','年份','Year'),select('kind','類別','Type'),select('stage','狀態','Status'),
  '<button type="button" id="clear">'+both('清除條件','Clear')+'</button></div>',
  '<p id="result" role="status" hidden></p>',
  '<div id="entries">',data.map(entry).join('\n'),'</div>',
  '<p id="empty"'+(data.length?' hidden':'')+'>'+both('沒有相符的作品。','No matching work.')+'</p>',
  '<div id="pages" hidden><button type="button" id="prev">'+both('← 上一頁','← Previous')+'</button><span id="count"></span><button type="button" id="next">'+both('下一頁 →','Next →')+'</button></div>',
  '</main>',footer,'</body></html>',''
].join('\n')
const target='docs/works/index.html'
if(process.argv[2]==='--check')assert(read(target)===lines,'Work index is out of date. Run node build.mjs.')
else if(process.argv.length===2)writeFileSync(file(target),lines)
else throw Error('node build.mjs [--check]')
console.log('OK',data.length,'works')
