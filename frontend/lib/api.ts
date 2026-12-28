const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").trim();
const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1"]);

export function buildApiUrl(path: string): string {
  if (!path.startsWith("/")) {
    throw new Error(`API path must start with '/': ${path}`);
  }
  // Default to same-origin so Next.js rewrites can proxy /api/* to Flask.
  return API_BASE ? `${API_BASE}${path}` : path;
}

function shouldTryLocalProxy(url: string): boolean {
  if (!API_BASE || typeof window === "undefined") {
    return false;
  }

  if (!LOCAL_HOSTNAMES.has(window.location.hostname)) {
    return false;
  }

  try {
    const target = new URL(url);
    return !LOCAL_HOSTNAMES.has(target.hostname);
  } catch {
    return false;
  }
}

export async function fetchApi<T>(path: string, options?: RequestInit): Promise<T> {
  const headers = new Headers(options?.headers);
  if (!headers.has("Content-Type") && options?.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  const primaryUrl = buildApiUrl(path);
  const requestInit = {
    ...options,
    headers,
  };

  let res: Response;
  let attemptedUrl = primaryUrl;
  try {
    res = await fetch(primaryUrl, requestInit);
  } catch (err) {
    const primaryError = err instanceof Error ? err.message : "Request failed";

    if (shouldTryLocalProxy(primaryUrl)) {
      attemptedUrl = path;
      try {
        res = await fetch(path, requestInit);
      } catch (fallbackErr) {
        const fallbackMessage = fallbackErr instanceof Error ? fallbackErr.message : "Request failed";
        throw new Error(
          `Network error calling ${primaryUrl}. ${primaryError}. ` +
            `Fallback to local proxy ${path} also failed. ${fallbackMessage}. ` +
            "Confirm both frontend and backend dev servers are running."
        );
      }
    } else if (err instanceof Error) {
      throw new Error(
        `Network error calling ${primaryUrl}. ${err.message}. ` +
          "Confirm both frontend and backend dev servers are running."
      );
    }
    else {
      throw err;
    }
  }

  if (!res.ok) {
    const body = await res.text();
    const snippet = body ? ` - ${body.slice(0, 180)}` : "";
    throw new Error(`API error from ${attemptedUrl}: ${res.status} ${res.statusText}${snippet}`);
  }

  return res.json();
}

export async function postApi<T>(path: string, body: unknown): Promise<T> {
  return fetchApi<T>(path, {
    method: "POST",
    body: JSON.stringify(body),
  });
}
