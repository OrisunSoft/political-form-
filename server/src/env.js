import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

// Reads server/.env no matter which folder the server is started from.
// Values already set by the host (such as Hostinger) are kept.
dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

// Names, never values, of the settings that are still missing
export function missingSettings() {
  const missing = ['ADMIN_PASSWORD', 'JWT_SECRET'].filter((name) => !process.env[name]);
  if (!process.env.DATABASE_URL && !process.env.DB_HOST) missing.unshift('DATABASE_URL (or DB_HOST, DB_USER, DB_PASSWORD, DB_NAME)');
  return missing;
}
