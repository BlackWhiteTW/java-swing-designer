'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {validate,encode,decode,blank} = require('../media/model');
const {generate} = require('../src/generator');
const {exportNew} = require('../src/export');
const examples = ['Enrollment','EditorForm','Records'].map(name =>
  decode(fs.readFileSync(path.join(__dirname,'../examples',name+'.swing.json'),'utf8')));
const special = { ...blank(),className:'EscapeTest',title:'中文 😀 "\\u000a\n\t\r\0',
  components:[{type:'JButton',name:'button',text:'中文 " \\ \n 😀 \u0001',x:0,y:0,w:150,h:30,action:true}] };
function temp(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'swing-designer-'));
  t.after(() => fs.rmSync(dir,{recursive:true,force:true}));
  return dir;
}
test('v1 JSON disk round trip, BOM and deterministic source', t => {
  const dir = temp(t);
  for (const d of [blank(),...examples,special]) {
    const file = path.join(dir,d.className+'.swing.json');
    fs.writeFileSync(file,'\ufeff'+encode(d));
    const loaded = decode(fs.readFileSync(file,'utf8'));
    assert.deepEqual(loaded,d);
    assert.equal(generate(loaded),generate(d));
  }
});
test('reject invalid identifiers, type, schema, group, size, duplicate and parent', () => {
  for (const className of ['class','../Bad','123','String','A.java','NUL','_','JFrame','ButtonGroup'])
    assert.throws(() => generate({...blank(),className}));
  for (const edit of [
    d => d.version++, d => d.width=10, d => d.components[0].name='nameField',
    d => d.components[0].name='for', d => d.components[0].type='__proto__',
    d => d.components[0].parent='missing', d => d.components[0].text='<HTML>foo',
    d => d.components[3].parent='choices', d => d.components[4].group='',
    d => d.components[0].x=1000, d => d.components[0].w=NaN,
    d => d.components[2].items=[], d => d.components[2].items=[3], d => d.unknown=1
  ]) {
    const input = structuredClone(examples[0]);
    edit(input);
    assert.throws(() => validate(input));
  }
  assert.throws(() => decode('{'));
});
test('Swing layout, grouping, listeners, scrolling and escaping', () => {
  const [form,editor,records] = examples.map(generate);
  assert.match(form,/GridLayout\(0, 2, 6, 6\)/);
  assert.match(form,/choices.add\(shift0\)/);
  assert.equal(form.match(/new ButtonGroup/g).length,1);
  assert.match(form,/submit.addActionListener\(this::on_submit\)/);
  assert.doesNotMatch(form,/on_course/);
  assert.match(editor,/new JScrollPane\(notes\)/);
  assert.match(records,/new JScrollPane\(results\)/);
  assert.ok(generate(special).includes('\\\\u000a\\n\\t\\r\\u0000'));
});
test('exclusive export preserves hand-written Java',async t => {
  const dir = temp(t);
  const file = await exportNew(dir,blank());
  const code = fs.readFileSync(file,'utf8') + '// hand-written\n';
  fs.writeFileSync(file,code);
  await assert.rejects(exportNew(dir,blank()),{code:'EEXIST'});
  assert.equal(fs.readFileSync(file,'utf8'),code);
});
test('javac --release 8 and optional EDT smoke check',async t => {
  const dir = temp(t);
  const files = await Promise.all([blank(), ...examples, special].map(d => exportNew(dir,d)));
  execFileSync('javac',['--release','8','-encoding','UTF-8','-d',dir,...files,path.join(__dirname,'Smoke.java')]);
  for (const file of files) assert.equal(fs.readFileSync(file.replace(/\.java$/,'.class')).readUInt16BE(6),52);
  if (process.env.SWING_SMOKE === '1') execFileSync('java',['-ea','-cp',dir,'Smoke'],{timeout:20000});
});
