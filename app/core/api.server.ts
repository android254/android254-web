import { FunctionsHttpError, type SupabaseClient } from "@supabase/supabase-js";

const TIMEOUT_MILLIS = 10_000;

type Failure = "signedOut" | "notFound" | "conflict" | "invalid" | "unavailable";

export type ApiFailure = { ok: false; reason: Failure; field: string | null };
export type ApiResult<T> = { ok: true; value: T } | ApiFailure;

const failures: Record<number, Failure> = {
  401: "signedOut",
  403: "signedOut",
  404: "notFound",
  409: "conflict",
  422: "invalid",
};

type ApiRequest = { method?: "GET" | "PUT" | "POST" | "DELETE"; body?: Record<string, unknown> };

// The same API as the app: docs/api/contract.md in the android254-app repo.
export async function callApi<T>(
  client: SupabaseClient,
  path: string,
  { method = "GET", body }: ApiRequest = {},
): Promise<ApiResult<T>> {
  const { data, error } = await client.functions.invoke<T>(path, {
    method,
    body,
    signal: AbortSignal.timeout(TIMEOUT_MILLIS),
  });
  // An answer without a body, such as a delete, has no data.
  if (!error) return { ok: true, value: data as T };

  const response = error instanceof FunctionsHttpError ? (error.context as Response) : null;
  const reason = failures[response?.status ?? 0] ?? "unavailable";
  if (reason === "unavailable") {
    console.error(
      JSON.stringify({ message: "The API failed", status: response?.status, error: String(error) }),
    );
  }
  return { ok: false, reason, field: reason === "invalid" ? await fieldOf(response) : null };
}

async function fieldOf(response: Response | null): Promise<string | null> {
  const body = (await response?.json().catch(() => null)) as { field?: unknown } | null;
  return typeof body?.field === "string" ? body.field : null;
}
