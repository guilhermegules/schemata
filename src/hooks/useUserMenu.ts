"use client";

import type React from "react";
import { useEffect, useRef, useState, useTransition } from "react";
import { signOutUser } from "@/app/actions/auth";
import { DEFAULT_USER_DISPLAY_NAME } from "@/constants/user-menu";
import type { SessionUser } from "@/types/auth";

export interface UseUserMenuParams {
  user?: SessionUser | null;
}

export interface UseUserMenuResult {
  isOpen: boolean;
  isPending: boolean;
  containerRef: React.RefObject<HTMLDivElement | null>;
  displayName: string;
  handleToggleOpen: () => void;
  handleClose: () => void;
  handleSignOut: () => void;
}

export function useUserMenu({ user }: UseUserMenuParams): UseUserMenuResult {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleMouseDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        event.target instanceof Node &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const displayName = user?.name || user?.email || DEFAULT_USER_DISPLAY_NAME;

  const handleToggleOpen = (): void => {
    setIsOpen((prev) => !prev);
  };

  const handleClose = (): void => {
    setIsOpen(false);
  };

  const handleSignOut = (): void => {
    setIsOpen(false);
    startTransition(async () => {
      await signOutUser();
    });
  };

  return {
    isOpen,
    isPending,
    containerRef,
    displayName,
    handleToggleOpen,
    handleClose,
    handleSignOut,
  };
}
