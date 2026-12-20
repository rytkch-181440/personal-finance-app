import {
  createEffect,
  createMemo,
  createSignal,
  For,
  onCleanup,
  Show,
} from "solid-js";
import { SectionCard } from "@/components/ui/SectionCard";
import { FormSelect } from "@/components/ui/FormSelect";
import { CatIcon } from "@/components/categories/category-icon";
import { useCategories } from "@/components/categories/use-categories";
import { listTransactions } from "@/lib/api/transactions";
import type { Transaction } from "@/lib/api/types";
import { css } from "@/lib/utils";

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
  const cats = useCategories();
  const [month, setMonth] = createSignal(currentMonth());
  const [day, setDay] = createSignal<number | null>(null);
  const [rows, setRows] = createSignal<Transaction[]>([]);
  const [fetchError, setFetchError] = createSignal<string | null>(null);

  createEffect(() => {
    setDay(null);
    const m = month();
    let cancelled = false;
    const { from, to } = monthRange(m);
    listTransactions({ from, to })
      .then((data) => {
        if (!cancelled) {
          setRows(data);
          setFetchError(null);
        }
      })
      .catch((e) => {
        if (!cancelled)
          setFetchError(
            e instanceof Error ? e.message : "取得に失敗しました。",
          );
      });
    onCleanup(() => {
      cancelled = true;
    });
  });

  const meta = createMemo(() => {
    const [yearStr, monthStr] = month().split("-");
    const YEAR = Number(yearStr);
    const MONTH_INDEX = Number(monthStr) - 1;
    const FIRST = new Date(YEAR, MONTH_INDEX, 1).getDay();
    const DAYS_IN_MONTH = new Date(YEAR, MONTH_INDEX + 1, 0).getDate();
    const now = new Date();
    const isCurrentMonth =
      YEAR === now.getFullYear() && MONTH_INDEX === now.getMonth();
    const TODAY = isCurrentMonth ? now.getDate() : null;
    const selectedDay = day() ?? TODAY ?? 1;
    return { YEAR, MONTH_INDEX, FIRST, DAYS_IN_MONTH, TODAY, selectedDay };
  });

  const byDay = createMemo(() => {
    const catInfo = cats.catInfo;
    const map = new Map<number, DayEntry[]>();
    for (const t of rows()) {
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
  });

  const totalsOf = (d: number) =>
    (byDay().get(d) ?? []).reduce(
      (a, e) => {
        if (e.isIncome) a.inc += e.amount;
        else a.exp += e.amount;
        return a;
      },
      { inc: 0, exp: 0 },
    );

  const cells = createMemo<Cell[]>(() => {
    const { FIRST, DAYS_IN_MONTH, TODAY, MONTH_INDEX, selectedDay } = meta();
    const out: Cell[] = [];
    for (let i = 0; i < FIRST; i++) out.push({ blank: true });
    for (let d = 1; d <= DAYS_IN_MONTH; d++) {
      const t = totalsOf(d);
      const sel = d === selectedDay;
      const isFuture = TODAY !== null && d > TODAY;
      out.push({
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
    while (out.length % 7 !== 0) out.push({ blank: true });
    return out;
  });

  const all = createMemo(() =>
    [...byDay().values()].flat().reduce(
      (a, e) => {
        if (e.isIncome) a.inc += e.amount;
        else a.exp += e.amount;
        return a;
      },
      { inc: 0, exp: 0 },
    ),
  );
  const dayEntries = () => byDay().get(meta().selectedDay) ?? [];
  const dt = () => totalsOf(meta().selectedDay);
  const monthLabel = () => `${meta().MONTH_INDEX + 1}月`;

  return (
    <>
      <main
        style={css({
          flex: "999 1 520px",
          "min-width": 0,
          display: "flex",
          "flex-direction": "column",
          gap: 20,
          padding: "24px 28px",
          "box-sizing": "border-box",
        })}
      >
        <header
          style={css({
            display: "flex",
            "align-items": "center",
            "justify-content": "space-between",
            gap: 16,
            "flex-wrap": "wrap",
          })}
        >
          <h1 style={css({ margin: 0, "font-size": 28, "line-height": 1.25 })}>
            カレンダー
          </h1>
          <div style={css({ width: 180 })}>
            <FormSelect
              aria-label="月"
              options={monthOptions()}
              value={month()}
              onChange={(v) => v && setMonth(v)}
            />
          </div>
        </header>

        <Show when={fetchError()}>
          {(err) => (
            <p
              style={css({
                margin: 0,
                "font-size": 14,
                color: "var(--red-600)",
              })}
            >
              {err()}
            </p>
          )}
        </Show>

        <section
          aria-label="今月のサマリー"
          style={css({
            display: "grid",
            "grid-template-columns":
              "repeat(auto-fit, minmax(min(150px, 100%), 1fr))",
            gap: 16,
          })}
        >
          <SectionCard eyebrow="収入" title={yen(all().inc)} />
          <SectionCard eyebrow="支出" title={yen(all().exp)} />
          <SectionCard eyebrow="収支" title={signed(all().inc - all().exp)} />
        </section>

        <section aria-label="月のカレンダー">
          <SectionCard
            eyebrow={`${meta().YEAR}.${String(meta().MONTH_INDEX + 1).padStart(2, "0")}`}
            title="日別の収支"
          >
            <div
              style={css({
                display: "flex",
                "flex-direction": "column",
                gap: 6,
                "margin-top": 12,
              })}
            >
              <div
                style={css({
                  display: "grid",
                  "grid-template-columns": "repeat(7, minmax(0, 1fr))",
                  gap: 6,
                })}
              >
                <For each={NAMES}>
                  {(w) => (
                    <span
                      style={css({
                        padding: "4px 6px",
                        "font-size": 12,
                        "font-weight": 500,
                        "letter-spacing": "var(--ls-wide)",
                        color: "var(--text-muted)",
                      })}
                    >
                      {w}
                    </span>
                  )}
                </For>
              </div>
              <div
                style={css({
                  display: "grid",
                  "grid-template-columns": "repeat(7, minmax(0, 1fr))",
                  gap: 6,
                })}
              >
                <For each={cells()}>
                  {(c) => {
                    if (c.blank) return <div />;
                    return (
                      <button
                        type="button"
                        onClick={() => setDay(c.n)}
                        aria-label={c.label}
                        aria-pressed={c.selected}
                        style={css({
                          "min-height": 100,
                          "min-width": 0,
                          "box-sizing": "border-box",
                          display: "flex",
                          "flex-direction": "column",
                          "align-items": "stretch",
                          gap: 4,
                          padding: 6,
                          border: "1px solid var(--border-default)",
                          "border-radius": "var(--radius-sm)",
                          background: c.bg,
                          "box-shadow": c.ring,
                          "font-family": "var(--font-numeral)",
                          "text-align": "left",
                          cursor: "pointer",
                        })}
                      >
                        <span
                          style={css({
                            width: 26,
                            height: 26,
                            display: "flex",
                            "align-items": "center",
                            "justify-content": "center",
                            "border-radius": "var(--radius-circle)",
                            background: c.numBg,
                            color: c.numFg,
                            "font-size": 13,
                            "font-weight": 600,
                          })}
                        >
                          {c.n}
                        </span>
                        <span
                          style={css({
                            "font-size": 12,
                            "font-weight": 600,
                            color: "var(--blue-700)",
                          })}
                        >
                          {c.inc}
                        </span>
                        <span
                          style={css({
                            "font-size": 12,
                            "font-weight": 500,
                            color: "var(--text-heading)",
                          })}
                        >
                          {c.exp}
                        </span>
                      </button>
                    );
                  }}
                </For>
              </div>
              <p
                style={css({
                  margin: "6px 0 0",
                  "font-size": 12,
                  "line-height": 1.5,
                  color: "var(--text-muted)",
                })}
              >
                青い数字が収入、黒い数字が支出です。日付を選ぶと、右に明細が表示されます。
              </p>
            </div>
          </SectionCard>
        </section>
      </main>

      <aside
        aria-label="選んだ日の明細"
        style={css({
          flex: "1 1 320px",
          "max-width": 380,
          "min-width": 0,
          padding: "24px 28px 24px 0",
          "box-sizing": "border-box",
        })}
      >
        <SectionCard
          eyebrow="DAY"
          title={`${monthLabel()}${meta().selectedDay}日(${NAMES[(meta().FIRST + meta().selectedDay - 1) % 7]})`}
        >
          <div
            style={css({
              display: "flex",
              "flex-direction": "column",
              gap: 16,
              "margin-top": 12,
            })}
          >
            <div
              style={css({
                display: "grid",
                "grid-template-columns": "repeat(3, minmax(0, 1fr))",
                gap: 12,
              })}
            >
              <For
                each={[
                  {
                    label: "収入",
                    value: yen(dt().inc),
                    color: "var(--blue-700)",
                    weight: 600,
                  },
                  {
                    label: "支出",
                    value: yen(dt().exp),
                    color: "var(--text-heading)",
                    weight: 600,
                  },
                  {
                    label: "収支",
                    value: signed(dt().inc - dt().exp),
                    color: "var(--text-heading)",
                    weight: 700,
                  },
                ]}
              >
                {(s) => (
                  <div
                    style={css({
                      display: "flex",
                      "flex-direction": "column",
                      gap: 2,
                    })}
                  >
                    <span
                      style={css({
                        "font-size": 12,
                        "letter-spacing": "var(--ls-wide)",
                        color: "var(--text-muted)",
                      })}
                    >
                      {s.label}
                    </span>
                    <span
                      style={css({
                        "font-family": "var(--font-numeral)",
                        "font-size": 15,
                        "font-weight": s.weight,
                        color: s.color,
                      })}
                    >
                      {s.value}
                    </span>
                  </div>
                )}
              </For>
            </div>
            <div style={css({ display: "flex", "flex-direction": "column" })}>
              <For each={dayEntries()}>
                {(e) => {
                  const color = e.isIncome
                    ? "var(--blue-700)"
                    : "var(--text-heading)";
                  return (
                    <div
                      style={css({
                        display: "flex",
                        "align-items": "center",
                        "justify-content": "space-between",
                        gap: 12,
                        "min-height": 56,
                        "border-top": "1px solid var(--border-default)",
                      })}
                    >
                      <div
                        style={css({
                          display: "flex",
                          "align-items": "center",
                          gap: 12,
                          "min-width": 0,
                        })}
                      >
                        <span
                          style={css({
                            width: 36,
                            height: 36,
                            flex: "none",
                            display: "flex",
                            "align-items": "center",
                            "justify-content": "center",
                            "border-radius": "var(--radius-circle)",
                            background: "var(--blue-100)",
                            color: "var(--blue-700)",
                          })}
                        >
                          <CatIcon
                            name={e.parentName}
                            kMap={cats.kMap}
                            size={18}
                          />
                        </span>
                        <div
                          style={css({
                            display: "flex",
                            "flex-direction": "column",
                            "min-width": 0,
                          })}
                        >
                          <span
                            style={css({
                              "font-size": 15,
                              "font-weight": 500,
                              color: "var(--text-heading)",
                            })}
                          >
                            {e.title}
                          </span>
                          <span
                            style={css({
                              "font-size": 12,
                              color: "var(--text-muted)",
                            })}
                          >
                            {e.parentName}
                          </span>
                        </div>
                      </div>
                      <span
                        style={css({
                          "font-family": "var(--font-numeral)",
                          "font-size": 16,
                          "font-weight": 600,
                          color,
                        })}
                      >
                        {e.isIncome ? "+" : "−"}
                        {yen(e.amount)}
                      </span>
                    </div>
                  );
                }}
              </For>
              <Show when={dayEntries().length === 0}>
                <p
                  style={css({
                    margin: 0,
                    padding: "12px 0",
                    "border-top": "1px solid var(--border-default)",
                    "font-size": 14,
                    color: "var(--text-muted)",
                  })}
                >
                  この日の記録はありません。
                </p>
              </Show>
            </div>
            <a
              href={`/entry?date=${month()}-${String(meta().selectedDay).padStart(2, "0")}`}
              style={css({
                "font-size": 13,
                "font-weight": 500,
                color: "var(--brand-primary)",
                "text-decoration": "none",
              })}
            >
              この日に記録を追加
            </a>
          </div>
        </SectionCard>
      </aside>
    </>
  );
}
