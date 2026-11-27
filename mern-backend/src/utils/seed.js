import { reseedDb, closeDb } from '../config/db.js';

export async function seedDatabase() {
  const dbMode = await reseedDb();
  console.log(`Database (${dbMode}) schema verified and seeded successfully.`);
  console.log('Admin credentials: admin@lab.local / Admin@123 (and abebe@lab.edu / password123)');
  await closeDb();
}

const isMain = process.argv[1] && import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`;
if (isMain) {
  seedDatabase().catch((err) => {
    console.error('Seed error:', err.message);
    process.exit(1);
  });
}
