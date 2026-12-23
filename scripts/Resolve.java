import java.util.*;
import java.util.stream.*;
import javax.lang.model.element.*;
import javax.tools.*;
import com.sun.source.tree.*;
import com.sun.source.util.*;

// Resolve the actual overload from OpenJDK's Java SE 8 signature archive.
public class Resolve {
    public static void main(String[] args) throws Exception {
        JavaCompiler javac=ToolProvider.getSystemJavaCompiler();
        try(StandardJavaFileManager fm=javac.getStandardFileManager(null,Locale.ROOT,null)){
            JavacTask task=(JavacTask)javac.getTask(null,fm,null,
                List.of("--release","8","-proc:none","-encoding","UTF-8","-Xlint:-options"),null,
                fm.getJavaFileObjects(args[0]));
            CompilationUnitTree unit=task.parse().iterator().next();
            task.analyze();
            Trees trees=Trees.instance(task);
            for(Tree decl:unit.getTypeDecls()){
                ClassTree cls=(ClassTree)decl;
                for(Tree member:cls.getMembers()){
                    if(!(member instanceof MethodTree m)||!m.getName().toString().startsWith("sample")) continue;
                    var body=m.getBody().getStatements();
                    Tree last=body.get(body.size()-1);
                    Tree call=((ExpressionStatementTree)last).getExpression();
                    var tp=TreePath.getPath(unit,call);
                    ExecutableElement e=(ExecutableElement)trees.getElement(tp);
                    String owner=e.getEnclosingElement().toString();
                    boolean ctor=e.getKind()==ElementKind.CONSTRUCTOR;
                    String name=ctor?"new":e.getSimpleName().toString();
                    String params=e.getParameters().stream().map(p->p.asType().toString()).collect(Collectors.joining(", "));
                    if(e.isVarArgs())params=params.replaceFirst("\\[\\]$","...");
                    String method=ctor?"建構子":e.getModifiers().contains(Modifier.STATIC)?"靜態":"實例";
                    System.out.println(String.join("\t",owner,name,method,params,trees.getTypeMirror(tp).toString(),e.getThrownTypes().toString()));
                }
            }
        }
    }
}
