"use client";

import { type ButtonHTMLAttributes, forwardRef, type ReactNode } from "react";
import { Loader2 } from "lucide-react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "icon";
export type ButtonSize = "sm" | "md";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  iconLeft?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-charcoal text-bg hover:opacity-90 border border-transparent",
  secondary:
    "border border-brdr bg-card text-charcoal hover:border-text-s hover:bg-cream",
  ghost:
    "border border-transparent bg-transparent text-text-s hover:bg-cream hover:text-charcoal",
  icon:
    "border border-brdr bg-card text-charcoal hover:border-text-s hover:bg-cream !px-0",
};

const SIZE_CLASSES: Record<ButtonVariant, Record<ButtonSize, string>> = {
  primary: {
    sm: "min-h-[38px] px-4 text-xs",
    md: "min-h-[44px] px-5 text-sm md:min-h-[40px]",
  },
  secondary: {
    sm: "min-h-[38px] px-4 text-xs",
    md: "min-h-[44px] px-5 text-sm md:min-h-[40px]",
  },
  ghost: {
    sm: "min-h-[36px] px-3 text-xs",
    md: "min-h-[44px] px-4 text-sm md:min-h-[40px]",
  },
  icon: {
    sm: "h-9 w-9 text-xs",
    md: "h-11 w-11 text-sm md:h-10 md:w-10",
  },
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "primary",
      size = "md",
      loading = false,
      disabled = false,
      iconLeft,
      className = "",
      type = "button",
      children,
      ...rest
    },
    ref,
  ) {
    const isDisabled = disabled || loading;
    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold tracking-[0.01em] transition-all duration-fast ease-tactile active:scale-[0.98] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-45 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[variant][size]} ${className}`}
        {...rest}
      >
        {loading ? (
          <Loader2 size={14} className="animate-spin shrink-0" aria-hidden />
        ) : (
          iconLeft
        )}
        {children}
      </button>
    );
  },
);

export default Button;
