"use client";

import { KeyRound, LogOut, User } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type React from "react";
import type { SessionUser } from "@/types/auth";

export interface UserMenuViewProps {
  user: SessionUser;
  displayName: string;
  isOpen: boolean;
  isPending: boolean;
  containerRef: React.RefObject<HTMLDivElement | null>;
  onToggleOpen: () => void;
  onClose: () => void;
  onSignOut: () => void;
}

export function UserMenuView({
  user,
  displayName,
  isOpen,
  isPending,
  containerRef,
  onToggleOpen,
  onClose,
  onSignOut,
}: UserMenuViewProps): React.JSX.Element {
  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={onToggleOpen}
        aria-label="Account menu"
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-500 transition focus:outline-none focus:ring-2 focus:ring-zinc-500"
      >
        {user.image ? (
          <Image
            src={user.image}
            alt={displayName}
            width={32}
            height={32}
            className="h-8 w-8 rounded-full object-cover"
          />
        ) : (
          <User className="h-4 w-4" aria-hidden="true" />
        )}
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-56 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 py-1.5 shadow-lg"
        >
          <div className="border-b border-zinc-100 dark:border-zinc-800 px-3 py-2">
            <p className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              {displayName}
            </p>
            {user.email && (
              <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">{user.email}</p>
            )}
          </div>

          <div className="py-1">
            <Link
              href="/setup/notion"
              role="menuitem"
              onClick={onClose}
              className="flex w-full items-center gap-2 px-3 py-2 text-xs text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
            >
              <KeyRound className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
              <span>Notion Connection</span>
            </Link>

            <button
              type="button"
              role="menuitem"
              onClick={onSignOut}
              disabled={isPending}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-red-600 dark:text-red-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-50 transition"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{isPending ? "Signing out..." : "Sign out"}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
