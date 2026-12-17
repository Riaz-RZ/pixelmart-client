"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

type FilterValue = string | number | undefined;

export function useCatalogFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("q") ?? "");

  const setParam = useCallback(
    (name: string, value: FilterValue) => {
      const next = new URLSearchParams(searchParams.toString());
      if (value === undefined || value === "" || value === 0 && name !== "minRating") {
        next.delete(name);
      } else {
        next.set(name, String(value));
      }
      next.delete("page");
      router.push(`/products?${next.toString()}`);
    },
    [router, searchParams],
  );

  const clearAll = useCallback(() => {
    router.push("/products");
  }, [router]);

  const setPage = useCallback(
    (page: number) => {
      const next = new URLSearchParams(searchParams.toString());
      if (page <= 1) next.delete("page");
      else next.set("page", String(page));
      router.push(`/products?${next.toString()}`);
    },
    [router, searchParams],
  );

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const current = searchParams.get("q") ?? "";
      const nextSearch = search.trim();
      if (nextSearch === current) return;
      setParam("q", nextSearch || undefined);
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [search, searchParams, setParam]);

  const activeParams = useMemo(
    () =>
      Array.from(searchParams.entries()).filter(
        ([name]) => name !== "page" && name !== "limit",
      ),
    [searchParams],
  );

  return { search, setSearch, setParam, clearAll, setPage, activeParams };
}
