(() => {
  'use strict';
  const labels = ['完全同意','基本同意','部分同意','基本不同意','完全不同意','说不清'];
  const host = document.createElement('aside');
  host.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:2147483647';
  document.body.append(host);
  const ui = host.attachShadow({mode:'open'});
  ui.innerHTML = `<style>
    details{background:white;color:#173456;border:1px solid #b5c9df;border-radius:12px;
      padding:12px;font:14px/1.7 system-ui;box-shadow:0 6px 25px #18365925}
    details[open]{width:280px}summary{font-weight:bold;cursor:pointer}
    select,button{padding:6px;border-radius:6px;margin:5px 0;border:1px solid #cad5e1}
    button{cursor:pointer;background:#165b99;color:white}button:disabled{background:#788899}
    output{display:block;color:#215787}small{display:block}small[hidden]{display:none}
    .row{display:flex;align-items:center;gap:6px}
  </style><details open><summary>复旦评教助手 · 非官方</summary>
  <small>每道空题在两档中等概率随机选一档。选相同档次可固定评分。</small>
  <select aria-label="第一档"></select> 与 <select aria-label="第二档"></select>
  <br><label><input type="radio" name="mode" checked>手动提交</label>
  <label><input type="radio" name="mode" id="auto">自动提交</label>
  <label class="row">自动倒计时 <select id="delay" aria-label="自动提交倒计时"><option value="3">3 秒</option><option value="5">5 秒</option><option value="10" selected>10 秒</option></select></label>
  <label class="row"><input type="checkbox" id="bg">允许后台运行（默认切页暂停）</label>
  <small id="bg-tip" hidden>后台运行建议拖出独立窗口且勿最小化，避免浏览器休眠降速。</small>
  <small id="progress">当前列表剩余待统计</small>
  <button id="start">开始</button> <button id="pause" disabled>暂停</button> <button id="stop" disabled>停止</button>
  <output role="status">请先选择档次。逐份核对，手动提交。</output></details>`;
  const selects = [...ui.querySelectorAll('select[aria-label="第一档"],select[aria-label="第二档"]')];
  for (const s of selects) {
    s.add(new Option('请选择',''));
    for (const label of labels) s.add(new Option(label,label));
  }
  const start = ui.querySelector('#start'), stop = ui.querySelector('#stop');
  const status = msg => ui.querySelector('output').textContent = msg;
  const visible = e => e.getClientRects().length && e.checkVisibility?.({visibilityProperty:true,opacityProperty:true}) !== false;
  const clean = s => (s||'').replace(/\s/g,'');
  const controls = p => [...p.querySelectorAll('input[type=radio],[role=radio]')]
    .filter(x => x.matches('input') || !x.querySelector('input[type=radio]'));

  // 仅匹配完整的六档选项，按文字对应控件。
  function questions(doc) {
    const result = [], seen = new Set();
    for (const r of controls(doc)) {
      for (let p=r.parentElement; p && p!==doc.body; p=p.parentElement) {
        if (seen.has(p)) break;
        const row = controls(p);
        if (row.length>6) break;
        if (row.length!==6 || !visible(p)) continue;
        seen.add(p);
        const names = row.map(x => {
          let t = clean(x.getAttribute('aria-label') || x.labels?.[0]?.innerText);
          for (let b=x; b && b!==p && !labels.includes(t); b=b.parentElement) {
            if (controls(b).length>1) break;
            t = clean(b.innerText);
          }
          return t;
        });
        if (labels.every(l => names.includes(l))) result.push(labels.map(l => row[names.indexOf(l)]));
        else if (clean(p.innerText).endsWith(labels.join('')) && row.every(x=>x.matches('input'))) result.push(row);
        break;
      }
    }
    for (const f of doc.querySelectorAll('iframe')) {
      if (visible(f) && f.contentDocument) result.push(...questions(f.contentDocument));
    }
    return result;
  }

  function cards() {
    return [...document.querySelectorAll('span,div,i,b,em,label,a,li,p,strong,small')]
      .filter(e => visible(e) && clean(e.textContent)==='未评教' &&
        ![...e.children].some(c=>clean(c.textContent)==='未评教') &&
        !e.closest('form,button,[role=dialog],a[href^="http"]'));
  }
  const checked = x => x.checked || x.getAttribute('aria-checked')==='true';
  function fillUnanswered(rows) {
    let count = 0;
    for (const row of rows) {
      if (row.some(x=>checked(x) || !x.isConnected || x.matches(':disabled,[aria-disabled=true]') ||
          (!x.matches('input') && x.getAttribute('aria-checked')!=='false'))) continue;
      const choice = selects[Math.random()<0.5 ? 0 : 1].value;
      const x = row[labels.indexOf(choice)];
      if (x.closest('button,a')) continue;
      x.click();
      if (!checked(x)) return finish('无法确认选中状态，已停止。请核对当前问卷。');
      count++;
    }
    return count;
  }
  function fill(rows) {
    const count = fillUnanswered(rows);
    if (count === undefined) return;
    if (auto.checked) {
      phase='preparing';
      deadline=Date.now()+6000;
      status('已预填 '+rows.length+' 题，正在等待提交按钮就绪…');
      return prepareStep(rows);
    }
    status('识别到 '+rows.length+' 题，预填 '+count+' 题。请核对、修改并手动提交，返回列表后继续。');
  }

  const auto=ui.querySelector('#auto'), pause=ui.querySelector('#pause');
  const delaySelect = ui.querySelector('#delay');
  const bg = ui.querySelector('#bg');
  const bgTip = ui.querySelector('#bg-tip');
  const delaySeconds = () => {
    const v = Number(delaySelect.value);
    return [3, 5, 10].includes(v) ? v : 10;
  };
  const progress=ui.querySelector('#progress');
  let timer, phase, previous, deadline, paused, original, target, doc, confirmed, confirmDeadline, remaining, returnStart, settled;
  let pending;
  const dialogs='dialog[open],[role=dialog],[role=alertdialog],.bh-dialog,.bh-dialog-con,.bh-dialog-center,.bh-modal,.jqx-window,.layui-layer-dialog,.modal,.messager-window';
  const errors=/失败|错误|异常|未填|未选|必填|请填写|请补充|请先选择|不能为空|不完整|重复提交/;
  function hasError() {
    for (const root of new Set([document,doc])) {
      if (!root || !root.defaultView) continue;
      const notices=root.querySelectorAll(dialogs+',[role=alert],.alert-danger,.error,.toast-error');
      if ([...notices].some(e=>visible(e) && !e.contains(target) && errors.test(clean(e.innerText)))) return true;
    }
    return false;
  }
  function lock(active) {
    start.disabled=active;
    stop.disabled=pause.disabled=!active;
    ui.querySelectorAll('select,input').forEach(e=>e.disabled=active);
    delaySelect.disabled = active || !auto.checked;
    paused=false;
    pause.textContent='暂停';
  }
  function finish(msg) {
    clearInterval(timer);
    timer=null;
    lock(false);
    status(msg);
  }
  function count(n) {
    progress.textContent=n==null?'从问卷启动，仅处理当前一份':'当前列表剩余 '+n+' 份（按可见标记统计）';
  }
  function openNext(list) {
    count(list.length);
    if (!list.length) return finish('没有可见的未评教卡片，已停止。请核对列表。');
    previous=list.length;
    phase='opening';
    deadline=Date.now()+12000;
    status('正在打开下一份问卷…');
    list[0].click();
  }
  function buttons(root,pattern) {
    const matches=[...root.querySelectorAll('button,input[type=button],input[type=submit],a,[role=button],.bh-btn,.bh-dialog-btn')]
      .filter(x=>visible(x)&&!x.matches(':disabled,[aria-disabled=true],.disabled') &&
        !x.matches('a[href^="http"],a[target]') && pattern.test(clean(x.innerText||x.value)));
    return matches.filter(x=>!matches.some(other=>other!==x && x.contains(other)));
  }
  function submitButton(rows) {
    if (!rows.length || rows.some(row=>row.filter(checked).length!==1 || row[0].ownerDocument!==doc)) return;
    const candidates=buttons(doc,/^(提交|提交评教|提交评价|提交问卷|确认提交|保存并提交)$/);
    if (candidates.length!==1) return;
    const button=candidates[0];
    const form=button.form||button.closest('form,[role=dialog]');
    if (form && !rows.every(row=>form.contains(row[0]))) return;
    if ((form||doc).querySelector(':invalid:not(form):not(fieldset)')) return;
    return button;
  }
  function prepareStep(rows) {
    if (!rows.length) {
      if (Date.now()>deadline) return finish('未识别到六档题，已停止。请手动检查。');
      return;
    }
    if (rows.some(row=>!row.some(checked)) && fillUnanswered(rows) === undefined) return;
    doc=rows[0][0].ownerDocument;
    const btn=submitButton(rows);
    if (!btn) {
      if (Date.now()>deadline) return finish('无法确认唯一提交按钮、完整评分或必填项，已停止。请手动核对。');
      return;
    }
    target=btn;
    original=rows.flat();
    phase='countdown';
    const sec = delaySeconds();
    remaining = sec;
    confirmed=false;
    confirmDeadline=0;
    deadline = Date.now() + sec * 1000;
    status('已选 ' + rows.length + ' 题，' + sec + ' 秒后自动提交。可暂停修改。');
  }
  // 只处理明确询问是否提交的网页对话框；出现后停留 3 秒便于核对总分。原生弹窗由用户处理。
  function confirmation() {
    const matches=[...doc.querySelectorAll(dialogs)]
      .filter(d=>visible(d) && !d.contains(target) && d.innerText.length<=220 &&
        /(?:是否|确认|确定).{0,10}提交|提交后.{0,12}(?:确认|继续|确定)/.test(clean(d.innerText)) &&
        !/失败|错误|异常|未填|未选|删除|撤销|重新提交|重复/.test(d.innerText));
    const top=matches.filter(d=>!matches.some(o=>o!==d && o.contains(d)));
    const dialog=top.length===1 ? top[0] : null;
    const yes=dialog ? buttons(dialog,/^(确定|确认|是|确认提交|提交|好的)$/) : [];
    const text=dialog && dialog.innerText;
    // 确认一旦开始，变化或失效即停止，不续期、不重试。
    if (pending && (pending.dialog!==dialog || pending.text!==text ||
        yes.length!==1 || pending.button!==yes[0])) {
      finish('确认框、内容或按钮发生变化，已停止，请手动核对。');
      return true;
    }
    if (!dialog || yes.length!==1) return false;
    const now=Date.now();
    if (!pending) {
      pending={dialog,button:yes[0],text};
      confirmDeadline=now+3000;
      deadline=now+15000;
    }
    const left=Math.ceil((confirmDeadline-now)/1000);
    if (left>0) {
      status('已弹出总分确认框，停留 '+left+' 秒后确认提交。可暂停核对。');
      return true;
    }
    confirmed=true;
    confirmDeadline=0;
    deadline=now+15000;
    status('已点击确认，等待返回列表。');
    yes[0].click();
    return true;
  }
  function tick() {
    if (paused || !timer || (document.hidden && !bg.checked)) return;
    try {
      const rows=questions(document);
      if (phase==='preparing') return prepareStep(rows);
      if (phase==='countdown') {
        if (rows.flat().length!==original.length || rows.flat().some((x,i)=>x!==original[i]) ||
            submitButton(rows)!==target) return finish('问卷或按钮已变化，已停止，请手动检查。');
        remaining=Math.ceil((deadline-Date.now())/1000);
        if (remaining>0) return status('已选 '+rows.length+' 题，'+remaining+' 秒后自动提交。可暂停修改。');
        phase='sending';
        confirmed=false;
        confirmDeadline=0;
        deadline=Date.now()+15000;
        status('已点击提交，等待总分确认框。请勿重复提交。');
        pending=null;
        target.click();
        return;
      }
      if ((phase==='sending' || phase==='returning') && hasError())
        return finish('网页提示错误，已停止。请核对提交状态。');
      if (phase==='sending') {
        if (!confirmed && confirmation()) return;
        if (!rows.length) {
          phase='returning';
          returnStart=Date.now();
          deadline=returnStart+8000;
          settled=0;
          return;
        }
        if (Date.now()>deadline) return finish('未确认提交结果，已停止且不会重试。请检查网站提示。');
        return;
      }
      if (phase==='review') {
        if (rows.length) return;
        phase='returning';
        returnStart=Date.now();
        deadline=returnStart+8000;
        settled=0;
        return;
      }
      if (phase==='returning') {
        if (rows.length) return finish('问卷重新出现，已停止。请核对提交状态。');
        const now=Date.now();
        if (now-returnStart<800) return;
        if (!previous) {
          if (now-returnStart>=1200) return finish('当前问卷已关闭，请核对提交状态。');
          return;
        }
        const list=cards();
        count(list.length);
        if (list.length===previous-1) {
          settled++;
          if (settled>=2) return openNext(list);
        } else if (list.length<previous-1) {
          return finish('未评教数量减少超过 1 份，已停止。请核对列表。');
        } else {
          settled=0;
          if (now>deadline) return finish('未评教数量未按预期减少，已停止。请核对列表。');
        }
        return;
      }
      if (rows.length) {
        phase='review';
        return fill(rows);
      }
      if (phase==='initial') return openNext(cards());
      if (Date.now()>deadline) finish('未识别到六档题，已停止。请手动打开问卷。');
    } catch {
      finish('页面结构发生变化，已停止。请检查问卷。');
    }
  }
  start.onclick=()=>{
    if (selects.some(s=>!s.value)) return status('请明确选择两个档次。');
    const sec = delaySeconds();
    const bgMsg = bg.checked ? '已开启允许后台运行，建议独立窗口运行且勿最小化。' : '切换标签页会自动暂停。';
    if (auto.checked && !window.confirm('开启连续自动提交？每份问卷预填后倒计时 ' + sec + ' 秒点击提交，弹出总分确认框后再停留 3 秒正式确认，提交后可能无法撤回。两档不同会逐题随机选择。' + bgMsg + '请按真实体验核对，必要时暂停。')) return;
    lock(true);
    doc=null; target=null; pending=null;
    phase='initial';
    previous=0;
    count(null);
    timer=setInterval(tick,400);
    tick();
  };
  pause.onclick=()=>{
    paused=!paused;
    pause.textContent=paused?'继续':'暂停';
    if (paused) return status('已暂停。已发出的提交无法撤回。');
    if (phase==='countdown') deadline = Date.now() + delaySeconds() * 1000;
    if (phase==='preparing') deadline=Date.now()+6000;
    if (phase==='sending' && confirmDeadline) { confirmDeadline=Date.now()+3000; deadline=Date.now()+15000; }
    if (phase==='returning') deadline=Date.now()+8000;
    status(phase==='review'?'已继续，等待手动提交。':'已继续。');
    tick();
  };
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden && !bg.checked && timer && !paused) pause.click();
  });
  for (const mode of ui.querySelectorAll('input[name="mode"]')) {
    mode.addEventListener('change', () => {
      if (!timer) delaySelect.disabled = !auto.checked;
    });
  }
  bg.addEventListener('change', () => { bgTip.hidden = !bg.checked; });
  stop.onclick=()=>finish('已停止，已填内容保留。已发出的提交无法撤回。');
  lock(false);
})();
