import { NOTION_CREDENTIALS_ENDPOINT } from "@/constants/notion-connect";
import { requestJson } from "@/services/http-client";
import { isRecord } from "@/utils/type-guards";

export interface SaveNotionCredentialsInput {
  apiKey: string;
  databaseId?: string;
}

export interface CredentialsApiResponse {
  configured?: boolean;
  databaseId?: string;
  maskedApiKey?: string;
  error?: string;
}

function parseCredentialsApiResponse(raw: unknown): CredentialsApiResponse {
  if (!isRecord(raw)) {
    return {};
  }
  return {
    configured: typeof raw.configured === "boolean" ? raw.configured : undefined,
    databaseId: typeof raw.databaseId === "string" ? raw.databaseId : undefined,
    maskedApiKey: typeof raw.maskedApiKey === "string" ? raw.maskedApiKey : undefined,
    error: typeof raw.error === "string" ? raw.error : undefined,
  };
}

export async function saveNotionCredentialsRequest(
  input: SaveNotionCredentialsInput,
  fetchFn?: typeof fetch
): Promise<CredentialsApiResponse> {
  const raw = await requestJson(NOTION_CREDENTIALS_ENDPOINT, {
    method: "POST",
    body: input,
    errorMessage: "Failed to verify Notion credentials.",
    useResponseError: true,
    fetchFn,
  });

  return parseCredentialsApiResponse(raw);
}

export async function deleteNotionCredentialsRequest(
  fetchFn?: typeof fetch
): Promise<CredentialsApiResponse> {
  const raw = await requestJson(NOTION_CREDENTIALS_ENDPOINT, {
    method: "DELETE",
    errorMessage: "Failed to disconnect Notion.",
    useResponseError: true,
    fetchFn,
  });

  return parseCredentialsApiResponse(raw);
}
