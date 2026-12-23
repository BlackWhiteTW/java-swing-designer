const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path');
const { cards, find } = require('../media/tasks');
test('中文任務查詢與 Java 8 編譯', () => {
  const phrases = [
    'ArrayList怎麼排序',
    'ArrayList由大到小排序',
    '依姓名排序',
    '讀取檔案文字到 label',
    '檔案逐行讀進 ArrayList<String>',
    '檔案文字讀成 String',
    '從資料庫把資料加進下拉選單',
    '選擇變更連動',
    '查詢結果放入 JTable',
    '重設選項',
    '資料庫查詢無結果',
  ];
  phrases.forEach((q, i) =>
    assert.equal(find(q)[0]?.id, 'task' + [0, 1, 2, 7, 8, 9, 16, 20, 17, 22, 18][i], q),
  );
  assert.equal(cards.length, 51);
  for (const [phrase, expected] of Object.entries(require('./reference-queries.json')))
    assert.equal(find(phrase)[0]?.id, 'task' + expected, phrase);
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'tasks-'));
  try {
    const files = cards.map((c) => {
      fs.writeFileSync(path.join(dir, c.id + '.java'), c.complete);
      return c.id + '.java';
    });
    fs.copyFileSync(path.join(__dirname, 'RecipeSmoke.java'), path.join(dir, 'RecipeSmoke.java'));
    files.push('RecipeSmoke.java');
    require('node:child_process').execFileSync('javac', ['--release', '8', '-encoding', 'UTF-8', ...files], {
      cwd: dir,
    });
    require('node:child_process').execFileSync(
      'java',
      ['-Djava.awt.headless=true', '-cp', '.', 'RecipeSmoke'],
      { cwd: dir, timeout: 20000 },
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
