import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";
import { cookies } from "next/headers";
import type { NotionCredentials } from "@/types/notion-credentials";
import { isRecord } from "@/utils/type-guards";

export const NOTION_CREDENTIALS_COOKIE_NAME = "schemata.notion-creds";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH_BYTES = 12;
const AUTH_TAG_LENGTH_BYTES = 16;
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

interface EncryptedCredentialsPayload {
  userId: string;
  apiKey: string;
  databaseId?: string;
}

function deriveEncryptionKey(explicitSecret?: string): Buffer {
  const secret = explicitSecret ?? (process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET);
  if (!secret) {
    throw new Error("AUTH_SECRET is required to encrypt Notion credentials");
  }
  return createHash("sha256").update(secret).digest();
}

export function encryptNotionCredentials(
  payload: EncryptedCredentialsPayload,
  explicitSecret?: string
): string {
  const key = deriveEncryptionKey(explicitSecret);
  const iv = randomBytes(IV_LENGTH_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const serialized = JSON.stringify({
    userId: payload.userId,
    apiKey: payload.apiKey,
    ...(payload.databaseId ? { databaseId: payload.databaseId } : {}),
  });

  const encrypted = Buffer.concat([cipher.update(serialized, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${iv.toString("base64url")}.${authTag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptNotionCredentials(
  token: string,
  expectedUserId: string,
  explicitSecret?: string
): NotionCredentials | null {
  try {
    if (!token || !expectedUserId) {
      return null;
    }

    const parts = token.split(".");
    if (parts.length !== 3) {
      return null;
    }

    const [ivPart, tagPart, ciphertextPart] = parts;
    const iv = Buffer.from(ivPart, "base64url");
    const authTag = Buffer.from(tagPart, "base64url");
    const ciphertext = Buffer.from(ciphertextPart, "base64url");

    if (iv.length !== IV_LENGTH_BYTES || authTag.length !== AUTH_TAG_LENGTH_BYTES) {
      return null;
    }

    const key = deriveEncryptionKey(explicitSecret);
    const decipher = createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString(
      "utf8"
    );
    const parsed: unknown = JSON.parse(decrypted);

    if (
      !isRecord(parsed) ||
      parsed.userId !== expectedUserId ||
      typeof parsed.apiKey !== "string" ||
      parsed.apiKey.length === 0
    ) {
      return null;
    }

    return {
      apiKey: parsed.apiKey,
      databaseId:
        typeof parsed.databaseId === "string" && parsed.databaseId.length > 0
          ? parsed.databaseId
          : undefined,
    };
  } catch {
    return null;
  }
}

export function maskNotionApiKey(apiKey: string): string {
  if (apiKey.length <= 8) {
    return "••••••••";
  }
  return `${apiKey.slice(0, 4)}••••${apiKey.slice(-4)}`;
}

export async function getUserNotionCredentials(
  userId?: string | null
): Promise<NotionCredentials | null> {
  if (!userId) {
    return null;
  }

  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(NOTION_CREDENTIALS_COOKIE_NAME)?.value;
    if (!token) {
      return null;
    }
    return decryptNotionCredentials(token, userId);
  } catch {
    return null;
  }
}

export async function setUserNotionCredentials(
  userId: string,
  credentials: NotionCredentials
): Promise<void> {
  const token = encryptNotionCredentials({
    userId,
    apiKey: credentials.apiKey,
    databaseId: credentials.databaseId,
  });

  const cookieStore = await cookies();
  cookieStore.set(NOTION_CREDENTIALS_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: COOKIE_MAX_AGE_SECONDS,
  });
}

export async function clearUserNotionCredentials(): Promise<void> {
  try {
    const cookieStore = await cookies();
    cookieStore.delete(NOTION_CREDENTIALS_COOKIE_NAME);
  } catch {
    // Ignore when called outside a mutable request cookie context
  }
}
