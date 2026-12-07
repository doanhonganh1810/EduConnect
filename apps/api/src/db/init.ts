import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from './pool.js';
import { seed } from './seed.js';

const here = dirname(fileURLToPath(import.meta.url));
const schema = await readFile(resolve(here, 'schema.sql'), 'utf8');
await pool.query(schema);
await seed();
console.log('EduConnect database is ready.');
await pool.end();
