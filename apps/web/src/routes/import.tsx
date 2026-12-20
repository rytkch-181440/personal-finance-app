import { createMemo, createSignal, For, Show } from "solid-js";
import { SectionCard } from "@/components/ui/SectionCard";
import { ActionButton } from "@/components/ui/ActionButton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SelectableTag } from "@/components/ui/SelectableTag";
import { LabeledCheckbox } from "@/components/ui/LabeledCheckbox";
import { FormSelect, type FormSelectOption } from "@/components/ui/FormSelect";
import { UnderlineTabs } from "@/components/ui/UnderlineTabs";
import { CatIcon, buildKMap } from "@/components/categories/category-icon";
import { useCategories } from "@/components/categories/use-categories";
import { css } from "@/lib/utils";

const yen = (n: number) => "¥" + n.toLocaleString("ja-JP");

type Kind = "auto" | "check" | "dup";
type Row = {
  store: string;
  date: string;
  amt: number;
  cat: string;
  kind: Kind;
  checked: boolean;
};

const ROWS: Row[] = [
  {
    store: "○○スーパー 駅前店",
    date: "11/21",
    amt: 4320,
    cat: "食費",
    kind: "auto",
    checked: true,
  },
  {
    store: "□□鉄道 ICチャージ",
    date: "11/20",
    amt: 3000,
    cat: "交通",
    kind: "auto",
    checked: true,
  },
  {
    store: "動画配信サービス",
    date: "11/19",
    amt: 1490,
    cat: "娯楽",
    kind: "auto",
    checked: true,
  },
  {
    store: "△△ドラッグ 中央店",
    date: "11/18",
    amt: 1860,
    cat: "日用品",
    kind: "auto",
    checked: true,
  },
  {
    store: "××ショップ オンライン",
    date: "11/15",
    amt: 6980,
    cat: "",
    kind: "check",
    checked: true,
  },
  {
    store: "△△サービス",
    date: "11/09",
    amt: 2480,
    cat: "",
    kind: "check",
    checked: true,
  },
  {
    store: "○○スーパー 駅前店",
    date: "11/12",
    amt: 4320,
    cat: "食費",
    kind: "dup",
    checked: false,
  },
];

const META: Record<
  Kind,
  { status: string; tone: "success" | "warning" | "info" }
> = {
  auto: { status: "自動分類", tone: "success" },
  check: { status: "要確認", tone: "warning" },
  dup: { status: "重複の可能性", tone: "info" },
};

const STEPS = [
  { label: "ファイル選択", current: false },
  { label: "内容確認", current: true },
  { label: "完了", current: false },
];

export default function ImportPage() {
  const cats = useCategories();
  const kMap = createMemo(() => buildKMap(cats.tree));
  const [filter, setFilter] = createSignal("all");
  const [rows, setRows] = createSignal<Row[]>(ROWS);

  const categories = createMemo<FormSelectOption[]>(() => [
    { label: "選んでください", value: "" },
    ...(
      cats.tree?.expense ?? [
        { name: "食費", children: [] },
        { name: "日用品", children: [] },
        { name: "交通", children: [] },
        { name: "住居・光熱", children: [] },
        { name: "通信", children: [] },
        { name: "娯楽", children: [] },
        { name: "衣服・美容", children: [] },
        { name: "医療", children: [] },
        { name: "その他", children: [] },
      ]
    ).map((p) => ({ label: p.name, value: p.name })),
  ]);

  const formats: FormSelectOption[] = [
    { label: "自動で判定（おすすめ）", value: "auto" },
    { label: "汎用CSV（日付・店名・金額）", value: "generic" },
  ];

  const visible = () =>
    rows().filter((r) => filter() === "all" || r.kind === filter());

  const updateRow = (i: number, patch: Partial<Row>) =>
    setRows((prev) => prev.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  return (
    <>
      <main
        style={css({
          flex: "999 1 520px",
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
          gap: 20,
          padding: "24px 28px",
          "box-sizing": "border-box",
        })}
      >
        <header
          style={css({ display: "flex", flexDirection: "column", gap: 12 })}
        >
          <h1 style={css({ margin: 0, "font-size": 28, "line-height": 1.25 })}>
            カード明細を取り込む
          </h1>
          <ol
            aria-label="取り込みの手順"
            style={css({
              "list-style": "none",
              margin: 0,
              padding: 0,
              display: "flex",
              gap: 20,
              "font-size": 13,
              "letter-spacing": "var(--ls-wide)",
            })}
          >
            <For each={STEPS}>
              {(s, i) => (
                <li
                  aria-current={s.current ? "step" : undefined}
                  style={css({
                    display: "flex",
                    "align-items": "baseline",
                    gap: 4,
                    "font-weight": s.current ? 700 : 400,
                    color: s.current
                      ? "var(--brand-primary)"
                      : "var(--text-muted)",
                  })}
                >
                  <span style={css({ "font-family": "var(--font-numeral)" })}>
                    ({String(i() + 1).padStart(2, "0")})
                  </span>
                  {s.label}
                </li>
              )}
            </For>
          </ol>
        </header>

        <UnderlineTabs
          tabs={[
            { label: "すべて 48", value: "all" },
            { label: "要確認 2", value: "check" },
            { label: "重複の可能性 5", value: "dup" },
          ]}
          value={filter()}
          onChange={setFilter}
        />

        <section aria-label="読み込んだ明細">
          <SectionCard flat>
            <div
              style={css({
                display: "flex",
                flexDirection: "column",
                "overflow-x": "auto",
              })}
            >
              <div
                style={css({
                  "min-width": 640,
                  display: "grid",
                  "grid-template-columns":
                    "minmax(0, 1fr) 72px 200px 112px 100px",
                  "align-items": "center",
                  gap: 12,
                  "min-height": 40,
                  "font-size": 12,
                  "letter-spacing": "var(--ls-wide)",
                  color: "var(--text-muted)",
                })}
              >
                <span>店名</span>
                <span>利用日</span>
                <span>カテゴリ</span>
                <span>状態</span>
                <span style={css({ "text-align": "right" })}>金額</span>
              </div>
              <For each={visible()}>
                {(r) => {
                  const m = META[r.kind];
                  const idx = rows().indexOf(r);
                  return (
                    <div
                      style={css({
                        "min-width": 640,
                        display: "grid",
                        "grid-template-columns":
                          "minmax(0, 1fr) 72px 200px 112px 100px",
                        "align-items": "center",
                        gap: 12,
                        "min-height": 60,
                        "border-top": "1px solid var(--border-default)",
                      })}
                    >
                      <LabeledCheckbox
                        label={r.store}
                        checked={r.checked}
                        onChange={(v) => updateRow(idx, { checked: v })}
                      />
                      <span
                        style={css({
                          "font-family": "var(--font-numeral)",
                          "font-size": 13,
                          color: "var(--text-muted)",
                        })}
                      >
                        {r.date}
                      </span>
                      <div>
                        <Show
                          when={r.kind === "check"}
                          fallback={
                            <SelectableTag>
                              <span
                                style={css({
                                  display: "inline-flex",
                                  "align-items": "center",
                                  gap: 6,
                                })}
                              >
                                <CatIcon name={r.cat} kMap={kMap()} size={16} />
                                {r.cat}
                              </span>
                            </SelectableTag>
                          }
                        >
                          <FormSelect
                            options={categories()}
                            defaultValue=""
                            onChange={(opt) =>
                              updateRow(idx, { cat: opt ?? "" })
                            }
                          />
                        </Show>
                      </div>
                      <div>
                        <StatusBadge tone={m.tone}>{m.status}</StatusBadge>
                      </div>
                      <span
                        style={css({
                          "text-align": "right",
                          "font-family": "var(--font-numeral)",
                          "font-size": 16,
                          "font-weight": 600,
                          color: "var(--text-heading)",
                        })}
                      >
                        {yen(r.amt)}
                      </span>
                    </div>
                  );
                }}
              </For>
              <div
                style={css({
                  "min-width": 640,
                  display: "flex",
                  "align-items": "center",
                  "justify-content": "space-between",
                  "min-height": 52,
                  "border-top": "1px solid var(--border-default)",
                })}
              >
                <span
                  style={css({ "font-size": 14, color: "var(--text-body)" })}
                >
                  ほか 39件
                </span>
                <ActionButton variant="ghost" size="sm">
                  すべて表示
                </ActionButton>
              </div>
            </div>
          </SectionCard>
          <p
            style={css({
              margin: "8px 4px 0",
              "font-size": 12,
              "line-height": 1.5,
              color: "var(--text-muted)",
            })}
          >
            カテゴリをクリックすると変更できます。チェックを入れた明細だけを取り込みます。
          </p>
        </section>
      </main>

      <aside
        aria-label="取り込みの概要"
        style={css({
          flex: "1 1 320px",
          "max-width": 380,
          "min-width": 0,
          padding: "24px 28px 24px 0",
          "box-sizing": "border-box",
          display: "flex",
          "flex-direction": "column",
          gap: 16,
        })}
      >
        <SectionCard eyebrow="FILE" title="meisai_202611.csv">
          <div
            style={css({
              display: "flex",
              "flex-direction": "column",
              gap: 12,
              "margin-top": 12,
            })}
          >
            <span style={css({ "font-size": 14, color: "var(--text-body)" })}>
              48件を読み込みました
            </span>
            <FormSelect
              label="カード会社の形式"
              options={formats}
              defaultValue="auto"
            />
            <div>
              <ActionButton variant="secondary" size="sm">
                ファイルを差し替える
              </ActionButton>
            </div>
          </div>
        </SectionCard>

        <SectionCard eyebrow="SUMMARY" title="43件を取り込みます">
          <div
            style={css({
              display: "flex",
              "flex-direction": "column",
              gap: 16,
              "margin-top": 12,
            })}
          >
            <div style={css({ display: "flex", "flex-direction": "column" })}>
              <For
                each={[
                  {
                    badge: "自動分類",
                    tone: "success" as const,
                    count: "41件",
                  },
                  { badge: "要確認", tone: "warning" as const, count: "2件" },
                  {
                    badge: "重複の可能性（除外）",
                    tone: "info" as const,
                    count: "5件",
                  },
                ]}
              >
                {(s) => (
                  <div
                    style={css({
                      display: "flex",
                      "align-items": "center",
                      "justify-content": "space-between",
                      "min-height": 40,
                      "border-top": "1px solid var(--border-default)",
                    })}
                  >
                    <StatusBadge tone={s.tone}>{s.badge}</StatusBadge>
                    <span
                      style={css({
                        "font-family": "var(--font-numeral)",
                        "font-size": 16,
                        "font-weight": 600,
                        color: "var(--text-heading)",
                      })}
                    >
                      {s.count}
                    </span>
                  </div>
                )}
              </For>
            </div>
            <ActionButton variant="primary" size="lg" class="w-full">
              43件を取り込む
            </ActionButton>
            <p
              style={css({
                margin: 0,
                "font-size": 12,
                "line-height": 1.5,
                color: "var(--text-muted)",
              })}
            >
              カテゴリ未選択の明細は「未分類」として取り込みます。
            </p>
          </div>
        </SectionCard>
      </aside>
    </>
  );
}
