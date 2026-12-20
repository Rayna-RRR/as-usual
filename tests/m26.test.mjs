import {test,before,after} from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {preview} from 'vite'
import {mkdir} from 'node:fs/promises'
import {neighbors} from '../src/model/neighbors.ts'
import {run,stats} from '../src/model/engine.ts'
let server,browser,url
const errors=[]
before(async()=>{
  server=await preview({preview:{host:'127.0.0.1',port:0}})
  url=server.resolvedUrls.local[0]
  browser=await chromium.launch({channel: process.env.PW_BUNDLED ? undefined : 'chrome',headless:true})
  await mkdir('artifacts/release/checks/regression',{recursive:true})
})
after(async()=>{
  await browser?.close()
  await server?.close()
  assert.deepEqual(errors,[])
})
async function load(width=1600,height=900,first=false,reducedMotion='no-preference'){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width===390,reducedMotion})
  p.setDefaultTimeout(2400)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  p.on('request',r=>{if(!r.url().startsWith(url))errors.push(r.url())})
  await p.clock.install({time:new Date(2026,11,17)})
  await p.clock.pauseAt(new Date(2026,11,17,0,0,1))
  if(!first)await p.addInitScript(()=>sessionStorage.setItem('seen-intro','1'))
  await p.goto(url)
  const el=id=>p.locator('#'+id)
  const click=id=>el(id).click()
  const action=a=>p.locator('[data-act="'+a+'"]').first().click()
  const advance=ms=>p.clock.fastForward(ms)
  const shot=async name=>p.screenshot({path:'artifacts/release/checks/regression/'+name+'.png'})
  const counters=async()=> (await p.locator('.figure').allTextContents()).join('').match(/.{5}/g).map(Number)
  return {p,el,click,action,advance,shot,counters}
}

test('Manual bench and stationary wrist, varying participation, direct feed and bypass',async()=>{
  for(const power of [0,50,100]){
    const {p,el,advance,click,shot}=await load(1440,900)
    if(power!==50)await el('automation').press(power?'End':'Home')
    const pose=id=>el(id).getAttribute('transform')
    const rest=await pose('wrist')
    await advance(850)
    if(!power)assert.equal(await pose('wrist'),rest)
    await click('start')
    assert.match(await el('progress').innerText(),/近 0 件平均 —/)
    await advance(860)
    const wrist=await pose('wrist'),pen=await pose('pen')
    await advance(215)
    assert.equal(await el('manualDesk').getAttribute('opacity'),power?'0':'1')
    assert.equal(await el('cargo5').getAttribute('data-task'),'1')
    if(!power){
      assert.equal(await pose('wrist'),wrist)
      assert.notEqual(await pose('pen'),pen)
      assert.match(await el('power').innerText(),/人工处理/)
    }else assert.notEqual(await pose('wrist'),wrist)
    if(power===100)assert.match(await el('power').innerText(),/48.5%/)
    await shot('auto-'+power)
    await p.close()
  }
  const {p,el,advance,click,shot}=await load(1366,768)
  await el('meetings').press('Home')
  await click('start')
  await advance(180)
  assert.equal(await el('wheel').getAttribute('transform'),'rotate(0)')
  await advance(1400)
  assert.equal(await el('cargo7').getAttribute('data-task'),'1')
  assert.match(await el('route').innerText(),/旁路通行/)
  assert.equal(await el('cargo6').getAttribute('data-task'),'')
  await shot('bypass')
  await p.close()
})

test('Dials signal only genuine locks, preceding round keeps its settings',async()=>{
  const {p,el,advance,click,shot}=await load(1366,768)
  await click('start')
  await el('automation').press('Home')
  await advance(1000)
  assert.equal(await el('manualDesk').getAttribute('opacity'),'0')
  await shot('pending')
  await advance(550)
  assert.match(await el('bulletin').innerText(),/已生效.*|#002/)
  assert.match(await el('power').innerText(),/50%/)
  await shot('used-automation')
  await advance(1000)
  assert.equal(await el('manualDesk').getAttribute('opacity'),'1')
  await el('meetings').press('ArrowRight')
  await advance(500)
  assert.match(await el('bulletin').innerText(),/#003.*会议/)
  await shot('used-meetings')
  await click('approval')
  await advance(1500)
  assert.match(await el('bulletin').innerText(),/#004.*审批/)
  await shot('used-approvals')
  await p.close()
})

test('Live station check via keyboard, translation, QC causes and returns in the queue',async()=>{
  for(const review of [false,true]){
    const {p,el,advance,click,shot,action}=await load(1366,768)
    if(review)await el('approval').press('End')
    else {await click('meetings');await el('automation').press('End')}
    await click('start')
    await advance(21000)
    const station=review?2:0
    await el('station'+station).focus()
    assert.match(await el('bulletin').innerText(),/按回车/)
    await p.keyboard.press('Enter')
    const text=await el('paper').innerText()
    assert.match(text,review?/本地审批占用 8 分钟/:/回流件/)
    const edge=await el('paper').boundingBox(),dial=await el(review?'approval':'meetings').boundingBox()
    assert.ok(review?edge.x+edge.width<=dial.x:edge.x>=dial.x+dial.width)
    await shot(review?'review-queue':'reentry')
    await advance(14000)
    assert.equal(await el('paper').innerText(),text)
    await action('lang')
    assert.match(await el('paper').innerText(),/Station check/i)
    await shot(review?'review-en':'return-en')
    await action('lang')
    await action('close')
    await click('station'+(review?1:3))
    assert.match(await el('paper').innerText(),review?/复杂件/:/处理出错/)
    await shot(review?'processing':'qc')
    await p.close()
  }
})

test('Improving recent deliveries, losses, wins and actual comparison results',async()=>{
  for(const win of [false,true]){
    const {p,el,advance,click,action,shot,counters}=await load(1440,900)
    if(win){
      await el('automation').press('ArrowRight')
      await el('automation').press('ArrowRight')
      await click('approval')
    }
    await click('start')
    await advance(30000)
    await click('skip')
    await action('proceed')
    await advance(46750)
    if(!win){
      assert.equal(await p.locator('#progress .improving').count(),1)
      assert.ok(stats(run({},307)).average>16)
      await shot('trend')
    }
    await advance(43250)
    const data=await counters()
    assert.match(await el('paper').innerText(),win?/未找到排名更好/:/还差/)
    await shot(win?'win':'loss')
    const before=await p.evaluate(()=>JSON.stringify(localStorage))
    const details=el('paper').locator('.neighbors summary')
    await details.click()
    await details.evaluate(e=>e.scrollIntoView({block:'start'}))
    const reference=neighbors(run(win?{initial:{meetings:1,automation:70,approvals:1}}:{}))
    const visible=await p.locator('.scenario span').allTextContents()
    const delta=n=>n===null?'—':n===0?'0':(n>0?'+':'−')+Number(Math.abs(n).toFixed(2))
    assert.deepEqual(visible,reference.map(({diff:d})=>delta(d.files)+' / '+delta(d.points)+' 个百分点 / '+delta(d.cycle)+' 分钟'))
    await shot(win?'what-if-win':'what-if-loss')
    await action('lang')
    assert.equal(await p.locator('.neighbors[open]').count(),1)
    assert.match(await el('paper').innerText(),/What if/)
    assert.deepEqual(await counters(),data)
    assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before)
    await p.close()
  }
})

test('Mobile inspection and bilingual recent readings with reduced motion',async()=>{
  const {p,el,advance,action,shot}=await load(390,844,false,'reduce')
  await el('mobile-start').tap()
  await advance(3000)
  await shot('mobile-recent')
  await p.locator('#ports [data-station="1"]').tap()
  await action('lang')
  await shot('mobile-inspect')
  assert.match(await el('paper').innerText(),/Station check/i)
  await action('close')
  await advance(27000)
  await el('skip').tap()
  await action('proceed')
  await advance(46750)
  await shot('mobile-trend')
  await advance(43250)
  await p.locator('.neighbors summary').tap()
  await p.locator('.neighbors summary').evaluate(e=>e.scrollIntoView())
  await shot('mobile-what-if')
  assert.ok(await el('paper').evaluate(e=>e.scrollWidth<=e.clientWidth))
  await p.close()
})

test('An old local pass, new executive-only pass and a veto hold use their own stamp rules',async()=>{
  const {p,el,advance,click,action,shot}=await load(1366,768)
  await el('automation').press('ArrowRight')
  await el('automation').press('ArrowRight')
  await click('approval')
  await click('start')
  await advance(30000)
  await click('skip')
  await click('decLess')
  await action('proceed')
  assert.equal(await el('approval').getAttribute('aria-valuenow'),'0')
  const initial={meetings:1,automation:70,approvals:1}
  const cmd={minute:120,seq:0,key:'approvals',value:0}
  const sample=run({initial,commands:[cmd]})
  let now=120*250
  for(const [index,kind] of [[0,'local'],[4,'extra']]){
    const event=sample.events.find(e=>e.kind===kind&&e.minute>=122)
    const at=(event.minute-0.55)*250
    await advance(Math.round(at-now))
    now=Math.round(at)
    assert.equal(await el('cargo6').getAttribute('data-task'),String(event.id))
    assert.equal(await el('impact'+index).getAttribute('opacity'),'1')
    assert.equal(await el('impact'+(4-index)).getAttribute('opacity'),'0')
    await shot(index?'executive-only':'old-local')
  }
  await click('veto')
  await action('vetoNow')
  await advance(2200)
  await click('station2')
  assert.match(await el('paper').innerText(),/否决停机还剩/)
  await shot('hold')
  await action('close')
  await click('report')
  await action('settle')
  assert.equal(await p.locator('.neighbors').count(),0)
  await p.close()
})
