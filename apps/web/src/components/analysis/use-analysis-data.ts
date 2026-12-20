import { createEffect, createMemo, createSignal } from "solid-js";
import { useCategories } from "@/components/categories/use-categories";
import { getMonthlySummary } from "@/lib/api/summary";
import { listTransactions } from "@/lib/api/transactions";
import {
  buildAnalysisData,
  type AnalysisData,
} from "@/lib/analysis/analysis-data";
import type { MonthlyTotal, Transaction } from "@/lib/api/types";

const WINDOW_MONTHS = 24;
const RECENT_LIMIT = 6;

function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function summaryRange(): { from: string; to: string } {
  const now = new Date();
  const from = new Date(
    now.getFullYear(),
    now.getMonth() - (WINDOW_MONTHS - 1),
    1,
  );
  return { from: monthKey(from), to: monthKey(now) };
}

/** 分析ダッシュボード用に、月次集計・カテゴリ・最近の記録をまとめて取得する */
export function useAnalysisData() {
  const categoriesState = useCategories();
  const [totals, setTotals] = createSignal<MonthlyTotal[] | null>(null);
  const [recent, setRecent] = createSignal<Transaction[] | null>(null);
  const [error, setError] = createSignal<string | null>(null);

  const reload = async () => {
    const { from, to } = summaryRange();
    try {
      const [summary, recents] = await Promise.all([
        getMonthlySummary(from, to),
        listTransactions({ limit: RECENT_LIMIT }),
      ]);
      setTotals(summary);
      setRecent(recents);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "データの取得に失敗しました。");
    }
  };

  createEffect(() => {
    void reload();
  });

  const data = createMemo<AnalysisData | null>(() => {
    const t = totals();
    const cats = categoriesState.categories;
    if (!t || !cats) return null;
    return buildAnalysisData(t, cats);
  });

  return {
    get data() {
      return data();
    },
    get tree() {
      return categoriesState.tree;
    },
    get kMap() {
      return categoriesState.kMap;
    },
    get catInfo() {
      return categoriesState.catInfo;
    },
    get recent() {
      return recent();
    },
    get loading() {
      return (
        categoriesState.loading ||
        totals() === null ||
        recent() === null ||
        data() === null
      );
    },
    get error() {
      return categoriesState.error ?? error();
    },
    reload,
    refreshCategories: categoriesState.refresh,
  };
}
