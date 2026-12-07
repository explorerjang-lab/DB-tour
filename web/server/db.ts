import mysql from 'mysql2/promise';
import type { Pool, RowDataPacket } from 'mysql2/promise';

export interface TiDbConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
}

let cachedPool: Pool | null = null;
let cachedFingerprint = '';

function parsePort(raw: string | undefined): number {
  if (!raw || raw.trim() === '') {
    return 4000;
  }
  const parsed = Number(raw.trim());
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    return 4000;
  }
  return parsed;
}

export function getDbConfig(): TiDbConfig | null {
  const host = (process.env.TIDB_HOST ?? '').trim();
  const user = (process.env.TIDB_USER ?? '').trim();
  const password = process.env.TIDB_PASSWORD ?? '';
  const database = (process.env.TIDB_DATABASE ?? '').trim() || 'trip_compass';
  const port = parsePort(process.env.TIDB_PORT);

  if (!host || !user || !password) {
    return null;
  }

  return { host, port, user, password, database };
}

export function isDbConfigured(): boolean {
  return getDbConfig() !== null;
}

export function getPool(): Pool {
  const config = getDbConfig();
  if (!config) {
    throw new DbNotConfiguredError();
  }

  const fingerprint = `${config.host}:${config.port}/${config.database}/${config.user}`;
  if (cachedPool && cachedFingerprint === fingerprint) {
    return cachedPool;
  }

  if (cachedPool) {
    void cachedPool.end().catch(() => {});
  }

  // TiDB Cloud Starter Public endpoint requires verified TLS (rejectUnauthorized: true)
  cachedPool = mysql.createPool({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    database: config.database,
    waitForConnections: true,
    connectionLimit: 10,
    maxIdle: 5,
    idleTimeout: 60000,
    queueLimit: 0,
    connectTimeout: 10000,
    multipleStatements: false,
    ssl: {
      minVersion: 'TLSv1.2',
      rejectUnauthorized: true,
    },
  });
  cachedFingerprint = fingerprint;

  return cachedPool;
}

export async function executeReadQuery<T extends RowDataPacket>(
  sql: string,
  params: ReadonlyArray<string | number> = [],
): Promise<T[]> {
  const pool = getPool();
  const [rows] = await pool.execute<T[]>(sql, [...params]);
  return rows;
}

export class DbNotConfiguredError extends Error {
  constructor() {
    super('DB_NOT_CONFIGURED');
    this.name = 'DbNotConfiguredError';
  }
}

export async function closePool(): Promise<void> {
  if (cachedPool) {
    const poolToClose = cachedPool;
    cachedPool = null;
    cachedFingerprint = '';
    await poolToClose.end();
  }
}
