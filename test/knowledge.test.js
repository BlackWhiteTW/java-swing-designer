'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path'),
  os = require('node:os');
const { execFileSync } = require('node:child_process');
const { entries, find, help } = require('../media/knowledge');
const { namedSql } = require('../media/blocks');
const { generate } = require('../media/generator');
const { blank } = require('../media/model');
test('all offline API overloads resolve against Java SE 8 and can be found by class.member', () => {
  execFileSync(process.execPath, [path.resolve(__dirname, '../scripts/generate-api.cjs'), '--check'], {
    stdio: 'inherit',
  });
  const api = entries.filter((e) => e.owner);
  assert(api.length >= 312);
  assert.equal(new Set(api.map((e) => e.title)).size, api.length);
  for (const x of api) {
    assert(x.owner.startsWith('java') && x.returns && x.code && x.tip && x.desc);
    const q = x.name === 'new' ? 'new ' + x.type : x.type + '.' + x.name;
    assert(
      find(q).some((e) => e.id === x.id),
      q
    );
    assert(
      find(x.desc.split(/[ ，。]/)[0]).some((e) => e.id === x.id),
      x.title
    );
    assert(help(x).includes(x.owner));
  }
  assert.deepEqual(
    find('ArrayList.remove')
      .filter((e) => e.name === 'remove')
      .map((e) => e.title),
    ['ArrayList.remove(int)', 'ArrayList.remove(Object)']
  );
  assert.equal(find('Path.toUri')[0].name, 'toUri');
  assert.equal(find('File.toURI')[0].name, 'toURI');
});
test('coverage by topic and Chinese aliases', () => {
  const matrix = [
    ['01', '輸入', 'Scanner.nextInt'],
    ['02', '子字串', 'String.substring'],
    ['03', '四捨五入', 'BigDecimal.setScale'],
    ['04', '不重複', 'LinkedHashSet.add'],
    ['05', '執行緒', 'Thread.start'],
    ['06', '讀檔', 'Files.readAllLines'],
    ['07', '文字改變', 'Document.addDocumentListener'],
    ['08', '查詢', 'PreparedStatement.executeQuery'],
    ['09', '繼承', 'extends'],
  ];
  for (const [id, q, title] of matrix) {
    const group = entries.filter((e) => e.cat.startsWith(id));
    assert(group.length > 0);
    assert(
      find(q, '', group).some((e) => e.title.includes(title)),
      q
    );
  }
  for (const q of [
    '遞迴',
    'synchronized',
    'override',
    'try-with-resources',
    'JTable.setModel',
    'Map.merge',
    'JScrollPane',
    'UCanAccess',
    'JOptionPane.showMessageDialog',
    'PreparedStatement.setBoolean',
    'PreparedStatement.setBigDecimal',
    'ResultSet.wasNull',
    'System.out.printf',
    'DocumentListener',
    'String.split',
  ])
    assert(find(q).length, q);
});
test('language and JDBC examples compile in their declared context', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'topics-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const topics = entries.filter((e) => e.language === '語法');
  const file = path.join(dir, 'Topics.java');
  fs.writeFileSync(
    file,
    topics
      .map(
        (x, i) =>
          'class Topic' +
          i +
          ' {\n' +
          (/^(static |interface )/.test(x.code) ? x.code : 'void demo(){\n' + x.code + '\n}') +
          '\n}'
      )
      .join('\n')
  );
  execFileSync('javac', ['--release', '8', '-encoding', 'UTF-8', '-proc:none', file]);
});
test('typed filter precedence, inactive database, invalid names, overloaded parameter safety', () => {
  const q = {
    id: 'search',
    table: 'Items',
    columns: 'Name,Qty',
    order: 'Qty',
    distinct: true,
    join: null,
    conditions: [
      { column: 'Name', operator: 'LIKE', logic: 'AND', type: 'String' },
      { column: 'Qty', operator: '=', logic: 'OR', type: 'int' },
      { column: 'Qty', operator: '>', logic: 'AND', type: 'long' },
    ],
  };
  assert.match(namedSql(q), /\(\(\[Name\] LIKE \? OR \[Qty\] = \?\) AND \[Qty\] > \?\)/);
  for (const bad of [
    { id: 'x);' },
    { columns: 'x; DROP' },
    { order: 'x OR 1=1' },
    { join: { table: 'a', left: 'a]', right: 'b' } },
    { conditions: Array(13).fill(q.conditions[0]) },
  ]) {
    assert.throws(() => namedSql({ ...q, ...bad }));
  }
  for (const bad of [{ type: 'int' }, { operator: 'OR 1' }, { logic: ';' }])
    assert.throws(() => namedSql({ ...q, conditions: [{ ...q.conditions[0], ...bad }] }));
  const d = blank();
  d.database = {
    file: 'x.accdb',
    mode: 'ui',
    columns: 'Name',
    table: 'Items',
    order: '',
    filter: '',
    distinct: false,
    operator: '=',
    queries: [q],
  };
  assert(!generate(d).includes('java.sql'));
  d.database.mode = 'only';
  const src = generate(d);
  assert(!src.includes('javax.swing'));
  assert(src.includes('_q.setLong(3, _p2)'));
  d.database.queries.push(q);
  assert.throws(() => generate(d), /重複/);
});
