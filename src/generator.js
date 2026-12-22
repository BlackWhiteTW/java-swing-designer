'use strict';
const {validate} = require('../media/model');

// Escape Java source controls, literal backslashes and isolated UTF-16 surrogates.
function quote(text = '') {
  const common = {'\n':'\\n','\r':'\\r','\t':'\\t','"':'\\"','\\':'\\\\'};
  return '"' + text.replace(/["\\\x00-\x1f\x7f\ud800-\udfff]/gu, ch =>
    common[ch] || '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0')) + '"';
}

function constructor(c) {
  const items = () => 'new String[] { ' + c.items.map(quote).join(', ') + ' }';
  switch (c.type) {
    case 'JTable': return 'new JTable(new Object[0][' + c.items.length + '], ' + items() + ')';
    case 'JComboBox': return 'new JComboBox<>(' + items() + ')';
    case 'JPanel': return 'new JPanel(new GridLayout(0, ' + c.columns + ', 6, 6))';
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
    const type = c.type === 'JComboBox' ? 'JComboBox<String>' : c.type;
    lines.push('    private final ' + type + ' ' + c.name + ' = ' + constructor(c) + ';');
  }
  lines.push('', '    public ' + className + '() {');
  body('super(' + quote(title) + ');');
  body('setDefaultCloseOperation(WindowConstants.EXIT_ON_CLOSE);');
  body('JPanel _root = new JPanel(null);');
  body('setContentPane(_root);');
  body('_root.setPreferredSize(new Dimension(' + width + ', ' + height + '));');
  const groups = new Map();
  for (const c of components) {
    lines.push('');
    let view = c.name;
    if (['JTextArea','JTable'].includes(c.type)) {
      view = '_scroll_' + c.name;
      body('JScrollPane ' + view + ' = new JScrollPane(' + c.name + ');');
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
    body((c.parent || '_root') + '.add(' + view + ');');
    if (c.action) body(c.name + '.addActionListener(this::on_' + c.name + ');');
  }
  lines.push('');
  body('pack();');
  body('setLocationRelativeTo(null);');
  lines.push('    }');
  for (const c of components.filter(c => c.action)) {
    lines.push('', '    private void on_' + c.name + '(ActionEvent _event) {',
      '        // TODO 在此撰寫 ' + c.name + ' 的事件處理', '    }');
  }
  lines.push('', '    public static void main(String[] args) {',
    '        SwingUtilities.invokeLater(() -> new ' + className + '().setVisible(true));',
    '    }', '}', '');
  return lines.join('\n');
}
module.exports = {generate};
