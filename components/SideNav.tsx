"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import ThemeToggle from "./ThemeToggle";
import { PROJECTS } from "@/lib/projects";

const NAV_ITEMS = [
  { label: "Home", href: "/" },
  { label: "GINI", href: "/gini" },
  { label: "VIDYA × SPACE", href: "/space" },
  { label: "VIDYA Lab", href: "/lab" },
];

export default function SideNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [appsOpen, setAppsOpen] = useState(true);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const asideRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (
        asideRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
    };
  }, [open]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const navList = (
    <nav
      className="flex flex-col gap-0.5 overflow-y-auto px-3"
      aria-label="Primary"
    >
      {NAV_ITEMS.map((item) => {
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            className={`group flex h-9 items-center justify-between rounded-lg px-2.5 text-[13px] transition-colors duration-150 ${
              active
                ? "border border-brdr bg-cream font-semibold text-charcoal"
                : "text-text-s hover:bg-cream hover:text-charcoal"
            }`}
          >
            <span>{item.label}</span>
            {active && (
              <span
                aria-hidden
                className="h-1.5 w-1.5 rounded-full bg-sage"
              />
            )}
          </Link>
        );
      })}

      <div className="my-3 border-t border-brdr" />

      <button
        type="button"
        aria-expanded={appsOpen}
        aria-controls="vidya-apps-menu"
        onClick={() => setAppsOpen((v) => !v)}
        className="flex h-8 w-full items-center justify-between rounded-lg px-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-text-s transition-colors hover:bg-cream hover:text-charcoal"
      >
        <span>Apps</span>
        <ChevronDown
          size={12}
          aria-hidden
          className={`transition-transform duration-150 ${
            appsOpen ? "rotate-0" : "-rotate-90"
          }`}
        />
      </button>

      {appsOpen && (
        <div id="vidya-apps-menu" className="mt-1 flex flex-col gap-0.5">
          {PROJECTS.map((p) => {
            const href = p.appUrl ?? `/projects/${p.slug}`;
            const active = isActive(href);
            return (
              <Link
                key={p.slug}
                href={href}
                onClick={() => setOpen(false)}
                className={`flex h-9 items-center justify-between gap-2 rounded-lg px-2.5 text-[13px] transition-colors duration-150 ${
                  active
                    ? "border border-brdr bg-cream font-semibold text-charcoal"
                    : "text-text-s hover:bg-cream hover:text-charcoal"
                }`}
              >
                <span className="truncate">{p.name}</span>
                {p.status === "new-launch" ? (
                  <span className="shrink-0 rounded-full border border-saffron px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.08em] text-saffron">
                    New
                  </span>
                ) : (
                  active && (
                    <span
                      aria-hidden
                      className="h-1.5 w-1.5 shrink-0 rounded-full bg-sage"
                    />
                  )
                )}
              </Link>
            );
          })}
        </div>
      )}
    </nav>
  );

  const brandBlock = (
    <Link
      href="/"
      onClick={() => setOpen(false)}
      className="group flex flex-1 items-baseline justify-between px-5"
    >
      <span className="text-[15px] font-bold tracking-[0.22em] text-charcoal">
        VIDYA
      </span>
      <span className="font-mono text-[10px] tracking-[0.14em] text-text-s">
        IN
      </span>
    </Link>
  );

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label="Open navigation and apps menu"
        aria-expanded={open}
        aria-controls="vidya-nav-drawer"
        onClick={() => setOpen((v) => !v)}
        className="fixed left-4 top-4 z-40 grid h-10 w-10 place-items-center rounded-full border border-brdr bg-card text-charcoal shadow-[0_2px_10px_rgba(0,0,0,0.14)] transition-all duration-150 hover:border-text-s hover:bg-cream active:scale-95"
      >
        <Menu size={18} aria-hidden />
      </button>

      <div
        aria-hidden={!open}
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px] transition-opacity duration-200 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        id="vidya-nav-drawer"
        ref={asideRef}
        aria-label="Navigation sidebar"
        aria-hidden={!open}
        className={`fixed inset-y-0 left-0 z-50 flex w-[268px] flex-col border-r border-brdr bg-bg pt-6 transition-all duration-200 ease-out ${
          open
            ? "visible translate-x-0 opacity-100 shadow-[0_12px_36px_rgba(0,0,0,0.18)]"
            : "invisible -translate-x-full opacity-0 pointer-events-none"
        }`}
      >
        <div className="mb-7 flex items-center justify-between pr-3">
          {brandBlock}
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => {
              setOpen(false);
              triggerRef.current?.focus();
            }}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-charcoal transition-colors hover:bg-cream"
          >
            <X size={18} aria-hidden />
          </button>
        </div>
        {navList}
        <div className="mt-auto border-t border-brdr p-3">
          <ThemeToggle />
        </div>
      </aside>
    </>
  );
}
