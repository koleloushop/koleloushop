import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

/** Charge le fichier .env sans dependance (les variables deja definies restent prioritaires). */
const file = resolve(process.cwd(), '.env');
if (existsSync(file)) process.loadEnvFile(file);
