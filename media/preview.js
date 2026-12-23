'use strict';
(function(root) {
  const $=id=>document.getElementById(id);
  const studio=$('studio'), code=$('java-code'), parts=$('java-part');
  const titles={declare:'宣告與初始化',setup:'設定',event:'事件'};
  const text=[['getText()','讀取文字'],['setText("文字")','更新文字']];
  const choices=[['isSelected()','是否已勾選'],['setSelected(true)','勾選']];
  const methods={
    JLabel:text,JTextField:text,JTextArea:[...text,['append("文字")','追加文字']],
    JButton:[...text,['doClick()','觸發按鈕']],JCheckBox:choices,JRadioButton:choices,
    JPasswordField:[['getPassword()','讀取字元陣列，用完請清除'],['setText("")','清空']],
    JComboBox:[['getSelectedItem()','取得選項'],['setSelectedIndex(0)','選取第一項']],
    JList:[['getSelectedValue()','讀取選項'],['clearSelection()','取消選取']],
    JTable:[['getSelectedRow()','選取的列，未選為 -1'],['getRowCount()','總列數']],
    JPanel:[['getComponentCount()','子元件數量'],['revalidate()','更新配置']]
  };
  const copy=text=>host.postMessage({kind:'copyJava',text});
  function guide(box,c) {
    const detail=node('details',box);
    detail.id='java-methods';
    detail.open=true;
    node('summary',detail,'常用方法 · 點選複製');
    for (const [method,help] of [...methods[c.type],['setEnabled(false)','停用']]) {
      const snippet=c.name+'.'+method+';';
      const button=node('button',detail);
      node('code',button,snippet);
      node('small',button,help);
      button.title='複製 '+snippet;
      button.onclick=()=>copy(snippet);
    }
    const tips=node('details',box);
    node('summary',tips,'Java 8 API · '+c.type);
    for(const e of SwingKnowledge.entries.filter(x=>x.type===c.type)){
      const item=node('details',tips);node('summary',item,e.title);
      node('p',item,SwingKnowledge.help(e)+' '+e.tip);
      node('button',item,'複製範例').onclick=()=>copy(e.code)
    }
  }

  // Only tokenize for coloring. Source ownership comes from the generator.
  const pattern=/\/\/.*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b[A-Za-z_][A-Za-z_0-9]*\b|\b\d+\b/g;
  function color(line,row) {
    let start=0;
    for (const match of row.text.matchAll(pattern)) {
      const token=match[0];
      const ref=row.refs?.includes(token) && row.text[match.index-1]!=='.';
      let style;
      if (ref) style='reference';
      else if (token.startsWith('//')) style='comment';
      else if (/^["']/.test(token)) style='literal';
      else if (/^[A-Z]/.test(token)) style='type';
      else if (/^\d/.test(token)) style='number';
      else if (/^(new|import|class|extends|private|public|static|final|long|boolean|char|int|if|for|void|return|true|false|this|super)$/.test(token)) style='keyword';
      else continue;
      line.append(row.text.slice(start,match.index));
      const span=node('span',line,token);
      span.className=style;
      if (ref) span.dataset.ref=token;
      start=match.index+token.length;
    }
    line.append(row.text.slice(start));
  }
  let result, signature, owner, ranges=[], cursor=0, reverse=false;
  function locate(i,scroll=true) {
    code.children[cursor]?.classList.remove('cursor');
    cursor=i;
    const line=code.children[i];
    if (!line) return;
    line.classList.add('cursor');
    if (scroll) {
      code.scrollTop=Math.max(0,line.offsetTop-code.clientHeight/3);
      code.scrollLeft=0;
    }
    const n=ranges.findIndex(r=>i>=r.start && i<=r.end);
    if (n>=0) parts.selectedIndex=n;
  }
  function choose(i,ref) {
    const name=ref??result?.rows[i]?.owner;
    if (name===undefined || !design) return;
    reverse=true;
    try {select(name);} finally {reverse=false;}
    locate(i,false);
    code.focus({preventScroll:true});
  }
  code.onclick=e=>{
    const line=e.target.closest('.java-line');
    if (line && !window.getSelection()?.toString()) choose(Number(line.dataset.line)-1,e.target.dataset.ref);
  };
  code.onkeydown=e=>{
    if (!result) return;
    if (e.key==='Enter') choose(cursor);
    else if (e.key==='ArrowDown'||e.key==='ArrowUp')
      locate(Math.max(0,Math.min(result.rows.length-1,cursor+(e.key==='ArrowDown'?1:-1))));
    else return;
    e.stopPropagation();
    e.preventDefault();
  };
  parts.onchange=()=>locate(ranges[parts.selectedIndex].start);
  $('copy-part').onclick=()=>{
    const r=ranges[parts.selectedIndex];
    if (r) copy(result.rows.slice(r.start,r.end+1).map(row=>row.text).join('\n'));
  };
  $('copy-all').onclick=()=>{if (result) copy(result.source);};

  function reset() {
    signature=owner=result=undefined;
    cursor=0;
    ranges=[];
    code.replaceChildren();
    parts.replaceChildren();
    $('java-name').textContent='';
    $('copy-all').disabled=$('copy-part').disabled=parts.disabled=true;
  }
  function update(force=false) {
    if (!design || studio.dataset.mode==='design') return;
    const next=JSON.stringify(design);
    const changed=next!==signature;
    const switched=owner!==selected;
    if (!force && !changed && !switched) return;
    // Teaching comments shift line numbers. Preserve the selected logical section.
    const previous=ranges[parts.selectedIndex];
    const ordinal=ranges.slice(0,parts.selectedIndex).filter(r=>r.kind===previous?.kind).length;
    if (changed) {
      result=SwingJava.preview(design);
      signature=next;
      const fragment=document.createDocumentFragment();
      result.rows.forEach((row,i)=>{
        const line=node('div',fragment);
        line.className='java-line';
        line.dataset.line=i+1;
        if (row.kind) {
          line.dataset.owner=row.owner;
          line.dataset.kind=row.kind;
          line.title='選取 '+(row.owner||design.className)+' · '+titles[row.kind]+(row.step?' · '+row.event+' 步驟 '+row.step:'');
        }
        color(line,row);
      });
      code.replaceChildren(fragment);
    }
    owner=selected;
    $('java-name').textContent=(owner||design.className)+' · 唯讀';
    ranges=[];
    parts.replaceChildren();
    result.rows.forEach((row,i)=>{
      const match=row.refs?.includes(owner);
      code.children[i].classList.toggle('related',!!match);
      if (!match) return;
      const last=ranges.at(-1);
      if (last && last.end===i-1 && last.meta===row.refs) last.end=i;
      else ranges.push({kind:row.kind,start:i,end:i,meta:row.refs});
    });
    for (const r of ranges) node('option',parts,titles[r.kind]+' · L'+(r.start+1)+(r.start===r.end?'':'–'+(r.end+1)));
    $('copy-all').disabled=false;
    parts.disabled=$('copy-part').disabled=!ranges.length;
    const part=!switched && previous && ranges.filter(r=>r.kind===previous.kind)[ordinal];
    if (!reverse) locate((part||ranges[0])?.start||0);
  }
  function mode(value) {
    studio.dataset.mode=value;
    for (const button of $('modes').children)
      button.setAttribute('aria-pressed',String(button.dataset.mode===value));
    update(true);
    if (value!=='code') reveal();
  }
  function reveal() {
    const widget=$('canvas').querySelector('.widget.selected');
    widget?.scrollIntoView?.({block:'nearest',inline:'nearest'});
  }
  for (const b of $('modes').children) b.onclick=()=>mode(b.dataset.mode);
  root.SwingPreview={update,guide,copy,mode,reset,reveal};
})(globalThis);
