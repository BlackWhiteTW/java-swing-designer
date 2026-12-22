'use strict';
// One compiler for the Webview preview and extension-host export.
(function(root) {
  const events = {
    keyReleased:{flag:'keyEvent',title:'KeyAdapter · keyReleased'},
    action:{flag:'action',title:'ActionListener · actionPerformed'},
    document:{flag:'documentEvent',title:'DocumentListener · 文字變更'},
    item:{flag:'itemEvent',title:'ItemListener · 選項改變'}
  };
  const textTypes=['JTextField','JTextArea','JLabel'];
  const keys={
    read:['source','name'], int:['name','initial'], each:['text','name','body'],
    range:['char','from','to','body'], add:['name','mode'], show:['target','value']
  };
  function check(ok,message) { if (!ok) throw new Error(message); }
  function object(value) {return value && typeof value==='object' && !Array.isArray(value);}
  function literal(ch) {
    check(typeof ch==='string' && ch.length===1 && !/[\x00-\x1f\x7f-\x9f\ud800-\udfff]/.test(ch),
      '範圍兩端都要填一個可顯示的字元（不含代理對）');
    return "'"+(ch==="'" || ch==='\\'?'\\':'')+ch+"'";
  }
  function walk(steps,visit) {
    for (const step of steps) {
      visit(step);
      if (step.body) walk(step.body,visit);
    }
  }
  function rename(owner,from,to) {
    for(const key of Object.keys(events)) walk(owner.logic?.[key]||[],step=>{
      if(step.source===from) step.source=to;
      if(step.target===from) step.target=to;
    });
  }
  function create(identifier,actions) {
    function available(c) {
      const list=[];
      if (actions.includes(c.type)) list.push('action');
      if (!['JPanel','JLabel'].includes(c.type)) list.push('keyReleased');
      if (['JTextField','JTextArea','JPasswordField'].includes(c.type)) list.push('document');
      if (['JCheckBox','JRadioButton','JComboBox'].includes(c.type)) list.push('item');
      return list;
    }

    // Use only validated names and fixed phrases. Java resolves Unicode escapes
    // even inside comments, so never include captions, items or raw range literals.
    function trigger(c,event) {
      const action=['JTextField','JPasswordField'].includes(c.type)?'按下 Enter':
        c.type==='JComboBox'?'選取或確認選項':'啟動按鈕或選項';
      const when={
        keyTyped:'輸入字元時觸發 keyTyped，此時文字可能尚未更新',
        keyReleased:'放開按鍵時觸發 keyReleased，包括不產生字元的按鍵',
        action:action+' 時觸發 ActionListener 的 actionPerformed',
        document:'文件內容或屬性變更時通知 DocumentListener，包含貼上與刪除',
        item:'選取或取消選取時觸發 ItemListener 的 itemStateChanged'
      };
      return c.name+' '+when[event];
    }

    function compile(design,owner,event,steps) {
      check(available(owner).includes(event),'元件不支援此事件');
      const components=new Map(design.components.map(c=>[c.name,c]));
      const refs=new Map([[owner.name,owner]]);
      const names=new Set([design.className,...components.keys()]);
      const lines=[];
      let count=0;
      function reference(name) {
        const c=components.get(name);
        check(c && textTypes.includes(c.type),'文字元件「'+(name||'未選擇')+'」不存在或類型不適用，請重新選擇來源或目的地');
        refs.set(name,c);
        return c;
      }
      function declare(name,type,scope) {
        identifier(name);
        check(!names.has(name),'變數名稱重複或與元件、類別同名「'+name+'」');
        names.add(name);
        scope.set(name,type);
      }
      function block(items,scope,depth,path,inLoop,digits) {
        check(Array.isArray(items) && items.length>0,'區塊內至少需要一個步驟');
        check(path.length<5,'巢狀區塊最多五層');
        const write=s=>lines.push('    '.repeat(depth)+s);
        const note=text=>{if (design.teachingComments!==false) write('// '+text);};
        function requireType(name,type) {
          check(scope.get(name)===type,'「'+(name||'未選擇')+'」需為已宣告且在此範圍內的 '+type);
        }
        for(let i=0;i<items.length;i++) {
          const b=items[i],position=path.concat(i+1);
          try {
            check(++count<=48,'每個事件最多 48 個步驟');
            check(object(b) && typeof b.op==='string' && Object.hasOwn(keys,b.op),'未知步驟');
            const fields=['op',...keys[b.op]];
            if (b.op==='add' && b.mode==='digit') fields.push('char');
            check(Object.keys(b).every(k=>fields.includes(k)) && fields.every(k=>Object.hasOwn(b,k)),
              '步驟欄位缺漏或含未支援參數');
            switch (b.op) {
              case 'read':
                reference(b.source);
                declare(b.name,'String',scope);
                note('讀取 '+b.source+' 的文字，存入 '+b.name);
                write('String '+b.name+' = '+b.source+'.getText();');
                break;
              case 'int':
                check(Number.isInteger(b.initial) && b.initial>=-2147483648 && b.initial<=2147483647,
                  '初始值需為 32 位元整數');
                declare(b.name,'int',scope);
                note('每次執行到這裡，都將整數 '+b.name+' 初始化為 '+b.initial);
                write('int '+b.name+' = '+b.initial+';');
                break;
              case 'each': {
                check(!inLoop,'請勿在逐字元迴圈內再加入迴圈');
                requireType(b.text,'String');
                const inner=new Map(scope);
                declare(b.name,'char',inner);
                note('逐一走訪 '+b.text+' 的字元，當前字元存入 '+b.name);
                write('for (char '+b.name+' : '+b.text+'.toCharArray()) {');
                block(b.body,inner,depth+1,position,true,digits);
                write('}');
                break;
              }
              case 'range': {
                requireType(b.char,'char');
                const from=literal(b.from),to=literal(b.to);
                check(b.from<=b.to,'字元起點不可大於終點');
                const narrowed=new Set(digits);
                if (b.from>='0' && b.to<='9') narrowed.add(b.char);
                note('只有 '+b.char+' 落在指定字元範圍內（含兩端）才執行以下步驟');
                write('if ('+b.char+' >= '+from+' && '+b.char+' <= '+to+') {');
                block(b.body,new Map(scope),depth+1,position,inLoop,narrowed);
                write('}');
                break;
              }
              case 'add':
                requireType(b.name,'int');
                check(b.mode==='one'||b.mode==='digit','請選擇累加方式');
                if (b.mode==='one') {
                  note('每次執行就將 '+b.name+' 加一');
                  write(b.name+'++;');
                }
                else {
                  requireType(b.char,'char');
                  check(digits.has(b.char),'數字累加需在同一字元的 0 到 9 之內的範圍判斷中');
                  note('將數字字元 '+b.char+' 減去字元 0，換算成數值後加到 '+b.name);
                  write(b.name+' += '+b.char+" - '0';");
                }
                break;
              case 'show': {
                const target=reference(b.target);
                check(event!=='document' || target.name!==owner.name,'DocumentListener 不能回寫觸發中的文字元件');
                const type=scope.get(b.value);
                check(type==='int'||type==='String','請選用此範圍內已宣告的 String 或 int 變數');
                note('將 '+b.value+(type==='int'?' 轉成字串後顯示在 ':' 以純文字顯示在 ')+b.target);
                if (type==='String' && target.type==='JLabel')
                  write(b.target+'.putClientProperty("html.disable", java.lang.Boolean.TRUE);');
                write(b.target+'.setText('+(type==='int'?'String.valueOf('+b.value+')':b.value)+');');
                break;
              }
            }
          } catch(e) {
            if (e.message.startsWith('步驟 ')) throw e;
            throw Error('步驟 '+position.join('.')+'　'+e.message);
          }
        }
      }
      const key=event==='keyReleased';
      block(steps,new Map(),key || event==='document'?4:3,[],false,new Set());
      const name=({keyReleased:'bindKey_',action:'bindAction_',document:'bindDocument_',item:'bindItem_'})[event]+owner.name;
      const params=Array.from(refs.values(),c=>c.type+(['JList','JComboBox'].includes(c.type)?'<String>':'')+' '+c.name);
      const method=[];
      if (design.teachingComments!==false) method.push('    // '+trigger(owner,event));
      method.push('    private static void '+name+'('+params.join(', ')+') {');
      if (key) {
        method.push('        '+owner.name+'.addKeyListener(new java.awt.event.KeyAdapter() {',
          '            @Override public void keyReleased(java.awt.event.KeyEvent _event) {',
          ...lines,'            }','        });');
      } else if (event==='document') {
        method.push('        '+owner.name+'.getDocument().addDocumentListener(new javax.swing.event.DocumentListener() {',
          '            private void updateText() {',...lines,'            }');
        for (const callback of ['insertUpdate','removeUpdate','changedUpdate'])
          method.push('            @Override public void '+callback+'(javax.swing.event.DocumentEvent _event) { updateText(); }');
        method.push('        });');
      } else {
        const listener=event==='item'?'addItemListener':'addActionListener';
        method.push('        '+owner.name+'.'+listener+'(_event -> {',...lines,'        });');
      }
      method.push('    }');
      return {event,owner:owner.name,refs:[...refs.keys()],method:method.join('\n'),call:name+'('+[...refs.keys()].join(', ')+');'};
    }

    function programs(design,c) {
      if (c.logic===undefined) return [];
      const data=c.logic;
      check(object(data) && data.version===1,c.name+' 的事件組裝格式需為 version 1');
      const list=Object.keys(data).filter(k=>k!=='version');
      check(list.length && list.every(key=>Object.hasOwn(events,key)),c.name+' 的事件名稱缺漏或不支援');
      return list.map(key=>{
        try {
          check(available(c).includes(key),'此元件不支援此事件');
          check(c[events[key].flag]===true,'已有組裝步驟，請先在事件編輯器移除步驟才能取消勾選');
          return compile(design,c,key,data[key]);
        } catch(e) {throw Error(c.name+' · '+events[key].title+'　'+e.message);}
      });
    }
    return {available,compile,programs,events,rename,textTypes,walk,trigger};
  }
  if (typeof module!=='undefined') module.exports={create};
  else root.SwingLogic={create};
})(globalThis);
