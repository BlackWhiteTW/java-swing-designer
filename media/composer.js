'use strict';
(function(root) {
  const {logic,validate}=SwingModel;
  const names={read:'讀取文字 · getText()',int:'宣告整數',each:'逐字元走訪',range:'判斷字元範圍',add:'整數累加',show:'顯示結果 · setText()'};
  function el(parent,tag,text,cls) {
    const out=document.createElement(tag);
    if (text!==undefined) out.textContent=text;
    if (cls) out.className=cls;
    parent.append(out);
    return out;
  }
  function button(parent,text,action,role) {
    const b=el(parent,'button',text);
    b.type='button';
    b.dataset.action=role;
    b.onclick=action;
    return b;
  }
  function options(input,choices,value) {
    input.replaceChildren();
    if (!choices.some(([v])=>v===value)) {
      const missing=el(input,'option',value?'失效 · '+value:'請選擇');
      missing.value=value;
      missing.disabled=true;
    }
    for(const [v,label] of choices) el(input,'option',label).value=v;
    input.value=value;
  }
  function close() {document.getElementById('composer')?.remove();}
  function open(design,owner,apply,save) {
    close();
    const allowed=logic.available(owner);
    let event=allowed.find(key=>owner.logic?.[key])||
      allowed.find(key=>owner[logic.events[key].flag])||
      (owner.type==='JTextField'?'keyReleased':allowed[0]);
    let draft=structuredClone(owner.logic||{version:1});
    const past=[],future=[];
    const dialog=el(document.body,'dialog');
    dialog.id='composer';
    dialog.setAttribute('aria-label','事件與程式邏輯組裝器');
    const heading=el(dialog,'div',undefined,'logic-bar');
    el(heading,'strong','事件組裝器');
    el(heading,'span',owner.type+' · '+owner.name,'logic-owner');
    el(heading,'b','① 觸發');
    const choose=el(heading,'select');
    choose.id='logic-event';
    choose.setAttribute('aria-label','選擇事件');
    choose.onchange=()=>{event=choose.value;render();};
    const undo=button(heading,'復原',()=>restore(past,future),'undo');
    const redo=button(heading,'重做',()=>restore(future,past),'redo');
    const grid=el(dialog,'div',undefined,'logic-grid');
    const editor=el(grid,'div',undefined,'logic-editor');
    const preview=el(grid,'div',undefined,'logic-preview');
    el(preview,'h2','Java 事件預覽');
    const copy=button(preview,'複製事件 Java',()=>{
      SwingPreview.copy(code.textContent);
      message.textContent='正在複製事件方法…';
    },'copy-event');
    const code=el(preview,'pre');
    code.id='logic-code';
    code.tabIndex=0;
    const foot=el(dialog,'div',undefined,'logic-bar');
    const message=el(foot,'span',undefined,'logic-status');
    message.id='logic-status';
    message.setAttribute('role','status');
    button(foot,'取消',close,'cancel');
    const commit=button(foot,'套用步驟',()=>finish(false),'apply');
    commit.className='primary';
    const textControls=design.components.filter(c=>logic.textTypes.includes(c.type))
      .map(c=>[c.name,c.name+' · '+c.type]);
    const snapshot=()=>({draft:structuredClone(draft),event});
    function mutate(fn,rebuild=true) {
      past.push(snapshot());
      if (past.length>60) past.shift();
      future.length=0;
      fn();
      if (rebuild) render(); else refresh();
    }
    function restore(from,to) {
      if (!from.length) return;
      to.push(snapshot());
      ({draft,event}=from.pop());
      render();
    }
    function updated() {
      const next=structuredClone(owner);
      const used=allowed.filter(key=>draft[key]?.length);
      if (used.length) {
        next.logic={version:1};
        for(const key of used) {
          next[logic.events[key].flag]=true;
          next.logic[key]=structuredClone(draft[key]);
        }
      } else delete next.logic;
      return next;
    }
    function refresh() {
      undo.disabled=!past.length;
      redo.disabled=!future.length;
      options(choose,allowed.map(key=>[key,logic.events[key].title+(draft[key]?.length?' ✓':'')]),event);
      const next=updated();
      code.textContent='';
      try {
        if (draft[event]?.length) {
          code.textContent=logic.compile(design,owner,event,draft[event]).method;
        } else {
          code.textContent=owner[logic.events[event].flag]?'尚無步驟，保留原事件 TODO。':'未設定此事件。';
        }
        validate({...design,components:design.components.map(c=>c===owner?next:c)});
        message.textContent='套用會啟用有步驟的事件。按 Ctrl+S 套用並儲存。';
        message.classList.remove('error');
        commit.disabled=false;
      } catch(e) {
        message.textContent=e.message;
        message.classList.add('error');
        commit.disabled=true;
      }
      copy.disabled=commit.disabled || !draft[event]?.length;
    }
    function finish(persist) {
      refresh();
      if (commit.disabled) return;
      const next=updated();
      close();
      apply(next);
      if (persist) save();
    }
    function fresh(base) {
      const used=new Set([design.className,...design.components.map(c=>c.name)]);
      logic.walk(draft[event]||[],b=>{if(b.name) used.add(b.name);});
      let v=base,i=2;
      while (used.has(v)) v=base+i++;
      return v;
    }
    function list(parent,steps,scope,prefix,inLoop) {
      const area=el(parent,'div',undefined,'logic-list');
      area.dataset.path=prefix||'root';
      const vars=(...types)=>[...scope].filter(([,t])=>types.includes(t)).map(([n,t])=>[n,n+' · '+t]);
      const first=(...types)=>vars(...types)[0]?.[0]||'';
      steps.forEach((step,i)=>{
        const pos=prefix?prefix+'.'+(i+1):String(i+1);
        const card=el(area,'div',undefined,'logic-step');
        card.dataset.op=step.op;
        const row=el(card,'div',undefined,'logic-row');
        el(row,'b',pos+'　'+names[step.op]);
        function move(delta) {
          mutate(()=>{[steps[i],steps[i+delta]]=[steps[i+delta],steps[i]];});
        }
        button(row,'上移',()=>move(-1),'up').disabled=i===0;
        button(row,'下移',()=>move(1),'down').disabled=i===steps.length-1;
        button(row,'刪除',()=>mutate(()=>steps.splice(i,1)),'delete');
        const form=el(card,'div',undefined,'logic-params');
        function select(title,key,choices) {
          const label=el(form,'label',title);
          const input=el(label,'select');
          input.dataset.field=key;
          options(input,choices,step[key]);
          input.onchange=()=>mutate(()=>{
            step[key]=input.value;
            if (key==='mode') {
              if (step.mode==='digit') step.char=first('char');
              else delete step.char;
            }
          });
        }
        function edit(title,key,kind='text') {
          const label=el(form,'label',title);
          const input=el(label,'input');
          input.dataset.field=key;
          input.type=kind;
          input.value=step[key]??'';
          if (kind==='text') input.maxLength=key==='name'?64:1;
          input.oninput=()=>mutate(()=>{
            step[key]=kind==='number'?(input.value===''?null:input.valueAsNumber):input.value;
          },false);
          // Preserve focus while typing. Refresh dependent dropdowns after committing a name.
          if (key==='name') input.onchange=()=>{
            const scroll=editor.scrollTop;
            render();
            editor.scrollTop=scroll;
          };
        }
        switch (step.op) {
          case 'read':
            select('來源 · getText()','source',textControls);
            edit('String 名稱','name');
            scope.set(step.name,'String');
            break;
          case 'int':
            edit('int 名稱','name');
            edit('初始值','initial','number');
            scope.set(step.name,'int');
            break;
          case 'each':
            select('字串','text',vars('String'));
            edit('char 名稱','name');
            el(card,'small','每個字元執行下列步驟');
            list(card,step.body,new Map(scope).set(step.name,'char'),pos,true);
            break;
          case 'range':
            select('字元','char',vars('char'));
            edit('起點（含）','from');
            edit('終點（含）','to');
            el(card,'small','條件成立時執行');
            list(card,step.body,new Map(scope),pos,inLoop);
            break;
          case 'add':
            select('整數','name',vars('int'));
            select('累加方式','mode',[['one','每次加 1'],['digit','加上數字字元的值']]);
            if (step.mode==='digit') select('數字字元','char',vars('char'));
            break;
          case 'show':
            select('顯示變數','value',vars('String','int'));
            select('目的 · setText()','target',textControls);
            break;
        }
      });
      const tools=el(area,'div',undefined,'logic-row logic-insert');
      const op=el(tools,'select');
      op.setAttribute('aria-label',(prefix||'事件')+' 新增步驟種類');
      const lastLevel=prefix && prefix.split('.').length>=4;
      options(op,Object.entries(names).filter(([kind])=>!(kind==='each' && inLoop) &&
        !(lastLevel && ['each','range'].includes(kind))),'read');
      button(tools,'＋ 新增步驟',()=>mutate(()=>{
        const initial={
          read:{source:'',name:fresh('text')},
          int:{name:fresh('total'),initial:0},
          each:{text:first('String'),name:fresh('ch'),body:[]},
          range:{char:first('char'),from:'',to:'',body:[]},
          add:{name:first('int'),mode:'one'},
          show:{value:'',target:''}
        };
        steps.push({op:op.value,...initial[op.value]});
      }),'add');
    }
    // Append ordinary typed blocks. Never replace the user's existing program.
    function connect(steps) {
      const box=el(editor,'details',undefined,'logic-connect');
      box.open=!steps.length;
      el(box,'summary','快速連接文字 · 讀取 → 更新');
      const fields=el(box,'div',undefined,'logic-params');
      const preferred=textControls.find(([n])=>n===owner.name) ||
        textControls.find(([n])=>design.components.find(c=>c.name===n).type!=='JLabel') || textControls[0];
      const source=el(el(fields,'label','② 讀取 · getText() → String'),'select');
      source.id='link-source';
      options(source,textControls,preferred[0]);
      const target=el(el(fields,'label','③ 更新 · setText(String)'),'select');
      target.id='link-target';
      const targets=textControls.filter(([n])=>event!=='document' || n!==owner.name);
      const label=targets.find(([n])=>design.components.some(c=>c.name===n && c.type==='JLabel'));
      options(target,targets,label?.[0] || targets.find(([n])=>n!==preferred[0])?.[0] || '');
      const connect=button(box,steps.length?'附加讀取與更新':'加入讀取與更新',()=>mutate(()=>{
        const name=fresh('text');
        steps.push({op:'read',source:source.value,name},{op:'show',target:target.value,value:name});
      }),'connect');
      const update=()=>{connect.disabled=!target.value || !source.value || source.value===target.value || count>46;};
      let count=0;
      logic.walk(steps,()=>count++);
      source.onchange=target.onchange=update;
      update();
      el(box,'small','選兩個不同的元件，再加入步驟。需要運算可在下方新增並移動步驟。');
    }
    function render() {
      editor.replaceChildren();
      const steps=draft[event]??=[];
      const help={
        keyReleased:'放開按鍵時執行。要連滑鼠貼上也更新，請選 DocumentListener。',
        document:'文字變更時執行，不能直接或間接改寫觸發元件。',
        action:owner.type==='JTextField'||owner.type==='JPasswordField'?'按 Enter 時執行。':'觸發動作時執行。',
        item:'選取或取消選取時執行。切換下拉選項可能觸發兩次。'
      };
      el(editor,'p',help[event]);
      if (textControls.length) connect(steps);
      el(editor,'h2','② 讀取／處理 → ③ 更新');
      if (!textControls.length) el(editor,'p','請先回畫布新增 JTextArea、JTextField 或 JLabel，再選擇讀取或顯示元件。');
      list(editor,steps,new Map(),'',false);
      let count=0;
      logic.walk(steps,()=>count++);
      if (count>=48) {
        editor.querySelectorAll('[data-action="add"]').forEach(b=>{b.disabled=true;});
        el(editor,'p','已達本事件 48 步上限，請先刪除不需要的步驟。');
      }
      refresh();
    }
    dialog.oncancel=e=>{e.preventDefault();close();};
    dialog.onkeydown=e=>{
      e.stopPropagation();
      const key=e.key.toLowerCase();
      if (key==='escape') {e.preventDefault();close();return;}
      if (!(e.ctrlKey||e.metaKey)) return;
      if (key==='s') {e.preventDefault();finish(true);}
      if (key==='z'||key==='y') {e.preventDefault();(key==='y'||e.shiftKey?redo:undo).click();}
    };
    render();
    if (dialog.showModal) dialog.showModal();
    else dialog.setAttribute('open','');
  }
  root.SwingComposer={open,close};
})(globalThis);
