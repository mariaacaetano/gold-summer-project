import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
export const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export const randomToken = (size = 32) => randomBytes(size).toString("hex");
export async function passwordHash(password: string, salt = randomToken(16)) {
  const digest = await new Promise<Buffer>((resolve, reject) => {
    scrypt(
      password,
      salt,
      64,
      { N: 32768, maxmem: 64 * 1024 * 1024 },
      (error, key) => (error ? reject(error) : resolve(key)),
    );
  });
  return salt + ":" + digest.toString("hex");
}
export async function passwordMatches(password: string, stored: string) {
  const computed = await passwordHash(password, stored.split(":")[0]);
  return timingSafeEqual(
    Buffer.from(hash(computed)),
    Buffer.from(hash(stored)),
  );
}
function key() {
  const raw = process.env.TOTP_KEY || "";
  if (!/^[a-f0-9]{64}$/i.test(raw))
    throw new Error("TOTP_KEY precisa conter 32 bytes em hexadecimal.");
  return Buffer.from(raw, "hex");
}
export function seal(secret: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), data]
    .map((x) => x.toString("hex"))
    .join(":");
}
export function unseal(payload: string) {
  const [iv, tag, data] = payload.split(":").map((x) => Buffer.from(x, "hex"));
  const decipher = createDecipheriv("aes-256-gcm", key(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString(
    "utf8",
  );
}
