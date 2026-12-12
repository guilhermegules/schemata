import { isRecord } from "@/utils/type-guards";

const defaultFetch: typeof fetch = (...args) => globalThis.fetch(...args);

export class HttpRequestError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "HttpRequestError";
    this.status = status;
  }
}

export interface RequestJsonOptions {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  errorMessage: string;
  useResponseError?: boolean;
  fetchFn?: typeof fetch;
}

function extractApiError(raw: unknown, fallback: string): string {
  if (isRecord(raw) && typeof raw.error === "string" && raw.error.length > 0) {
    return raw.error;
  }
  return fallback;
}

export async function requestJson(url: string, options: RequestJsonOptions): Promise<unknown> {
  const fetchFn = options.fetchFn ?? defaultFetch;
  const init: RequestInit =
    options.body !== undefined
      ? {
          method: options.method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(options.body),
        }
      : {
          method: options.method,
        };

  const res = await fetchFn(url, init);

  if (!res.ok) {
    let message = options.errorMessage;
    if (options.useResponseError) {
      const errorBody: unknown = await res.json().catch(() => null);
      message = extractApiError(errorBody, options.errorMessage);
    }
    throw new HttpRequestError(message, res.status);
  }

  return res.json().catch(() => null);
}
