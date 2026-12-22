'use strict';
const {basic,scan,unchanged,filter,terms}=require('./library');

function register(vscode,media,webviewHtml,report,create=basic) {
  const ui=vscode.window;
  let panel;
  return vscode.commands.registerCommand('swingDesigner.library',async()=>{
    if (panel) return panel.reveal();
    if (vscode.env.remoteName) return ui.showErrorMessage('請在本機 VS Code 視窗使用文件檢索');
    const current=ui.createWebviewPanel('swingDesigner.library','本機文件檢索',
      vscode.ViewColumn.Active,{retainContextWhenHidden:true});
    panel=current;
    const {webview:view}=current;
    const stop=new AbortController();
    const {signal}=stop;
    let highlights=[],roots=[],chunks=[],hits=[],stats,engine=create(),busy=false,generation=0;
    current.onDidDispose(()=>{
      stop.abort();
      panel=undefined;
      roots=[];chunks=[];hits=[];engine=null;
    });
    function send(text,waiting=false,mode=engine?.label){
      if (signal.aborted) return;
      if (!waiting) lastMode=mode;
      view.postMessage({kind:'state',text,waiting,mode,action:engine.action,stats,
        generation,highlights,results:hits.map(({part,sim})=>({label:part.label,line:part.line,
          end:part.end,text:part.text,sim}))});
    }
    async function handle(m) {
      if (m.kind==='ready') return send('只檢索你選擇的本機資料，關閉面板即清空。');
      if (m.kind==='clear') {
        roots=[];chunks=[];hits=[];stats=undefined;engine=create();generation++;
        return send('已清除本機索引與面板選項');
      }
      if (m.kind==='open'||m.kind==='copy') {
        if (!Number.isInteger(m.index) || m.generation!==generation) return;
        const part=hits[m.index]?.part;
        if (!part) return;
        if (!await unchanged(part)) return send('原檔已變更或移除，請更新索引',false,lastMode);
        if(m.kind==='copy')return vscode.env.clipboard.writeText(part.text);
        const doc=await vscode.workspace.openTextDocument(vscode.Uri.file(part.file));
        if (doc.isDirty) return send('原檔有未儲存的變更，請先儲存並更新索引',false,lastMode);
        const range=new vscode.Range(part.line-1,0,part.end-1,doc.lineAt(part.end-1).text.length);
        return ui.showTextDocument(doc,{viewColumn:vscode.ViewColumn.Beside,selection:range,preview:true});
      }
      if (m.kind==='configure' && engine.configure) {
        hits=[];generation++;
        send('處理中…',true);
        return send(await engine.configure(ui,signal));
      }
      if (['files','folder','refresh'].includes(m.kind)) {
        let selected=roots;
        if (m.kind!=='refresh') {
          const folder=m.kind==='folder';
          selected=await ui.showOpenDialog({canSelectFiles:!folder,canSelectFolders:folder,
            canSelectMany:!folder,title:folder?'選擇本機資料夾（取代目前索引）':'選擇文件（取代目前索引）',
            filters:folder?undefined:{'UTF-8 文件':['java','md','txt']}});
        }
        if (!selected?.length) return send('尚未變更索引',false,lastMode);
        send('建立索引中…',true);
        const data=await scan(selected,signal,m.kind==='refresh'&&!stats?.limited?chunks:[]);
        if (signal.aborted) return;
        roots=selected;hits=[];generation++;
        chunks=data.chunks;stats={...data.stats,chunks:chunks.length};
        return send(chunks.length?'索引已更新，請輸入關鍵字或問題':'沒有可檢索的 UTF-8 文件');
      }
      if (m.kind==='search' && typeof m.query==='string') {
        const query=m.query.trim().slice(0,160);
        hits=[];generation++;
        if (!query || !chunks.length) return send('請選擇文件並輸入問題');
        send('搜尋中…',true);
        const t=terms(query);
        highlights=[t.q,...t.words,...t.alternatives].slice(0,40);
        const result=await engine.search(filter(chunks,m.facets||{}),query,signal);
        hits=result.hits.slice(0,20);
        return send(hits.length?'顯示前 '+hits.length+' 筆，共 '+result.hits.length+' 筆':'沒有符合片段，請試試其他關鍵字',false,result.mode);
      }
    }
    let lastMode=engine.label;
    view.onDidReceiveMessage(async m=>{
      if (!m || busy || signal.aborted) return;
      busy=true;
      try {await handle(m);}
      catch {
        if (!signal.aborted) {
          hits=[];generation++;engine=create();
          send('操作失敗，已切回關鍵字搜尋。請檢查本機檔案，或重新開啟面板。');
        }
      } finally {busy=false;}
    });
    try {
      const html=await webviewHtml(current,media,'library.html');
      if (!signal.aborted) view.html=html;
    } catch(e){current.dispose();report(e);}
  });
}
module.exports={register};
