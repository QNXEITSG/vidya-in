import NextLink, { type LinkProps } from "next/link";
import type { AnchorHTMLAttributes, ReactNode } from "react";

type AppLinkProps = LinkProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps> & {
    children: ReactNode;
    external?: boolean;
    variant?: "inline" | "muted" | "pill";
  };

export function AppLink({
  href,
  external,
  variant = "inline",
  className = "",
  children,
  ...rest
}: AppLinkProps) {
  const hrefStr = typeof href === "string" ? href : "";
  const isExternal = external ?? /^https?:\/\//i.test(hrefStr);

  const variantCls =
    variant === "pill"
      ? "inline-flex min-h-[44px] items-center justify-center rounded-full border border-brdr bg-card px-4 text-sm font-semibold text-charcoal transition-colors duration-fast hover:border-text-s hover:bg-cream md:min-h-[40px]"
      : variant === "muted"
        ? "text-text-s underline-offset-4 transition-colors duration-fast hover:text-charcoal hover:underline"
        : "font-medium text-charcoal underline underline-offset-4 transition-colors duration-fast hover:text-accent";

  if (isExternal) {
    return (
      <a
        href={hrefStr}
        target="_blank"
        rel="noopener noreferrer"
        className={`${variantCls} ${className}`}
        {...rest}
      >
        {children}
      </a>
    );
  }

  return (
    <NextLink href={href} className={`${variantCls} ${className}`} {...rest}>
      {children}
    </NextLink>
  );
}

export default AppLink;
