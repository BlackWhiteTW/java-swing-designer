import javax.swing.*;
import java.awt.*;
import java.lang.reflect.Field;

public class Smoke {
    static <T> T field(JFrame frame, String name, Class<T> type) throws Exception {
        Field f = frame.getClass().getDeclaredField(name);
        f.setAccessible(true);
        return type.cast(f.get(frame));
    }
    static void check() throws Exception {
        Enrollment form = new Enrollment();
        EditorForm notes = new EditorForm();
        Records records = new Records();
        EscapeTest escape = new EscapeTest();
        assert form.getContentPane().getSize().equals(new Dimension(600, 360));
        JRadioButton a = field(form, "shift0", JRadioButton.class);
        JRadioButton b = field(form, "shift1", JRadioButton.class);
        a.doClick();
        b.doClick();
        assert !a.isSelected() && b.isSelected();
        assert a.getParent().getLayout() instanceof GridLayout;
        assert a.getWidth() == 257 && b.getX() == 263;
        assert field(form, "course", JComboBox.class).getItemCount() == 2;
        assert field(form, "submit", JButton.class).getActionListeners().length == 1;
        assert field(notes, "notes", JTextArea.class).getParent() instanceof JViewport;
        JTable table = field(records, "results", JTable.class);
        assert table.getColumnCount() == 3 && table.getRowCount() == 0;
        assert table.getColumnName(0).equals("學號");
        assert table.getTableHeader().getParent() instanceof JViewport;
        assert escape.getTitle().startsWith("中文 😀");
    }
    public static void main(String[] args) throws Exception {
        SwingUtilities.invokeAndWait(() -> {
            try { check(); }
            catch (Exception e) { throw new RuntimeException(e); }
            finally { for (Window w : Window.getWindows()) w.dispose(); }
        });
    }
}
