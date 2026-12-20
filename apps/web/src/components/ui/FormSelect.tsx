import { splitProps, type JSX } from "solid-js";
import { Select } from "@kobalte/core/select";
import { ChevronDown } from "lucide-solid";
import { cn } from "@/lib/utils";

export type FormSelectOption = { label: string; value: string };

export function FormSelect(props: {
  label?: JSX.Element;
  options?: FormSelectOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string | null) => void;
  disabled?: boolean;
  placeholder?: string;
  class?: string;
  id?: string;
  name?: string;
  "aria-label"?: string;
}) {
  const [local] = splitProps(props, [
    "label",
    "options",
    "value",
    "defaultValue",
    "onChange",
    "disabled",
    "placeholder",
    "class",
    "id",
    "name",
    "aria-label",
  ]);
  const options = () => local.options ?? [];

  return (
    <div class={cn("flex w-full flex-col gap-1.5 font-body", local.class)}>
      {local.label && (
        <span class="text-[13px] font-semibold text-heading">
          {local.label}
        </span>
      )}
      <Select<FormSelectOption>
        options={options()}
        optionValue="value"
        optionTextValue="label"
        value={
          local.value === undefined
            ? undefined
            : options().find((o) => o.value === local.value)
        }
        defaultValue={
          local.defaultValue === undefined
            ? undefined
            : options().find((o) => o.value === local.defaultValue)
        }
        onChange={(opt) => local.onChange?.(opt?.value ?? null)}
        disabled={local.disabled}
        placeholder={local.placeholder}
        name={local.name}
        itemComponent={(itemProps) => (
          <Select.Item
            item={itemProps.item}
            class="rounded-sm px-3 py-2 text-sm text-body outline-none data-[highlighted]:bg-blue-100"
          >
            <Select.ItemLabel>{itemProps.item.rawValue.label}</Select.ItemLabel>
          </Select.Item>
        )}
      >
        <Select.Trigger
          id={local.id}
          aria-label={local["aria-label"]}
          class="flex w-full items-center justify-between gap-2 rounded-sm border border-border bg-card px-4 py-3 font-body text-base text-body outline-none transition-shadow duration-fast ease-future focus:border-border-focus disabled:bg-sunken disabled:text-muted"
        >
          <Select.Value<FormSelectOption> class="flex-1 truncate">
            {(state) =>
              state.selectedOption()?.label ?? local.placeholder ?? ""
            }
          </Select.Value>
          <Select.Icon>
            <ChevronDown
              size={18}
              class="shrink-0 text-muted"
              aria-hidden="true"
            />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content class="z-50 mt-1 max-h-60 overflow-y-auto rounded-sm border border-border bg-card py-1 shadow-lg">
            <Select.Listbox />
          </Select.Content>
        </Select.Portal>
      </Select>
    </div>
  );
}
