import fs from 'node:fs'
import {gzipSync} from 'node:zlib'
const base='http://127.0.0.1:4411', phase=process.argv[2]
if (!['before','after'].includes(phase)) throw Error('Alege before sau after')
const login=await fetch(base+'/parola/intra',{redirect:'manual',method:'POST',body:new URLSearchParams({parola:fs.readFileSync('.secrets/frontrow-local.txt','utf8').trim()})})
const cookie=login.headers.get('set-cookie')?.split(';')[0]
if(!cookie) throw Error('Acces indisponibil')
const results={}
const paths=fs.readdirSync('src/app',{recursive:true}).filter(x=>/(^|\/)(page\.tsx|route\.ts)$/.test(x)).map(x=>('/'+x).replace(/\/\([^/]+\)/g,'').replace(/\/(page\.tsx|route\.ts)$/,'')||'/').sort()
const targets=['/','/start','/frontrow','/frontrow/misiuni','/frontrow/shop','/frontrow/feed','/consola','/regie/stare','/prezentare','/prezentare/ecran','/consola/studio','/consola/studio/fani','/studio/creatie/index.html']
const js=new Map()
for(const path of [...new Set([...targets,...paths])]){
 const api=path.startsWith('/api/')
 const file='src/app'+path+'/route.ts'
 const type=path.startsWith('/api/cron/')?'cron':api?'API':fs.existsSync(file)?'resursă':'pagină'
 const url=path.replace('[...path]','flags').replace(/\[.*?\]/g,'perf-test')+(path==='/api/graphql'?'?query=%7B__typename%7D':'')
 const m=results[path]={type}
 if(!api && !targets.includes(path) && (path.includes('[')||type==='resursă'))continue
 const post=api && /^(brief|ingest\/events|jackpot\/(generate|captions)|mesaj-artist\/portret|punte\/mesaj\/\[id\]|qm\/(asculta|voce)|raport|regie\/emitator|studio\/upload)$/.test(path.slice(5))
 m.method=post?'POST':'GET'
 const n=api||targets.includes(path)?20:1
 const times=[],statuses={}
 for(let i=0;i<n;i++){
 const start=performance.now()
 try{
 const r=await fetch(base+url,{method:m.method,body:post?'{}':undefined,headers:{cookie,...(post?{'Content-Type':'application/json'}:{})},redirect:'manual',signal:AbortSignal.timeout(10000)})
 const html=await r.text()
 times.push(performance.now()-start);statuses[r.status]=(statuses[r.status]||0)+1
 if(i===0&&!api&&r.ok){
 const urls=[...new Set(Array.from(html.matchAll(/<script[^>]*?src="(\/[^"]+?\.js[^"]*)"/g),x=>x[1]))]
 let size=0
 for(const u of urls){if(!js.has(u)){const a=await fetch(base+u,{headers:{cookie},redirect:'manual'});js.set(u,a.ok?gzipSync(Buffer.from(await a.arrayBuffer())).length:0)}size+=js.get(u)}
 m.js=size
 }
 }catch{statuses.error=(statuses.error||0)+1}
 }
 m.status=Object.keys(statuses).join('/');m.n=times.length;times.sort((a,b)=>a-b)
 if(m.n===20){m.p50=+times[9].toFixed(2);m.p95=+times[18].toFixed(2)}
 fs.writeFileSync('/tmp/qa-'+phase+'.json',JSON.stringify(results))
}
console.log(paths.length,Object.keys(results).length)
