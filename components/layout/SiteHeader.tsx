"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { GraduationCap, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

const NAV_ITEMS = [
  { href: "/onboarding", label: "Onboarding" },
  { href: "/matches", label: "Matches" },
  { href: "/saved", label: "Saved" },
  { href: "/alumni/join", label: "Join as Alumni" },
  { href: "/about", label: "Method & Privacy" },
];

function NavLinksDesktop() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main navigation" className="hidden md:flex md:items-center md:gap-1">
      {NAV_ITEMS.map((item) => {
        const active =
          pathname === item.href ||
          (item.href !== "/" && pathname?.startsWith(`${item.href}/`));
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex min-h-[40px] items-center rounded-lg px-3 py-1.5 text-sm font-medium transition-colors no-underline",
              active
                ? "bg-blue-50 text-[#1D4ED8]"
                : "text-[#475569] hover:bg-slate-100 hover:text-[#111827]"
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function NavLinksDesktopFallback() {
  return (
    <nav aria-label="Main navigation" className="hidden md:flex md:items-center md:gap-1">
      {NAV_ITEMS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="inline-flex min-h-[40px] items-center rounded-lg px-3 py-1.5 text-sm font-medium text-[#475569] hover:bg-slate-100 hover:text-[#111827] no-underline"
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

function NavLinksMobile({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();
  return (
    <ul className="space-y-1">
      {NAV_ITEMS.map((item) => {
        const active =
          pathname === item.href ||
          (item.href !== "/" && pathname?.startsWith(`${item.href}/`));
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              onClick={onNavigate}
              className={cn(
                "flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium no-underline",
                active
                  ? "bg-blue-50 text-[#1D4ED8]"
                  : "text-[#475569] hover:bg-slate-100 hover:text-[#111827]"
              )}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-[#0F172A] no-underline"
            onClick={() => setMobileOpen(false)}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0F172A] text-white">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-base font-bold tracking-tight sm:text-lg">
              AlumniBridge
            </span>
          </Link>
          <Badge tone="teal" className="hidden sm:inline-flex">
            Campus Demo
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          <Suspense fallback={<NavLinksDesktopFallback />}>
            <NavLinksDesktop />
          </Suspense>

          <ThemeToggle />

          <button
            type="button"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-200 text-[#111827] hover:bg-slate-100 md:hidden cursor-pointer"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-menu"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            onClick={() => setMobileOpen((open) => !open)}
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <nav
          id="mobile-nav-menu"
          aria-label="Mobile navigation"
          className="border-t border-slate-200 bg-white px-4 py-3 md:hidden"
        >
          <Suspense fallback={null}>
            <NavLinksMobile onNavigate={() => setMobileOpen(false)} />
          </Suspense>
        </nav>
      ) : null}
    </header>
  );
}
