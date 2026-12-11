import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockAuth,
  mockValidateNotionCredentials,
  mockGetUserNotionCredentials,
  mockSetUserNotionCredentials,
  mockClearUserNotionCredentials,
} = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockValidateNotionCredentials: vi.fn(),
  mockGetUserNotionCredentials: vi.fn(),
  mockSetUserNotionCredentials: vi.fn(),
  mockClearUserNotionCredentials: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  auth: mockAuth,
}));

vi.mock("@/lib/notion", () => ({
  validateNotionCredentials: mockValidateNotionCredentials,
}));

vi.mock("@/lib/notion-credentials", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/notion-credentials")>();
  return {
    ...actual,
    getUserNotionCredentials: mockGetUserNotionCredentials,
    setUserNotionCredentials: mockSetUserNotionCredentials,
    clearUserNotionCredentials: mockClearUserNotionCredentials,
  };
});

import { DELETE, GET, POST } from "@/app/api/user/notion-credentials/route";

const VALID_SESSION = {
  user: {
    id: "user-123",
    name: "Ada Lovelace",
    email: "ada@example.com",
  },
};

function createJsonRequest(body: unknown): Request {
  return new Request("http://localhost:3000/api/user/notion-credentials", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("/api/user/notion-credentials route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GET", () => {
    it("returns 500 when auth() throws", async () => {
      // Arrange
      mockAuth.mockRejectedValueOnce(new Error("MissingSecret"));

      // Act
      const res = await GET();
      const body = await res.json();

      // Assert
      expect(res.status).toBe(500);
      expect(body).toEqual({ error: "Authentication service unavailable" });
    });

    it("returns 401 when unauthenticated or missing user id", async () => {
      // Arrange
      mockAuth.mockResolvedValueOnce(null);

      // Act
      const res = await GET();
      const body = await res.json();

      // Assert
      expect(res.status).toBe(401);
      expect(body).toEqual({ error: "Unauthorized" });
    });

    it("returns 200 with configured false when credentials are not set", async () => {
      // Arrange
      mockAuth.mockResolvedValueOnce(VALID_SESSION);
      mockGetUserNotionCredentials.mockResolvedValueOnce(null);

      // Act
      const res = await GET();
      const body = await res.json();

      // Assert
      expect(res.status).toBe(200);
      expect(mockGetUserNotionCredentials).toHaveBeenCalledWith("user-123");
      expect(body).toEqual({ configured: false });
    });

    it("returns 200 with maskedApiKey and never exposes raw apiKey when configured", async () => {
      // Arrange
      const rawKey = "ntn_secret_super_token_9876";
      mockAuth.mockResolvedValueOnce(VALID_SESSION);
      mockGetUserNotionCredentials.mockResolvedValueOnce({
        apiKey: rawKey,
        databaseId: "1234567890abcdef1234567890abcdef",
      });

      // Act
      const res = await GET();
      const text = await res.text();
      const body = JSON.parse(text);

      // Assert
      expect(res.status).toBe(200);
      expect(body).toEqual({
        configured: true,
        databaseId: "1234567890abcdef1234567890abcdef",
        maskedApiKey: "ntn_••••9876",
      });
      expect(text).not.toContain(rawKey);
    });
  });

  describe("POST", () => {
    it("returns 500 when auth() throws", async () => {
      // Arrange
      mockAuth.mockRejectedValueOnce(new Error("MissingSecret"));
      const req = createJsonRequest({ apiKey: "ntn_mock_12345678" });

      // Act
      const res = await POST(req);
      const body = await res.json();

      // Assert
      expect(res.status).toBe(500);
      expect(body).toEqual({ error: "Authentication service unavailable" });
    });

    it("returns 401 when unauthenticated", async () => {
      // Arrange
      mockAuth.mockResolvedValueOnce(null);
      const req = createJsonRequest({ apiKey: "ntn_mock_12345678" });

      // Act
      const res = await POST(req);
      const body = await res.json();

      // Assert
      expect(res.status).toBe(401);
      expect(body).toEqual({ error: "Unauthorized" });
    });

    it("returns 400 on malformed JSON payload", async () => {
      // Arrange
      mockAuth.mockResolvedValueOnce(VALID_SESSION);
      const req = new Request("http://localhost:3000/api/user/notion-credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{bad-json",
      });

      // Act
      const res = await POST(req);
      const body = await res.json();

      // Assert
      expect(res.status).toBe(400);
      expect(body).toEqual({ error: "Invalid JSON payload" });
    });

    it("returns 400 when body is not a plain object", async () => {
      // Arrange
      mockAuth.mockResolvedValueOnce(VALID_SESSION);
      const req = createJsonRequest(["not-an-object"]);

      // Act
      const res = await POST(req);
      const body = await res.json();

      // Assert
      expect(res.status).toBe(400);
      expect(body.error).toBeTruthy();
      expect(mockSetUserNotionCredentials).not.toHaveBeenCalled();
    });

    it("returns 400 when apiKey is empty", async () => {
      // Arrange
      mockAuth.mockResolvedValueOnce(VALID_SESSION);
      const req = createJsonRequest({ apiKey: "   " });

      // Act
      const res = await POST(req);
      const body = await res.json();

      // Assert
      expect(res.status).toBe(400);
      expect(body.error).toBeTruthy();
      expect(mockValidateNotionCredentials).not.toHaveBeenCalled();
      expect(mockSetUserNotionCredentials).not.toHaveBeenCalled();
    });

    it("returns 400 when validateNotionCredentials fails", async () => {
      // Arrange
      mockAuth.mockResolvedValueOnce(VALID_SESSION);
      mockValidateNotionCredentials.mockResolvedValueOnce({
        valid: false,
        error: "Invalid Notion token",
      });
      const req = createJsonRequest({
        apiKey: "ntn_invalid_token",
        databaseId: "bad-id",
      });

      // Act
      const res = await POST(req);
      const body = await res.json();

      // Assert
      expect(res.status).toBe(400);
      expect(body).toEqual({ error: "Invalid Notion token" });
      expect(mockSetUserNotionCredentials).not.toHaveBeenCalled();
    });

    it("saves encrypted credentials and returns 200 with maskedApiKey without exposing raw apiKey", async () => {
      // Arrange
      const rawKey = "ntn_live_valid_token_4321";
      const dbId = "1234567890abcdef1234567890abcdef";
      mockAuth.mockResolvedValueOnce(VALID_SESSION);
      mockValidateNotionCredentials.mockResolvedValueOnce({ valid: true });
      mockSetUserNotionCredentials.mockResolvedValueOnce(undefined);
      const req = createJsonRequest({ apiKey: ` ${rawKey} `, databaseId: ` ${dbId} ` });

      // Act
      const res = await POST(req);
      const text = await res.text();
      const body = JSON.parse(text);

      // Assert
      expect(res.status).toBe(200);
      expect(mockValidateNotionCredentials).toHaveBeenCalledWith({
        apiKey: rawKey,
        databaseId: dbId,
      });
      expect(mockSetUserNotionCredentials).toHaveBeenCalledWith("user-123", {
        apiKey: rawKey,
        databaseId: dbId,
      });
      expect(body).toEqual({
        configured: true,
        databaseId: dbId,
        maskedApiKey: "ntn_••••4321",
      });
      expect(text).not.toContain(rawKey);
    });
  });

  describe("DELETE", () => {
    it("returns 500 when auth() throws", async () => {
      // Arrange
      mockAuth.mockRejectedValueOnce(new Error("MissingSecret"));

      // Act
      const res = await DELETE();
      const body = await res.json();

      // Assert
      expect(res.status).toBe(500);
      expect(body).toEqual({ error: "Authentication service unavailable" });
    });

    it("returns 401 when unauthenticated", async () => {
      // Arrange
      mockAuth.mockResolvedValueOnce({ user: {} });

      // Act
      const res = await DELETE();
      const body = await res.json();

      // Assert
      expect(res.status).toBe(401);
      expect(body).toEqual({ error: "Unauthorized" });
    });

    it("clears credentials cookie and returns 200 configured false", async () => {
      // Arrange
      mockAuth.mockResolvedValueOnce(VALID_SESSION);
      mockClearUserNotionCredentials.mockResolvedValueOnce(undefined);

      // Act
      const res = await DELETE();
      const body = await res.json();

      // Assert
      expect(res.status).toBe(200);
      expect(mockClearUserNotionCredentials).toHaveBeenCalledTimes(1);
      expect(body).toEqual({ configured: false });
    });
  });
});
