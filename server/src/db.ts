import sql from "mssql";
export { sql };
let pool: Promise<sql.ConnectionPool> | undefined;
export function database() {
  if (!pool) {
    if (
      !process.env.DB_PASSWORD ||
      !process.env.DB_USER ||
      process.env.DB_USER.toLowerCase() === "sa"
    )
      throw new Error(
        "Configure a dedicated DB_USER and DB_PASSWORD; do not use sa.",
      );
    pool = new sql.ConnectionPool({
      server: process.env.DB_HOST || "localhost",
      port: Number(process.env.DB_PORT || 1434),
      database: process.env.DB_NAME || "LittleGem",
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      options: {
        encrypt: process.env.DB_ENCRYPT !== "false",
        trustServerCertificate: process.env.DB_TRUST_CERTIFICATE === "true",
        abortTransactionOnError: true,
      },
      pool: { max: 10, min: 0, idleTimeoutMillis: 30000 },
    })
      .connect()
      .catch((e) => {
        pool = undefined;
        throw e;
      });
  }
  return pool;
}
export type Connection = sql.ConnectionPool | sql.Transaction;
export async function query(
  db: Connection,
  text: string,
  values: Record<string, unknown> = {},
) {
  const request =
    db instanceof sql.Transaction ? new sql.Request(db) : new sql.Request(db);
  for (const [key, value] of Object.entries(values)) {
    if (
      typeof value === "number" &&
      Number.isInteger(value) &&
      (value > 2147483647 || value < -2147483648)
    )
      request.input(key, sql.BigInt, value);
    else request.input(key, value === undefined ? null : value);
  }
  return request.query(text);
}
export async function transaction<T>(
  work: (db: sql.Transaction) => Promise<T>,
) {
  const db = new sql.Transaction(await database());
  await db.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
  try {
    const result = await work(db);
    await db.commit();
    return result;
  } catch (e) {
    try {
      await db.rollback();
    } catch {}
    throw e;
  }
}
