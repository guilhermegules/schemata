import type React from "react";
import type { InputProps } from "@/types/ui";
import { cn } from "@/utils/cn";

export function Input({ type = "text", className, ...props }: InputProps): React.JSX.Element {
  return (
    <input
      type={type}
      className={cn(
        "w-full rounded-md border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-zinc-600",
        className
      )}
      {...props}
    />
  );
}
