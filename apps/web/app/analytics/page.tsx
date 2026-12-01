"use client";

import { useMemo, useState } from "react";
import { computeViewModel } from "@/lib/analysis/analysis-data";
import { AnalysisSections, PeriodControls } from "@/components/analysis/analysis-sections";
import { useAnalysisData } from "@/components/analysis/use-analysis-data";

function currentMonthKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function AnalyticsPage() {
  const [unit, setUnit] = useState<"month" | "year">("month");
  const [month, setMonth] = useState(currentMonthKey);
  const [year, setYear] = useState(() => String(new Date().getFullYear()));
  const [filter, setFilter] = useState("all");
  const { data, tree, kMap, loading, error } = useAnalysisData();

  const vm = useMemo(() => {
    if (!data || !tree) return null;
    return computeViewModel({
      unit,
      month,
      year,
      filter,
      kMap,
      kStored: tree,
      data,
    });
  }, [unit, month, year, filter, kMap, tree, data]);

  if (loading || !vm) {
    return (
      <main className="flex min-w-0 flex-[999_1_520px] flex-col gap-5 px-7 py-6">
        <p className="text-sm text-muted">{error ?? "読み込み中…"}</p>
      </main>
    );
  }

  return (
    <main className="flex min-w-0 flex-[999_1_520px] flex-col gap-5 px-7 py-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[28px] leading-snug">分析</h1>
        <PeriodControls
          vm={vm}
          unit={unit}
          month={month}
          year={year}
          onUnitChange={(v) => setUnit(v as "month" | "year")}
          onMonthChange={setMonth}
          onYearChange={setYear}
        />
      </header>

      <AnalysisSections vm={vm} kMap={kMap} onFilterChange={setFilter} />
    </main>
  );
}
