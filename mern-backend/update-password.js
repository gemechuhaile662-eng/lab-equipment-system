import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
dotenv.config();

(async () => {
  try {
    const pool = mysql.createPool({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASS,
      database: process.env.DB_NAME,
    });

    // Generate a brand new, correct hash for 'Admin@123'
    const hash = await bcrypt.hash('Admin@123', 12);
    
    // Update the database
    await pool.query(
      'UPDATE users SET password_hash = ? WHERE email = ?', 
      [hash, 'admin@lab.local']
    );
    
    console.log('✅ Password successfully updated in the database!');
    console.log('You can now log in with: Admin@123');
    
    await pool.end();
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
})();