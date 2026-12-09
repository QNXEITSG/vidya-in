"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import ThemeToggle from "./ThemeToggle";
import StatusBadge from "./StatusBadge";
import { APP_NAV_ITEMS, PRIMARY_NAV_ITEMS } from "@/data/navigation";
import { APPS } from "@/data/apps";

const IMMERSIVE_PREFIXES = [
  "/gini",
  "/calculator",
  "/type-in",
  "/sangeet",
  "/space",
];

function getFocusable(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((el) => !el.hasAttribute("disabled") && el.offsetParent !== null);
}

/**
 * Unified shell header & navigation (Stage 2 · B1):
 * - Sticky, compact-on-scroll top bar on content pages with desktop nav,
 *   keyboard-navigable Apps dropdown (Enter/Space/Escape/Arrows/Home/End,
 *   outside-click & focus-leave dismissal) and ThemeToggle.
 * - Minimal floating trigger on immersive app workspaces so 100dvh apps keep
 *   full screen height without chrome overlap.
 * - Full-screen focus-trapped menu under 768px with body scroll lock, visible
 *   Close button, Escape handling, and focus restoration to the trigger.
 */
export default function SideNav() {
  const pathname = usePathname() || "/";
  const isImmersive = IMMERSIVE_PREFIXES.some((p) => pathname.startsWith(p));

  const [mobileOpen, setMobileOpen] = useState(false);
  const [drawerAppsOpen, setDrawerAppsOpen] = useState(true);
  const [desktopAppsOpen, setDesktopAppsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const mobileTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileDialogRef = useRef<HTMLDivElement>(null);
  const mobileCloseRef = useRef<HTMLButtonElement>(null);

  const appsMenuId = useId();
  const desktopAppsRootRef = useRef<HTMLDivElement>(null);
  const desktopAppsTriggerRef = useRef<HTMLButtonElement>(null);
  const desktopAppsItemRefs = useRef<Array<HTMLAnchorElement | null>>([]);

  useEffect(() => {
    setMobileOpen(false);
    setDesktopAppsOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Lock body scroll & manage Escape + Tab focus trap when full-screen menu opens
  useEffect(() => {
    if (!mobileOpen) return;
    document.body.style.overflow = "hidden";
    const t = window.setTimeout(() => {
      mobileCloseRef.current?.focus();
    }, 10);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setMobileOpen(false);
        mobileTriggerRef.current?.focus();
        return;
      }
      if (e.key === "Tab") {
        const focusables = getFocusable(mobileDialogRef.current);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (
        mobileDialogRef.current?.contains(target) ||
        mobileTriggerRef.current?.contains(target)
      ) {
        return;
      }
      setMobileOpen(false);
    };

    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    return () => {
      window.clearTimeout(t);
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
    };
  }, [mobileOpen]);

  // Outside click listener for desktop Apps dropdown
  useEffect(() => {
    if (!desktopAppsOpen) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (!desktopAppsRootRef.current?.contains(e.target as Node)) {
        setDesktopAppsOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
    };
  }, [desktopAppsOpen]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  function closeMobileMenu() {
    setMobileOpen(false);
    mobileTriggerRef.current?.focus();
  }

  function onDesktopTriggerKeyDown(e: ReactKeyboardEvent<HTMLButtonElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setDesktopAppsOpen(true);
      requestAnimationFrame(() => desktopAppsItemRefs.current[0]?.focus());
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setDesktopAppsOpen(true);
      requestAnimationFrame(() =>
        desktopAppsItemRefs.current[APP_NAV_ITEMS.length - 1]?.focus(),
      );
    } else if (e.key === "Escape") {
      e.preventDefault();
      setDesktopAppsOpen(false);
    } else if (e.key === "Home" && desktopAppsOpen) {
      e.preventDefault();
      desktopAppsItemRefs.current[0]?.focus();
    } else if (e.key === "End" && desktopAppsOpen) {
      e.preventDefault();
      desktopAppsItemRefs.current[APP_NAV_ITEMS.length - 1]?.focus();
    }
  }

  function onDesktopItemKeyDown(
    e: ReactKeyboardEvent<HTMLAnchorElement>,
    idx: number,
  ) {
    if (e.key === "Escape") {
      e.preventDefault();
      setDesktopAppsOpen(false);
      desktopAppsTriggerRef.current?.focus();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      desktopAppsItemRefs.current[(idx + 1) % APP_NAV_ITEMS.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      desktopAppsItemRefs.current[
        (idx - 1 + APP_NAV_ITEMS.length) % APP_NAV_ITEMS.length
      ]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      desktopAppsItemRefs.current[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      desktopAppsItemRefs.current[APP_NAV_ITEMS.length - 1]?.focus();
    }
  }

  function onDesktopRootBlur(e: FocusEvent<HTMLDivElement>) {
    const next = e.relatedTarget as Node | null;
    if (!next || !desktopAppsRootRef.current?.contains(next)) {
      setDesktopAppsOpen(false);
    }
  }

  const drawerContent = (
    <>
      <div className="mb-6 flex items-center justify-between border-b border-brdr pb-4 pr-3 pl-5">
        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className="group flex flex-1 items-baseline justify-between pr-3"
        >
          <span className="text-[15px] font-bold tracking-[0.22em] text-charcoal">
            VIDYA
          </span>
          <span className="font-mono text-[10px] tracking-[0.14em] text-text-s">
            IN
          </span>
        </Link>
        <button
          ref={mobileCloseRef}
          type="button"
          aria-label="Close navigation"
          onClick={closeMobileMenu}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-brdr text-charcoal transition-colors hover:bg-cream"
        >
          <X size={18} aria-hidden />
        </button>
      </div>

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3" aria-label="Primary">
        {PRIMARY_NAV_ITEMS.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={false}
              aria-current={active ? "page" : undefined}
              onClick={() => setMobileOpen(false)}
              className={`group flex min-h-[44px] items-center justify-between rounded-lg px-3 text-sm transition-colors duration-fast ${
                active
                  ? "border border-brdr bg-cream font-semibold text-charcoal"
                  : "text-text-s hover:bg-cream hover:text-charcoal"
              }`}
            >
              <span>{item.label}</span>
              {active && (
                <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent" />
              )}
            </Link>
          );
        })}

        <div className="my-3 border-t border-brdr" />

        <button
          type="button"
          aria-expanded={drawerAppsOpen}
          aria-controls="vidya-drawer-apps-list"
          onClick={() => setDrawerAppsOpen((v) => !v)}
          className="flex min-h-[40px] w-full items-center justify-between rounded-lg px-3 font-mono text-[11px] uppercase tracking-[0.16em] text-text-s transition-colors hover:bg-cream hover:text-charcoal"
        >
          <span>Apps</span>
          <ChevronDown
            size={13}
            aria-hidden
            className={`transition-transform duration-fast ${
              drawerAppsOpen ? "rotate-0" : "-rotate-90"
            }`}
          />
        </button>

        {drawerAppsOpen && (
          <div id="vidya-drawer-apps-list" className="mt-1 flex flex-col gap-1">
            {APP_NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={false}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={`flex min-h-[44px] items-center justify-between gap-2 rounded-lg px-3 text-sm transition-colors duration-fast ${
                    active
                      ? "border border-brdr bg-cream font-semibold text-charcoal"
                      : "text-text-s hover:bg-cream hover:text-charcoal"
                  }`}
                >
                  <span className="truncate">{item.label}</span>
                  {item.badge === "new" ? (
                    <StatusBadge kind="new" />
                  ) : (
                    active && (
                      <span
                        aria-hidden
                        className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                      />
                    )
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </nav>

      <div className="mt-auto border-t border-brdr p-3">
        <ThemeToggle />
      </div>
    </>
  );

  return (
    <>
      {!isImmersive ? (
        <header
          data-no-print="true"
          className={`sticky top-0 z-sticky w-full border-b border-brdr bg-bg/92 backdrop-blur-md transition-all duration-base ${
            scrolled ? "shadow-sm" : ""
          }`}
        >
          <div
            className={`mx-auto flex max-w-content items-center justify-between gap-4 px-4 transition-all duration-base md:px-10 ${
              scrolled ? "h-14" : "h-16"
            }`}
          >
            <div className="flex items-center gap-3">
              <button
                ref={mobileTriggerRef}
                type="button"
                aria-label="Open navigation and apps menu"
                aria-expanded={mobileOpen}
                aria-controls="vidya-nav-drawer"
                onClick={() => setMobileOpen((v) => !v)}
                className="grid h-11 w-11 place-items-center rounded-full border border-brdr bg-card text-charcoal transition-colors hover:border-text-s hover:bg-cream md:hidden"
              >
                <Menu size={18} aria-hidden />
              </button>

              <Link
                href="/"
                aria-current={pathname === "/" ? "page" : undefined}
                className="flex items-baseline gap-2 rounded-md px-1 py-1 text-base font-bold tracking-[0.22em] text-charcoal hover:opacity-80"
              >
                <span>VIDYA</span>
                <span className="font-mono text-[10px] tracking-[0.14em] text-text-s">
                  IN
                </span>
              </Link>
            </div>

            <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
              {PRIMARY_NAV_ITEMS.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={false}
                    aria-current={active ? "page" : undefined}
                    className={`rounded-full px-3.5 py-2 text-sm transition-colors duration-fast ${
                      active
                        ? "bg-cream font-semibold text-charcoal"
                        : "text-text-s hover:bg-cream hover:text-charcoal"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}

              {/* Keyboard-accessible desktop Apps menu (Enter, Space, Escape, Arrows, Home/End, outside click, focus leave) */}
              <div
                ref={desktopAppsRootRef}
                onBlur={onDesktopRootBlur}
                className="relative"
              >
                <button
                  ref={desktopAppsTriggerRef}
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={desktopAppsOpen}
                  aria-controls={appsMenuId}
                  onClick={() => setDesktopAppsOpen((v) => !v)}
                  onKeyDown={onDesktopTriggerKeyDown}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition-colors duration-fast ${
                    desktopAppsOpen
                      ? "bg-cream text-charcoal"
                      : "text-text-s hover:bg-cream hover:text-charcoal"
                  }`}
                >
                  <span>Apps</span>
                  <ChevronDown
                    size={14}
                    aria-hidden
                    className={`transition-transform duration-fast ${
                      desktopAppsOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {desktopAppsOpen && (
                  <div
                    id={appsMenuId}
                    role="menu"
                    aria-label="VIDYA applications"
                    className="absolute right-0 top-full z-overlay mt-2 w-72 rounded-xl border border-brdr bg-card p-1.5 shadow-lg"
                  >
                    {APP_NAV_ITEMS.map((item, idx) => {
                      const appMeta = APPS.find((a) => a.href === item.href);
                      const active = isActive(item.href);
                      return (
                        <Link
                          key={item.href}
                          ref={(el) => {
                            desktopAppsItemRefs.current[idx] = el;
                          }}
                          href={item.href}
                          prefetch={false}
                          role="menuitem"
                          aria-current={active ? "page" : undefined}
                          onClick={() => setDesktopAppsOpen(false)}
                          onKeyDown={(e) => onDesktopItemKeyDown(e, idx)}
                          className={`flex min-h-[44px] items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition-colors hover:bg-cream focus:bg-cream focus:outline-none ${
                            active ? "bg-cream font-semibold text-charcoal" : "text-charcoal"
                          }`}
                        >
                          <div className="min-w-0">
                            <span className="block truncate font-medium">
                              {item.label}
                            </span>
                            {appMeta && (
                              <span className="block truncate font-mono text-[11px] text-text-s">
                                {appMeta.tagline}
                              </span>
                            )}
                          </div>
                          {item.badge && <StatusBadge kind={item.badge} />}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </nav>

            <div className="hidden items-center md:flex">
              <div className="w-40">
                <ThemeToggle />
              </div>
            </div>
          </div>
        </header>
      ) : (
        <button
          ref={mobileTriggerRef}
          type="button"
          data-no-print="true"
          aria-label="Open navigation and apps menu"
          aria-expanded={mobileOpen}
          aria-controls="vidya-nav-drawer"
          onClick={() => setMobileOpen((v) => !v)}
          className="fixed left-4 top-3.5 z-overlay grid h-11 w-11 place-items-center rounded-full border border-brdr bg-card text-charcoal shadow-sm transition-all duration-fast hover:border-text-s hover:bg-cream active:scale-95"
        >
          <Menu size={18} aria-hidden />
        </button>
      )}

      {/* Full-screen under 768px / side drawer on larger viewports when opened */}
      {mobileOpen && (
        <div
          data-no-print="true"
          className="fixed inset-0 z-modal flex bg-black/45 backdrop-blur-[2px]"
        >
          <div
            id="vidya-nav-drawer"
            ref={mobileDialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            className="flex h-full w-full flex-col bg-bg pt-4 shadow-lg md:w-[290px] md:border-r md:border-brdr"
          >
            {drawerContent}
          </div>
        </div>
      )}
    </>
  );
}
