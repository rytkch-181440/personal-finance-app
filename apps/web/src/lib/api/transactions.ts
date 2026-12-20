import { apiFetch } from "./client";
import type { EntryType, Transaction } from "./types";

export type ListTransactionsParams = {
  from?: string;
  to?: string;
  entryType?: EntryType;
  categoryId?: string;
  limit?: number;
};

export function listTransactions(
  params: ListTransactionsParams = {},
): Promise<Transaction[]> {
  const search = new URLSearchParams();
  if (params.from) search.set("occurred_from", params.from);
  if (params.to) search.set("occurred_to", params.to);
  if (params.entryType) search.set("entry_type", params.entryType);
  if (params.categoryId) search.set("category_id", params.categoryId);
  if (params.limit) search.set("limit", String(params.limit));
  const query = search.toString();
  return apiFetch<Transaction[]>(`/transactions${query ? `?${query}` : ""}`);
}

export function createTransaction(body: {
  category_id: string;
  occurred_on: string;
  entry_type: EntryType;
  amount: number;
  memo?: string | null;
  source?: "manual" | "csv";
}): Promise<Transaction> {
  return apiFetch<Transaction>("/transactions", { method: "POST", body });
}

export function updateTransaction(
  id: string,
  body: Partial<{
    category_id: string;
    occurred_on: string;
    entry_type: EntryType;
    amount: number;
    memo: string | null;
    source: "manual" | "csv";
  }>,
): Promise<Transaction> {
  return apiFetch<Transaction>(`/transactions/${id}`, {
    method: "PATCH",
    body,
  });
}

export function deleteTransaction(id: string): Promise<void> {
  return apiFetch<void>(`/transactions/${id}`, { method: "DELETE" });
}
