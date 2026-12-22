'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {execFileSync}=require('node:child_process');
const {blank,decode,encode,logic}=require('../media/model');
const {generate}=require('../src/generator');
const {exportNew}=require('../src/export');

function steps(mode,from,to) {
  const add={op:'add',name:'total',mode};
  if (mode==='digit') add.char='ch';
  return [
    {op:'read',name:'text',source:'entry'},
    {op:'int',name:'total',initial:0},
    {op:'each',name:'ch',text:'text',body:[
      {op:'range',char:'ch',from,to,body:[add]}]},
    {op:'show',value:'total',target:'result'}
  ];
}
function design() {
  const bounds={x:10,y:20,w:160,h:36};
  return {...blank(),className:'LogicForm',components:[
    {...bounds,name:'entry',type:'JTextArea',keyEvent:true,
      logic:{version:1,keyReleased:steps('digit','1','9')}},
    {...bounds,name:'result',type:'JLabel',y:80},
    {...bounds,name:'count',type:'JButton',action:true,y:140,
      logic:{version:1,action:steps('one','A','Z')}}
  ]};
}
function temp(t) {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'swing-logic-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  return dir;
}
test('round-trip, preview = export, compiled Java 8 listeners execute on Swing EDT',async t=>{
  const dir=temp(t),d=decode(encode(design()));
  const file=await exportNew(dir,d);
  const source=fs.readFileSync(file,'utf8');
  for(const c of d.components) for(const p of logic.programs(d,c)) {
    assert.ok(source.includes(p.method));
    assert.ok(source.includes(p.call));
  }
  assert.doesNotMatch(source,/TODO/);
  assert.equal(source.match(/\.addKeyListener\(/g).length,1);
  assert.equal(source.match(/\.addActionListener\(/g).length,1);
  execFileSync('javac',['--release','8','-encoding','UTF-8','-d',dir,file,path.join(__dirname,'LogicSmoke.java')]);
  assert.equal(fs.readFileSync(path.join(dir,'LogicForm.class')).readUInt16BE(6),52);
  const output=execFileSync('java',['-Djava.awt.headless=true','-cp',dir,'LogicSmoke'],{encoding:'utf8',timeout:20000});
  assert.match(output,/PASS: keyReleased x9 and ActionListener x2/);
});
test('typed references, order, unsupported schema and arbitrary code rejected before export',async t=>{
  const dir=temp(t);
  const invalid=[
    (d,s,c)=>c.logic.version=2,
    (d,s,c)=>c.logic.keyTyped=s,
    (d,s,c)=>c.keyEvent=false,
    (d,s,c)=>{c.type='JLabel';},
    (d,s,c)=>c.logic=null,
    (d,s)=>s[0].source='deleted',
    (d,s)=>s[3].target='count',
    (d,s)=>s[0].name='class',
    (d,s)=>s[0].name='total',
    (d,s)=>s[0].name='entry',
    (d,s)=>s[1].initial=2**31,
    (d,s)=>delete s[1].initial,
    (d,s)=>s[2].text='total',
    (d,s)=>s[2].body[0].from='!',
    (d,s)=>s[2].body[0].to='0',
    (d,s)=>s[2].body[0].from='aa',
    (d,s)=>s[2].body[0].body[0].char='text',
    (d,s)=>s[2].body[0].body[0].mode='code',
    (d,s)=>s[2].body[0].body=[],
    (d,s)=>s[3].value='ch',
    (d,s)=>s[2].body[0].body.push({op:'each',name:'other',text:'text',body:[]}),
    (d,s)=>s[3].code='run()',
    (d,s)=>s[0].op='__proto__',
    (d,s)=>s[2].body[0].body.push({op:'int',name:'bad;',initial:0}),
    (d,s)=>s.unshift(s.pop()),
    (d,s)=>{s[2].body.unshift({op:'int',name:'inside',initial:0});s[3].value='inside';},
    (d,s)=>{for(let i=0;i<48;i++) s.push({...s[3]});},
    (d,s)=>{for(let i=0;i<5;i++) s[2].body=[{op:'range',char:'ch',from:'0',to:'9',body:s[2].body}];}
  ];
  for (const edit of invalid) {
    const d=design(),c=d.components[0];
    edit(d,c.logic.keyReleased,c);
    await assert.rejects(exportNew(dir,d),/事件|步驟|組裝|keyReleased/);
  }
  assert.deepEqual(fs.readdirSync(dir),[]);
});
test('renaming references, duplicate controls, escaped char literals, string output and TODO coexist',t=>{
  const dir=temp(t),d=design();
  const [input,label,button]=d.components;
  button.logic.action=steps('one',"'","\\");
  button.logic.action[3].value='text';
  label.name='message';
  for (const c of d.components) logic.rename(c,'result','message');
  input.keyTyped=true;
  const copy=structuredClone(input);
  copy.name='second';
  logic.rename(copy,'entry','second');
  d.components.push(copy);
  const field={type:'JTextField',name:'field',x:200,y:90,w:200,h:40,action:true,keyEvent:true,
    logic:{version:1,action:[{op:'read',source:'entry',name:'value'},{op:'show',value:'value',target:'field'}],
      keyReleased:[{op:'int',initial:-20,name:'sum'},{op:'show',value:'sum',target:'field'}]}};
  d.components.push(field);
  const source=generate(d);
  assert.match(source,/String text = second.getText/);
  assert.match(source,/message.setText\(text\)/);
  assert.match(source,/TODO 輸入字元/);
  assert.match(source,/bindAction_field/);
  assert.match(source,/bindKey_field/);
  const file=path.join(dir,'LogicForm.java');
  fs.writeFileSync(file,source);
  execFileSync('javac',['--release','8','-encoding','UTF-8',file]);
});
