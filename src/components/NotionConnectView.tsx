"use client";

import { AlertCircle, ArrowLeft, CheckCircle2, KeyRound, Loader2, Unplug } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type React from "react";
import { useState } from "react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { UserMenu } from "@/components/UserMenu";
import type { SessionUser } from "@/types/auth";
import { isRecord } from "@/utils/type-guards";

export interface NotionConnectViewProps {
  user: SessionUser | null;
  callbackUrl: string;
  initialConfigured: boolean;
  initialDatabaseId: string;
  initialMaskedApiKey?: string;
}

interface CredentialsApiResponse {
  configured?: boolean;
  databaseId?: string;
  maskedApiKey?: string;
  error?: string;
}

function parseCredentialsApiResponse(raw: unknown): CredentialsApiResponse {
  if (!isRecord(raw)) {
    return {};
  }
  return {
    configured: typeof raw.configured === "boolean" ? raw.configured : undefined,
    databaseId: typeof raw.databaseId === "string" ? raw.databaseId : undefined,
    maskedApiKey: typeof raw.maskedApiKey === "string" ? raw.maskedApiKey : undefined,
    error: typeof raw.error === "string" ? raw.error : undefined,
  };
}

export function NotionConnectView({
  user,
  callbackUrl,
  initialConfigured,
  initialDatabaseId,
  initialMaskedApiKey,
}: NotionConnectViewProps): React.JSX.Element {
  const router = useRouter();
  const [apiKey, setApiKey] = useState("");
  const [databaseId, setDatabaseId] = useState(initialDatabaseId);
  const [isConfigured, setIsConfigured] = useState(initialConfigured);
  const [maskedApiKey, setMaskedApiKey] = useState(initialMaskedApiKey ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    const trimmedApiKey = apiKey.trim();
    if (!trimmedApiKey) {
      setErrorMessage("Please enter your Notion Internal Integration Token.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/user/notion-credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: trimmedApiKey,
          databaseId: databaseId.trim() || undefined,
        }),
      });

      const raw: unknown = await response.json().catch(() => ({}));
      const data = parseCredentialsApiResponse(raw);

      if (!response.ok) {
        setErrorMessage(data.error || "Failed to verify Notion credentials.");
        return;
      }

      setIsConfigured(true);
      setMaskedApiKey(data.maskedApiKey ?? "");
      setDatabaseId(data.databaseId ?? "");
      setApiKey("");
      setStatusMessage("Notion connection verified and saved securely.");
      router.push(callbackUrl);
      router.refresh();
    } catch {
      setErrorMessage("Network error while verifying Notion credentials. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDisconnect(): Promise<void> {
    setErrorMessage(null);
    setStatusMessage(null);
    setIsDisconnecting(true);

    try {
      const response = await fetch("/api/user/notion-credentials", {
        method: "DELETE",
      });

      const raw: unknown = await response.json().catch(() => ({}));
      const data = parseCredentialsApiResponse(raw);
      if (!response.ok) {
        setErrorMessage(data.error || "Failed to disconnect Notion.");
        return;
      }

      setIsConfigured(false);
      setMaskedApiKey("");
      setDatabaseId("");
      setApiKey("");
      setStatusMessage("Notion credentials cleared.");
      router.refresh();
    } catch {
      setErrorMessage("Network error while disconnecting Notion. Please try again.");
    } finally {
      setIsDisconnecting(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <header className="border-b border-zinc-200 bg-white/80 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/80">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href={callbackUrl}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Workspace</span>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <UserMenu user={user} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-6 flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                Connect your Notion Workspace
              </h1>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                Bring your own Notion Internal Integration Token. Your credentials are encrypted
                with AES-256-GCM in an HTTP-only session cookie bound to your account.
              </p>
            </div>
          </div>

          {isConfigured && (
            <div
              role="status"
              className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
            >
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <p className="font-medium">Notion Connected</p>
                  {maskedApiKey && (
                    <p className="text-xs opacity-90">
                      Active token: <code className="font-mono">{maskedApiKey}</code>
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={handleDisconnect}
                disabled={isDisconnecting || isSubmitting}
                className="inline-flex items-center gap-1.5 rounded-md border border-emerald-300 bg-white px-3 py-1.5 text-xs font-medium text-emerald-800 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-emerald-800 dark:bg-zinc-900 dark:text-emerald-200 dark:hover:bg-emerald-950"
              >
                {isDisconnecting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Unplug className="h-3.5 w-3.5" />
                )}
                <span>Disconnect</span>
              </button>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{errorMessage}</p>
            </div>
          )}

          {statusMessage && !errorMessage && (
            <div
              role="status"
              className="mb-5 rounded-lg border border-zinc-200 bg-zinc-50 p-3.5 text-sm text-zinc-700 dark:border-zinc-800 dark:bg-zinc-800/60 dark:text-zinc-300"
            >
              {statusMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="notion-api-key"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Notion Internal Integration Token
              </label>
              <input
                id="notion-api-key"
                name="apiKey"
                type="password"
                autoComplete="off"
                placeholder="ntn_..."
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
                required
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-2 focus:ring-zinc-500/20 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder-zinc-500"
              />
            </div>

            <div>
              <label
                htmlFor="notion-database-id"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Notion Database ID{" "}
                <span className="font-normal text-zinc-500 dark:text-zinc-400">(optional)</span>
              </label>
              <input
                id="notion-database-id"
                name="databaseId"
                type="text"
                autoComplete="off"
                placeholder="32-character Notion UUID"
                value={databaseId}
                onChange={(event) => setDatabaseId(event.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-2 focus:ring-zinc-500/20 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder-zinc-500"
              />
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Leave blank to search all pages shared with your integration.
              </p>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || isDisconnecting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isConfigured ? "Update Notion Connection" : "Verify & Connect Notion"}</span>
            </button>
          </form>

          <section className="mt-8 border-t border-zinc-200 pt-6 dark:border-zinc-800">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              How to get your Notion credentials
            </h2>
            <ol className="mt-3 space-y-2.5 text-sm text-zinc-600 dark:text-zinc-400">
              <li className="flex gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-xs font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                  1
                </span>
                <span>
                  Open Notion&apos;s{" "}
                  <a
                    href="https://www.notion.so/profile/integrations"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-zinc-900 underline underline-offset-2 dark:text-zinc-100"
                  >
                    My Integrations
                  </a>{" "}
                  page and create a new Internal Integration.
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-xs font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                  2
                </span>
                <span>
                  Copy the Internal Integration Secret (starts with{" "}
                  <code className="rounded bg-zinc-100 px-1 py-0.5 font-mono text-xs dark:bg-zinc-800">
                    ntn_
                  </code>
                  ) and paste it above.
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-xs font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                  3
                </span>
                <span>
                  In Notion, open your architecture database or pages, click{" "}
                  <strong>Connections</strong>, and connect your integration (optionally copy the
                  32-character Database ID from its URL).
                </span>
              </li>
            </ol>
          </section>
        </div>
      </main>
    </div>
  );
}
