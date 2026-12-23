import java.nio.file.*;
import java.nio.charset.*;
import java.util.*;
import javax.swing.*;
import javax.sql.rowset.*;

public class RecipeSmoke {
    static void check(boolean ok) { if(!ok) throw new AssertionError(); }
    public static void main(String[] args) throws Exception {
        Path path=Paths.get("中文 測試.txt");
        check(Recipe37.tryRead(path).contains("找不到"));
        Files.write(path,Arrays.asList("\uFEFFpear","apple"),StandardCharsets.UTF_8);
        check(Recipe34.sortedLines(path).equals(Arrays.asList("apple","pear")));
        check(Recipe36.decode(path,false).get(0).equals("pear"));
        Files.write(path,Arrays.asList("文字"),Charset.forName("MS950"));
        check(Recipe36.decode(path,true).get(0).equals("文字"));
        ArrayList<String> rows=new ArrayList<>(Arrays.asList("",null," ","ok"));
        check(Recipe30.clean(rows)==3&&rows.equals(Arrays.asList("ok")));
        List<Recipe29.Product> products=Arrays.asList(new Recipe29.Product("C","2"),
            new Recipe29.Product("B","10"),new Recipe29.Product("A","10.00"));
        Recipe29.prices(products);
        check(products.get(0).name.equals("A")&&products.get(2).name.equals("C"));
        CachedRowSet rs=RowSetProvider.newFactory().createCachedRowSet();
        RowSetMetaDataImpl md=new RowSetMetaDataImpl();
        md.setColumnCount(2);
        md.setColumnType(1,java.sql.Types.VARCHAR);md.setColumnType(2,java.sql.Types.INTEGER);
        rs.setMetaData(md);rs.moveToInsertRow();rs.updateString(1,"X");rs.updateNull(2);
        rs.insertRow();rs.moveToCurrentRow();rs.beforeFirst();
        ArrayList<Object[]> result=Recipe39.readRows(rs);
        check(result.size()==1&&result.get(0)[0].equals("X")&&result.get(0)[1]==null);
        SwingUtilities.invokeAndWait(()->{
            try {
                JLabel label=new JLabel();
                Files.write(path,Arrays.asList("中文","<tag>&"),StandardCharsets.UTF_8);
                Recipe35.fileLines(path,label);
                check(label.getText().equals("<html>中文<br>&lt;tag&gt;&amp;</html>"));
                JTable table=new JTable();JComboBox<String> box=new JComboBox<>();JTextArea area=new JTextArea();
                Files.write(path,Arrays.asList("z,10","a,2"),StandardCharsets.UTF_8);
                Recipe38.load(path,table,box,area);
                check(table.getRowCount()==2&&box.getItemAt(0).equals("a")&&area.getText().equals("a 2\nz 10\n"));
                rs.beforeFirst();Recipe41.reload(box,rs);check(box.getItemCount()==1);
                CachedRowSet empty=RowSetProvider.newFactory().createCachedRowSet();empty.setMetaData(md);
                Recipe41.reload(box,empty);check(box.getItemCount()==0);empty.close();
                Map<String,String> details=new LinkedHashMap<>();
                JComboBox<String> items=new JComboBox<>();
                Runnable refresh=Recipe42.bind(items,label,details);
                rs.beforeFirst();rs.moveToInsertRow();rs.updateString(1,"Y");rs.updateInt(2,7);
                rs.insertRow();rs.moveToCurrentRow();rs.beforeFirst();
                Recipe42.load(rs,items,details,refresh);
                check(items.getItemCount()==2);
                items.setSelectedItem("Y");check(label.getText().equals("7"));
                items.setSelectedItem("X");check(label.getText().isEmpty());
                items.setSelectedItem("Y");check(label.getText().equals("7"));
                items.setSelectedIndex(-1);check(label.getText().isEmpty());
                try(CachedRowSet none=RowSetProvider.newFactory().createCachedRowSet()) {
                    none.setMetaData(md);
                    Recipe42.load(none,items,details,refresh);
                }
                check(details.isEmpty()&&items.getItemCount()==0&&label.getText().isEmpty());
                Recipe44.Binding binding=new Recipe44.Binding(box,label);
                binding.load(Arrays.asList("A","B"));check(label.getText().equals("A"));
                binding.load(Collections.emptyList());check(label.getText().isEmpty());
            } catch(Exception e) {throw new RuntimeException(e);}
        });
        rs.close();
    }
}
