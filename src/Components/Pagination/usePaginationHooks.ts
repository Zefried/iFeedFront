import { useState, useCallback, useMemo, useEffect } from "react";
import type { PaginationProps } from "./Pagination";

export interface UseServerPaginationOptions {
  initialPage?: number;
  initialPerPage?: number;
  perPageOptions?: number[];
  totalItems?: number;
}

export interface UseServerPaginationReturn {
  currentPage: number;
  setCurrentPage: (page: number) => void;
  perPage: number;
  setPerPage: (perPage: number) => void;
  totalItems: number;
  setTotalItems: React.Dispatch<React.SetStateAction<number>>;
  lastPage: number;
  resetPage: () => void;
  paginationProps: PaginationProps;
}

/**
 * Universal hook for server-side paginated tables (e.g., CRM Leads, API Telemetry Logs).
 * Connects directly to backend paginated endpoints with auto-calculated lastPage
 * and pre-packaged paginationProps ready to spread onto <Pagination {...paginationProps} />.
 */
export function useServerPagination(
  options?: UseServerPaginationOptions
): UseServerPaginationReturn {
  const [currentPage, setCurrentPage] = useState<number>(options?.initialPage ?? 1);
  const [perPage, setPerPage] = useState<number>(options?.initialPerPage ?? 25);
  const [totalItems, setTotalItems] = useState<number>(options?.totalItems ?? 0);

  const lastPage = Math.max(1, Math.ceil(totalItems / (perPage || 1)));

  const handlePageChange = useCallback(
    (page: number) => {
      setCurrentPage(Math.max(1, Math.min(page, lastPage)));
    },
    [lastPage]
  );

  const handlePerPageChange = useCallback((newPerPage: number) => {
    setPerPage(newPerPage);
    setCurrentPage(1);
  }, []);

  const resetPage = useCallback(() => {
    setCurrentPage(1);
  }, []);

  const paginationProps: PaginationProps = useMemo(
    () => ({
      currentPage,
      lastPage,
      totalItems,
      perPage,
      perPageOptions: options?.perPageOptions ?? [10, 25, 50, 100],
      onPageChange: handlePageChange,
      onPerPageChange: handlePerPageChange,
    }),
    [currentPage, lastPage, totalItems, perPage, options?.perPageOptions, handlePageChange, handlePerPageChange]
  );

  return {
    currentPage,
    setCurrentPage: handlePageChange,
    perPage,
    setPerPage: handlePerPageChange,
    totalItems,
    setTotalItems,
    lastPage,
    resetPage,
    paginationProps,
  };
}

export interface UseClientPaginationOptions {
  initialPage?: number;
  initialPerPage?: number;
  perPageOptions?: number[];
}

export interface UseClientPaginationReturn<T> {
  paginatedItems: T[];
  currentPage: number;
  setCurrentPage: (page: number) => void;
  perPage: number;
  setPerPage: (perPage: number) => void;
  totalItems: number;
  lastPage: number;
  resetPage: () => void;
  paginationProps: PaginationProps;
}

/**
 * Universal hook for client-side paginated arrays (e.g. In-memory Cache keys, Users list).
 * Slices the items automatically and resets page gracefully when filtering changes.
 */
export function useClientPagination<T>(
  items: T[],
  options?: UseClientPaginationOptions
): UseClientPaginationReturn<T> {
  const [currentPage, setCurrentPage] = useState<number>(options?.initialPage ?? 1);
  const [perPage, setPerPage] = useState<number>(options?.initialPerPage ?? 25);

  const totalItems = items.length;
  const lastPage = Math.max(1, Math.ceil(totalItems / (perPage || 1)));

  // Auto-clamp if current page exceeds lastPage due to filtering
  useEffect(() => {
    if (currentPage > lastPage && lastPage > 0) {
      setCurrentPage(lastPage);
    }
  }, [lastPage, currentPage]);

  const paginatedItems = useMemo(() => {
    const startIndex = (currentPage - 1) * perPage;
    return items.slice(startIndex, startIndex + perPage);
  }, [items, currentPage, perPage]);

  const handlePageChange = useCallback(
    (page: number) => {
      setCurrentPage(Math.max(1, Math.min(page, lastPage)));
    },
    [lastPage]
  );

  const handlePerPageChange = useCallback((newPerPage: number) => {
    setPerPage(newPerPage);
    setCurrentPage(1);
  }, []);

  const resetPage = useCallback(() => {
    setCurrentPage(1);
  }, []);

  const paginationProps: PaginationProps = useMemo(
    () => ({
      currentPage,
      lastPage,
      totalItems,
      perPage,
      perPageOptions: options?.perPageOptions ?? [10, 25, 50, 100],
      onPageChange: handlePageChange,
      onPerPageChange: handlePerPageChange,
    }),
    [currentPage, lastPage, totalItems, perPage, options?.perPageOptions, handlePageChange, handlePerPageChange]
  );

  return {
    paginatedItems,
    currentPage,
    setCurrentPage: handlePageChange,
    perPage,
    setPerPage: handlePerPageChange,
    totalItems,
    lastPage,
    resetPage,
    paginationProps,
  };
}
