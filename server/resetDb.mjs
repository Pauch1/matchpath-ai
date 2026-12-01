import { existsSync, rmSync } from 'node:fs';
import path from 'node:path';

const dbFile = path.resolve(process.cwd(), '.local-data', 'matchpath-db.json');

if (existsSync(dbFile)) {
  rmSync(dbFile);
  console.log('Removed local database:', dbFile);
} else {
  console.log('Local database does not exist yet; it will be seeded on next server start.');
}
