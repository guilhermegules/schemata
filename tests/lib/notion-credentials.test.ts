import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  decryptNotionCredentials,
  encryptNotionCredentials,
  maskNotionApiKey,
  NOTION_CREDENTIALS_COOKIE_NAME,
} from "@/lib/notion-credentials";

describe("Notion Credentials Encryption & Masking", () => {
  const originalAuthSecret = process.env.AUTH_SECRET;
  const originalNextAuthSecret = process.env.NEXTAUTH_SECRET;

  beforeEach(() => {
    delete process.env.AUTH_SECRET;
    delete process.env.NEXTAUTH_SECRET;
  });

  afterEach(() => {
    if (originalAuthSecret === undefined) {
      delete process.env.AUTH_SECRET;
    } else {
      process.env.AUTH_SECRET = originalAuthSecret;
    }
    if (originalNextAuthSecret === undefined) {
      delete process.env.NEXTAUTH_SECRET;
    } else {
      process.env.NEXTAUTH_SECRET = originalNextAuthSecret;
    }
  });

  it("should export the expected cookie name constant", () => {
    expect(NOTION_CREDENTIALS_COOKIE_NAME).toBe("schemata.notion-creds");
  });

  it("should round-trip encrypt and decrypt credentials with databaseId", () => {
    // Arrange
    const secret = "test-super-secret-key-123";
    const payload = {
      userId: "github-user-42",
      apiKey: "ntn_1234567890abcdef",
      databaseId: "12345678-1234-1234-1234-1234567890ab",
    };

    // Act
    const token = encryptNotionCredentials(payload, secret);
    const decrypted = decryptNotionCredentials(token, "github-user-42", secret);

    // Assert
    expect(token.split(".")).toHaveLength(3);
    expect(decrypted).toEqual({
      apiKey: "ntn_1234567890abcdef",
      databaseId: "12345678-1234-1234-1234-1234567890ab",
    });
  });

  it("should round-trip encrypt and decrypt credentials without databaseId", () => {
    // Arrange
    const secret = "test-super-secret-key-456";
    const payload = {
      userId: "github-user-99",
      apiKey: "ntn_abcdef1234567890",
    };

    // Act
    const token = encryptNotionCredentials(payload, secret);
    const decrypted = decryptNotionCredentials(token, "github-user-99", secret);

    // Assert
    expect(decrypted).toEqual({
      apiKey: "ntn_abcdef1234567890",
      databaseId: undefined,
    });
  });

  it("should throw when no secret is provided or configured in environment", () => {
    // Arrange
    const payload = {
      userId: "github-user-1",
      apiKey: "ntn_secret_token_value",
    };

    // Act & Assert
    expect(() => encryptNotionCredentials(payload)).toThrow(
      "AUTH_SECRET is required to encrypt Notion credentials"
    );
  });

  it("should reject decryption when expectedUserId does not match", () => {
    // Arrange
    const secret = "test-secret-user-binding";
    const token = encryptNotionCredentials(
      {
        userId: "user-a",
        apiKey: "ntn_user_a_token",
        databaseId: "db-123",
      },
      secret
    );

    // Act
    const decrypted = decryptNotionCredentials(token, "user-b", secret);

    // Assert
    expect(decrypted).toBeNull();
  });

  it("should reject tampered ciphertext or auth tag", () => {
    // Arrange
    const secret = "test-secret-tamper";
    const token = encryptNotionCredentials(
      {
        userId: "user-1",
        apiKey: "ntn_valid_api_key",
      },
      secret
    );
    const [iv, tag, ciphertext] = token.split(".");
    const tamperedCiphertext = `${iv}.${tag}.${ciphertext.slice(0, -2)}AA`;
    const tamperedTag = `${iv}.${tag.slice(0, -2)}AA.${ciphertext}`;

    // Act
    const resultCiphertext = decryptNotionCredentials(tamperedCiphertext, "user-1", secret);
    const resultTag = decryptNotionCredentials(tamperedTag, "user-1", secret);

    // Assert
    expect(resultCiphertext).toBeNull();
    expect(resultTag).toBeNull();
  });

  it("should reject decryption with the wrong secret", () => {
    // Arrange
    const token = encryptNotionCredentials(
      {
        userId: "user-1",
        apiKey: "ntn_valid_api_key",
      },
      "correct-secret"
    );

    // Act
    const decrypted = decryptNotionCredentials(token, "user-1", "wrong-secret");

    // Assert
    expect(decrypted).toBeNull();
  });

  it("should return null when decrypting without a configured secret", () => {
    // Arrange
    const token = encryptNotionCredentials(
      {
        userId: "user-1",
        apiKey: "ntn_valid_api_key",
      },
      "some-secret"
    );

    // Act
    const decrypted = decryptNotionCredentials(token, "user-1");

    // Assert
    expect(decrypted).toBeNull();
  });

  it("should mask short API keys (length <= 8) completely", () => {
    // Act & Assert
    expect(maskNotionApiKey("")).toBe("••••••••");
    expect(maskNotionApiKey("short")).toBe("••••••••");
    expect(maskNotionApiKey("12345678")).toBe("••••••••");
  });

  it("should mask standard API keys preserving first 4 and last 4 characters", () => {
    // Arrange
    const apiKey = "ntn_1234567890abcd";

    // Act
    const masked = maskNotionApiKey(apiKey);

    // Assert
    expect(masked).toBe("ntn_••••abcd");
  });
});
