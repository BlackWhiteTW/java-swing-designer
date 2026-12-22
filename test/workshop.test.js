'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');
const { blank, logic, validate } = require('../media/model');
const { generate, preview } = require('../media/generator');
const trace = require('../media/trace');
const { reviewed } = require('../src/export');
const { scan, lexical, filter } = require('../src/library');
const expr = (op, value = '', ...args) => ({ op, value, args });
const num = (n) => expr('litint', String(n));
const temp = (t) => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'swing-qa-'));
  t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
  return folder;
};
function fixture() {
  const d = blank(),
    box = { x: 0, y: 0, w: 100, h: 50 };
  d.state = [{ name: 'counter', type: 'int', initial: '0' }];
  d.methods = [
    {
      name: 'twice',
      input: 'int',
      type: 'int',
      param: 'a',
      expr: expr('multiplyint', '', expr('varint', 'a'), num(2)),
    },
  ];
  d.components = [
    { ...box, type: 'JPanel', name: 'outer', columns: 1, layout: 'BorderLayout' },
    { ...box, type: 'JPanel', name: 'inner', parent: 'outer', columns: 1, layout: 'BoxLayout.Y' },
    { ...box, type: 'JLabel', name: 'out', parent: 'inner' },
    {
      ...box,
      type: 'JTextField',
      name: 'field',
      parent: 'inner',
      keyTyped: true,
      closing: true,
      action: true,
      logic: {
        version: 1,
        keyTyped: [{ op: 'output', text: 'out', expr: expr('strchar', '', expr('key')) }],
        closing: [{ op: 'enable', any: 'out', expr: expr('litboolean', 'false') }],
        action: [
          {
            op: 'count',
            name: 'i',
            expr: num(3),
            body: [
              { op: 'let', name: 'term', type: 'int', expr: expr('call:twice', '', expr('varint', 'i')) },
              {
                op: 'assign',
                variable: 'counter',
                expr: expr('addint', '', expr('varint', 'term'), expr('varint', 'counter')),
              },
            ],
          },
          {
            op: 'switchText',
            match: 'a',
            expr: expr('text', 'field'),
            body: [{ op: 'output', text: 'out', expr: expr('strint', '', expr('varint', 'counter')) }],
            otherwise: [{ op: 'output', text: 'out', expr: expr('litString', '"\\u000a } //\n字') }],
          },
          { op: 'loop', expr: expr('litboolean', 'true'), body: [{ op: 'stop' }] },
        ],
      },
    },
  ];
  return d;
}
test('nested panels, typed key, window, method/state rename, switch and step maps compile', (t) => {
  const dir = temp(t),
    d = fixture();
  logic.blocks.renameSymbol(d, 'counter', 'amount');
  d.state[0].name = 'amount';
  logic.blocks.renameSymbol(d, 'twice', 'scale', true);
  d.methods[0].name = 'scale';
  const { source, rows } = preview(d);
  assert(!source.includes('java.sql'));
  assert(rows.some((x) => x.step === '1.2' && x.event === 'action' && x.text.includes('_state.amount =')));
  assert.match(source, /_fn_scale\(i\)/);
  const file = path.join(dir, 'MainForm.java');
  fs.writeFileSync(file, source);
  execFileSync('javac', ['-encoding', 'UTF-8', '--release', '8', file]);
  assert.equal(fs.readFileSync(path.join(dir, 'MainForm.class')).readUInt16BE(6), 52);
});
test('scope, cycles, wrong types, expression injection and unsafe paths fail closed', () => {
  for (const change of [
    (d, a) => a.push({ op: 'assign', variable: 'term', expr: num(3) }),
    (d, a) => (a[0].expr = expr('text', 'field')),
    (d, a) => (a[0].expr.op = 'getClass'),
    (d, a) => a.push({ op: 'write', file: '../test.txt', expr: expr('litString', 'x') }),
    (d, a) => (d.methods[0].param = 'class'),
    (d) => (d.components[0].parent = 'inner'),
    (d) => {
      d.components[2].parent = 'outer';
    },
    (d) => {
      const field = d.components[3];
      field.documentEvent = true;
      field.logic.document = [{ op: 'output', text: 'field', expr: expr('litString', 'x') }];
    },
  ]) {
    const d = fixture();
    change(d, d.components[3].logic.action);
    assert.throws(() => validate(d));
  }
});
test('step interpreter observes local and global state, bounds loops, rejects I/O', () => {
  const steps = [
    { op: 'read', source: 'source', name: 'text' },
    {
      op: 'each',
      name: 'ch',
      text: 'text',
      body: [
        {
          op: 'range',
          char: 'ch',
          from: '1',
          to: '9',
          body: [{ op: 'add', char: 'ch', mode: 'digit', name: 'counter' }],
        },
      ],
    },
    { op: 'show', target: 'out', value: 'counter' },
  ];
  const run = [...trace(steps, fixture().state, [['source', '5a4']])];
  assert.equal(run.at(-1).view.out, '9');
  assert.equal(run.at(-1).global.counter, 9);
  assert(!run.at(-1).local.ch);
  assert.throws(
    () => [
      ...trace(
        [{ op: 'loop', expr: expr('litboolean', 'true'), body: [{ op: 'int', name: 'n', initial: 0 }] }],
        [],
        []
      ),
    ],
    /256/
  );
  assert.throws(() => [...trace([{ op: 'query', expr: expr('litString') }], [], [])], /不執行/);
});
test('parameterized Access select only and invalid identifiers', () => {
  const d = blank();
  d.database = {
    mode: 'only',
    file: '合成 data.mdb',
    table: 'MyItems',
    columns: 'name,amount',
    filter: 'name',
    operator: 'LIKE',
    distinct: true,
    order: 'amount',
  };
  assert.match(generate(d), /SELECT DISTINCT .* WHERE \[name\] LIKE \? ORDER BY/);
  assert(!generate(d).includes('javax.swing'));
  for (const k of ['table', 'columns', 'order', 'filter', 'file', 'operator'])
    assert.throws(() => generate({ ...d, database: { ...d.database, [k]: 'x]; DELETE' } }));
});
test('export diff → cancel, conflict, backup, save elsewhere', async (t) => {
  const dir = temp(t),
    alt = temp(t),
    file = path.join(dir, 'MainForm.java');
  fs.writeFileSync(file, 'handwritten');
  const choices = [];
  const v = {
    Uri: { file: (p) => ({ toString: () => p }), parse: (s) => s },
    workspace: {
      textDocuments: [],
      registerTextDocumentContentProvider: (s, p) => {
        assert.equal(p.provideTextDocumentContent(), generate(blank()));
        return { dispose() {} };
      },
    },
    commands: { executeCommand: async (id) => assert.equal(id, 'vscode.diff') },
    window: {
      showWarningMessage: async () => choices.shift()?.(),
      showOpenDialog: async () => [{ scheme: 'file', fsPath: alt }],
      showInformationMessage: () => {},
    },
  };
  assert(!(await reviewed(v, dir, blank())));
  assert.equal(fs.readFileSync(file, 'utf8'), 'handwritten');
  const yes = () => '備份後更新';
  choices.push(yes, () => {
    fs.writeFileSync(file, 'external');
    return yes();
  });
  await assert.rejects(reviewed(v, dir, blank()), /已變動/);
  assert.equal(fs.readFileSync(file, 'utf8'), 'external');
  choices.push(() => '另存至其他資料夾');
  assert.equal(await reviewed(v, dir, blank()), path.join(alt, 'MainForm.java'));
  choices.push(yes, yes);
  await reviewed(v, dir, blank());
  const backup = fs.readdirSync(dir).find((n) => n.includes('.backup-'));
  assert.equal(fs.readFileSync(path.join(dir, backup, 'MainForm.java.bak'), 'utf8'), 'external');
  assert.equal(fs.readFileSync(file, 'utf8'), generate(blank()));
});
test('incremental local BM25, Chinese aliases, API, filters and 3000 passages', async (t) => {
  const dir = temp(t),
    uri = { scheme: 'file', fsPath: dir };
  for (let i = 0; i < 300; i++)
    fs.writeFileSync(
      path.join(dir, i + '.java'),
      Array.from({ length: 10 }, (_, j) =>
        i === 42 && j === 1
          ? 'JTextField.getDocument().addDocumentListener(x); // 修改內容'
          : 'public class Item' + i + ' { String value = "sample ' + j + '"; }'
      ).join('\n\n')
    );
  const data = await scan([uri]);
  assert.equal(data.chunks.length, 3000);
  const t0 = performance.now();
  for (const q of ['文字改變', 'JTextField.getDocument', 'DocumentListener', 'document', 'getDoc'])
    assert.equal(lexical(data.chunks, q)[0].part.label, '42.java');
  console.log('3000 chunks, five searches ms', Math.round(performance.now() - t0));
  assert.equal(
    filter(data.chunks, { component: 'JTextField', language: 'zh', event: 'DocumentListener' }).length,
    1
  );
  fs.writeFileSync(path.join(dir, '42.java'), 'new');
  const fresh = await scan([uri], undefined, data.chunks);
  assert.equal(fresh.stats.reused, 299);
  assert.equal(lexical(fresh.chunks, 'DocumentListener').length, 0);
});
