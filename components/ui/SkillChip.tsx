"use client";

import { useState, type KeyboardEvent } from "react";
import { Plus, X } from "lucide-react";
import { cn, collapseSpaces } from "@/lib/utils";

export function SkillChip({
  label,
  highlighted = false,
  onRemove,
  className,
}: {
  label: string;
  highlighted?: boolean;
  onRemove?: () => void;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium",
        highlighted
          ? "border-teal-200 bg-teal-50 text-[#0F766E]"
          : "border-slate-200 bg-slate-100 text-[#111827]",
        className
      )}
    >
      <span>{label}</span>
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${label}`}
          className="inline-flex h-5 w-5 items-center justify-center rounded-full text-slate-600 hover:bg-slate-200 hover:text-[#111827] cursor-pointer"
        >
          <X className="h-3 w-3" aria-hidden="true" />
        </button>
      ) : null}
    </span>
  );
}

export interface ChipInputProps {
  id: string;
  label: string;
  values: string[];
  onChange: (next: string[]) => void;
  suggestions?: string[];
  placeholder?: string;
  hint?: string;
  error?: string;
  maxItems: number;
  required?: boolean;
}

export function ChipInput({
  id,
  label,
  values,
  onChange,
  suggestions = [],
  placeholder = "Type and press Enter",
  hint,
  error,
  maxItems,
  required = false,
}: ChipInputProps) {
  const [draft, setDraft] = useState("");
  const [limitNote, setLimitNote] = useState<string | null>(null);

  const addValue = (raw: string) => {
    const cleaned = collapseSpaces(raw);
    if (!cleaned) return;

    const alreadyPresent = values.some(
      (item) => item.toLowerCase() === cleaned.toLowerCase()
    );
    if (alreadyPresent) {
      setDraft("");
      setLimitNote(null);
      return;
    }

    if (values.length >= maxItems) {
      setLimitNote(`Maximum ${maxItems} items allowed.`);
      return;
    }

    onChange([...values, cleaned]);
    setDraft("");
    setLimitNote(null);
  };

  const removeValue = (target: string) => {
    setLimitNote(null);
    onChange(values.filter((item) => item !== target));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addValue(draft);
    } else if (event.key === "Backspace" && !draft && values.length > 0) {
      onChange(values.slice(0, -1));
    }
  };

  const unusedSuggestions = suggestions.filter(
    (s) => !values.some((v) => v.toLowerCase() === s.toLowerCase())
  );

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="block text-sm font-medium text-[#111827]">
          {label}
          {required ? (
            <span className="ml-1 text-[#B91C1C]" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
        <span className="text-xs text-[#475569]">
          {values.length}/{maxItems}
        </span>
      </div>

      {hint ? (
        <p id={`${id}-hint`} className="text-xs text-[#475569]">
          {hint}
        </p>
      ) : null}

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id={id}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-describedby={
            error ? `${id}-error` : hint ? `${id}-hint` : undefined
          }
          aria-invalid={Boolean(error) || undefined}
          className={cn(
            "min-h-[44px] flex-1 rounded-lg border bg-white px-3.5 py-2 text-sm text-[#111827] placeholder:text-slate-400",
            error ? "border-[#B91C1C]" : "border-slate-300 focus:border-[#2563EB]"
          )}
        />
        <button
          type="button"
          onClick={() => addValue(draft)}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-[#111827] hover:bg-slate-50 cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add
        </button>
      </div>

      {values.length > 0 ? (
        <div
          className="flex flex-wrap gap-2 pt-1"
          aria-label={`Selected ${label.toLowerCase()}`}
        >
          {values.map((item) => (
            <SkillChip
              key={item}
              label={item}
              highlighted
              onRemove={() => removeValue(item)}
            />
          ))}
        </div>
      ) : (
        <p className="text-xs text-[#475569]">No items added yet.</p>
      )}

      {unusedSuggestions.length > 0 ? (
        <div className="pt-1">
          <p className="mb-1.5 text-xs font-medium text-[#475569]">
            Suggested quick picks:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {unusedSuggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => addValue(suggestion)}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-[#475569] hover:border-blue-300 hover:bg-blue-50 hover:text-[#1D4ED8] cursor-pointer transition-colors"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {limitNote ? (
        <p role="status" className="text-xs font-medium text-[#92400E]">
          {limitNote}
        </p>
      ) : null}

      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-[#B91C1C]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
