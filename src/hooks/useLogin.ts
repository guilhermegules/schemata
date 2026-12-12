"use client";

import { signIn } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import { AUTH_ERROR_MESSAGES } from "@/constants/login";
import type { AuthErrorCode } from "@/types/auth";

export interface AuthErrorDetail {
  title: string;
  description: string;
}

export interface UseLoginParams {
  callbackUrl: string;
  error?: string;
  loggedOut?: boolean;
}

export interface UseLoginResult {
  isRedirecting: boolean;
  errorDetail: AuthErrorDetail | null;
  handleGitHubSignIn: () => void;
}

function isAuthErrorCode(value: string): value is AuthErrorCode {
  return Object.hasOwn(AUTH_ERROR_MESSAGES, value);
}

export function shouldAutoRedirectToGitHub(error?: string, loggedOut?: boolean): boolean {
  return Boolean(!error && !loggedOut);
}

export function resolveAuthError(error?: string): AuthErrorDetail | null {
  if (!error) {
    return null;
  }

  if (isAuthErrorCode(error)) {
    return AUTH_ERROR_MESSAGES[error];
  }

  return AUTH_ERROR_MESSAGES.Default;
}

export function useLogin({
  callbackUrl,
  error,
  loggedOut = false,
}: UseLoginParams): UseLoginResult {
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

  const handleGitHubSignIn = (): void => {
    setIsRedirecting(true);
    void signIn("github", { callbackUrl }).catch(() => {
      setIsRedirecting(false);
    });
  };

  return {
    isRedirecting,
    errorDetail,
    handleGitHubSignIn,
  };
}
