import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { z } from "zod";
import type { PoolConnection } from "mysql2/promise";
import { database } from "./db";
export const idSchema = z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/);
export const small = z.string().trim().min(1).max(160);
export const body = z.string().max(20000);
export const positiveMoney = z.coerce.number().int().min(1).max(999999999);
export const integer = z.coerce.number().int().min(0).max(999999999);
export function values(form: FormData) {
  return Object.fromEntries(form);
}
export function checked(form: FormData, name: string) {
  return Number(form.has(name));
}
export async function imageData(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || file.size === 0) return null;
  if (file.size > 6 * 1024 * 1024) throw new Error("A fotografia excede 6 MB.");
  let data: Buffer;
  try {
    const img = sharp(Buffer.from(await file.arrayBuffer()), {
      limitInputPixels: 25000000,
      failOn: "error",
    });
    const metadata = await img.metadata();
    if (
      !["jpeg", "png", "webp"].includes(metadata.format || "") ||
      (metadata.pages || 1) > 1
    )
      throw new Error();
    data = await img
      .rotate()
      .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer();
  } catch {
    throw new Error(
      "Envie uma fotografia JPEG, PNG ou WebP válida, de até 25 megapixels.",
    );
  }
  return { id: randomUUID(), data };
}
export async function transaction<T>(
  work: (conn: PoolConnection) => Promise<T>,
): Promise<T> {
  const connection = await database().getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
export const removeUnusedMedia = (conn: PoolConnection, id: string) =>
  conn.execute(
    "DELETE FROM media WHERE id=? AND NOT EXISTS (SELECT 1 FROM photos WHERE media_id=?) AND NOT EXISTS (SELECT 1 FROM content WHERE image_id=?)",
    [id, id, id],
  );
