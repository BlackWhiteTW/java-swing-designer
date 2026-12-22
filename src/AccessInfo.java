import java.io.*;
import java.nio.file.*;
import java.sql.*;
import com.healthmarketscience.jackcess.Database;
import com.healthmarketscience.jackcess.DatabaseBuilder;
import net.ucanaccess.jdbc.JackcessOpenerInterface;

// Java 8, UCanAccess 3.0.3.1. Only inspect a trusted, local, standalone file.
public class AccessInfo implements JackcessOpenerInterface {
    @Override public Database open(File file, String password) throws IOException {
        Database db = new DatabaseBuilder(file).setReadOnly(true).open();
        db.setLinkResolver((source, link) -> { throw new IOException("不支援外部連結表"); });
        return db;
    }

    public static Connection connect(Path file) throws SQLException {
        String url = "jdbc:ucanaccess://" + file.toAbsolutePath().normalize()
                   + ";jackcessOpener=AccessInfo;immediatelyReleaseResources=true";
        return DriverManager.getConnection(url);
    }

    public static void main(String[] args) throws Exception {
        if (args.length != 1) throw new IllegalArgumentException("請指定一個本機 Access 檔");
        Path file = Paths.get(args[0]).toAbsolutePath().normalize();
        String name = file.toString();
        if (name.startsWith("\\\\") || name.contains(";") || !name.matches("(?i).+\\.(mdb|accdb)")
                || !Files.isRegularFile(file, LinkOption.NOFOLLOW_LINKS)) {
            throw new IOException("請確認本機檔案路徑及副檔名");
        }
        Class.forName("net.ucanaccess.jdbc.UcanaccessDriver");
        // Reject linked tables before the JDBC driver imports its in-memory mirror.
        try (Database db = new AccessInfo().open(file.toFile(), null)) {
            for (String table : db.getTableNames()) db.getTable(table);
        }
        try (Connection con = connect(file)) {
            DatabaseMetaData md = con.getMetaData();
            System.out.println("連線成功");
            try (ResultSet tables = md.getTables(null, null, "%", new String[]{"TABLE"})) {
                while (tables.next()) {
                    String table = tables.getString("TABLE_NAME");
                    System.out.println(table);
                    try (ResultSet cols = md.getColumns(null, null, table, "%")) {
                        while (cols.next()) {
                            if (table.equals(cols.getString("TABLE_NAME")))
                                System.out.println("  " + cols.getString("COLUMN_NAME") +
                                        "  " + cols.getString("TYPE_NAME"));
                        }
                    }
                }
            }
        }
    }
}
