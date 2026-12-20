import { For, splitProps, type JSX } from "solid-js";
import { cn } from "@/lib/utils";

export type UnderlineTabItem = { label: JSX.Element; value: string };

export function UnderlineTabs(props: {
  tabs: UnderlineTabItem[];
  value: string;
  onChange?: (value: string) => void;
  class?: string;
}) {
  const [local] = splitProps(props, ["tabs", "value", "onChange", "class"]);
  return (
    <div class={cn("flex gap-6 border-b border-border font-body", local.class)}>
      <For each={local.tabs}>
        {(t) => {
          const active = () => local.value === t.value;
          return (
            <button
              type="button"
              onClick={() => local.onChange?.(t.value)}
              class={cn(
                "border-b-2 px-0 py-3 text-[15px] font-bold transition-colors duration-fast ease-future",
                active()
                  ? "border-primary text-primary"
                  : "border-transparent text-muted hover:text-body",
              )}
            >
              {t.label}
            </button>
          );
        }}
      </For>
    </div>
  );
}
