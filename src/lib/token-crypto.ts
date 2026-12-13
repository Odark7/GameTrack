import crypto from "node:crypto";

/**
 * Criptografia dos tokens OAuth antes de gravar no banco.
 * Nunca retornar estes valores para o frontend.
 *
 * Formato: v1:<iv b64url>:<tag b64url>:<ciphertext b64url>
 */
const VERSION = "v1";

function getKey(): Buffer {
  const secret = process.env.ACTIVITIES_TOKEN_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error(
      "ACTIVITIES_TOKEN_SECRET não configurado. Defina um segredo com pelo menos 16 caracteres no .env.local para conectar contas via OAuth."
    );
  }
  return crypto.createHash("sha256").update(secret, "utf8").digest();
}

export function isTokenEncryptionConfigured(): boolean {
  const secret = process.env.ACTIVITIES_TOKEN_SECRET;
  return Boolean(secret && secret.length >= 16);
}

export function encryptToken(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [VERSION, iv.toString("base64url"), tag.toString("base64url"), encrypted.toString("base64url")].join(":");
}

export function decryptToken(payload: string | null | undefined): string | null {
  if (!payload) return null;
  const [version, ivB64, tagB64, dataB64] = payload.split(":");
  if (version !== VERSION || !ivB64 || !tagB64 || !dataB64) return null;
  try {
    const decipher = crypto.createDecipheriv("aes-256-gcm", getKey(), Buffer.from(ivB64, "base64url"));
    decipher.setAuthTag(Buffer.from(tagB64, "base64url"));
    return Buffer.concat([decipher.update(Buffer.from(dataB64, "base64url")), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}
