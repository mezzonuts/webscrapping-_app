import dotenv from 'dotenv';
import { Pool, QueryResult, QueryResultRow } from 'pg';

dotenv.config();

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: parseInt(process.env.DB_PORT || '5432'),
});

// Add TypeScript interface for the database client
interface DatabaseClient {
  query: <T extends QueryResultRow = any>(
    text: string, 
    params?: any[]
  ) => Promise<Omit<QueryResult<T>, 'rowCount'> & { rowCount: number }>;
  pool: Pool;
}

const db: DatabaseClient = {
  query: async (text, params) => {
    const result = await pool.query(text, params);
    return {
      ...result,
      rowCount: result.rowCount || 0
    };
  },
  pool
};

export default db;