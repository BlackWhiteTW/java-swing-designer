'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const model=require('../media/model');
const {generate,preview}=require('../src/generator');

test('source rows cover all control types, literals and multi-line TODOs without guessing names',()=>{
  const d=model.blank();
  for (const [type,values] of Object.entries(model.types)) {
    const c={type,name:'view'+d.components.length,x:0,y:0,w:120,h:32,keyEvent:true};
    if (values.length>2) c.text='view10 // "view1" <img>\n\t\\';
    if (type==='JPanel') c.columns=2;
    if (type==='JRadioButton') c.group='g';
    if (['JList','JComboBox','JTable'].includes(type)) c.items=['view0'];
    d.components.push(c);
  }
  const {source,rows}=preview(d);
  assert.equal(source,generate(d));
  assert.deepEqual(rows.map(r=>r.text),source.split('\n'));
  for (const c of d.components) {
    const owned=rows.filter(row=>row.refs?.includes(c.name));
    const declarations=owned.filter(r=>r.kind==='declare');
    assert.equal(declarations.filter(r=>r.text.includes('private final')).length,1);
    assert(declarations.some(r=>r.text.includes('// '+c.name+'（'+c.type+'）')));
    assert(owned.some(r=>r.kind==='setup' && r.text.includes('setBounds')));
    assert(owned.some(r=>r.kind==='event' && r.text.includes('TODO')));
  }
});
test('reject direct and indirect document cycles, mismatched listeners and dangling references',()=>{
  const d=model.blank();
  d.components=['a','b','c'].map((name,i)=>({
    name,type:'JTextField',x:0,y:0,w:100,h:25,documentEvent:true,
    logic:{version:1,document:[{op:'read',name:'str',source:name},{op:'show',target:['b','c','a'][i],value:'str'}]}
  }));
  assert.throws(()=>generate(d),/循環/);
  d.components[2].logic.document[1].target='c';
  assert.throws(()=>generate(d),/不能回寫/);
  delete d.components[2].logic;
  assert.doesNotThrow(()=>generate(d));
  d.components[1].logic.document[1].target='missing';
  assert.throws(()=>generate(d),/不存在/);
  d.components[1].logic={version:1,item:d.components[0].logic.document};
  assert.throws(()=>generate(d),/不支援/);
});
