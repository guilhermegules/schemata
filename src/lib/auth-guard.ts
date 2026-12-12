import type { SessionUser } from "@/types/auth";

export interface MinimalSession {
  user?: SessionUser | null;
}

export function isAdminUser(email?: string | null): boolean {
  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail) {
    return true;
  }
  if (!email) {
    return false;
  }
  return email.toLowerCase() === adminEmail.toLowerCase();
}

export function isAuthorizedSession(session?: MinimalSession | null): boolean {
  return Boolean(session?.user);
}

export function toSessionUser(session?: MinimalSession | null): SessionUser | null {
  if (!session?.user) {
    return null;
  }
  return {
    id: session.user.id,
    name: session.user.name ?? null,
    email: session.user.email ?? null,
    image: session.user.image ?? null,
  };
}

export function isAuthConfigured(): boolean {
  return Boolean(
    (process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET) &&
      process.env.AUTH_GITHUB_ID &&
      process.env.AUTH_GITHUB_SECRET
  );
}

export function getSafeCallbackUrl(callbackUrl?: string | null): string {
  if (
    !callbackUrl?.startsWith("/") ||
    callbackUrl.startsWith("//") ||
    callbackUrl.startsWith("/\\") ||
    callbackUrl.startsWith("/login")
  ) {
    return "/";
  }
  return callbackUrl;
}
