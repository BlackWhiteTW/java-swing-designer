'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const { generate } = require('./generator');

async function exportNew(folder, design) {
  const source = generate(design);
  const filename = path.join(folder, design.className + '.java');
  await fs.writeFile(filename, source, { encoding: 'utf8', flag: 'wx' });
  return filename;
}

// Move the exact original into a unique sibling directory. Never truncate the target.
async function replaceAfterReview(target, expected, source) {
  const stat = await fs.lstat(target);
  if (!stat.isFile() || !expected.equals(await fs.readFile(target))) throw Error('原檔已變動，請重新比對');
  const dir = await fs.mkdtemp(target + '.backup-');
  const backup = path.join(dir, path.basename(target) + '.bak');
  await fs.rename(target, backup);
  try {
    if (!(await fs.lstat(backup)).isFile() || !expected.equals(await fs.readFile(backup)))
      throw Error('原檔已變動');
    await fs.writeFile(target, source, { flag: 'wx' });
  } catch (error) {
    if ((await fs.lstat(backup)).isFile())
      await fs.copyFile(backup, target, require('node:fs').constants.COPYFILE_EXCL).catch(() => {});
    throw Error('更新中止。原始檔保存在 ' + backup + '。' + error.message);
  }
  return backup;
}
async function reviewed(v, folder, design) {
  try {
    return await exportNew(folder, design);
  } catch (e) {
    if (e.code !== 'EEXIST' || !v.window.showWarningMessage) throw e;
  }
  const target = path.join(folder, design.className + '.java'),
    uri = v.Uri.file(target);
  const check = async () => {
    const s = await fs.lstat(target);
    if (
      !s.isFile() ||
      s.size > 4 * 1024 * 1024 ||
      v.workspace.textDocuments.some((d) => d.uri.toString() === uri.toString() && d.isDirty)
    )
      throw Error('請先儲存變更，並確認目標為 4 MB 內的普通檔案');
  };
  await check();
  const expected = await fs.readFile(target),
    source = generate(design);
  const scheme = 'swing-preview-' + require('node:crypto').randomBytes(10).toString('hex');
  const provider = v.workspace.registerTextDocumentContentProvider(scheme, {
    provideTextDocumentContent: () => source,
  });
  try {
    await v.commands.executeCommand(
      'vscode.diff',
      uri,
      v.Uri.parse(scheme + ':/' + design.className + '.java'),
      '現有 Java ↔ 即將匯出的完整檔案'
    );
    const save = '另存至其他資料夾',
      replace = '備份後更新';
    const choice = await v.window.showWarningMessage(
      '請檢查差異。更新會替換整份 Java，手寫修改只留在備份。',
      save,
      replace
    );
    if (choice === save) {
      const [dir] =
        (await v.window.showOpenDialog({
          canSelectFolders: true,
          canSelectFiles: false,
          canSelectMany: false,
        })) || [];
      if (!dir) return;
      if (!require('./library').local(dir)) throw Error('限本機資料夾');
      return exportNew(dir.fsPath, design);
    }
    if (
      choice !== replace ||
      (await v.window.showWarningMessage(
        '確定已檢查手寫內容，同意完整替換 ' + target + '？',
        { modal: true },
        replace
      )) !== replace
    )
      return;
    await check();
    const backup = await replaceAfterReview(target, expected, source);
    v.window.showInformationMessage('已保留原始檔 ' + backup);
    return target;
  } finally {
    provider.dispose();
  }
}
module.exports = { exportNew, reviewed, replaceAfterReview };
