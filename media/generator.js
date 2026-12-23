'use strict';
(function(root) {
const {validate,logic,identifier} = typeof module!=='undefined'?require('./model'):root.SwingModel;

// Escape Java source controls, literal backslashes and isolated UTF-16 surrogates.
function quote(text = '') {
  const common = {'\n':'\\n','\r':'\\r','\t':'\\t','"':'\\"','\\':'\\\\'};
  return '"' + text.replace(/["\\\x00-\x1f\x7f\ud800-\udfff]/gu, ch =>
    common[ch] || '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0')) + '"';
}

function constructor(c) {
  const items = () => 'new String[] { ' + c.items.map(quote).join(', ') + ' }';
  switch (c.type) {
    case 'JTable': return 'new JTable(new Object[0][' + c.items.length + '], ' + items() + ')' +
      (c.editable===false?' { @Override public boolean isCellEditable(int row, int col) { return false; } }':'');
    case 'JList': return 'new JList<>(' + items() + ')';
    case 'JPasswordField': return 'new JPasswordField()';
    case 'JComboBox': return 'new JComboBox<>(' + items() + ')';
    case 'JPanel': if(c.layout==='BorderLayout')return 'new JPanel(new java.awt.BorderLayout(6, 6))'; if(c.layout?.startsWith('Box'))return 'new JPanel()'; return c.layout==='FlowLayout'?'new JPanel(new java.awt.FlowLayout(java.awt.FlowLayout.LEFT, 6, 6))':'new JPanel(new GridLayout(0, ' + c.columns + ', 6, 6))';
    default: return 'new ' + c.type + '(' + quote(c.text) + ')';
  }
}
const purposes={
  JLabel:'顯示提示或結果', JTextField:'顯示或輸入單行文字',
  JTextArea:'顯示或輸入多行文字', JPasswordField:'遮蔽輸入的密碼字元',
  JButton:'按下時觸發動作', JCheckBox:'切換勾選狀態',
  JRadioButton:'在同一群組內擇一', JComboBox:'從下拉選單選取項目',
  JList:'列出可選項目', JTable:'用列和欄顯示表格資料', JPanel:'容納並排列子元件'
};

// Never interpolate user-facing text, font names, items or group strings here.
function setupHint(c) {
  const hints=[];
  if (c.parent) hints.push('交由 '+c.parent+' 排列');
  else hints.push('以 setBounds 設定位置與大小');
  if (['JTextArea','JTable','JList'].includes(c.type)) hints.push('外層加上捲動窗格');
  if (c.type==='JPanel') hints.push(c.layout&&c.layout!=='GridLayout'?c.layout:'將子元件排成 '+c.columns+' 欄等大格子');
  if (c.type==='JRadioButton') hints.push('加入互斥的 ButtonGroup');
  if (c.defaultButton) hints.push('設為視窗的預設按鈕');
  if (c.wrap) hints.push('開啟自動換行');
  if (c.enabled===false) hints.push('停用操作');
  if (c.editable===false) hints.push('禁止直接編輯');
  if (c.selected) hints.push('預先勾選');
  if (c.selectedIndex!==undefined) hints.push(c.selectedIndex===-1?'清除選取':'選取索引 '+c.selectedIndex+'（從 0 起算）');
  if (c.align) hints.push('調整文字對齊方式');
  if (c.fontFamily || c.fontSize || c.bold!==undefined || c.italic!==undefined) hints.push('設定字型');
  if (c.foreground || c.background) hints.push('設定顏色');
  return c.name+' '+hints.join('，');
}

function preview(design) {
  const {components, className, title, width, height} = validate(design);
  // Zero-based source map. A binding can involve both the trigger and other controls.
  const rows=[];
  let context;
  function section(owner,kind,refs=[owner]) { context={owner,kind,refs}; }
  function emit(...parts) {
    for (const part of parts) for (const text of part.split('\n'))
      rows.push(text && context ? {...context,text} : {text});
  }
  if(design.database?.mode==='only'){
    emit('public class '+className+' {',logic.blocks.database(design.database),
      '    public static void main(String[] args) throws java.sql.SQLException {',
      logic.blocks.commandLine(design.database),'    }','}','');
    return {rows,source:rows.map(row=>row.text).join('\n')};
  }
  emit('import java.awt.Dimension;', 'import java.awt.GridLayout;',
    'import java.awt.event.ActionEvent;', 'import javax.swing.*;', '',
    'public class ' + className + ' extends JFrame {',
    '    private static final long serialVersionUID = 1L;');
  for(const method of logic.blocks.methods(design,identifier))emit('',method);
  if(design.database?.mode==='both')emit(logic.blocks.database(design.database));
  if(design.state?.length)emit('    private static final class _State {',...logic.blocks.globals(design,identifier),'    }','    private final _State _state = new _State();');
  const body = line => emit('        ' + line);
  function note(text,depth=2) {
    if (design.teachingComments!==false) emit('    '.repeat(depth)+'// '+text);
  }
  if (components.length) note('元件宣告與初始化。將元件存為欄位，方便在其他方法使用',1);
  for (const c of components) {
    section(c.name,'declare');
    note(c.name+'（'+c.type+'）用來'+purposes[c.type],1);
    const type = ['JComboBox','JList'].includes(c.type) ? c.type+'<String>' : c.type;
    emit('    private final ' + type + ' ' + c.name + ' = ' + constructor(c) + ';');
  }
  section('','setup');
  emit('');
  note('建構子。建立 '+className+' 視窗，設定標題與關閉行為',1);
  emit('    public ' + className + '() {');
  body('super(' + quote(title) + ');');
  body('setDefaultCloseOperation(WindowConstants.EXIT_ON_CLOSE);');
  note('視窗佈局。根面板採絕對定位，尺寸指視窗內的可用區域');
  body('JPanel _root = new JPanel(null);');
  body('setContentPane(_root);');
  body('_root.setPreferredSize(new Dimension(' + width + ', ' + height + '));');
  for(const c of components) if(c.layout?.startsWith('Box'))
    body(c.name+'.setLayout(new javax.swing.BoxLayout('+c.name+', javax.swing.BoxLayout.'+c.layout.slice(-1)+'_AXIS));');
  const groups = new Map();
  const bindings = [];
  for (const c of components) {
    emit('');
    section(c.name,'setup');
    note(setupHint(c));
    let view = c.name;
    if (['JTextArea','JTable','JList'].includes(c.type)) {
      view = '_scroll_' + c.name;
      body('JScrollPane ' + view + ' = new JScrollPane(' + c.name + ');');
    }
    const name=c.name;
    if (c.defaultButton) body('getRootPane().setDefaultButton('+name+');');
    if (c.wrap) {body(name+'.setLineWrap(true);');body(name+'.setWrapStyleWord(true);');}
    if (c.align) body(name+'.setHorizontalAlignment(javax.swing.SwingConstants.'+c.align+');');
    if (c.enabled===false) body(name+'.setEnabled(false);');
    if (c.editable!==undefined && c.type!=='JTable') body(name+'.setEditable('+c.editable+');');
    if (c.selected) body(name+'.setSelected(true);');
    if (c.selectedIndex!==undefined) body(name+'.setSelectedIndex('+c.selectedIndex+');');
    if (c.fontFamily || c.fontSize || c.bold!==undefined || c.italic!==undefined) {
      const style=[c.bold && 'java.awt.Font.BOLD',c.italic && 'java.awt.Font.ITALIC'].filter(Boolean).join(' | ') || 'java.awt.Font.PLAIN';
      body(name+'.setFont(new java.awt.Font('+quote(c.fontFamily||'Dialog')+', '+style+', '+(c.fontSize||14)+'));');
      if (c.type==='JTable') {
        body(name+'.getTableHeader().setFont('+name+'.getFont());');
        body(name+'.setRowHeight('+name+'.getFontMetrics('+name+'.getFont()).getHeight() + 4);');
      }
    }
    if (c.foreground) {
      body(name+'.setForeground(new java.awt.Color(0x'+c.foreground.slice(1)+'));');
      if (c.type==='JTable') body(name+'.getTableHeader().setForeground('+name+'.getForeground());');
    }
    if (c.background) {
      body(name+'.setOpaque(true);');
      if (c.type==='JButton') body(name+'.setContentAreaFilled(true);');
      body(name+'.setBackground(new java.awt.Color(0x'+c.background.slice(1)+'));');
      if (view!==name) body(view+'.getViewport().setBackground('+name+'.getBackground());');
      if (c.type==='JTable') body(name+'.getTableHeader().setBackground('+name+'.getBackground());');
    }
    if (c.type === 'JRadioButton') {
      if (!groups.has(c.group)) {
        const name = '_group' + (groups.size + 1);
        groups.set(c.group, name);
        body('ButtonGroup ' + name + ' = new ButtonGroup();');
      }
      body(groups.get(c.group) + '.add(' + c.name + ');');
    }
    if (!c.parent) body(view + '.setBounds(' + [c.x,c.y,c.w,c.h].join(', ') + ');');
    else if (['FlowLayout','BorderLayout','BoxLayout.X','BoxLayout.Y'].includes(components.find(p=>p.name===c.parent).layout))
      body(view+'.setPreferredSize(new Dimension('+c.w+', '+c.h+'));');
    const region=components.find(p=>p.name===c.parent)?.layout==='BorderLayout'?', java.awt.BorderLayout.'+(c.region||'CENTER'):'';
    body((c.parent || '_root') + '.add(' + view + region+');');
    section(c.name,'event');
    const listeners=[];
    if (c.itemEvent && !c.logic?.item) listeners.push('ItemListener');
    if ((c.keyEvent && !c.logic?.keyReleased) || (c.keyTyped && !c.logic?.keyTyped)) listeners.push('KeyAdapter');
    if (c.documentEvent && !c.logic?.document) listeners.push('DocumentListener');
    if (c.action && !c.logic?.action) listeners.push('ActionListener');
    if (listeners.length) note('為 '+name+' 註冊 '+listeners.join('、')+'，將事件交給下方的方法處理');
    if (c.itemEvent && !c.logic?.item) body(name+'.addItemListener('+(c.itemFilter&&c.itemFilter!=='both'?'_event -> { if (_event.getStateChange() == java.awt.event.ItemEvent.'+c.itemFilter.toUpperCase()+') onItem_'+name+'(_event); }':'this::onItem_'+name)+');');
    bindings.push(...logic.programs(design,c));
    const keyStub=c.keyEvent && !c.logic?.keyReleased;
    if (keyStub || (c.keyTyped && !c.logic?.keyTyped)) {
      body(name+'.addKeyListener(new java.awt.event.KeyAdapter() {');
      if (keyStub) body('    @Override public void keyReleased(java.awt.event.KeyEvent event) { onKey_'+name+'(event); }');
      if ((c.keyTyped && !c.logic?.keyTyped)) body('    @Override public void keyTyped(java.awt.event.KeyEvent event) { onTyped_'+name+'(event); }');
      body('});');
    }
    if (c.documentEvent && !c.logic?.document) {
      body(name+'.getDocument().addDocumentListener(new javax.swing.event.DocumentListener() {');
      for(const method of ['insertUpdate','removeUpdate','changedUpdate'])
        body('    @Override public void '+method+'(javax.swing.event.DocumentEvent event) { onText_'+name+'(event); }');
      body('});');
    }
    if (c.action && !c.logic?.action) body(c.name + '.addActionListener(this::on_' + c.name + ');');
  }
  emit('');
  for (const binding of bindings) {
    section(binding.owner,'event',binding.refs);
    note('為 '+binding.owner+' 註冊 '+logic.events[binding.event].title+'，觸發時執行組裝步驟');
    body(binding.call);
  }
  section('','event');
  if (design.windowEvent) {
    note('註冊 WindowAdapter，在使用者要求關閉視窗時觸發 windowClosing');
    body('addWindowListener(new java.awt.event.WindowAdapter() {');
    body('    @Override public void windowClosing(java.awt.event.WindowEvent event) {');
    body('        // TODO 視窗關閉前處理');
    body('    }');
    body('});');
  }
  section('','setup');
  note('依內容需要的大小調整視窗，再置於螢幕中央');
  if(design.links?.length)body('new _Links('+components.map(c=>c.name).join(', ')+');');
  body('pack();');
  body('setLocationRelativeTo(null);');
  emit('    }');
  for (const binding of bindings) {
    section(binding.owner,'event',binding.refs);
    emit('',binding.method);
    const start=rows.length-binding.method.split('\n').length+binding.offset;
    binding.positions.forEach((step,i)=>{if(step)Object.assign(rows[start+i],{step,event:binding.event})});
  }
  if(design.links?.length){
    const links=typeof module!=='undefined'?require('./links'):root.SwingLinks;
    const refs=design.links.flatMap(r=>[...r.sources.map(s=>s.id),...r.targets,...r.args,r.value]);
    section(refs[0],'event',refs);
    emit('',links.code(design,quote));
  }
  function stub(c,event,signature,todo) {
    section(c.name,'event');
    emit('');
    note(logic.trigger(c,event),1);
    emit('    private void '+signature+' {','        // TODO '+todo,'    }');
  }
  for (const c of components.filter(c => c.action && !c.logic?.action)) {
    stub(c,'action','on_'+c.name+'(ActionEvent _event)','在此撰寫 '+c.name+' 的事件處理');
  }
  for (const c of components) {
    if (c.itemEvent && !c.logic?.item)
      stub(c,'item','onItem_'+c.name+'(java.awt.event.ItemEvent event)','選項改變時處理');
    if ((c.keyTyped && !c.logic?.keyTyped))
      stub(c,'keyTyped','onTyped_'+c.name+'(java.awt.event.KeyEvent event)','輸入字元時處理');
    if (c.keyEvent && !c.logic?.keyReleased)
      stub(c,'keyReleased','onKey_'+c.name+'(java.awt.event.KeyEvent event)','放開按鍵時處理');
    if (c.documentEvent && !c.logic?.document)
      stub(c,'document','onText_'+c.name+'(javax.swing.event.DocumentEvent event)','文字變更時處理，勿在此修改同一份文件');
  }
  context=undefined;
  emit('');
  note('主程式。透過 invokeLater 在 Swing 事件派送執行緒建立並顯示視窗',1);
  emit('    public static void main(String[] args) {',
    '        SwingUtilities.invokeLater(() -> new ' + className + '().setVisible(true));',
    '    }', '}', '');
  return {rows,source:rows.map(row=>row.text).join('\n')};
}
const api={preview,quote,generate:design=>preview(design).source};
if (typeof module!=='undefined') module.exports=api;
else root.SwingJava=api;
})(globalThis);
