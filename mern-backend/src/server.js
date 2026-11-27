import app from './app.js';
import { initDb } from './config/db.js';

const port = process.env.PORT || 4000;

await initDb();
app.listen(port, () => console.log('API listening on http://localhost:' + port));
