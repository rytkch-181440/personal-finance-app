import { apiFetch } from "./client";
import type { Category, EntryType } from "./types";

export function listCategories(): Promise<Category[]> {
  return apiFetch<Category[]>("/categories");
}

export function createCategory(body: {
  type: EntryType;
  parent_id?: string | null;
  name: string;
  icon?: string | null;
  sort_order?: number;
}): Promise<Category> {
  return apiFetch<Category>("/categories", { method: "POST", body });
}

export function updateCategory(
  id: string,
  body: { name?: string; icon?: string | null; sort_order?: number },
): Promise<Category> {
  return apiFetch<Category>(`/categories/${id}`, { method: "PATCH", body });
}

export function deleteCategory(id: string): Promise<void> {
  return apiFetch<void>(`/categories/${id}`, { method: "DELETE" });
}
