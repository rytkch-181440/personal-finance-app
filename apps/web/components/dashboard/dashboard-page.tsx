"use client";

import { useMemo, useState } from "react";
import { SectionCard } from "@/components/ui/SectionCard";
import { ActionButton } from "@/components/ui/ActionButton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SelectableTag } from "@/components/ui/SelectableTag";
import { FormInput } from "@/components/ui/FormInput";
import { UnderlineTabs } from "@/components/ui/UnderlineTabs";
import { iconFor } from "@/components/categories/category-icon";
import { computeViewModel } from "@/lib/analysis/analysis-data";
import { AnalysisSections, PeriodControls } from "@/components/analysis/analysis-sections";
import { useAnalysisData } from "@/components/analysis/use-analysis-data";
import { createTransaction } from "@/lib/api/transactions";
import type { EntryType } from "@/lib/api/types";

const yen = (n: number) => "¥" + n.toLocaleString("ja-JP");
const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

function currentMonthKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function shortDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${m}/${d}(${WEEKDAYS[new Date(y, m - 1, d).getDay()]})`;
}

export function DashboardPage() {
  const [unit, setUnit] = useState<"month" | "year">("month");
  const [month, setMonth] = useState(currentMonthKey);
  const [year, setYear] = useState(() => String(new Date().getFullYear()));
  const [filter, setFilter] = useState("all");
  const [type, setType] = useState<EntryType>("expense");
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [cat, setCat] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const { data, tree, kMap, catInfo, recent, loading, error, reload } =
    useAnalysisData();

  const vm = useMemo(() => {
    if (!data || !tree) return null;
    return computeViewModel({
      unit,
      month,
      year,
      filter,
      kMap,
      kStored: tree,
      type,
      cat,
      data,
    });
  }, [unit, month, year, filter, kMap, tree, type, cat, data]);

  const firstCatOf = (t: EntryType) => tree?.[t]?.[0]?.name ?? "";
  const effectiveCat = cat || firstCatOf(type);

  const quickSave = async () => {
    const parentNode =
      tree?.[type]?.find((p) => p.name === effectiveCat) ?? tree?.[type]?.[0];
    const childId = parentNode?.children?.[0]?.id;
    if (!childId || amount === "") {
      setSaveError("カテゴリまたは金額が不足しています。");
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      await createTransaction({
        category_id: childId,
        occurred_on: todayISO(),
        entry_type: type,
        amount: Number(amount),
        memo: memo || null,
        source: "manual",
      });
      setAmount("");
      setMemo("");
      setSaved(true);
      await reload();
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "記録に失敗しました。");
    } finally {
      setSaving(false);
    }
  };

  const recentRows = (recent ?? []).map((t) => {
    const info = catInfo[t.category_id];
    const leaf = info?.name ?? "";
    const parentName = info?.parentName || leaf;
    return {
      id: t.id,
      date: shortDate(t.occurred_on),
      cat: parentName,
      memo: t.memo || leaf,
      Icon: iconFor(parentName, kMap),
      amount: (t.entry_type === "income" ? "+" : "−") + yen(t.amount),
      color: t.entry_type === "income" ? "var(--blue-600)" : "var(--text-heading)",
    };
  });

  if (loading || !vm) {
    return (
      <main className="flex min-w-0 flex-[999_1_520px] flex-col gap-5 px-7 py-6">
        <p className="text-sm text-muted">{error ?? "読み込み中…"}</p>
      </main>
    );
  }

  return (
    <>
      <main className="flex min-w-0 flex-[999_1_520px] flex-col gap-5 px-7 py-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-[28px] leading-snug">ダッシュボード</h1>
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

        <section id="recent" aria-label="最近の記録">
          <SectionCard eyebrow="RECENT" title="最近の記録">
            <div className="mt-2 flex flex-col">
              {recentRows.map((r) => (
                <div
                  key={r.id}
                  className="grid min-h-12 grid-cols-[72px_130px_minmax(0,1fr)_auto] items-center gap-3 border-t border-border"
                >
                  <span className="font-numeral text-[13px] text-muted">{r.date}</span>
                  <span className="flex items-center gap-2 text-[13px] text-body">
                    <r.Icon size={16} aria-hidden="true" />
                    {r.cat}
                  </span>
                  <span className="text-sm font-medium text-heading">{r.memo}</span>
                  <span
                    className="font-numeral text-base font-semibold"
                    style={{ color: r.color }}
                  >
                    {r.amount}
                  </span>
                </div>
              ))}
              {recentRows.length === 0 && (
                <p className="py-3 text-sm text-muted">まだ記録がありません。</p>
              )}
            </div>
          </SectionCard>
        </section>
      </main>

      <aside
        aria-label="かんたん記録"
        className="w-full min-w-0 max-w-[380px] flex-1 basis-80 px-7 pb-6 pt-6 pr-7"
      >
        <SectionCard eyebrow="QUICK ENTRY" title="かんたん記録">
          <div className="mt-3 flex flex-col gap-4">
            <UnderlineTabs
              tabs={vm.quickTabs}
              value={type}
              onChange={(v) => {
                const t = v as EntryType;
                setType(t);
                setCat("");
                setSaved(false);
                setSaveError(null);
              }}
            />
            <FormInput
              label="金額（円）"
              placeholder="0"
              inputMode="numeric"
              value={amount}
              onChange={(e) =>
                setAmount(e.target.value.replace(/[^0-9]/g, "").slice(0, 8))
              }
            />
            <div className="flex flex-wrap gap-2">
              {vm.quickCats.map((c) => (
                <SelectableTag
                  key={c.label}
                  selected={c.label === effectiveCat}
                  onClick={() => {
                    setCat(c.label);
                    setSaved(false);
                    setSaveError(null);
                  }}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <c.Icon size={16} aria-hidden="true" />
                    {c.label}
                  </span>
                </SelectableTag>
              ))}
            </div>
            <FormInput
              label="メモ（任意）"
              placeholder="例: ランチ"
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
            />
            <div className="flex items-center justify-between gap-2">
              <SelectableTag>{shortDate(todayISO())}の記録</SelectableTag>
              {saved && <StatusBadge tone="success">記録しました</StatusBadge>}
              {saveError && <StatusBadge tone="danger">{saveError}</StatusBadge>}
            </div>
            <ActionButton
              variant="primary"
              size="lg"
              disabled={amount === "" || saving}
              onClick={quickSave}
              className="w-full"
            >
              {saving ? "記録中…" : vm.saveLabel}
            </ActionButton>
          </div>
        </SectionCard>
      </aside>
    </>
  );
}
