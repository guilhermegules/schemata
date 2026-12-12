"use client";

import { useRouter } from "next/navigation";
import type React from "react";
import { useState } from "react";
import { HttpRequestError } from "@/services/http-client";
import {
  deleteNotionCredentialsRequest,
  saveNotionCredentialsRequest,
} from "@/services/notion-credentials-api-service";

export interface UseNotionConnectParams {
  callbackUrl: string;
  initialConfigured: boolean;
  initialDatabaseId: string;
  initialMaskedApiKey?: string;
}

export interface UseNotionConnectResult {
  apiKey: string;
  databaseId: string;
  isConfigured: boolean;
  maskedApiKey: string;
  isSubmitting: boolean;
  isDisconnecting: boolean;
  errorMessage: string | null;
  statusMessage: string | null;
  setApiKey: (value: string) => void;
  setDatabaseId: (value: string) => void;
  handleSubmit: (event: React.FormEvent<HTMLFormElement>) => Promise<void>;
  handleDisconnect: () => Promise<void>;
}

export function useNotionConnect({
  callbackUrl,
  initialConfigured,
  initialDatabaseId,
  initialMaskedApiKey,
}: UseNotionConnectParams): UseNotionConnectResult {
  const router = useRouter();
  const [apiKey, setApiKey] = useState("");
  const [databaseId, setDatabaseId] = useState(initialDatabaseId);
  const [isConfigured, setIsConfigured] = useState(initialConfigured);
  const [maskedApiKey, setMaskedApiKey] = useState(initialMaskedApiKey ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    const trimmedApiKey = apiKey.trim();
    if (!trimmedApiKey) {
      setErrorMessage("Please enter your Notion Internal Integration Token.");
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await saveNotionCredentialsRequest({
        apiKey: trimmedApiKey,
        databaseId: databaseId.trim() || undefined,
      });

      setIsConfigured(true);
      setMaskedApiKey(data.maskedApiKey ?? "");
      setDatabaseId(data.databaseId ?? "");
      setApiKey("");
      setStatusMessage("Notion connection verified and saved securely.");
      router.push(callbackUrl);
      router.refresh();
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof HttpRequestError
          ? err.message
          : "Network error while verifying Notion credentials. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDisconnect(): Promise<void> {
    setErrorMessage(null);
    setStatusMessage(null);
    setIsDisconnecting(true);

    try {
      await deleteNotionCredentialsRequest();

      setIsConfigured(false);
      setMaskedApiKey("");
      setDatabaseId("");
      setApiKey("");
      setStatusMessage("Notion credentials cleared.");
      router.refresh();
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof HttpRequestError
          ? err.message
          : "Network error while disconnecting Notion. Please try again."
      );
    } finally {
      setIsDisconnecting(false);
    }
  }

  return {
    apiKey,
    databaseId,
    isConfigured,
    maskedApiKey,
    isSubmitting,
    isDisconnecting,
    errorMessage,
    statusMessage,
    setApiKey,
    setDatabaseId,
    handleSubmit,
    handleDisconnect,
  };
}
