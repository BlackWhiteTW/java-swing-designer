'use strict';
const fs=require('node:fs/promises');
const path=require('node:path');
const {local}=require('./library');
const required=['ucanaccess-3.0.3.1.jar','jackcess-2.1.3.jar','hsqldb.jar',
  'commons-lang-2.6.jar','commons-logging-1.1.1.jar'];

async function check(folder) {
  const missing=[],invalid=[];
  for (const name of required) {
    const file=path.join(folder,name);
    try {
      const s=await fs.lstat(file);
      if (!s.isFile()) {invalid.push(name);continue;}
      const handle=await fs.open(file,'r');
      try {
        const buf=Buffer.alloc(4);
        await handle.read(buf,0,4,0);
        if (!buf.equals(Buffer.from([80,75,3,4]))) invalid.push(name);
      } finally {await handle.close();}
    } catch {missing.push(name);}
  }
  return {missing,invalid,ok:!missing.length && !invalid.length};
}

function instructions(base,folder,db,windows=process.platform==='win32') {
  const p=windows?path.win32:path.posix;
  const quote=value=>"'"+value.replace(/'/g,windows?"''":"'\\''")+"'";
  const relative=value=>{
    const child=p.relative(base,value);
    return p.isAbsolute(child)||child.split(p.sep)[0]==='..'?value:child||'.';
  };
  if ([base,folder,db].some(s=>/[\r\n\0;]/.test(s)) || folder.includes(p.delimiter))
    throw Error('路徑含分隔符號，請改用其他資料夾');
  const cp=quote('.'+p.delimiter+p.join(relative(folder),'*'));
  return [(windows?'Set-Location -LiteralPath ':'cd ')+quote(base),
    'javac -encoding UTF-8 -cp '+cp+' AccessInfo.java',
    "java '-Djava.io.tmpdir=.' -cp "+cp+' AccessInfo '+quote(relative(db))].join('\n');
}

function register(vscode,media,html,report) {
  const ui=vscode.window;
  return vscode.commands.registerCommand('swingDesigner.access',async()=>{
    if (vscode.env.remoteName) return ui.showErrorMessage('請在本機 VS Code 視窗使用連線助手');
    const panel=ui.createWebviewPanel('swingDesigner.access','Access / JDBC 連線助手',
      vscode.ViewColumn.Active,{retainContextWhenHidden:true});
    const view=panel.webview;
    const root=vscode.workspace.workspaceFolders?.[0]?.uri;
    let folder,db,source,checked,busy=false;
    const template=await fs.readFile(path.join(__dirname,'AccessInfo.java'),'utf8');
    function state(message='') {
      const commands=checked?.ok && db && source ?
        instructions(path.dirname(source),folder,db):'';
      view.postMessage({kind:'access',folder,db,source,required,checked,commands,message,template,
        shell:process.platform==='win32'?'Windows PowerShell':'終端機'});
    }
    view.onDidReceiveMessage(async m=>{
      if (busy || !m) return;
      busy=true;
      try {
        if (m.kind==='driver' || m.kind==='database') {
          const driver=m.kind==='driver';
          const [uri]=await ui.showOpenDialog({canSelectFiles:!driver,canSelectFolders:driver,canSelectMany:false,
            title:driver?'選擇可信任的 driver 目錄':'選擇自己的本機 Access 檔',
            defaultUri:local(root)?(driver?vscode.Uri.joinPath(root,'driver'):root):undefined,
            filters:driver?undefined:{Access:['mdb','accdb']}})||[];
          if (!uri) return;
          if (!local(uri) || /[\r\n\0;]/.test(uri.fsPath)) throw Error('請選擇本機路徑，避開分號與換行');
          const s=await fs.lstat(uri.fsPath);
          if (driver) {
            if (!s.isDirectory() || uri.fsPath.includes(path.delimiter)) throw Error('請選擇有效的 driver 資料夾');
            folder=uri.fsPath; checked=await check(folder);
          } else {
            if (!s.isFile() || !/\.(mdb|accdb)$/i.test(uri.fsPath)) throw Error('請選擇 .mdb 或 .accdb');
            db=uri.fsPath;
          }
        } else if (m.kind==='save') {
          const base=local(root)?root:vscode.Uri.file(require('node:os').homedir());
          const uri=await ui.showSaveDialog({defaultUri:vscode.Uri.joinPath(base,'AccessInfo.java'),saveLabel:'建立 AccessInfo.java'});
          if (!uri) return;
          if (!local(uri) || path.basename(uri.fsPath)!=='AccessInfo.java' || /[;\r\n]/.test(uri.fsPath))
            throw Error('請使用本機檔名 AccessInfo.java，避開分號與換行');
          await fs.writeFile(uri.fsPath,template,{flag:'wx',encoding:'utf8'});
          source=uri.fsPath;
        } else if (m.kind==='copy' && folder && db && source) {
          checked=await check(folder);
          if (!checked.ok) return state('驅動檔案已異動，請重新確認');
          await vscode.env.clipboard.writeText(instructions(path.dirname(source),folder,db));
          return state('已複製指令。請確認目錄與 JAR 來源後再手動執行。');
        }
        state();
      } catch(e) {report(e);}
      finally {busy=false;}
    });
    view.html=await html(panel,media,'access.html');
  });
}
module.exports={required,check,instructions,register};
