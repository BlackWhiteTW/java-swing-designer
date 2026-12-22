'use strict';
const {validate,logic} = require('../media/model');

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
    case 'JPanel': return c.layout==='FlowLayout'?'new JPanel(new java.awt.FlowLayout(java.awt.FlowLayout.LEFT, 6, 6))':'new JPanel(new GridLayout(0, ' + c.columns + ', 6, 6))';
    default: return 'new ' + c.type + '(' + quote(c.text) + ')';
  }
}
function generate(design) {
  const {components, className, title, width, height} = validate(design);
  const lines = ['import java.awt.Dimension;', 'import java.awt.GridLayout;',
    'import java.awt.event.ActionEvent;', 'import javax.swing.*;', '',
    'public class ' + className + ' extends JFrame {',
    '    private static final long serialVersionUID = 1L;'];
  const body = line => lines.push('        ' + line);
  for (const c of components) {
    const type = ['JComboBox','JList'].includes(c.type) ? c.type+'<String>' : c.type;
    lines.push('    private final ' + type + ' ' + c.name + ' = ' + constructor(c) + ';');
  }
  lines.push('', '    public ' + className + '() {');
  body('super(' + quote(title) + ');');
  body('setDefaultCloseOperation(WindowConstants.EXIT_ON_CLOSE);');
  body('JPanel _root = new JPanel(null);');
  body('setContentPane(_root);');
  body('_root.setPreferredSize(new Dimension(' + width + ', ' + height + '));');
  const groups = new Map();
  const bindings = [];
  for (const c of components) {
    lines.push('');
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
    else if (components.find(p=>p.name===c.parent).layout==='FlowLayout')
      body(view+'.setPreferredSize(new Dimension('+c.w+', '+c.h+'));');
    body((c.parent || '_root') + '.add(' + view + ');');
    if (c.itemEvent) body(name+'.addItemListener(this::onItem_'+name+');');
    bindings.push(...logic.programs(design,c));
    const keyStub=c.keyEvent && !c.logic?.keyReleased;
    if (keyStub || c.keyTyped) {
      body(name+'.addKeyListener(new java.awt.event.KeyAdapter() {');
      if (keyStub) body('    @Override public void keyReleased(java.awt.event.KeyEvent event) { onKey_'+name+'(event); }');
      if (c.keyTyped) body('    @Override public void keyTyped(java.awt.event.KeyEvent event) { onTyped_'+name+'(event); }');
      body('});');
    }
    if (c.documentEvent) {
      body(name+'.getDocument().addDocumentListener(new javax.swing.event.DocumentListener() {');
      for(const method of ['insertUpdate','removeUpdate','changedUpdate'])
        body('    @Override public void '+method+'(javax.swing.event.DocumentEvent event) { onText_'+name+'(event); }');
      body('});');
    }
    if (c.action && !c.logic?.action) body(c.name + '.addActionListener(this::on_' + c.name + ');');
  }
  lines.push('');
  for (const binding of bindings) body(binding.call);
  if (design.windowEvent) {
    body('addWindowListener(new java.awt.event.WindowAdapter() {');
    body('    @Override public void windowClosing(java.awt.event.WindowEvent event) {');
    body('        // TODO 視窗關閉前處理');
    body('    }');
    body('});');
  }
  body('pack();');
  body('setLocationRelativeTo(null);');
  lines.push('    }');
  for (const binding of bindings) lines.push('',binding.method);
  for (const c of components.filter(c => c.action && !c.logic?.action)) {
    lines.push('', '    private void on_' + c.name + '(ActionEvent _event) {',
      '        // TODO 在此撰寫 ' + c.name + ' 的事件處理', '    }');
  }
  for (const c of components) {
    if (c.itemEvent) lines.push('', '    private void onItem_'+c.name+'(java.awt.event.ItemEvent event) {',
      '        // TODO 選項改變時處理', '    }');
    if (c.keyTyped) lines.push('', '    private void onTyped_'+c.name+'(java.awt.event.KeyEvent event) {',
      '        // TODO 輸入字元時處理', '    }');
    if (c.keyEvent && !c.logic?.keyReleased) lines.push('', '    private void onKey_'+c.name+'(java.awt.event.KeyEvent event) {',
      '        // TODO 放開按鍵時處理', '    }');
    if (c.documentEvent) lines.push('', '    private void onText_'+c.name+'(javax.swing.event.DocumentEvent event) {',
      '        // TODO 文字變更時處理，勿在此修改同一份文件', '    }');
  }
  lines.push('', '    public static void main(String[] args) {',
    '        SwingUtilities.invokeLater(() -> new ' + className + '().setVisible(true));',
    '    }', '}', '');
  return lines.join('\n');
}
module.exports = {generate};
