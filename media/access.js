'use strict';
const host=acquireVsCodeApi();
const $=id=>document.getElementById(id);
for (const kind of ['driver','database','save','copy']) $(kind).onclick=()=>host.postMessage({kind});
window.addEventListener('message',({data:m})=>{
  if (m.kind!=='access') return;
  for (const key of ['folder','source','db','template']) $(key).textContent=m[key]||'';
  $('checks').replaceChildren();
  for (const name of m.required) {
    const row=document.createElement('li');
    const prefix=!m.checked?'待檢查':m.checked.missing.includes(name)?'缺少或無法讀取':
      m.checked.invalid.includes(name)?'格式不符':'已找到';
    row.textContent=prefix+'　'+name;
    $('checks').append(row);
  }
  $('shell').textContent=m.shell+' · 離線編譯與執行';
  $('commands').textContent=m.commands||'完成上方三步後顯示指令。';
  $('copy').disabled=!m.commands;
  $('status').textContent=m.message;
});
host.postMessage({kind:'ready'});
