'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {blank,types,actions,decode,encode}=require('../media/model');
const {generate}=require('../src/generator');
const {scan,unchanged,lexical,keyword}=require('../src/library');
const {check,required,instructions}=require('../src/access');
const {enhanced,load}=require('../enhanced/engine');
function temp(t) {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'swing-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  return dir;
}
const local=fsPath=>({scheme:'file',fsPath});
function allWidgets() {
  const components=Object.keys(types).map((type,i)=>{
    const c={type,name:'widget'+i,x:10,y:10,w:100,h:32,enabled:false,
      background:'#01aBCd',keyEvent:true,keyTyped:true};
    if(type==='JPanel') return {...c,columns:2,layout:'FlowLayout',name:'box'};
    Object.assign(c,{fontFamily:'微軟正黑體',fontSize:18,bold:true,italic:true,foreground:'#CC3300'});
    if (type==='JButton') Object.assign(c,{defaultButton:true,align:'CENTER',parent:'box'});
    if (type==='JTextArea') c.wrap=true;
    if (type==='JRadioButton') c.group='demo';
    if (['JComboBox','JTable','JList'].includes(type)) c.items=['A','B'];
    if (['JComboBox','JList'].includes(type)) c.selectedIndex=1;
    if (['JRadioButton','JCheckBox','JComboBox'].includes(type)) c.itemEvent=true;
    if (['JRadioButton','JCheckBox'].includes(type)) c.selected=true;
    if (['JTextArea','JTextField','JPasswordField'].includes(type)) c.documentEvent=true;
    if (c.documentEvent || ['JTable','JComboBox'].includes(type)) c.editable=false;
    if (actions.includes(type)) c.action=true;
    return c;
  });
  return {...blank(),components,windowEvent:true};
}
test('11 widgets, font, state, events, layout and Java 8',t=>{
  const dir=temp(t),design=allWidgets();
  assert.equal(design.components.length,11);
  const source=generate(decode(encode(design)));
  for(const text of ['getTableHeader().setFont','getViewport().setBackground','setOpaque(true)',
    'new java.awt.Color(0x01aBCd)','java.awt.Font.BOLD | java.awt.Font.ITALIC','isCellEditable',
    'setEnabled(false)','setSelectedIndex(1)','setSelected(true)','JList<String>','new JPasswordField',
    'keyReleased','keyTyped','onItem_','onText_','WindowAdapter','setDefaultButton','setLineWrap(true)',
    'SwingConstants.CENTER','FlowLayout.LEFT','setPreferredSize']) assert.ok(source.includes(text),text);
  const file=path.join(dir,'MainForm.java');
  fs.writeFileSync(file,source);
  execFileSync('javac',['--release','8','-encoding','UTF-8',file]);
});
test('reject invalid values for style, state and selection',()=>{
  for(const [key,value] of Object.entries({fontFamily:'bad";',foreground:'#000',background:'red',
    fontSize:NaN,bold:1,italic:null,enabled:'0',keyEvent:'yes',align:'top'})){
    const d=allWidgets(); d.components[0][key]=value;assert.throws(()=>generate(d),key);
  }
  const d=allWidgets();
  d.components.find(c=>c.type==='JList').selectedIndex=2;
  assert.throws(()=>generate(d));
});
test('opt-in UTF-8 scan, no links/binary/hidden files, line numbers, Chinese and typo search',async t=>{
  const dir=temp(t),file=path.join(dir,'教學 code.java');
  fs.writeFileSync(file,'// demo\r\n\r\nBufferedReader br;\r\nbr.readLine();');
  fs.writeFileSync(path.join(dir,'.private.txt'),'private');
  fs.writeFileSync(path.join(dir,'other.txt'),'\0binary');
  fs.writeFileSync(path.join(dir,'large.md'),'x'.repeat(270000));
  if(process.platform!=='win32') fs.symlinkSync(file,path.join(dir,'link.txt'));
  const {chunks,stats}=await scan([local(dir),local(file),{scheme:'https',fsPath:file}]);
  assert.equal(stats.files,1);
  assert.equal(chunks.length,2);
  for(const query of ['如何讀取文字檔案？','bufferedreder','bufferedraeder','readline'])
    assert.equal(lexical(chunks,query)[0].part.line,3);
  assert.equal(chunks[1].end,4);
  assert(await unchanged(chunks[1]));
  fs.appendFileSync(file,'\nchanged');
  assert(!await unchanged(chunks[1]));
});
test('optional vectors, invalid/cancelled model fallback, gzip and unseen terms',async t=>{
  const dir=temp(t),file=path.join(dir,'test.vec.gz');
  const ui={showInformationMessage:async()=>undefined,showOpenDialog:async()=>[local(file)]};
  const signal=new AbortController().signal;
  const engine=enhanced();
  await engine.configure(ui,signal);
  assert.equal(engine.label,keyword);
  ui.showInformationMessage=async(_,options,ok)=>ok;
  fs.writeFileSync(file,'not a model');
  await engine.configure(ui,signal);
  assert.equal(engine.label,keyword);
  const zip=require('node:zlib').gzipSync;
  fs.writeFileSync(file,zip('2 2\nword NaN 0\nabc 1 2'));
  await assert.rejects(load(local(file),signal));
  fs.writeFileSync(file,zip('3 2\n醫師 1 0\n醫院 1 0.1\n汽車 0 1'));
  await engine.configure(ui,signal);
  const chunks=['汽車','醫院'].map(text=>({body:text,filename:'a',text}));
  assert.equal((await engine.search(chunks,'醫師',signal)).hits[0].part.text,'醫院');
  assert.match((await engine.search(chunks,'unknown',signal)).mode,/查詢詞不在/);
  await engine.configure(ui,signal);
  assert.equal(engine.label,keyword);
});
test('Access checks reject missing/wrong versions, quote PowerShell paths and classpath',async t=>{
  const dir=temp(t);
  assert.deepEqual((await check(dir)).missing,required);
  for(const file of required) fs.writeFileSync(path.join(dir,file),'PK\x03\x04');
  assert((await check(dir)).ok);
  fs.writeFileSync(path.join(dir,required[0]),'bad');
  assert.deepEqual((await check(dir)).invalid,[required[0]]);
  const cmd=instructions('D:\\測試 project','D:\\測試 project\\driver',"E:\\資料 庫\\a'b.accdb",true);
  assert.ok(cmd.includes("'.;driver\\*'") && cmd.includes("'E:\\資料 庫\\a''b.accdb'"));
  assert.throws(()=>instructions('C:\\dir','D:\\a;bad','x.mdb',true));
});
