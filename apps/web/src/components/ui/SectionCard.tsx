import { splitProps, type JSX } from "solid-js";
import { cn } from "@/lib/utils";

export function SectionCard(
  props: {
    eyebrow?: JSX.Element;
    title?: JSX.Element;
    description?: JSX.Element;
    footer?: JSX.Element;
    flat?: boolean;
    class?: string;
  } & JSX.HTMLAttributes<HTMLDivElement>,
) {
  const [local, rest] = splitProps(props, [
    "eyebrow",
    "title",
    "description",
    "footer",
    "flat",
    "class",
    "children",
  ]);
  return (
    <div
      class={cn(
        "flex flex-col gap-3 rounded-card bg-card p-8 font-body",
        local.flat ? "border border-border shadow-none" : "shadow-md",
        local.class,
      )}
      {...rest}
    >
      {local.eyebrow && (
        <span class="font-numeral text-xs font-bold tracking-wider text-primary uppercase">
          {local.eyebrow}
        </span>
      )}
      {local.title && (
        <h3 class="font-display text-[22px] text-heading">{local.title}</h3>
      )}
      {local.description && (
        <p class="text-[15px] leading-normal text-muted">{local.description}</p>
      )}
      {local.children}
      {local.footer && <div class="mt-2">{local.footer}</div>}
    </div>
  );
}
