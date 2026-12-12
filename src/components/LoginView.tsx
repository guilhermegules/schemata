"use client";

import { AlertCircle, Loader2 } from "lucide-react";
import type React from "react";
import { GitHubMark } from "@/components/GitHubMark";
import type { AuthErrorDetail } from "@/hooks/useLogin";

export interface LoginViewProps {
  isRedirecting: boolean;
  errorDetail: AuthErrorDetail | null;
  loggedOut: boolean;
  onGitHubSignIn: () => void;
}

export function LoginView({
  isRedirecting,
  errorDetail,
  loggedOut,
  onGitHubSignIn,
}: LoginViewProps): React.JSX.Element {
  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-12 dark:bg-zinc-950">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Sign in to Schemata
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Continue with your GitHub account to access your Notion workspaces and architecture
            diagrams.
          </p>
        </div>

        {errorDetail && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-medium">{errorDetail.title}</p>
              <p className="mt-0.5 text-xs opacity-90">{errorDetail.description}</p>
            </div>
          </div>
        )}

        {loggedOut && !errorDetail && (
          <div
            role="status"
            className="mb-5 rounded-lg border border-zinc-200 bg-zinc-50 p-3.5 text-center text-sm text-zinc-700 dark:border-zinc-800 dark:bg-zinc-800/60 dark:text-zinc-300"
          >
            You have been signed out.
          </div>
        )}

        <button
          type="button"
          onClick={onGitHubSignIn}
          disabled={isRedirecting}
          className="inline-flex w-full items-center justify-center gap-2.5 rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {isRedirecting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Redirecting to GitHub...</span>
            </>
          ) : (
            <>
              <GitHubMark />
              <span>Continue with GitHub</span>
            </>
          )}
        </button>
      </div>
    </main>
  );
}
