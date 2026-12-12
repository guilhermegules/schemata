"use client";

import type React from "react";
import { UserMenuView } from "@/components/UserMenuView";
import { useUserMenu } from "@/hooks/useUserMenu";
import type { SessionUser } from "@/types/auth";

export interface UserMenuProps {
  user?: SessionUser | null;
}

export function UserMenu({ user }: UserMenuProps): React.JSX.Element | null {
  const {
    isOpen,
    isPending,
    containerRef,
    displayName,
    handleToggleOpen,
    handleClose,
    handleSignOut,
  } = useUserMenu({ user });

  if (!user) {
    return null;
  }

  return (
    <UserMenuView
      user={user}
      displayName={displayName}
      isOpen={isOpen}
      isPending={isPending}
      containerRef={containerRef}
      onToggleOpen={handleToggleOpen}
      onClose={handleClose}
      onSignOut={handleSignOut}
    />
  );
}
