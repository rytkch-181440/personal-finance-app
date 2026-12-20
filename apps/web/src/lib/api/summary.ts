import { apiFetch } from "./client";
import type { MonthlyTotal } from "./types";

export function getMonthlySummary(
  fromMonth: string,
  toMonth: string,
): Promise<MonthlyTotal[]> {
  return apiFetch<MonthlyTotal[]>(
    `/summary/monthly?from_month=${fromMonth}&to_month=${toMonth}`,
  );
}
