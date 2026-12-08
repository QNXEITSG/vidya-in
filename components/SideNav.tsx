"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import ThemeToggle from "./ThemeToggle";
import { PROJECTS } from "@/lib/projects";

const NAV_ITEMS = [
  { label: "HOME", href: "/" },
  { label: "GINI", href: "/gini" },
  { label: "VIDYA × SPACE", href: "/space" },
  { label: "VIDYA LAB", href: "/lab" },
];

export default function SideNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Close the drawer whenever the route changes
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Lock body scroll while the mobile drawer is open
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const navList = (
    <nav className="flex flex-col gap-1 overflow-y-auto px-3" aria-label="Primary">
      {NAV_ITEMS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={`flex h-10 items-center rounded-lg px-2 text-sm transition-colors duration-150 ${
            isActive(item.href)
              ? "bg-sage font-bold text-white"
              : "text-charcoal hover:bg-surf2"
          }`}
        >
          {item.label}
        </Link>
      ))}

      {/* One entry per project — same destination as its card: the working
          app when one exists (appUrl), otherwise the project details page. */}
      <p className="mt-5 px-2 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-text-s">
        Projects
      </p>
      {PROJECTS.map((p) => {
        const href = p.appUrl ?? `/projects/${p.slug}`;
        const active = isActive(href);
        return (
          <Link
            key={p.slug}
            href={href}
            className={`flex h-10 items-center justify-between gap-2 rounded-lg px-2 pl-3.5 text-sm transition-colors duration-150 ${
              active
                ? "bg-sage font-bold text-white"
                : "text-text-s hover:bg-surf2 hover:text-charcoal"
            }`}
          >
            <span className="truncate">{p.name}</span>
            {p.status === "new-launch" && (
              <span
                className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] ${
                  active
                    ? "bg-white/20 text-white"
                    : "bg-saffron/15 text-saffron"
                }`}
              >
                New Launch
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Mobile hamburger — fixed top-left, visible below md */}
      <button
        aria-label="Open navigation"
        onClick={() => setOpen(true)}
        className="fixed left-4 top-4 z-40 grid h-11 w-11 place-items-center rounded-lg bg-cream text-charcoal shadow-sm md:hidden"
      >
        <Menu size={24} />
      </button>

      {/* Desktop / tablet — persistent, never collapses */}
      <aside
        className="fixed inset-y-0 left-0 z-30 hidden w-[200px] flex-col border-r border-brdr bg-cream pt-6 md:flex lg:w-[220px]"
      >
        <Link
          href="/"
          className="mb-8 px-4 text-base font-bold tracking-[0.15em] text-sage"
        >
          VIDYA
        </Link>
        {navList}
        <div className="mt-auto p-3">
          <ThemeToggle />
        </div>
      </aside>

      {/* Mobile backdrop */}
      <div
        aria-hidden={!open}
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-40 bg-black/40 transition-opacity duration-200 md:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/* Mobile drawer — slides in from the left */}
      <aside
        aria-label="Mobile navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col bg-cream pt-6 transition-transform duration-[250ms] ease-out md:hidden ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-8 flex items-center justify-between px-4">
          <Link
            href="/"
            className="text-base font-bold tracking-[0.15em] text-sage"
          >
            VIDYA
          </Link>
          <button
            aria-label="Close navigation"
            onClick={() => setOpen(false)}
            className="grid h-11 w-11 place-items-center text-charcoal"
          >
            <X size={24} />
          </button>
        </div>
        {navList}
        <div className="mt-auto p-3">
          <ThemeToggle />
        </div>
      </aside>
    </>
  );
}
