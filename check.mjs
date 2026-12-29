// Offline release preflight for the single page. No network or file writes.
import { readdirSync, readFileSync, lstatSync } from 'node:fs'
import { createHash } from 'node:crypto'

const home = new URL('.', import.meta.url)
const origin = 'https://midstep.github.io'
const assets = ['index.html','estuary.js','site.css','share.png','mark.svg','bird.png']
const expected = ['.gitattributes','README.md','check.mjs','docs/.nojekyll',...assets.map(f=>'docs/'+f)]
const identity = {
  'docs/mark.svg':'8024827c99bc427294a801b80c7f1414eb332f7af22600aa0a1f66bc38b4913b',
  'docs/bird.png':'9c9c7e4f188eadb54013b7ea54ea37c4b5327cdf3dbc23c2352b84f1c546ee6d'
}
const errors = new Set()
const fail = message => errors.add(message)
const files = new Map()
function inspect(dir=''){
  for(const name of readdirSync(new URL(dir || '.',home))){
    const key = dir+name
    if(key==='.git')continue
    if(key!=='docs' && !expected.includes(key)){fail('Unexpected path: '+key);continue}
    const url = new URL(key,home)
    const st = lstatSync(url)
    if(st.isSymbolicLink()){fail('Unexpected link: '+key);continue}
    if(key==='docs' && st.isDirectory()){inspect('docs/');continue}
    if(!st.isFile() || st.nlink!==1){fail('Not a standalone file: '+key);continue}
    files.set(key, readFileSync(url))
  }
}
inspect()
for(const key of expected){
  const data=files.get(key)
  if(!data){fail('Missing: '+key);continue}
  if(key==='docs/.nojekyll' ? data.length!==0 : data.length===0)fail('Invalid size: '+key)
  if(identity[key] && createHash('sha256').update(data).digest('hex')!==identity[key])fail('Identity asset changed: '+key)
}
const share=files.get('docs/share.png')
if(share && (share.length<45 || share.toString('hex',0,8)!=='89504e470d0a1a0a' ||
    share.toString('ascii',12,16)!=='IHDR' || !share.readUInt32BE(16) || !share.readUInt32BE(20) ||
    share.toString('ascii',share.length-8,share.length-4)!=='IEND'))fail('Invalid share.png header or end')

const text = key => files.get(key)?.toString('utf8') || ''
const html = text('docs/index.html')
const ids = new Set(Array.from(html.matchAll(/\bid\s*=\s*["']([^"']+)["']/gi),m=>m[1]))
const seen = new Set()
function reference(raw,where){
  try{
    const url = new URL(raw.replaceAll('&amp;','&'),origin+'/')
    const path = decodeURIComponent(url.pathname.slice(1)) || 'index.html'
    if(url.origin!==origin || url.username || url.password || !assets.includes(path) ||
       !files.has('docs/'+path))throw Error()
    if(path==='index.html' && url.hash && !ids.has(decodeURIComponent(url.hash.slice(1))))throw Error()
    seen.add(path)
  }catch{fail('Check reference in '+where+': '+raw)}
}
const attr = (tag,key) => {
  const match = tag.match(new RegExp('\\s(?:'+key+')\\s*=\\s*(?:"([^"]*)"|\\x27([^\\x27]*)\\x27|([^\\s>]+))','i'))
  return match && (match[1]??match[2]??match[3])
}
let script=false,style=false
const relative=(value,name)=>value?.split(/[?#]/)[0].replace(/^\.\//,'')===name
for(const [tag] of html.matchAll(/<[a-z][^>]*>/gi)){
  if(/^<script\b/i.test(tag) && relative(attr(tag,'src'),'estuary.js'))script=true
  if(/^<link\b/i.test(tag) && /\bstylesheet\b/i.test(attr(tag,'rel')) && relative(attr(tag,'href'),'site.css'))style=true
  if(/^<base\b/i.test(tag))fail('Unexpected base element')
  for(const key of ['src','href','poster','action','data-src','xlink:href']){
    const value=attr(tag,key)
    if(/^<a\s/i.test(tag) && key==='href' && value==='https://github.com/midstep/midstep.github.io')continue
    if(value!==null)reference(value,'index.html')
  }
  if(attr(tag,'srcset')!==null)for(const part of attr(tag,'srcset').split(','))reference(part.trim().split(/\s+/)[0],'srcset')
  const meta=attr(tag,'property|name')
  if(/^(?:og:(?:image(?::url)?|url)|twitter:image)$/i.test(meta)){
    const content=attr(tag,'content')||''
    const target=meta.toLowerCase()==='og:url'?'/':'/share.png'
    if(content!==origin+target)fail('Check '+meta+': '+content)
    reference(content,meta)
  }
  if(/^<meta\b/i.test(tag)&&/refresh/i.test(attr(tag,'http-equiv')||''))fail('Unexpected redirect')
}
for(const key of ['docs/index.html','docs/site.css','docs/estuary.js']){
  const src=text(key)
  for(const m of src.matchAll(/(?:url\(\s*|@import\s+)["']?([^"'\s)]+)/gi))reference(m[1],key)
  if(key.endsWith('.js'))for(const m of src.matchAll(/(?:\b(?:import|from|fetch|new URL)\s*\(?\s*|\.(?:src|href)\s*=\s*)["']([^"']+)["']/g))reference(m[1],key)
}
if(html){
  if(!script)fail('Expected a relative script reference to estuary.js')
  if(!style)fail('Expected a relative stylesheet reference to site.css')
  for(const f of assets.slice(3))if(!seen.has(f))fail('Missing reference: '+f)
}
for(const key of ['README.md','docs/index.html','docs/estuary.js','docs/site.css']){
  const source=text(key)
  if(/(?:^|[\/"'(=\s])(?:works(?:\.json)?|back-in-any-order|keep-the-star|portrait-slips|film-time|bakery|png-check|notes\/ass-cut)(?=[\/"'?#)\s]|$)/im.test(source))
    fail('Retired entry in '+key)
}
if(errors.size){
  for(const e of errors)console.error(e)
  process.exitCode=1
}else console.log('OK · '+files.size+' files · identity and static references checked')
