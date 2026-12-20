// Serve only the production bundle at two mount points, with no fallback routing.
import {chromium,firefox,webkit} from 'playwright'
import {createServer} from 'node:http'
import {readFile,readdir,writeFile,mkdir} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {once} from 'node:events'
import assert from 'node:assert/strict'

const files=['index.html',...(await readdir('dist/assets')).map(x=>'assets/'+x)]
const assets=new Map(await Promise.all(files.map(async path=>[path,await readFile('dist/'+path)])))
for(const bytes of assets.values())assert.doesNotMatch(bytes.toString(),/\/bureaucracy\/|BUREAUCRACY™|The Cost of Chaos/i)
const resources=Array.from(assets,([name,bytes])=>({name,bytes:bytes.length,gzip:gzipSync(bytes).length}))
const server=createServer((req,res)=>{
  const path=new URL(req.url,origin).pathname.replace(/^\/(as-usual\/)?/,'')||'index.html'
  if(!assets.has(path)){res.writeHead(404);res.end();return}
  res.setHeader('content-type',path.endsWith('.js')?'application/javascript':path.endsWith('.css')?'text/css':'text/html')
  res.end(assets.get(path))
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const origin='http://127.0.0.1:'+server.address().port
const out='artifacts/release/checks'
await mkdir(out,{recursive:true})
const results=[],problems=[]
try{
  for(const engine of [chromium,firefox,webkit]){
    if(process.argv.length>2&&!process.argv.slice(2).includes(engine.name()))continue
    const b=await engine.launch(engine===chromium?{channel: process.env.PW_BUNDLED ? undefined : 'chrome'}:{})
    try{
      for(const path of ['/','/as-usual/']){
        const mobile=path!=='/'
        const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},hasTouch:mobile})
        p.setDefaultTimeout(6500)
        p.on('pageerror',e=>problems.push([engine.name(),e.message]))
        p.on('console',m=>{if(m.type()==='error')problems.push([engine.name(),m.text()])})
        const requests=[]
        p.on('request',r=>{if(r.url().startsWith('http'))requests.push(r.url())})
        p.on('response',r=>{if(r.status()>=400)problems.push([r.status(),r.url()])})
        const el=id=>p.locator('#'+id)
        const action=k=>p.locator('[data-act="'+k+'"]').first().click()
        const press=id=>mobile?el('mobile-'+id).tap():el(id).click()
        if(mobile){
          await p.clock.install({time:new Date(2026,11,18)})
          await p.clock.pauseAt(new Date(2026,11,18,0,0,1))
        }
        for(const lang of ['en','zh']){
          for(const query of ['?lang=', '?preview=executive&lang=']){
            await p.goto(origin+path+query+lang)
            assert.equal(await p.locator('html').getAttribute('lang'),lang)
            assert.equal(await el('skip').isVisible(),query.includes('preview'))
            assert.equal(await p.evaluate(()=>localStorage.length),0)
          }
        }
        await p.evaluate(()=>sessionStorage.clear())
        await p.goto(origin+path+'?ref=rc&preview=executive#file')
        await el('skip').waitFor()
        assert.equal(p.url(),origin+path+'?ref=rc#file')
        if(mobile){
          await p.clock.fastForward(6800)
          assert.equal(await p.locator('#menu .selected').getAttribute('data-word'),'budget')
          await p.clock.fastForward(5700)
          assert.ok(await el('insignia').isVisible())
        }
        await el('skip').click()
        assert.ok(await el('paper').isVisible())
        assert.equal(await p.evaluate(()=>localStorage.length),0)
        await p.goto(origin+path)
        await el('intro-skip').click()
        await action('calibrate')
        if(mobile)await press('lang')
        else await el('automation').press('ArrowRight')
        await press('sound')
        await press('sound')
        await press('start')
        let perf
        if(mobile){
          await p.clock.fastForward(30001)
          await el('skip').tap()
          await action('proceed')
          await el('unit').tap()
          assert.match(await el('paper').innerText(),/THIS UNIT IS OUTSIDE YOUR JURISDICTION/)
          await action('executiveLog')
          await p.clock.fastForward(12900)
          await p.clock.fastForward(90000)
          await p.locator('.neighbors summary').tap()
          const [file]=await Promise.all([p.waitForEvent('download'),action('export')])
          await file.saveAs(out+'/'+engine.name()+'-mobile.png')
          assert.match(file.suggestedFilename(),/en.png/)
          await action('retry')
          await action('start')
        }else{
          perf=await p.evaluate(()=>new Promise(resolve=>{
            const samples=[]
            let first,last
            const next=now=>{
              if(!first)first=now
              if(last)samples.push(now-last)
              last=now
              if(now-first<4100)return requestAnimationFrame(next)
              samples.sort((a,b)=>a-b)
              resolve({seconds:(now-first)/1000,frames:samples.length,
                fps:Number((samples.length*1000/(now-first)).toFixed(2)),p95ms:Number(samples[Math.floor(samples.length*.95)].toFixed(2)),
                over50:samples.filter(n=>n>50).length})
            }
            requestAnimationFrame(next)
          }))
          await el('stop').click()
          await el('station2').click()
          await action('close')
          await press('start')
        }
        assert.ok(requests.every(u=>u.startsWith(origin+path)))
        assert.equal(await el('sound').getAttribute('aria-pressed'),'true')
        await p.reload()
        assert.equal(await el('opening').isVisible(),false)
        const result={engine:engine.name(),version:b.version(),path,perf,requests:requests.length}
        results.push(result)
        console.log(result)
        await p.close()
      }
    }finally{await b.close()}
  }
}finally{
  server.close()
  console.log({resources,problems})
  await writeFile(out+'/verification.json',JSON.stringify({resources,results,problems},null,2)+'\n')
}
assert.deepEqual(problems,[])
