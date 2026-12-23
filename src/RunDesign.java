import java.io.*;
import java.net.*;
import java.nio.file.*;
import java.util.*;
import java.util.jar.*;
import javax.tools.*;

class RunDesign {
    public static void main(String[] args) throws Exception {
        List<String> lines = Files.readAllLines(Paths.get("_source.map"));
        List<URL> urls = new ArrayList<>();
        List<String> cp = new ArrayList<>();
        cp.add(".");
        urls.add(new File(".").toURI().toURL());
        for (int i=1; i<args.length; i++) {
            try (JarFile jar = new JarFile(args[i])) {
                if (jar.getManifest()==null || jar.getManifest().getMainAttributes().getValue("Class-Path")!=null)
                    throw new IOException("JAR manifest 缺少或含額外 Class-Path: "+args[i]);
            }
            urls.add(new File(args[i]).toURI().toURL());
            cp.add(args[i]);
        }
        JavaCompiler compiler = ToolProvider.getSystemJavaCompiler();
        if (compiler==null) throw new IOException("需要完整 JDK");
        try (StandardJavaFileManager fm=compiler.getStandardFileManager(null,null,null)) {
            List<String> options=Arrays.asList("--release","8","-proc:none","-encoding","UTF-8","-classpath",String.join(File.pathSeparator,cp));
            boolean ok=compiler.getTask(null,fm,d->{
                int i=(int)d.getLineNumber()-1;
                System.err.println((i>=0 && i<lines.size()?lines.get(i):"")+" "+d);
            },options,null,fm.getJavaFileObjects(args[0]+".java")).call();
            if (!ok) throw new IOException("編譯失敗");
        }
        System.out.println("測試目錄 "+new File(".").getCanonicalPath());
        URLClassLoader loader=new URLClassLoader(urls.toArray(new URL[0]),ClassLoader.getPlatformClassLoader());
        Thread.currentThread().setContextClassLoader(loader);
        if (Boolean.getBoolean("swing.inspect")) {
            Class<?> helper=Class.forName("AccessInfo",true,loader);
            Path file=Paths.get(System.getProperty("swing.sample")).toAbsolutePath();
            try (java.sql.Connection db=(java.sql.Connection)helper.getMethod("connect",Path.class).invoke(null,file);
                 java.io.BufferedWriter out=Files.newBufferedWriter(Paths.get("_schema.tsv"))) {
                db.setReadOnly(true);
                java.sql.DatabaseMetaData meta=db.getMetaData();
                try (java.sql.ResultSet tables=meta.getTables(null,null,"%",new String[]{"TABLE"})) {
                    while(tables.next()){
                        String table=tables.getString("TABLE_NAME");
                        try(java.sql.ResultSet cols=meta.getColumns(null,null,table,"%")){
                            while(cols.next()){
                                if(!table.equals(cols.getString("TABLE_NAME"))) continue;
                                String name=cols.getString("COLUMN_NAME");
                                if((table+name).matches(".*[\\t\\r\\n].*"))continue;
                                out.write(table+"\t"+name+"\t"+cols.getString("TYPE_NAME")+"\n");
                            }
                        }
                    }
                }
            }
            return;
        }

        Path values=Paths.get("_input.args");
        List<String> params=new ArrayList<>();
        if(Files.exists(values)){
            for(String s:Files.readAllLines(values)) params.add(new String(Base64.getDecoder().decode(s),java.nio.charset.StandardCharsets.UTF_8));
            Files.delete(values);
        }
        Class.forName(args[0],true,loader).getMethod("main",String[].class).invoke(null,(Object)params.toArray(new String[0]));
    }
}
