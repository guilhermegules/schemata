import fs from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({
  auth: vi.fn().mockResolvedValue({
    user: { id: "gh-1", name: "User", email: "user@example.com", image: null },
  }),
}));

import { PATCH } from "@/app/api/notion/[pageId]/route";

describe("Workspace Architecture Invariants", () => {
  it("test_invariant_no_snake_case_files_in_src_or_tests", () => {
    // Arrange
    const scanDir = (dir: string): string[] => {
      const results: string[] = [];
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          results.push(...scanDir(fullPath));
        } else if (entry.isFile()) {
          results.push(entry.name);
        }
      }
      return results;
    };

    // Act
    const srcFiles = scanDir(path.resolve(process.cwd(), "src"));
    const testFiles = scanDir(path.resolve(process.cwd(), "tests"));
    const allFiles = [...srcFiles, ...testFiles];

    const snakeCaseFiles = allFiles.filter(
      (fileName) => fileName.includes("_") && !fileName.startsWith(".")
    );

    // Assert
    expect(snakeCaseFiles).toEqual([]);
  });

  it("test_invariant_notion_patch_route_rejects_malformed_bodies", async () => {
    // Arrange
    const invalidBodies = [
      null,
      [],
      "plain-string",
      123,
      { title: 999 },
      { markdown: 123 },
      { markdown: null },
      { markdown: ["a"] },
      { blocks: "not-an-array" },
      { blocks: 123 },
    ];

    // Act & Assert
    for (const body of invalidBodies) {
      const req = new Request("http://localhost/api/notion/page-test", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const res = await PATCH(req, {
        params: Promise.resolve({ pageId: "page-test" }),
      });

      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json).toHaveProperty("error");
    }
  });

  it("test_invariant_no_narrative_step_comments_in_lib", () => {
    // Arrange
    const libDir = path.resolve(process.cwd(), "src/lib");
    const files = fs.readdirSync(libDir).filter((f) => f.endsWith(".ts") || f.endsWith(".tsx"));

    // Act & Assert
    for (const file of files) {
      const content = fs.readFileSync(path.join(libDir, file), "utf-8");
      expect(content).not.toMatch(/\/\/\s*\d+\.\s+/);
      expect(content).not.toMatch(/\/\/\s*Step\s*\d+/i);
    }
  });

  it("test_invariant_no_type_casting_in_src", () => {
    // Arrange
    const srcRoot = path.resolve(process.cwd(), "src");
    const allowedBrandFiles = new Set([path.join(srcRoot, "types", "diagram.ts")]);
    const collectTsFiles = (dir: string): string[] => {
      const results: string[] = [];
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          results.push(...collectTsFiles(fullPath));
        } else if (entry.isFile() && (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx"))) {
          results.push(fullPath);
        }
      }
      return results;
    };

    // Act
    const violations: string[] = [];
    for (const file of collectTsFiles(srcRoot)) {
      if (allowedBrandFiles.has(file)) continue;
      const lines = fs.readFileSync(file, "utf-8").split("\n");
      lines.forEach((line, index) => {
        const trimmed = line.trim();
        if (trimmed.startsWith("import ") || trimmed.startsWith("export ")) return;
        if (/\bas\s+(?!const\b)[A-Za-z_{[(]/.test(line)) {
          violations.push(`${path.relative(process.cwd(), file)}:${index + 1}: ${trimmed}`);
        }
      });
    }

    // Assert
    expect(violations).toEqual([]);
  });

  it("test_invariant_no_plain_fetch_outside_http_client", () => {
    // Arrange
    const srcRoot = path.resolve(process.cwd(), "src");
    const allowedFetchFile = path.join(srcRoot, "services", "http-client.ts");
    const collectTsFiles = (dir: string): string[] => {
      const results: string[] = [];
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          results.push(...collectTsFiles(fullPath));
        } else if (entry.isFile() && (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx"))) {
          results.push(fullPath);
        }
      }
      return results;
    };

    // Act
    const violations: string[] = [];
    for (const file of collectTsFiles(srcRoot)) {
      if (file === allowedFetchFile) continue;
      const lines = fs.readFileSync(file, "utf-8").split("\n");
      lines.forEach((line, index) => {
        if (/\bfetch\s*\(/.test(line)) {
          violations.push(`${path.relative(process.cwd(), file)}:${index + 1}: ${line.trim()}`);
        }
      });
    }

    // Assert
    expect(violations).toEqual([]);
  });
});
