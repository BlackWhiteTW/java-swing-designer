'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const limits = {files:300, bytes:3*1024*1024, file:256*1024, chunks:3000, entries:6000};
const ignored = new Set(['node_modules','vendor','dist','target','build','out','bin']);
function local(uri) {
  return uri?.scheme === 'file' && !uri.authority && path.isAbsolute(uri.fsPath) &&
    !/^[\\/]{2}/.test(uri.fsPath);
}
function supported(name) {
  return /\.(java|txt|md)$/i.test(name) && !name.startsWith('.');
}

function passages(content) {
  const blocks=[];
  let lines=[],size=0,start;
  function flush() {
    if (lines.length) blocks.push({line:start,end:start+lines.length-1,text:lines.join('\n')});
    lines=[]; size=0;
  }
  const source=content.split(/\r\n?|\n/);
  for (let i=0;i<source.length && blocks.length<=limits.chunks;i++) {
    const line=source[i];
    if (!line.trim()) {flush();continue;}
    if (size+line.length>640 || lines.length>=12 || /^#{1,6}\s/.test(line)) flush();
    if (line.length>640) {
      for(let j=0;j<line.length;j+=640)
        blocks.push({line:i+1,end:i+1,text:line.slice(j,j+640)});
      continue;
    }
    if (!lines.length) start=i+1;
    lines.push(line);
    size+=line.length+1;
  }
  flush();
  return blocks;
}

// Only caller-selected local files or descendants. Never follow symlinks.
async function scan(roots,signal) {
  const chunks=[], seen=new Set();
  const stats={files:0,bytes:0,skipped:0,entries:0,limited:false};
  async function visit(file,base,depth) {
    signal?.throwIfAborted();
    if (stats.limited) return;
    if (++stats.entries>limits.entries || stats.files>=limits.files || chunks.length>=limits.chunks) {
      stats.limited=true; return;
    }
    try {
      const name=path.basename(file);
      const stat=await fs.lstat(file);
      if (stat.isSymbolicLink() || depth>12) {stats.skipped++;return;}
      const real=await fs.realpath(file);
      if (base && (path.isAbsolute(path.relative(base,real)) ||
          path.relative(base,real).split(path.sep)[0]==='..')) {stats.skipped++;return;}
      if (seen.has(real)) return;
      seen.add(real);
      if (stat.isDirectory()) {
        if (depth && (name.startsWith('.') || ignored.has(name.toLowerCase()))) return;
        const dir=await fs.opendir(real);
        for await (const item of dir) {
          if (stats.limited) break;
          await visit(path.join(real,item.name),base||real,depth+1);
        }
        return;
      }
      if (!stat.isFile() || !supported(name) || stat.size>limits.file) {stats.skipped++;return;}
      if (stat.size+stats.bytes>limits.bytes) {stats.limited=true;return;}
      const handle=await fs.open(real,'r');
      let content;
      try {
        const buffer=Buffer.alloc(stat.size+1);
        const {bytesRead}=await handle.read(buffer,0,buffer.length,0);
        if (bytesRead!==stat.size) {stats.skipped++;return;}
        content=new TextDecoder('utf-8',{fatal:true}).decode(buffer.subarray(0,bytesRead));
      } finally { await handle.close(); }
      if (!content.trim() || content.includes('\0')) {stats.skipped++;return;}
      const label=base?path.relative(base,real):name;
      stats.bytes+=stat.size;
      stats.files++;
      for(const part of passages(content)) {
        if (chunks.length>=limits.chunks) {stats.limited=true;break;}
        chunks.push({...part,file:real,label,mtime:stat.mtimeMs,size:stat.size,
          body:normalize(part.text),filename:normalize(label)});
      }
    } catch(error) {
      if (signal?.aborted) throw error;
      stats.skipped++;
    }
  }
  for (const root of roots) {
    if (!local(root)) {stats.skipped++;continue;}
    await visit(root.fsPath,null,0);
  }
  return {chunks,stats};
}
async function unchanged(chunk) {
  try {
    const s=await fs.lstat(chunk.file);
    return s.isFile() && s.mtimeMs===chunk.mtime && s.size===chunk.size &&
      await fs.realpath(chunk.file)===chunk.file;
  } catch {return false;}
}
function normalize(text) {return text.normalize('NFKC').toLowerCase();}
function clean(text) {
  return normalize(text).replace(/請問|請幫我|幫我|我想知道|怎麼樣|怎麼|如何|哪裡|什麼|可以|有沒有|要用|一下|[的嗎呢]/gu,' ');
}
const aliases=[
  [/表格|資料表格/,['jtable','tablemodel']],
  [/按鈕/,['jbutton']],
  [/事件|點擊/,['actionlistener','actionperformed']],
  [/讀檔|讀取.*(?:文字|檔案)/,['bufferedreader','readline','readalllines','readstring']],
  [/寫檔|寫入.*檔案/,['bufferedwriter','filewriter']],
  [/資料庫/,['jdbc','resultset','preparedstatement']],
  [/排序/,['sort(']], [/視窗/,['jframe']]
];
function terms(query) {
  const q=clean(query), words=new Set(), fuzzy=[];
  for(const part of q.match(/\p{Script=Han}+|[a-z0-9_]+/gu)||[]) {
    if (/^\p{Script=Han}/u.test(part) && part.length>2) {
      for(let i=0;i<part.length-1;i++) words.add(part.slice(i,i+2));
    } else {
      words.add(part);
      if (/^[a-z][a-z0-9_]{4,40}$/.test(part)) fuzzy.push(part);
    }
  }
  const alternatives=aliases.filter(([pattern])=>pattern.test(q)).flatMap(([,names])=>names);
  return {q:normalize(query.trim()),words:[...words],fuzzy,alternatives};
}
function near(a,b) {
  if (Math.abs(a.length-b.length)>1) return false;
  let i=0;
  while (i<a.length && a[i]===b[i]) i++;
  if (a.length!==b.length)
    return a.length>b.length ? a.slice(i+1)===b.slice(i) : a.slice(i)===b.slice(i+1);
  return a.slice(i+1)===b.slice(i+1) ||
    (a[i]===b[i+1] && a[i+1]===b[i] && a.slice(i+2)===b.slice(i+2));
}
function lexical(chunks,query) {
  const {q,words,fuzzy,alternatives}=terms(query);
  if (!q) return [];
  const scores=[];
  for (const part of chunks) {
    const {body,filename}=part;
    let score=body.includes(q)?8:filename.includes(q)?4:0;
    let tokens;
    for (const word of words) {
      if (body.includes(word)) score+=2;
      else if(filename.includes(word)) score+=1;
      else if (fuzzy.includes(word)) {
        tokens ??= (body+' '+filename).match(/[a-z0-9_]{4,42}/g)||[];
        if (tokens.some(token=>near(word,token))) score+=0.9;
      }
    }
    if (alternatives.some(word=>body.includes(word))) score+=2;
    if (score) scores.push({part,score});
  }
  return scores.sort((a,b)=>b.score-a.score);
}
const keyword='關鍵字／模糊搜尋';
function basic() {
  return {label:keyword, async search(chunks,query){
    return {mode:keyword,hits:lexical(chunks,query)};
  }};
}
module.exports={local,scan,passages,unchanged,clean,lexical,basic,keyword,limits};
