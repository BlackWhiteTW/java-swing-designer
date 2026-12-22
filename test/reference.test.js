'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const entries = require('../src/reference.json');

test('reference catalog contains 40 unique entries in 7 categories',()=>{
  assert.equal(entries.length,40);
  assert.equal(new Set(entries.map(e=>e.id)).size,40);
  assert.equal(new Set(entries.map(e=>e.cat)).size,7);
  for (const e of entries) {
    for (const key of ['title','desc','tags','code']) assert.ok(e[key]?.trim(),e.id);
    assert.ok(['Java','SQL','CMD'].includes(e.language));
  }
});

// Supply the surrounding declarations implied by each snippet.
function source(entry) {
  const {code,id} = entry;
  if (code.includes('public class Main ')) return code;
  if (['j17','j26'].includes(id)) return 'class Main {\n'+code+'\n}';
  return [
    'import javax.swing.*;',
    'import java.awt.*;',
    'import java.sql.*;',
    'class Main {',
    '  void example(JFrame frame, JTextField field, String line, Connection con,',
    '      javax.swing.table.DefaultTableModel tableModel) throws Exception {',
    id === 'j23' ? 'javax.swing.table.DefaultTableModel model = tableModel;' : '',
    code,
    '  }',
    '}'
  ].join('\n');
}

test('Java reference programs and snippets compile with Java 8 APIs',t=>{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'swing-reference-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const files = entries.filter(e=>e.language==='Java').map(e=>{
    const folder=path.join(dir,e.id);
    fs.mkdirSync(folder);
    const file=path.join(folder,'Main.java');
    fs.writeFileSync(file,'package '+e.id+';\n'+source(e));
    return file;
  });
  assert.equal(files.length,38);
  execFileSync('javac',['--release','8','-encoding','UTF-8','-d',dir,...files]);
});
