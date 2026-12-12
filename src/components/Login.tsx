"use client";

import type React from "react";
import { LoginView } from "@/components/LoginView";
import { useLogin } from "@/hooks/useLogin";

export { resolveAuthError, shouldAutoRedirectToGitHub } from "@/hooks/useLogin";

export interface LoginProps {
  callbackUrl: string;
  error?: string;
  loggedOut?: boolean;
}

export function Login({ callbackUrl, error, loggedOut = false }: LoginProps): React.JSX.Element {
  const { isRedirecting, errorDetail, handleGitHubSignIn } = useLogin({
    callbackUrl,
    error,
    loggedOut,
  });

  return (
    <LoginView
      isRedirecting={isRedirecting}
      errorDetail={errorDetail}
      loggedOut={loggedOut}
      onGitHubSignIn={handleGitHubSignIn}
    />
  );
}
