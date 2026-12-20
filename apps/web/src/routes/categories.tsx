import { createEffect, createSignal, For, Show } from "solid-js";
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
import { css } from "@/lib/utils";

type Type = "expense" | "income";
type EditState = { level: "parent" | "child"; id: string; orig: string } | null;

const EMPTY_TREE: StoredCats = { expense: [], income: [] };

export default function CategoriesPage() {
  const cats = useCategories();
  const [type, setType] = createSignal<Type>("expense");
  const [sel, setSel] = createSignal<Record<Type, string>>({
    expense: "",
    income: "",
  });
  const [newParent, setNewParent] = createSignal("");
  const [newParentIcon, setNewParentIcon] = createSignal("tag");
  const [newChild, setNewChild] = createSignal("");
  const [newChildIcon, setNewChildIcon] = createSignal("tag");
  const [edit, setEdit] = createSignal<EditState>(null);
  const [editName, setEditName] = createSignal("");
  const [editIcon, setEditIcon] = createSignal("tag");
  const [actionError, setActionError] = createSignal<string | null>(null);
  const [busy, setBusy] = createSignal(false);

  const tree = () => cats.tree ?? EMPTY_TREE;
  const loading = () => cats.loading;
  const error = () => cats.error;

  createEffect(() => {
    const t = tree();
    setSel((prev) => ({
      expense: prev.expense || t.expense[0]?.name || "",
      income: prev.income || t.income[0]?.name || "",
    }));
  });

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setActionError(null);
    try {
      await fn();
      await cats.refresh();
    } catch (e) {
      setActionError(
        e instanceof ApiError ? e.message : "操作に失敗しました。",
      );
    } finally {
      setBusy(false);
    }
  };

  const list = () => tree()[type()];
  const cur = () => list().find((p) => p.name === sel()[type()]);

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
        [type()]: prev[type()] === p.name ? "" : prev[type()],
      }));
      setEdit(null);
    });
  };

  const removeChild = (c: { id?: string }) => {
    if (!c.id) return;
    void run(() => deleteCategory(c.id!));
  };

  const saveEdit = () => {
    const e = edit();
    const name = editName().trim();
    if (!e || !name) return;
    if (e.level === "parent") {
      const target = list().find((p) => p.id === e.id);
      if (!target || (name !== e.orig && list().some((p) => p.name === name))) {
        setEdit(null);
        return;
      }
      void run(async () => {
        await updateCategory(e.id, { name, icon: editIcon() });
        setSel((prev) => ({
          ...prev,
          [type()]: prev[type()] === e.orig ? name : prev[type()],
        }));
        setEdit(null);
      });
      return;
    }
    const child = (cur()?.children ?? []).find((c) => c.id === e.id);
    if (
      !child ||
      (name !== e.orig &&
        (cur()?.children ?? []).some((c) => c.name === name && c.id !== e.id))
    ) {
      setEdit(null);
      return;
    }
    void run(async () => {
      await updateCategory(e.id, { name, icon: editIcon() });
      setEdit(null);
    });
  };

  const addParent = () => {
    const name = newParent().trim();
    if (!name || list().some((p) => p.name === name)) return;
    void run(async () => {
      await createCategory({
        type: type(),
        name,
        icon: newParentIcon(),
        sort_order: list().length,
      });
      setSel((prev) => ({ ...prev, [type()]: name }));
      setNewParent("");
      setNewParentIcon("tag");
    });
  };

  const addChild = () => {
    const name = newChild().trim();
    const c = cur();
    if (!name || !c?.id || (c.children ?? []).some((x) => x.name === name))
      return;
    void run(async () => {
      await createCategory({
        type: type(),
        parent_id: c.id,
        name,
        icon: newChildIcon(),
      });
      setNewChild("");
      setNewChildIcon("tag");
    });
  };

  const iconPicker = (
    current: string,
    setIcon: (id: string) => void,
    ariaLabel: string,
  ) => (
    <div
      role="group"
      aria-label={ariaLabel}
      style={css({ display: "flex", "flex-wrap": "wrap", gap: 6 })}
    >
      <For each={ICON_IDS}>
        {(id) => {
          const on = () => id === current;
          const Icon = ICONS[id];
          return (
            <button
              type="button"
              onClick={() => setIcon(id)}
              aria-label={ICON_LABELS[id]}
              aria-pressed={on()}
              style={css({
                width: 40,
                height: 40,
                display: "flex",
                "align-items": "center",
                "justify-content": "center",
                border: 0,
                "border-radius": "var(--radius-circle)",
                background: on() ? "var(--blue-600)" : "var(--surface-sunken)",
                color: on() ? "#ffffff" : "var(--text-body)",
                cursor: "pointer",
              })}
            >
              <Icon size={20} aria-hidden="true" />
            </button>
          );
        }}
      </For>
    </div>
  );

  const editingPanel = (level: "parent" | "child") => (
    <div
      style={css({
        display: "flex",
        "flex-direction": "column",
        gap: 12,
        padding: 16,
        "border-radius": "var(--radius-md)",
        background: "var(--blue-100)",
      })}
    >
      <span
        style={css({
          "font-size": 14,
          "font-weight": 700,
          color: "var(--blue-700)",
        })}
      >
        {level === "parent" ? "大分類を編集" : "小分類を編集"}
      </span>
      <FormInput
        label="名前"
        value={editName()}
        onInput={(e) => setEditName(e.currentTarget.value)}
      />
      {iconPicker(editIcon(), setEditIcon, "アイコン")}
      <div style={css({ display: "flex", gap: 8 })}>
        <ActionButton
          variant="primary"
          size="md"
          disabled={editName().trim() === "" || busy()}
          onClick={saveEdit}
        >
          保存
        </ActionButton>
        <ActionButton variant="ghost" size="md" onClick={() => setEdit(null)}>
          キャンセル
        </ActionButton>
      </div>
    </div>
  );

  const apiError = () => error() ?? actionError();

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
          style={css({ display: "flex", "flex-direction": "column", gap: 8 })}
        >
          <h1 style={css({ margin: 0, "font-size": 28, "line-height": 1.25 })}>
            カテゴリ設定
          </h1>
          <p
            style={css({
              margin: 0,
              "max-width": 680,
              "font-size": 14,
              "line-height": 1.7,
              color: "var(--text-body)",
            })}
          >
            名前とアイコンをつけて、大分類・小分類を自由に追加できます。記録の入力では、大分類
            → 小分類の順に選べます。記録で使用中のカテゴリは削除できません。
          </p>
        </header>

        <Show when={loading()}>
          <p
            style={css({
              margin: 0,
              "font-size": 14,
              color: "var(--text-muted)",
            })}
          >
            読み込み中…
          </p>
        </Show>
        <Show when={apiError()}>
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
              "repeat(auto-fit, minmax(min(320px, 100%), 1fr))",
            gap: 16,
            "align-items": "start",
          })}
        >
          <SectionCard eyebrow="PARENT" title="大分類">
            <div
              style={css({
                display: "flex",
                "flex-direction": "column",
                gap: 16,
                "margin-top": 12,
              })}
            >
              <div style={css({ display: "flex", "flex-direction": "column" })}>
                <For each={list()}>
                  {(p) => {
                    const on = () => cur()?.name === p.name;
                    const Icon = ICONS[p.icon ?? "tag"] ?? ICONS.tag;
                    return (
                      <div
                        style={css({
                          display: "flex",
                          "align-items": "center",
                          gap: 8,
                          padding: "4px 0",
                          "border-top": "1px solid var(--border-default)",
                        })}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSel({ ...sel(), [type()]: p.name });
                            setEdit(null);
                          }}
                          aria-pressed={on()}
                          style={css({
                            flex: 1,
                            "min-width": 0,
                            "min-height": 48,
                            display: "flex",
                            "align-items": "center",
                            "justify-content": "space-between",
                            gap: 8,
                            padding: "0 12px 0 8px",
                            border: 0,
                            "border-radius": "var(--radius-sm)",
                            background: on()
                              ? "var(--blue-100)"
                              : "transparent",
                            color: on()
                              ? "var(--blue-700)"
                              : "var(--text-heading)",
                            "font-family": "inherit",
                            "font-size": 15,
                            "font-weight": on() ? 700 : 500,
                            "text-align": "left",
                            cursor: "pointer",
                          })}
                        >
                          <span
                            style={css({
                              display: "flex",
                              "align-items": "center",
                              gap: 10,
                              "min-width": 0,
                            })}
                          >
                            <span
                              style={css({
                                width: 32,
                                height: 32,
                                flex: "none",
                                display: "flex",
                                "align-items": "center",
                                "justify-content": "center",
                                "border-radius": "var(--radius-circle)",
                                background: on()
                                  ? "var(--surface-card)"
                                  : "var(--blue-100)",
                                color: "var(--blue-700)",
                              })}
                            >
                              <Icon size={18} aria-hidden="true" />
                            </span>
                            <span>{p.name}</span>
                          </span>
                          <span
                            style={css({
                              "font-size": 12,
                              "font-weight": 400,
                              color: "var(--text-muted)",
                            })}
                          >
                            {(p.children ?? []).length
                              ? `小分類 ${(p.children ?? []).length}`
                              : "小分類なし"}
                          </span>
                        </button>
                        <ActionButton
                          variant="ghost"
                          size="sm"
                          disabled={busy()}
                          onClick={() => {
                            if (!p.id) return;
                            setEdit({
                              level: "parent",
                              id: p.id,
                              orig: p.name,
                            });
                            setEditName(p.name);
                            setEditIcon(p.icon ?? "tag");
                          }}
                        >
                          編集
                        </ActionButton>
                        <ActionButton
                          variant="ghost"
                          size="sm"
                          disabled={busy()}
                          onClick={() => removeParent(p)}
                        >
                          削除
                        </ActionButton>
                      </div>
                    );
                  }}
                </For>
                <Show when={!loading() && list().length === 0}>
                  <p
                    style={css({
                      margin: 0,
                      padding: "12px 0",
                      "font-size": 14,
                      color: "var(--text-muted)",
                    })}
                  >
                    大分類がありません。下から追加してください。
                  </p>
                </Show>
              </div>

              <Show when={edit()?.level === "parent"}>
                {editingPanel("parent")}
              </Show>

              <div
                style={css({
                  display: "flex",
                  "flex-direction": "column",
                  gap: 12,
                  "padding-top": 16,
                  "border-top": "1px solid var(--border-default)",
                })}
              >
                <FormInput
                  label="大分類を追加"
                  placeholder="例: ペット"
                  value={newParent()}
                  onInput={(e) => setNewParent(e.currentTarget.value)}
                />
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
                    アイコン
                  </span>
                  {iconPicker(
                    newParentIcon(),
                    setNewParentIcon,
                    "大分類のアイコン",
                  )}
                </div>
                <div>
                  <ActionButton
                    variant="secondary"
                    size="md"
                    disabled={newParent().trim() === "" || busy()}
                    onClick={addParent}
                  >
                    大分類を追加
                  </ActionButton>
                </div>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            eyebrow="CHILD"
            title={cur() ? `${cur()!.name}の小分類` : "小分類"}
          >
            <div
              style={css({
                display: "flex",
                "flex-direction": "column",
                gap: 16,
                "margin-top": 12,
              })}
            >
              <div style={css({ display: "flex", "flex-direction": "column" })}>
                <For each={cur()?.children ?? []}>
                  {(c) => {
                    const Icon = ICONS[c.icon ?? "tag"] ?? ICONS.tag;
                    return (
                      <div
                        style={css({
                          display: "flex",
                          "align-items": "center",
                          "justify-content": "space-between",
                          gap: 8,
                          "min-height": 52,
                          padding: "4px 0 4px 8px",
                          "border-top": "1px solid var(--border-default)",
                        })}
                      >
                        <span
                          style={css({
                            display: "flex",
                            "align-items": "center",
                            gap: 10,
                            "min-width": 0,
                          })}
                        >
                          <span
                            style={css({
                              width: 32,
                              height: 32,
                              flex: "none",
                              display: "flex",
                              "align-items": "center",
                              "justify-content": "center",
                              "border-radius": "var(--radius-circle)",
                              background: "var(--blue-100)",
                              color: "var(--blue-700)",
                            })}
                          >
                            <Icon size={18} aria-hidden="true" />
                          </span>
                          <span
                            style={css({
                              "font-size": 15,
                              color: "var(--text-heading)",
                            })}
                          >
                            {c.name}
                          </span>
                        </span>
                        <span
                          style={css({
                            display: "flex",
                            "align-items": "center",
                            gap: 4,
                          })}
                        >
                          <ActionButton
                            variant="ghost"
                            size="sm"
                            disabled={busy() || !c.id}
                            onClick={() => {
                              if (!c.id) return;
                              setEdit({
                                level: "child",
                                id: c.id,
                                orig: c.name,
                              });
                              setEditName(c.name);
                              setEditIcon(c.icon ?? "tag");
                            }}
                          >
                            編集
                          </ActionButton>
                          <ActionButton
                            variant="ghost"
                            size="sm"
                            disabled={busy() || !c.id}
                            onClick={() => removeChild(c)}
                          >
                            削除
                          </ActionButton>
                        </span>
                      </div>
                    );
                  }}
                </For>
                <Show when={(cur()?.children ?? []).length === 0}>
                  <p
                    style={css({
                      margin: 0,
                      padding: "12px 0",
                      "font-size": 14,
                      color: "var(--text-muted)",
                    })}
                  >
                    {cur()
                      ? "小分類はまだありません。下から追加できます。"
                      : "左の一覧から大分類を選んでください。"}
                  </p>
                </Show>
              </div>

              <Show when={edit()?.level === "child"}>
                {editingPanel("child")}
              </Show>

              <Show when={cur()}>
                <div
                  style={css({
                    display: "flex",
                    "flex-direction": "column",
                    gap: 12,
                    "padding-top": 16,
                    "border-top": "1px solid var(--border-default)",
                  })}
                >
                  <FormInput
                    label="小分類を追加"
                    placeholder="例: 外食"
                    value={newChild()}
                    onInput={(e) => setNewChild(e.currentTarget.value)}
                  />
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
                      アイコン
                    </span>
                    {iconPicker(
                      newChildIcon(),
                      setNewChildIcon,
                      "小分類のアイコン",
                    )}
                  </div>
                  <div>
                    <ActionButton
                      variant="secondary"
                      size="md"
                      disabled={newChild().trim() === "" || busy()}
                      onClick={addChild}
                    >
                      小分類を追加
                    </ActionButton>
                  </div>
                </div>
              </Show>
            </div>
          </SectionCard>
        </div>
      </main>
    </>
  );
}
