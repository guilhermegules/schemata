import type React from "react";
import { Button } from "@/components/ui/Button";
import type { ToolbarButtonProps } from "@/types/ui";

export function ToolbarButton({
  label,
  active = false,
  onClick,
  children,
}: ToolbarButtonProps): React.JSX.Element {
  return (
    <Button
      variant={active ? "subtle" : "ghost"}
      size="icon"
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}
