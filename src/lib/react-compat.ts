import React from "react";
import { isRecord } from "@/utils/type-guards";

declare global {
  interface Window {
    React?: typeof React;
  }
}

export function ensureReact19Compat(): void {
  const clientInternals =
    Reflect.get(React, "__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE") ??
    Reflect.get(React, "__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED");

  if (isRecord(clientInternals)) {
    if (!Reflect.get(React, "__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED")) {
      Reflect.set(React, "__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED", clientInternals);
    }

    if (!clientInternals.ReactCurrentDispatcher) {
      Object.defineProperty(clientInternals, "ReactCurrentDispatcher", {
        configurable: true,
        enumerable: true,
        get() {
          return {
            get current() {
              return clientInternals.H;
            },
            set current(value: unknown) {
              clientInternals.H = value;
            },
          };
        },
      });
    }

    if (!clientInternals.ReactCurrentOwner) {
      Object.defineProperty(clientInternals, "ReactCurrentOwner", {
        configurable: true,
        enumerable: true,
        get() {
          return {
            get current() {
              return clientInternals.A;
            },
            set current(value: unknown) {
              clientInternals.A = value;
            },
          };
        },
      });
    }

    let extraStack: string | null = null;
    const existingDebugFrame = clientInternals.ReactDebugCurrentFrame;
    const debugFrame: Record<string, unknown> = isRecord(existingDebugFrame)
      ? existingDebugFrame
      : {};
    if (typeof debugFrame.setExtraStackFrame !== "function") {
      debugFrame.setExtraStackFrame = (stack: string | null): void => {
        extraStack = stack;
      };
    }
    if (typeof debugFrame.getStackAddendum !== "function") {
      debugFrame.getStackAddendum = (): string => extraStack || "";
    }
    if (typeof debugFrame.getCurrentStack !== "function") {
      debugFrame.getCurrentStack = (): string => "";
    }
    clientInternals.ReactDebugCurrentFrame = debugFrame;
  }

  if (typeof window !== "undefined" && !window.React) {
    window.React = React;
  }
}

ensureReact19Compat();
