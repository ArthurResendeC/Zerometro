import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";

// Segredos guardados no banco (a credencial da PSN): o backup do Litestream leva o banco para o
// S3, então o que vale como senha vai cifrado (AES-256-GCM). A chave sai do SESSION_SECRET (ou do
// ZEROMETRO_TOKEN), com um rótulo por uso: trocar o segredo invalida o que estava guardado, e o
// admin cola de novo.

export interface SecretBox {
  seal(plain: string): string;
  /** null se não abrir (outra chave, ou o texto foi mexido). */
  open(sealed: string): string | null;
}

const VERSION = "v1";

export function createSecretBox(secret: string, purpose: string): SecretBox {
  const key = createHmac("sha256", secret).update(`zerometro/${purpose}/${VERSION}`).digest();
  return {
    seal(plain) {
      const iv = randomBytes(12);
      const cipher = createCipheriv("aes-256-gcm", key, iv);
      const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
      const parts = [iv, cipher.getAuthTag(), data].map((b) => b.toString("base64url"));
      return [VERSION, ...parts].join(".");
    },
    open(sealed) {
      const [version, iv, tag, data, ...rest] = sealed.split(".");
      if (version !== VERSION || !iv || !tag || data === undefined || rest.length > 0) return null;
      try {
        const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64url"));
        decipher.setAuthTag(Buffer.from(tag, "base64url"));
        const plain = Buffer.concat([
          decipher.update(Buffer.from(data, "base64url")),
          decipher.final(),
        ]);
        return plain.toString("utf8");
      } catch {
        return null;
      }
    },
  };
}
