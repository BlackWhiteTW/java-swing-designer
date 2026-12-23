'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const model = require('../media/model');
const links = require('../media/links');
const {generate} = require('../src/generator');

function design(){
 const bounds={x:10,y:10,w:100,h:35};
 return {...model.blank(),components:[
  {...bounds,type:'JComboBox',name:'choice',items:['A','B'],itemEvent:true},
  {...bounds,type:'JTextField',name:'entry',text:''},
  {...bounds,type:'JLabel',name:'out',text:''}
 ]};
}
const rule={name:'copyText',kind:'text',sources:[{id:'entry',event:'document'}],
 targets:['out'],value:'entry',init:false,after:'',query:'',args:[],config:''};

test('legacy Item handlers default to both and allow explicit guards',()=>{
 const d=design(), c=d.components[0];
 assert.doesNotMatch(generate(d),/getStateChange/);
 c.itemFilter='selected';
 assert.match(generate(d),/getStateChange\(\) == java.awt.event.ItemEvent.SELECTED/);
 c.logic={version:1,item:[{op:'read',source:'entry',name:'value'},{op:'show',target:'out',value:'value'}]};
 c.itemFilter='deselected';
 assert.match(generate(d),/getStateChange\(\) != java.awt.event.ItemEvent.DESELECTED/);
 c.itemFilter='both';
 assert.doesNotMatch(generate(d),/getStateChange/);
 c.itemFilter='unsafe';assert.throws(()=>generate(d),/Item/);
});
test('links reject broken references, duplicate sources, document and cascade cycles',()=>{
 const d=design(), r=structuredClone(rule);d.links=[r];
 assert.equal(generate(model.decode(model.encode(d))),generate(d));
 r.targets=['entry'];assert.throws(()=>generate(d),/原文件/);
 r.targets=['missing'];assert.throws(()=>generate(d),/相容的目標/);
 r.targets=['out'];r.after=r.name;assert.throws(()=>generate(d),/循環/);
 r.after='';r.sources.push(r.sources[0]);assert.throws(()=>generate(d),/重複/);
 r.sources.pop();links.rename(d,'entry','newEntry');d.components[1].name='newEntry';
 assert.match(generate(d),/out.setText\(newEntry.getText\(\)\)/);
 r.name='bad()';assert.throws(()=>generate(d),/名稱/);
});
