import javax.swing.*;
import java.awt.event.*;
import java.lang.reflect.Method;

// Exercise the actual generated listeners on the EDT, without constructing a JFrame.
public class LogicSmoke {
    static void bind(String method, Object... components) throws Exception {
        Class<?>[] types = new Class<?>[components.length];
        for (int i=0; i<types.length; i++) types[i]=components[i].getClass();
        Method m=Class.forName("LogicForm").getDeclaredMethod(method,types);
        m.setAccessible(true);
        m.invoke(null,components);
    }

    static void release(JTextArea input, JLabel output, String value, String expected) {
        input.setText(value);
        KeyEvent event = new KeyEvent(input, KeyEvent.KEY_RELEASED, 0L, 0,
                KeyEvent.VK_BACK_SPACE, KeyEvent.CHAR_UNDEFINED);
        for (KeyListener listener : input.getKeyListeners()) listener.keyReleased(event);
        if (!expected.equals(output.getText()))
            throw new AssertionError(value + " produced " + output.getText() + ", expected " + expected);
    }

    static void exercise() throws Exception {
        JTextArea input = new JTextArea();
        JLabel output = new JLabel();
        JButton button = new JButton();
        bind("bindKey_entry",input,output);
        bind("bindAction_count",button,input,output);
        release(input,output,"","0");
        release(input,output,"   ","0");
        release(input,output,"abc","0");
        release(input,output,"6","6");
        release(input,output,"3 and 4","7");
        release(input,output,"10","1");
        release(input,output,"9_2","11");
        release(input,output,"9_","9");
        release(input,output,"","0");
        input.setText("AxBzZ12");
        button.doClick(0);
        if (!"3".equals(output.getText())) throw new AssertionError("expected three uppercase letters");
        input.setText("abc");
        button.doClick(0);
        if (!"0".equals(output.getText())) throw new AssertionError("count did not reset");
        System.out.println("PASS: keyReleased x9 and ActionListener x2 on Swing EDT");
    }
    public static void main(String[] args) throws Exception {
        SwingUtilities.invokeAndWait(() -> {
            try { exercise(); }
            catch (Exception e) { throw new RuntimeException(e); }
        });
    }
}
