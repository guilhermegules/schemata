"use client";

import type React from "react";
import { NotionConnectView } from "@/components/NotionConnectView";
import { useNotionConnect } from "@/hooks/useNotionConnect";
import type { SessionUser } from "@/types/auth";

export interface NotionConnectProps {
  user: SessionUser | null;
  callbackUrl: string;
  initialConfigured: boolean;
  initialDatabaseId: string;
  initialMaskedApiKey?: string;
}

export function NotionConnect({
  user,
  callbackUrl,
  initialConfigured,
  initialDatabaseId,
  initialMaskedApiKey,
}: NotionConnectProps): React.JSX.Element {
  const {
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
  } = useNotionConnect({
    callbackUrl,
    initialConfigured,
    initialDatabaseId,
    initialMaskedApiKey,
  });

  return (
    <NotionConnectView
      user={user}
      callbackUrl={callbackUrl}
      apiKey={apiKey}
      databaseId={databaseId}
      isConfigured={isConfigured}
      maskedApiKey={maskedApiKey}
      isSubmitting={isSubmitting}
      isDisconnecting={isDisconnecting}
      errorMessage={errorMessage}
      statusMessage={statusMessage}
      onApiKeyChange={setApiKey}
      onDatabaseIdChange={setDatabaseId}
      onSubmit={(event) => {
        void handleSubmit(event);
      }}
      onDisconnect={() => {
        void handleDisconnect();
      }}
    />
  );
}
