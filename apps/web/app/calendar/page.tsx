"use client";

import { useEffect, useMemo, useState } from "react";
import { SectionCard } from "@/components/ui/SectionCard";
import { FormSelect } from "@/components/ui/FormSelect";
import { CatIcon } from "@/components/categories/category-icon";
import { useCategories } from "@/components/categories/use-categories";
import { listTransactions } from "@/lib/api/transactions";
import type { Transaction } from "@/lib/api/types";

const yen = (n: number) => "¥" + n.toLocaleString("ja-JP");
const signed = (n: number) => (n < 0 ? "−" : "+") + yen(Math.abs(n));
const NAMES = ["日", "月", "火", "水", "木", "金", "土"];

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

type DayEntry = {
  id: string;
  isIncome: boolean;
  parentName: string;
  title: string;
  amount: number;
};

type Cell =
  | { blank: true }
  | {
      blank: false;
      n: number;
      inc: string;
      exp: string;
      label: string;
      selected: boolean;
      bg: string;
      ring: string;
      numBg: string;
      numFg: string;
    };

export default function CalendarPage() {
  const { catInfo, kMap, loading } = useCategories();
  const [month, setMonth] = useState(currentMonth);
  const [day, setDay] = useState<number | null>(null);
  const [rows, setRows] = useState<Transaction[]>([]);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [yearStr, monthStr] = month.split("-");
  const YEAR = Number(yearStr);
  const MONTH_INDEX = Number(monthStr) - 1;
  const FIRST = new Date(YEAR, MONTH_INDEX, 1).getDay();
  const DAYS_IN_MONTH = new Date(YEAR, MONTH_INDEX + 1, 0).getDate();
  const now = new Date();
  const isCurrentMonth =
    YEAR === now.getFullYear() && MONTH_INDEX === now.getMonth();
  const TODAY = isCurrentMonth ? now.getDate() : null;
  const selectedDay = day ?? TODAY ?? 1;

  useEffect(() => {
    setDay(null);
  }, [month]);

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

  const byDay = useMemo(() => {
    const map = new Map<number, DayEntry[]>();
    for (const t of rows) {
      const d = Number(t.occurred_on.slice(8, 10));
      const info = catInfo[t.category_id];
      const entry: DayEntry = {
        id: t.id,
        isIncome: t.entry_type === "income",
        parentName: info?.parentName || info?.name || "",
        title: t.memo || info?.name || "",
        amount: t.amount,
      };
      const list = map.get(d) ?? [];
      list.push(entry);
      map.set(d, list);
    }
    return map;
  }, [rows, catInfo]);

  const totalsOf = (d: number) =>
    (byDay.get(d) ?? []).reduce(
      (a, e) => {
        if (e.isIncome) a.inc += e.amount;
        else a.exp += e.amount;
        return a;
      },
      { inc: 0, exp: 0 }
    );

  const cells: Cell[] = [];
  for (let i = 0; i < FIRST; i++) cells.push({ blank: true });
  for (let d = 1; d <= DAYS_IN_MONTH; d++) {
    const t = totalsOf(d);
    const sel = d === selectedDay;
    const isFuture = TODAY !== null && d > TODAY;
    cells.push({
      blank: false,
      n: d,
      inc: t.inc ? "+" + yen(t.inc) : "",
      exp: t.exp ? "−" + yen(t.exp) : "",
      label: `${MONTH_INDEX + 1}月${d}日 ${NAMES[(FIRST + d - 1) % 7]}曜日 収入${yen(t.inc)} 支出${yen(t.exp)}`,
      selected: sel,
      bg: sel
        ? "var(--blue-100)"
        : isFuture
          ? "var(--surface-page)"
          : "var(--surface-card)",
      ring: sel ? "inset 0 0 0 2px var(--blue-600)" : "none",
      numBg: d === TODAY ? "var(--blue-600)" : "transparent",
      numFg:
        d === TODAY
          ? "#ffffff"
          : isFuture
            ? "var(--text-muted)"
            : "var(--text-heading)",
    });
  }
  while (cells.length % 7 !== 0) cells.push({ blank: true });

  const all = [...byDay.values()].flat().reduce(
    (a, e) => {
      if (e.isIncome) a.inc += e.amount;
      else a.exp += e.amount;
      return a;
    },
    { inc: 0, exp: 0 }
  );
  const dt = totalsOf(selectedDay);
  const dayEntries = byDay.get(selectedDay) ?? [];
  const monthLabel = `${MONTH_INDEX + 1}月`;

  return (
    <>
      <main
        style={{ flex: "999 1 520px", minWidth: 0, display: "flex", flexDirection: "column", gap: 20, padding: "24px 28px", boxSizing: "border-box" }}
      >
        <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
          <h1 style={{ margin: 0, fontSize: 28, lineHeight: 1.25 }}>カレンダー</h1>
          <div style={{ width: 180 }}>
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
          style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(150px, 100%), 1fr))", gap: 16 }}
        >
          <SectionCard eyebrow="収入" title={yen(all.inc)} />
          <SectionCard eyebrow="支出" title={yen(all.exp)} />
          <SectionCard eyebrow="収支" title={signed(all.inc - all.exp)} />
        </section>

        <section aria-label="月のカレンダー">
          <SectionCard eyebrow={`${YEAR}.${String(MONTH_INDEX + 1).padStart(2, "0")}`} title="日別の収支">
            <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 6 }}>
                {NAMES.map((w) => (
                  <span key={w} style={{ padding: "4px 6px", fontSize: 12, fontWeight: 500, letterSpacing: "var(--ls-wide)", color: "var(--text-muted)" }}>
                    {w}
                  </span>
                ))}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 6 }}>
                {cells.map((c, i) => {
                  if (c.blank) return <div key={i} />;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setDay(c.n)}
                      aria-label={c.label}
                      aria-pressed={c.selected}
                      style={{
                        minHeight: 100,
                        minWidth: 0,
                        boxSizing: "border-box",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "stretch",
                        gap: 4,
                        padding: 6,
                        border: "1px solid var(--border-default)",
                        borderRadius: "var(--radius-sm)",
                        background: c.bg,
                        boxShadow: c.ring,
                        fontFamily: "var(--font-numeral)",
                        textAlign: "left",
                        cursor: "pointer",
                      }}
                    >
                      <span
                        style={{
                          width: 26,
                          height: 26,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          borderRadius: "var(--radius-circle)",
                          background: c.numBg,
                          color: c.numFg,
                          fontSize: 13,
                          fontWeight: 600,
                        }}
                      >
                        {c.n}
                      </span>
                      <span style={{ fontSize: 12, fontWeight: 600, color: "var(--blue-700)" }}>{c.inc}</span>
                      <span style={{ fontSize: 12, fontWeight: 500, color: "var(--text-heading)" }}>{c.exp}</span>
                    </button>
                  );
                })}
              </div>
              <p style={{ margin: "6px 0 0", fontSize: 12, lineHeight: 1.5, color: "var(--text-muted)" }}>
                青い数字が収入、黒い数字が支出です。日付を選ぶと、右に明細が表示されます。
              </p>
            </div>
          </SectionCard>
        </section>
      </main>

      <aside
        aria-label="選んだ日の明細"
        style={{ flex: "1 1 320px", maxWidth: 380, minWidth: 0, padding: "24px 28px 24px 0", boxSizing: "border-box" }}
      >
        <SectionCard eyebrow="DAY" title={`${monthLabel}${selectedDay}日(${NAMES[(FIRST + selectedDay - 1) % 7]})`}>
          <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 12 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 12 }}>
              {[
                { label: "収入", value: yen(dt.inc), color: "var(--blue-700)", weight: 600 },
                { label: "支出", value: yen(dt.exp), color: "var(--text-heading)", weight: 600 },
                { label: "収支", value: signed(dt.inc - dt.exp), color: "var(--text-heading)", weight: 700 },
              ].map((s) => (
                <div key={s.label} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  <span style={{ fontSize: 12, letterSpacing: "var(--ls-wide)", color: "var(--text-muted)" }}>{s.label}</span>
                  <span style={{ fontFamily: "var(--font-numeral)", fontSize: 15, fontWeight: s.weight, color: s.color }}>{s.value}</span>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              {dayEntries.map((e) => {
                const color = e.isIncome ? "var(--blue-700)" : "var(--text-heading)";
                return (
                  <div
                    key={e.id}
                    style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 56, borderTop: "1px solid var(--border-default)" }}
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
                        <CatIcon name={e.parentName} kMap={kMap} size={18} />
                      </span>
                      <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                        <span style={{ fontSize: 15, fontWeight: 500, color: "var(--text-heading)" }}>{e.title}</span>
                        <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{e.parentName}</span>
                      </div>
                    </div>
                    <span style={{ fontFamily: "var(--font-numeral)", fontSize: 16, fontWeight: 600, color }}>
                      {e.isIncome ? "+" : "−"}{yen(e.amount)}
                    </span>
                  </div>
                );
              })}
              {dayEntries.length === 0 && (
                <p style={{ margin: 0, padding: "12px 0", borderTop: "1px solid var(--border-default)", fontSize: 14, color: "var(--text-muted)" }}>
                  この日の記録はありません。
                </p>
              )}
            </div>
            <a href={`/entry?date=${month}-${String(selectedDay).padStart(2, "0")}`} style={{ fontSize: 13, fontWeight: 500, color: "var(--brand-primary)", textDecoration: "none" }}>
              この日に記録を追加
            </a>
          </div>
        </SectionCard>
      </aside>
    </>
  );
}
