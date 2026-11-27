import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";

export function resolveDatabaseUrl(): string {
  return (
    process.env.DATABASE_URL?.trim() ||
    process.env.POSTGRES_URL?.trim() ||
    ""
  );
}

export function isBlobStorageConfigured(): boolean {
  return Boolean(
    process.env.BLOB_READ_WRITE_TOKEN?.trim() ||
      process.env.BLOB_STORE_ID?.trim(),
  );
}

export function isPersistentDatabaseConfigured(): boolean {
  return resolveDatabaseUrl() !== "" || isBlobStorageConfigured();
}

const globalForDb = globalThis as typeof globalThis & {
  __house78PgPool?: pg.Pool;
  __house78Pglite?: Promise<PGlite>;
};

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  const databaseUrl = resolveDatabaseUrl();
  if (databaseUrl !== "") {
    globalForDb.__house78PgPool ??= new pg.Pool({
      connectionString: databaseUrl,
      max: 5,
    });
    const result = await globalForDb.__house78PgPool.query(text, params);
    return result.rows as T[];
  }

  globalForDb.__house78Pglite ??= startLocal().catch((error: unknown) => {
    globalForDb.__house78Pglite = undefined;
    throw error;
  });
  const db = await globalForDb.__house78Pglite;
  const result = await db.query<T>(text, params);
  return result.rows;
}

async function startLocal(): Promise<PGlite> {
  const db = new PGlite();
  const migrationsDir = path.join(process.cwd(), "migrations");
  const files = (await readdir(migrationsDir).catch(() => []))
    .filter((f) => f.endsWith(".sql"))
    .sort();
  for (const file of files) {
    const content = await readFile(path.join(migrationsDir, file), "utf8");
    await db.exec(content);
  }
  return db;
}
