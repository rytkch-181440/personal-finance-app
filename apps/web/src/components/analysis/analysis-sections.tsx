import { For, Show } from "solid-js";
import { Sparkles } from "lucide-solid";
import { SectionCard } from "@/components/ui/SectionCard";
import { ActionButton } from "@/components/ui/ActionButton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SelectableTag } from "@/components/ui/SelectableTag";
import { UnderlineTabs } from "@/components/ui/UnderlineTabs";
import { FormSelect } from "@/components/ui/FormSelect";
import { iconFor } from "@/components/categories/category-icon";
import type { ViewModel } from "@/lib/analysis/analysis-data";
import { css } from "@/lib/utils";

export function PeriodControls(props: {
  vm: ViewModel;
  unit: "month" | "year";
  month: string;
  year: string;
  onUnitChange: (value: string) => void;
  onMonthChange: (value: string) => void;
  onYearChange: (value: string) => void;
}) {
  return (
    <div class="flex flex-wrap items-end gap-4">
      <div class="w-[140px]">
        <UnderlineTabs
          tabs={[
            { label: "月", value: "month" },
            { label: "年", value: "year" },
          ]}
          value={props.unit}
          onChange={props.onUnitChange}
        />
      </div>
      <div class="w-[200px]">
        <FormSelect
          aria-label="期間"
          options={
            props.unit === "month"
              ? props.vm.monthOptions
              : props.vm.yearOptions
          }
          value={props.unit === "month" ? props.month : props.year}
          onChange={(value) =>
            props.unit === "month"
              ? props.onMonthChange(value ?? "")
              : props.onYearChange(value ?? "")
          }
        />
      </div>
    </div>
  );
}

export function AnalysisSections(props: {
  vm: ViewModel;
  kMap: Record<string, string>;
  onFilterChange: (value: string) => void;
}) {
  const vm = () => props.vm;
  return (
    <>
      <section aria-label="AIによる分析">
        <SectionCard
          eyebrow="AI INSIGHT"
          title={vm().periodLabel + "の振り返り"}
        >
          <div class="mt-3 flex flex-col gap-3.5">
            <div class="flex items-start gap-3.5">
              <div class="flex size-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700">
                <Sparkles size={20} aria-hidden="true" />
              </div>
              <div class="flex min-w-0 flex-col gap-2.5">
                <For each={vm().insights}>
                  {(t) => (
                    <p class="text-[15px] leading-[1.8] text-heading">{t}</p>
                  )}
                </For>
              </div>
            </div>
            <div class="flex flex-wrap items-center gap-3 border-t border-border pt-3">
              <StatusBadge tone="info">AIが自動生成</StatusBadge>
              <span class="flex-1 basis-[200px] text-xs leading-normal text-muted">
                数値は記録データから集計しています。期間やカテゴリを変えると、文章も更新されます。
              </span>
              <ActionButton variant="secondary" size="sm">
                もう一度分析する
              </ActionButton>
            </div>
          </div>
        </SectionCard>
      </section>

      <section
        aria-label="サマリー"
        class="grid grid-cols-[repeat(auto-fit,minmax(min(180px,100%),1fr))] gap-4"
      >
        <SectionCard eyebrow={vm().incLabel} title={vm().incTotal} />
        <SectionCard eyebrow={vm().expLabel} title={vm().expTotal} />
        <SectionCard eyebrow={vm().netLabel} title={vm().netTotal} />
      </section>

      <section id="analysis" aria-label="グラフ" class="flex flex-col gap-4">
        <div class="flex flex-col gap-2">
          <span class="text-xs tracking-wide text-muted">
            グラフの絞り込み（カテゴリ）
          </span>
          <div class="flex flex-wrap gap-2">
            <For each={vm().filterTags}>
              {(f) => (
                <SelectableTag
                  selected={f.selected}
                  onClick={() =>
                    props.onFilterChange(f.label === "全体" ? "all" : f.label)
                  }
                >
                  <span class="inline-flex items-center gap-1.5">
                    <Show when={f.icon}>
                      {(icon) => {
                        const I = icon();
                        return <I size={16} aria-hidden="true" />;
                      }}
                    </Show>
                    {f.label}
                  </span>
                </SelectableTag>
              )}
            </For>
          </div>
        </div>

        <div class="grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-4">
          <SectionCard eyebrow="TREND" title={vm().chartTitle}>
            <div class="mt-3 flex flex-col gap-3">
              <div class="flex gap-4 text-xs">
                <Show when={vm().showIncLegend}>
                  <span class="flex items-center gap-1.5">
                    <span class="size-3 rounded-[3px] bg-blue-600" />
                    収入
                  </span>
                </Show>
                <span class="flex items-center gap-1.5">
                  <span class="size-3 rounded-[3px] bg-coral-500" />
                  {vm().expLegend}
                </span>
              </div>
              <div
                role="img"
                aria-label={vm().chartAria}
                class="flex h-40 items-end border-b border-border-strong px-1"
              >
                <For each={vm().bars}>
                  {(b) => (
                    <div class="flex h-full flex-1 items-end justify-center gap-[3px]">
                      <div
                        class="rounded-t-[4px] bg-blue-600"
                        style={css({ width: b.incW, height: b.incH })}
                      />
                      <div
                        class="w-4 rounded-t-[4px] bg-coral-500"
                        style={css({ height: b.expH })}
                      />
                    </div>
                  )}
                </For>
              </div>
              <div class="flex px-1">
                <For each={vm().bars}>
                  {(b) => (
                    <span
                      class="flex-1 text-center font-numeral text-xs"
                      style={css({ "font-weight": b.weight })}
                    >
                      {b.label}
                    </span>
                  )}
                </For>
              </div>
              <p class="text-xs leading-normal text-muted">{vm().chartNote}</p>
            </div>
          </SectionCard>

          <SectionCard eyebrow="BREAKDOWN" title={vm().pieTitle}>
            <div class="mt-3 flex flex-wrap items-center gap-5">
              <div
                class="relative size-[150px] shrink-0 rounded-full"
                style={css({ background: vm().pieGradient })}
              >
                <div class="absolute inset-7 flex flex-col items-center justify-center rounded-full bg-card text-center">
                  <span class="text-xs text-muted">{vm().pieCenterLabel}</span>
                  <span class="font-numeral text-[15px] font-bold text-heading">
                    {vm().pieCenterValue}
                  </span>
                </div>
              </div>
              <div class="flex min-w-[180px] flex-1 flex-col">
                <For each={vm().slices}>
                  {(s) => (
                    <div class="flex min-h-10 items-center gap-2.5 border-t border-border">
                      <span
                        class="size-3 shrink-0 rounded-[3px]"
                        style={css({ background: s.color })}
                      />
                      <span class="flex-1 text-sm text-heading">{s.label}</span>
                      <span class="font-numeral text-sm font-semibold text-heading">
                        {s.amount}
                      </span>
                      <span class="w-[46px] text-right font-numeral text-xs text-muted">
                        {s.pct}
                      </span>
                    </div>
                  )}
                </For>
              </div>
            </div>
          </SectionCard>
        </div>

        <Show when={vm().showDiff}>
          <SectionCard eyebrow="VS LAST MONTH" title="先月との差">
            <div class="mt-3 flex flex-col">
              <For each={vm().diffs}>
                {(d) => {
                  const Icon = iconFor(d.label, props.kMap);
                  return (
                    <div class="flex min-h-12 items-center justify-between gap-3 border-t border-border">
                      <span class="flex items-center gap-2 text-sm text-heading">
                        <Icon size={16} aria-hidden="true" />
                        {d.label}
                      </span>
                      <StatusBadge tone={d.tone}>{d.amount}</StatusBadge>
                    </div>
                  );
                }}
              </For>
            </div>
          </SectionCard>
        </Show>
      </section>
    </>
  );
}
