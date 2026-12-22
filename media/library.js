'use strict';
const host=acquireVsCodeApi();
const $=id=>document.getElementById(id);
for(const kind of ['folder','files','refresh','clear']) $(kind).onclick=()=>{
  if (kind==='clear') { $('query').value='';for(const f of $('facets').children)f.value='' }
  host.postMessage({kind});
};
document.querySelector('form').onsubmit=e=>{
  e.preventDefault();
  host.postMessage({kind:'search',query:$('query').value,facets:Object.fromEntries([...$('facets').children].map(x=>[x.id,x.value]))});
};
window.addEventListener('message',({data:m})=>{
  if (m.kind!=='state') return;
  $('mode').textContent=m.mode;
  $('status').textContent=m.text;
  const stats=m.stats;
  $('stats').textContent=stats?
    stats.files+' 個檔案 · '+stats.chunks+' 個片段 · 略過 '+stats.skipped+' 項'+
    (stats.limited?' · 已達上限，請縮小範圍':'')+' · 重新選擇會取代索引':
    '支援 UTF-8 的 .java、.md、.txt。重新選擇將取代目前索引。';
  if (m.action) {
    const action=$('configure')||document.createElement('button');
    action.id='configure';
    action.textContent=m.action;
    action.onclick=()=>host.postMessage({kind:'configure'});
    $('controls').append(action);
  } else $('configure')?.remove();
  $('results').replaceChildren();
  m.results.forEach((hit,index)=>{
    const card=document.createElement('article');
    const open=document.createElement('button');
    open.textContent=hit.label+' · 第 '+hit.line+(hit.line===hit.end?'':'–'+hit.end)+' 行 ↗';
    open.title='開啟原始文件';
    open.onclick=()=>host.postMessage({kind:'open',generation:m.generation,index});
    card.append(open);
    if (typeof hit.sim==='number') {
      const score=document.createElement('small');
      score.textContent='相似度 '+hit.sim.toFixed(2);
      card.append(score);
    }
    const pre=document.createElement('pre');
    const copy=document.createElement('button');
    copy.textContent='複製片段';copy.onclick=()=>host.postMessage({kind:'copy',generation:m.generation,index});card.append(copy);
    const keys=(m.highlights||[]).filter(Boolean).sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^\x24{}()|[\]\\]/g,'\\$&'));
    let offset=0;
    if(keys.length)for(const match of hit.text.matchAll(new RegExp(keys.join('|'),'gi'))){
      pre.append(hit.text.slice(offset,match.index));
      const mark=document.createElement('mark');mark.textContent=match[0];pre.append(mark);
      offset=match.index+match[0].length;
    }
    pre.append(hit.text.slice(offset));
    card.append(pre);
    $('results').append(card);
  });
  document.querySelectorAll('button').forEach(b=>{b.disabled=m.waiting;});
  $('refresh').disabled=m.waiting || !stats;
});
host.postMessage({kind:'ready'});
