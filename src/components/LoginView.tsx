"use client";

import { AlertCircle, Loader2 } from "lucide-react";
import { signIn } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import type { AuthErrorCode } from "@/types/auth";

export interface LoginViewProps {
  callbackUrl: string;
  error?: string;
  loggedOut?: boolean;
}

const AUTH_ERROR_MESSAGES: Record<AuthErrorCode, { title: string; description: string }> = {
  AccessDenied: {
    title: "Access denied",
    description: "Your GitHub account does not have permission to access this workspace.",
  },
  Configuration: {
    title: "Authentication misconfigured",
    description:
      "GitHub authentication environment variables are missing or invalid. Please check server configuration.",
  },
  OAuthCallbackError: {
    title: "GitHub sign-in cancelled or failed",
    description:
      "The GitHub sign-in flow was interrupted or could not be completed. Please try again.",
  },
  OAuthSignin: {
    title: "Unable to start GitHub sign-in",
    description: "Could not initiate authentication with GitHub. Please try again in a moment.",
  },
  Default: {
    title: "Authentication error",
    description: "An unexpected authentication error occurred. Please try signing in again.",
  },
};

export function shouldAutoRedirectToGitHub(error?: string, loggedOut?: boolean): boolean {
  return Boolean(!error && !loggedOut);
}

function isAuthErrorCode(value: string): value is AuthErrorCode {
  return Object.hasOwn(AUTH_ERROR_MESSAGES, value);
}

export function resolveAuthError(error?: string): { title: string; description: string } | null {
  if (!error) {
    return null;
  }

  if (isAuthErrorCode(error)) {
    return AUTH_ERROR_MESSAGES[error];
  }

  return AUTH_ERROR_MESSAGES.Default;
}

function GitHubMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 fill-current" focusable="false">
      <path d="M12 0.5C5.37 0.5 0 5.87 0 12.5c0 5.3 3.44 9.8 8.2 11.39.6.11.82-.26.82-.58 0-.29-.01-1.05-.02-2.06-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.33-1.76-1.33-1.76-1.09-.74.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.49 1 .11-.78.42-1.3.76-1.6-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6.01 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.24 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.63-5.48 5.92.43.37.81 1.1.81 2.22 0 1.6-.01 2.9-.01 3.29 0 .32.22.7.83.58C20.56 22.3 24 17.8 24 12.5 24 5.87 18.63 0.5 12 0.5Z" />
    </svg>
  );
}

export function LoginView({ callbackUrl, error, loggedOut = false }: LoginViewProps) {
  const autoRedirect = shouldAutoRedirectToGitHub(error, loggedOut);
  const [isRedirecting, setIsRedirecting] = useState(autoRedirect);
  const hasTriggeredRef = useRef(false);
  const errorDetail = resolveAuthError(error);

  useEffect(() => {
    if (!autoRedirect || hasTriggeredRef.current) {
      return;
    }

    hasTriggeredRef.current = true;
    setIsRedirecting(true);
    void signIn("github", { callbackUrl }).catch(() => {
      setIsRedirecting(false);
    });
  }, [autoRedirect, callbackUrl]);

  const handleGitHubSignIn = () => {
    setIsRedirecting(true);
    void signIn("github", { callbackUrl }).catch(() => {
      setIsRedirecting(false);
    });
  };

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
          onClick={handleGitHubSignIn}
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
