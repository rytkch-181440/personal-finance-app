"use client";

import { useEffect, useState } from "react";
import { SectionCard } from "@/components/ui/SectionCard";
import { ActionButton } from "@/components/ui/ActionButton";
import { FormInput } from "@/components/ui/FormInput";
import { UnderlineTabs } from "@/components/ui/UnderlineTabs";
import { ApiError } from "@/lib/api/client";
import {
  createCategory,
  deleteCategory,
  updateCategory,
} from "@/lib/api/categories";
import {
  ICONS,
  ICON_IDS,
  ICON_LABELS,
  type StoredCats,
} from "@/components/categories/category-icon";
import { useCategories } from "@/components/categories/use-categories";

type Type = "expense" | "income";
type EditState = { level: "parent" | "child"; id: string; orig: string } | null;

const EMPTY_TREE: StoredCats = { expense: [], income: [] };

function CatGlyph({ icon, size = 18 }: { icon?: string; size?: number }) {
  const Icon = ICONS[icon ?? "tag"] ?? ICONS.tag;
  return <Icon size={size} aria-hidden="true" />;
}

export default function CategoriesPage() {
  const { tree: fetchedTree, loading, error, refresh } = useCategories();
  const tree = fetchedTree ?? EMPTY_TREE;
  const [type, setType] = useState<Type>("expense");
  const [sel, setSel] = useState<Record<Type, string>>({ expense: "", income: "" });
  const [newParent, setNewParent] = useState("");
  const [newParentIcon, setNewParentIcon] = useState("tag");
  const [newChild, setNewChild] = useState("");
  const [newChildIcon, setNewChildIcon] = useState("tag");
  const [edit, setEdit] = useState<EditState>(null);
  const [editName, setEditName] = useState("");
  const [editIcon, setEditIcon] = useState("tag");
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setSel((prev) => ({
      expense: prev.expense || tree.expense[0]?.name || "",
      income: prev.income || tree.income[0]?.name || "",
    }));
  }, [tree]);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setActionError(null);
    try {
      await fn();
      await refresh();
    } catch (e) {
      setActionError(
        e instanceof ApiError ? e.message : "操作に失敗しました。"
      );
    } finally {
      setBusy(false);
    }
  };

  const list = tree[type];
  const cur = list.find((p) => p.name === sel[type]);

  const switchType = (v: string) => {
    const t = v as Type;
    setType(t);
    setNewParent("");
    setNewChild("");
    setNewParentIcon("tag");
    setNewChildIcon("tag");
    setEdit(null);
  };

  const removeParent = (p: { id?: string; name: string }) => {
    if (!p.id) return;
    void run(async () => {
      await deleteCategory(p.id!);
      setSel((prev) => ({
        ...prev,
        [type]: prev[type] === p.name ? "" : prev[type],
      }));
      setEdit(null);
    });
  };

  const removeChild = (c: { id?: string }) => {
    if (!c.id) return;
    void run(() => deleteCategory(c.id!));
  };

  const saveEdit = () => {
    const name = editName.trim();
    if (!edit || !name) return;
    if (edit.level === "parent") {
      const target = list.find((p) => p.id === edit.id);
      if (!target || (name !== edit.orig && list.some((p) => p.name === name))) {
        setEdit(null);
        return;
      }
      void run(async () => {
        await updateCategory(edit.id, { name, icon: editIcon });
        setSel((prev) => ({
          ...prev,
          [type]: prev[type] === edit.orig ? name : prev[type],
        }));
        setEdit(null);
      });
      return;
    }
    const child = (cur?.children ?? []).find((c) => c.id === edit.id);
    if (!child || (name !== edit.orig && (cur?.children ?? []).some((c) => c.name === name && c.id !== edit.id))) {
      setEdit(null);
      return;
    }
    void run(async () => {
      await updateCategory(edit.id, { name, icon: editIcon });
      setEdit(null);
    });
  };

  const addParent = () => {
    const name = newParent.trim();
    if (!name || list.some((p) => p.name === name)) return;
    void run(async () => {
      await createCategory({
        type,
        name,
        icon: newParentIcon,
        sort_order: list.length,
      });
      setSel((prev) => ({ ...prev, [type]: name }));
      setNewParent("");
      setNewParentIcon("tag");
    });
  };

  const addChild = () => {
    const name = newChild.trim();
    if (!name || !cur?.id || (cur.children ?? []).some((c) => c.name === name)) return;
    void run(async () => {
      await createCategory({
        type,
        parent_id: cur.id,
        name,
        icon: newChildIcon,
      });
      setNewChild("");
      setNewChildIcon("tag");
    });
  };

  const iconPicker = (current: string, setIcon: (id: string) => void, ariaLabel: string) => (
    <div role="group" aria-label={ariaLabel} style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
      {ICON_IDS.map((id) => {
        const on = id === current;
        const Icon = ICONS[id];
        return (
          <button
            key={id}
            type="button"
            onClick={() => setIcon(id)}
            aria-label={ICON_LABELS[id]}
            aria-pressed={on}
            style={{
              width: 40,
              height: 40,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: 0,
              borderRadius: "var(--radius-circle)",
              background: on ? "var(--blue-600)" : "var(--surface-sunken)",
              color: on ? "#ffffff" : "var(--text-body)",
              cursor: "pointer",
            }}
          >
            <Icon size={20} aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );

  const editingPanel = (level: "parent" | "child") => (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, padding: 16, borderRadius: "var(--radius-md)", background: "var(--blue-100)" }}>
      <span style={{ fontSize: 14, fontWeight: 700, color: "var(--blue-700)" }}>
        {level === "parent" ? "大分類を編集" : "小分類を編集"}
      </span>
      <FormInput label="名前" value={editName} onChange={(e) => setEditName(e.target.value)} />
      {iconPicker(editIcon, setEditIcon, "アイコン")}
      <div style={{ display: "flex", gap: 8 }}>
        <ActionButton variant="primary" size="md" disabled={editName.trim() === "" || busy} onClick={saveEdit}>
          保存
        </ActionButton>
        <ActionButton variant="ghost" size="md" onClick={() => setEdit(null)}>
          キャンセル
        </ActionButton>
      </div>
    </div>
  );

  const apiError = error ?? actionError;

  return (
    <>
      <main
        style={{ flex: "999 1 520px", minWidth: 0, display: "flex", flexDirection: "column", gap: 20, padding: "24px 28px", boxSizing: "border-box" }}
      >
        <header style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <h1 style={{ margin: 0, fontSize: 28, lineHeight: 1.25 }}>カテゴリ設定</h1>
          <p style={{ margin: 0, maxWidth: 680, fontSize: 14, lineHeight: 1.7, color: "var(--text-body)" }}>
            名前とアイコンをつけて、大分類・小分類を自由に追加できます。記録の入力では、大分類 →
            小分類の順に選べます。記録で使用中のカテゴリは削除できません。
          </p>
        </header>

        {loading && <p style={{ margin: 0, fontSize: 14, color: "var(--text-muted)" }}>読み込み中…</p>}
        {apiError && <p style={{ margin: 0, fontSize: 14, color: "var(--red-600)" }}>{apiError}</p>}

        <UnderlineTabs
          tabs={[
            { label: "支出", value: "expense" },
            { label: "収入", value: "income" },
          ]}
          value={type}
          onChange={switchType}
        />

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(320px, 100%), 1fr))", gap: 16, alignItems: "start" }}>
          <SectionCard eyebrow="PARENT" title="大分類">
            <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 12 }}>
              <div style={{ display: "flex", flexDirection: "column" }}>
                {list.map((p) => {
                  const on = cur?.name === p.name;
                  const Icon = ICONS[p.icon ?? "tag"] ?? ICONS.tag;
                  return (
                    <div key={p.name} style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 0", borderTop: "1px solid var(--border-default)" }}>
                      <button
                        type="button"
                        onClick={() => {
                          setSel({ ...sel, [type]: p.name });
                          setEdit(null);
                        }}
                        aria-pressed={on}
                        style={{
                          flex: 1,
                          minWidth: 0,
                          minHeight: 48,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 8,
                          padding: "0 12px 0 8px",
                          border: 0,
                          borderRadius: "var(--radius-sm)",
                          background: on ? "var(--blue-100)" : "transparent",
                          color: on ? "var(--blue-700)" : "var(--text-heading)",
                          fontFamily: "inherit",
                          fontSize: 15,
                          fontWeight: on ? 700 : 500,
                          textAlign: "left",
                          cursor: "pointer",
                        }}
                      >
                        <span style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                          <span
                            style={{
                              width: 32,
                              height: 32,
                              flex: "none",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              borderRadius: "var(--radius-circle)",
                              background: on ? "var(--surface-card)" : "var(--blue-100)",
                              color: "var(--blue-700)",
                            }}
                          >
                            <Icon size={18} aria-hidden="true" />
                          </span>
                          <span>{p.name}</span>
                        </span>
                        <span style={{ fontSize: 12, fontWeight: 400, color: "var(--text-muted)" }}>
                          {(p.children ?? []).length ? `小分類 ${(p.children ?? []).length}` : "小分類なし"}
                        </span>
                      </button>
                      <ActionButton
                        variant="ghost"
                        size="sm"
                        disabled={busy}
                        onClick={() => {
                          if (!p.id) return;
                          setEdit({ level: "parent", id: p.id, orig: p.name });
                          setEditName(p.name);
                          setEditIcon(p.icon ?? "tag");
                        }}
                      >
                        編集
                      </ActionButton>
                      <ActionButton variant="ghost" size="sm" disabled={busy} onClick={() => removeParent(p)}>
                        削除
                      </ActionButton>
                    </div>
                  );
                })}
                {!loading && list.length === 0 && (
                  <p style={{ margin: 0, padding: "12px 0", fontSize: 14, color: "var(--text-muted)" }}>
                    大分類がありません。下から追加してください。
                  </p>
                )}
              </div>

              {edit?.level === "parent" && editingPanel("parent")}

              <div style={{ display: "flex", flexDirection: "column", gap: 12, paddingTop: 16, borderTop: "1px solid var(--border-default)" }}>
                <FormInput label="大分類を追加" placeholder="例: ペット" value={newParent} onChange={(e) => setNewParent(e.target.value)} />
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <span style={{ fontSize: 12, letterSpacing: "var(--ls-wide)", color: "var(--text-muted)" }}>アイコン</span>
                  {iconPicker(newParentIcon, setNewParentIcon, "大分類のアイコン")}
                </div>
                <div>
                  <ActionButton variant="secondary" size="md" disabled={newParent.trim() === "" || busy} onClick={addParent}>
                    大分類を追加
                  </ActionButton>
                </div>
              </div>
            </div>
          </SectionCard>

          <SectionCard eyebrow="CHILD" title={cur ? `${cur.name}の小分類` : "小分類"}>
            <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 12 }}>
              <div style={{ display: "flex", flexDirection: "column" }}>
                {(cur?.children ?? []).map((c) => {
                  const Icon = ICONS[c.icon ?? "tag"] ?? ICONS.tag;
                  return (
                    <div key={c.name} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, minHeight: 52, padding: "4px 0 4px 8px", borderTop: "1px solid var(--border-default)" }}>
                      <span style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                        <span
                          style={{
                            width: 32,
                            height: 32,
                            flex: "none",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            borderRadius: "var(--radius-circle)",
                            background: "var(--blue-100)",
                            color: "var(--blue-700)",
                          }}
                        >
                          <Icon size={18} aria-hidden="true" />
                        </span>
                        <span style={{ fontSize: 15, color: "var(--text-heading)" }}>{c.name}</span>
                      </span>
                      <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                        <ActionButton
                          variant="ghost"
                          size="sm"
                          disabled={busy || !c.id}
                          onClick={() => {
                            if (!c.id) return;
                            setEdit({ level: "child", id: c.id, orig: c.name });
                            setEditName(c.name);
                            setEditIcon(c.icon ?? "tag");
                          }}
                        >
                          編集
                        </ActionButton>
                        <ActionButton variant="ghost" size="sm" disabled={busy || !c.id} onClick={() => removeChild(c)}>
                          削除
                        </ActionButton>
                      </span>
                    </div>
                  );
                })}
                {(cur?.children ?? []).length === 0 && (
                  <p style={{ margin: 0, padding: "12px 0", fontSize: 14, color: "var(--text-muted)" }}>
                    {cur ? "小分類はまだありません。下から追加できます。" : "左の一覧から大分類を選んでください。"}
                  </p>
                )}
              </div>

              {edit?.level === "child" && editingPanel("child")}

              {cur && (
                <div style={{ display: "flex", flexDirection: "column", gap: 12, paddingTop: 16, borderTop: "1px solid var(--border-default)" }}>
                  <FormInput label="小分類を追加" placeholder="例: 外食" value={newChild} onChange={(e) => setNewChild(e.target.value)} />
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <span style={{ fontSize: 12, letterSpacing: "var(--ls-wide)", color: "var(--text-muted)" }}>アイコン</span>
                    {iconPicker(newChildIcon, setNewChildIcon, "小分類のアイコン")}
                  </div>
                  <div>
                    <ActionButton variant="secondary" size="md" disabled={newChild.trim() === "" || busy} onClick={addChild}>
                      小分類を追加
                    </ActionButton>
                  </div>
                </div>
              )}
            </div>
          </SectionCard>
        </div>
      </main>
    </>
  );
}
