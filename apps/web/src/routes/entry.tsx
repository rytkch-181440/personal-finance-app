import { createEffect, createSignal, For, Show } from "solid-js";
import { SectionCard } from "@/components/ui/SectionCard";
import { ActionButton } from "@/components/ui/ActionButton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { FormInput } from "@/components/ui/FormInput";
import { UnderlineTabs } from "@/components/ui/UnderlineTabs";
import { SelectableTag } from "@/components/ui/SelectableTag";
import {
  CatIcon,
  type CatParent,
  type StoredCats,
} from "@/components/categories/category-icon";
import { useCategories } from "@/components/categories/use-categories";
import { createTransaction, listTransactions } from "@/lib/api/transactions";
import type { EntryType, Transaction } from "@/lib/api/types";
import { css } from "@/lib/utils";

const yen = (n: number) => "¥" + n.toLocaleString("ja-JP");
const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function todayLabel() {
  const d = new Date();
  return `今日 ${d.getMonth() + 1}/${d.getDate()}(${WEEKDAYS[d.getDay()]})`;
}

const EMPTY_TREE: StoredCats = { expense: [], income: [] };

type DisplayEntry = {
  id: string;
  memo: string;
  path: string;
  leafName: string;
  type: EntryType;
  amt: number;
};

export default function EntryPage() {
  const cats = useCategories();
  const [type, setType] = createSignal<EntryType>("expense");
  const [amount, setAmount] = createSignal("");
  const [date, setDate] = createSignal(todayISO());
  const [memo, setMemo] = createSignal("");
  const [parent, setParent] = createSignal("");
  const [child, setChild] = createSignal("");
  const [childId, setChildId] = createSignal<string | null>(null);
  const [saved, setSaved] = createSignal(false);
  const [saving, setSaving] = createSignal(false);
  const [saveError, setSaveError] = createSignal<string | null>(null);
  const [entries, setEntries] = createSignal<DisplayEntry[]>([]);

  const tree = () => cats.tree ?? EMPTY_TREE;
  const kMap = () => cats.kMap;
  const catInfo = () => cats.catInfo;
  const loading = () => cats.loading;

  const loadToday = async () => {
    try {
      const rows = await listTransactions({ from: todayISO(), to: todayISO() });
      const info = catInfo();
      setEntries(
        rows.map((t: Transaction) => {
          const ci = info[t.category_id];
          const leaf = ci?.name ?? "";
          return {
            id: t.id,
            memo: t.memo || leaf,
            path: ci?.parentName ? `${ci.parentName} / ${leaf}` : leaf,
            leafName: leaf,
            type: t.entry_type,
            amt: t.amount,
          };
        }),
      );
    } catch {
      // 認証切れなどは apiFetch 側でログインへリダイレクトされる
    }
  };

  createEffect(() => {
    void loadToday();
  });

  const list = () => tree()[type()] as CatParent[];
  const cur = () =>
    list().find((p) => p.name === parent()) ??
    list()[0] ?? { name: "", children: [] };
  const effectiveParent = () => cur().name;
  const empty = () => amount() === "" || childId() === null;
  const path = () =>
    child() ? `${effectiveParent()} / ${child()}` : effectiveParent();

  const switchType = (v: string) => {
    const t = v as EntryType;
    const first = tree()[t][0];
    setType(t);
    setParent(first?.name ?? "");
    setChild("");
    setChildId(null);
    setSaved(false);
    setSaveError(null);
  };

  createEffect(() => {
    const l = list();
    if (!parent() && l[0]) setParent(l[0].name);
  });

  const selectParent = (name: string) => {
    setParent(name);
    setChild("");
    setChildId(null);
    setSaved(false);
    setSaveError(null);
  };

  const selectChild = (name: string, id?: string) => {
    if (child() === name) {
      setChild("");
      setChildId(null);
    } else {
      setChild(name);
      setChildId(id ?? null);
    }
    setSaved(false);
    setSaveError(null);
  };

  const save = async () => {
    const cid = childId();
    if (!cid) return;
    setSaving(true);
    setSaveError(null);
    try {
      await createTransaction({
        category_id: cid,
        occurred_on: date(),
        entry_type: type(),
        amount: Number(amount()),
        memo: memo() || null,
        source: "manual",
      });
      setAmount("");
      setMemo("");
      setSaved(true);
      await loadToday();
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "記録に失敗しました。");
    } finally {
      setSaving(false);
    }
  };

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
            記録を追加
          </h1>
          <StatusBadge tone="info">{todayLabel()}</StatusBadge>
        </header>

        <SectionCard eyebrow="NEW ENTRY" title="金額とカテゴリを選ぶだけ">
          <div
            style={css({
              display: "flex",
              "flex-direction": "column",
              gap: 20,
              "margin-top": 12,
            })}
          >
            <UnderlineTabs
              tabs={[
                { label: "支出", value: "expense" },
                { label: "収入", value: "income" },
              ]}
              value={type()}
              onChange={switchType}
            />

            <div
              style={css({
                display: "grid",
                "grid-template-columns":
                  "repeat(auto-fit, minmax(min(200px, 100%), 1fr))",
                gap: 16,
              })}
            >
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
              <FormInput
                label="日付"
                type="date"
                value={date()}
                onInput={(e) => {
                  setDate(e.currentTarget.value);
                  setSaved(false);
                }}
              />
              <FormInput
                label="メモ（任意）"
                placeholder="例: ランチ"
                value={memo()}
                onInput={(e) => {
                  setMemo(e.currentTarget.value);
                  setSaved(false);
                }}
              />
            </div>

            <section
              aria-label="カテゴリ"
              style={css({
                display: "flex",
                "flex-direction": "column",
                gap: 14,
              })}
            >
              <div
                style={css({
                  display: "flex",
                  "align-items": "baseline",
                  "justify-content": "space-between",
                  gap: 12,
                  "flex-wrap": "wrap",
                })}
              >
                <h2 style={css({ margin: 0, "font-size": 16 })}>カテゴリ</h2>
                <a
                  href="/categories"
                  style={css({
                    "font-size": 13,
                    "font-weight": 500,
                    color: "var(--brand-primary)",
                    "text-decoration": "none",
                  })}
                >
                  カテゴリを編集
                </a>
              </div>

              <div
                style={css({
                  display: "flex",
                  "flex-direction": "column",
                  gap: 8,
                })}
              >
                <span
                  style={css({
                    "font-size": 12,
                    "letter-spacing": "var(--ls-wide)",
                    color: "var(--text-muted)",
                  })}
                >
                  大分類
                </span>
                <div
                  style={css({ display: "flex", "flex-wrap": "wrap", gap: 8 })}
                >
                  <For each={list()}>
                    {(p) => (
                      <SelectableTag
                        selected={p.name === cur().name}
                        onClick={() => selectParent(p.name)}
                      >
                        <span
                          style={css({
                            display: "inline-flex",
                            "align-items": "center",
                            gap: 6,
                          })}
                        >
                          <CatIcon name={p.name} kMap={kMap()} size={16} />
                          {p.name}
                        </span>
                      </SelectableTag>
                    )}
                  </For>
                </div>
              </div>

              <div
                style={css({
                  display: "flex",
                  "flex-direction": "column",
                  gap: 8,
                })}
              >
                <span
                  style={css({
                    "font-size": 12,
                    "letter-spacing": "var(--ls-wide)",
                    color: "var(--text-muted)",
                  })}
                >
                  小分類（{cur().name}）
                </span>
                <div
                  style={css({
                    display: "flex",
                    "flex-wrap": "wrap",
                    gap: 8,
                    "min-height": 36,
                    "align-items": "center",
                  })}
                >
                  <For each={cur().children ?? []}>
                    {(c) => {
                      const cn = typeof c === "string" ? c : c.name;
                      const ci = typeof c === "string" ? undefined : c.icon;
                      const cid = typeof c === "string" ? undefined : c.id;
                      return (
                        <SelectableTag
                          selected={child() === cn}
                          onClick={() => selectChild(cn, cid)}
                        >
                          <span
                            style={css({
                              display: "inline-flex",
                              "align-items": "center",
                              gap: 6,
                            })}
                          >
                            <CatIcon
                              name={cn}
                              kMap={{ [cn]: ci ?? "", ...kMap() }}
                              size={16}
                            />
                            {cn}
                          </span>
                        </SelectableTag>
                      );
                    }}
                  </For>
                  <Show when={(cur().children ?? []).length === 0}>
                    <span
                      style={css({
                        "font-size": 13,
                        color: "var(--text-muted)",
                      })}
                    >
                      この大分類には小分類がありません。カテゴリ設定で追加してください。
                    </span>
                  </Show>
                </div>
              </div>
            </section>

            <div
              style={css({
                display: "flex",
                "align-items": "center",
                "justify-content": "space-between",
                gap: 12,
                "flex-wrap": "wrap",
                "padding-top": 4,
              })}
            >
              <div
                style={css({
                  display: "flex",
                  "align-items": "center",
                  gap: 8,
                  "flex-wrap": "wrap",
                })}
              >
                <span
                  style={css({ "font-size": 13, color: "var(--text-muted)" })}
                >
                  選択中
                </span>
                <StatusBadge tone="info">{path()}</StatusBadge>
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
                disabled={empty() || saving()}
                onClick={save}
              >
                {saving()
                  ? "記録中…"
                  : type() === "expense"
                    ? "支出を記録する"
                    : "収入を記録する"}
              </ActionButton>
            </div>
          </div>
        </SectionCard>
      </main>

      <aside
        aria-label="今日の記録"
        style={css({
          flex: "1 1 320px",
          "max-width": 380,
          "min-width": 0,
          padding: "24px 28px 24px 0",
          "box-sizing": "border-box",
        })}
      >
        <SectionCard eyebrow="TODAY" title="今日の記録">
          <div
            style={css({
              display: "flex",
              "flex-direction": "column",
              "margin-top": 8,
            })}
          >
            <For each={entries()}>
              {(e) => {
                const color =
                  e.type === "income"
                    ? "var(--blue-600)"
                    : "var(--text-heading)";
                return (
                  <div
                    style={css({
                      display: "flex",
                      "align-items": "center",
                      "justify-content": "space-between",
                      gap: 12,
                      "min-height": 60,
                      "border-top": "1px solid var(--border-default)",
                    })}
                  >
                    <div
                      style={css({
                        display: "flex",
                        "align-items": "center",
                        gap: 10,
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
                        <CatIcon name={e.leafName} kMap={kMap()} size={18} />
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
                          {e.memo}
                        </span>
                        <span
                          style={css({
                            "font-size": 12,
                            color: "var(--text-muted)",
                          })}
                        >
                          {e.path}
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
                      {e.type === "income" ? "+" : "−"}
                      {yen(e.amt)}
                    </span>
                  </div>
                );
              }}
            </For>
            <Show when={!loading() && entries().length === 0}>
              <p
                style={css({
                  margin: 0,
                  padding: "12px 0",
                  "font-size": 14,
                  color: "var(--text-muted)",
                })}
              >
                今日はまだ記録がありません。
              </p>
            </Show>
          </div>
        </SectionCard>
      </aside>
    </>
  );
}
