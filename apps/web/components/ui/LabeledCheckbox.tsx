"use client";

import { cn } from "@/lib/utils";

export function LabeledCheckbox({
  label,
  checked = false,
  onChange,
  disabled = false,
  className,
}: {
  label?: string;
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}) {
  const toggle = () => {
    if (disabled) return;
    onChange?.(!checked);
  };
  return (
    <label
      className={cn(
        "inline-flex items-center gap-2.5 font-body text-[15px] text-body",
        disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
        className
      )}
    >
      <span
        role="checkbox"
        aria-checked={checked}
        onClick={toggle}
        className={cn(
          "inline-flex size-5 items-center justify-center rounded-sm transition-colors duration-fast ease-future",
          checked ? "border-none bg-primary" : "border-[1.5px] border-border-strong bg-card"
        )}
      >
        {checked && (
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
            <path
              d="M2 6L4.5 8.5L10 3"
              stroke="#fff"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </span>
      {label}
    </label>
  );
}
