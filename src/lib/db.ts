import fs from "node:fs";
import path from "node:path";

export interface DbRunMeta {
  last_row_id?: number;
  changes?: number;
}

export interface DbResult<T = Record<string, unknown>> {
  results: T[];
  success: boolean;
  meta: DbRunMeta;
}

export interface DbPreparedStatement {
  bind(...values: unknown[]): DbPreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<DbResult<T>>;
  run(): Promise<DbResult>;
}

export interface DbInterface {
  prepare(query: string): DbPreparedStatement;
  batch<T = Record<string, unknown>>(statements: DbPreparedStatement[]): Promise<DbResult<T>[]>;
  exec?(query: string): Promise<unknown>;
}

interface SqliteStatementSync {
  all(...params: unknown[]): Record<string, unknown>[];
  get(...params: unknown[]): Record<string, unknown> | undefined;
  run(...params: unknown[]): { lastInsertRowid: number | bigint; changes: number | bigint };
}

interface SqliteDatabaseSync {
  exec(sql: string): void;
  prepare(sql: string): SqliteStatementSync;
}

function toPlainRow<T>(row: Record<string, unknown>): T {
  const plain: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    plain[k] = typeof v === "bigint" ? Number(v) : v;
  }
  return plain as T;
}

function wrapSqliteDatabase(sqlite: SqliteDatabaseSync): DbInterface {
  const createPrepared = (query: string, boundValues: unknown[] = []): DbPreparedStatement => {
    return {
      bind(...values: unknown[]) {
        return createPrepared(query, values);
      },
      async first<T = Record<string, unknown>>(colName?: string): Promise<T | null> {
        const stmt = sqlite.prepare(query);
        const row = stmt.get(...boundValues);
        if (!row) return null;
        if (colName) {
          const val = row[colName];
          return ((typeof val === "bigint" ? Number(val) : val) as T) ?? null;
        }
        return toPlainRow<T>(row);
      },
      async all<T = Record<string, unknown>>(): Promise<DbResult<T>> {
        const stmt = sqlite.prepare(query);
        const results = stmt.all(...boundValues).map((row) => toPlainRow<T>(row));
        return { results, success: true, meta: {} };
      },
      async run(): Promise<DbResult> {
        const stmt = sqlite.prepare(query);
        const info = stmt.run(...boundValues);
        return {
          results: [],
          success: true,
          meta: {
            last_row_id: Number(info.lastInsertRowid),
            changes: Number(info.changes),
          },
        };
      },
    };
  };

  return {
    prepare(query: string) {
      return createPrepared(query);
    },
    async batch<T = Record<string, unknown>>(statements: DbPreparedStatement[]): Promise<DbResult<T>[]> {
      sqlite.exec("BEGIN IMMEDIATE");
      try {
        const results: DbResult<T>[] = [];
        for (const stmt of statements) {
          results.push((await stmt.run()) as DbResult<T>);
        }
        sqlite.exec("COMMIT");
        return results;
      } catch (err) {
        sqlite.exec("ROLLBACK");
        throw err;
      }
    },
    async exec(query: string) {
      sqlite.exec(query);
    },
  };
}

const globalForDb = globalThis as unknown as {
  __smartEmergencyDb?: DbInterface;
  __smartEmergencySeeded?: Promise<void>;
  __D1_DB__?: DbInterface;
};

function createLocalSqliteDb(): DbInterface {
  const sqliteModule = process.getBuiltinModule("node:sqlite") as
    | { DatabaseSync: new (path: string) => SqliteDatabaseSync }
    | undefined;

  if (!sqliteModule?.DatabaseSync) {
    throw new Error("Neither Cloudflare D1 binding nor Node.js node:sqlite is available.");
  }

  const dbPath = process.env.LOCAL_DB_PATH || path.join(process.cwd(), ".data", "smart_emergency_qr.db");
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const sqlite = new sqliteModule.DatabaseSync(dbPath);
  sqlite.exec("PRAGMA foreign_keys = ON;");
  sqlite.exec("PRAGMA journal_mode = WAL;");

  // Auto-apply migrations if core or inventory tables do not exist yet
  const tableCheck = sqlite
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'qr_inventory'")
    .get();

  if (!tableCheck) {
    const migrationsDir = path.join(process.cwd(), "migrations");
    if (fs.existsSync(migrationsDir)) {
      const files = fs
        .readdirSync(migrationsDir)
        .filter((f) => f.endsWith(".sql"))
        .sort();
      for (const file of files) {
        const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
        sqlite.exec(sql);
      }
    }
  }

  return wrapSqliteDatabase(sqlite);
}

export async function getDb(): Promise<DbInterface> {
  // 1. Check explicit global D1 binding (Cloudflare Workers / custom adapter)
  if (globalForDb.__D1_DB__) {
    return globalForDb.__D1_DB__;
  }

  // 2. Check OpenNext Cloudflare context if running on Cloudflare Workers
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const ctx = await getCloudflareContext({ async: true });
    const d1 = (ctx?.env as { DB?: DbInterface } | undefined)?.DB;
    if (d1 && typeof d1.prepare === "function") {
      return d1;
    }
  } catch {
    // Ignore when running outside Cloudflare Workers (e.g. local Node.js / build time)
  }

  // 3. Check process.env.DB fallback
  try {
    const cfEnv = (globalThis as unknown as { process?: { env?: { DB?: DbInterface } } }).process?.env;
    if (cfEnv?.DB && typeof cfEnv.DB.prepare === "function") {
      return cfEnv.DB;
    }
  } catch {
    // Ignore if unavailable
  }

  // 3. Fallback to cached local Node.js SQLite instance
  if (!globalForDb.__smartEmergencyDb) {
    globalForDb.__smartEmergencyDb = createLocalSqliteDb();
  }

  return globalForDb.__smartEmergencyDb;
}

export async function queryOne<T = Record<string, unknown>>(
  db: DbInterface,
  sql: string,
  params: unknown[] = []
): Promise<T | null> {
  return db.prepare(sql).bind(...params).first<T>();
}

export async function queryAll<T = Record<string, unknown>>(
  db: DbInterface,
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  const res = await db.prepare(sql).bind(...params).all<T>();
  return res.results ?? [];
}

export async function execute(
  db: DbInterface,
  sql: string,
  params: unknown[] = []
): Promise<DbRunMeta> {
  const res = await db.prepare(sql).bind(...params).run();
  return res.meta ?? {};
}
