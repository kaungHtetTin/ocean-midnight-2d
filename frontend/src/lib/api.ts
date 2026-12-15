import { Capacitor, CapacitorHttp } from "@capacitor/core";
import { apiBase, appRole } from "./config";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public errors?: Record<string, string>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

let csrfToken: string | undefined;
let sessionRequest: Promise<string> | undefined;

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (
    appRole === "user" &&
    (path.startsWith("admin/") || (options.method && options.method !== "GET"))
  ) {
    throw new ApiError("This app only reads public results.", 403);
  }
  const url = `${apiBase}/${path.replace(/^\//, "")}`;
  let response: Response;
  if (Capacitor.isNativePlatform()) {
    options.signal?.throwIfAborted();
    const headers = Object.fromEntries(
      new Headers({ Accept: "application/json", ...options.headers }).entries(),
    );
    const native = await CapacitorHttp.request({
      url,
      method: options.method || "GET",
      headers,
      ...(options.body ? { data: JSON.parse(String(options.body)) } : {}),
      connectTimeout: 15_000,
      readTimeout: 15_000,
      responseType: "json",
      disableRedirects: true,
    });
    options.signal?.throwIfAborted();
    response = new Response(
      typeof native.data === "string"
        ? native.data
        : JSON.stringify(native.data),
      {
        status: native.status,
        headers: native.headers,
      },
    );
  } else {
    response = await fetch(url, {
      ...options,
      credentials: "same-origin",
      headers: { Accept: "application/json", ...options.headers },
      signal: options.signal
        ? AbortSignal.any([options.signal, AbortSignal.timeout(15_000)])
        : AbortSignal.timeout(15_000),
    });
  }

  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new ApiError(
      "Server response မမှန်ပါ။ PHP server ကို စစ်ဆေးပေးပါ။",
      response.status,
    );
  }

  const data = await response.json();
  if (typeof data.csrfToken === "string") csrfToken = data.csrfToken;
  if (!response.ok) {
    if (
      response.status === 401 &&
      path.startsWith("admin/") &&
      path !== "admin/login"
    ) {
      window.dispatchEvent(new Event("admin-session-expired"));
    }
    throw new ApiError(
      data.message || "Request မအောင်မြင်ပါ။",
      response.status,
      data.errors,
    );
  }
  return data as T;
}

async function getCsrfToken(): Promise<string> {
  if (csrfToken) return csrfToken;
  sessionRequest ??= request<{ csrfToken: string }>("session")
    .then((session) => {
      csrfToken = session.csrfToken;
      return session.csrfToken;
    })
    .finally(() => {
      sessionRequest = undefined;
    });
  return sessionRequest;
}

async function write<T>(
  method: string,
  path: string,
  data: unknown,
): Promise<T> {
  const token = await getCsrfToken();
  try {
    return await request<T>(path, {
      method,
      headers: { "Content-Type": "application/json", "X-CSRF-Token": token },
      body: JSON.stringify(data),
    });
  } catch (error) {
    // Refresh on the next user attempt; do not replay writes automatically.
    if (error instanceof ApiError && error.status === 419)
      csrfToken = undefined;
    throw error;
  }
}

export const api = {
  get: <T>(path: string, signal?: AbortSignal) => request<T>(path, { signal }),
  post: <T>(path: string, data: unknown = {}) => write<T>("POST", path, data),
  put: <T>(path: string, data: unknown) => write<T>("PUT", path, data),
  delete: <T>(path: string) => write<T>("DELETE", path, {}),
};

export function errorMessage(error: unknown): string {
  return error instanceof ApiError
    ? error.message
    : "ချိတ်ဆက်မှု မရရှိပါ။ ပြန်စမ်းကြည့်ပေးပါ။";
}
