import { Pool } from 'pg';
import { getRequiredEnv } from './security';

const pool = new Pool({
  host: getRequiredEnv('DB_HOST', 'postgres'),
  port: parseInt(getRequiredEnv('DB_PORT', '5432'), 10),
  database: getRequiredEnv('DB_NAME', 'unbabel'),
  user: getRequiredEnv('DB_USER', 'postgres'),
  password: getRequiredEnv('DB_PASSWORD', 'password')
});

export default pool; 
