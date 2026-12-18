import { QueryClient, QueryFunction } from "@tanstack/react-query";
import { requestAuthPrompt } from "@/lib/authPrompt";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest<T = any>(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  // Not logged in: every action ends here, so show the "Create an account" pop-up.
  if (res.status === 401 && !url.startsWith("/api/auth/")) {
    requestAuthPrompt();
  }

  await throwIfResNotOk(res);

  // For DELETE requests or 204 responses, return empty object
  if (method === 'DELETE' || res.status === 204) {
    return {} as T;
  }

  const contentType = res.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
    return res.json();
  }

  // Return text if not JSON, or empty object if empty
  const text = await res.text();
  if (!text) return {} as T;
  try {
    return JSON.parse(text); // Try parsing just in case content-type was wrong
  } catch (e) {
    return { message: text } as unknown as T; // Return as object with message
  }
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
    async ({ queryKey }) => {
      const res = await fetch(queryKey.join("/") as string, {
        credentials: "include",
      });

      if (unauthorizedBehavior === "returnNull" && res.status === 401) {
        return null;
      }

      await throwIfResNotOk(res);
      return await res.json();
    };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: true,
      refetchOnMount: true,
      staleTime: 1000 * 30,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
