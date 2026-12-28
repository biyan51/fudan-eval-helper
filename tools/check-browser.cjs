const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path')
const dir=path.resolve(__dirname,'../extension')
const html=`<!doctype html><meta charset=utf-8><main><div>甲<span>未评教</span></div><div>乙<span>未评教</span></div></main>
<section hidden><div>${'完全同意 基本同意 部分同意 基本不同意 完全不同意 说不清'.split(' ').map(l=>'<label><input type=radio name=q>'+l+'</label>').join('')}</div><button id=submit>提交</button></section>
<script>
let opens=0,clicks=0,submits=0
const m=document.querySelector('main'),s=document.querySelector('section')
m.onclick=()=>{opens++;m.hidden=true;s.hidden=false}
function show(text='总分85分，确认提交吗？'){
 const d=document.createElement('div');d.setAttribute('role','dialog')
 d.innerHTML='<span>'+text+'</span><button>确定</button>'
 d.onclick=()=>{clicks++;d.remove();m.firstElementChild.remove();s.hidden=true;m.hidden=false}
 document.body.append(d)
}
submit.onclick=()=>{submits++;show(location.hash==='#required'?'请填写必填评语，确认提交吗？':undefined)}
</script>`
async function run(channel){
 const edge=channel==='msedge'
 const b=await chromium.launchPersistentContext('',{channel,headless:true,args:edge?['--disable-extensions-except='+dir,'--load-extension='+dir]:[]})
 try{
 await b.route('**/*',r=>r.fulfill({body:html,contentType:'text/html; charset=utf-8'}))
 for(const scenario of ['replace','text','button','required','disabled','late','normal','manual']){
  const p=await b.newPage()
  try{
  p.setDefaultTimeout(9500)
  p.on('dialog',d=>d.accept())
  await p.goto('https://yzsfwapp.fudan.edu.cn/gsapp/sys/wspjappfudan/demo#'+scenario)
  if(!edge)await p.addScriptTag({path:path.join(dir,'assistant.js')})
  for(const name of ['第一档','第二档'])await p.getByLabel(name).selectOption('基本同意')
  if(scenario!=='manual'){await p.click('#auto');await p.selectOption('#delay','3')}
  await p.click('#start')
  if(scenario==='manual'){
   await p.waitForSelector('section input:checked')
   await p.waitForTimeout(3500)
   assert.equal(await p.evaluate(()=>submits),0)
  }else{
   if(scenario!=='required'){
    await p.locator('output').filter({hasText:'停留'}).waitFor()
    await p.evaluate(k=>{
     const d=document.querySelector('[role=dialog]'),btn=d.querySelector('button')
     if(k==='replace'){d.remove();show('总分60分，确认提交吗？')}
     if(k==='text')d.firstChild.textContent='总分60分，确认提交吗？'
     if(k==='disabled')btn.disabled=true
     if(k==='button')btn.replaceWith(btn.cloneNode(true))
     if(k==='late')d.addEventListener('click',()=>setTimeout(()=>document.body.insertAdjacentHTML('beforeend','<div role=alert>提交失败</div>'),600))
    },scenario)
   }
   if(scenario==='normal')await p.waitForFunction(()=>opens===2)
   else await p.waitForSelector('#start:enabled')
   assert.deepEqual(await p.evaluate(()=>[opens,clicks,submits]),[scenario==='normal'?2:1,['normal','late'].includes(scenario)?1:0,1])
  }
  console.log(channel,scenario,'OK')
  }finally{await p.close()}
 }
 }finally{await b.close()}
}
run(process.argv[2]||'chrome').catch(e=>{console.error(e);process.exitCode=1})
