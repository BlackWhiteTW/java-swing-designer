'use strict';
const fs = require('node:fs/promises'),
  os = require('node:os'),
  path = require('node:path');
const { preview } = require('./generator'),
  { required, check } = require('./access');
const { local } = require('./library');
async function start(v, design, inspect = false) {
  if (!v.workspace.isTrusted || v.env.remoteName) throw Error('只在信任的本機工作區執行');
  const pick = async (title, folders = true) => {
    const [uri] =
      (await v.window.showOpenDialog({
        title,
        canSelectFiles: !folders,
        canSelectFolders: folders,
        canSelectMany: false,
      })) || [];
    if (uri && !local(uri)) throw Error('只支援本機路徑');
    return uri?.fsPath;
  };
  const jdk = await pick('選擇信任的 JDK 11+ 根目錄（內含 bin）');
  if (!jdk) return;
  const java = path.join(jdk, 'bin', process.platform === 'win32' ? 'java.exe' : 'java');
  await fs.access(java);
  let driver, db;
  if (inspect || (design.database && design.database.mode !== 'ui')) {
    driver = await pick('選擇可信任的五個 JDBC JAR 目錄，將執行其中程式');
    if (!driver) return;
    if (!(await check(driver)).ok) throw Error('請用連線助手檢查五個 JAR');
    db = await pick('選擇獨立測試資料庫副本，不支援連結表', false);
    if (!db) return;
    if (path.extname(db).toLowerCase() !== path.extname(design.database.file).toLowerCase())
      throw Error('副本格式不符');
  }
  const { source, rows } = inspect
    ? { source: await fs.readFile(path.join(__dirname, 'AccessInfo.java'), 'utf8'), rows: [] }
    : preview(design);
  const reads = new Set();
  function visit(x) {
    if (!x || typeof x !== 'object') return;
    if (x.op === 'load') reads.add(x.value);
    Object.values(x).forEach(visit);
  }
  if (design.database?.mode !== 'only') visit(design.components);
  const copies = [];
  if (db) copies.push([db, design.database.file]);
  for (const file of reads) {
    const sample = await pick('可選 ' + file + ' 的測試副本（取消則從空目錄開始）', false);
    if (sample) {
      if (!/\.(csv|txt)$/i.test(sample)) throw Error('限文字測試資料');
      copies.push([sample, file]);
    }
  }
  const inputs = [];
  if (!inspect && design.database?.mode === 'only') {
    const d = design.database;
    let spec = d.filter ? [{ column: d.filter, type: 'String' }] : [];
    if (d.queries?.length) {
      const id = await v.window.showQuickPick(['預設查詢', ...d.queries.map((q) => q.id)], {
        title: '選擇要執行的查詢',
      });
      if (!id) return;
      const q = d.queries.find((item) => item.id === id);
      if (q) {
        inputs.push('@' + id);
        spec = q.conditions;
      }
    }
    for (const c of spec) {
      const value = await v.window.showInputBox({
        title: c.column + ' · ' + c.type,
        prompt: '只輸入測試值。LIKE 可使用 %。參數不會存入設計檔。',
        ignoreFocusOut: true,
      });
      if (value === undefined) return;
      inputs.push(value);
    }
  }

  const ok = inspect ? '讀取資料表結構' : '執行產生的 Java';
  if (
    (await v.window.showWarningMessage(
      '將使用 ' +
        java +
        ' 編譯並執行 ' +
        design.className +
        '。請先檢查程式與相依檔。使用新暫存目錄，僅複製所選資料。這不是安全沙箱，請使用測試副本。' +
        (driver ? '\n載入 ' + driver : '') +
        '\n' +
        copies.map((x) => x[0]).join('\n'),
      { modal: true },
      ok
    )) !== ok
  )
    return;
  const cwd = await fs.mkdtemp(path.join(os.tmpdir(), 'Swing-test-'));
  if (cwd.includes(path.delimiter) || cwd.includes(';')) throw Error('暫存路徑含分隔符號');
  for (const [from, to] of copies) {
    const s = await fs.lstat(from);
    if (!s.isFile() || s.size > 64 * 1024 * 1024) throw Error('限 64 MiB 以內的測試副本');
    await fs.copyFile(from, path.join(cwd, to), 1);
  }
  if (driver)
    for (const name of required) await fs.copyFile(path.join(driver, name), path.join(cwd, name), 1);
  await fs.writeFile(path.join(cwd, design.className + '.java'), source, { flag: 'wx' });
  await fs.writeFile(
    path.join(cwd, '_source.map'),
    rows.map((r) => [r.owner, r.event, r.step].filter(Boolean).join(' / ')).join('\n')
  );
  if (inputs.length)
    await fs.writeFile(
      path.join(cwd, '_input.args'),
      inputs.map((v) => Buffer.from(v).toString('base64') + '\n').join(''),
      { flag: 'wx' }
    );
  const args = [
    ...(inspect ? ['-Dswing.inspect=true', '-Dswing.sample=' + design.database.file] : []),
    '-Dfile.encoding=UTF-8',
    '-Djava.io.tmpdir=.',
    path.join(__dirname, 'RunDesign.java'),
    design.className,
    ...(driver ? required : []),
  ];
  const task = new v.Task(
    { type: 'swing-local' },
    v.TaskScope.Global,
    '測試 ' + design.className,
    'Swing Designer',
    new v.ProcessExecution(java, args, {
      cwd,
      env: { CLASSPATH: '.', JAVA_TOOL_OPTIONS: '', JDK_JAVA_OPTIONS: '', _JAVA_OPTIONS: '' },
    })
  );
  if (inspect) {
    return new Promise((resolve, reject) => {
      let execution,
        done = false;
      const early = [];
      function end(e) {
        if (!execution) {
          early.push(e);
          return;
        }
        if (e.execution !== execution || done) return;
        done = true;
        listener.dispose();
        clearTimeout(timer);
        if (e.exitCode !== 0) return reject(Error('讀取失敗，請查閱工作終端機'));
        resolve(fs.readFile(path.join(cwd, '_schema.tsv'), 'utf8'));
      }
      const listener = v.tasks.onDidEndTaskProcess(end);
      const timer = setTimeout(() => {
        listener.dispose();
        execution?.terminate();
        reject(Error('讀取資料表逾時'));
      }, 60000);
      Promise.resolve(v.tasks.executeTask(task)).then(
        (x) => {
          execution = x;
          early.forEach(end);
        },
        (e) => {
          listener.dispose();
          clearTimeout(timer);
          reject(e);
        }
      );
    }).finally(() => fs.rm(cwd, { recursive: true, force: true }).catch(() => {}));
  }
  await v.tasks.executeTask(task);
  return cwd;
}
module.exports = { start };
