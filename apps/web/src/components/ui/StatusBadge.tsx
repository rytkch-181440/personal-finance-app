import { splitProps, type JSX } from "solid-js";
import { cn } from "@/lib/utils";

type Tone = "info" | "success" | "warning" | "danger" | "energy";

const toneClass: Record<Tone, string> = {
  info: "bg-info-bg text-info",
  success: "bg-success-bg text-success",
  warning: "bg-warning-bg text-[#8a5a10]",
  danger: "bg-danger-bg text-danger",
  energy: "bg-teal-100 text-teal-600",
};

export function StatusBadge(
  props: {
    tone?: Tone;
    class?: string;
  } & JSX.HTMLAttributes<HTMLSpanElement>,
) {
  const [local, rest] = splitProps(props, ["tone", "class", "children"]);
  return (
    <span
      class={cn(
        "inline-flex items-center rounded-pill px-3 py-1 font-body text-[13px] font-bold",
        toneClass[local.tone ?? "info"],
        local.class,
      )}
      {...rest}
    >
      {local.children}
    </span>
  );
}
