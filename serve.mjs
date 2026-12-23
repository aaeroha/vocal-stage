import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), process.argv[3] || 'dist/react')
const port = Number(process.argv[2] || 5173)
const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.glb':'model/gltf-binary','.woff2':'font/woff2','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.json':'application/json','.txt':'text/plain; charset=utf-8','.xml':'application/xml; charset=utf-8','.jpeg':'image/jpeg','.mp3':'audio/mpeg','.wasm':'application/wasm'}
const server = createServer(async (req,res)=>{
  try {
    let name = decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1)
    // Also simulate GitHub Pages' project subdirectory locally.
    if(name.startsWith('vocal-stage/'))name=name.slice('vocal-stage/'.length)
    if(!name||name.endsWith('/'))name+='index.html'
    const file = path.resolve(root, name)
    const type = path.extname(file) === '.gz' ? 'application/gzip' : types[path.extname(file)]
    if(!file.startsWith(root+path.sep) || !type || !/^(GET|HEAD)$/.test(req.method)) throw Error()
    const content = await readFile(file)
    res.writeHead(200,{'Content-Type':type, 'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'})
    res.end(req.method === 'HEAD' ? undefined : content)
  } catch {
    res.writeHead(404)
    res.end('Not found')
  }
})
server.listen(port,'127.0.0.1',()=>console.log('http://localhost:'+port+'/'))
