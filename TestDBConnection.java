import java.sql.Connection;

public class TestDBConnection {

    public static void main(String[] args) {

        try {
            Connection con = DatabaseConfig.getConnection();

            System.out.println("MySQL Connected Successfully!");

            con.close();

        } catch (Exception e) {

            System.out.println("Connection Failed!");
            e.printStackTrace();
        }
    }
}