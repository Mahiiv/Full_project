import { useEffect, useState } from "react";
const base = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
export async function api(path, options = {}, blob = false) {
  const signal = AbortSignal.timeout(blob ? 120000 : 30000);
  const res = await fetch(base + "/api/" + path, {
    ...options,
    signal: options.signal ? AbortSignal.any([options.signal, signal]) : signal,
  });
  if (!res.ok)
    throw Error(
      (await res.json().catch(() => null))?.message ||
        "Request failed. Try again.",
    );
  if (blob) return res.blob();
  if (!res.headers.get("content-type")?.includes("application/json"))
    throw Error("Check the API address.");
  return res.json();
}
export function useData(path, tick) {
  const [state, set] = useState({ loading: true });
  useEffect(() => {
    const controller = new AbortController();
    set((s) => ({ ...s, loading: true, error: null }));
    api(path, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) set({ data, loading: false });
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          set((s) => ({ ...s, loading: false, error: e.message }));
      });
    return () => controller.abort();
  }, [path, tick]);
  return state;
}
export function useDebounced(value, delay = 500) {
  const [result, set] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => set(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return result;
}
export const num = (n) => n.toLocaleString("en-US");
export const usd = (n, compact = false) =>
  n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    notation: compact ? "compact" : "standard",
    maximumFractionDigits: 2,
  });
