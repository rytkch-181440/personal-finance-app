import { splitProps, type JSX } from "solid-js";
import { cn } from "@/lib/utils";

export function SelectableTag(
  props: JSX.ButtonHTMLAttributes<HTMLButtonElement> & {
    selected?: boolean;
  },
) {
  const [local, rest] = splitProps(props, ["selected", "class", "children"]);
  return (
    <button
      class={cn(
        "inline-flex items-center rounded-pill border px-3.5 py-1.5 font-body text-[13px] font-semibold",
        "transition-colors duration-fast ease-future",
        local.selected
          ? "border-primary bg-blue-100 text-primary"
          : "border-border bg-card text-body",
        local.class,
      )}
      {...rest}
    >
      {local.children}
    </button>
  );
}
