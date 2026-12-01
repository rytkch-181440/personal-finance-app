"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
  const from = new Date(now.getFullYear(), now.getMonth() - (WINDOW_MONTHS - 1), 1);
  return { from: monthKey(from), to: monthKey(now) };
}

/** 分析ダッシュボード用に、月次集計・カテゴリ・最近の記録をまとめて取得する */
export function useAnalysisData() {
  const {
    categories,
    tree,
    kMap,
    catInfo,
    loading: categoriesLoading,
    error: categoriesError,
    refresh: refreshCategories,
  } = useCategories();
  const [totals, setTotals] = useState<MonthlyTotal[] | null>(null);
  const [recent, setRecent] = useState<Transaction[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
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
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const data = useMemo<AnalysisData | null>(() => {
    if (!totals || !categories) return null;
    return buildAnalysisData(totals, categories);
  }, [totals, categories]);

  return {
    data,
    tree,
    kMap,
    catInfo,
    recent,
    loading:
      categoriesLoading || totals === null || recent === null || data === null,
    error: categoriesError ?? error,
    reload,
    refreshCategories,
  };
}
