import {test,before,after} from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdir,readFile} from 'node:fs/promises'
import {run,stats} from '../src/model/engine.ts'
import {Shift} from '../src/controller/shift.ts'

const folder='artifacts/release/checks/'
let browser,server,url
const errors=[]
before(async()=>{
  server=await preview({preview:{host:'127.0.0.1',port:0}})
  url=server.resolvedUrls.local[0]
  browser=await chromium.launch({channel: process.env.PW_BUNDLED ? undefined : 'chrome'})
  await mkdir(folder,{recursive:true})
})
after(async()=>{
  await browser?.close()
  await server?.close()
  assert.deepEqual(errors,[])
})
async function open(width=1440,height=900,real=false,unsupported=false,first=false){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<=430})
  p.setDefaultTimeout(4500)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  p.on('request',r=>{if(!r.url().startsWith(url)&&!r.url().startsWith('blob:'))errors.push(r.url())})
  await p.addInitScript(({unsupported,first})=>{
    if(!first)sessionStorage.setItem('seen-intro','1')
    const fill=CanvasRenderingContext2D.prototype.fillText
    window.printed=[]
    CanvasRenderingContext2D.prototype.fillText=function(...args){
      window.printed.push(String(args[0]))
      return fill.apply(this,args)
    }
    window.monitor={contexts:0,loops:0,voices:0,calls:0}
    if(unsupported){window.AudioContext=undefined;return}
    window.AudioContext=class extends AudioContext{
      constructor(...args){
        super(...args)
        window.monitor.contexts++
        window.device=this
      }
      createBufferSource(){
        const source=super.createBufferSource(),start=source.start.bind(source)
        source.start=(...args)=>{
          const k=source.loop?'loops':'voices'
          window.monitor[k]++
          window.monitor.calls++
          source.addEventListener('ended',()=>window.monitor[k]--)
          return start(...args)
        }
        return source
      }
    }
  },{unsupported,first})
  if(!real){
    await p.clock.install({time:new Date(2026,11,18)})
    await p.clock.pauseAt(new Date(2026,11,18,0,0,1))
  }
  await p.goto(url)
  const el=id=>p.locator('#'+id)
  const click=id=>el(id).click()
  const act=k=>p.locator('[data-act="'+k+'"]').first().click()
  const advance=ms=>p.clock.fastForward(ms)
  const shot=name=>p.screenshot({path:folder+name+'.png'})
  return {p,el,click,act,advance,shot}
}

test('RC · Executive Log label, description, focus and scope',async()=>{
  const {p,el,advance,click,act}=await open()
  assert.ok(await el('task-book').isHidden())
  await p.evaluate(()=>localStorage.setItem('bureaucracy:executiveLog:v1','1'))
  await p.reload()
  await click('report')
  const log=p.locator('[data-act=executiveLog]')
  assert.equal(await log.innerText(),'管理记录')
  await act('lang')
  assert.match(await log.innerText(),/Executive Log/i)
  assert.match(await el('log-help').innerText(),/13 seconds/)
  await log.press('Enter')
  await advance(10100)
  await p.keyboard.press('Escape')
  assert.equal(await p.evaluate(()=>document.activeElement.id),'report')
  assert.match(await el('start').innerText(),/Clock in/i)
  await click('start')
  assert.equal(await el('task-book').getAttribute('aria-describedby'),null)
  await p.close()
})

test('RC · capture, skipped pointer samples, limit, cancellation, key steps and no spring commands',async()=>{
  const {p,el,click,advance}=await open()
  await click('start')
  const dial=el('approval'),b=await dial.boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2
  const value=()=>dial.getAttribute('aria-valuenow')
  const angle=()=>el('needle-2').getAttribute('transform')
  await p.mouse.move(x,y)
  await p.mouse.down()
  assert.ok(await el('head-2').getAttribute('transform'))
  await p.mouse.move(x+67,y)
  assert.equal(await value(),'3')
  const moving=await angle()
  await p.mouse.up()
  await advance(400)
  assert.equal(await value(),'3')
  assert.notEqual(moving,await angle())
  assert.equal(await angle(),'rotate(65)')
  await p.mouse.move(x,y)
  await p.mouse.down()
  await p.mouse.move(x+310,y)
  assert.equal(await value(),'4')
  await dial.dispatchEvent('pointercancel',{pointerId:1})
  await p.mouse.move(x-150,y)
  await p.mouse.up()
  assert.equal(await value(),'4')
  await dial.press('ArrowUp')
  assert.equal(await value(),'4')
  await dial.press('ArrowDown')
  await advance(600)
  assert.equal(await value(),'3')
  await click('report')
  await p.locator('#paper details summary').last().click()
  const log=await p.locator('#paper details').last().locator('div').allInnerTexts()
  assert.deepEqual(log.map(s=>Number(s.slice(-1))),[1,2,3,4,3])
  assert.equal(await p.locator('[data-act=export]').count(),0)
  await p.close()
})

test('RC · only trusted input unlocks one mixer, no duplicate sound on redraw, mute persists',async()=>{
  const {p,el,click}=await open(1366,768,true)
  const monitor=()=>p.evaluate(()=>window.monitor)
  assert.equal((await monitor()).contexts,0)
  await click('start')
  await p.waitForFunction(()=>window.device?.state==='running'&&window.monitor.loops>0)
  await click('stop')
  await p.waitForTimeout(600)
  assert.equal((await monitor()).voices,0)
  assert.equal((await monitor()).loops,0)
  const n=(await monitor()).calls
  await click('language')
  await click('language')
  assert.equal((await monitor()).calls,n)
  for(let i=0;i<3;i++){
    await click('start')
    await p.waitForTimeout(270)
    assert.ok((await monitor()).loops<=3)
    await click('stop')
    await p.waitForTimeout(380)
    assert.equal((await monitor()).loops,0)
  }
  assert.equal((await monitor()).contexts,1)
  await click('start')
  await click('sound')
  await p.waitForTimeout(350)
  assert.equal((await monitor()).loops,0)
  await p.reload()
  await click('start')
  assert.equal(await el('sound').getAttribute('aria-pressed'),'false')
  assert.equal((await monitor()).contexts,0)
  await click('sound')
  await p.waitForFunction(()=>window.monitor.loops>0)
  assert.equal((await monitor()).contexts,1)
  await p.close()
})

test('RC · no AudioContext fallback and final-only save',async()=>{
  const {p,el,advance,click,act}=await open(1366,768,false,true)
  assert.ok(await el('sound').isDisabled())
  await click('start')
  await advance(12000)
  await click('report')
  await act('settle')
  assert.equal(await p.locator('.system-status').count(),0)
  assert.equal(await p.locator('[data-act=export]').count(),0)
  await p.close()
})

test('RC · deterministic real PNG content in two languages and no changes to play or records',async()=>{
  for(const win of [true,false]){
    const {p,click,el,advance,act,shot}=await open(1440,900)
    if(win){
      await el('automation').press('ArrowRight')
      await el('automation').press('ArrowRight')
      await click('approval')
    }
    await click('start')
    await advance(30000)
    await click('skip')
    await act('proceed')
    await advance(90000)
    const expected=stats(run(win?{initial:{meetings:1,automation:70,approvals:1}}:{}))
    for(const lang of ['zh','en']){
      const before=await p.evaluate(()=>[JSON.stringify(localStorage),document.querySelector('#paper').innerText])
      await p.evaluate(()=>{window.printed=[]})
      const [file]=await Promise.all([p.waitForEvent('download'),act('export')])
      const path=folder+'receipt-'+(win?'win-':'loss-')+lang+'.png'
      assert.match(file.suggestedFilename(), new RegExp('^as-usual-[0-9-]+-'+lang+'[.]png$'))
      await file.saveAs(path)
      const bytes=await readFile(path)
      assert.equal(bytes.subarray(1,4).toString(),'PNG')
      assert.equal(bytes.readUInt32BE(16),1200)
      assert.ok(bytes.readUInt32BE(20)>1500)
      const fields=await p.evaluate(()=>window.printed)
      assert.ok(fields.includes('1978'))
      const status=lang==='zh'?'系统状态：一切如常。':'SYSTEM STATUS: BUSINESS AS USUAL.'
      assert.equal(await p.locator('.system-status').textContent(),status)
      assert.ok(fields.includes(status))
      assert.ok(fields.includes(lang==='zh'?'一切如常 AS USUAL':'AS USUAL'))
      assert.ok(fields.some(v=>v.includes('STANDARD WORKS™')&&v.includes('MODEL NO. 001')))
      assert.ok(fields.some(v=>v.startsWith(expected.delivered+' / ')))
      assert.ok(fields.some(v=>v.startsWith(Number((expected.rate*100).toFixed(2))+'% / ')))
      assert.ok(fields.some(v=>v.startsWith(expected.average.toFixed(2)+' ')))
      assert.ok(fields.includes(lang==='zh'?(win?'通过':'未通过'):(win?'PASS':'FAIL')))
      assert.doesNotMatch(fields.join(' '),/个人最佳|personal best|Mozilla|undefined/i)
      assert.deepEqual(await p.evaluate(()=>[JSON.stringify(localStorage),document.querySelector('#paper').innerText]),before)
      await shot((win?'success-':'failure-')+lang)
      if(lang==='zh')await act('lang')
    }
    await act('retry')
    assert.match(await el('paper').innerText(),/1978/)
    await p.close()
  }
})

test('RC · frame rates converge on the same event log and outcome',()=>{
  const states=[]
  for(const hz of [30,60,144]){
    const g=new Shift()
    g.start()
    for(let i=0;!g.finished&&i<121*hz;i++){
      g.tick(1000/hz)
      if(g.state.awaiting)g.resolve(true)
    }
    assert.equal(g.state.minute,480)
    states.push(g.state)
  }
  assert.deepEqual(states[0],states[1])
  assert.deepEqual(states[0],states[2])
})

test('RC · five viewports, actual queues, rework, visible switches and zoom',async()=>{
  for(const [width,height] of [[1366,768],[1440,900],[1920,1080],[390,844],[430,932]]){
    const {p,el,advance,click,shot}=await open(width,height)
    const mobile=width<500
    if(width===1366)await el('meetings').press('End')
    if(width===1440){
      await el('meetings').press('Home')
      await el('automation').press('Home')
    }
    if(width===430)await click('mobile-lang')
    await shot('trial-'+width)
    await click(mobile?'mobile-start':'start')
    await advance(width===1440?26500:width===1366?20000:17200)
    const id=mobile?'mobile-sound':'sound'
    const box=await el(id).boundingBox()
    assert.ok(box&&box.x>=0&&box.y>0&&box.x+box.width<=width&&box.y+box.height<=height)
    if(width===1440)assert.match(await el('bulletin').innerText(),/返工异常/)
    if(width===1366)assert.match(await el('bulletin').innerText(),/严重拥堵/)
    await shot('machine-'+width)
    if(width===1920){
      await p.setViewportSize({width:1536,height:864})
      await p.evaluate(()=>document.body.style.zoom='1.1')
      await click('stop')
      await p.evaluate(()=>document.body.style.zoom='')
      await click('start')
    }
    await p.close()
  }
})

test('RC · hidden tab suspends audio and time, resumes with one bed, retries dispose voices',async()=>{
  const {p,click,act,advance}=await open()
  const visible=hidden=>p.evaluate(hidden=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:hidden})
    document.dispatchEvent(new Event('visibilitychange'))
  },hidden)
  const sound=()=>p.evaluate(()=>({...window.monitor,state:window.device.state,status:document.querySelector('#status').textContent}))
  await click('start')
  await advance(250)
  await p.waitForTimeout(300)
  await visible(true)
  await p.waitForTimeout(120)
  const frozen=await sound()
  assert.equal(frozen.state,'suspended')
  await advance(42000)
  assert.deepEqual(await sound(),frozen)
  await visible(false)
  await advance(250)
  await p.waitForTimeout(350)
  assert.equal((await sound()).state,'running')
  for(let n=0;n<3;n++){
    await advance(1800)
    await click('report')
    await act('settle')
    await act('retry')
    await act('start')
    await advance(300)
    await p.waitForTimeout(650)
    const m=await sound()
    assert.equal(m.contexts,1)
    assert.ok(m.loops>0&&m.loops<=3)
    assert.equal(m.voices,0)
  }
  await p.close()
})

test('RC · identical live frame and unchanged slider cannot replay sound events',async()=>{
  const {p,el,advance,click}=await open()
  await click('start')
  await advance(16)
  await p.waitForTimeout(500)
  const calls=()=>p.evaluate(()=>window.monitor.calls)
  const n=await calls()
  for(let i=0;i<3;i++){
    await el('approval').press('Home')
    await click('language')
    await advance(16)
  }
  assert.equal(await calls(),n)
  await el('approval').press('ArrowUp')
  assert.equal(await calls(),n+1)
  await p.close()
})

test('Release · language links, product title, version and manufacturer plate',async()=>{
  const {p,click}=await open()
  const titles={en:'AS USUAL — A Business Process Simulation Game',zh:'一切如常 AS USUAL｜组织效率模拟经营游戏'}
  for(const lang of ['en','zh']){
    await p.goto(url+'?lang='+lang)
    assert.equal(await p.title(),titles[lang])
    assert.equal(await p.locator('meta[name=version]').getAttribute('content'),JSON.parse(await readFile('package.json')).version)
    assert.equal(await p.locator('[data-word=brand]').first().textContent(),'STANDARD WORKS™')
    assert.equal(await p.locator('[data-word=made]').first().textContent(),'1978')
    await click('language')
    assert.equal(await p.title(),titles[lang==='zh'?'en':'zh'])
  }
  await p.close()
})

test('Release · existing record, session language, audio preference and log survive reload',async()=>{
  const {p,el,click}=await open()
  const fixture={
    'bureaucracy:0.2.0:1978:78:0.1:16':JSON.stringify({minute:480,delivered:79,count:3,average:13,rate:0.05}),
    'bureaucracy.audioMuted':'1','bureaucracy:executiveLog:v1':'1'
  }
  await p.evaluate(values=>{
    sessionStorage.setItem('language','en')
    for(const [k,v] of Object.entries(values))localStorage.setItem(k,v)
  },fixture)
  await p.reload()
  assert.equal(await el('sound').getAttribute('aria-pressed'),'false')
  await click('report')
  assert.match(await el('paper').innerText(),/3\/3 · 79/)
  assert.match(await p.locator('[data-act=executiveLog]').innerText(),/Executive Log/i)
  assert.deepEqual(await p.evaluate(()=>({...localStorage})),fixture)
  await p.close()
})

test('First opening · wait for a gesture before the first stamp, replay on one mixer',async()=>{
  const {p,el,advance,click,act}=await open(1440,900,false,false,true)
  const monitor=()=>p.evaluate(()=>window.monitor)
  await advance(5000)
  assert.equal((await monitor()).contexts,0)
  assert.ok(await el('intro-play').isVisible())
  await click('intro-lang')
  assert.equal(await el('intro-play').textContent(),'Stamp with sound')
  await el('intro-play').press('Enter')
  await advance(700)
  assert.equal((await monitor()).calls,0)
  await advance(100)
  assert.equal((await monitor()).calls,1)
  await advance(100)
  assert.equal((await monitor()).calls,2)
  await advance(1400)
  await advance(750)
  assert.equal((await monitor()).calls,4)
  await advance(1200)
  await act('intro')
  assert.ok(await el('intro-play').isHidden())
  await advance(910)
  assert.equal((await monitor()).calls,6)
  assert.equal((await monitor()).contexts,1)
  await p.close()
})

test('First opening · silent choice is temporary, stored mute and unsupported audio never block',async()=>{
  const {p,el,advance}=await open(390,844,false,false,true)
  await el('intro-quiet').tap()
  await advance(890)
  await advance(1400)
  await advance(800)
  await advance(1000)
  assert.ok(await el('paper').isVisible())
  assert.equal(await p.evaluate(()=>window.monitor.calls),0)
  assert.equal(await p.evaluate(()=>localStorage.length),0)
  await p.evaluate(()=>{
    sessionStorage.clear()
    localStorage.setItem('bureaucracy.audioMuted','1')
  })
  await p.reload()
  await advance(4100)
  assert.ok(await el('paper').isVisible())
  assert.equal(await el('paper-sound').getAttribute('aria-pressed'),'false')
  assert.equal(await p.evaluate(()=>window.monitor.contexts),0)
  await p.close()
  const fallback=await open(1366,768,false,true,true)
  await fallback.advance(4100)
  assert.ok(await fallback.el('paper').isVisible())
  assert.ok(await fallback.el('paper-sound').isDisabled())
  await fallback.p.close()
})

test('Direct preview · first sound tap activates audio without writing a mute preference',async()=>{
  const {p,el,advance}=await open(390,844)
  await p.goto(url+'?preview=executive')
  assert.equal(await el('film-sound').getAttribute('aria-pressed'),'false')
  await el('film-sound').tap()
  await advance(350)
  assert.equal(await el('film-sound').getAttribute('aria-pressed'),'true')
  assert.ok(await p.evaluate(()=>window.monitor.calls>0))
  assert.equal(await p.evaluate(()=>localStorage.length),0)
  await p.close()
})
