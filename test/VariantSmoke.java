import java.io.*;
import java.lang.reflect.*;
import java.nio.file.*;
import java.awt.event.*;
import java.util.*;
import javax.swing.*;
import com.healthmarketscience.jackcess.*;

public class VariantSmoke {
    static void check(boolean ok, String msg) { if (!ok) throw new AssertionError(msg); }
    static void run(String name) throws Exception {
        Map<String,Object> ui=new HashMap<>();
        JButton go=new JButton();
        JLabel result=new JLabel();
        JComboBox<String> choices=new JComboBox<>();
        JTable grid=new JTable(0,2);
        JTextField entry=new JTextField(name.equals("Q2")?"Amber":"A%");
        if (name.equals("Q6")||name.equals("Q9")) entry.setText("%");
        JTextArea log=new JTextArea();
        ui.put("go",go);ui.put("result",result);ui.put("choices",choices);
        ui.put("grid",grid);ui.put("entry",entry);ui.put("log",log);
        for(Method m:Class.forName(name).getDeclaredMethods()) if(m.getName().startsWith("bind")){
            m.setAccessible(true);
            m.invoke(null,Arrays.stream(m.getParameters()).map(p->ui.get(p.getName())).toArray());
        }
        if(name.equals("Methods")){
            int i=8;
            for(String s:new String[]{"a","b","other"}){
                entry.setText(s);go.doClick(0);check(result.getText().equals(""+i),s);
                i+=2;
            }
        }else if(name.startsWith("Files")){
            go.doClick(0);go.doClick(0);
            if(name.endsWith("10")){
                check(grid.getRowCount()==2&&"a".equals(grid.getValueAt(0,0)),"sort + table");
                check(choices.getItemCount()==2&&choices.getItemAt(0).equals("a,1"),"reload");
            }else{
                check(log.getText().equals("z,2|a,1|")&&log.getCaretPosition()==8,"text/caret");
                check(log.getForeground().getRGB()==0xff456789,"color");
            }
        }else{
            if (name.equals("Q8")) {
                for(KeyListener k:entry.getKeyListeners())
                    k.keyReleased(new KeyEvent(entry,KeyEvent.KEY_RELEASED,0,0,KeyEvent.VK_A,'a'));
            } else go.doClick(0);
            int n=name.equals("Q3")?2:name.equals("Q9")?3:1;
            if(name.equals("Q9"))check("Grey".equals(grid.getValueAt(0,0))&&"Blue".equals(grid.getValueAt(2,0)),"ordered");
            if(name.equals("Q6"))check("shared".equals(grid.getValueAt(0,0)),"distinct");
            check(grid.getRowCount()==n&&choices.getItemCount()==n,name+" filtered");
            check(!result.getText().isEmpty(),name+" mapped");
            if(name.equals("Q7"))check("Warm".equals(result.getText()),"join");
            if(name.equals("Q4")){
                check(log.getText().equals("Amber"),"row loop");
                entry.setText("none");go.doClick(0);
                check(grid.getRowCount()==0&&choices.getItemCount()==0&&result.getText().isEmpty(),"reset");
                for(KeyListener k:entry.getKeyListeners())k.keyReleased(new KeyEvent(entry,KeyEvent.KEY_RELEASED,0,0,KeyEvent.VK_A,'a'));
                check(grid.getRowCount()==3&&choices.getItemCount()==3,"second query");
                entry.setText("B%");go.doClick(0);check(grid.getRowCount()==1&&result.getText().equals("3"),"requery");
            }
        }
        System.out.println("OK "+name);
    }
    public static void main(String[] args)throws Exception{
        Files.write(Paths.get("輸入.txt"),Arrays.asList("z,2","a,1"));
        Path file=Paths.get("資料 file.accdb");
        try(Database db=DatabaseBuilder.create(Database.FileFormat.V2010,file.toFile())){
            Table a=new TableBuilder("Stock").addColumn(new ColumnBuilder("Title",DataType.TEXT))
                .addColumn(new ColumnBuilder("Qty",DataType.LONG)).addColumn(new ColumnBuilder("Cost",DataType.DOUBLE))
                .addColumn(new ColumnBuilder("Family",DataType.TEXT)).addColumn(new ColumnBuilder("GroupId",DataType.LONG)).toTable(db);
            a.addRow("Amber",2,2.5,"shared",1);a.addRow("Blue",3,5.0,"shared",1);a.addRow("Grey",1,9.0,"shared",1);
            Table b=new TableBuilder("Tags").addColumn(new ColumnBuilder("NumberId",DataType.LONG))
                .addColumn(new ColumnBuilder("Category",DataType.TEXT)).toTable(db);
            b.addRow(2,"Warm");
        }
        byte[] before=Files.readAllBytes(file);
        for(String name:"Q2 Q3 Q4 Q51 Q52 Q6 Q7 Q8 Q9 Files10 Files11 Methods".split(" ")){
            SwingUtilities.invokeAndWait(()->{try{run(name);}catch(Exception e){throw new RuntimeException(name,e);}});
        }
        check(Arrays.equals(before,Files.readAllBytes(file)),"original DB");
    }
}
