"use client";

import {
  forwardRef,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  useId,
} from "react";

interface FieldMeta {
  label: string;
  hint?: string;
  error?: string;
  hideLabel?: boolean;
}

export const Input = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & FieldMeta
>(function Input({ label, hint, error, hideLabel, id, className = "", ...rest }, ref) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errId = error ? `${fieldId}-err` : undefined;
  const describedBy = [errId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="w-full">
      <label
        htmlFor={fieldId}
        className={
          hideLabel
            ? "sr-only"
            : "block font-mono text-xs font-semibold uppercase tracking-[0.12em] text-text-s"
        }
      >
        {label}
      </label>
      <input
        ref={ref}
        id={fieldId}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={describedBy}
        className={`mt-1.5 min-h-[44px] w-full rounded-md border bg-bg px-3.5 text-sm text-charcoal outline-none transition-colors duration-fast placeholder:text-disabled disabled:cursor-not-allowed disabled:opacity-50 ${
          error ? "border-danger focus:border-danger" : "border-brdr focus:border-accent"
        } ${hideLabel ? "mt-0" : ""} ${className}`}
        {...rest}
      />
      {hint && !error && (
        <p id={hintId} className="mt-1 text-xs text-text-s">
          {hint}
        </p>
      )}
      {error && (
        <p id={errId} role="alert" className="mt-1 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
});

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> &
    FieldMeta & { showCounter?: boolean }
>(function Textarea(
  { label, hint, error, hideLabel, showCounter, maxLength, value, id, className = "", ...rest },
  ref,
) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errId = error ? `${fieldId}-err` : undefined;
  const describedBy = [errId, hintId].filter(Boolean).join(" ") || undefined;
  const len = typeof value === "string" ? value.length : 0;

  return (
    <div className="w-full">
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={fieldId}
          className={
            hideLabel
              ? "sr-only"
              : "block font-mono text-xs font-semibold uppercase tracking-[0.12em] text-text-s"
          }
        >
          {label}
        </label>
        {showCounter && maxLength !== undefined && (
          <span className="font-mono text-xs tabular-nums text-text-s">
            {len}/{maxLength}
          </span>
        )}
      </div>
      <textarea
        ref={ref}
        id={fieldId}
        value={value}
        maxLength={maxLength}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={describedBy}
        className={`mt-1.5 w-full rounded-md border bg-bg p-3.5 text-sm leading-relaxed text-charcoal outline-none transition-colors duration-fast placeholder:text-disabled disabled:cursor-not-allowed disabled:opacity-50 ${
          error ? "border-danger focus:border-danger" : "border-brdr focus:border-accent"
        } ${hideLabel ? "mt-0" : ""} ${className}`}
        {...rest}
      />
      {hint && !error && (
        <p id={hintId} className="mt-1 text-xs text-text-s">
          {hint}
        </p>
      )}
      {error && (
        <p id={errId} role="alert" className="mt-1 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
});

export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement> & FieldMeta
>(function Select({ label, hint, error, hideLabel, id, className = "", children, ...rest }, ref) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errId = error ? `${fieldId}-err` : undefined;
  const describedBy = [errId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="w-full">
      <label
        htmlFor={fieldId}
        className={
          hideLabel
            ? "sr-only"
            : "block font-mono text-xs font-semibold uppercase tracking-[0.12em] text-text-s"
        }
      >
        {label}
      </label>
      <select
        ref={ref}
        id={fieldId}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={describedBy}
        className={`mt-1.5 min-h-[44px] w-full rounded-md border bg-bg px-3 text-sm text-charcoal outline-none transition-colors duration-fast disabled:cursor-not-allowed disabled:opacity-50 ${
          error ? "border-danger focus:border-danger" : "border-brdr focus:border-accent"
        } ${hideLabel ? "mt-0" : ""} ${className}`}
        {...rest}
      >
        {children}
      </select>
      {hint && !error && (
        <p id={hintId} className="mt-1 text-xs text-text-s">
          {hint}
        </p>
      )}
      {error && (
        <p id={errId} role="alert" className="mt-1 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
});
