import bcrypt from 'bcryptjs';

export const ROLES = ['Admin', 'Storekeeper', 'Technician', 'Viewer'];

export const PERMISSIONS = [
  'dashboard:view',
  'equipment:view',
  'equipment:create',
  'equipment:update',
  'equipment:delete',
  'components:view',
  'components:create',
  'components:update',
  'components:delete',
  'labs:view',
  'labs:manage',
  'stock:view',
  'stock:manage',
  'borrowing:view',
  'borrowing:request',
  'borrowing:approve',
  'borrowing:issue',
  'borrowing:return',
  'maintenance:view',
  'maintenance:manage',
  'suppliers:view',
  'suppliers:manage',
  'reports:view',
  'reports:export',
  'settings:manage',
  'users:view',
  'users:manage',
  'activity:view',
];

export const ROLE_PERMISSIONS = {
  Admin: [...PERMISSIONS],
  Storekeeper: [
    'dashboard:view',
    'equipment:view',
    'equipment:create',
    'equipment:update',
    'components:view',
    'components:create',
    'components:update',
    'components:delete',
    'labs:view',
    'stock:view',
    'stock:manage',
    'borrowing:view',
    'borrowing:issue',
    'borrowing:return',
    'suppliers:view',
    'suppliers:manage',
    'reports:view',
    'reports:export',
  ],
  Technician: [
    'dashboard:view',
    'equipment:view',
    'components:view',
    'labs:view',
    'stock:view',
    'borrowing:view',
    'borrowing:request',
    'maintenance:view',
    'maintenance:manage',
    'settings:manage',
  ],
  Viewer: [
    'dashboard:view',
    'equipment:view',
    'components:view',
    'labs:view',
    'borrowing:view',
    'borrowing:request',
  ],
};

const SCHEMA_STATEMENTS = {
  mysql: [
    `CREATE TABLE IF NOT EXISTS roles (
      id TINYINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(50) NOT NULL UNIQUE
    )`,
    `CREATE TABLE IF NOT EXISTS permissions (
      id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
      code VARCHAR(80) NOT NULL UNIQUE,
      description VARCHAR(255) NULL
    )`,
    `CREATE TABLE IF NOT EXISTS role_permissions (
      role_id TINYINT UNSIGNED NOT NULL,
      permission_id INT UNSIGNED NOT NULL,
      PRIMARY KEY (role_id, permission_id),
      FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
      FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS labs (
      id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(120) NOT NULL UNIQUE,
      code VARCHAR(40) NOT NULL UNIQUE,
      location VARCHAR(160) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS users (
      id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
      full_name VARCHAR(120) NOT NULL,
      email VARCHAR(160) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      role_id TINYINT UNSIGNED NOT NULL,
      lab_id INT UNSIGNED NULL,
      status ENUM('active', 'suspended', 'inactive') NOT NULL DEFAULT 'active',
      last_login DATETIME NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (role_id) REFERENCES roles(id),
      FOREIGN KEY (lab_id) REFERENCES labs(id) ON DELETE SET NULL
    )`,
    `CREATE TABLE IF NOT EXISTS equipment (
      id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
      asset_code VARCHAR(60) NOT NULL UNIQUE,
      name VARCHAR(160) NOT NULL,
      category VARCHAR(80) NULL,
      lab_id INT UNSIGNED NULL,
      quantity INT NOT NULL DEFAULT 1,
      available_qty INT NOT NULL DEFAULT 1,
      status ENUM('available', 'under_maintenance', 'damaged', 'retired') NOT NULL DEFAULT 'available',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (lab_id) REFERENCES labs(id) ON DELETE SET NULL
    )`,
    `CREATE TABLE IF NOT EXISTS components (
      id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
      part_code VARCHAR(60) NOT NULL UNIQUE,
      name VARCHAR(160) NOT NULL,
      type VARCHAR(80) NOT NULL,
      lab_id INT UNSIGNED NULL,
      quantity INT NOT NULL DEFAULT 0,
      min_quantity INT NOT NULL DEFAULT 10,
      unit VARCHAR(30) NOT NULL DEFAULT 'pcs',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (lab_id) REFERENCES labs(id) ON DELETE SET NULL
    )`,
    `CREATE TABLE IF NOT EXISTS borrowings (
      id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
      equipment_id INT UNSIGNED NOT NULL,
      borrower_id INT UNSIGNED NOT NULL,
      quantity INT NOT NULL DEFAULT 1,
      due_date DATETIME NOT NULL,
      purpose VARCHAR(255) NULL,
      status ENUM('pending', 'approved', 'rejected', 'issued', 'returned') NOT NULL DEFAULT 'pending',
      approved_by INT UNSIGNED NULL,
      issued_by INT UNSIGNED NULL,
      returned_at DATETIME NULL,
      return_condition VARCHAR(80) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (equipment_id) REFERENCES equipment(id) ON DELETE CASCADE,
      FOREIGN KEY (borrower_id) REFERENCES users(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS stock_logs (
      id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
      component_id INT UNSIGNED NOT NULL,
      user_id INT UNSIGNED NOT NULL,
      action ENUM('IN', 'OUT') NOT NULL,
      quantity INT NOT NULL,
      notes VARCHAR(255) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (component_id) REFERENCES components(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS maintenance_records (
      id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
      equipment_id INT UNSIGNED NOT NULL,
      technician_id INT UNSIGNED NOT NULL,
      type ENUM('repair', 'calibration', 'inspection') NOT NULL DEFAULT 'repair',
      status ENUM('pending', 'in_progress', 'completed') NOT NULL DEFAULT 'in_progress',
      notes TEXT NULL,
      performed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (equipment_id) REFERENCES equipment(id) ON DELETE CASCADE,
      FOREIGN KEY (technician_id) REFERENCES users(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS suppliers (
      id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(150) NOT NULL,
      contact_person VARCHAR(120) NULL,
      email VARCHAR(160) NULL,
      phone VARCHAR(60) NULL,
      address VARCHAR(255) NULL,
      category VARCHAR(100) NULL,
      notes TEXT NULL,
      status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS system_settings (
      id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
      setting_key VARCHAR(80) NOT NULL UNIQUE,
      setting_value VARCHAR(255) NOT NULL,
      updated_by INT UNSIGNED NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
    )`,
    `CREATE TABLE IF NOT EXISTS activity_logs (
      id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
      user_id INT UNSIGNED NULL,
      action VARCHAR(80) NOT NULL,
      entity_type VARCHAR(60) NOT NULL,
      entity_id INT UNSIGNED NULL,
      details VARCHAR(255) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    )`,
  ],
  sqlite: [
    `PRAGMA foreign_keys = ON`,
    `CREATE TABLE IF NOT EXISTS roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE
    )`,
    `CREATE TABLE IF NOT EXISTS permissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      description TEXT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS role_permissions (
      role_id INTEGER NOT NULL,
      permission_id INTEGER NOT NULL,
      PRIMARY KEY (role_id, permission_id),
      FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
      FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS labs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      code TEXT NOT NULL UNIQUE,
      location TEXT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role_id INTEGER NOT NULL,
      lab_id INTEGER NULL,
      status TEXT NOT NULL DEFAULT 'active',
      last_login TEXT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (role_id) REFERENCES roles(id),
      FOREIGN KEY (lab_id) REFERENCES labs(id) ON DELETE SET NULL
    )`,
    `CREATE TABLE IF NOT EXISTS equipment (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      asset_code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      category TEXT NULL,
      lab_id INTEGER NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      available_qty INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'available',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (lab_id) REFERENCES labs(id) ON DELETE SET NULL
    )`,
    `CREATE TABLE IF NOT EXISTS components (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      part_code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      lab_id INTEGER NULL,
      quantity INTEGER NOT NULL DEFAULT 0,
      min_quantity INTEGER NOT NULL DEFAULT 10,
      unit TEXT NOT NULL DEFAULT 'pcs',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (lab_id) REFERENCES labs(id) ON DELETE SET NULL
    )`,
    `CREATE TABLE IF NOT EXISTS borrowings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      equipment_id INTEGER NOT NULL,
      borrower_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      due_date TEXT NOT NULL,
      purpose TEXT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      approved_by INTEGER NULL,
      issued_by INTEGER NULL,
      returned_at TEXT NULL,
      return_condition TEXT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (equipment_id) REFERENCES equipment(id) ON DELETE CASCADE,
      FOREIGN KEY (borrower_id) REFERENCES users(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS stock_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      component_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      action TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      notes TEXT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (component_id) REFERENCES components(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS maintenance_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      equipment_id INTEGER NOT NULL,
      technician_id INTEGER NOT NULL,
      type TEXT NOT NULL DEFAULT 'repair',
      status TEXT NOT NULL DEFAULT 'in_progress',
      notes TEXT NULL,
      performed_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (equipment_id) REFERENCES equipment(id) ON DELETE CASCADE,
      FOREIGN KEY (technician_id) REFERENCES users(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS suppliers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      contact_person TEXT NULL,
      email TEXT NULL,
      phone TEXT NULL,
      address TEXT NULL,
      category TEXT NULL,
      notes TEXT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS system_settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      setting_key TEXT NOT NULL UNIQUE,
      setting_value TEXT NOT NULL,
      updated_by INTEGER NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
    )`,
    `CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id INTEGER NULL,
      details TEXT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    )`,
  ],
};

export async function ensureSchema(queryFn, dialect) {
  for (const stmt of SCHEMA_STATEMENTS[dialect]) {
    await queryFn(stmt);
  }
}

export async function ensureRbacAndDefaults(queryFn, dialect) {
  const ignoreKeyword = dialect === 'sqlite' ? 'INSERT OR IGNORE' : 'INSERT IGNORE';

  for (const role of ROLES) {
    await queryFn(`${ignoreKeyword} INTO roles (name) VALUES (?)`, [role]);
  }
  for (const code of PERMISSIONS) {
    await queryFn(`${ignoreKeyword} INTO permissions (code) VALUES (?)`, [code]);
  }

  const roleRows = await queryFn('SELECT id, name FROM roles');
  const permRows = await queryFn('SELECT id, code FROM permissions');
  const roleMap = Object.fromEntries(roleRows.map((r) => [r.name, r.id]));
  const permMap = Object.fromEntries(permRows.map((p) => [p.code, p.id]));

  for (const [roleName, codes] of Object.entries(ROLE_PERMISSIONS)) {
    const roleId = roleMap[roleName];
    for (const code of codes) {
      const permId = permMap[code];
      if (roleId && permId) {
        await queryFn(
          `${ignoreKeyword} INTO role_permissions (role_id, permission_id) VALUES (?, ?)`,
          [roleId, permId]
        );
      }
    }
  }

  const labsSeed = [
    { name: 'Electronics & Instrumentation Lab', code: 'LAB-ELC', location: 'JIT Block A, Room 102' },
    { name: 'Power & Machines Lab', code: 'LAB-PWR', location: 'JIT Block B, Room 105' },
    { name: 'Embedded Systems & Robotics Lab', code: 'LAB-EMB', location: 'JU-IIC Building, Room 201' },
    { name: 'Computer Engineering Lab', code: 'LAB-CMP', location: 'JIT Block C, Room 304' },
    { name: 'Control & Automation Lab', code: 'LAB-CTL', location: 'JIT Block A, Room 204' },
    { name: 'Communications & RF Lab', code: 'LAB-COM', location: 'JIT Block B, Room 210' },
    { name: 'Microelectronics & VLSI Lab', code: 'LAB-MIC', location: 'JU-IIC Building, Room 108' },
    { name: 'Signal Processing & Measurements Lab', code: 'LAB-SIG', location: 'JIT Block D, Room 112' },
  ];
  for (const lab of labsSeed) {
    await queryFn(`${ignoreKeyword} INTO labs (name, code, location) VALUES (?, ?, ?)`, [
      lab.name,
      lab.code,
      lab.location,
    ]);
  }

  const defaultSettings = [
    ['institution_name', 'Jimma University'],
    ['department_name', 'Electrical & Computer Engineering'],
    ['system_version', 'v1.0.0 (JU-IIC)'],
    ['default_borrow_days', '7'],
    ['low_stock_alert_enabled', 'true'],
  ];
  for (const [key, val] of defaultSettings) {
    await queryFn(
      `${ignoreKeyword} INTO system_settings (setting_key, setting_value) VALUES (?, ?)`,
      [key, val]
    );
  }

  const [{ count: supCount }] = await queryFn('SELECT COUNT(*) AS count FROM suppliers');
  if (Number(supCount) === 0) {
    const suppliersSeed = [
      ['Addis Lab Instruments PLC', 'Mulugeta Bekele', 'sales@addislabs.et', '+251-11-555-0101', 'Bole, Addis Ababa', 'Test Instruments', 'Primary oscilloscope and multimeter vendor', 'active'],
      ['Jimma Electronics Supply', 'Tigist Haile', 'info@jimmaelectronics.et', '+251-47-111-0244', 'Jimma Town, Merkato', 'Electronic Components', 'Resistors, capacitors, inductors, and prototyping boards', 'active'],
    ];
    for (const row of suppliersSeed) {
      await queryFn(
        `INSERT INTO suppliers (name, contact_person, email, phone, address, category, notes, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        row
      );
    }
  }
}

export async function seedRecords(queryFn, dialect) {
  const ignoreKeyword = dialect === 'sqlite' ? 'INSERT OR IGNORE' : 'INSERT IGNORE';
  await ensureRbacAndDefaults(queryFn, dialect);

  const roleRows = await queryFn('SELECT id, name FROM roles');
  const labRows = await queryFn('SELECT id, code FROM labs');
  const roleMap = Object.fromEntries(roleRows.map((r) => [r.name, r.id]));
  const labMap = Object.fromEntries(labRows.map((l) => [l.code, l.id]));

  const adminHash = await bcrypt.hash('Admin@123', 12);
  const defaultHash = await bcrypt.hash('password123', 12);

  const seedUsers = [
    { full_name: 'System Admin', email: 'admin@lab.local', hash: adminHash, role: 'Admin', lab: 'LAB-ELC' },
    { full_name: 'Abebe Kebede', email: 'abebe@lab.edu', hash: defaultHash, role: 'Admin', lab: 'LAB-ELC' },
    { full_name: 'Sara Tesfaye', email: 'sara@lab.edu', hash: defaultHash, role: 'Storekeeper', lab: 'LAB-ELC' },
    { full_name: 'Daniel Mekonnen', email: 'daniel@lab.edu', hash: defaultHash, role: 'Technician', lab: 'LAB-EMB' },
    { full_name: 'Hana Girma', email: 'hana@lab.edu', hash: defaultHash, role: 'Viewer', lab: 'LAB-CMP' },
  ];

  for (const u of seedUsers) {
    const upsertSql =
      dialect === 'sqlite'
        ? `INSERT INTO users (full_name, email, password_hash, role_id, lab_id, status)
           VALUES (?, ?, ?, ?, ?, 'active')
           ON CONFLICT(email) DO UPDATE SET
             full_name = excluded.full_name,
             password_hash = excluded.password_hash,
             role_id = excluded.role_id,
             lab_id = excluded.lab_id,
             status = 'active'`
        : `INSERT INTO users (full_name, email, password_hash, role_id, lab_id, status)
           VALUES (?, ?, ?, ?, ?, 'active')
           ON DUPLICATE KEY UPDATE
             full_name = VALUES(full_name),
             password_hash = VALUES(password_hash),
             role_id = VALUES(role_id),
             lab_id = VALUES(lab_id),
             status = 'active'`;

    await queryFn(upsertSql, [u.full_name, u.email, u.hash, roleMap[u.role], labMap[u.lab] ?? null]);
  }

  const [{ count: eqCount }] = await queryFn('SELECT COUNT(*) AS count FROM equipment');
  if (Number(eqCount) === 0) {
    const eqSeed = [
      ['EQ-0001', 'Digital Oscilloscope 100MHz', 'Test Instrument', labMap['LAB-ELC'], 6, 5, 'available'],
      ['EQ-0002', 'Function Generator 25MHz', 'Test Instrument', labMap['LAB-ELC'], 4, 4, 'available'],
      ['EQ-0003', 'Three-Phase Induction Motor', 'Machine', labMap['LAB-PWR'], 3, 3, 'available'],
      ['EQ-0004', 'PLC Trainer S7-1200', 'Trainer', labMap['LAB-EMB'], 5, 4, 'available'],
      ['EQ-0005', 'DC Bench Power Supply 30V', 'Power', labMap['LAB-ELC'], 8, 8, 'available'],
      ['EQ-0006', 'Transformer Trainer Kit', 'Trainer', labMap['LAB-PWR'], 2, 1, 'under_maintenance'],
      ['EQ-0007', 'Fluke Digital Multimeter', 'Test Instrument', labMap['LAB-ELC'], 10, 9, 'damaged'],
    ];
    for (const row of eqSeed) {
      await queryFn(
        `${ignoreKeyword} INTO equipment (asset_code, name, category, lab_id, quantity, available_qty, status) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        row
      );
    }
  }

  const [{ count: compCount }] = await queryFn('SELECT COUNT(*) AS count FROM components');
  if (Number(compCount) === 0) {
    const compSeed = [
      ['CP-1001', 'Resistor 10k Ohm (1/4W)', 'Passive', labMap['LAB-ELC'], 450, 100, 'pcs'],
      ['CP-1002', 'Electrolytic Capacitor 100uF', 'Passive', labMap['LAB-ELC'], 45, 100, 'pcs'],
      ['CP-1003', 'Arduino Uno R3 Board', 'Microcontroller', labMap['LAB-EMB'], 18, 10, 'pcs'],
      ['CP-1004', 'ESP32 Wi-Fi DevKit', 'Microcontroller', labMap['LAB-EMB'], 6, 15, 'pcs'],
      ['CP-1005', 'NE555 Timer IC', 'Active', labMap['LAB-ELC'], 85, 30, 'pcs'],
      ['CP-1006', 'Breadboard 830 Points', 'Prototyping', labMap['LAB-CMP'], 12, 20, 'pcs'],
    ];
    for (const row of compSeed) {
      await queryFn(
        `${ignoreKeyword} INTO components (part_code, name, type, lab_id, quantity, min_quantity, unit) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        row
      );
    }
  }
}
