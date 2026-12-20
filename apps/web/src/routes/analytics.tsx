import { createMemo, createSignal, Show } from "solid-js";
import { computeViewModel } from "@/lib/analysis/analysis-data";
import {
  AnalysisSections,
  PeriodControls,
} from "@/components/analysis/analysis-sections";
import { useAnalysisData } from "@/components/analysis/use-analysis-data";

function currentMonthKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function AnalyticsPage() {
  const [unit, setUnit] = createSignal<"month" | "year">("month");
  const [month, setMonth] = createSignal(currentMonthKey());
  const [year, setYear] = createSignal(String(new Date().getFullYear()));
  const [filter, setFilter] = createSignal("all");
  const analysis = useAnalysisData();

  const vm = createMemo(() => {
    const data = analysis.data;
    const tree = analysis.tree;
    if (!data || !tree) return null;
    return computeViewModel({
      unit: unit(),
      month: month(),
      year: year(),
      filter: filter(),
      kMap: analysis.kMap,
      kStored: tree,
      data,
    });
  });

  const ready = () => !analysis.loading && vm() !== null;

  return (
    <Show
      when={ready()}
      fallback={
        <main class="flex min-w-0 flex-[999_1_520px] flex-col gap-5 px-7 py-6">
          <p class="text-sm text-muted">{analysis.error ?? "読み込み中…"}</p>
        </main>
      }
    >
      <main class="flex min-w-0 flex-[999_1_520px] flex-col gap-5 px-7 py-6">
        <header class="flex flex-wrap items-end justify-between gap-4">
          <h1 class="text-[28px] leading-snug">分析</h1>
          <PeriodControls
            vm={vm()!}
            unit={unit()}
            month={month()}
            year={year()}
            onUnitChange={(v) => setUnit(v as "month" | "year")}
            onMonthChange={setMonth}
            onYearChange={setYear}
          />
        </header>

        <AnalysisSections
          vm={vm()!}
          kMap={analysis.kMap}
          onFilterChange={setFilter}
        />
      </main>
    </Show>
  );
}
