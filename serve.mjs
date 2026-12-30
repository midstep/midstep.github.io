import http from 'node:http'
import {readFile, realpath} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {extname, sep, resolve} from 'node:path'

const dir=await realpath(fileURLToPath(new URL('./docs',import.meta.url)))
const types={'.html':'text/html; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'}
const server=http.createServer(async(req,res)=>{
  try{
    const u=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
    const file=await realpath(resolve(dir,'.'+u+(u.endsWith('/')?'index.html':'')))
    const type=types[extname(file)]
    if(!file.startsWith(dir+sep)||!type)throw Error()
    const content=await readFile(file)
    res.writeHead(200,{'content-type':type,'cache-control':'no-store'})
    res.end(content)
  }catch{res.writeHead(404);res.end('Not found')}
})
server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/'))
