import java.io.*;
import java.lang.reflect.*;
import javax.swing.*;
import java.awt.event.*;
import java.nio.file.*;
import java.util.*;
import com.healthmarketscience.jackcess.*;

public class ScenarioSmoke {
    static void check(boolean ok, String message) {
        if (!ok) throw new AssertionError(message);
    }
    static void run(int id,String input,String expected) throws Exception {
        Class<?> c=Class.forName("Sample"+id);
        JTextField entry=new JTextField(input);
        JButton go=new JButton();
        JComponent result=(JComponent)c.getDeclaredField("result").getType().newInstance();
        JComboBox<String> choice=new JComboBox<>(new String[]{"Amber","Blue"});
        JButton digit=new JButton("4");
        Object state=null;
        for(Method m:c.getDeclaredMethods()){
        if(!m.getName().startsWith("bind"))continue;
        Object[] args=new Object[m.getParameterCount()];
        int i=0;
        for(Parameter p:m.getParameters()){
            switch(p.getName()){
                case "entry":args[i]=entry;break;
                case "go":args[i]=go;break;
                case "digit":args[i]=digit;break;
                case "choice":args[i]=choice;break;
                case "include":args[i]=new JCheckBox("include",true);break;
                case "operand":args[i]=new JTextField("2");break;
                case "result":args[i]=result;break;
                default:
                    Constructor<?> constructor=p.getType().getDeclaredConstructor();
                    constructor.setAccessible(true);
                    if(state==null)state=constructor.newInstance();args[i]=state;
            }
            i++;
        }
        m.setAccessible(true);
        m.invoke(null,args);
        }
        if(id==5){digit.doClick(0);check("4".equals(entry.getText()),"digit");}
        if(id==19) choice.setSelectedItem("Blue");
        else if (id==8||id==10||id==23) {
            KeyEvent e=new KeyEvent(entry,KeyEvent.KEY_RELEASED,123,0,KeyEvent.VK_A,'a');
            for(KeyListener listener:entry.getKeyListeners())listener.keyReleased(e);
        } else {go.doClick(0);if(id==5)go.doClick(0);
            if(id==15){check("red".equals(((JLabel)result).getText()),"first");go.doClick(0);}}
        String actual;
        if(result instanceof JTable){
            JTable table=(JTable)result;
            actual=""+table.getRowCount();
            if(id==18)check(table.getColumnCount()==2 && table.getValueAt(0,1) instanceof Number,"typed result");
            if(id==22)check("Amber".equals(table.getValueAt(0,0)),"order");
        } else if(result instanceof JComboBox)actual=""+((JComboBox<?>)result).getItemAt(0);
        else if(result instanceof JList)actual=""+((JList<?>)result).getModel().getSize();
        else actual=((JLabel)result).getText();
        check(actual.matches(expected),id+" expected "+expected+" got "+actual);
        System.out.println("PASS "+id+" "+actual);
    }
    public static void main(String[] args) throws Exception {
        Path file=Paths.get("資料 sample.accdb");
        try(Database db=DatabaseBuilder.create(Database.FileFormat.V2010,file.toFile())){
            Table items=new TableBuilder("Items")
                .addColumn(new ColumnBuilder("Name",DataType.TEXT))
                .addColumn(new ColumnBuilder("Qty",DataType.LONG)).toTable(db);
            items.addRow("Blue",1);items.addRow("Amber",2);items.addRow("Blue",3);
        }
        byte[] before=Files.readAllBytes(file);
        Files.write(Paths.get("追加 file.txt"),"first".getBytes("UTF-8"));
        String[][] cases={{"5","7"},{"5","3"},{"12345678901234567890","24691357802469135780"},{"1.5","0.75"},{"","8"},
            {"魚","User:魚"},{"90","22.50"},{"5","2"},{"22","high"},{"x40+1","5"},{"!","first!"},{"b,b,a","ab|ba"},{"1","0win|1draw|2lose"},
            {"12","48"},{"red,green","green"},{"8","25.0"},{" a:b ","a-b"},
            {"","3"},{"Blue","2"},{"A%","Amber"},{"B%","2"},{"","2"},{"A%","Amber"},{"n/a",""},{"x' OR '1'='1","0"},
            {"x4s5","45"},{"d,c,a","a/c/d"},{"a,a,b","2"}};
        for(int i=0;i<cases.length;i++){
            final int id=i+1;
            SwingUtilities.invokeAndWait(()->{
                try{run(id,cases[id-1][0],cases[id-1][1]);}
                catch(Exception e){throw new RuntimeException("case "+id,e);}
            });
        }
        check(Arrays.equals(before,Files.readAllBytes(file)),"Access file changed");
    }
}
