import mysql, { type RowDataPacket } from "mysql2/promise";
let pool: mysql.Pool | undefined;
export function database() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL ausente");
  return (pool ??= mysql.createPool({
    uri: process.env.DATABASE_URL,
    connectionLimit: 5,
    dateStrings: true,
    charset: "utf8mb4",
  }));
}
export async function rows<T>(
  sql: string,
  params: (string | number | null)[] = [],
): Promise<T[]> {
  const [result] = await database().execute<RowDataPacket[]>(sql, params);
  return result as T[];
}
export const hasDb = () => Boolean(process.env.DATABASE_URL);
export function requireProductionUrl() {
  const url = new URL(process.env.APP_URL || "http://localhost:3000");
  if (
    process.env.NODE_ENV === "production" &&
    url.protocol !== "https:" &&
    !["localhost", "127.0.0.1"].includes(url.hostname)
  )
    throw new Error("Configure APP_URL com HTTPS");
  return url;
}
