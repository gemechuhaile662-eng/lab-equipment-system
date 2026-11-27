import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
dotenv.config();

(async () => {
  try {
    console.log("1. Trying to connect to MySQL...");
    const pool = mysql.createPool({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASS,
      database: process.env.DB_NAME,
    });

    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', ['admin@lab.local']);
    
    if (rows.length === 0) {
      console.log("❌ FAILED: The admin user is NOT in the database. Run your SQL script again.");
      process.exit(1);
    }

    console.log("✅ 2. Found the admin user in the database!");
    
    const user = rows[0];
    console.log("3. The stored password hash is:", user.password_hash);
    
    const isMatch = await bcrypt.compare('Admin@123', user.password_hash);
    if (isMatch) {
      console.log("✅ 4. Password 'Admin@123' MATCHES perfectly!");
    } else {
      console.log("❌ 4. Password does NOT match. The hash in the database is wrong.");
    }
    
    await pool.end();
  } catch (error) {
    console.error("❌ DATABASE ERROR:", error.message);
  }
})();