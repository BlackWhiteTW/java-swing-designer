'use strict';
const fs = require('node:fs');
const zlib = require('node:zlib');
const {pipeline} = require('node:stream/promises');
const {setImmediate:yieldLoop} = require('node:timers/promises');
const {lexical,clean,keyword,local} = require('../src/library');
const maxWords=50000;
const mode='本機詞向量＋關鍵字';
function unit(vector) {
  let n=0;
  for (const x of vector) n+=x*x;
  if (!Number.isFinite(n) || !n) return null;
  n=Math.sqrt(n);
  for(let i=0;i<vector.length;i++) vector[i]/=n;
  return vector;
}

// Read only text vectors. The vocabulary is capped even for huge .vec.gz files.
async function load(uri,signal) {
  if (!local(uri) || !/\.vec(?:\.gz)?$/i.test(uri.fsPath)) throw Error('格式錯誤');
  const stat=await fs.promises.lstat(uri.fsPath);
  if (!stat.isFile()) throw Error('非一般檔案');
  const input=fs.createReadStream(uri.fsPath);
  const streams=[input];
  if (/\.gz$/i.test(uri.fsPath)) streams.push(zlib.createGunzip());
  const words=new Map(), decoder=new TextDecoder('utf-8',{fatal:true});
  let rows=0,dim,total,bytes=0;
  function add(line) {
    if (!line.trim()) return;
    const values=line.replace(/[ \t\r]+$/,'').split(/[ \t]+/);
    if (!dim) {
      if (!/^\d+\s+\d+$/.test(line.trim())) throw Error('缺少標頭');
      total=Number(values[0]);
      dim=Number(values[1]);
      if (total<1 || !Number.isSafeInteger(total) || dim<2 || dim>512) throw Error('維度不符');
      return;
    }
    if (values.length!==dim+1) throw Error('向量長度不符');
    const token=values.shift().normalize('NFKC').toLowerCase();
    const v=Float32Array.from(values,Number);
    if (!v.every(Number.isFinite)) throw Error('非數值');
    if (!words.has(token) && unit(v)) words.set(token,v);
    rows++;
  }
  const done=Error('vocabulary limit');
  try {
    await pipeline(...streams,async function consume(source) {
      let rest='';
      for await(const block of source) {
        bytes+=block.length;
        if (bytes>240*1024*1024) throw Error('模型過大');
        const lines=(rest+decoder.decode(block,{stream:true})).split('\n');
        rest=lines.pop();
        if (rest.length>32768) throw Error('格式錯誤');
        for (const line of lines) {
          add(line);
          if (rows>=maxWords) throw done;
          if (rows%256===0) await yieldLoop(undefined,{signal});
        }
      }
      add(rest+decoder.decode());
    },{signal});
  } catch(e) {if (e!==done) throw e;}
  if (!words.size || rows!==Math.min(total,maxWords)) throw Error('不完整的詞向量');
  return {words,dim,rows};
}
function embed(model,text) {
  const v=new Float32Array(model.dim);
  function include(token) {
    const word=model.words.get(token);
    if (!word) return false;
    for(let i=0;i<v.length;i++) v[i]+=word[i];
    return true;
  }
  for (const part of clean(text.replace(/([a-z])([A-Z])/g,'$1 $2')).match(/\p{Script=Han}+|[a-z][a-z0-9]*/gu)||[]) {
    if (include(part) || /^[a-z]/.test(part)) continue;
    // Prefer the longest known Chinese term; only then consider single characters.
    const chars=Array.from(part);
    for(let i=0;i<chars.length;) {
      let n=Math.min(8,chars.length-i);
      while (n && !include(chars.slice(i,i+n).join(''))) n--;
      i+=n||1;
    }
  }
  return unit(v);
}
function dot(a,b) {
  let n=0;
  for(let i=0;i<a.length;i++) n+=a[i]*b[i];
  return n;
}
function enhanced() {
  let model,cache=new WeakMap();
  return {
    get label(){return model?mode+' · '+model.words.size+' 詞 / '+model.dim+' 維':keyword;},
    get action(){return model?'停用並卸載模型':'啟用本機 AI 語意搜尋';},
    async configure(ui,signal) {
      if (model) {model=null;cache=new WeakMap();return '已卸載模型';}
      const agree='選擇本機詞向量';
      const ok=await ui.showInformationMessage('僅供一般學習使用。考試前請先向教授確認是否允許本機 AI。只讀取你選擇的 .vec 或 .vec.gz，不下載模型。',{modal:true},agree);
      if (ok!==agree) return '未啟用本機 AI';
      const files=await ui.showOpenDialog({canSelectMany:false,canSelectFiles:true,canSelectFolders:false,
        title:'選擇本機詞向量 .vec 或 .vec.gz',filters:{'文字詞向量':['vec','gz']}});
      if (!files?.length) return '未選擇模型';
      try {model=await load(files[0],signal);}
      catch {return '無法載入詞向量，已保留關鍵字／模糊搜尋。請檢查格式、維度與檔案完整性。';}
      return '已載入前 '+model.rows+' 列詞向量，僅在此面板使用';
    },
    async search(chunks,query,signal) {
      const basic=lexical(chunks,query);
      if (!model) return {mode:keyword,hits:basic};
      const q=embed(model,query);
      if (!q) return {mode:keyword+'（查詢詞不在詞表）',hits:basic};
      const weights=new Map(basic.map(hit=>[hit.part,hit.score]));
      const hits=[];
      let covered=0;
      for(let i=0;i<chunks.length;i++) {
        if (i%32===0) await yieldLoop(undefined,{signal});
        const part=chunks[i];
        if (!cache.has(part)) cache.set(part,embed(model,part.text));
        const vec=cache.get(part);
        if (vec) covered++;
        const sim=vec?dot(q,vec):0;
        const exact=weights.get(part)||0;
        if (exact || sim>=0.42) hits.push({part,score:Math.log1p(exact)+2*Math.max(0,sim),sim:vec?sim:null});
      }
      if (!covered) return {mode:keyword+'（片段無對應詞向量）',hits:basic};
      return {mode,hits:hits.sort((a,b)=>b.score-a.score)};
    }
  };
}
module.exports={enhanced,load,embed,dot};
