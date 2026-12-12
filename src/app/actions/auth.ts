"use server";

import { signOut } from "@/lib/auth";
import { clearUserNotionCredentials } from "@/lib/notion-credentials";

export async function signOutUser(): Promise<void> {
  await clearUserNotionCredentials();
  await signOut({ redirectTo: "/login?loggedOut=1" });
}
