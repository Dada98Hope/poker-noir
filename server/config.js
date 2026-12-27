import { fileURLToPath } from 'node:url';

export const PORT = Number(process.env.PORT) || 3000;
export const DB_PATH = process.env.DB_PATH || fileURLToPath(new URL('../data/poker-noir.db', import.meta.url));
export const TRUST_PROXY = process.env.TRUST_PROXY === '1';
