require('dotenv').config();
const bcrypt = require('bcryptjs');
const sequelize = require('./database');

const User = require('./models/User')(sequelize);
const Equipment = require('./models/Equipment')(sequelize);
const Component = require('./models/Component')(sequelize);
const Borrowing = require('./models/Borrowing')(sequelize);
const StockTransaction = require('./models/StockTransaction')(sequelize);
const ComponentRequest = require('./models/ComponentRequest')(sequelize);

async function seed() {
  try {
    await sequelize.authenticate();
    console.log('✅ Connected to MySQL');

    await sequelize.query('SET FOREIGN_KEY_CHECKS = 0');
    await sequelize.sync({ force: true });
    await sequelize.query('SET FOREIGN_KEY_CHECKS = 1');
    console.log('✅ Database reset');

    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash('password123', salt);
    
    await User.bulkCreate([
      { full_name: 'Admin', email: 'admin@lab.local', password: hash, role: 'Admin', phone: '+251911000000' },
      { full_name: 'Abebe Kebede', email: 'abebe@lab.edu', password: hash, role: 'Admin', phone: '+251911000001' },
      { full_name: 'Sara Tesfaye', email: 'sara@lab.edu', password: hash, role: 'Storekeeper', phone: '+251911000002' },
      { full_name: 'Daniel Mekonnen', email: 'daniel@lab.edu', password: hash, role: 'Technician', phone: '+251911000003' },
      { full_name: 'Hana Girma', email: 'hana@lab.edu', password: hash, role: 'Viewer', phone: '+251911000004' }
    ]);
    console.log('✅ 4 Users created');

    await Equipment.bulkCreate([
      { asset_tag: 'EQ-0001', equip_name: 'Digital Oscilloscope 100MHz', category: 'Test Instrument', lab_id: 1, supplier_id: 1, serial_no: 'OSC-2024-001', unit_price: 45000, status: 'available', qr_code: 'QR-EQ-0001' },
      { asset_tag: 'EQ-0002', equip_name: 'Function Generator', category: 'Test Instrument', lab_id: 1, supplier_id: 1, serial_no: 'FG-2024-012', unit_price: 18000, status: 'available', qr_code: 'QR-EQ-0002' },
      { asset_tag: 'EQ-0003', equip_name: 'Three-Phase Induction Motor', category: 'Machine', lab_id: 2, supplier_id: 2, serial_no: 'MOT-2023-007', unit_price: 65000, status: 'available', qr_code: 'QR-EQ-0003' },
      { asset_tag: 'EQ-0004', equip_name: 'Transformer Trainer Kit', category: 'Trainer', lab_id: 3, supplier_id: 2, serial_no: 'TRN-2023-003', unit_price: 120000, status: 'under_maintenance', qr_code: 'QR-EQ-0004' },
      { asset_tag: 'EQ-0005', equip_name: 'PLC Trainer S7-1200', category: 'Trainer', lab_id: 4, supplier_id: 3, serial_no: 'PLC-2024-021', unit_price: 95000, status: 'available', qr_code: 'QR-EQ-0005' },
      { asset_tag: 'EQ-0006', equip_name: 'Desktop PC Core i7', category: 'Computer', lab_id: 5, supplier_id: 1, serial_no: 'PC-2024-045', unit_price: 55000, status: 'available', qr_code: 'QR-EQ-0006' },
      { asset_tag: 'EQ-0007', equip_name: 'Multimeter Digital', category: 'Test Instrument', lab_id: 1, supplier_id: 1, serial_no: 'MM-2024-033', unit_price: 3500, status: 'damaged', qr_code: 'QR-EQ-0007' },
      { asset_tag: 'EQ-0008', equip_name: 'DC Power Supply 30V', category: 'Test Instrument', lab_id: 1, supplier_id: 1, serial_no: 'PS-2023-018', unit_price: 22000, status: 'available', qr_code: 'QR-EQ-0008' }
    ]);
    console.log('✅ 8 Equipment created');

    await Component.bulkCreate([
      { comp_name: 'Resistor 10kohm', category: 'Passive', unit: 'pcs', quantity: 500, min_threshold: 100, unit_price: 2.50, supplier_id: 4, lab_id: 1, qr_code: 'QR-CP-0001' },
      { comp_name: 'Capacitor 100uF', category: 'Passive', unit: 'pcs', quantity: 80, min_threshold: 100, unit_price: 5.00, supplier_id: 4, lab_id: 1, qr_code: 'QR-CP-0002' },
      { comp_name: 'LED Red 5mm', category: 'Opto', unit: 'pcs', quantity: 300, min_threshold: 50, unit_price: 1.50, supplier_id: 4, lab_id: 1, qr_code: 'QR-CP-0003' },
      { comp_name: 'Arduino Uno R3', category: 'Microcontroller', unit: 'pcs', quantity: 25, min_threshold: 10, unit_price: 1200, supplier_id: 1, lab_id: 4, qr_code: 'QR-CP-0004' },
      { comp_name: 'Diode 1N4007', category: 'Passive', unit: 'pcs', quantity: 600, min_threshold: 150, unit_price: 1.20, supplier_id: 4, lab_id: 1, qr_code: 'QR-CP-0009' },
      { comp_name: 'Transistor BC547', category: 'Active', unit: 'pcs', quantity: 350, min_threshold: 100, unit_price: 3.00, supplier_id: 4, lab_id: 1, qr_code: 'QR-CP-0010' },
      { comp_name: 'IC 555 Timer', category: 'Active', unit: 'pcs', quantity: 90, min_threshold: 30, unit_price: 8.00, supplier_id: 3, lab_id: 1, qr_code: 'QR-CP-0011' },
      { comp_name: 'Breadboard 830pt', category: 'Prototyping', unit: 'pcs', quantity: 60, min_threshold: 20, unit_price: 150, supplier_id: 1, lab_id: 1, qr_code: 'QR-CP-0007' }
    ]);
    console.log('✅ 8 Components created');

    console.log('🎉 Database seeded perfectly!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding Error:', err);
    process.exit(1);
  }
}

seed();
