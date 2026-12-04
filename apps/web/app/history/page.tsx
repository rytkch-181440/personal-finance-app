"use client";

import { useEffect, useMemo, useState } from "react";
import { SectionCard } from "@/components/ui/SectionCard";
import { FormSelect } from "@/components/ui/FormSelect";
import { UnderlineTabs } from "@/components/ui/UnderlineTabs";
import { CatIcon } from "@/components/categories/category-icon";
import { useCategories } from "@/components/categories/use-categories";
import { listTransactions } from "@/lib/api/transactions";
import type { EntryType, Transaction } from "@/lib/api/types";

const yen = (n: number) => "¥" + Math.abs(n).toLocaleString("ja-JP");
const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function monthOptions(): { label: string; value: string }[] {
  const now = new Date();
  const opts: { label: string; value: string }[] = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const v = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    opts.push({ label: `${d.getFullYear()}年${d.getMonth() + 1}月`, value: v });
  }
  return opts;
}

function monthRange(month: string): { from: string; to: string } {
  const [y, m] = month.split("-").map(Number);
  const last = new Date(y, m, 0).getDate();
  return {
    from: `${month}-01`,
    to: `${month}-${String(last).padStart(2, "0")}`,
  };
}

function dayLabel(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return `${m}/${d}(${WEEKDAYS[date.getDay()]})`;
}

type Row = {
  id: string;
  memo: string;
  cat: string;
  iconName: string;
  type: EntryType;
  amt: number;
};

export default function HistoryPage() {
  const { catInfo, kMap, loading } = useCategories();
  const [month, setMonth] = useState(currentMonth);
  const [filter, setFilter] = useState<"all" | EntryType>("all");
  const [rows, setRows] = useState<Transaction[]>([]);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const { from, to } = monthRange(month);
    listTransactions({ from, to })
      .then((data) => {
        if (!cancelled) {
          setRows(data);
          setFetchError(null);
        }
      })
      .catch((e) => {
        if (!cancelled)
          setFetchError(e instanceof Error ? e.message : "取得に失敗しました。");
      });
    return () => {
      cancelled = true;
    };
  }, [month]);

  const groups = useMemo(() => {
    const byDay = new Map<string, Row[]>();
    for (const t of rows) {
      if (filter !== "all" && t.entry_type !== filter) continue;
      const info = catInfo[t.category_id];
      const leaf = info?.name ?? "";
      const row: Row = {
        id: t.id,
        memo: t.memo || leaf,
        cat: info?.parentName || leaf,
        iconName: info?.parentName || leaf,
        type: t.entry_type,
        amt: t.amount,
      };
      const list = byDay.get(t.occurred_on) ?? [];
      list.push(row);
      byDay.set(t.occurred_on, list);
    }
    return [...byDay.entries()]
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([date, dayRows]) => {
        const sum = dayRows.reduce(
          (a, r) => a + (r.type === "income" ? r.amt : -r.amt),
          0
        );
        return {
          date: dayLabel(date),
          total: (sum < 0 ? "−" : "+") + yen(sum),
          rows: dayRows,
        };
      });
  }, [rows, filter, catInfo]);

  const summary = useMemo(() => {
    let inc = 0;
    let exp = 0;
    for (const t of rows) {
      if (t.entry_type === "income") inc += t.amount;
      else exp += t.amount;
    }
    return { inc, exp, net: inc - exp };
  }, [rows]);

  const [my, mm] = month.split("-").map(Number);
  const monthLabel = `${my}月`;

  return (
    <>
      <main
        style={{ flex: "999 1 520px", minWidth: 0, display: "flex", flexDirection: "column", gap: 20, padding: "24px 28px", boxSizing: "border-box" }}
      >
        <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
          <h1 style={{ margin: 0, fontSize: 28, lineHeight: 1.25 }}>履歴</h1>
          <div style={{ width: 200 }}>
            <FormSelect
              aria-label="月"
              options={monthOptions()}
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            />
          </div>
        </header>

        {fetchError && <p style={{ margin: 0, fontSize: 14, color: "var(--red-600)" }}>{fetchError}</p>}

        <section
          aria-label="今月のサマリー"
          style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(180px, 100%), 1fr))", gap: 16 }}
        >
          <SectionCard eyebrow={`${monthLabel}の収入`} title={yen(summary.inc)} />
          <SectionCard eyebrow={`${monthLabel}の支出`} title={yen(summary.exp)} />
          <SectionCard
            eyebrow={`${monthLabel}の収支`}
            title={(summary.net < 0 ? "−" : "+") + yen(summary.net)}
          />
        </section>

        <div style={{ width: 320, maxWidth: "100%" }}>
          <UnderlineTabs
            tabs={[
              { label: "すべて", value: "all" },
              { label: "支出", value: "expense" },
              { label: "収入", value: "income" },
            ]}
            value={filter}
            onChange={(v) => setFilter(v as "all" | EntryType)}
          />
        </div>

        <section
          aria-label="記録の一覧"
          style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(340px, 100%), 1fr))", gap: 20, alignItems: "start" }}
        >
          {groups.map((g) => (
            <div key={g.date} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", padding: "0 4px" }}>
                <h2 style={{ margin: 0, fontFamily: "var(--font-numeral)", fontSize: 14, fontWeight: 600, letterSpacing: "var(--ls-wide)", color: "var(--text-body)" }}>
                  {g.date}
                </h2>
                <span style={{ fontFamily: "var(--font-numeral)", fontSize: 14, fontWeight: 500, color: "var(--text-muted)" }}>
                  {g.total}
                </span>
              </div>
              <SectionCard flat>
                <div style={{ display: "flex", flexDirection: "column" }}>
                  {g.rows.map((r) => {
                    const color = r.type === "income" ? "var(--blue-600)" : "var(--text-heading)";
                    return (
                      <div
                        key={r.id}
                        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 56, padding: "6px 0", borderTop: "1px solid var(--border-default)" }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                          <span
                            style={{
                              width: 36,
                              height: 36,
                              flex: "none",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              borderRadius: "var(--radius-circle)",
                              background: "var(--blue-100)",
                              color: "var(--blue-700)",
                            }}
                          >
                            <CatIcon name={r.iconName} kMap={kMap} size={18} />
                          </span>
                          <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                            <span style={{ fontSize: 15, fontWeight: 500, color: "var(--text-heading)" }}>{r.memo}</span>
                            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{r.cat}</span>
                          </div>
                        </div>
                        <span style={{ fontFamily: "var(--font-numeral)", fontSize: 16, fontWeight: 600, color }}>
                          {r.type === "income" ? "+" : "−"}{yen(r.amt)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </SectionCard>
            </div>
          ))}
          {!loading && groups.length === 0 && (
            <p style={{ margin: 0, fontSize: 14, color: "var(--text-muted)" }}>
              この月の記録はありません。
            </p>
          )}
        </section>
      </main>
    </>
  );
}
