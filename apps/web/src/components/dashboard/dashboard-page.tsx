import { createMemo, createSignal, For, Show } from "solid-js";
import { Dynamic } from "solid-js/web";
import { SectionCard } from "@/components/ui/SectionCard";
import { ActionButton } from "@/components/ui/ActionButton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SelectableTag } from "@/components/ui/SelectableTag";
import { FormInput } from "@/components/ui/FormInput";
import { UnderlineTabs } from "@/components/ui/UnderlineTabs";
import { iconFor } from "@/components/categories/category-icon";
import { computeViewModel } from "@/lib/analysis/analysis-data";
import {
  AnalysisSections,
  PeriodControls,
} from "@/components/analysis/analysis-sections";
import { useAnalysisData } from "@/components/analysis/use-analysis-data";
import { createTransaction } from "@/lib/api/transactions";
import type { EntryType } from "@/lib/api/types";
import { css } from "@/lib/utils";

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
  const [unit, setUnit] = createSignal<"month" | "year">("month");
  const [month, setMonth] = createSignal(currentMonthKey());
  const [year, setYear] = createSignal(String(new Date().getFullYear()));
  const [filter, setFilter] = createSignal("all");
  const [type, setType] = createSignal<EntryType>("expense");
  const [amount, setAmount] = createSignal("");
  const [memo, setMemo] = createSignal("");
  const [cat, setCat] = createSignal("");
  const [saved, setSaved] = createSignal(false);
  const [saving, setSaving] = createSignal(false);
  const [saveError, setSaveError] = createSignal<string | null>(null);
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
      type: type(),
      cat: cat(),
      data,
    });
  });

  const firstCatOf = (t: EntryType) => analysis.tree?.[t]?.[0]?.name ?? "";
  const effectiveCat = () => cat() || firstCatOf(type());

  const quickSave = async () => {
    const tree = analysis.tree;
    const parentNode =
      tree?.[type()]?.find((p) => p.name === effectiveCat()) ??
      tree?.[type()]?.[0];
    const childId = parentNode?.children?.[0]?.id;
    if (!childId || amount() === "") {
      setSaveError("カテゴリまたは金額が不足しています。");
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      await createTransaction({
        category_id: childId,
        occurred_on: todayISO(),
        entry_type: type(),
        amount: Number(amount()),
        memo: memo() || null,
        source: "manual",
      });
      setAmount("");
      setMemo("");
      setSaved(true);
      await analysis.reload();
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "記録に失敗しました。");
    } finally {
      setSaving(false);
    }
  };

  const recentRows = createMemo(() => {
    const kMap = analysis.kMap;
    const catInfo = analysis.catInfo;
    return (analysis.recent ?? []).map((t) => {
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
        color:
          t.entry_type === "income" ? "var(--blue-600)" : "var(--text-heading)",
      };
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
          <h1 class="text-[28px] leading-snug">ダッシュボード</h1>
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

        <section id="recent" aria-label="最近の記録">
          <SectionCard eyebrow="RECENT" title="最近の記録">
            <div class="mt-2 flex flex-col">
              <For each={recentRows()}>
                {(r) => (
                  <div class="grid min-h-12 grid-cols-[72px_130px_minmax(0,1fr)_auto] items-center gap-3 border-t border-border">
                    <span class="font-numeral text-[13px] text-muted">
                      {r.date}
                    </span>
                    <span class="flex items-center gap-2 text-[13px] text-body">
                      <Dynamic
                        component={r.Icon}
                        size={16}
                        aria-hidden="true"
                      />
                      {r.cat}
                    </span>
                    <span class="text-sm font-medium text-heading">
                      {r.memo}
                    </span>
                    <span
                      class="font-numeral text-base font-semibold"
                      style={css({ color: r.color })}
                    >
                      {r.amount}
                    </span>
                  </div>
                )}
              </For>
              <Show when={recentRows().length === 0}>
                <p class="py-3 text-sm text-muted">まだ記録がありません。</p>
              </Show>
            </div>
          </SectionCard>
        </section>
      </main>

      <aside
        aria-label="かんたん記録"
        class="w-full min-w-0 max-w-[380px] flex-1 basis-80 px-7 pb-6 pt-6 pr-7"
      >
        <SectionCard eyebrow="QUICK ENTRY" title="かんたん記録">
          <div class="mt-3 flex flex-col gap-4">
            <UnderlineTabs
              tabs={vm()!.quickTabs}
              value={type()}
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
              value={amount()}
              onInput={(e) =>
                setAmount(
                  e.currentTarget.value.replace(/[^0-9]/g, "").slice(0, 8),
                )
              }
            />
            <div class="flex flex-wrap gap-2">
              <For each={vm()!.quickCats}>
                {(c) => (
                  <SelectableTag
                    selected={c.label === effectiveCat()}
                    onClick={() => {
                      setCat(c.label);
                      setSaved(false);
                      setSaveError(null);
                    }}
                  >
                    <span class="inline-flex items-center gap-1.5">
                      <Dynamic
                        component={c.Icon}
                        size={16}
                        aria-hidden="true"
                      />
                      {c.label}
                    </span>
                  </SelectableTag>
                )}
              </For>
            </div>
            <FormInput
              label="メモ（任意）"
              placeholder="例: ランチ"
              value={memo()}
              onInput={(e) => setMemo(e.currentTarget.value)}
            />
            <div class="flex items-center justify-between gap-2">
              <SelectableTag>{shortDate(todayISO())}の記録</SelectableTag>
              <Show when={saved()}>
                <StatusBadge tone="success">記録しました</StatusBadge>
              </Show>
              <Show when={saveError()}>
                {(err) => <StatusBadge tone="danger">{err()}</StatusBadge>}
              </Show>
            </div>
            <ActionButton
              variant="primary"
              size="lg"
              disabled={amount() === "" || saving()}
              onClick={quickSave}
              class="w-full"
            >
              {saving() ? "記録中…" : vm()!.saveLabel}
            </ActionButton>
          </div>
        </SectionCard>
      </aside>
    </Show>
  );
}
