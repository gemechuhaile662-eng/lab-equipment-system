import { seedDatabase } from './src/utils/seed.js';

seedDatabase().catch((err) => {
    console.error('Reset error:', err.message);
    process.exit(1);
});
