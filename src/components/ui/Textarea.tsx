import type React from "react";
import type { TextareaProps } from "@/types/ui";
import { cn } from "@/utils/cn";

export function Textarea({ className, ...props }: TextareaProps): React.JSX.Element {
  return (
    <textarea
      className={cn(
        "w-full rounded-md border border-zinc-200 bg-zinc-50 p-3 text-sm leading-relaxed text-zinc-800 focus:border-zinc-400 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:focus:border-zinc-600",
        className
      )}
      {...props}
    />
  );
}
