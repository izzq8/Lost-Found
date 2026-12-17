"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import useSWR from "swr";
import { request, RequestError } from "@/lib/http/client";

export function useApiList<T>(path: string, initial: T, type?: string) {
  const params = new URLSearchParams(useSearchParams().toString());
  if (type) params.set("type", type);
  const url = path + (params.size ? "?" + params : "");
  const [initialUrl] = useState(url);
  const firstLoad = url === initialUrl;
  const { data, error, isValidating, mutate } = useSWR<T, RequestError>(url, request<T>, {
    fallbackData: firstLoad ? initial : undefined,
    revalidateOnMount: firstLoad ? false : undefined,
    keepPreviousData: true,
    shouldRetryOnError: false,
  });

  return { result: data ?? initial, error, isValidating, retry: () => mutate() };
}

// Pertahankan masukan yang belum dikirim hingga nilai filter dari server berubah.
export function useFilterDraft<T>(value: T) {
  const [draft, setDraft] = useState(value);
  const [previous, setPrevious] = useState(value);
  if (previous !== value) {
    setPrevious(value);
    setDraft(value);
  }
  return [draft, setDraft] as const;
}

export function updateParams(
  updates: Record<string, string | undefined>,
  { resetPage = true } = {},
) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(updates)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  if (resetPage) url.searchParams.delete("page");
  window.history.replaceState(null, "", url);
}
