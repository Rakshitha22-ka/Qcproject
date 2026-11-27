import { CircuitDefinition, TutorCitation } from "@/types/quantum";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export const AUTH_TOKEN_KEY = "qctutor_access_token";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(AUTH_TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (token) {
    window.localStorage.setItem(AUTH_TOKEN_KEY, token);
  } else {
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
  }
}

export class ApiError extends Error {
  status: number;
  detail: unknown;

  constructor(message: string, status: number, detail?: unknown) {
    super(message);
    this.status = status;
    this.detail = detail;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { signal?: AbortSignal } = {}
): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  let data: Record<string, unknown> | null = null;
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    data = null;
  }

  if (!res.ok) {
    const detail = data?.detail;
    const msg =
      typeof detail === "string"
        ? detail
        : Array.isArray(detail)
        ? detail.map((d) => (typeof d === "string" ? d : JSON.stringify(d))).join("; ")
        : `Request failed with status ${res.status}`;
    throw new ApiError(msg, res.status, detail);
  }

  return data as T;
}

export interface TutorStreamMetaEvent {
  type: "meta";
  citations: TutorCitation[];
  generation_mode: string;
  llm_provider?: string;
  llm_error?: string | null;
}

export interface TutorStreamDeltaEvent {
  type: "delta";
  text: string;
}

export interface TutorStreamDoneEvent {
  type: "done";
  conversation_id?: string | null;
  content: string;
  citations: TutorCitation[];
  suggested_circuit?: CircuitDefinition | null;
  generation_mode: string;
  llm_provider?: string;
  llm_error?: string | null;
}

export type TutorStreamEvent = TutorStreamMetaEvent | TutorStreamDeltaEvent | TutorStreamDoneEvent;

export async function apiStreamPost(
  path: string,
  payload: unknown,
  onEvent: (event: TutorStreamEvent) => void,
  options: { signal?: AbortSignal; timeoutMs?: number } = {}
): Promise<void> {
  const token = getStoredToken();
  const headers = new Headers({
    "Content-Type": "application/json",
    Accept: "text/event-stream",
  });
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const timeoutMs = options.timeoutMs ?? 45000;
  const controller = new AbortController();
  let timedOut = false;

  const onParentAbort = () => controller.abort();
  if (options.signal) {
    if (options.signal.aborted) controller.abort();
    else options.signal.addEventListener("abort", onParentAbort);
  }

  let watchdog: ReturnType<typeof setTimeout> | null = null;
  const resetWatchdog = () => {
    if (watchdog) clearTimeout(watchdog);
    watchdog = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
  };

  resetWatchdog();
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!res.ok) {
      let msg = `Request failed with status ${res.status}`;
      try {
        const errJson = (await res.json()) as { detail?: unknown };
        if (typeof errJson?.detail === "string") msg = errJson.detail;
      } catch {
        // ignore parse errors
      }
      throw new ApiError(msg, res.status);
    }

    if (!res.body) {
      throw new Error("Streaming response body is unavailable.");
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";
    let sawDone = false;

    while (true) {
      resetWatchdog();
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const frames = buffer.split("\n\n");
      buffer = frames.pop() ?? "";
      for (const frame of frames) {
        const line = frame
          .split("\n")
          .find((l) => l.startsWith("data:"));
        if (!line) continue;
        const jsonStr = line.slice(5).trim();
        if (!jsonStr) continue;
        const parsed = JSON.parse(jsonStr) as TutorStreamEvent;
        if (parsed.type === "done") sawDone = true;
        onEvent(parsed);
      }
    }

    if (!sawDone && buffer.trim()) {
      const line = buffer
        .split("\n")
        .find((l) => l.startsWith("data:"));
      if (line) {
        const parsed = JSON.parse(line.slice(5).trim()) as TutorStreamEvent;
        onEvent(parsed);
      }
    }
  } catch (err) {
    if (timedOut) {
      throw new Error("Response timed out waiting for AI Tutor stream. Please try again.");
    }
    throw err;
  } finally {
    if (watchdog) clearTimeout(watchdog);
    if (options.signal) {
      options.signal.removeEventListener("abort", onParentAbort);
    }
  }
}
