import type {
  InputHTMLAttributes,
  ReactNode,
  Ref,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/utils";

export interface FieldWrapperProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}

export function FieldWrapper({
  id,
  label,
  hint,
  error,
  required,
  children,
  className,
}: FieldWrapperProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label
        htmlFor={id}
        className="block text-sm font-medium text-[#111827]"
      >
        {label}
        {required ? (
          <span className="ml-1 text-[#B91C1C]" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className="text-xs text-[#475569]">
          {hint}
        </p>
      ) : null}
      {children}
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-xs font-medium text-[#B91C1C]"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}

const controlBase =
  "w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-slate-400 transition-colors disabled:bg-slate-50 disabled:text-slate-500 min-h-[44px]";

export function TextInput({
  className,
  hasError,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { hasError?: boolean }) {
  return (
    <input
      className={cn(
        controlBase,
        hasError
          ? "border-[#B91C1C] focus:border-[#B91C1C]"
          : "border-slate-300 focus:border-[#2563EB]",
        className
      )}
      aria-invalid={hasError || undefined}
      {...props}
    />
  );
}

export function TextArea({
  className,
  hasError,
  ref,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & {
  hasError?: boolean;
  ref?: Ref<HTMLTextAreaElement>;
}) {
  return (
    <textarea
      ref={ref}
      className={cn(
        "w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-slate-400 transition-colors disabled:bg-slate-50 disabled:text-slate-500",
        hasError
          ? "border-[#B91C1C] focus:border-[#B91C1C]"
          : "border-slate-300 focus:border-[#2563EB]",
        className
      )}
      aria-invalid={hasError || undefined}
      {...props}
    />
  );
}

export function SelectInput({
  className,
  hasError,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & {
  hasError?: boolean;
  children: ReactNode;
}) {
  return (
    <select
      className={cn(
        controlBase,
        hasError
          ? "border-[#B91C1C] focus:border-[#B91C1C]"
          : "border-slate-300 focus:border-[#2563EB]",
        className
      )}
      aria-invalid={hasError || undefined}
      {...props}
    >
      {children}
    </select>
  );
}
