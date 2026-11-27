require('dotenv').config();
const bcrypt = require('bcryptjs');
const sequelize = require('./database');
const User = require('./models/User')(sequelize);

async function resetAdmin() {
  try {
    await sequelize.authenticate();
    
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash('password123', salt);
    
    // Ensure admin accounts
    const admins = [
      { full_name: 'Admin', email: 'admin@lab.local', password: hash, role: 'Admin', phone: '+251911000000' },
      { full_name: 'Abebe Kebede', email: 'abebe@lab.edu', password: hash, role: 'Admin', phone: '+251911000001' }
    ];

    for (const adm of admins) {
      let u = await User.findOne({ where: { email: adm.email } });
      if (u) {
        u.password = hash;
        u.role = 'Admin';
        await u.save();
        console.log(`✅ Admin password reset for ${adm.email}: password123`);
      } else {
        await User.create(adm);
        console.log(`✅ Admin account created for ${adm.email}: password123`);
      }
    }
  } catch (err) {
    console.error(err);
  }
  process.exit();
}
resetAdmin();