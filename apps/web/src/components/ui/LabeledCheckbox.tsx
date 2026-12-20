import { Checkbox } from "@kobalte/core/checkbox";
import { Check } from "lucide-solid";
import { cn } from "@/lib/utils";

export function LabeledCheckbox(props: {
  label?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
  class?: string;
}) {
  return (
    <Checkbox
      checked={props.checked}
      defaultChecked={props.defaultChecked}
      onChange={(checked) => props.onChange?.(checked)}
      disabled={props.disabled}
      class={cn(
        "inline-flex items-center gap-2.5 font-body text-[15px] text-body",
        props.disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
        props.class,
      )}
    >
      <Checkbox.Input />
      <Checkbox.Control
        class={cn(
          "inline-flex size-5 items-center justify-center rounded-sm transition-colors duration-fast ease-future",
          "border-[1.5px] border-border-strong bg-card",
          "data-[checked]:border-none data-[checked]:bg-primary",
        )}
      >
        <Checkbox.Indicator>
          <Check
            size={12}
            stroke-width={2.4}
            class="text-white"
            aria-hidden="true"
          />
        </Checkbox.Indicator>
      </Checkbox.Control>
      {props.label && <Checkbox.Label>{props.label}</Checkbox.Label>}
    </Checkbox>
  );
}
