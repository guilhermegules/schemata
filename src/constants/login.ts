import type { AuthErrorCode } from "@/types/auth";

export const AUTH_ERROR_MESSAGES: Record<AuthErrorCode, { title: string; description: string }> = {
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
