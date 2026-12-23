import {spawn} from 'node:child_process'
import {once} from 'node:events'
const build=spawn(process.execPath,['build.mjs'],{stdio:'inherit'})
const [code]=await once(build,'exit');if(code!==0)process.exit(code??1)
const server=spawn(process.execPath,['serve.mjs',process.argv[2]||'5173'],{stdio:'inherit'});await once(server,'exit')
