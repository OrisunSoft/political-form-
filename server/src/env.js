import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

// Reads server/.env no matter which folder the server is started from.
// Values already set by the host (such as Hostinger) are kept.
dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });
