const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const path = require('node:path');
const fs = require('node:fs');
const script = new vm.Script(fs.readFileSync(process.env.EVAL_SCRIPT || path.join(__dirname,'extension/assistant.js'),'utf8'));

// 直接执行发布脚本。只模拟用到的页面接口，轮询时间由测试显式推进。
function fixture({list=false,manual=false,delay=3,background=false}={}) {
  const state={now:0,open:!list,cards:2,opens:0,submits:0,yes:0,dialogs:[],errors:[]};
  function element(text='') {
    return {innerText:text,textContent:text,children:[],style:{},isConnected:true,
      getClientRects(){return [1]}, getAttribute(){return null},closest(){return null},
      contains(){return false},matches(s){return s.startsWith(':disabled') && !!this.disabled},
      querySelector(){return null},querySelectorAll(){return []},add(){},addEventListener(){},
      click(){if(!this.disabled)this.onclick?.()}};
  }
  const fields={}, get=k=>fields[k]??=element();
  const picks=[element(),element()];
  picks.forEach(e=>e.value='基本同意');
  const host=element();
  host.attachShadow=()=>({querySelector:get,querySelectorAll:s=>s.startsWith('select[')?picks:[]});
  const row=element(),submit=element('提交'),card=element('未评教');
  submit.onclick=()=>state.submits++;
  card.onclick=()=>{state.open=true;state.opens++};
  const document={body:{append(){}},defaultView:{},createElement:()=>host,
    querySelector(){return null},
    addEventListener(k,fn){this[k]=fn},
    querySelectorAll(s){
      if(s.startsWith('input[type=radio]'))return state.open?options:[];
      if(s.startsWith('button,'))return [submit];
      if(s.startsWith('span,'))return state.open?[]:Array(state.cards).fill(card);
      if(s.includes('[role=alert]'))return [...state.errors,...(s.includes('[role=dialog]')?state.dialogs:[])];
      if(s.startsWith('dialog['))return state.dialogs;
      return [];
    }
  };
  const options='完全同意 基本同意 部分同意 基本不同意 完全不同意 说不清'.split(' ').map(name=>{
    const x=element();
    Object.assign(x,{ownerDocument:document,parentElement:row,labels:[element(name)],matches:s=>s==='input',onclick(){x.checked=true}});
    return x;
  });
  row.querySelectorAll=()=>options;
  state.dialog=(text='总分85分，确认提交吗？')=>{
    const d=element(text);
    d.buttons=[state.button()];
    d.querySelectorAll=()=>d.buttons;
    state.dialogs=[d];
    return d;
  };
  state.button=()=>Object.assign(element('确定'),{onclick:()=>state.yes++});
  state.error=()=>state.errors.push(element('提交失败'));
  state.hide=flag=>{document.hidden=flag;document.visibilitychange()};
  state.tick=(ms=0)=>{state.now+=ms;state.poll?.();assert.doesNotMatch(get('output').textContent,/页面结构发生变化/)};
  state.active=()=>!!state.poll;
  state.status=()=>get('output').textContent;
  state.resume=()=>get('#pause').click();
  state.close=()=>{state.open=false;state.dialogs=[];state.cards--};
  state.submit=()=>{state.tick(delay*1000);assert.equal(state.submits,1)};
  vmScript();
  function vmScript(){
    script.runInNewContext({document,window:{confirm:()=>true},Date:{now:()=>state.now},Option:class {},
      setInterval(fn){state.poll=fn;return 1},clearInterval(){state.poll=null}});
  }
  get('#auto').checked=!manual;
  get('#delay').value=String(delay);
  get('#bg').checked=background;
  get('#start').click();
  if(list)state.tick();
  assert(state.active(),state.status());
  return state;
}
function sent(opts){const f=fixture(opts);f.submit();return f}
function pending(opts){const f=sent(opts);f.dialog();f.tick();assert.match(f.status(),/停留/);return f}
function stopped(f){assert.equal(f.active(),false,f.status());assert.equal(f.yes,0);assert.equal(f.submits,1)}
const regression=(name,fn)=>test('回归 '+name,fn);
const guard=(name,fn)=>test('防误点 '+name,fn);
for(const delay of [3,5,10])regression('提交倒计时 '+delay+' 秒',()=>{
  const f=fixture({delay});f.tick(delay*1000-1);assert.equal(f.submits,0);f.tick(1);assert.equal(f.submits,1)
});
regression('首次提交后休眠一分钟才检测到弹窗',()=>{
  const f=sent({background:true});f.hide(true);f.dialog();f.tick(60000);f.tick(2999);assert.equal(f.yes,0);f.tick(1);assert.equal(f.yes,1)
});
regression('确认期间休眠一分钟',()=>{const f=pending({background:true});f.hide(true);f.tick(60000);assert.equal(f.yes,1)});
regression('唤醒时问卷已关闭',()=>{const f=sent({list:true});f.close();f.tick(60000);f.tick(800);f.tick(400);assert.equal(f.opens,2)});
regression('恰好十五秒继续等待',()=>{const f=sent();f.tick(15000);assert(f.active())});
regression('十五秒加一毫秒超时',()=>{const f=sent();f.tick(15001);stopped(f);assert.match(f.status(),/重试/)});
regression('确认后超时不重复点击',()=>{const f=pending();f.tick(3000);f.tick(15001);assert.equal(f.yes,1);assert(!f.active())});
regression('错误优先于确认框',()=>{const f=pending();f.error();f.tick(3000);stopped(f)});
for(const kind of ['双弹窗','双按钮','无按钮','禁用按钮'])regression(kind,()=>{
  const f=sent(),d=f.dialog();
  if(kind==='双弹窗')f.dialogs.push({...d});
  if(kind==='双按钮')d.buttons.push(f.button());
  if(kind==='无按钮')d.buttons=[];
  if(kind==='禁用按钮')d.buttons[0].disabled=true;
  f.tick();f.tick(4000);f.tick(16000);stopped(f)
});
regression('嵌套对话框只确认一次',()=>{const f=sent(),d=f.dialog();f.dialogs.push({...d,contains:x=>x===d});f.tick();f.tick(3000);assert.equal(f.yes,1)});
regression('切页暂停后重计时',()=>{const f=fixture();f.hide(true);f.tick(60000);f.hide(false);f.resume();f.tick(2999);assert.equal(f.submits,0);f.tick(1);assert.equal(f.submits,1)});
regression('数量异常减少',()=>{const f=sent({list:true});f.close();f.cards=0;f.tick();f.tick(800);stopped(f);assert.equal(f.opens,1)});
regression('问卷关闭后重现',()=>{const f=sent();f.close();f.tick();f.open=true;f.tick();stopped(f)});
regression('手动模式不提交',()=>{const f=fixture({manual:true});f.tick(60000);assert.equal(f.submits,0);assert(f.active())});
regression('确认倒计时暂停继续',()=>{const f=pending();f.resume();f.tick(60000);f.resume();f.tick(2999);assert.equal(f.yes,0);f.tick(1);assert.equal(f.yes,1)});
regression('列表数量未减少则停止',()=>{const f=sent({list:true});f.open=false;f.tick();f.tick(8001);stopped(f);assert.equal(f.opens,1)});
regression('确认后问卷关闭优先于超时',()=>{const f=pending({list:true});f.tick(3000);f.close();f.tick(60000);f.tick(800);f.tick(400);assert.equal(f.opens,2);assert.equal(f.yes,1)});
guard('总分八十五分的弹窗被六十分的新框替换',()=>{const f=pending();f.dialog('总分60分，确认提交吗？');f.tick(3000);stopped(f)});
guard('原弹窗总分改变',()=>{const f=pending();f.dialogs[0].innerText='总分60分，确认提交吗？';f.tick(3000);stopped(f)});
guard('普通确认框内提示必填评语',()=>{const f=sent();f.dialog('请填写必填评语，确认提交吗？');f.tick();f.tick(3000);stopped(f)});
guard('返回列表后报错且数量减少',()=>{const f=sent({list:true});f.close();f.tick();f.tick(800);f.error();f.tick(400);assert.equal(f.opens,1);stopped(f)});
guard('按钮反复禁用不续期',()=>{const f=pending();for(let n=0;n<60;n++){f.dialogs[0].buttons[0].disabled=n%2===0;f.tick(1000)}stopped(f)});
guard('只有确认按钮被替换',()=>{const f=pending();f.dialogs[0].buttons=[f.button()];f.tick(3000);stopped(f)});
