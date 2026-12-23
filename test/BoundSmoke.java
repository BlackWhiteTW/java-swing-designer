import java.nio.file.*;
import java.util.Arrays;
import javax.swing.*;
import javax.swing.event.*;
import com.healthmarketscience.jackcess.*;
public class BoundSmoke {
    static void check(boolean ok,String issue){if(!ok)throw new AssertionError(issue);}
    static void run(){
        JComboBox<String> parent=new JComboBox<>(new String[]{"A","B"}), child=new JComboBox<>(),
            kind=new JComboBox<>(new String[]{"F","M"}), names=new JComboBox<>();
        JTextField minimum=new JTextField("1"), value=new JTextField();
        JLabel label=new JLabel(), first=new JLabel(), extra=new JLabel();
        JTextArea log=new JTextArea();
        JButton go=new JButton(), reset=new JButton();
        JCheckBox active=new JCheckBox();
        JRadioButton one=new JRadioButton(),two=new JRadioButton();
        ButtonGroup group=new ButtonGroup();group.add(one);group.add(two);
        JTable grid=new JTable();
        int[] updates={0,0,0};
        child.addPropertyChangeListener("model", e->updates[0]++);
        grid.addPropertyChangeListener("model", e->updates[1]++);
        log.getDocument().addDocumentListener(new DocumentListener(){
            public void insertUpdate(DocumentEvent e){updates[2]++;}
            public void removeUpdate(DocumentEvent e){}
            public void changedUpdate(DocumentEvent e){}
        });
        new Bound._Links(parent,child,kind,names,minimum,value,label,first,extra,log,go,reset,active,one,two,grid);
        check(updates[0]==1 && updates[1]==1 && updates[2]==1 && "Fox".equals(first.getText()),"init once");
        check("a".equals(label.getText())&&"a".equals(value.getText()),"explicit cascade");
        parent.setSelectedIndex(1);parent.setSelectedIndex(1);
        check(updates[0]==2&&"b".equals(value.getText())&&child.getItemCount()==2,"one replacement");
        child.setSelectedIndex(1);check("c".equals(label.getText()),"second choice");check("1".equals(extra.getText()),"selection index");
        parent.setSelectedIndex(-1);check(updates[0]==2,"ignore null");
        parent.setSelectedIndex(0);parent.setSelectedIndex(1);
        check(updates[0]==4&&"b".equals(label.getText()),"repeated transitions");
        int start=updates[2];kind.setSelectedIndex(1);kind.setSelectedIndex(1);
        check(updates[1]==2&&updates[2]-start==2&&grid.getRowCount()==2&&names.getItemCount()==2,"two inserts");
        check(log.getText().equals("Maple\nMint\n")&&"Maple".equals(first.getText()),"actual rows");
        minimum.setText("9");go.doClick(0);
        check(grid.getRowCount()==0&&names.getItemCount()==0&&first.getText().isEmpty()&&log.getText().isEmpty(),"clear all");
        minimum.setText("3");go.doClick(0);
        check(grid.getRowCount()==1&&"Mint".equals(first.getText()),"requery");
        one.doClick(0);reset.doClick(0);check(group.getSelection()==null,"group");
        two.doClick(0);reset.doClick(0);check(group.getSelection()==null,"group again");check(child.getSelectedIndex()==-1&&label.getText().isEmpty(),"clear");
        active.doClick(0);check(value.isEnabled(),"enabled");
        active.doClick(0);check(!value.isEnabled()&&!log.isVisible(),"disabled and hidden");
        value.setText("abc");check(extra.getText().equals("abc"),"document");
        value.setText("");check(extra.getText().isEmpty(),"clear document");
        check("manual2".equals(go.getText()),"shared handwritten Java");
        minimum.setText("blue,5");minimum.postActionEvent();
        check("blue".equals(grid.getValueAt(0,0))&&"5".equals(grid.getValueAt(0,1))&&"manual3".equals(go.getText()),"list and second manual trigger");
        System.out.println("PASS init=1 B-model-delta=1 M-inserts=2 no-results=0 requery=1 reset=2 helper=3");
    }
    public static void main(String[] args)throws Exception{
        Path file=Paths.get("資料 file.accdb");
        try(Database db=DatabaseBuilder.create(Database.FileFormat.V2010,file.toFile())){
            Table a=new TableBuilder("Stock").addColumn(new ColumnBuilder("Title",DataType.TEXT))
                .addColumn(new ColumnBuilder("Qty",DataType.LONG)).addColumn(new ColumnBuilder("Category",DataType.TEXT)).toTable(db);
            a.addRow("Maple",2,"M");a.addRow("Mint",3,"M");a.addRow("Fox",1,"F");
        }
        byte[] before=Files.readAllBytes(file);
        SwingUtilities.invokeAndWait(BoundSmoke::run);
        check(Arrays.equals(before,Files.readAllBytes(file)),"Access modified");
    }
}
