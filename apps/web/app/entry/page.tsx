"use client";

import { useCallback, useEffect, useState } from "react";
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
  const { tree: fetchedTree, kMap, catInfo, loading } = useCategories();
  const tree = fetchedTree ?? EMPTY_TREE;
  const [type, setType] = useState<EntryType>("expense");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayISO());
  const [memo, setMemo] = useState("");
  const [parent, setParent] = useState("");
  const [child, setChild] = useState("");
  const [childId, setChildId] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [entries, setEntries] = useState<DisplayEntry[]>([]);

  const loadToday = useCallback(async () => {
    try {
      const rows = await listTransactions({ from: todayISO(), to: todayISO() });
      setEntries(
        rows.map((t: Transaction) => {
          const info = catInfo[t.category_id];
          const leaf = info?.name ?? "";
          return {
            id: t.id,
            memo: t.memo || leaf,
            path: info?.parentName ? `${info.parentName} / ${leaf}` : leaf,
            leafName: leaf,
            type: t.entry_type,
            amt: t.amount,
          };
        })
      );
    } catch {
      // 認証切れなどは apiFetch 側でログインへリダイレクトされる
    }
  }, [catInfo]);

  useEffect(() => {
    void loadToday();
  }, [loadToday]);

  const list: CatParent[] = tree[type];
  const cur = list.find((p) => p.name === parent) ?? list[0] ?? { name: "", children: [] };
  const effectiveParent = cur.name;
  const empty = amount === "" || childId === null;
  const path = child ? `${effectiveParent} / ${child}` : effectiveParent;

  const switchType = (v: string) => {
    const t = v as EntryType;
    const first = tree[t][0];
    setType(t);
    setParent(first?.name ?? "");
    setChild("");
    setChildId(null);
    setSaved(false);
    setSaveError(null);
  };

  useEffect(() => {
    if (!parent && list[0]) setParent(list[0].name);
  }, [list, parent]);

  const selectParent = (name: string) => {
    setParent(name);
    setChild("");
    setChildId(null);
    setSaved(false);
    setSaveError(null);
  };

  const selectChild = (name: string, id?: string) => {
    if (child === name) {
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
    if (!childId) return;
    setSaving(true);
    setSaveError(null);
    try {
      await createTransaction({
        category_id: childId,
        occurred_on: date,
        entry_type: type,
        amount: Number(amount),
        memo: memo || null,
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
        style={{ flex: "999 1 520px", minWidth: 0, display: "flex", flexDirection: "column", gap: 20, padding: "24px 28px", boxSizing: "border-box" }}
      >
      <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
          <h1 style={{ margin: 0, fontSize: 28, lineHeight: 1.25 }}>記録を追加</h1>
          <StatusBadge tone="info">{todayLabel()}</StatusBadge>
        </header>

        <SectionCard eyebrow="NEW ENTRY" title="金額とカテゴリを選ぶだけ">
          <div style={{ display: "flex", flexDirection: "column", gap: 20, marginTop: 12 }}>
            <UnderlineTabs
              tabs={[
                { label: "支出", value: "expense" },
                { label: "収入", value: "income" },
              ]}
              value={type}
              onChange={switchType}
            />

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(min(200px, 100%), 1fr))",
                gap: 16,
              }}
            >
              <FormInput
                label="金額（円）"
                placeholder="0"
                inputMode="numeric"
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, "").slice(0, 8))}
              />
              <FormInput label="日付" type="date" value={date} onChange={(e) => { setDate(e.target.value); setSaved(false); }} />
              <FormInput
                label="メモ（任意）"
                placeholder="例: ランチ"
                value={memo}
                onChange={(e) => { setMemo(e.target.value); setSaved(false); }}
              />
            </div>

            <section aria-label="カテゴリ" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <h2 style={{ margin: 0, fontSize: 16 }}>カテゴリ</h2>
                <a href="/categories" style={{ fontSize: 13, fontWeight: 500, color: "var(--brand-primary)", textDecoration: "none" }}>
                  カテゴリを編集
                </a>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <span style={{ fontSize: 12, letterSpacing: "var(--ls-wide)", color: "var(--text-muted)" }}>大分類</span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {list.map((p) => (
                    <SelectableTag
                      key={p.name}
                      selected={p.name === cur.name}
                      onClick={() => selectParent(p.name)}
                    >
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <CatIcon name={p.name} kMap={kMap} size={16} />
                        {p.name}
                      </span>
                    </SelectableTag>
                  ))}
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <span style={{ fontSize: 12, letterSpacing: "var(--ls-wide)", color: "var(--text-muted)" }}>
                  小分類（{cur.name}）
                </span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, minHeight: 36, alignItems: "center" }}>
                  {(cur.children ?? []).map((c) => {
                    const cn = typeof c === "string" ? c : c.name;
                    const ci = typeof c === "string" ? undefined : c.icon;
                    const cid = typeof c === "string" ? undefined : c.id;
                    return (
                      <SelectableTag
                        key={cn}
                        selected={child === cn}
                        onClick={() => selectChild(cn, cid)}
                      >
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                          <CatIcon name={cn} kMap={{ [cn]: ci ?? "", ...kMap }} size={16} />
                          {cn}
                        </span>
                      </SelectableTag>
                    );
                  })}
                  {(cur.children ?? []).length === 0 && (
                    <span style={{ fontSize: 13, color: "var(--text-muted)" }}>この大分類には小分類がありません。カテゴリ設定で追加してください。</span>
                  )}
                </div>
              </div>
            </section>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                flexWrap: "wrap",
                paddingTop: 4,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span style={{ fontSize: 13, color: "var(--text-muted)" }}>選択中</span>
                <StatusBadge tone="info">{path}</StatusBadge>
                {saved && <StatusBadge tone="success">記録しました</StatusBadge>}
                {saveError && <StatusBadge tone="danger">{saveError}</StatusBadge>}
              </div>
              <ActionButton variant="primary" size="lg" disabled={empty || saving} onClick={save}>
                {saving ? "記録中…" : type === "expense" ? "支出を記録する" : "収入を記録する"}
              </ActionButton>
            </div>
          </div>
        </SectionCard>
      </main>

      <aside aria-label="今日の記録" style={{ flex: "1 1 320px", maxWidth: 380, minWidth: 0, padding: "24px 28px 24px 0", boxSizing: "border-box" }}>
        <SectionCard eyebrow="TODAY" title="今日の記録">
          <div style={{ display: "flex", flexDirection: "column", marginTop: 8 }}>
            {entries.map((e) => {
              const color = e.type === "income" ? "var(--blue-600)" : "var(--text-heading)";
              return (
                <div
                  key={e.id}
                  style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 60, borderTop: "1px solid var(--border-default)" }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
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
                      <CatIcon name={e.leafName} kMap={kMap} size={18} />
                    </span>
                    <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                      <span style={{ fontSize: 15, fontWeight: 500, color: "var(--text-heading)" }}>{e.memo}</span>
                      <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{e.path}</span>
                    </div>
                  </div>
                  <span style={{ fontFamily: "var(--font-numeral)", fontSize: 16, fontWeight: 600, color }}>
                    {e.type === "income" ? "+" : "−"}{yen(e.amt)}
                  </span>
                </div>
              );
            })}
            {!loading && entries.length === 0 && (
              <p style={{ margin: 0, padding: "12px 0", fontSize: 14, color: "var(--text-muted)" }}>
                今日はまだ記録がありません。
              </p>
            )}
          </div>
        </SectionCard>
      </aside>
    </>
  );
}
