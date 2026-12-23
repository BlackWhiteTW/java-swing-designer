'use strict';
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const pkg=require('../package.json');
// A fixed allowlist keeps private workspace files and weights out of both packages.
const shared=[
  'src/runner.js','src/RunDesign.java','src/sidebar.js','media/swing-designer.svg',
  'src/extension.js','src/generator.js','src/export.js','src/reference.js','src/reference.json',
  'src/access.js','src/AccessInfo.java','src/library.js','src/searchPanel.js',
  'media/links.js','media/linkui.js','media/generator.js','media/preview.js','media/preview.css',
  'media/tasks.js','media/api.js','media/knowledge.js','media/trace.js','media/blocks.js','media/project.js','media/app.js','media/logic.js','media/composer.js','media/composer.css','media/model.js','media/style.css','media/index.html',
  'media/reference.js','media/reference.css','media/reference.html',
  'media/access.js','media/access.html','media/library.html','media/library.js','media/library.css',
  'examples/EditorForm.swing.json','examples/Enrollment.swing.json','examples/Records.swing.json'
];
for(const edition of ['standard','enhanced']) {
  const manifest={...pkg,...require('../editions/'+edition+'.json')};
  delete manifest.scripts;
  delete manifest.devDependencies;
  const files=shared.slice();
  if (edition==='enhanced') files.push('enhanced/extension.js','enhanced/engine.js');
  manifest.files=[...files,'README.md'];
  const target=path.join(root,'dist',edition);
  fs.mkdirSync(target,{recursive:true});
  for (const filename of files) {
    const out=path.join(target,filename);
    fs.mkdirSync(path.dirname(out),{recursive:true});
    fs.copyFileSync(path.join(root,filename),out);
  }
  const guide=fs.readFileSync(path.join(root,'README.md'),'utf8').split('## 快速開始')[1].split('## 開發與驗證')[0];
  const title='# '+manifest.displayName+'\n\n'+manifest.description+'\n\n';
  const extra=edition==='enhanced'?fs.readFileSync(path.join(root,'editions/usage.md'),'utf8'):'';
  fs.writeFileSync(path.join(target,'README.md'),title+'## 快速開始'+guide+extra);
  fs.writeFileSync(path.join(target,'package.json'),JSON.stringify(manifest,null,2)+'\n');
  console.log(edition,target);
}
