import java.awt.event.*;
import javax.swing.*;
import java.lang.reflect.Method;

// Invoke the compiled bindings with real Swing controls, without constructing a JFrame.
public class LinkSmoke {
    static void bind(String name, Object... args) throws Exception {
        Class<?>[] types = new Class<?>[args.length];
        for (int i=0; i<types.length; i++) types[i] = args[i].getClass();
        Method method = LinkForm.class.getDeclaredMethod(name, types);
        method.setAccessible(true);
        method.invoke(null, args);
    }

    static void check(JLabel label, String text) {
        if (!text.equals(label.getText()) || label.getClientProperty("html") != null)
            throw new AssertionError("Expected plain text " + text);
    }

    static void exercise() throws Exception {
        JTextField entry = new JTextField();
        JLabel output = new JLabel();
        int before = entry.getKeyListeners().length;
        bind("bindKey_entry", entry, output);
        if (entry.getKeyListeners().length != before+1) throw new AssertionError("duplicate binding");
        for (String text : new String[]{"abc", "", "再次輸入", "x", "<html><b>literal</b>", ""}) {
            entry.setText(text);
            KeyEvent event = new KeyEvent(entry, KeyEvent.KEY_RELEASED, 0L, 0,
                KeyEvent.VK_A, KeyEvent.CHAR_UNDEFINED);
            for (KeyListener listener : entry.getKeyListeners()) listener.keyReleased(event);
            check(output,text);
        }
        bind("bindDocument_entry", entry, output);
        for (String text : new String[]{"paste", "another", ""}) {
            entry.setText(text);
            check(output,text);
        }
        JCheckBox box = new JCheckBox();
        bind("bindItem_box",box,entry,output);
        for (boolean selected : new boolean[]{true,false}) {
            entry.setText("item");
            output.setText("stale");
            box.setSelected(selected);
            check(output,"item");
        }
        System.out.println("PASS: keyReleased x6, document x3, item x2");
    }

    public static void main(String[] args) throws Exception {
        SwingUtilities.invokeAndWait(() -> {
            try { exercise(); }
            catch (Exception e) { throw new RuntimeException(e); }
        });
    }
}
