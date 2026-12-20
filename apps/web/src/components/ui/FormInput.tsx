import { createSignal, splitProps, type JSX } from "solid-js";
import { cn } from "@/lib/utils";

export function FormInput(
  props: Omit<
    JSX.InputHTMLAttributes<HTMLInputElement>,
    "onFocus" | "onBlur"
  > & {
    label?: JSX.Element;
    error?: JSX.Element;
    onFocus?: (e: FocusEvent) => void;
    onBlur?: (e: FocusEvent) => void;
  },
) {
  const [local, rest] = splitProps(props, [
    "label",
    "error",
    "class",
    "id",
    "onFocus",
    "onBlur",
  ]);
  const [focused, setFocused] = createSignal(false);

  return (
    <label class={cn("flex w-full flex-col gap-1.5 font-body", local.class)}>
      {local.label && (
        <span class="text-[13px] font-semibold text-heading">
          {local.label}
        </span>
      )}
      <input
        {...rest}
        id={local.id}
        class={cn(
          "w-full rounded-sm border bg-card px-4 py-3 font-body text-base text-body outline-none",
          "transition-shadow duration-fast ease-future",
          local.error
            ? "border-danger"
            : focused()
              ? "border-border-focus shadow-(--focus-ring)"
              : "border-border",
          "disabled:bg-sunken disabled:text-muted",
        )}
        onFocus={(e) => {
          setFocused(true);
          local.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          local.onBlur?.(e);
        }}
      />
      {local.error && <span class="text-xs text-danger">{local.error}</span>}
    </label>
  );
}
