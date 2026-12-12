import { chromium } from 'playwright'
import { PNG } from 'playwright-core/lib/utilsBundle'
import { execFileSync, spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { cpSync, mkdirSync, mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'node:net'
import { setTimeout as sleep } from 'node:timers/promises'

const ref = '34eb1539f14b483607305865adb9fa3611dcb28a'
const temp = mkdtempSync(join(tmpdir(), 'cue-check-'))
const out = 'e2e-results/parity'
mkdirSync(out, { recursive: true })
const env = { PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: tmpdir(),
  SCENA_PERSIST: '0', NEXT_TELEMETRY_DISABLED: '1', SCENA_PASSWORD: randomBytes(20).toString('hex'),
  SCENA_SESSION_SECRET: randomBytes(32).toString('hex'), SCENA_QUEUE_SECRET: randomBytes(32).toString('hex') }
async function check(browser, name) {
  const cwd = join(temp, name)
  mkdirSync(cwd)
  if (name === 'original') {
    const file = join(temp, 'ref.tar')
    execFileSync('git', ['-C','../app','archive','--output',file,ref])
    execFileSync('tar',['-xf',file,'-C',cwd])
  } else {
    for (const f of ['src','public','seed','package.json','package-lock.json','next.config.ts','tsconfig.json','scripts','tests','e2e','tools','supabase','playwright.config.ts','vitest.config.ts'])
      cpSync(f, join(cwd,f), {recursive:true})
  }
  execFileSync('cp',['-R','node_modules',cwd])
  const next = join(cwd,'node_modules/next/dist/bin/next')
  execFileSync(process.execPath,[next,'build'],{cwd,env,stdio:'inherit',timeout:600000})
  const probe = createServer()
  await new Promise((ok,fail)=>probe.once('error',fail).listen(0,'localhost',ok))
  const port = probe.address().port
  await new Promise(ok=>probe.close(ok))
  const baseURL = 'http://localhost:'+port
  const server = spawn(process.execPath,[next,'start','-H','localhost','-p',String(port)],{cwd,env,stdio:'inherit'})
  const page = await browser.newPage({baseURL,locale:'ro-RO',viewport:{width:1440,height:900}})
  try {
    await page.route('**/*',r=>new URL(r.request().url()).origin===baseURL?r.continue():r.abort())
    for(let i=0;i<100;i++){
      if(server.exitCode!==null) throw Error('Server oprit')
      if(await fetch(baseURL+'/parola').then(r=>r.ok).catch(()=>false)) break
      await sleep(300)
    }
    await page.goto('/parola')
    const field = page.locator('input[name=parola]')
    await field.fill(env.SCENA_PASSWORD)
    await field.press('Enter')
    await page.waitForURL('**/magazin')
    for (const key of ['magazin','control']) {
      if(key==='control'){
        await page.goto('/control')
        await page.locator('[data-testid="control-map"][data-mode="3d"] canvas').waitFor({timeout:90000})
        await sleep(5000)
      }
      await page.evaluate(()=>document.fonts.ready)
      await page.screenshot({path:out+'/'+name+'-'+key+'.png',animations:'disabled',timeout:90000})
    }
  } finally {server.kill(); await page.close()}
}
let browser
try {
  browser = await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist','--mute-audio']})
  for(const name of ['original','nou']) await check(browser,name)
  for(const key of ['magazin','control']){
    const [a,b]=['original','nou'].map(n=>PNG.sync.read(readFileSync(out+'/'+n+'-'+key+'.png')))
    if(a.width!==b.width||a.height!==b.height) throw Error('Rezoluții diferite')
    let diff=0
    for(let i=0;i<a.data.length;i+=4) if(a.data.readUInt32BE(i)!==b.data.readUInt32BE(i)) diff++
    console.log(key, diff, 'pixeli diferiți din',a.width*a.height,'(inclusiv animațiile și datele live)')
    if(diff) process.exitCode=1
  }
  console.log('Capturi:',out)
} finally {await browser?.close(); rmSync(temp,{recursive:true,force:true})}
